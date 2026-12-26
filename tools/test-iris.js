// Compares IRIS in Verilog (hardware/iris/iris.v) with the emulator, dot by dot.
// Usage: node tools/test-iris.js [name ...] [--jobs n] [--keep] [--latches] [--source iris.v]
//   --latches: with the latches of the gate array in place of the flip-flops of the FPGA
// Needs Icarus Verilog (C:\iverilog\bin, or iverilog on the path).
//
// Three kinds of cases:
//   noise-*  random video RAM and registers, in every mode: every dot must be the same
//   bus-*    a processor that reads and writes as fast as a Z80 can, in the picture
//   the rest real programs: the emulator runs one, every port access is written down
//            and played back to the chip at the same T-state
// The emulator draws a whole line at its start; the chip draws while the beam moves.
// So a line in which the program changes something may differ. Those lines are counted
// ("touched"); any other line that differs is a fault.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn, execFileSync } = require('child_process');
const Aurora = require('../emu/js/aurora.js'), Iris = require('../emu/js/iris.js');
const ROOT = path.join(__dirname, '..'), HW = path.join(ROOT, 'hardware', 'iris');
const BIN = fs.existsSync('C:/iverilog/bin/iverilog.exe') ? 'C:/iverilog/bin/' : '';
const FRAME = 69888, W = Iris.WIDTH;
const args = process.argv.slice(2);
let latches = false, source = path.join(HW, 'iris.v');
let jobs = Math.max(1, Math.min(6, os.cpus().length - 2)), keep = false; const only = [];
for (let i = 0; i < args.length; i++) { if (args[i] === '--jobs') jobs = +args[++i]; else if (args[i] === '--keep') keep = true; else if (args[i] === '--latches') latches = true; else if (args[i] === '--source') source = args[++i]; else only.push(args[i]); }

const random = (seed) => () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296;
const six = (p) => ((p & 255) / 85 << 4) | (((p >> 8) & 255) / 85 << 2) | ((p >> 16) & 255) / 85;

// ---- what the emulator does ----
// A case: { state, events: [T, kind (0 write, 1 read), port, data], rows, frames, end }
// rows[frame * 312 + line] = the colours of that line of the canvas
function snapshot(iris) {
  const s = new Array(64).fill(0);
  for (let i = 0; i < 16; i++) { s[i] = iris.regs[i]; s[16 + i] = iris.regs[16 + i]; }
  s[32] = iris.addr; s[33] = iris.latch; s[34] = +iris.toggle; s[35] = iris.readBuf; s[36] = iris.regSel; s[37] = iris.status; s[38] = iris.sprNum;
  for (let i = 0; i < 8; i++) s[40 + i] = iris.prevTail[i];
  return { regs: s, vram: Uint8Array.from(iris.vram) };
}
// The simulation is slow, so the chip joins in at line 240 of the first picture, just
// before the part that is compared: the state is taken there.
const JOIN = 240, T_JOIN = JOIN * 224;
function watch(iris, c) {
  const rows = c.rows, draw = iris.renderLine.bind(iris); let n = 0;
  iris.renderLine = (line) => { if (n === JOIN) c.state = snapshot(iris); draw(line); const y = (line + 24) % 312; if (y < 240) rows[n] = Uint8Array.from(iris.frame.subarray(y * W, y * W + W), six); n++; };
}
// a list of accesses on the chip alone, with the timing of aurora.js
function play(iris, events, frames) {
  const c = { events, rows: [], frames }; watch(iris, c); let e = 0;
  const until = (t) => { for (; e < events.length && events[e][0] < t; e++) { const v = events[e]; if (v[1]) v[3] = iris.read(v[2]); else iris.write(v[2], v[3]); } };
  for (let f = 0; f < frames; f++) for (let line = 0; line < 312; line++) {
    const t0 = (f * 312 + line) * 224;
    if (line === 192) iris.frameInterrupt();
    iris.renderLine(line); until(t0 + 128); if (line < 192) iris.lineEnd(line); until(t0 + 224);
  }
  c.vram = iris.vram; return c;
}
// a running machine: write down what its program does
function record(m, frames) {
  const c = { events: [], rows: [], frames }, f0 = m.frameCount; watch(m.iris, c);
  const inp = m.input.bind(m), out = m.output.bind(m), now = () => (m.frameCount - f0) * FRAME + m.t;
  m.input = (p) => { const v = inp(p); if ((p & 0xfc) === 0x10) c.events.push([now(), 1, p & 3, v]); return v; };
  m.output = (p, v) => { if ((p & 0xfc) === 0x10) c.events.push([now(), 0, p & 3, v]); out(p, v); };
  for (let i = 0; i < frames; i++) m.runFrame();
  c.vram = m.iris.vram; return c;
}

// ---- the cases ----
function noise(mode, seed, more = {}) {
  const r = random(seed), iris = new Iris(more.revision || 2);
  for (let i = 0; i < 16384; i++) iris.vram[i] = r() * 256;
  for (let i = 0; i < 16; i++) iris.regs[16 + i] = r() * 64;
  iris.regs[0] = mode | 4 | (more.r0 || 0);    // free bits stay 0, as they read
  iris.regs[1] = r() * 16; iris.regs[2] = r() * 256; iris.regs[3] = r() * 256; iris.regs[4] = r() * 128;
  iris.regs[6] = more.scroll === undefined ? r() * 256 : more.scroll; iris.regs[7] = r() * 256; iris.regs[8] = r() * 192; iris.regs[9] = r() * 4;
  if (more.crowd) for (let s = 0; s < 32; s++) { const a = ((iris.regs[4] & 127) << 7) + s * 4; iris.vram[a] = (more.crowd * s + r() * 9) & 255; if (iris.vram[a] === 0xd0) iris.vram[a]++; }
  if (more.end !== undefined) iris.vram[((iris.regs[4] & 127) << 7) + more.end * 4] = 0xd0;
  // look at the flags after each picture, and count from there
  const ev = []; for (let f = 0; f < 2; f++) { const t = (f * 312 + 240) * 224; ev.push([t, 1, 1, 0], [t + 40, 0, 2, 10], [t + 80, 1, 3, 0], [t + 120, 0, 2, 15], [t + 160, 1, 3, 0]); }
  return play(iris, ev, 2);
}
// every register written and read back, over and over, while the picture is drawn: the
// palette has one way out, which the picture and the processor share
function registers(mode, seed) {
  const c0 = noise(mode, seed, { crowd: 6, scroll: 0x35 }), iris = new Iris(2), r = random(seed), ev = [];
  iris.vram.set(c0.vram); c0.state.regs.slice(0, 32).forEach((v, i) => { iris.regs[i] = v; });
  let t = 100; const put = (k, p, d, dt) => { ev.push([t, k, p, d]); t += dt; };
  while (t < FRAME * 1.9) { const n = [0, 1, 2, 3, 4, 6, 7, 8, 9, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31][r() * 26 | 0]; put(0, 2, n, 13 + (r() * 9 | 0)); put(1, 3, 0, 13 + (r() * 9 | 0)); }
  return play(iris, ev, 2);
}
function bus(mode, seed) {
  const r = random(seed), iris = new Iris(2), ev = [];
  for (let i = 0; i < 16384; i++) iris.vram[i] = r() * 256;
  iris.regs[0] = mode | 4; iris.regs[4] = 3; for (let s = 0; s < 32; s++) iris.vram[0x180 + s * 4] = s * 7;
  let t = 50; const put = (k, p, d, dt) => { ev.push([t, k, p, d]); t += dt; };
  while (t < FRAME * 1.1) {
    const n = 1 + (r() * 24 | 0), w = r() < 0.5, at = r() * 16384 | 0;
    put(0, 1, at & 255, 18); put(0, 1, at >> 8 | (w ? 0x40 : 0), 18);
    for (let i = 0; i < n; i++) put(w ? 0 : 1, 0, r() * 256 | 0, 16);
    if (r() < 0.2) { put(0, 2, 16 + r() * 16 | 0, 12); put(0, 3, r() * 64 | 0, 12); put(1, 3, 0, 12); }
  }
  return play(iris, ev, 2);
}
const rom = new Uint8Array(fs.readFileSync(path.join(ROOT, 'rom', 'aurora.rom')));
const buf = new Float32Array(441);
const run = (m, n) => { for (let i = 0; i < n; i++) { m.runFrame(); m.ay.render(buf, buf.length, 22050); } };
function type(m, text) { for (const c of text) { while (((m.ram[0x4013] + 1) & 15) === m.ram[0x4014]) run(m, 1); m.ram[0x4003 + m.ram[0x4013]] = c.charCodeAt(0); m.ram[0x4013] = (m.ram[0x4013] + 1) & 15; } }
const boot = (n) => { const m = new Aurora(rom); run(m, n); return record(m, 2); };
const basic = (text, n) => { const m = new Aurora(rom); run(m, 200); type(m, text); run(m, n); return record(m, 2); };
function game(name, org, n, again = 0) {
  const m = new Aurora(rom); run(m, 200);
  type(m, `HIMEM &${org.toString(16).toUpperCase()}\r`); run(m, 5);
  m.ram.set(fs.readFileSync(path.join(ROOT, 'tapes', name, 'game.bin')), org); type(m, `CALL &${org.toString(16).toUpperCase()}\r`); run(m, 100);
  for (const k of ['Space', 'ArrowRight']) { m.keyboard.press(k); run(m, 6); m.keyboard.release(k); run(m, 6); }
  run(m, n);
  if (again) { m.keyboard.press('Space'); run(m, 6); m.keyboard.release('Space'); run(m, again); }   // past a second page
  return record(m, 2);
}
const org = (name) => { const l = /CALL\s*&([0-9A-F]+)/i.exec(fs.readFileSync(path.join(ROOT, 'tapes', name, 'loader.bas'), 'latin1')); return parseInt(l[1], 16); };
const CASES = {
  'noise-text': () => noise(0, 11), 'noise-tiles': () => noise(1, 12), 'noise-hi': () => noise(2, 13), 'noise-lo': () => noise(3, 14),
  'noise-crowd': () => noise(1, 15, { crowd: 5 }), 'noise-double': () => noise(1, 16, { crowd: 6, r0: 16 }), 'noise-column': () => noise(3, 17, { r0: 8, crowd: 7 }),
  'noise-end': () => noise(1, 18, { crowd: 6, end: 9 }), 'noise-none': () => noise(2, 19, { end: 0 }),
  'noise-scroll7': () => noise(1, 21, { scroll: 0x57 }), 'noise-scroll8': () => noise(1, 22, { scroll: 0x58, crowd: 5 }),
  'noise-rev1': () => ({ ...noise(1, 23, { scroll: 0x9f, revision: 1, crowd: 5 }), revision: 1 }), 'noise-rev1-ok': () => ({ ...noise(1, 24, { scroll: 0x9e, revision: 1 }), revision: 1 }),
  ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((n) => [`noise-fine${n}`, () => noise(1, 40 + n, { scroll: 0xa8 + n, crowd: 4 + n, r0: n & 1 ? 16 : 0 })])),
  'noise-hi-crowd': () => noise(2, 47, { crowd: 5 }), 'noise-lo-double': () => noise(3, 48, { crowd: 6, r0: 16 }),
  'read-tiles': () => registers(1, 51), 'read-text': () => registers(0, 52), 'read-hi': () => registers(2, 53),
  'bus-text': () => bus(0, 31), 'bus-tiles': () => bus(1, 32), 'bus-lo': () => bus(3, 33),
  'aurora-effect': () => boot(60), ready: () => boot(300),
  'basic-lines': () => basic('MODE 2:FOR I=0 TO 250 STEP 9:PLOT 0,0:DRAW I,190:NEXT\r', 260), 'basic-circle': () => basic('MODE 3:CIRCLE 64,96,40\r', 100),
  spaceattack: () => game('spaceattack', org('spaceattack'), 260), hopit: () => game('hopit', org('hopit'), 200), chipshop: () => game('chipshop', org('chipshop'), 200),
  bluejax: () => game('bluejax', org('bluejax'), 200, 250), underglass: () => game('underglass', org('underglass'), 200), astroman: () => game('astroman', org('astroman'), 300),
};
// the picture switched off: border everywhere
CASES['noise-off'] = () => { const i = new Iris(2), r = random(20); for (let k = 0; k < 16384; k++) i.vram[k] = r() * 256; i.regs[0] = 1; i.regs[1] = 9; return play(i, [[240 * 224, 1, 1, 0], [552 * 224, 1, 1, 0]], 2); };

// ---- the chip ----
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'iris-'));
const hex = (a, n) => Array.from(a, (v) => v.toString(16).padStart(n, '0')).join('\n') + '\n';
function simulate(name, c) {
  const dir = path.join(TMP, name); fs.mkdirSync(dir);
  fs.writeFileSync(path.join(dir, 'vram.hex'), hex(c.state.vram, 2)); fs.writeFileSync(path.join(dir, 'state.hex'), hex(c.state.regs, 4));
  const end = c.frames * FRAME - 40 * 224;     // after the last line of the last picture
  c.events = c.events.filter((e) => e[0] >= T_JOIN && e[0] < end);
  fs.writeFileSync(path.join(dir, 'events.txt'), c.events.concat([[end + 400, 2, 0, 0]]).map((e) => `${(e[0] - T_JOIN) * 4} ${e[1]} ${e[2]} ${e[3]}`).join('\n') + '\n');
  return new Promise((done) => {
    const p = spawn(BIN + 'vvp', ['-n', path.join(TMP, `rev${c.revision || 2}.vvp`)], { cwd: dir }); let out = '';
    p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; }); p.on('error', (e) => done({ out: String(e), dir })); p.on('close', () => done({ out, dir }));
  });
}
function compare(c, { out, dir }) {
  const say = [], bad = (s) => say.push(s);
  if (!out.includes('done errors=0')) bad('simulation: ' + out.trim().split('\n').slice(0, 3).join(' | '));
  let same = 0, touched = 0, wrong = 0, first = null;
  const seen = fs.readFileSync(path.join(dir, 'pixels.txt'), 'utf8').trim().split(/\r?\n/).filter(Boolean);
  // which lines did the program meddle with? palette and border: while it is drawn;
  // the rest: from the search for its sprites on. sel follows the register that is chosen
  const meddled = new Set(); let sel = c.state.regs[36];
  for (const [t, k, p, d] of c.events) {
    if (k === 0 && p === 2) sel = d & 31;
    if (k !== 0 || p === 1 || p === 2) continue;
    const quick = p === 3 && (sel >= 16 || sel === 1);
    for (let l = Math.floor(t / 224) - 1; l <= Math.floor(t / 224) + 1; l++) if (t + 12 >= l * 224 - (quick ? 32 : 96) && t <= l * 224 + 150) meddled.add(l);
  }
  let last = 1e9, picture = -1; const ROWS = 240 * (c.frames - 1); let count = 0;
  for (const row of seen) {
    const [ys, h] = row.split(' '), y = +ys; if (y < last) picture++; last = y;
    const at = picture * 312 + 288 + y, want = c.rows[at]; if (!want) continue; count++;
    const bits = BigInt('0x' + (/[^0-9a-f]/i.test(h) ? '0' : h)); let diff = /[^0-9a-f]/i.test(h) ? 0 : -1;
    if (diff < 0) { let v = bits; for (let x = W - 1; x >= 0; x--) { if (Number(v & 63n) !== want[x]) diff = x; v >>= 6n; } }
    if (diff < 0) same++; else if (meddled.has(at)) touched++; else { wrong++; if (!first) first = `line ${(y - 24 + 312) % 312}, x ${diff - 32}`; }
  }
  if (count < ROWS) bad(`only ${count} of ${ROWS} lines seen`);
  if (wrong) bad(`${wrong} lines differ, first ${first}`);
  // what the processor read
  const reads = fs.readFileSync(path.join(dir, 'reads.txt'), 'utf8').trim().split(/\r?\n/).filter(Boolean).map((l) => l.split(' ')); const want = c.events.filter((e) => e[1] === 1); let rbad = 0, rfirst = null;
  // sprite flags come up in the course of a line: only sure below the picture, if nobody looked earlier
  const early = new Set(want.filter((e) => e[2] === 1 && Math.floor(e[0] / 224) % 312 < 193).map((e) => Math.floor(e[0] / FRAME)));
  want.forEach((e, i) => { const f = Math.floor(e[0] / FRAME), l = Math.floor(e[0] / 224) % 312, unsure = l > 309 || l < 193 || early.has(f); const mask = e[2] === 1 && unsure ? 0xcf : 0xff; if (!reads[i] || ((parseInt(reads[i][2], 16) ^ e[3]) & mask) || /x/i.test(reads[i][2])) { rbad++; rfirst = rfirst || `${e} got ${reads[i]}`; } });
  if (rbad) bad(`${rbad} of ${want.length} reads differ: ${rfirst}`);
  if (fs.existsSync(path.join(dir, 'vram.out')) && c.events.length) {
    const v = fs.readFileSync(path.join(dir, 'vram.out'), 'utf8').split(/\s+/).filter((s) => /^[0-9a-fx]{2}$/i.test(s)); const image = Uint8Array.from(c.state.vram);
    // the accesses that were played, once more, for the memory they must leave
    let a = c.state.regs[32], la = c.state.regs[33], tg = !!c.state.regs[34];
    for (const [, k, p, d] of c.events) { if (p === 0) { if (!k) image[a] = d; a = (a + 1) & 0x3fff; } else if (p === 1) { if (k) tg = false; else if (!tg) { la = d; tg = true; } else { tg = false; a = la | (d & 63) << 8; if (!(d & 64)) a = (a + 1) & 0x3fff; } } }
    let n = 0; for (let i = 0; i < 16384; i++) if (parseInt(v[i], 16) !== image[i]) n++;
    if (n) bad(`${n} bytes of video RAM differ`);
  }
  return { say, text: `${same} lines the same${touched ? `, ${touched} touched` : ''}, ${c.events.filter((e) => !e[1]).length} writes, ${want.length} reads` };
}

(async () => {
  for (const rev of [1, 2]) execFileSync(BIN + 'iverilog', ['-g2005', ...(latches ? ['-DIRIS_LATCHES'] : []), '-s', 'iris_tb', `-Piris_tb.REVISION=${rev}`, '-o', path.join(TMP, `rev${rev}.vvp`), source, path.join(HW, 'iris_tb.v')], { stdio: 'pipe' });
  const names = Object.keys(CASES).filter((n) => !only.length || only.some((o) => n.startsWith(o))); let next = 0, failed = 0; const t0 = Date.now();
  const worker = async () => {
    while (next < names.length) {
      const name = names[next++], c = CASES[name](), r = compare(c, await simulate(name, c));
      if (r.say.length) failed++;
      console.log(`${r.say.length ? 'FAIL' : 'ok  '} ${name}: ${r.text}${r.say.map((s) => '\n       ' + s).join('')}`);
    }
  };
  await Promise.all(Array.from({ length: jobs }, worker));
  if (keep) console.log(TMP); else fs.rmSync(TMP, { recursive: true, force: true });
  console.log(`${names.length - failed} of ${names.length} right, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  process.exit(failed ? 1 : 0);
})();
