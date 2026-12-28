// Builds Formby, the FORTRAN of the Aurora: what it uses of the ROM, its copy
// of the maths, the names of the language, the example programs and the tape.
// Run: node tools/formby.js
'use strict';
const fs = require('fs'), path = require('path');
// Only what has changed is written: tests that run side by side read these files.
const keep = (f, t) => { if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== t) fs.writeFileSync(f, t); };
const { assemble } = require('./asm.js');
const blaise = require('./blaise.js'), { pack } = require('./forge.js');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'tapes', 'formby');

// ---- the statements: the word, what kind (see stmt in compiler.asm), the code ----
const KEYWORDS = [['PROGRAM', 1], ['SUBROUTINE', 1, 's_sub'], ['FUNCTION', 1, 's_func'], ['BLOCK', 1], ['INTEGER', 6], ['REAL', 6], ['LOGICAL', 6], ['CHARACTER', 6, 's_char'], ['DOUBLE', 6],
  ['DIMENSION', 2, 's_dim'], ['PARAMETER', 2, 's_param'], ['COMMON', 2], ['IMPLICIT', 2], ['EXTERNAL', 2], ['SAVE', 2], ['DATA', 4], ['FORMAT', 5],
  ['IF', 4], ['THEN', 4, 's_odd'], ['ELSE', 4], ['ELSEIF', 4], ['ENDIF', 4], ['DO', 4], ['WHILE', 4, 's_odd'], ['ENDDO', 4], ['END', 4],
  ['CONTINUE', 3], ['GOTO', 3], ['GO', 3], ['CALL', 3], ['RETURN', 3], ['STOP', 3], ['WRITE', 3], ['PRINT', 3], ['READ', 3]];
// ---- what is there already: functions and subroutines ----
const T = { int: 'Y_INT', real: 'Y_REAL', char: 'Y_CHAR' };
// how: 1 a real number, 2 any number becomes this type, 3 any number and it stays that, 4 two of them,
// 5 two or more, 6 a whole number, 7 nothing, 8 two real ones, 9 CHAR, 10 ICHAR
const F = (n, how, type, real, int) => [n, 'N_FUN', T[type], how, real || 0, int || 0], P = (n, args, code) => [n, 'N_SUB', 0, args, code, 0];
const NAMES = [
  F('ABS', 3, 'real', 'rt_rabs', 'abs_hl'), F('IABS', 3, 'int', 'rt_rabs', 'abs_hl'), F('SQRT', 1, 'real', 'fa_sqr'), F('SIN', 1, 'real', 'fa_sin'), F('COS', 1, 'real', 'fa_cos'), F('TAN', 1, 'real', 'fa_tan'), F('ATAN', 1, 'real', 'fa_atn'), F('ATAN2', 8, 'real', 'rt_atan2'),
  F('EXP', 1, 'real', 'fa_exp'), F('LOG', 1, 'real', 'fa_log'), F('ALOG', 1, 'real', 'fa_log'), F('LOG10', 1, 'real', 'rt_log10'), F('ALOG10', 1, 'real', 'rt_log10'),
  F('INT', 2, 'int', 'fa_to_int'), F('IFIX', 2, 'int', 'fa_to_int'), F('NINT', 2, 'int', 'rt_round'), F('REAL', 2, 'real', 0, 'fa_from_int'), F('FLOAT', 2, 'real', 0, 'fa_from_int'),
  F('MOD', 4, 'int', 'rt_rmod', 'rt_mod'), F('AMOD', 4, 'real', 'rt_rmod', 'rt_mod'), ...['MAX', 'MAX0', 'AMAX1'].map((n) => F(n, 5, 'int', 'rt_rmax', 'rt_max')), ...['MIN', 'MIN0', 'AMIN1'].map((n) => F(n, 5, 'int', 'rt_rmin', 'rt_min')),
  F('CHAR', 9, 'char'), F('ICHAR', 10, 'int'), F('KEY', 7, 'int', 'rt_key'), F('TIME', 7, 'int', 'rt_time'), F('RAN', 7, 'real', 'rt_ran'), F('RANDOM', 6, 'int', 'rt_random'), F('PEEK', 6, 'int', 'rt_peek'), F('INP', 6, 'int', 'rt_inp'),
  P('CLS', 0, 'rt_cls'), P('MODE', 1, 'rt_mode'), P('AT', 2, 'rt_at'), P('COLOUR', 2, 'rt_colour'), P('INK', 1, 'rt_ink'), P('BORDER', 1, 'rt_border'), P('PALETTE', 2, 'rt_pal'), P('PLOT', 2, 'rt_plot'), P('DRAW', 2, 'rt_draw'), P('CIRCLE', 3, 'rt_circle'),
  P('SOUND', 4, 'rt_sound'), P('PAUSE', 1, 'rt_pause'), P('POKE', 2, 'rt_poke'), P('OUT', 2, 'rt_outp')];
const tables = () => '; Made by tools/formby.js. Do not edit.\nt_kw:\n' + KEYWORDS.map(([k, kind, code]) => `        db ${k.length},${kind}\n        dw ${code || 's_' + k.toLowerCase()}\n        db "${k}"\n`).join('') + '        db 0\n' +
  NAMES.map(([n, kind, type, how, a, b], i) => `${i ? 'q' + i : 't_std'}: dw ${i + 1 < NAMES.length ? 'q' + (i + 1) : 0}\n        db ${kind},${type},${how}\n        dw ${a}\n        db 0\n        dw ${b},0\n        db ${n.length},"${n}"\n`).join('');

function build() {
  const out = (n, s) => keep(path.join(DIR, n), s), by = (s) => s.replace(/tools\/blaise\.js/g, 'tools/formby.js');
  out('rom.inc', by(blaise.rom())); out('float.inc', by(blaise.maths())); out('tables.inc', tables());
  const { image, symbols } = assemble(fs.readFileSync(path.join(DIR, 'formby.asm'), 'utf8'), { baseDir: DIR, fileName: 'formby.asm', fill: 0 });
  const end = symbols.get('codeend');
  out('formby.sym', [...symbols].sort((a, b) => a[1] - b[1]).map(([k, v]) => (v & 0xffff).toString(16).toUpperCase().padStart(4, '0') + ' ' + k).join('\n') + '\n');
  return { program: image.slice(0x5000, end), runtime: image.slice(0x5000, symbols.get('rt_last')), end, symbols };
}
const TXT = build.TXT = 0xb600, EXAMPLES = ['hello', 'primes', 'tea', 'ripple'];
const examples = () => EXAMPLES.map((f) => [f.toUpperCase(), pack(fs.readFileSync(path.join(DIR, f + '.for'), 'utf8')), TXT]);
function main() {
  const b = build(), ex = [...examples(), ['RUNTIME', b.runtime, 0x5000]];
  const t = require('./spaceattack.js').writeTape(path.join(DIR, '..', 'formby'), DIR, 'FORMBY', null, b.program, 0x5000, ex, 'FORTRAN');
  console.log(`Formby: ${b.program.length} bytes, up to &${b.end.toString(16).toUpperCase()}, of which ${b.runtime.length} to run; tape ${t.toFixed(0)} s`);
}
module.exports = { build, examples, pack, KEYWORDS, NAMES, TXT, DIR };
if (require.main === module) main();
