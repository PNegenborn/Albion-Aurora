// The first harbour of Ship Canal: a warehouse of five storeys, the people and
// animals in it, and where everything lies. Used by tools/shipcanal.js.
'use strict';
const { tileOf } = require('./spaceattack.js');
const { I } = require('./shipcanal-art.js');
const t8 = (f) => tileOf((x, y) => { const v = f(x, y); return v ? I(v) : 0; });
const art = (rows, key = {}) => t8((x, y) => { const c = (rows[y] || '')[x]; return !c || c === '.' ? '' : key[c] || c; });

// ---- tiles, in this order: what you walk past, ladders, what you stand on, what stops you ----
const tiles = [], H = {}; const add = (n, ...t) => { H[n] = tiles.length; tiles.push(...t); };
add('EMPTY', t8(() => '')); add('SKY', t8(() => 'S'));
add('BACK', t8((x, y) => ((y === 1 && x < 4) || (y === 5 && x > 4) ? 'D' : '')));
const win = (x, y) => (x < 1 || x > 14 || y < 1 || y > 14 ? 'n' : x === 7 || x === 8 || y === 7 ? 'n' : x + y < 9 ? 'w' : 'b');
add('WIN', ...[[0, 0], [8, 0], [0, 8], [8, 8]].map(([a, b]) => t8((x, y) => win(x + a, y + b))));
add('LAMP', t8((x, y) => (y < 2 && x === 3 ? 'L' : y > 1 && y < 4 && Math.abs(x - 3.5) < y ? 'G' : y > 3 && y < 6 && x > 1 && x < 6 ? 'y' : '')));
add('KEYBIT', art(['........', '........', '.LL.....', 'L..LLLLL', 'L..LLLLL', '.LL..L.L', '........', '........']), art(['........', '........', '........', 'LLLL....', 'LLLL....', '.L.L....', '........', '........']));
add('LID', t8((x, y) => (y < 2 || (x === 0 && y < 4) ? '' : y === 2 ? 'y' : y === 7 ? 'y' : 'n')), t8((x, y) => (y < 2 || (x === 7 && y < 4) ? '' : y === 2 ? 'y' : y === 7 ? 'y' : 'n')));
const SIGNS = [['....DD..', '..D.DD.D', '.DDDD.DD', '.DDDDDD.'], ['.cc.....', '.cc.nnnn', '.cc.cccc', '.cc.nnnn'], ['..WWWW..', '.W..R.W.', '.W..RRW.', '..WWWW..']];
for (const [i, n] of ['COAL', 'PLANK', 'CLOCK'].entries()) add(n, ...[0, 1].map((s) => t8((x, y) => { const X = x + s * 8; if (y === 7) return 'y'; if (X === 0 || X === 15) return 'y'; const c = y > 0 && y < 5 && X > 3 && X < 12 ? SIGNS[i][y - 1][X - 4] : 'n'; return c === '.' || c === 'n' ? 'r' : c === 'D' ? '' : c; })));
const rung = (s) => t8((x, y) => { const X = x + s * 8; return X === 2 || X === 13 ? 'c' : (y & 3) === 1 && X > 2 && X < 13 ? 'n' : ''; });
add('LADDER', rung(0), rung(1));
add('FLOOR', t8((x, y) => (y === 0 ? 'c' : y < 4 ? 'n' : y === 4 ? 'D' : x % 8 === 3 && y < 7 ? 'D' : ''))); add('GANG', t8((x, y) => (y === 0 ? 'W' : y < 3 ? (x % 4 === 3 ? 'D' : 'c') : 'S')));
const belt = (f) => t8((x, y) => (y === 0 || y === 5 ? ((x + 8 - f * 2) % 8 < 3 === (y === 0) ? 'y' : 'D') : y < 5 ? ((x % 4 === 1 || x % 4 === 2) && y > 1 && y < 4 ? 'L' : 'D') : ''));
add('BELTR', belt(0)); add('BELTL', belt(0));
add('WALL', t8((x, y) => (y % 4 === 3 || (x + (y & 4 ? 4 : 0)) % 8 === 7 ? '' : 'r')));
const MARK = [['...WW...', '...WW...', '.WWWWWW.', '...WW...', 'W..WW..W', 'WW.WW.WW', '.WWWWWW.', '...WW...'], ['........', '..WWW..W', '.WWWWWWW', 'WW.WWWW.', 'WWWWWWW.', '.WWWWWWW', '..WWW..W', '........'], ['...WW...', '...WW...', 'WWWWWWWW', '.WWWWWW.', '..WWWW..', '.WWWWWW.', '.WW..WW.', '........'], ['........', 'W..WW..W', 'W..WW..W', 'WW.WW.WW', 'WWWWWWWW', 'WWWWWWWW', '........', 'WWWWWWWW']];
for (const [i, c] of ['b', 'G', 'D', 'R'].entries()) add('DOOR' + (i + 1), t8((x, y) => (x === 0 || x === 7 ? 'L' : y % 4 === 3 ? '' : c)), t8((x, y) => (MARK[i][y][x] === 'W' ? (i === 2 ? 'y' : 'W') : c)));
const belts = [0, 1, 2, 3].map(belt);

// ---- pictures of 16 x 16 ----
const g16 = (rows) => Array.from({ length: 16 }, (_, y) => Array.from({ length: 16 }, (_, x) => { const c = (rows[y] || '')[x]; return !c || c === '.' ? 0 : I(c); }));
const PICS = [], P = {}; const pic = (n, ...g) => { P[n] = PICS.length; PICS.push(...g.map(g16)); };
const head = ['.....WWWWWW.....', '....WWWWWWWW....', '....WWWWWWWW....', '.....LLLLLL.....', '....nnsssss.....', '....nnss.s......', '...nnnsssss.....', '..n...ssss......'], pad = (n) => Array(n).fill('');
pic('NELL', [...head, '....RRRWWR......', '...RRRRWWWR.....', '...RRRRWWWR.....', '...ss.RWWWss....', '.....bbbbbb.....', '.....bbbbbb.....', '.....bb..bb.....', '.....nnn.nnn....'],
  [...head, '....RRRWWR......', '..RRRRRWWWRR....', '.ssRRRRWWW.ss...', '.....RRWWW......', '.....bbbbbb.....', '....bbb..bbb....', '...bbb....bb....', '..nn......nnn...'],
  [...head, '....RRRWWR......', '....RRRWWWR.....', '....RRssWWR.....', '.....RRWWW......', '.....bbbbbb.....', '......bbbb......', '......bbb.......', '......nnnn......'],
  ['.....WWWWWW.....', '....WWWWWWWW....', '....WWWWWWWW....', '.....LLLLLL.....', '.....nnnnnn..s..', '.....nnnnnn.sR..', '......nnnn..RR..', '.s....nnnn.RR...', '.sRRRRRWRRRR....', '..RRRRRWRRR.....', '.....RRWRR......', '.....RWWWR......', '.....bbbbbb.....', '.....bb.bbb.....', '.....bb.nnn.....', '....nnn.........']);
pic('RAT', [...pad(9), '..........LL....', '........LLLLL...', '.....LLLLLL.LL..', '...LLLLLLLLLLLs.', '.s.LLLLLLLLLL...', 's..LL.L..L.LL...', '.ssss.s..s......'], [...pad(9), '..........LL....', '........LLLLL...', 's....LLLLLL.LL..', '.s.LLLLLLLLLLLs.', '.s.LLLLLLLLLL...', '..sLL..LL.L.....', '......s..s.s....']);
const watch = (legs, eye, arm) => ['.....bbbbbb.....', '....bbbbbbbb....', '....yybbbbbbb...', '.....sssss......', eye, '.....sLLLLL.....', '......LLL.......', '....bbbbbb......', ...arm, '....bbbbbb......', '....bbbbbb......', ...legs];
const lampArm = ['...bbbbybbsssL..', '...bbbbbbb..yyy.', '...bbbbybb..yWy.', '...ssbbbbb..yyy.'];
pic('WATCH', watch(['....DDD.DDD.....', '....DD...DD.....', '....nnn..nnn....'].slice(0, 2), '.....ss.s.s.....', lampArm), watch(['.....DDDDD......', '.....nnnn.......'], '.....ss.s.s.....', lampArm), ['............WWWW', '..............W.', '.....bbbbbb..W..', '....bbbbbbbbWWWW', '....yybbbbbbb...', '.....sssss......', '.....s...s......', '.....sLLLLL.....', '......LLL.......', '....bbbbbb......', '...bbbbybb......', '...bbbbbbbss....', '...ssbbybb..yyy.', '....bbbbbb..yWy.', '....DDDDDDDDyyy.', '....DDDDDDDnn...']);
pic('CAT', [...pad(6), '..........y..y..', 'y.........yyyy..', '.y........y.y.y.', '..y.......yyyyy.', '..yyyyyyyyyyyy..', '...ynyynyynyyy..', '...yyyyyyyyyy...', '..yyy.....yyy...', '.yy.........yy..', 'cc...........cc.'], [...pad(6), '..........y..y..', '..........yyyy..', 'yyy.......y.y.y.', '..yy......yyyyy.', '...yyyyyyyyyyy..', '...ynyynyynyyy..', '...yyyyyyyyyy...', '....yyy..yyy....', '.....yy.yy......', '......ccc.cc....']);
pic('LIFT', ['LLLLLLLLLLLLLLLL', 'yDyDyDyDyDyDyDyD', 'DDDDDDDDDDDDDDDD', '..DD........DD..']); pic('PALLET', ['cccccccccccccccc', 'nnnnnnnnnnnnnnnn', '.nn....nn....nn.', '.nn....nn....nn.']);
pic('ROPES', ['......DDDD......', '.......LL.......', '.......L........', '......L.L.......', '......L.L.......', '.....L...L......', '.....L...L......', '....L.....L.....', '....L.....L.....', '...L.......L....', '...L.......L....', '..L.........L...', '..L.........L...', '.L...........L..', '.L...........L..', 'L.............L.']);

// ---- the building: rows 1 to 21 of the screen; the floors are in rows 5, 9, 13, 17 and 21 ----
const FL = [5, 9, 13, 17, 21], map = Array.from({ length: 22 }, () => Array(32).fill(H.BACK)), put = (c, r, t) => { map[r][c] = t; };
for (let r = 1; r < 22; r++) { for (let c = 0; c < 3; c++) put(c, r, H.SKY); put(3, r, H.WALL); put(31, r, H.WALL); }
for (const r of [1, ...FL]) for (let c = 3; c < 32; c++) put(c, r, H.FLOOR);
for (let r = 10; r < 13; r++) put(3, r, H.EMPTY); for (let c = 0; c < 3; c++) put(c, 13, H.GANG);
for (const r of [9, 13, 17]) for (const c of [14, 15]) put(c, r, H.EMPTY);                     // the shaft of the lift
for (let r = 6; r < 21; r++) for (const c of [14, 15]) if (map[r][c] === H.BACK) put(c, r, H.EMPTY);
for (let c = 10; c < 20; c++) put(c, 5, H.EMPTY);                                               // the hole in the top floor
const LADDERS = [[25, 0], [28, 1], [20, 2], [6, 3], [28, 3]]; for (const [c, s] of LADDERS) for (let r = FL[s]; r < FL[s + 1]; r++) { put(c, r, H.LADDER); put(c + 1, r, H.LADDER + 1); }
for (let c = 9; c < 13; c++) put(c, 17, H.BELTR); for (let c = 17; c < 23; c++) put(c, 9, H.BELTL);
for (const [c, s, k] of [[24, 3, 1], [24, 2, 2], [12, 1, 3], [8, 0, 4]]) for (const [d, o] of [[3, 0], [2, 1], [1, 0]]) put(c, FL[s] - d, H['DOOR' + k] + o);
for (let r = 18; r < 21; r++) put(18, r, H.WALL);
for (const [c, s] of [[21, 0], [28, 0], [18, 1], [11, 2], [17, 2], [9, 3], [22, 3], [12, 4], [22, 4]]) for (let i = 0; i < 4; i++) { const x = c + (i & 1), y = FL[s] - 3 + (i >> 1); if (map[y][x] === H.BACK) put(x, y, H.WIN + i); }
for (const [c, s] of [[5, 0], [7, 1], [6, 2], [27, 2], [4, 3], [27, 4], [8, 4]]) put(c, FL[s] - 3, H.LAMP);
const flat = map.slice(1).flat(), packed = []; for (let i = 0; i < flat.length;) { let n = 1; while (i + n < flat.length && flat[i + n] === flat[i] && n < 255) n++; packed.push(n, flat[i]); i += n; } packed.push(0);

// ---- what lies there: [kind, column, storey]. 1-4 a key, 5 coal, 6 planks, 7 a clock ----
const ITEMS = [[1, 10, 4], [3, 24, 4], [2, 4, 3], [4, 9, 1], [7, 4, 4], [5, 20, 4], [5, 18, 3], [6, 26, 3], [7, 26, 2], [5, 5, 1], [7, 22, 0], [6, 5, 0]];
const quad = (k) => (k < 5 ? [H.EMPTY, H['DOOR' + k] + 1, H.KEYBIT, H.KEYBIT + 1] : [H.LID, H.LID + 1, H[['COAL', 'PLANK', 'CLOCK'][k - 5]], H[['COAL', 'PLANK', 'CLOCK'][k - 5]] + 1]);
// ---- who lives there: [kind, first x, storey, last x]. 1 rat, 2 watchman, 3 cat.
// A rat never comes to the foot of a ladder or the edge of the shaft: there is nowhere to go there
const FOLK = [[1, 66, 4, 126], [1, 152, 4, 206], [1, 134, 3, 150], [1, 168, 0, 188], [2, 132, 1, 182], [3, 64, 2, 176]];
const folk = FOLK.flatMap(([k, a, s, b]) => [k, b, FL[s] * 8 - 16, 255, a, b, 0, 0]);
module.exports = { H, tiles, belts, PICS, P, packed, map, FL, ITEMS, items: ITEMS.flatMap(([k, c, s]) => [k, c, FL[s] - 2]), quads: [1, 2, 3, 4, 5, 6, 7].flatMap(quad), folk, LADDERS };
