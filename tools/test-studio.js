// Tests for Aurora Studio and the LP-1: every tool with the keys and with the
// pen, undo, mirrors, the glass, the palette, saving on tape and on disc, and
// the picture that shows itself.
// Usage: node tools/test-studio.js [--part tools|pen|panel|fill|speed|tape|disc] [--picture folder]
'use strict';
const fs = require('fs'), path = require('path');
const Aurora = require('../emu/js/aurora.js'), Tape = require('../emu/js/tape.js'), LightPen = require('../emu/js/pen.js'), FD1 = require('../emu/js/disc.js');
const { picture } = require('./program.js'), { PAL, pictures, FILE } = require('./studio.js');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'tapes', 'studio'), read = (...p) => new Uint8Array(fs.readFileSync(path.join(ROOT, ...p))), rom = read('rom', 'aurora.rom'), code = new Uint8Array(fs.readFileSync(path.join(DIR, 'game.bin')));
const sym = {}; for (const l of fs.readFileSync(path.join(DIR, 'game.sym'), 'utf8').split('\n')) { const [a, n] = l.split(' '); if (n) sym[n] = parseInt(a, 16); }
const arg = (n, d) => { const i = process.argv.indexOf(n); return i < 0 ? d : process.argv[i + 1]; }, part = (n) => arg('--part', n) === n, folder = arg('--picture');
let pass = 0, fail = 0; const ok = (c, name, got) => { if (c) pass++; else if (fail++ < 14) console.log('FAIL ' + name + (got === undefined ? '' : ': ' + JSON.stringify(got))); };
class Studio {
  constructor(opts = {}) { this.pen = opts.pen ? new LightPen() : null; this.m = new Aurora(rom, { pen: this.pen, tape: opts.tape, device: opts.device, cartridge: opts.device ? read('rom', 'carts', 'fd1.rom') : null }); this.run(opts.device ? 300 : 230); if (opts.bare) return; this.keys('HIMEM &5000\r'); this.run(20); this.m.ram.set(code, 0x5000); this.keys('CALL &5000\r'); this.run(60); if (!opts.panel) { this.keys('\x1b'); this.run(30); } }
  run(n) { while (n--) this.m.runFrame(); }
  keys(t) { for (const ch of t) { if (ch === '\x1b') { this.hold('Escape', 4); this.run(3); continue; } const r = this.m.ram; while (((r[0x4013] + 1) & 15) === r[0x4014]) this.run(1); r[0x4003 + r[0x4013]] = ch.charCodeAt(0); r[0x4013] = (r[0x4013] + 1) & 15; this.run(4); } }
  hold(k, n) { this.m.keyboard.press(k); this.run(n); this.m.keyboard.release(k); this.run(4); }
  w(n) { const a = sym['v_' + n]; return this.m.ram[a] | this.m.ram[a + 1] << 8; } set(n, v) { const a = sym['v_' + n]; this.m.ram[a] = v & 255; this.m.ram[a + 1] = v >> 8 & 255; }
  to(x, y) { this.set('cx', x); this.set('cy', y); this.run(2); }
  dot(x, y) { const b = this.m.ram[0x9000 + y * 64 + (x >> 1)]; return x & 1 ? b & 15 : b >> 4; }
  seen(x, y) { const b = this.m.iris.vram[y * 64 + (x >> 1)]; return x & 1 ? b & 15 : b >> 4; }
  count(c) { let n = 0; for (let y = 0; y < 192; y++) for (let x = 0; x < 128; x++) if (this.dot(x, y) === c) n++; return n; }
  same() { let n = 0; for (let i = 0; i < 12288; i++) if (this.m.ram[0x9000 + i] !== this.m.iris.vram[i]) n++; return n; }
  shot(n) { if (folder) { this.run(1); picture(this.m, path.join(folder, 'as-' + n + '.png')); } }
  // the pen, in dots of the picture; down on the way
  draw(points) { points.forEach(([x, y], i) => { this.pen.move(x * 2 + 1, y); if (!i) this.pen.press(false, true); this.run(3); }); this.pen.press(false, false); this.idle(); }
  tap(x, y) { this.pen.move(x * 2 + 1, y); this.run(2); this.pen.press(false, true); this.run(3); this.pen.press(false, false); this.run(8); }
  // busy = the program has not come for its new frame
  idle(max = 5000) { let i = 0, calm = 0; this.run(3); while (i++ < max && calm < 4) { this.run(1); calm = this.m.ram[sym.newframe] ? 0 : calm + 1; } return i; }
}
if (part('tools')) {
  const s = new Studio(); ok(s.count(15) === 24576, 'a clean white sheet', s.count(15)); ok(s.same() === 0, 'and on the screen', s.same());
  s.to(20, 20); s.hold('ArrowRight', 3); ok(s.w('cx') === 21, 'one press, one dot', s.w('cx')); s.keys('1'); s.to(20, 20);
  s.m.keyboard.press('Space'); s.run(5); for (let i = 0; i < 30; i++) { s.set('cx', 20 + i); s.run(2); } s.m.keyboard.release('Space'); s.run(6); ok(Array.from({ length: 30 }, (_, i) => s.dot(20 + i, 20)).every((c) => c === 0), 'a line with the pen'); ok(s.count(0) === 30, 'and nothing else', s.count(0)); ok(s.same() === 0, 'screen and memory the same', s.same());
  s.keys('U'); s.run(30); ok(s.count(0) === 0, 'undo', s.count(0)); s.keys('U'); s.run(30); ok(s.count(0) === 30, 'and back', s.count(0)); s.keys('N'); s.run(30); ok(s.count(15) === 24576, 'a new sheet', s.count(15));
  const drag = (k, a, b) => { s.keys(k); s.to(...a); s.hold('Space', 5); s.to(...b); s.idle(); if (k === 'O') s.shot('band'); s.hold('Space', 5); s.idle(); };
  drag('K', [10, 10], [29, 39]); ok(s.count(0) === 20 * 30, 'a block', s.count(0)); s.keys('N'); s.run(20); drag('K', [29, 39], [10, 10]); ok(s.count(0) === 600, 'a block backwards', s.count(0)); ok(s.same() === 0, 'the dashed line has gone', s.same());
  s.keys('N'); s.run(20); drag('B', [10, 10], [29, 39]); ok(s.count(0) === 2 * 20 + 2 * 28, 'a box', s.count(0));
  s.keys('N'); s.run(20); drag('J', [20, 20], [59, 99]); const area = Math.PI * 20 * 40; ok(Math.abs(s.count(0) - area) < area * 0.04, 'a disc', [s.count(0), area]); s.keys('N'); s.run(20); drag('O', [20, 20], [59, 99]); ok(s.count(0) > 120 && s.count(0) < 260, 'an oval', s.count(0)); ok(s.same() === 0, 'an oval leaves no dashes', s.same());
  s.to(40, 60); s.keys('F'); s.set('ink', 9); s.hold('Space', 5); s.idle(); s.run(20); ok(s.count(9) > area * 0.85 && s.count(9) < area, 'fill stays inside the oval', s.count(9)); ok(s.same() === 0, 'fill on the screen', s.same());
  s.keys('N'); s.run(20); s.set('ink', 0); s.set('mix', 2); drag('K', [0, 0], [63, 63]); ok(s.count(0) === 2048, 'half and half', s.count(0)); s.set('mix', 4); drag('K', [64, 64], [127, 191]); ok([9, 10, 11, 12, 13, 14].every((c) => s.count(c) > 1000), 'a rainbow', [9, 10, 11, 12, 13, 14].map((c) => s.count(c))); s.set('mix', 0);
  s.keys('N'); s.run(20); s.keys('MMM'); ok(s.w('mirror') === 3, 'both mirrors'); s.keys('D'); s.to(10, 10); s.hold('Space', 5); ok([[10, 10], [117, 10], [10, 181], [117, 181]].every(([x, y]) => s.dot(x, y) === 0) && s.count(0) === 4, 'four times', s.count(0)); s.keys('M');
  s.keys('N'); s.run(20); s.keys('2T'); s.to(10, 50); s.hold('Space', 6); s.keys('Hi'); s.run(20); s.keys('\x1b'); s.run(10); const n = s.count(0); ok(n > 25 && n < 64 && s.same() === 0, 'letters', n); s.keys('D');
  s.keys('N'); s.run(20); drag('K', [10, 10], [19, 19]); drag('C', [8, 8], [21, 21]); s.to(80, 100); s.hold('Space', 5); s.run(20); ok(s.count(0) === 200, 'cut and stamp', s.count(0)); ok(s.dot(8, 8) === 15, 'the paper stays clear');
  s.keys('SX'); s.set('mix', 0); s.to(64, 150); s.hold('Space', 40); ok(s.count(0) > 230, 'the spray can', s.count(0));
  s.keys('Z'); s.run(20); ok(s.w('zoom') === 1, 'the glass'); { let bad = 0; for (let y = 0; y < 192; y++) for (let x = 0; x < 128; x++) if (s.seen(x, y) !== s.dot(s.w('zx') + (x >> 2), s.w('zy') + (y >> 2))) bad++; ok(bad === 0, 'four times as large', bad); }
  s.keys('D1'); s.set('ink', 9); s.hold('Space', 6); { let bad = 0; for (let y = 0; y < 192; y++) for (let x = 0; x < 128; x++) if (s.seen(x, y) !== s.dot(s.w('zx') + (x >> 2), s.w('zy') + (y >> 2))) bad++; ok(bad === 0 && s.count(9) === 1, 'drawing under the glass', [bad, s.count(9)]); } s.shot('glass'); s.keys('Z'); s.run(20); ok(s.same() === 0, 'and out again', s.same());
  s.keys('G'); s.run(3); const cols = new Set(); for (let i = 0; i < 60; i++) { cols.add(s.m.iris.regs[25]); s.run(1); } ok(cols.size === 6, 'glow', cols.size); s.keys('G'); s.run(3); ok(s.m.iris.regs[25] === PAL[9], 'glow off: the old colours', s.m.iris.regs[25]);
}
if (part('pen')) {
  const s = new Studio({ pen: true }); s.keys('3'); s.draw([[20, 40], [30, 60], [50, 60], [90, 30]]); ok(s.dot(30, 60) === 0 && s.dot(70, 45) === 0, 'drawing with the pen'); ok(s.same() === 0, 'screen and memory', s.same());
  { s.keys('1'); s.pen.move(21, 140); s.pen.press(false, true); s.pen.move(181, 160); s.pen.press(false, false); s.run(3); s.idle(); ok(s.dot(10, 140) === 0 && s.dot(90, 160) === 0 && s.dot(50, 150) === 0, 'a flick within one frame'); s.keys('3'); }
  s.keys('K'); s.draw([[60, 90], [70, 95], [99, 129]]); ok(s.dot(60, 90) === 0 && s.dot(99, 129) === 0 && s.dot(80, 110) === 0 && s.dot(100, 130) === 15, 'a block, hold and let go');
  s.pen.press(true, true); s.run(4); s.pen.press(true, false); s.run(20); ok(s.w('panel') === 1, 'the button on the side is the panel'); s.tap(9 * 8 + 3, 158); ok(s.w('ink') === 9, 'a pot', s.w('ink')); s.pen.move(3 * 16 + 5, 158); s.run(2); s.pen.press(true, true); s.run(4); s.pen.press(true, false); s.run(8); ok(s.w('paper') === 3 && s.w('panel') === 1, 'the paper with the side button', s.w('paper'));
  for (let i = 0; i < 10; i++) { s.tap(i * 12 + 5, 145); ok(s.w('tool') === i, 'button ' + i, s.w('tool')); } s.tap(122, 145); ok(s.w('mirror') === 1, 'mirror button'); s.tap(122, 145); s.tap(122, 145); s.tap(122, 145); s.tap(6, 169); ok(s.w('size') === 3, 'size button', s.w('size')); s.tap(25, 169); ok(s.w('mix') === 1, 'mix button'); s.tap(70, 169); ok(s.w('glow') === 1, 'glow button'); s.tap(70, 169); s.shot('panel');
  s.tap(60, 60); s.run(20); ok(s.w('panel') === 0 && s.same() === 0, 'pressing above the panel puts it away', s.same()); s.pen.lift(); const before = s.w('cx'); s.run(10); ok(s.w('cx') === before, 'a pen that sees nothing does nothing');
}
if (part('panel')) {
  const s = new Studio({ pen: true, panel: true }); s.run(20); ok(s.w('panel') === 1, 'it begins with the panel'); s.shot('start'); s.tap(10, 178); s.run(5); s.shot('colours'); s.tap(9 * 8 + 3, 144); s.tap(8 * 4 + 5, 162); ok((s.m.ram[0x8fe9] >> 2 & 3) === 0, 'green nought', s.m.ram[0x8fe9]); s.tap((8 + 15) * 4 + 5, 170); ok(s.m.ram[0x8fe9] === 0x33, 'red and blue', s.m.ram[0x8fe9]); s.run(3); ok(s.m.iris.regs[25] === 0x33, 'at once on the screen'); s.tap(8, 180); ok(s.m.ram[0x8fe9] === PAL[9], 'as new'); s.tap(44, 180); s.run(10);
  { const p = pictures.POT(); for (let y = 0; y < 192; y++) for (let x = 0; x < 128; x += 2) s.m.ram[0x9000 + y * 64 + (x >> 1)] = p[Math.min(191, y + 62) * 128 + x] << 4 | p[Math.min(191, y + 62) * 128 + x + 1]; s.keys('\x1b'); s.idle(); s.keys('\t'); s.idle(); s.tap(5, 145); s.tap(10 * 8 + 3, 158); s.pen.move(200, 96); s.run(3); s.shot('work'); }
  s.tap(92, 178); s.idle(); s.run(60); s.shot('help'); s.keys(' '); s.run(20); ok(s.w('panel') === 1, 'back from help'); s.tap(118, 178); s.run(5); s.keys('Y'); s.run(60); s.keys('PRINT 6*7\r'); s.run(20); ok(s.m.ram[0xe400] === 0 && s.m.cpu.im === 1, 'quit'); s.shot('basic');
  const v = s.m.iris.regs.slice(16); ok(v[15] === 0x3f, 'the palette of BASIC is back', [...v]);
}
if (part('fill')) { // the worst there is: a comb, a chequered sheet and a spiral, against a fill of our own
  const s = new Studio(); const load = (f) => { for (let y = 0; y < 192; y++) for (let x = 0; x < 128; x += 2) { s.m.ram[0x9000 + y * 64 + (x >> 1)] = s.m.iris.vram[y * 64 + (x >> 1)] = f(x, y) << 4 | f(x + 1, y); } s.set('cx', 0); s.set('cy', 0); s.set('tool', 7); s.set('ink', 9); };
  const own = (f) => { const g = Array.from({ length: 192 }, (_, y) => Array.from({ length: 128 }, (_, x) => f(x, y))), t = g[0][0], q = [[0, 0]]; let n = 0; const done = new Set(); while (q.length) { const [x, y] = q.pop(); if (x < 0 || y < 0 || x > 127 || y > 191 || g[y][x] !== t || done.has(y * 128 + x)) continue; done.add(y * 128 + x); n++; q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); } return n; };
  const cases = { empty: () => 15, comb: (x, y) => (x % 2 && y < 190 ? 1 : 15), rows: (x, y) => (y % 2 && x !== (y % 4 === 1 ? 127 : 0) ? 1 : 15), dots: (x, y) => (x % 2 && y % 2 ? 1 : 15), noise: (x, y) => ((x * 7919 + y * 104729 + (x * y) * 31) % 97 < 34 ? 1 : 15) };
  for (const [n, f] of Object.entries(cases)) { load(f); s.hold('Space', 6); const t = s.idle(20000); if (n === 'dots') ok(s.count(9) > 9000 && s.count(9) <= own(f) && s.count(1) === 6144, 'more corners than the list holds: a hole, but no harm', [s.count(9), own(f)]); else ok(s.count(9) === own(f), 'fill: ' + n, [s.count(9), own(f)]); console.log(`fill ${n}: ${(t / 50).toFixed(1)} s`); ok(s.same() === 0, 'on the screen too: ' + n, s.same()); }
}
if (part('speed')) { // does the pen keep up with a quick hand? how long until the line has caught up
  const s = new Studio({ pen: true }); for (const size of ['1', '2', '3', '4', '5']) { s.keys('N' + size); s.run(20); s.pen.move(20, 20); s.run(3); s.pen.press(false, true); let worst = 0; for (let i = 0; i < 100; i++) { s.pen.move(20 + i * 2, 20 + (i * 1.4 | 0)); s.run(1); worst = Math.max(worst, Math.abs(s.pen.x / 2 - s.w('cx'))); } s.pen.press(false, false); s.run(10); ok(worst < 26, 'size ' + size + ' keeps up', worst); console.log(`size ${size}: at most ${worst} dots behind`); }
}
const wait = (s, f, what, max = 30000) => { for (let i = 0; !f(); i++) { if (i > max) { ok(false, what); return; } s.run(1); } ok(true, what); };
const up = (s) => s.m.cpu.im === 2 && s.m.iris.regs[0] === 0x27;
if (part('tape')) {
  const tape = new Tape(); tape.loadATB(read('tapes', 'studio.atb')); const s = new Studio({ bare: true, tape }); tape.play(); s.keys('LOAD ""\r'); s.run(20); wait(s, () => !tape.motor, 'the loader'); s.run(20); s.keys('RUN\r'); wait(s, () => up(s), 'the program comes up'); s.run(60); s.keys('\x1b'); s.run(20);
  s.keys('\tL'); s.run(10); s.keys('\x1b'); // the example pictures, by name, from the panel
  s.set('ux', 55); s.set('uy', 178); s.run(5); s.keys('\t'); s.run(30); s.set('ux', 55); s.set('uy', 178); s.hold('Space', 5); s.keys('POT\r'); s.run(20); wait(s, () => up(s) && s.dot(64, 100) !== 15, 'the picture POT from tape'); s.run(40); const p = pictures.POT(); let bad = 0; for (let y = 0; y < 192; y++) for (let x = 0; x < 128; x++) if (s.dot(x, y) !== p[y * 128 + x]) bad++; ok(!bad && s.same() === 0, 'every dot', [bad, s.same()]); s.shot('pot');
}
if (part('disc')) {
  const d = new FD1(), file = path.join(ROOT, 'discs', 'studio.afd'); if (!fs.existsSync(file)) console.log('no disc yet'); else { d.insert(FD1.Disc.fromAFD(read('discs', 'studio.afd'))); const s = new Studio({ bare: true, device: d }); s.run(60); s.keys('LOAD "STUDIO"\r'); s.run(150); s.keys('RUN\r'); wait(s, () => up(s), 'from disc', 3000); s.idle(); s.keys('\x1b'); s.idle();
    s.keys('J'); s.set('ink', 9); s.to(20, 20); s.hold('Space', 5); s.to(90, 150); s.idle(); s.hold('Space', 5); s.idle(); s.shot('sun'); const n = s.count(9); s.m.ram[0x8fe9] = 0x1f;
    const panel = (x, y) => { s.keys('\t'); s.idle(); s.set('ux', x); s.set('uy', y); s.run(3); s.hold('Space', 5); }; panel(36, 178); s.keys('SUN\r'); s.run(100); s.shot('saving'); wait(s, () => up(s), 'back from SAVE', 3000); s.idle(); ok(s.count(9) === n && s.same() === 0, 'the picture is still there', s.count(9)); s.keys('N'); s.run(30); s.m.ram[0x8fe9] = 0; panel(55, 178); s.keys('SUN\r'); s.run(100); wait(s, () => up(s), 'back from LOAD', 3000); s.idle(); ok(s.count(9) === n && s.m.ram[0x8fe9] === 0x1f, 'and the picture and its colours come back', [n, s.count(9), s.m.ram[0x8fe9]]);
    panel(118, 178); s.keys('Y'); s.run(100); s.keys('NEW\r'); s.run(10); s.keys('10 HIMEM &8F80:MODE 3:LOAD "MILL" CODE\r20 CALL &8F80:GOTO 20\rRUN\r'); s.run(700); const p = pictures.MILL(); let bad = 0; for (let y = 0; y < 192; y++) for (let x = 0; x < 128; x++) if (s.seen(x, y) !== p[y * 128 + x]) bad++; ok(bad === 0, 'a picture in your own program', bad); s.shot('own'); }
}
console.log(`${pass} passed, ${fail} failed`); process.exitCode = fail ? 1 : 0;
