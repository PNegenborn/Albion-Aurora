// Makes the supplement about the FD-1, a leaflet for the ring binder of Volume 1.
// Run: node tools/manual-fd1.js   -> manual/fd1.html
// Every example is typed into an Aurora with the drive in its slot, and the
// drive turns at its real speed.
'use strict';
const fs = require('fs');
const path = require('path');
const Aurora = require('../emu/js/aurora.js'), FD1 = require('../emu/js/disc.js'), Tape = require('../emu/js/tape.js');
const { build, shot, develop, frames, type, rows, LISTINGS: ONE } = require('./manual.js');
const ROOT = path.join(__dirname, '..'), read = (...p) => new Uint8Array(fs.readFileSync(path.join(ROOT, ...p)));
const rom = read('rom', 'aurora.rom'), dos = read('rom', 'carts', 'fd1.rom');
const LISTINGS = {
  format: { text: 'FORMAT "MY FIRST"' }, save: { text: 'SAVE "HELLO"' }, load: { text: 'LOAD "HELLO"' }, cat: { text: 'CAT' }, which: { text: 'LOAD ""' },
  rename: { text: 'RENAME "HELLO","GREETING"' }, erase: { text: 'ERASE "GREETING"' }, tape: { text: 'TAPE' }, move1: { text: 'TAPE\nLOAD ""' }, move2: { text: 'DISC\nSAVE "MEET"' },
  menu: { text: '10 PRINT "1 COLOURS"\n20 PRINT "2 TEATIME"\n30 INPUT "WHICH ONE";n\n40 IF n=1 THEN LOAD "COLOURS"\n50 IF n=2 THEN LOAD "TEATIME"' }, picture: { text: 'SAVE "STAR" SCREEN' },
};
const L = (k) => LISTINGS[k].text + '\n';
function machine(disc, tape) { const fd = new FD1(); if (disc) fd.insert(disc); const m = new Aurora(rom, { cartridge: dos, device: fd, tape: tape || new Tape() }); frames(m, 230); m.fd = fd; return m; }
const seen = (m) => rows(m).filter(Boolean);
function until(m, t, max) { for (let i = 0; i < max; i++) { m.runFrame(); if (seen(m).pop() === t) return i; } throw new Error(`no "${t}":\n${seen(m).join('\n')}`); }
function go(m, t, want, max = 1500) { type(m, 'CLS\n'); frames(m, 10); type(m, t); frames(m, 20); const n = until(m, 'Ready', max); for (const w of [].concat(want || [])) if (!seen(m).some((l) => l === w)) throw new Error(`${t}: no "${w}":\n${seen(m).join('\n')}`); return n / 50; }
function main() {
  let m = machine(null); if (!seen(m).includes('47824 bytes free')) throw new Error('memory'); go(m, 'CAT\n', 'No disc in the drive');
  const disc = new FD1.Disc(); m = machine(disc); go(m, 'CAT\n', 'Not an Aurora disc (FORMAT it?)');
  type(m, 'CLS\n' + L('format')); frames(m, 60); type(m, 'Y'); const f = until(m, 'Ready', 5000) / 50; if (f < 45 || f > 75) throw new Error(`"about a minute" is ${f} s`);
  if (!seen(m).some((l) => l === '711K free')) throw new Error('711K'); frames(m, 5); shot(m, 'fd1-format');
  type(m, 'NEW\n10 PRINT "HELLO"\n'); go(m, L('save')); type(m, 'NEW\n'); frames(m, 200); const s = go(m, L('load')); if (s > 2.2) throw new Error(`a short program takes ${s} s`); go(m, 'RUN\n', 'HELLO');
  type(m, 'CLS\n' + L('save')); frames(m, 150); if (!seen(m).pop().startsWith('Replace "HELLO" (Y/N)')) throw new Error('it does not ask'); type(m, 'N'); frames(m, 30);
  for (const [n, k] of [['COLOURS', 'colours'], ['MEET', 'meet'], ['TEATIME', 'teatime']]) { type(m, 'NEW\n' + ONE[k].text + '\n'); go(m, `SAVE "${n}"\n`); }
  go(m, L('cat'), 'Disc "MY FIRST"'); frames(m, 5); shot(m, 'fd1-cat');
  type(m, 'CLS\n' + L('which')); frames(m, 150); type(m, '4\n'); until(m, 'Ready', 500); if (!seen(m).includes('Which one? 4')) throw new Error('LOAD ""'); shot(m, 'fd1-which'); go(m, 'LIST 10\n', '10 REM ** TEATIME **');
  go(m, 'LOAD "hello"\n', 'No such file'); go(m, L('rename')); go(m, L('erase')); go(m, L('load'), 'No such file'); go(m, 'SAVE ""\n', 'It needs a name'); go(m, 'RENAME "MEET","COLOURS"\n', 'That name is taken');
  type(m, 'NEW\n' + L('menu')); type(m, 'CLS\nRUN\n'); frames(m, 40); type(m, '1\n'); frames(m, 250); go(m, 'RUN\n', 'HELLO FROM COLOUR 15');
  type(m, 'NEW\nMODE 3\nCIRCLE 64,96,50\n'); frames(m, 60); type(m, L('picture')); frames(m, 500); const v = Buffer.from(m.iris.vram.slice(0x1000, 0x2000)); type(m, 'MODE 3\n'); frames(m, 60); if (v.equals(Buffer.from(m.iris.vram.slice(0x1000, 0x2000)))) throw new Error('not cleared');
  type(m, 'LOAD "STAR" SCREEN\n'); frames(m, 400); if (!v.equals(Buffer.from(m.iris.vram.slice(0x1000, 0x2000)))) throw new Error('the picture is not back');
  type(m, 'MODE 0\n'); frames(m, 60); disc.protect = true; go(m, 'SAVE "NO"\n', 'The disc is write protected'); disc.protect = false;
  // from cassette to disc, with the program of chapter 3
  const t = new Tape(); m = machine(disc, t); type(m, ONE.meet.text + '\n'); t.record(); type(m, 'TAPE\nSAVE "MEET"\n'); until(m, 'Press REC and PLAY, then any key', 200); type(m, ' '); until(m, 'Ready', 3000); t.stop();
  type(m, 'NEW\nCLS\nDISC\nERASE "MEET"\n'); frames(m, 300); type(m, 'CLS\n' + L('move1')); until(m, 'Press PLAY on tape', 100); t.rewind(); t.play(); until(m, 'Ready', 3000); t.stop();
  type(m, 'DISC\n'); frames(m, 20); type(m, 'SAVE "MEET"\n'); frames(m, 300); type(m, 'NEW\n'); go(m, 'LOAD "MEET"\n'); go(m, 'LIST 20\n', '20 INPUT N$');
  build({ text: fs.readFileSync(path.join(ROOT, 'manual', 'supplements', 'fd1.html'), 'utf8'), file: 'fd1.html', title: 'The FD-1 disc drive', listings: LISTINGS, prefix: 'fd1-', chapter: 'The FD-1 disc drive' });
  return develop(false);
}
main();
