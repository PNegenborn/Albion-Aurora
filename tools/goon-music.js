// The music of OH, GO ON THEN, by Kettle of Roarrr!! An own tune in C, 36 bars, and
// four bars of intro that are heard once: they stand behind the others.
// The key was not a choice: the controller in the FD-1 can step the heads at
// four speeds, and those hum an E, the E below, a G and a C.
'use strict';
const N = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const num = (s) => { const [, n, o] = /^([A-G]#?)(\d)$/.exec(s); return N[n] + 12 * o; }, period = (n) => Math.max(1, Math.min(4095, Math.round(1750000 / 16 / (440 * 2 ** ((n - 57) / 12)))));
const SPEED = 6, ROW = 16;
const CH = { C: [0, [0, 4, 7, 14]], Em: [4, [0, 3, 7, 10]], Am: [9, [0, 3, 7, 14]], G: [7, [0, 4, 7, 9]], F: [5, [0, 4, 7, 11]] };
const ROUND = ['C', 'Em', 'Am', 'G', 'C', 'Em', 'F', 'G'], CALM = ['F', 'G', 'F', 'G'];
const HIGH = ['. . . . G4 . . . E5 . . . . . D5 .', 'B4 . . . . . . . - . G4 . B4 . . .', 'C5 . . . E5 . . . . . D5 . C5 . . .', 'D5 . . . . . . . B4 . . . - . . .',
  'E5 . . . G5 . . . . . F#5 . G5 . . .', 'E5 . . . . . D5 . B4 . . . . . . .', 'A4 . . . C5 . . . E5 . . . F5 . E5 .', 'D5 . . . . . . . . . . . - . . .'];
const BOLD = ['G5 . . E5 . . C5 . D5 . E5 . . . G5 .', 'B5 . . G5 . . E5 . F#5 . G5 . . . E5 .', 'A5 . . E5 . . C5 . E5 . A5 . . . B5 .', 'G5 . . D5 . . B4 . D5 . . . - . D5 .',
  'E5 . G5 . C6 . . . B5 . . . G5 . E5 .', 'G5 . . . B5 . . . E5 . . . - . G5 .', 'A5 . . F5 . . C5 . F5 . A5 . . . C6 .', 'B5 . . . . . A5 . G5 . . . D5 . . .'];
const SLOW = ['C5 . . . . . . . . . . . . . . .', 'B4 . . . . . . . . . . . . . . .', 'A4 . . . . . . . . . . . C5 . . .', 'D5 . . . . . . . . . . . . . . .'];
// from bar, chords, lead, drums, bass, how loud the chords are
const PARTS = [[ROUND, HIGH, ['........h.......'], 'soft', 9], [ROUND, HIGH, ['k.....h.s.....h.', 'k.....h.s...h.h.'], 'none', 10], [ROUND, BOLD, ['k.h.s.hkk.h.s.h.', 'k.h.s.hkk.h.s.ss'], 'none', 10],
  [CALM, SLOW, ['................', '................', '................', '............ssss'], 'soft', 9], [ROUND, BOLD, ['k.hhs.hkk.hhs.hk', 'k.hhs.hkk.hks.ss'], 'run', 11],
  [['C', 'C', 'Am', 'G'], ['. . . . . . . . . . . . . . . .', '. . . . . . . . . . . . G4 . C5 .', 'E5 . . . . . . . C5 . . . E5 . . .', 'D5 . . . . . . . G4 . A4 . B4 . D5 .'], ['k...k...k...k...', 'k...k...k...k.ss', 'k.hhs.hkk.hhs.hk', 'k...s...k.s.ssss'], 'soft', 10]]; // the intro
const BASS = { soft: '0...............', none: '................', run: '..^...^...^...^.' };
const DRUM = { k: [[300, 15, 4], [620, 15, 0], [1050, 14, 0], [1700, 13, 0], [2500, 11, 0]], s: [[380, 15, 9], [460, 14, 11], [0, 13, 7], [0, 11, 9], [0, 9, 11], [0, 6, 13]] };
const frames = [[], [], []]; let b = 24, age = 99, held = null, since = 0, was = null, gone = 0;
for (const [chords, lead, drums, bass, loud] of PARTS) chords.forEach((c, bar) => {
  const [root, tri] = CH[c], line = lead[bar].split(' '), beat = drums[bar % drums.length]; if (line.length !== 16) throw new Error('bar ' + c + bar);
  for (let r = 0; r < 16; r++) {
    const x = BASS[bass][r], t = line[r]; if (x !== '.') { b = 24 + root - (root > 7 ? 12 : 0) + (x === '^' ? 12 : 0); age = 0; }
    if (t === '-') { was = held || was; held = null; gone = 0; } else if (t !== '.') { held = num(t); since = 0; }
    for (let f = 0; f < SPEED; f++) {
      const d = DRUM[beat[r]] && DRUM[beat[r]][f]; let n = period(b), v = Math.max(0, bass === 'soft' ? 12 - (age >> 3) : 12 - age), z = 0;
      if (d) [n, v, z] = d; else if (beat[r] === 'h' && f < 1) { z = 1; v = Math.max(v, 10); if (v === 10) n = 0; }
      frames[0].push([n, v, z]); age++;
      const k = tri[(r + (r >> 2)) % 4]; frames[1].push([period(36 + root - (root > 7 ? 12 : 0) + k + (f < 3 ? 0 : 12)), Math.max(0, loud - [0, 2, 1, 2][r & 3] - (f >> 1)), 0]);
      if (held !== null) { const p = period(held), w = since < 14 ? 0 : [0, 1, 1, 0, -1, -1][f]; frames[2].push([p + Math.round(p * w / 190), since < 2 ? 11 : since < 8 ? 13 : since < 24 ? 12 : 10, 0]); since++; }
      else { frames[2].push([was === null ? 1 : period(was), was === null ? 0 : Math.max(0, 7 - (gone / 6 | 0) * 2), 0]); gone++; }
    }
  }
});
const BARS = frames[0].length / SPEED / ROW;
const voices = frames.map((list, c) => { // rows of six frames; equal rows once
  const blocks = [], at = new Map(), rows = [];
  for (let r = 0; r < BARS * ROW; r++) { const o = []; for (let f = 0; f < SPEED; f++) { const [p, v, n] = list[r * SPEED + f]; o.push(p & 255, (v & 15) << 4 | p >> 8, (p && v ? 0 : 1) << c | (n ? 0 : 1) << (c + 3)); if (!c) o.push(n); }
    const k = o.join(); if (!at.has(k)) { at.set(k, blocks.length); blocks.push(o); } rows.push(at.get(k)); }
  if (blocks.length > 256) throw new Error(`voice ${c}: ${blocks.length} rows`); return { blocks, rows }; });
const bars = [], known = new Map(), song = [];
for (let q = 0; q < BARS; q++) for (const v of voices) { const p = v.rows.slice(q * 16, q * 16 + 16), k = p.join(); if (!known.has(k)) { known.set(k, bars.length); bars.push(p); } song.push(known.get(k)); }
// ---- the drive: for every half bar how fast the heads step, and how many times ----
const HUM = { C: [3, 31], G: [2, 46], E: [1, 78], e: [0, 78], short: [0, 9], roar: [0, 70] };
const drive = PARTS.flatMap(([chords], p) => chords.flatMap((c, bar) => { const n = c === 'G' ? 'G' : c === 'Em' ? 'E' : 'C'; if (p === 5) return [['short', 'short'], ['short', 'short'], ['roar', 'roar'], [0, 0]][bar]; return p === 0 || p === 3 ? [0, 0] : [n, p === 1 ? n : n === 'E' ? 'e' : n]; })).map((n) => n ? HUM[n] : [0, 0]);
module.exports = { voices: voices.map((v) => v.blocks.flat()), bars: bars.flat(), song, drive, BARS };
if (require.main === module) console.log('bars', BARS, 'rows', voices.map((v) => v.blocks.length), 'bytes', module.exports.voices.reduce((t, v) => t + v.length, 0) + bars.flat().length + song.length, 'seconds', (BARS * 96 / 50.08).toFixed(1));
