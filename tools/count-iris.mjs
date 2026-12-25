// Counts IRIS in gates, as a gate array of the eighties would need them: one gate = one
// two-input NAND = four transistors.
// Usage: node tools/count-iris.mjs <folder> [iris.v]      (<folder>: see synth-iris.mjs)
// The costs are the usual ones for CMOS cells, not those of one maker. "lean" counts
// transistors; "careful" is what a library of whole cells would come to.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const dir = path.resolve(process.argv[2] || '.'), src = process.argv[3] || path.join(import.meta.dirname, '..', 'hardware', 'iris', 'iris.v');
//             lean careful  function
const CELLS = { IV: [0.5, 1, '!A'], BUF: [1, 1, 'A'], ND2: [1, 1, '!(A*B)'], NR2: [1, 1, '!(A+B)'], ND3: [1.5, 2, '!(A*B*C)'], NR3: [1.5, 2, '!(A+B+C)'],
  ND4: [2, 2, '!(A*B*C*D)'], NR4: [2, 2, '!(A+B+C+D)'], AO21: [1.5, 2, '!((A*B)+C)'], OA21: [1.5, 2, '!((A+B)*C)'], AO22: [2, 2, '!((A*B)+(C*D))'],
  OA22: [2, 2, '!((A+B)*(C+D))'], EO: [2.5, 3, '(A*!B)+(!A*B)'], EN: [2.5, 3, '(A*B)+(!A*!B)'], MUX: [2.5, 3, '(A*!S)+(B*S)'] };
const STORE = { latch: [3, 4], 'flip-flop': [6, 7], 'clock gate': [3, 4] };
const lib = `library(ga) {\n${Object.entries(CELLS).map(([n, [, area, f]]) => `cell(${n}) { area: ${area}; ${[...new Set(f.match(/[A-DS]/g))].map((p) => `pin(${p}) { direction: input; }`).join(' ')} pin(Y) { direction: output; function: "${f}"; } }`).join('\n')}\n}\n`;
// small rather than fast: a pixel lasts 143 ns
const ABC = process.env.ABC || '+strash;ifraig;scorr;dc2;dc2;dch,-f;map,-a;topo';
let log = ''; const add = (b) => { if (b) log += Buffer.from(b).toString(); };
const { runYosys } = await import(pathToFileURL(path.join(dir, 'node_modules', '@yowasp', 'yosys', 'gen', 'bundle.js')));
let out; try {
  out = await runYosys(['-p', `read_verilog -DIRIS_LATCHES iris.v; synth -flatten -top iris; setattr -unset init w:*; delete t:$scopeinfo; dffunmap -srst-only; dfflegalize -cell $_DFF_P_ x -cell $_DFFE_PP_ x -cell $_DLATCH_P_ x; opt_expr; opt_merge; opt_clean; abc -liberty ga.lib -script ${ABC}; opt_clean; write_json o.json`],
    { 'iris.v': fs.readFileSync(src), 'ga.lib': lib }, { stdout: add, stderr: add });
} catch (e) { console.log(log.split('\n').slice(-12).join('\n'), String(e)); process.exit(1); }
const o = out['o.json'], cells = Object.values(JSON.parse(typeof o === 'string' ? o : Buffer.from(o).toString()).modules.iris.cells);
const n = {}, gates = new Set(); let other = 0;
for (const c of cells) {
  if (CELLS[c.type]) n[c.type] = (n[c.type] || 0) + 1;
  else if (/^\$_DLATCH/.test(c.type)) n.latch = (n.latch || 0) + 1;
  else if (/^\$_DFF/.test(c.type)) { n['flip-flop'] = (n['flip-flop'] || 0) + 1; if (c.connections.E) gates.add(String(c.connections.E)); }
  else { if (!other++) console.log('not counted:', c.type); }
}
n['clock gate'] = gates.size;
const sum = (set, k) => Object.keys(set).reduce((t, c) => t + (n[c] || 0) * set[c][k], 0);
console.log(Object.entries(n).map(([c, k]) => `${c} ${k}`).join(', '));
console.log(`logic ${sum(CELLS, 0)} - ${sum(CELLS, 1)}, memory ${sum(STORE, 0)} - ${sum(STORE, 1)}`);
console.log(`together ${sum(CELLS, 0) + sum(STORE, 0)} (lean) - ${sum(CELLS, 1) + sum(STORE, 1)} (careful) gates`);
process.exit(other ? 1 : 0);
