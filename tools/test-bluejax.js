// Tests for Blue Jax: loads the real tape into an Aurora, compares the land
// on the screen with the drawings, puts Jax in all kinds of trouble, and lets
// a robot pilot fly every route.
// Usage: node tools/test-bluejax.js [--picture folder] [--part tape|play1|play2|music|robot1-1|robot1-5 ... robot5-5]
// (the parts can run side by side)
'use strict';
const fs = require('fs');
const path = require('path');
const Aurora = require('../emu/js/aurora.js');
const Iris = require('../emu/js/iris.js');
const Tape = require('../emu/js/tape.js');
const { png } = require('./spaceattack.js');
const { ROUTES, land, verse, chorus, SONGS, patterns } = require('./bluejax.js');

const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'tapes', 'bluejax'), ORG = 0x6c00;
const rom = new Uint8Array(fs.readFileSync(path.join(ROOT, 'rom', 'aurora.rom')));
const game = fs.readFileSync(path.join(DIR, 'game.bin'));
const sym = {};
for (const l of fs.readFileSync(path.join(DIR, 'game.sym'), 'utf8').split('\n')) { const [a, n] = l.split(' '); if (n) sym[n] = parseInt(a, 16); }
let pass = 0, fail = 0;
const ok = (c, name, got) => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (got !== undefined ? ': got ' + JSON.stringify(got) : '')); } };
const partAt = process.argv.indexOf('--part'), part = (n) => partAt < 0 || process.argv[partAt + 1] === n;
const picAt = process.argv.indexOf('--picture');
const picture = (m, name) => { if (picAt > 0) png(path.join(process.argv[picAt + 1], 'bx-' + name + '.png'), Iris.WIDTH * 2, Iris.HEIGHT * 2, (x, y) => { const p = m.iris.frame[(y >> 1) * Iris.WIDTH + (x >> 1)]; return [p & 255, (p >> 8) & 255, (p >> 16) & 255]; }); };
const frames = (m, n) => { for (let i = 0; i < n; i++) m.runFrame(); };
function type(m, text) { for (const c of text) { while (((m.ram[0x4013] + 1) & 15) === m.ram[0x4014]) m.runFrame(); m.ram[0x4003 + m.ram[0x4013]] = c.charCodeAt(0); m.ram[0x4013] = (m.ram[0x4013] + 1) & 15; } }
const until = (m, f, n, name) => { let i = 0; while (!f() && i++ < n) m.runFrame(); ok(f(), name); return i; };

function start(seed = 0, revision = 2) {
  const m = new Aurora(rom, { revision }); frames(m, 200 + seed); type(m, 'HIMEM &6C00\r'); frames(m, 5); m.ram.set(game, ORG); type(m, 'CALL &6C00\r'); frames(m, 60);
  const g = (n, o = 0) => m.ram[sym[n] + o], g2 = (n) => g(n) | g(n, 1) << 8, put = (n, v, o = 0) => { m.ram[sym[n] + o] = v; }, put2 = (n, v) => { put(n, v & 255); put(n, v >> 8, 1); };
  const held = {}, key = (c, d) => { if (!!held[c] !== !!d) { held[c] = !!d; if (d) m.keyboard.press(c); else m.keyboard.release(c); } };
  const press = (c) => { key(c, 1); frames(m, 4); key(c, 0); frames(m, 4); };
  const score = () => +[2, 1, 0].map((i) => g('score', i).toString(16).padStart(2, '0')).join('') * 10;
  // to the runway of a route
  const route = (r) => { press('Space'); frames(m, 10); if (r > 1) { until(m, () => g('listlen') > 0, 50, 'the page of the route'); press('Space'); until(m, () => g('bar'), 60, 'route 1'); put('route', r - 2); put('done', g('need')); put('arrived', 1); until(m, () => !g('bar'), 20, 'the medal'); let i = 0; while (g('bar') === 0 && i++ < 60) press('Space'); } else until(m, () => { if (!g('bar')) press('Space'); return g('bar'); }, 30, 'on the runway'); frames(m, 3); key('Space', 0); };
  const G = { m, g, g2, put, put2, key, press, score, route };
  G.up = () => { press('ArrowUp'); until(m, () => g('mode') === 0, 200, 'off the ground'); };
  G.objects = () => Array.from({ length: 10 }, (_, i) => m.ram.slice(sym.obs + i * 8, sym.obs + i * 8 + 8)).filter((o) => o[0]);
  G.things = () => Array.from({ length: 12 }, (_, i) => { const a = sym.things + i * 10; return { a, k: m.ram[a], p: ((m.ram[a + 1] | m.ram[a + 2] << 8) - g2('pos') - 104) / 2, q: m.ram[a + 3], h: m.ram[a + 4] }; }).filter((t) => t.k);
  return G;
}
// Is every tile of the land in its place? (a painted or splashed one may differ)
function wrongTiles(G) {
  const pos = G.g2('pos'), list = G.g2('list'), n = G.g('listlen'), L = pos >> 3, T = Math.floor((16 - (pos >> 1)) / 8); let bad = 0;
  for (let X = L + 1; X <= L + 31; X++) for (let y = T; y < T + 22; y++) {
    const r = y + (X >> 1), a = 0x3800 + ((y & 31) << 6) + ((X & 31) << 1), t = G.m.iris.vram[a] | (G.m.iris.vram[a + 1] & 1) << 8, c = land.chunks[G.m.ram[list + Math.min(X >> 4, n - 1)]];
    const want = r < 0 || r > 39 ? land.GRASS : c.map[(X & 15) * 40 + r];
    if (t !== want && !land.splats.includes(t) && !c.things.some((h) => (h.cells || []).some((e) => e[0] === (X & 15) && e[1] === r && e[2] === t))) bad++;
  }
  return bad;
}

if (part('tape')) {
  const tape = new Tape(); tape.loadATB(fs.readFileSync(path.join(ROOT, 'tapes', 'bluejax.atb')));
  const m = new Aurora(rom, { tape }); frames(m, 200); tape.play(); type(m, 'LOAD ""\r'); frames(m, 20);
  until(m, () => !tape.motor, 3000, 'the loader loads'); frames(m, 5); type(m, 'RUN\r'); frames(m, 20);
  let f = 0; while (m.cpu.im !== 2 && f++ < 12000) { m.runFrame(); if (f === 9000) picture(m, 'loading'); }
  ok(m.cpu.im === 2, 'the game starts by itself'); ok(game.every((b, i) => m.ram[ORG + i] === b), 'the machine code is the same');
}

for (const revision of [2, 1]) if (part('play' + revision)) {
  const R = ` (rev ${revision})`; let G = start(1, revision), { m, g, g2, put, put2, key, press } = G;
  frames(m, 200); if (revision === 2) picture(m, 'title'); ok(g('playing') === 1, 'a tune on the title page' + R);
  { // Jax flies under the sign: always all four parts, inside the picture, clear of the texts
    let bad = 0; const xs = new Set(); for (let f = 0; f < 600; f++) { m.runFrame(); const a = m.iris.regs[4] << 7 & 0x3f80, v = m.iris.vram, s = []; for (let i = 0; i < 32 && v[a + i * 4] !== 0xd0; i++) s.push([v[a + i * 4 + 1], v[a + i * 4] + 1, v[a + i * 4 + 3] & 128]); if (s.length !== 4 || s.some(([x, y, early]) => early || x > 240 || y < 64 || y > 96)) bad++; else xs.add(s[0][0]); if (f % 70 === 0 && revision === 2) picture(m, 'fly' + f / 70); }
    ok(!bad && xs.size > 60, 'all of Jax stays in the picture' + R, [bad, xs.size]);
  }
  G.route(1); ok(g('mode') === 1 && g2('pos') === 0, 'on the ground' + R); ok(wrongTiles(G) === 0, 'the first picture' + R, wrongTiles(G));
  G.up(); let bad = 0, hs7 = 0; put('safe', 200);
  for (let f = 0; f < 1300; f++) { put('safe', 200); put('spawnT', 99); m.runFrame(); if (f % 7 === 0) bad += wrongTiles(G) > 4 ? 1 : 0; if ((g('hs') & 7) === 7) hs7++; }
  ok(bad === 0, 'the land is where it should be, all the way' + R, bad); ok(revision === 2 ? hs7 > 0 : hs7 === 0, 'the first IRIS never scrolls by 7' + R, hs7);
  // a bomb on a sign
  G = start(2, revision); ({ m, g, g2, put, put2, key, press } = G); G.route(1); G.up();
  let t; until(m, () => { put('spawnT', 99); put('safe', 9); t = G.things().find((x) => x.k === 1 && x.p < 1 && x.p > -4); return !!t; }, 2000, 'a sign comes' + R);
  put('jq', t.q); put('jz', 24); const s0 = G.score(), p0 = g('paint'); put('safe', 99); key('KeyB', 1); frames(m, 3); key('KeyB', 0); ok(g('paint') === p0 - 1, 'one bomb less' + R); frames(m, 30);
  ok(g('done') === 1 && G.score() === s0 + 250, 'the sign is painted' + R, [g('done'), G.score() - s0]); if (revision === 2) picture(m, 'painted');
  // hits, and the end
  for (let i = 1; i <= 3; i++) { put('safe', 0); const o = sym.obs; m.ram.fill(0, o, o + 80); m.ram.set([3, 0, 2, g('jq'), g('jz'), 0, 0, 0], o); frames(m, 3); ok(g('hits') === i, `hit ${i}` + R, g('hits')); }
  put('safe', 0); m.ram.set([6, 0, 2, g('jq'), g('jz'), 0, 0, 0], sym.obs); frames(m, 3); ok(g('mode') === 3, 'four hits: down it goes' + R); frames(m, 20); if (revision === 2) picture(m, 'falling');
  until(m, () => g('mode') === 0, 300, 'another plane' + R); ok(g('lives') === 2 && g('hits') === 0 && g('safe') > 90, 'as good as new' + R, [g('lives'), g('hits')]);
  put('lives', 1); put('safe', 0); put('hits', 3); m.ram.fill(0, sym.obs, sym.obs + 80); m.ram.set([6, 0, 2, g('jq'), g('jz'), 0, 0, 0], sym.obs);
  until(m, () => g('lives') === 0, 300, 'the last plane' + R); until(m, () => !g('bar'), 60, 'game over' + R); frames(m, 30); if (revision === 2) picture(m, 'over'); frames(m, 400); ok(g('playing') === 1 && !g('bar'), 'the title again' + R);
  // a chimney; the gun; the tomatoes
  G = start(3, revision); ({ m, g, g2, put, put2, key, press } = G); G.route(2); G.up();
  until(m, () => { put('spawnT', 99); put('safe', 9); t = G.things().find((x) => x.k === 3 && x.p > 0 && x.p < 4); return !!t; }, 2500, 'a chimney' + R);
  put('jq', t.q); put('safe', 0); put('hits', 0); frames(m, 8); ok(g('hits') === 1, 'into a chimney' + R, g('hits'));
  m.ram.fill(0, sym.obs, sym.obs + 80); m.ram.set([5, 0, 40, g('jq'), g('jz'), 0, 0, 0], sym.obs + 40); const s1 = G.score(); key('Space', 1); frames(m, 25); key('Space', 0); ok(G.score() === s1 + 150, 'a balloon goes pop' + R, G.score() - s1);
  let tom = 0; for (let f = 0; f < 900 && !tom; f++) { put('safe', 99); m.runFrame(); if (G.objects().some((o) => o[0] === 7)) tom = 1; } ok(tom, 'they throw tomatoes' + R);
  // P, and no petrol
  press('KeyP'); const at = g2('pos'); frames(m, 40); ok(g2('pos') === at, 'P: a pause' + R); press('KeyP'); frames(m, 20); ok(g2('pos') > at, 'and on' + R);
  put('fuel', 0); put('safe', 0); put('hits', 0); m.ram.fill(0, sym.things, sym.things + 120); const l0 = g('lives'); until(m, () => g('mode') === 3 || g('mode') === 1, 400, 'no petrol, and down' + R);
  // landing, petrol and a medal
  for (const all of [0, 1]) {
    G = start(4 + all, revision); ({ m, g, g2, put, put2, key, press } = G); G.route(1); G.up(); const f0 = g('listlen') - 4;
    until(m, () => { put('safe', 9); put('spawnT', 99); put('fuel', 90); return (g2('pos') + 96) >> 7 >= f0; }, 5000, 'the last runway' + R);
    put('jq', 60); put('paint', 5); put('done', all ? g('signs') : g('need')); key('ArrowDown', 1); until(m, () => g('mode') === 1, 200, 'landed' + R); key('ArrowDown', 0);
    until(m, () => !g('bar'), 200, 'the route is done' + R); frames(m, 30); if (revision === 2) picture(m, 'medal' + all); const s = G.score(); ok(s === (all ? 2500 : 1000), 'the bonus of the order' + R, s); frames(m, 60);
    let i = 0; while (g('route') === 0 && i++ < 60) press('Space'); ok(g('route') === 1, 'on to route 2' + R);
  }
  // too few signs costs a plane
  G = start(6, revision); ({ m, g, g2, put, put2, key, press } = G); G.route(1); put('started', 1); put('done', 0); put('arrived', 1); frames(m, 20); ok(g('lives') === 2, 'too few signs' + R, g('lives'));
  // back to BASIC
  G = start(7, revision); ({ m, g, key, press } = G); G.route(1); key('Escape', 1); frames(m, 6); key('Escape', 0); frames(m, 60); ok(!g('bar') && m.cpu.im === 2, 'ESC: the title' + R); key('Escape', 1); frames(m, 6); key('Escape', 0); frames(m, 10); ok(m.cpu.im === 1, 'ESC again: BASIC' + R);
}

if (part('music')) {
  ok(verse.length === 128 && chorus.length === 128, 'eight bars and eight bars');
  for (const [n, s] of Object.entries(SONGS)) ok(s.slice(1, -1).every((p) => p < patterns.length) && s[s.length - 1] >= 254, 'song ' + n);
  const G = start(1), { m, g } = G; ok(g('playing') === 1, 'the title tune plays');
  const buf = new Float32Array(441); let on = 0, voices = 0; for (let f = 0; f < 900; f++) { m.runFrame(); m.ay.render(buf, 441, 22050); const v = [8, 9, 10].filter((r) => m.ay.regs[r] > 0).length; if (v) on++; if (v === 3) voices++; }
  ok(on > 850, 'it goes on playing', on); ok(voices > 500, 'with a full band', voices);
}

for (let r = 1; r <= 5; r++) for (const seed of [1, 5]) if (part(`robot${r}-${seed}`)) {
  {
    const G = start(seed), { m, g, g2, key } = G; G.route(r); const R = ROUTES[r - 1]; let bomb = -99, late = 0, bad = 0, f = 0, medal = 0;
    for (; f < 7500 && g('bar'); f++) {
      m.runFrame(); if (g('newframe')) late++; if (!g('bar')) break; const jq = g('jq'), jz = g('jz'), md = g('mode'), pos = g2('pos'); medal = g('done');
      if (f % 40 === 0 && wrongTiles(G) > 6) bad++;
      if (md === 1) { key('KeyB', 0); key('Space', 0); key('ArrowDown', 0); key('ArrowLeft', 0); key('ArrowRight', 0); key('ArrowUp', g('fuel') >= 120 && g('paint') >= 30 && !g('hits') && f % 20 < 5); continue; }
      const th = G.things(), li = (pos + 96) >> 7, n = G.g('listlen'), on = land.chunks[m.ram[g2('list') + Math.min(li, n - 1)]].name.startsWith('LAND') && li > 3 && (li >= n - 4 || g('fuel') < 100); let tq = 60, tz = 28, b = 0;
      const tg = th.filter((t) => t.k < 3 && t.p > 5).sort((x, y) => x.p - y.p)[0]; if (tg) tq = tg.q; if (on) { tq = 60; tz = 0; }
      for (const w of th.filter((t) => t.k === 3 && t.p > -8 && t.p < 40)) if (Math.abs(tq - w.q) < 10) tq = w.q + (jq >= w.q ? 12 : -12);
      for (const o of G.objects()) { const p = o[2] > 127 ? o[2] - 256 : o[2]; if (o[0] > 2 && o[0] < 8 && Math.abs(p) < 28 && Math.abs(o[3] - jq) < 10 && Math.abs(o[4] - jz) < 12 && !on) tz = o[4] > jz ? Math.max(26, jz - 14) : 43; }
      const d = th.find((t) => t.k < 3 && t.p > -2 && Math.abs(t.q - jq) < 7); if (d && md === 0) { let z = jz, k = 0; while (z > d.h && k < 90) { k++; z -= 1 + (k >> 3); } if (Math.abs(d.p - k * g2('speed') / 512) < 3 && f - bomb > 12) { b = 1; bomb = f; } }
      key('KeyB', b); key('Space', !on && f % 24 < 3); key('ArrowLeft', jq > tq + 1); key('ArrowRight', jq < tq - 1); key('ArrowUp', md === 0 && jz < tz - 1); key('ArrowDown', md === 0 && (on || jz > tz + 1));
    }
    if (process.env.LOG) console.log(`route ${r} seed ${seed}: ${f} frames, signs ${medal.toString(16)}/${g('need').toString(16)}, planes ${g('lives')}, score ${G.score()}`);
    if (seed === 1) ok(parseInt(medal.toString(16), 10) >= R.need && g('lives') > 0, `route ${r} can be done`, [medal.toString(16), g('lives')]);   // (the other one may be unlucky)
    ok(late === 0, `route ${r}: every frame in time`, late); ok(bad === 0, `route ${r}: the land is right`, bad); ok(m.cpu.im === 2 && f < 7500, `route ${r}: comes to an end`, f);
  }
}
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
