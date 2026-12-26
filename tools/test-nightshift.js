// Tests for Night Shift: loads the real tape, checks the rules one by one,
// and lets a robot work whole nights.
// Usage: node tools/test-nightshift.js [--picture folder] [--part tape|title|rules|levels|boss1|boss2|boss3|eyes|eyes2|robotN]
// (the parts can run side by side; robot51 and up get new ships for ever)
'use strict';
const fs = require('fs');
const path = require('path');
const Aurora = require('../emu/js/aurora.js');
const Iris = require('../emu/js/iris.js');
const Tape = require('../emu/js/tape.js');
const { png } = require('./spaceattack.js');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'tapes', 'nightshift'), ORG = 0x6000;
const rom = new Uint8Array(fs.readFileSync(path.join(ROOT, 'rom', 'aurora.rom')));
const game = fs.readFileSync(path.join(DIR, 'game.bin'));
const sym = {};
for (const l of fs.readFileSync(path.join(DIR, 'game.sym'), 'utf8').split('\n')) { const [a, n] = l.split(' '); if (n) sym[n] = parseInt(a, 16); }
let pass = 0, fail = 0;
const ok = (c, name, got) => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (got !== undefined ? ': got ' + JSON.stringify(got) : '')); } };
const at = process.argv.indexOf('--part'), want = at < 0 ? null : process.argv[at + 1], is = (p) => !want || want === p;
const picAt = process.argv.indexOf('--picture');
const picture = (m, name) => { if (picAt > 0) png(path.join(process.argv[picAt + 1], 'ns-' + name + '.png'), Iris.WIDTH * 2, Iris.HEIGHT * 2, (x, y) => { const p = m.iris.frame[(y >> 1) * Iris.WIDTH + (x >> 1)]; return [p & 255, (p >> 8) & 255, (p >> 16) & 255]; }); };
const buf = new Float32Array(441);
const frames = (m, n) => { let loud = 0; for (let i = 0; i < n; i++) { m.runFrame(); m.ay.render(buf, buf.length, 22050); loud = Math.max(loud, Math.max(...buf) - Math.min(...buf)); } return loud; };
function type(m, text) { for (const c of text) { while (((m.ram[0x4013] + 1) & 15) === m.ram[0x4014]) m.runFrame(); m.ram[0x4003 + m.ram[0x4013]] = c.charCodeAt(0); m.ram[0x4013] = (m.ram[0x4013] + 1) & 15; } }
const until = (m, cond, max, what) => { let f = 0; while (!cond()) { frames(m, 1); if (++f > max) { ok(false, what); return -1; } } return f; };
const tap = (m, k, n = 4) => { m.keyboard.press(k); frames(m, n); m.keyboard.release(k); frames(m, 2); };
const keys = (m, set) => { for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'ShiftLeft']) set.includes(k) ? m.keyboard.press(k) : m.keyboard.release(k); };

function start() {
  const m = new Aurora(rom); frames(m, 200);
  type(m, 'HIMEM &6000\r'); frames(m, 5); m.ram.set(game, ORG); type(m, 'CALL &6000\r'); frames(m, 100);
  const g = (n, o = 0) => m.ram[sym[n] + o], p = (n, v, o = 0) => { m.ram[sym[n] + o] = v; };
  return { m, g, p };
}
const score = (g) => [2, 1, 0].reduce((s, o) => s * 100 + (g('score', o) >> 4) * 10 + (g('score', o) & 15), 0) * 10;
const foes = ({ m }) => Array.from({ length: 16 }, (_, i) => { const a = sym.foe + i * 16; return { a, i, kind: m.ram[a], x: m.ram[a + 2], y: m.ram[a + 4], age: m.ram[a + 9], state: m.ram[a + 11] }; }).filter((f) => f.kind);
const pins = ({ m }) => Array.from({ length: 12 }, (_, i) => { const a = sym.pin + i * 8; return { kind: m.ram[a], x: m.ram[a + 2], y: m.ram[a + 4], vx: (m.ram[a + 5] << 24 >> 24) / 32, vy: (m.ram[a + 6] << 24 >> 24) / 32 }; }).filter((f) => f.kind);
// a game at level n, with the message still on the wall
function enter(n) {
  const t = start(); tap(t.m, 'Space'); until(t.m, () => t.g('level') === 1, 60, 'a game begins'); frames(t.m, 24);
  if (n > 1) { t.p('level', n - 1); t.p('racked', 0); for (let i = 0; i < 2048; i++) t.m.iris.vram[0x3800 + i] = t.m.ram[0xe800 + i] = t.m.ram[sym.g_wall + i]; for (let i = 0; i < 42; i++) t.p('rack', 0, i * 2 + 1); for (let i = 0; i < 16; i++) t.p('foe', 0, i * 16); t.p('ended', 1); t.p('done', 1); until(t.m, () => t.g('level') === n, 20, 'level ' + n); }
  return t;
}
// Is what IRIS shows what SH says? (threads excepted)
function wallOK({ m, g }) { let bad = 0; for (let i = 0; i < 2048; i += 2) { const a = m.iris.vram[0x3800 + i] | m.iris.vram[0x3801 + i] << 8, b = m.ram[0xe800 + i] | m.ram[0xe801 + i] << 8; if (a !== b && !(a >= sym.T_THREAD0 && a < sym.T_THREAD0 + 4)) bad++; } return bad; }

// The robot looks a third of a second ahead, and goes where nothing will be
function robot(t, limit, lives, watch) {
  const { m, g, p } = t, log = []; let late = 0, worst = 0, run = 0; let last = 0, deaths = 0, was = g('lives'), f = 0;
  for (; f < limit; f++) {
    if (g('level') !== last) { last = g('level'); log.push(`${last}@${f}`); }
    if (g('lives') < was) { deaths++; if (lives) p('lives', 3); } was = g('lives');
    if (g('dead') && !g('lives') && !lives) break;
    const sx = g('sx'), sy = g('sy'), F = foes(t), P = pins(t), risk = (x) => {
      let r = Math.abs(x - 120) / 90;
      for (const o of F) if (o.kind < 8) { const vy = (m.ram[o.a + 7] | m.ram[o.a + 8] << 8) << 16 >> 24, vx = (m.ram[o.a + 5] | m.ram[o.a + 6] << 8) << 16 >> 16; for (const k of [0, 6, 12, 18, 24]) { const X = o.x + vx / 256 * k, Y = o.y + (vy + 0.5) * k; if (Math.abs(Y - sy) < 22 && Math.abs(X - x) < 22) r += 60 / (k + 6) * 6; } }
      for (const o of P) for (const k of [0, 5, 10, 15, 20, 25]) if (Math.abs(o.y + o.vy * k - sy) < 16 && Math.abs(o.x + o.vx * k - x) < 16) r += 40 / (k + 5) * 6;
      return r; };
    let aim = 120, best = 1e9; const T = F.filter((o) => o.kind < 8 && o.y > 14);
    const goal = F.filter((o) => o.kind >= 8 && o.kind < 10).sort((a, b) => b.y - a.y)[0];
    if (goal) aim = goal.x; else if (T.length) aim = T.sort((a, b) => b.y - a.y || Math.abs(a.x - sx) - Math.abs(b.x - sx))[0].x; else if (g('bossst') === 3) aim = 120 - (g('hs') << 24 >> 24);
    else { for (let i = 0; i < 42; i++) if (m.ram[sym.rack + i * 2 + 1]) { const X = m.ram[sym.rack + i * 2 + 1] * 8; if (Math.abs(X - sx) < Math.abs(aim - sx) || aim === 120) aim = X; } }
    let go = sx; for (let x = Math.max(6, sx - 42); x <= Math.min(234, sx + 42); x += 6) { const r = risk(x) * 3 + Math.abs(x - aim) / 12 + Math.abs(x - sx) / 60; if (r < best) { best = r; go = x; } }
    const k = ['Space']; if (go < sx - 2) k.push('ArrowLeft'); if (go > sx + 2) k.push('ArrowRight');
    if (T.length > 7 && f % 40 === 0 && risk(sx) > 25) k.push('ShiftLeft');
    keys(m, k); m.runFrame(); if (g('newframe')) { late++; worst = Math.max(worst, ++run); } else run = 0; if (watch) watch(f);
  }
  keys(m, []); return { f, deaths, late, worst, log, score: score(g), level: g('level'), lap: g('lap') };
}

if (is('title')) {
  const t = start(), { m, g } = t; picture(m, 'title'); ok(wallOK(t) === 0, 'the page is complete', wallOK(t)); ok(frames(m, 100) > 0.05, 'music on the title page');
  tap(m, 'Escape', 8); frames(m, 30); ok(m.cpu.im === 1, 'ESC: back to BASIC'); type(m, 'MODE 0:PRINT 6*7\r'); frames(m, 60);
  let s = ''; for (let i = 0; i < 960; i++) s += String.fromCharCode(m.iris.vram[0x3800 + i * 2]); ok(s.includes('42'), 'BASIC still works', s.trim().slice(0, 200));
}
// Watches every picture: nothing jumps, nothing is missing, the bar stays clean
function eyes(t) {
  const { m, g } = t; let old = new Map(), was = 0, gone = 0; const bad = { jump: 0, missing: 0, bar: 0, wall: 0, scroll: 0 }, first = {}; let wall = g('wall'), n = 0;
  const note = (k, x) => { bad[k]++; if (!first[k]) first[k] = x; };
  return { bad, first, look(f) {
    const now = new Map(); for (const o of foes(t)) { now.set(o.i, o); const p = old.get(o.i); if (p && p.kind === o.kind && o.kind < 10 && o.age > p.age && p.y > 0 && p.y < 184 && (Math.abs(o.x - p.x) > 9 || Math.abs(o.y - p.y) > 11)) note('jump', [f, g('level'), p, o]); }
    // the table IRIS has, against the list of the last picture
    const tab = []; for (let i = 0; i < 32; i++) { const y = m.iris.vram[0x3080 + i * 4]; if (y === 0xd0) break; tab.push([m.iris.vram[0x3081 + i * 4], (y + 1) & 255]); }
    for (const o of old.values()) if ((o.kind < 8 || now.has(o.i)) && o.kind < 10 && o.y > 16 && o.y < 175 && tab.length < 32 && !tab.some(([x, y]) => Math.abs(x - o.x) < 10 && Math.abs(y - o.y) < 12)) note('missing', [f, g('level'), o, tab.length]);
    old = now;
    const px = (x, y) => m.iris.frame[(y + 24) * Iris.WIDTH + x + (Iris.WIDTH - 256) / 2] & 0xffffff;
    for (let x = 0; x < 256; x += 3) if (px(x, 15)) { note('bar', [f, g('level'), x]); break; }
    for (let y = 0; y < 16; y++) if (px(2, y) || px(5, y)) { note('bar', [f, g('level'), 'left', y]); break; }
    const w = g('wall'), d = (wall - w) & 255; if (d > 2 && g('level') === was) note('scroll', [f, g('level'), wall, w]); wall = w; was = g('level');
    if (++n % 50 === 0 && !g('qn') && wallOK(t) > 0) note('wall', [f, g('level'), wallOK(t)]);
  } };
}
if (is('eyes') || is('eyes2')) for (const [part, l, len] of [['eyes', 1, 7000], ['eyes2', 9, 7000]]) if (is(part)) { const t = enter(l), e = eyes(t); robot(t, len, true, (f) => e.look(f)); for (const k of Object.keys(e.bad)) ok(!e.bad[k], `${part}: ${k}`, [e.bad[k], e.first[k]]); }

const clear = (t) => { for (let i = 0; i < 16; i++) t.p('foe', 0, i * 16); for (let i = 0; i < 12; i++) t.p('pin', 0, i * 8); };
// one enemy of a kind right here, and nothing else in the level
function put(t, kind, x, y, state = 0) { const a = sym.foe, r = t.m.ram; for (let i = 0; i < 16; i++) r[a + i] = 0; r[a] = kind; r[a + 2] = x; r[a + 4] = y; r[a + 10] = kind === 6 ? 2 : 1; r[a + 11] = state; }
const still = (n = 2) => { const t = enter(n); t.p('evt', 255); t.p('ended', 0); clear(t); t.p('safe', 0); return t; };
if (is('rules')) {
  { const { m, g } = still(); ok(g('lives') === 3 && g('steam') === 2 && score(g) === 0, 'three ships, two times steam, no points'); const x = g('sx'); m.keyboard.press('ArrowLeft'); frames(m, 10); m.keyboard.release('ArrowLeft'); ok(g('sx') === x - 30, 'left', [x, g('sx')]);
    m.keyboard.press('ArrowRight'); frames(m, 120); m.keyboard.release('ArrowRight'); ok(g('sx') > 230 && g('sx') <= 240, 'stops at the wall', g('sx')); m.keyboard.press('ArrowUp'); frames(m, 60); m.keyboard.release('ArrowUp'); ok(g('sy') < 110 && g('sy') > 100, 'not too high', g('sy')); m.keyboard.press('ArrowDown'); frames(m, 60); m.keyboard.release('ArrowDown'); ok(g('sy') >= 168 && g('sy') < 176, 'nor too low', g('sy')); }
  { const { m, g } = enter(1); m.ay.portA = 0xf7; frames(m, 10); m.ay.portA = 0xff; const x = g('sx'); ok(x > 140, 'joystick to the right', x); m.ay.portA = 0xef; frames(m, 5); m.ay.portA = 0xff; ok(m.ram[sym.thread] === 1, 'joystick shoots'); }
  for (const [kind, points] of [[1, 50], [2, 80], [3, 100], [5, 120], [7, 100]]) { const t = still(), { m, g, p } = t; put(t, kind, g('sx'), 100); m.keyboard.press('Space'); frames(m, 14); m.keyboard.release('Space'); ok(score(g) === points, `kind ${kind} is ${points}`, score(g)); }
  { const t = still(), { m, g } = t; put(t, 6, g('sx'), 90); m.keyboard.press('Space'); until(m, () => { const o = foes(t)[0]; if (o) t.p('sx', o.x); return foes(t).filter((o) => o.kind === 7).length === 2; }, 60, 'scissors break in two'); m.keyboard.release('Space'); picture(m, 'snip'); ok(score(g) === 150, 'scissors are 150', score(g)); frames(m, 12); const b = foes(t).filter((o) => o.kind === 7); ok(b.length === 2 && Math.abs(b[0].x - b[1].x) > 20, 'the halves fly apart', b); }
  { const t = still(), { m, g, p } = t; put(t, 2, g('sx'), 160); until(m, () => g('dead') > 0, 30, 'a moth in your face is deadly'); ok(g('lives') === 2, 'one ship less', g('lives')); frames(m, 6); picture(m, 'dead'); until(m, () => !g('dead'), 130, 'and on'); ok(g('safe') > 100, 'safe for a while'); put(t, 2, g('sx'), 160); frames(m, 20); ok(!g('dead') && g('lives') === 2, 'safe is safe'); }
  { const t = still(), { m, g, p } = t, gift = (k) => { put(t, 9, g('sx'), g('sy') - 14, sym['S_G_' + k]); until(m, () => !foes(t).some((o) => o.kind === 9), 60, 'catches ' + k); }; const count = () => { until(m, () => g('reload') === 0, 20, 'ready'); for (let i = 0; i < 12; i++) p('thread', 0, i * 6); m.keyboard.press('Space'); frames(m, 3); m.keyboard.release('Space'); return Array.from({ length: 12 }, (_, i) => g('thread', i * 6)).filter(Boolean).length; };
    ok(count() === 1, 'one thread'); gift('T'); ok(g('weapon') === 1 && count() === 2, 'T: two threads', g('weapon')); gift('R'); ok(g('weapon') === 2 && count() === 3, 'R: three', g('weapon')); picture(m, 'fan'); gift('R'); ok(g('rapid') === 1, 'R again: quicker'); const l = g('lives'), s = g('steam'); gift('U'); ok(g('lives') === l + 1, '+: a ship'); gift('S'); ok(g('steam') === s + 1, 'S: steam'); }
  { const t = still(), { m, g, p } = t; for (let i = 0; i < 6; i++) { const a = sym.foe + i * 16; m.ram[a] = 1 + i % 5; m.ram[a + 2] = 20 + i * 36; m.ram[a + 4] = 60; m.ram[a + 10] = 1; } m.keyboard.press('ShiftLeft'); frames(m, 4); picture(m, 'steam'); frames(m, 30); m.keyboard.release('ShiftLeft'); ok(!foes(t).some((o) => o.kind < 9), 'steam clears the hall', foes(t)); ok(g('steam') === 1, 'held down it counts once', g('steam')); ok(m.iris.regs[17] === 0x10 && m.iris.regs[19] === 1, 'the colours come back', [m.iris.regs[17], m.iris.regs[19]]); }
  { const { m, g } = enter(1); frames(m, 120); tap(m, 'KeyP'); const a = [g('wall'), g('evt'), m.ram[sym.foe + 4]].join(); frames(m, 80); ok(a === [g('wall'), g('evt'), m.ram[sym.foe + 4]].join(), 'P stops everything'); tap(m, 'KeyP'); frames(m, 60); ok(a !== [g('wall'), g('evt'), m.ram[sym.foe + 4]].join(), 'P again: on'); ok(g('music') === 1, 'music on'); tap(m, 'KeyM'); ok(g('music') === 0, 'M: off'); tap(m, 'KeyM'); ok(g('music') === 1, 'M: on'); }
  { const t = still(), { m, g, p } = t; p('lives', 1); put(t, 2, g('sx'), 160); until(m, () => g('dead') > 0, 30, 'the last ship'); frames(m, 130); picture(m, 'over'); until(m, () => g('level') === 0, 400, 'back to the title page'); frames(m, 30); ok(wallOK(t) === 0, 'the title page is whole', wallOK(t)); tap(m, 'Space'); frames(m, 30); ok(g('level') === 1 && g('lives') === 3 && score(g) === 0, 'a new game'); tap(m, 'Escape'); frames(m, 40); ok(g('level') === 0 && m.cpu.im === 2, 'ESC: the title page'); tap(m, 'Escape', 8); frames(m, 30); ok(m.cpu.im === 1, 'ESC again: BASIC'); }
  { const t = still(), { m, g, p } = t; p('score', 0x98); p('score', 0x19, 1); put(t, 1, g('sx'), 100); m.keyboard.press('Space'); frames(m, 14); m.keyboard.release('Space'); ok(score(g) === 20030 && g('lives') === 4, 'an extra ship at 20,000', [score(g), g('lives')]); }
}
if (is('levels')) {
  { const t = enter(3), { m, g, p } = t; let f = 0; while (g('level') === 3 && f++ < 1500) { p('sy', 150); const s = foes(t).filter((o) => o.kind === 8).sort((a, b) => b.y - a.y)[0]; if (s) p('sx', s.x); if (f === 300) picture(m, 'reels'); if (g('caught') === 32 && g('msgt') === 60) { picture(m, 'all'); ok(g('lives') === 4, 'all the reels: a ship', g('lives')); } frames(m, 1); } ok(g('level') === 4 && score(g) >= 8000, 'all 32 reels', [g('caught'), score(g)]); }
  { const t = enter(3), { m, g, p } = t; p('sy', 108); p('sx', 6); let f = 0; while (g('level') === 3 && f++ < 1800) frames(m, 1); ok(g('level') === 4 && g('lives') === 3, 'missing them costs nothing', [f, g('lives')]); }
}
const beat = (t, max = 6000) => { const { m, g, p } = t; let f = 0; const seen = new Set(); while (g('bossst') !== 4 && f++ < max) { p('safe', 200); if (g('bossst') === 3) { p('sx', Math.max(6, Math.min(234, 120 - (g('hs') << 24 >> 24)))); m.keyboard.press('Space'); if (pins(t).length > 2 && foes(t).length && g('hs') < 128 && !seen.has('photo')) { seen.add('photo'); picture(m, 'fight' + g('level')); } } for (const o of foes(t)) seen.add(o.kind); for (const o of pins(t)) seen.add('p' + o.kind); m.runFrame(); } m.keyboard.release('Space'); return [f, [...seen]]; };
for (const [i, l] of [5, 10, 15].entries()) if (is('boss' + (i + 1)) || is('bosses')) {
  const t = enter(l), { m, g, p } = t; const s = score(g), r = beat(t); ok(g('bossst') === 4, `the machine of level ${l} can be beaten`, r); ok(r[1].some((k) => /^p\d/.test(k)) && r[1].some((k) => k > 0 && k < 8), 'it throws things and calls friends', r[1]); frames(m, 90); picture(m, 'fall' + l); ok(score(g) - s > 4900 * (i + 1), 'a big prize', score(g) - s);
  until(m, () => g('bossst') === 0, 300, 'it goes away'); frames(m, 30); ok(wallOK(t) === 0 && Array.from({ length: 2048 }, (_, k) => m.ram[0xe800 + k] === m.ram[sym.g_wall + k]).every(Boolean), 'the wall is whole again');
  if (l < 15) until(m, () => g('level') === l + 1, 400, 'on to the next'); else { until(m, () => g('level') === 16, 400, 'six o\'clock'); frames(m, 60); picture(m, 'six'); until(m, () => g('level') === 1 && g('lap') === 1, 500, 'the next night'); frames(m, 60); ok(g('fast') > 50, 'and quicker', g('fast')); }
}
if (is('look')) { for (const n of (process.argv[process.argv.indexOf('--levels') + 1] || '1').split(',')) { const [l, f] = n.split(':').map(Number), t = enter(l); t.p('safe', 255); for (let i = 0; i < f; i++) { t.p('safe', 200); frames(t.m, 1); } t.p('safe', 131); frames(t.m, 1); picture(t.m, `l${l}-${f}`); console.log(l, f, 'foes', foes(t).map((o) => `${o.kind}:${o.x},${o.y}`).join(' '), 'racked', t.g('racked'), 'boss', t.g('bossst'), t.g('bosshp'), 'wrong', wallOK(t), 'pc', t.m.cpu.pc.toString(16)); } }
if (want && want.startsWith('robot')) { const n = +want.slice(5); const t = start(); frames(t.m, n * 7); tap(t.m, 'Space'); until(t.m, () => t.g('level') === 1, 60, 'a game begins'); const r = robot(t, n > 50 ? 30000 : 40000, n > 50); console.log(JSON.stringify(r)); ok(r.level > 1, 'the robot gets somewhere', r); }

if (is('tape')) {
  const tape = new Tape(); tape.loadATB(fs.readFileSync(path.join(ROOT, 'tapes', 'nightshift.atb')));
  const m = new Aurora(rom, { tape }); for (let i = 0; i < 200; i++) m.runFrame();
  tape.play(); type(m, 'LOAD ""\r'); for (let i = 0; i < 20; i++) m.runFrame(); let f = 0; while (tape.motor && f++ < 3000) m.runFrame(); for (let i = 0; i < 5; i++) m.runFrame();
  type(m, 'RUN\r'); f = 0; let pic = false;
  while (m.cpu.im !== 2 && f++ < 12000) { m.runFrame(); if (!pic && game.slice(0x1000, 0x1040).every((b, i) => m.ram[ORG + 0x1000 + i] === b)) { pic = true; picture(m, 'loading-real'); } }
  ok(m.cpu.im === 2, 'the game starts by itself'); ok(game.every((b, i) => m.ram[ORG + i] === b), 'the machine code is the same');
}
console.log(`${pass} passed, ${fail} failed`); process.exitCode = fail ? 1 : 0;
