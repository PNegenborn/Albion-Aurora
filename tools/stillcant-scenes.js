// The film of IT STILL CAN'T, by Custard of Roarrr!! Four shots, worked out ray
// by ray on a computer that is far too fast. Everything in them is our own.
// render(shot, t) gives 256 x 192 dots as RGB from 0 to 1; t runs from 0 to 1.
'use strict';
const W = 256, H = 192, { sin, cos, abs, min, max, sqrt, floor, PI, exp, hypot } = Math;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const hash = (a, b) => { const s = sin(a * 127.1 + b * 311.7) * 43758.5453; return s - floor(s); };
const box = (x, y, z, a, b, c) => { const dx = abs(x) - a, dy = abs(y) - b, dz = abs(z) - c; const ox = max(dx, 0), oy = max(dy, 0), oz = max(dz, 0); return sqrt(ox * ox + oy * oy + oz * oz) + min(max(dx, dy, dz), 0); };
const smin = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k); return mix(b, a, h) - k * h * (1 - h); };

// ---- 1: over the board, that is a town at night ----
const CELL = 4;
function chip(ix, iz) { const h = hash(ix, iz); if (ix === 0) return 0; return h < 0.25 ? 0 : h < 0.7 ? 1 : 2; }
const board = {
  pal: [0, 1, 2, 3, 17, 18, 34, 7, 36, 56, 57, 61, 31, 21, 42, 63], far: 60, steps: 70,
  camera(t) { const z = t * 46, x = sin(t * 9) * 1.7; return { p: [x, 3.1 + sin(t * 13) * 1.3 + 9 * (1 - ease(t * 5)), z], to: [sin(t * 9 + 0.5) * 2.2, 0.9 + 1.0 * sin(t * 7), z + 7], roll: cos(t * 9) * 0.22 }; },
  map(x, y, z) {
    let d = y; const ix = floor(x / CELL + 0.5), iz = floor(z / CELL + 0.5), px = x - ix * CELL, pz = z - iz * CELL, k = chip(ix, iz);
    const h = hash(iz, ix);
    if (k === 1) { const hh = 0.5 + 2.4 * h; d = min(d, box(px, y - hh, pz, 1.2, hh, 1.45) - 0.05); d = min(d, box(abs(px) - 1.35, y - 0.25, ((pz + 9) % 0.6) - 0.3, 0.12, 0.25, 0.1)); }
    else if (k === 2) { const hh = 1 + 3 * h; const r = hypot(px, pz) - 0.95; const dy = abs(y - hh) - hh; d = min(d, min(max(r, dy), 0) + hypot(max(r, 0), max(dy, 0)) - 0.05); }
    // never step into the next cell without looking
    const edge = min(CELL / 2 - abs(px), CELL / 2 - abs(pz)) + 0.12; return min(d, edge + 0.35);
  },
  sky(dx, dy, dz) { const g = clamp(1 - dy * 2.6); return [0.02 + 0.30 * g * g, 0.0, 0.16 + 0.42 * g]; },
  shade(p, n, d, t) {
    const [x, y, z] = p, ix = floor(x / CELL + 0.5), iz = floor(z / CELL + 0.5), px = x - ix * CELL, pz = z - iz * CELL, k = chip(ix, iz); let c;
    if (y < 0.03) { // tracks of copper, with something running over them
      const u = ((x * 1.0) % 1 + 1) % 1, v = ((z + hash(floor(x), 3) * 9) % 8 + 8) % 8, line = abs(u - 0.5) < 0.14 && hash(floor(x), floor(z / 16)) > 0.3;
      c = [0.0, 0.17, 0.13]; if (line) { const run = ((z - t * 200 * (hash(floor(x), 1) > 0.5 ? 1 : -1)) % 12 + 12) % 12; const g = run < 1.6 ? 1 : 0; c = g ? [1, 1, 0.45] : [0.55, 0.32, 0.0]; if (g) return c; }
    } else if (k === 2) { const s = 0.35 + 0.65 * clamp(n[0] * -0.6 + n[1] * 0.5 + 0.25); c = n[1] > 0.7 ? [0.75, 0.75, 0.85] : abs(y - 1.0) < 0.14 ? [0.95, 0.95, 1] : [0.05, 0.33, 0.95]; c = c.map((v) => v * s); }
    else if (abs(px) > 1.24 && y < 0.6) c = [0.8, 0.8, 0.7].map((v) => v * (0.35 + 0.65 * clamp(n[1])));
    else { // windows
      const s = 0.25 + 0.55 * clamp(n[1]) + 0.35 * clamp(-n[0]); c = [0.30 * s, 0.22 * s, 0.5 * s];
      if (abs(n[1]) < 0.3) { const a = abs(n[0]) > 0.5 ? pz : px, wx = floor(a * 1.7), wy = floor(y * 1.4), fx = a * 1.7 - wx, fy = y * 1.4 - wy; if (d < 17 && fx > 0.22 && fx < 0.8 && fy > 0.28 && fy < 0.78 && hash(wx + ix * 17, wy + iz * 31 + (n[0] > 0 ? 5 : 0)) > 0.45) c = hash(wx, wy + ix) > 0.8 ? [0.3, 0.95, 1] : [1, 0.72, 0.2]; }
      else if (n[1] > 0.7 && hypot(px + 0.8, pz + 1.05) < 0.2) c = [0.9, 0.9, 1];
    }
    const f = clamp(1 - exp(-d * d * 0.0026)); const s = this.sky(0, 0.05, 1); return c.map((v, i) => mix(v, s[i], f));
  },
};
// ---- 2: chrome that cannot choose a shape ----
let balls = [];
const chrome = {
  pal: [0, 1, 2, 6, 22, 43, 63, 62, 57, 37, 36, 33, 17, 18, 42, 21], far: 40, steps: 60,
  camera(t) { balls = []; const a = t * 7.5; for (let i = 0; i < 5; i++) balls.push([1.5 * sin(a * (0.7 + i * 0.13) + i * 2.1), 1.75 + 0.95 * sin(a * (0.9 + i * 0.11) + i * 1.3), 1.5 * cos(a * (0.6 + i * 0.17) + i * 4.2), 0.52 + 0.09 * i]); const g = t * 2.6 + 0.4; return { p: [sin(g) * 5.4, 2.5 + 0.8 * sin(t * 5), cos(g) * 5.4], to: [0, 1.65, 0], roll: 0.12 * sin(t * 6) }; },
  map(x, y, z) { let d = 9; for (const b of balls) d = smin(d, hypot(x - b[0], y - b[1], z - b[2]) - b[3], 0.75); return min(d, y); },
  sky(dx, dy) { if (dy > 0) { const g = clamp(dy * 1.5); return g < 0.10 ? [1, 0.67, 0.33] : g < 0.24 ? [0.67, 0.33, 0.33] : g < 0.45 ? [0.67, 0, 0.33] : g < 0.7 ? [0.33, 0, 0.33] : [0, 0, 0.33]; } return [0.2, 0, 0.3]; },
  floor(x, z, d) { const k = (floor(x * 0.8) + floor(z * 0.8)) & 1, f = clamp(1 - exp(-d * d * 0.02)); return f > 0.75 ? [0.33, 0, 0.67] : k ? (f > 0.4 ? [0.67, 0.67, 1] : [1, 1, 1]) : [0, 0, f > 0.4 ? 0.67 : 0.33]; },
  shade(p, n, d, t, r) {
    if (p[1] < 0.01) { let c = this.floor(p[0], p[2], d); let sh = 1; for (const b of balls) { const q = hypot(p[0] - b[0], p[2] - b[2]); sh = min(sh, 0.3 + 0.7 * clamp(q / (b[3] * 1.7))); } return c.map((v) => v * sh); }
    const k = 2 * (r[0] * n[0] + r[1] * n[1] + r[2] * n[2]), m = [r[0] - k * n[0], r[1] - k * n[1], r[2] - k * n[2]]; let c;
    if (m[1] < -0.02) { const q = -p[1] / m[1]; c = this.floor(p[0] + m[0] * q, p[2] + m[2] * q, q); } else c = this.sky(m[0], m[1], m[2]);
    const fr = (1 + (k / 2)) ** 3, hi = clamp(m[0] * -0.4 + m[1] * 0.7 + m[2] * 0.55) ** 24; return c.map((v, i) => clamp(v * [0.72, 0.82, 0.95][i] + fr * 0.25 + hi));
  },
};
// ---- 3: the spinning room, with nobody in it ----
const mill = {
  pal: [0, 16, 32, 36, 37, 53, 57, 62, 61, 20, 17, 5, 10, 21, 63, 33], far: 46, steps: 70,
  camera(t) { this.a = t * 30; const z = t * 26; return { p: [sin(t * 8) * 0.7, 2.0 + 0.5 * sin(t * 11), z], to: [sin(t * 8 + 0.7) * 1.1, 1.9, z + 6], roll: sin(t * 8) * 0.12 }; },
  map(x, y, z) {
    const iz = floor(z / 4 + 0.5), pz = z - iz * 4, ax = abs(x), s = x > 0 ? 1 : -1; let d = min(y, 4.6 - y);
    d = min(d, hypot(ax - 1.9, pz) - 0.17);                            // pillars
    const a = this.a * (iz & 1 ? 1 : -1) * s, qx = ax - 3.7, qy = y - 1.5, r = hypot(qx, qy);                 // drums of thread along both walls
    const qz = pz; const an = Math.atan2(qy, qx) + a; d = min(d, max(r - 1.12 - 0.12 * cos(an * 8), abs(qz) - 1.25) * 0.8);
    const wy = y - 3.7, wz = pz - 2 * Math.sign(pz || 1), wr = hypot(wy, wz); d = min(d, max(abs(wr - 0.55) - 0.09, abs(ax - 1.0) - 0.07), max(min(abs(wy * cos(a) + wz * sin(a)), abs(wz * cos(a) - wy * sin(a))) - 0.05, wr - 0.5, abs(ax - 1.0) - 0.05));   // wheels
    d = min(d, hypot(wy, wz) - 0.1); return min(d, 5.6 - ax);
  },
  sky() { return [1, 0.7, 0.3]; },
  shade(p, n, d, t) {
    const [x, y, z] = p, pz = z - floor(z / 4 + 0.5) * 4, ax = abs(x); let c;
    if (y < 0.02) { const pl = floor(x * 2.2); c = [0.42, 0.22, 0.08].map((v) => v * (pl & 1 ? 1.15 : 0.8)); if (abs(x * 2.2 - pl) < 0.07) c = [0.1, 0.03, 0.03]; const w = abs(((z - x * 0.4) % 4 + 4) % 4 - 2); if (w < 0.7) c = [0.95, 0.62, 0.25]; }
    else if (y > 4.55) c = [0.2, 0.09, 0.1]; else if (ax > 5.5) c = abs(pz) > 0.7 ? [0.35, 0.12, 0.08] : [1, 0.85, 0.5];
    else { const l = 0.28 + 0.72 * clamp(n[1] * 0.55 + n[0] * (x > 0 ? -0.6 : 0.6) - n[2] * 0.35); const m = y > 2.95 ? [0.95, 0.75, 0.25] : ax < 2.2 && abs(pz) < 0.4 ? [0.2, 0.55, 0.5] : [0.8, 0.33, 0.33]; c = m.map((v) => v * (m[0] === 0.8 ? 0.4 + 0.6 * l : l)); }
    const f = clamp(1 - exp(-d * d * 0.0024)); return c.map((v, i) => mix(v, [1, 0.72, 0.35][i], f));
  },
};
// ---- 4: the beast, whose name is on the disc ----
const beast = {
  pal: [0, 16, 32, 48, 36, 56, 57, 61, 63, 1, 17, 18, 35, 39, 46, 53], far: 30, steps: 80,
  camera(t) { this.t = t; const r = [0.30, 0.55, 0.80].map((a) => { const x = (t - a) * 8.4; return x < 0 || x > 1.7 ? 0 : ease(x * 6) * (1 - ease((x - 1.1) * 1.8)); }); this.o = max(...r); const k = this.o; this.sh = k; const n = k * 0.07; return { p: [sin(t * 5) * 1.6 * (1 - k * 0.6) + n * sin(t * 900), 0.55 + 0.3 * sin(t * 7) + n * cos(t * 1100), 6.4 - 2.4 * ease(t * 1.4) - 0.7 * k], to: [0, 0.1, 0], roll: 0.1 * sin(t * 6) + n * sin(t * 700) }; },
  map(x, y, z) {
    const o = this.o, ax = abs(x), open = 0.10 + 0.72 * o; this.m = 0;
    // fur: a ball with ripples
    const r = hypot(x, y * (1 - 0.12 * o), z); const f = 0.045 * sin(x * 13 + z * 5) * sin(y * 12 + this.t * 20) * sin(z * 11 - x * 4); let d = r - 1.5 - f;
    const mx = x / 1.02, my = (y + 0.45) / open, mouth = (hypot(mx, my) - 1) * min(open, 1) * 0.75; const cut = max(mouth, -(z - 0.3)); if (-cut > d) this.m = 1; d = max(d, -cut);
    if (z > 0) { let q = 9; for (let i = -3; i <= 3; i++) { const tx = i * 0.27, e = sqrt(max(0, 1 - (tx / 1.02) ** 2)) * open; const zt = sqrt(max(0.1, 2.0 - tx * tx - 0.2)); const uy = (y + 0.45) - e, ly = (y + 0.45) + e; const lu = 0.34 + 0.1 * (i & 1), wu = 0.13 * clamp(1 + uy / lu), wl = 0.13 * clamp(1 - ly / lu);
      if (e > 0.02) { q = min(q, max(hypot(x - tx, z - zt + 0.12) - wu, uy, -uy - lu) * 0.7, max(hypot(x - tx, z - zt + 0.12) - wl, -ly, ly - lu) * 0.7); } } if (q < d) { d = q; this.m = 2; } }
    for (let i = -1; i <= 1; i++) { const ex = x - i * 0.62, ey = y - (i ? 0.62 : 0.98), ez = z - (i ? 1.22 : 1.12), e = hypot(ex, ey, ez) - (i ? 0.27 : 0.36); if (e < d) { d = e; this.m = hypot(ex - i * 0.03, (ey + 0.02) * 0.6, ez - (i ? 0.27 : 0.36)) < 0.10 + 0.07 * o ? 4 : 3; } }   // three eyes
    if (y > 0.4) { const a = Math.atan2(y - 0.1, -z) , k = floor(a * 3.2) + 0.5, aa = k / 3.2, qy = y - 0.1, up = qy * sin(aa) - z * cos(aa), al = qy * cos(aa) + z * sin(aa), h = max(hypot(ax * 1.6, al) - 0.24 * clamp((2.25 - up) / 0.8), 1.2 - up, up - 2.2, z - 0.55) * 0.6; if (h < d) { d = h; this.m = 5; } }   // a crest of spikes
    const tg = hypot(x * 0.9, (y + 0.45 + open * 0.62) * 2.2, z - 0.95) - 0.55; if (o > 0.1 && tg * 0.45 < d) { d = tg * 0.45; this.m = 6; }
    return d * 0.85;
  },
  sky(dx, dy, dz) { const a = Math.atan2(dy + 0.02, dx), k = floor((a / PI) * 9 + this.t * 5) & 1, o = this.o, g = clamp(1 - hypot(dx, dy) * 1.1); return o > 0.5 ? (k ? [1, 0.67, 0] : [1, 0, 0]) : k ? [0.33, 0, 0.33] : [0, 0, 0.33]; },
  shade(p, n, d, t) {
    this.map(...p); const m = this.m, l = 0.25 + 0.75 * clamp(n[0] * -0.45 + n[1] * 0.6 + n[2] * 0.55), rim = clamp(1 - n[2]) ** 3 * 0.5;
    const c = m === 1 ? [0.45, 0, 0.12] : m === 2 ? [1, 1, 0.88] : m === 3 ? [0.85, 1, 0.5] : m === 4 ? [0, 0, 0] : m === 5 ? [1, 0.85, 0.2] : m === 6 ? [1, 0.35, 0.5] : (sin(p[1] * 9 + sin(p[0] * 5) * 0.8) > 0.55 ? [1, 0.6, 0.1] : [0.55, 0.2, 0.95]); const w = m === 1 ? 0.7 : l; return c.map((v, i) => clamp(v * w + (m === 0 ? rim * [1, 0.5, 1][i] : 0)));
  },
};
const SHOTS = [board, chrome, mill, beast];

function render(n, t) {
  const s = SHOTS[n], c = s.camera(t), out = new Float32Array(W * H * 3), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], norm = (a) => { const l = hypot(...a); return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const f = norm(sub(c.to, c.p)), r0 = norm(cross([0, 1, 0], f)), u0 = cross(f, r0), cr = cos(c.roll), sr = sin(c.roll), r = r0.map((v, i) => v * cr + u0[i] * sr), u = u0.map((v, i) => v * cr - r0[i] * sr);
  for (let y = 24; y < 168; y++) for (let x = 0; x < W; x++) {      // wide screen: 256 x 144
    const a = (x - 127.5) / 118, b = (95.5 - y) / 118; let dx = f[0] + r[0] * a + u[0] * b, dy = f[1] + r[1] * a + u[1] * b, dz = f[2] + r[2] * a + u[2] * b; const l = hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
    let d = 0.02, h = 1, i = 0; for (; i < s.steps && d < s.far; i++) { h = s.map(c.p[0] + dx * d, c.p[1] + dy * d, c.p[2] + dz * d); if (h < 0.002 * d + 0.0015) break; d += h; }
    let col; if (d >= s.far) col = s.sky(dx, dy, dz); else {
      const p = [c.p[0] + dx * d, c.p[1] + dy * d, c.p[2] + dz * d], e = 0.004, m0 = s.map(p[0], p[1], p[2]); let nx = s.map(p[0] + e, p[1], p[2]) - m0, ny = s.map(p[0], p[1] + e, p[2]) - m0, nz = s.map(p[0], p[1], p[2] + e) - m0; const q = hypot(nx, ny, nz) || 1;
      col = s.shade(p, [nx / q, ny / q, nz / q], d, t, [dx, dy, dz]);
    }
    const o = (y * W + x) * 3; out[o] = clamp(col[0]); out[o + 1] = clamp(col[1]); out[o + 2] = clamp(col[2]);
  }
  return out;
}
// The best sixteen of the 64 colours for some pictures; black is always there
function palette(pics) {
  const cnt = new Map(); for (const p of pics) for (let i = 0; i < p.length; i += 15) { const k = [0, 1, 2].reduce((a, j) => a << 4 | Math.round(p[i + j] * 15), 0); cnt.set(k, (cnt.get(k) || 0) + 1); }
  const pts = [...cnt].map(([k, n]) => [(k >> 8) / 15, (k >> 4 & 15) / 15, (k & 15) / 15, n]); const rgb = (c) => [(c >> 4 & 3) / 3, (c >> 2 & 3) / 3, (c & 3) / 3], dist = (p, q) => 0.3 * (p[0] - q[0]) ** 2 + 0.55 * (p[1] - q[1]) ** 2 + 0.15 * (p[2] - q[2]) ** 2;
  const best = pts.map((p) => dist(p, [0, 0, 0])), use = [0];
  while (use.length < 16) { let bc = -1, bs = -1; for (let c = 1; c < 64; c++) if (!use.includes(c)) { const q = rgb(c); let s = 0; pts.forEach((p, i) => { const d = dist(p, q); if (d < best[i]) s += (best[i] - d) * sqrt(p[3]); }); if (s > bs) { bs = s; bc = c; } } use.push(bc); const q = rgb(bc); pts.forEach((p, i) => { best[i] = min(best[i], dist(p, q)); }); }
  return use;
}
// Two steps, like a chessboard: that pattern stays itself in a mirror, and IRIS mirrors tiles
function inks(p, pal, strength = 0) {   // to colour numbers, with an ordered pattern
  const q = pal.map((c) => [(c >> 4 & 3) / 3, (c >> 2 & 3) / 3, (c & 3) / 3]), out = new Uint8Array(W * H), memo = new Map();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 3, b = (x + y & 1) - 0.5; const r = p[o] + b * strength, g = p[o + 1] + b * strength, l = p[o + 2] + b * strength; const key = Math.round(r * 40 + 10) << 14 | Math.round(g * 40 + 10) << 7 | Math.round(l * 40 + 10); let v = memo.get(key); if (v === undefined) { let bd = 9; for (let i = 0; i < 16; i++) { const d = 0.3 * (r - q[i][0]) ** 2 + 0.55 * (g - q[i][1]) ** 2 + 0.15 * (l - q[i][2]) ** 2; if (d < bd) { bd = d; v = i; } } memo.set(key, v); } out[y * W + x] = v; }
  return out;
}
const TEXT = [
  [[0, 0.24, 168, 3, "IT STILL CAN'T"], [0.27, 0.44, 172, 1, 'A FILM BY ROARRR!!, 2024'], [0.47, 0.69, 172, 1, 'THIS IS A FLOPPY DISC OF 1985'], [0.72, 0.97, 172, 1, 'THERE IS NO BUFFER. WATCH.']],
  [[0.08, 0.46, 172, 1, 'EVERY BYTE GOES FROM THE DISC'], [0.52, 0.94, 172, 1, 'STRAIGHT TO THE GLASS']],
  [[0.08, 0.46, 172, 1, 'ONE BYTE EVERY 112 T-STATES'], [0.52, 0.94, 172, 1, 'THE MUSIC LIES IN BETWEEN']],
  [[0.03, 0.27, 172, 1, 'WET LETTUCE, CUSTARD, KETTLE'], [0.30, 0.50, 168, 3, 'ROARRR!!'], [0.55, 0.75, 168, 3, 'ROARRR!!'], [0.80, 0.99, 168, 3, 'ROARRR!!']]];
function write(img, n, t, pal, TEXTS = TEXT) {
  const { glyph } = require('./spaceattack.js');
  const white = pal.indexOf(63);
  for (const [a, b, y0, k, s] of TEXTS[n]) { if (t < a || t > b) continue; const wx = k > 1 ? 2 : 1, wy = k > 1 ? 3 : 2, x0 = 128 - (s.length * 8 * wx >> 1) & ~7, on = (x, y) => { const c = floor(x / (8 * wx)), r = floor(y / wy); return x >= 0 && c < s.length && r >= 0 && r < 8 && glyph(s[c])[r] >> (7 - floor(x / wx) % 8) & 1; };
    for (let y = -2; y < 8 * wy + 2; y++) for (let x = -2; x < s.length * 8 * wx + 2; x++) { const X = x0 + x, Y = y0 + y; if (X < 0 || X > 255 || Y < 0 || Y > 191) continue; if (on(x, y)) img[Y * W + X] = white; else if (k === 1 || on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1) || on(x - 2, y - 2) || on(x - 1, y - 1)) img[Y * W + X] = 0; } }
  return img;
}
module.exports = { write, SHOTS, render, palette, inks, W, H };
