// The analogue part of the main board, as drawn in KiCad, in ngspice (tools/analog.py): levels, filters, sound,
// and the cassette: a program SAVEd by the ROM goes through a simulated recorder and the EAR circuit of the
// schematic, and the ROM has to LOAD what comes out.
// Usage: node tools/test-analog.js [--keep] [--only name]     (first: make-schematic.js --check, which writes the netlist)
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');
const Aurora = require('../emu/js/aurora.js'), CLOCK = 3500000, RATE = 44100;
const KICAD = process.env.KICAD || [path.join(process.env.LOCALAPPDATA || '', 'Programs/KiCad/10.0'), 'C:/Program Files/KiCad/10.0'].find((d) => fs.existsSync(path.join(d, 'bin/python.exe')));
if (!KICAD) throw new Error('KiCad 10 not found: set KICAD');
const python = (...a) => new Promise((ok) => { let out = ''; const p = spawn(path.join(KICAD, 'bin', 'python.exe'), [path.join(__dirname, 'analog.py'), ...a]); p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d)); p.on('close', (code) => ok({ code, out })); });
const rom = new Uint8Array(fs.readFileSync(path.join(__dirname, '..', 'rom', 'aurora.rom')));
const KEYBUF = 0x4003, KBHEAD = 0x4013, KBTAIL = 0x4014;
const Tape = require('../emu/js/tape.js');
const boot = () => { const m = new Aurora(rom, { tape: new Tape() }); for (let i = 0; i < 300; i++) m.runFrame(); return m; };
const type = (m, s) => { for (const ch of s.replace(/\n/g, '\r')) { while (((m.ram[KBHEAD] + 1) & 15) === m.ram[KBTAIL]) m.runFrame(); m.ram[KEYBUF + m.ram[KBHEAD]] = ch.charCodeAt(0); m.ram[KBHEAD] = (m.ram[KBHEAD] + 1) & 15; if (ch === '\r') { m.runFrame(); m.runFrame(); } } m.runFrame(); };
const text = (m) => { const l = []; for (let r = 0; r < 24; r++) { let s = ''; for (let c = 0; c < 40; c++) s += String.fromCharCode(m.iris.vram[0x3800 + (r * 40 + c) * 2]); l.push(s.trimEnd()); } return l.filter(Boolean); };
const until = (m, max) => { for (let f = 0; f < max; f++) { m.runFrame(); if (text(m).pop() === 'Ready' && !m.tape.motor) return true; } return false; };
const LINES = ['10 REM THE QUICK BROWN FOX 0123456789', '20 FOR I=1 TO 10:PRINT I*I;:NEXT', '30 DATA 0,255,170,85,&FF,&00', '40 PRINT "OUT OF THE EAR SOCKET"'];

// the recorder: head and earpiece amplifier. peak in volts, top and bottom in Hz, hum and hiss as a part of the peak, flutter
function recorder(pulses, o) {
  let n = 0; for (const p of pulses) n += p; const x = new Float32Array(Math.ceil((n / CLOCK + .1) * RATE)), dt = 1 / RATE; let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x40000000) - 1;
  let i = 0, left = pulses[0], level = o.invert ? -1 : 1, lp1 = 0, lp2 = 0, hp = 0, prev = 0, max = 0; const kl = 1 - Math.exp(-2 * Math.PI * o.top * dt), kh = Math.exp(-2 * Math.PI * o.bottom * dt);
  for (let k = 0; k < x.length; k++) {
    let step = dt * CLOCK * (1 + o.flutter * Math.sin(2 * Math.PI * 6 * k * dt)), sum = 0, rest = step;
    while (rest > 0 && i < pulses.length) { const d = Math.min(rest, left); sum += d * level; rest -= d; left -= d; if (left <= 0) { level = -level; left = pulses[++i] || 0; if (i === pulses.length) level = -level; } }
    const s = (sum + rest * level) / step;                  // after the last edge the level stays; the recorder lets it leak away
    lp1 += kl * (s - lp1); lp2 += kl * (lp1 - lp2); hp = kh * (hp + lp2 - prev); prev = lp2; x[k] = hp; max = Math.max(max, Math.abs(hp));
  }
  for (let k = 0; k < x.length; k++) x[k] = o.peak * (x[k] / max + o.hum * Math.sin(2 * Math.PI * 50 * k * dt) + o.hiss * rnd());
  return x;
}
const good = { peak: 1, top: 9000, bottom: 60, hum: 0, hiss: .01, flutter: .002, invert: false };
const CASES = [
  ['a good recorder, 1 V', 0, {}], ['the same at SPEED 1', 1, {}],
  ['very soft, 0.15 V', 0, { peak: .15 }], ['very loud, 6 V', 1, { peak: 6 }],
  ['a cheap one: 4 kHz, 5% hiss, 5% hum, 1.5% flutter', 0, { peak: .5, top: 4000, bottom: 150, hum: .05, hiss: .05, flutter: .015 }],
  ['upside down, 20% hum', 0, { peak: 2, invert: true, hum: .2 }],
];

(async () => {
  const t0 = Date.now(), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'analog-')); let failed = 0;
  const levels = python('levels').then((r) => { process.stdout.write(r.out.replace(/\r/g, '')); if (r.code) failed++; });
  const tapes = [0, 1].map((sp) => { const m = boot(); type(m, 'NEW\n'); for (const l of LINES) type(m, l + '\n'); if (sp) type(m, 'SPEED 1\n'); type(m, 'CLS\n'); m.tape.record(); type(m, 'SAVE "EAR"\n'); type(m, ' '); if (!until(m, 3000)) throw new Error('SAVE does not end: ' + text(m).join('|')); m.tape.stop(); return m.tape.pulses.slice(); });
  await levels;
  const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : '', jobs = CASES.map(([name, sp, o], n) => async () => {
    if (!name.includes(only)) return;
    const f = path.join(TMP, `c${n}`), pulses = tapes[sp]; fs.writeFileSync(f + '.f32', Buffer.from(recorder(pulses, { ...good, ...o }).buffer));
    const r = await python('ear', f + '.f32', String(RATE), f + '.txt'); let why = '';
    if (r.code) why = r.out; else {
      const e = fs.readFileSync(f + '.txt', 'utf8').split('\n').map(Number), m = boot(), p = [], [lo, hi] = r.out.split(' ').map(Number);
      e.forEach((t, i) => p.push(Math.max(1, Math.round((t - (i ? e[i - 1] : 0)) * CLOCK)))); m.tape.pulses = p; m.tape.rewind(); m.tape.play(); type(m, 'CLS\n'); type(m, 'LOAD "EAR"\n');
      if (!until(m, 2500)) why = 'no Ready: ' + text(m).slice(-3).join(' | '); else { type(m, 'CLS\n'); type(m, 'RUN\n'); for (let i = 0; i < 60; i++) m.runFrame(); const s = text(m).join(' '); if (!/OUT OF THE EAR SOCKET/.test(s) || !/149162536496481100/.test(s)) why = 'loaded wrongly: ' + s; }
      if (!why && (lo > .5 || hi < 2.7 || hi > 5.1)) why = `not a TTL signal: ${lo} to ${hi} V`;
      name += ` (${(pulses.reduce((a, b) => a + b) / CLOCK).toFixed(0)} s, ${e.length} edges, ${lo} to ${hi} V)`;
    }
    if (why) failed++; console.log(why ? `FAIL cassette, ${name}: ${why.slice(0, 400)}` : `ok   cassette, ${name}: LOAD and RUN`);
  });
  jobs.push(async () => { if (!'no tape'.includes(only)) return; // a tape with nothing on it, or a loose lead: 10 mV of hum and hiss may not look like a signal
    const x = new Float32Array(RATE * 2), f = path.join(TMP, 'quiet'); for (let k = 0; k < x.length; k++) x[k] = .007 * Math.sin(2 * Math.PI * 50 * k / RATE) + .003 * Math.sin(k * k);
    fs.writeFileSync(f + '.f32', Buffer.from(x.buffer)); const r = await python('ear', f + '.f32', String(RATE), f + '.txt'), n = +r.out.split(' ')[2]; if (r.code || !(n <= 1)) failed++;
    console.log((r.code || !(n <= 1) ? 'FAIL' : 'ok  ') + ` cassette, 10 mV of hum and hiss and no tape: ${r.code ? 'exit ' + r.code + ' ' + r.out.slice(0, 200) : n + ' edges'}`);
  });
  jobs.push(async () => { if (!'ripple'.includes(only)) return; // a slow signal with a ripple on it: without hysteresis every crossing would come several times
    const x = new Float32Array(RATE), f = path.join(TMP, 'ripple'); for (let k = 0; k < x.length; k++) x[k] = .1 * Math.sin(2 * Math.PI * 200 * k / RATE) + .015 * Math.sin(2 * Math.PI * 9000 * k / RATE);
    fs.writeFileSync(f + '.f32', Buffer.from(x.buffer)); const r = await python('ear', f + '.f32', String(RATE), f + '.txt'), n = +r.out.split(' ')[2], ok = !r.code && Math.abs(n - 400) < 5; if (!ok) failed++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} cassette, 400 crossings with a ripple on them: ${r.code ? 'exit ' + r.code + ' ' + r.out.slice(0, 200) : n + ' edges'}`);
  });
  const cores = Math.max(1, Math.min(8, Math.floor(os.cpus().length))); await Promise.all(Array.from({ length: cores }, async () => { while (jobs.length) await jobs.shift()(); }));
  if (process.argv.includes('--keep')) console.log(TMP); else fs.rmSync(TMP, { recursive: true, force: true });
  console.log(`${failed ? failed + ' FAILED' : 'all right'}; ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(failed ? 1 : 0);
})();
