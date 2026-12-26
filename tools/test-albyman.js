// Tests for Albyman: loads the real tape into an Aurora, checks the maze, and
// puts the game in all kinds of situations. The boggarts' choices are worked
// out here a second time and compared.
// Usage: node tools/test-albyman.js [--picture folder] [--part tape|pictures|play|rules|choices|robot1|robot6|robot21]
// (the parts can run side by side)
'use strict';
const fs = require('fs');
const path = require('path');
const Aurora = require('../emu/js/aurora.js');
const Iris = require('../emu/js/iris.js');
const Tape = require('../emu/js/tape.js');
const { png } = require('./spaceattack.js');
const { maze, W, H, DOTS } = require('./albyman.js');

const ROOT = path.join(__dirname, '..');
const rom = new Uint8Array(fs.readFileSync(path.join(ROOT, 'rom', 'aurora.rom')));
const DIR = path.join(ROOT, 'tapes', 'albyman');
const game = fs.readFileSync(path.join(DIR, 'game.bin'));
const sym = {};
for (const l of fs.readFileSync(path.join(DIR, 'game.sym'), 'utf8').split('\n')) { const [a, n] = l.split(' '); if (n) sym[n] = parseInt(a, 16); }
let pass = 0, fail = 0;
const ok = (c, name, got) => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (got !== undefined ? ': got ' + JSON.stringify(got) : '')); } };
const partAt = process.argv.indexOf('--part');
const part = (n) => partAt < 0 || process.argv[partAt + 1] === n;
const picAt = process.argv.indexOf('--picture');
const picture = (m, name) => { if (picAt > 0) png(path.join(process.argv[picAt + 1], 'al-' + name + '.png'), Iris.WIDTH * 2, Iris.HEIGHT * 2, (x, y) => { const p = m.iris.frame[(y >> 1) * Iris.WIDTH + (x >> 1)]; return [p & 255, (p >> 8) & 255, (p >> 16) & 255]; }); };

let heard = null;
const buf = new Float32Array(441);
function listen(m) {                          // the AY takes new values when its sound is worked out
  m.ay.render(buf, buf.length, 22050); if (!heard) return;
  const r = m.ay.regs;
  heard.push([0, 1, 2].map((c) => (!r[8 + c] ? null : !(r[7] >> c & 1) ? { hz: 109375 / (r[c * 2] | r[c * 2 + 1] << 8), vol: r[8 + c] } : !(r[7] >> (c + 3) & 1) ? { noise: r[6], vol: r[8 + c] } : null)));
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
const DX = [0, -1, 0, 1], DY = [-1, 0, 1, 0];

// A game with handles: v('level'), v('level', 3), at a place in the maze ...
function start(level = 1, revision = 2) {
  const m = new Aurora(rom, { revision }); frames(m, 200);
  type(m, 'HIMEM &8000\r'); frames(m, 10); m.ram.set(game, 0x8000); type(m, 'CALL &8000\r'); frames(m, 30);
  const v = (n, x, o = 0) => { if (x !== undefined) m.ram[sym[n] + o] = x; return m.ram[sym[n] + o]; };
  const G = { m, v, v2: (n, x) => { if (x !== undefined) { v(n, x & 255); v(n, x >> 8, 1); } return v(n) | v(n, undefined, 1) << 8; } };
  G.bog = (n) => { const a = sym.bog + n * 16, r = {}; ['x', 'y', 'dir', 'state', 'scared', 'acc', 'turn', 'no', 'tx', 'ty'].forEach((k, i) => Object.defineProperty(r, k, { get: () => m.ram[a + i], set: (q) => { m.ram[a + i] = q; } })); return r; };
  G.score = () => +[2, 1, 0].map((i) => v('score', undefined, i).toString(16).padStart(2, '0')).join('') * 10;
  G.tile = (x, y) => m.ram[sym.maze + (y & 31) * 32 + (x & 31)];
  G.hero = (tx, ty, d) => { v('hx', tx * 8 + 4); v('hy', ty * 8 + 4); v('hdir', d); v('want', d); v('hwait', 0); };
  G.away = () => { for (let i = 0; i < 4; i++) { const b = G.bog(i); b.state = 0; b.x = 104; b.y = 84; b.scared = 0; } v('housedots', 0); v('idle', 0); v('limits', 255); v('limits', 255, 1); };
  G.press = (k, n) => { m.keyboard.press(k); frames(m, n); m.keyboard.release(k); };
  G.begin = () => { G.press('Space', 3); until(m, () => v('lives') === 3 && !v('music') && v2in(), 400, 'the game begins'); };
  const v2in = () => v('dots') === DOTS && v('hx') === 104 && m.ram[sym.first] === 0 && v('frightT') === 0 && ready(m);
  G.start = () => { G.begin(); if (level > 1) { v('level', level - 1); v('dots', 0); until(m, () => v('level') === level, 400, 'the next level'); until(m, () => v('dots') === DOTS && m.iris.vram[READY], 700, 'READY! for the next level'); until(m, () => ready(m), 300, 'the next level begins'); } return G; };
  return G;
}
// the game is running when "READY!" has been taken away
const READY = 0x3800 + (13 * 32 + 10) * 2;
const ready = (m) => { return m.iris.vram[READY] === 0 && m.ram[sym.lives] > 0 && m.ram[sym.hy] === 156; };

// ---- 1. the tape and the maze ----
if (part('tape')) {
  const way = (x, y) => (y === 10 && (x < 0 || x >= W) ? 1 : (maze[y] || [])[x] || 0);
  let dead = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (way(x, y) && [0, 1, 2, 3].filter((d) => way(x + DX[d], y + DY[d])).length < 2) dead++;
  ok(dead === 0, 'no dead ends in the maze', dead);
  const seen = new Set(['13,19']), q = [[13, 19]]; while (q.length) { const [x, y] = q.pop(); for (let d = 0; d < 4; d++) { const a = x + DX[d], b = y + DY[d]; if (a >= 0 && a < W && way(a, b) && !seen.has(a + ',' + b)) { seen.add(a + ',' + b); q.push([a, b]); } } }
  ok(maze.every((r, y) => r.every((c, x) => c < 2 || seen.has(x + ',' + y))), 'every dot can be reached');
  ok(maze.flat().filter((c) => c === 3).length === 4, 'four power dots');

  const tape = new Tape(); tape.loadATB(fs.readFileSync(path.join(ROOT, 'tapes', 'albyman.atb')));
  const m = new Aurora(rom, { tape }); frames(m, 200);
  tape.play(); type(m, 'LOAD ""\r'); frames(m, 20);
  until(m, () => !tape.motor, 3000, 'the loader loads'); frames(m, 5);
  ok(text(m).includes('Ready'), 'Ready after the loader');
  type(m, 'RUN\r'); frames(m, 20);
  until(m, () => m.iris.vram[0x2000] || m.iris.vram[0x2010], 6000, 'the picture appears');
  let codeSeen = false, f = 0;
  while (m.cpu.im !== 2 && f++ < 9000) { m.runFrame(); if (!codeSeen && game.slice(0x1000, 0x1040).every((b, i) => m.ram[0x9000 + i] === b)) { codeSeen = true; frames(m, 20); picture(m, 'loading-real'); } }
  ok(m.cpu.im === 2, 'the game starts by itself');
  ok(game.every((b, i) => m.ram[0x8000 + i] === b), 'the machine code is the same');
  console.log(`tape: ${tape.seconds(tape.pulses.length).toFixed(0)} s`);
}

// ---- 2. a game from the title page to the end ----
if (part('play')) {
  const G = start(), { m, v } = G; let h = record(m, 200); picture(m, 'title');
  ok([0, 1, 2].every((c) => h.filter((x) => x[c]).length > 80), 'title tune on three channels');
  G.begin(); ok(v('level') === 1 && G.score() === 0, 'level 1, no points', G.score()); picture(m, 'begin');
  G.away(); const x0 = v('hx'); G.press('ArrowLeft', 20);
  ok(Math.abs(x0 - v('hx') - 20 * 78 / 64) <= 4 && G.score() > 0, 'he runs to the left and eats', [x0 - v('hx'), G.score()]);
  h = record(m, 60); ok(h.some((x) => x[0]), 'the siren on channel A');
  // a corner chosen early: "want" stays
  G.away(); G.hero(5, 4, 1); G.press('ArrowDown', 2); v('want', 2); G.hero(9, 4, 1); v('want', 2); frames(m, 30);
  ok(v('hdir') === 2 && (v('hx') >> 3) === 8 && v('hy') > 36, 'takes the corner that was chosen before', [v('hx'), v('hy'), v('hdir')]);
  // the tunnel, both ways
  for (const [d, x, far] of [[1, 1, (q) => q > 150], [3, 24, (q) => q < 60]]) { G.away(); G.hero(x, 10, d); frames(m, 3); if (d === 1) picture(m, 'tunnel'); let min = 1; for (let i = 0; i < 25; i++) { frames(m, 1); if (!G.tile(v('hx') >> 3, v('hy') >> 3)) min = 0; } ok(far(v('hx')) && min, 'through the tunnel, direction ' + d, v('hx')); }
  // points: dots, power dot, boggarts 200 400 800 1600
  G.away(); G.hero(1, 5, 0); let s = G.score(), n = v('dots'); frames(m, 20);
  const t = G.v2('frightT'); ok(t > 250 && t <= 300, 'power for six seconds in level 1', t);
  ok(G.score() - s === (n - v('dots')) * 10 + 40, 'a power dot is worth 50', [G.score() - s, n - v('dots')]);
  const pts = []; h = [];
  for (let i = 0; i < 4; i++) { const b = G.bog(i); b.state = 2; b.scared = 1; b.x = v('hx'); b.y = v('hy'); s = G.score(); heard = []; frames(m, 3); h = h.concat(heard); pts.push(G.score() - s); if (i === 1) picture(m, 'points'); ok(b.state === 3, 'only eyes are left of ' + i, b.state); until(m, () => !v('freeze'), 60, 'it goes on'); heard = null; }
  ok(pts.every((p, i) => p >= 200 << i && p < (200 << i) + 30), '200, 400, 800, 1600', pts);
  ok(h.some((x) => x[1] && x[1].hz) && h.some((x) => x[2] && x[2].noise !== undefined), 'eating one: a tone and noise together');
  frames(m, 8); picture(m, 'eyes');
  // the eyes go home and come out again, not scared
  let back = 0; for (let i = 0; i < 500 && !back; i++) { G.hero(1, 22, 1); v('dots', 100); frames(m, 1); if (G.bog(0).state === 2 && !G.bog(0).scared) back = i; } ok(back > 10, 'the eyes get home and he comes out again', [back, G.bog(0).state, G.bog(0).x, G.bog(0).y]);
  // a prize after 54 dots, and an extra life at 10,000
  G.away(); G.hero(5, 6, 0); v('eaten', 53); for (let y = 5; y < 7; y++) m.ram[sym.maze + y * 32 + 5] = 2; v('dots', 90);
  until(m, () => G.v2('fruitT'), 20, 'the prize comes'); G.away(); frames(m, 5); picture(m, 'prize');
  G.hero(11, 13, 3); s = G.score(); frames(m, 12); ok(G.score() - s === 100 && v('fruitS') === 1, 'tea is worth 100', G.score() - s);
  G.away(); v('score', 0x98); v('score', 0x09, 1); v('score', 0, 2); v('extra', 0); const lives = v('lives'); m.ram[sym.maze + 16 * 32 + 5] = 3; G.hero(5, 17, 0); frames(m, 12);
  ok(v('lives') === lives + 1 && G.score() >= 10000, 'an extra life at 10,000', [v('lives'), G.score()]);
  // P stops everything
  G.away(); frames(m, 5); G.press('KeyP', 4); frames(m, 5); const p0 = [v('hx'), v('hy'), G.bog(0).y].join(); frames(m, 30); const same = p0 === [v('hx'), v('hy'), G.bog(0).y].join(); G.press('KeyP', 4); frames(m, 20); ok(same && p0 !== [v('hx'), v('hy'), G.bog(0).y].join(), 'P stops the game and starts it again');
  // caught
  const L = v('lives'), D = v('dots'); G.bog(0).state = 2; G.bog(0).scared = 0; G.bog(0).x = v('hx'); G.bog(0).y = v('hy'); G.v2('frightT', 0); h = record(m, 110);
  picture(m, 'dying'); ok([0, 1].every((c) => h.slice(50).filter((x) => x[c]).length > 30), 'the fall sounds on two channels');
  h = record(m, 40); ok(h.some((x) => x[2] && x[2].noise !== undefined), 'and ends with noise');
  until(m, () => ready(m), 300, 'the next life'); ok(v('lives') === L - 1 && v('dots') === D && v('hx') === 104, 'a life less, the same dots', [v('lives'), v('dots'), D]);
  // everything eaten
  v('level', 2); v('dots', 0); frames(m, 60); h = record(m, 60); picture(m, 'won'); ok([0, 1, 2].every((c) => h.filter((x) => x[c]).length > 30), 'the level tune on three channels');
  until(m, () => v('level') === 3, 200, 'level 3'); let tea = 0; for (let i = 0; i < 500; i++) { frames(m, 1); if (i === 60) picture(m, 'tea1'); if (i === 170) picture(m, 'tea2'); if (m.iris.vram[READY]) { tea = i; break; } }
  ok(tea > 200, 'tea after level 2', tea); until(m, () => ready(m), 300, 'level 3 begins'); ok(v('dots') === DOTS, 'and all dots are back');
  // the last life
  v('lives', 1); G.bog(0).x = v('hx'); G.bog(0).y = v('hy'); G.bog(0).state = 2; const end = G.score(); until(m, () => v('lives') === 0, 300, 'the last life'); frames(m, 60); picture(m, 'over');
  until(m, () => v('music') === 1, 400, 'back to the title'); frames(m, 30); picture(m, 'title2');
  const best = +[2, 1, 0].map((i) => v('best', undefined, i).toString(16).padStart(2, '0')).join('') * 10; ok(best >= end, 'the best score is kept', [best, end]);
  G.press('Escape', 5); frames(m, 30); ok(m.cpu.im === 1, 'ESC goes back to BASIC'); type(m, 'PRINT 6*7\r'); frames(m, 20); ok(text(m).includes('42'), 'and BASIC still works');
}

// ---- 3. the four characters: every choice worked out again ----
if (part('rules')) {
  const table = [[1, 12], [2, 10], [5, 4], [9, 2], [17, 0], [18, 2], [21, 0], [40, 0]];
  for (const [level, half] of table) {
    const G = start(level).start(), { m, v } = G; G.away(); G.hero(1, 5, 0); let t = 0; for (let i = 0; i < 20; i++) { G.bog(1).state = 2; G.bog(1).x = 188; G.bog(1).y = 180; frames(m, 1); t = Math.max(t, G.v2('frightT')); }
    ok(t === half * 25, 'level ' + level + ': power for ' + half / 2 + ' seconds', t); ok(!!G.bog(1).scared === half > 0, 'level ' + level + ': scared or not', G.bog(1).scared);
    ok(v('prizeno') === Math.min(7, level - 1), 'level ' + level + ': its own prize', v('prizeno'));
  }
}
if (part('choices')) {
  const G = start().start(), { m, v } = G; let checked = [0, 0, 0, 0], wrong = 0, shy = 0; const real = m.cpu.step.bind(m.cpu); let expect = null;
  const cell = (n) => (n >> 3) & 31;
  m.cpu.step = () => {
    const pc = m.cpu.pc;
    if (pc === sym['choose.aim']) {
      const n = m.ram[m.cpu.ix + 7], b = G.bog(n), hx = cell(v('hx')), hy = cell(v('hy')), d = v('hdir'), bx = cell(b.x), by = cell(b.y); let T;
      const corner = [[23, -3], [2, -3], [25, 24], [0, 24]][n], B = G.bog(0), x = cell(m.cpu.e), y = cell(m.cpu.d); void bx; void by;
      if (b.state === 3) T = [13, 7]; else if (!(v('modeno') & 1)) T = n === 0 && v('dots') < 24 ? [hx, hy] : corner;
      else if (n === 0) T = [hx, hy]; else if (n === 1) T = [hx + 4 * DX[d], hy + 4 * DY[d]];
      else if (n === 2) T = [2 * (hx + 2 * DX[d]) - cell(B.x), 2 * (hy + 2 * DY[d]) - cell(B.y)];
      else { const near = (cell(b.x) - hx) ** 2 + (cell(b.y) - hy) ** 2 <= 64; if (near) shy++; T = near ? corner : [hx, hy]; }
      let best = null; for (let q = 0; q < 4; q++) { if (q === (b.dir ^ 2)) continue; const a = (x + DX[q]) & 31, c = (y + DY[q]) & 31; if (!G.tile(a, c)) continue; const e = (a - T[0]) ** 2 + (c - T[1]) ** 2; if (!best || e < best.e) best = { e, q }; }
      expect = { b, n, T, x, y, q: best.q };
    } else if (expect && pc === sym['boggarts.move']) { checked[expect.n]++; if (expect.b.dir !== expect.q) { if (wrong++ < 5) console.log('   boggart', expect.n, 'at', expect.x, expect.y, 'to', expect.T, 'chose', expect.b.dir, 'not', expect.q, 'mode', v('modeno')); } expect = null; }
    return real();
  };
  let seed = 12345; const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >> 8) % n; }; const ways = []; maze.forEach((r, y) => r.forEach((c, x) => { if (c) ways.push([x, y]); }));
  for (let i = 0; i < 420; i++) {              // Albyman turns up everywhere; nobody can catch him
    const [x, y] = ways[rnd(ways.length)], dirs = [0, 1, 2, 3].filter((d) => G.tile(x + DX[d], y + DY[d])); G.hero(x, y, dirs[rnd(dirs.length)]); if (i % 4 === 0) G.v2('modeT', 65534), v('modeno', rnd(2)); v('dots', 150); if (i === 200) for (let k = 0; k < 4; k++) if (G.bog(k).state === 2) G.bog(k).state = 3;
    for (let k = 0; k < 10; k++) { v('freeze', 0); m.ram[sym.touch] = 0xc9; frames(m, 1); }
  }
  ok(checked.every((c) => c > 200), 'enough choices seen', checked); ok(wrong === 0, 'every choice is the one the rules say', wrong); ok(shy > 20, 'Clive has been shy', shy);
  console.log('choices checked', checked.join(' '), 'shy', shy);
}

// ---- 4. robots: is everybody always where he can be? ----
for (const [level, revision] of [[1, 2], [6, 1], [21, 2]]) if (part('robot' + level)) {
  const G = start(level, revision).start(), { m, v } = G; let bad = 0, late = 0, seed = 7 * level, seen = [0, 0, 0, 0], eyesHome = 0, last = null; const KEY = ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'];
  const why = (w) => { if (bad++ < 4) console.log('   level', level, w); };
  for (let f = 0; f < 5000; f++) {
    if (f % 9 === 0) { KEY.forEach((k) => m.keyboard.release(k)); seed = (seed * 1103515245 + 12345) & 0x7fffffff; m.keyboard.press(KEY[(seed >> 9) & 3]); }
    if (v('lives') < 3) v('lives', 3); if (v('dots') < 20) { v('dots', 60); }
    if (f > 2500) v('housedots', 60);         // the later ones get their turn too
    frames(m, 1); if (v('dead')) { last = null; continue; }
    const ox = v('hx') & 7, oy = v('hy') & 7; if (!G.tile(v('hx') >> 3, v('hy') >> 3)) why('Albyman in a wall ' + v('hx') + ',' + v('hy')); if (ox !== 4 && oy !== 4 && Math.min(Math.abs(ox - 4), Math.abs(oy - 4)) > 3) why('Albyman off the way');
    for (let i = 0; i < 4; i++) { const b = G.bog(i); if (b.state === 2 || b.state === 3) { seen[i]++; if (!G.tile(b.x >> 3, b.y >> 3)) why('boggart ' + i + ' in a wall ' + b.x + ',' + b.y); if ((b.x & 7) !== 4 && (b.y & 7) !== 4) why('boggart ' + i + ' off the way'); } if (b.state === 4) eyesHome++; }
    if (last !== null && v('newframe')) late++; last = 1;
  }
  ok(bad === 0, 'level ' + level + ': nobody in a wall', bad); ok(seen.every((s) => s > 100), 'level ' + level + ': all four come out', seen); ok(late === 0, 'level ' + level + ': always ready in time', late);
}
// ---- the right pictures in the right places (it once went wrong twice) ----
if (part('pictures')) {
  const m = new Aurora(rom, { revision: 2 }); frames(m, 200);
  type(m, 'HIMEM &8000\r'); frames(m, 10); m.ram.set(game, 0x8000); type(m, 'CALL &8000\r'); frames(m, 60);
  const inc = fs.readFileSync(path.join(DIR, 'gfx.inc'), 'utf8'), equ = (n) => +new RegExp('^' + n + ' +equ (\\d+)', 'm').exec(inc)[1];
  const tab = () => { const o = []; for (let a = 0x3f80; m.iris.vram[a] !== 0xd0 && o.length < 32; a += 4) { const v = m.iris.vram, f = v[a + 3]; o.push({ y: v[a] + 1, x: v[a + 1] - (f & 0x80 ? 32 : 0), pic: ((v[a + 2] | (f & 1) << 8) - equ('T_SPR')) / 4, mir: !!(f & 2) }); } return o; };
  const rows = [56, 72, 88, 104, 120].map((y) => y - 4); let stray = [], jump = 0, before = null;
  for (let f = 0; f < 1100; f++) { frames(m, 1); const t = tab(); for (const s of t) if (!rows.includes(s.y)) stray.push([f, s.y, s.x]); if (t.length < 5 || t.length > 6) stray.push([f, 'count', t.length]); const h = t.find((s) => s.y === 116 && s.pic < 9); if (h && before !== null && Math.abs(h.x - before) > 2 && Math.abs(h.x - before) < 200) jump++; before = h ? h.x : null; }
  ok(stray.length === 0, 'title: nobody where he does not belong', stray.slice(0, 5)); ok(jump === 0, 'title: Albyman runs without jumps', jump);
  m.keyboard.press('Space'); frames(m, 4); m.keyboard.release('Space'); frames(m, 400);
  // 0 up, 1 left, 2 down, 3 right: which set of pictures, and mirrored or not
  const want = [[1, false], [0, true], [2, false], [0, false]], seen = new Set(); let wrong = [];
  for (let f = 0; f < 3000; f++) { if (f % 40 === 0) { for (const k of ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']) m.keyboard.release(k); m.keyboard.press(['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'][(f / 40 * 7 + (f / 280 | 0)) & 3]); }
    m.ram[sym.lives] = 3; const d = m.ram[sym.hdir], bd = [0, 1, 2, 3].map((i) => m.ram[sym.bog + i * 16 + 2]); frames(m, 1); if (d !== m.ram[sym.hdir] || m.ram[sym.dead]) continue;
    const t = tab(), h = t[0]; if (h && h.pic < 9) { seen.add(d); if ((h.pic / 3 | 0) !== want[d][0] || h.mir !== want[d][1]) wrong.push([f, d, h.pic, h.mir]); }
    for (const s of t) if (s.pic >= 9 && s.pic < 33) { const n = (s.pic - 9) / 6 | 0, q = (s.pic - 9) % 6 >> 1, g = m.ram[sym.bog + n * 16 + 2]; if (g === bd[n] && (q !== want[g][0] || s.mir !== want[g][1])) wrong.push([f, 'boggart ' + n, g, q, s.mir]); } }
  ok(seen.size === 4, 'he went in every direction', [...seen]); ok(wrong.length < 25, 'everybody looks where he goes', [wrong.length, ...wrong.slice(0, 4)]);
}
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
