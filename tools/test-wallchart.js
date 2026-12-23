// Tests for Wallchart: robots make sheets, choose numbers and charts, and every
// scale, bar, point and slice on the screen is measured and compared with a
// second calculation in JavaScript; the numbers under the chart, the paper, and
// saving and loading together with Ledger.
// Usage: node tools/test-wallchart.js [--part use|robot1..4|print|tape] [--picture folder]
'use strict';
const fs = require('fs'), path = require('path');
const Aurora = require('../emu/js/aurora.js'), Tape = require('../emu/js/tape.js'), { printerOf, picture: paperPicture } = require('./printer.js');
const { build, examples } = require('./wallchart.js'), ledger = require('./ledger.js'), { picture } = require('./program.js');
const ROOT = path.join(__dirname, '..'), rom = new Uint8Array(fs.readFileSync(path.join(ROOT, 'rom', 'aurora.rom')));
const { program, symbols } = build(), S = (n) => { if (!symbols.has(n)) throw new Error('no symbol ' + n); return symbols.get(n); };
let pass = 0, fail = 0; const ok = (c, name, got) => { if (c) pass++; else if (++fail < 12) console.log('FAIL ' + name + (got !== undefined ? ': ' + JSON.stringify(got) : '')); return c; };
const at = (k) => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; }, part = (n) => !at('--part') || at('--part') === n;
const pic = (m, n) => { if (at('--picture')) { m.runFrame(); picture(m, path.join(at('--picture'), 'wc-' + n + '.png')); } };

const frames = (m, n) => { while (n--) m.runFrame(); }, push = (m, k) => { m.ram[0x4003 + m.ram[0x4013]] = typeof k === 'number' ? k : k.charCodeAt(0); m.ram[0x4013] = (m.ram[0x4013] + 1) & 15; };
const type = (m, s) => { for (const c of s) { push(m, c === '\n' ? 13 : c); frames(m, 4); } };
const cells = (m, y) => { const a = []; for (let x = 0; x < 40; x++) a.push([m.iris.vram[0x3800 + (y * 40 + x) * 2], m.iris.vram[0x3801 + (y * 40 + x) * 2]]); return a; };
const rows = (m) => Array.from({ length: 24 }, (_, y) => String.fromCharCode(...cells(m, y).map((c) => c[0])));
const idle = (m) => { let n = 0; do { m.runFrame(); if (++n > 6000) throw new Error('never ready, pc ' + m.cpu.pc.toString(16) + '\n' + rows(m).join('\n')); } while (!(m.cpu.halted && m.ram[0x4013] === m.ram[0x4014])); return n; };
const UP = 0x1e, DOWN = 0x1f, LEFT = 0x1c, RIGHT = 0x1d, F = (n) => 0x80 + n, CTRL = (c) => c.charCodeAt(0) & 31;
let slowest = [0, '']; let stack = 0xffff;
const key = (m, k, mods = []) => { for (const x of mods) m.keyboard.press(x); if (mods.length) frames(m, 2); push(m, k); const n = idle(m); if (n > slowest[0]) slowest = [n, k]; for (const x of mods) m.keyboard.release(x); if (mods.length) frames(m, 2); return n; };
const word = (m, s) => { for (const c of s) key(m, c === '\n' ? 13 : c); };
const W = (m, a) => m.ram[a] | m.ram[a + 1] << 8, clear = (m) => { for (let i = 0; i < 8; i++) key(m, 8); };
const COL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
let FONT = null; const fontOf = (m) => Buffer.from(m.iris.vram.slice(0x3000, 0x3800)), fontOk = (m) => !chart(m) && FONT.equals(fontOf(m));
function start(bytes, printer) {
  const m = new Aurora(rom, { printer }); frames(m, 200); type(m, 'HIMEM &4C00\nMODE 0\n'); frames(m, 30); FONT = fontOf(m); m.ram.set(program, 0x4c00);
  if (!bytes) type(m, 'CALL &4C00\n'); else { m.ram.fill(0, S('V'), S('WEND')); m.ram.set(Buffer.from('TEST'), S('name')); m.ram[S('V')] = 2; m.ram[S('V') + 1] = 1; m.ram.set(bytes, 0x9400); type(m, 'CALL &4C03\n'); }
  frames(m, 60); idle(m); return m;
}
// ---- what is on the screen in the chart ----
const tileAt = (m, y, x) => m.iris.vram[0x3800 + (y * 32 + x) * 2] | (m.iris.vram[0x3801 + (y * 32 + x) * 2] & 1) << 8;
const line = (m, y, a = 0, b = 32) => Array.from({ length: b - a }, (_, i) => { const t = tileAt(m, y, a + i); return t < 96 ? String.fromCharCode(t + 32) : t < 104 ? '#' : ' '; }).join('');
const dot = (m, x, y) => { const b = m.iris.vram[(104 + (y >> 3) * 22 + (x >> 3)) * 32 + (y & 7) * 4 + ((x & 7) >> 1)]; return x & 1 ? b & 15 : b >> 4; };
const chart = (m) => m.ram[S('tmode')] === 1, kindOf = (m) => m.ram[S('kind')];
// ---- the same again, another way ----
const near = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a));
function nice(hi, lo) {
  if (!hi && !lo) return { m: 1, k: 0, up: 1, down: 0 };
  const n = (v, s) => { const q = Math.fround(0) + v / s; return Math.max(0, Math.ceil(q - 1e-4)); };
  for (let k = -12; k < 40; k++) for (const m of [1, 2, 5]) { const s = m * 10 ** k, u = n(hi, s), d = n(-lo, s); if (u + d <= 7) return { m, k, up: u, down: d }; }
}
function label(i, { m, k }, money) {
  if (!i) return '0' + (money & 8 ? '%' : ''); let e = k + (money & 8 ? 2 : 0), s; const n = Math.abs(i) * m;
  if (e < 0) s = (n * 10 ** e).toFixed(-e); else { let u = ''; if (e > 6) { e -= 6; u = 'M'; } else if (e > 3) { e -= 3; u = 'K'; } s = n + '0'.repeat(e) + u; }
  return (i < 0 ? '-' : '') + (money & 16 ? '`' : '') + s + (money & 8 ? '%' : '');
}
// a sheet for the tests: { cats, sers, v[i][j] or null, form }; names on the left and above
function make(x) {
  const c = { A1: 'Test title' }, f = x.form; x.sers.forEach((s, j) => { if (s) c[COL[1 + j] + 3] = s; });
  x.cats.forEach((s, i) => { if (s) c['A' + (5 + i)] = s; x.sers.forEach((_, j) => { const v = x.v[i][j]; if (v !== null) c[COL[1 + j] + (5 + i)] = f ? [String(v), f] : String(v); }); });
  return ledger.worked(ledger.sheet(c, {}, [x.kind, `B5:${COL[x.sers.length]}${4 + x.cats.length}`, x.turned]));
}
const MONEY = { m: 0x13, '%': 9 };
function check(m, x, kind, what) {
  const nc = x.cats.length, ns = x.sers.length, v = x.v, all = v.flat().filter((q) => q !== null), neg = all.some((q) => q < 0), money = MONEY[x.form] || 0;
  if (kind === 4) {
    const first = v.map((r) => r[0] || 0), tot = first.reduce((a, b) => a + b, 0), np = Math.min(8, nc), part = first.slice(0, np); if (nc > 8) part[7] = first.slice(7).reduce((a, b) => a + b, 0);
    const n = Array(16).fill(0); for (let y = 0; y < 120; y++) for (let q = 0; q < 120; q++) n[dot(m, q, y)]++;
    const dots = part.reduce((a, _, i) => a + n[i + 1], 0); ok(dots > 9000 && dots < 9900, what + ': the pie is round and full', dots);
    // the lines of paper between the slices take a little of each, so measure with room
    part.forEach((p, i) => { const s = p / tot, cut = part.filter((q) => q > 0).length > 1 ? 50 : 0, got = p ? (n[i + 1] + cut) / (dots + cut * part.filter((q) => q > 0).length) : n[i + 1]; ok(Math.abs(got - s) < 0.012, what + ': slice ' + i, [got, s]); const r = 3 + (np < 8 ? 2 * i + 1 : 2 * i) - 1, t = line(m, r, 16, 31), name = nc > 8 && i === 7 ? 'Others' : x.cats[i] || String(5 + i); ok(tileAt(m, r, 16) === 96 + i && t.slice(2, 11) === name.slice(0, 9).padEnd(9) && Math.abs(parseInt(t.slice(11)) - 100 * s) <= 0.61 && t.endsWith('%'), what + ': name ' + i, [t, name, 100 * s]); });
    return;
  }
  const sums = v.map((r) => r.reduce((a, b) => a + (b || 0), 0)), hi = Math.max(0, ...(kind === 2 ? sums : all)), lo = Math.min(0, ...all), n = nice(hi, lo), rps = Math.floor(14 / (n.up + n.down)), zr = 14 - n.down * rps, zy = zr * 8 + 4, step = n.m * 10 ** n.k, H = (q) => Math.round(q / step * 8 * rps);
  for (let i = -n.down; i <= n.up; i++) { const t = line(m, 3 + zr - i * rps, 0, 8).trim(); if (!ok(t === label(i, n, money), what + ': the scale', [t, label(i, n, money), hi, lo])) return; }
  ok(Array.from({ length: 176 }, (_, q) => dot(m, q, zy)).filter((c) => c === 15).length > (kind === 3 ? 60 : 175), what + ': nought');
  const near1 = (a, b) => Math.abs(a - b) <= 1;
  for (let i = 0; i < nc; i++) {
    const x0 = Math.floor(176 * i / nc), x1 = Math.floor(176 * (i + 1) / nc), mid = x0 + (x1 - x0 >> 1); let end = 0, last = 0;
    for (let j = 0; j < ns; j++) {
      const q = v[i][j];
      if (kind === 3) { if (q === null) continue; const y = zy - H(q); // a mark of this colour, or of one drawn later
        let hit = false; for (const d of [-1, 0, 1]) if (y + d >= 0 && y + d < 120 && dot(m, mid, y + d) >= j + 1 && dot(m, mid, y + d) < 9) hit = true; ok(hit, `${what}: point ${i},${j}`, [q, y]); continue; }
      const cols = []; for (let a = x0; a < x1; a++) { let c = 0, top = -1, bot = -1; for (let y = 0; y < 120; y++) if (dot(m, a, y) === j + 1) { c++; if (top < 0) top = y; bot = y; } if (c) cols.push([c, top, bot]); }
      if (kind === 1) { const h = q === null ? 0 : Math.abs(H(q)); if (!h) { ok(!cols.length, `${what}: no bar ${i},${j}`, cols); continue; } ok(cols.length > 0 && cols.every((c) => near1(c[0], h) && (q > 0 ? near1(c[2], zy - 1) : near1(c[1], zy + 1))), `${what}: bar ${i},${j}`, [q, h, cols.slice(0, 3)]); }
      else { end += q || 0; const h = H(end) - last, top = zy - H(end); if (h > 1) ok(cols.length > 0 && cols.every((c) => near1(c[1], top) && c[0] >= h - 2 && c[0] <= h), `${what}: heap ${i},${j}`, [q, h, cols.slice(0, 3)]); last = H(end); }
    }
    const w = Math.max(1, Math.floor(22 / nc) - 1), t = line(m, 18), want = (x.cats[i] || String(5 + i)).slice(0, w); const at0 = (mid + 68 - want.length * 4) >> 3; ok(t.slice(at0, at0 + want.length) === want, `${what}: label ${i}`, [t, want, at0]);
  }
  const leg = [20, 21].map((r) => line(m, r)).join(''); if (ns > 1) x.sers.forEach((s, j) => { const r = 20 + (j >> 1), c = j & 1 ? 17 : 3; ok(tileAt(m, r, c) === 96 + j && line(m, r, c + 2, c + 13).trim() === (s || COL[1 + j]).slice(0, 11), what + ': legend ' + j, leg); }); else ok(!leg.trim() && line(m, 2).trim() === (x.sers[0] || 'B'), what + ': one line, no legend', [leg, line(m, 2)]);
}
const turned = (x) => ({ ...x, cats: x.sers, sers: x.cats, v: x.sers.map((_, j) => x.v.map((r) => r[j])) });
const can = (x, k) => { const all = x.v.flat().filter((q) => q !== null); if (k === 4) { const f = x.v.map((r) => r[0] || 0); return f.every((q) => q >= 0) && f.some((q) => q > 0); } return k !== 2 || all.every((q) => q >= 0); };

for (const n of [1, 2, 3, 4]) if (part('robot' + n)) {
  let seed = n * 977; const rnd = (k) => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return (seed >> 8) % k; };
  const KEYS = ['bars', 'heaps', 'lines', 'pie'], W5 = ['Jan', 'A long name', 'x', '', 'Fish', 'Tuesday', 'Ale'];
  for (let i = 0; i < 9 && fail < 4; i++) {
    const nc = 1 + rnd(i % 3 ? 9 : 22), ns = 1 + rnd(4), big = 10 ** (rnd(9) - 3), dec = Math.max(0, 3 - Math.floor(Math.log10(big))), neg = rnd(3) === 0, form = [undefined, undefined, 'm', '%'][rnd(4)];
    const x = { cats: Array.from({ length: nc }, () => W5[rnd(7)]), sers: Array.from({ length: ns }, () => W5[rnd(7)]), form, v: Array.from({ length: nc }, () => Array.from({ length: ns }, () => (rnd(12) === 0 ? null : +(((neg ? rnd(2000) - 700 : rnd(1000)) / 1000) * big).toFixed(Math.min(6, dec))))), kind: KEYS[rnd(4)], turned: 0 };
    if (x.v.flat().every((q) => q === null)) continue; x.sers.forEach((s, j) => { if (s === '') x.sers[j] = ''; });
    const what = `robot ${n}.${i} (${nc} x ${ns}, ${x.kind}, ${big}, ${form})`, k0 = KEYS.indexOf(x.kind) + 1, m = start(make(x)); let k = k0;
    if (!can(x, k0)) { ok(!chart(m) && /less than nothing|no pie/.test(rows(m)[23]), what + ': no', rows(m)[23]); continue; }
    if (!ok(chart(m), what + ': a chart', rows(m)[23])) continue; check(m, x, k, what); if (i < 3) pic(m, `robot${n}-${i}`);
    for (const l of 'BHLP') { key(m, l); const want = 'BHLP'.indexOf(l) + 1; if (can(x, want)) k = want; else ok(line(m, 22).trim().length > 10, what + ': says why ' + l, line(m, 22)); ok(kindOf(m) === k, what + ': kind ' + l, [kindOf(m), k]); check(m, x, k, what + ' ' + l); }
    if (nc <= 4) { const y = turned(x), can1 = can(y, k); key(m, 't'); if (can1) { // names: without a word it is the letter or the number
      check(m, { ...y, cats: y.cats.map((s, q) => s || COL[1 + q]), sers: y.sers.map((s, q) => s || String(5 + q)) }, k, what + ' turned'); } else check(m, x, k, what + ' not turned'); }
    key(m, 27); ok(!chart(m) && rows(m)[0].startsWith(' WALLCHART') && rows(m)[3].includes('Test title'), what + ': back', rows(m).slice(0, 4)); ok(fontOk(m), what + ': the letters'); key(m, 13); ok(chart(m), what + ': and again'); key(m, 27); ok(fontOk(m), what + ': the letters again'); }
}

if (part('use')) {
  let m = start(); const say = () => rows(m)[23].trim(); pic(m, 'empty'); ok(/load a sheet/.test(say()), 'welcome', say()); key(m, 13); ok(/Choose numbers/.test(say()), 'choose first', say());
  key(m, DOWN, ['ShiftLeft']); key(m, 13); ok(/no numbers/.test(say()), 'nothing there', say()); key(m, F(1)); pic(m, 'help'); key(m, 27); key(m, F(4)); pic(m, 'files'); key(m, 27);
  const ex = Object.fromEntries(examples().map(([n, b]) => [n, b])); m = start(ex.CHIPS); pic(m, 'chips'); ok(chart(m) && line(m, 1).includes("Denise's chip shop, one week"), 'CHIPS opens as a chart', line(m, 1));
  key(m, RIGHT); ok(line(m, 22).trim() === 'Monday  41  88  23', 'the numbers of Monday', line(m, 22)); for (let i = 0; i < 4; i++) key(m, RIGHT); ok(line(m, 22).trim() === 'Friday  163  287  94' && line(m, 19).includes('^'), 'and of Friday', line(m, 22)); pic(m, 'friday'); for (let i = 0; i < 5; i++) key(m, RIGHT); ok(line(m, 22).startsWith(' Saturday'), 'not past the end'); key(m, LEFT); ok(line(m, 22).startsWith(' Friday'), 'and back');
  key(m, 'h'); pic(m, 'heaps'); key(m, 27); pic(m, 'sheet'); ok(rows(m)[0].includes('*') && fontOk(m), 'changed');
  // the takings: formulas, in pounds, and the names from the words on the left
  key(m, F(2)); key(m, 27); for (let i = 0; i < 4; i++) key(m, RIGHT); for (let i = 0; i < 5; i++) key(m, DOWN); for (let i = 0; i < 5; i++) key(m, DOWN, ['ShiftLeft']); pic(m, 'chosen'); key(m, 13); key(m, 'b'); pic(m, 'takings'); ok(chart(m) && line(m, 2).trim() === 'Takings' && [3, 4, 5, 6, 7].some((y) => /`\d+/.test(line(m, y, 0, 8))), 'the takings', [line(m, 2), line(m, 3)]); key(m, LEFT); ok(/^Saturday +`197.08$|^Saturday  `/.test(line(m, 22).trim()), 'in pounds', line(m, 22));
  m = start(ex.HOUSE); pic(m, 'house'); key(m, RIGHT); ok(/^ Rent  444.00  42%/.test(line(m, 22)), 'a slice', line(m, 22)); m = start(ex.TEA); pic(m, 'tea'); key(m, 't'); ok(kindOf(m) === 3 && /At most/.test(line(m, 22)) && chart(m), 'twelve lines is too much', line(m, 22)); ok(line(m, 1).includes('Cups of tea'), 'the old one is back', line(m, 1));
  for (const [v, k, t] of [[[[0], [0]], 'pie', /no pie/], [[['900000000000']], 'bars', /too big/], [[['0.000000001']], 'bars', /too big or small/]]) { m = start(make({ cats: v.map(() => 'a'), sers: ['s'], v, kind: k })); ok(!chart(m) && t.test(rows(m)[23]), k + ' ' + v, rows(m)[23]); }
  m = start(make({ cats: ['a', 'b'], sers: ['s'], v: [[0], [0]], kind: 'bars' })); ok(chart(m), 'nothing but noughts');
  const bad = Uint8Array.from(ex.CHIPS); bad[33 + 3] = 200; m = start(bad); ok(!chart(m) && rows(m)[3].includes('Denise'), 'a sheet with nonsense about its chart'); m = start(Uint8Array.from(Buffer.from('CARD\x01junk'))); ok(/not a sheet/.test(rows(m)[23]), 'not a sheet', rows(m)[23]);
}

const wait = (m, p) => { let k = 0; do { m.runFrame(); if (++k > 20000) throw new Error('prints for ever'); } while (!m.cpu.halted || p.working || !p.idle); return k; };
if (part('print')) {
  for (const [n, b] of examples()) {
    const p = printerOf(), m = start(b, p); const src = []; for (let y = 0; y < 168; y++) { const r = []; for (let x = 0; x < 240; x++) { const t = tileAt(m, 1 + (y >> 3), 1 + (x >> 3)), v = m.iris.vram[t * 32 + (y & 7) * 4 + ((x & 7) >> 1)]; r.push(x & 1 ? v & 15 : v >> 4); } src.push(r); }
    push(m, F(4)); const f = wait(m, p); console.log(n, 'printed in', (f / 50).toFixed(0), 's'); if (at('--picture')) paperPicture(p, 0, path.join(at('--picture'), 'wc-paper-' + n + '.png'));
    const got = new Set(); let y0 = Infinity; for (const [y] of p.dots) y0 = Math.min(y0, y); for (const [y, x, pins] of p.dots) for (let i = 0; i < 9; i++) if (pins & 1 << i) got.add((y - y0 + i) * 1000 + Math.round(x / 2)); // the letters: black where the screen is
    let bad = 0, ink = 0; for (let r = 0; r < 408; r++) { const y = Math.floor(r * 5 / 12); if (y > 167) { for (let x = 0; x < 480; x++) if (got.has(r * 1000 + x)) bad++; continue; } for (let x = 0; x < 480; x++) if (src[y][x >> 1] === 15) { ink++; if (!got.has(r * 1000 + x)) bad++; } else if (src[y][x >> 1] === 0 && got.has(r * 1000 + x)) { const c = [src[y][(x >> 1) - 1], (src[y - 1] || [])[x >> 1]]; if (!c.some((q) => q > 0 && q < 9)) bad++; } } ok(!bad && ink > 1000, n + ' on paper as on the screen', [bad, ink]); if (n !== 'HOUSE') { const g = src.map((r, y) => [y, r.filter((c) => c === 9).length]).filter((q) => q[1] > 40); ok(g.length > 5 && g.every(([y]) => { let c = 0; for (let r = Math.ceil(y * 12 / 5); r * 5 / 12 < y + 1; r++) for (let x = 0; x < 480; x++) if (src[y][x >> 1] === 9 && got.has(r * 1000 + x)) c++; return c > 15; }), n + ': every line of the scale'); }
    ok(new Set(p.dots.map((d) => Math.floor(d[0] / 792))).size === 1, n + ' on one page'); ok(chart(m) && !line(m, 22).trim(), n + ': the message is gone', line(m, 22));
  }
  const p = printerOf(), m = start(examples()[0][1], p); push(m, F(4)); frames(m, 150); m.ram[S('ESCFLAG')] = 1; wait(m, p); ok(chart(m) && p.dots.length > 100, 'ESC stops it'); const no = start(examples()[0][1]); key(no, F(4)); ok(/No printer/.test(line(no, 22)), 'no printer', line(no, 22));
}

if (part('tape')) {
  const until = (m, c, max, what) => { let f = 0; while (!c()) { m.runFrame(); if (++f > max) throw new Error(what + '\n' + rows(m).join('\n')); } };
  const tape = new Tape(); tape.loadATB(fs.readFileSync(path.join(ROOT, 'tapes', 'wallchart.atb'))); const m = new Aurora(rom, { tape }), up = () => rows(m)[0].startsWith(' WALLCHART ') && rows(m)[23].trim() && m.cpu.halted; frames(m, 200); FONT = fontOf(m);
  tape.play(); type(m, 'LOAD ""\n'); frames(m, 20); until(m, () => !tape.motor, 3000, 'the loader'); frames(m, 5); type(m, 'RUN\n'); until(m, up, 9000, 'Wallchart loads'); frames(m, 20);
  for (const n of ['HOUSE', 'TEA', 'CHIPS']) { tape.rewind(); tape.play(); key(m, F(4)); word(m, 'l'); clear(m); word(m, n); push(m, 13); frames(m, 60); until(m, () => chart(m) && m.cpu.halted && m.iris.regs[0] === 0x25, 9000, n); idle(m); ok(!rows(m).join('').includes('Error'), n + ' from tape'); if (n !== 'CHIPS') key(m, 27); }
  key(m, 'l'); key(m, 27); key(m, F(4)); word(m, 'n'); clear(m); word(m, 'MINE\n'); tape.eject(); tape.record(); push(m, 'S'); until(m, () => /any key/i.test(rows(m).join('')), 900, 'SAVE asks'); type(m, ' '); frames(m, 100); until(m, up, 9000, 'saved'); frames(m, 30); ok(/Saved, with its chart/.test(rows(m)[23]) && !rows(m)[0].includes('*'), 'saved', rows(m)[23]);
  const saved = m.ram.slice(0x9400, 0x9400 + W(m, S('tlen'))); tape.stop(); tape.rewind(); tape.play(); key(m, F(4)); word(m, 'l'); push(m, 13); frames(m, 60); until(m, () => chart(m) && m.cpu.halted && m.iris.regs[0] === 0x25, 9000, 'MINE'); idle(m); ok(kindOf(m) === 3, 'and it is lines again'); key(m, 27);
  // Ledger takes it, and leaves the chart alone
  const l = ledger.build(), q = new Aurora(rom), L = (n) => l.symbols.get(n); frames(q, 200); type(q, 'HIMEM &5000\nMODE 0\n'); frames(q, 30); q.ram.set(l.program, 0x5000); q.ram.fill(0, L('V'), 0x7de0); q.ram[L('V')] = 2; q.ram[L('V') + 1] = 1; q.ram.set(saved, 0x9400); type(q, 'CALL &5003\n'); frames(q, 100); idle(q); ok(rows(q)[3].includes('Denise'), 'Ledger opens it', rows(q)[3]); for (const c of ['9', 13]) key(q, c); ok(q.ram.slice(0x9400 + 33, 0x9400 + 39).join() === saved.slice(33, 39).join(), 'and keeps the chart');
  key(m, F(4)); push(m, 'q'); frames(m, 60); ok(rows(m).join('').includes('Ready') && fontOk(m), 'Q: BASIC', rows(m)); type(m, 'PRINT 6*7\n'); frames(m, 20); ok(rows(m).join('').includes('42'), 'BASIC still works');
}
console.log(`the slowest key: ${slowest} frames; ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
