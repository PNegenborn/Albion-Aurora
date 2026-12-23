// Builds Copperplate, the word processor: the program, the example texts and
// the tape. Run: node tools/copper.js
'use strict';
const fs = require('fs'), path = require('path');
const { assemble } = require('./asm.js');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'tapes', 'copper');
function build() {
  const { image, symbols } = assemble(fs.readFileSync(path.join(DIR, 'copper.asm'), 'utf8'), { baseDir: DIR, fileName: 'copper.asm', fill: 0 });
  const end = symbols.get('codeend'); if (end > symbols.get('V')) throw new Error('too long: up to &' + end.toString(16));
  return { program: image.slice(0x5000, end), end, symbols };
}
const CODES = { b: 1, u: 2, w: 3, c: 5, r: 6, p: 12 };
const plain = (t) => t.replace(/\{(\w)\}/g, (_, c) => String.fromCharCode(CODES[c])).replace(/\r/g, '').replace(/\n/g, '\r').replace(/£/g, '`');
const file = (text, page = [64, 8, 56, 1, 0, 0]) => Uint8Array.from([...Buffer.from('COPP'), 1, ...page, 0, 0, 0, 0, 0, ...Buffer.from(plain(text), 'latin1'), 0]);
const TEXTS = require('./copper-texts.js');
const examples = () => Object.entries(TEXTS).map(([n, x]) => [n, file(x.text, x.page), 0x7500]);
function main() {
  const b = build();
  fs.writeFileSync(path.join(DIR, 'copper.sym'), [...b.symbols].filter(([, v]) => typeof v === 'number').sort((x, y) => x[1] - y[1]).map(([k, v]) => (v & 0xffff).toString(16).toUpperCase().padStart(4, '0') + ' ' + k).join('\n') + '\n');
  const t = require('./spaceattack.js').writeTape(path.join(ROOT, 'tapes', 'copper'), DIR, 'COPPER', null, b.program, 0x5000, examples(), 'PROGRAM');
  console.log(`Copperplate: ${b.program.length} bytes, up to &${b.end.toString(16).toUpperCase()} (room to &6E00); tape ${t.toFixed(0)} s`);
}
module.exports = { build, file, plain, examples, TEXTS, DIR };
if (require.main === module) main();
