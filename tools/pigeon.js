// Builds Pigeonhole, the card index: the program, the example boxes, the
// letter INVITE and the tape. Run: node tools/pigeon.js
'use strict';
const fs = require('fs'), path = require('path');
const { assemble } = require('./asm.js'), copper = require('./copper.js');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'tapes', 'pigeon');
function build() {
  const { image, symbols } = assemble(fs.readFileSync(path.join(DIR, 'pigeon.asm'), 'utf8'), { baseDir: DIR, fileName: 'pigeon.asm', fill: 0 });
  const end = symbols.get('codeend'); if (end > symbols.get('V')) throw new Error('too long: up to &' + end.toString(16)); if (symbols.get('VEND') > symbols.get('STACK') - 256) throw new Error('no room for the stack');
  return { program: image.slice(0x5000, end), end, symbols };
}
function box({ fields, sort = 0, cards }) {
  const out = [...Buffer.from('CARD'), 1, fields.length, sort, 0];
  for (let i = 0; i < 8; i++) { const n = fields[i] || ''; if (n.length > 10) throw new Error(n); out.push(...Buffer.from(n.padEnd(11, '\0'))); }
  for (const c of cards) { const b = []; for (let i = 0; i < 8; i++) { const v = c[i] || ''; if (v.length > 27) throw new Error('too long: ' + v); b.push(...Buffer.from(v), 0); } out.push(b.length + 1, ...b); }
  out.push(0); return Uint8Array.from(out);
}
const BOXES = require('./pigeon-boxes.js');
const examples = () => [...Object.entries(BOXES.boxes).map(([n, x]) => [n, box(x), 0x7c80]), ['INVITE', copper.file(BOXES.INVITE.text, BOXES.INVITE.page), 0x7500]];
function main() {
  const b = build();
  fs.writeFileSync(path.join(DIR, 'pigeon.sym'), [...b.symbols].filter(([, v]) => typeof v === 'number').sort((x, y) => x[1] - y[1]).map(([k, v]) => (v & 0xffff).toString(16).toUpperCase().padStart(4, '0') + ' ' + k).join('\n') + '\n');
  const t = require('./spaceattack.js').writeTape(path.join(ROOT, 'tapes', 'pigeon'), DIR, 'PIGEON', null, b.program, 0x5000, examples(), 'PROGRAM');
  console.log(`Pigeonhole: ${b.program.length} bytes, up to &${b.end.toString(16).toUpperCase()} (room to &6C00); tape ${t.toFixed(0)} s`);
}
module.exports = { build, box, examples, BOXES, DIR };
if (require.main === module) main();
