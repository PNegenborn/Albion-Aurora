// Tests for IT STILL CAN'T: is every byte of the film on the screen, in time?
// Usage: node tools/test-stillcant.js [--part film1|film2|end|disc]
'use strict';
const fs = require('fs');
const path = require('path');
const Aurora = require('../emu/js/aurora.js');
const FD1 = require('../emu/js/disc.js');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'tapes', 'stillcant');
const bytes = (...f) => new Uint8Array(fs.readFileSync(path.join(ROOT, ...f)));
const rom = bytes('rom', 'aurora.rom'), dos = bytes('rom', 'carts', 'fd1.rom'), reel = bytes('tapes', 'stillcant', 'reel.bin'), { sym, code } = require('./stillcant.js').assembled();
let pass = 0, fail = 0; const ok = (c, name, got) => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (got !== undefined ? ': got ' + JSON.stringify(got) : '')); } };
const at = process.argv.indexOf('--part'), part = (p) => at < 0 || process.argv[at + 1] === p;
const frames = (m, n) => { for (let i = 0; i < n; i++) m.runFrame(); };
const type = (m, t) => { for (const c of t) { while (((m.ram[0x4013] + 1) & 15) === m.ram[0x4014]) m.runFrame(); m.ram[0x4003 + m.ram[0x4013]] = c.charCodeAt(0); m.ram[0x4013] = (m.ram[0x4013] + 1) & 15; } };
const screen = (m) => { let t = ''; for (let i = 0; i < 960; i++) t += String.fromCharCode(m.iris.vram[0x3800 + i * 2]); return t; };
function start(revision) {
  const fd = new FD1(); fd.insert(FD1.Disc.fromAFD(bytes('discs', 'stillcant.afd')));
  const m = new Aurora(rom, { revision, cartridge: dos, device: fd }); frames(m, 250); type(m, 'LOAD "STILL"\r'); frames(m, 250); type(m, 'RUN\r');
  return { m, fd };
}
const begun = (m) => { for (let f = 0; f < 1500 && m.cpu.im !== 2; f++) m.runFrame(); };

// The same film, unpacked by somebody else: what should the video memory be after every sector?
const N = reel.length / 512;
class Film {
  constructor(vram) { this.vram = vram; this.riders = []; }
  settle() { const r = this.riders; r.push(0); for (let i = 0; r[i]; i += r[i] + 1) { const a = r[i + 1] | r[i + 2] << 8; for (let j = 0; j < r[i] - 2; j++) this.vram[a + j & 0x3fff] = r[i + 3 + j]; } this.riders = []; }
  sector(s) {
    const d = reel.subarray(s * 512, s * 512 + 512), v = this.vram; let p = 0;
    for (;;) {
      const op = d[p++]; if (op === 0 || op === 132) return;
      if (op < 128) { let a = (d[p] | d[p + 1] << 8) & 0x3fff; p += 2; for (let i = 0; i < op * 2; i++) v[a++] = d[p++]; }
      else if (op === 129) p += 1 + d[p] * 2;
      else if (op === 130) p++;
      else if (op === 131) p += 16;
      else if (op === 133) { let a = (d[p] | d[p + 1] << 8) & 0x3fff; const pair = (d[p + 2] & 31) << 3 | d[p + 3] >> 5, dot = (b) => b ? pair & 15 : pair >> 4; p += 4; for (let y = 0; y < 8; y++) { const r = d[p++]; this.riders.push(d[p++]); for (let x = 7; x > 0; x -= 2) v[a++] = dot(r >> x & 1) << 4 | dot(r >> (x - 1) & 1); } }
      else throw new Error(`a wrong byte in sector ${s}: ${op}`);
    }
  }
}
for (const rev of [2, 1]) if (part('film' + rev)) {
  const { m, fd } = start(rev), vram = new Uint8Array(0x4000), film = new Film(vram); let read = 0, lost = 0, missing = 0, wrong = 0, first = null, begin = 0, end = 0, live = false, now = 0, over = false;
  const done = fd.done.bind(fd); fd.done = (t, b = 0) => { if (live && !fd.typeOne) { read++; const st = fd.status | b; if (st & 16) missing++; if (st & 4 && !over) lost++; } return done(t, b); };
  const st = m.cpu.step.bind(m.cpu); m.cpu.step = () => {
    const pc = m.cpu.pc; if (pc === sym.sync) over = true; else if (pc === sym.play) over = false;      // what is left of a sector after its end is not for us
    if (pc === sym['play.done']) {      // the riders of the last sector are in their places: now everything must be right
      if (!live) { live = true; begin = m.clock(); } if (now === 0) { vram.fill(0); vram[0x3f80] = 0xd0; } film.settle();    // it begins black; then come the riders of the sector before
      let bad = 0; for (let i = 0; i < 0x4000; i++) if (vram[i] !== m.iris.vram[i]) bad++;
      if (bad) { wrong++; first ??= [read, bad]; }
      film.sector(now);
    }
    const r = st(); return r; };
  const wr = fd.output.bind(fd); fd.output = (port, v, t) => { if (port === 0x80 && (v & 0xe0) === 0x80) now = (fd.head - 2) * 18 + fd.side * 9 + fd.sector - 1; return wr(port, v, t); };
  begun(m); for (let f = 0; f < 1900; f++) { m.runFrame(); if (read === N && !end) end = m.clock(); }
  ok(read > N + 50, `rev ${rev}: the film goes round`, read); ok(!lost, `rev ${rev}: no byte comes too late`, lost); ok(!missing, `rev ${rev}: every sector is found`, missing);
  ok(!wrong, `rev ${rev}: the video memory is right after every sector`, [wrong, first]); const secs = (end - begin) / 3.5e6; ok(secs > 32.5 && secs < 33.5, `rev ${rev}: no turn of the disc is missed`, secs);
  console.log(`film, rev ${rev}: ${read} sectors compared, once round in ${secs.toFixed(2)} s`);
}
if (part('end')) for (const wait of [40, 400, 1111]) {
  const { m } = start(2), buf = new Float32Array(882), run = m.runFrame.bind(m); m.runFrame = () => { run(); m.ay.render(buf, 882, 44100); }; begun(m); frames(m, wait); m.keyboard.press('Escape'); frames(m, 30); m.keyboard.release('Escape'); frames(m, 60);
  type(m, 'CLS:PRINT 6*7\r'); frames(m, 60); ok(/42 /.test(screen(m)), 'ESC gives BASIC back', wait); ok(m.ay.regs[8] === 0 && m.ay.regs[9] === 0 && m.ay.regs[10] === 0, 'and silence', [...m.ay.regs]);
  type(m, 'CLS:CAT\r'); frames(m, 500); ok(/THE FILM/.test(screen(m)), 'and the disc still works', screen(m).trim().slice(0, 200)); if (wait === 40) console.log(screen(m).replace(/(.{40})/g, '$1\n').trimEnd());
}
if (part('disc')) {
  const { m, fd } = start(2); begun(m); frames(m, 90); const before = Buffer.from(reel); m.keyboard.press('Escape'); frames(m, 30); m.keyboard.release('Escape'); frames(m, 60);
  type(m, 'CLS:SAVE "MINE"\r'); frames(m, 700); const t = screen(m); let same = true; for (let i = 0; i < reel.length / 4608; i++) if (!Buffer.from(fd.disc.tracks[4 + i]).equals(before.subarray(i * 4608, i * 4608 + 4608))) same = false;
  ok(same, 'a SAVE does not write over the film'); console.log(t.trim().replace(/ {3,}/g, ' / ').slice(0, 200));
}
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
