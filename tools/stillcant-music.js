// The music of IT STILL CAN'T, by Kettle of Roarrr!! An own tune in E minor,
// seventeen bars, worked out for every fiftieth of a second. The Aurora never
// sees a note: the bytes for the sound chip lie on the disc between the pictures.
'use strict';
const N = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const num = (s) => { const [, n, o] = /^([A-G]#?)(\d)$/.exec(s); return N[n] + 12 * o; }, period = (n) => Math.max(1, Math.min(4095, Math.round(1750000 / 16 / (440 * 2 ** ((n - 57) / 12)))));
const SPEED = 6, BAR = 16 * SPEED;
const CH = { Em: [4, [0, 3, 7, 12]], F: [5, [0, 4, 7, 11]], G: [7, [0, 4, 7, 12]], D: [2, [0, 4, 7, 12]], C: [0, [0, 4, 7, 11]], B: [11, [0, 4, 7, 10]], Am: [9, [0, 3, 7, 12]] };
// chord, drums, bass, lead. One line is one bar
const SONG = [
  ['Em', 'k...h...h...h.hh', '0...0...0.0.0.^.', 0], ['Em', 'k...s...k...s.ss', '0.^00.^00.^00^0^', 0],
  ['Em', 'k.h.s.h.k.hks.h.', '0.^00.^00.^00^0^', 'B4 . . E5 . . F#5 . G5 . F#5 . E5 . D5 .'], ['F', 'k.h.s.h.k.hks.h.', '0.^00.^00.^00^0^', 'C5 . . F5 . . E5 . C5 . . . A4 . C5 .'], ['G', 'k.h.s.h.k.hks.ss', '0.^00.^00.^00^5^', 'D5 . . G5 . . F#5 . D5 . E5 . F#5 . G5 .'],
  ['C', 'k.....h.s.....h.', '0.....0...5.....', 'E5 . . . . . D5 . E5 . . . G5 . . .'], ['Am', 'k.....h.s...h.h.', '0.....0...5.....', 'C5 . . . . . B4 . A4 . . . E5 . . .'], ['F', 'k.....h.s.....h.', '0.....0...5.....', 'A5 . . . G5 . E5 . F5 . . . C5 . . .'], ['B', 'k...h.h.s.s.ssss', '0.....0...5...^.', 'D#5 . . . F#5 . . . A5 . . . B5 . . .'],
  ['Em', 'k.hhs.hkk.hhs.hh', '0^0^0^0^0^0^0^0^', 'E5 . E5 G5 . E5 B5 . A5 . G5 . F#5 . G5 .'], ['D', 'k.hhs.hkk.hhs.hh', '0^0^0^0^0^0^0^0^', 'D5 . D5 F#5 . D5 A5 . G5 . F#5 . E5 . F#5 .'], ['C', 'k.hhs.hkk.hhs.hh', '0^0^0^0^0^0^0^0^', 'C5 . C5 E5 . C5 G5 . F#5 . E5 . D5 . E5 .'], ['B', 'k.hhs.hkk.s.ssss', '0^0^0^0^0^0^0^0^', 'B4 . D#5 . F#5 . A5 . B5 . A5 . F#5 . D#5 .'],
  ['Em', 'k...s..kk...s...', '0..00..00..00^0^', 0], ['F', 'k.k.s..kk.k.s...', '0..00..00..00^0^', 0], ['Em', 'k.k.s.hkk.k.s.hh', '0.^00.^00.^00^0^', 0], ['Em', 'k...k...k.k.ssss', '0.0.0.0.00000000', 0]];
const DRUM = { k: [[300, 15, 4], [650, 15, 0], [1100, 14, 0], [1800, 13, 0], [2600, 11, 0]], s: [[360, 15, 8], [450, 14, 11], [0, 13, 7], [0, 11, 9], [0, 9, 12]] };
const TICKS = SONG.length * BAR, regs = [];
module.exports = { TICKS, BAR, SONG, regs, make };
// roars: from and to, in ticks
function make(roars = []) {
  regs.length = 0; let age = 9, b = 0, held = 0, since = 0;
  for (let i = 0; i < TICKS; i++) {
    const bar = Math.floor(i / BAR), r = Math.floor(i % BAR / SPEED), f = i % SPEED, [ch, drum, bass, lead] = SONG[bar], [root, tri] = CH[ch], o = Array(11).fill(0);
    if (!f) { const c = bass[r]; if (c !== '.') { b = 24 + root - (root > 7 ? 12 : 0) + (c === '^' ? 12 : c === '5' ? 7 : 0); age = 0; } if (lead) { const n = lead.split(' ')[r]; if (n !== '.') { held = num(n); since = 0; } } else held = 0; }
    const roar = roars.find(([p, q]) => i >= p && i < q), d = DRUM[drum[r]] && DRUM[drum[r]][f]; let pa = period(b + (age < 1 ? 12 : 0)), va = Math.max(8, 14 - (age >> 1)), noise = 0, mix = 0x38;
    if (d) { [pa, va, noise] = d; if (noise) mix &= ~8; if (!pa) mix |= 1; } else if (drum[r] === 'h' && f < 2) { noise = 1; mix &= ~8; va = Math.max(va, 11); }
    age++;
    let pb = period(36 + root - (root > 7 ? 12 : 0) + tri[i % 4] + (bar >= 5 && bar < 9 ? 12 : 0)), vb = [11, 9, 10, 8][r & 3] - (f >> 1);
    let pc = 1, vc = 0; if (held) { const w = since > 11 ? [0, 1, 1, 0, -1, -1][f] : 0; pc = period(held + (since ? 0 : 12)); pc += Math.round(pc * w / 170); vc = since < 3 ? 13 : since < 12 ? 11 : 10; since++; } else if (!roar) { pc = period(48 + root + tri[(i >> 1) % 4]); vc = 6 + (r & 1); }
    if (roar) { // two voices and all the hiss there is
      const u = (i - roar[0]) / (roar[1] - roar[0]), v = Math.round(15 * Math.min(1, u * 9) * Math.min(1, (1 - u) * 3)); pb = Math.round(1500 - 700 * Math.sin(u * 3) + 260 * ((i * 7) % 5)); pc = Math.round(1130 - 420 * Math.sin(u * 3) + 190 * ((i * 11) % 7)); vb = vc = v; mix &= ~0x20; if (!d || !d[2]) noise = 14 + ((i * 5) % 11);
    }
    [pa & 255, pa >> 8, pb & 255, pb >> 8, pc & 255, pc >> 8, noise, mix, va, Math.max(0, vb), vc].forEach((v, k) => { o[k] = v; }); regs.push(o);
  }
  return regs;
}
