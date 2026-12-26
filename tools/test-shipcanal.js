// Tests for Ship Canal: loads the real tape into an Aurora, listens to the
// concertina, tries bridges, barrels, anglers, coal and the lock, looks at
// every line of the screen, and lets a robot captain take her to Manchester.
// Usage: node tools/test-shipcanal.js [--picture folder] [--part tape|play1|play2|music|robot1 ... robot4|harbour|nell1 ... nell4]
// (the parts can run side by side)
'use strict';
const fs = require('fs');
const path = require('path');
const Aurora = require('../emu/js/aurora.js');
const Iris = require('../emu/js/iris.js');
const Tape = require('../emu/js/tape.js');
const { png } = require('./spaceattack.js');
const { SONGS, patterns, AT, TILE, T_WORLD, T_SPR, reaches } = require('./shipcanal.js');

const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'tapes', 'shipcanal');
const rom = new Uint8Array(fs.readFileSync(path.join(ROOT, 'rom', 'aurora.rom'))), game = fs.readFileSync(path.join(DIR, 'game.bin'));
const sym = {}; for (const l of fs.readFileSync(path.join(DIR, 'game.sym'), 'utf8').split('\n')) { const [a, n] = l.split(' '); if (n) sym[n] = parseInt(a, 16); }
let pass = 0, fail = 0;
const ok = (c, name, got) => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (got !== undefined ? ': got ' + JSON.stringify(got) : '')); } };
const partAt = process.argv.indexOf('--part'), part = (n) => partAt < 0 || process.argv[partAt + 1] === n;
const picAt = process.argv.indexOf('--picture');
const picture = (m, name) => { if (picAt > 0) png(path.join(process.argv[picAt + 1], 'sc-' + name + '.png'), Iris.WIDTH * 2, Iris.HEIGHT * 2, (x, y) => { const p = m.iris.frame[(y >> 1) * Iris.WIDTH + (x >> 1)]; return [p & 255, (p >> 8) & 255, (p >> 16) & 255]; }); };
let heard = null; const buf = new Float32Array(441);
function listen(m) { m.ay.render(buf, buf.length, 22050); if (!heard) return; const r = m.ay.regs; heard.push([0, 1, 2].map((c) => ({ per: r[c * 2] | r[c * 2 + 1] << 8, vol: r[8 + c], tone: !(r[7] >> c & 1), noise: !(r[7] >> (c + 3) & 1) }))); }
const frames = (m, n) => { for (let i = 0; i < n; i++) { m.runFrame(); listen(m); } };
function type(m, text) { for (const c of text) { while (((m.ram[0x4013] + 1) & 15) === m.ram[0x4014]) m.runFrame(); m.ram[0x4003 + m.ram[0x4013]] = c.charCodeAt(0); m.ram[0x4013] = (m.ram[0x4013] + 1) & 15; } }
const text = (m) => { let s = ''; for (let i = 0; i < 960; i++) s += String.fromCharCode(m.iris.vram[0x3800 + i * 2]); return s; };
function until(m, cond, max, what) { let f = 0; while (!cond()) { m.runFrame(); listen(m); if (++f > max) { ok(false, what); return -1; } } return f; }

function start(revision = 2, seed = 0) {
  const m = new Aurora(rom, { revision }); frames(m, 200 + seed); type(m, 'HIMEM &5400\r'); frames(m, 10); m.ram.set(game, 0x5400); type(m, 'CALL &5400\r'); frames(m, 60);
  const v = (n, x, o = 0) => { if (x !== undefined) m.ram[sym[n] + o] = x; return m.ram[sym[n] + o]; };
  const G = { m, v, held: {} };
  G.w = (n, x) => { if (x !== undefined) { v(n, x & 255); v(n, x >> 8 & 255, 1); } return v(n) | v(n, undefined, 1) << 8; };
  G.speed = () => (G.w('speed') << 16) >> 16;
  G.press = (k, n = 4) => { m.keyboard.press(k); frames(m, n); m.keyboard.release(k); frames(m, 2); };
  G.score = () => +[2, 1, 0].map((i) => v('score', undefined, i).toString(16).padStart(2, '0')).join('') * 10;
  G.sailing = () => v('split') === 1 && !v('done') && v('hull') > 0 && v('time') > 0;
  G.reach = () => reaches[v('reachno')];
  G.start = (n = 0, voyage = 0) => { G.press('Space'); frames(m, 30); v('reachno', n); v('voyage', voyage); G.press('Space'); until(m, G.sailing, 200, 'the reach starts'); frames(m, 3); };
  G.gear = (n) => { for (let i = 0; i < 6 && v('gear') !== n; i++) G.press(v('gear') < n ? 'ArrowRight' : 'ArrowLeft', 2); };
  G.quiet = () => { v('flon', 0); G.w('flptr', sym.V); v('V', 255); };       // nothing floats (V + 0 is only used on the way out)
  // put her somewhere, standing still, and draw the land there
  G.at = (x) => { v('time', 90); v('gear', 1); G.w('speed', 0); G.w('sx', x); v('camcol', 200); frames(m, 2); const c = v('camcol'); v('rqcol', c + 1); v('rqn', 32); frames(m, 14); };
  G.sprites = () => { const o = []; for (let i = 0; i < 32; i++) { const a = 0x3f80 + i * 4, y = m.iris.vram[a]; if (y === 0xd0) break; o.push({ y: y + 1, x: m.iris.vram[a + 1], pic: ((m.iris.vram[a + 2] | (m.iris.vram[a + 3] & 1) << 8) - T_SPR) / 4 }); } return o; };
  G.tile = (c, r) => { const a = 0x3800 + (r + 2) * 64 + (c & 31) * 2; return (m.iris.vram[a] | (m.iris.vram[a + 1] & 1) << 8) - T_WORLD; };
  return G;
}
// What must be true of every picture while she sails.
function look(G, bad, f) {
  const { m, v } = G, t = G.sprites(), on = new Uint8Array(300), note = (k, x) => { (bad[k] = bad[k] || []).push(f + ':' + x); };
  for (const s of t) { if (s.pic % 1 || s.pic < 0 || s.pic >= 26) note('not a picture', s.pic); for (let y = s.y; y < s.y + 16; y++) on[y]++; if (s.y < 16 || s.y > 144) note('a sprite off the land', s.x + ',' + s.y); }
  if (Math.max(...on) > 4) note('more than four on a line', Math.max(...on));
  if (t.length < 6 || t[1].x !== t[0].x + 16 || t[2].x !== t[0].x + 32 || t[3].y !== t[0].y + 16) note('the ship is in pieces', JSON.stringify(t.slice(0, 6)));
  // the land on the screen is the land of the reach (what never changes: its bed and the sky row)
  if (f % 7 === 0) { const r = G.reach(), c0 = v('camcol'); for (let c = c0 + 1; c < Math.min(r.W, c0 + 32); c++) { if (c === v('pend')) continue; for (const y of [0, 1, 17]) if (G.tile(c, y) !== r.m[c][y]) { note('wrong land', c + ',' + y); break; } } }
  return t;
}
const fails = (bad, name) => { for (const [k, v] of Object.entries(bad)) ok(false, name + ': ' + k, [v.length, ...v.slice(0, 3)]); if (!Object.keys(bad).length) ok(true, name); };

// ---- 1. the tape ----
if (part('tape')) {
  const tape = new Tape(); tape.loadATB(fs.readFileSync(path.join(ROOT, 'tapes', 'shipcanal.atb')));
  const m = new Aurora(rom, { tape }); frames(m, 200); tape.play(); type(m, 'LOAD ""\r'); frames(m, 20);
  until(m, () => !tape.motor, 3000, 'the loader loads'); frames(m, 5); type(m, 'RUN\r'); frames(m, 20); until(m, () => m.cpu.im === 2, 16000, 'the game loads'); picture(m, 'loaded'); frames(m, 100);
  ok(Buffer.from(m.ram.slice(0x5400, 0x5400 + game.length)).equals(game), 'the game is on the tape byte for byte'); picture(m, 'title');
  m.keyboard.press('Escape'); frames(m, 10); m.keyboard.release('Escape'); frames(m, 40); ok(m.cpu.im === 1 && text(m).includes('Ready'), 'ESC goes back to BASIC'); type(m, 'PRINT 6*7\r'); frames(m, 20); ok(text(m).includes('42'), 'and BASIC still works');
}

// ---- 2. everything that can happen ----
for (const revision of [2, 1]) if (part('play' + revision)) {
  let bad = {}, G = start(revision), { m, v } = G;
  for (let f = 0; f < 300; f++) { frames(m, 1); const on = new Uint8Array(300); for (const s of G.sprites()) { for (let y = s.y; y < s.y + 16; y++) on[y]++; if (s.pic % 1 || s.pic < 0 || s.pic >= 26 || s.y < 80 || s.y > 168) (bad['stray sprite'] = bad['stray sprite'] || []).push(f + JSON.stringify(s)); } if (Math.max(...on) > 4) (bad.crowded = bad.crowded || []).push(f); }
  fails(bad, 'the title page');
  G.start(); G.quiet(); if (revision === 2) picture(m, 'start'); ok(v('hull') === 5 && v('gear') === 1 && G.w('sx') === 48 && v('ls') === 0, 'a new voyage', [v('hull'), v('gear'), G.w('sx'), v('ls')]);
  // the telegraph and the engine
  for (const [g, want] of [[2, 96], [3, 192], [4, 320]]) { G.at(48); G.gear(g); const f = until(m, () => G.speed() === want, 200, 'speed ' + g); ok(f < 130, `telegraph ${g}: gets there`, f); }
  { const x = G.w('sx'); G.gear(1); const f = until(m, () => G.speed() === 0, 250, 'she stops'); ok(f > 120, 'she takes her time to stop', [f, G.w('sx') - x]); G.gear(4); until(m, () => G.speed() === 320, 200, 'full'); G.gear(0); const f2 = until(m, () => G.speed() <= 0, 200, 'astern'); ok(f2 < f * 0.7, 'astern brakes harder', [f, f2]); }
  bad = {}; G.at(300); G.gear(0); for (let f = 0; f < 200; f++) { frames(m, 1); look(G, bad, f); } ok(G.w('sx') < 260, 'astern she goes back', G.w('sx')); fails(bad, 'going back');
  // the bridge: shut, and into it slowly and at full speed
  const B = G.reach().spec.bridge[0], bx = B * 8 - 47;
  G.at(bx - 60); G.gear(4); let h = v('hull'); until(m, () => v('gear') === 1, 300, 'she hits the bridge'); ok(v('hull') === h - 1 && G.w('sx') + 47 < B * 8 + 5, 'a shut bridge breaks something', [v('hull'), G.w('sx') + 47 - B * 8]);
  G.at(bx - 6); G.gear(2); h = v('hull'); frames(m, 60); G.at(bx - 1); v('speed', 40); v('gear', 1); frames(m, 30); ok(v('hull') >= h - 1, 'a gentle touch does no harm', [h, v('hull')]); v('hull', 5);
  G.at(bx - 120); ok(G.tile(B + 1, 9) !== G.reach().m[B + 1][9], 'the bridge is there'); G.press('Space'); ok(v('bridge', undefined, 1) === 1, 'he hears the whistle', v('bridge', undefined, 1)); if (revision === 2) { frames(m, 10); picture(m, 'bridge'); }
  until(m, () => v('bridge', undefined, 1) === 3, 200, 'it opens'); frames(m, 10); if (revision === 2) picture(m, 'open'); h = v('hull'); G.gear(4); bad = {}; for (let f = 0; f < 420; f++) { frames(m, 1); look(G, bad, f); } ok(v('hull') === h && G.w('sx') > B * 8 + 30, 'and she goes through', [v('hull'), G.w('sx') - B * 8]); fails(bad, 'through the bridge'); until(m, () => v('bridge', undefined, 1) === 0, 200, 'it shuts behind her');
  // what floats, all four kinds: hit, and dealt with
  for (const [k, name] of ['barrel', 'crate', 'swan', 'rower'].entries()) {
    const put = (d) => { v('fltype', k); v('fly', 0); G.w('flx', G.w('sx') + 46 + d); v('flon', 1); };
    G.at(560); v('hull', 5); put(40); until(m, () => v('flon') === 3, 400, name + ' hits her'); ok(v('hull') === 4, name + ': does damage', v('hull')); frames(m, 30); ok(v('flon') === 0, name + ': and is gone');
    v('hull', 5); put(k < 2 ? 14 : 100); const s0 = G.score(); frames(m, 2); G.press(k < 2 ? 'ArrowDown' : 'Space'); if (k < 2) ok(v('flon') === 3, name + ': hooked', v('flon')); else ok(v('flon') === 2, name + ': gets out of the way', v('flon')); ok(G.score() - s0 === [100, 200, 50, 100][k], name + ': points', G.score() - s0);
    bad = {}; for (let f = 0; f < 260; f++) { frames(m, 1); look(G, bad, f); } ok(v('hull') === 5, name + ': no damage', v('hull')); fails(bad, name);
    if (k < 2) { put(90); frames(m, 2); G.press('ArrowDown'); ok(v('flon') === 1, name + ': too far for the hook'); v('flon', 0); }
  }
  // somebody fishing
  const an = G.reach().spec.angler[0]; for (const [g, sp, want] of [[4, 320, 1], [3, 192, 2]]) { v('angler', 0, 1); G.at(an * 8 - 90); v('gear', g); G.w('speed', sp); until(m, () => v('angler', undefined, 1), 300, 'past the angler'); ok(v('angler', undefined, 1) === want, g === 4 ? 'full speed: wet' : 'half speed: dry', v('angler', undefined, 1)); frames(m, 6); if (g === 4 && revision === 2) picture(m, 'wet'); }
  // coal
  const C = G.reach().spec.coal[0]; G.at(C * 8 + 24 - 35); v('coal', 10); frames(m, 100); ok(v('coal') > 30 && v('coaling') === 1, 'coal comes down', v('coal')); if (revision === 2) picture(m, 'coal'); until(m, () => v('coal') === 64, 300, 'full of coal'); frames(m, 5); ok(v('coaling') === 0, 'and then it stops'); G.at(C * 8 - 40); v('coal', 10); frames(m, 60); ok(v('coal') === 10, 'not next to it', v('coal'));
  v('coal', 0); G.at(560); G.gear(4); frames(m, 200); ok(G.speed() === 96, 'without coal: dead slow', G.speed()); v('coal', 60);
  // the lock
  const L = G.reach().lock; G.at(L * 8 - 60); v('time', 200); G.gear(4); h = v('hull'); until(m, () => v('hull') < h, 400, 'into the top gate'); ok(G.w('sx') + 47 < (L + 13) * 8, 'the gate holds', G.w('sx') + 47 - (L + 13) * 8);
  until(m, () => v('ls') === 2, 200, 'made fast'); G.press('ArrowRight'); ok(v('gear') === 1, 'no engine in the lock'); if (revision === 2) picture(m, 'lock'); const wet = () => { let n = 0; for (let r = 10; r < 17; r++) if (G.tile(L + 5, r) === TILE.DEEP) n++; return n; }; const w0 = wet();
  frames(m, 100); ok(v('level') === 0, 'no paddles, no water'); G.press('ArrowUp'); G.press('ArrowUp'); G.press('ArrowUp'); G.press('ArrowUp'); ok(v('paddles') === 3, 'three turns at most'); h = v('hull'); until(m, () => v('hull') < h, 300, 'a rope snaps'); ok(v('paddles') === 0, 'and the paddles drop'); v('hull', 5);
  G.press('ArrowUp'); G.press('ArrowUp'); bad = {}; let y0 = G.sprites()[0].y, jump = 0, f = 0; for (; v('ls') === 2 && f < 900; f++) { if (v('rope') > 50 && v('paddles') > 1) G.press('ArrowDown'); if (v('rope') < 10 && v('paddles') < 2) G.press('ArrowUp'); frames(m, 1); const t = look(G, bad, f); jump = Math.max(jump, Math.abs(t[0].y - y0)); y0 = t[0].y; if (f === 120 && revision === 2) picture(m, 'filling'); }
  ok(v('ls') === 3 && v('hull') === 5, 'the lock fills without breaking a rope', [v('ls'), v('hull'), f]); ok(jump <= 3, 'she rises smoothly', jump); ok(wet() > w0 + 2, 'and so does the water', [w0, wet()]); fails(bad, 'in the lock');
  until(m, () => v('ls') === 4, 100, 'the top gate opens'); frames(m, 10); if (revision === 2) picture(m, 'full'); G.gear(4); bad = {}; f = 0; while (!v('done') && f++ < 700) { frames(m, 1); if (!v('done')) look(G, bad, f); } ok(v('done') === 1 && v('hull') === 5, 'and out at the top', [v('done'), v('hull')]); fails(bad, 'out of the lock');
  const s1 = G.score(), left = v('time'); frames(m, 60); if (revision === 2) picture(m, 'through'); until(m, () => v('time') === 0, 400, 'the time is counted'); frames(m, 5); ok(G.score() >= s1 + left * 10, 'time is worth points', [s1, left, G.score()]); G.press('Space'); until(m, () => v('nhearts') === 3 && !v('hdone'), 400, 'the harbour'); frames(m, 5); m.keyboard.press('ArrowLeft'); until(m, () => v('hdone') === 1, 100, 'back on board'); m.keyboard.release('ArrowLeft'); frames(m, 260); ok(v('reachno') === 1, 'on to Latchford', v('reachno'));
  // the borders and the split do not move: the same frame twice is the same picture
  G = start(revision); ({ m, v } = G); G.start(1); G.quiet(); G.gear(3); const edge = () => { const o = []; for (let y = 0; y < Iris.HEIGHT; y++) for (const x of [2, Iris.WIDTH - 3]) o.push(m.iris.frame[y * Iris.WIDTH + x] & 0xffffff); return o; }; const e0 = edge(); let moved = 0; for (let f = 0; f < 300; f++) { frames(m, 1); const e = edge(); if (e.some((c, i) => c !== e0[i])) moved++; } ok(moved === 0, 'the borders are quiet', moved);
  { const sky = () => { const o = []; for (let y = 0; y < Iris.HEIGHT; y++) o.push(m.iris.frame[y * Iris.WIDTH + (Iris.WIDTH >> 1)] & 0xffffff); return o; }; void sky; }
  // pause, sinking, and the tide
  G.press('KeyP'); const x0 = G.w('sx'); frames(m, 50); ok(G.w('sx') === x0, 'P stops everything'); G.press('KeyP'); frames(m, 30); ok(G.w('sx') !== x0, 'and lets it go on');
  v('time', 1); frames(m, 80); if (revision === 2) picture(m, 'late'); ok(v('time') === 0, 'the tide does not wait'); until(m, () => v('split') === 0, 400, 'back to the title');
  G = start(revision); ({ m, v } = G); G.start(); G.quiet(); frames(m, 30); v('hull', 0); frames(m, 110); if (revision === 2) picture(m, 'sinking'); frames(m, 120); if (revision === 2) picture(m, 'sunk'); until(m, () => v('split') === 0, 500, 'back to the title after sinking');
}

// ---- 3. the concertina ----
if (part('music')) {
  { const bars = (P, S, k) => S.TITLE.slice(1, -1).map((i) => k + ':' + P[i].slice(k * 32, k * 32 + 32).join()); const mine = [0, 1, 2, 3].flatMap((k) => bars(patterns, SONGS, k));
    for (const g of ['hopit', 'chipshop']) { const H = require(`./${g}.js`), theirs = new Set([0, 1, 2, 3].flatMap((k) => bars(H.patterns, H.SONGS, k))); ok(!mine.some((b) => theirs.has(b)), 'not the music of ' + g); } }
  ok(new Set(Object.keys(SONGS).filter((k) => /REACH/.test(k)).map((k) => SONGS[k].join())).size === 5, 'five reaches, five versions');
  for (let r = 0; r < 5; r++) { const G = start(); G.start(r); G.quiet(); heard = []; frames(G.m, 700); const h = heard; heard = null; let full = 0, silent = 0, drums = 0, max = 0; for (const f of h) { const n = f.filter((c) => c.vol && (c.tone || c.noise)).length; if (n === 3) full++; if (!n) silent++; if (f.some((c) => c.vol && c.noise)) drums++; max = Math.max(max, ...f.map((c) => c.vol)); }
    ok(full > 400, `reach ${r}: three voices most of the time`, full); ok(silent < 10, `reach ${r}: hardly a silence`, silent); ok(drums > 40, `reach ${r}: drums`, drums); ok(max <= 15, 'volumes', max);
    const steps = []; let last = G.v('step'); for (let f = 0; f < 200; f++) { frames(G.m, 1); if (G.v('step') !== last) { last = G.v('step'); steps.push(last); } } ok(Math.max(...steps) === 31 && steps.length > 25, `reach ${r}: four bars of eight`, [Math.max(...steps), steps.length]); }
}

// ---- 4. Nell in the harbour ----
const N = require('./shipcanal-harbour.js');
function ashore(revision = 2, seed = 0) {
  const G = start(revision, seed), { m, v } = G; G.start(0); frames(m, 5); v('done', 1); frames(m, 60); v('time', 1);
  until(m, () => v('nhearts') === 3 && v('tide') === 186, 900, 'Nell goes ashore'); frames(m, 2);
  G.nell = (x, s, o = {}) => { v('nx', x); v('ny', N.FL[s] * 8 - 16); v('nclimb', 0); v('nfall', 0); v('nstun', 0); G.w('nvy', 0); v('nsafe', o.safe === undefined ? 250 : o.safe); };
  G.cell = (c, row) => { const a = 0x3800 + row * 64 + c * 2; return (m.iris.vram[a] | (m.iris.vram[a + 1] & 1) << 8) - T_WORLD - 40; };
  G.nobody = () => { for (let i = 0; i < 6; i++) v('hfolk', 0, i * 8); };
  G.look = (bad, f) => { const note = (k, x) => { (bad[k] = bad[k] || []).push(f + ':' + x); }, t = G.sprites(), on = new Uint8Array(300);
    for (const q of t) { if (q.pic % 1 || q.pic < 0 || q.pic >= N.PICS.length) note('not a picture', q.pic); for (let y = q.y; y < q.y + 16; y++) on[y]++; } if (Math.max(...on) > 4) note('more than four on a line', Math.max(...on));
    // what the screen shows is the building, down to the water
    if (f % 11 === 0) { const top = v('tide') >> 3; for (let row = 1; row < Math.min(22, top); row++) for (let c = 0; c < 32; c++) { const got = G.cell(c, row), want = m.ram[0xfa80 + (row - 1) * 32 + c]; if (got !== want && !([0, 1, 2].some(() => 0)) && !G.thing(c, row)) note('wrong wall', c + ',' + row + ':' + got); } } };
  G.thing = (c, row) => { for (let i = 0; i < 12; i++) if (v('hitems', undefined, i * 3) && c - v('hitems', undefined, i * 3 + 1) >> 1 === 0 && row - v('hitems', undefined, i * 3 + 2) >> 1 === 0) return 1; return 0; };
  return G;
}
if (part('harbour')) for (const revision of [2, 1]) {
  let G = ashore(revision), { m, v } = G, bad = {}; if (revision === 2) picture(m, 'harbour');
  const hold = (k, n) => { m.keyboard.press(k); frames(m, n); m.keyboard.release(k); };
  G.nobody(); const x0 = v('nx'); hold('ArrowRight', 20); frames(m, 2); ok(Math.abs(v('nx') - x0 - 30) < 5, 'three pixels in two frames', v('nx') - x0);
  // jumping: as high as the ceiling lets her, and over the shaft
  v('lifty', 168); v('liftT', 250); G.nell(90, 2); m.keyboard.press('ArrowRight'); frames(m, 8); m.keyboard.press('Space'); let top = 255; for (let f = 0; f < 26; f++) { frames(m, 1); top = Math.min(top, v('ny')); } m.keyboard.release('Space'); m.keyboard.release('ArrowRight'); frames(m, 3); ok(v('ny') === 88 && v('nx') > 120, 'she jumps over the shaft', [v('nx'), v('ny')]); ok(top <= 82 && top >= 79, 'and not through the ceiling', top);
  // falling: one storey is nothing, the whole shaft is not
  G.nell(120, 0, { safe: 0 }); v('palx', 80); v('palT', 200); frames(m, 60); ok(v('nhearts') === 3 && v('ny') > 24, 'one storey down', [v('nhearts'), v('ny')]);
  G.nell(112, 1, { safe: 0 }); v('lifty', 168); v('liftT', 250); frames(m, 90); ok(v('nhearts') === 2 && v('ny') === 88, 'three storeys down hurts', [v('nhearts'), v('ny')]);
  // every ladder, up and down
  for (const [c, s] of N.LADDERS) { v('tide', 176); G.nell(c * 8 + 2, s + 1); frames(m, 3); hold('ArrowUp', 45); frames(m, 3); ok(v('ny') === N.FL[s] * 8 - 16, 'up the ladder at ' + c + ',' + s, v('ny')); v('nsafe', 250); hold('ArrowDown', 45); frames(m, 3); ok(v('ny') === N.FL[s + 1] * 8 - 16, 'and down', v('ny')); }
  // the lift takes her from the bottom to the second storey, the pallet over the hole
  G.nell(112, 4); v('lifty', 168); v('liftd', 1); v('liftT', 2); v('non', 0); frames(m, 1); for (let f = 0; f < 330; f++) { frames(m, 1); v('nsafe', 100); if (v('ny') !== v('lifty') - 16) { ok(false, 'the lift loses her', [f, v('ny'), v('lifty')]); break; } if (v('ny') === 56) break; } ok(v('ny') === 56, 'the lift goes up to the second storey', v('ny'));
  G.nell(144, 0); v('palx', 144); v('pald', 255); v('palT', 3); let lost = 0; for (let f = 0; f < 72; f++) { frames(m, 1); v('nsafe', 100); if (v('ny') !== 24) lost++; } ok(!lost && Math.abs(v('nx') - 80) < 3, 'the pallet takes her across', [lost, v('nx')]);
  // a key of another sign does not open a door, the right one does, and is gone
  G.nell(172, 3); v('nkey', 2); hold('ArrowRight', 30); ok(v('nx') < 184 && v('nkey') === 2, 'a shut door', [v('nx'), v('nkey')]); v('nkey', 1); v('nsafe', 250); hold('ArrowRight', 30); ok(v('nx') > 190 && v('nkey') === 0, 'the right key', [v('nx'), v('nkey')]);
  // she has one hand: a second key takes the place of the first
  G.nell(76, 1); v('nkey', 1); frames(m, 4); ok(v('nkey') === 4 && v('hitems', undefined, 9) === 1, 'keys change places', [v('nkey'), v('hitems', undefined, 9)]); frames(m, 30); ok(v('nkey') === 4, 'and stay changed', v('nkey')); G.nell(50, 1); frames(m, 5); G.nell(76, 1); frames(m, 5); ok(v('nkey') === 1, 'until she comes back', v('nkey'));
  // what the chests are worth
  v('coal', 20); G.nell(160, 4); frames(m, 4); ok(v('coal') === 36, 'coal', v('coal')); v('hull', 3); v('hitems', 6, 21); G.nell(208, 3); frames(m, 4); ok(v('hull') === 4, 'planks', v('hull')); v('extra', 0); G.nell(32, 4); frames(m, 4); ok(v('extra') === 5, 'time', v('extra')); if (revision === 2) picture(m, 'harbour2');
  // who can hurt her
  for (const [i, name] of ['rat', , , , 'watchman', 'cat'].entries()) if (name) { v('nhearts', 3); const at = i * 8; v('hfolk', i < 4 ? 1 : i - 2, at); v('hfolk', 80, at + 1); v('hfolk', 88, at + 2); v('hfolk', 1, at + 3); v('hfolk', 40, at + 4); v('hfolk', 100, at + 5); v('hfolk', 0, at + 6); G.nell(82, 2, { safe: 0 }); frames(m, 3); if (name === 'cat') ok(v('nstun') > 30 && v('nhearts') === 3, 'the cat bowls her over', [v('nstun'), v('nhearts')]); else ok(v('nhearts') === 2 && v('nx') === 36, 'the ' + name + ' costs a heart', [v('nhearts'), v('nx')]); G.nobody(); }
  v('hfolk', 2, 32); v('hfolk', 80, 33); v('hfolk', 88, 34); v('hfolk', 200, 38); v('nhearts', 3); G.nell(82, 2, { safe: 0 }); frames(m, 20); ok(v('nhearts') === 3, 'asleep he sees nothing', v('nhearts')); G.nobody();
  // the tide
  G.nell(36, 2); v('tideT', 1); for (let i = 0; i < 50; i++) { v('tideT', 1); v('nsafe', 200); frames(m, 3); } if (revision === 2) picture(m, 'tide'); ok(v('tide') < 140 && G.look(bad, 0) === undefined, 'the water comes up', v('tide')); G.nell(60, 4, { safe: 0 }); v('nhearts', 3); frames(m, 2); ok(v('nhearts') === 2, 'she cannot swim'); fails(bad, 'the building');
  v('nhearts', 1); v('nsafe', 0); G.nell(60, 4, { safe: 0 }); frames(m, 4); ok(v('hdone') === 1, 'no more hearts: back on board'); if (revision === 2) { frames(m, 40); picture(m, 'aboard'); }
  v('extra', 10); until(m, () => G.sailing() && v('reachno') === 1, 900, 'and on to Latchford'); frames(m, 5); ok(v('time') > 85, 'with the time she found', v('time')); fails(bad = {}, 'harbour'); const b2 = {}; for (let f = 0; f < 60; f++) { frames(m, 1); look(G, b2, f); } fails(b2, 'the land is back');
  G = ashore(revision); ({ m, v } = G); hold('ArrowLeft', 40); frames(m, 5); ok(v('hdone') === 1, 'she can go back whenever she likes');
}

// a robot does the whole warehouse, with its own head: where to, and is anybody in the way
for (let r = 1; r <= 4; r++) if (part('nell' + r)) {
  const G = ashore(r & 1 ? 2 : 1, r * 23), { m, v } = G, name = 'nell ' + r, bad = {}, held = new Set(), FY = N.FL.map((f) => f * 8 - 16), t0 = v('tide'); let f = 0, step = 0, stuck = 0, hearts = 3, late = 0;
  const set = (...k) => { for (const h of [...held]) if (!k.includes(h)) { m.keyboard.release(h); held.delete(h); } for (const h of k) if (!held.has(h)) { m.keyboard.press(h); held.add(h); } };
  const ladder = (c, s) => { const i = N.LADDERS.find(([a, b]) => a === c && b === s); return i; }; void ladder;
  // [walk to x on this storey], [up or down a ladder], [the lift to a storey], [the pallet to the other side]
  const plan = [['x', 166], ['dn', 20], ['x', 151], ['x', 32], ['x', 166], ['up', 20], ['x', 208], ['x', 166], ['dn', 20], ['x', 48], ['dn', 6], ['x', 80], ['x', 32], ['x', 48], ['up', 6], ['x', 200], ['x', 224], ['dn', 28], ['x', 192], ['x', 160], ['x', 192], ['x', 224], ['up', 28], ['x', 160], ['up', 20], ['x', 122], ['lift', 1], ['x', 94], ['x', 40], ['x', 94], ['lift', 1], ['x', 200], ['up', 25], ['x', 152], ['pal', -1], ['x', 36]];
  const say = [];
  // where she ought to be; after a fall or a bite she finds her way back there
  const home = { 2: [], 3: [['x', 166], ['dn', 20]], 4: [['x', 166], ['dn', 20], ['x', 48], ['dn', 6]], 5: [['x', 166], ['dn', 20], ['x', 224], ['dn', 28]], 1: [['x', 166], ['dn', 20], ['x', 122], ['lift', 1]], 0: [['x', 166], ['dn', 20], ['x', 122], ['lift', 1], ['x', 200], ['up', 25]] };
  const route = []; { let e = 2; for (const q of plan) { q.at = e; if (q[0] === 'dn') e = q[1] === 28 ? 5 : e + 1; else if (q[0] === 'up') e = q[1] === 28 ? 3 : q[1] === 20 ? 2 : q[1] === 6 ? 3 : 0; else if (q[0] === 'lift') e = 1; } void route; }
  const detour = (list, at) => { set(); stuck = 0; const goal = plan[step]; while (plan[step].extra) step++; const g = plan[step]; plan.splice(step, 0, ...list.map((q) => Object.assign(q.slice(), { extra: 1, at: null }))); void goal; void g; void at; };
  const back = () => { while (plan[step] && plan[step].extra) step++; detour(home[plan[step].at]); };
  let lx = '', lf = '', press = 0, way = 1; for (; f < 9000 && !v('hdone') && step < plan.length; f++) {
    frames(m, 1); if (v('newframe')) late++; G.look(bad, f); if (f < r * 31) continue; if (f % 900 === 0) picture(m, name.replace(' ', '') + '-' + f);
    if (v('nhearts') < hearts) { hearts = v('nhearts'); if (G.tr) console.log(G.tr.filter((_, i) => i % 3 === 0).join(' | ')); say.push(`hurt at x ${lx}, folk ${lf}, step ${step} (${plan[step]}), tide ${v('tide')}`); if (hearts === 0) break; back(2); continue; }
    const x = v('nx'), y = v('ny'), s = FY.indexOf(y), [what, a] = plan[step]; lx = x + ',' + y; if (process.env.TRACE) { G.tr = (G.tr || []).slice(-70); G.tr.push([x, y, v('hfolk', undefined, 17), v('hfolk', undefined, 19) === 1 ? '>' : '<', v('lifty'), [...held].map((q) => q[5] || q).join('')].join(' ')); } lf = [0, 1, 2, 3, 4, 5].map((i) => v('hfolk', undefined, i * 8 + 1) + ':' + v('hfolk', undefined, i * 8 + 2)).join(' '); if (press) press--; if (v('nstun')) { set(); continue; }
    if (s >= 0 && !v('nclimb') && plan[step].at !== null && plan[step][0] === 'x') { const e = Math.min(4, plan[step].at); if (s > e) { if (G.tr) console.log('fell', step, G.tr.join(' | '));  if (s === 4 && e === 3) { detour([['x', 48], ['up', 6]]); continue; } if (s === 2 && e === 1) { detour(home[1]); continue; } if (s === 1 && e === 0) { detour([['x', 200], ['up', 25]]); continue; } if (s === 3 && e < 2) { detour([['x', 122], ['lift', 1]]); continue; } if (s === 3 && e === 2) { detour([['x', 166], ['up', 20]]); continue; } if (s === 4 && e < 3) { detour([['x', 48], ['up', 6], ...(e === 2 ? [['x', 166], ['up', 20]] : [['x', 94], ['lift', 3], ['x', 122], ['lift', 1]])]); continue; } } }
    if (++stuck > 1500) { say.push(`stuck at step ${step} (${plan[step]}) x ${x} y ${y} key ${v('nkey')}`); break; }
    const next = () => { step++; stuck = 0; set(); };
    if (what === 'up' || what === 'dn') { const k = what === 'up' ? 'ArrowUp' : 'ArrowDown'; if (v('nclimb')) { let w = 0; for (let i = 0; i < 6; i++) { const e = v('hfolk', undefined, i * 8), dx = Math.abs(v('hfolk', undefined, i * 8 + 1) - x), dy = v('hfolk', undefined, i * 8 + 2) - y; const near = dx < 13 || (dx < 40 && (v('hfolk', undefined, i * 8 + 1) < x) === (v('hfolk', undefined, i * 8 + 3) === 1)); if (e && near && !(e === 2 && v('hfolk', undefined, i * 8 + 6) > 156 && v('hfolk', undefined, i * 8 + 6) < 225) && (what === 'dn' ? dy > 5 && dy < 10 : dy < -23 && dy > -28)) w = 1; } if (w) set(); else set(k); continue; } const low = N.LADDERS.filter((l) => l[0] === a).map((l) => l[1]), to = what === 'up' ? (a === 28 ? 3 : low[0]) : (a === 28 ? 4 : low[0] + 1); if (s === to) { next(); continue; } if (Math.abs(x - a * 8) > 3) { set(x < a * 8 ? 'ArrowRight' : 'ArrowLeft'); continue; } set(k); continue; }
    if (what === 'lift') { if (v('non') === 1) { if (Math.abs(x - 112) > 3) { set(x < 112 ? 'ArrowRight' : 'ArrowLeft'); continue; } set(); if (y === FY[a] && v('liftT') > 40) next(); continue; } const here = v('lifty') === y + 16 && v('liftT') > 25; if (here) set(x < 112 ? 'ArrowRight' : 'ArrowLeft'); else set(); continue; }
    if (what === 'pal') { if (v('non') === 2) { if (v('palx') < 82 && v('palT') > 40) { next(); continue; } set(); continue; } if (v('palx') === 144 && v('palT') > 25) set('ArrowLeft'); else set(); continue; }
    if (Math.abs(x - a) < 3 && s >= 0) { next(); continue; }
    if (s < 0 && v('nair')) { set(way > 0 ? 'ArrowRight' : 'ArrowLeft'); continue; }
    const d = x < a ? 1 : -1, keys = [d > 0 ? 'ArrowRight' : 'ArrowLeft']; let wait = 0, jump = 0, hold = 0; way = d;
    if (s >= 0) {
      // the shaft of the lift
      const edge = d > 0 ? 112 - x : x - 112; if (s > 0 && s < 4 && edge > 0 && edge < 15 && edge > 6 && !v('nair')) { jump = 1; const h = Math.abs(v('lifty') - y - 16); if (h && h < 34) hold = 1; for (let i = 0; i < 6; i++) { const k = v('hfolk', undefined, i * 8), g = (v('hfolk', undefined, i * 8 + 1) - x) * d; if (k && v('hfolk', undefined, i * 8 + 2) === y && k !== 1 && g > 20 && g < (k === 3 ? 110 : 40)) hold = 1; } }
      for (let i = 0; i < 6; i++) { const k = v('hfolk', undefined, i * 8); if (!k || v('hfolk', undefined, i * 8 + 2) !== y) continue; const ex = v('hfolk', undefined, i * 8 + 1), ed = v('hfolk', undefined, i * 8 + 3) === 1 ? 1 : -1, gap = (ex - x) * d, T = v('hfolk', undefined, i * 8 + 6);
        if (k === 2) { if (T >= 156 ? gap > 0 && gap < 40 && T > 215 : gap > -14 && gap < 60) wait = 1; continue; }
        if (gap < 0 || (k === 1 && (a - x) * d < (d > 0 ? v('hfolk', undefined, i * 8 + 4) - x : x - v('hfolk', undefined, i * 8 + 5)) - 7)) continue; if (ed === d || (k === 3 && T)) { if (gap < (k === 3 ? 45 : 30) && !(k === 3 && ed === d && !T)) hold = 1; continue; } if (gap < (k === 3 ? 36 : 22)) jump = 1; }
    }
    if (hold && !v('nair')) { set(); continue; }
    if (wait) { if (s === 1 && d > 0 && x < 125) set(...(x < 119 ? ['ArrowRight'] : [])); else set(d > 0 ? 'ArrowLeft' : 'ArrowRight'); continue; } if (jump && !press) { keys.push('Space'); press = 8; } else if (press > 4) keys.push('Space'); set(...keys);
  }
  set(); picture(m, name.replace(' ', '') + '-end'); console.log(`${name}: ${v('ngot')} of 8 in ${(f / 50).toFixed(0)} s, ${v('nhearts')} hearts, tide ${t0} to ${v('tide')}; step ${step} of ${plan.length}${say.length ? '; ' + say.join('; ') : ''}`);
  ok(v('ngot') === 8, name + ': all the cargo', v('ngot')); ok(late === 0, name + ': never late', late); fails(bad, name + ': every picture right');
}

// ---- 5. a robot captain ----
for (let r = 1; r <= 4; r++) if (part('robot' + r)) {
  const G = start(r & 1 ? 2 : 1, r * 17), { m, v } = G, name = 'robot ' + r, bad = {}, log = []; G.start(0, [0, 0, 2, 5][r - 1]);
  let late = 0, f = 0, wait = 0, hook = 0, still = 0, lastx = 0, got = 0, t0 = v('time'), n = v('reachno'), hull0 = 5, down = null;
  const key = (k) => { if (!down && !wait) { m.keyboard.press(k); down = [k, 3]; } };
  let away = 0; for (; f < 26000 && log.length < 5 && away < 1500; f++) {
    frames(m, 1); if (down && --down[1] === 0) { m.keyboard.release(down[0]); down = null; wait = 3; } else if (wait) wait--;
    if (v('hull') === 0 || (v('time') === 0 && v('split'))) { if (v('split') && !v('done')) { ok(false, name + ': lost her', { reach: v('reachno'), hull: v('hull'), time: v('time'), x: G.w('sx') >> 3, log }); picture(m, 'robot' + r + '-lost'); break; } }
    if (v('done') || !v('split')) { if (v('done') && n >= 0) { log.push(`${n}: ${left}s left, hull ${v('hull')}, coal ${v('coal')}, dry ${v('dry')}`); n = -1; } away++; if (v('nhearts') && !v('hdone')) { m.keyboard.press('ArrowLeft'); frames(m, 50); m.keyboard.release('ArrowLeft'); } else if (n < 0 && f % 40 === 0) key('Space'); if (!v('done') && v('split')) n = v('reachno'); continue; }
    if (n < 0) { n = v('reachno'); }
    if (G.w('sx') !== lastx || v('ls')) { still = 0; lastx = G.w('sx'); } else if (++still > 1500) { ok(false, name + ': stuck', [n, lastx >> 3, v('gear'), v('coal')]); picture(m, 'robot' + r + '-stuck'); break; }
    away = 0; var left = v('time'); look(G, bad, f); if (v('newframe')) late++; if (f % 2500 === 0) picture(m, 'robot' + r + '-' + f);
    const R = G.reach(), S = R.spec, x = G.w('sx'), bow = x + 47, sp = G.speed(), ls = v('ls'), cam = G.w('cam');
    if (ls === 2) { const p = v('paddles'), q = v('rope'); const want = q > 44 ? 1 : q < 16 || p > 1 ? (q > 40 ? 1 : 3) : p || 2; if (p < want) key('ArrowUp'); else if (p > want) key('ArrowDown'); continue; }
    if (ls === 1 || ls === 3) continue;
    // how far she goes when the telegraph says stop now
    const stopping = sp > 0 ? (sp * sp / 4) / 256 : 0; let limit = Infinity, max = 4;
    if (ls === 0) limit = (R.lock + 1) * 8 + 30 + 47;
    for (let i = 0; i < 4; i++) { const c = v('bridge', undefined, i * 4), st = v('bridge', undefined, i * 4 + 1); if (c === 255 || x > c * 8 + 20) continue; if (st !== 3) limit = Math.min(limit, c * 8 - 6); if (st === 0 && c * 8 - cam < 230 && c * 8 > bow) key('Space'); }
    const cx = S.coal[0] * 8 + 24 - 35 + 47; if (v('coal') < 52 && bow < cx + 8) limit = Math.min(limit, cx + 2);
    for (let i = 0; i < 4; i++) { const c = v('angler', undefined, i * 2), st = v('angler', undefined, i * 2 + 1); if (c !== 255 && !st && c * 8 - bow < 60 && left > 20) max = 3; }
    if (v('flon') === 1) { const d = G.w('flx') - x - 46, k = v('fltype'); if (k < 2 && d < 20 && d > -3 && !hook) { key('ArrowDown'); hook = 12; got++; } if (k > 1 && d < 170 && d > 0) key('Space'); if (k < 2 && d < 50) max = Math.min(max, 3); } if (hook) hook--;
    const room = limit - bow - stopping; if (v('coaling') && v('coal') < 62) continue;
    let g = room > 60 ? max : room > 20 ? Math.min(max, 3) : room > 6 ? 2 : 1; if (sp > 0 && room < -8) g = 0; if (sp < 0 && room > -8) g = Math.max(g, 1); if (sp === 0 && limit - bow < -10) g = 0;
    if (v('gear') < g) key('ArrowRight'); else if (v('gear') > g) key('ArrowLeft');
  }
  ok(log.length === 5, name + ': all the way to Manchester', log.length); fails(bad, name + ': every picture right'); ok(late === 0, name + ': never late', late); ok(got > 3, name + ': used the hook', got);
  console.log(`${name}: ${G.score()} points; ${log.join(' | ')}`);
}
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
