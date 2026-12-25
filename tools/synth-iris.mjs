// Fits IRIS into the FPGA of the Olimex iCE40HX8K-EVB and works out the timing.
// Usage: node tools/synth-iris.mjs <folder> [seed]
// <folder> holds the tools and gets the results (iris.bin is for the flash of the board):
//   npm install --prefix <folder> @yowasp/yosys@0.66.1164 @yowasp/nextpnr-ice40
// Yosys 0.72 stops half-way in this form; 0.66 works.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url';
const dir = path.resolve(process.argv[2] || '.'), seed = process.argv[3] || '1', HW = path.join(import.meta.dirname, '..', 'hardware', 'iris');
const tool = (n) => import(pathToFileURL(path.join(dir, 'node_modules', '@yowasp', n, 'gen', 'bundle.js')));
let log = ''; const add = (b) => { if (b) log += Buffer.from(b).toString(); }, opt = { stdout: add, stderr: add };
const file = (n) => fs.readFileSync(path.join(HW, n)), step = async (f) => { try { return await f(); } catch (e) { console.log(log.split('\n').slice(-15).join('\n') + '\n' + e); process.exit(1); } };
const { runYosys } = await tool('yosys'), { runNextpnrIce40, runIcepack } = await tool('nextpnr-ice40');
const a = await step(() => runYosys(['-p', 'read_verilog iris.v iris_olimex.v; synth_ice40 -top iris_olimex -json o.json; check -assert'], { 'iris.v': file('iris.v'), 'iris_olimex.v': file('iris_olimex.v') }, opt));
log = '';
const b = await step(() => runNextpnrIce40(['--hx8k', '--package', 'ct256', '--freq', '14', '--seed', seed, '--json', 'o.json', '--pcf', 'p.pcf', '--asc', 'o.asc'], { 'o.json': a['o.json'], 'p.pcf': file('iris_olimex.pcf') }, opt));
fs.writeFileSync(path.join(dir, `iris-${seed}.log`), log);
console.log(log.split('\n').filter((l) => /ICESTORM_LC:|SB_IO:|SB_GB:|Max frequency|Max delay|Warning|ERROR/i.test(l)).filter((l, i, all) => all.lastIndexOf(l) === i).join('\n'));
if (runIcepack) { const c = await step(() => runIcepack(['o.asc', 'o.bin'], { 'o.asc': b['o.asc'] }, opt)); fs.writeFileSync(path.join(dir, 'iris.bin'), c['o.bin']); console.log('iris.bin', c['o.bin'].length, 'bytes'); }
