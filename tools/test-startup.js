// The start-up screen: every line of the moving bands has one colour, every
// band is four lines high, and the colour changes while the beam is outside
// the picture. Run: node tools/test-startup.js
'use strict';
const fs = require('fs'), path = require('path');
const Aurora = require('../emu/js/aurora.js'), Iris = require('../emu/js/iris.js');
const rom = new Uint8Array(fs.readFileSync(path.join(__dirname, '..', 'rom', 'aurora.rom')));
const FXON = 0x4031, W = Iris.WIDTH, TOP = (Iris.HEIGHT - 192) / 2, WHITE = 0xffffff;
let passed = 0, failed = 0;
const check = (name, ok, more) => { ok ? passed++ : failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${more ? ': ' + more : ''}`); };
for (const revision of [1, 2]) {
  const m = new Aurora(new Uint8Array(rom), { revision });
  let frames = 0, torn = 0, uneven = 0, lo = 999, hi = 0;
  const beam = m.iris.beam.bind(m.iris);
  m.iris.beam = (t) => {
    if (m.iris.changed & 2 && m.ram[FXON] && m.lineT < 192 * 224) { lo = Math.min(lo, t); hi = Math.max(hi, t); }
    beam(t);
  };
  for (let n = 0, settled = 0; n < 230; n++) {
    m.runFrame();
    if (!m.ram[FXON]) continue;
    if (settled++ < 2) continue;
    frames++;
    let last = -1;
    for (let y = 0; y < 192; y++) {
      const seen = new Set();
      for (let x = 40; x < 280; x++) { const c = m.iris.frame[(y + TOP) * W + x] & 0xffffff; if (c !== WHITE) seen.add(c); }
      if (seen.size > 1) torn++;
      const c = [...seen][0];
      if (c !== last && y % 4) uneven++;
      last = c;
    }
  }
  check(`revision ${revision}: the bands were there`, frames > 100, frames + ' frames');
  check(`revision ${revision}: one colour on every line`, torn === 0, torn + ' torn');
  check(`revision ${revision}: a new band only every fourth line`, uneven === 0, uneven + ' wrong');
  check(`revision ${revision}: the change falls outside the picture`, lo >= 128 && hi < 224, `T ${lo} to ${hi} of 224`);
}
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
