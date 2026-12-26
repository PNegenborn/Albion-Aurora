// Listens to Low Tide by looking at the sound chip: do the voices breathe, does
// nothing jump, are there bells, is it never the same twice, is it silent after SPACE?
// Run: node tools/test-lowtide.js [--seed 0] [--trace]
'use strict';
const fs = require('fs'), path = require('path');
const Aurora = require('../emu/js/aurora.js'), Tape = require('../emu/js/tape.js');
const seed = +(process.argv[process.argv.indexOf('--seed') + 1] || 0) || 0, ROOT = path.join(__dirname, '..');
let good = 0, bad = 0; const ok = (c, what, got) => { if (c) good++; else { bad++; console.log('FAIL ' + what, JSON.stringify(got)); } };
const rom = new Uint8Array(fs.readFileSync(path.join(ROOT, 'rom', 'aurora.rom')));

function listen(wait, frames) {
  const t = new Tape(); t.loadATB(fs.readFileSync(path.join(ROOT, 'tapes', 'lowtide.atb'))); const m = new Aurora(rom, { tape: t }), r = m.ram;
  const run = (n) => { while (n--) m.runFrame(); }, type = (s) => { for (const c of s) { r[0x4003 + r[0x4013]] = c === '\n' ? 13 : c.charCodeAt(0); r[0x4013] = (r[0x4013] + 1) & 15; run(6); } };
  run(200 + wait); t.play(); type('LOAD ""\n'); run(10); let g = 0; while (t.motor) { run(1); if (++g > 60000) throw new Error('LOAD does not end'); } run(10); type('RUN\n'); run(150);
  const log = []; for (let i = 0; i < frames; i++) { run(1); const a = m.ay.written; log.push([a[0] | a[1] << 8, a[2] | a[3] << 8, a[4] | a[5] << 8, a[7] & 0x3f, a[8], a[9], a[10], a[6]]); }
  return { m, run, log };
}
const { m, run, log } = listen(seed * 37, 9000), other = listen(seed * 37 + 11, 1500).log;
const Hz = (p) => 1750000 / 16 / p;
for (const v of [0, 1]) {
  const vol = log.map((l) => l[4 + v]), per = log.map((l) => l[v]);
  ok(Math.max(...vol) >= 9 - v && Math.max(...vol) <= 12, `voice ${v} swells`, Math.max(...vol));
  let step = 0, loud = 0, rounds = 0, was = 0; for (let i = 1; i < vol.length; i++) { step = Math.max(step, Math.abs(vol[i] - vol[i - 1])); if (Math.abs(per[i] - per[i - 1]) > 40 && vol[i] > 1 && vol[i - 1] > 1) loud++; if (vol[i] > 3 && !was) { rounds++; was = 1; } if (!vol[i]) was = 0; }
  ok(step <= 1, `voice ${v} never jumps`, step); ok(!loud, `voice ${v} only changes its note in silence`, loud); ok(rounds >= 6, `voice ${v} breathes`, rounds);
  console.log(`voice ${v}: ${rounds} breaths in 3 minutes, ${Math.round(Hz(Math.max(...per.slice(50))))} to ${Math.round(Hz(Math.min(...per.slice(50))))} Hz`);
}
const bells = []; for (let i = 1; i < log.length; i++) if (log[i][6] === 16 && log[i - 1][6] !== 16) bells.push(i);
const gaps = bells.slice(1).map((b, i) => (b - bells[i]) / 50); ok(bells.length > 12, 'bells', bells.length);
const wind = log.filter((l) => l[6] < 16 && l[6] > 0).length / log.length, silent = log.filter((l) => !l[4] && !l[5] && !l[6]).length / log.length;
ok(wind > 0.2, 'wind', wind); ok(log.every((l) => l[6] < 9 || l[6] === 16), 'the wind stays soft'); ok(silent < 0.1, 'never long silent', silent);
ok(log.every((l) => (l[6] === 16 ? l[3] === 0x38 || l[3] === 0x1c : l[3] === 0x1c || l[3] === 0x38)), 'nobody else touches the mixer');
ok(log.slice(0, 1500).some((l, i) => l.join() !== other[i].join()), 'another evening, another tide');
console.log(`${bells.length} bells, ${Math.min(...gaps)} to ${Math.max(...gaps)} s apart; wind ${Math.round(wind * 100)}%, silence ${Math.round(silent * 100)}% of the time`);
m.keyboard.press('Space'); run(60); m.keyboard.release('Space'); run(20); const a = m.ay.written; ok(!a[8] && !a[9] && !a[10], 'silence after SPACE', [a[8], a[9], a[10]]);
if (process.argv.includes('--trace')) for (let i = 0; i < 9000; i += 150) console.log(i / 50, log[i].join(' '));
console.log(`${good} passed, ${bad} failed`); process.exitCode = bad ? 1 : 0;
