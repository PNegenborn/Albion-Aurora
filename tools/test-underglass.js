// Tests for Under Glass: loads the real tape, checks the rules one by one, looks
// at the pond line by line, and lets a robot garden.
// Usage: node tools/test-underglass.js [--picture folder] [--part tape|title|pond|fly|rules|bugs|rooms|prize|robotN]
// (the parts can run side by side; robot11 and up get new hats for ever)
'use strict';
const fs = require('fs');
const path = require('path');
const Aurora = require('../emu/js/aurora.js');
const Iris = require('../emu/js/iris.js');
const Tape = require('../emu/js/tape.js');
const { png } = require('./spaceattack.js');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'tapes', 'underglass'), ORG = 0x6000;
const rom = new Uint8Array(fs.readFileSync(path.join(ROOT, 'rom', 'aurora.rom')));
const game = fs.readFileSync(path.join(DIR, 'game.bin'));
const sym = {};
for (const l of fs.readFileSync(path.join(DIR, 'game.sym'), 'utf8').split('\n')) { const [a, n] = l.split(' '); if (n) sym[n] = parseInt(a, 16); }
let pass = 0, fail = 0;
const ok = (c, name, got) => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (got !== undefined ? ': got ' + JSON.stringify(got) : '')); } };
const at = process.argv.indexOf('--part'), want = at < 0 ? null : process.argv[at + 1], is = (p) => !want || want === p;
const picAt = process.argv.indexOf('--picture');
const picture = (m, name) => { if (picAt > 0) png(path.join(process.argv[picAt + 1], 'ug-' + name + '.png'), Iris.WIDTH * 2, Iris.HEIGHT * 2, (x, y) => { const p = m.iris.frame[(y >> 1) * Iris.WIDTH + (x >> 1)]; return [p & 255, (p >> 8) & 255, (p >> 16) & 255]; }); };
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
const plantsOf = ({ m }) => Array.from({ length: 8 }, (_, i) => { const a = sym.plant + i * 16; return { a, i, row: m.ram[a], col: m.ram[a + 1], h: m.ram[a + 2], g: m.ram[a + 4] }; }).filter((q) => q.row);
const bugsOf = ({ m }) => Array.from({ length: 7 }, (_, i) => { const a = sym.bug + i * 16; return { a, i, kind: m.ram[a], x: m.ram[a + 2], y: m.ram[a + 4], plant: m.ram[a + 12] }; }).filter((q) => q.kind);
const s16 = (g, n) => (g(n) | g(n, 1) << 8) << 16 >> 16;
function enter(n = 0) {
  const t = start(); tap(t.m, 'Space'); until(t.m, () => t.g('togo') > 0, 60, 'a game begins');
  if (n) { t.p('room', n - 1); t.p('step', 76); t.p('done', 1); until(t.m, () => t.g('room') === n && t.g('step') === 0, 60, 'room ' + n); }
  frames(t.m, 3); return t;
}

// The robot fills the kettle, hangs over a plant, and does not like wasps
function robot(t, limit, lives, watch) {
  const { m, g, p } = t, log = []; let late = 0, built = 0, was = g('lives'), hats = 0, room = -1, fill = false, f = 0, aim = null, stuck = 0;
  for (; f < limit; f++) {
    if (g('room') + 8 * g('lap') !== room) { room = g('room') + 8 * g('lap'); log.push(`${room + 1}@${f}`); built = f; }
    if (g('lives') < was) { hats++; if (lives) p('lives', 3); } was = g('lives');
    if (g('dead') && !g('lives') && !lives) break;
    const x = g('hx', 1), y = g('hy', 1), vx = s16(g, 'hvx') / 256, vy = s16(g, 'hvy') / 256, water = g('water'), P = plantsOf(t), k = [];
    if (water < 10) fill = true; if (water > 76) fill = false;
    let tx = 120, ty = 144;
    if (!fill) {
      const left = P.filter((q) => q.g <= q.h * 2); if (!aim || !left.find((q) => q.i === aim.i) || ++stuck > 500) { stuck = 0; aim = left.sort((a, b) => Math.abs(a.col * 8 - x) - Math.abs(b.col * 8 - x))[stuck ? 1 : 0]; }
      if (aim) { aim = P.find((q) => q.i === aim.i); tx = aim.col * 8 - 1; ty = Math.max(18, (aim.row - (aim.g >> 1)) * 8 - 34); }
    }
    const threat = bugsOf(t).filter((b) => (b.kind === 3 || b.kind === 4) && Math.abs(b.x - x) < 60 && Math.abs(b.y - y) < 40).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
    const pest = bugsOf(t).filter((b) => b.kind < 5 && Math.abs(b.y - y) < 12 && Math.abs(b.x - x) < 84)[0];
    if (threat && threat.kind === 4) { tx = threat.x > x ? Math.max(8, x - 60) : Math.min(232, x + 60); }
    const ahead = x + vx * 9; let side = ahead < tx - 2 ? 1 : ahead > tx + 2 ? -1 : 0;
    if (pest && water > 3 && f % 3) { k.push('Space'); const d = pest.x > x ? 1 : -1; if ((g('facing') ? -1 : 1) !== d) side = d; }
    if (side) k.push(side > 0 ? 'ArrowRight' : 'ArrowLeft');
    if (y + vy * 10 > ty) k.push('ArrowUp'); else if (y < ty - 16 && Math.abs(x - tx) < 12) k.push('ArrowDown');
    if (fill && y > 130 && x > 74 && x < 166) { const i = k.indexOf('ArrowUp'); if (i >= 0) k.splice(i, 1); }
    keys(m, k); m.runFrame(); if (g('newframe') && f > built + 6 && g('togo') && !(g('step') === 0 && g('stept') === g('pace'))) late++; // a room may take a moment to build if (watch) watch(f);
  }
  keys(m, []); return { f, hats, late, log: log.join(' '), score: score(g) };
}
const rob = /^robot(\d+)$/.exec(want || ''); if (rob) { const n = +rob[1], t = enter(); t.p('seed', n * 37 & 255); const r = robot(t, n > 10 ? 40000 : 16000, n > 10); console.log(JSON.stringify(r)); ok(r.late === 0, 'every picture in time', r.late); }

const G = (t, y, x) => t.m.ram[0xee00 + y * 32 + x];
const free = (t) => { for (let i = 0; i < 7; i++) t.p('bug', 0, i * 16); t.p('bugt', 255); };       // nobody comes
const put = (t, x, y) => { t.p('hx', x, 1); t.p('hy', y, 1); for (const v of ['hvx', 'hvy']) { t.p(v, 0); t.p(v, 0, 1); } };
const bug = (t, kind, x, y, more = {}) => { for (let o = 0; o < 16; o++) t.p('bug', { 0: kind, 2: x, 4: y, 10: 1, 12: 255, ...more }[o] || 0, o); };
if (want && is('tape')) {
  const m = new Aurora(rom); frames(m, 200); m.tape.loadATB(new Uint8Array(fs.readFileSync(path.join(ROOT, 'tapes', 'underglass.atb')))); m.tape.rewind();
  type(m, 'LOAD ""\r'); frames(m, 10); m.tape.play(); let f = 0; while (m.tape.motor === false && f++ < 200) m.runFrame(); for (f = 0; f < 2500 && !screen(m).includes('Ready\u0000'); f++) { m.runFrame(); if (f > 200 && !m.tape.motor) break; }
  frames(m, 30); type(m, 'RUN\r'); let shown = false; for (f = 0; f < 11000 && m.ram[ORG + 20] !== game[20] | m.cpu.pc < ORG; f++) { m.runFrame(); if (f === 6500) { picture(m, 'loading-real'); shown = new Set(m.iris.vram.subarray(0, 4000)).size > 20; } }
  frames(m, 60); ok(shown, 'a loading screen'); ok(m.cpu.im === 2 && Buffer.from(m.ram.subarray(ORG, ORG + 4000)).equals(game.subarray(0, 4000)), 'the tape loads and starts');
}
function screen(m) { let s = ''; for (let i = 0; i < 960; i++) s += String.fromCharCode(m.iris.vram[0x3800 + i * 2]); return s; }
if (want && is('title')) {
  const t = start(), { m, g } = t; ok(frames(m, 100) > 0.05, 'music on the title page'); frames(m, 300); picture(m, 'title'); let late = 0; for (let i = 0; i < 1500; i++) { m.runFrame(); if (g('newframe')) late++; } ok(!late, 'the title page is never late', late);
  t.p('step', 50); frames(m, 70); picture(m, 'title-evening');
  tap(m, 'Escape', 8); frames(m, 30); ok(m.cpu.im === 1, 'ESC: back to BASIC'); type(m, 'MODE 0:PRINT 6*7\r'); frames(m, 60); ok(screen(m).includes('42'), 'BASIC still works');
}
if (want && is('pond')) {      // every line of the pond is a line of the house, wet and a little moved
  const t = enter(3), { m, g } = t; for (let i = 0; i < 5; i++) t.p('plant', 9, i * 16 + 4); frames(m, 40); t.p('safe', 0);
  let bad = 0, moved = new Set(), jumps = 0; const F = m.iris.frame, W = Iris.WIDTH, X0 = (W - 256) >> 1, Y0 = (Iris.HEIGHT - 192) >> 1;
  for (let n = 0; n < 200; n++) {
    free(t); if (n === 100) t.p('rough', 90); const wet = Array.from({ length: 16 }, (_, i) => i < 4 ? m.ram[sym.pal + i] : m.ram[sym.wetpal + i - 4]);
    const tab = Array.from({ length: 64 }, (_, i) => m.ram[sym.pondtab + i] << 24 >> 24); const map = m.iris.vram.slice(0x3800, 0x4000); moved.add(tab[8]); m.runFrame();
    for (let y = 160; y < 192; y++) {          // work it out again from the map
      const hs = tab[(y - 160) * 2], src = (y + tab[(y - 160) * 2 + 1]) & 255; if (Math.abs(src - (151 - 2 * (y - 160))) > 3) jumps++;
      for (let x = 0; x < 60; x += 3) { const xx = x + hs & 255, e = map[(src >> 3) * 64 + (xx >> 3) * 2] | map[1 + (src >> 3) * 64 + (xx >> 3) * 2] << 8; let u = xx & 7, v = src & 7; if (e & 0x200) u = 7 - u; if (e & 0x400) v = 7 - v; const b = m.iris.vram[(e & 511) * 32 + v * 4 + (u >> 1)], c = wet[u & 1 ? b & 15 : b >> 4], q = F[(y + Y0) * W + X0 + x];
        if ((q & 255) !== (c >> 4 & 3) * 85 || (q >> 8 & 255) !== (c >> 2 & 3) * 85 || (q >> 16 & 255) !== (c & 3) * 85) bad++; }
    }
  }
  ok(bad === 0, 'the pond shows the house, dot for dot', bad); ok(moved.size > 3, 'the water moves', [...moved]); ok(!jumps, 'no line is far from its place', jumps);
  const cols = new Set(F); ok(cols.size > 16, 'more than sixteen colours', cols.size); console.log(cols.size + ' colours in one picture');
}
if (want && is('fly')) {
  const t = enter(), { m, g, p } = t; free(t); const y0 = g('hy', 1); ok(y0 === 136 && g('ground') === 1, 'she stands on the stone', y0);
  keys(m, ['ArrowUp']); frames(m, 30); ok(g('hy', 1) < 110, 'up', g('hy', 1)); const w = g('water'); ok(w < 80 && w > 66, 'and it costs water', w); keys(m, []); frames(m, 150); ok(g('hy', 1) === 136, 'and down again', g('hy', 1));
  put(t, 120, 30); frames(m, 100); ok(g('hy', 1) === 13 * 8 - 16, 'she lands on the shelf', g('hy', 1)); keys(m, ['ArrowDown']); frames(m, 24); keys(m, []); ok(g('hy', 1) > 95, 'down: through it');
  p('water', 5); put(t, 116, 130); frames(m, 200); ok(g('water') === 80, 'the pond fills the kettle', g('water')); ok(g('hy', 1) > 130 && g('hy', 1) < 160, 'she floats', g('hy', 1));
  put(t, 100, 90); p('water', 0); keys(m, ['ArrowUp']); frames(m, 60); ok(g('hy', 1) > 100, 'an empty kettle does not lift', g('hy', 1)); keys(m, []);
  put(t, 200, 136); keys(m, ['ArrowRight']); let far = 0; for (let i = 0; i < 90; i++) { frames(m, 1); far = Math.max(far, g('hx', 1)); } ok(far <= 240 && far > 230, 'the glass is hard', far); keys(m, []);
  tap(m, 'KeyP', 6); const s = g('stept'); frames(m, 60); ok(Math.abs(g('stept') - s) < 2, 'P: everything stops', [s, g('stept')]); tap(m, 'KeyP', 6); frames(m, 20); ok(g('stept') !== s, 'P: and goes on'); tap(m, 'KeyM', 6); ok(g('music') === 0, 'M: no music'); tap(m, 'KeyM', 6); ok(g('music') === 1, 'M: music');
}
if (want && is('rules')) {
  const t = enter(), { m, g, p } = t, a = sym.plant; free(t); put(t, 23, 30); p('safe', 0);
  let f = 0; while (m.ram[a + 4] < 8 && f++ < 1500) { free(t); p('water', 80); keys(m, g('hy', 1) > 40 ? ['ArrowUp'] : []); p('hx', 23, 1); m.runFrame(); } keys(m, []); ok(m.ram[a + 4] >= 8, 'water makes it grow', [m.ram[a + 4], f]); ok(score(g) >= 80, 'ten points for every bit', score(g));
  ok([14, 15, 16, 17].some((y) => G(t, y, 2) & 1), 'its leaves can be stood on'); put(t, 14, 90); frames(m, 80); const y = g('hy', 1); ok(y < 130, 'and she does', y);
  const togo = g('togo'); m.ram[a + 4] = 9; frames(m, 80); ok(m.ram[a + 4] === 11 && g('togo') === togo - 1, 'a bud opens by itself', [m.ram[a + 4], g('togo')]); ok(bugsOf(t).some((b) => b.kind === 5), 'and brings a butterfly');
  const b = bugsOf(t).find((q) => q.kind === 5), s0 = score(g); put(t, b.x, b.y); frames(m, 3); ok(score(g) === s0 + 500, 'a butterfly is 500', score(g) - s0);
  p('step', 54); p('stept', 1); frames(m, 4); ok(g('tempo') === 48, 'the evening has its own tune'); p('step', 76); p('stept', 1); const l = g('lives'); frames(m, 4); ok(g('lives') === l - 1 && g('step') === 60, 'dark: a hat less, and a little light', [g('lives'), g('step')]); frames(m, 120); ok(g('dead') === 0 && g('hx', 1) === 72, 'she comes back at the door');
  for (const q of plantsOf(t)) m.ram[q.a + 4] = Math.max(m.ram[q.a + 4], q.h * 2 + 1); p('step', 70); until(m, () => g('room') === 1, 700, 'the next room'); frames(m, 6); ok(g('step') === 0 && g('togo') === 4, 'a new day, four pots', [g('step'), g('togo')]);
  p('score', 0x99); p('score', 0x19, 1); p('score', 0, 2); const h = g('lives'); p('nextlife', 2); frames(m, 5); const q = plantsOf(t)[0]; m.ram[q.a + 4] = q.h * 2 + 1; frames(m, 60); ok(g('lives') === h + 1, 'an extra hat at 20,000', [h, g('lives'), score(g)]);
  p('lives', 1); p('step', 76); p('stept', 1); frames(m, 200); ok(m.cpu.im === 2 && g('lives') === 0, 'the gate is shut'); frames(m, 260); ok(g('togo') === 0 && g('best', 2) + g('best', 1) > 0x10, 'back to the title page, with a best score', [g('togo'), g('best', 1)]);
}
if (want && is('bugs')) {
  const t = enter(), { m, g, p } = t, a = sym.plant; free(t); m.ram[a + 4] = 6; bug(t, 1, 200, 40); frames(m, 1); let f = 0; while (m.ram[a + 4] === 6 && f++ < 900) { p('bugt', 200); put(t, 230, 136); p('safe', 90); m.runFrame(); } ok(m.ram[a + 4] === 5, 'a greenfly eats a plant', [m.ram[a + 4], f]);
  free(t); m.ram[a + 4] = 6; bug(t, 2, 60, 136, { 5: 200, 6: 255 }); f = 0; while (m.ram[a + 4] === 6 && f++ < 900) { p('bugt', 200); put(t, 230, 136); p('safe', 90); m.runFrame(); } ok(m.ram[a + 4] === 5, 'and so does a snail', [m.ram[a + 4], f]);
  for (const [kind, hits, pts] of [[1, 1, 50], [2, 2, 80], [3, 2, 100]]) { free(t); put(t, 180, 136); p('facing', 0); p('water', 80); p('step', 1); p('stept', 60); bug(t, kind, 212, 136, { 10: hits }); const s0 = score(g); keys(m, ['Space']); f = 0; while (bugsOf(t).some((b) => b.kind === kind) && f++ < 100) { p('safe', 90); p('bugt', 200); m.runFrame(); } keys(m, []); ok(score(g) - s0 === pts, `the hose: thing ${kind} is worth ${pts}`, [score(g) - s0, f]); }
  for (const kind of [3, 4]) { free(t); frames(m, 100); put(t, 200, 136); p('safe', 0); bug(t, kind, 200, 130); const l = g('lives'); frames(m, 4); ok(g('lives') === l - 1, `thing ${kind} stings`, [l, g('lives')]); free(t); frames(m, 100); }
  free(t); p('safe', 250); bug(t, 4, 20, 40, { 5: 150 }); let low = 0, high = 255, ys = []; for (f = 0; f < 700 && bugsOf(t).length; f++) { p('safe', 250); p('bugt', 200); m.runFrame(); ys.push(bugsOf(t)[0] ? bugsOf(t)[0].y : 0); } ok(ys.filter((v, i) => i > 2 && ys[i - 1] > v && ys[i - 1] > ys[i - 2] ).length > 3, 'the football bounces'); ok(!bugsOf(t).length, 'and has had enough after a while', f);
}
if (want && is('rooms')) for (let n = 0; n < 8; n++) {
  const t = enter(n), { m, g, p } = t; const P = plantsOf(t); ok(P.length === g('togo'), 'pots in room ' + (n + 1), [P.length, g('togo')]); p('safe', 0); p('step', [0, 12, 24, 36, 44, 50, 57, 66][n]); p('stept', 1); P.forEach((q, i) => { m.ram[q.a + 4] = q.h * 2 + [3, 3, 1, 0, 3, 2, 3, 3][(i + n) % 8]; }); bug(t, 1 + n % 4, 150, 60); frames(m, 30); p('hx', 60 + n * 14, 1); p('hy', 60, 1); frames(m, 8);
  let bad = 0; for (const q of P) for (let y = q.row - q.h; y <= q.row; y++) if (G(t, y, q.col) >> 4 !== q.i + 1) bad++; ok(!bad, 'every plant knows its own stalk, room ' + (n + 1), bad); picture(m, 'room' + (n + 1));
}
if (want && is('prize')) { const t = enter(7), { m, g, p } = t; p('step', 76); p('done', 1); frames(m, 200); picture(m, 'prize'); until(m, () => g('lap') === 1 && g('togo') === 3, 400, 'and then the first room again'); ok(score(g) >= 8000, 'the prize', score(g)); }
module.exports = { start, enter, robot, frames, keys, tap, picture, sym, until, plantsOf, bugsOf, score };
if (require.main === module) { console.log(`${pass} passed, ${fail} failed`); process.exitCode = fail ? 1 : 0; }
