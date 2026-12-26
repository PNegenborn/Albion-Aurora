// Tests for ONE MORE GO: every byte of the film, every note, and every coin.
// Usage: node tools/test-onemore.js [--part film1|film2|rounds|music|coins|end|disc]
'use strict';
process.env.FILM = 'onemore';
const fs = require('fs');
const path = require('path');
const Aurora = require('../emu/js/aurora.js');
const FD1 = require('../emu/js/disc.js');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'tapes', 'onemore');
const bytes = (...f) => new Uint8Array(fs.readFileSync(path.join(ROOT, ...f)));
const rom = bytes('rom', 'aurora.rom'), dos = bytes('rom', 'carts', 'fd1.rom'), reel = bytes('tapes', 'onemore', 'reel.bin'), { sym, code } = require('./stillcant.js').assembled();
let pass = 0, fail = 0; const ok = (c, name, got) => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (got !== undefined ? ': got ' + JSON.stringify(got) : '')); } };
const at = process.argv.indexOf('--part'), part = (p) => at < 0 || process.argv[at + 1] === p;
const frames = (m, n) => { for (let i = 0; i < n; i++) m.runFrame(); };
const type = (m, t) => { for (const c of t) { while (((m.ram[0x4013] + 1) & 15) === m.ram[0x4014]) m.runFrame(); m.ram[0x4003 + m.ram[0x4013]] = c.charCodeAt(0); m.ram[0x4013] = (m.ram[0x4013] + 1) & 15; } };
const screen = (m) => { let t = ''; for (let i = 0; i < 960; i++) t += String.fromCharCode(m.iris.vram[0x3800 + i * 2]); return t; };
function start(revision) {
  const fd = new FD1(); fd.insert(FD1.Disc.fromAFD(bytes('discs', 'onemore.afd')));
  const m = new Aurora(rom, { revision, cartridge: dos, device: fd }); frames(m, 250); type(m, 'LOAD "ONE"\r'); frames(m, 250); type(m, 'RUN\r');
  return { m, fd };
}
const begun = (m) => { for (let f = 0; f < 1500 && m.cpu.im !== 2; f++) m.runFrame(); };

const Z = require('./onemore-scenes.js'), M = require('./onemore-music.js');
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

// watch the drive: are there bytes that nobody fetched in time?
function watch(m, fd) { const w = { read: 0, lost: 0, missing: 0, over: true, live: false }, done = fd.done.bind(fd); fd.done = (t, b = 0) => { if (w.live && !fd.typeOne) { w.read++; const s = fd.status | b; if (s & 16) w.missing++; if (s & 4 && !w.over) w.lost++; } return done(t, b); }; return w; }
for (const rev of [2, 1]) if (part('film' + rev)) {
  const { m, fd } = start(rev), vram = new Uint8Array(0x4000), film = new Film(vram), w = watch(m, fd); let wrong = 0, first = null, now = 0, seen = 0;
  const wr = fd.output.bind(fd); fd.output = (port, v, t) => { if (port === 0x80 && (v & 0xe0) === 0x80) now = (fd.head - 2) * 18 + fd.side * 9 + fd.sector - 1; return wr(port, v, t); };
  const st = m.cpu.step.bind(m.cpu); m.cpu.step = () => { const pc = m.cpu.pc; if (pc === sym.sync) w.over = true; else if (pc === sym.play) w.over = false;
    if (pc === sym['play.done']) { w.live = true; seen++; if (now === 0) { vram.fill(0); vram.set(Z.coins(), 0x3e00); } film.settle(); let bad = 0; for (let i = 0; i < 0x3f80; i++) if (vram[i] !== m.iris.vram[i]) bad++; if (bad) { wrong++; first ??= [now, bad]; } film.sector(now); } return st(); };
  begun(m); frames(m, 1750); ok(seen > N, `rev ${rev}: once round`, seen); ok(!wrong, `rev ${rev}: the video memory is right after every sector`, [wrong, first]); ok(!w.lost && !w.missing, `rev ${rev}: no byte too late, no sector missed`, [w.lost, w.missing]); console.log(`film, rev ${rev}: ${seen} sectors compared`);
}
if (part('rounds')) {
  const { m, fd } = start(2), w = watch(m, fd), begin = [], pals = [], last = []; let r = -1, open = true;
  const st = m.cpu.step.bind(m.cpu); m.cpu.step = () => { const pc = m.cpu.pc; if (pc === sym.sync) w.over = true; else if (pc === sym.play) { w.over = false; w.live = true; } else if (pc === sym.m_start) { begin.push(m.clock()); r = m.ram[sym.round]; pals.push([r]); } else if (pc === sym.again) last.push(m.clock()); return st(); };
  begun(m); for (let f = 0; f < 5250; f++) { m.runFrame(); if (f % 400 === 100) pals.at(-1).push([...m.iris.regs.slice(16, 32)].join()); }
  ok(pals.map((p) => p[0]).slice(0, 4).join() === '0,1,2,0', 'three rounds, and then the first again', pals.map((p) => p[0])); ok(!w.lost && !w.missing, 'no byte too late in any round', [w.lost, w.missing]);
  const long = last.slice(0, 3).map((t, i) => (t - begin[i]) / 3.5e6); ok(long.every((s) => s > 32.5 && s < 33.8), 'no turn of the disc is missed', long); ok(new Set(pals.slice(0, 3).map((p) => p[1])).size === 3, 'each round in its own colours'); console.log('rounds of', long.map((s) => s.toFixed(2)).join(', '), 's');
}
if (part('music')) { // the same tunes, played by somebody else
  const { m } = start(2), regs = [], now = new Uint8Array(16), st = m.cpu.step.bind(m.cpu), out = m.ay.writeData.bind(m.ay), pick = m.ay.select.bind(m.ay); let reg = 0; m.ay.select = (v) => { reg = v & 15; return pick(v); }; m.ay.writeData = (v, t) => { now[reg] = v; return out(v, t); }; m.cpu.step = () => { if (m.cpu.pc === sym.m_turn && regs.length) regs.at(-1).push([...now]); else if (m.cpu.pc === sym.m_start) regs.push([]); return st(); }; begun(m); frames(m, 5200);
  M.ROUNDS.forEach((R, r) => { const all = R.tunes.flatMap((t) => M.bars(M.TUNES[t])), v = [0, 1, 2].map(() => ({ ins: 'off', at: 0, note: 0, pos: 0 })); let wrong = 0, first = null, peak = 0; const got = regs[r].slice(1), n = Math.min(got.length, 1470);
    for (let k = 0; k < n; k++) { const bar = Math.floor(k / 80), row = Math.floor(k / 5) % 16, want = []; let mix = 0x3f; if (k % 80 === 0) v.forEach((x) => { x.pos = 0; });
      v.forEach((x, c) => { if (k % 5 === 0) { const p = all[bar][c]; for (;;) { const b = p[x.pos++]; if (b >= 128) { x.next = M.names[b - 128]; continue; } if (b) { x.ins = x.next; x.at = 0; x.note = b + R.up; } break; } }
        const I = M.INS[x.ins], len = I.length - 1; if (x.at >= len) x.at -= I[len]; const [f, s] = I[x.at++]; want.push([8 + c, f & 15]); if (f & 32) mix &= ~(8 << c); if (f & 16) want.push([6, s]); else { mix &= ~(1 << c); const q = M.period(x.note + s); want.push([c * 2, q & 255], [c * 2 + 1, q >> 8]); } });
      for (const [q, val] of [...want, [7, mix]]) if ((got[k][q] & (q === 6 ? 31 : 255)) !== val && !(q === 7 && (got[k][7] & 63) === val)) { wrong++; first ??= [k, q, val, got[k][q]]; } peak = Math.max(peak, got[k][8] & 15); }
    ok(n >= 1470, `round ${r + 1}: the music goes on to the end`, n); ok(!wrong, `round ${r + 1}: every turn of the player`, [wrong, first]); }); console.log('music:', M.ROUNDS.map((r) => r.tunes.join(' ')).join(' | '));
}
if (part('coins')) {
  const { m } = start(2); begun(m); let most = 0, sweeps = 0, was = false, odd = 0, base = m.ram[sym.round]; for (let f = 0; f < 1600; f++) { m.runFrame(); const v = m.iris.vram, at = 0x3f80, line = new Uint8Array(192); let n = 0; for (let s = 0; s < 32 && v[at + s * 4] !== 0xd0; s++) { const y = v[at + s * 4] + 1 & 255; if (y < 192) { n++; for (let i = 0; i < 16 && y + i < 192; i++) line[y + i]++; if (v[at + s * 4 + 2] < 240 || !(v[at + s * 4 + 3] & 1)) odd++; } } most = Math.max(most, ...line); if (n > 4 && !was) sweeps++; was = n > 4; }
  ok(most === 4, 'never more than four sprites on a line', most); ok(sweeps >= 7, 'the coins sweep past at the cuts', sweeps); ok(!odd, 'a sprite is always a coin', odd);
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
