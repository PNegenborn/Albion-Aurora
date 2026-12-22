// Tests for Chip Shop Panic: loads the real tape into an Aurora, listens to
// the band, tries everything that can happen to a pan, a customer and a gull,
// looks at every sprite, and lets a robot do the cooking. The robot has to get
// through the whole week, so every day can be done.
// Usage: node tools/test-chipshop.js [--picture folder] [--part tape|play|music|robot1 ... robot4]
// (the parts can run side by side)
'use strict';
const fs = require('fs');
const path = require('path');
const Aurora = require('../emu/js/aurora.js');
const Iris = require('../emu/js/iris.js');
const Tape = require('../emu/js/tape.js');
const { png } = require('./spaceattack.js');
const { SONGS, patterns, DAYS, AT } = require('./chipshop.js');

const ROOT = path.join(__dirname, '..');
const rom = new Uint8Array(fs.readFileSync(path.join(ROOT, 'rom', 'aurora.rom')));
const DIR = path.join(ROOT, 'tapes', 'chipshop');
const game = fs.readFileSync(path.join(DIR, 'game.bin'));
const sym = {};
for (const l of fs.readFileSync(path.join(DIR, 'game.sym'), 'utf8').split('\n')) { const [a, n] = l.split(' '); if (n) sym[n] = parseInt(a, 16); }
let pass = 0, fail = 0;
const ok = (c, name, got) => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (got !== undefined ? ': got ' + JSON.stringify(got) : '')); } };
const partAt = process.argv.indexOf('--part');
const part = (n) => partAt < 0 || process.argv[partAt + 1] === n;
const picAt = process.argv.indexOf('--picture');
const picture = (m, name) => { if (picAt > 0) png(path.join(process.argv[picAt + 1], 'cs-' + name + '.png'), Iris.WIDTH * 2, Iris.HEIGHT * 2, (x, y) => { const p = m.iris.frame[(y >> 1) * Iris.WIDTH + (x >> 1)]; return [p & 255, (p >> 8) & 255, (p >> 16) & 255]; }); };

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

function start(revision = 2, seed = 0) {
  const m = new Aurora(rom, { revision }); frames(m, 200 + seed);
  type(m, 'HIMEM &8000\r'); frames(m, 10); m.ram.set(game, 0x8000); type(m, 'CALL &8000\r'); frames(m, 60);
  const v = (n, x, o = 0) => { if (x !== undefined) m.ram[sym[n] + o] = x; return m.ram[sym[n] + o]; };
  const G = { m, v, held: {} };
  G.set = (k, on) => { if (!!G.held[k] !== !!on) { G.held[k] = !!on; if (on) m.keyboard.press(k); else m.keyboard.release(k); } };
  G.press = (k, n = 4) => { m.keyboard.press(k); frames(m, n); m.keyboard.release(k); frames(m, 2); };
  G.score = () => +[2, 1, 0].map((i) => v('score', undefined, i).toString(16).padStart(2, '0')).join('') * 10;
  G.pan = (n) => { const a = sym.panlist + n * 4; return { st: m.ram[a], tim: m.ram[a + 1], n: m.ram[a + 2] }; };
  G.setPan = (n, ...b) => m.ram.set(b, sym.panlist + n * 4);
  G.lane = (n) => { const a = sym.lanes + n * 4; return { on: m.ram[a], ord: m.ram[a + 1], pat: m.ram[a + 2] }; };
  G.setLane = (n, ...b) => m.ram.set(b, sym.lanes + n * 4);
  G.man = (n) => { const a = sym.people + n * 8; return { st: m.ram[a], x: m.ram[a + 1], pos: m.ram[a + 2], head: m.ram[a + 3], body: m.ram[a + 4], ord: m.ram[a + 5] }; };
  G.setMan = (n, ...b) => m.ram.set(b, sym.people + n * 8);
  G.table = () => { const o = []; for (let i = 0; i < 32; i++) { const a = 0x3f80 + i * 4, y = m.iris.vram[a]; if (y === 0xd0) break; o.push({ y: y + 1, x: m.iris.vram[a + 1], pic: ((m.iris.vram[a + 2] | (m.iris.vram[a + 3] & 1) << 8) - T_SPR) / 4, flip: !!(m.iris.vram[a + 3] & 2) }); } return o; };
  G.inDay = () => v('todo') > 0 && v('px') >= 32 && v('patient') > 0 && m.iris.vram[0x3800 + 64] > 0 && v('stars') > 0;
  G.start = (day = 0, week = 0) => { G.press('Space'); frames(m, 40); if (day || week) { v('day', day - 1 & 255); v('week', week); v('todo', 0); v('ending', 59); if (!day) v('day', 4), v('week', week - 1); G.press('Space', 2); until(m, () => v('todo') > 0 && v('day') === day, 700, 'day ' + day); } until(m, () => m.iris.vram[0x3800 + 64] > 0 && v('px') === 56, 300, 'the day begins'); frames(m, 4); return G; };
  G.quiet = () => { v('tocome', 0); v('todo', 9); for (let i = 0; i < 4; i++) G.setLane(i, 0, 0, 0, 0); v('spawnT', 255); v('gullT', 255); for (let i = 0; i < 12; i++) G.setMan(i, 0); };
  G.at = (x, y) => { v('px', x); v('py', y); };
  return G;
}
// What must be true of the sprites, whatever happens.
const { T_SPR } = require('./chipshop.js');
function look(G, bad, f) {
  const t = G.table(), on = new Uint8Array(256), note = (k, x) => { (bad[k] = bad[k] || []).push(f + ':' + x); };
  for (const s of t) { if (s.pic < 0 || s.pic > 30 || s.pic % 1) note('not a picture', s.pic); for (let y = s.y; y < s.y + 16; y++) on[y]++; if (s.y < 16 || s.y > 164) note('off the shop floor', s.x + ',' + s.y); }
  if (Math.max(...on) > 4) note('more than four on a line', Math.max(...on));
  if (t.length % 2) note('half a person', t.length); else for (let i = 0; i < t.length; i += 2) if (t[i].x !== t[i + 1].x || t[i + 1].y !== t[i].y + 16 || t[i].pic >= AT.BODY && t[i].pic < AT.CHEAD || t[i + 1].pic < AT.BODY) note('head and body apart', JSON.stringify([t[i], t[i + 1]]));
  const people = t.slice(2); for (const p of people) if (p.x < 128 && p.x + 15 > 95) note('somebody over the counter', p.x);
  return t;
}
const fails = (bad, name) => { for (const [k, v] of Object.entries(bad)) ok(false, name + ': ' + k, [v.length, ...v.slice(0, 3)]); if (!Object.keys(bad).length) ok(true, name); };

// ---- 1. the tape ----
if (part('tape')) {
  const tape = new Tape(); tape.loadATB(fs.readFileSync(path.join(ROOT, 'tapes', 'chipshop.atb')));
  const m = new Aurora(rom, { tape }); frames(m, 200);
  tape.play(); type(m, 'LOAD ""\r'); frames(m, 20);
  until(m, () => !tape.motor, 3000, 'the loader loads'); frames(m, 5); ok(text(m).includes('Ready'), 'Ready after the loader');
  type(m, 'RUN\r'); frames(m, 20); until(m, () => m.cpu.im === 2, 16000, 'the game loads'); picture(m, 'loaded'); frames(m, 60);
  ok(Buffer.from(m.ram.slice(0x8000, 0x8000 + game.length - 0)).equals(game), 'the game is on the tape byte for byte'); picture(m, 'title');
  m.keyboard.press('Escape'); frames(m, 10); m.keyboard.release('Escape'); frames(m, 40);
  ok(m.cpu.im === 1 && text(m).includes('Ready'), 'ESC goes back to BASIC'); type(m, 'PRINT 6*7\r'); frames(m, 20); ok(text(m).includes('42'), 'and BASIC still works');
}

// ---- 2. everything that can happen ----
if (part('play')) for (const revision of [2, 1]) {
  let G = start(revision), { m, v } = G; const R = ' (rev ' + revision + ')'; let bad = {};
  for (let f = 0; f < 600; f++) { frames(m, 1); const on = new Uint8Array(256); for (const s of G.table()) { for (let y = s.y; y < s.y + 16; y++) on[y]++; if (s.pic % 1 || s.pic < 0 || s.pic > 30 || s.y < 118 || s.y > 168) (bad['stray sprite'] = bad['stray sprite'] || []).push(f + JSON.stringify(s)); } if (Math.max(...on) > 4) bad['five on a line'] = [f]; }
  fails(bad, 'the title page' + R);
  G.start(); if (revision === 2) picture(m, 'day1');
  ok(v('todo') === DAYS[0][0] && v('stars') === 3, 'Monday: ' + DAYS[0][0] + ' people and three stars' + R, [v('todo'), v('stars')]); G.quiet();
  // walking, and which way he looks
  const pic = () => { frames(m, 2); return G.table(); };
  for (const [k, d, head, flip] of [['ArrowLeft', [-8, 0], AT.CHEAD, false], ['ArrowRight', [8, 0], AT.CHEAD, true], ['ArrowUp', [0, -8], AT.CHEAD + 2, false], ['ArrowDown', [0, 8], AT.CHEAD + 1, false]]) {
    G.at(56, 80); frames(m, 1); G.set(k, 1); frames(m, 4); G.set(k, 0); const t = pic(); ok(v('px') === 56 + d[0] && v('py') === 80 + d[1], k + ' walks two pixels a frame' + R, [v('px'), v('py')]);
    ok(t[0].pic === head && t[0].flip === flip && t[1].flip === flip, k + ': the right picture' + R, t.slice(0, 2));
  }
  for (const [k, x, y] of [['ArrowLeft', 32, 80], ['ArrowRight', 80, 80], ['ArrowUp', 56, 16], ['ArrowDown', 56, 144]]) { G.at(56, 80); G.quiet(); G.set(k, 1); frames(m, 60); G.set(k, 0); ok(v('px') === x && v('py') === y, k + ' stops at the edge' + R, [v('px'), v('py')]); }
  // the pans
  const cookT = [14, 11, 16, 18], keepT = [32, 30, 50, 40], N = [3, 4, 4, 3];
  for (let p = 0; p < 4; p++) {
    v('tray', 0); G.setPan(p, 0, 0, 0); G.at(32, 20 + 40 * p); frames(m, 5); ok(G.pan(p).st === 1, `pan ${p}: goes on` + R, G.pan(p)); G.at(56, 60);
    let f = until(m, () => G.pan(p).st === 2, 400, `pan ${p} gets ready`); ok(Math.abs(f - cookT[p] * 16) < 20, `pan ${p}: cooks as long as it should` + R, f); ok(G.pan(p).n === N[p], `pan ${p}: portions` + R);
    G.quiet(); f = until(m, () => G.pan(p).st === 3, 900, `pan ${p} burns`); ok(Math.abs(f - keepT[p] * 16) < 20, `pan ${p}: burns when left` + R, f);
    G.at(32, 20 + 40 * p); f = until(m, () => G.pan(p).st !== 3, 60, `pan ${p} gets clean`); ok(f >= 12 && f <= 24, `pan ${p}: scraping takes a moment` + R, f);
    G.setPan(p, 2, 30, 2); v('tray', 0); frames(m, 5); ok(v('tray') === 1 << p && G.pan(p).n === 1, `pan ${p}: takes one` + R, [v('tray'), G.pan(p)]); frames(m, 12); ok(G.pan(p).n === 1, `pan ${p}: and not a second` + R); G.setPan(p, 0, 0, 0); G.at(56, 60);
  }
  // serving, in one go and in two
  for (let l = 0; l < 4; l++) {
    G.quiet(); for (let i = 0; i < 4; i++) G.setLane(i, 0, 0, 0, 0); G.setMan(l * 3 + 1, 1, 132, 0, l, l, 3); G.setMan(l * 3, 1, 160, 1, 4, 1, 2); v('todo', 9); frames(m, 5);
    ok(G.lane(l).on === 1 && G.lane(l).ord === 3 && G.lane(l).pat >= 31, `hatch ${l}: he orders` + R, G.lane(l)); const s0 = G.score();
    v('tray', 1 | 4); G.at(80, 20 + 40 * l); frames(m, 5); ok(G.lane(l).ord === 2 && v('tray') === 4 && G.score() === s0 + 20, `hatch ${l}: half the order` + R, [G.lane(l), v('tray'), G.score() - s0]);
    v('tray', 2 | 4); frames(m, 5); ok(v('tray') === 4 && G.score() === s0 + 40 + 90 && G.man(l * 3 + 1).st === 2 && v('todo') === 8, `hatch ${l}: and the rest, with a tip` + R, [G.score() - s0, G.man(l * 3 + 1), v('todo')]);
    const h = G.table().find((s) => s.pic === l && s.y === 20 + 40 * l); ok(h && h.flip, `hatch ${l}: he turns round` + R, h); G.at(56, 60); bad = {}; for (let f = 0; f < 90; f++) { frames(m, 1); look(G, bad, f); } fails(bad, `hatch ${l}: leaving` + R);
    ok(G.man(l * 3 + 1).st === 0 && G.man(l * 3).pos === 0 && G.lane(l).ord === 2, `hatch ${l}: the next one moves up` + R, [G.man(l * 3 + 1), G.man(l * 3), G.lane(l)]);
  }
  // a cross one, and scraps
  G.quiet(); for (let i = 0; i < 4; i++) G.setLane(i, 0, 0, 0, 0); G.setMan(4, 1, 132, 0, 2, 2, 8); v('todo', 5); frames(m, 5); G.setLane(1, 1, 8, 6, 3); frames(m, 20); ok(G.table().some((s) => s.pic === AT.CROSS + 2), 'his face goes red' + R); const tq = v('tempo');
  ok(tq === v('songtop') * 0 + tq && tq < SONGS.DAY0[0], 'and the band plays faster' + R, tq);
  const sc = v('scraps'); G.press('Space'); ok(v('scraps') === sc - 1 && G.lane(1).pat >= 31, 'scraps for everybody' + R, [v('scraps'), G.lane(1)]); frames(m, 3); ok(v('tempo') === SONGS.DAY0[0], 'and the band calms down' + R, v('tempo'));
  G.setLane(1, 1, 8, 1, 2); frames(m, 4); ok(v('stars') === 2 && G.man(4).st === 3 && v('todo') === 4, 'no patience left: a star less' + R, [v('stars'), G.man(4), v('todo')]); if (revision === 2) picture(m, 'cross'); frames(m, 70); ok(G.lane(1).on === 0, 'and the board is clear again' + R);
  // the end: no stars
  G.setMan(4, 1, 132, 0, 2, 2, 8); v('stars', 1); G.setLane(1, 1, 8, 1, 2); frames(m, 30); if (revision === 2) picture(m, 'over'); ok(v('stars') === 0 && G.table().length === 0, 'no stars left: closed' + R); frames(m, 260); ok(G.table().length > 0 && m.iris.regs[1] === 8, 'and back on the stage' + R);
  // the gull, on Thursday
  G = start(revision); ({ m, v } = G); G.start(3); ok(v('day') === 3, 'Thursday' + R); G.quiet(); G.setPan(1, 2, 200, 4); G.setPan(0, 2, 200, 3); G.setPan(2, 2, 200, 4); G.setPan(3, 2, 200, 3); v('gullT', 1); frames(m, 20); const g = v('gull') - 1; ok(g >= 0 && g < 4, 'a gull comes' + R, g); if (revision === 2) picture(m, 'gull');
  const n0 = G.pan(g).n; frames(m, 110); ok(G.pan(g).n === n0 - 1, 'and eats' + R, [n0, G.pan(g).n]); const s1 = G.score(); G.at(32, 20 + 40 * g); frames(m, 5); ok(v('gull') === 0 && G.score() === s1 + 50, 'until you chase it' + R, [v('gull'), G.score() - s1]);
  // the page at the end of the day
  G.at(56, 60); v('todo', 0); until(m, () => m.iris.vram[0x3f80 + 31 * 4] !== 0xd0 && G.table().length === 32, 300, '32 sprites'); bad = {}; for (let f = 0; f < 60; f++) { frames(m, 1); const t = G.table(), on = new Uint8Array(256); for (const s of t) for (let y = s.y; y < s.y + 16; y++) on[y]++; if (t.length !== 32) bad.fewer = [f + ':' + t.length]; if (Math.max(...on) > 8) bad.crowded = [f + ':' + Math.max(...on)]; } fails(bad, 'sixteen people dance' + R); if (revision === 2) picture(m, 'dance');
  // pause
  G = start(revision); ({ m, v } = G); G.start(); frames(m, 60); G.press('KeyP'); const t0 = v('spawnT'); frames(m, 50); ok(v('spawnT') === t0, 'P stops everything' + R); G.press('KeyP'); frames(m, 10); ok(v('spawnT') !== t0, 'and lets it go on' + R);
}

// ---- 3. the band ----
if (part('music')) {
  { const H = require('./hopit.js'), steps = (P, song, k) => song.slice(1, -1).map((i) => P[i].slice(k * 32, k * 32 + 32).join()); // not the band of Hop It! again
    const theirs = new Set([0, 1, 2, 3].flatMap((k) => H.SONGS.TITLE.slice(1, -1).map((i) => k + ':' + H.patterns[i].slice(k * 32, k * 32 + 32).join())));
    ok(![0, 1, 2, 3].some((k) => steps(patterns, SONGS.TITLE, k).some((s) => theirs.has(k + ':' + s))), 'another tune, chords, bass and drums than Hop It!');
    const G = start(); G.start(); G.quiet(); const at = []; let last = G.v('step'); for (let f = 0; f < 200; f++) { frames(G.m, 1); if (G.v('step') !== last) { last = G.v('step'); at.push([f, last & 1]); } }
    const len = at.slice(1).map(([f, odd], i) => [f - at[i][0], at[i][1]]); ok(len.length > 15 && len.every(([n, odd]) => n === (odd ? SONGS.DAY0[0] + 2 : SONGS.DAY0[0] - 2)), 'it swings: long, short', len.slice(0, 6)); }
  const lens = SONGS.DAY0.length - 2; ok(lens === 6 && patterns.length > 15, 'a whole tune for a day', lens); ok(new Set(Object.keys(SONGS).filter((k) => /DAY/.test(k)).map((k) => SONGS[k].join())).size === 5, 'five different ones');
  for (const day of [0, 1, 2, 3, 4]) {
    const G = start(); if (day) G.start(day); else G.start(); G.quiet(); const h = record(G.m, 700); let full = 0, held = 0, silent = 0;
    for (const f of h) { const n = f.filter((c) => c.vol > 0 && (c.tone || c.noise !== null)).length; if (n === 3) full++; if (n === 0) silent++; if (f.some((c) => c.vol && c.noise !== null)) held++; }
    ok(full > 380, `day ${day}: three voices most of the time`, full); ok(silent < 20, `day ${day}: hardly a silence`, silent); ok(held > 60, `day ${day}: drums`, held);
  }
}

// ---- 4. a robot does the cooking ----
for (let r = 1; r <= 4; r++) if (part('robot' + r)) {
  const G = start(r & 1 ? 2 : 1, r * 13), { m, v } = G, bad = {}; G.start();
  let late = 0, f = 0, lost = 0, last = 3, want = null; const done = [], seen = { gull: 0, burnt: 0, cross: 0 }, T = [], name = 'robot ' + r; let day = 0, week = 0, dayF = 0, minPat = 32;
  const goal = () => {
    const L = [0, 1, 2, 3].map(G.lane), P = [0, 1, 2, 3].map(G.pan), px = v('px'), py = v('py'), tray = v('tray'), c = [], X = (x, y) => Math.max(Math.abs(px - x), Math.max(0, Math.abs(py - y) - 14)) / 2;
    const wants = [0, 0, 0, 0]; let urgent = 99; L.forEach((l) => { if (l.on === 1) { urgent = Math.min(urgent, l.pat); for (let i = 0; i < 4; i++) if (l.ord >> i & 1) wants[i] += 1 + (32 - l.pat) / 12; } });
    L.forEach((l, i) => { if (l.on !== 1) return; const hit = l.ord & tray; if (!hit) return; const all = hit === l.ord; c.push([X(80, 20 + 40 * i) - (all ? 60 : 10) - (32 - l.pat) * 1.6, 80, 20 + 40 * i]); });
    P.forEach((p, i) => { const used = [0, 0, 2, 2][i] && [0, 0, 1, 2][i] > v('day') && !v('week') ? 0 : 1; if (!used && !wants[i]) return; const y = 20 + 40 * i, d = X(32, y);
      if (v('gull') === i + 1) c.push([d - 45, 32, y]); else if (p.st === 0) c.push([d - 25 - 12 * wants[i], 32, y]); else if (p.st === 3) c.push([d - 12 - 12 * wants[i], 32, y]); else if (p.st === 2 && !(tray >> i & 1)) c.push([d - 8 - 16 * wants[i], 32, y]); });
    c.sort((a, b) => a[0] - b[0]); if (urgent < 5 && v('scraps')) G.fire = 1; return c[0] ? c[0].slice(1) : [56, 84];
  };
  for (; f < 16000 && done.length < 6; f++) {
    frames(m, 1); if (process.env.TRACE && f % 100 === 0) console.log(f, v('day'), v('todo'), v('stars'));
    if (v('stars') === 0) { ok(false, name + ': the shop is closed', [v('week'), v('day'), done]); break; }
    if (v('stars') < last) lost += last - v('stars'); last = v('stars');
    if (v('day') !== day || v('week') !== week) { done.push(`${day}:${lost}:${minPat}:${f - dayF}`); T.push(lost); lost = 0; day = v('day'); week = v('week'); dayF = f; minPat = 32; G.set('Space', 0); }
    const playing = v('todo') > 0 && m.iris.vram[0x3800 + 64] > 0 && G.table().length >= 2; if (!playing) { G.set('Space', v('todo') === 0 ? 0 : f % 16 < 2); for (const k of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) G.set(k, 0); want = null; continue; }
    if (v('newframe')) late++;
    look(G, bad, f); if (v('gull')) seen.gull++; for (let i = 0; i < 4; i++) { if (G.pan(i).st === 3) seen.burnt++; const l = G.lane(i); if (l.on === 1) minPat = Math.min(minPat, l.pat); }
    for (let i = 0; i < 12; i++) { const c = G.man(i); if (c.st > 3 || (c.st && (c.pos > 2 || c.x < 132))) (bad['a strange customer'] = bad['a strange customer'] || []).push(f + JSON.stringify(c)); }
    G.fire = 0; if (!want || f % 6 === 0) want = goal(); G.set('Space', G.fire && f % 12 < 3); const [x, y] = want, px = v('px'), py = v('py');
    G.set('ArrowLeft', px > x); G.set('ArrowRight', px < x); G.set('ArrowUp', py > y + 1); G.set('ArrowDown', py < y - 1);
    if (f % 1500 === 0) picture(m, 'robot' + r + '-' + f);
  }
  ok(done.length >= 6, name + ': the whole week and Monday again', done); fails(bad, name + ': every picture right'); ok(late === 0, name + ': never late', late); if (v('week') || day > 3) ok(seen.gull > 0, name + ': met a gull');
  console.log(`${name}: ${G.score()} points, stars ${v('stars')}, lost a day ${T}; day:lost:least patience:frames ${done.join(' ')}`);
}
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
