// Checks the floating point routines of the ROM against JavaScript, with
// thousands of numbers: each routine is called straight in the emulated Z80.
// Usage: node tools/test-float.js
'use strict';
const fs = require('fs');
const path = require('path');
const Aurora = require('../emu/js/aurora.js');
const { pack, unpack } = require('./fpconst.js');

const rom = new Uint8Array(fs.readFileSync(path.join(__dirname, '..', 'rom', 'aurora.rom')));
const sym = {};
for (const line of fs.readFileSync(path.join(__dirname, '..', 'rom', 'aurora.sym'), 'utf8').split('\n')) {
  const [addr, name] = line.trim().split(/\s+/);
  if (name) sym[name] = parseInt(addr, 16);
}

const m = new Aurora(rom);
for (let f = 0; f < 200; f++) m.runFrame();     // booted, BASIC ready
const cpu = m.cpu;
const FA = sym.FA, FB = sym.FB, T1 = 0xF000, T2 = 0xF008;

// Call a routine; a RET to address 0xFFF0 ends it. Gives the T-states.
function call(addr) {
  const save = cpu.sp;
  cpu.sp = 0x4300;
  m.ram[--cpu.sp] = 0xFF; m.ram[--cpu.sp] = 0xF0;
  cpu.pc = addr;
  cpu.iff1 = cpu.iff2 = false;                    // no interrupts in between
  cpu.halted = false;
  let t = 0;
  while (cpu.pc !== 0xFFF0) {
    t += cpu.step();
    if (t > 5e6) throw new Error('runs away at ' + cpu.pc.toString(16));
    if (cpu.pc === sym.error) throw new Error('error ' + cpu.a);
  }
  cpu.sp = save;
  return t;
}
function setNum(at, v) { pack(v).forEach((b, i) => { m.ram[at + i] = b; }); }
function load(reg, v) { setNum(T1, v); cpu.hl = T1; call(reg === 'A' ? sym.fa_load : sym.fb_load); }
function getFA() { cpu.hl = T2; call(sym.fa_store); return unpack([...m.ram.slice(T2, T2 + 5)]); }

let worst = {}, fails = 0, cycles = {};
function check(name, args, want, got, rel) {
  const err = want === 0 ? Math.abs(got) : Math.abs(got - want) / Math.abs(want);
  if (!worst[name] || err > worst[name].err) worst[name] = { err, args, want, got };
  if (!(err <= rel)) { if (fails++ < 12) console.log(`FAIL ${name}(${args}): want ${want}, got ${got}`); }
}
const rand = (lo, hi) => lo + Math.random() * (hi - lo);
const logrand = (lo, hi) => Math.exp(rand(Math.log(lo), Math.log(hi))) * (Math.random() < 0.5 ? -1 : 1);
// What the ROM can hold: the nearest 5 byte number.
const q = (v) => unpack(pack(v));

function binop(name, routine, f, gen, n, rel) {
  for (let i = 0; i < n; i++) {
    const [a, b] = gen().map(q);
    load('A', a); load('B', b);
    cycles[name] = (cycles[name] || 0) + call(routine);
    check(name, [a, b], f(a, b), getFA(), rel);
  }
}
function unop(name, routine, f, gen, n, rel, abs) {
  for (let i = 0; i < n; i++) {
    const a = q(gen());
    load('A', a);
    cycles[name] = (cycles[name] || 0) + call(routine);
    const want = f(a), got = getFA();
    if (abs) {
      const err = Math.abs(got - want) / (1 + Math.abs(want) + (abs.scale ? Math.abs(a) : 0));
      if (!worst[name] || err > worst[name].err) worst[name] = { err, args: [a], want, got };
      if (!(err <= (abs.tol !== undefined ? abs.tol : abs))) { if (fails++ < 12) console.log(`FAIL ${name}(${a}): want ${want}, got ${got}`); }
    } else check(name, [a], want, got, rel);
  }
}

const N = 1500;
const R = 2.5e-10;                                  // about half the last bit
binop('add', sym.fadd, (a, b) => a + b, () => [logrand(1e-5, 1e5), logrand(1e-5, 1e5)], N, 1e-9);
binop('mul', sym.fmul, (a, b) => a * b, () => [logrand(1e-15, 1e15), logrand(1e-15, 1e15)], N, R);
binop('div', sym.fdiv, (a, b) => a / b, () => [logrand(1e-15, 1e15), logrand(1e-15, 1e15)], N, R);
unop('sqr', sym.fa_sqr, Math.sqrt, () => Math.abs(logrand(1e-30, 1e30)), N, 1e-9);
unop('sin', sym.fa_sin, Math.sin, () => rand(-20, 20), N, 0, { tol: 6e-10, scale: true });
unop('cos', sym.fa_cos, Math.cos, () => rand(-20, 20), N, 0, { tol: 6e-10, scale: true });
unop('tan', sym.fa_tan, Math.tan, () => rand(-1.5, 1.5), 400, 3e-8);
unop('atn', sym.fa_atn, Math.atan, () => logrand(1e-3, 1e3), N, 2e-9);
unop('log', sym.fa_log, Math.log, () => Math.abs(logrand(1e-20, 1e20)), N, 0, 1e-9);
unop('exp', sym.fa_exp, Math.exp, () => rand(-80, 80), N, 2.5e-8);
unop('floor', sym.fa_floor, Math.floor, () => logrand(1e-2, 1e9), N, 0, { tol: 0 });

// whole numbers in and out
for (let i = 0; i < N; i++) {
  const v = Math.floor(rand(-32768, 32768));
  cpu.hl = v & 0xFFFF; call(sym.fa_from_int);
  check('from_int', [v], v, getFA(), 0);
  call(sym.fa_to_int);
  const back = cpu.hl >= 0x8000 ? cpu.hl - 0x10000 : cpu.hl;
  if (back !== v) { if (fails++ < 12) console.log(`FAIL to_int(${v}): got ${back}`); }
}
// compare
for (let i = 0; i < N; i++) {
  let [a, b] = [logrand(1e-3, 1e3), logrand(1e-3, 1e3)].map(q);
  if (i % 7 === 0) b = a;
  load('A', a); load('B', b); call(sym.fcmp);
  const want = a < b ? 1 : a === b ? 2 : 4;
  if (cpu.a !== want) { if (fails++ < 12) console.log(`FAIL cmp(${a},${b}): want ${want}, got ${cpu.a}`); }
}
// writing numbers: back through JavaScript, 9 digits
for (let i = 0; i < N; i++) {
  const a = q(logrand(1e-30, 1e30));
  load('A', a);
  cycles.str = (cycles.str || 0) + call(sym.fa_to_str);
  const len = m.ram[sym.STRLEN];
  const text = String.fromCharCode(...m.ram.slice(0x4400, 0x4400 + len));
  check('str', [a], a, Number(text), 6e-9);
  if (!/^-?(\d+(\.\d+)?|0\.\d+)(E-?\d+)?$/.test(text)) { if (fails++ < 12) console.log(`FAIL str(${a}): "${text}"`); }
}

console.log('routine   worst error    T-states (average)');
for (const k of Object.keys(worst)) {
  const c = cycles[k] ? Math.round(cycles[k] / (k === 'tan' ? 400 : N)) : '';
  console.log(`${k.padEnd(9)} ${worst[k].err.toExponential(2).padStart(10)}    ${c}`);
}
console.log(fails ? `${fails} failed` : 'all good');
process.exitCode = fails ? 1 : 0;
