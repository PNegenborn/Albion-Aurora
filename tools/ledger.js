// Builds Ledger, the spreadsheet: its own copy of the maths library, the
// program, the example sheets and the tape.
// Run: node tools/ledger.js
'use strict';
const fs = require('fs'), path = require('path');
const { assemble } = require('./asm.js');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'tapes', 'ledger');

// The maths of BASIC without what a sheet does not need. The ROM calls fb_load
// with a RST; here it is an ordinary CALL.
function maths() {
  let s = fs.readFileSync(path.join(ROOT, 'rom', 'float.asm'), 'utf8').replace(/\r/g, '');
  const cut = (a, b) => { const i = s.indexOf(a), j = b ? s.indexOf(b) : s.length; if (i < 0 || j < i) throw new Error('float.asm has changed: ' + a); s = s.slice(0, i) + s.slice(j); };
  cut('; FA = SIN(FA)', '; FA = LOG(FA)'); cut('; FA = a random number', '; ---- keeping numbers');
  cut('; ---- keeping numbers', null);
  let c = fs.readFileSync(path.join(ROOT, 'rom', 'fpconst.asm'), 'utf8').replace(/\r/g, '');
  const i = c.indexOf('; SIN:'), j = c.indexOf('; LOG:'); c = c.slice(0, i) + c.slice(j);
  return '; Made by tools/ledger.js from rom/float.asm and rom/fpconst.asm. Do not edit.\n' + s.replace(/rst RST_FB_LOAD/g, 'call fb_load').replace(/call push_fa\b/g, 'call pushfa').replace(/call pop_fa\b/g, 'call popfa')
    + `\nabs_hl: bit 7,h\n        ret z\nneg_hl: xor a\n        sub l\n        ld l,a\n        sbc a,a\n        sub h\n        ld h,a\n        ret\nret_int: xor a\n        ld (VTYPE),a\n        ret\nret_num: ld a,1\n        ld (VTYPE),a\n        ret\n` + require('./fpconst.js').ONE_HALF + c;
}
function build() {
  fs.writeFileSync(path.join(DIR, 'float.inc'), maths());
  const { image, symbols } = assemble(fs.readFileSync(path.join(DIR, 'ledger.asm'), 'utf8'), { baseDir: DIR, fileName: 'ledger.asm', fill: 0 });
  const end = symbols.get('codeend'); if (end > 0x7a00) throw new Error('too long: up to &' + end.toString(16));
  return { program: image.slice(0x5000, end), end, symbols };
}

// ---- sheets, as Ledger keeps them ----
// cells: { A1: 'text', B2: ['=A1*2', format] }; numbers in the 5 bytes of BASIC
const num = (x) => { if (!x) return [0, 0, 0, 0, 0]; const s = x < 0; x = Math.abs(x); let e = Math.floor(Math.log2(x)) + 1, m = Math.round(x / 2 ** (e - 32)); if (m >= 2 ** 32) { m /= 2; e++; } return [m & 255, m >>> 8 & 255, m >>> 16 & 255, (m >>> 24 & 127) | (s ? 128 : 0), e + 128]; };
const value = (b) => (b[4] ? (b[3] & 128 ? -1 : 1) * ((b[3] | 128) * 2 ** 24 + b[2] * 65536 + b[1] * 256 + b[0]) * 2 ** (b[4] - 160) : 0);
const FORM = { m: 0x13, 0: 1, 1: 2, 2: 3, '%': 9, '%1': 10, ',': 0x81, l: 0x20, r: 0x40, c: 0x60, 'm,': 0x93 };
// chart: [kind, range, turned], for Wallchart: it is kept behind the widths
const KIND = { bars: 1, heaps: 2, lines: 3, pie: 4 };
function sheet(cells, widths = {}, chart) {
  const out = [...Buffer.from('LEDG'), 1, 0, 0, ...Array.from({ length: 26 }, (_, i) => widths[String.fromCharCode(65 + i)] || 9)]; if (chart) { const m = /^([A-Z])(\d+):([A-Z])(\d+)$/.exec(chart[1]); out.push(KIND[chart[0]], m[2] - 1, m[1].charCodeAt(0) - 65, m[4] - 1, m[3].charCodeAt(0) - 65, chart[2] ? 1 : 0); } while (out.length < 40) out.push(0);
  for (const [at, c] of Object.entries(cells)) {
    const [text, f] = [].concat(c), t = String(text), m = /^-?`?(\d+\.?\d*|\.\d+)(%?)$/.exec(t), form = f === undefined ? 0 : FORM[f]; if (form === undefined) throw new Error('format ' + f);
    const type = t === '' ? 0 : t[0] === '=' ? 3 : m ? 2 : 1, v = type === 2 ? (t[0] === '-' ? -1 : 1) * m[1] / (m[2] ? 100 : 1) : 0;
    out.push(12 + t.length, at.charCodeAt(0) - 65, at.slice(1) - 1, type, form, 0, ...num(v), ...Buffer.from(t, 'latin1'), 0);
  }
  out.push(0); return Uint8Array.from(out);
}

const EXAMPLES = require('./ledger-sheets.js');
let built = null;          // once is enough: a test asks for hundreds of sheets
// Ledger itself works the formulas out, so that Wallchart finds the answers
function worked(bytes) {
  const Z80 = require('../emu/js/z80.js'), { program, symbols } = (built = built || build()), mem = new Uint8Array(65536); mem.set(program, 0x5000); mem.set(bytes, 0x9400);
  const cpu = new Z80({ read: (a) => mem[a], write: (a, v) => { mem[a] = v; }, input: () => 0xff, output: () => {}, intVector: () => 0xff });
  for (const n of ['findend', 'recalc']) { cpu.sp = 0x7efe; mem[0x7efe] = 0; mem[0x7eff] = 0x46; cpu.pc = symbols.get(n); while (cpu.pc !== 0x4600) cpu.step(); }
  return mem.slice(0x9400, 0x9400 + bytes.length);
}
const examples = () => Object.entries(EXAMPLES).map(([n, x]) => [n, worked(sheet(x.cells, x.widths, x.chart)), 0x9400]);
function main() {
  const b = build();
  fs.writeFileSync(path.join(DIR, 'ledger.sym'), [...b.symbols].filter(([, v]) => typeof v === 'number').sort((x, y) => x[1] - y[1]).map(([k, v]) => (v & 0xffff).toString(16).toUpperCase().padStart(4, '0') + ' ' + k).join('\n') + '\n');
  const t = require('./spaceattack.js').writeTape(path.join(ROOT, 'tapes', 'ledger'), DIR, 'LEDGER', null, b.program, 0x5000, examples(), 'PROGRAM');
  console.log(`Ledger: ${b.program.length} bytes, up to &${b.end.toString(16).toUpperCase()} (room to &7A00); tape ${t.toFixed(0)} s`);
}
module.exports = { build, maths, worked, sheet, num, value, examples, EXAMPLES, DIR };
if (require.main === module) main();
