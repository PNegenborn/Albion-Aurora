// Tests for X-Version: loads the real tape, checks the rules one by one, and
// lets a robot fly every level.
// Usage: node tools/test-xversion.js [--picture folder] [--part tape|rules|robotA-B]
// (the parts can run side by side, e.g. robot1-4, robot5-8, robot9-12)
'use strict';
const fs = require('fs');
const path = require('path');
const Aurora = require('../emu/js/aurora.js');
const Iris = require('../emu/js/iris.js');
const Tape = require('../emu/js/tape.js');
const { png } = require('./spaceattack.js');
const { levels } = require('./xversion.js');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'tapes', 'xversion');
const rom = new Uint8Array(fs.readFileSync(path.join(ROOT, 'rom', 'aurora.rom')));
const game = fs.readFileSync(path.join(DIR, 'game.bin'));
const sym = {};
for (const l of fs.readFileSync(path.join(DIR, 'game.sym'), 'utf8').split('\n')) { const [a, n] = l.split(' '); if (n) sym[n] = parseInt(a, 16); }
let pass = 0, fail = 0;
const ok = (c, name, got) => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (got !== undefined ? ': got ' + JSON.stringify(got) : '')); } };
const at = process.argv.indexOf('--part'), want = at < 0 ? null : process.argv[at + 1];
const picAt = process.argv.indexOf('--picture');
const picture = (m, name) => { if (picAt > 0) png(path.join(process.argv[picAt + 1], name + '.png'), Iris.WIDTH * 2, Iris.HEIGHT * 2, (x, y) => { const p = m.iris.frame[(y >> 1) * Iris.WIDTH + (x >> 1)]; return [p & 255, (p >> 8) & 255, (p >> 16) & 255]; }); };
const buf = new Float32Array(441);
const frames = (m, n) => { let loud = 0; for (let i = 0; i < n; i++) { m.runFrame(); m.ay.render(buf, buf.length, 22050); loud = Math.max(loud, Math.max(...buf) - Math.min(...buf)); } return loud; };
function type(m, text) { for (const c of text) { while (((m.ram[0x4013] + 1) & 15) === m.ram[0x4014]) m.runFrame(); m.ram[0x4003 + m.ram[0x4013]] = c.charCodeAt(0); m.ram[0x4013] = (m.ram[0x4013] + 1) & 15; } }
const until = (m, cond, max, what) => { let f = 0; while (!cond()) { frames(m, 1); if (++f > max) { ok(false, what); return -1; } } return f; };
const tap = (m, k, n = 4) => { m.keyboard.press(k); frames(m, n); m.keyboard.release(k); frames(m, 1); };

function start(revision = 2) {
  const m = new Aurora(rom, { revision }); frames(m, 200);
  type(m, 'HIMEM &8000\r'); frames(m, 5); m.ram.set(game, 0x8000); type(m, 'CALL &8000\r'); frames(m, 60);
  const g = (n, o = 0) => m.ram[sym[n] + o], p = (n, v, o = 0) => { m.ram[sym[n] + o] = v; };
  return { m, g, p };
}
const w16 = (g, n) => g(n) | g(n, 1) << 8;
const score = (g) => [2, 1, 0].reduce((s, o) => s * 100 + (g('score', o) >> 4) * 10 + (g('score', o) & 15), 0) * 10;
const cell = (m, x, y) => 0xf000 + (y + 4) * 32 + x + 3;
const podsIn = (m) => { let n = 0; for (let y = 0; y < 17; y++) for (let x = 0; x < 26; x++) { const c = m.ram[cell(m, x, y)]; if (c > 0 && c < 5) n++; } return n; };
// Into level n, once the words have gone
function enter(n, revision) {
  const t = start(revision); tap(t.m, 'Space');
  if (n > 1) { t.p('level', n - 1); t.p('podsleft', 0); t.p('podsleft', 0, 1); }
  until(t.m, () => t.g('level') === n && t.g('hinv') < 100 && t.g('hinv') > 0 && t.m.ram[sym.voice] !== undefined && w16(t.g, 'podsleft') > 0, 900, 'level ' + n + ' starts');
  return t;
}
const quiet = (t) => { for (let i = 0; i < 8; i++) t.p('foe', 255, i * 10 + 6); }; // nobody shoots

if (!want || want === 'tape') {
  const tape = new Tape(); tape.loadATB(fs.readFileSync(path.join(ROOT, 'tapes', 'xversion.atb')));
  const m = new Aurora(rom, { tape }); for (let i = 0; i < 200; i++) m.runFrame();
  tape.play(); type(m, 'LOAD ""\r'); for (let i = 0; i < 20; i++) m.runFrame();
  let f = 0; while (tape.motor && f++ < 3000) m.runFrame();
  for (let i = 0; i < 5; i++) m.runFrame();
  type(m, 'RUN\r'); f = 0; let pic = false;
  while (m.cpu.im !== 2 && f++ < 9000) { m.runFrame(); if (!pic && game.slice(0x1000, 0x1040).every((b, i) => m.ram[0x9000 + i] === b)) { pic = true; picture(m, 'loading-real'); } }
  ok(m.cpu.im === 2, 'the game starts by itself');
  ok(game.every((b, i) => m.ram[0x8000 + i] === b), 'the machine code is the same');
}

if (!want || want === 'rules') {
  { const t = start(), { m, g } = t; frames(m, 40); picture(m, 'title'); ok(frames(m, 100) > 0.05, 'music on the title page');
    tap(m, 'Escape', 8); frames(m, 30); ok(m.cpu.im === 1, 'ESC: back to BASIC'); type(m, 'PRINT 6*7\r'); frames(m, 30);
    let s = ''; for (let i = 0; i < 960; i++) s += String.fromCharCode(m.iris.vram[0x3800 + i * 2]); ok((m.iris.regs[0] & 3) === 0 && s.includes('42') || (m.iris.regs[0] & 3) !== 0, 'BASIC still works'); }
  { const t = enter(1), { m, g, p } = t;
    ok(g('lives') === 3 && score(g) === 0, 'three ships, no points'); ok(w16(g, 'podsleft') === podsIn(m), 'the pods are counted');
    const n = podsIn(m); quiet(t); tap(m, 'ArrowUp'); until(m, () => podsIn(m) < n, 60, 'eats a pod'); frames(m, 3); ok(score(g) === 10, 'a pod is ten points', score(g));
    until(m, () => g('hdir') === 0, 100, 'stops at the edge'); ok(g('shipy') === 32, 'the top row', g('shipy'));
    m.keyboard.press('ArrowRight'); frames(m, 30); m.keyboard.release('ArrowRight'); const x = g('shipx'); frames(m, 20); ok(g('shipx') > x, 'once you fly, you keep flying');
    const y = g('shipx'); tap(m, 'ArrowLeft', 2); frames(m, 10); ok(g('shipx') < y, 'turns round at once');
    tap(m, 'KeyP'); frames(m, 5); const a = [g('shipx'), g('foe'), g('foe', 11)].join(); frames(m, 60); ok(a === [g('shipx'), g('foe'), g('foe', 11)].join(), 'P stops everything');
    tap(m, 'KeyP'); frames(m, 30); ok(a !== [g('shipx'), g('foe'), g('foe', 11)].join(), 'P again: on'); }
  { const t = enter(1), { m, g, p } = t; // somebody shoots you
    p('hinv', 0); until(m, () => g('hdead') > 0, 1500, 'standing still is deadly'); frames(m, 6); picture(m, 'dead');
    until(m, () => g('hdead') === 0, 200, 'and on'); ok(g('lives') === 2, 'one ship less', g('lives')); ok(g('hinv') > 80, 'a new ship is safe for a while'); }
  { const t = enter(1), { m, g, p } = t; quiet(t); p('hinv', 255); // an old key still down: the newest one counts
    m.keyboard.press('ArrowRight'); frames(m, 12); m.keyboard.press('ArrowUp'); frames(m, 7); const x = g('shipx'); frames(m, 14); ok(g('shipx') === x && g('hdir') === 1, 'the newest key counts', [x, g('shipx'), g('hdir')]);
    m.keyboard.release('ArrowUp'); frames(m, 5); ok(g('shipx') === x, 'letting go of it changes nothing', [x, g('shipx')]); m.keyboard.release('ArrowRight'); }
  { const t = enter(1), { m, g, p } = t; // left and right are each other's mirror image, and the ship turns in steps
    const edges = (dir, f) => { quiet(t); p('hinv', 0); p('hdir', 0); p('hface', dir); p('facing', f); p('shipx', 96); p('shipy', 88); frames(m, 2); const v = m.iris.vram, x0 = v[0x3f81], tile = v[0x3f82] | (v[0x3f83] & 1) << 8, mir = v[0x3f83] & 2, xs = [];
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const b = v[(tile + (x >> 3) + (y >> 3) * 2) * 32 + (y & 7) * 4 + ((x & 7) >> 1)]; if (x & 1 ? b & 15 : b >> 4) xs.push(x0 + (mir ? 15 - x : x)); } return [Math.min(...xs) - 99, Math.max(...xs) - 99]; };
    const a = edges(4, 2), b = edges(3, 6); ok(a[0] === -b[1] && a[1] === -b[0], 'left is right in a mirror', [a, b]);
    p('hface', 1); p('facing', 0); quiet(t); tap(m, 'ArrowDown', 1); const seen = new Set(); for (let i = 0; i < 12; i++) { frames(m, 1); seen.add(g('facing')); } ok(g('facing') === 4 && seen.size >= 4, 'half a turn goes in steps', [...seen]); }
  { const t = enter(1), { m, g, p } = t; // the shield
    p('shield', 200); p('hinv', 0); frames(m, 300); ok(g('lives') === 3 && g('hdead') === 0, 'the shield holds'); }
  const shoot = (t, x, y) => { t.m.ram[sym.shot] = 2; for (const [o, v] of [[1, 0], [2, (x + 3) * 8], [3, 0], [4, (y + 4) * 8 - 8], [5, 0], [6, 0], [7, 0], [8, 1], [11, t.m.ram[sym.shot + 11] || 0]]) t.p('shot', v, o); };
  { const t = enter(1), { m, g, p } = t; quiet(t); p('hinv', 255); const n = podsIn(m); shoot(t, 3, 3); frames(m, 14); picture(m, 'skull');
    ok(m.ram[cell(m, 3, 3)] === 0, 'a skull that is hit is gone'); let s = 0; for (let i = 0; i < 20; i++) if (g('shot', i * 12) === 2) s++; ok(s === 8, 'eight pieces', s);
    ok(w16(g, 'podsleft') === podsIn(m) && podsIn(m) === n - 1, 'and it counts'); p('hinv', 255); for (let f = 0; f < 900; f++) { p('hinv', 255); quiet(t); frames(m, 1); } s = 0; for (let i = 0; i < 20; i++) if (g('shot', i * 12) === 2) s++; ok(s === 0, 'the pieces fly away', s); }
  { const t = enter(4), { m, g, p } = t; quiet(t); p('hinv', 255); shoot(t, 3, 3); frames(m, 14); ok(g('laser') > 0, 'a mine starts to charge'); picture(m, 'charge'); frames(m, 9); picture(m, 'laser');
    ok(m.ram[cell(m, 4, 3)] === 0, 'its neighbour goes too'); quiet(t); p('hinv', 0); p('shipx', 26 * 8); p('hdir', 0); p('shipy', 7 * 8); frames(m, 3); ok(g('hdead') > 0, 'the beam is deadly');
    const u = enter(4); quiet(u); u.p('hinv', 255); shoot(u, 3, 3); frames(u.m, 200); ok(![0, 1, 2, 3, 4, 5].some((i) => u.g('laser', i * 3)), 'lasers end'); }
  { const t = enter(8), { m, g, p } = t; quiet(t); p('hinv', 255); const n = podsIn(m); shoot(t, 3, 3); frames(m, 24); picture(m, 'nuke'); ok(podsIn(m) < n, 'a nuke takes the ones beside it');
    let f = 0, off = 0, worst = 0, flashes = 0, was = 0; while (w16(g, 'podsleft') && f++ < 1500) { p('hinv', 255); quiet(t); frames(m, 1); off = w16(g, 'podsleft') === podsIn(m) ? 0 : off + 1; worst = Math.max(worst, off); if (g('flash') > was) flashes++; was = g('flash'); if (f === 40) picture(m, 'nukes'); } ok(w16(g, 'podsleft') === 0 || g('level') === 9, 'one shot clears the whole rectangle', [f, podsIn(m)]); ok(worst < 3, 'the count is right all the way', worst); ok(flashes <= 1, 'one flash for the whole row', flashes); }
  { const t = enter(1), { m, g, p } = t; p('score', 0x99, 0); p('score', 0x09, 1); p('hinv', 255); quiet(t); tap(m, 'ArrowUp'); frames(m, 60); ok(g('lives') === 4, 'an extra ship at 10,000', [score(g), g('lives')]); ok(g('nextlife') === 0x20, 'the next at 20,000', g('nextlife')); }
  for (let kind = 0; kind < 4; kind++) { const t = enter(1), { m, g, p } = t; quiet(t); p('hinv', 255); const c = cell(m, 13, 6); m.ram[c] = 5; p('itemkind', kind); p('itemcell', c & 255); p('itemcell', c >> 8, 1); p('itemtime', 100);
    if (kind === 2) for (const [x, y] of [[12, 5], [14, 6]]) { m.ram[cell(m, x, y)] = 1; p('podsleft', g('podsleft') + 1); }
    tap(m, 'ArrowUp'); frames(m, 16); picture(m, 'item' + kind); if (kind < 3) ok(g(['shield', 'slow', 'magnet'][kind]) > 100, 'power ' + kind); else ok(g('flash') >= 0 && m.ram[c] === 0, 'the smart bomb goes off');
    if (kind === 2) { frames(m, 12); ok(!m.ram[cell(m, 12, 5)] && !m.ram[cell(m, 14, 6)], 'the magnet pulls'); } ok(w16(g, 'podsleft') === podsIn(m), 'count after power ' + kind, [w16(g, 'podsleft'), podsIn(m)]); }
  { const t = enter(1), { m, g, p } = t; p('lives', 1); p('hinv', 0); p('score', 0x50, 1); until(m, () => g('hdead') > 0, 1500, 'the last ship'); frames(m, 130); picture(m, 'over'); until(m, () => g('music') === 1, 400, 'back to the title'); frames(m, 10); ok(g('best', 1) >= 0x50, 'a best score'); picture(m, 'title2'); }
  for (const rev of [1, 2]) { const t = enter(1, rev); tap(t.m, 'Escape', 6); frames(t.m, 30); ok(t.g('music') === 1 && t.m.cpu.im === 2, 'ESC in a game: the title page, rev ' + rev); }
}

// How hard is it? The same robot without a shield: it does not look out at all
const hard = want === 'hard';
// ---- the robot: the way to the nearest pod; it cannot be hit ----
const range = want && /^robot(\d+)-(\d+)$/.exec(want);
if (!want || range || hard) for (let n = range ? +range[1] : 1; n <= (range ? +range[2] : hard ? 4 : levels.length); n++) {
  const t = enter(n), { m, g, p } = t, name = levels[(n - 1) % levels.length].name, DX = [[0, -1, 'ArrowUp'], [0, 1, 'ArrowDown'], [-1, 0, 'ArrowLeft'], [1, 0, 'ArrowRight']];
  picture(m, 'level' + n);
  let deaths = 0; if (hard) p('lives', 5); let key = null, f = 0, late = 0, bad = null, reach = true, best = 0;
  while (g('level') === n && f < 6000) {
    if (!hard) p('shield', 200); else { if (g('lives') < 5) { deaths++; p('lives', 5); } } // the shield keeps it alive while they do shoot
    // plan from the crossing it is flying to
    const d = g('hdir'), x = (d === 3 ? g('shipx') >> 3 : g('shipx') + 7 >> 3) - 3, y = (d === 1 ? g('shipy') >> 3 : g('shipy') + 7 >> 3) - 4, been = new Map([[y * 32 + x, null]]), q = [[x, y]]; let go = null;
    while (q.length && !go) { const [a, b] = q.shift(); for (const [dx, dy, k] of DX) { const u = a + dx, v = b + dy; if (u < 0 || v < 0 || u > 25 || v > 16 || been.has(v * 32 + u)) continue; const c = m.ram[cell(m, u, v)]; if (c >= 6) continue; const first = been.get(b * 32 + a) || k; been.set(v * 32 + u, first); if (c > 0 && c < 5) { go = first; break; } q.push([u, v]); } }
    if (key !== go) { if (key) m.keyboard.release(key); if (go) m.keyboard.press(go); key = go; }
    const c0 = g('turn'); frames(m, 1); f++;
    if (m.ram[sym.newframe]) late++;
    if (!go && podsIn(m) > 1) reach = false;
    if (w16(g, 'podsleft') !== podsIn(m) && g('level') === n) { if (++best > 3 && !bad) bad = [f, w16(g, 'podsleft'), podsIn(m)]; } else best = 0;
    if (f === 260) picture(m, 'robot' + n);
  }
  ok(g('level') === n + 1, name + ': can be cleared', [f, podsIn(m)]); ok(!bad, name + ': the count is right', bad); ok(reach, name + ': every pod can be reached');
  console.log(`level ${n} ${name}: ${(f / 50).toFixed(0)} s, ${score(g)} points, ${late} of ${f} frames late${hard ? ', ' + deaths + ' ships lost' : ''}`);
}
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
