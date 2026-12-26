// The pictures of the manual, as line drawings in ink. The inside of the
// book is then printed by tools/press.js: black, one spot colour and dots.
// The Aurora is a small 3D model, so that every picture has the same machine.
// Run: node tools/manual-art.js   -> manual/pictures/*.svg and manual/pictures.html
'use strict';
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..', 'manual', 'pictures');
const { INK, PAPER, CASE, CASE2, CASE3, KEY, KEYT, KEYS, LIGHT, MID, NORTH, shade } = require('./manual-ink.js');
const { press } = require('./press.js');
const f1 = (n) => (Math.round(n * 10) / 10).toString();
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const poly = (pts, fill, o = '') => `<polygon points="${pts.map((p) => p.map(f1).join(',')).join(' ')}" fill="${fill}" stroke="${INK}" stroke-width="1" stroke-linejoin="round" ${o}/>`;
const line = (pts, w = 1, c = INK, o = '') => `<polyline points="${pts.map((p) => p.map(f1).join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;
const curve = (d, w = 5, c = INK) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round"/>` + (w > 3 ? `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w - 2}" stroke-linecap="round"/>` : '');
const rect = (x, y, w, h, fill = 'none', r = 0, o = '') => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${r}" fill="${fill}" stroke="${INK}" stroke-width="1.2" ${o}/>`;
const circ = (x, y, r, fill = 'none', o = '') => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${fill}" stroke="${INK}" stroke-width="1.2" ${o}/>`;
const text = (x, y, s, size = 12, o = '') => `<text x="${f1(x)}" y="${f1(y)}" font-size="${size}" fill="${INK}" ${o}>${esc(s)}</text>`;
const mid = 'text-anchor="middle"';
// a numbered ball with a line to what it points at
const ball = (n, x, y, tx, ty) => line([[x, y], [tx, ty]], 3.6, PAPER) + `<circle cx="${f1(tx)}" cy="${f1(ty)}" r="3.4" fill="${PAPER}"/>` + line([[x, y], [tx, ty]], 1.2) + circ(tx, ty, 2, INK) + circ(x, y, 10, PAPER) + text(x, y + 4, n, 11.5, mid + ' font-weight="700"');
const svg = (w, h, body, title) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" font-family="Futura, 'Century Gothic', 'Avenir Next', 'Trebuchet MS', sans-serif"><title>${esc(title)}</title><defs><linearGradient id="n" x1="0" x2="1">${NORTH.map((c, i) => `<stop offset="${i / 4}" stop-color="${c}"/>`).join('')}</linearGradient></defs>${body}</svg>\n`;

// ---- the keyboard, in key widths: [legend, x, row, width] (KEYBOARD.md) ----
const KEYSET = (() => {
  const o = [], row = (r, x, list) => { for (const k of list) { const [t, w] = Array.isArray(k) ? k : [k, 1]; o.push([t, x, r, w]); x += w; } };
  ['F1', 'F2', 'F3', 'F4', 'F5'].forEach((t, i) => o.push([t, i * 1.5, -0.25, 1.5, NORTH[i]]));
  row(1, 0, ['ESC', ...'1234567890-=', ['DEL', 2]]); row(2, 0, [['TAB', 1.5], ...'QWERTYUIOP[]', ['RETURN', 1.5]]);
  row(3, 0, [['CTRL', 1.5], ['CAPS', 1.5], ...'ASDFGHJKL;\'#']); row(4, 0, [['SHIFT', 1.5], ...'\\ZXCVBNM,./', ['SHIFT', 2.5]]);
  row(5, 2.5, [['AURORA', 1.5], ['', 8]]); o.push(['↑', 16.5, 4, 1]); row(5, 15.5, ['←', '↓', '→']);
  row(1, 19.25, [...'789-']); row(2, 19.25, [...'456+']); row(3, 19.25, [...'123', 'ENT']); row(4, 19.25, [['0', 2], '.', 'TR']);
  return o;
})();
// The case in the same unit: 25 wide, 10.5 deep; y goes to the back, z up.
const W = 25, D = 10.4, RIDGE = 8.2, zTop = (y) => (y < RIDGE ? 0.9 + y * 0.17 : 0.9 + RIDGE * 0.17 + 0.55);
const KX = 0.9, KY = 7.25;                       // the corner of the key block

function keys(P, detail = true) {
  const s = [];
  // the keys, from the back to the front
  const at = (x, y, up) => P(KX + x, KY - y, zTop(KY - y) + up);
  for (const [t, x, r, w, col] of [...KEYSET].sort((a, b) => a[2] - b[2] || a[1] - b[1])) {
    const x0 = x + 0.05, x1 = x + w - 0.05, y0 = r + 0.05, y1 = r + 0.95, i = 0.13, top = 0.42, c = col || KEY;
    const B = [at(x0, y0, 0.02), at(x1, y0, 0.02), at(x1, y1, 0.02), at(x0, y1, 0.02)], T = [at(x0 + i, y0 + i * 0.6, top), at(x1 - i, y0 + i * 0.6, top), at(x1 - i, y1 - i * 1.4, top), at(x0 + i, y1 - i * 1.4, top)];
    const face = (a, b, k) => s.push(poly([B[a], B[b], T[b], T[a]], shade(c, k), 'stroke-width=".6"'.replace('stroke-width', 'data-w')));
    face(0, 1, 1.0); face(3, 0, 0.75); face(1, 2, 0.7); face(3, 2, 0.6); s.push(poly(T, shade(c, 1.16)));
    if (detail && t) { const [a, b, cc, d] = T, u = [(b[0] - a[0]) / (x1 - x0 - 2 * i), (b[1] - a[1]) / (x1 - x0 - 2 * i)], v = [(d[0] - a[0]) / 0.64, (d[1] - a[1]) / 0.64]; void cc; const long = t.length > 1 ? 0.27 : 0.5;
      s.push(`<text transform="matrix(${[u[0], u[1], v[0], v[1], (a[0] + b[0] + cc[0] + d[0]) / 4, (a[1] + b[1] + cc[1] + d[1]) / 4].map((k) => k.toFixed(3)).join(' ')})" font-size="${t === 'RETURN' || t === 'AURORA' ? 0.25 : long}" y="${long * 0.35}" text-anchor="middle" fill="#fff" font-weight="600">${esc(t)}</text>`); }
  }
  return s.join('');
}
function aurora(P, detail = true, withKeys = true) {
  const s = []; const q = (pts, c, o) => s.push(poly(pts.map((p) => P(...p)), c, o));
  const prof = (x) => [[x, 0, 0], [x, 0, zTop(0)], [x, RIDGE, zTop(RIDGE - 0.001)], [x, RIDGE + 0.25, zTop(RIDGE)], [x, D, zTop(D)], [x, D, 0]];
  q(prof(W), CASE2); q(prof(0), CASE2);                                                        // the sides
  q([[0, 0, zTop(0)], [W, 0, zTop(0)], [W, RIDGE, zTop(RIDGE - 0.001)], [0, RIDGE, zTop(RIDGE - 0.001)]], CASE);
  q([[0, RIDGE, zTop(RIDGE - 0.001)], [W, RIDGE, zTop(RIDGE - 0.001)], [W, RIDGE + 0.25, zTop(RIDGE)], [0, RIDGE + 0.25, zTop(RIDGE)]], CASE2);
  q([[0, RIDGE + 0.25, zTop(RIDGE)], [W, RIDGE + 0.25, zTop(RIDGE)], [W, D, zTop(D)], [0, D, zTop(D)]], CASE3);
  q([[0, 0, 0], [W, 0, 0], [W, 0, zTop(0)], [0, 0, zTop(0)]], CASE2);
  if (withKeys) q([[0, 0, -0.18], [W, 0, -0.18], [W, 0, 0], [0, 0, 0]], '#b9bec1');                          // the metal base plate
  // the band of northern lights on the ridge, at the right
  const z = zTop(D) + 0.01, n = 24; for (let i = 0; i < n; i++) { const a = 12.5 + 12.5 * i / n, b = 12.5 + 12.5 * (i + 1) / n, t = i / n * 4, k = Math.floor(t), m = t - k, h = (j) => [1, 3, 5].map((v) => parseInt(NORTH[j].slice(v, v + 2), 16)); const c = '#' + h(k).map((v, j) => Math.round(v * (1 - m) + h(Math.min(4, k + 1))[j] * m).toString(16).padStart(2, '0')).join(''); s.push(`<polygon points="${[[a, 9.95, z], [b, 9.95, z], [b, D, z], [a, D, z]].map((p) => P(...p).map(f1).join(',')).join(' ')}" fill="${c}" stroke="${c}" stroke-width=".4"/>`); }
  // air slots
  for (let i = 0; i < 16; i++) { const x = 15 + i * 0.55; s.push(line([P(x, 8.9, z), P(x, 9.65, z)], 1.4)); }
  if (withKeys) s.push(keys(P, detail));
  // the power light, right of the name
  q([[7.6, 9.05, z], [8.1, 9.05, z], [8.1, 9.3, z], [7.6, 9.3, z]], NORTH[0]);
  // the name on the ridge
  { const a = P(0.9, 9.0, z), b = P(1.9, 9.0, z), c = P(0.9, 10.0, z), m = [b[0] - a[0], b[1] - a[1], a[0] - c[0], a[1] - c[1], a[0], a[1]];
    s.push(`<g transform="matrix(${m.map((k) => k.toFixed(3)).join(' ')})" fill="#fff"><text font-size=".95" letter-spacing=".42" y="-.18" font-weight="300">AURORA</text><text font-size=".36" letter-spacing=".1" y=".38">by Albion Micro</text></g>`); }
  return s.join('');
}
// a camera: looks at the middle of the machine from the front
function camera(cx, cy, scale, turn, tilt, dist = 60) {
  const ct = Math.cos(turn), st = Math.sin(turn), ce = Math.cos(tilt), se = Math.sin(tilt);
  return (x, y, z) => { const X = x - W / 2, Y = y - D / 2, a = X * ct + Y * st, b = -X * st + Y * ct, up = b * se + z * ce, deep = b * ce - z * se, k = scale * dist / (dist + deep); return [cx + a * k, cy - up * k]; };
}
const plan = (ox, oy, s) => (x, y) => [ox + x * s, oy + (D - y) * s];

const PICS = {};
PICS.aurora = ['The Albion Aurora', svg(900, 440, `<ellipse cx="460" cy="300" rx="400" ry="92" fill="${LIGHT}"/>` + aurora(camera(450, 245, 30, 0.22, 0.72)), 'The Albion Aurora, seen from the front')];

// from above, with numbers
{ const s = 32, P = plan(50, 60, s), a = (x, y) => P(KX + x, KY - y);
  const at = (n, x, y, tx, ty) => ball(n, x, y, ...a(tx, ty));
  PICS.top = ['From above: 1 function keys, 2 ESC, 3 CAPS LOCK with its light, 4 SHIFT, 5 the AURORA key, 6 the space bar, 7 RETURN, 8 DEL, 9 cursor keys, 10 number pad', svg(900, 460, aurora((x, y, z) => { const p = P(x, y); return [p[0], p[1] - z * 3]; }) +
    at(1, 22, 140, 0.15, 0.3) + at(2, 22, 190, 0.3, 1.6) + at(3, 22, 300, 1.9, 3.75) + at(4, 22, 360, 0.6, 4.75) + at(5, 190, 438, 3.2, 5.85) + at(6, 390, 438, 8, 5.8) + at(7, 640, 270, 14.9, 2.5) + at(8, 640, 195, 14.9, 1.5) + at(9, 630, 438, 17, 5.8) + at(10, 780, 438, 21.2, 4.8), 'The Aurora from above')];
}

// the back and the right side
const din = (x, y, n, r = 15) => circ(x, y, r, '#d9dde0') + circ(x, y, r - 4, '#23282c') + Array.from({ length: n }, (_, i) => { const t = Math.PI * (0.08 + 0.84 * i / (n - 1)); return `<circle cx="${f1(x - Math.cos(t) * (r - 8))}" cy="${f1(y + Math.sin(t) * (r - 8) - 1)}" r="1.5" fill="#fff"/>`; }).join('') + rect(x - 2, y - r + 3, 4, 3, '#d9dde0');
const phono = (x, y, c) => circ(x, y, 9, c) + circ(x, y, 6, '#d9dde0') + circ(x, y, 2.4, INK);
const dsub = (x, y) => poly([[x - 26, y - 11], [x + 26, y - 11], [x + 21, y + 11], [x - 21, y + 11]], '#23282c') + [0, 1, 2, 3, 4].map((i) => `<circle cx="${x - 14 + i * 7}" cy="${y - 4}" r="1.7" fill="#fff"/>`).join('') + [0, 1, 2, 3].map((i) => `<circle cx="${x - 10.5 + i * 7}" cy="${y + 4}" r="1.7" fill="#fff"/>`).join('');
const BACK = [['1', 'MAINS', 82], ['2', 'POWER', 158], ['3', 'TV', 222], ['4', 'VIDEO', 272], ['5', 'RGB', 326], ['6', 'HI-FI', 382], ['7', 'CASSETTE', 446], ['8', 'PRINTER', 550], ['9', 'EXPANSION', 725]];
{ const y = 118, C = require('../hardware/case.js'), at = (n) => 166 - C.BACK.find((h) => h.name === n).z * 840 / C.W;      // the sockets on the board, at the height they have in the case (HARDWARE.md, chapter 19)
  let b = `<rect x="30" y="60" width="840" height="106" rx="6" fill="${CASE}" stroke="${INK}" stroke-width="1.4"/>` + rect(30, 166, 840, 7, '#b9bec1');
  b += rect(55, y - 17, 54, 34, '#23282c', 3) + [[-12, 4], [0, -6], [12, 4]].map(([a, c]) => rect(82 + a - 1.5, y + c - 4, 3, 9, '#d9dde0')).join('');
  b += rect(139.5, y - 40, 37, 27, '#23282c', 2) + rect(143, y - 36, 15, 19, '#8d2f2a', 1) + text(167, y - 23, 'O', 9, mid + ' style="fill:#fff"');      // 15 mm above the others: the supply is behind it (HARDWARE.md, chapter 8)
  b += phono(222, y, '#d9dde0') + phono(272, at('VIDEO'), '#e2b93b') + din(326, at('RGB'), 6) + din(382, at('HI-FI'), 3) + din(446, at('CASSETTE'), 5);
  { const p = at('PRINTER'); b += rect(494, p - 13, 112, 26, '#23282c', 5) + rect(502, p - 6, 96, 12, '#d9dde0', 2) + line([[506, p], [594, p]], 1, INK, 'stroke-dasharray="2 2"'); }
  // the slot is the edge of the board, seen from behind: contacts above and below
  b += rect(648, 145, 154, 21, '#23282c', 2) + rect(667, 157.5, 116, 3, '#3f7d58') + Array.from({ length: 25 }, (_, i) => `<path d="M${f1(669.6 + i * 4.48)} 156.3h3M${f1(669.6 + i * 4.48)} 161.7h3" stroke="#e2b93b" stroke-width="1.6"/>`).join('');
  for (const [n, t, x] of BACK) b += text(x, t === 'MAINS' || t === 'TV' ? 80 : 119, t, 9.5, mid + ' style="fill:#fff" letter-spacing=".8"') + ball(n, x, 28, x, 64);
  PICS.back = ['The back: 1 mains lead, 2 on and off, 3 television, 4 composite video, 5 RGB monitor, 6 hi-fi, 7 cassette recorder, 8 printer, 9 expansion slot (with its cover off)', svg(900, 195, b, 'The back of the Aurora')];
}
{ const k = 34, x0 = 50, y0 = 150, S = (y, z) => [x0 + y * k, y0 - z * k];
  let b = poly([[0, 0], [0, zTop(0)], [RIDGE, zTop(RIDGE - 0.001)], [RIDGE + 0.25, zTop(RIDGE)], [D, zTop(D)], [D, 0]].map((p) => S(...p)), CASE) + rect(x0, y0, D * k, 6, '#b9bec1');
  const [r, y] = S(8.4, 1.15), [v] = S(7.64, 0),      // in front of the mains inlet, which is inside the corner (HARDWARE.md, chapter 8)
     [j1] = S(6.4, 0), [j2] = S(4.4, 0), js = y0 - require('../hardware/case.js').RIGHT[0].z * k / 19.05;
  b += circ(r, y, 8, '#8d2f2a') + rect(v - 13, y - 9, 26, 18, '#23282c', 2) + Array.from({ length: 6 }, (_, i) => line([[v - 10 + i * 4, y - 8], [v - 10 + i * 4, y + 8]], 1, '#aab0b4')).join('') + dsub(j1, js) + dsub(j2, js);
  b += ball('4', r, 22, r, y - 9) + ball('3', v, 22, v, y - 10) + ball('2', j1, 22, j1, js - 12) + ball('1', j2, 22, j2, js - 12);
  PICS.side = ['The right-hand side: 1 and 2 joysticks, 3 volume, 4 RESET', svg(455, 180, b, 'The right side of the Aurora')];
}

// ---- the things you plug in ----
const recorder = (x, y) => { let b = rect(x, y, 220, 130, PAPER, 8) + rect(x + 26, y + 14, 122, 68, '#dfe6e4', 4) + rect(x + 36, y + 22, 102, 52, MID, 3) + rect(x + 58, y + 34, 58, 20, PAPER, 9);
  for (const dx of [68, 106]) b += circ(x + dx, y + 44, 8, PAPER) + [0, 1, 2].map((i) => line([[x + dx, y + 44], [x + dx + Math.cos(i * 2.1) * 7, y + 44 + Math.sin(i * 2.1) * 7]], 1.4)).join('');
  b += Array.from({ length: 5 }, (_, r) => Array.from({ length: 3 }, (_, c) => `<circle cx="${x + 160 + c * 9}" cy="${y + 26 + r * 9}" r="2" fill="${INK}"/>`).join('')).join('');
  ['REC', 'PLAY', 'REW', 'FF', 'STOP'].forEach((t, i) => { b += rect(x + 22 + i * 36, y + 94, 33, 26, i ? PAPER : '#c4574d', 2) + text(x + 38.5 + i * 36, y + 111, t, 8.5, mid + (i ? '' : ' style="fill:#fff"') + ' font-weight="700"'); });
  ['MIC', 'EAR', 'REM'].forEach((t, i) => { b += circ(x + 220, y + 30 + i * 28, 5, INK) + text(x + 211, y + 33 + i * 28, t, 7.5, 'text-anchor="end"'); });
  return b; };
PICS.recorder = ['Any cassette recorder will do, if it has these three sockets: MIC, EAR and REM', svg(420, 180, recorder(16, 24) + [['MIC', 54, '#c4574d'], ['EAR', 82, '#9aa1a6'], ['REM', 110, '#23282c']].map(([t, y, c], i) => curve(`M 268 ${y} C 320 ${y}, 320 ${90}, 360 90`, 4, '#6b7277') + rect(243, y - (t === 'REM' ? 4 : 5), 26, t === 'REM' ? 8 : 10, c, 2) + text(275, i === 2 ? y + 15 : y - 7, ['red', 'grey', 'black, thin'][i], 9)).join('') + din(376, 90, 5), 'A cassette recorder with the three plugs of the cassette lead')];

const tv = (x, y, w, on = true) => { const h = w * 0.74, sx = x + w * 0.06, sy = y + h * 0.08, sw = w * 0.7, sh = h * 0.8; let b = rect(x, y, w, h, '#8a6a4b', 8) + rect(x + 4, y + 4, w - 8, h - 8, '#a5825f', 6) + rect(sx, sy, sw, sh, '#0d1114', 14);
  if (on) { NORTH.forEach((c, i) => { b += `<path d="M ${sx + sw * 0.1} ${sy + sh * (0.36 + i * 0.045)} q ${sw * 0.2} ${-sh * 0.07} ${sw * 0.4} 0 t ${sw * 0.4} 0" fill="none" stroke="${c}" stroke-width="${sh * 0.035}"/>`; }); b += `<text x="${sx + sw / 2}" y="${sy + sh * 0.25}" font-size="${sw * 0.1}" letter-spacing="${sw * 0.03}" fill="#fff" text-anchor="middle">AURORA</text>` + ['ALBION AURORA BASIC 1.0', '47824 bytes free', 'Ready'].map((t, i) => `<text x="${sx + sw * 0.1}" y="${sy + sh * (0.69 + i * 0.085)}" font-size="${sw * 0.05}" font-family="monospace" fill="#fff">${t}</text>`).join(''); }
  const kx = x + w * 0.88; for (let i = 0; i < 6; i++) b += rect(kx - w * 0.055, sy + i * h * 0.062, w * 0.11, h * 0.04, i === 5 ? '#c4574d' : LIGHT, 1); for (let i = 0; i < 7; i++) b += line([[kx - w * 0.06, y + h * (0.6 + i * 0.035)], [kx + w * 0.06, y + h * (0.6 + i * 0.035)]], 1.6);
  return b + rect(x + w * 0.12, y + h, w * 0.1, 8, INK) + rect(x + w * 0.78, y + h, w * 0.1, 8, INK); };

const drive = (P) => { const s = [], q = (pts, c) => s.push(poly(pts.map((p) => P(...p)), c)), w = 6.4, d = 9, h = 3.6; q([[w, 0, 0], [w, d, 0], [w, d, h], [w, 0, h]], CASE2); q([[0, 0, 0], [0, d, 0], [0, d, h], [0, 0, h]], CASE2); q([[0, 0, h], [w, 0, h], [w, d, h], [0, d, h]], CASE3); q([[0, 0, 0], [w, 0, 0], [w, 0, h], [0, 0, h]], CASE);
  q([[0.35, 0, 0.6], [w - 0.35, 0, 0.6], [w - 0.35, 0, 2.7], [0.35, 0, 2.7]], '#23282c'); q([[0.55, 0, 1.55], [w - 0.55, 0, 1.55], [w - 0.55, 0, 1.78], [0.55, 0, 1.78]], '#000'); q([[2.7, 0, 1.3], [3.7, 0, 1.3], [3.7, 0, 2.35], [2.7, 0, 2.35]], KEYT); q([[0.75, 0, 0.85], [1.25, 0, 0.85], [1.25, 0, 1.08], [0.75, 0, 1.08]], '#d8443a');
  for (let i = 0; i < 12; i++) { const a = i / 12 * w; s.push(`<polygon points="${[[a, 0, 3.12], [a + w / 12, 0, 3.12], [a + w / 12, 0, 3.32], [a, 0, 3.32]].map((p) => P(...p).map(f1).join(',')).join(' ')}" fill="${NORTH[Math.min(4, Math.floor(i / 2.4))]}"/>`); }
  const a = P(4.3, 0, 0.85), b = P(5.3, 0, 0.85), c = P(4.3, 0, 1.85); s.push(`<text transform="matrix(${[b[0] - a[0], b[1] - a[1], a[0] - c[0], a[1] - c[1], a[0], a[1]].map((k) => k.toFixed(3)).join(' ')})" font-size=".5" letter-spacing=".08" fill="#fff">FD-1</text>`); return s.join(''); };
const box = (cx, cy, s, turn, tilt) => { const c = camera(cx, cy, s, turn, tilt); return (x, y, z) => c(x + W / 2 - 3.2, y + D / 2 - 4.5, z); };
const disc = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">` + rect(0, 0, 130, 130, '#2b3135', 2) + rect(8, 7, 78, 34, PAPER, 1) + line([[14, 19], [78, 19]], 0.8) + line([[14, 30], [78, 30]], 0.8) + circ(65, 72, 19, PAPER) + circ(65, 72, 14, '#7b5b3e') + circ(65, 72, 9, PAPER) + rect(59, 98, 12, 28, '#7b5b3e', 6) + poly([[130, 26], [122, 26], [122, 36], [130, 36]], PAPER) + '</g>';
PICS.fd1 = ['The FD-1 with a disc. It goes in with the label up, and the label goes in last; the notch at the right is for the write protect sticker', svg(520, 300, `<ellipse cx="215" cy="215" rx="205" ry="60" fill="${LIGHT}"/>` + drive(box(190, 188, 32, 0.42, 0.5)) + disc(375, 92, 1), 'The FD-1 disc drive and a 5.25 inch disc')];

// everything together; the first edition did not know the disc drive yet
const table = (withDrive) => { let b = rect(0, 258, 900, 212, '#d9c7a4') + line([[0, 258], [900, 258]], 1.4);
  b += curve('M 618 215 C 668 220, 668 290, 600 306', 5, '#6b7277') + tv(300, 30, 330) + `<g transform="translate(-6 60) scale(.95)">${recorder(20, 215)}</g>`;
  b += curve('M 222 293 C 262 293, 236 330, 292 326', 5, '#6b7277');
  if (withDrive) b += `<path d="M 612 326 C 660 320, 670 330, 716 318" fill="none" stroke="${INK}" stroke-width="13"/><path d="M 612 326 C 660 320, 670 330, 716 318" fill="none" stroke="#aeb4b8" stroke-width="10.5"/>` + drive(box(770, 268, 24, -0.35, 0.42));
  b += aurora(camera(450, 372, 15.6, 0, 0.72), false) + ball('A', 662, 60, 628, 72) + ball('B', 40, 232, 62, 268);
  return svg(900, 470, b + (withDrive ? ball('C', 700, 185, 728, 215) + ball('D', 690, 430, 648, 410) : ball('C', 690, 430, 648, 410)), 'The Aurora on a table with a television and a cassette recorder'); };
PICS.table = ['A your television, B your cassette recorder, C the Aurora', table(false)];
PICS.together = ['Everything together: A your television, B a cassette recorder, C the FD-1 (sold separately), D the Aurora', table(true)];

// ---- what is in the box ----
const cassette = (x, y, name, c) => rect(x, y, 128, 80, '#2b3135', 5) + rect(x + 9, y + 7, 110, 50, PAPER, 3) + `<rect x="${x + 10}" y="${y + 24}" width="108" height="20" fill="${c}"/>` + text(x + 64, y + 19, name, 11, mid + ' font-weight="700"') + rect(x + 34, y + 27, 60, 14, '#2b3135', 7) + circ(x + 46, y + 34, 5, PAPER) + circ(x + 82, y + 34, 5, PAPER) + poly([[x + 26, y + 80], [x + 32, y + 63], [x + 96, y + 63], [x + 102, y + 80]], '#3a4044');
const coil = (x, y, c, n = 3) => Array.from({ length: n }, (_, i) => `<ellipse cx="${x}" cy="${y + i * 3}" rx="${40 - i * 3}" ry="${22 - i * 2}" fill="none" stroke="${INK}" stroke-width="5"/><ellipse cx="${x}" cy="${y + i * 3}" rx="${40 - i * 3}" ry="${22 - i * 2}" fill="none" stroke="${c}" stroke-width="3"/>`).join('');
const binder = (x, y, w, h) => rect(x, y, w, h, NORTH[2], 4) + rect(x, y, w * 0.13, h, INK, 3) + `<text x="${x + w * 0.24}" y="${y + h * 0.2}" font-size="${w * 0.115}" letter-spacing="${w * 0.045}" fill="#fff">AURORA</text><text x="${x + w * 0.24}" y="${y + h * 0.28}" font-size="${w * 0.055}" fill="#fff">Volume 1: First Light</text>` + NORTH.map((c, i) => `<path d="M ${x + w * 0.13} ${y + h * (0.5 + i * 0.045)} q ${w * 0.22} ${-h * 0.08} ${w * 0.435} 0 t ${w * 0.43} 0" fill="none" stroke="#fff" stroke-width="${h * 0.034}"/>`).join('');
{ let b = aurora(camera(330, 150, 21, 0.12, 0.8)) + binder(640, 40, 200, 235) + cassette(60, 335, 'Borealis', NORTH[1]) + cassette(210, 335, 'Aurora Studio', NORTH[3]);
  b += coil(440, 370, '#23282c') + curve('M 478 372 L 500 350', 5, '#23282c') + phono(506, 344, '#d9dde0') + coil(620, 370, '#6b7277') + din(676, 372, 5, 12) + curve('M 658 372 L 664 372', 4) + rect(740, 330, 110, 84, '#fff', 2) + `<rect x="741" y="331" width="108" height="6" fill="url(#n)"/>` + text(795, 360, 'GUARANTEE', 10.5, mid + ' letter-spacing="1.2"') + line([[752, 376], [838, 376]], 0.8) + line([[752, 390], [838, 390]], 0.8) + line([[752, 404], [808, 404]], 0.8);
  b += ball('1', 40, 90, 78, 130) + ball('2', 865, 30, 832, 52) + ball('3', 200, 440, 176, 408) + ball('4', 440, 440, 440, 398) + ball('5', 620, 440, 620, 398) + ball('6', 795, 440, 795, 412);
  PICS.box = ['1 the Aurora, 2 this book, 3 two cassettes, 4 the television lead, 5 the cassette lead, 6 the guarantee card', svg(900, 462, b, 'What is in the box')]; }

// ---- tuning ----
{ let seed = 11; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const scr = (x, n) => { let b = rect(x, 30, 200, 150, '#0d1114', 14); const m = x + 100;
    if (n < 2) for (let i = 0; i < (n ? 260 : 900); i++) { const g = Math.round(60 + rnd() * 190).toString(16).padStart(2, '0'); b += `<rect x="${f1(x + 8 + rnd() * 180)}" y="${f1(36 + rnd() * 134)}" width="${f1(2 + rnd() * 5)}" height="1.8" fill="#${g}${g}${g}"/>`; }
    if (n) NORTH.forEach((c, i) => { b += `<path d="M ${x + 24} ${95 + i * 9} q 38 -16 76 0 t 76 0" fill="none" stroke="${c}" stroke-width="7" opacity="${n === 1 ? 0.55 : 1}"/>`; });
    if (n) b += `<text x="${m}" y="70" font-size="20" letter-spacing="6" text-anchor="middle" fill="#fff" opacity="${n === 1 ? 0.5 : 1}">AURORA</text>` + (n === 1 ? `<text x="${m + 5}" y="71" font-size="20" letter-spacing="6" text-anchor="middle" fill="#fff" opacity=".3">AURORA</text>` : '');
    return b + ball(n + 1, m, 206, m, 180); };
  PICS.tuning = ['1 snow: you are not there yet. 2 nearly: go on, slowly. 3 there it is', svg(700, 224, scr(20, 0) + scr(250, 1) + scr(480, 2), 'Three television screens while tuning')]; }

// ---- the letterhead: one place for the address ----
const ADDRESS = ['Albion Micro Ltd', 'Albion Works, Pollard Street', 'Ancoats, Manchester M4 7CV'], PHONE = 'Telephone 061-496 0184';
PICS.letterhead = ['The letterhead', svg(900, 150, rect(20, 14, 860, 122, '#fff') + `<rect x="450" y="14" width="430" height="9" fill="url(#n)"/>` + `<text x="52" y="78" font-size="34" letter-spacing="13" font-weight="300" fill="${INK}">AURORA</text>` + text(54, 100, 'by Albion Micro', 13, 'letter-spacing="1.5"') + [...ADDRESS, PHONE].map((t, i) => text(848, 54 + i * 19, t, 13, `text-anchor="end"${i ? '' : ' font-weight="700"'}`)).join(''), 'The letterhead of Albion Micro')];

// ---- the order form for Forge, on the last page of Volume 2 ----
{ const field = (x, y, w, t) => text(x, y, t, 12) + line([[x + 8 + t.length * 6.6, y + 2], [w, y + 2]], 1, INK, 'stroke-dasharray="1.5 3"');
  let b = `<rect x="16" y="26" width="668" height="372" fill="#fff" stroke="${INK}" stroke-width="1.6" stroke-dasharray="9 6"/>` + `<g transform="translate(58 26)">` + circ(-9, -7, 5.5) + circ(-9, 7, 5.5) + line([[-4, -5], [20, 7]], 1.8) + line([[-4, 5], [20, -7]], 1.8) + '</g>' + `<rect x="17" y="27" width="666" height="58" fill="url(#n)"/>`;
  b += `<text x="38" y="66" font-size="27" letter-spacing="7" fill="#fff">FORGE FOR \u00a34.95</text><text x="662" y="63" font-size="13" fill="#fff" text-anchor="end">Normal price \u00a314.95</text>`;
  b += text(38, 112, 'Editor, assembler and monitor for the Albion Aurora. Yes, I have read this far. Please send me:', 12.5);
  b += rect(40, 128, 15, 15) + text(64, 140, 'Forge on cassette   \u00a34.95', 13, 'font-weight="700"') + rect(300, 128, 15, 15) + text(324, 140, 'Forge on disc (for the FD-1)   \u00a36.95', 13, 'font-weight="700"');
  b += field(38, 178, 662, 'Name') + field(38, 206, 662, 'Address') + field(38, 234, 400, 'Town') + field(420, 234, 662, 'Postcode') + field(38, 262, 662, 'Serial number of my Aurora (under the machine)');
  b += text(38, 292, 'I enclose a cheque or postal order made payable to Albion Micro Ltd. Please do not send coins; they fall out.', 12);
  b += [...ADDRESS].map((t, i) => text(38, 322 + i * 17, (i ? '' : 'Forge Offer, ') + t, 12.5, i ? '' : 'font-weight="700"')).join('');
  b += text(662, 322, 'One Forge for each Aurora. Original forms only,', 10.5, 'text-anchor="end"') + text(662, 337, 'no photocopies. Price includes VAT and postage.', 10.5, 'text-anchor="end"') + text(662, 356, 'Please allow 28 days for delivery.', 10.5, 'text-anchor="end" font-weight="700"');
  PICS.coupon = ['The order form for Forge, in Volume 2', svg(700, 414, b, 'Order form: Forge for 4 pounds 95')]; }

// ---- the cover: the mills of Ancoats under the northern lights ----
{ const w = 592, h = 840; let b = `<rect width="${w}" height="${h}" fill="#10161d"/>`, seed = 3; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 70; i++) b += `<circle cx="${f1(rnd() * w)}" cy="${f1(rnd() * 430)}" r="${f1(0.5 + rnd() * 1.1)}" fill="#fff" opacity="${f1(0.3 + rnd() * 0.7)}"/>`;
  for (let i = 0; i < 25; i++) { const t = i / 24 * 4, k = Math.min(3, Math.floor(t)), m = t - k, hx = (j) => [1, 3, 5].map((v) => parseInt(NORTH[j].slice(v, v + 2), 16)), c = '#' + hx(k).map((v, j) => Math.round(v * (1 - m) + hx(k + 1)[j] * m).toString(16).padStart(2, '0')).join('');
    const y = 235 + i * 9, pts = []; for (let x = -10; x <= w + 10; x += 14) pts.push([x, y + Math.sin(x / 95 + i * 0.09) * 34 + Math.sin(x / 41 + i * 0.05) * 9]); b += line(pts, 6.2, c); }
  const DARK = '#0a0e12'; const mill = (x, y, a, d, chim) => { let o = `<rect x="${x}" y="${y}" width="${a}" height="${600 - y}" fill="${DARK}"/>`; if (chim) o += `<polygon points="${x + chim},${y} ${x + chim + 5},${y - 105} ${x + chim + 17},${y - 105} ${x + chim + 22},${y}" fill="${DARK}"/>`; for (let r = 0; r < Math.floor((590 - y) / 24); r++) for (let c = 0; c < Math.floor((a - 14) / 18); c++) o += `<rect x="${x + 10 + c * 18}" y="${y + 12 + r * 24}" width="8" height="12" fill="${(r * 7 + c * 5 + d) % 11 === 0 ? '#e8c46a' : '#1a222a'}"/>`; return o; };
  b += mill(-8, 505, 150, 1, 96) + mill(142, 535, 96, 4) + mill(238, 478, 168, 6, 20) + mill(406, 528, 80, 2) + mill(486, 498, 120, 9, 70) + `<rect y="600" width="${w}" height="240" fill="${CASE}"/>`;
  b += `<text x="46" y="98" font-size="58" letter-spacing="21" font-weight="300" fill="#fff">AURORA</text><text x="50" y="132" font-size="17" letter-spacing="1.2" fill="#fff">The book that comes with the machine</text>`;
  b += aurora(camera(w / 2, 655, 18.6, 0, 0.72), false);
  b += `<text x="46" y="785" font-size="25" fill="#fff">Volume 1: First Light</text><text x="46" y="810" font-size="13.5" letter-spacing=".6" fill="#fff">Albion Micro Ltd, Manchester</text>`;
  PICS.cover = ['The cover', svg(w, h, b, 'Cover: the mills of Manchester under the northern lights, with an Aurora in front')]; }

// ---- the cover of Volume 2: the board as a town, with a canal of copper ----
{ const w = 592, h = 840; let b = `<rect width="${w}" height="${h}" fill="#15121f"/>`;
  const chip = (x, y, a, d, name, sub, c) => { let o = ''; for (let i = 0; i < Math.floor((a - 12) / 14); i++) for (const k of [y - 9, y + d]) o += `<rect x="${x + 10 + i * 14}" y="${k}" width="6" height="9" fill="#b9bec1"/>`;
    o += `<rect x="${x}" y="${y}" width="${a}" height="${d}" rx="3" fill="#0a0e12" stroke="#3a4044" stroke-width="1.5"/><circle cx="${x + 9}" cy="${y + d / 2}" r="4" fill="#3a4044"/><rect x="${x}" y="${y + d - 4}" width="${a}" height="4" fill="${c}"/>`;
    return o + `<text x="${x + 22}" y="${y + d / 2 + 2}" font-size="17" letter-spacing="1.5" fill="#fff">${name}</text><text x="${x + 22}" y="${y + d / 2 + 16}" font-size="9" letter-spacing=".8" fill="#b9bec1">${sub}</text>`; };
  for (let i = 0; i < 20; i++) { const c = NORTH[Math.floor(i / 4)], y = 210 + i * 7; b += `<polyline points="-4,${y} ${120 + i * 4},${y} ${200 + i * 4},${y + 80} ${370 + i * 4},${y + 80} ${440 + i * 4},${y + 150} ${w + 4},${y + 150}" fill="none" stroke="${c}" stroke-width="2.6"/>`; }
  for (let i = 0; i < 9; i++) b += `<polyline points="${60 + i * 9},440 ${60 + i * 9},${500 + i * 6} ${150 + i * 9},${590 + i * 6}" fill="none" stroke="#6a4bc0" stroke-width="1.6"/>`;
  b += chip(48, 392, 190, 54, 'Z80A', 'the one who does the work', NORTH[0]) + chip(330, 196, 214, 58, 'IRIS', 'AM8401 &#183; ALBION', NORTH[4]) + chip(300, 484, 176, 46, 'AY-3-8910', 'three voices', NORTH[2]) + chip(48, 156, 138, 42, 'ROM', '16K, AND FULL', NORTH[1]);
  for (let i = 0; i < 8; i++) b += `<rect x="${494 + (i % 4) * 22}" y="${499 + (i >> 2) * 24}" width="16" height="20" rx="2" fill="#0a0e12" stroke="#3a4044"/>`;
  b += `<rect y="600" width="${w}" height="240" fill="${CASE}"/><text x="46" y="98" font-size="58" letter-spacing="21" font-weight="300" fill="#fff">AURORA</text><text x="50" y="132" font-size="17" letter-spacing="1.2" fill="#fff">The book for those who want to know</text>`;
  b += aurora(camera(w / 2, 655, 18.6, 0, 0.72), false);
  b += `<text x="46" y="785" font-size="25" fill="#fff">Volume 2: Under the Bonnet</text><text x="46" y="810" font-size="13.5" letter-spacing=".6" fill="#fff">Albion Micro Ltd, Manchester</text>`;
  PICS.cover2 = ['The cover of Volume 2', svg(w, h, b, 'Cover: the circuit board of the Aurora as a town, with an Aurora in front')]; }
// ---- the registers of the Z80, and the stack ----
{ const box = (x, y, a, t, c = '#fff') => `<rect x="${x}" y="${y}" width="${a}" height="30" fill="${c}" stroke="${INK}" stroke-width="1.6"/><text x="${x + a / 2}" y="${y + 21}" font-size="16" font-weight="700" text-anchor="middle" fill="${INK}">${t}</text>`, note = (x, y, t) => `<text x="${x}" y="${y}" font-size="12" fill="${INK}">${t}</text>`;
  let b = ''; [['A', 'F', 'A: the hand that does the sums. F: the flags'], ['B', 'C', 'B likes to count. BC: together up to 65535'], ['D', 'E', 'DE: often where something goes to'], ['H', 'L', 'HL: the finger that points into memory']].forEach(([p, q, t], i) => { const y = 8 + i * 38; b += box(8, y, 64, p, i ? '#fff' : '#cfc9b8') + box(72, y, 64, q) + note(150, y + 20, t); });
  [['IX', 'two more fingers, slower but handy for lists'], ['IY', ''], ['SP', 'the top of the stack'], ['PC', 'where the Z80 is in your program']].forEach(([p, t], i) => { const y = 168 + i * 36; b += box(8, y, 128, p) + note(150, y + 20, t); });
  PICS.registers = ['The registers of the Z80', svg(456, 312, b, 'The registers of the Z80')];
  const pile = (x, list, t) => { let o = `<text x="${x + 55}" y="16" font-size="12" font-weight="700" text-anchor="middle" fill="${INK}">${t}</text>`; list.forEach((v, i) => { o += box(x, 60 - i * 30, 110, v, i === list.length - 1 && i ? '#cfc9b8' : '#fff'); }); return o + `<line x1="${x - 8}" y1="91" x2="${x + 118}" y2="91" stroke="${INK}" stroke-width="3"/>`; };
  PICS.stack = ['The stack', svg(456, 98, pile(20, ['home'], 'before') + pile(173, ['home', '&amp;E006'], 'after CALL') + pile(326, ['home'], 'after RET'), 'The stack before a CALL, after it, and after RET')]; }
// ---- the memory, and two drawings on squared paper ----
{ const cell = (x, y, a, d, t, sub, c = '#fff') => `<rect x="${x}" y="${y}" width="${a}" height="${d}" fill="${c}" stroke="${INK}" stroke-width="1.6"/><text x="${x + a / 2}" y="${y + d / 2 + (sub ? -1 : 5)}" font-size="13" font-weight="700" text-anchor="middle" fill="${INK}">${t}</text>${sub ? `<text x="${x + a / 2}" y="${y + d / 2 + 14}" font-size="10.5" text-anchor="middle" fill="${INK}">${sub}</text>` : ''}`;
  let b = ''; ['&amp;FFFF', '&amp;C000', '&amp;8000', '&amp;4000', '&amp;0000'].forEach((t, i) => { b += `<text x="52" y="${i ? 24 + i * 58 : 30}" font-size="11.5" text-anchor="end" fill="${INK}">${t}</text>`; });
  b += `<text x="125" y="13" font-size="12" font-weight="700" text-anchor="middle" fill="${INK}">what you read</text><text x="350" y="13" font-size="12" font-weight="700" text-anchor="middle" fill="${INK}">what lies behind it</text>`;
  b += ['RAM', 'RAM', 'RAM'].map((t, i) => cell(60, 20 + i * 58, 130, 58, t, ['your programs', 'your programs', 'BASIC&#8217;s notes, and yours'][i])).join('') + cell(60, 194, 130, 58, 'ROM', 'BASIC itself', '#cfc9b8');
  b += cell(285, 20, 130, 58, 'expansion ROM', 'such as the FD-1') + cell(285, 194, 130, 58, 'RAM', '16K, nearly always idle') + [49, 223].map((y) => `<line x1="196" y1="${y}" x2="279" y2="${y}" stroke="${INK}" stroke-width="1.6" stroke-dasharray="5 4"/>`).join('');
  PICS.map = ['The memory map', svg(456, 258, b, 'The memory of the Aurora: ROM below, RAM above, and what lies behind them')];
  // the whole machine on one page: everything hangs on one road
  { let o = `<rect x="8" y="150" width="440" height="16" fill="#cfc9b8" stroke="${INK}" stroke-width="1.6"/><text x="228" y="162" font-size="10.5" text-anchor="middle" font-weight="700" fill="${INK}">the road: 16 address wires, 8 data wires</text>`;
    const wire = (x, y1, y2) => `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="${INK}" stroke-width="2.4"/>`, out = (x, y1, y2, t) => wire(x, y1, y2) + `<path d="M${x - 5} ${y2 + (y2 < y1 ? 8 : -8)}L${x} ${y2}L${x + 5} ${y2 + (y2 < y1 ? 8 : -8)}" fill="none" stroke="${INK}" stroke-width="2"/><text x="${x}" y="${y2 + (y2 < y1 ? -6 : 14)}" font-size="10.5" text-anchor="middle" fill="${INK}">${t}</text>`;
    o += wire(53, 130, 150) + wire(153, 130, 150) + wire(253, 130, 150) + wire(378, 130, 150) + cell(8, 82, 90, 48, 'Z80A', '3.5 MHz', '#cfc9b8') + cell(108, 82, 90, 48, 'ROM', '16K') + cell(208, 82, 90, 48, 'RAM', '64K') + cell(318, 82, 120, 48, 'IRIS', 'the picture', '#cfc9b8');
    o += wire(340, 58, 82) + cell(308, 22, 68, 36, 'her RAM', '16K') + out(412, 82, 34, 'TV, RGB');
    o += wire(48, 166, 188) + wire(138, 166, 188) + wire(228, 166, 188) + wire(318, 166, 188) + wire(408, 166, 188) + cell(8, 188, 80, 42, 'keyboard', '10 rows') + cell(98, 188, 80, 42, 'sound', '3 voices', '#cfc9b8') + cell(188, 188, 80, 42, 'cassette') + cell(278, 188, 80, 42, 'printer') + cell(368, 188, 80, 42, 'the slot', 'FD-1');
    o += out(118, 230, 256, 'hi-fi') + out(160, 230, 256, 'joysticks') + `<path d="M318 82V70H53V82" fill="none" stroke="${INK}" stroke-width="1.6" stroke-dasharray="5 4"/><text x="150" y="64" font-size="10.5" fill="${INK}">the bell, fifty times a second</text>`;
    PICS.block = ['The block diagram', svg(456, 278, o, 'Block diagram: the Z80, the memory, IRIS and the sockets on one bus')]; }
  const { ART } = require('./manual-two-listings.js'), FILL = { '.': '#fff', 1: INK, 2: '#4a5055', 6: '#5b6268', 7: '#cfc9b8', 8: '#7f888f', C: '#1c9fb5', E: '#fff', F: '#fff' };
  const squares = (art, c, note, h, light = '') => { const r = art.trim().split(/\s+/); let o = ''; r.forEach((l, y) => [...l].forEach((k, x) => { const pale = light.includes(k), dark = !pale && '1268'.includes(k); o += `<rect x="${x * c + 1}" y="${y * c + 1}" width="${c}" height="${c}" fill="${pale ? '#fff' : FILL[k]}" stroke="${INK}" stroke-width=".5"/>` + (k === '.' ? '' : `<rect x="${x * c + c * 0.24}" y="${y * c + c * 0.16}" width="${c * 0.6}" height="${c * 0.76}" fill="${dark ? INK : '#fff'}"/><text x="${x * c + c / 2 + 1}" y="${y * c + c * 0.76}" font-size="${c * 0.62}" text-anchor="middle" style="fill:${dark ? '#fff' : INK}">${k}</text>`); })); return o + note(r[0].length * c + 22) + (h || ''); };
  const list = (rows) => (x) => rows.map(([k, t], i) => `<text x="${x}" y="${24 + i * 21}" font-size="12" fill="${INK}"><tspan font-weight="700">${k}</tspan>  ${t}</text>`).join('');
  PICS.brick = ['A tile on squared paper', svg(456, 170, squares(ART.BRICK.replace(/A/g, '8'), 21, list([['2', 'dark red: the brick'], ['8', 'dark grey: the mortar'], ['', ''], ['', 'The first row reads 222 8 2222,'], ['', 'so it is &amp;22, &amp;28, &amp;22, &amp;22.']]), '', '8'), 'A brick on squared paper')];
  const q = 14, mid = `<path d="M${8 * q + 1} 0V${16 * q + 2}M0 ${8 * q + 1}H${16 * q + 2}" stroke="${INK}" stroke-width="2.6"/>`;
  PICS.lamplighter = ['The lamplighter on squared paper', svg(456, 228, squares(ART.MAN, q, list([['1', 'dark blue: cap and boots'], ['F', 'white: his face'], ['7', 'light grey: his coat'], ['8', 'dark grey: his trousers'], ['6', 'brown: the pole'], ['E', 'yellow: the flame']]), mid), 'The lamplighter on squared paper')];
  PICS.duck = ['A sprite on squared paper', svg(456, 228, squares(ART.DUCK, q, list([['C', 'green: his head'], ['1', 'dark blue: his eye'], ['E', 'yellow: his bill'], ['F', 'white: his collar'], ['6', 'brown: his breast'], ['7 8', 'grey: his back'], ['', ''], ['', 'Top left is tile 4, top right 5,'], ['', 'bottom left 6, bottom right 7.']]), mid), 'A duck on squared paper')]; }
// the exploded view: drawn from the real circuit boards
PICS.inside = ['Inside the Aurora: 1 case, 2 keys on their steel plate, 3 keyboard board, 4 main board, 5 memory, 6 BASIC, 7 Z80A, 8 IRIS, 9 sound chip, 10 power supply, 11 steel base', svg(900, 945, require('./manual-inside.js')({ poly, line, ball, keys, camera, W, D, RIDGE, zTop, KX, KY, shell: (P) => aurora(P, true, false) }), 'The Aurora, taken apart')];
const MM = { side: 71, recorder: 80, fd1: 90 };                      // how wide they are printed
for (const k of Object.keys(PICS)) if (k !== 'cover' && k !== 'cover2' && k !== 'letterhead') PICS[k][1] = press(PICS[k][1], k, MM[k] || 114);
module.exports = { PICS, ADDRESS, PHONE, NORTH, INK, PAPER };
if (require.main === module) {
  fs.mkdirSync(OUT, { recursive: true });
  for (const [k, [, s]] of Object.entries(PICS)) fs.writeFileSync(path.join(OUT, k + '.svg'), s);
  const page = `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Aurora manual: picture sheet</title><style>body{margin:0;background:${PAPER};color:${INK};font:16px/1.5 Futura,"Century Gothic","Avenir Next","Trebuchet MS",sans-serif}main{max-width:900px;margin:auto;padding:32px 20px}figure{margin:0 0 40px}img{width:100%;display:block}.s img{max-width:520px}figcaption{font-size:14px;margin-top:6px}h1{font-weight:300;letter-spacing:.3em}</style><main><h1>AURORA</h1>${Object.entries(PICS).map(([k, [t]]) => `<figure class="${['side', 'recorder', 'fd1', 'cover'].includes(k) ? 's' : ''}"><img src="pictures/${k}.svg" alt="${esc(t)}"><figcaption>${esc(t)}</figcaption></figure>`).join('\n')}</main></html>\n`;
  fs.writeFileSync(path.join(OUT, '..', 'pictures.html'), page); console.log(Object.keys(PICS).join(', '));
}
