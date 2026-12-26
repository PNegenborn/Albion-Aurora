// Tests for cartridges in the expansion slot: the ROM's autostart and the
// SC-1 test card. Run: node tools/test-cart.js
'use strict';
const fs = require('fs');
const path = require('path');
const Aurora = require('../emu/js/aurora.js');

const rom = new Uint8Array(fs.readFileSync(path.join(__dirname, '..', 'rom', 'aurora.rom')));
const card = new Uint8Array(fs.readFileSync(path.join(__dirname, '..', 'rom', 'carts', 'testcard.rom')));
let pass = 0, fail = 0;
function check(name, ok, info = '') {
  if (ok) pass++; else { fail++; console.log('FAIL ' + name + (info ? ': ' + info : '')); }
}
// the browser applies AY writes in the audio thread; here we apply them after each frame
const run = (m, n) => {
  for (let i = 0; i < n; i++) {
    m.runFrame();
    for (const [, r, v] of m.ay.pending) m.ay.apply(r, v);
    m.ay.pending.length = 0;
  }
};
const mapByte = (m, row, col) => m.iris.vram[0x3800 + (row * 32 + col) * 2];
const clock = (m) => {
  let s = '';
  for (let i = 0; i < 8; i++) { const g = mapByte(m, 19, 12 + i) >> 1; s += g === 10 ? ':' : String(g); }
  return s;
};

// an empty slot: BASIC as usual
{
  const m = new Aurora(rom);
  run(m, 300);
  check('empty slot starts BASIC', m.cpu.pc < 0x4000 && (m.iris.regs[0] & 3) === 0, 'pc ' + m.cpu.pc.toString(16));
}
// a cartridge without "AU": ignored, and switched off again
{
  const junk = new Uint8Array(16384).fill(0xff);
  const m = new Aurora(rom, { cartridge: junk });
  run(m, 300);
  check('cartridge without signature is ignored', (m.iris.regs[0] & 3) === 0 && m.expOn === 0);
}
// the test card
{
  const m = new Aurora(rom, { cartridge: card });
  run(m, 300);
  check('test card runs from the cartridge', m.cpu.pc >= 0xc000, 'pc ' + m.cpu.pc.toString(16));
  check('tile mode, picture on', m.iris.regs[0] === 0x05, m.iris.regs[0].toString(16));
  check('own palette', m.iris.regs[16 + 4] === 0x28 && m.iris.regs[16 + 15] === 0x27);
  check('no sprites', m.iris.vram[0x3e00] === 0xd0);
  const c1 = clock(m);
  run(m, 50 * 61);
  const c2 = clock(m);
  check('clock counts a minute', c2.slice(0, 5) === '00:01' && c2.slice(6) === String(+c1.slice(6) + 1).padStart(2, '0'), c1 + ' -> ' + c2);
  check('tone silent at the start', m.ay.regs[8] === 0 && m.ay.regs[0] === 109);
  m.keyboard.press('Space'); run(m, 3); m.keyboard.release('Space'); run(m, 3);
  check('SPACE switches the tone on', m.ay.regs[8] === 12);
  m.keyboard.press('Space'); run(m, 3); m.keyboard.release('Space'); run(m, 3);
  check('SPACE switches it off again', m.ay.regs[8] === 0);
}
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
