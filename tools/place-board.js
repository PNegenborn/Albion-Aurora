// Where every part of the main board sits, by simulated annealing: short tracks, nothing overlaps, and nothing
// taller than the case allows. Writes hardware/kicad/placement.json; tools/make-board.py makes the board from it.
// Usage: node tools/place-board.js geometry.json [seed] [million moves]     (make-board.py makes the geometry)
// Millimetres in the case: x from the MAINS side (left, seen from the back), y from the front edge. Seen from above, the back is at the bottom.
'use strict';
const fs = require('fs'), path = require('path'), HW = path.join(__dirname, '..', 'hardware', 'kicad');
const { parts: all } = require(path.join(HW, 'parts.js')), parts = all.filter((p) => p.ref[0] !== '#');
const geo = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), seed = +(process.argv[3] || 1), MOVES = +(process.argv[4] || 30) * 1e6;
let rs = seed * 7919 + 1; const rnd = () => { rs = (rs + 0x6D2B79F5) | 0; let t = Math.imul(rs ^ (rs >>> 15), 1 | rs); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---- the board: an L, because the mains part sits in the corner at the left of the back ----
const FRONT = 46, BACK = 194.5, LEFT = 3.5, RIGHT = 472.5, BAY = { x: 128, y: 141 }, SLOT = { x0: 349.3, x1: 438.3, y: 185.61 };
const outline = [[LEFT, FRONT], [RIGHT, FRONT], [RIGHT, BACK], [SLOT.x1, BACK], [SLOT.x1, SLOT.y], [426.633, SLOT.y], null, [361.033, SLOT.y], [SLOT.x0, SLOT.y], [SLOT.x0, BACK], [BAY.x, BACK], [BAY.x, BAY.y], [LEFT, BAY.y], [LEFT, FRONT]];
const X = (px) => (px - 30) * 476 / 840;          // the drawing of the back in manual-art.js
const fixed = { J14: [X(272), 187.8, 0], J13: [X(326), 192.8, 0], J16: [X(382), 192.8, 0], J19: [X(446), 192.8, 0], J4: [X(550), 183.6, 0], J11: [X(725), 194.5, 0], J5: [14.04, 78.46, 270], J6: [14.04, 116.46, 270] };
// the FPGA board lies on 5 mm standoffs, plugs to the back: only flat parts under it. Its power socket is the highest thing and just
// clears the keyboard board. Its cables may be 10 cm at most, so no plug is more than 70 mm from its other end
const fp0 = [+(process.env.FPGA_X || 215), 107], FP = { x0: fp0[0] - 1, x1: fp0[0] + 66.5, y0: 106, y1: 175 }, CABLE = 70;
const plug = { J7: [50, 54.7], J8: [18.2, 54.7], J9: [50, 63.6], J10: [18.2, 63.6] }; for (const k in plug) plug[k] = [fp0[0] + plug[k][0], fp0[1] + plug[k][1]];
const holes = [[8, 50.5], [122, 50.5], [238, 50.5], [354, 50.5], [468, 50.5], [30, 136.5], [122, 136.5], [184, 125], [350, 125], [468, 125], [133.5, 168], [333.5, 190], [468, 190],
  ...[[3.15, 64.15], [3.15, 20.15], [42.15, 64.15], [42.15, 20.15]].map(([a, b]) => [fp0[0] + 65.25 - a, fp0[1] + 67.25 - b])];
// (since chapter 19 the main board stands on 3 mm, not 5, which gives 0.7 more than this sum, and the power socket comes off)
// room above the board: the case slopes 0.17 a millimetre and the keyboard board hangs 12.6 mm under it, up to y = 139
const room = (y) => (y < 139 ? 0.17 * y - 0.7 : 30) - 0.8;
const height = (p) => { const f = p.footprint; return /DIP-\d+_/.test(f) ? 9 : /CP_Radial/.test(f) ? 16 : /C_Disc/.test(f) ? 7 : /IDC-Header/.test(f) ? 15 : /1.27mm/.test(f) ? 11 : /JST/.test(f) ? 16 : /PinHeader_1x/.test(f) ? 14 : /Relay/.test(f) ? 11.5 : /Crystal/.test(f) ? 13.5 : /Piher/.test(f) ? 13 : /TO-92/.test(f) ? 7 : /L_Axial|Oscillator/.test(f) ? 6 : 3; };
const inside = (x0, y0, x1, y1) => x0 >= LEFT + 1 && x1 <= RIGHT - 1 && y0 >= FRONT + 1 && (y1 <= BAY.y - 1 || (x0 >= BAY.x + 1 && y1 <= BACK - 1 && !(x1 > SLOT.x0 - 1 && x0 < SLOT.x1 + 1 && y1 > SLOT.y - 5)));

// ---- the things to place. A chip brings its capacitor, above pin 1 to 16, close to its +5 V pin ----
const PLANE = new Set(['GND', '+5V']), byRef = Object.fromEntries(parts.map((p) => [p.ref, p]));
const chips = parts.filter((p) => /^U/.test(p.ref)), clocked = all.filter((q) => /^U|^X/.test(q.ref)), caps = all.filter((q) => /^C\d/.test(q.ref)).slice(-clocked.length);
const capOf = Object.fromEntries(clocked.map((c, i) => [c.ref, caps[i].ref])), riding = new Set(chips.map((c) => capOf[c.ref]));
const ROWS = [64.5, 95.25, 126, 156.75];
const turn = (x, y, r) => (r === 0 ? [x, y] : r === 90 ? [y, -x] : r === 180 ? [-x, -y] : [-y, x]);
const nets = {}, netId = (n) => (nets[n] ??= { id: Object.keys(nets).length, name: n, pins: [] });
const items = parts.filter((p) => !riding.has(p.ref)).map((p) => {
  const g = geo[p.footprint], chip = /^U/.test(p.ref), pins = [];
  for (const k in p.pins) { const n = p.pins[k]; if (n === '-' || PLANE.has(n)) continue; for (const [no, x, y] of g.pads) if (no === k) { pins.push([netId(n).id, x, y]); break; } }
  let [a, b, c, d] = g.box; const m = chip ? [2.2, 0.4] : /^J|^K|^X|^Y/.test(p.ref) ? [1, 1] : [0.45, 0.35];
  if (chip) b = -4.7;
  a -= m[0]; c += m[0]; b -= m[1]; d += m[1];
  const it = { ref: p.ref, chip, h: height(p), pins, box: [0, 90, 180, 270].map((r) => { const q = [turn(a, b, r), turn(c, d, r)]; return [Math.min(q[0][0], q[1][0]), Math.min(q[0][1], q[1][1]), Math.max(q[0][0], q[1][0]), Math.max(q[0][1], q[1][1])]; }) };
  if (chip) { const cp = byRef[capOf[p.ref]]; for (const k of [1, 2]) if (!PLANE.has(cp.pins[k])) it.pins.push([netId(cp.pins[k]).id, k === 1 ? g.right : g.right - 5, -3.2]); }
  it.at = it.pins.length ? [0, 90, 180, 270].map((r) => it.pins.map(([, x, y]) => turn(x, y, r))) : [[], [], [], []];
  if (fixed[p.ref]) { it.fixed = true; [it.x, it.y, it.r] = fixed[p.ref]; }
  return it;
});
const obstacles = holes.map(([x, y]) => ({ fixed: true, ref: 'hole', h: 6, pins: [], at: [[], [], [], []], x, y, r: 0, box: [[-3.8, -3.8, 3.8, 3.8]] }));
items.push(...obstacles);
items.forEach((it, i) => { it.i = i; it.nets = [...new Set(it.pins.map((q) => q[0]))]; });
const N = Object.values(nets); for (const n of N) { n.pins = []; n.w = /^\/?(RAS|CAS|RASD|CASD|RASH|MUXS|DWE|WR|D80|CASEN)$|CLK|OSC14|^CK/.test(n.name) ? 2.5 : /^(MA\d|VA\d|VD\d|[RGB](MIX|ENC|DIV|OUT)|CH|Y\d|YIN|YOUT|XIN|XOUT|XTRIM|MIX|EAR|SB)/.test(n.name) ? 1.6 : 1; if (/^V5A|^\+12V|^\+3V3|^V5S|^V12S/.test(n.name)) n.w = 0.5; }
for (const it of items) it.pins.forEach(([n], k) => N[n].pins.push([it, k]));
// wishes: things on a cable near where the cable goes, and quiet things away from the bus
const pull = { J2: [30, 128, 1.5], J17: [45, 128, 1.5], J12: [118, 125, 2.5], J15: [140, 160, 1.5], J18: [90, 120, 0.5], J3: [236, 108, 0.6], C64: null };
const hpwl = (n) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [it, k] of n.pins) { const q = it.at[it.r / 90][k], x = it.x + q[0], y = it.y + q[1]; if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } return n.pins.length ? (c - a + d - b) * n.w : 0; };
// overlap by a coarse grid of 16 mm
const B = 16, GW = 32, GH = 14, grid = Array.from({ length: GW * GH }, () => new Set());
const cells = (it) => { const b = it.box[it.r / 90] || it.box[0], o = []; for (let i = Math.max(0, (it.x + b[0]) / B | 0); i <= Math.min(GW - 1, (it.x + b[2]) / B | 0); i++) for (let j = Math.max(0, (it.y + b[1]) / B | 0); j <= Math.min(GH - 1, (it.y + b[3]) / B | 0); j++) o.push(j * GW + i); return o; };
const add = (it) => { it.cells = cells(it); for (const c of it.cells) grid[c].add(it); }, del = (it) => { for (const c of it.cells) grid[c].delete(it); };
let stamp = 0, soft = false; const area = (it) => (it.box[0][2] - it.box[0][0]) * (it.box[0][3] - it.box[0][1]);
const clash = (it) => { const b = it.box[it.r / 90] || it.box[0], x0 = it.x + b[0], y0 = it.y + b[1], x1 = it.x + b[2], y1 = it.y + b[3]; let s = 0; stamp++;
  for (const c of cells(it)) for (const o of grid[c]) { if (o === it || o.stamp === stamp) continue; o.stamp = stamp; const q = o.box[o.r / 90] || o.box[0], w = Math.min(x1, o.x + q[2]) - Math.max(x0, o.x + q[0]), h = Math.min(y1, o.y + q[3]) - Math.max(y0, o.y + q[1]); if (w > 0.01 && h > 0.01) s += (4 + w * h) * (soft && !o.fixed && area(o) < area(it) * 0.6 ? 0.12 : 1); }
  if (!it.fixed) { if (!inside(x0, y0, x1, y1)) s += 400; { const r = room(it.chip ? it.y - 1.6 : y0); if (it.h > r) s += 60 + 8 * (it.h - r); } if (it.h > 4 && x1 > FP.x0 && x0 < FP.x1 && y1 > FP.y0 && y0 < FP.y1) s += 300; }
  if (plug[it.ref]) { const d = cable(it); if (d > CABLE - 1) s += 20 + d - CABLE; }
  return s; };
const middle = (it) => { const b = it.box[it.r / 90]; return [it.x + (b[0] + b[2]) / 2, it.y + (b[1] + b[3]) / 2]; };
const cable = (it) => { const [x, y] = middle(it), q = plug[it.ref]; return Math.hypot(x - q[0], y - q[1]); };
const wish = (it) => { if (plug[it.ref]) { const d = cable(it); return d > CABLE - 5 ? 5 * (d - CABLE + 5) : 0; } const w = pull[it.ref]; return w ? w[2] * (Math.abs(it.x - w[0]) + Math.abs(it.y - w[1])) : 0; };
const free = items.filter((it) => !it.fixed), G = 1.27, snap = (v) => Math.round(v / G) * G;
for (const it of free) { it.r = 0; it.x = snap(20 + rnd() * 430); it.y = it.chip ? ROWS[rnd() * 4 | 0] : snap(70 + rnd() * 100); }
items.forEach(add);
const cost = (n) => n.cost = hpwl(n); N.forEach(cost);
function anneal(MOVES, T0, T1, lamOf, reachOf) { for (let m = 0; m < MOVES; m++) {
  const f = m / MOVES, T = T0 * Math.pow(T1 / T0, f), lam = lamOf(f), reach = reachOf(f), it = free[rnd() * free.length | 0], old = [it.x, it.y, it.r], q = rnd();
  let ot = null, oo;
  if (q < 0.12) { ot = free[rnd() * free.length | 0]; if (ot === it || ot.chip !== it.chip) continue; }
  const set = ot ? [...new Set([...it.nets, ...ot.nets])] : it.nets;
  let before = lam * (clash(it) + (ot ? clash(ot) : 0)) + wish(it) + (ot ? wish(ot) : 0); for (const n of set) before += N[n].cost;
  del(it);
  if (ot) { del(ot); oo = [ot.x, ot.y, ot.r]; [it.x, it.y] = [oo[0], oo[1]]; [ot.x, ot.y] = [old[0], old[1]]; add(ot); }
  else if (q < 0.25 && !it.chip) it.r = (it.r + 90 * (1 + (rnd() * 3 | 0))) % 360;
  else if (q < 0.33 && it.nets.length) { const n = N[it.nets[rnd() * it.nets.length | 0]], [o, k] = n.pins[rnd() * n.pins.length | 0], c = o.at[o.r / 90][k]; it.x = snap(o.x + c[0] + (rnd() - 0.5) * 24); it.y = it.chip ? ROWS[rnd() * 4 | 0] : snap(o.y + c[1] + (rnd() - 0.5) * 24); }
  else { it.x = snap(it.x + (rnd() - 0.5) * 2 * reach); it.y = it.chip ? (rnd() < 0.3 ? ROWS[rnd() * 4 | 0] : it.y) : snap(it.y + (rnd() - 0.5) * 2 * Math.min(reach, 60)); }
  add(it);
  let after = lam * (clash(it) + (ot ? clash(ot) : 0)) + wish(it) + (ot ? wish(ot) : 0); const was = set.map((n) => N[n].cost); for (const n of set) after += cost(N[n]);
  if (after <= before || rnd() < Math.exp((before - after) / T)) continue;
  del(it); [it.x, it.y, it.r] = old; if (ot) { del(ot); [ot.x, ot.y, ot.r] = oo; add(ot); } add(it);
  set.forEach((n, i) => { N[n].cost = was[i]; });
} }
anneal(MOVES * 0.45, 90, 0.4, (f) => 0.6 + 30 * f * f, (f) => 6 + 200 * Math.pow(1 - f, 2.2));
// what still overlaps gets the best place of all, and pushes others away if it must
let LAM = 12; const total = (it) => { let s = LAM * clash(it) + wish(it); for (const n of it.nets) s += hpwl(N[n]); return s; };
for (let round = 0; round < 80; round++) { LAM = 8 + 3 * round;
  const todo = free.filter((it) => clash(it) > 0); if (!todo.length) break;
  todo.sort((a, b) => area(b) - area(a) + (rnd() - 0.5) * 60);
  for (const it of todo) {
    if (clash(it) <= 0) continue; del(it); soft = true; let b = [Infinity];
    // small parts can always go elsewhere, so a big one does not mind them much
    for (const r of it.chip ? [0] : [0, 90, 180, 270]) for (let x = 6; x < 470; x += it.chip ? G : 2 * G) for (const y of it.chip ? ROWS : Array.from({ length: 58 }, (_, i) => 47 + i * 2 * G)) { it.x = snap(x); it.y = it.chip ? y : snap(y); it.r = r; const c = total(it) * (1 + rnd() * 0.02 * (round % 5)); if (c < b[0]) b = [c, it.x, it.y, r]; }
    [, it.x, it.y, it.r] = b; add(it); soft = false;
  }
}
// everything fits now; make it shorter again without letting go of that
N.forEach(cost); anneal(MOVES * 0.55, 14, 0.3, () => 60, (f) => 4 + 40 * (1 - f));
const bad = items.filter((it) => !it.fixed && (clash(it) > 0 || (plug[it.ref] && cable(it) > CABLE))), len = N.reduce((s, n) => s + hpwl({ ...n, w: 1 }), 0);
console.log(`seed ${seed}: ${items.length - holes.length} parts, ${(len / 1000).toFixed(1)} m of track at least, ${bad.length} do not fit: ${bad.slice(0, 20).map((b) => b.ref).join(' ')}; FPGA at x ${fp0[0]}, cables ${items.filter((i) => plug[i.ref]).map((i) => cable(i).toFixed(0)).join(' ')} mm`);
const out = {}; const r2 = (v) => +v.toFixed(3);
for (const it of items) if (it.ref !== 'hole') { out[it.ref] = [r2(it.x), r2(it.y), it.r]; if (it.chip) out[capOf[it.ref]] = [r2(it.x + geo[byRef[it.ref].footprint].right), r2(it.y - 3.2), 180]; }
fs.writeFileSync(process.argv[5] || path.join(HW, 'placement.json'), JSON.stringify({ outline, holes, parts: out }).replace(/("[A-Z]+\d+":)/g, '\n$1') + '\n');
