// Tests for EDIT and the line editor: cursor keys, DEL and typing in the
// middle, next to a line in JavaScript. A robot does it with random keys.
'use strict';
const fs = require('fs'), path = require('path');
const Aurora = require('../emu/js/aurora.js');
const rom = new Uint8Array(fs.readFileSync(path.join(__dirname, '..', 'rom', 'aurora.rom')));
const run = (m, n) => { for (let i = 0; i < n; i++) m.runFrame(); };
const boot = () => { const m = new Aurora(rom); run(m, 220); return m; };
// < and > are the cursor keys, ~ is DEL
const CODE = { '\n': 13, '<': 0x1c, '>': 0x1d, '~': 8 };
function type(m, t) {
  for (const ch of t) {
    while (((m.ram[0x4013] + 1) & 15) === m.ram[0x4014]) m.runFrame();
    m.ram[0x4003 + m.ram[0x4013]] = CODE[ch] ?? ch.charCodeAt(0); m.ram[0x4013] = (m.ram[0x4013] + 1) & 15;
  }
  run(m, 15);
}
const cells = (m) => { let s = ''; for (let i = 0; i < 960; i++) s += String.fromCharCode(m.iris.vram[0x3800 + i * 2]); return s; };
const lines = (m) => cells(m).match(/.{40}/gs).map((l) => l.trimEnd()).filter(Boolean);
const list = (m) => { type(m, '\nCLS\nLIST\n'); return cells(m).replace(/^\s*(Ready\s+)?(LIST\s+)?/, '').replace(/Ready\s*$/, '').trimEnd(); };
const apply = (l, keys) => { let c = l.length; for (const k of keys) { if (k === '<') { if (c) c--; } else if (k === '>') { if (c < l.length) c++; } else if (k === '~') { if (c) { l = l.slice(0, c - 1) + l.slice(c); c--; } } else { l = l.slice(0, c) + k + l.slice(c); c++; } } return l; };
let pass = 0, fail = 0;
const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) pass++; else { fail++; console.log('FAIL ' + n + '\n  got  ' + JSON.stringify(a) + '\n  want ' + JSON.stringify(b)); } };

const edit = (n, line, keys, first = '') => { const m = boot(); type(m, line + '\n' + first + 'EDIT 10\n' + keys + '\n'); eq(n, list(m), apply(line, keys)); };
edit('insert', '10 PRINT "helo"', '<<l');
edit('delete', '10 PRINT "hello"', '<<<~~j');
edit('past both ends', '10 PRINT 1', '<<<<<<<<<<<<<<>>>>>>>>>>>>>>>>>+2');
const long = '10 PRINT "abcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyz":PRINT "second"';
edit('over two rows', long, '<'.repeat(40) + 'XY~' + '>'.repeat(60) + ':END');
edit('at the bottom of the screen', long, '<'.repeat(45) + 'Q', '\n'.repeat(26));
{ const m = boot(); type(m, '10 REM a\nEDIT 10\n' + '<'.repeat(8) + '>>~~20\n'); eq('another number is a copy', list(m).replace(/\s+/g, ' '), '10 REM a 20 REM a'); }
{ const m = boot(); type(m, 'EDIT 99\n'); eq('no such line', lines(m).slice(-2), ['No such line', 'Ready']); }
{ const m = boot(); type(m, '10 REM a\nEDIT 10\nbcd'); m.ram[0x4036] = 1; run(m, 20); eq('ESC leaves the line as it was', list(m), '10 REM a'); }
{ const m = boot(); type(m, '10 INPUT a$\n20 PRINT "[";a$;"]"\nRUN\nhllo<<<e\n'); run(m, 20); eq('in INPUT as well', lines(m).includes('[hello]'), true); }
{ const m = boot(); type(m, 'IF KEY(1) THEN PRINT "down" ELSE PRINT "up"\n'); eq('KEY(n) is still there', lines(m).includes('up'), true); }
for (const mode of [0, 1, 2, 3]) {   // the picture after editing is the picture of the new line
  const pic = (line, keys) => { const m = boot(); type(m, '10 ' + line + '\nMODE ' + mode + '\n'); run(m, 60); type(m, '\n'.repeat(20) + 'EDIT 10\n' + keys); run(m, 120); while (m.ram[0x4033]) m.runFrame(); return Buffer.from(m.iris.vram).toString('hex'); };
  const l = 'PRINT "abcdefghijklmnopqrstuvwxyz abcdefghij"', keys = '<'.repeat(20) + '~~XYZ' + '>'.repeat(9) + '~';
  eq('the picture in MODE ' + mode, pic(l, keys) === pic(apply(l, keys), ''), true);
}
let seed = 5; const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >> 8) % n; };
for (let g = 0; g < 25; g++) {
  const m = boot(); type(m, '\n'.repeat(rnd(24))); let keys = '', c = 3, len = 3;
  for (let i = 0; i < 120; i++) { const k = rnd(10); if (k < 5) { keys += 'abcdefg xyz'[rnd(11)]; c++; len++; } else if (k < 7) { if (c > 3) { c--; keys += '<'; } } else if (k < 8) { if (c < len) c++; keys += '>'; } else if (c > 3) { c--; len--; keys += '~'; } }
  type(m, "7 '" + keys); const want = apply("7 '", keys).trimEnd(), s = cells(m); eq('robot ' + g + ', screen', s.slice(s.lastIndexOf("7 '")).trimEnd(), want); eq('robot ' + g + ', program', list(m), want);
}
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
