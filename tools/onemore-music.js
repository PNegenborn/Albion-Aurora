// The music of ONE MORE GO, by Kettle of Roarrr!!: a medley of tunes that have
// belonged to everybody for a long time, in arrangements of our own.
// Bach (Toccata), Mozart (Turkish March), Beethoven (For Elise, the Fifth), Rossini
// (William Tell), Offenbach (the galop), Grieg (the Mountain King), Joplin (The
// Entertainer), Rimsky-Korsakov (the Bumblebee), and Korobeiniki, a Russian song.
// The disc has no room for it: the player lies in memory and gets a turn between
// two sectors, 45 times a second. A row is 5 turns, a bar 16 rows.
'use strict';
const N = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 }, ROW = 5, BAR = 80;
const num = (s) => { const [, n, o] = /^([A-G]#?)(\d)$/.exec(s); return N[n] + 12 * o; };
const period = (n) => Math.max(1, Math.min(4095, Math.round(1750000 / 16 / (440 * 2 ** ((n - 57) / 12)))));
// an instrument: per turn the loudness and a step in half notes; T = no tone, then the step is the noise. The last number: how many turns back
const T = 48, arp = (a, b) => [[11, 0], [10, a], [10, b], [9, 0], [8, a], [8, b], [7, 0], [6, a], [6, b], 3];
const INS = {
  off: [[0, 0], 1], lead: [[15, 12], [15, 0], [14, 0], [13, 0], [13, 0], [12, 0], [12, 0], [11, 0], [11, 0], 2], duo: [[15, 0], [14, 12], [13, 0], [13, 12], [12, 0], [11, 12], 2],
  organ: [[15, 0], [13, -12], [14, 0], [12, -12], [13, 0], [12, -12], 2], bass: [[15, 12], [15, 0], [14, 0], [13, 0], [12, 0], [11, 0], [9, 0], [7, 0], [5, 0], [0, 0], 1],
  maj: arp(4, 7), min: arp(3, 7), kick: [[15, 26], [15, 14], [14, 5], [12, 0], [8, -4], [0, 0], 1], snare: [[15 | T, 6], [13 | T, 9], [11 | T, 12], [7 | T, 14], [4 | T, 16], [0, 0], 1], hat: [[9 | T, 2], [5 | T, 2], [0, 0], 1],
};
const TUNES = {
  toccata: { ins: 'organ', beat: '................', chords: 'Dm A Dm Dm', lead: 'A5 G5 A5 - - - - . G5 F5 E5 D5 C#5 - D5 - A4 G4 A4 - - - - . E4 F4 C#4 - D4 - - .' },
  king: { ins: 'duo', beat: 'k.h.s.h.k.k.s.hs', chords: 'Am B Am C', lead: 'A3 B3 C4 D4 E4 C4 E4 - D#4 B3 D#4 - D4 A#3 D4 - A3 B3 C4 D4 E4 C4 E4 A4 G4 E4 C4 E4 G4 - - -' },
  korob: { ins: 'lead', beat: 'k.h.s.h.k.h.s.h.', chords: 'E E Am Am E E Am Am', lead: 'E5 - - - B4 - C5 - D5 - - - C5 - B4 - A4 - - - A4 - C5 - E5 - - - D5 - C5 - B4 - - - - - C5 - D5 - - - E5 - - - C5 - - - A4 - - - A4 - - - . . . .' },
  korob2: { ins: 'duo', beat: 'k.h.s.h.k.k.s.hh', chords: 'Dm Dm C C E E Am Am', lead: 'D5 - - - - - F5 - A5 - - - G5 - F5 - E5 - - - - - C5 - E5 - - - D5 - C5 - B4 - - - B4 - C5 - D5 - - - E5 - - - C5 - - - A4 - - - A4 - - - . . . .' },
  turk: { ins: 'duo', beat: 'k.h.s.h.k.h.s.h.', chords: 'Am Am Am Am Em Em Em B', lead: 'B3 A3 G#3 A3 C4 - . . D4 C4 B3 C4 E4 - . . F4 E4 D#4 E4 B4 A4 G#4 A4 B4 A4 G#4 A4 C5 - - - A4 - C5 - B4 - A4 - G4 - A4 - B4 - A4 - G4 - A4 - B4 - A4 - G4 - F#4 - E4 - - -' },
  galop: { ins: 'duo', beat: 'k.s.k.s.k.s.k.sh', chords: 'C G C C G G C G', lead: 'C4 - - - - - - - D4 - F4 - E4 - D4 - G4 - - - G4 - - - G4 - A4 - E4 - F4 - D4 - - - D4 - - - D4 - F4 - E4 - D4 - C4 - C5 - B4 - A4 - G4 - F4 - E4 - D4 -' },
  tell: { ins: 'lead', beat: 'k.s.k.s.k.s.k.sh', chords: 'C C C G C C C C', lead: 'G4 G4 G4 - G4 G4 G4 - G4 G4 C5 - D5 - E5 - G4 G4 G4 - G4 G4 C5 - E5 E5 D5 - B4 - G4 - G4 G4 G4 - G4 G4 G4 - G4 G4 C5 - D5 - E5 - C5 E5 G5 - - F5 E5 D5 C5 - E5 - C5 - - -' },
  fifth: { ins: 'organ', beat: '..k.k.k.ks......', chords: 'Cm Cm G G Cm Cm', lead: '. . G4 . G4 . G4 . D#4 - - - - - - - . . F4 . F4 . F4 . D4 - - - - - - - C5 - - - - - - - - - - - - - - -' },
  elise: { ins: 'lead', beat: 'k...h...k...h...', chords: 'Am Am E Am', lead: 'E5 D#5 E5 D#5 E5 B4 D5 C5 A4 - . C4 E4 A4 B4 - . E4 G#4 B4 C5 - . E4 E5 D#5 E5 D#5 E5 B4 D5 C5' },
  joplin: { ins: 'duo', beat: 'k.h.s.h.k.h.s.h.', chords: 'C C G C', lead: 'D4 D#4 E4 C5 - E4 C5 - E4 C5 - - - - - - . . C5 D5 D#5 E5 C5 D5 E5 - B4 D5 - C5 - -' },
  bee: { ins: 'lead', beat: 'k.k.s.k.k.k.s.ss', chords: 'Am Am E E', lead: 'E5 D#5 D5 C#5 D5 C#5 C5 B4 C5 B4 A#4 A4 G#4 G4 F#4 F4 E4 F4 E4 D#4 E4 F4 E4 D#4 E4 F4 F#4 G4 G#4 A4 A#4 B4' },
  last: { ins: 'organ', beat: 'k...............', chords: 'Dm A Dm Dm Dm Dm', lead: 'A5 G5 A5 - - - - . G5 F5 E5 D5 C#5 - D5 - A4 G4 A4 - - - - . E4 F4 C#4 - D4 - - - D4 - - - - - - - - - - - - - - -' },
};
// three times round the same disc: another medley, and other colours
const ROUNDS = [{ up: 0, tunes: 'toccata king korob tell galop fifth' }, { up: 0, tunes: 'elise bee korob2 turk joplin king last' }, { up: 2, tunes: 'joplin king korob galop tell fifth' }].map((r) => ({ up: r.up, tunes: r.tunes.split(' ') }));
const names = Object.keys(INS);
function bars(t) {
  const lead = t.lead.split(' '), ch = t.chords.split(' '), out = []; if (lead.length % 16 || ch.length * 8 !== lead.length) throw new Error('a crooked tune: ' + t.lead);
  for (let b = 0; b < lead.length / 16; b++) { const A = [], B = [], C = []; for (let r = 0; r < 16; r++) {
    const i = b * 16 + r, n = lead[i], c = ch[i >> 3], minor = c.endsWith('m'), root = N[c.replace('m', '')], k = t.beat[r], quiet = t.ins === 'organ';
    if (r === 0) A.push(0x80 | names.indexOf(t.ins)); if (n === '-') A.push(0); else if (n === '.') { A.push(0x80, 1, ); } else { if (i && lead[i - 1] === '.') A.push(0x80 | names.indexOf(t.ins)); A.push(num(n)); }
    if (r === 0) B.push(0x80 | names.indexOf('bass')); B.push(quiet ? (r % 8 ? 0 : root + 12) : r & 1 ? 0 : root + 12 + (r & 2 ? 12 : 0) + (root < 4 ? 12 : 0));
    const chord = [0x80 | names.indexOf(minor ? 'min' : 'maj'), 36 + root]; if (k === 'k') C.push(0x80 | names.indexOf('kick'), 14); else if (k === 's') C.push(0x80 | names.indexOf('snare'), 14); else if (k === 'h') C.push(0x80 | names.indexOf('hat'), 14); else if (quiet ? r % 8 === 0 || r === 9 : r & 1) C.push(...chord); else C.push(0); }
    out.push([A, B, C]); }
  return out;
}
function source() {
  const pats = new Map(), db = (a) => '        db ' + a.map((v) => v & 255).join(',') + '\n'; let s = '; Made by tools/onemore-music.js\nROW     equ 5\n';
  s += 'pitch:\n'; for (let i = 0; i < 112; i += 8) s += '        dw ' + [...Array(8).keys()].map((k) => period(i + k)).join(',') + '\n';
  s += 'voices: dw ' + names.map((n) => 'i_' + n).join(',') + '\n'; for (const n of names) { const a = INS[n], back = a.at(-1), o = []; for (const [v, st] of a.slice(0, -1)) o.push(v, st); s += `i_${n}:\n` + db([...o, 128, -(back * 2 + 1)]); }
  s += 'rounds:\n'; ROUNDS.forEach((r, i) => { s += `        db ${r.up}\n        dw song${i}\n`; });
  ROUNDS.forEach((r, i) => { const all = r.tunes.flatMap((t) => bars(TUNES[t])); if (all.length < 19) throw new Error(`round ${i + 1}: ${all.length} bars`); s += `song${i}:\n`; for (const b of all.slice(0, 19)) s += '        dw ' + b.map((p) => { const k = p.join(); if (!pats.has(k)) pats.set(k, 'p' + pats.size); return pats.get(k); }).join(',') + '\n'; });
  for (const [k, n] of pats) s += `${n}:\n` + db(k.split(',').map(Number)); return s;
}
module.exports = { source, BAR, ROW, ROUNDS, INS, period, num, bars, TUNES, names };
if (require.main === module) console.log(source().length, ROUNDS.map((r) => r.tunes.flatMap((t) => bars(TUNES[t])).length));
