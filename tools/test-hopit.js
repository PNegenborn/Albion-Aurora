// Tests for Hop It!: loads the real tape into an Aurora, listens to the band,
// puts the frog in all kinds of trouble, and lets a robot play that thinks
// ahead. The robot knows the lanes and works out a way across, so it also
// shows that every level can be done.
// Usage: node tools/test-hopit.js [--picture folder] [--part tape|play|music|robot1 ... robot8]
// (the parts can run side by side)
'use strict';
const fs = require('fs');
const path = require('path');
const Aurora = require('../emu/js/aurora.js');
const Iris = require('../emu/js/iris.js');
const Tape = require('../emu/js/tape.js');
const { png } = require('./spaceattack.js');
const { SONGS, patterns, M } = require('./hopit.js');

const ROOT = path.join(__dirname, '..');
const rom = new Uint8Array(fs.readFileSync(path.join(ROOT, 'rom', 'aurora.rom')));
const DIR = path.join(ROOT, 'tapes', 'hopit');
const game = fs.readFileSync(path.join(DIR, 'game.bin'));
const sym = {};
for (const l of fs.readFileSync(path.join(DIR, 'game.sym'), 'utf8').split('\n')) { const [a, n] = l.split(' '); if (n) sym[n] = parseInt(a, 16); }
let pass = 0, fail = 0;
const ok = (c, name, got) => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (got !== undefined ? ': got ' + JSON.stringify(got) : '')); } };
const partAt = process.argv.indexOf('--part');
const part = (n) => partAt < 0 || process.argv[partAt + 1] === n;
const picAt = process.argv.indexOf('--picture');
const picture = (m, name) => { if (picAt > 0) png(path.join(process.argv[picAt + 1], 'ho-' + name + '.png'), Iris.WIDTH * 2, Iris.HEIGHT * 2, (x, y) => { const p = m.iris.frame[(y >> 1) * Iris.WIDTH + (x >> 1)]; return [p & 255, (p >> 8) & 255, (p >> 16) & 255]; }); };

let heard = null;
const buf = new Float32Array(441);
function listen(m) {
  m.ay.render(buf, buf.length, 22050); if (!heard) return;
  const r = m.ay.regs;
  heard.push([0, 1, 2].map((c) => ({ per: r[c * 2] | r[c * 2 + 1] << 8, vol: r[8 + c], tone: !(r[7] >> c & 1), noise: !(r[7] >> (c + 3) & 1) ? r[6] : null })));
}
const frames = (m, n) => { for (let i = 0; i < n; i++) { m.runFrame(); listen(m); } };
const record = (m, n) => { heard = []; frames(m, n); const h = heard; heard = null; return h; };
function type(m, text) {
  for (const c of text) {
    while (((m.ram[0x4013] + 1) & 15) === m.ram[0x4014]) m.runFrame();
    m.ram[0x4003 + m.ram[0x4013]] = c.charCodeAt(0); m.ram[0x4013] = (m.ram[0x4013] + 1) & 15;
  }
}
const text = (m) => { let s = ''; for (let i = 0; i < 960; i++) s += String.fromCharCode(m.iris.vram[0x3800 + i * 2]); return s; };
function until(m, cond, max, what) { let f = 0; while (!cond()) { m.runFrame(); listen(m); if (++f > max) { ok(false, what); return -1; } } return f; }
const KEY = ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'];

function start(level = 1, revision = 2) {
  const m = new Aurora(rom, { revision }); frames(m, 200);
  type(m, 'HIMEM &8000\r'); frames(m, 10); m.ram.set(game, 0x8000); type(m, 'CALL &8000\r'); frames(m, 60);
  const v = (n, x, o = 0) => { if (x !== undefined) m.ram[sym[n] + o] = x; return m.ram[sym[n] + o]; };
  const G = { m, v };
  G.score = () => +[2, 1, 0].map((i) => v('score', undefined, i).toString(16).padStart(2, '0')).join('') * 10;
  G.press = (k, n = 4) => { m.keyboard.press(k); frames(m, n); m.keyboard.release(k); };
  G.ready = () => v('lives') > 0 && v('homes') === 0 && v('lane') === 10 && v('time') > 57 && v('state') === 0 && v('frogx') === 120;
  G.start = () => { G.press('Space'); until(m, G.ready, 200, 'the game begins'); frames(m, 3); if (level > 1) { v('level', level - 1); v('homes', 4); v('state', 3); until(m, () => v('level') === level && G.ready(), 400, 'level ' + level); frames(m, 3); } return G; };
  G.quiet = () => { v('guest', 0); v('guestT', 255); v('ladyon', 0); v('snakeon', 0); };
  G.put = (lane, x) => { v('lane', lane); v('fy', lane * 16 + 8); v('frogx', x); v('hop', 0); v('press', 0); v('far', 10); v('time', 50); };
  G.lane = (l) => { const a = sym.lanes + (l < 6 ? l - 1 : l - 2) * 5, s = m.ram[a + 2] | m.ram[a + 3] << 8; return { pos: m.ram[a] | m.ram[a + 1] << 8, spd: s > 32767 ? s - 65536 : s, cells: m.ram.slice(sym.cells + l * 16, sym.cells + l * 16 + 16) }; };
  return G;
}

// ---- 1. the tape ----
if (part('tape')) {
  const tape = new Tape(); tape.loadATB(fs.readFileSync(path.join(ROOT, 'tapes', 'hopit.atb')));
  const m = new Aurora(rom, { tape }); frames(m, 200);
  tape.play(); type(m, 'LOAD ""\r'); frames(m, 20);
  until(m, () => !tape.motor, 3000, 'the loader loads'); frames(m, 5);
  ok(text(m).includes('Ready'), 'Ready after the loader');
  type(m, 'RUN\r'); frames(m, 20);
  let seen = false, f = 0;
  while (m.cpu.im !== 2 && f++ < 12000) { m.runFrame(); if (!seen && game.slice(0x1000, 0x1040).every((b, i) => m.ram[0x9000 + i] === b)) { seen = true; frames(m, 20); picture(m, 'loading-real'); } }
  ok(m.cpu.im === 2, 'the game starts by itself'); ok(game.every((b, i) => m.ram[0x8000 + i] === b), 'the machine code is the same');
}

// ---- 2. everything that can happen ----
if (part('play')) for (const revision of [2, 1]) {
  const G = start(1, revision), { m, v } = G, R = ' (rev ' + revision + ')'; frames(m, 120); if (revision === 2) picture(m, 'title');
  G.start(); if (revision === 2) picture(m, 'begin'); ok(v('level') === 1 && v('lives') === 4 && G.score() === 0, 'four frogs, no points' + R);
  // the border: every line the same colour in every frame, however busy the game is
  { const W = Iris.WIDTH, first = [], odd = new Set(); for (let f = 0; f < 400; f++) { m.keyboard[f % 24 < 4 ? 'press' : 'release'](f % 48 < 24 ? 'ArrowLeft' : 'ArrowRight'); frames(m, 1); if (v('state') === 0) for (let y = 0; y < Iris.HEIGHT; y++) { const c = m.iris.frame[y * W]; if (first[y] === undefined) first[y] = c; else if (first[y] !== c) odd.add(y); } } m.keyboard.releaseAll(); ok(odd.size === 0, 'the border does not flicker' + R, [...odd]); until(m, () => v('hop') === 0, 40, 'he sits'); G.put(10, 120); frames(m, 2); }
  // hops: 16 pixels in 8 frames, one for every press
  G.quiet(); G.press('ArrowLeft', 30); ok(v('frogx') === 104, 'one hop to the left, however long you press' + R, v('frogx'));
  G.press('ArrowRight', 2); G.press('ArrowRight', 1); frames(m, 1); G.press('ArrowRight', 2); frames(m, 20); ok(v('frogx') === 136, 'a press during a hop is kept' + R, v('frogx'));
  G.press('ArrowDown', 5); frames(m, 10); ok(v('lane') === 10, 'not lower than the bank' + R);
  G.put(10, 8); G.press('ArrowLeft', 5); frames(m, 10); ok(v('frogx') === 8, 'not off the bank' + R, v('frogx'));
  // carried by a log, as fast as the log
  for (const l of [1, 2, 3, 4]) { const L = G.lane(l); let best = -1; for (let x = 60; x < 180; x += 4) { const c = L.cells[((x + 8 + (L.pos >> 8)) & 255) >> 4], d = L.cells[((x + 24 + (L.pos >> 8)) & 255) >> 4]; if (c && d && c !== M.DIVER && d !== M.DIVER) { best = x; break; } } if (best < 0) continue; G.quiet(); G.put(l, best); const a = v('frogx'); frames(m, 32); const want = -L.spd * 32 / 256; ok(Math.abs(v('frogx') - a - want) <= 1.1 && v('state') === 0, 'carried along in lane ' + l + R, [v('frogx') - a, want, v('state')]); }
  G.put(10, 120); frames(m, 2);
  // into the water, under a car, off the screen
  const lose = (what, f, st) => { const n = v('lives'); v('time', 50); f(); until(m, () => v('state') === st, 400, what); if (revision === 2) { frames(m, 45); picture(m, what.replace(/ /g, '-')); } until(m, () => v('lives') === n - 1, 300, what + ' costs a frog'); until(m, () => v('state') === 0 && v('lane') === 10, 60, what + ': the next one'); ok(v('frogx') === 120 && v('playing') === 1, what + ': from the bank again, with music' + R); v('lives', 4); };
  lose('in the water', () => { const L = G.lane(3); for (let x = 40; x < 200; x++) if ([3, 8, 12].every((q) => L.cells[((x + q + (L.pos >> 8)) & 255) >> 4] === M.WATER)) { G.put(3, x); return; } }, 2);
  lose('under a car', () => G.put(7, 120), 1);
  lose('off the screen', () => { const L = G.lane(1); G.put(1, 200); for (let x = 200; x < 238; x++) if (L.cells[((x + 8 + (L.pos >> 8)) & 255) >> 4] !== M.WATER) { G.put(1, x); return; } m.ram.fill(M.LOG + 1, sym.cells + 16, sym.cells + 32); }, 2);
  lose('no time left', () => { G.quiet(); v('time', 1); }, 1);
  // home: 50 and 10 for every half second; a fly 200; a lady 200
  const home = (x, what, extra) => { const b = v('homes'), s = G.score(); m.ram.fill(M.LOG + 1, sym.cells + 16, sym.cells + 32); G.put(1, x - Math.sign(-G.lane(1).spd) * 5); v('time', 30); v('timeT', 25); G.press('ArrowUp', 2); frames(m, 9); ok(v('homes') === b + 1, what + ': home' + R, [v('homes'), v('state'), v('frogx')]); const got = G.score() - s; ok(got === 50 + 300 + extra + 0, what + ': points' + R, got); };
  const songs = []; G.quiet(); songs.push(v('variation')); home(24, 'the first bay', 0); songs.push(v('variation')); frames(m, 10); G.quiet(); v('guest', 1); v('guestbay', 1); v('guestT', 200); frames(m, 3); if (revision === 2) picture(m, 'fly'); home(72, 'with a fly', 200); songs.push(v('variation'));
  frames(m, 10); G.quiet(); v('carried', 1); if (revision === 2) { v('ladyon', 1); v('ladyx', 100); v('snakeon', 1); v('snakex', 60); frames(m, 5); picture(m, 'company'); G.quiet(); v('carried', 1); } home(120, 'with a lady', 200); songs.push(v('variation')); ok(songs.join() === '0,1,2,3', 'another variation for every frog' + R, songs);
  frames(m, 10); G.quiet(); lose('bay taken', () => { m.ram.fill(M.LOG + 1, sym.cells + 16, sym.cells + 32); G.put(1, 72); G.press('ArrowUp', 2); }, 1);
  lose('crocodile in the bay', () => { v('guest', 3); v('guestbay', 3); v('guestT', 100); m.ram.fill(M.LOG + 1, sym.cells + 16, sym.cells + 32); G.put(1, 168); G.press('ArrowUp', 2); }, 1);
  lose('the hedge', () => { m.ram.fill(M.LOG + 1, sym.cells + 16, sym.cells + 32); G.put(1, 48); G.press('ArrowUp', 2); }, 1);
  lose('the snake', () => { v('level', 3); G.put(5, 100); v('snakeon', 1); v('snakex', 60); v('snakedir', 0); }, 1);
  v('level', 1); G.quiet(); home(168, 'the fourth', 0); frames(m, 10); G.quiet(); const s = G.score(); m.ram.fill(M.LOG + 1, sym.cells + 16, sym.cells + 32); G.put(1, 212); v('time', 30); v('timeT', 25); G.press('ArrowUp', 2); frames(m, 60); if (revision === 2) picture(m, 'won'); ok(G.score() - s === 1350, '1000 for five frogs' + R, G.score() - s);
  until(m, () => v('level') === 2 && G.ready(), 400, 'level 2'); frames(m, 5); if (revision === 2) picture(m, 'level2'); ok([0, 1, 2, 3, 4].every((i) => v('bays', undefined, i) === 0), 'five empty bays again' + R);
  // an extra frog at 20,000; pause; the last frog
  v('score', 0x99); v('score', 0x19, 1); v('score', 0, 2); v('extra', 0); const n = v('lives'); G.put(9, 0); m.ram.fill(M.ROAD, sym.cells + 9 * 16, sym.cells + 10 * 16); m.ram.fill(M.ROAD, sym.cells + 8 * 16, sym.cells + 9 * 16); G.put(9, 100); v('far', 9); G.press('ArrowUp', 2); frames(m, 12); ok(v('lives') === n + 1, 'an extra frog at 20,000' + R, [v('lives'), G.score()]);
  G.press('KeyP', 4); frames(m, 4); const p0 = G.lane(9).pos; frames(m, 20); const still = p0 === G.lane(9).pos; G.press('KeyP', 4); frames(m, 10); ok(still && p0 !== G.lane(9).pos, 'P stops the game and starts it again' + R);
  v('lives', 1); v('state', 1); const end = G.score(); until(m, () => v('lives') === 0, 300, 'the last frog'); frames(m, 60); if (revision === 2) picture(m, 'over');
  until(m, () => v('playing') && v('tempo') === 6 && v('lives') === 0, 400, 'back to the title'); frames(m, 60);
  const best = +[2, 1, 0].map((i) => v('best', undefined, i).toString(16).padStart(2, '0')).join('') * 10; ok(best === end, 'the best score is kept' + R, [best, end]);
  G.press('Escape', 5); frames(m, 30); ok(m.cpu.im === 1, 'ESC goes back to BASIC' + R); type(m, 'PRINT 6*7\r'); frames(m, 20); ok(text(m).includes('42'), 'and BASIC still works' + R);
}

// ---- 3. the band ----
if (part('music')) {
  const G = start(), { m, v } = G; let h = record(m, 1500);
  ok([0, 1, 2].every((c) => h.filter((x) => x[c].vol > 4).length > 900), 'three voices nearly all the time', [0, 1, 2].map((c) => h.filter((x) => x[c].vol > 4).length));
  ok(h.filter((x) => x[2].noise !== null && x[2].vol).length > 100, 'and drums', h.filter((x) => x[2].noise !== null).length);
  // the lead of every song, note for note
  for (const [i, n] of ['PLAY0', 'PLAY1', 'PLAY2', 'PLAY3', 'PLAY4', 'TITLE'].entries()) {
    void i; const pers = new Set(); for (const p of SONGS[n].slice(1).filter((q) => q < 200)) patterns[p].slice(0, 32).forEach((x) => { if (x > 1) pers.add(x - 2); }); ok([...pers].every((x) => x >= 24 && x < 72), n + ': the notes are in reach', [Math.min(...pers), Math.max(...pers)]);
  }
  G.start(); const song = SONGS.PLAY0, tempo = song[0]; until(m, () => v('step') === 1 && v('tick') === tempo, 1200, 'the start of a pattern');
  const table = m.ram.slice(sym.m_notes, sym.m_notes + 144), note = (k) => table[k * 2] | table[k * 2 + 1] << 8; const pats = song.slice(1, -1);
  const at = (v('songpos') | v('songpos', undefined, 1) << 8) - ((v('songtop') | v('songtop', undefined, 1) << 8)) - 1; let bad = 0, count = 0;
  for (let p = at; p < at + pats.length + 1; p++) for (let s = 0; s < 32; s++) { if (!(p === at && s === 0)) until(m, () => v('tick') === tempo && v('step') === ((s + 1) & 31), 20, 'the next step'); const want = patterns[pats[p % pats.length]][s]; if (want > 1) { count++; if ((v('leadper') | v('leadper', undefined, 1) << 8) !== note(want - 2)) bad++; } v('lives', 4); v('state', 0); v('time', 50); G.put(10, 120); frames(m, 1); }
  ok(bad === 0 && count > 100, 'the tune is played as written, and goes round', [bad, count]);
  h = record(m, 40); G.press('ArrowLeft', 2); h = record(m, 6); ok(h.some((x) => x[1].vol > 9), 'the hop sounds over the music');
}

// ---- 4. a robot that thinks ahead ----
for (let level = 1; level <= 8; level++) if (part('robot' + level)) {
  const G = start(level, level & 1 ? 2 : 1).start(), { m, v } = G; let late = 0, homes = 0, lost = 0, deaths = {}, last = v('homes'), lastLives = v('lives'), levels = 0, seenHome = {}; const T = 10;
  const plan = () => {
    const L = {}; for (const l of [1, 2, 3, 4, 6, 7, 8, 9]) L[l] = G.lane(l); const dive = v('divetime'), ck = v('clock') & 7, taken = [0, 1, 2, 3, 4].map((i) => v('bays', undefined, i)), croc = v('guest') >= 2 ? v('guestbay') : -1;
    const at = (l, x, t) => L[l].cells[((x + ((L[l].pos + L[l].spd * t) >> 8)) & 255) >> 4], under = (t) => { const d = (dive + ((t + ck) >> 3)) & 63; return d >= 41 && d < 56; };
    const sits = (l, x, t) => [5, 8, 10].every((q) => { const c = at(l, x + q, t); return c !== M.WATER && c !== M.CROC && !(c === M.DIVER && (under(t) || under(t + 6))); });
    const clear = (l, x, t) => [2, 8, 13].every((q) => at(l, x + q, t) === M.ROAD);
    const okAt = (l, x, t) => (l >= 6 && l <= 9 ? clear(l, x, t) : l >= 1 && l <= 4 ? x > 3 && x < 236 && sits(l, x, t) : l === 5 ? !(v('snakeon') && Math.abs(v('snakex') - x) < 40 && t < 60) : true);
    const step = (s, a) => {                // a: 0-3 a hop, 4 wait. s: lane, x at time t
      let { l, x, t } = s; const n = a === 4 ? 5 : T; const drift = (q) => (l >= 1 && l <= 4 ? -L[l].spd * q / 256 : 0);
      if (a === 4) { for (let q = 1; q <= n; q++) if (!okAt(l, x + drift(q), t + q)) return null; return { l, x: x + drift(n), t: t + n }; }
      x += drift(1); if ((a === 1 && x < 17) || (a === 3 && x > 223) || (a === 2 && l === 10)) return null; const l2 = a === 0 ? l - 1 : a === 2 ? l + 1 : l, dx = a === 1 ? -16 : a === 3 ? 16 : 0;
      for (let q = 1; q <= 8; q++) { const lq = q <= 4 ? l : l2, xq = x + dx * q / 8; if (lq >= 6 && lq <= 9 && !clear(lq, xq, t + q)) return null; }
      x += dx; t += 9; if (l2 === 0) { const b = [24, 72, 120, 168, 216].findIndex((c) => Math.abs(c - x) <= 5); return b >= 0 && !taken[b] && b !== croc ? { l: 0, x, t } : null; }
      if (!okAt(l2, x, t)) return null; const d2 = l2 >= 1 && l2 <= 4 ? -L[l2].spd * (n - 9) / 256 : 0; if (!okAt(l2, x + d2, t + n - 9)) return null; return { l: l2, x: x + d2, t: t + n - 9 };
    };
    const seen = new Set(), key = (s) => s.l + ',' + Math.round(s.x / 3) + ',' + Math.round(s.t / 5); let q = [{ l: v('lane'), x: v('frogx'), t: 0, first: -1 }], deepest = null, nodes = 0;
    while (q.length && nodes < 9000) { const nq = []; for (const s of q) for (let a = 0; a < 5; a++) { const r = step(s, a); if (!r) continue; nodes++; r.first = s.first < 0 ? a : s.first; if (r.l === 0) return r.first; const k = key(r); if (seen.has(k)) continue; seen.add(k); nq.push(r); if (!deepest || r.t > deepest.t + 40 || (r.t >= deepest.t && r.l < deepest.l)) deepest = r; } q = nq; }
    return deepest ? deepest.first : 4;
  };
  for (let f = 0; f < 6000 && homes < 5; f++) {
    KEY.forEach((k) => m.keyboard.release(k));
    if (v('state') === 0 && v('hop') === 0 && !v('press')) { const a = plan(); if (a < 4) m.keyboard.press(KEY[a]); }
    frames(m, 1); if (v('newframe') && v('level') === level && v('state') === 0) late++;
    if (v('homes') !== last) { if (v('homes') > last) homes++; last = v('homes'); }
    if (v('lives') !== lastLives) { if (v('lives') < lastLives) { lost++; if (v('lives') < 3) v('lives', 4); } lastLives = v('lives'); }
  }
  void deaths; void levels; void seenHome; ok(homes >= 5, 'level ' + level + ': five frogs home', [homes, lost]); ok(late === 0, 'level ' + level + ': always ready in time', late);
  if (level === 5) picture(m, 'level5'); console.log(`level ${level}: ${homes} home, ${lost} lost`);
}
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
