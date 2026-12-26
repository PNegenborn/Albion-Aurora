// Tests for the DP-1 printer: every letter, the looks, pictures, the paper,
// its speed, the full buffer, and the BASIC program on the tape PRINTER.
// Usage: node tools/test-printer.js [--picture file.png]
'use strict';
const fs = require('fs'), path = require('path');
const { printerOf, read, picture, Printer } = require('./printer.js'), Aurora = require('../emu/js/aurora.js'), Tape = require('../emu/js/tape.js');
const ROOT = path.join(__dirname, '..'), rom = new Uint8Array(fs.readFileSync(path.join(ROOT, 'rom', 'aurora.rom')));
let pass = 0, fail = 0; const ok = (c, n, g) => { if (c) pass++; else { fail++; console.log('FAIL ' + n + (g !== undefined ? ': ' + JSON.stringify(g) : '')); } };
const S = 3500000, run = (text, s = 200) => { const p = printerOf(); let t = 0; for (const c of text) { while (p.busy) p.sync(t += 10000); p.put(c.charCodeAt(0), t); } p.sync(t + s * S); return p; };
ok(Buffer.compare(Buffer.from(Printer.unpack(fs.readFileSync(path.join(ROOT, 'rom', 'font7.bin')))), fs.readFileSync(path.join(ROOT, 'rom', 'font.bin'))) === 0, 'the letters of the ROM');

const all = Array.from({ length: 95 }, (_, i) => String.fromCharCode(i + 32)).join('');
let l = read(run(all + '\r\n\nx\r\n'))[0]; ok(l[0] === all.slice(0, 80) && l[1] === all.slice(80) && l[3] === 'x', 'all letters, and a long line goes on', l.slice(0, 4));
l = read(run('one\r\n\x0eWIDE\x14\r\nab\rcd\r\n\ftwo\r\n')); ok(l[0][0] === 'one' && l[0][1] === 'WIDE' && l[1][0] === 'two', 'wide letters and a new page', l.map((q) => q.slice(0, 3)));
const cols = (t) => run(t + '\r\n').dots; ok(cols('\x1bEa').every((d) => d[3]) && !cols('\x1bEa\x1bFb').slice(-1)[0][3], 'bold on and off'); ok(cols('\x1b-1ab').length === 12 && cols('\x1b-1ab').every((d) => d[2] & 256), 'a line under it');
ok(Math.max(...cols('\x0f' + 'W'.repeat(132)).map((d) => d[1])) < 960 && new Set(cols('\x0f' + 'W'.repeat(132)).map((d) => d[0])).size === 1 && new Set(cols('\x0f' + 'W'.repeat(133)).map((d) => d[0])).size === 2, '132 small letters on a line');
let d = cols('\x1bK\x03\x00\x80\x01\xffA'); ok(d[0][2] === 1 && d[1][2] === 128 && d[2][2] === 255 && d[3][1] > 5, 'a picture of three columns, then a letter', d); ok(new Set(run('\x1bA\x08a\r\nb\r\nc\r\n').dots.map((q) => q[0])).size === 3 && run('\x1bA\x08a\r\nb\r\n').paper === 16, 'the space between lines');
{ const p = printerOf(); for (let i = 0; i < 2048; i++) p.put(65, 0); ok(!p.busy || p.queue.length === 2048, 'the buffer'); for (let i = 0; i < 200; i++) p.put(65, 0); ok(p.busy, 'full: busy'); p.sync(S * 3); ok(!p.busy, 'and room again'); }
{ const p = printerOf(); let t = 0; for (const c of ('A'.repeat(80) + '\r\n').repeat(20)) p.put(c.charCodeAt(0), 0); while (!p.idle) p.sync(t += 35000); const cps = 1600 / (t / S); ok(cps > 60 && cps <= 80, 'the speed', cps); console.log(cps.toFixed(0) + ' letters a second with the paper'); }

const at = process.argv.indexOf('--picture'), p = printerOf(), tape = new Tape(), m = new Aurora(rom, { tape, printer: p }), fr = (n) => { while (n--) m.runFrame(); };
const type = (s) => { for (const c of s) { m.ram[0x4003 + m.ram[0x4013]] = c === '\n' ? 13 : c.charCodeAt(0); m.ram[0x4013] = (m.ram[0x4013] + 1) & 15; fr(4); } };
const screen = () => { let s = ''; for (let i = 0; i < 960; i++) s += String.fromCharCode(m.iris.vram[0x3800 + i * 2]) + (i % 40 === 39 ? '\n' : ''); return s; };
fr(200); tape.loadATB(fs.readFileSync(path.join(ROOT, 'tapes', 'printer.atb'))); tape.rewind(); tape.play(); type('LOAD ""\n'); fr(20); for (let n = 0; tape.motor && n < 4000; n++) fr(1); fr(20); type('RUN\n');
let n = 1; fr(150); while (!(screen().includes('\nReady') && p.idle) && n < 100) { fr(150); n++; }
const page = read(p); if (!page.length) page.push([screen()]); ok(page[0][0] === 'HELLO, PAPER' && page[0].some((q) => q.startsWith('CALL &BF00 prints what you see.')) && page[0].some((q) => q.startsWith('This is how it writes. This is bold, this has a line,')), 'the program PRINTER', [page[0].slice(0, 30), screen()]);
ok(p.paper === Printer.PAGE, 'it ends at the top of a page', p.paper); console.log(`PRINTER takes ${n * 3} s`); if (at > 0) picture(p, 0, process.argv[at + 1]);
const q = new Aurora(rom); ok(q.input(0x50) & 1, 'no printer: busy');
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
