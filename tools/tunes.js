// The tunes on the Music disc, for Bandstand (or for CALL &B609 from BASIC).
// Nothing here belongs to anybody else: Grieg (1875), Strauss (1866) and Arne
// (1740) are long out of copyright and arranged here anew; Night Run and
// Pennine Way were made for this disc.
// Used by tools/make-discs.js.
'use strict';
const fs = require('fs');
const path = require('path');
const K = require('./spaceattack.js');
const { SOUNDS, NO, songBytes, kinds } = require('./bandstand.js');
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
// [name on the disc, bytes from &B600 on: the player and the tune]
function all() {
  const engine = new Uint8Array(fs.readFileSync(path.join(__dirname, '..', 'tapes', 'bandstand', 'bandstand.bin'))).slice(0x3600, 0x4000);
  return [mountain(), danube(), britannia(), nightRun(), pennine()].map((t) => { const s = t.bytes(), b = new Uint8Array(0xa00 + s.length); b.set(engine); b.set(s, 0xa00); b[0xa0e] = b.length & 255; b[0xa0f] = b.length >> 8; return { name: t.name, bytes: b, seconds: t.song.length * 32 * t.tempo / 50, patterns: t.pats.length }; });
}
module.exports = { all };
if (require.main === module) for (const t of all()) console.log(`${t.name.padEnd(13)} ${t.patterns} patterns, ${t.bytes.length} bytes, ${t.seconds.toFixed(0)} s`);
