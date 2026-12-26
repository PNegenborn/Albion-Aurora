// Tests for IT CAN'T DO THAT: is every colour in its place, and does nothing
// ever come too late?
// Usage: node tools/test-cantdo.js [--part tape|plasma|towers|tunnel|solid|long|end|disc]
'use strict';
const fs = require('fs');
const path = require('path');
const Aurora = require('../emu/js/aurora.js');
const Iris = require('../emu/js/iris.js');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'tapes', 'cantdo');
const rom = new Uint8Array(fs.readFileSync(path.join(ROOT, 'rom', 'aurora.rom'))), code = fs.readFileSync(path.join(DIR, 'demo.bin')), tables = fs.readFileSync(path.join(DIR, 'tables.bin')), sym = {};
for (const l of fs.readFileSync(path.join(DIR, 'demo.sym'), 'utf8').split('\n')) { const [a, n] = l.split(' '); if (n) sym[n] = parseInt(a, 16); }
let pass = 0, fail = 0; const ok = (c, name, got) => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (got !== undefined ? ': got ' + JSON.stringify(got) : '')); } };
const at = process.argv.indexOf('--part'), part = (p) => at < 0 || process.argv[at + 1] === p;
const frames = (m, n) => { for (let i = 0; i < n; i++) m.runFrame(); };
const type = (m, t) => { for (const c of t) { while (((m.ram[0x4013] + 1) & 15) === m.ram[0x4014]) m.runFrame(); m.ram[0x4003 + m.ram[0x4013]] = c.charCodeAt(0); m.ram[0x4013] = (m.ram[0x4013] + 1) & 15; } };
const tap = (m, k) => { m.keyboard.press(k); frames(m, 6); m.keyboard.release(k); frames(m, 60); };
const clock = (m) => m.ram[sym.clock] | m.ram[sym.clock + 1] << 8;
function start(revision, n) { const m = new Aurora(rom, { revision }); frames(m, 200); type(m, 'HIMEM &5000\r'); frames(m, 5); m.ram.set(code, 0x5000); m.ram.set(tables, 0); type(m, 'CALL &5000\r'); frames(m, 80); for (let i = 0; i < n; i++) tap(m, 'Space'); ok(m.ram[sym.which] === n, 'part ' + n, m.ram[sym.which]); return m; }
// which palette register every dot of the picture has, whatever its colour is
function registers(m) { const i = new Iris(2); i.vram.set(m.iris.vram); i.regs.set(m.iris.regs); for (let k = 0; k < 16; k++) i.regs[16 + k] = k; const out = []; for (let y = 0; y < 192; y++) { i.renderLine(y); out.push(i.rowIdx.slice(32, 288)); } return out; }
const RGB = new Map([...Iris.RGBA].map((v, i) => [v, i]));
const seen = (m, x, y) => RGB.get(m.iris.frame[(y + 24) * Iris.WIDTH + x + 32]);

if (part('plasma')) for (const rev of [2, 1]) {
  const m = start(rev, 0), reg = registers(m); let wrong = 0, late = 0; const all = new Set();
  for (let f = 0; f < 400; f++) {
    const c = clock(m); m.runFrame(); if (clock(m) !== c + 1) late++;
    if (f % 8) continue;
    // in four lines every one of the nine registers has one colour, from edge to edge
    for (let row = 0; row < 44; row++) { const got = Array(10).fill(-1); for (let y = row * 4; y < row * 4 + 4; y++) for (let x = 0; x < 256; x++) { const r = reg[y][x]; if (r < 1 || r > 9) continue; const s = seen(m, x, y); all.add(s); if (got[r] < 0) got[r] = s; else if (got[r] !== s) wrong++; } }
  }
  ok(!wrong, `rev ${rev}: no dot of the plasma has the colour of another row`, wrong); ok(!late, `rev ${rev}: fifty pictures a second`, late); ok(all.size >= 34, `rev ${rev}: colours of plasma`, all.size);
  console.log(`plasma, rev ${rev}: ${all.size} colours besides the letters`);
}
if (part('towers')) for (const rev of [2, 1]) {
  const m = start(rev, 1); let late = 0, off = 0, step = 0, most = 0, last = 0, edge = 0;
  const st = m.cpu.step.bind(m.cpu); m.cpu.step = () => { if (m.cpu.pc === sym['towers.line']) { if (last && Math.abs(m.clock() - last - 224) && m.clock() - last < 3000) off++; const ph = (m.t % 224); if (!step) step = ph; else if (Math.abs(ph - step) > 3) edge++; last = m.clock(); } return st(); };
  for (let f = 0; f < 500; f++) { const c = clock(m); m.runFrame(); if (clock(m) !== c + 1) late++; if (f % 10 === 0) most = Math.max(most, new Set(m.iris.frame).size); }
  ok(!late, `rev ${rev}: fifty pictures a second`, late); ok(!off, `rev ${rev}: a line is a line`, off); ok(!edge, `rev ${rev}: always at the same place in it`, edge); ok(most > 28, `rev ${rev}: colours at once`, most);
  const F = m.iris.frame, W = Iris.WIDTH; ok([0, 10, 23].every((y) => F[y * W + 5] === Iris.RGBA[0]) && F[239 * W + 5] === Iris.RGBA[0], 'the border above and below is quiet');
  console.log(`towers, rev ${rev}: at most ${most} colours in one picture; a line begins at T ${step}`);
}
if (part('tunnel')) for (const rev of [2, 1]) {
  const m = start(rev, 2); let shows = [], was = m.ram[sym.shown], rows = 0;
  for (let f = 0; f < 400; f++) { m.runFrame(); if (m.ram[sym.shown] !== was) { was = m.ram[sym.shown]; shows.push(f); } if (f % 9 === 0) for (let r = 0; r < 38; r++) for (let x = 0; x < 256; x += 4) { if (x > 60 && x < 200) continue; const c = seen(m, x, 16 + r * 4); for (let k = 1; k < 4; k++) if (seen(m, x + k, 16 + r * 4 + k) !== c) rows++; } }
  ok(shows.slice(1).every((f, i) => f - shows[i] === 2), `rev ${rev}: a new picture every second frame`, shows.slice(1).map((f, i) => f - shows[i]).filter((d) => d !== 2)); ok(!rows, `rev ${rev}: every block is four dots by four`, rows);
}
// the solid as it should be: a point is inside a face, or it is not
if (part('solid')) for (const rev of [2, 1]) {
  const m = start(rev, 3); let was = m.ram[sym.shown], last = 0; const shows = [], full = []; const late = [];
  const BUF = 0x3800, draw = sym.o_copy; let holes = 0, pics = 0, size = [1e9, 0];
  const st = m.cpu.step.bind(m.cpu); m.cpu.step = () => {
    if (m.cpu.pc === draw) { // a finished drawing: every line one piece, without holes
      pics++; let dots = 0; for (let y = 0; y < 64; y++) { const l = []; for (let x = 0; x < 64; x++) { const b = m.ram[BUF + y * 32 + (x >> 1)]; l.push(x & 1 ? b & 15 : b >> 4); } const a = l.findIndex((v) => v), z = l.findLastIndex((v) => v); if (a >= 0) for (let x = a; x <= z; x++) { dots++; if (!l[x]) holes++; } if (l.some((v) => v && (v < 5 || v > 11))) holes += 1000; }
      size = [Math.min(size[0], dots), Math.max(size[1], dots)];
    } return st(); };
  let quiet = 0; const F = m.iris.frame, W = Iris.WIDTH;
  for (let f = 0; f < 700; f++) { m.runFrame(); if (m.ram[sym.shown] !== was) { was = m.ram[sym.shown]; if (last) shows.push(f - last); last = f; }
    // the sky is a ribbon from edge to edge: the border has one colour on every line, and the same as last time
    const b = []; for (let y = 0; y < 240; y++) { const c = F[y * W + 2]; for (const x of [0, 9, 20, 31, 289, 300, 319]) if (F[y * W + x] !== c) quiet++; b.push(c); } full.push(b.join()); }
  ok(new Set(full).size === 1 && !quiet, `rev ${rev}: a sky without a tremble`, [new Set(full).size, quiet]);
  ok(shows.filter((d) => d !== 2).length === 0, `rev ${rev}: 25 pictures a second`, shows.filter((d) => d !== 2).length + ' of ' + shows.length);
  ok(!holes, `rev ${rev}: no holes in the solid`, holes); ok(size[0] > 1100 && size[1] < 2200, 'as big as it should be', size); console.log(`solid, rev ${rev}: ${pics} drawings, ${size} dots`);
}
// two minutes without a hand: the music leads, and never misses a beat
if (part('long')) {
  const m = start(2, 0), t0 = m.frameCount; let was = 0, miss = 0, beat = m.ram[sym.beat], when = [], low = 0; const whole = () => { const a = Buffer.from(m.ram.slice(0, 0x3600)); a.fill(0, sym.sides, sym.sides + 128); return a; }, code0 = whole();   // the sides are written all the time
  for (let f = 0; f < 6500; f++) { m.runFrame(); const b = m.ram[sym.beat]; if (b !== (beat + 1) % 48) miss++; beat = b; const w = m.ram[sym.which]; if (w !== was) { when.push([w, m.ram[sym.mbar]]); was = w; } }
  ok(!miss, 'the music goes on, whatever happens', miss); ok(when.map((w) => w[0]).join() === '1,2,3,0' && when.every(([w, b]) => b === w * 16), 'every part begins with its own music', when);
  ok(code0.equals(whole()), 'the tables are still whole');
}
if (part('end')) {
  const m = start(2, 0); for (let i = 1; i < 9; i++) { tap(m, 'Space'); ok(m.ram[sym.which] === i % 4 && m.ram[sym.mbar] >> 4 === i % 4, 'round and round', [i, m.ram[sym.which]]); }
  for (let p = 0; p < 4; p++) { const q = start(2, p); q.keyboard.press('Escape'); frames(q, 10); q.keyboard.release('Escape'); frames(q, 20); type(q, 'MODE 0:PRINT 6*7\r'); frames(q, 60); let t = ''; for (let i = 0; i < 960; i++) t += String.fromCharCode(q.iris.vram[0x3800 + i * 2]); ok(q.cpu.im === 1 && t.includes('42') && t.includes('Ready'), 'ESC leads back to BASIC from part ' + p); }
}
if (part('disc')) {
  const FD1 = require('../emu/js/disc.js'), fd = new FD1(); fd.insert(FD1.Disc.fromAFD(new Uint8Array(fs.readFileSync(path.join(ROOT, 'discs', 'cantdo.afd')))));
  const m = new Aurora(rom, { cartridge: new Uint8Array(fs.readFileSync(path.join(ROOT, 'rom', 'carts', 'fd1.rom'))), device: fd }); frames(m, 250);
  type(m, 'LOAD "CANT"\r'); frames(m, 300); type(m, 'RUN\r'); for (let f = 0; f < 1500 && m.cpu.im !== 2; f++) m.runFrame(); frames(m, 60);
  ok(m.cpu.im === 2 && Buffer.from(m.ram.subarray(0, sym.sides)).equals(tables.subarray(0, sym.sides)), 'the disc loads and starts');
  m.keyboard.press('Escape'); frames(m, 10); m.keyboard.release('Escape'); frames(m, 20); type(m, 'MODE 0:CAT\r'); frames(m, 300); let t = ''; for (let i = 0; i < 960; i++) t += String.fromCharCode(m.iris.vram[0x3800 + i * 2]); ok(t.includes('TABLES'), 'after ESC the drive still works');
}
if (part('tape')) {
  const m = new Aurora(rom); frames(m, 200); m.tape.loadATB(new Uint8Array(fs.readFileSync(path.join(ROOT, 'tapes', 'cantdo.atb')))); m.tape.rewind();
  type(m, 'LOAD ""\r'); frames(m, 10); m.tape.play(); for (let f = 0; f < 2500; f++) { m.runFrame(); if (f > 200 && !m.tape.motor) break; }
  frames(m, 30); type(m, 'RUN\r'); for (let f = 0; f < 14000 && m.cpu.im !== 2; f++) m.runFrame(); frames(m, 60);
  ok(m.cpu.im === 2 && Buffer.from(m.ram.subarray(sym.z_plas0, sym.z_plas0 + 9000)).equals(code.subarray(sym.z_plas0 - 0x5000, sym.z_plas0 - 0x5000 + 9000)) && Buffer.from(m.ram.subarray(0, sym.sides)).equals(tables.subarray(0, sym.sides)), 'the tape loads and starts');
}
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
