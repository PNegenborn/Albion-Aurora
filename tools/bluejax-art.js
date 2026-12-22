// Blue Jax: the landscape and the cast. Everything solid is a small 3D model
// that is drawn in slanted perspective: u is the way Jax flies (up and to the
// right), v is across it (down and to the right), z is up. One unit of u or v
// is 2 pixels sideways and 1 up or down, one unit of z is 1 pixel.
'use strict';
const { tileOf } = require('./spaceattack.js');
// palette registers of the game
const C = { none: 0, white: 1, grass: 2, dark: 3, water: 4, light: 5, red: 6, wine: 7, blue: 8, sky: 9, yellow: 10, brown: 11, stone: 12, grey: 13, skin: 14, black: 15 };
const DAY = [0x00, 0x3f, 0x18, 0x04, 0x06, 0x1b, 0x30, 0x20, 0x03, 0x17, 0x3c, 0x24, 0x2a, 0x15, 0x39, 0x00];

class Canvas {
  constructor(w, h, ox, oy) { this.w = w; this.h = h; this.ox = ox; this.oy = oy; this.px = new Uint8Array(w * h); this.z = new Float32Array(w * h).fill(-1e9); }
  set(x, y, c, d = 0) { x = Math.floor(x + this.ox); y = Math.floor(y + this.oy); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = y * this.w + x; if (d < this.z[i]) return; this.z[i] = d; this.px[i] = c; }
  get(x, y) { return this.px[(y + this.oy) * this.w + x + this.ox] || 0; }
}
// A model at the pixel (ax, ay), turned about u (bank), v (nose) and z (yaw).
function model(cv, ax, ay, { bank = 0, nose = 0, yaw = 0, k = 1, flat = null } = {}) {
  const [sb, cb, sn, cn, sy, cy] = [bank, bank, nose, nose, yaw, yaw].map((a, i) => (i & 1 ? Math.cos(a) : Math.sin(a)));
  const dot = (u, v, z, c) => {
    if (!c) return;
    let a = v * cb - z * sb, b = v * sb + z * cb; v = a; z = b;
    a = u * cn - z * sn; b = u * sn + z * cn; u = a; z = b;
    a = u * cy - v * sy; b = u * sy + v * cy; u = a; v = b;
    if (flat !== null) { z = 0; c = flat; }
    cv.set(ax + 2 * (u + v) * k, ay + (v - u) * k - z * k, c, (v - u) + z);
  };
  const S = 0.24, SZ = 0.45, N = (c, a, b) => (typeof c === 'function' ? c(a, b) : c);
  return {
    dot,
    // a block: its top, the side towards us on the left (-u) and on the right (+v)
    box(u, v, z, du, dv, dz, top, left, right) {
      for (let a = 0; a <= du; a += S) for (let b = 0; b <= dv; b += S) { dot(u + a, v + b, z + dz, N(top, a, b)); }
      for (let c = 0; c < dz; c += SZ) { for (let b = 0; b <= dv; b += S) dot(u, v + b, z + c, N(left, b, c)); for (let a = 0; a <= du; a += S) dot(u + a, v + dv, z + c, N(right, a, c)); }
    },
    // a roof with its ridge along u
    roof(u, v, z, du, dv, dz, light, shade, end) {
      for (let a = 0; a <= du; a += S) for (let t = 0; t <= 1; t += 0.03) { dot(u + a, v + dv / 2 * t, z + dz * t, N(light, a, t)); dot(u + a, v + dv - dv / 2 * t, z + dz * t, N(shade, a, t)); }
      for (let t = 0; t <= 1; t += 0.04) for (let b = dv / 2 * t; b <= dv - dv / 2 * t; b += S) dot(u, v + b, z + dz * t, N(end, b, t));
    },
    tube(u, v, z, r, dz, side, top, r2 = r) {
      for (let c = 0; c <= dz; c += SZ) { const q = r + (r2 - r) * c / dz; for (let a = 0; a < 6.3; a += 0.08) dot(u + q * Math.cos(a), v + q * Math.sin(a), z + c, N(side, a, c)); }
      for (let q = 0; q <= r2; q += 0.2) for (let a = 0; a < 6.3; a += 0.1) dot(u + q * Math.cos(a), v + q * Math.sin(a), z + dz, N(top, a, q));
    },
    ball(u, v, z, ru, rv, rz, col) {
      for (let a = 0; a < 6.3; a += 0.09) for (let b = -1.57; b <= 1.58; b += 0.07) dot(u + ru * Math.cos(a) * Math.cos(b), v + rv * Math.sin(a) * Math.cos(b), z + rz * Math.sin(b), N(col, a, b));
    },
  };
}

// ---------------------------------------------------------------------------
//  The ground. s = the line along which the land runs: y + x / 2.
// ---------------------------------------------------------------------------
const ROWS = 40, COLS = 16;
const mod = (a, n) => ((a % n) + n) % n;
function ground(x, s) {
  if (s >= 72 && s < 104) {
    const e = Math.min(s - 72, 103 - s); if (e < 2) return C.brown; if (e < 3) return C.light;
    return mod(x + (s & 8 ? 6 : 0), 16) < 5 && mod(s, 8) === 4 ? C.light : C.water;
  }
  if (s >= 216 && s < 240) { if (s === 216 || s === 239) return C.dark; if ((s === 227 || s === 228) && mod(x, 16) < 8) return C.white; return s < 218 || s > 237 ? C.stone : C.grey; }
  for (const h of [32, 280]) if (s >= h && s < h + 6) return s < h + 2 ? (mod(x, 8) < 6 ? C.dark : C.grass) : s === h + 5 ? C.black : C.dark;
  return C.grass;
}
const snap = (x, s) => Math.round((s - (x >> 1)) / 8) * 8 + (x >> 1);
class Chunk {
  constructor(name) { this.name = name; this.jobs = []; this.things = []; }
  // everything below is at (x, s): the pixel where the middle of it stands
  // (moved a little, so that equal things have equal tiles)
  at(x, s, draw, target) { s = snap(x, s); this.jobs.push({ x, s, draw, target }); return this; }
  thing(kind, x, s, h = 0) { s = snap(x, s); this.things.push({ kind, x, s, h }); return this; }
  paint(blue) {
    const cv = new Canvas(COLS * 8, ROWS * 8 + 64, 0, 64);
    for (let x = 0; x < COLS * 8; x++) for (let y = -64; y < ROWS * 8; y++) { const s = y + (x >> 1); if (s >= 0 && s < ROWS * 8) cv.set(x, y, ground(x, s), -1e8); }
    this.jobs.forEach((j, i) => j.draw(cv, j.x, j.s - (j.x >> 1), blue === i));
    return cv;
  }
}
const cell = (cv, c, r) => tileOf((x, y) => cv.get(c * 8 + x, (r - (c >> 1)) * 8 + y));

// ---- what stands on it ----
const tuft = (cv, x, y) => { for (const [a, b] of [[2, 4], [3, 3], [3, 5], [5, 4], [4, 6]]) cv.set(x + a, y + b, C.dark); };
const flowers = (c) => (cv, x, y) => { for (const [a, b] of [[1, 2], [5, 1], [3, 5], [6, 6]]) { cv.set(x + a, y + b, c); cv.set(x + a, y + b + 1, C.dark); } };
const tree = (cv, x, y) => {
  for (let j = 0; j < 5; j++) for (let i = -7; i < 9; i++) if (Math.hypot(i / 8, (j - 2) / 2.6) < 1) cv.set(x + i, y + j - 1, C.dark);
  for (let j = 0; j < 5; j++) for (let i = -1; i < 2; i++) cv.set(x + i, y - 4 + j, C.brown);
  for (let j = -16; j < 0; j++) for (let i = -7; i < 8; i++) { const d = Math.hypot(i / 7, (j + 9) / 7); if (d < 1) cv.set(x + i, y + j, d > 0.86 ? C.black : Math.hypot((i + 2) / 7, (j + 11) / 7) < 0.5 && (i + j) & 1 ? C.grass : C.dark); }
};
const cottage = (cv, x, y) => { const m = model(cv, x, y); m.box(-4, -4, 0, 8, 8, 8, 0, (b, z) => (b > 3.2 && b < 5 && z < 6 ? C.brown : C.white), (a, z) => ((a % 5 > 1.6 && a % 5 < 3.6 && z > 3 && z < 7) ? C.sky : C.stone)); m.roof(-4.4, -4.4, 8, 8.8, 8.8, 5, C.brown, C.wine, C.white); m.box(1, -1, 12, 1.4, 1.4, 4, C.black, C.brown, C.wine); };
// The other firm's sign: red and yellow, or painted blue with a white smile
const sign = (blue, w, h) => (b, z) => {
  const x = b / w, y = z / h; if (x < 0.05 || x > 0.95 || y < 0.08 || y > 0.93) return blue ? C.sky : C.yellow;
  if (blue) return Math.hypot(x - 0.35, (y - 0.68) * 0.8) < 0.09 || Math.hypot(x - 0.65, (y - 0.68) * 0.8) < 0.09 || (y < 0.45 && Math.abs(Math.hypot(x - 0.5, (y - 0.5) * 0.8) - 0.27) < 0.055) ? C.white : C.blue;
  return Math.abs(x - 0.5) + Math.abs(y - 0.5) * 0.8 < 0.3 ? (Math.abs(x - 0.5) < 0.08 ? C.red : C.yellow) : C.red;
};
const billboard = (cv, x, y, blue) => { const m = model(cv, x, y); for (const v of [-6, 5]) m.box(0, v, 0, 1, 1, 7, C.brown, C.brown, C.black); m.box(-0.5, -8, 6, 1.6, 16, 17, C.white, sign(blue, 16, 17), C.black); };
const roofSign = (w, d, blue) => (a, b) => { const x = b / d, y = a / w; if (x < 0.07 || x > 0.93 || y < 0.07 || y > 0.93) return blue ? C.sky : C.yellow; return blue ? sign(true, 1, 1)(x, y) : Math.abs(x - y) < 0.12 || Math.abs(x + y - 1) < 0.12 ? C.yellow : C.red; };
const shop = (cv, x, y, blue) => { const m = model(cv, x, y); m.box(-6, -6, 0, 12, 12, 12, roofSign(12, 12, blue), (b, z) => (z < 8 && z > 1 && b > 1.5 && b < 10.5 && b % 4 > 0.8 ? C.sky : z >= 9 ? (blue ? C.blue : C.red) : C.stone), (a, z) => (z >= 9 ? (blue ? C.blue : C.wine) : a > 5 && a < 8 && z < 7 ? C.black : C.grey)); };
const chimney = (cv, x, y) => { const m = model(cv, x + 4, y + 2); m.tube(0, 0, 0, 1.3, 48, (a, z) => (z > 41 ? C.white : Math.floor(z) % 8 === 7 ? C.black : a > 0.9 && a < 3.4 ? C.wine : C.brown), C.black, 1.2); };
const cannon = (cv, x, y, blue) => { const m = model(cv, x, y); m.tube(0, 0, 0, 2.7, 5, (a) => (a > 0.8 && a < 3.6 ? (blue ? C.blue : C.wine) : blue ? C.sky : C.red), blue ? C.sky : C.stone); m.tube(0, 0, 5, 1.2, 8, blue ? C.white : C.black, C.grey, 1.4); };
const bridge = (cv, x, y) => { const m = model(cv, x, y); m.box(-3, -18, 0, 6, 36, 5, (a) => (a < 0.8 || a > 5.2 ? C.white : C.grey), (b, z) => ((Math.hypot((b % 12.6) - 6.3, z * 0.9) < 4 ? C.black : z > 4 ? C.white : C.stone)), C.stone); };
const strip = (from, to) => (cv, x, y) => {   // the runway, along u; s = its middle line
  for (let px = from; px < to; px++) for (let s = -20; s < 20; s++) { const yy = y + (x >> 1) - (px >> 1) + s, e = Math.abs(s + 0.5); cv.set(px, yy, e > 19 ? C.white : e > 17 ? C.stone : e < 1.6 && mod(px, 32) < 16 ? C.white : C.grey, -1e6); }
};
const hangar = (cv, x, y) => { const m = model(cv, x, y); m.box(-6, -6, 0, 12, 12, 5, 0, (b, z) => (b > 2 && b < 10 ? C.black : C.sky), (a, z) => (a % 4 < 0.5 ? C.blue : C.sky)); for (let a = 0; a <= 12; a += 0.24) for (let t = 0; t <= 3.15; t += 0.03) m.dot(a - 6, -6 * Math.cos(t), 5 + 6 * Math.sin(t), a % 4 < 0.5 ? C.blue : t < 1.3 ? C.white : t < 2.2 ? C.sky : C.blue); for (let b = -6; b <= 6; b += 0.24) for (let z = 0; z < 6 * Math.sqrt(1 - b * b / 36.1); z += 0.4) m.dot(-6, b, 5 + z, Math.abs(b) < 4 && z < 3 ? C.black : C.sky); };

// ---- the pieces of land ----
const K = [];
const chunk = (n) => { const c = new Chunk(n); K.push(c); return c; };
const target = (c, kind, x, s, h, draw) => { c.at(x, s, draw, true); c.thing(kind, x, s, h); return c; };
chunk('MEADOW').at(32, 24, tree).at(96, 56, tree).at(24, 128, tuft).at(80, 160, flowers(C.white)).at(48, 200, tree).at(104, 120, tuft).at(56, 264, tree).at(112, 304, tree);
chunk('FARM').at(80, 128, cottage).at(32, 136, tree).at(48, 184, cottage).at(104, 192, tree).at(32, 48, tree).at(72, 264, tree).at(24, 264, tree).at(48, 304, tree);
let c = chunk('BOARD'); target(c, 'TARGET', 72, 136, 24, billboard); c.at(24, 192, tree).at(112, 184, flowers(C.white)).at(24, 56, tree).at(80, 264, tree).at(104, 304, tuft);
c = chunk('TWO'); target(c, 'TARGET', 40, 184, 24, billboard); target(c, 'TARGET', 96, 128, 24, billboard); c.at(24, 128, tuft).at(64, 48, tree).at(56, 264, tree);
c = chunk('SHOP'); target(c, 'TARGET', 64, 176, 12, shop); c.at(104, 128, tree).at(24, 136, tree).at(112, 200, tuft).at(80, 48, tree).at(40, 264, cottage);
c = chunk('WOOD'); for (const [x, q] of [[24, 128], [48, 144], [72, 120], [40, 184], [88, 160], [104, 128], [112, 192], [24, 56], [80, 40], [64, 264], [104, 304]]) c.at(x, q, tree); target(c, 'TARGET', 72, 192, 24, billboard);
c = chunk('BRIDGE'); c.at(56, 88, bridge); target(c, 'TARGET', 88, 184, 24, billboard); c.at(24, 160, tree).at(104, 264, tree).at(24, 304, tree).at(112, 48, tree);
c = chunk('GUNS'); target(c, 'GUN', 40, 144, 14, cannon); target(c, 'GUN', 96, 184, 14, cannon); c.at(24, 192, tuft).at(64, 264, tree).at(48, 48, tree).at(96, 128, tree);
c = chunk('SMOKE'); for (const [x, q] of [[40, 128], [72, 192], [104, 144]]) c.at(x, q, chimney).thing('WALL', x, q, 50); c.at(32, 192, tuft).at(48, 264, cottage).at(64, 48, tree);
c = chunk('TOWN'); target(c, 'TARGET', 40, 136, 12, shop); target(c, 'TARGET', 96, 184, 24, billboard); target(c, 'GUN', 96, 128, 14, cannon); c.at(40, 192, chimney).thing('WALL', 40, 192, 50).at(56, 264, tree);
chunk('LAND1').at(32, 152, strip(0, 128)).at(80, 112, hangar).at(48, 192, tuft).at(104, 192, flowers(C.white)).at(48, 48, tree).at(80, 264, tree);
chunk('LAND2').at(32, 152, strip(-16, 128)).at(48, 192, flowers(C.white)).at(104, 48, tree).at(24, 264, tree);
const RUNWAY = 152;

function build() {
  const tiles = [tileOf(() => 0)], no = new Map([[tiles[0].join(), 0]]);
  const id = (t) => { const k = t.join(); if (!no.has(k)) { no.set(k, tiles.length); tiles.push(t); } return no.get(k); };
  const GRASS = id(tileOf(() => C.grass));
  const splats = [0, 1].map((h) => id(tileOf((x, y) => { const X = x + h * 8 - 7.5, a = Math.atan2((y - 3.5) * 2, X), d = Math.hypot(X, (y - 3.5) * 2); return d < 6.4 + 1.8 * Math.sin(a * 5 + 1) ? (d < 3 && y < 4 ? C.sky : C.blue) : C.grass; })));
  const chunks = K.map((k) => {
    const cv = k.paint(-1), map = [];
    for (let q = 0; q < COLS; q++) for (let r = 0; r < ROWS; r++) map.push(id(cell(cv, q, r)));
    const things = []; let n = 0;
    k.jobs.forEach((j, i) => {
      if (!j.target) return; const b = k.paint(i), cells = [];
      for (let q = 0; q < COLS; q++) for (let r = 0; r < ROWS; r++) { const t = id(cell(b, q, r)); if (t !== map[q * ROWS + r]) cells.push([q, r, t]); }
      k.things.filter((t) => t.kind !== 'WALL')[n++].cells = cells;
    });
    return { name: k.name, map, things: k.things };
  });
  return { tiles, chunks, GRASS, splats };
}
module.exports = { C, DAY, Canvas, model, build, ROWS, COLS, RUNWAY, ground };
if (require.main === module) {
  const { png } = require('./spaceattack.js'), b = build(); console.log('tiles', b.tiles.length); let last = 0;
  const rgb = DAY.map((v) => [(v >> 4 & 3) * 85, (v >> 2 & 3) * 85, (v & 3) * 85]);
  const n = b.chunks.length, order = [...Array(n).keys()], S = 2, H = 230;
  // every piece in turn, on two lines, as you see them when flying
  const row = (from, to, file) => { const list = order.slice(from, to), W = list.length * 128, HH = W / 2 + 320; png(file, W, HH, (x, y) => { const wy = y - W / 2, s = wy + (x >> 1); if (s < 0 || s >= 320) return [30, 30, 40]; const X = x >> 3, Y = Math.floor(wy / 8), r = Y + (X >> 1); if (r < 0 || r >= 40) return [30, 30, 40]; const k = b.chunks[list[X >> 4]], t = b.tiles[k.map[(X & 15) * 40 + r]], v = t[(wy & 7) * 4 + ((x & 7) >> 1)]; return rgb[x & 1 ? v & 15 : v >> 4]; }); };
  row(0, 6, process.argv[2] + '/bj-land1.png'); row(6, n, process.argv[2] + '/bj-land2.png');
}
