// Tests for Astroman: loads the real tape, checks the rules one by one, and lets
// a robot build rockets.
// Usage: node tools/test-astroman.js [--picture folder] [--part tape|title|music|fly|build|bugs|planets|boss|gifts|robotN]
// (the parts can run side by side; robot11 and up get new astronauts for ever)
'use strict';
const fs = require('fs');
const path = require('path');
const Aurora = require('../emu/js/aurora.js');
const Iris = require('../emu/js/iris.js');
const Tape = require('../emu/js/tape.js');
const { png } = require('./spaceattack.js');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'tapes', 'astroman'), ORG = 0x6000;
const rom = new Uint8Array(fs.readFileSync(path.join(ROOT, 'rom', 'aurora.rom')));
const game = fs.readFileSync(path.join(DIR, 'game.bin'));
const sym = {};
for (const l of fs.readFileSync(path.join(DIR, 'game.sym'), 'utf8').split('\n')) { const [a, n] = l.split(' '); if (n) sym[n] = parseInt(a, 16); }
let pass = 0, fail = 0;
const ok = (c, name, got) => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (got !== undefined ? ': got ' + JSON.stringify(got) : '')); } };
const at = process.argv.indexOf('--part'), want = at < 0 ? null : process.argv[at + 1], is = (p) => !want || want === p;
const picAt = process.argv.indexOf('--picture');
const picture = (m, name) => { if (picAt > 0) png(path.join(process.argv[picAt + 1], 'am-' + name + '.png'), Iris.WIDTH * 2, Iris.HEIGHT * 2, (x, y) => { const p = m.iris.frame[(y >> 1) * Iris.WIDTH + (x >> 1)]; return [p & 255, (p >> 8) & 255, (p >> 16) & 255]; }); };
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
const s16 = (g, n) => (g(n) | g(n, 1) << 8) << 16 >> 16;
const px = (h) => h * 2 - 32;           // a place in dots
const bugsOf = ({ m }) => Array.from({ length: 10 }, (_, i) => { const a = sym.bug + i * 16; return { a, i, kind: m.ram[a], x: px(m.ram[a + 2]), y: m.ram[a + 4], hits: m.ram[a + 10], state: m.ram[a + 11] }; }).filter((q) => q.kind);
const itemsOf = ({ m }) => Array.from({ length: 4 }, (_, i) => { const a = sym.item + i * 8; return { a, i, kind: m.ram[a], x: px(m.ram[a + 2]), y: m.ram[a + 3], rests: m.ram[a + 4] }; }).filter((q) => q.kind);
const lies = ({ g }, n) => { const p = g('where', n * 2) * 3; return { x: g('where', n * 2 + 1) * 8, y: g('plats', p) * 8 - 16 }; };
function enter(n = 0, seed) {
  const t = start(); if (seed !== undefined) t.p('seed', seed); tap(t.m, 'Space'); until(t.m, () => t.g('lives') === 3 && t.g('safe') > 0, 400, 'a game begins');
  if (n) { t.p('stage', n - 1); t.p('bosshp', 0); t.p('away', 1); until(t.m, () => t.g('stage') === n && t.g('safe') > 0, 1500, 'stage ' + (n + 1)); }
  frames(t.m, 3); return t;
}
//@@REST
// The robot knows the way: up beside a platform, over it, down on the piece
function robot(t, limit, lives, watch) {
  const { m, g, p } = t, log = []; let late = 0, was = g('lives'), lost = 0, stage = -1, f = 0, busy = 0, stuck = 0, lx = 0, dodge = 0;
  for (; f < limit; f++) {
    if (g('stage') !== stage) { stage = g('stage'); log.push(`${stage + 1}@${f}`); busy = 1; }
    if (g('away')) busy = 1; else if (busy && g('safe')) busy = 0;
    if (g('lives') < was) { lost++; if (lives) p('lives', 3); } was = g('lives');
    if (g('dead') && !g('lives') && !lives) break;
    const x = px(g('hx', 1)), y = g('hy', 1), vy = s16(g, 'hvy') / 256, vx = s16(g, 'hvx') / 256, k = [], jet = g('jet');
    let tx = 216, ty = 110; const piece = g('piece'), carry = g('carry'), tank = itemsOf(t).find((q) => q.kind === 1);
    if (!carry && !g('flying')) { if (piece < 5) { const l = lies(t, piece); tx = l.x; ty = l.y; } else if (piece === 5 && tank) { tx = tank.x; ty = tank.y; } else if (piece === 6 && !g('bosshp')) { tx = 216; ty = 110; } else { tx = 110; ty = 60; } }
    // straight there if nothing is in between, or first above it
    const wall = (X, Y) => { const c = X >> 3, r = Y >> 3; return c >= 0 && c < 32 && r >= 0 && r < 24 && m.ram[0xee00 + r * 32 + c]; };
    if (Math.abs(tx - x) > 10 && y > ty - 12) ty -= 26;
    const E = bugsOf(t), near = E.filter((b) => b.kind !== 9 && Math.abs(b.y - y) < 14 && Math.abs(b.x - x) < 130).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
    const boss = E.find((b) => b.kind === 10); if (boss && piece === 6) { ty = boss.y; tx = boss.x > 110 ? 40 : 190; }
    let side = x + vx * 8 < tx - 3 ? 1 : x + vx * 8 > tx + 3 ? -1 : 0, up = y + vy * 8 > ty;
    if (wall(x + 8, y - 5) || wall(x + 8, y - 12) || wall(x + 3, y - 5) || wall(x + 13, y - 5)) { if (up) { if (!dodge) dodge = tx > x ? 1 : -1; side = dodge; } } else dodge = 0;
    if (Math.abs(x - lx) < 2 && Math.abs(tx - x) > 8) { if (++stuck > 60) { up = (stuck >> 5) & 1; side = -side; if (stuck > 150) stuck = 0; } } else { stuck = 0; lx = x; }
    if (near && f % 3) { const d = near.x > x ? 1 : -1; k.push('Space'); if ((g('facing') ? -1 : 1) !== d) side = d; else if (Math.abs(near.x - x) < 40) side = -d; }
    if (boss && piece === 6 && Math.abs(boss.y - y) < 14) { k.push('Space'); if ((g('facing') ? -1 : 1) !== (boss.x > x ? 1 : -1)) side = boss.x > x ? 1 : -1; }
    if (g('ground') && jet < 130 && !near) up = false;
    if (side) k.push(side > 0 ? 'ArrowRight' : 'ArrowLeft'); if (up) k.push('ArrowUp');
    keys(m, k); m.runFrame(); if (g('newframe') && !busy) late++; if (watch) watch(f);
  }
  keys(m, []); return { f, lost, late, log: log.join(' '), score: score(g) };
}
const rob = /^robot(\d+)$/.exec(want || ''); if (rob) { const n = +rob[1], t = enter(0, n * 37 & 255); const r = robot(t, n > 10 ? 30000 : 16000, n > 10); console.log(JSON.stringify(r)); ok(r.late === 0, 'every picture in time', r.late); }

const free = (t) => { for (let i = 0; i < 10; i++) t.p('bug', 0, i * 16); t.p('spawnt', 255); t.p('bonust', 255); t.p('powert', 255); };       // nobody comes
const put = (t, x, y) => { t.p('hx', (x + 32) >> 1, 1); t.p('hx', 0); t.p('hy', y, 1); t.p('hy', 0); for (const v of ['hvx', 'hvy']) { t.p(v, 0); t.p(v, 0, 1); } };
const bug = (t, kind, x, y, more = {}) => { for (let o = 0; o < 16; o++) t.p('bug', { 0: kind, 2: (x + 32) >> 1, 4: y, 10: 1, 12: 200, ...more }[o] || 0, o); };
const item = (t, kind, x, y) => [kind, 0, (x + 32) >> 1, y, 0, 0, 0, 0].forEach((v, o) => t.p('item', v, o));
if (want && is('tape')) {
  const m = new Aurora(rom); frames(m, 200); m.tape.loadATB(new Uint8Array(fs.readFileSync(path.join(ROOT, 'tapes', 'astroman.atb')))); m.tape.rewind();
  type(m, 'LOAD ""\r'); frames(m, 10); m.tape.play(); let f = 0; while (m.tape.motor === false && f++ < 200) m.runFrame(); for (f = 0; f < 2500 && !screen(m).includes('Ready\u0000'); f++) { m.runFrame(); if (f > 200 && !m.tape.motor) break; }
  frames(m, 30); type(m, 'RUN\r'); let shown = false; for (f = 0; f < 14000 && m.ram[ORG + 20] !== game[20] | m.cpu.pc < ORG; f++) { m.runFrame(); if (f === 6500) { picture(m, 'loading-real'); shown = new Set(m.iris.vram.subarray(0, 4000)).size > 20; } }
  frames(m, 60); ok(shown, 'a loading screen'); ok(m.cpu.im === 2 && Buffer.from(m.ram.subarray(ORG, ORG + 4000)).equals(game.subarray(0, 4000)), 'the tape loads and starts');
}
function screen(m) { let s = ''; for (let i = 0; i < 960; i++) s += String.fromCharCode(m.iris.vram[0x3800 + i * 2]); return s; }
if (want && is('title')) {
  const t = start(), { m, g } = t; ok(frames(m, 100) > 0.05, 'music on the title page'); picture(m, 'title'); let late = 0; for (let i = 0; i < 1500; i++) { m.runFrame(); if (g('newframe')) late++; if (i === 560) picture(m, 'title2'); } ok(!late, 'the title page is never late', late);
  tap(m, 'Escape', 8); frames(m, 30); ok(m.cpu.im === 1, 'ESC: back to BASIC'); type(m, 'MODE 0:PRINT 6*7\r'); frames(m, 60); ok(screen(m).includes('42'), 'BASIC still works');
}
if (want && is('fly')) {
  const t = enter(), { m, g, p } = t; free(t); frames(m, 10); ok(g('hy', 1) === 160 && g('ground') === 1, 'he stands on the ground', g('hy', 1));
  keys(m, ['ArrowUp']); frames(m, 40); ok(g('hy', 1) < 135, 'up', g('hy', 1)); ok(g('jet') < 175, 'the jetpack empties', g('jet')); keys(m, []); frames(m, 200); ok(g('hy', 1) === 160 && g('jet') === 200, 'down again, and full', [g('hy', 1), g('jet')]);
  put(t, 32, 70); frames(m, 90); const top = g('hy', 1); ok(top === 16 * 8 - 16 || top === 7 * 8 - 16, 'he lands on a platform', top); put(t, 100, 104); keys(m, ['ArrowUp']); frames(m, 30); ok(g('hy', 1) >= 96, 'and hits his head under one', g('hy', 1)); keys(m, []);
  free(t); until(m, () => !g('dead') && !g('away'), 300, 'he is up again'); if (g('safe') > 1) p('safe', 1); frames(m, 3); put(t, 236, 60); keys(m, ['ArrowRight']); let seen = 0, gone = 0; for (let i = 0; i < 80; i++) { free(t); p('jet', 200); p('hy', 60, 1); p('hvy', 0); p('hvy', 0, 1); frames(m, 1); const x = px(g('hx', 1)); if (x > 240 || x < 0) { const n = m.iris.vram[0x3f80]; seen++; if (n === 0xd0) gone++; } } const x = px(g('hx', 1)); ok(x < 100, 'off on the right, back on the left', x); ok(seen > 6 && gone < 3, 'and he slides over the edge', [seen, gone]); keys(m, []);
  put(t, 0, 60); keys(m, ['ArrowLeft']); for (let i = 0; i < 50; i++) { p('hy', 60, 1); p('hvy', 0); p('hvy', 0, 1); frames(m, 1); } ok(px(g('hx', 1)) > 180, 'and the other way', px(g('hx', 1))); keys(m, []);
  put(t, 100, 160); p('jet', 0); keys(m, ['ArrowUp']); p('jet', 0); frames(m, 2); p('jet', 0); ok(g('hy', 1) >= 158, 'an empty jetpack does not lift', g('hy', 1)); keys(m, []); frames(m, 100);
  p('phaset', 0); tap(m, 'KeyP', 6); const s = g('spawnt'); frames(m, 60); ok(Math.abs(g('spawnt') - s) < 2, 'P: everything stops', [s, g('spawnt')]); tap(m, 'KeyP', 6); frames(m, 20); ok(g('spawnt') !== s, 'P: and goes on'); tap(m, 'KeyM', 6); ok(g('music') === 0, 'M: no music'); tap(m, 'KeyM', 6); ok(g('music') === 1, 'M: music');
}
if (want && is('build')) {
  const t = enter(), { m, g, p } = t; free(t); p('safe', 0); const l3 = lies(t, 3); put(t, l3.x, l3.y); frames(m, 3); ok(g('carry') === 0 && g('msgt') > 100, 'not the deck: the engine first', [g('carry'), g('msgt')]);
  for (let i = 0; i < 5; i++) { free(t); const l = lies(t, i); put(t, l.x, l.y); frames(m, 3); ok(g('carry') === i + 1, `he takes piece ${i + 1}`, g('carry')); if (i === 1) { p('lives', 3); p('shield', 0); p('safe', 0); bug(t, 1, l.x, l.y); frames(m, 5); ok(g('dead') > 0 && g('carry') === 0, 'hit: he drops it', [g('dead'), g('carry')]); until(m, () => !g('dead'), 200, 'the next astronaut'); ok(g('safe') > 100, 'who is safe for a moment'); free(t); put(t, l.x, l.y); frames(m, 3); ok(g('carry') === 2, 'the piece is back in its place'); }
    put(t, 216, 60); frames(m, 2); ok(g('carry') === 0 && g('flying') === i + 1, 'over the pad it falls'); put(t, 100, 160); for (let n = 0; n < 60 && g('flying'); n++) { free(t); frames(m, 1); } ok(g('piece') === i + 1, 'and stands', g('piece')); if (i === 2) picture(m, 'build'); }
  ok(score(g) >= 500, '100 points each', score(g)); for (let i = 0; i < 5; i++) { free(t); until(m, () => itemsOf(t).some((q) => q.kind === 1), 200, 'a tank comes'); const q = itemsOf(t).find((r) => r.kind === 1); frames(m, 8); if (i === 1) { frames(m, 60); picture(m, 'tank'); } const r = itemsOf(t).find((z) => z.kind === 1); put(t, Math.max(0, r.x), r.y); frames(m, 2); ok(g('carry') === 6, 'he takes the tank', [g('carry'), q]); put(t, 216, 50); frames(m, 2); put(t, 100, 160); for (let n = 0; n < 80 && g('flying'); n++) { free(t); frames(m, 1); } ok(g('fuel') === i + 1, 'fuel ' + (i + 1), g('fuel')); }
  ok(g('piece') === 6, 'all aboard'); ok(g('tempo') === 55, 'and the music goes faster with every tank', g('tempo'));
  { const u = enter(), q = u.p; free(u); q('piece', 5); q('carry', 6); q('fuelt', 200); put(u, 90, 100); q('safe', 0); bug(u, 2, 90, 100); q('bug', 1, 32); q('bug', 60, 34); q('bug', 60, 36); q('bug', 1, 42); frames(u.m, 3); ok(u.g('dead') && itemsOf(u).length === 1 && bugsOf(u).length === 1, 'hit with a tank: it falls, and the others go on', [itemsOf(u), bugsOf(u)]); } free(t); put(t, 200, 90); keys(m, ['ArrowRight']); frames(m, 14); keys(m, []); ok(g('away') === 1, 'he gets in'); for (let i = 0; i < 90; i++) { m.runFrame(); if (i === 60) picture(m, 'launch'); } let over = 0; for (let i = 0; i < 300 && g('stage') === 0; i++) { m.runFrame(); if (g('rise', 1) > 100 && !over) { over = 1; picture(m, 'leaving'); } } until(m, () => g('stage') === 1, 400, 'the next planet'); for (let i = 0; i < 90; i++) m.runFrame(); picture(m, 'landing'); until(m, () => g('safe') > 0, 800, 'he is there'); ok(g('piece') === 0 && g('fuel') === 0 && g('lives') === 2, 'and it starts again', [g('piece'), g('fuel'), g('lives')]);
}
if (want && is('bugs')) {
  const t = enter(), { m, g, p } = t, pts = { 1: 30, 2: 50, 3: 80, 4: 60, 5: 40, 6: 120, 7: 30 };
  for (let kind = 1; kind <= 7; kind++) { free(t); p('dead', 0); put(t, 90, 160); p('facing', 0); p('combo', 0); p('combot', 0); p('reload', 0); p('safe', 90); bug(t, kind, 150, 160); const s0 = score(g); keys(m, ['Space']); let f = 0; while (bugsOf(t).some((b) => b.kind === kind) && f++ < 60) { p('spawnt', 200); m.runFrame(); } keys(m, []); ok(f < 60 && score(g) - s0 === pts[kind], `thing ${kind}: ${pts[kind]} points`, [f, score(g) - s0]); if (kind === 4) ok(bugsOf(t).filter((b) => b.kind === 5).length === 2, 'a crystal makes two', bugsOf(t)); frames(m, 20); }
  for (const kind of [1, 2, 3, 4, 5, 6, 7, 8]) { free(t); frames(m, 110); p('lives', 3); p('shield', 0); put(t, 90, 160); p('safe', 0); bug(t, kind, 90, 156, { 11: 0 }); frames(m, 3); ok(g('dead') > 0 && g('lives') === 2, `thing ${kind} is deadly`, [g('dead'), g('lives')]); }
  free(t); frames(m, 110); p('combo', 0); let s0 = score(g); for (let i = 0; i < 9; i++) { free(t); put(t, 90, 160); p('facing', 0); p('reload', 0); p('safe', 90); bug(t, 2, 120, 160); keys(m, ['Space']); for (let n = 0; n < 30 && bugsOf(t).length; n++) m.runFrame(); keys(m, []); } ok(score(g) - s0 === 50 * (36 + 8), 'hit after hit counts up to eight times', score(g) - s0);
  free(t); put(t, 40, 160); bug(t, 1, 150, 60, { 7: 200 }); for (let n = 0; n < 200 && bugsOf(t).length; n++) { p('spawnt', 200); m.runFrame(); } ok(!bugsOf(t).length, 'a meteor breaks on rock'); free(t); p('safe', 200); put(t, 40, 160); bug(t, 6, 0, 60, { 5: 72, 12: 20 }); frames(m, 60); ok(bugsOf(t).some((b) => b.kind === 7), 'the yellow one lays mines');
  p('lives', 1); p('safe', 0); p('shield', 0); free(t); bug(t, 2, 40, 158); p('score', 0x50, 1); p('score', 3, 2); frames(m, 140); ok(g('lives') === 0 && m.cpu.im === 2, 'nobody left'); picture(m, 'over'); frames(m, 320); ok(g('best', 2) === 3, 'back to the title page, with a best score', g('best', 2));
}
// Listens to the chip itself: every tune is wanted, note for note, and in time
if (want && is('music')) {
  const inc = fs.readFileSync(path.join(DIR, 'gfx.inc'), 'utf8').replace(/\r/g, ''); const tuneOf = (n) => [...inc.split(`m_${n}:\n`)[1].split(/\n[a-z]\w*:/)[0].matchAll(/&([0-9A-F]{2})/g)].map((q) => parseInt(q[1], 16)).slice(0, 400), P = [...inc.split('m_notes:\n')[1].matchAll(/\d+/g)].map((q) => +q[0]);
  { const t = start(), { m, g } = t, R = m.ay.regs; let off = 0, buzz = 0; for (let i = 0; i < 400; i++) { frames(m, 1); const tone = g('bassper') | g('bassper', 1) << 8; if (R[10] === 16) buzz++; if (Math.abs((R[11] | R[12] << 8) * 16 / tone - 1) > 0.03) off++; } ok(!off && buzz > 100, 'the bass is a saw at its own pitch', [off, buzz]);
    tap(m, 'Escape', 8); frames(m, 40); ok(frames(m, 50) < 0.02, 'and silent after ESC'); const u = enter(); u.p('safe', 250); tap(u.m, 'KeyP', 6); frames(u.m, 80); ok(frames(u.m, 50) < 0.02, 'and silent in a pause'); }
  for (const [name, n] of [['title', -1], ['space', 0], ['rust', 1], ['frost', 2], ['boss', 4]]) {
    const t = n < 0 ? start() : enter(n), { m, g, p } = t, T = tuneOf(name); let steps = 0, last = g('mstep'), wrong = 0, bass = 0, F = 0, silent = 0;
    for (; F < 1000; F++) { if (n >= 0) { p('safe', 250); p('spawnt', 200); p('bonust', 200); p('powert', 200); } frames(m, 1); const s = g('mstep'); if (s !== last) { steps += (s - last + 128) & 127; last = s; } if (g('bassnew') && Math.abs((g('bassper') | g('bassper', 1) << 8) - P[g('bassnew') - 2]) > 0) wrong++; if (T[128 + s] !== g('bassnew')) wrong++; const lead = T[s]; if (lead && (g('leadgoal') | g('leadgoal', 1) << 8) !== P[lead - 2]) wrong++; if (g('bassnew')) bass++; if (!g('voice', 5) && !g('voice', 2)) silent++; }
    ok(!wrong, `${name}: the right notes`, wrong); ok(!silent, `${name}: never silent`, silent); const bpm = steps / F * 50 * 15; ok(bpm > 130 && bpm < 180, `${name}: fast`, bpm); console.log(`${name}: ${bpm.toFixed(0)} beats a minute`);
  }
}
if (want && is('gifts')) {
  const t = enter(), { m, g, p } = t; const take = (kind) => { free(t); put(t, 90, 160); item(t, kind, 90, 158); frames(m, 2); };
  for (const [k, v] of [[2, 250], [3, 500], [4, 750]]) { const s0 = score(g); take(k); ok(score(g) - s0 === v, v + ' points', score(g) - s0); }
  take(5); ok(g('shield') === 1, 'a shield'); p('safe', 0); bug(t, 2, 90, 158); frames(m, 3); ok(!g('dead') && !g('shield') && g('safe') > 0, 'that works once'); take(6); ok(g('spread') > 200, 'three lasers'); put(t, 90, 90); p('reload', 0); keys(m, ['Space']); frames(m, 6); ok([0, 1, 2].every((i) => g('shot', i * 5)), 'are three'); picture(m, 'spread'); keys(m, []); take(7); ok(g('turbo') > 200, 'turbo');
  free(t); p('safe', 200); for (let i = 0; i < 4; i++) { p('bug', 1 + i, i * 16); p('bug', 40, i * 16 + 2); p('bug', 60, i * 16 + 4); p('bug', 1, i * 16 + 10); } put(t, 90, 160); item(t, 8, 90, 158); frames(m, 1); frames(m, 2); ok(bugsOf(t).filter((b) => b.kind < 5).length === 0, 'the bomb: everybody', bugsOf(t)); picture(m, 'bomb');
  p('score', 0x99); p('score', 0x19, 1); p('score', 0, 2); p('nextlife', 2); const l = g('lives'); take(2); frames(m, 2); ok(g('lives') === l + 1, 'another astronaut at 20,000', [l, g('lives'), score(g)]);
}
if (want && is('planets')) {
  let t = enter(1), { m, g, p } = t; free(t); p('stormt', 1); p('wind', 0); put(t, 60, 160); p('safe', 250); const x0 = px(g('hx', 1)); frames(m, 60); ok(Math.abs(px(g('hx', 1)) - x0) > 8 && g('wind'), 'a storm pushes him', [x0, px(g('hx', 1))]); picture(m, 'storm');
  const run = (n) => { const u = enter(n); free(u); put(u, 60, 160); keys(u.m, ['ArrowRight']); frames(u.m, 40); keys(u.m, []); const a = px(u.g('hx', 1)); frames(u.m, 50); return px(u.g('hx', 1)) - a; }; const rough = run(0), ice = run(2); ok(ice > rough * 2, 'ice is slippery', [rough, ice]);
  t = enter(3); ({ m, g, p } = t); p('safe', 0); const plants = bugsOf(t).filter((b) => b.kind === 9); ok(plants.length === 3, 'three plants', plants.length); const q = plants[0]; put(t, q.x + 6, 160); p('safe', 0); let f = 0; while (!g('dead') && f++ < 120) { p('spawnt', 200); m.runFrame(); } ok(f > 5 && f < 60, 'a plant snaps, but not at once', f); picture(m, 'plant'); frames(m, 110); p('safe', 250); put(t, q.x + 30, 160); p('facing', 2); let n = 0; for (let i = 0; i < 3; i++) { p('reload', 0); p('facing', 2); put(t, q.x + 30, 160); keys(m, ['Space']); frames(m, 2); keys(m, []); frames(m, 20); } ok(m.ram[q.a + 11] === 2, 'three hits and it is gone', [m.ram[q.a + 11], m.ram[q.a + 10]]); for (n = 0; n < 900 && m.ram[q.a + 11] === 2; n++) { p('safe', 200); p('spawnt', 200); m.runFrame(); } ok(m.ram[q.a + 11] !== 2 && m.ram[q.a + 4] === 160, 'and it grows again', n);
  t = enter(4); ({ m, g, p } = t); const pl = (i) => { const r = g('plats', i * 3), c = g('plats', i * 3 + 1); return m.ram[0xee00 + r * 32 + c]; }, before = Buffer.from(m.iris.vram.slice(0x3900, 0x3c00)); let off = new Set(), back = 0; for (let i = 0; i < 560; i++) { p('safe', 200); p('spawnt', 200); p('bosshp', 0); for (let b = 0; b < 10; b++) p('bug', 0, b * 16); m.runFrame(); for (const k of [1, 3]) if (!pl(k)) off.add(k); } ok(off.size === 2, 'platforms come and go', [...off]); until(m, () => pl(1) && pl(3), 400, 'both there again'); frames(m, 2); const now = Buffer.from(m.iris.vram.slice(0x3900, 0x3c00)); ok(now.equals(before), 'the picture is whole again');
}
if (want && is('boss')) {
  const t = enter(4), { m, g, p } = t; ok(g('bosshp') === 36, 'the mothership comes', g('bosshp')); p('safe', 250); frames(m, 90); const b = bugsOf(t).find((q) => q.kind === 10); ok(b && b.y === 40, 'and stays high up', b); picture(m, 'boss'); let xs = [], shots = 0; for (let i = 0; i < 700; i++) { p('safe', 200); p('spawnt', 200); m.runFrame(); const q = bugsOf(t); xs.push(q.find((r) => r.kind === 10).x); if (q.some((r) => r.kind === 8)) shots = 1; } ok(Math.max(...xs) - Math.min(...xs) > 120 && Math.min(...xs) > 16 && Math.max(...xs) <= 224, 'to and fro, whole in the picture', [Math.min(...xs), Math.max(...xs)]); ok(shots, 'she shoots');
  p('piece', 6); put(t, 212, 90); p('safe', 200); frames(m, 4); ok(!g('away'), 'nobody leaves while she is there'); let f = 0; const s0 = score(g); while (g('bosshp') && f++ < 3000) { p('safe', 200); p('spawnt', 200); const q = bugsOf(t).find((r) => r.kind === 10); put(t, q.x > 110 ? q.x - 60 : q.x + 60, 40); p('facing', q.x > 110 ? 0 : 2); keys(m, f % 12 < 6 ? ['Space'] : []); m.runFrame(); } keys(m, []); ok(!g('bosshp'), 'thirty-six hits', [g('bosshp'), f]); put(t, 60, 160); frames(m, 100); ok(score(g) - s0 >= 5000 && !bugsOf(t).some((q) => q.kind === 10), '5000 points', score(g) - s0); put(t, 212, 90); frames(m, 3); ok(g('away') === 1, 'and away');
}
module.exports = { Aurora, start, enter, frames, tap, keys, until, put, bug, item, free, itemsOf, bugsOf, lies, picture, robot, score };
if (require.main === module && want) console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exitCode = 1;
