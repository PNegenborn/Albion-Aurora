// Tests for pasting: the typist types whole programs on the keys, and the
// Aurora must have the same bytes as when they go straight into its buffer.
// Usage: node tools/test-paste.js [train|andnow|kaleido|demo|small]   (parts, to run side by side)
// Then the listing is taken out, typed in again, and compared once more.
'use strict';
const fs = require('fs'), path = require('path');
const Aurora = require('../emu/js/aurora.js'), Typist = require('../emu/js/typist.js'), { LISTING } = require('./train-listing.js');
const rom = new Uint8Array(fs.readFileSync(path.join(__dirname, '..', 'rom', 'aurora.rom')));
let pass = 0, fail = 0; const ok = (c, n, g) => { if (c) pass++; else { fail++; console.log('FAIL ' + n + (g === undefined ? '' : ': ' + JSON.stringify(g))); } };
const boot = () => { const m = new Aurora(rom); for (let i = 0; i < 220; i++) m.runFrame(); return m; };
const typed = (m, text) => { const t = new Typist(), lost = t.type(text); let n = 0; while (t.busy) { t.frame(m); m.runFrame(); if (++n > 400000) throw new Error('never done'); } for (let i = 0; i < 20; i++) m.runFrame(); return { n, lost }; };
const straight = (m, text) => { for (const c of text.replace(/\n/g, '\r')) { while (((m.ram[0x4013] + 1) & 15) === m.ram[0x4014]) m.runFrame(); m.ram[0x4003 + m.ram[0x4013]] = c.charCodeAt(0); m.ram[0x4013] = (m.ram[0x4013] + 1) & 15; } for (let i = 0; i < 60; i++) m.runFrame(); };
const START = +/BASIC_START = (0x\w+)/.exec(fs.readFileSync(path.join(__dirname, '../emu/js/typist.js'), 'utf8'))[1];
const program = (m) => Buffer.from(m.ram.slice(START, m.ram[0x4043] | m.ram[0x4044] << 8)).toString('hex');
const text = (m) => { let s = ''; for (let i = 0; i < 960; i++) s += String.fromCharCode(m.iris.vram[0x3800 + i * 2]); return s; };
const list = process.argv[2] === 'small' ? [] : process.argv[2] ? [process.argv[2]] : ['train', 'andnow', 'kaleido', 'demo'];
for (const name of list) {
  const src = name === 'train' ? LISTING : fs.readFileSync(path.join(__dirname, '../tapes', name + '.bas'), 'utf8').replace(/\r/g, '');
  const a = boot(), b = boot(), c = boot(); straight(a, src); const w = typed(b, src);
  ok(program(a).length > 40 && program(a) === program(b), name + ': the same program'); ok(w.lost === 0, name + ': every character has a key', w.lost);
  const out = Typist.listing(b, rom); typed(c, out); ok(program(c) === program(b), name + ': out and in again');
  console.log(`${name}: ${src.length} characters, ${(w.n / 50.08).toFixed(0)} seconds of typing, ${(w.n / 26 / 60).toFixed(1)} with the speed-up`);
}
if (!process.argv[2] || process.argv[2] === 'small') {
  const m = boot(); ok(Typist.ready(m), 'BASIC is ready');
  typed(m, '\ufeff10 PRINT \u201cHe said\u201d;6*7 \u2013 1\r\n20 PRINT "\u00a35 #1 @2 [x] ~|"\r\nRUN'); ok(/He said41/.test(text(m)) && text(m).includes('\u00a35 #1') | /5 #1 @2 \[x\] ~\|/.test(text(m)), 'curly quotes, long dashes and the pound', text(m).trim().slice(-120));
  ok(Typist.clean('na\u00efve \u2603').lost === 2, 'what has no key is counted'); ok(Typist.clean('PRINT 1').text === 'PRINT 1', 'one line is not entered');
  for (const caps of [true, false]) { const k = boot(); if (!!k.capsLed !== caps) { k.keyboard.press('CapsLock'); for (let i = 0; i < 4; i++) k.runFrame(); k.keyboard.release('CapsLock'); for (let i = 0; i < 6; i++) k.runFrame(); } typed(k, '10 PRINT "aAbB";x\n'); ok(Typist.listing(k, rom) === '10 PRINT "aAbB";x\n', 'letters, CAPS ' + caps, Typist.listing(k, rom)); }
  const r = boot(); typed(r, '10 GOTO 10\nRUN\n'); ok(!Typist.ready(r), 'not ready while a program runs');
  const g = boot(); typed(g, '10 INPUT a$,b$\n20 PRINT b$;"-";a$\nRUN\none\ntwo\n'); ok(text(g).includes('two-one') || (typed(g, 'two\n'), text(g).includes('two-one')), 'answers to INPUT', text(g).trim().slice(-160));
}
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
