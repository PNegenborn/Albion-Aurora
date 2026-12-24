// The stage of Manchester Magic, on the title page of Hop It!: it has
// curtains, light bulbs, the name on playing cards, and Stanley's top hat.
// Used by tools/hopit.js (Chip Shop Panic only uses the bulbs); the Z80 side is
// tapes/magic/stage.asm.
'use strict';
const { tileOf, BIG, dbs } = require('./spaceattack.js');
const L = Object.assign({}, BIG, { H: ['##...##', '##...##', '##...##', '#######', '##...##', '##...##', '##...##'], O: ['.#####.', '##...##', '##...##', '##...##', '##...##', '##...##', '.#####.'], I: ['#######', '..###..', '..###..', '..###..', '..###..', '..###..', '#######'], N: ['##...##', '###..##', '####.##', '##.####', '##..###', '##...##', '##...##'] });

// ink: which palette register is W(hite) K(black) R(ed) M(dark red) O(gold) y(ellow) n(wood) b(lue).
// words: { text, row, col, tw, th, sx, sy, wave }: cards of tw x th tiles, letters sx x sy times as big.
function stage(ink, words) {
  const v = (c) => (c === '.' || !c ? 0 : ink[c]), tiles = [], seen = new Map(), map = Array(768).fill(255);
  const put = (row, col, f, share = true) => { const t = tileOf((x, y) => v(f(x, y))), k = t.join(); if (share && seen.has(k)) { map[row * 32 + col] = seen.get(k); return; } if (share) seen.set(k, tiles.length); map[row * 32 + col] = tiles.length; tiles.push(t); };
  const bulb = (on) => (x, y) => { const d = Math.hypot(x - 3.5, y - 3.5); return d < 1.6 ? (on ? 'W' : 'O') : d < 3 ? (on ? 'y' : 'n') : '.'; };
  // the bulbs come first: tile 0 and 1, and they change places all the time
  let n = 0; const lamp = (r, c) => put(r, c, bulb(!(n++ & 1)));
  for (let c = 4; c < 28; c++) lamp(2, c); for (let r = 3; r < 9; r++) lamp(r, 27); for (let c = 26; c > 3; c--) lamp(8, c); for (let r = 7; r > 2; r--) lamp(r, 4);
  for (const w of words) [...w.text].forEach((ch, i) => {
    if (ch === ' ') return; const W = w.tw * 8, H = w.th * 8, l = L[ch], ox = (W - 7 * w.sx) >> 1, oy = (H - 7 * w.sy) >> 1, red = i & 1;
    const at = (x, y) => { const ex = Math.min(x, W - 1 - x), ey = Math.min(y, H - 1 - y); if (ex + ey < 1 || x === W - 1) return '.'; const a = Math.floor((x - ox) / w.sx), b = Math.floor((y - oy) / w.sy); if (l[b] && l[b][a] === '#') return red ? 'R' : 'K'; return ey === 0 || ex === 0 ? 'O' : 'W'; };
    for (let r = 0; r < w.th; r++) for (let c = 0; c < w.tw; c++) put(w.row + (w.wave ? i & 1 : 0) + r, w.col + i * w.tw + c, (x, y) => at(c * 8 + x, r * 8 + y));
  });
  // what the figures pass behind: the curtains, the boards and the hat
  const over = tiles.length, fold = (x) => 'MRRRRMMK'[x & 7];
  for (let c = 0; c < 32; c++) put(0, c, (x, y) => (y > 5 + (x === 0 || x === 7 ? -2 : x === 1 || x === 6 ? -1 : 0) ? (y > 6 ? '.' : 'y') : y === 4 ? 'O' : fold(x + 4)));
  for (let r = 1; r < 21; r++) for (let c = 0; c < 3; c++) { const edge = c === 2, bottom = r === 20; const f = (x, y) => (edge && x > 5 ? (x === 6 ? 'O' : '.') : bottom && y > 5 ? 'y' : fold(x)); put(r, c, f); put(r, 31 - c, (x, y) => f(7 - x, y)); }
  for (let c = 0; c < 32; c++) put(21, c, (x, y) => (y === 0 ? 'O' : y === 7 ? 'K' : x === 7 && c % 2 ? 'K' : 'n'));
  const hat = (x, y) => {                       // 48 x 24: the hat stands on its crown, the wand leans on it
    const rim = ((x - 20) / 18) ** 2 + ((y - 5) / 4.6) ** 2, inside = ((x - 20) / 14) ** 2 + ((y - 4.6) / 2.6) ** 2;
    if (inside < 1) return 'M'; if (rim < 1) return rim > 0.8 && y < 6 ? 'W' : 'b';
    if (y > 5 && y < 24 && Math.abs(x - 20) < 13.4 - (y - 6) * 0.08) return y < 13 ? 'R' : x < 11 ? 'W' : x < 13 || x > 30 ? 'K' : 'b';
    const d = Math.abs((x - 38) * 0.86 + (y - 14) * 0.5); if (d < 1.5 && y > 4 && y < 24) return y < 9 || y > 20 ? 'W' : 'n';
    const a = Math.atan2(y - 3.5, x - 43.5), q = Math.hypot(x - 43.5, y - 3.5); return q < 2.6 + 1.6 * Math.cos(5 * (a + Math.PI / 2)) ? 'y' : '.';
  };
  for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) put(18 + r, 13 + c, (x, y) => { const h = hat(c * 8 + x, r * 8 + y); return h; });
  if (over > 200 || tiles.length > 254) throw new Error('stage: too many tiles');
  const inc = `N_STAGE  equ ${tiles.length}\nSTAGE_OVER equ ${over}\ng_stage:\n${dbs(tiles.flat(), 16)}\ng_stagemap:\n${dbs(map, 32)}\n`;
  return { tiles, map, over, inc };
}
module.exports = { stage };
