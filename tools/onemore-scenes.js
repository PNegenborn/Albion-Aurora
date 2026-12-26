// The film of ONE MORE GO, by Custard of Roarrr!! (Christmas 2024). A gold coin
// rolls out of an arcade and through eight games that never were. They are nods
// to kinds of games; every shape, creature and level in them is our own.
// render(shot, t) gives 256 x 192 dots as RGB from 0 to 1; t runs from 0 to 1.
'use strict';
const W = 256, H = 192, { sin, cos, abs, min, max, sqrt, floor, PI, exp, hypot, atan2 } = Math, S = require('./stillcant-scenes.js');
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, mod = (a, b) => ((a % b) + b) % b;
const hash = (a, b) => { const s = sin(a * 127.1 + b * 311.7) * 43758.5453; return s - floor(s); };
const box = (x, y, z, a, b, c) => { const dx = abs(x) - a, dy = abs(y) - b, dz = abs(z) - c, ox = max(dx, 0), oy = max(dy, 0), oz = max(dz, 0); return sqrt(ox * ox + oy * oy + oz * oz) + min(max(dx, dy, dz), 0); };
const tube = (r, h, a, b) => min(max(r - a, abs(h) - b), 0) + hypot(max(r - a, 0), max(abs(h) - b, 0));
const c3 = (h) => [(h >> 4 & 3) / 3, (h >> 2 & 3) / 3, (h & 3) / 3], hex = (r, g, b) => [r / 3, g / 3, b / 3];
const GOLD = hex(3, 2, 0), LIGHT = hex(3, 3, 1), BROWN = hex(2, 1, 0), WHITE = hex(3, 3, 3), BLACK = [0, 0, 0];
const HUES = [[hex(3, 0, 1), hex(1, 0, 1)], [hex(0, 2, 3), hex(0, 1, 2)], [hex(3, 2, 0), hex(2, 1, 0)], [hex(1, 3, 0), hex(0, 1, 1)], [hex(2, 0, 3), hex(1, 0, 2)]];
// the coin: at c, radius r, its axis turned by a round the upright
const coin = (x, y, z, c, r, a) => { x -= c[0]; y -= c[1]; z -= c[2]; const h = x * cos(a) + z * sin(a); return tube(sqrt(max(0, x * x + y * y + z * z - h * h)), h, r, r * 0.13) - 0.02; };
const gold = (p, n, c, r, a) => { const q = hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) / r, f = abs(n[0] * cos(a) + n[2] * sin(a)); return f < 0.6 ? BROWN : q > 0.8 ? LIGHT : q > 0.68 ? BROWN : q < 0.3 ? LIGHT : GOLD; };
const two = (hue, lit) => HUES[hue][lit > 0.42 ? 0 : 1], light = (n) => clamp(0.35 + 0.5 * n[1] - 0.45 * n[0] - 0.3 * n[2]);

// ---- 1: the arcade, out of hours ----
const hall = {
  far: 40, steps: 60,
  camera(t) { this.t = t; const z = t * 20; this.c = [sin(t * 9) * 0.5, 1.0 + 0.25 * abs(sin(t * 25)), z + 4.2 - 1.2 * ease(t * 4 - 3)]; this.a = t * 16; return { p: [sin(t * 5) * 0.7, 1.7 + 0.5 * sin(t * 6), z], to: [0.3 * sin(t * 9), 1.25, z + 5], roll: 0.14 * sin(t * 7) }; },
  map(x, y, z) { const pz = mod(z + 2, 4) - 2, ax = abs(x); let d = min(y, 4.2 - y, 4.4 - ax); this.m = 0;
    const lean = ax - 3.35 + 0.25 * clamp((y - 0.9) * 2) * (y < 1.95 ? 1 : 0); let q = max(box(lean, y - 1.25, pz, 0.62, 1.25, 1.15), -box(ax - 2.55, y - 1.5, pz, 0.24, 0.42, 0.85)); if (q < d) { d = q; this.m = 1; }
    q = coin(x, y, z, this.c, 0.5, this.a); if (q < d) { d = q; this.m = 2; } return d; },
  sky: () => hex(0, 0, 1),
  shade(p, n, d) { const [x, y, z] = p; this.map(x, y, z); if (this.m === 2) return gold(p, n, this.c, 0.5, this.a); const i = floor((z + 2) / 4), pz = mod(z + 2, 4) - 2, k = floor(hash(i, x > 0 ? 3 : 8) * 5);
    if (this.m === 1) { if (abs(pz) < 0.83 && y > 1.09 && y < 1.91 && abs(x) < 3.2) { const w = floor(this.t * 5 + i), u = pz * (w & 1 ? 1 : -1) - 0.2, v = y - 1.5; return hypot(u, v) < 0.2 ? LIGHT : abs(v + 0.28) < 0.09 ? HUES[(k + 2) % 5][0] : hex(0, 0, 1); }
      if (y > 2.02 && abs(pz) < 0.95) return LIGHT; return HUES[k][abs(n[2]) > 0.5 ? 1 : 0]; }
    if (y < 0.02) { const u = floor(x * 0.62 + 0.5), v = floor(z * 0.5); return abs(x) > 2.45 ? HUES[k][1] : (u + v) & 1 ? hex(0, 0, 2) : hex(1, 0, 1); }
    if (y > 4.1) return abs(abs(x) - 1.6) < 0.22 ? HUES[floor(mod(z * 0.4 - this.t * 30, 5))][0] : hex(0, 0, 1); return y > 3.3 && y < 3.6 ? HUES[1][0] : hex(1, 0, 1); },
};
// ---- 2: round the corner: a maze of hedges with lamps on, and bells after you ----
const maze = {
  far: 46, steps: 70,
  camera(t) { this.t = t; const z = t * 26; this.w = (q) => 1.6 * sin(q * 0.32); this.c = [this.w(z + 6), 0.62, z + 6]; this.b = [1.5, 1.1].map((d, i) => [this.w(z + 6 - d) + (i ? 1.15 : -1.15), 0.95 + 0.22 * abs(sin(t * 40 + i)), z + 6 - d + 0.6 * sin(t * 17 + i * 2)]); return { p: [this.w(z) * 0.7, 3.6 + 0.8 * sin(t * 6), z], to: [this.w(z + 6), 0.4, z + 6.5], roll: -0.2 * cos(z * 0.32) }; },
  map(x, y, z) { let d = y; this.m = 0; const u = x - this.w(z), au = abs(u), px = mod(au - 2.2, 3.4) - 1.7, iz = floor(z / 5), pz = mod(z, 5) - 2.5; let q = au < 2 ? 2.0 - au + 0.05 : box(px, y - 0.6, pz, 1.25, 0.6, hash(iz, floor((au - 2.2) / 3.4) + (u > 0 ? 9 : 0)) > 0.4 ? 1.8 : 2.52) - 0.08; q = max(q, au < 2 ? 0.1 : -9) * 0.85; if (q < d) { d = q; this.m = 1; }
    const lz = mod(z, 1.3) - 0.65; q = hypot(u, y - 0.45, lz) - (z > this.c[2] ? 0.17 : -1); if (q < d) { d = q; this.m = 2; }
    q = coin(x, y, z, this.c, 0.6, 1.1 + 0.4 * sin(this.t * 15)); if (q < d) { d = q; this.m = 3; }
    this.b.forEach((b, i) => { const by = y - b[1], r = hypot(x - b[0], z - b[2]); let e = max(r - 0.32 - 0.34 * clamp(0.35 - by) ** 1.5, abs(by) - 0.55) * 0.75; e = min(e, hypot(r, by - 0.6) - 0.15, hypot(r, by + 0.6) - 0.18); if (e < d) { d = e; this.m = 4 + i; } }); return d; },
  sky: (dx, dy) => dy > 0.12 ? hex(0, 0, 1) : hex(1, 0, 2),
  shade(p, n, d) { const [x, y, z] = p; this.map(x, y, z); if (this.m === 3) return gold(p, n, this.c, 0.6, 1.1 + 0.4 * sin(this.t * 15)); if (this.m === 2) return WHITE; if (this.m > 3) { const b = this.b[this.m - 4], by = y - b[1]; return by < -0.52 || by > 0.5 ? LIGHT : hypot(abs(x - b[0]) - 0.17, by - 0.12) < 0.1 ? WHITE : abs(by + 0.22) < 0.09 ? WHITE : two(this.m === 4 ? 0 : 1, light(n)); }
    if (this.m === 1) return n[1] > 0.6 ? (d < 11 && hash(floor(x * 1.6), floor(z * 1.6)) > 0.88 ? hex(3, 0, 1) : hex(1, 3, 0)) : y > 0.9 ? hex(0, 2, 0) : abs(n[0]) > 0.6 ? hex(0, 1, 1) : hex(0, 2, 0); const u = abs(x - this.w(z)); return u < 2.0 ? (floor(z / 1.3) + floor(u / 0.67)) & 1 ? hex(1, 0, 2) : hex(0, 0, 2) : hex(0, 0, 1); },
};
// ---- 3: mind your head: a yard that fills up with parcels ----
const yard = {
  far: 40, steps: 80,
  camera(t) { this.t = t; const a = t * 3.2 + 0.4; this.f = [0, 1, 2, 3, 4].map((i) => { const k = t * 5 + i * 0.41, n = floor(k), q = k - n; return [floor(hash(n, i) * 4) - 1.5, 8.5 - q * 7.2, floor(hash(n, i + 9) * 4) - 1.5, i, q * 1.5 * (i & 1 ? 1 : -1)]; }); this.c = [2.9 * sin(-a * 1.7), 1.0 + 0.7 * abs(sin(t * 22)), 2.9 * cos(-a * 1.7)]; this.a = t * 24; return { p: [7.4 * sin(a), 4.6 + 1.4 * sin(t * 5), 7.4 * cos(a)], to: [0, 1.9 + 0.5 * t, 0], roll: 0.1 * sin(t * 8) }; },
  high(i, j) { return i < -2 || i > 1 || j < -2 || j > 1 ? 0 : floor(0.4 + this.t * 3.2 + hash(i, j) * 1.9); },
  map(x, y, z) { let d = y; this.m = 0; const i = clamp(floor(x), -2, 1), j = clamp(floor(z), -2, 1); let q = 9; for (let a = max(-2, i - 1); a <= min(1, i + 1); a++) for (let b = max(-2, j - 1); b <= min(1, j + 1); b++) { const h = this.high(a, b); if (h) q = min(q, box(x - a - 0.5, y - h / 2, z - b - 0.5, 0.45, h / 2 - 0.02, 0.45) - 0.03); } if (q < d) { d = q; this.m = 1; }
    for (const f of this.f) { const X = x - f[0], y1 = y - f[1], Z = z - f[2], c = cos(f[4]), s = sin(f[4]), x1 = X * c - Z * s, z1 = X * s + Z * c; q = min(box(x1, y1, z1, 1.4, 0.42, 0.42), box(x1, y1, z1, 0.42, 1.0, 0.42), box(x1, y1, z1, 0.42, 0.42, 1.0)) - 0.05; if (q < d) { d = q; this.m = 2 + f[3]; } }
    q = coin(x, y, z, this.c, 0.55, this.a); if (q < d) { d = q; this.m = 9; } return d; },
  sky: (dx, dy, dz) => { const k = floor((atan2(dx, dz) + PI) * 12 / PI / 1 + dy * 5) & 1; return k ? hex(0, 1, 2) : hex(0, 1, 3).map((v) => v); },
  shade(p, n, d) { const [x, y, z] = p; this.map(x, y, z); if (this.m === 9) return gold(p, n, this.c, 0.55, this.a); if (this.m === 1) { const a = floor(x), b = floor(z), k = floor(hash(a + floor(y - 0.01) * 5, b) * 5), up = n[1] > 0.6, u = up ? mod(x, 1) : abs(n[0]) > 0.5 ? mod(z, 1) : mod(x, 1), v = up ? mod(z, 1) : mod(y, 1); return abs(u - 0.5) < 0.09 || abs(v - 0.5) < 0.09 ? (up ? WHITE : LIGHT) : HUES[k][up || n[0] * 0.8 + n[2] * 0.5 > 0.3 ? 0 : 1]; }
    if (this.m > 1) return HUES[this.m - 2][n[1] > 0.5 || n[0] > 0.4 ? 0 : 1]; const q = max(abs(x), abs(z)); return q < 2.15 ? WHITE : q > 13 ? hex(1, 0, 2) : (floor(q * 1.2 - this.t * 12) & 1) ? hex(2, 0, 3) : hex(1, 0, 2); },
};
// ---- 4: the kettles are coming ----
const sky4 = {
  far: 60, steps: 70,
  camera(t) { this.t = t; const z = -9 + 17 * ease(t * 1.25) ; this.s = 0.9 * sin(floor(t * 12) * 0.9); this.c = [2.6 * sin(t * 10), -2.6, z + 5.5]; return { p: [2.4 * sin(t * 6), -1.6 + 2.6 * t, z], to: [1.2 * sin(t * 6 + 0.8), 0.6 + t, z + 7], roll: 0.35 * sin(t * 7) }; },
  map(x, y, z) { let d = 60; this.m = 0; const g = 3.9, ix = clamp(Math.round((x - this.s) / g), -2, 2), iy = clamp(Math.round((y - 1) / 2.7), 0, 1), iz = clamp(Math.round(z / 6), 0, 2), X = x - this.s - ix * g, Y = y - 1 - iy * 2.7 - 0.2 * sin(this.t * 40 + ix), Z = z - iz * 6; this.k = mod(ix + iy * 2 + iz, 5); const legs = sin(this.t * 30 + ix) * 0.16;
    let q = hypot(X, Y * 1.12, Z) - 0.85; q = min(q, max(hypot(X, Z) - 0.42, abs(Y - 0.78) - 0.09), hypot(X, Y - 1.0, Z) - 0.16); let m = 1; const sp = hypot(X - 0.85 - (Y - 0.1) * 0.5, Z) - 0.17; let e = max(sp, abs(Y - 0.2) - 0.42) * 0.85; q = min(q, e); e = hypot(hypot(X + 0.95, Y - 0.05) - 0.42, Z) - 0.1; q = min(q, e); for (const s of [-1, 1]) q = min(q, hypot(X - s * 0.42 - legs * s, max(0, abs(Y + 0.95) - 0.2), Z) - 0.12); q *= 0.9; if (q < d) { d = q; this.m = 1; this.l = [X, Y, Z]; }
    q = coin(x, y, z, this.c, 0.6, this.t * 20); if (q < d) { d = q; this.m = 2; } const by = mod(y - this.t * 60, 3.4) - 1.7; q = y > this.c[1] + 0.5 ? hypot(x - this.c[0], max(0, abs(by) - 0.6), z - this.c[2]) - 0.09 : 9; if (q < d) { d = q; this.m = 3; } return min(d, 3); },
  sky(dx, dy, dz) { const u = floor(atan2(dx, dz) * 22), v = floor(dy * 24); if (dy < -0.28) return hex(3, 0, 1); if (dy < -0.2) return hex(2, 0, 2); if (dy < -0.1) return hex(1, 0, 2); return hash(u, v) > 0.97 && hypot(mod(atan2(dx, dz) * 22, 1) - 0.5, mod(dy * 24, 1) - 0.5) < 0.22 ? WHITE : hex(0, 0, 1); },
  shade(p, n) { this.map(...p); if (this.m === 2) return gold(p, n, this.c, 0.6, this.t * 20); if (this.m === 3) return LIGHT; const [X, Y, Z] = this.l; if (Z < 0 && hypot(abs(X) - 0.28, Y - 0.12) < 0.17) return hypot(abs(X) - 0.28, Y - 0.08) < 0.08 ? BLACK : WHITE; if (Z < 0 && abs(Y + 0.32) < 0.07 && abs(X) < 0.3) return BLACK; return clamp(n[0] * -0.4 + n[1] * 0.7 - n[2] * 0.5) > 0.9 ? WHITE : two(this.k, light(n) + 0.1); },
};
// ---- 5: tenpence at the wheel ----
const road = {
  far: 90, steps: 90,
  camera(t) { this.t = t; const z = t * 95; this.z = z; this.w = (q) => 3.4 * sin(q * 0.045) + 1.6 * sin(q * 0.11); this.g = (q) => 1.1 * sin(q * 0.07); this.c = [this.w(z + 6) + 1.1 * sin(t * 14), this.g(z + 6) + 0.72, z + 6]; return { p: [this.w(z) * 0.9, this.g(z) + 1.9, z], to: [this.w(z + 9), this.g(z + 9) + 0.9, z + 9], roll: -0.28 * cos(z * 0.06) }; },
  map(x, y, z) { const u = x - this.w(z), h = y - this.g(z); let d = h * 0.8; this.m = 0; const pz = mod(z, 9) - 4.5, iz = floor(z / 9), au = abs(u) - 5.6; let q = hypot(au, pz); let e = min(max(q - 0.2, h - 1.4), max(q - 1.35 * clamp((4.2 - h) / 3), 1.1 - h, h - 4.2) * 0.75); if (e * 0.85 < d) { d = e * 0.85; this.m = 1; this.i = iz; }
    for (let i = 0; i < 3; i++) { const bz = this.z + 16 + i * 17 - mod(this.t * 60, 17), X = u - (i & 1 ? 1.6 : -1.6); if (abs(z - bz) > 5) continue; e = box(X, h - 1.15, z - bz, 0.85, 0.85, 1.5) - 0.08; e = min(e, tube(hypot(h - 0.35, abs(z - bz) - 0.95), abs(X) - 0.8, 0.35, 0.15)) * 0.8; if (e < d) { d = e; this.m = 2 + i; this.q = [X, h, z - bz]; } }
    e = coin(x, y, z, this.c, 0.7, 0.25 * sin(this.t * 14)) * 0.9; if (e < d) { d = e; this.m = 9; } return min(d, 2.4); },
  sky(dx, dy, dz) { const s = hypot(dx / dz, dy / dz - 0.2); if (dz > 0 && s < 0.34) return dy / dz < 0.24 && mod(dy / dz * 22, 1) < 0.35 ? hex(3, 0, 1) : dy / dz > 0.3 ? LIGHT : GOLD; return dy < 0.1 ? hex(3, 1, 1) : dy < 0.2 ? hex(3, 0, 1) : dy < 0.33 ? hex(2, 0, 2) : dy < 0.48 ? hex(1, 0, 2) : hex(0, 0, 1); },
  shade(p, n) { const [x, y, z] = p; this.map(x, y, z); const u = abs(x - this.w(z)); if (this.m === 9) return gold(p, n, this.c, 0.7, 0); if (this.m === 1) return y - this.g(z) < 1.15 ? BROWN : n[0] < 0 ? hex(1, 3, 0) : hex(0, 1, 1); if (this.m > 1) { const [X, h, Z] = this.q, k = this.m - 2; return h < 0.62 ? BLACK : h > 1.2 && h < 1.7 && abs(n[1]) < 0.4 ? hex(0, 3, 3) : n[2] < -0.5 && abs(abs(X) - 0.6) < 0.16 && h < 0.98 ? hex(3, 0, 1) : HUES[[1, 0, 4][k]][n[1] > 0.5 || n[2] < -0.5 ? 0 : 1]; }
    const b = floor(z / 3) & 1; return u < 0.12 ? (b ? WHITE : hex(1, 1, 1)) : u < 3 ? hex(1, 1, 1) : u < 3.5 ? (b ? WHITE : hex(3, 0, 1)) : b ? hex(1, 3, 0) : hex(0, 2, 0); },
};
// ---- 6: mind the step: a round tower that turns ----
const tower = {
  far: 40, steps: 90,
  camera(t) { this.t = t; this.y = 1 + t * 11; const n = (this.y * 14) / 11.2, k = floor(n), q = n - k, a = (n + 0) * 2 * PI / 14; this.h = 0.8; const yy = (k + min(1, q * 1.6)) * 0.8 + 0.75 + 1.1 * sin(PI * q); this.c = [3.45 * sin(a), yy, 3.45 * cos(a)]; this.a = a; const v = a - 0.35 + 0.35 * sin(t * 7); return { p: [8.8 * sin(v), yy + 1.8 + 1.6 * sin(t * 6), 8.8 * cos(v)], to: [0.9 * sin(v), yy - 0.2, 0.9 * cos(v)], roll: 0.14 * sin(t * 9) }; },
  map(x, y, z) { const r = hypot(x, z), a = mod(atan2(x, z), 2 * PI), s = 2 * PI / 14; let d = r - 2.7; this.m = 0; const w = d; let q = 9; const i0 = floor(a / s); for (let i = i0 - 1; i <= i0 + 1; i++) { const turn = 14 * 0.8, base = i * 0.8, k = Math.round((y - base) / turn), Y = y - base - k * turn, b = (i + 0.5) * s, X = x * cos(b) - z * sin(b), Z = x * sin(b) + z * cos(b); const e = box(X, Y, Z - 3.45, 0.62, 0.16, 0.75) - 0.04; if (e < q) { q = e; this.i = mod(i, 14); } } q *= 0.8; if (q < d) { d = q; this.m = 1; }
    q = coin(x, y, z, this.c, 0.55, this.a + this.t * 20); if (q < d) { d = q; this.m = 2; } const bx = mod(y, 5.6) - 2.8, ba = this.t * -6 + floor(y / 5.6) * 2.1; q = hypot(x - 4.9 * sin(ba), bx, z - 4.9 * cos(ba)) - 0.5; if (q < d) { d = q; this.m = 3; } return min(d, max(0.4, 2.2 - abs(bx))); },
  sky(dx, dy, dz) { const a = atan2(dx, dz); const c = sin(a * 7) * 0.05 + sin(a * 17) * 0.025, v = mod(dy + c, 0.42); return v < 0.1 ? WHITE : v < 0.15 ? hex(1, 3, 3) : dy > 0.05 ? hex(0, 1, 3) : hex(0, 2, 3); },
  shade(p, n) { const [x, y, z] = p; this.map(x, y, z); if (this.m === 2) return gold(p, n, this.c, 0.55, this.a + this.t * 20); if (this.m === 3) return floor(atan2(p[0], p[2]) * 14) & 1 ? WHITE : hex(3, 0, 1); if (this.m === 1) return n[1] > 0.5 ? LIGHT : HUES[this.i % 5][0]; const a = mod(atan2(x, z) + 6.283, 6.2832), v = floor(y / 1.6), u = a * 14 / 6.2832 + (v & 1) * 0.5, dr = mod(a * 7 / 6.2832 + floor(y / 3.2) * 0.4, 1), wy = mod(y, 3.2); if (abs(dr - 0.5) < 0.16 && wy > 0.8 && wy < 2.2 - 6 * (dr - 0.5) ** 2) return hash(floor(a * 7 / 6.2832), floor(y / 3.2)) > 0.5 ? LIGHT : hex(0, 0, 1); return hash(floor(u), v) > 0.5 ? hex(2, 0, 2) : hex(3, 1, 2); },
};
// ---- 7: no lines were harmed: a tunnel of light ----
const tunnel = {
  far: 60, steps: 70,
  camera(t) { this.t = t; const z = t * 62; this.o = (q) => [1.7 * sin(q * 0.13), 1.3 * cos(q * 0.17)]; const a = this.o(z), b = this.o(z + 7); this.c = [...this.o(z + 6), z + 6]; return { p: [a[0], a[1], z], to: [b[0], b[1], z + 7], roll: t * 5 }; },
  map(x, y, z) { const o = this.o(z), X = x - o[0], Y = y - o[1], a = z * 0.09, u = abs(X * cos(a) + Y * sin(a)), v = abs(Y * cos(a) - X * sin(a)); this.m = 0; let d = (3 - max(u, v, (u + v) * 0.74)) * 0.8; const pz = mod(z, 6) - 3; let q = max(abs(max(u, v, (u + v) * 0.74) - 2.75) - 0.22, abs(pz) - 0.28) * 0.8; if (q < d) { d = q; this.m = 1; } const s = z * 0.5 + this.t * 20, bz = mod(z, 12) - 6; q = hypot(X - 1.7 * cos(floor(z / 12) * 2.4 + this.t * 8), Y - 1.7 * sin(floor(z / 12) * 2.4 + this.t * 8), bz); q = max(q - 0.62, -(q - 0.0)) * 0.8; if (q < d) { d = q; this.m = 3; } q = coin(x, y, z, this.c, 0.55, this.t * 25); if (q < d) { d = q; this.m = 2; } return d; },
  sky: () => WHITE,
  shade(p, n, d) { const [x, y, z] = p; this.map(x, y, z); if (this.m === 2) return gold(p, n, this.c, 0.55, this.t * 25); if (this.m === 3) return n[2] < -0.75 ? WHITE : floor(atan2(n[1], n[0]) * 3) & 1 ? hex(3, 0, 1) : hex(1, 3, 0); if (d > 50) return WHITE; const o = this.o(z), a = atan2(y - o[1], x - o[0]) - z * 0.09, i = floor(z / 6); if (this.m === 1) return HUES[mod(i + floor(this.t * 20), 5)][0]; const k = mod(floor((a / (2 * PI)) * 6), 5), e = mod(a / (2 * PI) * 6, 1); return e < 0.09 || e > 0.91 ? hex(0, 3, 3) : HUES[k][1]; },
};
// ---- 8: tilt! ----
const BUMP = [[-1.7, 0], [1.6, 1.4], [0, 3.6], [-2.1, 5.2], [2.0, 6.0], [-0.2, 8.0]];
const pin = {
  far: 40, steps: 80,
  camera(t) { this.t = t; const k = t * 11, n = floor(k), q = k - n, at = (i) => { const b = BUMP[mod(i * 4 + floor(i / 3), 6)]; return [b[0] + (hash(i, 2) - 0.5) * 1.6, b[1] - 1.15]; }, a = at(n), b = at(n + 1); this.hit = mod((n) * 4 + floor(n / 3), 6); this.q = q; this.c = [mix(a[0], b[0], q), 0.42 + 0.5 * sin(PI * q), mix(a[1], b[1], q)]; return { p: [2.6 * sin(t * 6), 4.4 - 1.5 * sin(t * 5), -4.8 + 3 * t], to: [this.c[0] * 0.4, 0.3, 2.6 + this.c[2] * 0.25], roll: 0.18 * sin(t * 13) }; },
  map(x, y, z) { let d = y; this.m = 0; let q = box(abs(x) - 4.1, y - 0.4, z - 3, 0.25, 0.4, 9); q = min(q, box(x, y - 0.4, z - 11, 4.3, 0.4, 0.3)); if (q < d) { d = q; this.m = 1; } BUMP.forEach((b, i) => { const r = hypot(x - b[0], z - b[1]), j = i === this.hit ? 0.25 * exp(-this.q * 5) : 0; let e = min(tube(r, y - 0.4, 0.5, 0.4), tube(r, y - 0.95, 0.85 + j, 0.14) - 0.04); if (e < d) { d = e; this.m = 2 + i; } });
    const f = this.t * 11; for (const s of [-1, 1]) { const X = x * s - 1.9, Z = z + 2.6, a = 0.5 - 0.9 * exp(-mod(f + (s > 0 ? 0.5 : 0), 1) * 4), u = -X * cos(a) + Z * sin(a), v = Z * cos(a) + X * sin(a), e = hypot(max(0, abs(u - 0.6) - 0.6), v, max(0, abs(y - 0.35) - 0.12)) - 0.2; if (e < d) { d = e; this.m = 10; } } q = coin(x, y, z, this.c, 0.42, this.t * 30); if (q < d) { d = q; this.m = 11; } return d; },
  sky: (dx, dy) => dy > 0.25 ? hex(0, 0, 1) : hex(1, 0, 2),
  shade(p, n) { const [x, y, z] = p; this.map(x, y, z); if (this.m === 11) return gold(p, n, this.c, 0.42, this.t * 30); if (this.m === 10) return n[1] > 0.6 ? WHITE : hex(3, 0, 1); if (this.m === 1) return n[1] > 0.6 ? (mod(z * 0.7 - this.t * 16, 2) < 1 ? LIGHT : hex(3, 0, 1)) : BROWN; if (this.m > 1) { const i = this.m - 2, b = BUMP[i], r = hypot(x - b[0], z - b[1]); return i === this.hit && this.q < 0.45 ? (r < 0.5 ? LIGHT : WHITE) : y < 0.78 ? WHITE : r > 0.62 ? HUES[i % 5][0] : r > 0.36 ? WHITE : HUES[i % 5][0]; }
    const r = hypot(x, z - 3.6), a = atan2(x, z - 3.6), k = floor(a / PI * 10 + this.t * 6); if (abs(x) > 4 || z > 11 || z < -7) return hex(1, 0, 2); if (abs(x) > 3.2) return mod(z + x * x * 0 + this.t * 20, 1.6) < 0.8 ? hex(0, 3, 3) : hex(0, 1, 2); return r < 1.5 ? hex(0, 0, 1) : r < 3.1 ? (k & 1 ? hex(2, 0, 3) : hex(1, 0, 2)) : (floor(r * 1.3 - this.t * 14) & 1) ? hex(0, 1, 2) : hex(0, 0, 2); },
};
// ---- 9: insert coin: the beast of the crew, and it is hungry ----
const old = S.SHOTS[3], beast = {
  far: 30, steps: 80, pal: [0, 16, 32, 48, 46, 1, 57, 61, 17, 18, 35, 39, 53, 36, 56, 63],
  camera(t) { const c = old.camera(0.1 + t * 0.56); this.t = t; this.sky = old.sky.bind(old); const k = clamp((t - 0.05) / 0.34), q = 1 - (1 - k) ** 1.5; this.c = [mix(-3, 0, q), mix(-1.6, -0.45, q) + 2.2 * sin(PI * q), mix(4.2, 0.9, q)]; this.on = t < 0.40; return c; },
  map(x, y, z) { const d = old.map(x, y, z); this.m = 0; if (this.on) { const q = coin(x, y, z, this.c, 0.42, this.t * 40); if (q < d) { this.m = 1; return q; } } return d; },
  shade(p, n, d, t) { this.map(...p); return this.m ? gold(p, n, this.c, 0.42, this.t * 40) : old.shade(p, n, d, t); },
};
const SHOTS = [hall, maze, yard, sky4, road, tower, tunnel, pin, beast];

function render(n, t) {
  const s = SHOTS[n], c = s.camera(t), out = new Float32Array(W * H * 3), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], norm = (a) => { const l = hypot(...a); return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const f = norm(sub(c.to, c.p)), r0 = norm(cross([0, 1, 0], f)), u0 = cross(f, r0), cr = cos(c.roll), sr = sin(c.roll), r = r0.map((v, i) => v * cr + u0[i] * sr), u = u0.map((v, i) => v * cr - r0[i] * sr);
  for (let y = 24; y < 168; y++) for (let x = 0; x < W; x++) {
    const a = (x - 127.5) / 118, b = (95.5 - y) / 118; let dx = f[0] + r[0] * a + u[0] * b, dy = f[1] + r[1] * a + u[1] * b, dz = f[2] + r[2] * a + u[2] * b; const l = sqrt(dx * dx + dy * dy + dz * dz); dx /= l; dy /= l; dz /= l;
    let d = 0.02, h = 1, i = 0; for (; i < s.steps && d < s.far; i++) { h = s.map(c.p[0] + dx * d, c.p[1] + dy * d, c.p[2] + dz * d); if (h < 0.002 * d + 0.0015) break; d += h; }
    let col; if (d >= s.far) col = s.sky(dx, dy, dz); else {
      const p = [c.p[0] + dx * d, c.p[1] + dy * d, c.p[2] + dz * d], e = 0.004, m0 = s.map(p[0], p[1], p[2]), nx = s.map(p[0] + e, p[1], p[2]) - m0, ny = s.map(p[0], p[1] + e, p[2]) - m0, nz = s.map(p[0], p[1], p[2] + e) - m0, q = hypot(nx, ny, nz) || 1;
      col = s.shade(p, [nx / q, ny / q, nz / q], d, t, [dx, dy, dz]); }
    const o = (y * W + x) * 3; out[o] = clamp(col[0]); out[o + 1] = clamp(col[1]); out[o + 2] = clamp(col[2]);
  }
  return out;
}
// Sixteen colours for a shot. Black is 0; 13, 14 and 15 are the brown, gold and white of the coins that dance
function palette(pics) { const p = S.palette(pics).filter((c) => c && ![36, 56, 63].includes(c)); while (p.length < 12) p.push(0); return [0, ...p.slice(0, 12), 36, 56, 63]; }
const TEXT = [
  [[0.02, 0.62, 168, 3, 'ONE MORE GO'], [0.66, 0.98, 172, 1, 'ROARRR!!  CHRISTMAS 2024']], [[0.06, 0.94, 172, 1, 'ROUND THE CORNER']], [[0.06, 0.94, 172, 1, 'MIND YOUR HEAD']], [[0.06, 0.94, 172, 1, 'THE KETTLES ARE COMING']], [[0.06, 0.94, 172, 1, 'TENPENCE AT THE WHEEL']],
  [[0.06, 0.94, 172, 1, 'MIND THE STEP']], [[0.06, 0.94, 172, 1, 'NO LINES WERE HARMED']], [[0.06, 0.94, 172, 1, 'T I L T !']], [[0.02, 0.32, 172, 1, 'INSERT COIN'], [0.36, 0.60, 168, 3, 'ROARRR!!'], [0.64, 1, 168, 3, 'ONE MORE GO?']]];
const BARS = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18.4];
// ---- for the player: the coins that dance over the film, and the colours of the three rounds ----
const COIN = [6.6, 4.4, 1.6].map((w) => { const o = []; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const X = x - 7.5, Y = y - 7.5, q = hypot(X / w, Y / 6.9), i = hypot((X) / max(0.1, w - 2.4), Y / 4.5); o.push(q > 1.06 ? 0 : q > 0.86 ? (X + Y > 0 ? 13 : 15) : w > 2 && i < 1 && i > 0.6 ? 13 : 14); } return o; });
const coins = () => { const b = []; for (const c of COIN) for (const [ty, tx] of [[0, 0], [0, 8], [8, 0], [8, 8]]) for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x += 2) b.push(c[(ty + y) * 16 + tx + x] << 4 | c[(ty + y) * 16 + tx + x + 1]); return b; };
const KEEP = [0, 36, 56, 63, 61], turned = (k) => [...Array(64).keys()].map((c) => { if (!k || KEEP.includes(c)) return c; const v = [c >> 4 & 3, c >> 2 & 3, c & 3]; return v[k] << 4 | v[(1 + k) % 3] << 2 | v[(2 + k) % 3]; });
const source = () => { const db = (a) => { let s = ''; for (let i = 0; i < a.length; i += 16) s += '        db ' + a.slice(i, i + 16).join(',') + '\n'; return s; }; return 'COINS:\n' + db(coins()) + 'HOP:\n' + db([...Array(20).keys()].map((i) => Math.round(7 - 7 * sin(PI * i / 20)))) + 'SWAY:\n' + db([...Array(32).keys()].map((i) => Math.round(26 + 26 * sin(i * PI / 16)))) + 'INKS:\n' + [0, 1, 2].map((k) => db(turned(k))).join(''); };
module.exports = { source, turned, coins, write: (img, n, t, pal) => S.write(img, n, t, pal, TEXT), SHOTS, render, palette, inks: S.inks, W, H, BARS };
