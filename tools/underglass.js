// Builds Under Glass: draws the glasshouse, the flowers, the name and the
// loading screen, works out the sky, the ripples, the sounds and the music,
// assembles tapes/underglass/game.asm and puts it all on one tape.
// Usage: node tools/underglass.js [--pictures folder] [--draw] [--no-tape]
'use strict';
const fs = require('fs');
const path = require('path');
const { assemble } = require('./asm.js');
const { png, writeTape, glyph, tileOf, PAL, BAYER, near, per, tone, hiss, fade, dbs } = require('./spaceattack.js');
const OUT = path.join(__dirname, '..', 'tapes', 'underglass'), DIR = OUT, ORG = 0x6000;

// ---- colours. The first four are the same above and in the water; a and e are the sky ----
const INK = '.dsnaeWyorpvgGtw';
const POTS = [0x00, 0x15, 0x2a, 0x17, 0x1b, 0x2f, 0x3f, 0x3c, 0x38, 0x31, 0x37, 0x23, 0x1c, 0x08, 0x39, 0x24];
const ink = (ch) => { const i = INK.indexOf(ch); if (i < 0) throw new Error('no such ink: ' + ch); return i; };
const RGB = POTS.map((c) => [(c >> 4 & 3) * 85, (c >> 2 & 3) * 85, (c & 3) * 85]);
// what a colour looks like in the pond: a little darker, never less blue
const WET = POTS.map((c) => { const r = c >> 4 & 3, g = c >> 2 & 3, b = c & 3; return Math.max(0, r - 1) << 4 | Math.max(0, g - 1) << 2 | Math.max(1, b); });
let seed = 1862; const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >>> 8) % n; };
const sky = (x, y) => ((x + y) & 1 ? 'a' : 'e');

class Sheet {
  constructor(w, h, fill = '.') { this.w = w; this.h = h; this.p = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => (typeof fill === 'function' ? fill(x, y) : fill))); }
  set(x, y, c) { x = Math.round(x); y = Math.round(y); if (c && x >= 0 && y >= 0 && x < this.w && y < this.h) this.p[y][x] = c; }
  get(x, y) { return (this.p[y] || '')[x] || '.'; }
  box(x0, y0, x1, y1, c) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, typeof c === 'function' ? c(x, y) : c); return this; }
  disc(cx, cy, r, c, sy = 1) { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) { const d = Math.hypot(x - cx, (y - cy) / sy); if (d <= r) this.set(x, y, typeof c === 'function' ? c(d / r, x, y) : c); } return this; }
  rows() { return this.p.map((r) => r.join('')); }
  tile(tx, ty) { return tileOf((x, y) => ink(this.get(tx * 8 + x, ty * 8 + y))); }
}

// ---------------------------------------------------------------------------
//  Sprites. Hettie Briggs, head gardener, with a copper kettle on her back
// ---------------------------------------------------------------------------
const TOP = ['.....yyyyy......', '....yyyyyyy.....', '....rrrrrrr.....', '..yyyyyyyyyyy...', '.....stt.t......', '.ww..tttttt.....', 'wtowGGtttt......', 'wtoGGGGGGG......', 'wtoGGWWGGttt....', 'wtoGGWWWG.......', 'www.GWWWG.......'];
const HET = (legs) => [...TOP, ...legs];
const flipV = (rows) => { const r = [...rows].reverse(); return r.filter((_, i) => i % 2 === 0); };
const FLY = HET(['....GGGGGG......', '....GGGGGG......', '.....G..GG......', '....ww...ww.....', '................']);
const wasp = (f) => ['................', f ? '....sWs.sWs.....' : '................', f ? '....sWWsWWs.....' : '................', f ? '.....sWsWs......' : '..ssss...ssss...', f ? '......sss.......' : '..sWWWs.sWWWs...', '...yy.yy.yyy....', '..y.yy.yy.y.y...', '.dy.yy.yy.yyyy..', '..y.yy.yy.yyy...', '...yy.yy.yy.....'];
const aphid = (f) => ['................', f ? '..sWWs..sWWs....' : '................', f ? '...sWWssWWs.....' : '.sWWWs..sWWWs...', f ? '....sWssWs......' : '..ssssssssss....', '....gggggg......', '..ggggGggggg....', '.ggGggggGg.g....', '.gggggGggggg....', '..gGgggggGg.....', '...d.d.d.d......'];
const snail = (f) => ['................', '....pppp........', '...pvvvvp...y.y.', '..pvppppvp..y.y.', '..pvpvvpvp..yy..', '..pvpvpvvp.tyty.', '..pvpvvvpp.tttt.', '...pvppppvttttt.', f ? '.ttttttttttttt..' : '..tttttttttttt..', f ? 'tttttttttttt....' : '.tttttttttttt...'];
const bfly = (f) => (f ? ['.ooo.......ooo..', 'oyyoo.d.d.ooyyo.', 'oyyyyo.d.oyyyyo.', 'oyyWyyodoyyWyyo.', '.oyyyyydyyyyyo..', '..oooyydyyooo...', '..ovvoydyovvo...', '..ovvo.d.ovvo...', '...oo..d..oo....'] : ['................', '.....o.d.o......', '.....yod.oy.....', '.....yyodyy.....', '.....oyydyo.....', '......oydo......', '......vodv......', '......vod.......', '.......d........']);
const centre = (rows) => { const w = Math.max(0, ...rows.map((r) => r.length)), l = (16 - w) >> 1, t = (16 - rows.length) >> 1; return Array.from({ length: 16 }, (_, y) => ('.'.repeat(l) + (rows[y - t] || '')).padEnd(16, '.')); };
const ball = () => { const s = new Sheet(12, 12); s.disc(5.5, 5.5, 5.9, (d, x, y) => (d > 0.9 ? 'd' : (x - 5) ** 2 + (y - 5) ** 2 < 4 || x + y < 3 || x - y > 7 || y - x > 7 ? 'd' : 'W')); return s.rows(); };
const puff = (r, c) => { const s = new Sheet(16, 16); for (let i = 0; i < 26; i++) { const a = rnd(628) / 100, d = r * (0.5 + rnd(50) / 100); s.set(7.5 + d * Math.cos(a), 7.5 + d * Math.sin(a), c[rnd(c.length)]); } return s.rows(); };
const SPR = {
  NONE: [],                                          // tile 0 is nothing at all
  STAND: HET(['....GGGGG.......', '....GGGGG.......', '....GG.GG.......', '....GG.GG.......', '....www.www.....']),
  WALK: HET(['....GGGGGG......', '....GGGGGG......', '...GG...GG......', '..GGG...GG......', '..ww.....www....']),
  FLY, FLY1: HET(['....GGGGG.......', '....GGGGGG......', '....G..GG.......', '...ww..ww.......', '................']),
  STUN: ['................', '................', '..y....y....y...', '....yy..........', '..yyyyyyyyy.....', '....rrrrr....y..', '....yyyyy.......', '....ttttt.......', '...tdtdtt.......', '.GGGtttt.GGG....', '..GGGGGGGGG.....', '...GWWWWG.......', '...GWWWGGG......', '..GGG..GGG......', '..ww....ww......', '................'],
  GHOST: flipV(FLY.slice(0, 15)),                     // what the pond makes of her
  DROP: ['.W.', 'WnW', 'nnn', '.n.'], SPRAY: ['.Wn..n', 'WWnn.W', '.nWnn.', 'n..W..'], SPLASH: ['..n..W..n...', 'W..n..n..W..', '..W.nn.W....', '.nnWnnWnn...'], SPLASH1: ['n....W....n.', '...n....W...', '.W..n..n...W', '............'],
  APHID: aphid(0), APHID1: aphid(1), SNAIL: snail(0), SNAIL1: snail(1), WASP: wasp(0), WASP1: wasp(1), BFLY: bfly(0), BFLY1: bfly(1), BALL: ball(),
  PUFF: puff(5, 'Wsn'), PUFF1: puff(7.5, 'sn'),
};
const names = Object.keys(SPR), tiles = [], first = {};
for (const n of names) { const s = new Sheet(16, 16), full = SPR[n].length === 16 ? SPR[n] : /GHOST|SNAIL/.test(n) ? null : centre(SPR[n]); const rows = full || (n === 'GHOST' ? [...SPR[n], ...Array(16 - SPR[n].length).fill('')] : [...Array(16 - SPR[n].length).fill(''), ...SPR[n]]); s.p = rows.map((r) => [...r.padEnd(16, '.')]); for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) tiles.push(s.tile(x, y)); }
const add = (name, sheet, tx = 0, ty = 0) => { if (name) first[name] = tiles.length; tiles.push(sheet.tile(tx, ty)); };
const small = (name, rows) => { const s = new Sheet(8, 8); rows.forEach((r, y) => [...r].forEach((c, x) => s.set(x, y, c))); add(name, s); };
// ---- the bar ----
small('HAT', ['..yyy...', '.yyyyy..', '.rrrrr..', 'yyyyyyy.', '........']);
small('TANK', ['ssssssss', 'WnWnnnnW', 'nnnnnnnn', 'nnnnnnnn', 'nnnnnnnn', 'ssssssss']);
small('TANKH', ['ssssssss', 'WnWn....', 'nnnn....', 'nnnn....', 'nnnn....', 'ssssssss']);
small('TANKE', ['ssssssss', '........', '........', '........', '........', 'ssssssss']);
const T_FONT = tiles.length; for (let i = 0; i < 64; i++) { const g = glyph(String.fromCharCode(32 + i)); tiles.push(tileOf((x, y) => (g[y] >> (7 - x) & 1 ? (y < 4 ? 6 : 7) : 0))); }

// ---------------------------------------------------------------------------
//  Plants. The left half is drawn, IRIS mirrors the right one
// ---------------------------------------------------------------------------
const half = (name, f) => { const s = new Sheet(8, 8, sky); s.box(0, 0, 7, 7, f); add(name, s); };
half('POT', (x, y) => (y < 3 ? (x > 0 ? (y === 0 ? 't' : 'o') : null) : x > 1 + (y >> 2) ? (x < 4 ? 't' : 'o') : null));
half('STALK', (x, y) => (x === 7 ? 'g' : x === 6 ? 'G' : (y & 7) === 3 && x > 3 ? 'G' : null));
half('TIPA', (x, y) => (y > 3 ? (x === 7 ? 'g' : x === 6 ? 'G' : y === 4 && x > 3 ? 'g' : y === 5 && x === 4 ? 'G' : null) : null));
half('TIPB', (x, y) => (x === 7 ? 'g' : x === 6 && y > 0 ? 'G' : (y === 1 || y === 2) && x > 2 + y ? 'g' : y === 3 && x === 5 ? 'G' : null));
{ const s = new Sheet(16, 8, sky); s.box(0, 0, 15, 7, (x, y) => { if (x === 15) return 'g'; if (x === 14) return 'G'; const e = 3.4 * Math.sin(Math.min(1, (x + 1.5) / 14) * Math.PI) ** 0.7; return y <= e && y >= 0 ? (y === 0 ? 'g' : y === 1 && x % 4 === 1 ? 'g' : 'G') : null; }); add('LEAF', s, 0, 0); add(null, s, 1, 0); }
// the flowers: a bud and a half-open one of two tiles across, and the open one of four
const KINDS = [['daisy', 12, 'W', 's', 'y', 'o'], ['dahlia', 16, 'p', 'r', 'v', 'y'], ['sunflower', 20, 'y', 'o', 'w', 'o'], ['aster', 24, 'v', 'p', 'y', 'W'], ['marigold', 9, 'o', 'r', 'y', 'r'], ['peony', 8, 'r', 'p', 'W', 'y']];
function flower([, n, c1, c2, heart, dot], R, inner) {
  const s = new Sheet(32, 32, sky);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const dx = x - 15.5, dy = y - 15.5, d = Math.hypot(dx, dy) / R, a = Math.atan2(dy, dx), k = Math.abs(Math.cos(a * n / 2)), k2 = Math.abs(Math.sin(a * n / 2));
    let c = null;
    if (d < 0.74 + 0.26 * k) c = k > 0.32 ? c1 : c2;
    if (d < 0.5 + 0.2 * k2) c = k2 > 0.4 ? c2 : c1;
    if (d < inner + 0.05) c = c2; if (d < inner) c = (x + y * 3) % 4 === 1 ? dot : heart;
    s.set(x, y, c);
  }
  return s;
}
for (const [i, k] of KINDS.entries()) {
  const bud = new Sheet(16, 16, sky), mid = new Sheet(16, 16, sky);
  bud.disc(7.5, 8, 4.6, (d, x) => (d > 0.8 ? k[3] : Math.abs(x - 7.5) < 2 ? k[2] : k[3]), 1.3).box(4, 10, 11, 13, (x, y) => (Math.abs(x - 7.5) < 15 - y ? 'G' : null)).box(6, 12, 9, 15, (x) => (x === 7 || x === 8 ? 'g' : 'G'));
  mid.box(0, 0, 15, 11, (x, y) => { const u = Math.abs(x - 7.5), top = 1 + ((u * 2 | 0) % 5) * 0.8; return y >= top && u < 7.6 - Math.max(0, y - 5) * 0.75 ? ((u | 0) % 3 === 1 ? k[3] : k[2]) : null; }).box(5, 10, 10, 13, 'G').box(6, 12, 9, 15, (x) => (x === 7 || x === 8 ? 'g' : 'G'));
  first['BLOOM' + i] = tiles.length;
  for (const s of [bud, mid]) for (const y of [0, 1]) add(null, s, 0, y);
  const open = flower(k, 16, [0.3, 0.2, 0.45, 0.24, 0.2, 0.16][i]); for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) add(null, open, x, y);
}
// ---- shelves of white iron, the stone edge, and the water between ----
{ const s = new Sheet(24, 8, sky); s.box(0, 0, 23, 7, (x, y) => (y === 0 ? 'W' : y === 1 ? 's' : y === 2 ? 'd' : x < 8 ? (Math.abs(Math.hypot(x, y - 2) - 5) < 0.8 ? 'W' : x === 0 ? 's' : null) : x < 16 ? (y === 3 + Math.abs((x & 7) - 3.5 | 0) ? 'W' : null) : null)); add('SHELFL', s, 0); add('SHELF', s, 1); }
{ const s = new Sheet(24, 8); s.box(0, 0, 7, 7, (x, y) => (y === 0 ? 's' : y === 7 || x === 7 ? '.' : (x * 3 + y * 5) % 7 < 2 ? 's' : 'd')).box(8, 0, 15, 7, (x, y) => (y === 0 ? 's' : y === 7 ? '.' : (x * 3 + y * 5) % 7 < 2 ? 's' : 'd')).box(16, 0, 23, 7, (x, y) => (y < 2 ? '.' : y === 2 ? ((x & 7) < 5 ? 's' : 'n') : y === 5 && (x & 7) > 4 ? 's' : 'n')); add('STONE', s, 0); add('STONE1', s, 1); add('WATER', s, 2); }

// ---------------------------------------------------------------------------
//  Pictures to tiles: the same tile, also mirrored, is used again
// ---------------------------------------------------------------------------
const px = (t) => t.flatMap((b) => [b >> 4, b & 15]), un = (p) => { const b = []; for (let i = 0; i < 64; i += 2) b.push(p[i] << 4 | p[i + 1]); return b; };
// the checks of the sky come out the other way round in a mirror; it is the same sky
const flips = (t) => { const p = px(t), h = p.map((_, i) => p[(i & 56) | (7 - (i & 7))]), v = (q) => q.map((_, i) => q[(56 - (i & 56)) | (i & 7)]); return [p, h, v(p), v(h)]; };
const same = (q) => q.map((c, i) => (c === 4 || c === 5 ? 4 : c)).join();
const seen = new Map();
function cut(sheet) {
  const map = [];
  for (let y = 0; y < sheet.h >> 3; y++) for (let x = 0; x < sheet.w >> 3; x++) {
    const t = sheet.tile(x, y), f = flips(t); let hit; if (t.every((b) => !b)) { map.push(0x8000); continue; }
    for (let i = 0; i < 4 && hit === undefined; i++) { const k = same(f[i]); if (seen.has(k)) hit = seen.get(k) | i << 9; }
    if (hit === undefined) { hit = tiles.length; seen.set(same(px(t)), hit); tiles.push(t); }
    map.push(hit);
  }
  return map;
}
// ---- the glasshouse: rows 2 to 18. A great dome between two lower wings ----
const house = new Sheet(256, 136, sky);
const iron = (x, y, c) => house.set(x, y, c);
for (let x = 0; x < 256; x++) {
  const u = Math.abs(x - 127.5);
  for (let y = 0; y < 136; y++) {
    const dome = Math.hypot(u, (y - 100) * 1.02), wing = Math.hypot(u - 127.5, (y - 100) * 0.9);
    if (Math.abs(dome - 97) < 1.3) iron(x, y, 'W'); else if (Math.abs(dome - 100) < 1.2) iron(x, y, 's');
    else if (y < 100 && dome < 96 && Math.abs(dome - 50) < 0.8) iron(x, y, 's');
    else if (dome > 101 && Math.abs(wing - 60) < 0.9 && y < 100) iron(x, y, 's');
  }
}
for (let i = 1; i < 6; i++) { const a = i * Math.PI / 12 + Math.PI / 24 * 0; for (const m of [-1, 1]) for (let r = 50; r < 96; r += 0.4) iron(127.5 + m * r * Math.cos(a), 100 - r * Math.sin(a) / 1.02, 's'); }
house.box(0, 100, 255, 103, (x, y) => (y === 100 ? 'W' : y === 103 ? 'd' : 's'));
for (let x = 31; x < 256; x += 32) house.box(x, 104, x + 1, 135, (a) => (a & 1 ? 's' : 'd'));
const G_HOUSE = cut(house);
// ---- the name, in stained glass: ten panes in lead ----
const LETTERS = { U: ['##...##', '##...##', '##...##', '##...##', '##...##', '##...##', '.#####.'], N: ['##...##', '###..##', '####.##', '##.####', '##..###', '##...##', '##...##'], D: ['#####..', '##..##.', '##...##', '##...##', '##...##', '##..##.', '#####..'], E: ['#######', '##.....', '##.....', '#####..', '##.....', '##.....', '#######'], R: ['######.', '##...##', '##...##', '######.', '##.##..', '##..##.', '##...##'],
  G: ['.#####.', '##...##', '##.....', '##..###', '##...##', '##...##', '.#####.'], L: ['##.....', '##.....', '##.....', '##.....', '##.....', '##.....', '#######'], A: ['..###..', '.##.##.', '##...##', '##...##', '#######', '##...##', '##...##'], S: ['.######', '##.....', '##.....', '.#####.', '.....##', '.....##', '######.'] };
const name = new Sheet(160, 64), PANES = ['Gg', 'vp', 'nG', 'ro', 'Gg', 'vp', 'Gg', 'or', 'nG', 'vp'];
['UNDER', 'GLASS'].forEach((word, r) => [...word].forEach((ch, i) => {
  const X = i * 32, Y = r * 32, [c1, c2] = PANES[r * 5 + i];
  name.box(X, Y, X + 31, Y + 31, (x, y) => { const u = x - X, v = y - Y; if (u === 0 || v === 0 || u === 31 || v === 31) return 's'; if (u === 1 || v === 1 || u === 30 || v === 30) return '.'; const d = Math.hypot(u - 15.5, v - 15.5); return Math.abs(d - 14.5) < 0.7 ? '.' : d > 14.5 ? c2 : c1; });
  LETTERS[ch].forEach((row, j) => [...row].forEach((c, k) => { if (c === '#') name.box(X + 6 + k * 3, Y + 6 + j * 3, X + 8 + k * 3, Y + 8 + j * 3, (x, y) => (y < Y + 13 ? 'W' : y < Y + 20 && (x + y) & 1 ? 'W' : 'y')); }));
}));
const G_NAME = cut(name);
if (tiles.length > 448) throw new Error(`${tiles.length} tiles, and there is room for 448`);

// ---------------------------------------------------------------------------
//  The sky: eleven colours from the roof to the ground, for nine times of day.
//  Between two of them the glass mixes a third.
// ---------------------------------------------------------------------------
const SKIES = [
  '06 07 07 0B 0B 1B 1F 1F 2F 2F 3F', '06 07 0B 0B 1B 1B 1F 2F 2F 3F 3F', '06 06 0B 0B 1B 1B 2F 2F 3F 3F 3E', '02 06 06 1B 1B 2B 2F 2F 3E 3E 3D', '02 02 06 17 17 2B 2B 3A 3A 39 3D',
  '01 02 12 12 22 26 36 35 39 38 3C', '01 01 02 12 12 21 31 31 35 34 38', '01 01 01 02 02 12 11 21 21 30 34', '00 00 01 01 01 01 02 02 12 11 20',
].map((l) => l.split(' ').map((h) => parseInt(h, 16)));

// ---------------------------------------------------------------------------
//  Rooms: shelves [row, column, length], pots [row of the shelf, column, height, flower]
// ---------------------------------------------------------------------------
const FLOOR = 19, A = 1, N = 2, W = 3, B = 4;       // greenfly, snail, wasp, ball
const ROOMS = [
  { name: 'THE POTTING SHED', pace: 62, every: 250, pests: [A, A, A, A], shelves: [[13, 11, 10]], pots: [[19, 3, 4, 0], [19, 27, 4, 0], [13, 15, 3, 2]] },
  { name: 'THE FERNERY', pace: 62, every: 220, pests: [A, N, A, N], shelves: [[12, 0, 6], [12, 26, 6]], pots: [[12, 2, 3, 1], [12, 28, 3, 1], [19, 7, 5, 3], [19, 23, 5, 3]] },
  { name: 'THE STEPS', pace: 62, every: 210, pests: [A, N, W, A], shelves: [[15, 11, 4], [11, 18, 6]], pots: [[19, 2, 6, 2], [19, 6, 4, 4], [15, 12, 4, 0], [11, 20, 3, 5], [19, 27, 5, 2]] },
  { name: 'THE PALM HOUSE', pace: 66, every: 200, pests: [A, W, N, A], shelves: [[11, 0, 5], [14, 11, 10], [11, 27, 5]], pots: [[11, 1, 3, 4], [11, 29, 3, 4], [14, 12, 4, 1], [14, 18, 4, 1], [19, 7, 4, 0], [19, 23, 4, 0]] },
  { name: 'THE LONG SHELF', pace: 60, every: 190, pests: [N, B, A, W], shelves: [[16, 3, 5], [16, 24, 5], [12, 10, 12]], pots: [[16, 4, 5, 2], [16, 26, 5, 2], [12, 11, 4, 5], [12, 15, 2, 3], [12, 19, 4, 5]] },
  { name: 'THE HANGING ROOM', pace: 70, every: 180, pests: [A, W, A, N], shelves: [[13, 0, 4], [10, 6, 6], [10, 20, 6], [13, 28, 4], [16, 13, 6]], pots: [[13, 1, 4, 3], [10, 8, 3, 0], [10, 22, 3, 0], [13, 29, 4, 3], [16, 15, 6, 2], [19, 5, 3, 4], [19, 25, 3, 4]] },
  { name: 'THE TALL HOUSE', pace: 70, every: 170, pests: [W, B, N, A], shelves: [[12, 4, 4], [12, 24, 4], [15, 12, 8]], pots: [[12, 5, 4, 1], [12, 25, 4, 1], [15, 13, 6, 5], [15, 17, 4, 5], [19, 1, 7, 2], [19, 29, 7, 2]] },
  { name: 'THE SHOW HOUSE', pace: 74, every: 160, pests: [W, B, A, N], shelves: [[10, 0, 4], [10, 14, 4], [10, 28, 4], [14, 5, 5], [14, 22, 5]], pots: [[10, 1, 3, 0], [10, 15, 3, 5], [10, 29, 3, 4], [14, 6, 5, 1], [14, 24, 5, 3], [19, 2, 3, 2], [19, 28, 3, 2]] },
];
for (const r of ROOMS) {      // is there room for every plant?
  const used = Array.from({ length: 24 }, () => Array(32).fill(null)), take = (y, x, w) => { if (y < 2 || x < 0 || x > 31 || used[y][x]) throw new Error(`${r.name}: ${w} does not fit at ${y},${x} (${used[y] && used[y][x]})`); used[y][x] = w; };
  for (const [y, x, n] of r.shelves) for (let i = 0; i < n; i++) take(y, x + i, 'shelf');
  r.pots.forEach(([y, x, h], i) => { if (y === FLOOR ? x > 8 && x < 22 : !r.shelves.some(([a, b, n]) => a === y && x >= b && x + 1 < b + n)) throw new Error(`${r.name}: pot ${i} stands on nothing`); for (let k = 0; k <= h + 4; k++) for (let c = -1; c < 3; c++) take(y - 1 - k, x + c, 'plant ' + i); });
  if (r.pots.length > 8) throw new Error('too many pots');
}

// ---------------------------------------------------------------------------
//  Sound
// ---------------------------------------------------------------------------
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
const notes = (list, len, vol) => list.flatMap((n) => tone(len, () => (n ? midi(n) : 20), (i) => (n ? Math.max(0, vol - Math.floor(i / 2)) : 0)));
const mix = (a, b) => a.map((x, i) => (i & 1 && b[i] ? b[i] : x));
const SFX = {
  JET: hiss(3, (i) => 3 + i, (i) => 6 - i), SPRAY: hiss(7, (i) => 1 + i, fade(10)), DRINK: tone(4, (i) => 300 + i * 90, () => 8), SPLOSH: mix(hiss(26, (i) => 8 + i / 2, fade(14)), tone(26, (i) => 240 - i * 6, fade(12))),
  GROW: notes([79, 84], 3, 11), BUD: notes([76, 79, 84], 3, 12), BLOOM: notes([72, 76, 79, 84, 88, 91, 96, 96], 4, 14), BLOOM2: notes([60, 64, 67, 72, 76, 79, 84, 84], 4, 11),
  CHEW: hiss(8, (i) => 20 - (i & 2) * 5, (i) => (i & 3 ? 7 : 0)), SQUASH: mix(tone(12, (i) => 900 - i * 60, fade(13)), hiss(12, () => 9, fade(10))), KNOCK: tone(6, (i) => 170 - i * 9, fade(12)),
  STING: tone(40, (i) => 900 * Math.pow(0.95, i) * (i & 2 ? 1 : 1.2), fade(14)), CATCH: notes([88, 91, 95, 100, 95, 100], 3, 13), LIFE: notes([67, 71, 74, 79, 74, 79, 83, 83], 5, 13),
  CLEAR: notes([67, 71, 74, 79, 78, 74, 79, 83, 86, 86, 86], 6, 14), CLEAR2: notes([59, 62, 67, 71, 69, 66, 67, 74, 79, 79, 79], 6, 11), GLASS: mix(tone(26, (i) => 3200 - (i * 977 % 1500), fade(12)), hiss(26, () => 1, fade(12))),
  OVER: notes([74, 71, 67, 66, 62, 59, 55, 55, 55], 9, 13), OVER2: notes([55, 55, 52, 52, 50, 50, 43, 43, 43], 9, 12), TICK: tone(3, () => 1900, () => 9),
};
// A music box and a small parlour band. Sixteen steps to the bar, eight bars
const FIRST = 33, note = (m) => { if (m < FIRST || m > FIRST + 63) throw new Error('note ' + m); return m - FIRST + 2; };
function tune(chords, run, melody, drums, beat) {
  const lead = Array(128).fill(0), bass = [], r = []; for (const [s, m] of melody) lead[s] = note(m);
  for (let s = 0; s < 128; s++) { const ch = chords[s >> 3], k = run[s & 15], b = beat[s & 15]; r.push(note(ch[k & 3] + (k & 4 ? 24 : 12))); bass.push(b ? note(ch[0] - 12 + (b === 2 ? 12 : b === 3 ? 7 : 0)) : 0); }
  return [...lead, ...bass, ...drums, ...r];
}
const G = [55, 59, 62, 67], Em = [52, 59, 64, 67], C = [48, 60, 64, 67], D7 = [50, 57, 60, 66], Am = [45, 57, 60, 64], Bm = [47, 59, 62, 66], Cm = [48, 60, 63, 67], B7 = [47, 57, 63, 66], E7 = [52, 56, 62, 68];
const DAY = tune([G, G, Bm, Em, C, G, Am, D7, G, B7, Em, C, G, D7, G, G], [0, 5, 2, 5, 1, 6, 2, 5, 0, 5, 2, 7, 1, 6, 3, 5],
  [[0, 83], [3, 81], [4, 79], [8, 74], [12, 79], [14, 81], [16, 78], [19, 79], [20, 81], [24, 79], [30, 76], [32, 76], [35, 79], [36, 84], [40, 83], [44, 79], [48, 81], [52, 84], [56, 78], [60, 81], [62, 74],
    [64, 83], [67, 81], [68, 79], [72, 81], [75, 78], [76, 75], [80, 76], [84, 83], [88, 84], [91, 83], [92, 81], [94, 79], [96, 83], [100, 79], [104, 81], [107, 79], [108, 78], [112, 79], [118, 74], [120, 79], [124, 86]],
  [1, 0, 3, 0, 2, 0, 3, 0, 1, 0, 3, 3, 2, 0, 3, 3], [1, 0, 0, 0, 3, 0, 0, 0, 1, 0, 0, 2, 3, 0, 2, 0]);
const DUSK = tune([Em, Em, C, G, Am, Em, B7, B7, Em, E7, Am, Cm, G, B7, Em, B7], [0, 5, 2, 6, 1, 5, 2, 6, 3, 5, 2, 6, 1, 5, 7, 6],
  [[0, 79], [3, 78], [4, 76], [8, 83], [14, 81], [16, 79], [22, 76], [24, 74], [28, 79], [32, 84], [35, 83], [36, 81], [40, 79], [44, 76], [48, 75], [52, 78], [56, 81], [60, 83], [62, 78],
    [64, 79], [67, 78], [68, 76], [72, 80], [76, 83], [80, 84], [84, 81], [88, 84], [91, 87], [92, 84], [96, 83], [100, 79], [104, 78], [108, 75], [112, 76], [118, 71], [120, 75], [124, 78]],
  [1, 0, 3, 3, 2, 0, 3, 3, 1, 3, 1, 3, 2, 3, 2, 3], [1, 0, 1, 0, 2, 0, 1, 0, 1, 0, 1, 0, 3, 0, 2, 0]);
const periods = Array.from({ length: 64 }, (_, i) => per(midi(FIRST + i)));

// ---------------------------------------------------------------------------
const dw = (a) => { let s = ''; for (let i = 0; i < a.length; i += 16) s += '        dw ' + a.slice(i, i + 16).join(',') + '\n'; return s; };
let inc = '; Made by tools/underglass.js. Change the drawings, rooms, sounds and music there.\n';
names.forEach((n, i) => { inc += `S_${n} equ ${i}\n`; });
for (const [k, v] of Object.entries(first)) inc += `T_${k} equ ${v}\n`;
inc += `T_FONT equ ${T_FONT}\nN_TILES equ ${tiles.length}\nN_ROOMS equ ${ROOMS.length}\n`;
inc += 'pots:   db ' + POTS.join(',') + '\nwetpots: db ' + WET.join(',') + '\n';
inc += 'g_tiles:\n' + dbs(tiles.flat()) + '\ng_house:\n' + dw(G_HOUSE) + 'g_name:\n' + dw(G_NAME) + 'g_skies:\n' + dbs(SKIES.flat(), 11) + '\n';
inc += 'rooms:  dw ' + ROOMS.map((_, i) => 'room' + i).join(',') + '\n';
ROOMS.forEach((r, i) => { inc += `room${i}:  db ${r.pace},${r.every},${r.pests.join(',')}\n        db "${r.name}",0\n` + r.shelves.map((s) => `        db ${s.join(',')}\n`).join('') + '        db 255\n' + r.pots.map((s) => `        db ${s.join(',')}\n`).join('') + '        db 255\n'; });
for (const [n, fr] of Object.entries(SFX)) inc += `x_${n.toLowerCase()}:\n` + dbs(fr.flatMap(([p, v]) => [p & 255, p >> 8, v]).concat([0, 0, 255]), 18) + '\n';
inc += 'm_day:\n' + dbs(DAY) + '\nm_dusk:\n' + dbs(DUSK) + '\nm_notes:\n' + dw(periods);
const wave = (f) => Array.from({ length: 256 }, (_, i) => Math.round(f(i * Math.PI / 128)) & 255);
const PAGES = [wave((a) => 127 * Math.sin(a)), wave((a) => 1.6 * Math.sin(a) + 0.9 * Math.sin(3 * a + 1)), wave((a) => 0.9 * Math.sin(2 * a)), wave((a) => 3.4 * Math.sin(a) + 2.4 * Math.sin(3 * a + 1)), wave((a) => 2 * Math.sin(2 * a))];

// ---------------------------------------------------------------------------
//  The loading screen: MODE 3, 128 x 192, the colours after power-on
// ---------------------------------------------------------------------------
function painting() {
  const Wd = 128, H = 192, p = new Uint8Array(Wd * H), set = (X, y, c) => { const x = X >> 1; y = Math.round(y); if (x >= 0 && x < Wd && y >= 0 && y < 166) p[y * Wd + x] = c; };
  const T = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.47) * 80;
  for (let y = 0; y < 166; y++) for (let x = 0; x < Wd; x++) { const k = Math.min(1, y / 120), t = T(x, y); p[y * Wd + x] = near(40 + 215 * k * k + t, 40 + 130 * k ** 3 + t, 150 - 60 * k + t); }
  // the dome against the evening, and all of it again in the water
  const dome = []; for (let a = 0; a <= 180; a += 0.4) { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); dome.push([128 + 104 * c, 122 - 92 * s, 15], [128 + 106 * c, 122 - 94 * s, 7], [128 + 58 * c, 122 - 52 * s, 15]); }
  for (let i = 1; i < 8; i++) for (let r = 0.56; r < 1; r += 0.006) { const a = i * Math.PI / 8; dome.push([128 + 104 * r * Math.cos(a), 122 - 92 * r * Math.sin(a), 7]); }
  for (let x = 0; x < 256; x += 2) dome.push([x, 121, 15], [x, 122, 7]); for (const [x, y, c] of dome) set(x, y, c);
  const bloom = (X, Y, R, n, c1, c2, heart, inner) => { for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x += 2) { const d = Math.hypot(x, y) / R, a = Math.atan2(y, x), k = Math.abs(Math.cos(a * n / 2)); if (d > 0.76 + 0.24 * k) continue; set(X + x, Y + y, d < inner ? ((x >> 1) + y) & 1 ? heart : 0 : d > 0.7 + 0.24 * k ? 0 : d < 0.5 + 0.2 * (1 - k) ? (k > 0.6 ? c1 : c2) : k > 0.34 ? c1 : c2); } };
  const stem = (X, y0, y1) => { for (let y = y0; y < y1; y++) for (let x = -2; x < 3; x += 2) set(X + x, y, x < 0 ? 4 : 12); };
  const leaf = (X, Y, m) => { for (let i = 0; i < 26; i += 2) for (let j = 0; j < 9 * Math.sin((i + 2) / 28 * Math.PI); j++) set(X + m * i, Y + j, j ? 4 : 12); };
  for (const [x, y, l] of [[44, 84, 100], [214, 70, 92]]) { stem(x, y, 122); leaf(x + 2, l, 1); leaf(x - 2, l + 9, -1); }
  bloom(44, 70, 27, 16, 11, 10, 14, 0.2); bloom(214, 58, 30, 20, 14, 6, 0, 0.42);
  const COL = { y: 14, r: 10, t: 14, s: 7, w: 6, o: 10, G: 4, W: 15, g: 12, n: 9, d: 8, p: 11, v: 3 };
  const stamp = (rows, X, Y, s, flip) => { const w = Math.max(...rows.map((r) => r.length)), at = (a, b) => ((rows[b] || '')[a] || '.'); for (let j = -1; j <= rows.length; j++) for (let i = -1; i <= w; i++) { const c = at(i, j), edge = c === '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => at(i + a, j + b) !== '.'); if (c === '.' && !edge) continue; for (let v = 0; v < s; v++) for (let u = 0; u < s; u += 2) set(X + (flip ? w - 1 - i : i) * s + u, Y + j * s + v, edge ? 0 : COL[c]); } };
  stamp(FLY.map((r) => r.slice(0, 13)), 104, 50, 4); stamp(SPR.BFLY1, 170, 88, 2);
  for (const [x, y] of [[112, 116], [122, 119], [106, 120], [130, 113]]) { set(x, y, 13); set(x, y + 1, 15); set(x + 2, y + 1, 13); }
  // the pond: every second line, upside down, a little to the left and right
  const top = p.slice(); for (let i = 0; i < 34; i++) { const y = 130 + i, from = 120 - i * 3, sh = Math.round(1.6 * Math.sin(i * 0.9)); for (let x = 0; x < Wd; x++) { const c = top[Math.max(0, from) * Wd + Math.min(127, Math.max(0, x + sh))]; p[y * Wd + x] = { 15: 13, 14: 6, 10: 2, 11: 3, 12: 5, 7: 9, 6: 2, 13: 9 }[c] ?? c; } }
  for (let y = 123; y < 130; y++) for (let x = 0; x < Wd; x++) p[y * Wd + x] = y === 123 ? 7 : (x * 3 + y * 5) % 7 < 2 ? 7 : 8;
  // the name in its panes, and the pattern of the house along the top
  ['UNDER', 'GLASS'].forEach((word, r) => [...word].forEach((ch, i) => { const X = 4 + r * 128 + i * 24, c = [4, 3, 5, 2, 4, 3, 4, 2, 5, 3][r * 5 + i]; for (let y = 3; y < 32; y++) for (let x = 0; x < 24; x += 2) set(X + x, y, y === 3 || y === 31 || x === 0 ? 7 : c); LETTERS[ch].forEach((row, j) => [...row].forEach((q, k) => { if (q === '#') for (let v = 0; v < 3; v++) for (let u = 0; u < 3; u++) set(X + 3 + k * 2.6 + u, 7 + j * 3 + v, j < 4 ? 15 : 14); })); }));
  for (let y = 143; y < 166; y++) for (let x = 44; x < 212; x += 2) set(x, y, y === 143 || y === 165 || x < 46 || x > 208 ? 14 : 4);
  ['HALLIWELL', 'DAUGHTER'].forEach((l, r) => [...l].forEach((ch, i) => glyph(ch).forEach((bits, y) => { for (let b = 0; b < 8; b++) if (bits >> (7 - b) & 1) set((r ? 68 : 56) + i * 16 + b * 2, 146 + r * 10 + y, 15); })));
  // the & of the family, drawn by hand: the letters of the ROM are too stiff for it
  ['.##...', '#..#..', '.##...', '##.#.#', '#..##.', '.##.##'].forEach((q, y) => [...q].forEach((c, x) => { if (c === '#') set(50 + x * 2, 157 + y, 14); }));
  return p;
}

function main() {
  fs.writeFileSync(path.join(DIR, 'gfx.inc'), inc); fs.writeFileSync(path.join(DIR, 'waves.inc'), dbs(PAGES.flat()) + '\n');
  const pic = process.argv.indexOf('--pictures');
  if (pic > 0) {
    const dir = process.argv[pic + 1], p = painting(); png(path.join(dir, 'ug-loading.png'), 512, 384, (x, y) => PAL[p[(y >> 1) * 128 + (x >> 2)]]);
    const n = Math.ceil(tiles.length / 32), at = (x, y) => { const t = tiles[(y >> 3) * 32 + (x >> 3)]; if (!t) return 0; const b = t[(y & 7) * 4 + ((x & 7) >> 1)]; return x & 1 ? b & 15 : b >> 4; };
    png(path.join(dir, 'ug-tiles.png'), 1024, n * 32, (x, y) => RGB[at(x >> 2, y >> 2)]); png(path.join(dir, 'ug-house.png'), 768, 408, (x, y) => RGB[ink(house.get(Math.floor(x / 3), Math.floor(y / 3)))]);
    const cast = new Sheet(16 * 8, 16 * Math.ceil(names.length / 8)); names.forEach((nm, i) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const t = tiles[i * 4 + (y >> 3) * 2 + (x >> 3)], b = t[(y & 7) * 4 + ((x & 7) >> 1)]; cast.set((i % 8) * 16 + x, (i >> 3) * 16 + y, INK[x & 1 ? b & 15 : b >> 4]); } });
    png(path.join(dir, 'ug-cast.png'), cast.w * 5, cast.h * 5, (x, y) => RGB[ink(cast.get(Math.floor(x / 5), Math.floor(y / 5)))]);
  }
  console.log(`tiles: ${tiles.length} of 448`);
  if (process.argv.includes('--draw')) return;
  const { image, written, symbols } = assemble(fs.readFileSync(path.join(DIR, 'game.asm'), 'utf8'), { baseDir: DIR, fileName: 'game.asm', fill: 0 });
  let end = 0xe800; while (!written[end - 1]) end--; if (written[0xe800]) throw new Error('the game runs into its variables');
  const code = image.slice(ORG, end); fs.writeFileSync(path.join(DIR, 'game.bin'), code);
  fs.writeFileSync(path.join(DIR, 'game.sym'), [...symbols.entries()].sort((a, b) => a[1] - b[1]).map(([k, v]) => (v & 0xffff).toString(16).toUpperCase().padStart(4, '0') + ' ' + k).join('\n') + '\n');
  if (process.argv.includes('--no-tape')) { console.log(`machine code ${code.length} bytes, up to &${end.toString(16)}`); return; }
  const p = painting(), vram = new Uint8Array(12288); for (let i = 0; i < p.length; i += 2) vram[i >> 1] = p[i] << 4 | p[i + 1];
  const t = writeTape(OUT, DIR, 'UNDER GLASS', vram, code, ORG); console.log(`machine code ${code.length} bytes; tape ${t.toFixed(0)} s`);
}
module.exports = { ROOMS, KINDS };
if (require.main === module) main();
