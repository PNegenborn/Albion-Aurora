// Tests for the emulator's PC keyboard layout: presses keys the way a PC
// with a US layout sends them (code, key, SHIFT) and reads what the Aurora
// puts on the screen.
'use strict';
const fs = require('fs');
const path = require('path');
const Aurora = require('../emu/js/aurora.js');
const Keyboard = require('../emu/js/keyboard.js');

const rom = new Uint8Array(fs.readFileSync(path.join(__dirname, '..', 'rom', 'aurora.rom')));
let pass = 0, fail = 0;
const ok = (c, name, got) => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (got !== undefined ? ': got ' + JSON.stringify(got) : '')); } };

const m = new Aurora(rom);
for (let f = 0; f < 200; f++) m.runFrame();
const kb = m.keyboard;
const frames = (n) => { for (let i = 0; i < n; i++) m.runFrame(); };

// One key as a PC sends it, in the PC layout (as main.js does it).
function hit(code, key, shift, pcLayout = true) {
  if (shift) kb.press('ShiftLeft');
  const e = { code, key, shiftKey: shift };
  const pc = pcLayout ? Keyboard.charFor(e) : null;
  if (pc) kb.pressAt(code, pc[0], pc[1], pc[2]); else kb.press(code);
  frames(4);
  kb.release(code);
  if (shift) kb.release('ShiftLeft');
  frames(3);
}
function line() {
  // the input line: the row the cursor is on
  const row = m.ram[0x4021] ?? 0;
  let l = '';
  for (let c = 0; c < 40; c++) l += String.fromCharCode(m.iris.vram[0x3800 + (row * 40 + c) * 2]);
  return l.trimEnd();
}
function screenText() {
  const out = [];
  for (let r = 0; r < 24; r++) {
    let l = '';
    for (let c = 0; c < 40; c++) l += String.fromCharCode(m.iris.vram[0x3800 + (r * 40 + c) * 2]);
    out.push(l.trimEnd());
  }
  return out;
}
const lastLine = () => screenText().filter(Boolean).pop();
function clearLine() { hit('Escape', 'Escape', false); frames(5); }

// What a US PC keyboard sends for each character: [code, key, shift]
const US = {
  '!': ['Digit1', '!', true], '@': ['Digit2', '@', true], '#': ['Digit3', '#', true],
  '$': ['Digit4', '$', true], '%': ['Digit5', '%', true], '^': ['Digit6', '^', true],
  '&': ['Digit7', '&', true], '*': ['Digit8', '*', true], '(': ['Digit9', '(', true],
  ')': ['Digit0', ')', true], '_': ['Minus', '_', true], '+': ['Equal', '+', true],
  '-': ['Minus', '-', false], '=': ['Equal', '=', false], '[': ['BracketLeft', '[', false],
  ']': ['BracketRight', ']', false], '{': ['BracketLeft', '{', true], '}': ['BracketRight', '}', true],
  ';': ['Semicolon', ';', false], ':': ['Semicolon', ':', true], "'": ['Quote', "'", false],
  '"': ['Quote', '"', true], '\\': ['Backslash', '\\', false], '|': ['Backslash', '|', true],
  ',': ['Comma', ',', false], '.': ['Period', '.', false], '/': ['Slash', '/', false],
  '<': ['Comma', '<', true], '>': ['Period', '>', true], '?': ['Slash', '?', true],
  '~': ['Backquote', '~', true], 'a': ['KeyA', 'a', false], 'Q': ['KeyQ', 'Q', true], '7': ['Digit7', '7', false],
};

// 1. every character comes out as itself (the pound sign from `). The
// Aurora starts with CAPS on, which turns letters round: a gives A.
const want = Object.keys(US).join('');
clearLine();
for (const ch of want) hit(...US[ch]);
let got = lastLine();
ok(got.endsWith(want.replace('a', 'A').replace('Q', 'q')), 'all of ' + want, got);

clearLine();
hit('Backquote', '`', false);
ok(lastLine().endsWith('`'), '` types the Aurora pound sign (code &60)', lastLine());

// 2. dead keys of the US-International layout
clearLine();
hit('Quote', 'Dead', true); hit('Quote', 'Dead', false); hit('Digit6', 'Dead', true);
ok(lastLine().endsWith('"\'^'), 'dead keys " \' ^', lastLine());

// 3. it really runs: PRINT "@"+"#" typed in the PC layout
clearLine();
for (const ch of 'PRINT "@#~"') {
  if (ch === ' ') hit('Space', ' ', false);
  else if (/[A-Z]/.test(ch)) hit('Key' + ch, ch.toLowerCase(), false);   // CAPS is on
  else hit(...US[ch]);
}
hit('Enter', 'Enter', false);
frames(20);
const scr = screenText().filter(Boolean);
ok(scr.includes('@#~'), 'PRINT "@#~" prints @#~', scr.slice(-3));

// 4. the Aurora layout: SHIFT+2 is " and SHIFT+' is @, as on the Aurora
clearLine();
hit('Digit2', '@', true, false); hit('Quote', '"', true, false); hit('Digit3', '#', true, false);
ok(lastLine().endsWith('"@`'), 'Aurora layout: SHIFT+2 SHIFT+\' SHIFT+3', lastLine());

// 5. the matrix: SHIFT forced while the key is down, and given back after
kb.press('ShiftLeft');
kb.pressAt('Digit3', ...Keyboard.charFor({ code: 'Digit3', key: '#', shiftKey: true }));
ok((kb.read(9) & 0x20) !== 0, 'SHIFT is let go for # (row 9 bit 5 reads 1)');
kb.release('Digit3');
ok((kb.read(9) & 0x20) === 0, 'real SHIFT counts again after the key');
kb.release('ShiftLeft');
ok(Keyboard.charFor({ code: 'Numpad7', key: '7', shiftKey: false }) === null, 'the number pad stays in its place');
ok(Keyboard.charFor({ code: 'Enter', key: 'Enter', shiftKey: false }) === null, 'ENTER stays in its place');

// 6. CAPS follows the PC's Caps Lock, and letters are as the PC means them
const caps = new Keyboard.CapsFollower();
const follow = (on, n = 30) => { caps.see(on); for (let i = 0; i < n; i++) { caps.frame(m); m.runFrame(); } };
follow(false); ok(!m.capsLed, 'PC off: the light goes out');
follow(false, 200); ok(!m.capsLed, 'and stays out');
follow(true); ok(!!m.capsLed, 'PC on: the light goes on');
for (const led of [true, false]) {
  follow(led); clearLine();
  for (const [key, shift] of [['a', false], ['B', true], ['C', false], ['d', true]]) {
    if (shift) kb.press('ShiftLeft');
    kb.pressAt('Key' + key.toUpperCase(), ...Keyboard.charFor({ code: 'Key' + key.toUpperCase(), key, shiftKey: shift }, m.capsLed));
    frames(4); kb.releaseAll(); frames(3);
  }
  ok(lastLine().endsWith('aBCd'), 'letters with the light ' + (led ? 'on' : 'off'), lastLine());
}
clearLine();
for (const ch of 'print 6*7') { if (ch === ' ') hit('Space', ' ', false); else if (ch === '*') hit(...US['*']); else hit(/\d/.test(ch) ? 'Digit' + ch : 'Key' + ch.toUpperCase(), ch, false); }
hit('Enter', 'Enter', false); frames(20);
ok(!screenText().includes('42'), 'small letters are no BASIC words', screenText().filter(Boolean).slice(-3));

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
