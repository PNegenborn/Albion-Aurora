// Tests for Ledger: thousands of formulas and numbers next to JavaScript, a
// robot that types, copies, inserts and wipes next to a simple sheet in
// JavaScript, and saving and loading from tape.
// Usage: node tools/test-ledger.js [--part sums|looks|use|print|robot1..3|tape] [--picture folder]
'use strict';
const fs = require('fs'), path = require('path');
const Aurora = require('../emu/js/aurora.js'), Tape = require('../emu/js/tape.js'), { printerOf, read } = require('./printer.js'), Z80 = require('../emu/js/z80.js');
const { build, sheet, value, EXAMPLES } = require('./ledger.js'), { picture } = require('./program.js');
const ROOT = path.join(__dirname, '..'), rom = new Uint8Array(fs.readFileSync(path.join(ROOT, 'rom', 'aurora.rom')));
const { program, symbols } = build(), S = (n) => { if (!symbols.has(n)) throw new Error('no symbol ' + n); return symbols.get(n); };
let pass = 0, fail = 0; const ok = (c, name, got) => { if (c) pass++; else if (++fail < 25) console.log('FAIL ' + name + (got !== undefined ? ': ' + JSON.stringify(got) : '')); };
const at = (k) => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; }, part = (n) => !at('--part') || at('--part') === n;
const pic = (m, n) => { if (at('--picture')) { m.runFrame(); picture(m, path.join(at('--picture'), 'le-' + n + '.png')); } };
const near = (a, b, e = 2e-8) => Math.abs(a - b) <= e * Math.max(Math.abs(a), Math.abs(b), 1e-30);

// Only the Z80 and some memory
function cpuOf(cells, widths) {
  const mem = new Uint8Array(65536); mem.set(program, 0x5000); mem.set(sheet(cells, widths), 0x9400);
  const cpu = new Z80({ read: (a) => mem[a], write: (a, v) => { mem[a] = v; }, input: () => 0xff, output: () => {}, intVector: () => 0xff });
  const call = (n, set = {}) => { Object.assign(cpu, set); cpu.sp = 0x7eff - 1; mem[cpu.sp] = 0; mem[cpu.sp + 1] = 0x46; cpu.pc = S(n); let T = 0; while (cpu.pc !== 0x4600) { T += cpu.step(); if (T > 3e9) throw new Error(n + ' hangs'); } return T; };
  call('findend'); if (cpu.f & 1) throw new Error('not a sheet'); return { mem, cpu, call };
}
function records(mem) {
  const out = {}; for (let p = 0x9400 + 40; mem[p]; p += mem[p]) { const n = String.fromCharCode(65 + mem[p + 1]) + (mem[p + 2] + 1); if (out[n]) throw new Error('twice: ' + n); let t = ''; for (let q = p + 11; mem[q]; q++) t += String.fromCharCode(mem[q]); if (t.length + 12 !== mem[p]) throw new Error('length of ' + n); out[n] = { type: mem[p + 3], form: mem[p + 4], state: mem[p + 5], v: value(mem.slice(p + 6, p + 11)), t, p }; } return out;
}
const STATE = ['', 'ERROR', 'DIV 0', 'BIG', 'VALUE', 'LOOP', 'LOST'];

if (part('sums')) {
  let seed = 7; const rnd = (n) => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return (seed >> 8) % n; };
  const base = { A1: '12.5', A2: '-3', A3: '0', A4: '1000000', A5: 'word', A6: '0.001', B1: '7', B2: '2', B3: '', B4: '99.99' }, val = { A1: 12.5, A2: -3, A3: 0, A4: 1e6, A5: 0, A6: 0.001, B1: 7, B2: 2, B3: 0, B4: 99.99 };
  // formulas made at random, together with their answer
  const gen = (d) => {
    const k = rnd(d > 0 ? 12 : 2); if (k === 0) { const n = [rnd(20), rnd(1000) / 10, rnd(90000)][rnd(3)]; return [String(n), n]; } if (k === 1) { const c = Object.keys(val)[rnd(10)]; return [['', '$'][rnd(2)] + c[0] + ['', '$'][rnd(2)] + c.slice(1), val[c]]; }
    const [a, x] = gen(d - 1), [b, y] = gen(d - 1), sp = ['', ' '][rnd(2)];
    if (k < 4) return [`(${a})${sp}+${sp}(${b})`, x + y]; if (k < 6) return [`(${a})-(${b})`, x - y]; if (k < 8) return [`(${a})*(${b})`, x * y]; if (k === 8) return [`(${a})/(${b})`, y === 0 ? NaN : x / y];
    if (k === 9) return [`IF(${a}<${b},${a},${b})`, isNaN(x + y) ? NaN : x < y ? x : y]; if (k === 10) return [`-(${a})`, -x]; return [`MAX(${a},${b},A1)`, Math.max(x, y, 12.5)];
  };
  const list = []; while (list.length < 1500) { const [t, v] = gen(3); if (t.length < 95) list.push([t, v]); }
  const fixed = [['1+2*3', 7], ['2^10', 1024], ['2^3^2', 512], ['-2^2', -4], ['2^-1', 0.5], ['2^0.5', Math.SQRT2], ['1.01^360', 1.01 ** 360], ['50%', 0.5], ['200*15%', 30], ['(1+15%)*10', 11.5], ['A1>B1', 1], ['A1<>A1', 0], ['A1>=12.5', 1], ['1<=0', 0], ['SUM(A1:B6)', 12.5 - 3 + 1e6 + 0.001 + 7 + 2 + 99.99], ['SUM(B6:A1)', 1000118.491], ['COUNT(A1:B6)', 8], ['AVERAGE(A1:A3,B1)', 16.5 / 4], ['MIN(A1:B6)', -3], ['MAX(A1:B4)', 1e6], ['SUM(1,2,SUM(3,4),A1:A2)', 19.5], ['ROUND(2.345,2)', 2.35], ['ROUND(-2.345,1)', -2.3], ['ROUND(1234,-2)', 1200], ['INT(-1.5)', -2], ['ABS(A2)', 3], ['SQR(2)', Math.SQRT2], ['IF(A3=0,0,A1/A3)', 0], ['IF(1,2,1/0)', 2], ['IF(0,1/0,3)', 3], ['1E3+1', 1001], ['1.5e-3', 0.0015], ['  A1  ', 12.5], ['A5+1', 1], ['Z99', 0], ['0^0', 1]];
  const wrong = [['1/0', 2], ['A1/A3', 2], ['1E30*1E30', 3], ['SQR(-1)', 4], ['(-2)^0.5', 4], ['AVERAGE(A5)', 0], ['AVERAGE(A5:A5)', 2], ['#+1', 6], ['SUM(#:A1)', 6], ['SUM(A1:#)', 6], ['1+', 1], ['', 1], ['(1', 1], ['1)', 1], ['A0', 1], ['A100', 1], ['AA1', 1], ['FOO(1)', 1], ['1 2', 1], ['IF(1,2)', 1], ['SUM()', 1], ['((((((((((((1))))))))))))', 1]];
  const x = cpuOf(base), ask = (t) => { const s = '=' + t.toUpperCase(); x.mem.fill(0, 0x4d00, 0x4e00); x.mem.set(Buffer.from(s), 0x4d00); x.mem[S('dry')] = 0; const T = x.call('eval', { ix: 0x4d01 }); const f = [0, 1, 2, 3].map((i) => x.mem[S('FA') + 1 + i]); const e = x.mem[S('FA') + 5]; return { bad: x.cpu.a, v: e ? (x.mem[S('FA') + 6] & 128 ? -1 : 1) * (f[3] * 2 ** 24 + f[2] * 65536 + f[1] * 256 + f[0]) * 2 ** (e - 160) : 0, T }; };
  let T = 0; for (const [t, v] of [...fixed, ...list]) { const g = ask(t); T += g.T; const big = Math.max(1, ...(t.match(/[\d.]+/g) || []).map(Number)); if (!isFinite(v) || Number.isNaN(v)) ok(g.bad === 2, t, g); else ok(g.bad === 0 && (near(g.v, v) || Math.abs(g.v - v) < 1e-7 * Math.max(big, 1e6)), t + ' = ' + v, g); }
  for (const [t, b] of wrong) ok(ask(t).bad === b, t + ' is wrong', ask(t));
  console.log(`${list.length} formulas, ${(T / list.length / 3500).toFixed(1)} ms each`);
  // waiting for each other, in the worst order
  const c = {}; for (let i = 1; i < 99; i++) c['C' + i] = `=C${i + 1}+1`; c.C99 = '5'; c.D1 = '=E1'; c.E1 = '=D1+1'; c.F1 = '=1/0'; c.G1 = '=F1+1'; c.H1 = '=IF(0,F1,4)'; const y = cpuOf(c), t = y.call('recalc'), r = records(y.mem);
  ok(r.C1.v === 103 && r.C50.v === 54, 'a chain of 99', r.C1); ok(r.D1.state === 5 && r.E1.state === 5, 'a loop', [r.D1, r.E1]); ok(r.F1.state === 2 && r.G1.state === 2 && r.H1.v === 4, 'mistakes travel'); console.log(`the worst chain: ${(t / 3.5e6).toFixed(1)} s`);
}

if (part('looks')) {
  const show = (v, form, w) => { const x = cpuOf({ A1: [String(v)] }); const p = 0x9400 + 40; x.mem[p + 4] = form; x.mem[S('fw')] = w; x.call('numtext', { h: p >> 8, l: p & 255 }); let t = ''; for (let q = S('OUT'); x.mem[q]; q++) t += String.fromCharCode(x.mem[q]); return t; };
  const commas = (s) => s.replace(/^(\d+)/, (m) => m.replace(/\B(?=(\d{3})+$)/g, ','));
  for (const v of [0, 1, 0.5, 12.345, 999.995, 1234.5, 0.04, 1234567.891, 99999, 0.004, 16777216, 4000000000]) for (const s of ['', '-']) for (let d = 0; d < 5; d++) for (const f of [0, 16, 128, 144]) {
    const e = (Math.round(v * 10 ** d + 1e-7) / 10 ** d).toFixed(d), z = Number(e) === 0; if (v * 10 ** d > 4e9) continue;
    const w = (s && !z ? '-' : '') + (f & 16 ? '`' : '') + (f & 128 ? commas(e) : e); ok(show(s + v, f + d + 1, 24) === w, `${s}${v} with ${d} decimals, ${f}`, [show(s + v, f + d + 1, 24), w]);
  }
  for (const [v, f, w, t] of [['0.175', 10, 8, '17.5%'], ['1', 9, 8, '100%'], ['3.14159', 0, 8, '3.14159'], ['3.14159265', 0, 8, '3.141593'], ['1234567.89', 0, 8, '1234568'], ['12345678', 0, 8, '12345678'], ['123456789', 0, 8, '########'], ['0.00012345', 0, 8, '0.000123'], ['-0.00012345', 0, 8, '-0.00012'], ['1234.5', 3, 6, '######'], ['1234.5', 3, 7, '1234.50'], ['2.0000001', 0, 8, '2'], ['-0.5', 0, 8, '-0.5'], ['5000000000', 0, 14, '5E9'], ['5000000000', 1, 14, '##############'], ['0', 0, 8, '0']]) ok(show(v, f, w) === t, `${v} as ${t}`, show(v, f, w));
}

// ---- the whole program ----
const machines = []; const frames = (m, n) => { while (n--) m.runFrame(); }, push = (m, k) => { m.ram[0x4003 + m.ram[0x4013]] = typeof k === 'number' ? k : k.charCodeAt(0); m.ram[0x4013] = (m.ram[0x4013] + 1) & 15; };
const type = (m, s) => { for (const c of s) { push(m, c === '\n' ? 13 : c); frames(m, 4); } };
const rows = (m) => Array.from({ length: 24 }, (_, y) => { let s = ''; for (let x = 0; x < 40; x++) s += String.fromCharCode(m.iris.vram[0x3800 + (y * 40 + x) * 2]); return s; });
const idle = (m) => { let n = 0; do { m.runFrame(); if (++n > 3000) throw new Error('never ready: ' + rows(m).join('\n')); } while (!(m.cpu.halted && m.ram[0x4013] === m.ram[0x4014])); return n; };
const UP = 0x1e, DOWN = 0x1f, LEFT = 0x1c, RIGHT = 0x1d, F = (n) => 0x80 + n, CTRL = (c) => c.charCodeAt(0) & 31;
const key = (m, k, mod) => { if (mod) m.keyboard.press(mod); if (mod) frames(m, 2); push(m, k); const n = idle(m); if (mod) { m.keyboard.release(mod); frames(m, 2); } return n; };
const word = (m, s) => { for (const c of s) key(m, c === '\n' ? 13 : c); };
const go = (m, c) => { key(m, CTRL('G')); word(m, c + '\n'); }, put = (m, c, t) => { go(m, c); word(m, t + '\n'); };
function start(cells, widths, printer) { const m = new Aurora(rom, { printer }); machines.push(m); frames(m, 200); type(m, 'HIMEM &5000\nMODE 0\n'); frames(m, 30); m.ram.set(program, 0x5000); type(m, 'CALL &5000\n'); frames(m, 60); idle(m); if (cells) { m.ram.set(sheet(cells, widths), 0x9400); m.ram[0x7a00] = 2; m.ram[0x7a01] = 1; key(m, F(4)); word(m, 'q'); frames(m, 40); m.ram[0x7a00] = 2; m.ram[0x7a01] = 1; type(m, 'CALL &5003\n'); frames(m, 60); idle(m); } return m; }

if (part('use')) {
  let m = start(); ok(rows(m)[0].startsWith(' LEDGER  SHEET') && rows(m)[23].startsWith('Type a word'), 'it starts', rows(m)); pic(m, 'empty');
  word(m, 'Tea\n12.5\n3\n=a2*a3\n'); let r = records(m.ram); ok(r.A1.type === 1 && r.A2.v === 12.5 && r.A4.t === '=A2*A3' && r.A4.v === 37.5, 'typing', r); ok(rows(m)[6].slice(3, 12) === '    37.5 ', 'the answer on the screen', rows(m)[6]); ok(rows(m)[0].includes('SHEET*'), 'changed');
  put(m, 'A3', '4'); ok(records(m.ram).A4.v === 50, 'it works it out again'); go(m, 'A4'); key(m, F(2)); word(m, '+1'); ok(rows(m)[1].startsWith('A4  =A2*A3+1'), 'F2', rows(m)[1]); word(m, '\n'); ok(records(m.ram).A4.v === 51, 'changed with F2');
  word(m, '=1+*2\n'); ok(rows(m)[23].startsWith('I do not understand'), 'a mistake', rows(m)[23]); key(m, 27); ok(!records(m.ram).A5, 'ESC leaves it');
  put(m, 'C1', 'A text that is longer than its cell'); ok(rows(m)[3].slice(21).trimEnd() === 'A text that is lon', 'it runs on', rows(m)[3]); put(m, 'D1', '5'); ok(rows(m)[3].slice(21, 39) === 'A text t       5 ' + ' ' || rows(m)[3].slice(21, 30).startsWith('A text th'), 'and is cut off', rows(m)[3]);
  put(m, 'B1', '17.5%'); put(m, 'B2', '`3'); put(m, 'B3', '-4'); ok(rows(m)[3].slice(12, 21) === '   17.5% ' && rows(m)[4].slice(12, 21) === '   `3.00 ', 'percent and pounds', rows(m).slice(3, 5)); key(m, F(5)); word(m, 'w'); key(m, RIGHT); key(m, RIGHT); key(m, 13); ok(m.ram[0x9400 + 7 + 1] === 11, 'wider');
  go(m, 'Z99'); ok(rows(m)[22].startsWith('99') && rows(m)[2].includes('Z'), 'the far corner', rows(m)[22]); for (let i = 0; i < 25; i++) key(m, UP); ok(rows(m)[3].startsWith('74'), 'walking up scrolls', rows(m)[3]);
  key(m, F(1)); ok(rows(m)[7].includes('AVERAGE'), 'help'); pic(m, 'help'); key(m, 27); key(m, F(4)); pic(m, 'files'); key(m, 27);
  for (const [n, x] of Object.entries(EXAMPLES)) { m = start(x.cells, x.widths); const v = records(m.ram); ok(rows(m)[23].startsWith('Here it is') && Object.values(v).every((c) => c.state === 0), n + ' has no mistakes', Object.entries(v).filter(([, c]) => c.state)); pic(m, n.toLowerCase()); if (n === 'LOAN') { const i = 0.145 / 12; ok(near(v.C8.v, 349 * i / (1 - (1 + i) ** -24), 1e-7), 'the loan', v.C8.v); } if (n === 'CHIPS') { for (let i = 0; i < 6; i++) key(m, DOWN); key(m, DOWN, 'ShiftLeft'); key(m, DOWN, 'ShiftLeft'); key(m, RIGHT, 'ShiftLeft'); pic(m, 'chosen'); } if (n === 'HOUSE') { let q = 0; for (let i = 0; i < 10; i++) q = Math.max(q, key(m, DOWN)); console.log('a step takes', q, 'frames; a new number', (put(m, 'B4', '1'), 0) || (go(m, 'B4'), word(m, '612.40'), key(m, 13)), 'frames'); } }
}

if (part('print')) {
  const out = (cells, widths, f) => { const p = printerOf(), m = start(cells, widths, p); key(m, F(4)); push(m, 'p'); if (f) f(m, p); let n = 0; frames(m, 5); while (!p.idle || !m.cpu.halted) { m.runFrame(); if (++n > 9000) throw new Error('it prints for ever'); } return { m, p, pages: read(p), n }; };
  for (const [n, x] of Object.entries(EXAMPLES)) {
    const { m, pages, n: t } = out(x.cells, x.widths), l = pages[0]; ok(pages.length === 1 && l[0].startsWith('S H E E T') || l[0].replace(/ /g, '').startsWith('SHEET'), n + ': the name', l[0]);
    key(m, 27); const seen = rows(m).slice(3, 23).map((q) => q.slice(3)); let same = true; seen.forEach((q, i) => { const w = [0, 1, 2, 3, 4].reduce((a, c) => (a + m.ram[0x9407 + c] <= 37 ? a + m.ram[0x9407 + c] : a), 0); if ((l[i + 2] || '').padEnd(80).slice(0, w).trimEnd() !== q.slice(0, w).trimEnd()) { same = false; console.log(JSON.stringify([q, l[i + 2]])); } });
    ok(same, n + ' on paper is what you see'); console.log(`${n}: ${(t / 50).toFixed(0)} s`); if (n === 'HOUSE') console.log(l.join('\n').trimEnd());
  }
  const big = {}; for (let r = 1; r < 100; r++) big['A' + r] = 'row ' + r; big.Z99 = '26'; big.J1 = 'ten'; const { pages } = out(big); ok(pages.length === 8 && pages[0][61] === 'row 60' && pages[1][0] === 'row 61' && pages.slice(0, 7).flat().filter((q) => /^row/.test(q)).length === 99, 'long and wide sheets', [pages.length, pages.map((q) => q[0])]); ok(pages[2][2].includes('ten') && pages.flat().some((q) => q.trim() === '26'), 'the columns behind', pages.map((q) => q[2]));
  for (let r = 1; r < 100; r++) for (const c of 'BCDEFG') big[c + r] = 'row ' + r; const s = out(big, undefined, (m) => { frames(m, 150); m.keyboard.press('Escape'); frames(m, 6); m.keyboard.release('Escape'); }); ok(s.pages.length < 8 && rows(s.m)[23].startsWith('F1'), 'ESC stops it', rows(s.m)[23]);
  const m = start({ A1: '1' }); key(m, F(4)); key(m, 'p'); ok(rows(m)[23].startsWith('Is there a printer'), 'no printer', rows(m)[23]); key(m, 27); ok(rows(m)[3].slice(3, 12).trim() === '1', 'and on we go', rows(m)[3]);
}

// ---- a robot next to a sheet in JavaScript ----
for (const no of [1, 2, 3]) if (part('robot' + no)) {
  let seed = no * 977; const rnd = (n) => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return (seed >> 8) % n; };
  const m = start(); let mine = {}, clip = null; const nm = (r, c) => String.fromCharCode(65 + c) + (r + 1);
  const REF = /(?<![\d.])(\$?)([A-Z])(\$?)(\d\d?)/g; const words = ['Coal', 'Tea', "'5", 'Rent B4'];
  const text = () => { const k = rnd(6), a = () => ['', '$'][rnd(2)] + nm(0, rnd(6)) .slice(0, 1) + ['', '$'][rnd(2)] + (rnd(12) + 1); return k === 0 ? words[rnd(4)] : k < 3 ? String(rnd(5000) / 10) : k === 3 ? `=${a()}+${a()}*2` : k === 4 ? `=SUM(A${rnd(12) + 1}:C${rnd(12) + 1})` : `=IF(${a()}>5,${a()},1E2)`; };
  const move = (t, dr, dc) => t[0] !== '=' ? t : t.replace(REF, (_, x, c, y, r) => { const R = y ? r - 1 : r - 1 + dr, C = x ? c.charCodeAt(0) - 65 : c.charCodeAt(0) - 65 + dc; return R < 0 || R > 98 || C < 0 || C > 25 ? '#' : x + String.fromCharCode(65 + C) + y + (R + 1); });
  const line = (t, row, at, ins) => { if (t[0] !== '=') return t; const n = (s) => { const q = /(\$?)([A-Z])(\$?)(\d+)/.exec(s); return row ? q[4] - 1 : q[2].charCodeAt(0) - 65; }, mk = (s, v) => s.replace(/(\$?)([A-Z])(\$?)(\d+)/, (_, x, c, y, r) => x + (row ? c : String.fromCharCode(65 + v)) + y + (row ? v + 1 : r)); const lim = row ? 98 : 25;
    return t.replace(/(?<![\d.])\$?[A-Z]\$?\d\d?(:\$?[A-Z]\$?\d\d?)?/g, (s) => { const p = s.split(':'), v = p.map(n); if (ins) return p.map((q, i) => (v[i] >= at ? (v[i] === lim ? '#' : mk(q, v[i] + 1)) : q)).join(':'); if (p.length === 1) return v[0] === at ? '#' : v[0] > at ? mk(s, v[0] - 1) : s; if (v[0] === at && v[1] === at) return '#'; return mk(p[0], v[0] > at ? v[0] - 1 : v[0]) + ':' + mk(p[1], v[1] >= at ? v[1] - 1 : v[1]); }); };
  const pos = (n) => [n.slice(1) - 1, n.charCodeAt(0) - 65];
  for (let step = 0; step < 110; step++) {
    const k = rnd(12), r = rnd(12), c = rnd(6), here = nm(r, c); go(m, here); let what = '';
    if (k < 6) { const t = text(); word(m, t + '\n'); mine[here] = t; what = here + ' ' + t; }
    else if (k === 6) { key(m, 8); delete mine[here]; what = 'del ' + here; }
    else if (k < 10) { const h = rnd(3), w = rnd(3); for (let i = 0; i < h; i++) key(m, DOWN, 'ShiftLeft'); for (let i = 0; i < w; i++) key(m, RIGHT, 'ShiftLeft'); key(m, CTRL('C')); const R = rnd(14), C = rnd(8), h2 = h ? 0 : rnd(3); go(m, nm(R, C)); for (let i = 0; i < h2; i++) key(m, DOWN, 'ShiftLeft'); key(m, CTRL('V'));
      const old = { ...mine }, rowsTo = h ? h : h2; for (let i = 0; i <= rowsTo; i++) for (let j = 0; j <= w; j++) { const f = nm(r + (h ? i : 0), c + j), t = nm(R + i, C + j); if (old[f] === undefined) delete mine[t]; else mine[t] = move(old[f], R + i - r - (h ? i : 0), C - c); } what = `copy ${here} +${h},${w} to ${nm(R, C)} +${h2}`; if (!h && h2 && R <= r && r <= R + h2 && C !== c && Math.abs(C - c) <= w) { mine = Object.fromEntries(Object.entries(records(m.ram)).map(([n, q]) => [n, q.t])); } }
    else { const ins = rnd(2), row = rnd(2); key(m, F(5)); word(m, ins ? 'i' : 'd'); word(m, row ? 'r' : 'c'); const n = {}, a = row ? r : c; for (const [q, t] of Object.entries(mine)) { const p = pos(q), i = row ? 0 : 1; if (!ins && p[i] === a) continue; if (p[i] >= a) p[i] += ins ? 1 : -1; n[nm(...p)] = line(t, row, a, ins); } mine = n; what = `${ins ? 'insert' : 'delete'} ${row ? 'row' : 'column'} at ${here}`; }
    const got = records(m.ram), A = Object.entries(got).map(([n, q]) => n + q.t).sort().join('|'), B = Object.entries(mine).map(([n, t]) => n + t).sort().join('|'); ok(A === B, `robot ${no}, step ${step}: ${what}`, [A.split('|').filter((q) => !B.split('|').includes(q)), B.split('|').filter((q) => !A.split('|').includes(q))]); if (A !== B) break;
    let bad = null; for (const [n, q] of Object.entries(got)) { const [y, x] = pos(n), i = 0x7f00 + (y * 26 + x) * 2; if ((m.ram[i] | m.ram[i + 1] << 8) !== q.p) bad = n; } ok(!bad, 'the index after ' + what, bad);
  }
  // the screen drawn bit by bit is the same as drawn at once
  const v1 = rows(m).slice(2, 23).join('\n'); key(m, F(1)); key(m, 27); ok(rows(m).slice(2, 23).join('\n') === v1, 'the screen is right', [v1]); pic(m, 'robot' + no);
}

if (part('tape')) {
  const until = (m, c, max, what) => { let f = 0; while (!c()) { m.runFrame(); if (++f > max) throw new Error(what + '\n' + rows(m).join('\n')); } };
  const tape = new Tape(); tape.loadATB(fs.readFileSync(path.join(ROOT, 'tapes', 'ledger.atb'))); const m = new Aurora(rom, { tape }), up = () => rows(m)[0].startsWith(' LEDGER ') && rows(m)[23].trim(); frames(m, 200);
  tape.play(); type(m, 'LOAD ""\n'); frames(m, 20); until(m, () => !tape.motor, 3000, 'the loader'); frames(m, 5); type(m, 'RUN\n'); until(m, up, 9000, 'Ledger loads'); frames(m, 20);
  for (const n of ['HOUSE', 'LOAN']) { tape.rewind(); tape.play(); key(m, F(4)); word(m, 'l'); for (let i = 0; i < 8; i++) key(m, 8); word(m, n); push(m, 13); frames(m, 60); until(m, up, 9000, n); frames(m, 30); const g = records(m.ram); ok(rows(m)[23].startsWith('Here it is') && Object.entries(EXAMPLES[n].cells).every(([k, c]) => g[k].t === String([].concat(c)[0])), n + ' from tape', rows(m)[23]); }
  put(m, 'C3', '500'); const want = records(m.ram); tape.eject(); tape.record(); key(m, F(4)); word(m, 'n'); for (let i = 0; i < 8; i++) key(m, 8); word(m, 'MINE\n'); push(m, 'S'); until(m, () => /any key/i.test(rows(m).join('')), 900, 'SAVE asks'); type(m, ' '); frames(m, 100); until(m, up, 9000, 'saved'); frames(m, 30); ok(rows(m)[23].startsWith('The sheet is saved') && !rows(m)[0].includes('*'), 'saved', rows(m)[23]);
  key(m, F(4)); word(m, 'x'); ok(Object.keys(records(m.ram)).length === 0, 'a new sheet'); tape.stop(); tape.rewind(); tape.play(); key(m, F(4)); word(m, 'l'); word(m, 'MINE'); push(m, 13); frames(m, 60); until(m, up, 9000, 'MINE'); frames(m, 30); ok(JSON.stringify(records(m.ram)) === JSON.stringify(want), 'and back again');
  key(m, F(4)); push(m, 'q'); frames(m, 60); ok(rows(m).join('').includes('Ready'), 'Q: BASIC', rows(m)); type(m, 'PRINT 6*7\n'); frames(m, 20); ok(rows(m).join('').includes(' 42') || rows(m).join('').includes('42'), 'BASIC still works');
}
if (process.env.STACK) for (const m of machines) { let a = S('TX') + 144; while (!m.ram[a] && a < 0x7f00) a++; console.log('stack free', a - S('TX') - 144); }
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
