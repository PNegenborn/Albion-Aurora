// Builds the BASICODE reader of Kevin Ostler (tapes/basicode) and puts it on
// tape. Two programs in BASICODE stand behind it on tapes of their own, as
// sound, the way they came over the radio.
//
// Usage: node tools/basicode.js
//        node tools/basicode.js program.txt out.atb   your own BASICODE on tape
'use strict';
const fs = require('fs'), path = require('path');
const { assemble } = require('./asm.js'), { writeTape } = require('./spaceattack.js'), Tape = require('../emu/js/tape.js');
const DIR = path.join(__dirname, '..', 'tapes', 'basicode'), TAPES = path.join(DIR, '..');
const ROM = ['tesc', 'toff', 'tstart', 'basic_ready', 'enter_num', 'tokenise', 'find_line', 'basic_clear', 'print_str', 'print_uint', 'newline', 'cls'];

function build() {
  const sym = new Map(fs.readFileSync(path.join(__dirname, '..', 'rom', 'aurora.sym'), 'utf8').split(/\r?\n/).map((l) => l.split(' ').reverse()));
  fs.writeFileSync(path.join(DIR, 'rom.inc'), '; made by tools/basicode.js\n' + ROM.map((n) => { if (!sym.has(n)) throw new Error('not in the ROM: ' + n); return `${n} equ &${sym.get(n)}\n`; }).join(''));
  const { image, symbols } = assemble(fs.readFileSync(path.join(DIR, 'reader.asm'), 'utf8'), { baseDir: DIR, fileName: 'reader.asm', fill: 0 });
  return { code: image.slice(0xf000, symbols.get('codeend')), symbols };
}
// The rules of BASICODE that a program can break without noticing.
function check(text) {
  for (const l of text.split(/\r?\n/).filter(Boolean)) {
    if (!/^\d+ /.test(l)) throw new Error('no number: ' + l);
    if (l.length > 60) throw new Error(`${l.length} letters, 60 are allowed: ` + l);
  }
  return text.replace(/\r?\n/g, '\r');
}
function put(text, out) {
  const t = new Tape(); t.pulses = Tape.encode([{ speed: 2, bytes: Tape.basicodeBytes(text) }]);
  fs.writeFileSync(out + '.atb', t.toATB()); fs.writeFileSync(out + '.wav', t.toWAV()); return t.seconds(t.pulses.length);
}
module.exports = { build, check, put };
if (require.main === module) {
  const [src, out] = process.argv.slice(2);
  if (src) { if (!out) throw new Error('usage: node tools/basicode.js program.txt out.atb'); console.log(put(check(fs.readFileSync(src, 'utf8')), out.replace(/\.atb$/, '')).toFixed(0) + ' seconds'); return; }
  const { code } = build(); if (code[3] !== 66) throw new Error('the mark is not at &F003');
  console.log(`reader ${code.length} bytes; tape ${writeTape(path.join(TAPES, 'basicode'), DIR, 'BASICODE', null, code, 0xf000, [], 'PROGRAM').toFixed(0)} s`);
  for (const f of ['leak', 'houses']) if (fs.existsSync(path.join(DIR, f + '.txt'))) console.log(`${f}: ${put(check(fs.readFileSync(path.join(DIR, f + '.txt'), 'utf8')), path.join(TAPES, f)).toFixed(0)} s`);
}
