// Tests of the service tests: the SC-1 cartridge and the bench ROM, on good
// boards and on boards with the mistakes that a soldering iron makes.
// Run: node tools/test-service.js [--part good|video|ram|pages|soak] [--picture folder]
'use strict';
const fs = require('fs'), path = require('path');
const Aurora = require('../emu/js/aurora.js');
const file = (n) => new Uint8Array(fs.readFileSync(path.join(__dirname, '..', 'rom', n)));
const ROM = file('aurora.rom'), CART = file('carts/testcard.rom'), BENCH = file('carts/bench.rom');
const arg = (n) => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; };
const only = arg('--part'), pictures = arg('--picture'), part = (n) => !only || only === n;
let pass = 0, fail = 0;
const ok = (good, name, info = '') => { if (good) pass++; else { fail++; console.log('FAIL ' + name + ' ' + (typeof info === 'string' ? info : JSON.stringify(info))); } };

// A board with a mistake: `fault` can change what the chips do.
class Board extends Aurora {
  constructor(rom, opts = {}) { super(rom, opts); this.fault = opts.fault || {}; this.leds = []; this.row = new Float64Array(256);
    const f = this.fault, iris = this.iris, rd = iris.read.bind(iris), wr = iris.write.bind(iris);
    if (f.iris) { iris.read = () => 0xff; }
    if (f.vbit) iris.write = (p, v) => { if ((p & 3) === 0 && (iris.addr & 1) === f.vbit[0]) v &= ~(1 << f.vbit[1]); wr(p, v); };
    if (f.vline !== undefined) { const c = iris.vram; iris.write = (p, v) => { if ((p & 3) === 0) { const a = iris.addr; iris.addr &= ~(1 << f.vline); wr(p, v); iris.addr = (a + 1) & 0x3fff; } else wr(p, v); }; void c; }
    if (f.noint) Object.defineProperty(iris, 'intLine', { get: () => false });
    if (f.stuckint) Object.defineProperty(iris, 'intLine', { get: () => true });
    void rd; }
  touch(a) { this.row[a & 255] = this.clock(); }
  read(a) { const f = this.fault; if (!f) return super.read(a);
    const own = (a < 0x4000 && this.romOn) || (a >= 0xc000 && this.expOn && this.expRom);
    if (f.rows256) {                        // only 128 rows are refreshed by the Z80, by R: bit 7 of R stays
      if (!own) { const r = a & 255; if ((r & 128) !== (this.cpu.r & 128) && this.clock() - this.row[r] > 3500 * 1000) return 0; }
      this.touch(a); }
    if (own) return super.read(a);
    if (f.line !== undefined) a &= ~(1 << f.line);
    let v = this.ram[a]; if (f.bit !== undefined && a >= (f.from || 0) && a <= (f.to || 0xffff)) v &= ~(1 << f.bit); if (f.norAM) v = 0xff; return v; }
  write(a, v) { const f = this.fault; if (f && f.line !== undefined) a &= ~(1 << f.line); if (f && f.rows256) this.touch(a); this.ram[a] = v; }
  output(port, v) { if ((port & 0xff) === 0 && this.leds && !!(v & 4) !== !!this.capsLed) this.leds.push([this.clock(), v >> 2 & 1]); super.output(port, v); }
  input(port) { const p = port & 0xff, f = this.fault; if (p === 0x20 && f && f.stuckkey && (this.kbRow ?? 15) === 4) return super.input(port) & ~1;
    if (p === 0x40 && f && f.loop) return 0x7f | (this.tape.lastOut ? 0x80 : 0); return super.input(port); }
}
const run = (m, n) => { for (let i = 0; i < n; i++) { m.runFrame(); for (const [, r, v] of m.ay.pending) m.ay.apply(r, v); m.ay.pending.length = 0; } };
const line = (m, y) => { let s = ''; for (let x = 0; x < 40; x++) s += String.fromCharCode(m.iris.vram[y * 80 + x * 2]); return s; };
const attr = (m, y, x) => m.iris.vram[y * 80 + x * 2 + 1];
const screen = (m) => Array.from({ length: 24 }, (_, y) => line(m, y)).join('\n');
const until = (m, text, max = 1200) => { for (let i = 0; i < max; i += 5) { run(m, 5); if (screen(m).includes(text)) return i; } return -1; };
const tap = (m, k, n = 6) => { m.keyboard.press(k); run(m, n); m.keyboard.release(k); run(m, 4); };
// how often does the light blink before it takes a rest?
const blinks = (m) => { m.leds.length = 0; run(m, 700); const on = m.leds.filter((l) => l[1]).map((l) => l[0]), g = []; let n = 0; on.forEach((t, i) => { n++; if (i + 1 < on.length && on[i + 1] - t > 3500 * 700) { g.push(n); n = 0; } }); return g[g.length - 1]; };
const picture = (m, name) => { if (!pictures) return; run(m, 2); const { WIDTH: w, HEIGHT: h } = m.iris.constructor, b = Buffer.alloc(w * h * 3); m.iris.frame.forEach((c, i) => { b[i * 3] = c & 255; b[i * 3 + 1] = c >> 8 & 255; b[i * 3 + 2] = c >> 16 & 255; }); fs.writeFileSync(path.join(pictures, `sv-${name}.ppm`), Buffer.concat([Buffer.from(`P6 ${w} ${h} 255\n`), b])); };
const bench = (fault) => new Board(BENCH, { fault });
const cart = (fault) => { const m = new Board(ROM, { cartridge: CART, fault }); run(m, 300); return m; };

if (part('good')) for (const [name, m] of [['bench', bench()], ['cartridge', cart()]]) {
  if (name === 'cartridge') { ok(m.iris.regs[0] === 5, 'the card first'); tap(m, 'KeyT'); }
  const t = until(m, 'over and over'); ok(t > 0 && t < 900, name + ' reaches the menu', t);
  const s = screen(m); ok((s.match(/ ok /g) || []).length === 8 && !s.includes('BAD'), name + ': all is well', '\n' + s); picture(m, name);
  m.pressReset(); run(m, 5); m.releaseReset(); run(m, 5); ok(screen(m).includes('over and over'), name + ': RESET does no harm');
}
if (part('video')) {
  ok(blinks(bench({ iris: 1 })) === 1, 'IRIS dead: 1'); ok(blinks(bench({ vbit: [0, 3] })) === 2, 'even chip: 2'); ok(blinks(bench({ vbit: [1, 6] })) === 3, 'odd chip: 3');
  for (const a of [0, 1, 7, 13]) { const b = blinks(bench({ vline: a })); ok(b === 2 || b === 3, 'video address line ' + a, b); }
  const m = bench({ noint: 1 }); until(m, 'over and over'); ok(/picture +BAD/.test(screen(m)) && /a line +BAD/.test(screen(m)), 'no interrupts', '\n' + screen(m));
  const q = bench({ stuckint: 1 }); ok(until(q, 'over and over') > 0 && /picture +BAD/.test(screen(q)), 'an interrupt that is stuck');
}
if (part('ram')) {
  const bits = (m) => Array.from({ length: 8 }, (_, i) => attr(m, 7, 12 + i * 2) === 0x37 ? i : -1).filter((i) => i >= 0).join('');
  for (const b of [0, 5, 7]) { const m = bench({ bit: b }); until(m, 'WRONG'); run(m, 5); ok(bits(m) === String(b), 'chip ' + b, bits(m)); if (b === 5) { picture(m, 'chip'); ok(blinks(m) === 4, 'four blinks'); } }
  { const m = bench({ bit: 2, to: 0x3fff }); until(m, 'WRONG'); run(m, 5); ok(bits(m) === '2' && blinks(m) === 5, 'only behind the ROM: 5', bits(m)); }
  { const m = bench({ norAM: 1 }); until(m, 'WRONG'); run(m, 5); ok(bits(m) === '01234567' && screen(m).includes('All eight'), 'no RAM at all', '\n' + screen(m)); }
  for (const a of [0, 7, 8, 13]) { const m = bench({ line: a }); ok(until(m, 'WRONG') > 0, 'address line ' + a); }
  { const m = bench({ rows256: 1 }); until(m, 'WRONG'); run(m, 5); ok(screen(m).includes('Rows 128 to 255'), 'the 4164 with 256 rows', '\n' + screen(m)); picture(m, 'rows'); }
  { const m = cart({ bit: 4, from: 0xc000 }); tap(m, 'KeyT'); until(m, 'WRONG'); run(m, 5); ok(bits(m) === '4', 'the cartridge finds RAM behind itself', bits(m)); }
}
if (part('pages')) {
  const m = bench({ loop: 1 }); until(m, 'over and over'); run(m, 10); const { MAP } = require('../emu/js/keyboard.js');
  tap(m, 'Digit1'); { const names = [4, 9, 13].map((y) => line(m, y).trim()); ok(/^\\ +Z/.test(names[1]) && /^SPC UP/.test(names[2]) && /AUR$/.test(names[2]), 'the names', names); } ok(screen(m).includes('79 keys to go'), 'the key page (1 is seen already?)', line(m, 15) );
  const seen = new Set(['Digit1']); m.keyboard.press('KeyQ'); run(m, 3); ok(attr(m, 6, 4) === 0x40, 'Q is down'); picture(m, 'keys'); m.keyboard.release('KeyQ');
  for (const k of Object.keys(MAP)) { tap(m, k, 3); seen.add(k); } ok(/ 0 keys to go/.test(line(m, 15)), 'every key', line(m, 15));
  m.ay.portA = 0xff & ~9; run(m, 3); ok(attr(m, 17, 12) === 0x40 && attr(m, 17, 24) === 0x40 && attr(m, 17, 16) === 0x18, 'joystick up and right', [12, 16, 20, 24].map((x) => attr(m, 17, x))); m.ay.portA = 0xff;
  m.pressReset(); run(m, 3); ok(attr(m, 19, 12) === 0x40, 'RESET'); m.releaseReset(); run(m, 3); ok(attr(m, 19, 12) === 0x12, 'RESET seen');
  tap(m, 'Escape', 85); ok(screen(m).includes('over and over'), 'ESC goes back');
  tap(m, 'Digit2'); const heard = new Set(); for (let i = 0; i < 450; i++) { run(m, 1); const r = m.ay.regs; heard.add([r[7], r[8], r[9], r[10]].join()); } ok(heard.size >= 7, 'six sounds', [...heard]); tap(m, 'Escape', 20); ok(m.ay.regs[8] + m.ay.regs[9] + m.ay.regs[10] === 0, 'silent again');
  run(m, 5); tap(m, 'Digit3'); run(m, 5); const c = [0, 4, 8, 12].map((y) => [5, 15, 25, 35].map((x) => m.iris.regs[16 + (attr(m, y, x) >> 4)])); ok(JSON.stringify(c) === '[[0,16,32,48],[0,4,8,12],[0,1,2,3],[0,21,42,63]]', 'the ladders', c); picture(m, 'colours'); tap(m, 'Escape', 10);
  run(m, 5); tap(m, 'Digit5'); m.keyboard.press('KeyT'); run(m, 60); const n = parseInt(line(m, 5).slice(20)); ok(n > 1500 && n < 3000, 'MIC to EAR', n); console.log('MIC to EAR: ' + n); m.keyboard.release('KeyT'); run(m, 40); ok(parseInt(line(m, 5).slice(20)) === 0, 'and nothing'); m.keyboard.press('KeyM'); run(m, 30); ok(m.tape.motor === 1, 'motor'); m.keyboard.release('KeyM'); run(m, 30); ok(m.tape.motor === 0, 'motor off'); ok(line(m, 14).includes('busy'), 'no printer');
  const got = []; let last = 0; m.printer = { powerOn() {}, sync() {}, busy: 0, put(b) { got.push(b); last = b; } }; run(m, 20); ok(line(m, 14).includes('ready'), 'printer ready'); tap(m, 'KeyP', 15); ok(String.fromCharCode(...got).startsWith('Albion Aurora service test 0123456789\r\n') && last === 10, 'prints'); picture(m, 'socket'); tap(m, 'Escape', 30);
  run(m, 5); tap(m, 'Digit4'); run(m, 60); ok(m.iris.regs[0] === 5, 'the test card'); tap(m, 'KeyT'); ok(until(m, 'over and over') > 0, 'and back');
  const s = bench({ stuckkey: 1 }); until(s, 'over and over'); run(s, 130); tap(s, 'Digit3'); ok(s.iris.regs[17] === 16, 'a key that is stuck');
  const j = bench(); until(j, 'over and over'); run(j, 10); j.ay.portA = 0xef; run(j, 3); j.ay.portA = 0xff; run(j, 5); ok(screen(j).includes('keys to go'), 'the fire button');
}
if (part('soak')) {
  const m = bench(); until(m, 'over and over'); run(m, 10); tap(m, 'Digit6'); const t = until(m, 'mistake:    0002', 1900); ok(t > 0, 'two rounds', '\n' + screen(m));
  m.fault = { bit: 1 }; until(m, 'WRONG'); run(m, 5); ok(/mistake: +000[23]/.test(screen(m)), 'the count of good rounds', '\n' + screen(m)); picture(m, 'soak');
  const e = cart(); tap(e, 'KeyT'); until(e, 'over and over'); run(e, 10); tap(e, 'Digit6'); e.keyboard.press('Escape'); ok(until(e, 'joystick 1 takes', 1200) > 0, 'ESC stops it');
}
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
