// Builds Astroman for the Aurora, after Peter Negenborn's own web game: draws
// the astronaut, the rocket, the visitors and five planets, makes the sounds
// and the music, assembles tapes/astroman/game.asm and puts it on one tape.
// Usage: node tools/astroman.js [--pictures folder] [--draw] [--no-tape]
'use strict';
const fs = require('fs');
const path = require('path');
const { assemble } = require('./asm.js');
const { png, writeTape, glyph, tileOf, PAL, BAYER, near, per, tone, hiss, fade, dbs } = require('./spaceattack.js');
const OUT = path.join(__dirname, '..', 'tapes', 'astroman'), DIR = OUT, ORG = 0x6000;

// ---- colours: a and e are the sky, the last four belong to the planet ----
const INK = '.Wsdaeroycbmghkq';
const POTS = [0x00, 0x3f, 0x2a, 0x15, 0x01, 0x01, 0x30, 0x34, 0x3c, 0x1f, 0x17, 0x33, 0x2b, 0x16, 0x01, 0x1b];
const ink = (ch) => { const i = INK.indexOf(ch); if (i < 0) throw new Error('no such ink: ' + ch); return i; };
const rgb = (c) => [(c >> 4 & 3) * 85, (c >> 2 & 3) * 85, (c & 3) * 85], RGB = POTS.map(rgb);
let seed = 1969; const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >>> 8) % n; };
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
//  Sprites
// ---------------------------------------------------------------------------
const HEAD = ['................', '.....sWWWs......', '....sWWWWWs.....', '....WWbbcbs.....', '....WWbccbs.....', '....sWbbbbs.....', '.rssWsWWWs......', '.rssWWWWWWs.....', '.rssWWrWWWWsdd..', '.rssWWWWWWsddd..', '.dssWWWWWs......'];
const man = (legs) => [...HEAD, ...legs];
const spot = (R, f) => { const s = new Sheet(16, 16); s.disc(7.5, 7.5, R, f); return s; };
const rock = (n) => { const h = Array.from({ length: 9 }, () => 0.78 + rnd(25) / 100), s = new Sheet(16, 16); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const dx = x - 7.5, dy = y - 7.5, a = (Math.atan2(dy, dx) + Math.PI + n) / 6.2832 * 9, r = 7.8 * h[(a | 0) % 9], d = Math.hypot(dx, dy); if (d < r) s.set(x, y, d > r - 1.2 ? 'd' : dx + dy < -4 ? 'y' : (x * 7 + y * 5 + n * 3) % 11 < 2 ? 'd' : dx + dy < 4 ? 'o' : 'r'); } return s.rows(); };
const crystal = (R, n) => { const s = new Sheet(16, 16); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const dx = x - 7.5, dy = y - 7.5, a = Math.atan2(dy, dx) + n, k = Math.PI / 3, m = ((a % k) + k) % k - k / 2, d = Math.hypot(dx, dy) * Math.cos(m) / (R * 0.92), f = Math.floor((a + 9) / k) % 3; if (d <= 1) s.set(x, y, d > 0.86 ? 'W' : Math.abs(m) > k / 2 - 0.12 ? 'c' : ['m', 'b', 'm'][f]); } return s.rows(); };
const jelly = (f) => ['.....mmmmmm.....', '...mmWWmmmmm....', '..mmWmmmmmmmm...', '..mmmmmmmmmmm...', '.mmmWWmmWWmmmm..', '.mmmWdmmWdmmmm..', '.mmmmmmmmmmmmm..', '..mmmmddmmmmm...', '..mmmmmmmmmmm...', f ? '..m.mm.mm.mm.m..' : '..mm.mm.mm.mm...', f ? '.m..m..m..m..m..' : '..m..m..m..m....', f ? '.m..m...m..m..m.' : '...m..m..m..m...', f ? '..m..m..m...m...' : '...m..m...m..m..', f ? '..m...m..m..m...' : '..m..m...m..m...', f ? '...m............' : '..m...m.........', '................'];
const saucer = (f) => ['................', '................', '.....cccccc.....', '....cWWccccc....', '....ccccdccc....', '..ssssssssssss..', '.srrrrrrrrrrrrs.', 'srrrrrrrrrrrrrrs', f ? 'ddyyddwwddyyddrr' : 'ddwwddyyddwwddrr', '.ddddddddddddd..', '....dddddddd....', f ? '......y..y......' : '......r..r......', '................', '................', '................', '................'].map((r) => r.replace(/w/g, 'W'));
const layer = (f) => ['................', '................', '.........ss.....', '.dd.....scWs....', '.ddd...yyccyy...', '.yyyyyyyyyyyyyy.', f ? 'roooyyyyyyyyyyyy' : 'yoooyyyyyyyyyyyy', f ? 'yooooddoodddooo.' : 'roooodoodddoooo.', '..oooooooooooo..', '....dd.dd.dd....', '....rr.rr.rr....', '................', '................', '................', '................', '................'];
const mine = (f) => ['................', '.......s........', '...s...s...s....', '....s.sss.s.....', '.....ddddd......', '....dddddddd....', f ? '...sddrrrdds....' : '...sddyyydds....', f ? '.sssddrWrddsss..' : '.sssddyWyddsss..', f ? '...sddrrrdds....' : '...sddyyydds....', '....ddddddd.....', '.....ddddd......', '....s.sss.s.....', '...s...s...s....', '.......s........', '................', '................'];
const plant = (f) => (f ? ['..rr......rr....', '.rrrrW..Wrrrr...', '.rmrrW..Wrrmr...', '.rrrrrWWrrrrr...', '..rmrr..rrmr....', '...rrrrrrrr.....', '.....rrrr.......', '......gg........', '......gg..gg....', '..gg..gg.gghg...', '.gghg.gggghg....', '..gghgggggg.....', '....gggg........', '......gg........', '.....gghg.......', '....gghghg......'] : ['................', '................', '.....rrrrr......', '....rrmrrrr.....', '...rrrrrmrrr....', '...rWWWWWWWr....', '...rrmrrrrrr....', '....rrrrmrr.....', '......gg........', '..gg..gg..gg....', '.gghg.gg.gghg...', '..gghgggggg.....', '....gggggg......', '......gg........', '.....gghg.......', '....gghghg......']);
const letter = (ch, c) => { const s = new Sheet(16, 16), g = glyph(ch); s.box(2, 3, 13, 14, (x, y) => ((x === 2 || x === 13) && (y === 3 || y === 14) ? null : x === 2 || y === 3 ? 'W' : x === 13 || y === 14 ? 'd' : c)); g.forEach((b, y) => { for (let x = 0; x < 8; x++) if (b >> (7 - x) & 1) s.set(4 + x, 5 + y, 'W'); }); return s.rows(); };
const puff = (r, c) => { const s = new Sheet(16, 16); for (let i = 0; i < 60; i++) { const a = rnd(628) / 100, d = r * (0.25 + rnd(75) / 100); s.set(7.5 + d * Math.cos(a), 7.5 + d * Math.sin(a), c[Math.min(c.length - 1, d / r * c.length | 0)]); } return s.rows(); };
const hull = (l, x, w) => (x === 0 ? 's' : x < w * 0.45 ? 'W' : x < w * 0.8 ? 's' : 'd');
const SEG = [    // engine, tank, cabin, deck, nose: from below
  (x, y) => { const w = y < 11 ? 12 : 0, l = 2; if (y > 11 && x > 4 && x < 11) return y > 13 ? 'd' : 's'; const fin = y > 3 ? Math.min(2, (y - 3) / 4 | 0) : -1; if (w && x >= l && x < l + w) return y === 0 ? 'd' : hull(l, x - l, w); if (y > 3 && (x === 1 - (y > 8) || x === 14 + (y > 8) || ((x < 3 || x > 12) && y > 7))) return 'r'; return fin && null; },
  (x, y) => (x < 2 || x > 13 ? null : y > 4 && y < 10 ? ((x + y) % 6 < 3 ? 'y' : 'd') : hull(2, x - 2, 12)),
  (x, y) => { if (x < 2 || x > 13) return null; const d = Math.hypot(x - 7.5, y - 7.5); return d < 3 ? (x + y < 14 ? 'c' : 'b') : d < 4.2 ? 'd' : hull(2, x - 2, 12); },
  (x, y) => (x < 2 || x > 13 ? null : y > 10 && y < 14 ? 'r' : y === 4 ? 'd' : hull(2, x - 2, 12)),
  (x, y) => { const w = 6 * Math.sqrt(Math.min(1, (y + 0.6) / 13)); return Math.abs(x - 7.5) > w ? null : y < 8 ? (x < 7 ? 'o' : 'r') : hull(2, x - 2, 12); },
];
const seg = (i, f) => { const s = new Sheet(16, 16, f); s.box(0, 0, 15, 15, (x, y) => SEG[i](x, y)); return s; };
const SPR = {
  NONE: [],
  STAND: man(['..dd.WWWWW......', '.....WWsWW......', '.....Ws.sW......', '.....WW.WW......', '.....ddd.ddd....']),
  WALK: man(['..dd.WWWWW......', '....WWWsWWW.....', '...WWs...sWW....', '..dWW.....WW....', '..dd.......ddd..']),
  FLY: man(['.yyy.WWWWW......', '.yWy.WWWWW......', '..y..WW.WWs.....', '..o..sWW.WW.....', '......dd..dd....']),
  FLY1: man(['.oyo.WWWWW......', '.oyo.WWWWW......', '..o..WW.WWs.....', '.....sWW.WW.....', '......dd..dd....']),
  STUN: ['...W.....s......', '.y.....W....r...', '...sWWWs........', '..sWWWWWs...y...', '..WbbcbWW.......', '..WbccbWW..s....', '...sbbbs........', '.WWsWWWsssr.W...', 'WWWWWrWWssr.....', '..dWWWWWssr.....', '...WWWWWW..o....', '..WWW..WWW......', '.WW......WW.....', '.dd...r..dd.....', '....y...........', '................'],
  SEG0: seg(0).rows(), SEG1: seg(1).rows(), SEG2: seg(2).rows(), SEG3: seg(3).rows(), SEG4: seg(4).rows(),
  FUEL: ['................', '................', '................', '.....ssss.......', '...mmmmmmmm.....', '..mWWmmmmmmm....', '..mWmmmmmmmm....', '..dddddddddd....', '..mmmyymymmm....', '..mmmymmmymm....', '..mmmyymymmm....', '..dddddddddd....', '..mmmmmmmmmd....', '..mmmmmmmmmd....', '...mmmmmmdd.....', '................'],
  GEM: ['................', '................', '................', '................', '....cccccccc....', '...cWWccccbbc...', '..cWWcccccbbbc..', '..cccccccccccc..', '...cWccccbbbc...', '....cWcccbbc....', '.....cWcbbc.....', '......cWbc......', '.......cc.......', '................', '................', '................'],
  STAR: ['................', '................', '.......y........', '......yWy.......', '......yyy.......', '.....yyyyy......', '.yyyyyyyyyyyyy..', '..yyyyyyyyyyy...', '...oyyyyyyyo....', '....yyyyyyy.....', '...yyyyoyyyy....', '...yyyo.oyyy....', '..yyo.....oyy...', '..o.........o...', '................', '................'],
  GOLD: ['................', '................', '................', '................', '................', '................', '.....yyyyyyy....', '....yWWyyyyoo...', '...yWyyyyyooo...', '..yyyyyyyyooo...', '..ooooooooo.....', '................', '................', '................', '................', '................'],
  P_SHIELD: letter('S', 'b'), P_SPREAD: letter('3', 'm'), P_TURBO: letter('T', 'o'), P_BOMB: letter('B', 'r'),
  CHUTE: ['.....WWWWWW.....', '...WWWrrrWWWW...', '..WWWrrrrrWWWr..', '.rWWrrrrrrrWWrr.', '.rWWrrrrrrrWWrr.', '.r.W..r..r..W.r.', '..s....s.....s..', '..s....s....s...', '...s...s....s...', '...s...s...s....', '....s..s..s.....', '....s..s..s.....', '.....s.s.s......', '.....s.s.s......', '......sss.......', '................'],
  LASER: ['................', '................', '................', '................', '................', '................', '................', '................', '.bbccccccWWWWWc.', 'bbccccccWWWWWWWc', '................', '................', '................', '................', '................', '................'],
  FLAME: ['...oyyyyyyyyo...', '...oyWWWWWWyo...', '...oyWWWWWWyo...', '....oyWWWWyo....', '....oyWWWWyo....', '.....oyWWyo.....', '.....oyyyyo.....', '......oyyo......', '......oyyo......', '.......oo.......', '.......ro.......', '.......r........', '................', '................', '................', '................'],
  FLAME1: ['...royyyyyyor...', '...oyyWWWWyyo...', '....oyWWWWyo....', '....oyyWWyyo....', '....royWWyor....', '.....oyyyyo.....', '.....royyor.....', '......oyyo......', '......rooo......', '......r.oo......', '........or......', '.......r.r......', '.......r........', '................', '................', '................'],
  METEOR: rock(0), METEOR1: rock(2), JELLY: jelly(0), JELLY1: jelly(1), DRONE: saucer(0), DRONE1: saucer(1), SPLIT: crystal(8, 0), SPLIT1: crystal(8, 0.5), SMALL: crystal(4.6, 0), SMALL1: crystal(4.6, 0.5), LAYER: layer(0), LAYER1: layer(1), MINE: mine(0), MINE1: mine(1),
  BULLET: spot(2.6, (d) => (d < 0.5 ? 'W' : 'y')).rows(), BULLET1: spot(3.2, (d) => (d < 0.4 ? 'W' : 'o')).rows(), PLANT: plant(0), PLANT1: plant(1),
  BOSSC: ['...cccccccccc...', '..cWWccggcccccc.', '.cWWccggggccccc.', '.cWccgdggdgcccc.', '.ccccggggggcccc.', '.cccccgggcccccc.', 'ssssssssssssssss', 'WWWWWWWWWWWWWWWW', 'ssssssssssssssss', 'mmmmmmmmmmmmmmmm', 'dmmyymmmmmmyymmd', 'dmmyymmrrmmyymmd', 'ddmmmmrrrrmmmmdd', '..dddddrrddddd..', '......dyyd......', '.......yy.......'],
  BOSSL: ['................', '................', '................', '................', '................', '............ssss', '........ssssWWWW', '.....sssWWWWWWWW', '...ssWWWWWWsssss', '.ssssssssmmmmmmm', 'dmmmyymmmmmmyymm', '.ddmyymmmmmmyymm', '...dddmmmmmmmmmd', '......dddddddddd', '................', '................'],
  RING: new Sheet(16, 16).disc(7.5, 7.5, 8, (d, x, y) => (d > 0.88 && (x + y) & 1 ? 'c' : null)).rows(),
  PUFF: puff(6, 'Wyyo'), PUFF1: puff(8.2, '.oord'), DUST: ['................', '................', '...oo...........', '................', '..........yyo...', '................', '................', '.oo.............', '.......ooo......', '................', '............o...', '................', '...yo...........', '................', '.........oo.....', '................'],
};
const names = Object.keys(SPR), tiles = [], first = {};
if (names.length > 64) throw new Error('too many sprites');
for (const n of names) { const rows = [...SPR[n], ...Array(16).fill('')].slice(0, 16), s = new Sheet(16, 16); rows.forEach((r, y) => [...r].forEach((c, x) => s.set(x, y, c))); for (const y of [0, 1]) for (const x of [0, 1]) tiles.push(s.tile(x, y)); }
const add = (name, sheet, tx = 0, ty = 0) => { if (name) first[name] = tiles.length; tiles.push(sheet.tile(tx, ty)); };
const wide = (name, w, h, f, fill = sky) => { const s = new Sheet(w * 8, h * 8, fill); s.box(0, 0, w * 8 - 1, h * 8 - 1, f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) add(x || y ? null : name, s, x, y); };
const T_FONT = tiles.length; for (let i = 0; i < 64; i++) { const g = glyph(String.fromCharCode(32 + i)); tiles.push(tileOf((x, y) => (g[y] >> (7 - x) & 1 ? (y < 4 ? 1 : 9) : 0))); }
while (tiles.length < 256) tiles.push(tiles[0]);
first.RKT = tiles.length; for (let i = 0; i < 5; i++) { const s = seg(i, sky); for (const y of [0, 1]) for (const x of [0, 1]) tiles.push(s.tile(x, y)); }
wide('SKY', 1, 1, () => null);
[[3, 2, 'W'], [5, 5, 's'], [1, 6, 'd']].forEach(([X, Y, c], i) => wide(i ? null : 'STAR', 1, 1, (x, y) => (x === X && y === Y ? c : null)));
const HL = (x) => 7 - 4 * Math.sin(x * Math.PI / 32) - 2.4 * Math.sin(x * Math.PI / 16 + 1);
wide('HILL', 8, 2, (x, y) => (y >= HL(x) ? 'k' : null));
wide('GROUND', 4, 2, (x, y) => (y === 0 ? 'W' : y < 2 ? 'g' : y < 9 ? ((x * 5 + y * 7) % 13 < 3 ? 'g' : 'h') : (x * 3 + y * 5) % 17 < 2 ? 'g' : (x + y) & 1 ? 'h' : 'k'), '.');
wide('PLAT', 3, 1, (x, y) => (x === 0 && (y === 0 || y > 4) || x === 23 && (y === 0 || y > 4) ? null : y === 0 ? 'W' : y === 1 ? 'g' : y < 5 ? (x % 8 === 4 && y === 3 ? 'W' : 'h') : y === 5 ? 'd' : null));
wide('ICE', 1, 1, (x, y) => (y === 0 ? 'W' : y === 1 ? 'g' : y < 4 ? 'h' : y < [8, 5, 6, 4, 7, 5, 4, 6][x] ? 'W' : null));
wide('PAD', 1, 1, (x, y) => (y === 0 ? 'W' : y === 7 ? 'd' : (x + y) % 8 < 4 ? 'y' : 'd'));
wide('LEG', 1, 1, (x, y) => (x === 0 || x === 7 ? 's' : x === y || x === 7 - y ? 'd' : null));
wide('GAUGE', 1, 1, (x, y) => (x < 1 || x > 6 ? null : x === 1 || x === 6 || y === 7 ? 's' : 'd')); wide('GAUGE1', 1, 1, (x, y) => (x < 1 || x > 6 ? null : x === 1 || x === 6 || y === 7 ? 's' : x === 2 ? 'W' : 'm'));
const bar = (name, n, c) => wide(name, 1, 1, (x, y) => (y === 0 || y === 6 ? 'd' : y < 6 && x < n && x < 7 ? (y === 1 ? 'W' : c) : null), '.');
bar('JET0', 0, 'c'); bar('JET1', 4, 'c'); bar('JET2', 8, 'c'); bar('BOSS', 8, 'r');
wide('MAN', 1, 1, (x, y) => (['..WWW...', '.WWWWW..', '.WbbcW..', '.WbccW..', '.WWWWW..', '..sss...', '........', '........'][y][x]), '.');
const N_BASE = tiles.length;

// ---------------------------------------------------------------------------
//  Three sets of tiles that take the same place: the name, and two planets
// ---------------------------------------------------------------------------
const px = (t) => t.flatMap((b) => [b >> 4, b & 15]), un = (p) => { const b = []; for (let i = 0; i < 64; i += 2) b.push(p[i] << 4 | p[i + 1]); return b; };
// the checks of the sky come out the other way round in a mirror; it is the same sky
const flips = (t) => { const p = px(t), h = p.map((_, i) => p[(i & 56) | (7 - (i & 7))]), v = (q) => q.map((_, i) => q[(56 - (i & 56)) | (i & 7)]); return [p, h, v(p), v(h)]; };
const same = (q) => q.map((c) => (c === 4 || c === 5 ? 4 : c)).join();
function cut(sheet, turns = 4, most = 448 - N_BASE) {
  const set = [], seen = new Map([[same(px(tiles[first.SKY])), first.SKY]]), map = [];
  for (let y = 0; y < sheet.h >> 3; y++) for (let x = 0; x < sheet.w >> 3; x++) {
    const t = sheet.tile(x, y), f = flips(t); let hit;
    for (let i = 0; i < turns && hit === undefined; i++) { const k = same(f[i]); if (seen.has(k)) hit = seen.get(k) | i << 9; }
    if (hit === undefined) { hit = N_BASE + set.length; seen.set(same(px(t)), hit); set.push(t); }
    map.push(hit);
  }
  if (set.length > most) throw new Error(`a set of ${set.length} tiles does not fit after ${N_BASE}`);
  return { set, map, w: sheet.w >> 3, h: sheet.h >> 3, sheet };
}
const LOGO = { A: ['..####..', '.######.', '##....##', '##....##', '########', '########', '##....##', '##....##'], S: ['.######.', '########', '##......', '#######.', '.#######', '......##', '########', '.######.'], T: ['########', '########', '...##...', '...##...', '...##...', '...##...', '...##...', '...##...'], R: ['#######.', '########', '##....##', '##...###', '#######.', '##.###..', '##..###.', '##...###'], O: ['.######.', '########', '##....##', '##....##', '##....##', '##....##', '########', '.######.'], M: ['##....##', '###..###', '########', '##.##.##', '##....##', '##....##', '##....##', '##....##'], N: ['##....##', '###...##', '####..##', '##.##.##', '##..####', '##...###', '##....##', '##....##'] };
const logo = new Sheet(216, 32, sky);
[...'ASTROMAN'].forEach((ch, i) => { for (const [o, f] of [[2, () => 'm'], [0, (v) => ['W', 'y', 'y', 'y', 'o', 'o', 'r', 'r'][v]]]) LOGO[ch].forEach((row, v) => [...row].forEach((c, u) => { if (c === '#') logo.box(i * 27 + u * 3 + o, 2 + v * 3 + o, i * 27 + u * 3 + 2 + o, 4 + v * 3 + o, f(v)); })); });
const ball = (w, h, R, ring) => { const s = new Sheet(w * 8, h * 8, sky), cx = w * 4 - 0.5, cy = h * 4 - 0.5;
  const band = (x, y, front) => { const u = x - cx, v = y - cy + u * 0.24, e = Math.hypot(u / (R * 1.62), v / (R * 0.42)); return e < 1 && e > 0.76 && (front ? v > 0 : v <= 0) ? (e > 0.95 || e < 0.8 ? 's' : 'g') : null; };
  for (let y = 0; y < h * 8; y++) for (let x = 0; x < w * 8; x++) { const u = (x - cx) / R, v = (y - cy) / R, d = Math.hypot(u, v); if (ring) s.set(x, y, band(x, y, false)); if (d <= 1) { const z = Math.sqrt(1 - d * d), li = -0.55 * u - 0.5 * v + 0.65 * z + (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * 0.3, tex = ring ? Math.sin(v * 9 + u * 1.5) : Math.sin(u * 5 + 2 * Math.sin(v * 4)) * Math.sin(v * 6 + 1.5 * Math.cos(u * 4)); s.set(x, y, li > 0.86 ? 'W' : li > 0.42 ? (tex > 0.35 ? 'g' : 'q') : li > 0.05 ? (tex > 0.35 ? 'q' : 'h') : 'k'); } if (ring) s.set(x, y, band(x, y, true)); }
  return cut(s, 1, 64); };           // not turned round: the game mixes them with other tiles
const SETS = [cut(logo), ball(8, 8, 31, false), ball(13, 7, 25, true)];

// ---------------------------------------------------------------------------
//  Planets: hazard, picture and its place, tempo, the last four colours, and
//  the sky from top to ground
// ---------------------------------------------------------------------------
const PLANETS = [
  { name: 'SELENE PRIME', hazard: 0, body: [1, 3, 18], tempo: 50, ink: [0x2b, 0x16, 0x01, 0x1b], sky: '00 00 00 00 01 01 01 02 02 02 06' },
  { name: 'RED DESERT', hazard: 1, body: [2, 3, 2], tempo: 54, ink: [0x39, 0x24, 0x10, 0x38], sky: '00 00 00 10 10 10 11 20 20 20 24' },
  { name: 'FRIGUS ICE WORLD', hazard: 2, body: [1, 3, 12], tempo: 49, ink: [0x2f, 0x1b, 0x01, 0x2b], sky: '00 00 00 01 01 01 05 06 06 06 0B' },
  { name: 'VERDIS JUNGLE', hazard: 3, body: [2, 3, 8], tempo: 56, ink: [0x2d, 0x08, 0x04, 0x23], sky: '00 00 00 00 04 04 04 05 05 09 09' },
  { name: 'VIOLET NEBULA', hazard: 4, body: [2, 6, 9], tempo: 53, ink: [0x3b, 0x26, 0x11, 0x37], sky: '00 00 01 01 11 11 12 12 21 22 22' },
];
// Five platforms each: row, column, length. The pad and the rocket keep columns 24 to 31
const LAYOUTS = [
  [[7, 2, 5], [11, 10, 5], [16, 2, 6], [6, 17, 5], [16, 17, 5]],
  [[12, 1, 5], [7, 8, 6], [17, 9, 5], [11, 17, 5], [6, 18, 5]],
  [[6, 3, 5], [14, 1, 5], [10, 11, 5], [17, 9, 5], [14, 18, 5]],
];

// ---------------------------------------------------------------------------
//  Sound
// ---------------------------------------------------------------------------
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
const notes = (list, len, vol) => list.flatMap((n) => tone(len, () => (n ? midi(n) : 20), (i) => (n ? Math.max(0, vol - Math.floor(i / 2)) : 0)));
const mix = (a, b) => a.map((x, i) => (i & 1 && b[i] ? b[i] : x));
const SFX = {
  JET: hiss(3, (i) => 14 + i * 3, () => 5), LASER: tone(9, (i) => 2300 * Math.pow(0.8, i), fade(11)), BOOM: hiss(20, (i) => 6 + i, fade(14)), BOOM2: mix(hiss(50, (i) => 10 + i / 3, fade(15)), tone(50, (i) => 160 - i * 2.4, fade(14))), PICK: notes([72, 79], 4, 12), PLACE: mix(notes([55, 62, 67], 4, 14), hiss(12, () => 20, fade(10))),
  FUEL: tone(18, (i) => 180 + (i % 9) * 55 + i * 9, fade(13)), BONUS: notes([79, 83, 86, 91], 3, 12), POWER: notes([60, 64, 67, 72, 76, 79, 84], 3, 13), DENY: notes([52, 47], 7, 11), DIE: tone(46, (i) => 700 * Math.pow(0.94, i), fade(14)), LIFE: notes([72, 76, 79, 84, 88], 5, 13),
  READY: notes([67, 72, 76, 79, 79, 84, 84, 84], 5, 13), LAUNCH: hiss(200, (i) => 28 - i / 9, (i) => Math.max(3, 15 - (i >> 4))), LAND: hiss(110, (i) => 10 + i / 6, (i) => Math.max(0, 14 - (i >> 4))), SIREN: tone(120, (i) => 500 + Math.abs(((i % 40) - 20)) * 22, () => 11), HIT: tone(4, (i) => 300 - i * 40, fade(11)), SHOT: tone(12, (i) => 420 - i * 24, fade(11)), MINE: tone(7, (i) => 900 - i * 80, fade(9)), SNAP: hiss(6, (i) => 3 + i * 4, fade(14)), WIND: hiss(180, (i) => 16 + 9 * Math.sin(i / 17), (i) => Math.min(7, i >> 3, (180 - i) >> 3)), EMPTY: hiss(4, () => 28, () => 7),
  CLEAR: notes([72, 72, 72, 76, 79, 76, 79, 84, 84, 84], 6, 14), CLEAR2: notes([60, 60, 64, 67, 64, 60, 67, 72, 72, 72], 6, 12), OVER: notes([72, 71, 70, 69, 68, 67, 66, 65, 65, 65], 9, 13), OVER2: notes([48, 48, 46, 46, 44, 44, 43, 41, 41, 41], 9, 13),
};
const FIRST = 33, note = (m) => { if (m < FIRST || m > FIRST + 63) throw new Error('note ' + m); return m - FIRST + 2; };
function tune(chords, run, melody, drums, beat) {
  const lead = Array(128).fill(0), bass = [], r = []; for (const [s, m] of melody) lead[s] = note(m);
  for (let s = 0; s < 128; s++) { const ch = chords[s >> 3], k = run[s & 15], b = beat[s & 15]; r.push(note(ch[k & 3] + (k & 4 ? 12 : 0))); bass.push(b ? note(ch[0] - 12 + (b === 2 ? 12 : b === 3 ? 7 : 0)) : 0); }
  return [...lead, ...bass, ...drums, ...r];
}
const Am = [45, 57, 60, 64], F = [53, 57, 60, 65], G = [55, 59, 62, 67], C = [48, 55, 60, 64], Em = [52, 55, 59, 64], Dm = [50, 57, 62, 65], E = [52, 56, 59, 64], Bb = [46, 58, 62, 65], Fm = [53, 56, 60, 65];
const A = [57, 61, 64, 69], D = [50, 57, 62, 66], Cm = [48, 55, 60, 63], Ab = [56, 60, 63, 68], Eb = [51, 55, 58, 63], Gm = [55, 58, 62, 67];
// The run is a sequencer that never stops, the bass jumps octaves in
// sixteenths, and the drums stay out of its way.
const SEQ = [1, 2, 3, 1, 5, 3, 2, 3, 1, 2, 3, 1, 5, 6, 5, 3], STAR = [5, 3, 2, 1, 5, 3, 6, 3, 5, 3, 2, 1, 7, 6, 5, 3], RUSH = [1, 5, 2, 5, 3, 5, 2, 5, 1, 5, 2, 5, 3, 6, 5, 6];
const PULSE = [1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 3, 2, 3], GALLOP = [1, 0, 1, 1, 2, 0, 1, 1, 1, 0, 1, 1, 2, 0, 3, 2];
const BEAT = [1, 0, 3, 3, 2, 0, 3, 0, 1, 0, 1, 3, 2, 0, 3, 3], FLOOR = [1, 0, 3, 0, 1, 0, 3, 3, 1, 0, 3, 0, 2, 0, 3, 2], FURY = [1, 3, 1, 3, 2, 3, 1, 3, 1, 3, 1, 1, 2, 3, 2, 2];
const TITLE = tune([Am, Am, F, F, Dm, Dm, E, E, Am, Am, Bb, Bb, Dm, E, Am, Am], SEQ,
  [[0, 64], [12, 65], [16, 60], [28, 59], [32, 62], [44, 65], [48, 64], [56, 59], [64, 69], [76, 70], [80, 65], [92, 62], [96, 65], [104, 64], [112, 57], [120, 60]], BEAT, PULSE);
const SPACE = tune([Dm, Dm, Bb, Bb, Gm, Gm, A, A, Dm, Dm, Eb, Eb, Gm, A, Dm, Dm], STAR,
  [[0, 69], [10, 65], [16, 62], [26, 65], [32, 67], [44, 70], [48, 69], [58, 61], [64, 62], [74, 69], [80, 70], [90, 67], [96, 74], [104, 73], [112, 74], [122, 69]], FLOOR, PULSE);
const RUST = tune([Em, Em, F, F, Em, Em, C, C, Am, Am, F, F, Em, F, Em, Em], RUSH,
  [[0, 64], [6, 65], [8, 64], [16, 60], [26, 65], [32, 67], [38, 65], [40, 64], [48, 60], [58, 59], [64, 69], [74, 72], [80, 65], [90, 69], [96, 71], [104, 72], [112, 64], [122, 59]], BEAT, GALLOP);
const FROST = tune([Cm, Cm, Ab, Ab, Fm, Fm, Gm, Gm, Cm, Cm, Ab, Ab, Fm, Gm, Cm, Cm], STAR,
  [[0, 67], [14, 68], [16, 63], [32, 65], [44, 68], [48, 67], [58, 62], [64, 72], [78, 71], [80, 68], [94, 63], [96, 65], [104, 62], [112, 60], [124, 63]], FLOOR, GALLOP);
const BOSS = tune([Am, Am, Bb, Bb, Am, Am, G, E, Fm, Fm, Am, Am, Bb, Bb, E, E], RUSH,
  [[0, 69], [2, 69], [4, 72], [8, 69], [10, 69], [12, 75], [16, 74], [22, 70], [24, 77], [28, 74], [32, 69], [34, 69], [36, 76], [40, 81], [44, 79], [48, 74], [52, 71], [56, 76], [60, 80], [64, 80], [68, 77], [72, 72], [76, 77], [80, 76], [84, 72], [88, 69], [92, 76], [96, 82], [100, 77], [104, 74], [108, 82], [112, 80], [116, 76], [120, 83], [124, 80]].map(([t, m]) => [t, m - 12]), FURY, PULSE);
const periods = Array.from({ length: 64 }, (_, i) => per(midi(FIRST + i)));

// ---------------------------------------------------------------------------
const dw = (a) => { let s = ''; for (let i = 0; i < a.length; i += 16) s += '        dw ' + a.slice(i, i + 16).join(',') + '\n'; return s; };
let inc = '; Made by tools/astroman.js. Change the drawings, planets, sounds and music there.\n';
names.forEach((n, i) => { inc += `S_${n} equ ${i}\n`; });
for (const [k, v] of Object.entries(first)) inc += `T_${k} equ ${v}\n`;
inc += `T_FONT equ ${T_FONT}\nN_BASE equ ${N_BASE}\npots:   db ${POTS.join(',')}\ng_tiles:\n${dbs(tiles.flat())}\n`;
inc += `SLOTS   equ N_BASE+64\n`; if (N_BASE + 64 + 50 > 448) throw new Error('no room to mix');
inc += 'sets:   dw ' + SETS.map((_, i) => 'set' + i).join(',') + '\n';
SETS.forEach((s, i) => { inc += `set${i}:   dw ${s.set.length * 32}\n        db ${s.w},${s.h}\n${dbs(s.set.flat())}\n${dw(s.map)}`; });
inc += 'g_skies:\n' + dbs(PLANETS.flatMap((p) => p.sky.split(' ').map((h) => parseInt(h, 16))), 11) + '\nplanets: dw ' + PLANETS.map((_, i) => 'planet' + i).join(',') + '\n';
PLANETS.forEach((p, i) => { inc += `planet${i}: db ${[p.hazard, ...p.body, p.tempo, ...p.ink].join(',')}\n        db " ${p.name} ",0\n`; });
inc += 'layouts:\n' + dbs(LAYOUTS.flat(2), 15) + '\n';
for (const [n, fr] of Object.entries(SFX)) inc += `x_${n.toLowerCase()}:\n` + dbs(fr.flatMap(([p, v]) => [p & 255, p >> 8, v]).concat([0, 0, 255]), 18) + '\n';
for (const [n, t] of [['title', TITLE], ['space', SPACE], ['rust', RUST], ['frost', FROST], ['boss', BOSS]]) inc += `m_${n}:\n` + dbs(t) + '\n';
inc += 'm_notes:\n' + dw(periods);

// ---------------------------------------------------------------------------
//  The loading screen: MODE 3, 128 x 192, the colours after power-on
// ---------------------------------------------------------------------------
function painting() {
  const Wd = 128, H = 192, p = new Uint8Array(Wd * H), set = (X, y, c) => { const x = X >> 1; y = Math.round(y); if (x >= 0 && x < Wd && y >= 0 && y < 166) p[y * Wd + x] = c; };
  const T = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.47) * 70;
  for (let y = 0; y < 166; y++) for (let x = 0; x < Wd; x++) { const k = Math.max(0, (y - 30) / 120), t = T(x, y); p[y * Wd + x] = near(110 * k * k + t, 20 * k + t, 150 * k + t); }
  for (let i = 0; i < 90; i++) set(rnd(256), rnd(120), [15, 7, 9][rnd(3)]);
  for (let y = -58; y <= 58; y++) for (let x = -58; x <= 58; x += 2) { const u = x / 58, v = y / 58, d = Math.hypot(u, v); if (d > 1) continue; const li = Math.max(0, -0.55 * u - 0.5 * v + 0.65 * Math.sqrt(1 - d * d)), land = Math.sin(u * 5 + 2 * Math.sin(v * 4)) * Math.sin(v * 6 + 1.5 * Math.cos(u * 4)) > 0.3, t = T((x + 60) >> 1, y + 60); set(64 + x, 82 + y, land ? near(150 * li + t, 255 * li + t, 90 * li + t) : near(70 * li + t, 170 * li + t, 290 * li + t)); }
  const COL = { W: 15, s: 7, d: 8, r: 10, o: 10, y: 14, c: 13, b: 5, m: 11, g: 12 };
  const stamp = (rows, X, Y, s, edge = 0) => { const at = (a, b) => ((rows[b] || '')[a] || '.'); for (let j = -1; j <= rows.length; j++) for (let i = -1; i <= 16; i++) { const c = at(i, j), e = c === '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => at(i + a, j + b) !== '.'); if (c !== '.' || e) for (let v = 0; v < s; v++) for (let u = 0; u < s; u += 2) set(X + i * s + u, Y + j * s + v, e ? edge : COL[c]); } };
  for (let x = 0; x < 256; x += 2) for (let y = 146 - Math.round(6 * Math.sin(x / 30) + 3 * Math.sin(x / 11)); y < 166; y++) set(x, y, y > 156 ? ((x * 3 + y * 5) % 17 < 3 ? 7 : 8) : 0);
  for (let i = 0; i < 5; i++) { const rows = SPR['SEG' + i]; for (let j = 0; j < 24; j++) for (let k = 0; k < 32; k += 2) { const c = rows[j * 2 / 3 | 0][k >> 1] || '.'; if (c !== '.') set(200 + k, 132 - i * 24 + j, COL[c]); } }
  for (let x = 188; x < 246; x += 2) for (let y = 156; y < 161; y++) set(x, y, (x + y * 2) % 16 < 8 ? 14 : 0);
  stamp(SPR.FLY, 100, 72, 4); stamp(SPR.JELLY, 18, 112, 2);
  for (let x = 160; x < 200; x += 2) { set(x, 106, x > 184 ? 15 : 13); set(x, 107, 13); }
  [...'ASTROMAN'].forEach((ch, i) => { for (const o of [2, 0]) LOGO[ch].forEach((row, v) => [...row].forEach((c, u) => { if (c === '#') for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) set(16 + i * 28 + u * 3 + a + o, 6 + v * 3 + b + o, o ? 3 : [15, 14, 14, 14, 10, 10, 2, 2][v]); })); });
  return p;
}

function main() {
  fs.writeFileSync(path.join(DIR, 'gfx.inc'), inc); fs.writeFileSync(path.join(DIR, 'waves.inc'), dbs(Array.from({ length: 256 }, (_, i) => Math.round(127 * Math.sin(i * Math.PI / 128)) & 255)) + '\n');
  const pic = process.argv.indexOf('--pictures');
  if (pic > 0) {
    const dir = process.argv[pic + 1], p = painting(); png(path.join(dir, 'am-loading.png'), 512, 384, (x, y) => PAL[p[(y >> 1) * 128 + (x >> 2)]]);
    const cast = new Sheet(16 * 10, 16 * Math.ceil(names.length / 10)); names.forEach((nm, i) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const t = tiles[i * 4 + (y >> 3) * 2 + (x >> 3)], b = t[(y & 7) * 4 + ((x & 7) >> 1)]; cast.set((i % 10) * 16 + x, (i / 10 | 0) * 16 + y, INK[x & 1 ? b & 15 : b >> 4]); } });
    png(path.join(dir, 'am-cast.png'), cast.w * 5, cast.h * 5, (x, y) => RGB[ink(cast.get(Math.floor(x / 5), Math.floor(y / 5)))]);
    SETS.forEach((s, i) => png(path.join(dir, `am-set${i}.png`), s.sheet.w * 4, s.sheet.h * 4, (x, y) => RGB[ink(s.sheet.get(x >> 2, y >> 2))]));
  }
  console.log(`tiles: ${N_BASE} and sets of ${SETS.map((s) => s.set.length)}, of 448`);
  if (process.argv.includes('--draw')) return;
  const { image, written, symbols } = assemble(fs.readFileSync(path.join(DIR, 'game.asm'), 'utf8'), { baseDir: DIR, fileName: 'game.asm', fill: 0 });
  let end = 0xe800; while (!written[end - 1]) end--; if (written[0xe800]) throw new Error('the game runs into its variables');
  const code = image.slice(ORG, end); fs.writeFileSync(path.join(DIR, 'game.bin'), code);
  fs.writeFileSync(path.join(DIR, 'game.sym'), [...symbols.entries()].sort((a, b) => a[1] - b[1]).map(([k, v]) => (v & 0xffff).toString(16).toUpperCase().padStart(4, '0') + ' ' + k).join('\n') + '\n');
  if (process.argv.includes('--no-tape')) { console.log(`machine code ${code.length} bytes, up to &${end.toString(16)}`); return; }
  const p = painting(), vram = new Uint8Array(12288); for (let i = 0; i < p.length; i += 2) vram[i >> 1] = p[i] << 4 | p[i + 1];
  const t = writeTape(OUT, DIR, 'ASTROMAN', vram, code, ORG); console.log(`machine code ${code.length} bytes; tape ${t.toFixed(0)} s`);
}
module.exports = { PLANETS, LAYOUTS };
if (require.main === module) main();
