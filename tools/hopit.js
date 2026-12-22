// Builds Hop It!: the pictures, the lanes, the music, the loading screen and
// the tape (tapes/hopit.atb and .wav). The game is tapes/hopit/game.asm.
// Usage: node tools/hopit.js [--pictures folder]
'use strict';
const fs = require('fs');
const path = require('path');
const { assemble } = require('./asm.js');
const K = require('./spaceattack.js');
const { tileOf, glyph, dbs, tone, hiss, fade, noteNo, png, PAL, BAYER, near } = K;
const DIR = path.join(__dirname, '..', 'tapes', 'hopit');

// ---------------------------------------------------------------------------
//  Drawings. A letter is a palette register:
//  0 nothing, W white, y yellow, g/G green, r red, o orange, n brown, b water,
//  B light water, k road, s grey, p pink, K black, c cyan, N dark brown
// ---------------------------------------------------------------------------
const INK = '.WygGronbBkspKcN';
const paint = (f) => Array.from({ length: 16 }, (_, y) => Array.from({ length: 16 }, (_, x) => f(x, y) || 0));
const art = (rows, back = 0) => paint((x, y) => { const c = (rows[y] || '')[x] || '.'; return c === '.' ? back : INK.indexOf(c); });
const mirrorX = (half) => half.map((r) => r + [...r].reverse().join(''));
const mirrorY = (half) => half.concat(half.slice().reverse());
const turn = (g) => paint((x, y) => g[15 - x][y]);          // facing up becomes facing right
const flip = (g) => paint((x, y) => g[15 - y][x]);
const recolour = (g, m) => g.map((r) => r.map((c) => (m[c] === undefined ? c : m[c])));

const SIT = art(mirrorX(['........', '......gg', '.g...Wgg', 'gg..gKgg', 'Gg.ggggg', '.ggggygg', '..gggygg', '...ggyyg', '...ggygg', '..gggygg', '.ggggggg', 'gggGgggg', 'gg.GGggg', 'Gg..GGGG', '.gg.....', '........']));
const JUMP = art(mirrorX(['.g....gg', 'gg...Wgg', '.gg.gKgg', '..gggggg', '...ggygg', '...ggygg', '...ggyyg', '...ggygg', '...ggygg', '..gggggg', '.ggGGggg', '.gg..GGG', '.Gg.....', '..gg....', '.ggg....', '........']));
const PICS = [], AT = {};
const add = (n, ...g) => { AT[n] = PICS.length; PICS.push(...g); };
const pose = (a, b) => [a, b, turn(a), turn(b), flip(a), flip(b)];
add('FROG', ...pose(SIT, JUMP));
const LADY = { 3: 12, 4: 5, 2: 1 };
add('LADY', ...pose(recolour(SIT, LADY), recolour(JUMP, LADY)));
add('SQUASH', art(mirrorX(['........', '..g...r.', '...g..gg', '.r..gggg', '..gggrgg', '...grrgg', 'g..ggrrr', '.gggrrgg', '..ggrggg', 'r..ggrgg', '..gg.ggg', '.gg..rg.', 'gg..r..g', '......r.', '...r....', '........'])),
  art(mirrorX(['........', '........', '..W.....', '........', '....r...', '..r...rr', '....rrgr', '.r.rrgrr', '...rrrgr', '..r..rrr', '....r...', '..r.....', '........', '........', '........', '........'])));
const splash = (r) => paint((x, y) => { const d = Math.hypot(x - 7.5, (y - 8) * 1.4); return Math.abs(d - r) < 0.9 ? (((x * 3 + y * 5) & 3) ? 1 : 14) : d < r - 2 && ((x * 7 + y * 3) % 5) === 0 ? 14 : 0; });
add('SPLASH', splash(3), splash(5), splash(7), paint((x, y) => (Math.abs(Math.hypot(x - 7.5, (y - 8) * 1.4) - 8) < 0.6 && (x + y) & 1 ? 14 : 0)));
add('SKULL', art(mirrorX(['........', '........', '....WWWW', '...WWWWW', '...WKKWW', '...WKKWW', '...WWWWK', '....WWWW', '.W...WKW', 'WWW..WKW', '..WWW...', '....WWWW', '....WWWW', '.WWWW...', '.WW.....', '........'])));
add('FLY', art(['', '', '', '...WW......WW...', '..WccW....WccW..', '..WcccW..WcccW..', '...WccWKKWccW...', '....WWKKKKWW....', '.....rKKKKr.....', '......KyyK......', '......KKKK......', '......KyyK......', '.......KK.......']),
  art(['', '', '', '', '', '', '.......KK.......', '..WWWWKKKKWWWW..', '.WcccrKKKKrcccW.', '..WWWWKyyKWWWW..', '......KKKK......', '......KyyK......', '.......KK.......']));
add('BCROC', art(['', '', '', '', '', '', '', '', '', '', '...gg......gg...', '..gWKg....gKWg..', '..gggggggggggg..', '.gggggggggggggg.', '.gGggggggggggGg.', '.gggggggggggggg.']),
  art(['', '', '...gg......gg...', '..gWKg....gKWg..', '..gggggggggggg..', '.gggggggggggggg.', '.gGggggggggggGg.', '.gggggggggggggg.', '.WrWrWrWrWrWrWr.', '..rrrrrrrrrrrr..', '..rrrrrrrrrrrr..', '.rWrWrWrWrWrWrW.', '.gggggggggggggg.', '.gggggggggggggg.', '..gggggggggggg..', '...gggggggggg...']));
const snake = (ph) => paint((x, y) => { const c = 9 + 2.6 * Math.sin((x + ph) / 16 * 2 * Math.PI * 1.5), w = x < 5 ? 2.6 : x > 13 ? 1 : 1.8; if (x === 0 || x === 1) return Math.abs(y - c) < 0.6 ? 5 : 0; if (x === 4 && Math.abs(y - c + 1) < 0.6) return 13; return Math.abs(y - c) < w ? ((x >> 1) + (ph >> 2) & 1 ? 2 : 12) : 0; });
add('SNAKE', snake(0), snake(4), snake(8), snake(12));
const DIG = Object.assign({ 2: ['###', '..#', '###', '#..', '###'] }, K.SMALL);
const number = (s, c) => { const w = s.length * 4 - 1, l = (16 - w) >> 1; return paint((x, y) => { const i = x - l, j = y - 5; return i >= 0 && j >= 0 && j < 5 && i < w && (DIG[s[i >> 2]][j] || '')[i & 3] === '#' ? c : 0; }); };
add('P200', number('200', 1));

// ---- what the lanes are made of: 16 x 16, driving and swimming to the left ----
const WATER = 8, ROAD = 10;
const META = [], M = {};
const meta = (n, ...g) => { M[n] = META.length; META.push(...g); };
const road = (g) => g.map((r, y) => r.map((c) => (y === 0 ? (c || 11) : c || ROAD)));   // a thin line between the lanes
meta('WATER', paint(() => WATER)); meta('ROAD', road(paint(() => 0)));
const log = (part) => paint((x, y) => {
  const cy = 7.5, h = 6; const dy = (y - cy) / h; if (Math.abs(dy) > 1) return y === 14 && !((x >> 2) & 1) ? 9 : WATER;
  if (part === 0) { const e = Math.hypot((x - 4) / 3.6, dy); if (x < 4 && e > 1) return WATER; if (e <= 1) return e < 0.3 ? 7 : e < 0.55 ? 6 : e < 0.75 ? 7 : 6; }
  if (part === 2 && x > 11 && Math.hypot((x - 11) / 4, dy) > 1) return WATER;
  if (y === 3 || (y === 4 && (x * 5 + part * 7) % 11 < 6)) return 6; if (y >= 12) return 15; if ((y === 7 && (x + part * 5) % 9 < 5) || (y === 10 && (x + 3 + part * 3) % 11 < 6)) return 15; return 7;
});
meta('LOG', log(0), log(1), log(2));
const turtle = (st) => paint((x, y) => {
  const d = Math.hypot((x - 8.5) / 5.6, (y - 7.5) / 5.6), a = Math.atan2(y - 7.5, x - 8.5);
  if (st === 4) return d > 0.5 && d < 0.75 && ((x + y) & 1) ? 9 : (x === 5 && y === 5) || (x === 11 && y === 9) ? 14 : WATER;
  if (st === 3) return d < 0.55 ? 4 : d < 0.85 && ((x + y) & 1) ? 9 : Math.abs(d - 1) < 0.1 ? 9 : WATER;
  if (d <= 1) { if (d > 0.82) return 4; return (Math.abs(((a / Math.PI * 3 + 6.5) % 1) - 0.5) < 0.09 && d > 0.4) || Math.abs(d - 0.42) < 0.09 ? 15 : 5; }
  if (Math.hypot(x - 2, (y - 7.5) * 1.1) < 2.1) return x === 1 && (y === 6 || y === 9) ? 1 : 3;
  const k = [0, 1.5, 3][st]; for (const s of [-1, 1]) { if (Math.hypot(x - (4 + k), y - (7.5 + s * 6.3)) < 1.7) return 3; if (Math.hypot(x - (13 - k * 0.6), y - (7.5 + s * 5.9)) < 1.4) return 3; }
  return WATER;
});
const TURTLES = [0, 1, 2, 3, 4].map(turtle);
meta('TURTLE', TURTLES[0]); meta('DIVER', TURTLES[0]);
const car = (c, l) => road(art(mirrorY(['................', '................', '..KKK.....KKK...', '.XXXXXXXXXXXXXX.', 'YXXXXKKXXXXKXXX.', 'XXXXKccXXXXcKXX.', 'XXXXKccXXXXcKXX.', 'XXXXKccXXXXcKXX.'].map((r) => r.replace(/X/g, c).replace(/Y/g, l)))));
meta('CAR', car('p', 'W')); meta('MINI', car('y', 'W'));
meta('RACER', road(art(mirrorY(['................', '..KKK......KKK..', '..KKK......KKK.r', '...r.......r...r', 'WWrrrrrrrrrrrr.r', 'WWrrrrrKKrrrrrrr', '..WWWWWKWWWWWWWW', '..WWWWWKWWWWWWWW']))));
meta('MILK', road(art(mirrorY(['................', '................', '...KK......KK...', '.WWWWWWWWWWWWWW.', '.WccWbbbbbbbbbW.', '.WccWbWbWbWbWbW.', '.WccWbbbbbbbbbW.', '.WccWbWbWbWbWbW.']))));
const wide = (n, f) => Array.from({ length: n }, (_, k) => road(paint((x, y) => f(k * 16 + x, y))));
meta('BUS', ...wide(3, (x, y) => { if (x < 1 || x > 46) return 0; if ((y === 2 || y === 13) && [6, 7, 8, 9, 36, 37, 38, 39].includes(x)) return 13; if (y < 3 || y > 12) return 0; if ((x === 1 || x === 46) && (y === 3 || y === 12)) return 0; if (x < 4) return y > 4 && y < 11 ? 14 : 6; if (y === 3 || y === 12) return x % 5 ? 14 : 6; if (y === 4 || y === 11) return 1; return x > 9 && x < 40 && (y === 7 || y === 8) && x % 8 < 5 ? 1 : 6; }));
meta('LORRY', ...wide(2, (x, y) => { if (x < 1 || x > 30) return 0; if ((y === 2 || y === 13) && [4, 5, 6, 20, 21, 22, 25, 26, 27].includes(x)) return 13; if (y < 3 || y > 12) return 0; if (x < 9) return x > 2 && x < 5 && y > 4 && y < 11 ? 14 : 3; if (x === 9) return y > 5 && y < 10 ? 13 : 0; return y === 3 || y === 12 || x === 10 || x === 30 ? 11 : (x - 10) % 7 === 0 ? 11 : 1; }));
const CROC = [['................', '................', '................', '................', '.........gggg...', '.gg.....ggWKgggg', 'gggggggggggggggg', 'WgWgWgWggggggggg', 'rrrrrrrrgggggggg', 'WrWrWrWrgggggggg', 'gggggggggggggggg', '.ggggggggggggggg', '......bBBbbBBbbB'],
  ['................', '................', '................', '..g...g...g...g.', '.gGg.gGg.gGg.gGg', 'gggggggggggggggg', 'gGggGggGggGggGgg', 'gggggggggggggggg', 'gGggGggGggGggGgg', 'gggggggggggggggg', 'gggggggggggggggg', 'gyyggyyggyyggyyg', 'BBbbBBbbBBbbBBbb'],
  ['................', '................', '................', '..g.............', '.gGg.g..........', 'ggggggg.g.......', 'gGggGgggggg.....', 'ggggggggggggg...', 'gGggGggggggggg..', 'gggggggggggg....', 'ggggggggg.......', 'gyyggg..........', 'BBbbBBbbb.......']];
meta('CROC', ...CROC.map((r) => art(r.map((q) => q), WATER)));
const brick = (a, b, c) => paint((x, y) => (y % 4 === 3 || (x + (y & 4 ? 4 : 0)) % 8 === 7 ? b : y % 4 === 0 ? c : a));
meta('PAVE', brick(11, 10, 11).map((r, y) => r.map((c) => (y === 0 || y === 15 ? 1 : c))));
const hedge = paint((x, y) => (y > 14 ? 15 : ((x * 5 + y * 11) % 7 === 0 ? 3 : (x * 3 + y * 7) % 13 === 0 ? ((x + y) % 3 ? 12 : 2) : 4)));
meta('HEDGE', hedge);
meta('BAY', paint((x, y) => (x === 0 || x === 15 || y < 2 ? 4 : WATER)));
const FACE = mirrorX(['........', '........', '...ggg..', '..gWWWgg', '..gWKWgg', '..gWWWgg', '.ggggggg', '.ggggggg', '.gKggggg', '.ggKKKKK', '.ggggggg', '..gyyyyy', '...yyyyy', '........']);
meta('HOME', paint((x, y) => { const c = (FACE[y] || '')[x] || '.'; return c !== '.' ? INK.indexOf(c) : x === 0 || x === 15 || y < 2 ? 4 : WATER; }));
const cut = (g) => [[0, 0], [8, 0], [0, 8], [8, 8]].map(([x, y]) => tileOf((i, j) => g[y + j][x + i]));

// ---------------------------------------------------------------------------
//  The lanes: 16 places of 16 pixels, they go round. Speed in 1/256 pixel a
//  frame. Rivers 1-4 from the hedge down, roads 6-9.
// ---------------------------------------------------------------------------
const CELL = { '.': 0, l: 'LOG', T: 'TURTLE', D: 'DIVER', c: 'CAR', m: 'MINI', r: 'RACER', f: 'MILK', B: 'BUS', L: 'LORRY', C: 'CROC' };
const LANES = [1, 2, 3, 4, 6, 7, 8, 9], RIGHT = new Set([1, 3, 7, 9]);
const LEVELS = [
  [['lllll...lllll...', 170], ['TT...TT...DD....', 190], ['llll....llll....', 120], ['TTT..TTT..DDD...', 150], ['BBB......LL.....', 130], ['r.......r.......', 300], ['c....c....c.....', 150], ['f.....f.....f...', 110]],
  [['lllll...lll.....', 200], ['TT...DD...DD....', 220], ['lll...lll.......', 140], ['TTT..DDD..TTT...', 170], ['BBB...LL...LL...', 150], ['r....r....r.....', 340], ['c...c....c...c..', 170], ['f....f....f.....', 130]],
  [['llll....llll....', 230], ['TT...DD....DD...', 250], ['lll....lll......', 160], ['DDD..TTT..DDD...', 190], ['BBB...BBB...LL..', 170], ['r...r.....r.....', 400], ['c..m....c..m....', 200], ['f...f....f..f...', 150]],
  [['llll....CCC.....', 220], ['DD....TT...DD...', 270], ['lll.....lll.....', 190], ['DDD...TTT..DD...', 200], ['LL..BBB...BBB...', 190], ['r...r...r.......', 440], ['c..c..m...m.....', 230], ['f..f....f..f....', 170]],
  [['CCC...lll.......', 250], ['DD....DD...TT...', 290], ['ll....lll.......', 200], ['TT...DDD...DD...', 220], ['BBB..LL..BBB....', 220], ['r..r....r..r....', 480], ['m..c..c....m....', 260], ['f..f..f...f.....', 200]]];
for (const i of [2, 3, 4]) LEVELS.push(LEVELS[i].map(([p, s]) => [p, Math.round(s * 1.18)]));
const lanes = LEVELS.map((lv, n) => lv.map(([p, s], i) => {
  if (p.length !== 16) throw new Error(`level ${n + 1} lane ${i}: ${p.length}`);
  const cells = []; for (let k = 0; k < 16;) { const c = p[k]; let e = k; while (e < 16 && p[e] === c) e++; const len = e - k, b = M[CELL[c]];
    if (c === '.') cells.push(...Array(len).fill(i < 4 ? M.WATER : M.ROAD));
    else if (c === 'l') cells.push(b, ...Array(len - 2).fill(b + 1), b + 2);
    else if ('BLC'.includes(c)) for (let q = 0; q < len; q++) cells.push(b + q); else cells.push(...Array(len).fill(b)); k = e; }
  if (RIGHT.has(LANES[i])) cells.reverse();
  const sp = RIGHT.has(LANES[i]) ? 65536 - s : s; return [sp & 255, sp >> 8, ...cells];
}));

// ---- logo and little tiles ----
const L = Object.assign({ H: ['##...##', '##...##', '##...##', '#######', '##...##', '##...##', '##...##'], O: ['.#####.', '##...##', '##...##', '##...##', '##...##', '##...##', '.#####.'], I: ['.#####.', '...#...', '...#...', '...#...', '...#...', '...#...', '.#####.'].map((r) => r.replace('...#...', '..###..')) }, K.BIG);
const NAME = 'HOP IT!', logoTiles = [], logoMap = [], lSeen = new Map();
{
  const on = (x, y) => { if (x < 0 || y < 0 || y > 20) return false; const c = Math.floor(x / 24), k = L[NAME[c]]; return !!k && k[Math.floor(y / 3)][Math.floor((x - c * 24) / 3)] === '#'; };
  const at = (x, y) => (on(x, y) ? (!on(x, y - 1) || !on(x - 1, y) ? 1 : y < 11 ? 2 : 3) : on(x - 2, y - 2) || on(x - 1, y - 1) ? 4 : 0);
  for (let y = 0; y < 24; y += 8) for (let x = 0; x < NAME.length * 24; x += 8) { const t = tileOf((i, j) => at(x + i, y + j)), k = t.join(); if (!lSeen.has(k)) { lSeen.set(k, logoTiles.length); logoTiles.push(t); } logoMap.push(lSeen.get(k)); }
}
const bar = (w, c) => tileOf((x, y) => (y > 0 && y < 7 ? (x < w ? c : 10) : 0));
const LIFE = ['g......g', '.g.gg.g.', '..gggg..', '..gyyg..', '..gyyg..', '.gggggg.', 'gg.GG.gg', 'g......g'];
const misc = [tileOf(() => 0), tileOf((x, y) => INK.indexOf(LIFE[y][x])), ...[0, 2, 4, 6, 8].map((w) => bar(w, 3)), ...[0, 2, 4, 6, 8].map((w) => bar(w, 5))];
const T_BAR = 2, T_WHITE = misc.length, T_COLOUR = T_WHITE + 58, T_META = T_COLOUR + 58, T_LOGO = T_META + META.length * 4, T_SPR = T_LOGO + logoTiles.length, TOTAL = T_SPR + PICS.length * 4;
if (TOTAL > 448 || T_LOGO + logoTiles.length > 256 + 60) throw new Error('too many tiles: ' + TOTAL);

// ---------------------------------------------------------------------------
//  The music: a tune of our own, in 4-bar patterns of 32 steps. Every step has
//  a lead note, a chord (played as a fast arpeggio), a bass note and a drum.
// ---------------------------------------------------------------------------
const NN = (s) => noteNo(s) - 2, bars = (...b) => b.join(' ').split(' ').map((t) => (t === '-' ? 'hold' : t === '.' ? 'rest' : NN(t)));
const THEME = {
  A: [bars('E5 . G5 . C6 B5 A5 G5', 'A5 . F5 . A5 C6 A5 .', 'G5 . E5 . G5 C6 G5 E5', 'D5 E5 F5 D5 G5 - . .'), 'C F C G'],
  A2: [bars('E5 . G5 . C6 B5 A5 G5', 'A5 . C6 . D6 C6 A5 .', 'G5 . B5 . D6 C6 B5 D6', 'C6 - G5 . C6 - . .'), 'C F G C'],
  B: [bars('E6 . C6 A5 C6 . E6 .', 'D6 . B5 G5 B5 . D6 .', 'C6 . A5 F5 A5 . C6 .', 'B5 C6 D6 B5 G5 . . .'), 'Am G F G'],
  B2: [bars('E6 . C6 A5 C6 . E6 .', 'F#6 . D6 A5 D6 . F#6 .', 'G6 - D6 . B5 C6 D6 E6', 'F6 D6 B5 F6 D6 B5 G5 .'), 'Am D G G'],
};
const ROOT = { C: 0, D: 2, E: 4, F: 5, G: 7, Ab: 8, A: 9, Bb: 10 };
const chordOf = (s) => { const m = /^([A-G]b?)(m?)$/.exec(s); return { root: ROOT[m[1]], minor: !!m[2] }; };
const chordTable = [], chordNo = new Map();
const chordId = (root, minor) => { root = ((root % 12) + 12) % 12; const k = root + (minor ? 'm' : ''); if (!chordNo.has(k)) { chordNo.set(k, chordTable.length); chordTable.push([0, minor ? 3 : 4, 7].map((i) => { let n = 36 + root + i; while (n > 48) n -= 12; return n; }).sort((a, b) => a - b)); } return chordNo.get(k); };
const patterns = [], patNo = new Map();
// style: up = semitones, minor, echo = rests become the last note an octave lower, run = holds and rests become chord notes, beat = the drums
function pattern(name, st) {
  const key = name + JSON.stringify(st); if (patNo.has(key)) return patNo.get(key);
  let [lead, ch] = typeof THEME[name] === 'function' ? THEME[name]() : THEME[name]; ch = ch.split(' ').map(chordOf);
  const out = { lead: [], chord: [], bass: [], drum: [] }; let last = null;
  lead.forEach((n, i) => {
    let c = ch[i >> 3]; const beat = i & 7; let root = c.root, minor = c.minor;
    if (st.minor) { if (root === 0 || root === 5) minor = true; else if (root === 9) { root = 8; minor = false; } }
    if (typeof n === 'number' && st.minor && root !== 2) { const q = n % 12; if (q === 4 || q === 9) n -= 1; else if (q === 11 && root === 8) n -= 1; }
    if (n === 'rest' && st.echo && last !== null) n = last - 12; else if (n === 'rest' && st.run) { const t = [0, minor ? 3 : 4, 7, 12][i & 3] + root + 60 - 12; n = t; } else if (typeof n === 'number') last = n;
    const up = (v) => (v === 'hold' ? 0 : v === 'rest' ? 1 : Math.min(71, v + st.up) + 2);
    out.lead.push(up(n));
    out.chord.push(st.beat === 'soft' ? (beat % 4 === 0 ? chordId(root + st.up, minor) + 2 : 0) : beat & 1 ? 0 : beat % 4 === 2 || st.beat === 'fast' ? chordId(root + st.up, minor) + 2 : 0);
    let r = 12 + ((root + st.up) % 12); if (r > 21) r -= 12; const walk = [r, null, r + 12, null, r + 7, null, r + 12, null], pump = [r, r + 12, r, r + 12, r + 7, r + 19, r + 7, r + 12];
    const b = st.beat === 'fast' || st.run ? pump[beat] : i >= 28 ? [r, null, r + 4 - (minor ? 1 : 0), null, r + 7, null, r + 11, null][beat] : walk[beat]; out.bass.push(b === null ? 0 : b + 2);
    const D = { march: [1, 0, 3, 0, 2, 0, 3, 3], soft: [1, 0, 0, 3, 2, 0, 3, 0], fast: [1, 3, 2, 3, 1, 3, 2, 3] }[st.beat]; out.drum.push(i >= 28 && st.beat !== 'soft' ? [2, 0, 2, 2][i & 3] : D[beat]);
  });
  if (out.lead.length !== 32) throw new Error('pattern ' + name + ' ' + out.lead.length);
  patNo.set(key, patterns.length); patterns.push([...out.lead, ...out.chord, ...out.bass, ...out.drum]); return patNo.get(key);
}
Object.assign(THEME, {
  HOME: [bars('G5 C6 E6 G6 - - E6 .', 'F6 E6 D6 C6 D6 - . .', 'C6 E6 G6 E6 F6 D6 B5 D6', 'C6 - G5 E5 C5 - . .'), 'C F G C'],
  WON: [bars('C6 . C6 C6 E6 . G6 .', 'F6 . D6 . A5 . D6 .', 'B5 D6 G6 F6 E6 D6 C6 B5', 'C6 G5 E5 G5 C6 - - -'), 'C F G C'],
  OVER: [bars('G5 - F5 E5 D5 - . .', 'F5 - E5 D5 C5 - . .', 'E5 D5 C5 B4 A4 - B4 -', 'C5 - - - - - . .'), 'G F G C'],
});
const V = [{ up: 0, beat: 'march' }, { up: 2, beat: 'march', echo: 1 }, { up: 0, beat: 'soft', minor: 1 }, { up: 5, beat: 'march', run: 1 }, { up: -2, beat: 'fast', echo: 1 }];
const TEMPO = [6, 6, 7, 6, 5];
const whole = (v) => ['A', 'A2', 'B', 'B2', 'A', 'A2'].map((n) => pattern(n, V[v]));
const LOOP = 255, STOP = 254;
const SONGS = { TITLE: [6, ...whole(0), ...whole(1), ...whole(2), ...whole(3), ...whole(4), LOOP] };
for (let v = 0; v < 5; v++) SONGS['PLAY' + v] = [TEMPO[v], ...(v ? [pattern('HOME', { ...V[v], run: 0 })] : []), ...whole(v), LOOP];
SONGS.WON = [6, pattern('WON', V[0]), STOP]; SONGS.OVER = [7, pattern('OVER', V[2]), STOP];
const songNames = ['PLAY0', 'PLAY1', 'PLAY2', 'PLAY3', 'PLAY4', 'TITLE', 'WON', 'OVER'];
if (chordTable.length > 40 || patterns.length > 60) throw new Error('too much music');

const SFX = {
  HOP: tone(6, (i) => 420 + 170 * i, (i) => 13 - i), BUMP: tone(5, (i) => 200 - 20 * i, (i) => 9 - i),
  SQUASH: tone(34, (i) => 900 * Math.pow(0.9, i) + 60 * (i & 2), fade(15)), CRUNCH: hiss(26, (i) => 4 + i, fade(15)),
  SPLASH: hiss(36, (i) => 14 - (i / 3 | 0), (i) => (i < 4 ? 15 : Math.max(0, 14 - (i >> 1)) + (i % 6 < 2 ? 1 : 0))), GLUG: tone(40, (i) => 260 + 40 * (i % 10) - 3 * i, (i) => (i % 10 < 7 ? 12 - (i >> 3) : 0)),
  FLY: tone(24, (i) => [1047, 1319, 1568, 2093][(i >> 1) & 3] * (i < 12 ? 1 : 1.12), (i) => 14 - (i >> 1)), KISS: tone(20, (i) => 700 + 500 * Math.sin(i / 20 * Math.PI), (i) => 13 - (i >> 1)),
  TICK: tone(3, () => 1900, (i) => 11 - 3 * i), EXTRA: tone(48, (i) => [784, 1047, 1319, 1568][(i >> 2) & 3], (i) => 14 - (i & 3) * 2),
};

// ---- the include file ----
const equ = (n, v) => `${n.padEnd(8)} equ ${v}\n`;
let inc = '; Made by tools/hopit.js. Change the drawings, the lanes and the music there.\n';
inc += equ('T_BAR', T_BAR) + equ('T_WHITE', T_WHITE) + equ('T_COLOUR', T_COLOUR) + equ('T_META', T_META) + equ('T_LOGO', T_LOGO) + equ('T_SPR', T_SPR) + equ('N_MISC', misc.length) + equ('N_META', META.length * 4) + equ('N_LOGO', logoTiles.length) + equ('N_SPR', PICS.length * 4) + equ('N_LEVEL', LEVELS.length);
for (const [n, v] of Object.entries(AT)) inc += equ('P_' + n, v);
for (const [n, v] of Object.entries(M)) inc += equ('M_' + n, v);
songNames.forEach((n, i) => { inc += equ('S_' + n, i); });
const sect = (n, a, w) => `${n}:\n${dbs(a, w)}\n`;
inc += sect('g_misc', misc.flat()) + sect('g_meta', META.flatMap(cut).flat()) + sect('g_logo', logoTiles.flat()) + sect('g_spr', PICS.flatMap(cut).flat()) + sect('g_turtle', TURTLES.flatMap(cut).flat());
inc += sect('g_font', Array.from({ length: 58 }, (_, i) => glyph(String.fromCharCode(33 + i))).flat()) + sect('g_word', logoMap, 21);
inc += '; eight levels, eight lanes: speed (2 bytes), 16 places\n' + sect('g_lanes', lanes.flat(2), 18);
for (const [n, fr] of Object.entries(SFX)) inc += sect('x_' + n.toLowerCase(), fr.flatMap(([p, v]) => [p & 255, p >> 8, v]).concat([0, 0, 255]), 18);
inc += 'songs:\n' + songNames.map((n) => `        dw s_${n.toLowerCase()}`).join('\n') + '\n' + songNames.map((n) => sect('s_' + n.toLowerCase(), SONGS[n])).join('');
inc += '; patterns: 32 steps of lead, chord, bass and drum (0 = go on, 1 = rest)\n' + sect('patterns', patterns.flat());
inc += 'm_chords:\n' + chordTable.map((c) => '        dw ' + c.map((n) => K.periods[n]).join(',')).join('\n') + '\nm_notes:\n' + K.periods.map((p) => '        dw ' + p).join('\n') + '\n';

// ---------------------------------------------------------------------------
//  The loading screen (MODE 3, 128 x 192)
// ---------------------------------------------------------------------------
function painting() {
  const pw = 128, ph = 192, px = new Uint8Array(pw * ph);
  const shade = (x, y, rgb, k = 1) => { const t = (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.47) * 80; return near(rgb[0] * k + t, rgb[1] * k + t, rgb[2] * k + t); };
  const put = (x, y, c) => { if (x >= 0 && x < pw && y >= 0 && y < 168) px[y * pw + x] = c; };
  const fill = (test, col, x0 = 0, y0 = 0, x1 = 255, y1 = 167) => { for (let y = Math.max(0, y0 | 0); y <= y1; y++) for (let a = Math.max(0, x0 >> 1); a <= Math.min(127, x1 >> 1); a++) { const x = a * 2 + 1; if (test(x, y)) put(a, y, typeof col === 'function' ? col(x, y, a) : col); } };
  // evening over the mills, the river below
  fill(() => true, (x, y, a) => shade(a, y, y < 88 ? [40 + y * 2.3, 70 + y * 1.1, 190 - y * 0.6] : [10, 60, 170], y < 88 ? 1 : 0.75 + 0.25 * Math.sin(y / 3 + Math.sin(x / 19) * 2)));
  const roof = (x) => (x > 14 && x < 82 ? 66 + ((x - 14) % 17) * 0.45 : x > 176 && x < 246 ? 62 + ((246 - x) % 14) * 0.5 : 82);
  fill((x, y) => y > roof(x) && y < 92, (x, y) => (y > 72 && y % 7 < 3 && x % 10 < 5 && roof(x) < 80 ? 14 : 2), 0, 50, 255, 92);
  for (const [cx, t] of [[30, 28], [196, 22], [228, 36]]) { fill((x, y) => Math.abs(x - cx) < 4 + (y - t) * 0.05 && y >= t && y < 90, (x) => (x < cx ? 6 : 2)); fill((x, y) => { const u = (t - y) / 22; return u > 0 && u < 1 && Math.abs(x - cx - u * u * 40) < 5 + u * 9; }, (x, y, a) => ((a + y) & 1 ? 8 : 7)); }
  // the bus on the embankment
  fill((x, y) => y > 86 && y < 104, (x, y) => (y < 88 ? 15 : y > 101 ? 7 : 8));
  fill((x, y) => x > 150 && x < 238 && y > 58 && y < 96, (x, y, a) => ((y > 62 && y < 72) || (y > 78 && y < 86) ? (x % 14 < 11 ? 15 : 6) : y > 73 && y < 76 ? 15 : shade(a, y, [255, 130, 0], 1.05)));
  for (const cx of [170, 220]) fill((x, y) => Math.hypot(x - cx, y - 96) < 7, (x, y) => (Math.hypot(x - cx, y - 96) < 3 ? 7 : 0));
  // the log
  fill((x, y) => x > 6 && x < 250 && Math.abs(y - 150) < 14, (x, y, a) => (x < 24 && Math.hypot((x - 16) / 9, (y - 150) / 13) < 1 ? (Math.hypot((x - 16) / 9, (y - 150) / 13) % 0.5 < 0.25 ? 14 : 6) : shade(a, y, [190, 110, 40], 1.25 - (y - 136) / 28 + ((y * 7 + (x >> 5) * 3) % 9 === 0 ? -0.35 : 0))));
  // the frog, with a conjuror's top hat
  const el = (cx, cy, rx, ry) => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
  const part = (cx, cy, rx, ry, rgb) => { fill(el(cx, cy, rx + 4, ry + 3), 0); fill(el(cx, cy, rx, ry), (x, y, a) => shade(a, y, rgb, 1.2 - 0.6 * Math.max(0, Math.hypot((x - cx) / rx + 0.35, (y - cy) / ry + 0.4) - 0.25))); };
  const G = [70, 235, 60];
  part(58, 128, 24, 13, G); part(142, 128, 24, 13, G); part(100, 118, 34, 26, G); fill(el(100, 126, 22, 17), (x, y, a) => shade(a, y, [255, 250, 130], 1));
  part(70, 139, 15, 5, G); part(130, 139, 15, 5, G); part(100, 88, 44, 25, G); part(74, 66, 16, 15, G); part(126, 66, 16, 15, G); fill(el(100, 86, 42, 22), (x, y, a) => shade(a, y, G, 1.1 - 0.4 * Math.max(0, (x - 90) / 50)));
  for (const cx of [75, 125]) { fill(el(cx, 65, 11, 11), 15); fill(el(cx + 3, 67, 5, 7), 0); fill(el(cx + 1, 64, 2, 2), 15); }
  fill((x, y) => { const d = Math.hypot((x - 100) / 34, (y - 84) / 17); return y > 86 && d > 0.88 && d < 1.04; }, 0); for (const cx of [94, 106]) fill(el(cx, 81, 2.2, 1.6), 0);
  fill(el(68, 92, 7, 4), 10); fill(el(132, 92, 7, 4), 10);
  fill((x, y) => el(100, 54, 27, 5)(x, y) || (Math.abs(x - 100) < 19 + (54 - y) * 0.12 && y > 29 && y < 55), 0); fill((x, y) => el(100, 53, 24, 3)(x, y) || (Math.abs(x - 100) < 16 + (54 - y) * 0.12 && y > 31 && y < 54), (x, y) => (y > 44 && y < 50 ? 2 : x < 92 ? 9 : 1));
  // a wand with a star
  fill((x, y) => Math.abs((x - 160) * 0.75 + (y - 122)) < 2.6 && x > 146 && x < 184, (x) => (x > 176 ? 15 : 0)); fill((x, y) => { const a = Math.atan2(y - 100, x - 188), d = Math.hypot(x - 188, y - 100); return d < 7 + 6 * Math.cos(5 * (a + Math.PI / 2)); }, (x, y) => (Math.hypot(x - 188, y - 100) < 4 ? 15 : 14));
  for (const [x, y] of [[206, 112], [172, 90], [204, 84], [214, 128]]) { fill((a, b) => Math.abs(a - x) + Math.abs(b - y) < 4, 15); }
  // the title
  const sx = 4, sy = 4, w = NAME.length * 8 * sx - sx, x0 = (256 - w) >> 1, y0 = 2, on = (x, y) => { const c = Math.floor(x / (8 * sx)), k = L[NAME[c]], r = k && k[Math.floor(y / sy)]; return x >= 0 && y >= 0 && !!r && r[Math.floor((x - c * 8 * sx) / sx)] === '#'; };
  for (let pass = 0; pass < 2; pass++) for (let y = -2; y < 7 * sy + 5; y++) for (let x = -4; x < w + 8; x += 2) { const X = (x0 + x) >> 1, Y = y0 + y; if (!pass) { if (on(x - 4, y - 3) || on(x - 2, y - 2)) put(X, Y, 0); else if (on(x + 2, y) || on(x - 2, y) || on(x, y + 2) || on(x, y - 2)) put(X, Y, 0); } else if (on(x, y)) put(X, Y, !on(x, y - 1) ? 15 : y < 11 ? 14 : y < 15 ? (X + Y & 1 ? 14 : 12) : y < 21 ? 12 : 4); }
  return px;
}

function main() {
  fs.writeFileSync(path.join(DIR, 'gfx.inc'), inc);
  const px = painting(), vram = new Uint8Array(12288);
  for (let i = 0; i < px.length; i += 2) vram[i >> 1] = px[i] << 4 | px[i + 1];
  const pic = process.argv.indexOf('--pictures');
  if (pic > 0) {
    const out = process.argv[pic + 1], G = [0, 0x3f, 0x3c, 0x0c, 0x08, 0x30, 0x38, 0x24, 0x06, 0x0b, 0x15, 0x2a, 0x3b, 0, 0x1f, 0x10].map((c) => [(c >> 4 & 3) * 85, (c >> 2 & 3) * 85, (c & 3) * 85]);
    png(path.join(out, 'ho-loading.png'), 512, 384, (x, y) => PAL[px[(y >> 1) * 128 + (x >> 2)]]);
    const all = [...PICS, ...META, ...TURTLES];
    png(path.join(out, 'ho-cast.png'), 12 * 48, Math.ceil(all.length / 12) * 48, (x, y) => { const g = all[Math.floor(y / 48) * 12 + Math.floor(x / 48)]; return g ? (g[Math.floor(y % 48 / 3)][Math.floor(x % 48 / 3)] ? G[g[Math.floor(y % 48 / 3)][Math.floor(x % 48 / 3)]] : [60, 40, 70]) : [40, 40, 40]; });
  }
  console.log(`${TOTAL} of 448 tiles; ${patterns.length} patterns of music, ${chordTable.length} chords`);
  if (!fs.existsSync(path.join(DIR, 'game.asm'))) return;
  const { image, written, symbols } = assemble(fs.readFileSync(path.join(DIR, 'game.asm'), 'utf8'), { baseDir: DIR, fileName: 'game.asm', fill: 0 });
  let end = 65536; while (!written[end - 1]) end--;
  const code = image.slice(0x8000, end);
  fs.writeFileSync(path.join(DIR, 'game.bin'), code);
  fs.writeFileSync(path.join(DIR, 'game.sym'), [...symbols.entries()].sort((a, b) => a[1] - b[1]).map(([k, v]) => (v & 0xffff).toString(16).toUpperCase().padStart(4, '0') + ' ' + k).join('\n') + '\n');
  const t = K.writeTape(path.join(DIR, '..', 'hopit'), DIR, 'HOP IT', vram, code);
  console.log(`machine code ${code.length} bytes, up to &${end.toString(16).toUpperCase()}; tape ${t.toFixed(0)} s`);
}
module.exports = { SONGS, patterns, M, LEVELS };
if (require.main === module) main();
