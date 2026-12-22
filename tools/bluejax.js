// Builds Blue Jax: the cast, the routes, the music, the loading screen and
// the tape (tapes/bluejax.atb and .wav). The land is drawn by
// tools/bluejax-art.js, the game itself is tapes/bluejax/game.asm.
// Usage: node tools/bluejax.js [--pictures folder]
'use strict';
const fs = require('fs');
const path = require('path');
const { assemble } = require('./asm.js');
const K = require('./spaceattack.js');
const A = require('./bluejax-art.js');
const { bars, makeBand } = require('./band.js');
const { tileOf, glyph, dbs, tone, hiss, fade, noteNo, png, PAL, BAYER, near } = K;
const { C, Canvas, model } = A;
const DIR = path.join(__dirname, '..', 'tapes', 'bluejax');

// ---------------------------------------------------------------------------
//  The cast: sprites of 16 x 16
// ---------------------------------------------------------------------------
const PICS = [], AT = {};
const add = (n, ...g) => { AT[n] = PICS.length; PICS.push(...g); };
const cutCanvas = (cv, x0, y0) => Array.from({ length: 16 }, (_, y) => Array.from({ length: 16 }, (_, x) => cv.px[(y0 + y) * cv.w + x0 + x]));
const paint = (f) => Array.from({ length: 16 }, (_, y) => Array.from({ length: 16 }, (_, x) => f(x, y) || 0));
const outline = (cv, c) => { const o = cv.px.slice(); for (let y = 0; y < cv.h; y++) for (let x = 0; x < cv.w; x++) { const i = y * cv.w + x; if (o[i]) continue; const n = (a, b) => a >= 0 && b >= 0 && a < cv.w && b < cv.h && o[b * cv.w + a]; if (n(x - 1, y) || n(x + 1, y) || n(x, y - 1) || n(x, y + 1)) cv.px[i] = c; } return cv; };
// Jax's old biplane
function biplane(m, prop = true) {
  m.box(-6.5, -0.9, -1, 10, 1.8, 2.6, C.sky, C.blue, C.blue);                  // body
  m.box(3.5, -1.1, -1.2, 2, 2.2, 3, C.grey, C.stone, C.grey);                  // engine
  m.box(-1.2, -7.2, -2, 3.2, 14.4, 0.6, (a) => (a < 0.5 ? C.white : C.blue), C.blue, C.blue);
  m.box(-1.2, -7.2, 4, 3.2, 14.4, 0.7, (a, b) => (Math.abs(b - 2.4) < 1.1 || Math.abs(b - 12) < 1.1 ? C.white : a < 0.5 || a > 2.8 ? C.sky : C.blue), C.sky, C.sky);
  for (const v of [-5, 4.6]) for (const u of [-0.8, 1.6]) m.box(u, v, -1.5, 0.3, 0.3, 5.4, C.brown, C.brown, C.brown);
  m.box(-7, -2.8, 0.5, 1.8, 5.6, 0.5, C.sky, C.white, C.sky); m.box(-7, -0.2, 1, 1.8, 0.5, 3.4, C.white, C.white, C.white);
  m.ball(-2.6, 0, 3, 0.9, 0.9, 1.7, (a, b) => (b > 0.1 ? C.brown : C.skin)); m.box(-5.4, -0.2, 2.6, 2, 0.5, 0.8, C.yellow, C.yellow, C.yellow);  // Jax, and the scarf
  if (prop) for (let q = 0; q < 3.4; q += 0.2) for (let a = 0; a < 6.3; a += 0.12) if (Math.floor(a * 3) % 3 === 0) m.dot(5.8, q * Math.cos(a), q * 1.6 * Math.sin(a), C.white);
}
// Draws in the middle of a big sheet, a little smaller each time until the
// whole of it, outline and all, fits in w x h: no wing tip may be cut off.
function fitted(w, h, k, draw, line = true) {
  for (; k > 0.2; k -= 0.02) {
    const cv = new Canvas(80, 80, 40, 40); draw(cv, k); if (line) outline(cv, C.black);
    let x0 = 99, x1 = -1, y0 = 99, y1 = -1; cv.px.forEach((c, i) => { if (!c) return; const x = i % 80, y = Math.floor(i / 80); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
    if (x1 - x0 < w && y1 - y0 < h) return { cv, x: x0 - Math.floor((w - 1 - x1 + x0) / 2), y: y0 - Math.floor((h - 1 - y1 + y0) / 2) };
  }
  throw new Error('it does not fit');
}
const plane = (bank) => { const { cv, x, y } = fitted(32, 32, 1, (c, k) => biplane(model(c, 0, 0, { bank, k }))); return [cutCanvas(cv, x, y), cutCanvas(cv, x + 16, y), cutCanvas(cv, x, y + 16), cutCanvas(cv, x + 16, y + 16)]; };
add('PLANE', ...plane(0)); add('LEFT', ...plane(-0.5)); add('RIGHT', ...plane(0.5));
const shadow = (k, yaw = 0) => { const { cv, x: x0, y: y0 } = fitted(16, 16, k, (c, q) => biplane(model(c, 0, 0, { flat: C.black, k: q, yaw }), false), false); return cutCanvas(cv, x0, y0).map((r, y) => r.map((c, x) => ((x + y) & 1 ? c : 0))); };
add('SHADOW', shadow(0.62), shadow(0.4));
const rival = (yaw) => { const f = fitted(16, 16, 0.56, (c, k) => { const m = model(c, 0, 0, { yaw, k }); m.box(-6, -1, -1.4, 11, 2, 3, C.red, C.red, C.wine); m.box(5, -0.9, -1, 1.4, 1.8, 2.4, C.yellow, C.yellow, C.yellow); m.box(-0.6, -7, 0.6, 3, 14, 1, (a, b) => (Math.abs(b - 7) > 4.6 ? C.yellow : C.red), C.wine, C.wine); m.box(-6.6, -2.6, 0.6, 1.8, 5.2, 0.8, C.red, C.wine, C.wine); m.box(-6.6, -0.3, 1.4, 1.8, 0.7, 4, C.yellow, C.yellow, C.yellow); m.ball(-1.8, 0, 2.4, 1.1, 1.1, 1.8, C.black); }); return cutCanvas(f.cv, f.x, f.y); };
add('RIVAL', rival(Math.PI), rival(0));
{
  const { cv, x, y } = fitted(16, 32, 1, (c, k) => { const m = model(c, 0, 0, { k }); m.ball(0, 0, 0, 3.4, 3.4, 9, (a) => (Math.floor(a / 6.284 * 8) & 1 ? C.yellow : C.red)); m.box(-1, -1, -17, 2, 2, 3.5, C.black, C.brown, C.brown); for (const v of [-0.9, 0.9]) m.box(0, v, -14, 0.2, 0.2, 6, C.black, C.black, C.black); });
  add('BALLOON', cutCanvas(cv, x, y), cutCanvas(cv, x, y + 16));
}
const art = (rows, key) => paint((x, y) => { const c = (rows[y] || '')[x]; return c && c !== '.' ? key[c] : 0; });
const KEY = { W: 1, K: 15, o: 10, r: 6, R: 7, b: 8, B: 9, g: 13, s: 12, n: 11, S: 14, d: 3 };
add('GOOSE', art(['', '', '.....WW.........', '......WWW.......', '.......WWWK.....', '........WWW.....', '...oKK.WWWWWWK..', '....KWWWWWWWWWWK', '......KWWWWWWK..', '.......WWWK.....', '......WWWK......', '.....WWK........', '....WW..........'], KEY),
  art(['', '', '', '', '', '...........KK...', '...oKK.WWWWWWK..', '....KWWWWWWWWWWK', '......KsWWWWWK..', '.......WsWW.....', '.......KWWWK....', '........KWWK....', '.........KK.....'], KEY));
const dot = (r, a, b, hi) => paint((x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); return d < r ? (Math.hypot(x - 6.2, y - 6) < r * 0.45 ? hi : a) : d < r + 1 ? b : 0; });
add('TOMATO', dot(3, C.red, C.black, C.yellow)); add('BOMB', dot(2.6, C.blue, C.white, C.sky)); add('SHOT', dot(1.8, C.sky, C.blue, C.white));
const burst = (r, a, b, n) => paint((x, y) => { const t = Math.atan2(y - 7.5, x - 7.5), d = Math.hypot(x - 7.5, y - 7.5); const e = r * (0.75 + 0.3 * Math.sin(t * n + r)); return d < e ? (d < e * 0.5 && r < 7 ? b : a) : 0; });
add('SPLASH', burst(4, C.blue, C.white, 5), burst(6.5, C.blue, C.sky, 6), paint((x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); return d > 5 && d < 7.6 && (x * 3 + y * 5) % 7 < 3 ? C.blue : 0; }));
add('PUFF', burst(4, C.yellow, C.white, 5), burst(6.5, C.red, C.yellow, 7), paint((x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); return d < 7 && (x * 5 + y * 3) % 7 < 3 ? C.grey : 0; }));
add('MEDAL', paint((x, y) => (Math.abs(x - 7.5) < 5 - y * 0.12 ? [C.blue, C.white, C.red][Math.floor(Math.abs(x - 7.5) / 1.8)] : 0)),
  paint((x, y) => { const d = Math.hypot(x - 7.5, y - 7), t = Math.atan2(y - 7, x - 7.5); if (d < 3.6) return Math.abs(y - 6) < 1.4 && Math.abs(x - 7.5) < 2 ? C.white : (y > 7 && Math.abs(x - 7.5) < 1) ? C.white : C.blue; return d < 6.2 + 1.4 * Math.cos(t * 8) ? (x + y < 14 ? C.yellow : C.brown) : 0; }));
const cut = (g) => [[0, 0], [8, 0], [0, 8], [8, 8]].map(([x, y]) => tileOf((i, j) => g[y + j][x + i]));

// ---------------------------------------------------------------------------
//  Tiles. 0-255 the land (or the title), then letters and little bars, then
//  the sprites. &3000 is the score bar, &3100 the sprite table.
// ---------------------------------------------------------------------------
const land = A.build();
if (land.tiles.length > 255) throw new Error('too much land: ' + land.tiles.length);
const LETTERS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ.!-/:'";
const letter = (ch) => { const g = glyph(ch); return tileOf((x, y) => (g[y] & (0x80 >> x) ? C.white : 0)); };
const bar = (w, c) => tileOf((x, y) => (y > 0 && y < 7 ? (x < w ? c : C.grey) : 0));
const T_LETTER = 256, T_BAR = T_LETTER + LETTERS.length, misc = [...[0, 2, 4, 6, 8].map((w) => bar(w, C.yellow)), ...[0, 2, 4, 6, 8].map((w) => bar(w, C.sky)), tileOf((x, y) => ((['.rr..rr.', 'rWrrrrrr', 'rrrrrrrr', 'rrrrrrrr', '.rrrrrr.', '..rrrr..', '...rr...'][y] || '')[x] === 'r' ? C.red : (['', 'xWxxxxxx'][y] || '')[x] === 'W' ? C.white : 0))];
let T_SPR = T_BAR + misc.length; const sprTile = [];
for (const g of PICS) { if (T_SPR < 396 && T_SPR + 4 > 384) T_SPR = 396; sprTile.push(T_SPR); T_SPR += 4; }
if (T_SPR > 448) throw new Error('too many tiles: ' + T_SPR);

// ---------------------------------------------------------------------------
//  The routes
// ---------------------------------------------------------------------------
const no = {}; land.chunks.forEach((c, i) => { no[c.name] = i; });
const L3 = 'LAND1 LAND2 LAND2 LAND2';
const ROUTES = [
  ['STOCKPORT', 0x100, 5, 110, 'MEADOW BOARD FARM TWO WOOD BRIDGE SHOP MEADOW BOARD', 'FARM SHOP TWO WOOD SMOKE BOARD BRIDGE TWO'],
  ['OLDHAM', 0x118, 5, 90, 'FARM TWO SMOKE SHOP GUNS WOOD TWO BRIDGE SMOKE BOARD', 'SHOP GUNS TWO TOWN MEADOW BRIDGE SMOKE TWO'],
  ['BOLTON', 0x130, 5, 75, 'WOOD GUNS TOWN SMOKE TWO SHOP BRIDGE TOWN GUNS TWO', 'SMOKE TOWN BOARD GUNS SHOP TWO SMOKE TOWN BRIDGE'],
  ['WIGAN', 0x148, 5.4, 62, 'TWO SMOKE TOWN GUNS SMOKE TOWN BRIDGE TWO SHOP GUNS TOWN', 'GUNS TOWN SMOKE TWO TOWN GUNS WOOD SHOP SMOKE TOWN'],
  ['BLACKPOOL', 0x160, 5, 50, 'TOWN GUNS TOWN SMOKE TWO TOWN GUNS SMOKE TOWN BRIDGE TWO GUNS', 'TOWN SMOKE GUNS TOWN TWO SMOKE GUNS TOWN SHOP TOWN TWO'],
].map(([name, speed, share, every, a, b]) => {
  const list = `LAND2 LAND2 LAND2 LAND2 ${a} ${L3} ${b} ${L3}`.split(' ').map((n) => { if (no[n] === undefined) throw new Error('no such land: ' + n); return no[n]; });
  const signs = list.reduce((n, k) => n + land.chunks[k].things.filter((t) => t.kind === 'TARGET').length, 0);
  return { name, speed, every, list, signs, need: Math.ceil(signs * share / 10) };
});

// ---------------------------------------------------------------------------
//  The music: "Rule, Britannia!" by Thomas Arne (1740), arranged for the AY.
//  [when, how long, note] in crotchets, in D; steps are semiquavers and we
//  play it in C. The rest of the band is worked out by tools/band.js.
// ---------------------------------------------------------------------------
const VERSE = 'A4 .5|D5 1|D5 1|D5 .25|E5 .25|F#5 .25|G5 .25|A5 .5|D5 .5|E5 1.5|F#5 .25|G5 .25|F#5 1|. .5|A4 .5|D5 .25|E5 .25|D5 .25|E5 .25|F#5 .25|G5 .25|F#5 .25|G5 .25|A5 .5|E5 .5|F#5 .5|E5 .5|D5 .5|E5 .25|F#5 .25|E5 .5|D5 .5|C#5 1|. .5|A4 .5|C#5 .5|A4 .5|E5 .5|C#5 .5|A5 .5|G#5 .25|F#5 .25|E5 .25|D5 .25|C#5 .25|B4 .25|A4 1|B4 .75|A4 .25|A4 1|. 1';
const CHORUS = 'D5 1|D5 .75|A4 .25|B4 .5|G4 1|D5 .5|G5 .75|F#5 .25|E5 .5|D5 .5|C#5 1|. .5|E5 .5|A5 1|G5 1|F#5 .25|D5 .25|G5 .25|E5 .25|A5 .5|G5 .5|F#5 1|E5 1|D5 2|F#5 1|. .5|F#5 .5|G5 .5|G5 1|F#5 .5|G5 .75|F#5 .25|E5 .5|D5 .5|C#5 2|A5 1|G5 1|F#5 .25|D5 .25|G5 .25|E5 .25|A5 .5|G5 .5|F#5 1|E5 1|D5 2';
const steps = (s) => s.split('|').flatMap((t) => { const [n, l] = t.split(' '), k = Math.round(+l * 4); return [n === '.' ? 'rest' : noteNo(n) - 2 - 2, ...Array(k - 1).fill('hold')]; });
const verse = [...Array(30).fill('rest'), ...steps(VERSE)], chorus = steps(CHORUS); while (verse.length < 128) verse.push('rest');
if (verse.length !== 128 || chorus.length !== 128) throw new Error(`the tune: ${verse.length} ${chorus.length}`);
const THEME = {}, CH = { V: ['C C G C', 'C C G C', 'C C C G', 'G G G G'], R: ['C C C F', 'F G G G', 'C C C F', 'G G C C'] };
CH.V = ['C C C C', 'C C G C', 'C C Dm G', 'G G D G']; CH.R = ['C F F G', 'C F G C', 'C G F G', 'C F G C'];
[0, 1, 2, 3].forEach((i) => { THEME['V' + i] = [verse.slice(i * 32, i * 32 + 32), CH.V[i]]; THEME['R' + i] = [chorus.slice(i * 32, i * 32 + 32), CH.R[i]]; });
const { pattern, patterns, chordTable } = makeBand(THEME);
// Lively: the verse skips along, at the chorus everybody plays, and the last one is a tone higher.
const STY = { skip: { up: 0, beat: 'skip', echo: 1 }, dance: { up: 0, beat: 'dance', again: 1 }, high: { up: 2, beat: 'dance', again: 1 }, soft: { up: -5, beat: 'soft' }, sad: { up: -4, beat: 'soft', minor: 1 } };
const P = (n, s) => n.split(' ').map((k) => pattern(k, STY[s])), V4 = 'V0 V1 V2 V3', R4 = 'R0 R1 R2 R3', LOOP = 255, STOP = 254;
const SONGS = {
  TITLE: [5, ...P(V4, 'skip'), ...P(R4, 'dance'), ...P(V4, 'dance').slice(1), ...P(R4, 'high'), LOOP],
  FLY: [5, ...P(R4, 'dance'), ...P(V4, 'dance').slice(1), ...P(R4, 'high'), LOOP],
  LAND: [7, ...P(R4, 'soft'), LOOP], WON: [5, ...P('R2 R3', 'high'), STOP], OVER: [9, ...P('R0 R1', 'sad'), STOP],
};
const songNames = Object.keys(SONGS);
if (chordTable.length > 80) throw new Error('chords');

const SFX = {
  SHOT: tone(7, (i) => 1500 * Math.pow(0.8, i), (i) => 11 - i), DROP: tone(40, (i) => 1700 - 26 * i, (i) => 5 + (i >> 3)),
  SPLAT: hiss(16, (i) => 9 + i, fade(14)), PAINT: tone(26, (i) => [523, 659, 784, 1047][(i >> 1) & 3] * (i > 11 ? 2 : 1), fade(14)),
  POP: hiss(20, (i) => 3 + i, fade(15)), HURT: tone(24, (i) => 190 - 5 * i + 40 * (i & 1), fade(15)), HONK: tone(14, (i) => (i % 7 < 5 ? 330 + 30 * (i & 1) : 280), (i) => (i % 7 < 5 ? 12 : 0)),
  THROW: tone(10, (i) => 160 + 50 * i, fade(11)), CRASH: hiss(60, (i) => 6 + (i >> 2), (i) => Math.max(0, 15 - (i >> 2))), FALL: tone(60, (i) => 700 * Math.pow(0.96, i) + 30 * (i & 1), fade(14)),
  FILL: tone(3, () => 1200, (i) => 9 - 3 * i), WARN: tone(20, (i) => (i & 4 ? 988 : 740), (i) => (i < 18 ? 10 : 0)), SCREECH: hiss(18, (i) => 2 + (i >> 2), fade(10)),
};

// ---- the title page: the name on a big sign ----
const FACE = { B: ['######.', '##..##.', '######.', '##...##', '##...##', '##...##', '######.'], L: ['##.....', '##.....', '##.....', '##.....', '##.....', '##.....', '#######'], U: ['##...##', '##...##', '##...##', '##...##', '##...##', '##...##', '.#####.'], E: ['#######', '##.....', '##.....', '#####..', '##.....', '##.....', '#######'], J: ['...####', '.....##', '.....##', '.....##', '##...##', '##...##', '.#####.'], A: ['..###..', '.##.##.', '##...##', '##...##', '#######', '##...##', '##...##'], X: ['##...##', '##...##', '.##.##.', '..###..', '.##.##.', '##...##', '##...##'], ' ': ['', '', '', '', '', '', ''] };
const LW = 28, LH = 9, titleTiles = [tileOf(() => 0)], tno = new Map([[titleTiles[0].join(), 0]]);
const TX = 'BLUE JAX', onT = (x, y) => { const i = Math.floor(x / 24); return x >= 0 && y >= 0 && y < 28 && (FACE[TX[i]] || [])[Math.floor(y / 4)]?.[Math.floor((x % 24) / 3)] === '#'; };
const titlePix = (x, y) => {
  if (y >= 48) return Math.abs(x - 36) < 4 || Math.abs(x - 187) < 4 ? (x % 8 < 2 ? C.brown : C.wine) : 0;
  if (x < 1 || x > 222 || y < 1) return 0; if (x < 4 || x > 219 || y < 4 || y > 44) return y > 46 ? C.black : C.white; const X = x - 17, Y = y - 10;
  return onT(X, Y) ? (!onT(X, Y - 1) || !onT(X - 1, Y) ? C.white : Y < 14 ? C.yellow : C.skin) : onT(X - 2, Y - 2) ? C.black : y > 40 && (x * 7 + 3) % 23 < 9 ? C.sky : C.blue;
};
const titleMap = []; for (let r = 0; r < LH; r++) for (let q = 0; q < LW; q++) { const t = tileOf((x, y) => titlePix(q * 8 + x, r * 8 + y)), k = t.join(); if (!tno.has(k)) { tno.set(k, titleTiles.length); titleTiles.push(t); } titleMap.push(tno.get(k)); }
if (titleTiles.length > 250) throw new Error('title: ' + titleTiles.length);

// ---- the include file ----
const equ = (n, v) => `${n.padEnd(9)} equ ${v}\n`, sect = (n, a, w) => `${n}:\n${dbs(a, w)}\n`, word = (v) => [v & 255, (v >> 8) & 255];
let inc = '; Made by tools/bluejax.js. Change the land, the cast and the music there.\n';
inc += equ('T_LETTER', T_LETTER) + equ('T_BAR', T_BAR) + equ('T_HEART', T_BAR + 10) + equ('N_LAND', land.tiles.length) + equ('N_TITLE', titleTiles.length) + equ('N_MISC', LETTERS.length + misc.length) + equ('N_PICS', PICS.length) + equ('N_ROUTE', ROUTES.length) + equ('GRASS', land.GRASS) + equ('SPLAT', land.splats[0]) + equ('L_LAND1', no.LAND1) + equ('L_LAND2', no.LAND2) + equ('TITLE_W', LW) + equ('TITLE_H', LH);
for (const [n, v] of Object.entries(AT)) inc += equ('P_' + n, v);
songNames.forEach((n, i) => { inc += equ('S_' + n, i); });
inc += sect('g_land', land.tiles.flat()) + sect('g_title', titleTiles.flat()) + sect('g_titlemap', titleMap, LW) + sect('g_misc', [...LETTERS].flatMap(letter).concat(misc.flat())) + sect('g_spr', PICS.flatMap(cut).flat()) + sect('g_sprtile', sprTile.flatMap(word));
inc += `g_letters: db "${LETTERS}",0\n`;
// a thing: kind (1 sign, 2 gun, 3 wall), u (2 bytes), Q, height, [number of tiles, then column, row, tile]
inc += 'chunks:\n' + land.chunks.map((c, i) => `        dw c_${i},t_${i}`).join('\n') + '\n';
land.chunks.forEach((c, i) => {
  inc += `; ${c.name}\n` + sect('c_' + i, c.map, 40) + `t_${i}:   db ${c.things.length}\n`;
  c.things.forEach((t, k) => { inc += dbs([{ TARGET: 1, GUN: 2, WALL: 3 }[t.kind], ...word((t.x - (t.s - 160)) & 0xffff), Math.round(t.s / 2) - 16, t.h]) + `\n        dw ${t.cells ? `p_${i}_${k}` : 0}\n`; });
  c.things.forEach((t, k) => { if (t.cells) inc += `p_${i}_${k}: db ${t.cells.length}\n` + dbs(t.cells.flat(), 15) + '\n'; });
});
inc += 'routes:\n' + ROUTES.map((_, i) => `        dw r_${i}`).join('\n') + '\n' + ROUTES.map((r, i) => `r_${i}:   db "${r.name.padEnd(9)}",0\n        dw ${r.speed}\n        db ${r.every},&${String(r.signs).padStart(2, '0')},&${String(r.need).padStart(2, '0')}\n` + dbs([...r.list, 255])).join('\n') + '\n';
for (const [n, fr] of Object.entries(SFX)) inc += sect('x_' + n.toLowerCase(), fr.flatMap(([p, v]) => [p & 255, p >> 8, v]).concat([0, 0, 255]), 18);
const wave = (n, mid, size) => Array.from({ length: n }, (_, i) => Math.round(mid + size * Math.sin(i / n * 2 * Math.PI)));
inc += sect('t_flyx', wave(256, 112, 92)) + sect('t_flyy', wave(64, 73, 5));   // Jax on the title page
inc += 'songs:\n' + songNames.map((n) => `        dw s_${n.toLowerCase()}`).join('\n') + '\n' + songNames.map((n) => sect('s_' + n.toLowerCase(), SONGS[n])).join('');
inc += sect('patterns', patterns.flat()) + 'm_chords:\n' + chordTable.map((q) => '        dw ' + q.map((n) => K.periods[n]).join(',')).join('\n') + '\nm_notes:\n' + K.periods.map((p) => '        dw ' + p).join('\n') + '\n';

// ---------------------------------------------------------------------------
//  The loading screen (MODE 3, 128 x 192)
// ---------------------------------------------------------------------------
function painting() {
  const W = 256, H = 192, px = new Uint8Array(128 * H), big = new Canvas(W, H, 0, 0);
  const TO = [0, 15, 12, 4, 1, 9, 10, 2, 1, 9, 14, 6, 7, 8, 14, 0];   // game colours in those of BASIC
  const dith = (x, y, rgb) => { const t = (BAYER[(y & 3) * 4 + ((x >> 1) & 3)] / 16 - 0.47) * 90; return near(rgb[0] + t, rgb[1] + t, rgb[2] + t); };
  const cols = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {   // morning, and the land below
    const s = y - 60 + (x >> 1); let c;
    if (y < 66 - (x >> 2)) c = dith(x, y, [90 + y * 2.6, 150 + y * 1.4, 255]);
    else { const q = Math.hypot((x - 200) / 90, (y - 40) / 40); c = q < 0 ? 15 : s > 118 && s < 150 ? (s < 121 || s > 147 ? 14 : dith(x, y, [20, 90 + ((s * 7 + x) % 23 < 5 ? 110 : 0), 230])) : ((s >> 4) + ((y - (x >> 1) + 400) >> 5)) & 1 ? dith(x, y, [60, 190, 40]) : dith(x, y, [110, 230, 60]); }
    cols[y * W + x] = c;
  }
  // clouds
  for (const [cx, cy, r] of [[34, 40, 15], [54, 34, 20], [78, 42, 14], [190, 14, 12], [206, 10, 15], [226, 15, 11]]) for (let y = cy - r; y < cy + r * 0.6; y++) for (let x = cx - r * 1.5; x < cx + r * 1.5; x++) if (y >= 0 && x >= 0 && x < W && Math.hypot((x - cx) / 1.5, y - cy) < r) cols[y * W + (x | 0)] = y > cy + r * 0.3 ? 13 : 15;
  const draw = (cv) => { for (let i = 0; i < W * H; i++) if (cv.px[i]) cols[i] = TO[cv.px[i]]; };
  let cv = new Canvas(W, H, 0, 0); const sg = model(cv, 212, 150, { k: 2.1 }); for (const v of [-6, 5]) sg.box(0, v, 0, 1, 1, 7, C.brown, C.brown, C.black);
  sg.box(-0.5, -8, 6, 1.6, 16, 14, C.white, (b, z) => (b < 0.8 || b > 15.2 || z < 1 || z > 13 ? C.yellow : b + Math.sin(z * 2) * 0.8 > 8.5 ? C.blue : Math.abs(b - 4.5) + Math.abs(z - 7) < 3.6 ? C.yellow : C.red), C.black); draw(outline(cv, C.black));
  cv = new Canvas(W, H, 0, 0);   // the plane, large: every dot becomes a block
  const m = model(cv, 0, 0), big0 = { ...model(cv, 104, 100, { bank: -0.22, nose: 0.1, k: 6.2 }) };
  const thick = (o) => { const d = o.dot; return { dot: d, box: (u, v, z, a, b, c, t, l, r) => fine(d, u, v, z, a, b, c, t, l, r), ball: (u, v, z, a, b, c, col) => { for (let i = 0; i < 6.3; i += 0.025) for (let j = -1.57; j < 1.58; j += 0.025) d(u + a * Math.cos(i) * Math.cos(j), v + b * Math.sin(i) * Math.cos(j), z + c * Math.sin(j), col(i, j)); } }; };
  const fine = (d, u, v, z, a, b, c, t, l, r) => { const N = (f, p, q) => (typeof f === 'function' ? f(p, q) : f), S = 0.07; for (let p = 0; p <= a; p += S) for (let q = 0; q <= b; q += S) d(u + p, v + q, z + c, N(t, p, q)); for (let h = 0; h < c; h += 0.13) { for (let q = 0; q <= b; q += S) d(u, v + q, z + h, N(l, q, h)); for (let p = 0; p <= a; p += S) d(u + p, v + b, z + h, N(r, p, h)); } };
  biplane(thick(big0), false); for (let a = 0; a < 6.3; a += 0.01) for (let q = 0; q < 3.6; q += 0.06) if ((a * 5 | 0) % 4 === 0) big0.dot(5.8, q * Math.cos(a), q * 1.6 * Math.sin(a), C.white);
  draw(outline(cv, C.black));
  // blue paint coming down
  for (const [cx, cy, r] of [[150, 128, 6], [158, 146, 8], [172, 164, 5]]) for (let y = -r; y <= r; y++) for (let x = -r * 1.2; x <= r * 1.2; x++) { const d = Math.hypot(x / 1.2, y); if (d <= r) cols[(cy + y) * W + ((cx + x) | 0)] = d > r - 1.4 ? 0 : x < -r * 0.2 && y < -r * 0.2 ? 15 : 9; }
  // the name
  const n = 'BLUE JAX', sx = 4, sy = 4, x0 = 8, y0 = 4, on = (x, y) => { const i = Math.floor(x / 31), k = FACE[n[i]]; return x >= 0 && y >= 0 && y < 28 && !!k && (k[Math.floor(y / sy)] || '')[Math.floor((x - i * 31) / sx)] === '#'; };
  for (let pass = 0; pass < 2; pass++) for (let y = -2; y < 33; y++) for (let x = -4; x < 250; x++) { const X = x0 + x, Y = y0 + y; if (X < 0 || X > 255 || Y < 0) continue; if (!pass) { if (on(x - 4, y - 3) || on(x - 2, y) || on(x + 2, y) || on(x, y - 2) || on(x, y + 2) || on(x - 2, y - 2)) cols[Y * W + X] = 0; } else if (on(x, y)) cols[Y * W + X] = !on(x, y - 1) ? 15 : y < 15 ? 14 : (x >> 1) + y & 1 ? 14 : 10; }
  for (let y = 0; y < 168; y++) for (let x = 0; x < 128; x++) px[y * 128 + x] = cols[y * W + x * 2];
  return px;
}

function main() {
  fs.writeFileSync(path.join(DIR, 'gfx.inc'), inc);
  const px = painting(), vram = new Uint8Array(12288);
  for (let i = 0; i < px.length; i += 2) vram[i >> 1] = px[i] << 4 | px[i + 1];
  const pic = process.argv.indexOf('--pictures');
  if (pic > 0) {
    const out = process.argv[pic + 1], rgb = A.DAY.map((v) => [(v >> 4 & 3) * 85, (v >> 2 & 3) * 85, (v & 3) * 85]);
    png(path.join(out, 'bj-loading.png'), 512, 384, (x, y) => PAL[px[(y >> 1) * 128 + (x >> 2)]]);
    png(path.join(out, 'bj-cast.png'), 8 * 80, Math.ceil(PICS.length / 8) * 80, (x, y) => { const g = PICS[Math.floor(y / 80) * 8 + Math.floor(x / 80)]; const v = g && g[Math.floor(y % 80 / 5)][Math.floor(x % 80 / 5)]; return v ? rgb[v] : rgb[2]; });
    png(path.join(out, 'bj-sign.png'), LW * 24, LH * 24, (x, y) => rgb[titlePix(x / 3 | 0, y / 3 | 0)]);
  }
  console.log(`land ${land.tiles.length}, title ${titleTiles.length}, last tile ${T_SPR} of 448; ${PICS.length} pictures; ${patterns.length} patterns, ${chordTable.length} chords; signs ${ROUTES.map((r) => r.need + '/' + r.signs).join(' ')}`);
  if (!fs.existsSync(path.join(DIR, 'game.asm'))) return;
  const { image, written, symbols } = assemble(fs.readFileSync(path.join(DIR, 'game.asm'), 'utf8'), { baseDir: DIR, fileName: 'game.asm', fill: 0 });
  let end = 65536; while (!written[end - 1]) end--;
  if (end > 0xf800) throw new Error('too long: ' + end.toString(16));
  const code = image.slice(0x6c00, end);
  fs.writeFileSync(path.join(DIR, 'game.bin'), code);
  fs.writeFileSync(path.join(DIR, 'game.sym'), [...symbols.entries()].sort((a, b) => a[1] - b[1]).map(([k, v]) => (v & 0xffff).toString(16).toUpperCase().padStart(4, '0') + ' ' + k).join('\n') + '\n');
  const t = K.writeTape(path.join(DIR, '..', 'bluejax'), DIR, 'BLUE JAX', vram, code, 0x6c00);
  console.log(`machine code ${code.length} bytes, up to &${end.toString(16).toUpperCase()}; tape ${t.toFixed(0)} s`);
}
module.exports = { SONGS, patterns, chordTable, ROUTES, land, verse, chorus, AT };
if (require.main === module) main();
