// The exploded view of the Aurora, for tools/manual-art.js. The chips, sockets and keys lie where they lie on the real
// circuit boards (hardware/kicad). One thing is as it was in 1984 and not as on our boards: IRIS is one chip of 64 pins
// here; the real boards have an FPGA board and four level shifters in that place (HARDWARE.md, chapter 4).
'use strict';
const { INK, PAPER, CASE, CASE2, CASE3, LIGHT, MID, BOARD } = require('./manual-ink.js');
const { parts } = require('../hardware/kicad/parts.js');
const { parts: AT } = require('../hardware/kicad/placement.json');
const keyboard = require('../hardware/kicad/keyboard.js');
const supply = require('../hardware/kicad/supply.js');
const U = 19.05, GAP = 7.9;                                                    // one key width in mm; the room between the layers
// everything is in key widths, as in manual-art.js: x to the right, y to the back, z up. The boards count from the right-hand side
const X = (mm) => 25 - mm / U, Y = (mm) => mm / U;

module.exports = ({ poly, line, ball, keys, camera, W, D, RIDGE, zTop, KX, KY, shell }) => {
  const TURN = 0.2, cam = camera(450, 818, 23.5, TURN, 0.62, 900), s = [];
  const level = (n) => { const P = (x, y, z) => cam(x, y, z + n * GAP); return P; };
  const face = (P, pts, c) => s.push(poly(pts.map((p) => P(...p)), c));
  const block = (P, [x0, x1, y0, y1, z0, z1], top, front, side) => {
    face(P, [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], side); face(P, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], front);
    face(P, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], top); };
  // blocks in mm on a board, those at the back first
  const heap = (P, z, list) => list.map(([a, b, c, d, h, k = [CASE2, INK, INK]]) => [[X(b), X(a), Y(c), Y(d), z, z + h / U], k])
    .sort(([p], [q]) => (q[2] + q[3]) * Math.cos(TURN) - (q[0] + q[1]) * Math.sin(TURN) - (p[2] + p[3]) * Math.cos(TURN) + (p[0] + p[1]) * Math.sin(TURN)).forEach(([b, k]) => block(P, b, ...k));
  // a flat board: its edge at the front and the right, then the top
  const flat = (P, pts, z, thick, top, edge) => { pts.forEach(([x0, y0], i) => { const [x1, y1] = pts[(i + 1) % pts.length]; face(P, [[x0, y0, z(y0) - thick], [x1, y1, z(y1) - thick], [x1, y1, z(y1)], [x0, y0, z(y0)]], edge); }); face(P, pts.map(([x, y]) => [x, y, z(y)]), top); };
  const guides = (n, z0, z1) => { for (const [x, y] of [[0.35, 0.35], [W - 0.35, 0.35], [0.35, D - 0.35], [W - 0.35, D - 0.35]]) s.push(line([cam(x, y, n * GAP + z0(y)), cam(x, y, (n + 1) * GAP + z1(y))], 0.9, INK, 'stroke-dasharray="7 3 1.5 3"')); };
  const zero = () => 0, slope = (y) => zTop(Math.min(y, RIDGE - 0.001)) - 0.45;
  const METAL = [LIGHT, MID, MID], BLACK = [CASE2, INK, INK], PALE = [PAPER, MID, CASE3];

  // 1: the steel plate, with the supply on it
  const P1 = level(0); flat(P1, [[0, 0], [W, 0], [W, D], [0, D]], zero, 0.12, MID, CASE3);
  for (const [x, y] of [[0.5, 0.5], [8.5, 0.5], [16.5, 0.5], [24.5, 0.5], [0.5, 9.9], [8.5, 9.9], [16.5, 9.9], [24.5, 9.9]]) { const c = P1(x, y, 0); s.push(`<ellipse cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" rx="3" ry="1.9" fill="${PAPER}" stroke="${INK}"/>`); }   // eight, never a ninth
  flat(P1, supply.OUTLINE.map(([x, y]) => [X(x), Y(y)]), () => 0.34, 0.09, BOARD, CASE3);
  heap(P1, 0.34, [[46.5, 99, 147, 187, 25.5], [23.5, 37, 148, 166, 11, PALE], [103, 125, 172.4, 182, 11], [117, 125.5, 148, 171, 9, PALE], [105, 115, 156, 165.5, 12], [102, 112, 184.5, 194, 12]]);

  // 2: the main board
  guides(0, zero, zero);
  const P2 = level(1), placed = parts.filter((p) => AT[p.ref]);
  flat(P2, [[3.5, 46], [472.5, 46], [472.5, 194.5], [128, 194.5], [128, 141], [3.5, 141]].map(([x, y]) => [X(x), Y(y)]), zero, 0.09, BOARD, CASE3);
  const list = [], spot = {};
  for (const p of placed) { const [x, y] = AT[p.ref], dip = /DIP-(\d+)_W([\d.]+)/.exec(p.footprint);
    if (/^U4[4-7]$/.test(p.ref)) continue;                                     // the level shifters of the FPGA board
    if (dip) { const w = +dip[2], l = (+dip[1] / 2 - 1) * 2.54, q = [x + 0.6, x + w - 0.6, y - 1.6, y + l + 1.6]; list.push([...q, 8]); spot[p.ref] = [X(x + w / 2), Y(y + l / 2), 8 / U]; }
    else if (/CP_Radial_D10/.test(p.footprint)) list.push([x - 4, x + 4, y - 4, y + 4, 12, PALE]); }
  const iris = [250.5, 273.5, 95, 177]; list.push([...iris, 8]); spot.IRIS = [X(262), Y(136), 8 / U];
  // the sockets: joysticks, keyboard, VIDEO, RGB, HI-FI, CASSETTE, PRINTER, EXPANSION
  list.push([-2, 13, 69, 99, 12, METAL], [-2, 13, 107, 137, 12, METAL], [354, 362, 131, 163, 9, PALE], [131, 143, 186, 201, 12, METAL], [158, 177, 177, 196, 19, BLACK], [190, 209, 179, 196, 19, BLACK], [226, 245, 179, 196, 19, BLACK], [261, 328, 181, 204, 14, METAL], [361, 426, 186, 198, 12, BLACK]);
  heap(P2, 0, list);

  // 3: the board under the keys, and the cable down from it
  guides(1, zero, slope);
  const P3 = level(2), kx = (x) => KX + x / U, ky = (y) => KY + 0.25 - y / U, [jx, jy] = [kx(171.5 + 11.4), ky(6)];
  { const a = P3(jx, jy, slope(jy) - 0.2), b = P2(X(358), Y(147), 0.5), d = `M ${a[0].toFixed(1)} ${a[1].toFixed(1)} C ${(a[0] + 8).toFixed(1)} ${(a[1] + 95).toFixed(1)}, ${(b[0] - 6).toFixed(1)} ${(b[1] - 95).toFixed(1)}, ${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
    s.push(`<path d="${d}" fill="none" stroke="${INK}" stroke-width="21"/><path d="${d}" fill="none" stroke="${LIGHT}" stroke-width="18.6"/>`); for (const o of [-6, -3, 0, 3, 6]) s.push(`<path transform="translate(${o} 0)" d="${d}" fill="none" stroke="${INK}" stroke-width=".6"/>`); }
  flat(P3, keyboard.OUTLINE.map(([x, y]) => [kx(x), ky(y)]), slope, 0.09, BOARD, CASE3);
  for (const k of keyboard.parts.filter((p) => /Cherry/.test(p.footprint))) { const x = kx(k.at[0]), y = ky(k.at[1]);       // the three holes of every switch
    for (const [dx, dy, r] of [[0, 0, 2.3], [-0.2, 0.13, 0.9], [0.13, 0.27, 0.9]]) { const c = P3(x + dx, y + dy, slope(y + dy)); s.push(`<ellipse cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" rx="${r}" ry="${(r * 0.66).toFixed(1)}" fill="${INK}"/>`); } }

  // 4: the steel key plate with the keys
  guides(2, slope, slope);
  const P4 = level(3), low = (x, y, z) => P4(x, y, z - 0.35);
  flat(P4, [[kx(-9), ky(-3)], [kx(451.9), ky(-3)], [kx(451.9), ky(121)], [kx(-9), ky(121)]], (y) => slope(y) + 0.02, 0.08, LIGHT, CASE3);
  s.push(keys(low));

  // 5: the case, with the holes for the keys
  guides(3, slope, zero);
  const P5 = level(4), k = (x, r) => [KX + x, KY - r], put = (pts, dz = 0) => pts.map(([x, y]) => P5(x, y, zTop(y) - dz));
  s.push(shell(P5));
  const e = 0.06, holes = [[[-e, -0.25 - e], [7.5 + e, -0.25 - e], [7.5 + e, 1 - e], [15 + e, 1 - e], [15 + e, 5 + e], [12 + e, 5 + e], [12 + e, 6 + e], [2.5 - e, 6 + e], [2.5 - e, 5 + e], [-e, 5 + e]],
    [[16.5 - e, 4 - e], [17.5 + e, 4 - e], [17.5 + e, 5 - e], [18.5 + e, 5 - e], [18.5 + e, 6 + e], [15.5 - e, 6 + e], [15.5 - e, 5 - e], [16.5 - e, 5 - e]], [[19.25 - e, 1 - e], [23.25 + e, 1 - e], [23.25 + e, 5 + e], [19.25 - e, 5 + e]]];
  for (const h of holes) { const pts = h.map(([x, r]) => k(x, r)); s.push(poly(put(pts), PAPER));
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; if (p[1] === q[1] && q[0] > p[0]) s.push(poly([...put([p, q]), ...put([q, p], 0.16)], CASE2)); }); }       // the thickness of the plastic, at the back of a hole

  // the numbers
  const to = (n, x, y, P, p) => s.push(ball(n, x, y, ...P(...p)));
  to(1, 52, 130, P5, [1.1, 8.9, zTop(8.9)]); to(2, 52, 330, P4, [1.1, 5.2, slope(5.2) + 0.1]); to(3, 52, 508, P3, [1, 4.6, slope(4.6)]); to(4, 52, 690, P2, [1, 6.2, 0]);
  to(5, 150, 800, P2, spot.U22); to(6, 222, 806, P2, spot.U25); to(7, 294, 812, P2, spot.U1); to(8, 414, 822, P2, spot.IRIS); to(9, 562, 806, P2, spot.U43);
  to(10, 852, 742, P1, [X(72), Y(160), 26 / U]); to(11, 852, 850, P1, [24.2, 3, 0]);
  return s.join('');
};
