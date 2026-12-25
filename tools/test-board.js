// The whole main board in simulation (hardware/board), with the real ROM.
// Usage: node tools/test-board.js [--schematic] [--all] [--fast] [--skew] [--from n] [--frames n] [--phase 0-3] [--jobs n] [--png file] [--source dir]
// Needs Icarus Verilog, like test-iris.js.
//
// The emulator runs the ROM from power-on, with rubbish in both memories, and every bus cycle
// of the Z80 is written down. A Z80A by its pins plays them on the board. The board has to give
// the same bytes; at the end RAM and video RAM must be the same as in the emulator.
// It is done in stretches of frames, side by side: each begins with the state in which the one
// before must end. RAM and video RAM are compared there; registers and latches are taken from
// the emulator. So together they are as good as one run from power-on to Ready.
// One more stretch is a program of its own for what the ROM leaves alone while it starts: every
// port, and the RAM under the ROM. --from n --ports: that one too when a stretch is chosen.
// --schematic: not board.v, but the netlist KiCad made of the drawing, every chip by its pins.
// --spoil U16.2=U17.2 swaps two pins there, to see whether that is found.
// Without --all: the first frames and the last ones. --fast: quick chips in place of slow ones.
// --skew: slow chips, but /CAS quick while the address multiplexers are slow.
// --phase: how the slots of IRIS lie against the clock of the Z80; at power-on that is chance.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { spawn, execFileSync } = require('child_process');
const Aurora = require('../emu/js/aurora.js'), Iris = require('../emu/js/iris.js');
const ROOT = path.join(__dirname, '..'), FRAME = 69888, W = Iris.WIDTH, args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; }, has = (n) => args.includes('--' + n);
const BIN = fs.existsSync('C:/iverilog/bin/iverilog.exe') ? 'C:/iverilog/bin/' : '', SRC = opt('source', path.join(ROOT, 'hardware', 'board'));
const NET = has('schematic');
const PHASE = +opt('phase', 0);
const jobs = +opt('jobs', Math.max(1, Math.min(6, os.cpus().length - 2)));
const rom = new Uint8Array(fs.readFileSync(path.join(ROOT, 'rom', 'aurora.rom')));
const hex = (a, n = 2) => Array.from(a, (v) => v.toString(16).padStart(n, '0')).join('\n') + '\n', h = (v, n) => v.toString(16).padStart(n, '0');
const six = (p) => ((p & 255) / 85 << 4) | (((p >> 8) & 255) / 85 << 2) | ((p >> 16) & 255) / 85;

// ---- where the extra clocks of an instruction are (Z80 CPU user manual) ----
const LEN = [4, 3, 3, 4, 4, 7], M1 = 0, R = 1, WR = 2;
const unknown = new Set();
function place(c, total) {
  let left = total - c.reduce((s, x) => s + LEN[x.k], 0); if (left < 0) throw new Error('cycles do not fit: ' + JSON.stringify([c, total]));
  const add = (x, n) => { if (x && left >= n) { x.x += n; left -= n; } }, last = c[c.length - 1];
  const m = c.filter((x) => x.k === M1).map((x) => x.d), mem = c.filter((x) => x.k === R); let i = 0; while (m[i] === 0xdd || m[i] === 0xfd) i++;
  const idx = i > 0, op = m[i], m1 = c.filter((x) => x.k === M1)[i], op2 = m[i + 1], in_ = (...l) => l.includes(op); let known = c[0].k === 5;
  if (left === 0) known = true;
  else if (idx && op === 0xcb) { add(mem[1], 2); add(mem[2], 1); }
  else if (op === 0xcb) add(mem[0], 1);
  else if (op === 0xed) {
    const e = c.filter((x) => x.k === M1)[i + 1];
    if (op2 === 0x67 || op2 === 0x6f) add(mem[0], 4);
    else if (in_(0xed) && [0x47, 0x4f, 0x57, 0x5f].includes(op2)) add(e, 1);
    else if ((op2 & 0xc7) === 0x42) add(e, 7);
    else if (op2 >= 0xa0) { if ((op2 & 3) >= 2) add(e, 1); add(last, left); }
  } else if (idx && op === 0x36) add(mem[1], 2);
  else if (in_(0x34, 0x35)) { if (idx) { add(mem[0], 5); add(mem[1], 1); } else add(mem[0], 1); }
  else if (idx && ((op >= 0x40 && op < 0xc0 && ((op & 7) === 6 || (op & 0xf8) === 0x70)))) add(mem[0], 5);
  else if (op === 0x10) { add(m1, 1); add(last, 5); }
  else if (in_(0x18, 0x20, 0x28, 0x30, 0x38)) add(last, 5);
  else if ((op & 0xcf) === 0xc5 || (op & 0xc7) === 0xc7 || (op & 0xc7) === 0xc0) add(m1, 1);
  else if (op === 0xcd || (op & 0xc7) === 0xc4) add(mem[1], 1);
  else if (op === 0xe3) { add(mem[1], 1); add(last, 2); }
  else if ((op & 0xcf) === 0x09) add(m1, 7);
  else if ((op & 0xc7) === 0x03 || op === 0xf9) add(m1, 2);
  if (left) { unknown.add(m.map((v) => h(v, 2)).join(' ')); last.x += left; }
  // the high byte goes on the stack first
  if (c[0].k === 5 || (op & 0xcf) === 0xc5 || (op & 0xc7) === 0xc7 || op === 0xcd || (op & 0xc7) === 0xc4 || op === 0xe3) {
    const w = c.map((x, n) => [x, n]).filter(([x]) => x.k === WR).map(([, n]) => n);
    if (w.length === 2) { const [p, q] = w, t = { a: c[p].a, d: c[p].d }; c[p].a = c[q].a; c[p].d = c[q].d; c[q].a = t.a; c[q].d = t.d; }
  }
}

// ---- the emulator, with a pen at every pin ----
function machine() {
  const m = new Aurora(rom); let r = 1984; const rnd = () => ((r = (Math.imul(r, 1103515245) + 12345) >>> 0) >>> 16) & 255;
  for (let i = 0; i < 65536; i++) m.ram[i] = rnd(); for (let i = 0; i < 16384; i++) m.iris.vram[i] = rnd();
  const log = { on: false, lines: [], rows: [], ports: [], base: 0 }; m.log = log; let c = [], m1 = false; const cpu = m.cpu;
  const rd = m.read.bind(m), wr = m.write.bind(m), inp = m.input.bind(m), out = m.output.bind(m), fetch = cpu.fetchOp.bind(cpu), step = cpu.step.bind(cpu), draw = m.iris.renderLine.bind(m.iris);
  const put = (k, a, d) => c.push({ k, a, d, r: (cpu.i << 8) | cpu.r, x: 0 });
  m.read = (a) => { const d = rd(a); put(m1 ? M1 : R, a, d); return d; }; m.write = (a, v) => { put(WR, a, v); wr(a, v); };
  m.input = (p) => { const v = inp(p) & 255; put(3, p, v); return v; }; m.output = (p, v) => { put(4, p, v); if ((p & 0xfc) === 0x10) log.ports.push(log.now()); out(p, v); };
  cpu.fetchOp = () => { m1 = true; const v = fetch(); m1 = false; return v; };
  log.now = () => m.clock() - log.base;
  let prev = null;
  const flush = (accept) => { if (!prev) return; prev[prev.length - 1].f = accept ? 2 : prev.may ? 1 : 0; if (prev.on) for (const x of prev) log.lines.push(`${x.k} ${h(x.a, 4)} ${h(x.d, 2)} ${h(x.r, 4)} ${x.x} ${x.f || 0}`); prev = null; };
  // A Z80 looks at /INT when the last clock of an instruction starts. The emulator lets it see an
  // interrupt that came during that clock too; here it must have been there before, as on the board.
  let since = 0, low = false;
  const event = (name, at) => { const f = m.iris[name].bind(m.iris); m.iris[name] = (line) => { const was = m.iris.intLine; f(line); if (!was && m.iris.intLine) { since = m.frameCount * FRAME + at(line); low = true; } }; };
  event('frameInterrupt', () => 192 * 224); event('lineEnd', (line) => line * 224 + 128);
  cpu.step = () => {
    if (!m.iris.intLine) low = false; else if (!low) { low = true; since = m.clock(); }
    cpu.intLine = low && m.clock() - since >= 1;
    const accept = cpu.intLine && cpu.iff1 && !cpu.eiDelay; flush(accept); c = []; m1 = false;
    if (accept) put(5, cpu.pc, 0xff); else if (cpu.halted) { c.push({ k: 0, a: cpu.pc, d: rd(cpu.pc), r: (cpu.i << 8) | cpu.r, x: 0 }); }
    const t = step(); place(c, t); prev = c; prev.on = log.on; prev.may = cpu.iff1 && !cpu.eiDelay; return t;
  };
  m.iris.renderLine = (line) => { draw(line); const y = (line + 24) % 312; if (log.on && y < 240) log.rows[(m.frameCount * 312 + line) - log.base / 224] = Uint8Array.from(m.iris.frame.subarray(y * W, y * W + W), six); };
  log.flush = () => flush(false);
  return m;
}
function snapshot(m) {
  const s = new Array(64).fill(0), i = m.iris;
  for (let n = 0; n < 32; n++) s[n] = i.regs[n];
  Object.assign(s, { 32: i.addr, 33: i.latch, 34: +i.toggle, 35: i.readBuf, 36: i.regSel, 37: i.status, 38: i.sprNum, 48: m.romOn | m.expOn << 1 | m.capsLed << 2, 49: m.kbRow ?? 15, 50: (m.ay.sel ?? m.ay.reg ?? 0) & 15, 51: m.tape.level ? 1 : 0, 53: m.t });
  return { state: s, ram: Uint8Array.from(m.ram), vram: Uint8Array.from(i.vram), keys: Uint8Array.from(m.keyboard.rows) };
}
// The program: AY registers 13-0 written and read back; the ten rows of the keyboard; cassette,
// printer, system port, a port that is not there; 64 bytes to video RAM and back; 2 KB of ROM
// copied into the RAM under it, one byte there made different, the ROM off, and that RAM copied to &A000; the expansion bit
// without a cartridge; the ROM on again.
const PORTS = (`F3 21 00 90 16 0D  7A D3 30 87 87 87 82 C6 05 D3 31 DB 31 77 23 15 F2 06 80
  16 09  7A D3 20 DB 20 77 23 15 F2 1B 80  3E 03 D3 40 DB 40 77 23 AF D3 40
  3E 55 D3 50 DB 50 77 23 DB 00 77 23 DB 77 77 23
  AF D3 11 3E 60 D3 11 21 00 00 01 10 40 ED B3  AF D3 11 3E 20 D3 11 21 40 90 01 10 40 ED B2
  21 00 00 54 5D 01 00 08 ED B0  3E 5A 32 00 01
  AF D3 00 DB 00 32 94 90 21 00 00 11 00 A0 01 00 08 ED B0  3E 03 D3 00 DB 00 32 95 90
  3E 06 D3 00 3A 00 C0 32 90 90 DB 00 32 91 90  3E 01 D3 00 DB 00 32 92 90 3A 00 00 32 93 90  18 FE`).trim().split(/\s+/).map((s) => parseInt(s, 16));
const text = (v) => { let s = ''; for (let r = 0; r < 24; r++) { for (let c = 0; c < 40; c++) { const x = v[0x3800 + (r * 40 + c) * 2]; s += x >= 32 && x < 127 ? String.fromCharCode(x) : ' '; } s += '\n'; } return s; };

(async () => {
  const t0 = Date.now(), len = +opt('frames', has('all') ? 7 : 2), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'board-')); let ready = -1;
  { const m = machine(); while (ready < 0) { m.runFrame(); if (/^Ready/m.test(text(m.iris.vram))) ready = m.frameCount; if (m.frameCount > 600) throw new Error('the emulator never says Ready'); } }
  const starts = []; if (has('from')) starts.push(+opt('from')); else if (has('all')) for (let f = 0; f < ready + 2; f += len) starts.push(f); else starts.push(0, 24, 60, ready - 3, ready - 1, ready + 1);
  const cases = [], m = machine(), lastf = Math.max(...starts) + len;
  for (let f = 0; f < lastf; f++) {          // stretches may not overlap
    const s = cases.length ? cases[cases.length - 1] : null;
    if (s && !s.end && f === s.f + len) { m.log.flush(); close(s); }
    if (starts.includes(f)) { m.log.flush(); if (s && !s.end) close(s); Object.assign(m.log, { on: true, lines: [], rows: [], ports: [], base: f * FRAME }); cases.push({ f, ...snapshot(m) }); }
    m.runFrame();
  }
  m.log.flush(); close(cases[cases.length - 1]);
  if (!has('from') || has('ports')) {
    m.ram.set(PORTS, 0x8000); for (let i = 0; i < 10; i++) m.keyboard.rows[i] = 1 << (i % 8) | (i === 2 ? 0x20 : 0);   // one a row, and a ghost in row 5
    Object.assign(m.cpu, { pc: 0x8000, halted: false, iff1: 0, iff2: 0 });
    Object.assign(m.log, { on: true, lines: [], rows: [], ports: [], base: m.frameCount * FRAME }); cases.push({ f: m.frameCount, own: true, ...snapshot(m) });
    m.runFrame(); m.runFrame(); m.log.flush(); close(cases[cases.length - 1]);
    if (m.cpu.pc !== 0x8000 + PORTS.length - 2) throw new Error('the ports program did not come to its end: ' + h(m.cpu.pc, 4));
  }
  const boot = cases.filter((c) => !c.own).pop();
  function close(s) { s.end = snapshot(m); s.lines = m.log.lines; s.rows = m.log.rows; s.ports = m.log.ports; s.n = m.frameCount - s.f; m.log.on = false; }
  if (unknown.size) console.log('clocks not placed exactly:', [...unknown].join(', '));

  if (NET) console.log(`the schematic: ${require('./netlist-board.js').build(TMP, opt('spoil') && ((at) => { for (const s of opt('spoil').split(',')) { const [a, b] = s.split('='); [at[a], at[b]] = [at[b], at[a]]; } }))} nets`);
  const build = (cold) => { const o = path.join(TMP, cold ? 'cold.vvp' : 'warm.vvp'); execFileSync(BIN + 'iverilog', ['-g2005', ...(NET ? ['-DNETLIST', '-I', TMP] : []), '-I', SRC, '-s', 'board_tb', `-Pboard_tb.SLOW=${has('fast') ? 0 : 1}`, `-Pboard_tb.COLD=${cold ? 1 : 0}`, `-Pboard_tb.PHASE=${PHASE}`, `-Pboard_tb.SKEW=${has('skew') ? 1 : 0}`, '-o', o, path.join(ROOT, 'hardware', 'iris', 'iris.v'), path.join(SRC, 'board.v'), ...(NET ? [path.join(SRC, 'chips.v'), path.join(TMP, 'board-net.v')] : []), path.join(SRC, 'board_tb.v')], { stdio: 'pipe' }); return o; };
  const cold = build(true), warm = build(false); let failed = 0, next = 0, cycles = 0, reads = 0, ints = 0, lateAll = 0;
  const one = (c) => new Promise((done) => {
    const dir = path.join(TMP, 'f' + c.f); fs.mkdirSync(dir); const put = (n, d) => fs.writeFileSync(path.join(dir, n), d);
    put('rom.hex', hex(rom)); put('ram.hex', hex(c.ram)); put('vram.hex', hex(c.vram)); put('state.hex', hex(c.state, 4)); put('keys.hex', hex(c.keys)); put('bus.txt', c.lines.join('\n') + '\n');
    const p = spawn(BIN + 'vvp', ['-n', c.f ? warm : cold], { cwd: dir }); let out = ''; p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; }); p.on('error', (e) => done({ out: String(e), dir })); p.on('close', () => done({ out, dir }));
  });
  const same = (file, want) => { const v = fs.readFileSync(file, 'utf8').split(/\s+/).filter((s) => /^[0-9a-fx]{2}$/i.test(s)); let n = v.length === want.length ? 0 : 1, at = -1; for (let i = 0; i < want.length; i++) if (parseInt(v[i], 16) !== want[i]) { n++; if (at < 0) at = i; } return n ? `${n} bytes differ, first ${h(Math.max(at, 0), 4)}` : ''; };
  const worker = async () => {
    while (next < cases.length) {
      const c = cases[next++], { out, dir } = await one(c), r = /done cycles=(\d+) reads=(\d+) bad=(\d+) chips=(\d+) ints=(\d+) late=(\d+)/.exec(out), bad = [];
      if (!r) bad.push(out.trim().split('\n').slice(-6).join('\n       ')); else {
        if (+r[3] || +r[4] || +r[6]) bad.push(`${r[3]} wrong on the bus, ${r[4]} complaints of chips, ${r[6]} times /INT low too soon`, ...out.trim().split(/\r?\n/).slice(0, 8));
        cycles += +r[1]; reads += +r[2]; ints += +r[5]; lateAll += +r[6];
        const a = same(path.join(dir, 'ram.out'), c.end.ram), v = same(path.join(dir, 'vram.out'), c.end.vram); if (a) bad.push('RAM: ' + a); if (v) bad.push('video RAM: ' + v);
      }
      // the picture; lines during which the program writes to IRIS may differ
      let equal = 0, touched = 0, wrong = 0, pic = -1, last = 1e9; const hit = new Set(c.ports.flatMap((t) => [-1, 0, 1].map((d) => Math.floor(t / 224) + d))), rows = [];
      if (r) for (const l of fs.readFileSync(path.join(dir, 'pixels.txt'), 'utf8').split(/\r?\n/)) {
        const [y, p] = l.split(' '); if (!p) continue; if (+y < last) pic++; last = +y; const at = pic * 312 + 288 + +y, w = c.rows[at]; if (!w) continue;
        let v = /x|z/i.test(p) ? -1n : BigInt('0x' + p), ok = v >= 0n; const q = new Uint8Array(W); if (ok) for (let x = W - 1; x >= 0; x--) { q[x] = Number(v & 63n); if (q[x] !== w[x]) ok = false; v >>= 6n; }
        rows[+y] = q; if (ok) equal++; else if (hit.has(at)) touched++; else wrong++;
      }
      if (wrong) bad.push(`${wrong} lines of the picture differ`);
      if (r && !equal) bad.push('no picture');
      if (bad.length) failed++;
      console.log(`${bad.length ? 'FAIL' : 'ok  '} ${c.own ? 'all the ports' : `frames ${c.f}-${c.f + c.n - 1}`}: ${r ? `${r[1]} bus cycles, ${r[5]} interrupts, ${equal} picture lines the same${touched ? `, ${touched} touched` : ''}` : ''}${bad.map((s) => '\n       ' + s).join('')}`);
      if (has('png') && c === boot && rows.length) require('./spaceattack.js').png(opt('png'), W, 240, (x, y) => { const v = rows[y] ? rows[y][x] : 0; return [(v >> 4) * 85, (v >> 2 & 3) * 85, (v & 3) * 85]; });
      if (c === boot && r) { const v = Uint8Array.from(fs.readFileSync(path.join(dir, 'vram.out'), 'utf8').split(/\s+/).filter((s) => /^[0-9a-f]{2}$/i.test(s)).map((s) => parseInt(s, 16))); console.log(text(v).split('\n').filter((l) => l.trim()).map((l) => '     | ' + l.trimEnd()).join('\n')); }
    }
  };
  await Promise.all(Array.from({ length: jobs }, worker));
  if (!has('keep')) fs.rmSync(TMP, { recursive: true, force: true }); else console.log(TMP);
  console.log(`${cases.length - failed} of ${cases.length} stretches right (Ready comes in frame ${ready}); ${cycles} bus cycles, ${reads} bytes read, ${ints} interrupts; ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  process.exit(failed ? 1 : 0);
})();
