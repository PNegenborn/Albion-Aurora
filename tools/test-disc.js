// Tests for the FD-1: types the disc commands into an Aurora with the box in
// its slot, formats, saves and loads at the real speed of the drive.
// Usage: node tools/test-disc.js [--part format|files|big|errors|tape|games|music|tunes]
// (the parts can run side by side)
'use strict';
const fs = require('fs');
const path = require('path');
const Aurora = require('../emu/js/aurora.js');
const FD1 = require('../emu/js/disc.js');
const Tape = require('../emu/js/tape.js');
const ROOT = path.join(__dirname, '..');
const rom = new Uint8Array(fs.readFileSync(path.join(ROOT, 'rom', 'aurora.rom')));
const dos = new Uint8Array(fs.readFileSync(path.join(ROOT, 'rom', 'carts', 'fd1.rom')));
let pass = 0, fail = 0;
const ok = (c, name, got) => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (got !== undefined ? ': got ' + JSON.stringify(got) : '')); } };
const partAt = process.argv.indexOf('--part'), part = (n) => partAt < 0 || process.argv[partAt + 1] === n;

const { formatted: blank } = require('./make-discs.js');
const formatted = (name = 'TEST') => blank(name);
class Rig {
  constructor(disc, tape) { this.fd = new FD1(); if (disc) this.fd.insert(disc); this.tape = tape || new Tape(); this.m = new Aurora(rom, { cartridge: dos, device: this.fd, tape: this.tape }); this.run(200); }
  run(n) { for (let i = 0; i < n; i++) this.m.runFrame(); }
  type(s) { const r = this.m.ram; for (const c of s) { let g = 0; while (((r[0x4013] + 1) & 15) === r[0x4014]) { this.m.runFrame(); if (++g > 6000) throw new Error('nobody reads the keys: ' + this.text()); } r[0x4003 + r[0x4013]] = c === '\n' ? 13 : c.charCodeAt(0); r[0x4013] = (r[0x4013] + 1) & 15; } }
  rows() { const v = this.m.iris.vram, out = []; for (let y = 0; y < 24; y++) { let s = ''; for (let x = 0; x < 40; x++) s += String.fromCharCode(v[0x3800 + (y * 40 + x) * 2] & 127); out.push(s.trimEnd()); } return out.filter((x) => x); }
  text() { return this.rows().join('|'); }
  // type a command, wait for Ready, and give what it printed
  do(cmd, max = 1500, answer) { this.type('CLS\n'); this.run(5); this.type(cmd + '\n'); this.run(10); const t0 = this.m.frameCount; if (answer !== undefined) { this.until((r) => /\?|\)/.test(r.at(-1) || ''), max, 'a question'); this.run(3); this.type(answer); this.run(5); } this.until((r) => r.at(-1) === 'Ready', max, cmd); this.took = this.m.frameCount - t0; this.run(5); return this.rows().slice(0, -1).filter((l) => l !== cmd && l !== 'Ready').join('|'); }
  until(f, max, what) { for (let i = 0; i < max; i++) { this.run(1); if (f(this.rows())) return; } throw new Error(`${what}: ${this.text()}`); }
}
const guard = (name, f) => { if (part(name)) try { f(); } catch (e) { fail++; console.log(`FAIL ${name}: ${e.message}`); } };
const eq = (a, b, name) => ok(a === b, name, a);

guard('format', () => {
  const d = new FD1.Disc(), r = new Rig(d);
  ok(r.text().includes('47824 bytes free'), 'the FD-1 costs no memory', r.text());
  eq(r.do('CAT'), 'Not an Aurora disc (FORMAT it?)', 'a new disc');
  eq(r.do('FORMAT "MY DISC"', 6000, 'N'), 'This empties the disc. Sure? (Y/N) N', 'N: nothing happens'); ok(d.tracks.every((t) => !t), 'really nothing');
  const s = r.do('FORMAT "MY DISC"', 6000, 'Y'); ok(s.endsWith('Track 79|711K free'), 'FORMAT', s); ok(d.tracks.every((t) => t && t.length === 4608), 'all 160 tracks'); console.log(`FORMAT takes ${(r.took / 50).toFixed(0)} seconds`);
  const f = formatted('MY DISC'); ok(d.tracks.every((t, i) => Buffer.from(t).equals(Buffer.from(f.tracks[i]))), 'exactly an empty disc');
  eq(r.do('CAT'), 'Disc "MY DISC"|0 files, 711K free', 'CAT of an empty disc');
  const again = FD1.Disc.fromAFD(d.toAFD()); ok(again.tracks.every((t, i) => Buffer.from(t).equals(Buffer.from(d.tracks[i]))), '.AFD there and back');
});

guard('files', () => {
  const d = formatted(), r = new Rig(d);
  for (const l of ['10 REM hello', '20 FOR i%=1 TO 3:PRINT i%*7;" ";:NEXT', '30 PRINT "done"']) r.type(l + '\n');
  eq(r.do('SAVE "HELLO"'), '', 'SAVE'); eq(r.do('CAT'), 'Disc "TEST"|BASIC  "HELLO"        52|1 file, 709K free', 'CAT'); eq(r.do('VERIFY "HELLO"'), '', 'VERIFY');
  r.type('NEW\n'); r.run(10); eq(r.do('LOAD "HELLO"'), '', 'LOAD'); console.log(`LOAD of a short program takes ${(r.took / 50).toFixed(1)} seconds`); eq(r.do('RUN'), '7 14 21 done', 'RUN'); ok(r.do('LIST').includes('10 REM hello'), 'LIST');
  r.type('10 REM changed\n'); r.run(10); eq(r.do('VERIFY "HELLO"'), 'Verify failed', 'VERIFY sees it');
  eq(r.do('SAVE "HELLO"', 1500, 'N'), 'Replace "HELLO" (Y/N) N', 'Replace? No'); eq(r.do('VERIFY "HELLO"'), 'Verify failed', 'the old one is there');
  eq(r.do('SAVE "HELLO"', 1500, 'Y'), 'Replace "HELLO" (Y/N) Y', 'Replace? Yes'); eq(r.do('VERIFY "HELLO"'), '', 'the new one is there'); ok(r.do('CAT').endsWith('|1 file, 709K free'), 'and the old one is gone', r.text());
  // more files, erase, rename
  r.type('SAVE "TWO":SAVE "HELLO" CODE &5000,2000\n'); r.run(700); eq(r.do('CAT'), 'Disc "TEST"|BASIC  "HELLO"        54|BASIC  "TWO"          54|CODE   "HELLO"        2000|3 files, 705K free', 'three files');
  eq(r.do('RENAME "HELLO","BYE"'), '', 'RENAME'); eq(r.do('CAT'), 'Disc "TEST"|BASIC  "BYE"          54|BASIC  "TWO"          54|CODE   "BYE"          2000|3 files, 705K free', 'both have the new name'); eq(r.do('RENAME "BYE","TWO"'), 'That name is taken', 'RENAME to a name that exists');
  eq(r.do('ERASE "BYE"'), '', 'ERASE'); eq(r.do('CAT'), 'Disc "TEST"|BASIC  "TWO"          54|1 file, 709K free', 'and the room is back');
  // in a program, behind THEN and with a colon, spaces and words in small places
  r.type('NEW\n10 n$="PROG":SAVE n$+"1":PRINT "A"\n20 IF 1=1 THEN ERASE "TWO":PRINT "B"\n30 RENAME n$+"1" , "P2"\n40 DISC:PRINT "C"\n50 ERASE "TWO"\n'); r.run(30); eq(r.do('RUN'), 'A|B|C|No such file in line 50', 'in a program');
  eq(r.do('LOAD ""', 1500, '1\n'), ' 1 "P2"|Which one? 1', 'LOAD "" lets you choose'); r.type('SAVE "AAA":SAVE "BBB"\n'); r.run(500);
  eq(r.do('LOAD ""', 1500, '9\n\b3\n'), ' 1 "P2"| 2 "AAA"| 3 "BBB"|Which one? 3', 'the third, after a wrong one'); ok(r.do('LIST 40').includes('40 DISC:PRINT "C"'), 'and it is there', r.text());
  // SCREEN
  const v = r.m.iris.vram; for (let i = 0; i < 0x3000; i++) v[i] = i * 7 >> 3; const was = Buffer.from(v.slice(0, 0x3000)); r.type('SAVE "PIC" SCREEN\n'); r.run(700); v.fill(0, 0, 0x3000); r.type('LOAD "PIC" SCREEN\n'); r.run(500); ok(Buffer.from(v.slice(0, 0x3000)).equals(was), 'SCREEN there and back');
  // capitals that are variables stay variables
  eq(r.do('DISC=5:TAPE=6:PRINT DISC+TAPE'), '11', 'DISC can still be a variable'); eq(r.do('DISCO'), 'Mistake', 'DISCO is not a command'); eq(r.do('ERASE "P2" 5'), 'Mistake', 'rubbish behind it');
});

guard('big', () => {
  const d = formatted(), r = new Rig(d), m = r.m; r.type('HIMEM &8000\n'); r.run(10);
  const x = Buffer.alloc(32768); let s = 1; for (let i = 0; i < 32768; i++) { s = (s * 75 + 74) % 65537; x[i] = s; } m.ram.set(x, 0x8000);
  eq(r.do('SAVE "BIG" CODE &8000,32767', 2500), '', 'SAVE 32 K'); console.log(`SAVE of 32 K takes ${(r.took / 50).toFixed(1)} seconds`); eq(r.do('VERIFY "BIG" CODE', 2500), '', 'VERIFY 32 K');
  m.ram.fill(0, 0x8000); eq(r.do('LOAD "BIG" CODE', 2500), '', 'LOAD 32 K'); console.log(`LOAD of 32 K takes ${(r.took / 50).toFixed(1)} seconds`); ok(Buffer.from(m.ram.slice(0x8000, 0xffff)).equals(x.slice(0, 32767)) && m.ram[0xffff] === 0, 'also above &C000, and not one byte more');
  eq(r.do('SAVE "ROM" CODE 0,16384', 2500), '', 'SAVE the ROM'); m.ram.fill(0, 0x8000); eq(r.do('LOAD "ROM" CODE &9001', 2500), '', 'LOAD somewhere else'); ok(Buffer.from(m.ram.slice(0x9001, 0xd001)).equals(Buffer.from(rom)), 'the ROM, byte for byte');
  ok(r.do('LOAD "ROM" CODE').startsWith('Bad value'), 'not over the DOS itself');
  // full: 47.8 K at a time
  let n = 0, t; for (; n < 20; n++) { t = r.do(`SAVE "F${n}" CODE &4000,&C000`, 3000); if (t) break; } eq(t, 'Disc full', 'the disc is full after ' + n); ok(n === 13, 'thirteen times 48 K', n); ok(r.do('CAT').endsWith('15 files, 37K free'), 'what is left', r.text().slice(-60));
  // the chains are sound: no block twice
  const fat = Buffer.concat([d.tracks[0].slice(512, 1536)]), dir = Buffer.concat([d.tracks[0].slice(1536), d.tracks[1].slice(0, 1024)]); const seen = new Set(); let twice = 0; for (let e = 0; e < 4096; e += 32) if (dir[e]) for (let b = dir.readUInt16LE(e + 18); b !== 0xffff; b = fat.readUInt16LE(b * 2)) { if (seen.has(b) || !b || b > 474) { twice++; break; } seen.add(b); }
  ok(!twice && seen.size === [...Array(474)].filter((_, i) => fat.readUInt16LE(i * 2 + 2)).length, 'every block belongs to one file', [twice, seen.size]);
});

guard('errors', () => {
  const r = new Rig(null); eq(r.do('CAT'), 'No disc in the drive', 'no disc'); const d = formatted(); r.fd.insert(d);
  eq(r.do('LOAD "NOPE"'), 'No such file', 'no such file'); eq(r.do('SAVE ""'), 'It needs a name', 'no name'); eq(r.do('LOAD ""'), 'No such file', 'nothing to choose from'); eq(r.do('ERASE "NOPE"'), 'No such file', 'nothing to erase'); eq(r.do('ERASE 5'), 'Type mismatch', 'a number for a name'); eq(r.do('FORMAT )'), 'Mistake', 'nonsense');
  d.protect = true; eq(r.do('SAVE "X"'), 'The disc is write protected', 'write protected'); eq(r.do('FORMAT "X"', 3000, 'Y'), 'This empties the disc. Sure? (Y/N) Y|Track 0|The disc is write protected', 'FORMAT too'); d.protect = false;
  r.type('10 PRINT "HI"\n'); eq(r.do('SAVE "X"'), '', 'SAVE');
  const b = d.tracks[0].slice(1536 + 18, 1536 + 20); const track = Math.floor((15 + 3 * (b[0] | b[1] << 8)) / 9); d.tracks[track] = null; const e = r.do('LOAD "X"', 2500); eq(e, 'Disc error on track ' + (track >> 1), 'a spoilt track');
  // ESC at a question, the RESET button, the Caps Lock light, sound and time go on after it
  r.type('CLS\nFORMAT "Y"\n'); r.run(20); r.m.keyboard.press('Escape'); r.run(6); r.m.keyboard.release('Escape'); r.run(10); ok(r.text().includes('Escape'), 'ESC', r.text()); eq(r.do('PRINT 6*7'), '42', 'BASIC goes on'); ok(r.m.expOn === 0 && r.m.romOn === 1 && r.m.capsLed === 1, 'the pages are right');
  r.type('CAT\n'); r.run(20); r.m.pressReset(); r.run(2); r.m.releaseReset(); r.run(400); eq(r.do('PRINT 6*7'), '42', 'RESET during CAT does no harm');
  // nobody at the wheel: no disc while it reads
  r.type('CLS\nLOAD "X"\n'); r.run(30); r.fd.eject(); r.until((x) => x.at(-1) === 'Ready', 1500, 'it gives up'); ok(r.text().includes('No disc in the drive'), 'it says so', r.text()); eq(r.do('PRINT 1'), '1', 'the disc taken out halfway');
});

guard('tape', () => {
  const tape = new Tape(), d = formatted(), r = new Rig(d, tape); r.type('10 PRINT "ON BOTH"\n'); eq(r.do('SAVE "D"'), '', 'on disc'); eq(r.do('TAPE'), '', 'TAPE');
  tape.record(); r.type('CLS\nSAVE "T"\n'); r.run(20); ok(r.text().includes('Press REC'), 'now it is the recorder', r.text()); r.type(' '); r.until((x) => x.at(-1) === 'Ready', 2000, 'SAVE on tape'); tape.stop();
  r.type('NEW\n'); tape.rewind(); tape.play(); r.do('LOAD "T"', 3000); eq(r.do('RUN'), 'ON BOTH', 'LOAD from tape'); eq(r.do('DISC'), '', 'DISC'); ok(r.do('CAT').includes('"D"'), 'and the disc again', r.text());
});
// ---- the discs of the shelf ----
const shelf = (n) => FD1.Disc.fromAFD(new Uint8Array(fs.readFileSync(path.join(ROOT, 'discs', n + '.afd'))));
guard('games', () => {
  const games = [['SPACE ATTACK', 'spaceattack'], ['ALBYMAN', 'albyman'], ['BLUE JAX', 'bluejax', 0x6c00], ['HOP IT!', 'hopit'], ['CHIP SHOP', 'chipshop'], ['SHIP CANAL', 'shipcanal', 0x5400], ['X-VERSION', 'xversion'], ['ASTROMAN', 'astroman', 0x6000], ['NIGHT SHIFT', 'nightshift', 0x6000], ['UNDER GLASS', 'underglass', 0x6000], ['LAST ONE', 'lastone', 0x5000], ['NINE TABLES', 'ninetables', 0x5000], ['LOCK-IN', 'lockin', 0x5000], ['OVERDRIVE', 'overdrive', 0x5000]];
  for (const [name, dir, at = 0x8000] of games) {
    const r = new Rig(shelf('games')); r.do(`LOAD "${name}"`); r.type('RUN\n'); let f = 0; while (r.m.cpu.im !== 2 && f++ < 1500) r.run(1);
    const bin = fs.readFileSync(path.join(ROOT, 'tapes', dir, 'game.bin')); let n = 0; for (let i = 0; i < bin.length; i++) if (r.m.ram[at + i] === bin[i]) n++;
    ok(r.m.cpu.im === 2 && n > bin.length * 0.95, name + ' starts from disc', [r.m.cpu.im, n, bin.length, r.text()]); console.log(`${name}: ${(f / 50).toFixed(1)} seconds after RUN`);
  }
  const r = new Rig(shelf('games')); r.do('LOAD "BOREALIS"'); r.type('RUN\n'); r.run(300); ok(!/Mistake|error|No such/.test(r.text()), 'Borealis runs', r.text());
});
guard('music', () => {
  const d = shelf('music'), r = new Rig(d), m = r.m; const im = (n, max, what) => { let f = 0; while (m.cpu.im !== n) { r.run(1); if (++f > max) throw new Error(what + ': ' + r.text()); } r.run(40); };
  const key = (k) => { m.keyboard.press(k); r.run(4); m.keyboard.release(k); r.run(6); };
  r.do('LOAD "BANDSTAND"'); r.type('RUN\n'); im(2, 1500, 'Bandstand starts'); m.ram[0xc400] = 33; key('F5'); key('KeyS'); im(2, 1500, 'S saves on the disc'); m.ram[0xc400] = 50; key('KeyL'); r.run(150); if (r.text().includes('Any key for more')) { ok(!r.text().includes('Which one?'), 'a long list waits for a key'); key('Space'); r.run(100); }
  ok(r.text().includes('"HOP IT!"') && r.text().includes('Which one?'), 'L shows the tunes', r.text()); const n = /(\d+) "HOP IT!"/.exec(r.text())[1]; r.type(n + '\n'); im(2, 1500, 'L loads it'); ok(m.ram[0xc400] === 33, 'the tune is back', m.ram[0xc400]);
});
guard('office', () => {
  const r = new Rig(shelf('office')), m = r.m, up = () => { let f = 0; r.run(20); while (!r.text().startsWith(' LEDGER ') || m.ram[0x4013] !== m.ram[0x4014]) { r.run(1); if (++f > 2500) throw new Error('no Ledger: ' + r.text()); } r.run(60); };
  const press = (k) => { m.ram[0x4003 + m.ram[0x4013]] = typeof k === 'number' ? k : k.charCodeAt(0); m.ram[0x4013] = (m.ram[0x4013] + 1) & 15; r.run(30); };
  r.do('LOAD "LEDGER"'); r.type('RUN\n'); up(); ok(/Type a word/.test(r.text()), 'Ledger starts from disc', r.text());
  const load = (n) => { press(0x84); press('l'); for (let i = 0; i < 8; i++) press(8); for (const c of n) press(c); press(13); up(); };
  for (const [n, look] of [['HOUSE', 'Our house'], ['LOAN', 'What does a loan'], ['CHIPS', 'chip shop']]) { load(n); ok(r.text().includes(look) && /Here it is/.test(r.text()), n + ' from disc', r.text()); }
  press(0x84); press('n'); for (let i = 0; i < 8; i++) press(8); for (const c of 'MINE') press(c); press(13); press('s'); up(); ok(/The sheet is saved/.test(r.text()), 'saved on disc', r.text()); load('HOUSE'); load('MINE'); ok(r.text().includes('chip shop'), 'and back', r.text());
  const r2 = new Rig(shelf('office')), m2 = r2.m, up2 = () => { let f = 0; r2.run(20); while (!r2.text().startsWith(' COPPERPLATE ') || m2.ram[0x4013] !== m2.ram[0x4014]) { r2.run(1); if (++f > 2500) throw new Error('no Copperplate: ' + r2.text()); } r2.run(60); };
  const press2 = (k) => { m2.ram[0x4003 + m2.ram[0x4013]] = typeof k === 'number' ? k : k.charCodeAt(0); m2.ram[0x4013] = (m2.ram[0x4013] + 1) & 15; r2.run(30); }, load2 = (n) => { press2(0x84); press2('l'); for (let i = 0; i < 8; i++) press2(8); for (const c of n) press2(c); press2(13); up2(); };
  r2.do('LOAD "COPPER"'); r2.type('RUN\n'); up2(); ok(/Just type/.test(r2.text()), 'Copperplate starts from disc', r2.text());
  for (const [n, look] of [['REPLY', 'Mrs Entwistle'], ['MENU', 'CHIP SHOP'], ['GUIDE', 'short walk']]) { load2(n); ok(r2.text().includes(look) && /Here it is/.test(r2.text()), n + ' from disc', r2.text()); }
  press2('Q'); press2(0x84); press2('n'); for (let i = 0; i < 8; i++) press2(8); for (const c of 'NOTE') press2(c); press2(13); press2('s'); up2(); ok(/The text is saved/.test(r2.text()), 'a text on disc', r2.text()); load2('MENU'); load2('NOTE'); ok(r2.text().includes('short walk') && r2.text().includes('Q'), 'and back', r2.text());
});
// Pigeonhole writes the letters, Copperplate reads them from the same disc
guard('pigeon', () => {
  const r = new Rig(shelf('office')), m = r.m, up = (n) => { let f = 0; r.run(20); while (!r.text().startsWith(' ' + n) || m.ram[0x4013] !== m.ram[0x4014]) { r.run(1); if (++f > 3500) throw new Error('no ' + n + ': ' + r.text()); } r.run(60); };
  const press = (k) => { m.ram[0x4003 + m.ram[0x4013]] = typeof k === 'number' ? k : k.charCodeAt(0); m.ram[0x4013] = (m.ram[0x4013] + 1) & 15; r.run(20); }, name = (n) => { for (let i = 0; i < 8; i++) press(8); for (const c of n) press(c); press(13); };
  r.do('LOAD "PIGEON"'); r.type('RUN\n'); up('PIGEONHOLE'); ok(/An empty box/.test(r.text()), 'Pigeonhole starts from disc', r.text());
  for (const [n, look] of [['REPAIRS', 'Entwist'], ['TAPES', 'Bandstand'], ['CLUB', 'Ashworth']]) { press(0x84); press('l'); name(n); up('PIGEONHOLE'); ok(r.text().includes(look) && /Here it is/.test(r.text()), n + ' from disc', r.text()); }
  press(0x83); for (const c of 'Town=Hyde') press(c); press(13); press(0x84); press('w'); name('INVITE'); up('PIGEONHOLE'); ok(/Save them as: LETTERS/.test(r.text()), 'the letters are made', r.text()); press(13); up('PIGEONHOLE'); ok(/Copperplate can print/.test(r.text()), 'and saved', r.text());
  press(0x84); press('q'); r.run(60); r.do('LOAD "COPPER"'); r.type('RUN\n'); up('COPPERPLATE'); press(0x84); press('l'); name('LETTERS'); up('COPPERPLATE'); ok(r.text().includes('Frank Holt') && r.text().includes('Dear Frank'), 'Copperplate opens them', r.text());
});
// Wallchart draws a sheet, and what it saves is still a sheet for Ledger
guard('charts', () => {
  const r = new Rig(shelf('office')), m = r.m, calm = () => m.ram[0x4013] === m.ram[0x4014] && m.cpu.halted, wait = (c, what) => { let f = 0; r.run(20); while (!c()) { r.run(1); if (++f > 3500) throw new Error(what + ': ' + r.text()); } r.run(60); };
  const press = (k) => { m.ram[0x4003 + m.ram[0x4013]] = typeof k === 'number' ? k : k.charCodeAt(0); m.ram[0x4013] = (m.ram[0x4013] + 1) & 15; r.run(20); }, name = (n) => { for (let i = 0; i < 8; i++) press(8); for (const c of n) press(c); press(13); };
  const sheet = (n) => wait(() => r.text().startsWith(' ' + n) && calm(), 'no ' + n), chart = (n) => wait(() => m.iris.regs[0] === 0x25 && calm(), 'no chart ' + n), kind = () => m.ram[0x9400 + 33];
  r.do('LOAD "CHARTS"'); r.type('RUN\n'); sheet('WALLCHART'); ok(/load a sheet/.test(r.text()), 'Wallchart starts from disc', r.text());
  for (const [n, k] of [['HOUSE', 4], ['TEA', 3], ['CHIPS', 1]]) { press(0x84); press('l'); name(n); chart(n); ok(kind() === k, n + ' from disc', kind()); if (n !== 'CHIPS') { press(13); sheet('WALLCHART'); } }
  press('h'); r.run(100); press(13); sheet('WALLCHART'); press(0x84); press('n'); name('MINE'); press('s'); sheet('WALLCHART'); ok(/Saved, with its chart/.test(r.text()), 'saved', r.text());
  press(0x84); press('q'); r.run(60); r.do('LOAD "LEDGER"'); r.type('RUN\n'); sheet('LEDGER'); press(0x84); press('l'); name('MINE'); sheet('LEDGER'); ok(r.text().includes('Denise') && kind() === 2, 'Ledger opens it, chart and all', r.text());
});
guard('forge', () => {
  const r = new Rig(shelf('forge')), m = r.m, up = () => { let f = 0; r.run(20); while (!r.text().startsWith(' FORGE ') || m.ram[0x4013] !== m.ram[0x4014]) { r.run(1); if (++f > 2500) throw new Error('no Forge: ' + r.text()); } r.run(20); };
  const press = (c) => { m.ram[0x4003 + m.ram[0x4013]] = c; m.ram[0x4013] = (m.ram[0x4013] + 1) & 15; r.run(8); }, write = (s) => { for (const c of s) press(c.charCodeAt(0)); }, first = () => String.fromCharCode(...m.ram.slice(0x8c00, 0x8c06));
  r.do('LOAD "FORGE"'); r.type('RUN\n'); up(); ok(first() === '; COLO', 'Forge starts', r.text());
  write('; own '); press(0x84); write('n'); for (let i = 0; i < 8; i++) press(8); write('FORGE'); press(13); write('s'); up(); ok(r.text().includes('The text is saved'), 'S', r.text()); press(0x82); r.run(60); press(0x84); write('m'); up(); ok(r.text().includes('machine code is saved'), 'M', r.text());
  press(0x84); write('l'); for (let i = 0; i < 8; i++) press(8); write('BALL'); press(13); up(); ok(first() === '; BALL', 'L: an example', r.text()); press(0x84); write('l'); for (let i = 0; i < 8; i++) press(8); write('FORGE'); press(13); up(); ok(first() === '; own ', 'L: my own', r.text());
  press(0x84); write('l'); for (let i = 0; i < 8; i++) press(8); write('LAMPS'); press(13); up(); ok(first() === '; LAMP', 'L: Lamplighter', r.text()); press(0x83); r.run(60); if (/Not saved/.test(r.text())) press(0x83); for (let i = 0; i < 1500 && m.iris.vram[0x3780] !== 159; i++) r.run(1); r.run(20); ok(m.iris.vram[0x3780] === 159 && m.iris.vram[0x3880 + 128] === 1, 'Lamplighter plays from the disc'); m.keyboard.press('Escape'); r.run(20); m.keyboard.release('Escape'); r.run(30); m.keyboard.press('Space'); r.run(8); m.keyboard.release('Space'); r.run(40); press(0x84); write('l'); for (let i = 0; i < 12; i++) press(8); write('FORGE'); press(13); up(); ok(first() === '; own ', 'and my own again', r.text());
  press(0x84); write('l'); write('X'); press(13); r.run(150); ok(/No such|not found|no file/i.test(r.text()), 'a name that is not there', r.text()); r.type('GOTO 180\n'); up(); ok(first() === '; own ' && r.text().includes('did not work'), 'nothing lost', r.text());
  press(0x84); write('q'); r.run(60); const s = r.do('CAT'); ok(/"EDITOR"/.test(s) && /"FORGE.BIN"/.test(s) && /"SIREN"/.test(s), 'CAT', s); console.log(s);
});
guard('blaise', () => {
  const r = new Rig(shelf('blaise')), m = r.m, press = (k) => { m.ram[0x4003 + m.ram[0x4013]] = typeof k === 'number' ? k : k.charCodeAt(0); m.ram[0x4013] = (m.ram[0x4013] + 1) & 15; r.run(8); }, write = (s) => { for (const c of s) press(c); }, name = (n) => { for (let i = 0; i < 8; i++) press(8); write(n); press(13); };
  const up = () => { let f = 0; r.run(20); while (!r.text().startsWith(' BLAISE ') || m.ram[0x4013] !== m.ram[0x4014]) { r.run(1); if (++f > 2500) throw new Error('no Blaise: ' + r.text()); } r.run(20); }, first = () => String.fromCharCode(...m.ram.slice(0x9a00, 0x9a0d));
  const run = (want, max) => { press(0x83); let f = 0; while (!r.text().includes(want)) { r.run(1); if (++f > max) throw new Error('no ' + want + ': ' + r.text()); } r.run(30); m.keyboard.press('Space'); r.run(8); m.keyboard.release('Space'); up(); };
  r.do('LOAD "BLAISE"'); r.type('RUN\n'); up(); ok(first() === 'program hello', 'Blaise starts from disc', r.text()); run('3.14159', 500); ok(/Back in one piece/.test(r.text()), 'HELLO runs', r.text());
  press(0x84); write('n'); name('MINE'); write('s'); up(); ok(/The text is saved/.test(r.text()), 'S', r.text()); press(0x82); r.run(60); press(0x84); write('m'); up(); ok(/machine code is saved/.test(r.text()), 'M', r.text());
  press(0x84); write('l'); name('HANOI'); up(); ok(first() === 'program hanoi', 'HANOI', r.text()); press(0x84); write('l'); name('GARDEN'); up(); ok(first() === 'program garde', 'GARDEN'); press(0x84); write('l'); name('MAZE'); up(); ok(first() === 'program maze;', 'MAZE'); press(0x84); write('l'); name('MINE'); up(); ok(first() === 'program hello', 'and my own', r.text());
  press(0x84); write('l'); name('NOTHERE'); r.run(150); r.type('GOTO 170\n'); up(); ok(first() === 'program hello' && r.text().includes('did not work'), 'nothing lost', r.text());
  press(0x84); write('q'); r.run(60); const s = r.do('CAT'); ok(/"PASCAL"/.test(s) && /"MINE.BIN"/.test(s) && /"RUNTIME"/.test(s), 'CAT', s);
});
guard('formby', () => {
  const r = new Rig(shelf('formby')), m = r.m, press = (k) => { m.ram[0x4003 + m.ram[0x4013]] = typeof k === 'number' ? k : k.charCodeAt(0); m.ram[0x4013] = (m.ram[0x4013] + 1) & 15; r.run(8); }, write = (s) => { for (const c of s) press(c); }, name = (n) => { for (let i = 0; i < 8; i++) press(8); write(n); press(13); };
  const up = () => { let f = 0; r.run(20); while (!r.text().startsWith(' FORMBY ') || m.ram[0x4013] !== m.ram[0x4014]) { r.run(1); if (++f > 2500) throw new Error('no Formby: ' + r.text()); } r.run(20); }, first = () => String.fromCharCode(...m.ram.slice(0xb600, 0xb610));
  const run = (want, max) => { press(0x83); let f = 0; while (!r.text().includes(want)) { r.run(1); if (++f > max) throw new Error('no ' + want + ': ' + r.text()); } r.run(30); m.keyboard.press('Space'); r.run(8); m.keyboard.release('Space'); up(); };
  r.do('LOAD "FORMBY"'); r.type('RUN\n'); up(); ok(first() === 'C     The first ', 'Formby starts from disc', r.text()); run('3.16228', 500); ok(/Back in one piece/.test(r.text()), 'HELLO runs', r.text());
  press(0x84); write('n'); name('MINE'); write('s'); up(); ok(/The text is saved/.test(r.text()), 'S', r.text()); press(0x82); r.run(60); press(0x84); write('m'); up(); ok(/machine code is saved/.test(r.text()), 'M', r.text());
  press(0x84); write('l'); name('PRIMES'); up(); ok(first() === 'C     How many p', 'PRIMES', r.text()); press(0x84); write('l'); name('TEA'); up(); ok(first() === 'C     A mug of t', 'TEA'); press(0x84); write('l'); name('RIPPLE'); up(); ok(first() === 'C     A drop fal', 'RIPPLE'); press(0x84); write('l'); name('MINE'); up(); ok(first() === 'C     The first ', 'and my own', r.text());
  press(0x84); write('l'); name('NOTHERE'); r.run(150); r.type('GOTO 170\n'); up(); ok(first() === 'C     The first ' && r.text().includes('did not work'), 'nothing lost', r.text());
  press(0x84); write('q'); r.run(60); const s = r.do('CAT'); ok(/"FORTRAN"/.test(s) && /"MINE.BIN"/.test(s) && /"RUNTIME"/.test(s), 'CAT', s);
});
guard('tunes', () => {
  // --share 2/4: the second quarter of them, to run four side by side
  const [mine, of] = (process.argv[process.argv.indexOf('--share') + 1] || '').match(/^\d+\/\d+$/) ? process.argv[process.argv.indexOf('--share') + 1].split('/').map(Number) : [1, 1];
  for (const t of require('./tunes.js').all().filter((_, i) => i % of === mine - 1)) {
    const r = new Rig(shelf('music')), m = r.m; r.do('HIMEM &B600'); r.do(`LOAD "${t.name}" CODE`); ok(t.bytes.every((b, i) => m.ram[0xb600 + i] === b), t.name + ' loads', r.text()); r.do('CALL &B609');
    let on = 0, full = 0; const f = Math.ceil(t.seconds * 50), notes = new Set(); const buf = new Float32Array(441), hear = (n) => { while (n--) { r.run(1); m.ay.render(buf, 441, 22050); } }; for (let i = 0; i < f; i++) { hear(1); const v = [8, 9, 10].filter((k) => m.ay.regs[k] & 31); if (v.length) on++; if (v.length === 3) full++; notes.add(m.ay.regs[0] | m.ay.regs[1] << 8); }
    ok(on > f * 0.9 && full > f * 0.3 && notes.size > 8, t.name + ' plays to the end', [on, full, f, notes.size]); r.type('CALL &B60C\n'); hear(60); ok(![8, 9, 10].some((k) => m.ay.regs[k] & 31), t.name + ' stops'); console.log(`${t.name}: ${t.seconds.toFixed(0)} s, a sound ${(on / f * 100).toFixed(0)}%, three voices ${(full / f * 100).toFixed(0)}%`);
  }
});
console.log(`${pass} passed, ${fail} failed`);
process.exitCode = fail ? 1 : 0;
