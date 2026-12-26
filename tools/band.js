// The band of Manchester Magic: works a tune out into patterns of 32 steps
// with a lead note, a chord, a bass note and a drum on every step, in any key
// and style. For the sound player in tapes/hopit/game.asm.
'use strict';
const { noteNo } = require('./spaceattack.js');
const NN = (s) => noteNo(s) - 2, bars = (...b) => b.join(' ').split(' ').map((t) => (t === '-' ? 'hold' : t === '.' ? 'rest' : NN(t)));

function makeBand(THEME) {
  const ROOT = { C: 0, D: 2, E: 4, F: 5, G: 7, Ab: 8, A: 9, Bb: 10 };
  const chordOf = (s) => { const m = /^([A-G]b?)(m?)$/.exec(s); return { root: ROOT[m[1]], minor: !!m[2] }; };
  const chordTable = [], chordNo = new Map();
  const chordId = (root, minor, seven) => { root = ((root % 12) + 12) % 12; const k = root + (minor ? 'm' : '') + (seven ? '7' : ''); if (!chordNo.has(k)) { chordNo.set(k, chordTable.length); chordTable.push([0, minor ? 3 : 4, seven ? 10 : 7].map((i) => { let n = 36 + root + i; while (n > 48) n -= 12; return n; }).sort((a, b) => a - b)); } return chordNo.get(k); };
  const patterns = [], patNo = new Map();
  // style: up = semitones, minor, echo = rests become the last note an octave lower, run = holds and rests become chord notes, beat = the drums
  // skip and dance are for a merry crowd: a bass that jumps octaves and chords between the beats; again = a long note is blown again
  // (boogie and strut also have their own bass and chords, with a blue seventh)
  function pattern(name, st) {
    const key = name + JSON.stringify(st); if (patNo.has(key)) return patNo.get(key);
    let [lead, ch] = typeof THEME[name] === 'function' ? THEME[name]() : THEME[name]; ch = ch.split(' ').map(chordOf);
    const out = { lead: [], chord: [], bass: [], drum: [] }; let last = null, held = 0;
    lead.forEach((n, i) => {
      let c = ch[i >> 3]; const beat = i & 7; let root = c.root, minor = c.minor;
      if (st.minor) { if (root === 0 || root === 5) minor = true; else if (root === 9) { root = 8; minor = false; } }
      if (typeof n === 'number' && st.minor && root !== 2) { const q = n % 12; if (q === 4 || q === 9) n -= 1; else if (q === 11 && root === 8) n -= 1; }
      if (n === 'rest' && st.echo && last !== null) n = last - 12; else if (n === 'rest' && st.run) { const t = [0, minor ? 3 : 4, 7, 12][i & 3] + root + 60 - 12; n = t; } else if (typeof n === 'number') last = n;
      if (n === 'hold') { held++; if (st.again && last !== null && held >= 4 && !(held & 1)) n = last; } else held = 0;
      const up = (v) => (v === 'hold' ? 0 : v === 'rest' ? 1 : (v + st.up > 71 && /boogie|strut/.test(st.beat) ? v + st.up - 12 : Math.min(71, v + st.up)) + 2);
      out.lead.push(up(n));
      const blue = { boogie: [3, 7], strut: [2, 6] }[st.beat];
      out.chord.push(blue ? (blue.includes(beat) ? chordId(root + st.up, minor, true) + 2 : 0) : st.beat === 'soft' ? (beat % 4 === 0 ? chordId(root + st.up, minor) + 2 : 0) : st.beat === 'dance' ? (beat % 4 > 1 ? chordId(root + st.up, minor) + 2 : 0) : beat & 1 ? 0 : beat % 4 === 2 || st.beat === 'fast' ? chordId(root + st.up, minor) + 2 : 0);
      let r = 12 + ((root + st.up) % 12); if (r > 21) r -= 12; const walk = [r, null, r + 12, null, r + 7, null, r + 12, null], pump = [r, r + 12, r, r + 12, r + 7, r + 19, r + 7, r + 12];
      const third = minor ? 3 : 4, boogie = [r, r + third, r + 7, r + 9, r + 10, r + 9, r + 7, r + third], strut = [r, null, r + 7, null, r + 10, null, r + 7, r + third];
      const b = blue ? (st.beat === 'boogie' ? boogie : strut)[beat] : /fast|dance/.test(st.beat) || st.run ? pump[beat] : i >= 28 ? [r, null, r + 4 - (minor ? 1 : 0), null, r + 7, null, r + 11, null][beat] : walk[beat]; out.bass.push(b === null ? 0 : b + 2);
      const D = { skip: [1, 0, 3, 3, 2, 0, 3, 3], dance: [1, 3, 2, 3, 1, 1, 2, 3], march: [1, 0, 3, 0, 2, 0, 3, 3], soft: [1, 0, 0, 3, 2, 0, 3, 0], fast: [1, 3, 2, 3, 1, 3, 2, 3], boogie: [1, 3, 2, 3, 0, 3, 2, 3], strut: [1, 0, 3, 3, 2, 0, 3, 3] }[st.beat]; out.drum.push(i >= 28 && st.beat !== 'soft' ? (st.beat === 'dance' ? [2, 2, 2, 2] : [2, 0, 2, 2])[i & 3] : D[beat]);
    });
    if (out.lead.length !== 32) throw new Error('pattern ' + name + ' ' + out.lead.length);
    patNo.set(key, patterns.length); patterns.push([...out.lead, ...out.chord, ...out.bass, ...out.drum]); return patNo.get(key);
  }
  return { pattern, patterns, chordTable };
}
module.exports = { bars, makeBand };
