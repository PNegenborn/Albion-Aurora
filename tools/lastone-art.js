// The pictures of The Last One Out: fourteen places in Albion Works, 128 x 72
// in MODE 3 (a pixel is twice as wide as high), and the loading screen.
// A picture is drawn once. Lamps on, moonlight and torchlight are palettes.
'use strict';
const INK = 'kdwlbogmWresyABC';            // the sixteen palette registers
const PW = 128, PH = 72;
//            black  bricks             wood        metal       white red   green sky   lamp  the screens
const PALS = {
  lit:   [0x00, 0x10, 0x24, 0x39, 0x14, 0x38, 0x15, 0x2a, 0x3f, 0x30, 0x09, 0x01, 0x3d, 0x15, 0x15, 0x15],
  night: [0x00, 0x00, 0x01, 0x06, 0x00, 0x05, 0x01, 0x06, 0x1b, 0x11, 0x05, 0x02, 0x15, 0x01, 0x01, 0x01],
  torch: [0x00, 0x00, 0x10, 0x24, 0x10, 0x24, 0x14, 0x15, 0x39, 0x20, 0x04, 0x01, 0x38, 0x10, 0x10, 0x10],
  black: [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00],
};
class Pic {
  constructor(w = PW, h = PH) { this.w = w; this.h = h; this.p = new Uint8Array(w * h); }
  // x in 0-255, y in lines; col is a letter or a function of (x, y)
  fill(x0, y0, x1, y1, col, test) {
    for (let y = Math.max(0, Math.round(y0)); y < Math.min(this.h, Math.round(y1)); y++) for (let a = Math.max(0, Math.round(x0 / 2)); a < Math.min(this.w, Math.round(x1 / 2)); a++) {
      const x = a * 2 + 1; if (test && !test(x, y)) continue; const c = typeof col === 'function' ? col(x, y) : col; if (c && c !== '.') this.p[y * this.w + a] = INK.indexOf(c);
    } return this;
  }
  box(x, y, w, h, col, edge) { if (edge) this.fill(x, y, x + w, y + h, edge); return this.fill(x + (edge ? 2 : 0), y + (edge ? 1 : 0), x + w - (edge ? 2 : 0), y + h - (edge ? 1 : 0), col); }
  oval(cx, cy, rx, ry, col) { return this.fill(cx - rx - 2, cy - ry - 1, cx + rx + 2, cy + ry + 2, col, (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1); }
  poly(pts, col) { const ys = pts.map((p) => p[1]), xs = pts.map((p) => p[0]); return this.fill(Math.min(...xs), Math.min(...ys), Math.max(...xs) + 2, Math.max(...ys) + 1, col, (x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [a, b] = pts[i], [d, e] = pts[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; }); }
  line(x0, y0, x1, y1, col, t = 1) { const n = Math.ceil(Math.max(Math.abs(x1 - x0) / 2, Math.abs(y1 - y0))) || 1; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; this.fill(x, y, x + 2 * t, y + t, col); } return this; }
}
const bricks = (a = 'w', b = 'd') => (x, y) => (y % 5 === 4 || (x + (Math.floor(y / 5) & 1 ? 8 : 0)) % 16 < 2 ? b : a);
const boards = (hor) => (x, y) => { const v = hor + (y - hor); const k = Math.floor((x - 128) / (0.5 + (v - hor) / 22) / 26); const e = Math.floor((x - 130) / (0.5 + (v - hor) / 22) / 26); return k !== e ? 'k' : 'b'; };
// back wall, floor, and one lamp under a tin shade
function room(wall, floorY = 54, lamps = [128]) {
  const p = new Pic(); p.fill(0, 0, 256, floorY, wall); p.fill(0, floorY, 256, 72, boards(floorY)); p.fill(0, floorY - 1, 256, floorY, 'k');
  for (const x of lamps) { p.line(x, 0, x, 5, 'k'); p.poly([[x - 13, 10], [x - 4, 5], [x + 6, 5], [x + 15, 10]], 'g'); p.fill(x - 9, 10, x + 11, 11, 'y'); } return p;
}
// tall mill window: sky, a few roofs, bars
function windw(p, x, y, w, h) {
  p.box(x - 4, y - 1, w + 8, h + 3, 'k'); p.fill(x, y, x + w, y + h, 's');
  const base = y + h; for (let i = 0; i * 14 < w; i++) { const t = 5 + ((i * 7 + x) % 6); p.fill(x + i * 14, base - t, Math.min(x + w, x + i * 14 + 12), base, 'k'); if ((i + x) % 3 === 0) p.fill(x + i * 14 + 4, base - t + 2, x + i * 14 + 6, base - t + 3, 'y'); }
  for (let i = 1; i < 3; i++) p.fill(x + w * i / 3 - 1, y, x + w * i / 3 + 1, y + h, 'k'); for (let i = 1; i < 3; i++) p.fill(x, y + h * i / 3, x + w, y + h * i / 3 + 1, 'k');
  p.fill(x - 6, y + h + 1, x + w + 6, y + h + 3, 'm'); return p;
}
const door = (p, x, y, h, col = 'o') => { p.box(x - 4, y - 2, 40, h + 2, 'k'); p.fill(x, y, x + 32, y + h, col); p.box(x + 5, y + 4, 22, h / 2 - 7, 'b'); p.box(x + 5, y + h / 2 + 1, 22, h / 2 - 5, 'b'); p.fill(x + 26, y + h / 2 - 1, x + 30, y + h / 2 + 1, 'y'); return p; };
const table = (p, x, y, w, h, top = 'o') => { p.fill(x, y, x + w, y + 3, top); p.fill(x, y + 3, x + w, y + 4, 'k'); for (const a of [x + 4, x + w - 10]) p.fill(a, y + 4, a + 6, y + h, 'b').fill(a + 4, y + 4, a + 6, y + h, 'k'); return p; };
// a television with the colours on it, and an Aurora in front
const screen = (p, x, y, w, h) => { p.box(x, y, w, h, 'g', 'k'); p.fill(x + 4, y + 2, x + w - 12, y + h - 3, (X, Y) => 'ABC'[Math.floor((Y - y) / 3 + Math.sin(X / 14)) % 3 < 0 ? 0 : Math.floor((Y - y) / 3 + 1 + Math.sin(X / 14)) % 3]); p.fill(x + w - 8, y + 4, x + w - 5, y + 6, 'm').fill(x + w - 8, y + 8, x + w - 5, y + 10, 'm'); return p; };
const aurora = (p, x, y) => { p.poly([[x, y + 5], [x + 6, y], [x + 46, y], [x + 52, y + 5]], 'g'); p.fill(x, y + 5, x + 52, y + 7, 'k'); for (let r = 0; r < 2; r++) p.fill(x + 8, y + 1 + r * 2, x + 44, y + 2 + r * 2, (X) => (X % 6 < 4 ? 'l' : 'k')); return p; };
const crate = (p, x, y, w, h, col = 'o') => { p.box(x, y, w, h, col, 'k'); p.fill(x + w / 2 - 3, y + 1, x + w / 2 + 3, y + h - 1, 'l'); p.fill(x + 4, y + h - 5, x + 12, y + h - 3, 'k'); return p; };

const ROOMS = {
  office() { const p = room(bricks(), 52, [60, 190]); windw(p, 150, 13, 58, 28); p.box(24, 13, 92, 26, 'l'); p.fill(26, 14, 114, 38, (x, y) => (x % 8 < 2 || y % 4 === 0 ? 'w' : 'l'));
    for (const [x, y] of [[27, 14], [109, 14], [27, 36], [109, 36]]) p.fill(x, y, x + 4, y + 2, 'r'); table(p, 18, 46, 104, 20); p.box(30, 40, 26, 6, 'W', 'k'); p.box(84, 36, 20, 10, 'g', 'k'); p.fill(88, 38, 98, 43, 'k'); p.box(92, 50, 24, 7, 'o', 'k'); p.fill(102, 53, 106, 54, 'y');
    p.box(140, 50, 30, 12, 'r', 'k'); p.fill(152, 40, 158, 50, 'k'); p.box(142, 32, 26, 11, 'r', 'k'); for (let i = 0; i < 4; i++) crate(p, 204 + (i & 1) * 24, 44 + (i >> 1) * 12, 26, 12); return p; },
  benches() { const p = room(bricks(), 40, [40, 128, 216]); for (const x of [14, 70, 148, 204]) windw(p, x, 13, 38, 18); 
    for (const [y, s] of [[40, 0], [50, 1]]) { for (let i = 0; i < 3; i++) { const x = 8 + i * 86 + s * 4; table(p, x, y + 6, 66, 12); if (s && i === 1) { screen(p, x + 6, y - 9, 52, 15); aurora(p, x + 6, y + 6); } else p.poly([[x + 8, y + 6], [x + 14, y - 2], [x + 48, y - 2], [x + 56, y + 6]], s ? 'W' : 'm').line(x + 20, y, x + 16, y + 5, 'g').line(x + 42, y, x + 46, y + 5, 'g'); } } return p; },
  ray() { const p = room(bricks(), 56, [150]); p.box(20, 14, 96, 24, 'o', 'k'); for (let i = 0; i < 7; i++) { const x = 28 + i * 12; p.fill(x, 18, x + 4, 24 + (i % 3) * 3, 'm').fill(x, 24 + (i % 3) * 3, x + 4, 30 + (i % 3) * 2, i & 1 ? 'r' : 'y'); }
    windw(p, 200, 12, 38, 26); table(p, 10, 46, 226, 24); p.box(140, 26, 50, 20, 'm', 'k'); p.oval(158, 36, 13, 7, 'k'); p.fill(146, 30, 172, 43, (x, y) => (Math.abs(y - 36 - 3 * Math.sin(x / 4)) < 0.9 ? 'e' : null)); for (let i = 0; i < 6; i++) p.fill(176 + (i & 1) * 6, 29 + (i >> 1) * 5, 180 + (i & 1) * 6, 31 + (i >> 1) * 5, i % 2 ? 'r' : 'W');
    p.box(30, 40, 76, 6, 'e', 'k'); for (let i = 0; i < 5; i++) p.fill(38 + i * 13, 41, 46 + i * 13, 44, 'k'); p.line(60, 39, 90, 30, 'r').line(70, 39, 50, 33, 'y').line(84, 39, 104, 34, 'r').line(90, 30, 110, 44, 'r'); p.poly([[204, 46], [208, 39], [220, 39], [224, 46]], 'g').line(214, 38, 230, 30, 'm'); p.box(112, 60, 34, 3, 'r', 'k'); p.fill(126, 63, 132, 72, 'k'); return p; },
  tom() { const p = room((x, y) => (y > 36 ? (x % 16 < 2 ? 'b' : 'o') : y === 36 ? 'k' : 'l'), 56, [70]); windw(p, 176, 10, 60, 24); p.poly([[34, 48], [54, 16], [146, 16], [126, 48]], 'k'); p.poly([[38, 47], [56, 17], [142, 17], [124, 47]], 'W');
    for (let i = 0; i < 6; i++) p.line(58 + i * 12, 21 + (i % 2) * 2, 50 + i * 12, 40, 's'); p.line(60, 22, 128, 22, 's').line(50, 41, 116, 41, 's').line(56, 31, 122, 31, 'r'); p.line(52, 48, 44, 66, 'b', 2).line(116, 48, 124, 66, 'b', 2);
    table(p, 160, 46, 88, 22); p.oval(188, 40, 17, 6, 'k'); p.oval(188, 40, 13, 4.5, 'g'); p.oval(188, 40, 5, 2, 'm'); p.box(216, 38, 22, 8, 'W', 'k'); p.fill(220, 40, 234, 41, 'g').fill(220, 42, 230, 43, 'g'); return p; },
  landing() { const p = room(bricks(), 54, [96]); p.box(150, 8, 82, 46, 'g', 'k'); p.fill(154, 10, 228, 53, (x, y) => ((x + y * 2) % 16 < 2 || (x - y * 2 + 256) % 16 < 2 ? 'm' : 'k')); p.fill(190, 9, 194, 54, 'g'); p.box(236, 28, 10, 8, 'm', 'k'); p.fill(239, 30, 243, 33, 'r');
    p.fill(20, 54, 100, 72, 'k'); for (let i = 0; i < 6; i++) p.fill(20 + i * 6, 56 + i * 3, 100, 57 + i * 3, 'o'); p.line(16, 34, 60, 58, 'o', 2); for (let i = 0; i < 4; i++) p.line(20 + i * 12, 36 + i * 7, 20 + i * 12, 54 + i * 3, 'm'); p.poly([[104, 54], [140, 10], [150, 10], [116, 54]], 'k'); for (let i = 0; i < 8; i++) p.fill(110 + i * 4.5, 48 - i * 5, 124 + i * 4, 50 - i * 5, 'o'); p.box(120, 0, 36, 7, 'k'); return p; },
  kitchen() { const p = room((x, y) => (y > 26 && y < 54 ? (x % 12 < 2 || y % 6 === 0 ? 'm' : 'W') : 'l'), 54, [128]); p.box(20, 8, 66, 16, 'o', 'k'); p.fill(52, 9, 54, 23, 'k'); p.fill(46, 16, 48, 18, 'y').fill(58, 16, 60, 18, 'y'); windw(p, 176, 9, 48, 22); p.fill(10, 42, 246, 45, 'o').fill(10, 45, 246, 46, 'k'); p.fill(14, 46, 242, 62, 'b'); for (let i = 0; i < 5; i++) p.box(18 + i * 45, 48, 40, 13, 'o', 'k');
    p.poly([[96, 42], [100, 32], [122, 32], [126, 42]], 'm').fill(106, 29, 116, 32, 'k').line(126, 36, 134, 32, 'm', 2).line(94, 34, 100, 40, 'k', 1); p.fill(100, 41, 122, 42, 'k'); p.box(178, 39, 44, 4, 'g', 'k'); p.line(204, 38, 204, 31, 'm', 2).line(190, 31, 204, 31, 'm'); p.box(100, 12, 40, 14, 'w', 'k'); p.fill(106, 14, 118, 20, 'W').fill(122, 16, 134, 23, 'y').fill(108, 21, 116, 24, 'r'); return p; },
  lift() { const p = new Pic(); p.fill(0, 0, 256, 72, 'g'); p.poly([[0, 0], [60, 10], [60, 56], [0, 72]], 'd'); p.poly([[256, 0], [196, 10], [196, 56], [256, 72]], 'd'); p.poly([[0, 72], [60, 56], [196, 56], [256, 72]], 'b'); p.fill(60, 10, 196, 56, (x, y) => ((x + y * 2) % 20 < 2 || (x - y * 2 + 260) % 20 < 2 ? 'm' : 'w')); p.fill(126, 10, 130, 56, 'k');
    p.box(14, 26, 24, 22, 'm', 'k'); p.oval(26, 32, 6, 3, 'r'); p.oval(26, 41, 6, 3, 'e'); p.box(212, 20, 30, 16, 'W', 'k'); for (let i = 0; i < 4; i++) p.fill(216, 23 + i * 3, 238 - i * 4, 24 + i * 3, 'k'); p.fill(112, 3, 144, 6, 'y'); return p; },
  hall() { const p = room((x, y) => (y > 34 ? bricks('e', 'k')(x, y) : 'l'), 56, [128]); p.box(88, 10, 84, 46, 'k'); p.fill(92, 12, 168, 20, 's'); for (let i = 0; i < 5; i++) p.line(130, 20, 92 + i * 19, 12, 'k'); p.fill(92, 21, 128, 56, 'r').fill(132, 21, 168, 56, 'r'); for (const x of [98, 138]) p.box(x, 25, 24, 12, 'b').box(x, 41, 24, 12, 'b'); p.oval(125, 39, 3, 1.5, 'y');
    p.box(24, 14, 44, 16, 'o', 'k'); p.fill(28, 17, 64, 18, 'W').fill(28, 21, 56, 22, 'W').fill(28, 25, 60, 26, 'W'); p.line(200, 18, 200, 58, 'b', 2).line(190, 22, 212, 22, 'b'); p.poly([[186, 24], [196, 22], [210, 22], [220, 26], [216, 50], [190, 50]], 'g'); p.oval(200, 18, 9, 2, 'k'); p.oval(200, 16, 6, 2.5, 'g'); p.fill(98, 58, 164, 66, (x, y) => ((x >> 1) + y & 1 ? 'o' : 'k')); return p; },
  stock() { const p = room(bricks(), 54, [80]); for (let r = 0; r < 3; r++) { for (let i = 0; i < 5; i++) if ((r * 5 + i) % 4 !== 2) crate(p, 8 + i * 27, 7 + r * 16, 25, 13, (r + i) & 1 ? 'o' : 'w'); p.fill(4, 20 + r * 16, 146, 22 + r * 16, 'm'); } for (const x of [4, 144]) p.fill(x, 5, x + 4, 56, 'g');
    p.box(164, 8, 78, 46, 'g', 'k'); p.fill(170, 11, 236, 54, 'k'); p.line(196, 0, 196, 48, 'm').line(210, 0, 210, 48, 'm'); p.fill(170, 52, 236, 60, (x, y) => (x % 8 < 2 || y % 3 === 0 ? 'm' : 'k')); crate(p, 116, 54, 36, 14); return p; },
  harold() { const p = room((x, y) => (x % 16 < 2 ? 'o' : y % 8 === 3 && x % 16 > 7 && x % 16 < 11 ? 'r' : 'l'), 54, [128]); p.box(24, 10, 54, 28, 'b', 'o'); p.fill(28, 12, 74, 36, 's'); p.poly([[28, 36], [44, 22], [54, 28], [64, 18], [74, 36]], 'k'); p.fill(30, 15, 72, 17, 'A').fill(32, 18, 70, 19, 'B'); 
    p.fill(56, 44, 206, 48, 'o').fill(56, 48, 206, 49, 'k').fill(60, 49, 202, 66, 'b'); for (const x of [66, 158]) for (let i = 0; i < 3; i++) p.box(x, 50 + i * 5, 38, 4, 'o'); p.box(74, 38, 30, 6, 'k'); p.oval(89, 37, 17, 2, 'k'); p.oval(89, 41, 7, 2, 'W'); p.box(126, 41, 30, 3, 'W', 'k'); p.line(168, 43, 176, 30, 'y', 2); p.poly([[166, 34], [172, 28], [190, 28], [194, 34]], 'e'); p.box(216, 40, 30, 22, 'm', 'k'); for (let i = 0; i < 4; i++) p.fill(222 + i * 6, 42, 224 + i * 6, 60, 'k'); p.box(206, 10, 38, 16, 'W', 'k'); p.fill(212, 13, 238, 14, 'r').fill(212, 17, 234, 18, 'k').fill(212, 21, 236, 22, 'k'); return p; },
  cellar() { const p = new Pic(); p.fill(0, 0, 256, 54, bricks('w', 'k')); p.fill(0, 0, 256, 72, 'k', (x, y) => ((x - 128) / 150) ** 2 + ((y - 62) / 58) ** 2 > 1 && y < 50); p.fill(0, 54, 256, 72, (x, y) => (y % 5 === 0 && (x + y * 7) % 40 < 18 ? 'm' : 's')); p.fill(40, 10, 220, 13, 'm').fill(40, 13, 220, 14, 'k').fill(70, 13, 76, 54, 'g');
    p.box(142, 20, 50, 28, 'g', 'k'); p.box(148, 23, 38, 14, 'k'); for (let i = 0; i < 4; i++) p.fill(151 + i * 9, 25, 156 + i * 9, 34, i === 2 ? 'k' : 'W'); p.fill(150, 40, 184, 42, 'r'); p.line(168, 10, 168, 20, 'k', 2); for (let i = 0; i < 6; i++) p.fill(8 + i * 5, 34 + i * 5, 52 - i * 2 + i * 4, 37 + i * 5, 'l').fill(8 + i * 5, 37 + i * 5, 52 + i * 2, 39 + i * 5, 'k'); p.oval(110, 60, 8, 2, 'o'); p.fill(103, 56, 117, 60, 'r'); return p; },
  loft() { const p = new Pic(); p.fill(0, 0, 256, 72, 'd'); p.poly([[0, 72], [128, 0], [256, 72]], 'w'); for (let i = 0; i < 5; i++) { const k = i * 13; p.line(128, 2 + k, 20 + k, 62 + k, 'b', 2).line(128, 2 + k, 236 - k, 62 + k, 'b', 2); } p.fill(0, 56, 256, 72, boards(50)); p.poly([[150, 16], [176, 30], [176, 42], [150, 28]], 'k'); p.poly([[153, 19], [173, 31], [173, 39], [153, 27]], 's'); p.box(24, 44, 38, 14, 'o', 'k'); p.box(30, 36, 26, 9, 'm', 'k');
    p.fill(84, 40, 180, 43, 'o').fill(84, 43, 180, 44, 'k'); p.oval(122, 39, 18, 3, 'b'); p.oval(120, 34, 13, 4, 'm'); p.oval(109, 30, 5, 3, 'g'); p.fill(106, 29, 109, 30, 'y'); p.poly([[128, 34], [144, 32], [140, 37]], 'g'); p.fill(200, 60, 226, 72, 'k').line(204, 58, 204, 72, 'o', 2).line(218, 58, 218, 72, 'o', 2); return p; },
  roof() { const p = new Pic(); p.fill(0, 0, 256, 46, 's'); for (let i = 0; i < 26; i++) p.fill((i * 73) % 256, (i * 29) % 24, (i * 73) % 256 + 2, (i * 29) % 24 + 1, 'm'); let x = 0, i = 0; while (x < 256) { const w = 12 + (i * 11) % 18, t = 44 - 6 - (i * 13) % 15; p.fill(x, t, x + w, 50, i & 1 ? 'k' : 'd'); for (let y = t + 3; y < 46; y += 4) for (let a = x + 3; a < x + w - 3; a += 6) if ((a * 7 + y * 5) % 11 < 4) p.fill(a, y, a + 2, y + 2, 'y'); x += w; i++; }
    p.poly([[196, 46], [200, 6], [208, 6], [212, 46]], 'd'); p.fill(198, 5, 210, 7, 'w'); p.fill(0, 48, 256, 52, 'l').fill(0, 52, 256, 53, 'k').fill(0, 53, 256, 72, (X, y) => (y % 6 === 5 || (X + y * 3) % 30 < 2 ? 'k' : 'g')); p.line(60, 14, 60, 54, 'm', 2); for (let j = 0; j < 5; j++) p.fill(40 + j * 2, 16 + j * 3, 84 - j * 2, 17 + j * 3, 'm'); return p; },
  yard() { const p = new Pic(); p.fill(0, 0, 256, 60, 's'); p.fill(30, 4, 206, 56, bricks('w', 'd')); p.fill(26, 2, 210, 5, 'l'); p.poly([[176, 4], [180, 0], [192, 0], [196, 4]], 'd'); p.box(76, 24, 84, 6, 'l', 'k'); p.fill(82, 26, 154, 28, (x) => (x % 10 < 6 ? 'k' : 'l'));
    for (let i = 0; i < 6; i++) { const x = 40 + i * 28; for (const [y, c] of [[9, i === 3 ? 'C' : 'A'], [36, 'B']]) { if (y > 30 && (i === 2 || i === 3)) continue; p.box(x - 2, y - 1, 18, 14, 'k'); p.fill(x, y, x + 14, y + 12, c); p.fill(x + 6, y, x + 8, y + 12, 'k').fill(x, y + 6, x + 14, y + 7, 'k'); } } p.box(100, 34, 38, 22, 'k'); p.fill(104, 36, 118, 56, 'r').fill(120, 36, 134, 56, 'r');
    p.fill(0, 56, 256, 72, (x, y) => ((x + (y & 4 ? 6 : 0)) % 12 < 2 || y % 4 === 3 ? 'k' : 'g')); p.fill(16, 14, 19, 58, 'k').fill(16, 12, 34, 14, 'k'); p.oval(33, 15, 6, 2.5, 'y'); p.box(6, 42, 16, 18, 'r', 'k'); p.fill(9, 46, 19, 47, 'k'); p.poly([[180, 64], [184, 50], [196, 42], [228, 42], [246, 52], [252, 56], [252, 64]], 'W'); p.poly([[224, 51], [226, 44], [230, 44], [242, 52]], 's'); p.fill(180, 64, 252, 65, 'k'); for (const x of [196, 236]) p.oval(x, 65, 9, 4, 'k').oval(x, 65, 4, 2, 'm'); p.fill(248, 57, 252, 60, 'y'); return p; },
};
const NAMES = Object.keys(ROOMS);
module.exports = { Pic, ROOMS, NAMES, PALS, INK, PW, PH, bricks, windw };
