// The music of IT CAN'T DO THAT, by Kettle of Roarrr!! An own tune in D minor:
// 64 bars in four parts of sixteen, one for each part of the demo.
//
// The player must be cheap, for the pictures want all the time there is. So the
// music is worked out here, frame by frame, and cut up in rows of six frames.
// Equal rows are kept once. The Aurora only has to look up and copy.
'use strict';
const NAMES = { C: 0, 'C#': 1, Db: 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, Ab: 8, A: 9, Bb: 10, B: 11 };
const num = (s) => { const [, n, o] = /^([A-G][#b]?)(\d)$/.exec(s); return NAMES[n] + 12 * (+o); };
const period = (n) => Math.max(1, Math.min(4095, Math.round(1750000 / 16 / (440 * 2 ** ((n - 57) / 12)))));
const CHORD = { Dm: [2, [0, 3, 7]], Bb: [10, [0, 4, 7]], Gm: [7, [0, 3, 7]], A: [9, [0, 4, 7]], A7: [9, [0, 4, 10]], C: [0, [0, 4, 7]], F: [5, [0, 4, 7]], Eb: [3, [0, 4, 7]], Em: [4, [0, 3, 6]] };
const SPEED = 6;

// one bar is 16 rows. Lead: a note, '.' goes on, '-' lets go
const T1 = [
  'D4 . . A4 . . G4 . F4 . . E4 . . F4 .', 'E4 . . . C4 . . . - . E4 . F4 . G4 .',
  'F4 . . D4 . . Bb3 . D4 . . F4 . . Bb4 .', 'A4 . . . . . . . G4 . E4 . C#4 . E4 .',
  'D4 . . A4 . . G4 . A4 . . C5 . . A4 .', 'C5 . . . Bb4 . A4 . F4 . . . - . F4 .',
  'G4 . . Bb4 . . A4 . G4 . . F4 . . D4 .', 'E4 . . . . . F4 . E4 . . . C#4 . . .'];
const T2 = [
  'D5 . . . C5 . D5 . F5 . . . D5 . C5 .', 'Bb4 . . D5 . . F5 . . . D5 . Bb4 . D5 .',
  'C5 . . . A4 . C5 . F5 . . . E5 . F5 .', 'G5 . . E5 . . C5 . . . - . C5 . D5 .',
  'Bb4 . . . D5 . G5 . F5 . . . D5 . Bb4 .', 'F5 . . D5 . . Bb4 . D5 . . . F5 . G5 .',
  'E5 . . . G5 . E5 . C5 . . . E5 . G5 .', 'A5 . . . G5 . E5 . C#5 . . . A4 . . .'];
const T3 = [
  'D4 . . . . . . . . . . . Eb4 . D4 .', 'Bb3 . . . . . . . - . . . . . . .', 'A3 . . . . . D4 . . . . . F4 . . .', 'E4 . . . C#4 . . . - . . . . . . .',
  'G4 . . . . . . . F4 . . . D4 . . .', 'Eb4 . . . . . . . - . G4 . F4 . Eb4 .', 'D4 . . . . . . . A3 . . . . . . .', 'C#4 . . . E4 . . . G4 . . . Bb4 . . .'];
const REST = Array(8).fill('- . . . . . . . . . . . . . . .');
const P1 = ['Dm', 'C', 'Bb', 'A', 'Dm', 'F', 'Gm', 'A7'], P2 = ['Dm', 'Bb', 'F', 'C', 'Gm', 'Bb', 'C', 'A7'], P3 = ['Gm', 'Eb', 'Dm', 'A', 'Gm', 'Eb', 'Dm', 'A7'], P0 = ['Dm', 'Dm', 'Bb', 'Bb', 'Gm', 'Gm', 'A', 'A7'];
// chords, lead, beat, bass, how loud the chords are
const SONG = [
  [P0, REST, 0, 'long', 9], [P1, T1, 1, 'drive', 9],
  [P1, T1, 2, 'drive', 10], [P2, T2, 2, 'drive', 10],
  [P3, REST, 3, 'slow', 11], [P3, T3, 3, 'slow', 10],
  [P2, T2, 2, 'gallop', 10], [P2, T2, 4, 'gallop', 11]];
const BEAT = {                                                      // k kick, s snare, h hat, o open hat
  0: ['................', '................', '................', '................', '........h...h...', '........h...h...', '....h...h...h...', 'h...h...s.s.ssss'],
  1: ['k...h...s...h...', 'k...h...s...h.h.'], 2: ['k.h.o.h.s.h.o.hk', 'k.h.o.k.s.h.o.h.'], 3: ['k.......h.......', 'k.....h.s.......'],
  4: ['k.hho.h.s.hho.hk', 'k.hho.k.s.hks.ss'],
};
const BASS = { long: '0...............', drive: '0.0^0.^00.0^0.^.', slow: '0.....0...5.....', gallop: '0.^00.^00.^00^0^' };

const DRUM = {   // [period or 0, volume, noise or 0] for a frame; after that the bass comes back
  k: [[300, 15, 4], [620, 15, 0], [1050, 14, 0], [1700, 13, 0], [2500, 11, 0]],
  s: [[380, 15, 9], [460, 14, 11], [0, 13, 7], [0, 11, 9], [0, 9, 11], [0, 6, 13]],
};
const frames = { a: [], b: [], c: [] };
let held = null, since = 0, was = null, gone = 0;
SONG.forEach(([chords, lead, beat, bass, loud], s) => chords.forEach((ch, bar) => {
  const [root, tri] = CHORD[ch], bt = BEAT[beat][bar % BEAT[beat].length], line = lead[bar].split(' '); if (line.length !== 16) throw new Error(`bar ${s}/${bar}: ${line.length}`);
  let b = 0, age = 99;
  for (let r = 0; r < 16; r++) {
    const c = BASS[bass][r]; if (c !== '.') { b = 24 + root - (root > 7 ? 12 : 0) + (c === '^' ? 12 : c === '5' ? 7 : 0); age = 0; }
    const t = line[r]; if (t === '-') { was = held || was; held = null; gone = 0; } else if (t !== '.') { held = num(t); since = 0; }
    for (let f = 0; f < SPEED; f++) {
      // A: the bass, and the drums in the same voice. A hat only adds hiss
      const d = DRUM[bt[r]] && DRUM[bt[r]][f], v = bass === 'long' ? 12 : Math.max(7, 14 - Math.floor(age / 2));
      let n = period(b + (bass !== 'long' && age < 1 ? 12 : 0)), vol = v, noise = 0;
      if (d) { n = d[0]; vol = d[1]; noise = d[2]; } else if (bt[r] === 'h' && f < 1) { noise = 1; vol = Math.max(vol, 11); } else if (bt[r] === 'o' && f < 4) { noise = 2; vol = Math.max(vol, 12 - f); }
      frames.a.push([n, vol, noise]); age++;
      // B: the chord, one note a frame, breathing with the beat
      const k = tri[f % 3], gate = [0, 2, 1, 3][r & 3], open = beat === 0 && s === 0 ? 1 : 0;
      frames.b.push([period(36 + root + k + (beat === 3 || root < 4 ? 12 : 0) - (beat === 3 ? 12 : 0)), Math.max(0, loud - gate - (open ? 0 : f >> 1)), 0]);
      // C: the lead. It begins an octave up for one frame, trembles after a while, and leaves an echo
      if (held !== null) { const at = since, tr = at < 12 ? 0 : [0, 1, 1, 0, -1, -1][f]; const p = period(held + (at === 0 ? 12 : 0)); frames.c.push([p + Math.round(p * tr / 170), at < 2 ? 13 : at < 6 ? 12 : at < 18 ? 11 : 10, 0]); since++; }
      else { const v2 = was === null ? 0 : Math.max(0, 6 - Math.floor(gone / 6) * 2); frames.c.push([was === null ? 1 : period(was), v2, 0]); gone++; }
    }
  }
}));
const BARS = 64, ROWS = BARS * 16;
// into rows, and equal rows only once
function cut(list, c) {
  const blocks = [], at = new Map(), rows = [];
  for (let r = 0; r < ROWS; r++) {
    const o = [];
    for (let f = 0; f < SPEED; f++) { const [p, v, n] = list[r * SPEED + f]; const tone = p && v ? 0 : 1, hiss = n ? 0 : 1; o.push(p & 255, (v & 15) << 4 | p >> 8, tone << c | hiss << (c + 3)); if (c === 0) o.push(n); }
    const k = o.join(); if (!at.has(k)) { at.set(k, blocks.length); blocks.push(o); } rows.push(at.get(k));
  }
  if (blocks.length > 256) throw new Error(`voice ${c}: ${blocks.length} rows`);
  return { blocks, rows };
}
const voices = [cut(frames.a, 0), cut(frames.b, 1), cut(frames.c, 2)];
const bars = [], known = new Map(), song = [];
for (let b = 0; b < BARS; b++) for (const v of voices) { const p = v.rows.slice(b * 16, b * 16 + 16), k = p.join(); if (!known.has(k)) { known.set(k, bars.length); bars.push(p); } song.push(known.get(k)); }
if (bars.length > 256) throw new Error('bars');
module.exports = { voices: voices.map((v) => v.blocks.flat()), bars: bars.flat(), song, BARS, SPEED, frames };
if (require.main === module) {
  console.log('rows', voices.map((v) => v.blocks.length), 'bars', bars.length, 'bytes', voices.map((v) => v.blocks.flat().length), bars.flat().length, song.length, 'seconds', ROWS * SPEED / 50);
  // a recording, to listen to
  const at = process.argv.indexOf('--wav'); if (at > 0) {
    const AY = require('../emu/js/ay.js'), ay = new AY(), out = [], buf = new Float32Array(882);
    for (let i = 0; i < ROWS * SPEED; i++) { const r = Array(14).fill(0); r[7] = 0; ['a', 'b', 'c'].forEach((k, c) => { const [p, v, n] = frames[k][i]; r[c * 2] = p & 255; r[c * 2 + 1] = p >> 8; r[8 + c] = v; r[7] |= (p && v ? 0 : 1) << c | (n ? 0 : 1) << (c + 3); if (c === 0) r[6] = n; }); r.forEach((v, k) => { if (k < 11) { ay.select(k); ay.writeData(v, 0); } }); ay.render(buf, 882, 44100); out.push(...buf); }
    const b = Buffer.alloc(44 + out.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + out.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(44100, 24); b.writeUInt32LE(88200, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(out.length * 2, 40);
    let dc = 0; out.forEach((v, i) => { dc += (v - dc) * 0.002; b.writeInt16LE(Math.max(-32767, Math.min(32767, (v - dc) * 36000)), 44 + i * 2); }); require('fs').writeFileSync(process.argv[at + 1], b);
  }
}
