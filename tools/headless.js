// Run the Aurora without a browser and save the screen as a PNG.
// Usage: node tools/headless.js [frames] [out.png] [--type "text"] [--keys "text"] [--at frame] [--cart name]
// --type presses keys on the matrix (letters, digits and a few signs);
// --keys puts any text straight into the keyboard buffer (\n = RETURN).
'use strict';
const fs = require('fs');
const path = require('path');
const Aurora = require('../emu/js/aurora.js');
const Iris = require('../emu/js/iris.js');
const Keyboard = require('../emu/js/keyboard.js');

const args = process.argv.slice(2);
let frames = 300, out = 'screen.png', typeText = null, keysText = null, typeAt = 200, cart = null;
const pos = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--type') typeText = args[++i];
  else if (args[i] === '--keys') keysText = args[++i].replace(/\\n/g, '\r');
  else if (args[i] === '--at') typeAt = +args[++i];
  else if (args[i] === '--cart') cart = args[++i];
  else pos.push(args[i]);
}
if (pos[0]) frames = +pos[0];
if (pos[1]) out = pos[1];

const rom = fs.readFileSync(path.join(__dirname, '..', 'rom', 'aurora.rom'));
const m = new Aurora(new Uint8Array(rom), {
  cartridge: cart ? new Uint8Array(fs.readFileSync(path.join(__dirname, '..', 'rom', 'carts', cart + '.rom'))) : null,
});

// keys to type: each character pressed for 3 frames, released for 3
const charKey = {};
'abcdefghijklmnopqrstuvwxyz'.split('').forEach(c => { charKey[c] = ['Key' + c.toUpperCase()]; charKey[c.toUpperCase()] = ['ShiftLeft', 'Key' + c.toUpperCase()]; });
'0123456789'.split('').forEach(c => { charKey[c] = ['Digit' + c]; });
Object.assign(charKey, { ' ': ['Space'], '\n': ['Enter'], '.': ['Period'], ',': ['Comma'], '"': ['ShiftLeft', 'Digit2'], '\b': ['Backspace'] });
const script = [];
if (typeText) {
  let f = typeAt;
  for (const c of typeText.replace(/\\n/g, '\n')) {
    const keys = charKey[c];
    if (!keys) throw new Error('cannot type ' + JSON.stringify(c));
    script.push([f, 'down', keys]); script.push([f + 3, 'up', keys]); f += 6;
  }
}

const t0 = Date.now();
for (let f = 0; f < frames; f++) {
  for (const [at, what, keys] of script) if (at === f) keys.forEach(k => what === 'down' ? m.keyboard.press(k) : m.keyboard.release(k));
  if (keysText && f >= typeAt) {
    while (keysText.length && ((m.ram[0x4013] + 1) & 15) !== m.ram[0x4014]) {
      m.ram[0x4003 + m.ram[0x4013]] = keysText.charCodeAt(0);
      m.ram[0x4013] = (m.ram[0x4013] + 1) & 15;
      keysText = keysText.slice(1);
    }
  }
  m.runFrame();
}
const ms = Date.now() - t0;

// PNG, 8 bit RGB
const zlib = require('zlib');
const W = Iris.WIDTH, H = Iris.HEIGHT;
const raw = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y++) {
  raw[y * (W * 3 + 1)] = 0;
  for (let x = 0; x < W; x++) {
    const p = m.iris.frame[y * W + x], o = y * (W * 3 + 1) + 1 + x * 3;
    raw[o] = p & 255; raw[o + 1] = (p >> 8) & 255; raw[o + 2] = (p >> 16) & 255;
  }
}
const crcTable = [];
for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcTable[n] = c >>> 0; }
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
};
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
const c = m.cpu;
console.log(`${frames} frames in ${ms} ms (${(frames / 50.08 / (ms / 1000)).toFixed(1)}x real time); PC=&${c.pc.toString(16)} SP=&${c.sp.toString(16)} IM=${c.im} IFF=${c.iff1}`);
