// Builds IT STILL CAN'T (2024) by Roarrr!!: works out the film, packs it so that
// every byte passes the head of the FD-1 at the right moment, and makes the disc.
//
// The bargain: about 2 KB for a picture that has 24 KB of dots. A picture is a
// map of 768 tiles, and IRIS keeps 412 tiles. For each picture the most useful
// new tiles are sent, and the map picks the best of what is there, mirrored too.
//
// Run: node tools/stillcant.js [--quick]    (about a minute; it uses six workers)
'use strict';
const fs = require('fs'), path = require('path'), { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
// FILM=onemore makes the reel of One More Go. Its music lies in memory, and it goes round three times
const FILM = process.env.FILM || 'stillcant', OWN = FILM !== 'stillcant';
const Z = require(`./${FILM}-scenes.js`), M = require(`./${FILM}-music.js`);
const DIR = path.join(__dirname, '..', 'tapes', FILM);
const REV = 700000, BYTE = 112, FRAME = 69888, CYL0 = 2, CYLS = 78, PER = 4, OPEN = 14;      // sectors for a picture, and for the first of a shot
const angle = (s) => (146 + (s - 1) * 658 + 60) * BYTE;

// ---- when is every sector under the head? ----
function timeline() {
  const at = []; let t = angle(1), first = 1;
  for (let c = 0; c < CYLS; c++) {
    for (let side = 0; side < 2; side++) for (let i = 0; i < 9; i++) { const s = (first - 1 + i) % 9 + 1, a = angle(s); let x = Math.floor(t / REV) * REV + a; if (x < t) x += REV; at.push({ cyl: c + CYL0, side, sector: s, t: x }); t = x + 512 * BYTE + 9000; }
    t += 21000 + 53500; first = first % 9 + 1;
  }
  const t0 = at[0].t; for (const a of at) a.t -= t0; return at;
}
const TIME = timeline(), LENGTH = TIME.at(-1).t + 73696;
// the shots begin with a bar
const BARS = Z.BARS || [0, 5, 9, 13, 17], COUNT = BARS.length - 1, turn = (b) => TIME.findIndex((x, i) => i + Math.floor(i / 18) >= b * M.BAR), START = BARS.map((b) => OWN ? TIME[turn(b)].t : b * M.BAR * FRAME);
const SCALE = (LENGTH - (OWN ? 6 : 14) * FRAME) / START[COUNT]; if (SCALE < 1) throw new Error('the film does not fit: ' + SCALE);
const shotOf = (n) => { if (OWN) return [turn(BARS[n]), turn(BARS[n + 1])]; const a = START[n], b = START[n + 1]; let i = TIME.findIndex((x) => x.t + 60000 >= a), j = TIME.findIndex((x) => x.t + 60000 >= b); return [n ? i : 0, j < 0 ? TIME.length : j]; };
const ROARS = [0.30, 0.55, 0.80].map((a) => { const p = START[3] / FRAME + a * (START[4] - START[3]) / FRAME; return [Math.round(p), Math.round(p + 80)]; });

// ---- one shot: pictures to words for the video RAM ----
const SLOTS = [...Array(384).keys()].slice(16).concat([...Array(16).keys()].map((i) => 432 + i), OWN ? [] : [...Array(12).keys()].map((i) => 496 + i));       // One More Go keeps its coins there
const MAPS = [0x3000, 0x3800];
function pack(n) {
  const [a, b] = shotOf(n), pics = []; for (let s = a; s < b;) { const len = pics.length > 1 ? PER : pics.length ? PER + 2 : OPEN; /* the second fills the other map */ if (s + len > b) break; pics.push([s, len]); s += len; }
  const when = pics.map(([s, l]) => (TIME[s + l - 1].t + 60000 - START[n]) / (START[n + 1] - START[n]));
  const pal = Z.SHOTS[n].pal || Z.palette([0.08, 0.2, 0.32, 0.45, 0.58, 0.7, 0.83, 0.95].map((t) => Z.render(n, t))), rgb = pal.map((c) => [(c >> 4 & 3) / 3 * 0.55, (c >> 2 & 3) / 3 * 0.74, (c & 3) / 3 * 0.39]);
  const F = 60, features = (px, out, o) => { // means of 2 x 2 dots, and of the four quarters, for the eye sees those first
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const p = y * 16 + x * 2, A = rgb[px[p]], B = rgb[px[p + 1]], C = rgb[px[p + 8]], D = rgb[px[p + 9]]; for (let k = 0; k < 3; k++) out[o + (y * 4 + x) * 3 + k] = (A[k] + B[k] + C[k] + D[k]) / 4; }
    for (let q = 0; q < 4; q++) for (let k = 0; k < 3; k++) { const y = (q >> 1) * 2, x = (q & 1) * 2; out[o + 48 + q * 3 + k] = (out[o + (y * 4 + x) * 3 + k] + out[o + (y * 4 + x + 1) * 3 + k] + out[o + (y * 4 + x + 4) * 3 + k] + out[o + (y * 4 + x + 5) * 3 + k]) * 0.5; } };
  const turn = (px, m) => { const o = new Uint8Array(64); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) o[y * 8 + x] = px[(m & 2 ? 7 - y : y) * 8 + (m & 1 ? 7 - x : x)]; return o; };
  const dist = (A, a0, B, b0, lim) => { let s = 0; for (let k = 48; k < F; k++) { const d = A[a0 + k] - B[b0 + k]; s += d * d; } if (s >= lim) return s; for (let k = 0; k < 48; k += 6) { for (let j = 0; j < 6; j++) { const d = A[a0 + k + j] - B[b0 + k + j]; s += d * d; } if (s >= lim) return s; } return s; };
  const kept = path.join(require('os').tmpdir(), `${FILM}-${n}-${require('crypto').createHash('md5').update(fs.readFileSync(path.join(__dirname, `${FILM}-scenes.js`), 'utf8').split(OWN ? '// Sixteen colours' : '// The best sixteen')[0] + when.join()).digest('hex')}.rgb`), have = fs.existsSync(kept) ? fs.readFileSync(kept) : null, fresh = [];
  const picture = (p) => { const N = 256 * 192 * 3, o = new Float32Array(N); if (have) { for (let i = 0; i < N; i++) o[i] = have[p * N + i] / 255; return o; } const r = Z.render(n, Math.min(1, when[p])), b = Buffer.alloc(N); for (let i = 0; i < N; i++) o[i] = (b[i] = Math.round(r[i] * 255)) / 255; fresh.push(b); return o; };
  const T = 512, vf = new Float32Array(T * 4 * F), used = new Int32Array(T).fill(-99), tiles = Array.from({ length: T }, () => null), blank = new Uint8Array(64); const setTile = (t, px) => { tiles[t] = px; for (let m = 0; m < 4; m++) features(turn(px, m), vf, (t * 4 + m) * F); };
  setTile(0, blank); const maps = [new Uint16Array(768), new Uint16Array(768)], out = []; if (OWN) for (const m of maps) m.fill(0xffff, 672); /* what the last shot wrote there must go */ let hidden = 1, total = 0; const errs = [], ends = [];
  const heavy = (i) => i >= 672 ? 8 : 1, fault = (i, o, lim) => dist(feat, i * F, vf, o, lim / heavy(i)) * heavy(i);        // the words below the picture must be right
  const feat = new Float32Array(768 * F), px = Array(768);
  pics.forEach(([s, len], p) => {
    const img = Z.write(Z.inks(picture(p), pal), n, when[p], pal); for (let i = 0; i < 768; i++) { const q = new Uint8Array(64), y0 = (i >> 5) * 8, x0 = (i & 31) * 8; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) q[y * 8 + x] = img[(y0 + y) * 256 + x0 + x]; px[i] = q; features(q, feat, i * F); }
    const target = maps[hidden], shown = maps[hidden ^ 1], busy = new Set([0]); if (p) for (let i = 0; i < 768; i++) { busy.add(target[i] & 511); busy.add(shown[i] & 511); }
    const free = SLOTS.filter((t) => !busy.has(t)).sort((x, y) => used[x] - used[y]);
    const best = new Float32Array(768).fill(1e9), pick = new Uint16Array(768), old = new Float32Array(768); const key = (t, m) => t | m << 9;
    if (!p) for (let c = 1; c < 16; c++) setTile(c, new Uint8Array(64).fill(c));       // sixteen tiles of one colour, for the whole shot
    const live = SLOTS.concat([...Array(16).keys()]).filter((t) => tiles[t]), drop = new Set();
    // the same tile with only its two most useful colours
    const twoOf = (q) => { const c = new Int32Array(16); for (const v of q) c[v]++; const o = [...c.keys()].sort((x, y) => c[y] - c[x]).filter((v) => c[v]); if (o.length < 3) return { px: q, a: o[0], b: o[1] ?? o[0], exact: true }; const d = (x, y) => (rgb[x][0] - rgb[y][0]) ** 2 + (rgb[x][1] - rgb[y][1]) ** 2 + (rgb[x][2] - rgb[y][2]) ** 2; let be = 1e9, bx, by; for (let i = 0; i < Math.min(5, o.length); i++) for (let j = i + 1; j < Math.min(6, o.length); j++) { let e = 0; for (const v of o) e += c[v] * Math.min(d(v, o[i]), d(v, o[j])); if (e < be) { be = e; bx = o[i]; by = o[j]; } } return { px: Uint8Array.from(q, (v) => d(v, bx) <= d(v, by) ? bx : by), a: bx, b: by }; };
    // a slot that will get a new tile can not be chosen: the oldest go first
    const maxNew = Math.min(free.length, len === OPEN ? 200 : 84), victims = free.slice(0, maxNew), dead = new Set(victims);
    for (let i = 0; i < 768; i++) { old[i] = p > 1 || !hidden ? fault(i, ((target[i] & 511) * 4 + (target[i] >> 9)) * F, 1e9) : 1e9; if (p < 1) old[i] = fault(i, 0, 1e9); if (target[i] === 0xffff) old[i] = 1e9; best[i] = old[i]; pick[i] = target[i]; }
    for (const t of live) if (!dead.has(t)) for (let m = 0; m < 4; m++) { const o = (t * 4 + m) * F; for (let i = 0; i < 768; i++) { const d = fault(i, o, best[i]); if (d < best[i]) { best[i] = d; pick[i] = key(t, m); } } }
    // new tiles, the most needed first. Every so many: what would the picture look like with only these?
    const plan = []; let choice = null, n2 = p ? 0 : 15, n16 = 0; const mapCost = (list) => { let c = 0, last = -9; for (const i of list) { c += i === last + 1 ? 2 : i === last + 2 ? 4 : 5; last = i; } return c * 1.03; };
    // bytes for the map: riders, and what is left of the sectors. Not in the first sector, for there the old map may still be seen
    const mapRoom = () => { const t = n2 * 21 + n16 * 35, free = len * (p > 1 ? 440 : 425) - 90; if (t > free) return -1; return Math.min(n2, 21 * (len - 1)) * 7.4 + free - Math.max(t, p ? 470 : 0); };
    const judge = () => { const left = mapRoom(), want = []; if (left < 0) return false; for (let i = 0; i < 768; i++) if (pick[i] !== target[i] && old[i] - best[i] > 0.0025) want.push(i); want.sort((x, y) => old[y] - best[y] - old[x] + best[x]);
      let k = want.length, list; do { list = want.slice(0, k).sort((x, y) => x - y); if (mapCost(list) + 8 <= left) break; k = Math.floor(k * 0.96) - 1; } while (k > 0); if (k <= 0) list = [];
      let e = 0; const take = new Set(list); for (let i = 0; i < 768; i++) e += take.has(i) ? best[i] : old[i]; if (!choice || e < choice.e) choice = { e, n: plan.length, list, pick: pick.slice() }; return true; };
    judge();
    for (const t of victims) { let w = -1, we = 0.004; for (let i = 0; i < 768; i++) if (best[i] > we) { we = best[i]; w = i; } if (w < 0) break;
      let q = twoOf(px[w]); if (!q.exact) { const f2 = new Float32Array(F); features(q.px, f2, 0); if (dist(feat, w * F, f2, 0, 1e9) > Math.max(0.01, we * 0.4)) q = { px: px[w], a: -1 }; }
      if (q.a < 0) n16++; else n2++; plan.push([t, q.px, q.a, q.b]); setTile(t, q.px); for (let m = 0; m < 4; m++) { const o = (t * 4 + m) * F; for (let i = 0; i < 768; i++) { const d = fault(i, o, best[i]); if (d < best[i]) { best[i] = d; pick[i] = key(t, m); } } }
      if (plan.length % 4 === 0 && !judge()) break; }
    judge(); const runs = []; const twos = p ? [] : [...Array(15).keys()].map((c) => [(c + 1) * 32 & 255, (c + 1) * 32 >> 8 | 0x40, 0xc0 + (c + 1 >> 3), (c + 1 & 7) << 5, Array(8).fill(255)]); for (const [t, q, a2, b2] of plan.slice(0, choice.n)) { used[t] = p; if (a2 >= 0) { const pr = a2 << 4 | b2, rows = []; for (let y = 0; y < 8; y++) { let v = 0; for (let x = 0; x < 8; x++) v = v << 1 | (q[y * 8 + x] === a2 ? 0 : 1); rows.push(v); } twos.push([t * 32 & 255, t * 32 >> 8 | 0x40, 0xc0 + (pr >> 3), (pr & 7) << 5, rows]); continue; } const w = [t * 32]; for (let i = 0; i < 64; i += 2) w.push(q[i] << 4 | q[i + 1]); runs.push(w); }
    for (const [t] of plan.slice(choice.n)) { tiles[t] = null; used[t] = -99; }      // sent after all? no
    const cells = []; let r = null, last = -9; const word = (i) => [choice.pick[i] & 255, choice.pick[i] >> 8]; for (const i of choice.list) { if (r && i - last <= 2 && r.length < 40) { if (i === last + 2) r.push(target[last + 1] & 255, target[last + 1] >> 8); r.push(...word(i)); } else { r = [MAPS[hidden] + i * 2, ...word(i)]; cells.push(r); } last = i; }
    for (const i of choice.list) target[i] = choice.pick[i]; for (let i = 0; i < 768; i++) used[target[i] & 511] = p;
    out.push({ s, len, runs, twos, cells, map: MAPS[hidden] >> 8, n: choice.n, k: choice.list.length }); errs.push(choice.e); total += choice.e; hidden ^= 1;
  });
  if (!have) fs.writeFileSync(kept, Buffer.concat(fresh));
  const shots = []; { // what the film should look like, for the tests and the eye
    for (const q of [0, 1]) shots.push([...maps[q]]); }
  return { pal, out, errs, a, b, tiles: out.map((o) => o.n), two: out.map((o) => o.twos.length), cells: out.map((o) => o.k) };
}

// ---- everything in its place on the disc ----
function lay(shots) {
  const music = OWN ? [] : M.make(ROARS), data = TIME.map(() => []), tick = { i: 0, was: Array(11).fill(-1) }; let late = 0, lost = 0; const where = [];
  const black = [131, ...Array(16).fill(0)];
  // the sound that is due at this moment
  const sound = (s) => { const now = TIME[s].t + data[s].length * BYTE, o = []; while (tick.i < music.length && tick.i * FRAME <= now + 1500) { const r = music[tick.i++]; for (let k = 0; k < 11; k++) if (r[k] !== tick.was[k]) { const j = o.findIndex((x) => x[0] === k); if (j < 0) o.push([k, r[k]]); else o[j][1] = r[k]; tick.was[k] = r[k]; } const l = now - (tick.i - 1) * FRAME; late = Math.max(late, l); } return o.length ? [129, o.length, ...o.flat()] : []; };
  let s = 0; const put = (bytes, end, flip) => { const cap = () => s === end - 1 && !flip ? 440 : 511; for (;;) { if (s >= end || (s === end - 1 && data[s].length + bytes.length + 26 > cap())) { lost++; where.push(end); return false; } if (data[s].length > 485) { data[s].push(0); s++; continue; } const a = sound(s); data[s].push(...a); if (data[s].length + bytes.length <= cap()) { data[s].push(...bytes); return true; } data[s].push(0); s++; } };
  // the sound of the sector until its end, when there is nothing more to show
  const idle = (to) => { while (s < to) { while (data[s].length < 480) { const a = sound(s); if (a.length) data[s].push(...a); else if (data[s].length < 470) data[s].push(1, 0xff, 0x7f, 0, 0); else break; } data[s].push(0); s++; } };
  const flips = []; let expect = [];
  shots.forEach((sh, n) => {
    const vram = expect; idle(sh.a); put(black, TIME.length);
    sh.out.forEach((p, i) => {
      const end = p.s + p.len; if (s < p.s) idle(p.s); const word = (r) => [(r.length - 1) / 2, r[0] & 255, r[0] >> 8 | 0x40, ...r.slice(1)];
      // the tiles of two colours come first, with the map as riders; what does not fit goes by itself
      const cells = p.cells.slice(), room = TIME.map(() => 0); let riders = [];
      for (const [lo, hi, h, l, rows] of p.twos) { const before = s, mk = () => [133, lo, hi, h, l, ...rows.flatMap((v) => [v, 0])]; if (!put(mk(), end)) continue; if (s !== before) riders = []; const at = data[s].length - 16; for (let k = 0; k < 8; k++) riders.push([s, at + k * 2 + 1]); if (s >= end - 1) continue;
        while (cells.length) { const r = cells[0], b = [r.length - 1 + 2, r[0] & 255, r[0] >> 8 | 0x40, ...r.slice(1)]; if (riders.length < b.length) { if (r.length > 5 && riders.length >= 8) { const k = 1 + (((riders.length - 3) >> 1) << 1), rest = [r[0] + k - 1, ...r.slice(k)]; cells.splice(0, 1, r.slice(0, k), rest); continue; } break; } b.forEach((v, k) => { data[riders[k][0]][riders[k][1]] = v; }); riders = riders.slice(b.length); cells.shift(); } }
      for (const r of p.runs) put(word(r), end); if (i && s < p.s + 1) idle(p.s + 1);       // until then the old map may be on the screen
      for (const r of cells) put(word(r), end); if (s < end - 1) idle(end - 1);
      // just before the end of the last sector
      while (data[s].length < 440) { const a = sound(s); if (a.length) data[s].push(...a); else data[s].push(1, 0xff, 0x7f, 0, 0); }
      put([130, p.map], end, true); flips.push([s, n, i]);
      if (!i) { idle(end); idle(end + 1 > sh.b ? end : end); p.pal = true; }
      else idle(end);
      if (!i) { const q = data[s]; if (q.length) throw new Error('not at the start'); while (q.length < 160) { const a = sound(s); if (a.length) q.push(...a); else q.push(1, 0xff, 0x7f, 0, 0); } q.push(131, ...sh.pal); }
    });
  });
  if (s >= TIME.length) throw new Error('no room for the end'); idle(TIME.length - 1); s = TIME.length - 1; data[s] = [...black, 129, 1, 7, 0x3f, 132];
  if (lost) throw new Error('no room before sector ' + where.join()); return { data, late, lost, flips };
}
// A row of two colours, and its rider. The rider is there 112 T-states after the row, and must be gone 112 later. It is
// fetched after 98: then even the interrupt that changes the picture (48) can come in between.
const WAIT = '        in a,(FCTL)\n        add a,a\n        jp m,$+8\n        jr nc,$-6\n        jp over\n        in a,(FDAT)\n', SEND = '        ld a,(hl)\n        out (VDATA),a\n        inc l\n        ld a,(hl)\n        out (VDATA),a\n';
const ROW = WAIT + '        ld b,a\n        ld h,d\n        and &F0\n        rrca\n        rrca\n        rrca\n        or e\n        ld l,a\n' + SEND + '        ld a,b\n        and 15\n        add a,a\n        or e\n        ld l,a\n        in a,(FDAT)\n        exx\n        ld (hl),a\n        inc l\n        exx\n' + SEND;
function assembled() {
  const { assemble } = require('./asm.js'); const inc = `; Made by tools/stillcant.js\nCYL0    equ ${CYL0}\nCYLS    equ ${CYLS}\n${OWN ? M.source() + Z.source() : ''}`, to = path.join(DIR, 'film.inc'); if (!fs.existsSync(to) || fs.readFileSync(to, 'utf8') !== inc) fs.writeFileSync(to, inc);
  const src = fs.readFileSync(path.join(DIR, 'player.asm'), 'utf8').replace(/^((?:[.\w]+:)?)\s+BYTE\b.*$/gm, '$1\n        in a,(FCTL)\n        add a,a\n        jp m,$+8\n        jr nc,$-6\n        jp over\n        in a,(FDAT)');
  const { image, written, symbols } = assemble(src.replace('ROWS8\n', ROW.repeat(8)), { baseDir: DIR, fileName: 'player.asm', fill: 0 }); let end = 0x8000; while (written[end]) end++; return { code: Buffer.from(image.slice(0x8000, end)), sym: Object.fromEntries(symbols) };
}
module.exports = { TIME, FRAME, BYTE, CYL0, CYLS, START, LENGTH, DIR, assembled, shotOf, ROARS };
if (!isMainThread) { const t0 = Date.now(), r = pack(workerData); r.ms = Date.now() - t0; parentPort.postMessage(r); }
else if (require.main === module) {
  console.log(`${TIME.length} sectors, ${(LENGTH / 3.5e6).toFixed(1)} s; music ${(START[COUNT] / 3.5e6).toFixed(1)} s; shots`, [...Array(COUNT).keys()].map(shotOf).join(' | '));
  // --again: the shots of last time, when only the way they lie on the disc has changed
  const keep = path.join(require('os').tmpdir(), `${FILM}-shots.json`); if (process.argv.includes('--again') && fs.existsSync(keep)) { finish(JSON.parse(fs.readFileSync(keep))); return; }
  const got = []; let n = 0; let next = 0; const go = () => { if (next === COUNT) return; const i = next++; new Worker(__filename, { workerData: i }).on('message', (r) => { got[i] = r; if (++n === COUNT) { fs.writeFileSync(keep, JSON.stringify(got)); finish(got); } else go(); }).on('error', (e) => { throw e; }); }; for (let i = 0; i < 6; i++) go();
}
function finish(shots) {
  shots.forEach((r, i) => console.log(`shot ${i + 1}: ${r.out.length} pictures, new tiles ${(r.tiles.reduce((a, b) => a + b, 0) / r.out.length).toFixed(0)} (two colours ${(r.two.reduce((a, b) => a + b, 0) / r.out.length).toFixed(0)}), cells ${Math.min(...r.cells)}-${Math.max(...r.cells)}, error ${(r.errs.reduce((a, b) => a + b, 0) / r.errs.length).toFixed(2)}, ${(r.ms / 1000).toFixed(0)} s`));
  const { data, late, lost, flips } = lay(shots); console.log(`sound at most ${(late / 3500).toFixed(1)} ms late, ${lost} pieces lost, full: ${(data.reduce((a, d) => a + d.length, 0) / data.length / 5.12).toFixed(0)} %`);
  const reel = Buffer.alloc(TIME.length * 512); TIME.forEach((x, i) => { if (data[i].length > 512) throw new Error('sector ' + i); reel.set(data[i], (((x.cyl - CYL0) * 2 + x.side) * 9 + x.sector - 1) * 512); });
  fs.writeFileSync(path.join(DIR, 'reel.bin'), reel); const { code } = assembled(); fs.writeFileSync(path.join(DIR, 'player.bin'), code);
  const tmp = path.join(require('os').tmpdir(), FILM + '-loader'), Tape = require('../emu/js/tape.js'); require('./spaceattack.js').writeTape(tmp, DIR, OWN ? 'ONE' : 'STILL', null, Buffer.alloc(1)); const t = new Tape(); t.loadATB(fs.readFileSync(tmp + '.atb'));
  const recs = Tape.decode(t.pulses).map((r) => r.bytes), len = recs[0][14] | recs[0][15] << 8, prog = []; for (const r of recs.slice(1)) { if (r[0] === 0xa5) break; prog.push(...r.slice(2, 258)); } fs.writeFileSync(path.join(DIR, 'loader.bin'), Buffer.from([recs[0][16], recs[0][17], ...prog.slice(0, len)]));
  fs.writeFileSync(path.join(DIR, 'flips.json'), JSON.stringify(flips)); console.log(`player ${code.length} bytes, reel ${reel.length} bytes`);
}
