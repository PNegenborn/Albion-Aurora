// The tunes on the Music disc, for Bandstand (or for CALL &B609 from BASIC).
// Nothing here belongs to anybody else: Grieg (1875), Strauss (1866), Arne
// (1740), Bach (1700s), Beethoven (1810) and Pachelbel (1600s) are long out of
// copyright and arranged here anew; Night Run, Pennine Way, Turbo Lane, Sea
// Front, Clockwork, Last Bus, Duck Parade, Wellingtons and Saucepans were made
// for this disc.
// Used by tools/make-discs.js.
'use strict';
const fs = require('fs');
const path = require('path');
const K = require('./spaceattack.js');
const { SOUNDS, NO, songBytes, soundBytes, kinds } = require('./bandstand.js');
const BJ = require('./bluejax.js');

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const chordOf = (s) => { const m = /^([A-G]#?)(m|7)?$/.exec(s); if (!m) throw new Error('chord ' + s); return { root: NAMES.indexOf(m[1]), third: m[2] === 'm' ? 3 : 4, kind: kinds[m[2] === 'm' ? '0,3,7' : m[2] ? '0,4,10' : '0,4,7'] }; };
const at = (root, oct) => K.noteNo(NAMES[root] + oct);
// 'A4:3 .:1' = a note of three steps and a rest of one
const line = (s, up = 0) => s.trim().split(/\s+/).flatMap((t) => { const [n, l] = t.split(':'), k = +(l || 1); return [n === '.' ? 1 : K.noteNo(n) + up, ...Array(k - 1).fill(0)]; });
const DRUM = { k: 'KICK', s: 'SNARE', h: 'HI-HAT', t: 'TOM', c: 'CLAP', x: 'CRASH' };

class Tune {
  constructor(name, tempo, swing = 0) { Object.assign(this, { name, tempo, swing, pats: [], song: [], loop: 0, no: new Map() }); }
  // 32 steps: lead and bass are lists of notes, chords a list of [chord, sound]
  add({ lead = [], bass = [], chord = [], drums = '', sound = 'CORNET', low = 'TUBA', strum = 'BANJO' }) {
    const p = new Uint8Array(256), cell = (s, t, n, c, snd) => { if (n < 0 || n > 97) throw new Error(`${this.name}: note ${n}`); p.set([n, c << 4 | snd], s * 8 + t * 2); };
    for (let s = 0; s < 32; s++) {
      if (lead[s]) cell(s, 0, lead[s], 0, NO[sound]); if (bass[s]) cell(s, 2, bass[s], 0, NO[low]);
      if (chord[s]) { if (chord[s] === '.') cell(s, 1, 1, 0, NO[strum]); else { const c = chordOf(chord[s]); cell(s, 1, at(c.root, 4), c.kind, NO[strum]); } }
      const d = DRUM[drums[s]]; if (d) cell(s, 3, SOUNDS[NO[d]].own + 2, 0, NO[d]);
    }
    const k = Buffer.from(p).toString('hex'); if (!this.no.has(k)) { this.no.set(k, this.pats.length); this.pats.push(p); } this.song.push(this.no.get(k)); return this;
  }
  bytes() {
    if (this.pats.length > 50 || this.song.length > 96) throw new Error(this.name + ' is too long');
    const b = new Uint8Array(0x400 + this.pats.length * 256); b.set(Buffer.from('BAND')); b.set([this.tempo, this.swing, this.song.length, this.loop, this.pats.length], 4);
    b.set(songBytes().subarray(0x80, 0x380), 0x80); b.set(Buffer.from(this.name), 16); b.set(this.song, 0x20); this.pats.forEach((p, i) => b.set(p, 0x400 + i * 256)); return b;
  }
}
const every = (list, n, f) => { const o = Array(32).fill(0); list.forEach((c, i) => f(o, i * n, c)); return o; };

// ---- Edvard Grieg, In the Hall of the Mountain King ----
function mountain() {
  const t = new Tune('MOUNTAINKING', 6);
  const T = { A1: 'B3:2 C#4:2 D4:2 E4:2 F#4:2 D4:2 F#4:4 F4:2 C#4:2 F4:4 E4:2 C4:2 E4:4', A2: 'B3:2 C#4:2 D4:2 E4:2 F#4:2 D4:2 F#4:2 B4:2 A4:2 F#4:2 D4:2 F#4:2 A4:8', B1: 'F#4:2 G#4:2 A#4:2 B4:2 C#5:2 A#4:2 C#5:4 D5:2 A#4:2 D5:4 C#5:2 A#4:2 C#5:4', B2: 'F#4:2 G#4:2 A#4:2 B4:2 C#5:2 A#4:2 C#5:4 D5:2 A#4:2 D5:4 C#5:8' };
  const H = { A1: 'Bm Bm C# C', A2: 'Bm Bm D D', B1: 'F# F# F# F#', B2: 'F# F# F# F#' };
  const part = (k, level) => {
    const ch = H[k].split(' '), up = level < 2 ? -12 : level === 2 ? 0 : 12;
    const bass = every(ch, 8, (o, i, c) => { const r = at(chordOf(c).root, 2); o[i] = r; o[i + 4] = level ? r + 7 : 1; });
    const chord = level ? every(ch, 8, (o, i, c) => { o[i + 2] = c; o[i + 6] = c; }) : [];
    t.add({ lead: line(T[k], up), bass, chord, sound: ['TUBA', 'PUB', 'CORNET', 'CORNET'][level], drums: ['', '....h.......h.......h.......h...', 'k...s...k...s...k...s...k...s.s.', 'k.h.s.h.k.h.s.h.k.h.s.h.k.hss.ss'][level] });
  };
  for (const level of [0, 1, 2, 3]) for (const k of ['A1', 'A2', 'B1', 'B2', 'A1', 'A2']) part(k, level);
  // twice as fast: the two halves of the theme in one pattern
  const quick = (a, b, up) => { const f = (k) => line(T[k], up).filter((_, i) => i % 2 === 0), ch = [...H[a].split(' '), ...H[b].split(' ')]; t.add({ lead: [...f(a), ...f(b)], bass: every(ch, 4, (o, i, c) => { o[i] = at(chordOf(c).root, 2); o[i + 2] = at(chordOf(c).root, 3); }), chord: every(ch, 4, (o, i, c) => { o[i + 1] = c; o[i + 3] = c; }), low: 'BUZZ', drums: 'k.s.k.s.k.s.k.s.k.s.k.s.k.s.ksss' }); };
  for (const up of [0, 12]) { quick('A1', 'A2', up); quick('B1', 'B2', up); quick('A1', 'A2', up); }
  t.add({ lead: line('B5:2 .:6 B5:2 .:6 F#5:1 G5:1 F#5:1 G5:1 F#5:1 G5:1 F#5:1 G5:1 B5:2 .:6'), bass: line('B2:2 .:6 B2:2 .:6 F#2:8 B2:2 .:6'), chord: every(['Bm', 'Bm', 'F#', 'Bm'], 8, (o, i, c) => { o[i] = c; o[i + 2] = '.'; }), drums: 'x.......x.......s.s.s.s.x.......' });
  return t;
}
// ---- Johann Strauss, The Blue Danube: a waltz, so three beats of four
// steps in a bar, and eight bars in three patterns ----
function danube() {
  const t = new Tune('BLUE DANUBE', 4), lead = [], bass = [], chord = []; let drums = '';
  const M = 'D4 F#4 A4|A4 - A5|A5 - F#5|F#5 - D4|D4 F#4 A4|A4 - A5|A5 - G5|G5 - C#4|C#4 E4 B4|B4 - B5|B5 - G5|G5 - C#4|C#4 E4 B4|B4 - B5|B5 - F#5|F#5 - D4|D4 F#4 A4|D5 - D6|D6 - A5|A5 - D4|D4 F#4 A4|D5 - D6|D6 - B5|B5 - E4|E4 G4 B4|B4 - -|- G#4 A4|F#5 - -|- D5 F#4|F#4 - E4|B4 - A4|D4 - D4'.split('|');
  const H = 'D D D D D D A7 A7 A7 A7 A7 A7 A7 A7 D D D D D D D D G G Em Em D D D A7 A7 D'.split(' ');
  if (M.length !== 32 || H.length !== 32) throw new Error('the Danube');
  M.forEach((b, i) => {
    b.split(' ').forEach((n) => lead.push(n === '-' ? 0 : K.noteNo(n), 0, 0, 0));
    const c = H[i], r = chordOf(c).root; bass.push(i & 1 ? at(r, 2) + 7 : at(r, 3), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0); chord.push(0, 0, 0, 0, c, 0, '.', 0, c, 0, '.', 0); drums += 'k...h...h...';
  });
  for (const [up, sound] of [[0, 'CORNET'], [12, 'FLUTE']]) for (let p = 0; p < 12; p++) { const cut = (a) => a.slice(p * 32, p * 32 + 32); t.add({ lead: cut(lead).map((n) => (n ? n + up : 0)), bass: cut(bass), chord: cut(chord), drums: cut(drums), sound }); }
  return t;
}
// ---- Thomas Arne, Rule, Britannia!, as in Blue Jax ----
function britannia() {
  const t = new Tune('BRITANNIA', BJ.SONGS.TITLE[0]);
  for (const p of BJ.SONGS.TITLE.slice(1, -1)) {
    const P = BJ.patterns[p]; const names = Array.from(P.slice(32, 64), (x) => { if (!x) return 0; const c = BJ.chordTable[x - 2], kind = kinds[c.map((n) => n - c[0]).join()]; if (!kind) throw new Error('chord ' + c); return [c[0] + 2, kind]; });
    t.add({ lead: Array.from(P.slice(0, 32)), bass: Array.from(P.slice(64, 96)), drums: Array.from(P.slice(96, 128), (d) => '.ksh'[d]).join('') });
    const b = t.pats[t.song[t.song.length - 1]]; names.forEach((c, s) => { if (c) b.set([c[0], c[1] << 4 | NO.BANJO], s * 8 + 2); });
  }
  return t;
}
// ---- two of our own, the way a games machine likes it: a buzzing bass in
// octaves, chords that race, and runs over them ----
const run = (ch, order, oct) => every(ch, 8, (o, i, c) => { const { root, third } = chordOf(c), n = [0, third, 7, 12, 12 + third, 19]; order.forEach((k, j) => { o[i + j] = at(root, oct) + n[k]; }); });
const octaves = (ch, beat) => every(ch, 8, (o, i, c) => { const r = at(chordOf(c).root, 2); beat.forEach((v, j) => { if (v !== null) o[i + j] = r + v; }); });
function nightRun() {
  const t = new Tune('NIGHT RUN', 5), strum = 'ORGAN', low = 'BUZZ', ch = (s) => s.split(' '), pad = (c) => every(c, 8, (o, i, x) => { o[i] = x; });
  const V1 = ch('Am F G Em'), V2 = ch('Am F C G'), B = ch('Dm F G A'), OCT = [0, null, 12, null, 0, 12, 0, 12], R = [0, 1, 2, 3, 2, 1, 2, 1];
  const four = 'k.h.s.h.k.hks.h.k.h.s.h.k.hks.ss', easy = 'k...s...k...s...k...s...k...s...';
  const L1 = 'A4:3 C5:3 E5:2 D5:3 C5:3 A4:2 B4:3 D5:3 G5:2 E5:6 .:2', L2 = 'E5:2 A5:4 G5:2 F5:3 E5:3 C5:2 E5:3 G5:3 C6:2 B5:4 A5:2 G5:2', L3 = 'F5:2 E5:2 F5:2 A5:2 C6:4 A5:4 B5:2 G5:2 D5:2 G5:2 C#6:4 E6:4';
  const p = (c, lead, drums, sound) => t.add({ lead, bass: octaves(c, OCT), chord: pad(c), drums, sound, low, strum });
  p(V1, [], '', 'PUB'); p(V2, [], easy, 'PUB'); t.loop = 2;
  p(V1, line(L1), four, 'CORNET'); p(V2, line(L2), four, 'CORNET'); p(V1, line(L1), four, 'CORNET'); p(V2, line(L2), four, 'CORNET');
  p(V1, run(V1, R, 5), four, 'PUB'); p(V2, run(V2, [0, 2, 3, 4, 3, 2, 1, 2], 5), four, 'PUB'); p(B, line(L3), easy, 'FLUTE'); p(B, run(B, [5, 4, 3, 2, 1, 2, 3, 4], 4), four, 'PUB');
  return t;
}
function pennine() {
  const t = new Tune('PENNINE WAY', 5, 1), c = (s) => s.split(' '), V1 = c('C C F G'), V2 = c('Am Em F G'), V3 = c('F G C C'), HOP = [0, null, null, 7, 12, null, 7, null];
  const L1 = 'G4:2 C5:1 D5:1 E5:3 C5:1 E5:2 D5:1 C5:1 G4:4 A4:2 C5:1 D5:1 F5:3 A5:1 G5:2 F5:1 D5:1 B4:4', L2 = 'C5:2 E5:2 A5:3 G5:1 B5:2 G5:2 E5:4 A5:2 F5:1 A5:1 C6:3 A5:1 G5:1 A5:1 G5:1 F5:1 D5:4', L3 = 'A5:3 F5:1 C5:2 F5:2 B5:3 G5:1 D5:2 G5:2 C6:2 G5:1 E5:1 G5:2 E5:1 C5:1 C5:4 .:4';
  const beat = 'k.h.s.hhk.h.s.h.k.h.s.hhk.h.s.ts', p = (h, lead, sound, drums = beat) => t.add({ lead, bass: octaves(h, HOP), chord: every(h, 8, (o, i, x) => { o[i + 2] = x; o[i + 6] = x; }), drums, sound });
  p(V1, line(L1), 'PUB'); p(V3, line(L3), 'PUB'); p(V1, line(L1), 'CORNET'); p(V3, line(L3), 'CORNET'); p(V2, line(L2), 'CORNET'); p(V2, line(L2), 'FLUTE'); p(V1, run(V1, [0, 1, 2, 3, 2, 1, 2, 3], 4), 'PUB'); p(V3, line(L3), 'CORNET', 'k.h.s.h.k.h.s.h.k.t.s.t.x...c.c.');
  return t;
}

// ===========================================================================
//  The second set: four classics and four of our own
// ===========================================================================
// Sounds that the first set does not have. A tune brings its own sixteen, so
// they take the place of sounds that it does not use.
const curve = (n, f) => Array.from({ length: n }, (_, i) => Math.max(0, Math.min(15, Math.round(f(i / (n - 1))))));
const MORE = {
  PIPE: { name: 'PIPE', col: 1, vol: [9, 12, 13, 13], end: 1, pace: 1 },                                      // an organ
  PEDAL: { name: 'PEDAL', col: 10, tone: 1, wave: 1, rate: 0, vol: [14, 14], end: 1 },                         // and its feet
  HARPSI: { name: 'HARPSI', col: 5, vol: curve(32, (t) => 14 * Math.pow(1 - t, 1.6) + 1), pace: 2, end: 1 },
  PIANO: { name: 'PIANO', col: 1, vol: curve(32, (t) => 13 * Math.pow(1 - t, 1.1) + 2), pace: 3, end: 1 },
  LEFT: { name: 'LEFT', col: 9, vol: curve(32, (t) => 10 * Math.pow(1 - t, 1.2) + 2), pace: 3, end: 1 },
  SYNTH: { name: 'SYNTH', col: 7, vol: [10, 13, 14, 13, 12, 12, 11, 11, 10, 10], pace: 2, end: 1, trem: [1, 5, 10], crush: 1 },
  PLUCK: { name: 'PLUCK', col: 12, vol: [12, 11, 9, 8, 7, 6, 5, 4, 3, 2, 2, 1], pace: 2, end: 1 },
  PAD: { name: 'PAD', col: 15, vol: [4, 6, 8, 9, 9, 8], pace: 5, end: 1, arp: 2 },
  VIBES: { name: 'VIBES', col: 6, vol: curve(32, (t) => 13 * Math.pow(1 - t, 1.3) + 1), pace: 3, end: 1, trem: [1, 6, 6] },
};
// Two voices and a bass as they stand in the score: lists of notes as long as
// you like, cut into patterns. Every voice: [notes, sound].
class Score extends Tune {
  constructor(name, tempo, use, swing = 0) { super(name, tempo, swing); this.use = {}; Object.entries(use).forEach(([k, old]) => { this.use[k] = NO[old]; }); }
  sound(k) { const n = this.use[k] ?? NO[k]; if (n === undefined) throw new Error('sound ' + k); return n; }
  voices(top, mid, low, drums = '') {
    const len = Math.max(top[0].length, mid[0].length, low[0].length); if (len % 32) throw new Error(`${this.name}: ${len} steps is no whole number of patterns (${top[0].length} ${mid[0].length} ${low[0].length})`);
    for (const v of [top, mid, low]) if (v[0].length && v[0].length !== len) throw new Error(`${this.name}: voices of ${[top, mid, low].map((x) => x[0].length)}`);
    for (let p = 0; p < len; p += 32) this.cells((s) => [[top, 0], [mid, 0], [low, 0]].map(([v]) => [v[0][p + s] || 0, 0, v[1]]), drums.length > 32 ? drums.slice(p, p + 32) : drums);
    return this;
  }
  // get(step) = three times [note, kind of chord, sound]
  cells(get, drums = '') {
    const p = new Uint8Array(256);
    for (let s = 0; s < 32; s++) {
      get(s).forEach(([n, kind, snd], t) => { if (!n) return; if (n < 1 || n > 97) throw new Error(`${this.name}: note ${n}`); p.set([n, kind << 4 | this.sound(snd)], s * 8 + t * 2); });
      const d = DRUM[drums[s]]; if (d) p.set([SOUNDS[NO[d]].own + 2, NO[d]], s * 8 + 6);
    }
    const k = Buffer.from(p).toString('hex'); if (!this.no.has(k)) { this.no.set(k, this.pats.length); this.pats.push(p); } this.song.push(this.no.get(k)); return this;
  }
  bytes() { const b = super.bytes(); for (const [k, i] of Object.entries(this.use)) b.set(soundBytes(MORE[k]), 0x80 + i * 48); return b; }
}
const rest = (n) => [1, ...Array(n - 1).fill(0)];
const up = (l, n) => l.map((x) => (x > 1 ? x + n : x));
// notes of one length each: 'C4 E4 .' with n steps for every word; '-' holds
const even = (s, n) => s.trim().split(/[\s|]+/).flatMap((w) => [w === '-' ? 0 : w === '.' ? 1 : K.noteNo(w), ...Array(n - 1).fill(0)]);

// ---- J. S. Bach, Toccata and Fugue in D minor: the opening, and then the
// subject of the fugue. How the voices go on under it is worked out here for
// three voices; the great fugue itself has four, and pedals ----
function toccata() {
  const t = new Score('TOCCATA', 5, { PIPE: 'CORNET', PEDAL: 'BUZZ' }), P = 'PIPE', none = [[], P];
  const a = line('A5:2 G5:2 A5:20 .:8 G5:2 F5:2 E5:2 D5:2 C#5:6 D5:14 .:4'), b = line('A4:2 G4:2 A4:20 .:8 E4:4 F4:4 C#4:6 D4:14 .:4');
  t.voices([a, P], [up(a, -12), P], none); t.voices([b, P], [up(b, -12), P], none); t.voices([up(a, -24), P], [up(a, -12), P], none);
  // the pedal, and over it the chord that is built up from below
  t.voices([line('.:12 A#4:4 C#5:4 E5:12 E5:16 D5:16'), P], [line('.:4 C#4:4 E4:4 G4:20 G4:12 F#4:20'), P], [line('D2:64'), 'PEDAL']);
  // runs down, broken, and the chord again
  const run1 = even('D5 E5 C#5 D5 E5 C#5 D5 E5 C#5 D5 E5 F5 G5 E5 F5 G5 E5 F5 G5 E5 F5 G5 A5 A#5 G5 A5 A#5 G5 A5 A#5 G5 A5', 1);
  t.voices([run1, P], [up(run1, -12), P], none);
  const run2 = even('A#5 G5 E5 C#5 A5 F5 D5 A4 G5 E5 C#5 A#4 F5 D5 A4 F4 E5 C#5 A#4 G4 D5 A4 F4 D4 C#5 A4 G4 E4 D5 - - -', 1);
  t.voices([run2, P], [line('G4:4 F4:4 E4:4 D4:4 G4:4 F4:4 E4:4 F4:4'), P], [line('C#3:4 D3:4 E3:4 F3:4 C#3:4 D3:4 A2:4 D3:4'), 'PEDAL']);
  // the subject: one voice that sounds like two
  const S1 = even('. A4 G4 A4 F4 A4 E4 A4 D4 A4 C#4 A4 D4 A4 E4 A4', 1), S2 = even('F4 A4 A3 A4 B3 A4 C#4 A4 D4 A4 C#4 A4 D4 A4 E4 A4', 1), S = [...S1, ...S2];
  const under = (h, oct) => every(h.split(' '), 4, (o, i, c) => { const r = at(chordOf(c).root, oct); o[i] = r; o[i + 2] = r + 7; });
  t.loop = t.song.length;
  t.voices([S, P], none, none);
  t.voices([up(S, 5), P], [line('F4:4 E4:4 D4:4 C#4:4 D4:4 F4:4 G4:4 F4:4'), P], none);                                      // the answer, a fourth up
  t.voices([line('A5:4 G5:4 F5:4 E5:4 D5:4 E5:4 F5:4 E5:4'), P], [S, P], [under('Dm A Dm Dm Dm A Dm A', 2), 'TUBA']);
  t.voices([even('D5 F5 E5 D5 C5 E5 D5 C5 A#4 D5 C5 A#4 A4 C5 A#4 A4 G4 A#4 A4 G4 F4 A4 G4 F4 E4 G4 F4 E4 C#4 E4 A4 G4', 1), P], [line('F4:4 E4:4 D4:4 C4:4 A#3:4 A3:4 G3:4 A3:4'), P], [line('D3:4 A2:4 A#2:4 F2:4 G2:4 D2:4 C2:4 A2:4'), 'TUBA']);
  t.voices([line('A5:2 F5:2 G5:2 E5:2 F5:2 D5:2 E5:2 C#5:2 D5:4 E5:4 F5:4 E5:4'), P], [line('D4:4 C#4:4 D4:4 A3:4 F4:4 G4:4 A4:4 G4:4'), P], [up(S, -12), 'TUBA']);  // down below
  t.voices([even('F5 A5 G5 F5 E5 G5 F5 E5 D5 F5 E5 D5 C#5 E5 D5 C#5 D5 A4 F4 D4 G5 D5 A#4 G4 A5 E5 C#5 A4 D5 A4 F4 D4', 1), P], [line('A4:4 G4:4 F4:4 E4:4 F4:4 A#4:4 A4:4 F4:4'), P], [line('D3:4 C3:4 A#2:4 A2:4 D3:4 G2:4 A2:4 D2:4'), 'PEDAL']);
  t.voices([line('D5:8 C#5:8 D5:16'), P], [line('A#4:8 E4:8 F#4:16'), P], [line('G2:8 A2:8 D2:16'), 'PEDAL']);
  return t;
}
// ---- J. S. Bach, Prelude in C from The Well-Tempered Clavier: five notes a
// bar, and the ear makes the tune ----
function prelude() {
  const t = new Score('PRELUDE IN C', 6, { HARPSI: 'CORNET', LEFT: 'TUBA', PLUCK: 'PUB' });
  const bars = 'C4 E4 G4 C5 E5|C4 D4 A4 D5 F5|B3 D4 G4 D5 F5|C4 E4 G4 C5 E5|C4 E4 A4 E5 A5|C4 D4 F#4 A4 D5|B3 D4 G4 D5 G5|B3 C4 E4 G4 C5|A3 C4 E4 G4 C5|D3 A3 D4 F#4 C5|G3 B3 D4 G4 B4|G3 A#3 E4 G4 C#5|F3 A3 D4 A4 D5|F3 G#3 D4 F4 B4|E3 G3 C4 G4 C5|E3 F3 A3 C4 F4|D3 F3 A3 C4 F4|G2 D3 G3 B3 F4|C3 E3 G3 C4 E4|C3 G3 A#3 C4 E4|F2 F3 A3 C4 E4|F#2 C3 A3 C4 D#4|G#2 F3 B3 C4 D4|G2 F3 G3 B3 D4|G2 E3 G3 C4 E4|G2 D3 G3 C4 F4|G2 D3 G3 B3 F4|G2 D#3 A3 C4 F#4|G2 E3 G3 C4 G4|G2 D3 G3 C4 F4|G2 D3 G3 B3 F4|C2 C3 G3 A#3 E4'.split('|');
  if (bars.length !== 32) throw new Error('the prelude');
  const top = [], mid = [], low = [];
  for (const b of bars) { const [b1, b2, a, c, e] = b.split(' ').map(K.noteNo); for (let half = 0; half < 2; half++) { low.push(b1, 0, 0, 0, 0, 0, 0, 0); mid.push(half ? 0 : 1, b2, 0, 0, 0, 0, 0, 0); if (half) mid[mid.length - 8] = 0; top.push(1, 0, a, c, e, a, c, e); } }
  const tail = (s) => s.split(' ').map(K.noteNo);
  top.push(...[1, 0], ...tail('F3 A3 C4 F4 C4 A3 C4 A3 F3 A3 F3 D3 F3 D3'), ...[1, 0], ...tail('G4 B4 D5 F5 D5 B4 D5 B4 G4 B4 D4 F4 E4 D4'), ...line('C5:32'));
  mid.push(...line('.:1 C3:15 .:1 B2:15 G4:32')); low.push(...line('C2:16 C2:16 C2:32'));
  t.voices([top, 'HARPSI'], [mid, 'LEFT'], [low, 'LEFT']);
  return t;
}
// ---- Ludwig van Beethoven, Fuer Elise: the part that everybody knows ----
function elise() {
  const t = new Score('FUR ELISE', 6, { PIANO: 'CORNET', LEFT: 'TUBA' });
  const A = 'E5 D#5 E5 B4 D5 C5 A4 - . C4 E4 A4 B4 - . E4 G#4 B4 C5 - . E4 E5 D#5 E5 D#5 E5 B4 D5 C5 A4 - . C4 E4 A4 B4 - . E4 C5 B4 ', La = '. . . . . . A2 E3 A3 . . . E2 E3 G#3 . . . A2 E3 A3 . . . . . . . . . A2 E3 A3 . . . E2 E3 G#3 . . . ';
  const top = 'E5 D#5 ' + A + 'A4 - - - ' + 'E5 D#5 ' + A + 'A4 - . B4 C5 D5 E5 - - G4 F5 E5 D5 - - F4 E5 D5 C5 - - E4 D5 C5 B4 - . E4 E5 . . E5 E6 . . D#5 E5 . . D#5 E5 D#5 ' + A + 'A4 - - - - -';
  const low = '. . ' + La + 'A2 E3 A3 . ' + '. . ' + La + 'A2 E3 A3 . . . C3 G3 C4 . . . G2 G3 B3 . . . A2 E3 A3 . . . E2 E3 E4 . . E4 . . . . . . . . . . . . ' + La + 'A2 E3 A3 . . .';
  // the left hand rings on: its first note in the bass, the others between
  const L = low.trim().split(/\s+/), bass = L.map((w, i) => (/^[A-G]#?2$/.test(w) || (w === 'C3') ? w : w === '.' && L[i - 1] === '.' ? '-' : w === '.' ? '-' : '-')), mid = L.map((w) => (/[34]$/.test(w) && w !== 'C3' ? w : '-'));
  const fill = (s) => { const l = even(s, 2); while (l.length % 32) l.push(l.length % 32 === 16 ? 1 : 0); return l; };
  t.voices([fill(top), 'PIANO'], [fill(mid.join(' ')), 'LEFT'], [fill(bass.join(' ')), 'LEFT']);
  return t;
}
// ---- Johann Pachelbel, Canon in D: eight notes in the bass, over and over,
// and one voice after the other with the same tune ----
function canon() {
  const t = new Score('CANON IN D', 5, { SYNTH: 'CORNET', PLUCK: 'PUB', PEDAL: 'BUZZ' });
  const bass = line('D3:4 A2:4 B2:4 F#2:4 G2:4 D2:4 G2:4 A2:4');
  const V = [
    line('F#5:4 E5:4 D5:4 C#5:4 B4:4 A4:4 B4:4 C#5:4'), line('D5:4 C#5:4 B4:4 A4:4 G4:4 F#4:4 G4:4 E4:4'),
    line('D4:2 F#4:2 A4:2 G4:2 F#4:2 D4:2 F#4:2 E4:2 D4:2 B3:2 D4:2 A4:2 G4:2 B4:2 A4:2 G4:2'), line('F#4:2 D4:2 E4:2 C#5:2 D5:2 F#5:2 A5:2 A4:2 B4:2 G4:2 A4:2 F#4:2 D4:2 D5:2 D5:3 C#5:1'),
    even('D5 C#5 D5 D4 C#4 A4 E4 F#4 D4 D5 C#5 B4 C#5 F#5 A5 B5 G5 F#5 E5 G5 F#5 E5 D5 C#5 B4 A4 G4 F#4 E4 G4 F#4 E4', 1),
    even('A5 - F#5 G5 A5 - F#5 G5 A5 A4 B4 C#5 D5 E5 F#5 G5 F#5 - D5 E5 F#5 - F#4 G4 A4 B4 A4 G4 A4 F#4 G4 A4', 1), even('G4 - B4 A4 G4 - F#4 E4 F#4 E4 D4 E4 F#4 G4 A4 B4 G4 - B4 A4 B4 - C#5 D5 A4 B4 C#5 D5 E5 F#5 G5 A5', 1),
    line('F#5:4 E5:4 D5:4 C#5:4 B4:4 A4:4 B4:4 C#5:4')];
  const beat = 'k...h...s...h...k...h...s...h.h.', full = 'k.h.s.h.k.hks.h.k.h.s.h.k.hks.ss';
  t.voices([rest(32), 'SYNTH'], [rest(32), 'PLUCK'], [bass, 'TUBA']);
  for (let i = 0; i <= V.length; i++) t.voices([V[i] || line('D5:32'), 'SYNTH'], [i ? V[i - 1] : rest(32), 'PLUCK'], [i < 7 ? bass : line('D3:4 A2:4 B2:4 F#2:4 G2:4 D2:4 A2:4 D2:4'), 'TUBA'], i < 2 ? '' : i < 4 ? beat : i < 8 ? full : 'x');
  // and once more in the clothes of 1985
  const oct = [bass.map((_, i) => { const r = bass[i & ~3]; return i & 1 ? 0 : i & 2 ? r + 12 : r; }), 'PEDAL'];
  for (const i of [0, 1, 4, 5, 6]) t.voices([V[i], 'SYNTH'], [up(V[Math.max(0, i - 1)], i < 2 ? -12 : 0), 'PLUCK'], oct, full);
  t.voices([line('D5:32'), 'SYNTH'], [line('A4:32'), 'PLUCK'], [line('D2:32'), 'PEDAL'], 'x');
  return t;
}
// ---- four of our own ----
// one bar of 32 steps from chords: bass, chord track and melody
const song = (name, tempo, use, swing) => {
  const t = new Score(name, tempo, use, swing);
  t.bar = (ch, lead, { snd = 'SYNTH', bass, low = 'BUZZ', pad = [0], strum = 'ORGAN', arp = null, arpSnd = 'PLUCK', drums = '' }) => {
    const c = ch.split(' '), w = 32 / c.length, L = typeof lead === 'string' ? line(lead) : lead; if (L.length && L.length !== 32) throw new Error(`${name}: a melody of ${L.length} steps: ${lead}`);
    return t.cells((s) => {
      const k = chordOf(c[Math.floor(s / w)]), i = s % w, b = bass[s % bass.length], n = [0, k.third, k.kind === kinds['0,4,10'] ? 10 : 7, 12, 12 + k.third, 19, 24];
      return [[L[s] || 0, 0, snd], arp ? [at(k.root, 4) + n[arp[s % arp.length]], 0, arpSnd] : pad.includes(i) ? [at(k.root, 4), k.kind, strum] : [0, 0, strum], b === null ? [0, 0, low] : [at(k.root, 2) + b, 0, low]];
    }, drums);
  };
  return t;
};
// flat out along the ring road
function turbo() {
  const t = song('TURBO LANE', 4, { SYNTH: 'CORNET', PLUCK: 'PUB', PAD: 'WIND' }), B = [0, 0, 12, 0, 0, 12, 0, 12], A = [0, 2, 3, 2, 4, 2, 3, 2], A2 = [3, 4, 5, 4, 6, 5, 4, 5];
  const D = 'k.h.s.hkk.h.s.h.k.h.s.hkk.h.s.ss', d = 'k...k...k...k...k...k...k...s.s.', o = { bass: B, arp: A, drums: D };
  t.bar('Em Em', [], { bass: B, pad: [], drums: d }); t.bar('Em C', [], { bass: B, arp: A, drums: d }); t.loop = 2;
  const V = [['Em C', 'E5:3 G5:3 B5:2 A5:3 G5:3 F#5:2 E5:6 G5:2 C5:4 D5:4'], ['D Bm', 'D5:3 F#5:3 A5:2 G5:3 F#5:3 E5:2 F#5:6 D5:2 B4:8'], ['Em C', 'E5:3 G5:3 B5:2 A5:3 B5:3 D6:2 C6:6 B5:2 A5:4 G5:4'], ['D B', 'F#5:3 A5:3 D6:2 C6:2 B5:2 A5:2 F#5:2 D#5:4 F#5:4 B5:6 .:2']];
  const C = [['C D', 'G5:6 E5:2 G5:4 C6:4 B5:2 A5:2 F#5:2 A5:2 D6:8'], ['Em G', 'E6:6 D6:2 B5:4 G5:4 D6:3 B5:3 G5:2 A5:4 B5:4'], ['C D', 'C6:2 B5:2 C6:2 E6:2 G5:8 D6:2 C6:2 D6:2 F#6:2 A5:8'], ['Em Em', 'E6:3 B5:3 G5:2 E5:3 G5:3 B5:2 E6:12 .:4']];
  const verse = (x) => V.forEach(([h, l]) => t.bar(h, l, { ...o, ...x })), chorus = (x) => C.forEach(([h, l]) => t.bar(h, l, { ...o, arp: A2, ...x }));
  verse(); chorus(); t.bar('Am C', 'A5:1 C6:1 E6:1 C6:1 A5:1 C6:1 E6:1 C6:1 G5:1 C6:1 E6:1 C6:1 G5:1 C6:1 E6:1 C6:1 E5:1 G5:1 C6:1 G5:1 E5:1 G5:1 C6:1 G5:1 D5:1 G5:1 B5:1 G5:1 E5:1 G5:1 B5:1 G5:1', o); t.bar('F# B', 'F#5:1 A#5:1 C#6:1 A#5:1 F#5:1 A#5:1 C#6:1 A#5:1 E5:1 A#5:1 C#6:1 A#5:1 F#5:1 A#5:1 C#6:1 E6:1 D#6:4 B5:4 F#5:4 D#5:4', o);
  verse({ snd: 'PUB', arp: null, pad: [0, 3, 6, 8, 11, 14] }); chorus(); t.bar('C D', 'G5:8 E5:8 A5:8 F#5:8', { ...o, drums: d }); t.bar('Em Em', 'B5:16 .:16', { ...o, drums: d });
  return t;
}
// easy listening: a promenade out of season
function seaFront() {
  const t = song('SEA FRONT', 5, { VIBES: 'CORNET', PLUCK: 'PUB', LEFT: 'WIND' }), B = [0, null, null, 7, null, null, 12, null, 0, null, null, 7, null, 7, null, null], P = [2, 5, 8, 12, 14], D = 'k..h..h.k..h..h.k..h..h.k..h.sh.';
  const o = { snd: 'VIBES', low: 'TUBA', strum: 'BANJO', pad: P, bass: B, drums: D };
  const V = [['F Dm', 'C5:3 A4:3 C5:2 E5:6 D5:2 C5:4 A4:12'], ['Gm C7', 'A#4:3 A4:3 A#4:2 D5:6 C5:2 A#4:4 G4:8 A4:4'], ['F Dm', 'C5:3 A4:3 C5:2 F5:6 E5:2 D5:4 A5:12'], ['Gm C7', 'G5:3 F5:3 D5:2 A#4:4 D5:4 E5:4 D5:4 C5:6 .:2']];
  const M = [['A# C7', 'D5:6 F5:2 A5:4 G5:4 E5:6 G5:2 A#5:4 A5:4'], ['Am Dm', 'G5:3 E5:3 C5:2 E5:8 F5:3 D5:3 A4:2 D5:8'], ['Gm C7', 'A#4:2 D5:2 G5:4 F5:2 D5:2 A#4:4 A4:2 C5:2 E5:4 G5:4 E5:4'], ['F F7', 'F5:3 C5:3 A4:2 C5:8 D#5:3 C5:3 A4:2 F4:8']];
  const all = (x, y = {}) => x.forEach(([h, l]) => t.bar(h, l, { ...o, ...y }));
  t.bar('F Dm', [], o); t.bar('Gm C7', [], o); t.loop = 2; all(V); all(V.slice(0, 3)); t.bar('C7 F', 'G5:3 E5:3 C5:2 A#4:4 G4:4 F4:10 .:6', o); all(M); all(V, { snd: 'FLUTE' }); all(M, { snd: 'FLUTE' });
  t.bar('A# C7', 'D5:3 F5:3 D5:2 C5:8 E5:3 G5:3 E5:2 D5:8', o); t.bar('F F', 'F5:16 .:16', { ...o, drums: 'k..h..h.k..h..h.x' });
  return t;
}
// the clever one: two tunes that fit on each other, bars counted in threes
// over a beat of four, and the whole thing up a tone and back
function clockwork() {
  const t = song('CLOCKWORK', 5, { HARPSI: 'CORNET', PLUCK: 'PUB', SYNTH: 'WIND' }), D = 'k..h..k.s..h..h.k..h..k.s..h.kss', T = 'h.h.h.h.h.h.h.h.';
  const X = 'D5:1 F5:1 A5:1 D5:1 F5:1 A5:1 G5:1 E5:1 C5:1 E5:1 G5:1 C5:1 E5:1 G5:1 F5:1 E5:1 D5:1 F5:1 A#5:1 D5:1 F5:1 A#5:1 A5:1 F5:1 C#5:1 E5:1 A5:1 C#5:1 E5:1 A5:1 G5:1 E5:1', Y = 'A4:6 D5:6 C5:4 G4:6 C5:6 .:4';
  const lines = { x: line(X), y: line('D4:6 E4:6 F4:4 E4:6 D4:6 C4:4'), z: line('D5:4 A5:3 G5:1 F5:4 E5:4 D5:3 F5:1 E5:2 D5:2 C#5:4 A4:4'), w: line('F5:3 E5:3 D5:2 A5:6 G5:2 F5:3 G5:3 F5:2 E5:4 C#5:4'), v: line('D6:3 C6:3 A#5:2 A5:3 G5:3 F5:2 G5:3 F5:3 D5:2 E5:4 A5:4') };
  const low = (h, up2 = 0) => { const o = []; h.split(' ').forEach((c) => { const r = at(chordOf(c).root, 2) + up2; o.push(r, 0, 0, r + 12, 0, 0, r + 7, 0); }); return o; };
  const H = 'Dm C A# A', play = (top, mid, k, drums, a = 'HARPSI', b = 'PLUCK', h = H) => t.voices([top ? up(lines[top], k) : rest(32), a], [mid ? up(lines[mid], k) : rest(32), b], [low(h, k), 'TUBA'], drums);
  void Y; play(null, 'x', -0, T + T, 'HARPSI', 'PLUCK'); t.loop = 1; play('z', 'x', 0, D); play('w', 'x', 0, D); play('z', 'x', 0, D); play('v', 'x', 0, D);
  play('x', 'y', 0, T + T); play('x', 'z', 0, D); play('v', 'z', 0, D, 'SYNTH'); play('w', 'v', 0, D, 'SYNTH');
  play('z', 'x', 2, D); play('w', 'x', 2, D); play('v', 'z', 2, D, 'SYNTH'); play('v', 'x', 2, D, 'SYNTH');
  play('x', null, 0, ''); play('z', 'w', 0, T + T, 'HARPSI', 'HARPSI'); play('v', 'z', 0, D, 'SYNTH'); play('w', 'x', 0, 'k..h..k.s..h..h.k..h..k.x..s..s.');
  return t;
}
// slow, and a little sad: the last bus has gone
function lastBus() {
  const t = song('LAST BUS', 7, { SYNTH: 'CORNET', PLUCK: 'PUB', PAD: 'WIND' }), B = [0, null, null, null, null, null, 0, null, 7, null, null, null, 12, null, 7, null], A = [0, 2, 3, 4, 3, 2, 3, 2], D = 'k.......s.....k.k.......s...h.h.';
  const o = { low: 'TUBA', bass: B, arp: A, drums: D };
  const V = [['Am F', 'E5:6 D5:2 C5:4 A4:4 A4:6 C5:2 F5:8'], ['C G', 'E5:6 D5:2 G4:4 C5:4 B4:6 C5:2 D5:8'], ['Am F', 'E5:6 G5:2 A5:4 E5:4 F5:6 E5:2 C5:8'], ['Dm E', 'D5:4 F5:4 A5:4 F5:4 E5:4 D5:4 B4:4 G#4:4']];
  const C = [['F G', 'A5:6 G5:2 F5:4 C5:4 B5:6 A5:2 G5:4 D5:4'], ['C Am', 'C6:6 B5:2 G5:4 E5:4 A5:10 G5:2 E5:4'], ['F G', 'F5:4 A5:4 C6:4 A5:4 G5:4 B5:4 D6:4 B5:4'], ['E E7', 'E6:8 D6:4 B5:4 G#5:4 B5:4 E5:8']];
  const all = (x, y = {}) => x.forEach(([h, l]) => t.bar(h, l, { ...o, ...y }));
  t.bar('Am F', [], { ...o, drums: '' }); t.bar('C G', [], { ...o, drums: '' }); t.loop = 2; all(V, { drums: '' }); all(V); all(C); all(V, { snd: 'FLUTE' }); all(C); t.bar('F E', 'C6:8 A5:8 B5:8 G#5:8', o); t.bar('Am Am', 'A5:24 .:8', { ...o, drums: 'k.......x' });
  return t;
}

// ===========================================================================
//  Three for the band: a tune to whistle, and then the same tune in one set
//  of clothes after another. All our own.
// ===========================================================================
// a line of the tune is four bars of eight steps: [chords, melody]
const JACKETS = {
  whistle: { snd: 'FLUTE', bass: [0, null, null, null, 7, null, null, null], pad: [2, 6], drums: '....h.......h.......h.......h.h.' },
  march: { snd: 'CORNET', bass: [0, null, null, null, 7, null, null, null], pad: [2, 6], drums: 'k.h.s.h.k.h.s.h.k.h.s.h.k.hss.ss' },
  piano: { snd: 'PUB', strum: 'PUB', bass: [0, 4, 7, 9, 10, 9, 7, 4], pad: [], drums: 'k.h.s.hhk.h.s.hhk.h.s.hhk.h.s.ss', trill: 1 },     // boogie
  tiptoe: { snd: 'TUBA', low: 'TUBA', bass: [0, null, null, null, null, null, null, null], pad: [3, 7], drums: '..h...h...h...h...h...h...h.h.hh', minor: 1, down: 12 },
  island: { snd: 'CORNET', strum: 'ORGAN', bass: [0, null, null, 0, 7, null, 12, null], pad: [1, 3, 5, 7], drums: 'k.h.s.h.k.hks.h.k.h.s.h.k.hks.tt' },
  disco: { snd: 'CORNET', strum: 'ORGAN', low: 'BUZZ', bass: [0, 12, 0, 12, 0, 12, 0, 12], pad: [2, 3, 6], drums: 'k.h.c.h.k.h.c.h.k.h.c.h.k.h.c.cc' },
  gallop: { snd: 'PUB', bass: [0, null, 7, null, 0, null, 7, null], pad: [1, 3, 5, 7], drums: 'k.sskkssk.sskkssk.sskkssk.ssssss', trill: 1 },
  music: { snd: 'BELL', strum: 'FLUTE', bass: [0, null, null, null, null, null, null, null], pad: [], arp: [0, 2, 3, 2, 4, 2, 3, 2], arpSnd: 'BANJO', drums: '' },   // the box on the piano
  all: { snd: 'CORNET', low: 'BUZZ', bass: [0, 0, 12, 0, 7, 7, 12, 7], pad: [2, 4, 6], drums: 'k.hss.hkk.hss.hkk.hss.hkk.ssssss', trill: 1 },
};
function parade(name, tempo, swing, key, T, order, end) {
  const t = new Score(name, tempo, {}, swing), home = NAMES.indexOf(key);
  // in the minor the third and the sixth of the key go down, and the chords with them
  const dark = (n) => (n > 1 && [4, 9].includes(((n - 2 - home) % 12 + 12) % 12) ? n - 1 : n);
  const darker = (c) => { const k = chordOf(c), d = (k.root - home + 12) % 12, r = (x) => NAMES[(home + x) % 12]; return { 0: r(0) + 'm', 2: r(10) + '7', 4: r(7), 5: r(5) + 'm', 7: c, 9: r(8) }[d]; };
  for (const [jacket, up, lines] of order) for (const l of lines.split(' ')) {
    const j = JACKETS[jacket], ch = T[l][0].split(' ').map((c) => (j.minor ? darker(c) : c)); let lead = line(T[l][1]); if (lead.length !== 32 || ch.length !== 4) throw new Error(`${name} ${l}: ${lead.length} steps`);
    if (j.minor) lead = lead.map(dark);
    // a note of two steps gets a neighbour from the chord, the way a pianist cannot leave it alone
    if (j.trill) lead = lead.map((n, s) => { if (n || s < 1 || !(s & 1) || lead[s - 1] < 2) return n; const k = chordOf(ch[s >> 3]), p = lead[s - 1]; for (let d = 3; d < 10; d++) if ([0, k.third, 7].includes(((p - 2 + d - k.root) % 12 + 12) % 12) && p + d + up <= K.noteNo('E6')) return p + d; return n; });   // (higher is shrill)
    const shift = (n) => (n > 1 ? n + up - (j.down || 0) : n), wave = [0, 0, 7, 12, 0, 19];
    t.cells((s) => {
      const k = chordOf(ch[s >> 3]), i = s & 7, b = j.bass[i], n = [0, k.third, 7, 12, 12 + k.third];
      const mid = j.arp ? [at(k.root, 4) + up + n[j.arp[i]], 0, j.arpSnd] : j.pad.includes(i) ? [at(k.root, 4) + up, k.kind, j.strum || 'BANJO'] : [0, 0, 'BANJO'];
      return [[shift(lead[s]), 0, j.snd], mid, b === null ? [0, 0, 'TUBA'] : [at(k.root, 2) + up + (b === 4 ? k.third : b), 0, j.low || 'TUBA']];
    }, j.drums);
  }
  t.cells((s) => { const c = end[s >> 3]; const l = line(c[1])[s & 7], k = chordOf(c[0]); return [[l, 0, 'CORNET'], [s & 7 ? 0 : at(k.root, 4), k.kind, 'BANJO'], [s & 7 ? 0 : at(k.root, 2), 0, 'TUBA']]; }, 's.s.s.s.s.s.s.ssx.......x.......');
  t.loop = order[0][2].split(' ').length; return t;
}
// they cross the road when they like, and in order of size
const ducks = () => parade('DUCK PARADE', 6, 0, 'C', {
  A: ['C Dm G7 C', 'E5:2 C5:1 E5:1 G5:2 E5:2 F5:2 D5:1 F5:1 A5:4 G5:1 F5:1 E5:1 D5:1 B4:2 D5:2 C5:2 G4:2 E4:2 .:2'],
  Z: ['C Dm G7 C', 'E5:2 C5:1 E5:1 G5:2 E5:2 F5:2 D5:1 F5:1 A5:4 B5:2 A5:1 G5:1 F5:2 D5:2 C5:2 E5:2 C5:2 .:2'],
  B: ['Am Em F C', 'A5:3 G5:1 E5:2 C5:2 G5:3 E5:1 B4:4 F5:1 F5:1 A5:2 C6:2 A5:2 G5:6 .:2'],
  C: ['Am Em D7 G7', 'A5:3 G5:1 E5:2 C5:2 G5:3 E5:1 B4:2 E5:2 F#5:1 F#5:1 A5:2 D6:2 C6:2 B5:2 G5:2 D5:2 G4:2'],
}, [['whistle', 0, 'A Z'], ['march', 0, 'A Z B C A Z'], ['tiptoe', 0, 'A Z B Z'], ['piano', 0, 'A Z B C A Z'], ['island', 5, 'A Z B Z'], ['music', 0, 'A Z'], ['all', 2, 'A Z B C A Z']],
  [['F', 'A5:1 G5:1 F5:1 G5:1 A5:2 C6:2'], ['G7', 'B5:1 A5:1 G5:1 F5:1 D5:2 B4:2'], ['C', 'C5:2 .:6'], ['C', 'C5:2 .:6']]);
// every puddle between the bus stop and school, with a skip in it
const wellingtons = () => parade('WELLINGTONS', 6, 1, 'F', {
  A: ['F F A# C7', 'C5:2 F5:1 F5:1 F5:2 A5:2 G5:1 F5:1 G5:1 A5:1 F5:4 D5:2 D5:1 F5:1 A#5:2 F5:2 E5:1 F5:1 G5:1 E5:1 C5:4'],
  Z: ['F F C7 F', 'C5:2 F5:1 F5:1 F5:2 A5:2 G5:1 F5:1 G5:1 A5:1 F5:4 A#5:2 G5:1 E5:1 C5:2 E5:2 F5:2 C5:2 F5:2 .:2'],
  B: ['Dm A7 A# F', 'D5:1 E5:1 F5:2 A5:2 F5:2 E5:1 F5:1 G5:2 E5:4 D5:1 F5:1 A#5:2 A5:2 G5:2 A5:4 C6:4'],
  C: ['Dm G7 C C7', 'D5:1 E5:1 F5:2 A5:2 F5:2 D5:1 F5:1 B5:2 A5:2 G5:2 C6:2 G5:2 E5:2 G5:2 A#5:1 A5:1 G5:1 F5:1 E5:2 C5:2'],
}, [['march', 0, 'A Z'], ['piano', 0, 'A Z B C A Z'], ['island', 0, 'A Z B Z'], ['tiptoe', 2, 'A Z B Z'], ['whistle', 5, 'A Z B C A Z'], ['all', 0, 'A Z B C A Z']],
  [['A#', 'D6:2 A#5:1 A#5:1 F5:2 A#5:2'], ['C7', 'C6:1 A#5:1 G5:1 E5:1 C5:2 E5:2'], ['F', 'F5:2 .:6'], ['F', 'F5:2 .:6']]);
// everybody has something to bang on
const saucepans = () => parade('SAUCEPANS', 5, 0, 'G', {
  A: ['G Em Am D7', 'D5:1 B4:1 D5:1 G5:3 D5:2 E5:1 D5:1 E5:1 B5:3 G5:2 C5:1 E5:1 A5:2 G5:1 E5:1 C5:2 D5:2 F#5:1 A5:1 D5:4'],
  Z: ['G Em D7 G', 'D5:1 B4:1 D5:1 G5:3 D5:2 E5:1 D5:1 E5:1 B5:3 G5:2 C6:1 B5:1 A5:1 F#5:3 D5:2 G5:3 D5:1 G5:2 .:2'],
  B: ['C G Am D', 'E5:1 G5:1 C6:3 B5:1 A5:2 G5:1 B5:1 D6:3 B5:1 G5:2 A5:1 C6:1 E6:2 D6:1 C6:1 A5:2 F#5:2 A5:2 D6:4'],
  C: ['C G A7 D7', 'E5:1 G5:1 C6:3 B5:1 A5:2 G5:1 B5:1 D6:3 B5:1 G5:2 C#6:2 A5:1 G5:1 E5:2 A5:2 D6:1 C6:1 A5:1 F#5:1 D5:4'],
}, [['island', 0, 'A Z'], ['gallop', 0, 'A Z B C A Z'], ['disco', -2, 'A Z B C A Z'], ['music', 0, 'A Z'], ['tiptoe', 0, 'A Z B Z'], ['gallop', 3, 'A Z B Z'], ['all', 0, 'A Z B C A Z']],
  [['C', 'E6:1 C6:1 G5:1 C6:1 E6:2 C6:2'], ['D7', 'D6:1 A5:1 F#5:1 A5:1 D6:2 C6:2'], ['G', 'B5:2 .:6'], ['G', 'G5:2 .:6']]);

// [name on the disc, bytes from &B600 on: the player and the tune]
function all() {
  const engine = new Uint8Array(fs.readFileSync(path.join(__dirname, '..', 'tapes', 'bandstand', 'bandstand.bin'))).slice(0x3600, 0x4000);
  return [mountain(), danube(), britannia(), nightRun(), pennine(), toccata(), prelude(), elise(), canon(), turbo(), seaFront(), clockwork(), lastBus(), ducks(), wellingtons(), saucepans()].map((t) => { const s = t.bytes(), b = new Uint8Array(0xa00 + s.length); b.set(engine); b.set(s, 0xa00); b[0xa0e] = b.length & 255; b[0xa0f] = b.length >> 8; return { name: t.name, bytes: b, seconds: t.song.length * 32 * t.tempo / 50, patterns: t.pats.length }; });
}
module.exports = { all };
if (require.main === module) for (const t of all()) console.log(`${t.name.padEnd(13)} ${t.patterns} patterns, ${t.bytes.length} bytes, ${t.seconds.toFixed(0)} s`);
