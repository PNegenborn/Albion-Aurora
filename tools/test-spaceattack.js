// Tests for Space Attack!: loads the real tape into an Aurora (picture and
// all), then puts the game in a few special situations.
// Usage: node tools/test-spaceattack.js [--picture folder] [--part tape|columns|game]
// (the three parts can run side by side)
'use strict';
const fs = require('fs');
const path = require('path');
const Aurora = require('../emu/js/aurora.js');
const Iris = require('../emu/js/iris.js');
const Tape = require('../emu/js/tape.js');
const { png } = require('./spaceattack.js');

const ROOT = path.join(__dirname, '..');
const rom = new Uint8Array(fs.readFileSync(path.join(ROOT, 'rom', 'aurora.rom')));
const DIR = path.join(ROOT, 'tapes', 'spaceattack');
const game = fs.readFileSync(path.join(DIR, 'game.bin'));
const sym = {};
for (const l of fs.readFileSync(path.join(DIR, 'game.sym'), 'utf8').split('\n')) { const [a, n] = l.split(' '); if (n) sym[n] = parseInt(a, 16); }
let pass = 0, fail = 0;
const ok = (c, name, got) => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (got !== undefined ? ': got ' + JSON.stringify(got) : '')); } };
const partAt = process.argv.indexOf('--part');
const part = (n) => partAt < 0 || process.argv[partAt + 1] === n;
const picAt = process.argv.indexOf('--picture');
const picture = (m, name) => { if (picAt > 0) png(path.join(process.argv[picAt + 1], name + '.png'), Iris.WIDTH * 2, Iris.HEIGHT * 2, (x, y) => { const p = m.iris.frame[(y >> 1) * Iris.WIDTH + (x >> 1)]; return [p & 255, (p >> 8) & 255, (p >> 16) & 255]; }); };

// Writes to the AY wait until its sound is worked out, so do that every
// frame. `heard`, if set, gets a line per frame: what is on which channel.
let heard = null;
const buf = new Float32Array(441);
function listen(m) {
  m.ay.render(buf, buf.length, 22050); if (!heard) return;
  const r = m.ay.regs;
  heard.push([0, 1, 2].map((c) => (!r[8 + c] ? null : !(r[7] >> c & 1) ? { hz: 109375 / (r[c * 2] | r[c * 2 + 1] << 8), vol: r[8 + c] } : !(r[7] >> (c + 3) & 1) ? { noise: r[6], vol: r[8 + c] } : null)).concat(Math.max(...buf) - Math.min(...buf)));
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
function until(m, cond, max, what) { let f = 0; while (!cond()) { m.runFrame(); if (++f > max) { ok(false, what); return -1; } } return f; }

// ---- 1. the tape ----
if (part('tape')) {
  const tape = new Tape(); tape.loadATB(fs.readFileSync(path.join(ROOT, 'tapes', 'spaceattack.atb')));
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

// ---- 2. the game ----
function start(revision = 2) {
  const m = new Aurora(rom, { revision }); frames(m, 200);
  type(m, 'HIMEM &8000\r'); frames(m, 5); m.ram.set(game, 0x8000); type(m, 'CALL &8000\r'); frames(m, 60);
  const g = (n, o = 0) => m.ram[sym[n] + o], p = (n, v, o = 0) => { m.ram[sym[n] + o] = v; };
  m.keyboard.press('Space'); frames(m, 4); m.keyboard.release('Space');
  until(m, () => g('count') === 55 && g('mrow') === 4, 400, 'the wave is set up'); frames(m, 30);
  return { m, g, p };
}
const score = (g) => (g('score', 1) >> 4) * 10000 + (g('score', 1) & 15) * 1000 + (g('score') >> 4) * 100 + (g('score') & 15) * 10;
if (part('game')) {
  const { m, g } = start();
  ok(g('lives') === 3, 'three ships'); ok(score(g) === 0, 'no points yet', score(g));
  const x = g('shipx'); m.keyboard.press('ArrowLeft'); frames(m, 10); m.keyboard.release('ArrowLeft');
  ok(g('shipx') === x - 20, 'ten frames left is twenty pixels', x - g('shipx'));
  m.keyboard.press('ArrowLeft'); frames(m, 100); ok(g('shipx') === 4, 'the left end', g('shipx')); m.keyboard.release('ArrowLeft');
  m.keyboard.press('ArrowRight'); frames(m, 140); ok(g('shipx') === 237, 'the right end', g('shipx')); m.keyboard.release('ArrowRight');
}
if (part('game')) { // P stops everything
  const { m, g } = start();
  m.keyboard.press('KeyP'); frames(m, 5); m.keyboard.release('KeyP'); frames(m, 5);
  const a = [g('swarmx'), g('mrow'), g('mwait')].join(); frames(m, 100);
  ok([g('swarmx'), g('mrow'), g('mwait')].join() === a, 'P: standing still');
  m.keyboard.press('KeyP'); frames(m, 5); m.keyboard.release('KeyP'); frames(m, 30);
  ok([g('swarmx'), g('mrow'), g('mwait')].join() !== a, 'P again: going on');
}
if (part('game')) for (const [shots, prize] of [[8, 300], [0, 100], [1, 50], [4, 150]]) { // the saucer
  const { m, g, p } = start();
  p('saucwait', 1); p('saucwait', 0, 1); frames(m, 60);
  ok(g('sauc_on') !== 0, 'the saucer comes');
  const sx = (g('saucx') | g('saucx', 1) << 8) - 16;
  p('shotx', sx + 8 + (g('sauc_on') === 1 ? 1 : -1)); p('shoty', 26); p('shots', shots); frames(m, 2);
  ok(score(g) === prize, 'saucer after ' + shots + ' shots', score(g));
  ok(g('sauc_on') === 0, 'the saucer is gone');
  frames(m, 2); if (shots === 8) picture(m, 'saucer');
}
if (part('game')) { // the last invader, fast, and a wave won
  const { m, g, p } = start();
  for (let i = 0; i < 54; i++) p('alive', 0, i);
  for (let r = 0; r < 5; r++) p('rows_left', r === 4 ? 1 : 0, r);
  for (let c = 0; c < 11; c++) p('cols_left', c === 10 ? 1 : 0, c);
  p('count', 1);
  const a = g('swarmx'), y = g('row_y', 4); frames(m, 60);
  ok(Math.abs(g('swarmx') - a) > 40 || g('row_y', 4) > y, 'the last one runs', g('swarmx') - a);
  p('shotx', g('row_x', 4) + 166); p('shoty', g('row_y', 4) + 9); frames(m, 3);
  ok(g('count') === 0, 'and is shot', g('count')); frames(m, 80); picture(m, 'won');
  until(m, () => g('wave_no') === 2, 300, 'wave 2'); until(m, () => g('count') === 55, 300, 'a new swarm');
  frames(m, 60); ok(g('row_y') === 40, 'one row lower', g('row_y'));
}
// Every invader that lives is on the screen, where it can be hit. (Once the
// outer columns are gone the swarm itself runs off the edge of the screen.)
function missing(m, g) {
  const bad = [];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 11; c++) if (g('alive', r * 11 + c)) {
    const x = (g('row_x', r) + c * 16) & 255, at = 0x3800 + ((g('row_y', r) >> 3) * 32 + (x >> 3)) * 2;
    const t = m.iris.vram[at] | (m.iris.vram[at + 1] & 1) << 8;
    if (t < 8 + r * 20 || t >= 28 + r * 20) bad.push([r, c, x, t]);
  }
  return bad;
}
if (part('columns')) for (const col of [0, 5, 10]) for (const n of [1, 5]) {
  const { m, g, p } = start(), name = `column ${col}, ${n} left`;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 11; c++) if (c !== col || r >= n) p('alive', 0, r * 11 + c);
  for (let r = 0; r < 5; r++) p('rows_left', r < n ? 1 : 0, r);
  for (let c = 0; c < 11; c++) p('cols_left', c === col ? n : 0, c);
  p('count', n);
  let bad = null, lo = 255, hi = 0;
  for (let f = 0; f < 1500 && g('row_y', n - 1) < 136; f++) {
    p('bombwait', 255);
    frames(m, 1); if (f < 60) continue;
    const b = missing(m, g); if (b.length && !bad) bad = [f, ...b[0]];
    const x = (g('row_x') + col * 16) & 255; lo = Math.min(lo, x); hi = Math.max(hi, x);
  }
  ok(!bad, name + ': always on the screen', bad);
  if (n === 1) ok(lo < 8 && hi > 236, name + ': from edge to edge', [lo, hi]);
  const x = (g('row_x') + col * 16) & 255; frames(m, n); p('shotx', ((g('row_x') + col * 16) & 255) + 6); p('shoty', g('row_y') + 9); frames(m, 3);
  ok(g('count') === n - 1, name + ': can be hit', [x, g('count')]);
}
if (part('game')) { // they land
  const { m, g, p } = start();
  for (let r = 0; r < 5; r++) p('row_y', 96 + r * 16 - (r === 4 ? 0 : 0), r);
  p('down', 1); p('mrow', 255);
  p('down', 0); p('dir', 2); p('swarmx', 78);
  until(m, () => g('landed') !== 0, 600, 'they land'); frames(m, 90); picture(m, 'over');
  ok(until(m, () => g('music') === 1, 400, 'the game is over') >= 0, 'back at the title');
}
if (part('game')) { // an extra ship at 5,000
  const { m, g, p } = start();
  p('score', 0x99); p('score', 0x04, 1); p('shotx', g('row_x', 4) + 6); p('shoty', g('row_y', 4) + 9); frames(m, 3);
  ok(score(g) === 5000 && g('lives') === 4, 'a ship at 5,000', [score(g), g('lives')]);
}
if (part('game')) { // the shields: a shot from below takes a bite
  const { m, g, p } = start();
  const at = sym.g_shield && 108 * 32, sum = () => { let n = 0; for (let i = 0; i < 24 * 32; i++) { const b = m.iris.vram[at + i]; if (b & 0xf0) n++; if (b & 15) n++; } return n; };
  const n = sum(); p('shotx', 36); p('shoty', 154); frames(m, 3);
  ok(sum() < n && sum() >= n - 17 && g('shoty') === 0, 'a bite out of the shield', n - sum());
}
if (part('game')) { // the sound
  const { m, g, p } = start();
  const calm = (n) => { let all = []; for (; n > 0; n -= 200) { p('bombwait', 255); all = all.concat(record(m, 200)); } return all; };   // no bombs
  for (let i = 0; i < 3; i++) p('bomb', 0, i * 4);
  let h = calm(400);
  const notes = h.map((f) => f[0]).filter((x, i, a) => x && !a[i - 1]).map((x) => Math.round(x.hz));
  ok(new Set(notes).size === 4 && notes.slice(0, 4).join() === notes.slice(4, 8).join(), 'the march: four notes', notes);
  for (let i = 0; i < 55; i++) if (i % 11 > 1) p('alive', 0, i);
  for (let c = 2; c < 11; c++) p('cols_left', 0, c); for (let r = 0; r < 5; r++) p('rows_left', 2, r); p('count', 10);
  p('swarmx', 100); h = calm(400);
  ok(h.map((f) => f[0]).filter((x, i, a) => x && (!a[i - 1] || x.vol > a[i - 1].vol)).length > notes.length * 2, 'the march goes faster');
  m.keyboard.press('Space'); h = record(m, 12); m.keyboard.release('Space');
  const s = h.map((f) => f[1]).filter(Boolean); ok(s.length > 6 && s[0].hz > 1500 && s[5].hz < s[0].hz / 2, 'a shot falls in pitch', s.map((x) => Math.round(x.hz)));
  p('shoty', 0); p('landed', 1); h = record(m, 20);
  ok(h.some((f) => f[0] && f[1] && f[2] && f[2].noise), 'the ship explodes: two tones and noise at once');
  frames(m, 60); h = record(m, 40); ok(h.some((f) => f[0] && f[1] && f[2]), 'game over in three voices');
  until(m, () => g('music') === 1, 600, 'the title'); frames(m, 200); h = record(m, 1000);
  ok(h.filter((f) => f[0] && f[1] && f[2]).length > 500, 'the title tune has three voices', h.filter((f) => f[0] && f[1] && f[2]).length);
  ok(Math.max(...h.map((f) => f[3])) > 0.2, 'and it can be heard');
}
if (part('game')) for (const rev of [1, 2]) { // ESC gives BASIC back, twice over: from a game and from the title
  const { m, g } = start(rev);
  m.keyboard.press('Escape'); frames(m, 6); m.keyboard.release('Escape'); frames(m, 30);
  ok(g('music') === 1, 'ESC: the title');
  m.keyboard.press('Escape'); frames(m, 6); m.keyboard.release('Escape'); frames(m, 30);
  ok(m.cpu.im === 1, 'ESC: BASIC');
  type(m, 'MODE 0\rPRINT 6*7;"!"\r'); frames(m, 60);
  ok(text(m).includes('42!'), 'BASIC works', text(m).trim().slice(0, 80));
  ok([8, 9, 10].every((r) => m.ay.regs[r] === 0), 'silence');
}
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
