// Tests for OH, GO ON THEN: is every colour of the sky in its place, does the
// orchestra keep time, and does it also play without the drive and the printer?
// Usage: node tools/test-goon.js [--part sky|band|alone|steer|end|tape|disc|pal|intro]
'use strict';
const fs = require('fs'), path = require('path');
const Aurora = require('../emu/js/aurora.js'), Iris = require('../emu/js/iris.js'), FD1 = require('../emu/js/disc.js'), Printer = require('../emu/js/printer.js'), Pal = require('../emu/js/pal.js');
const ROOT = path.join(__dirname, '..'), bytes = (...p) => new Uint8Array(fs.readFileSync(path.join(ROOT, ...p)));
const rom = bytes('rom', 'aurora.rom'), dos = bytes('rom', 'carts', 'fd1.rom'), G = (f) => bytes('tapes', 'goon', f), sym = {};
for (const l of fs.readFileSync(path.join(ROOT, 'tapes', 'goon', 'demo.sym'), 'utf8').split('\n')) { const [a, n] = l.split(' '); if (n) sym[n] = parseInt(a, 16); }
let pass = 0, fail = 0; const ok = (c, name, got) => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (got !== undefined ? ': got ' + JSON.stringify(got) : '')); } };
const at = process.argv.indexOf('--part'), part = (p) => at < 0 || process.argv[at + 1] === p;
const frames = (m, n) => { for (let i = 0; i < n; i++) m.runFrame(); };
const type = (m, t) => { for (const c of t) { while (((m.ram[0x4013] + 1) & 15) === m.ram[0x4014]) m.runFrame(); m.ram[0x4003 + m.ram[0x4013]] = c.charCodeAt(0); m.ram[0x4013] = (m.ram[0x4013] + 1) & 15; } };
const screen = (m) => { let t = ''; for (let i = 0; i < 960; i++) t += String.fromCharCode(m.iris.vram[0x3800 + i * 2] & 127); return t; };
function machine({ revision = 2, drive = false, printer = false } = {}) {
  const o = { revision }; let fd = null, dp = null;
  if (drive) { fd = new FD1(); fd.insert(FD1.Disc.fromAFD(bytes('discs', 'cantdo.afd'))); o.device = fd; o.cartridge = dos; }
  if (printer) { dp = new Printer(new Uint8Array(768).fill(0)); o.printer = dp; dp.n = 0; dp.strike = () => { dp.n++; }; }
  const m = new Aurora(rom, o); m.fd = fd; m.dp = dp; frames(m, 250); return m;
}
// the intro is over when bar 0 begins
function start(o, whole) { const m = machine(o); type(m, 'HIMEM &5000\r'); frames(m, 5); m.ram.set(G('tables.bin'), 0); m.ram.set(G('demo.bin'), 0x5000); m.ram.set(G('valley.bin'), 0x8000); type(m, 'CALL &5000\r'); for (let i = 0; i < 400 && m.cpu.im !== 2; i++) m.runFrame(); if (whole) return m; for (let i = 0; i < 500 && (m.ram[sym.mbar] || !m.ram[sym.shown]); i++) m.runFrame(); frames(m, 20); if (m.fd) m.fd.knocks.length = 0; return m; }
const RGB = new Map([...Iris.RGBA].map((v, i) => [v, i]));

if (part('intro')) for (const revision of [2, 1]) {
  const m = start({ revision, drive: true }, true), F = m.iris.frame, W = Iris.WIDTH, bars = [], seen = [], open = []; let wrong = 0, edge = 0, knocks = 0, on = 0;
  for (let f = 0; f < 480; f++) {
    m.runFrame(); const bar = m.ram[sym.mbar], row = m.ram[sym.mrow]; if (bars[bars.length - 1] !== bar) bars.push(bar); if (bar < 36 || !(m.iris.regs[0] & 0x40) || !on++) continue; /* the frame in which it takes over is still half BASIC's */ if (bar < 39) knocks += m.fd.knocks.splice(0).length;
    const lit = (y) => { let n = 0; for (let x = 0; x < 256; x += 4) if (F[(y + 24) * W + 33 + x] !== Iris.RGBA[0]) n++; return n; };
    for (let y = 0; y < 240; y++) for (const x of [0, 31, 288, 319]) if (F[y * W + x] !== Iris.RGBA[0]) edge++;
    if (bar < 39) { for (let y = 0; y < 64; y += 3) if (lit(y)) wrong++; // how many letters stand there?
      if (row % 4 === 1 && m.ram[sym.mtick] === 1 && bar < 38) { let n = 0; for (let c = 0; c < 8; c++) { let hit = false; for (let y = 76; y < 124; y++) for (let x = 0; x < 32; x += 4) if (F[(y + 24) * W + 33 + c * 32 + x] !== Iris.RGBA[0]) hit = true; if (hit) n++; } seen.push(n); } }
    else if (m.ram[sym.mtick] === 1 && row % 5 === 0) { let n = 0; for (let y = 0; y < 192; y += 4) if (lit(y)) n++; open.push(n); }
  }
  ok(bars.slice(-5).join() === '36,37,38,39,0', `rev ${revision}: four bars, and then the show`, bars); ok(seen.join() === '0,1,2,3,4,5,6,7', `rev ${revision}: a letter on every beat`, seen);
  ok(!wrong && !edge, `rev ${revision}: black round the letters`, [wrong, edge]); ok(open.every((n, i) => !i || n > open[i - 1]) && open[3] > 40, `rev ${revision}: the curtain opens`, open); ok(knocks > 60, 'the drive roars too', knocks);
}
if (part('sky')) for (const revision of [2, 1]) {
  const m = start({ revision }); let wrong = 0, edge = 0, late = 0; const mixes = new Set(), F = m.iris.frame, W = Iris.WIDTH;
  for (let f = 0; f < 3400; f++) {
    const n = m.ram[sym.frames], ev = m.ram.slice(sym.ev, sym.ev + 240); m.runFrame(); if (((n + 1) & 255) !== m.ram[sym.frames]) late++;
    if (f % 5) continue;
    const now = m.ram.slice(sym.ev, sym.ev + 240);
    for (let y = 0; y < 240; y++) for (const x of [0, 7, 31, 288, 303, 319]) if (F[y * W + x] !== Iris.RGBA[0]) edge++;
    for (let y = 0; y < 64; y++) { const e = (y >> 2) * 5 + 3 + (y & 1), a = ev[e], b = now[e]; if (a !== b) continue; // while the sky is changing
      for (let x = 0; x < 256; x += 3) { const c = RGB.get(F[(y + 24) * W + 32 + x]); if (c !== a && c !== 0x3d) wrong++; } }
    for (let r = 0; r < 48; r++) mixes.add(now[r * 5 + 3] + ',' + now[r * 5 + 4]);
  }
  ok(!wrong, `rev ${revision}: every line of the sky has its own colour`, wrong); ok(!edge, `rev ${revision}: a quiet border`, edge); ok(!late, `rev ${revision}: no interrupt is lost`, late);
  const made = [...mixes].filter((k) => { const [a, b] = k.split(','); return a !== b; }).length; ok(made > 20, 'colours that are not there', made); console.log(`sky, rev ${revision}: ${made} mixed colours`);
}
if (part('band')) {
  const m = start({ drive: true, printer: true }), Q = [], S = new Map(); let was = false;
  for (let f = 0; f < 3420; f++) {
    const bar = m.ram[sym.mbar]; for (const t of m.fd.knocks.splice(0)) { if (!S.has(bar)) S.set(bar, []); S.get(bar).push(t); }
    m.runFrame(); const w = !!(m.dp.jobs[0] && m.dp.jobs[0].dots); if (w && !was) Q.push([m.ram[sym.mbar], m.ram[sym.mrow] & 7, m.ram[sym.mtick]]); was = w;
  }
  const hz = (b) => { const k = S.get(b) || [], d = k.slice(1).map((t, i) => t - k[i]).sort((a, b2) => a - b2); return d.length ? 3500000 / d[d.length >> 1] : 0; };
  ok([0, 3, 7, 24].every((b) => !S.has(b)), 'the drive waits for its turn', [...S.keys()]); ok([[8, 33.3], [9, 83.3], [11, 50]].every(([b, h]) => Math.abs(hz(b) - h) < 0.2), 'the drive hums C, E and G', [8, 9, 11].map(hz));
  const beat = Q.filter(([, r]) => [0, 3, 4, 5].includes(r)).length; ok(Q.length > 110 && beat === Q.length, 'every stroke of the printer is on the beat', [Q.length, beat]);
  ok(Q.every(([b]) => b >= 16 && b < 24 || b >= 28), 'the printer is quiet in the calm bars'); ok(m.dp.n > 5000 && m.dp.paper > 200, 'there is a picture on the paper', [m.dp.n, m.dp.paper]); console.log(`band: ${Q.length} strokes, ${m.dp.n} columns of dots`);
}
if (part('alone')) for (const o of [{}, { drive: true }, { printer: true }]) {
  const m = start(o); let miss = 0, tick = -1; for (let f = 0; f < 3600; f++) { m.runFrame(); const t = m.ram[sym.mtick]; if (t === tick) miss++; tick = t; } ok(!miss, 'the music never waits', [o, miss]); ok(m.ram[sym.pics] | m.ram[sym.pics + 1] << 8 && m.cpu.im === 2, 'and she flies on', o);
}
if (part('steer')) {
  const x = (key) => { const m = start(); if (key) m.keyboard.press(key); frames(m, 400); const a = m.ram[sym.aside] << 24 >> 24, c = m.ram[sym.camx + 1] - m.ram[sym.riv + (m.ram[sym.camy + 1] & 127)] - m.ram[sym.lap]; if (key) m.keyboard.release(key); frames(m, 400); return [a, c, m.ram[sym.aside]]; }, l = x('ArrowLeft'), n = x(null), r = x('ArrowRight'); const d = (a, b) => (a - b) << 24 >> 24;
  ok(l[0] === -20 && r[0] === 20 && d(l[1], n[1]) < -15 && d(r[1], n[1]) > 15, 'left is left and right is right', [l, n, r]); ok(!l[2] && !r[2], 'let go, and she comes back', [l, r]);
}
if (part('end')) for (const [when, o] of [[-1, {}], [30, {}], [1000, { drive: true, printer: true }], [1900, { drive: true, printer: true }]]) {
  const m = start(o, when < 0); frames(m, Math.max(when, 40)); m.keyboard.press('Escape'); frames(m, 90); m.keyboard.release('Escape'); frames(m, 30); type(m, 'MODE 0:PRINT 6*7\r'); frames(m, 90); ok(m.cpu.im === 1 && screen(m).includes('42'), 'ESC goes back to BASIC', [when, screen(m).trim().slice(0, 60)]);
  if (o.drive) { type(m, 'CAT\r'); frames(m, 400); ok(screen(m).includes('CANT'), 'and the drive still works', screen(m).replace(/[^!-~]+/g, ' ').slice(0, 90)); }
}
const whole = (m) => Buffer.from(m.ram.slice(0, sym.LOWEND)).equals(Buffer.from(G('tables.bin'))) && Buffer.from(m.ram.slice(0x8000)).equals(Buffer.from(G('valley.bin')));
if (part('tape')) { const m = machine(); m.tape.loadATB(bytes('tapes', 'goon.atb')); m.tape.rewind(); type(m, 'LOAD ""\r'); frames(m, 10); m.tape.play(); for (let f = 0; f < 2500; f++) { m.runFrame(); if (f > 200 && !m.tape.motor) break; } frames(m, 30); type(m, 'RUN\r'); for (let f = 0; f < 14000 && m.cpu.im !== 2; f++) m.runFrame(); frames(m, 100); ok(m.cpu.im === 2 && whole(m), 'the tape loads and starts', screen(m).replace(/[^!-~]+/g, ' ').slice(0, 200)); }
if (part('disc')) { const m = machine({ drive: true }); m.fd.insert(FD1.Disc.fromAFD(bytes('discs', 'goon.afd'))); type(m, 'LOAD "GO ON"\r'); frames(m, 300); type(m, 'RUN\r'); let f = 0; for (; f < 2500 && m.cpu.im !== 2; f++) m.runFrame(); frames(m, 100); ok(m.cpu.im === 2 && whole(m), 'the disc loads and starts', screen(m).replace(/[^!-~]+/g, ' ').slice(0, 200)); console.log(`disc: ${(f / 50).toFixed(1)} s`); }
if (part('pal')) {
  const px = (r, g, b) => (255 << 24 | b << 16 | g << 8 | r) >>> 0, run = (a, b) => { const s = new Uint32Array(32), d = new Uint32Array(32); for (let y = 0; y < 8; y++) s.fill(y & 1 ? b : a, y * 4, y * 4 + 4); Pal.decode(s, d, 4, 8); return [d[20], d[24]].map((v) => [v & 255, v >> 8 & 255, v >> 16 & 255]); };
  const same = run(px(10, 200, 90), px(10, 200, 90)); ok(same.every((c) => [10, 200, 90].every((v, i) => Math.abs(v - c[i]) < 3)), 'one colour stays that colour', same);
  const [a, b] = run(px(0, 170, 0), px(170, 85, 0)); ok(a.every((v, i) => Math.abs(v - b[i]) < 8), 'two equally bright colours become one', [a, b]);
}
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
