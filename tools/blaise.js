// Builds Blaise, the Pascal of the Aurora: what it uses of the ROM, its copy of
// the maths, the names of the language, the example programs and the tape.
// Run: node tools/blaise.js
'use strict';
const fs = require('fs'), path = require('path');
const { assemble } = require('./asm.js');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'tapes', 'blaise');
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8').replace(/\r/g, '');

// ---- the ROM: variables, and the few routines that Blaise calls ----
const CELLS = ['FRAMES', 'KEYBUF', 'KBHEAD', 'KBTAIL', 'CURX', 'CURY', 'ATTR', 'SHIFTS', 'ESCFLAG', 'MODEREG', 'RNDSEED', 'PALBASE', 'SMODE', 'TCOLS', 'GCOL', 'GX', 'GY', 'SNDN', 'FA', 'FB', 'MQ', 'FX', 'FT', 'FU', 'VTYPE', 'STRLEN', 'STRPTR', 'TMP', 'DEXP'];
const ROUTINES = { R_PRINT: 'print_char', R_GETKEY: 'get_key', R_POPKEY: 'pop_key', R_RND: 'rnd16', R_MODE: 'set_mode', R_CLS: 'cls', R_GXY: 'set_gxy', R_PSET: 'pset', R_NOTE: 'queue_note' };
function rom() {
  const sym = Object.fromEntries(read('rom', 'aurora.sym').split('\n').filter(Boolean).map((l) => { const [a, n] = l.trim().split(/\s+/); return /^[0-9A-F]{4}$/i.test(a) ? [n, parseInt(a, 16)] : [a, parseInt(n, 16)]; }));
  const img = fs.readFileSync(path.join(ROOT, 'rom', 'aurora.rom'));
  const at = (n) => { if (sym[n] === undefined) throw new Error('the ROM has no ' + n); return sym[n]; };
  const hex = (n) => '&' + n.toString(16).toUpperCase().padStart(4, '0');
  const draw = at('do_draw') + 3; if (img[draw - 3] !== 0xcd || img[draw] !== 0xfd) throw new Error('DRAW has changed');
  let c = at('do_circle'); while (!(img[c] === 0xd1 && img[c + 1] === 0xed && img[c + 2] === 0x53)) if (++c > at('do_circle') + 30) throw new Error('CIRCLE has changed');
  return '; Made by tools/blaise.js from rom/aurora.sym. Do not edit.\n' + CELLS.map((n) => `${n} equ ${hex(at(n))}\n`).join('') + Object.entries(ROUTINES).map(([k, n]) => `${k} equ ${hex(at(n))}\n`).join('') + `R_DRAW equ ${hex(draw)}\nR_CIRCLE equ ${hex(c)}\n`;
}
// ---- the maths of BASIC, sines and all ----
function maths() {
  let s = read('rom', 'float.asm');
  const cut = (a, b) => { const i = s.indexOf(a), j = b ? s.indexOf(b) : s.length; if (i < 0 || j < i) throw new Error('float.asm has changed: ' + a); s = s.slice(0, i) + s.slice(j); };
  cut('; FA = a random number', '; ---- keeping numbers'); cut('; ---- keeping numbers', null);
  return '; Made by tools/blaise.js from rom/float.asm and rom/fpconst.asm. Do not edit.\n' + s.replace(/rst RST_FB_LOAD/g, 'call fb_load').replace(/call push_fa\b/g, 'call pushfa').replace(/call pop_fa\b/g, 'call popfa') +
    '\nabs_hl: bit 7,h\n        ret z\nneg_hl: xor a\n        sub l\n        ld l,a\n        sbc a,a\n        sub h\n        ld h,a\n        ret\nret_int: xor a\n        ld (VTYPE),a\n        ret\nret_num: ld a,1\n        ld (VTYPE),a\n        ret\n' + require('./fpconst.js').ONE_HALF + read('rom', 'fpconst.asm');
}

// ---- the language ----
const KEYWORDS = ['BEGIN', 'END', 'IF', 'THEN', 'ELSE', 'WHILE', 'DO', 'REPEAT', 'UNTIL', 'FOR', 'TO', 'DOWNTO', 'CASE', 'OF', 'VAR', 'CONST', 'TYPE', 'PROCEDURE', 'FUNCTION', 'ARRAY', 'RECORD', 'AND', 'OR', 'NOT', 'DIV', 'MOD', 'IN', 'PROGRAM'];
const T = { int: 'y_int', char: 'y_char', bool: 'y_bool', real: 'y_real' };
// name, kind, type, value, more, still more
const F = (n, how, type, code, int) => [n, 'N_STDF', T[type], code, how, int || 0], P = (n, args, code) => [n, 'N_STD', 0, 'h_ints', args, code];
const NAMES = [
  ...[['INTEGER', 'int'], ['CHAR', 'char'], ['BOOLEAN', 'bool'], ['REAL', 'real']].map(([n, t]) => [n, 'N_TYPE', T[t], 0, 0, 0]),
  ['TRUE', 'N_CONST', T.bool, 1, 0, 0], ['FALSE', 'N_CONST', T.bool, 0, 0, 0], ['MAXINT', 'N_CONST', T.int, 32767, 0, 0], ['PI', 'N_CONST', T.real, 'fp_pi', 0, 0],
  F('ABS', 4, 'real', 'rt_rabs', 'abs_hl'), F('SQR', 4, 'real', 'rt_rsqr', 'rt_isqr'), F('SQRT', 2, 'real', 'fa_sqr'), F('SIN', 2, 'real', 'fa_sin'), F('COS', 2, 'real', 'fa_cos'), F('ARCTAN', 2, 'real', 'fa_atn'), F('LN', 2, 'real', 'fa_log'), F('EXP', 2, 'real', 'fa_exp'),
  F('TRUNC', 2, 'int', 'fa_to_int'), F('ROUND', 2, 'int', 'rt_round'), F('ODD', 1, 'bool', 'rt_odd'), F('ORD', 3, 'int', 0), F('CHR', 1, 'char', 'rt_chr'), F('SUCC', 5, 'int', 'rt_succ'), F('PRED', 5, 'int', 'rt_pred'),
  F('RANDOM', 1, 'int', 'rt_random'), F('PEEK', 1, 'int', 'rt_peek'), F('INP', 1, 'int', 'rt_inp'), F('KEY', 0, 'char', 'rt_key'), F('TIME', 0, 'int', 'rt_time'),
  ['WRITE', 'N_STD', 0, 'h_write', 0, 0], ['WRITELN', 'N_STD', 0, 'h_writeln', 0, 0], ['READ', 'N_STD', 0, 'h_read', 0, 0], ['READLN', 'N_STD', 0, 'h_readln', 0, 0],
  P('HALT', 0, 'rt_end'), P('CLS', 0, 'rt_cls'), P('MODE', 1, 'rt_mode'), P('AT', 2, 'rt_at'), P('COLOUR', 2, 'rt_colour'), P('INK', 1, 'rt_ink'), P('BORDER', 1, 'rt_border'), P('PALETTE', 2, 'rt_pal'), P('PLOT', 2, 'rt_plot'), P('DRAW', 2, 'rt_draw'), P('CIRCLE', 3, 'rt_circle'),
  P('SOUND', 4, 'rt_sound'), P('PAUSE', 1, 'rt_pause'), P('POKE', 2, 'rt_poke'), P('OUT', 2, 'rt_outp')];
const tables = () => '; Made by tools/blaise.js. Do not edit.\n' + KEYWORDS.map((k, i) => `K_${k} equ ${128 + i}\n`).join('') +
  't_kw:\n' + KEYWORDS.map((k) => `        db ${k.length},K_${k},"${k}"\n`).join('') + '        db 0\n' +
  NAMES.map(([n, kind, type, value, a, b], i) => `${i ? 'q' + i : 't_std'}: dw ${i + 1 < NAMES.length ? 'q' + (i + 1) : 0}\n        db ${kind}\n        dw ${type},${value}\n        db ${a}\n        dw ${b}\n        db ${n.length},"${n}"\n`).join('');

function build() {
  const out = (n, s) => fs.writeFileSync(path.join(DIR, n), s);
  out('rom.inc', rom()); out('float.inc', maths()); out('tables.inc', tables());
  const { image, symbols } = assemble(fs.readFileSync(path.join(DIR, 'blaise.asm'), 'utf8'), { baseDir: DIR, fileName: 'blaise.asm', fill: 0 });
  const end = symbols.get('codeend');
  out('blaise.sym', [...symbols].sort((a, b) => a[1] - b[1]).map(([k, v]) => (v & 0xffff).toString(16).toUpperCase().padStart(4, '0') + ' ' + k).join('\n') + '\n');
  return { program: image.slice(0x5000, end), runtime: image.slice(0x5000, symbols.get('rt_last')), end, symbols };
}
const { pack } = require('./forge.js');
const TXT = 0x9a00, EXAMPLES = ['hello', 'hanoi', 'garden', 'maze'];
const examples = () => EXAMPLES.map((f) => [f.toUpperCase(), pack(fs.readFileSync(path.join(DIR, f + '.pas'), 'utf8')), TXT]);
function main() {
  const b = build(), ex = [...examples(), ['RUNTIME', b.runtime, 0x5000]];
  const t = require('./spaceattack.js').writeTape(path.join(DIR, '..', 'blaise'), DIR, 'BLAISE', null, b.program, 0x5000, ex, 'PASCAL');
  console.log(`Blaise: ${b.program.length} bytes, up to &${b.end.toString(16).toUpperCase()} (room to &9200), of which ${b.runtime.length} to run; tape ${t.toFixed(0)} s`);
}
module.exports = { rom, maths, build, examples, pack, KEYWORDS, NAMES, TXT, DIR };
if (require.main === module) main();
