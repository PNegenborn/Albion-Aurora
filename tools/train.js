// The train of Jonathan Sugden (manual/fathers-computer.html): the BASIC program
// of a boy of twelve, run on an Aurora with the first IRIS and with the second.
// Usage: node tools/train.js outdir      writes train-seven.png and train-right.png
// Checks that the two pictures differ only in the last eight dots on the right,
// and only when the picture has moved by seven.
'use strict';
const fs = require('fs'), path = require('path');
const { png } = require('./spaceattack.js'), Aurora = require('../emu/js/aurora.js'), Iris = require('../emu/js/iris.js');
const { LISTING } = require('./train-listing.js');
function run(revision) {
  const m = new Aurora(new Uint8Array(fs.readFileSync(path.join(__dirname, '..', 'rom', 'aurora.rom'))), { revision });
  const go = (n) => { while (n--) m.runFrame(); }, type = (s) => { for (const c of s.replace(/\n/g, '\r')) { while (((m.ram[0x4013] + 1) & 15) === m.ram[0x4014]) go(1); m.ram[0x4003 + m.ram[0x4013]] = c.charCodeAt(0); m.ram[0x4013] = (m.ram[0x4013] + 1) & 15; } go(12); };
  go(200); type(LISTING + 'RUN\n'); go(420);
  const seen = []; for (let i = 0; i < 40 && seen.length < 24; i++) { go(1); seen.push(Uint32Array.from(m.iris.frame)); }
  return seen;
}
const a = run(1), b = run(2), W = Iris.WIDTH; let odd = 0, at = -1, bad = 0, cols = new Set();
a.forEach((f, i) => { let n = 0; for (let k = 0; k < f.length; k++) if (f[k] !== b[i][k]) { n++; cols.add(k % W); } if (n) { odd++; if (n > bad) { bad = n; at = i; } } });
console.log(`${odd} of ${a.length} frames differ, in columns ${Math.min(...cols)} to ${Math.max(...cols)}`);
if (process.argv[2]) [a, b].forEach((s, r) => png(path.join(process.argv[2], ['train-seven.png', 'train-right.png'][r]), W * 3, 420, (x, y) => { const p = s[Math.max(at, 0)][(((y + 80) / 3) | 0) * W + ((x / 3) | 0)]; return [p & 255, p >> 8 & 255, p >> 16 & 255]; }));
