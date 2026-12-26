// Builds Wallchart, the chart program: the maths it needs, the program and
// the tape, with three sheets of Ledger that have a chart.
// Run: node tools/wallchart.js   (after node tools/ledger.js)
'use strict';
const fs = require('fs'), path = require('path');
const { assemble } = require('./asm.js'), ledger = require('./ledger.js');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'tapes', 'wallchart');
// The maths of Ledger without roots and logarithms
function maths() {
  let s = ledger.maths().replace('tools/ledger.js', 'tools/wallchart.js');
  const cut = (a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error('float.inc has changed: ' + a); s = s.slice(0, i) + s.slice(j); };
  cut('; FA = (FA - 1) / (FU', '; FA = FA * FB'); cut('; FA = FA * P(FA^2)', '\nabs_hl:'); return s;
}
function build() {
  fs.writeFileSync(path.join(DIR, 'float.inc'), maths());
  const { image, symbols } = assemble(fs.readFileSync(path.join(DIR, 'wallchart.asm'), 'utf8'), { baseDir: DIR, fileName: 'wallchart.asm', fill: 0 });
  const end = symbols.get('codeend'); if (end > symbols.get('V')) throw new Error('too long: up to &' + end.toString(16)); if (symbols.get('WEND') > symbols.get('STACK') - 256) throw new Error('no room for the stack');
  return { program: image.slice(0x4c00, end), end, symbols };
}
const NAMES = ['CHIPS', 'HOUSE', 'TEA'];
const examples = () => ledger.examples().filter((x) => NAMES.includes(x[0]));
function main() {
  const b = build();
  fs.writeFileSync(path.join(DIR, 'wallchart.sym'), [...b.symbols].filter(([, v]) => typeof v === 'number').sort((x, y) => x[1] - y[1]).map(([k, v]) => (v & 0xffff).toString(16).toUpperCase().padStart(4, '0') + ' ' + k).join('\n') + '\n');
  const t = require('./spaceattack.js').writeTape(path.join(ROOT, 'tapes', 'wallchart'), DIR, 'CHARTS', null, b.program, 0x4c00, examples(), 'PROGRAM');
  console.log(`Wallchart: ${b.program.length} bytes, up to &${b.end.toString(16).toUpperCase()} (room to &${b.symbols.get('V').toString(16).toUpperCase()}); tape ${t.toFixed(0)} s`);
}
module.exports = { build, examples, DIR };
if (require.main === module) main();
