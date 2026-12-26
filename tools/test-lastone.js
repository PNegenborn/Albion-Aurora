// Tests for The Last One Out: types whole sentences into an emulated Aurora
// and reads the answers from the screen. One robot walks the whole story.
// Usage: node tools/test-lastone.js [--part story|words|light|tape|ends] [--picture folder]
'use strict';
const fs = require('fs'), path = require('path');
const Aurora = require('../emu/js/aurora.js'), Iris = require('../emu/js/iris.js'), Tape = require('../emu/js/tape.js'), { png } = require('./spaceattack.js');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'tapes', 'lastone'), rom = new Uint8Array(fs.readFileSync(path.join(ROOT, 'rom', 'aurora.rom'))), code = fs.readFileSync(path.join(DIR, 'game.bin'));
const sym = {}; for (const l of fs.readFileSync(path.join(DIR, 'game.sym'), 'utf8').split('\n')) { const [a, n] = l.split(' '); if (n) sym[n] = parseInt(a, 16); }
const S = require('./lastone-story.js');
const picAt = process.argv.indexOf('--picture'), partAt = process.argv.indexOf('--part'), part = (n) => partAt < 0 || process.argv[partAt + 1] === n;
let pass = 0, fail = 0; const ok = (c, name, got) => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (got === undefined ? '' : ': ' + JSON.stringify(got))); } };
class Game {
  constructor() {
    this.m = new Aurora(rom, { revision: 2 }); this.run(200); this.keys('HIMEM &5000\r'); this.m.ram.set(code, 0x5000); this.keys('CALL &5000\r'); this.run(60); this.all = '';
  }
  run(n) { while (n--) this.m.runFrame(); }
  keys(t) { for (const c of t) { while (((this.m.ram[0x4013] + 1) & 15) === this.m.ram[0x4014]) this.m.runFrame(); this.m.ram[0x4003 + this.m.ram[0x4013]] = c.charCodeAt(0); this.m.ram[0x4013] = (this.m.ram[0x4013] + 1) & 15; } this.run(3); }
  row(r) { let s = ''; for (let i = 0; i < 40; i++) { const c = this.m.iris.vram[0x3800 + (r * 40 + i) * 2]; s += c ? String.fromCharCode(c) : ' '; } return s; }
  get rows() { return Array.from({ length: 14 }, (_, i) => this.row(10 + i)); }
  get waits() { const r = this.row(23); return /^ > ?/.test(r) ? 'line' : /more\.\.\./.test(r) ? 'more' : ''; }
  // until the Aurora wants something; everything said meanwhile
  settle(max = 1500) {
    let last = '', still = 0, said = [], prev = this.rows; const grow = () => { const now = this.rows; if (now.join() === prev.join()) return false; let k = 0; for (; k < 14; k++) if (prev.slice(k).map((x) => x.trimEnd()).join('\n') === now.slice(0, 14 - k).map((x) => x.trimEnd()).join('\n')) break; prev = now; return true; };
    for (let f = 0; f < max; f++) { this.m.runFrame(); if (grow()) still = 0; else if (++still > 12) { const w = this.waits; if (w === 'more') { said.push(...this.rows); this.keys(' '); still = 0; continue; } if (w === 'line' || still > 40) break; } }
    return said.concat(this.rows).join(' ').replace(/\s+/g, ' ');
  }
  begin() { this.keys(' '); return this.settle(); }
  // type a line; the answer is everything after it
  say(t) { this.keys(t); this.run(4); this.keys('\r'); const s = this.settle(), i = s.lastIndexOf('> ' + t.toUpperCase().trim()); const j = i < 0 ? s.lastIndexOf('> ' + t.trim()) : i; const out = (j < 0 ? s : s.slice(j + 2 + t.trim().length)).replace(/more\.\.\./g, '').replace(/ > _?\s*$/, '').trim(); this.all += `\n> ${t}\n${out}`; return out; }
  v(n, o = 0) { return this.m.ram[sym[n] + o]; } flag(n) { return this.v('flags', S.fl(n)); } loc(n) { return this.v('locs', S.no(n) - 1); } get room() { return S.PLACES[this.v('room') - 1]; }
  picture(name) { if (picAt < 0) return; this.run(2); const f = this.m.iris.frame, W = Iris.WIDTH, H = Iris.HEIGHT; png(path.join(process.argv[picAt + 1], 'lo-' + name + '.png'), W * 2, H * 2, (x, y) => { const p = f[(y >> 1) * W + (x >> 1)]; return [p & 255, p >> 8 & 255, p >> 16 & 255]; }); }
}
const STORY = [['OPEN DRAWER', /torch/], ['TAKE TORCH', /Taken/], ['EAST, EAST AND EAST', /KITCHEN|sink/i], ['OPEN RADIO', /batteries roll/], ['PUT BATTERIES IN TORCH', /right way round/], ['SWITCH ON TORCH', /yellow beam/], ['OPEN TIN', /ginger/], ['TAKE BISCUIT', /Taken/], ['W', /You can go/], ['W', /./], ['N', /oscilloscope/], ['TAKE SCREWDRIVER AND BAG', /Taken/], ['S', /./], ['S', /drawing board/], ['TAKE MAGNET', /belt buckle/], ['N', /./], ['E', /./], ['E', /./], ['UNSCREW THE PLUG WITH THE SCREWDRIVER', /oyster/],
  ['W', /./], ['D', /half moon/], ['OPEN COAT', /stamp/], ['D', /fuse box/], ['PUT FUSE IN FUSE BOX', /hum/], ['U', /./], ['E', /wallpaper/], ['EXAMINE RADIATOR', /letter/], ['READ POSTER', /shaft/], ['STICK STAMP ON LETTER', /straight/], ['W', /./], ['N', /Shelves/], ['TAKE STRING', /Taken/], ['S. U', /./], ['PRESS BUTTON', /wakes up/], ['GO UP', /pigeon/], ['TAKE LEAD', /wasted byte/], ['GIVE BISCUIT TO PIGEON', /rafter/], ['TAKE LEAD', /warm/], ['D', /./], ['W', /./], ['CONNECT LEAD TO AURORA', /One end/], ['SWITCH ON AURORA', /colours come up/],
  ['E', /./], ['D', /./], ['N', /pit/], ['EXAMINE PIT', /key/], ['TIE STRING TO MAGNET', /reef knot/], ['LOWER MAGNET INTO SHAFT', /clack/], ['S', /./], ['UNLOCK DOOR WITH KEY', /cobbles/], ['U', /./], ['LIGHTS OFF', /one row after the other/], ['D', /./], ['SWITCH OFF THE LIGHTS', /are dark/], ['S', /Ray/], ['POST LETTER', /Stalybridge/], ['GIVE BAG TO RAY', /Shopping/]];
const walk = (g, list) => { for (const [t, re] of list) { const a = g.say(t); ok(re.test(a), t, a.slice(0, 200)); } };
if (part('story')) {
  const g = new Game(); g.picture('title'); ok(/half past eleven/.test(g.begin()), 'the beginning'); g.picture('office'); walk(g, STORY.slice(0, 3)); g.picture('kitchen'); walk(g, STORY.slice(3, 23)); g.picture('cellar'); walk(g, STORY.slice(23, 35)); g.picture('loft'); walk(g, STORY.slice(35, 41)); g.picture('aurora'); walk(g, STORY.slice(41, 53)); g.picture('hall'); walk(g, STORY.slice(53)); g.picture('yard'); ok(g.v('score') === 90, 'ninety before the last step', g.v('score'));
  const e = g.say('E'); ok(/puzzle them on Monday/.test(e) && /100/.test(e) && /Nothing left undone/.test(e), 'the good end', e.slice(-300)); g.picture('end'); ok(g.v('score') === 100, 'a hundred', g.v('score')); g.keys(' '); g.run(60); ok(g.m.cpu.im === 2 && g.v('tuneon') === 1, 'and the title again'); if (picAt > 0) fs.writeFileSync(path.join(process.argv[picAt + 1], 'lo-story.txt'), g.all);
}
if (part('words')) {
  const g = new Game(); g.begin(); const t = (s, re) => { const a = g.say(s); ok(re.test(a), s, a.slice(0, 160)); };
  t('FROBNICATE DESK', /do not know the word "FROBNICATE"/); t('x desk', /rule a line/); t('open it', /drawer sticks/); t('take', /What exactly/); t('take all', /torch: Taken/); t('i', /You carry a torch and a note\./); t('read note', /DOES THE LIGHTS/); t('drop torch', /put it down/); t('oops', /no more about it/); ok(g.loc('TORCH') === 255, 'OOPS puts the torch back in your hands', g.loc('TORCH')); t('save', /Saved/); t('go east then take screen', /stays where/); ok(g.room === 'benches', 'two sentences on a line', g.room); t('restore', /we are back/); ok(g.room === 'office', 'RESTORE', g.room);
  t('n', /cannot go/); t('hint', /radio/); t('help', /HINT/); t('xyzzy', /Manchester/); t('score', /0\./); t('switch torch', /ON, or turn it OFF/); t('light torch', /no batteries/); t('look at window', /canal/); t('kitchen', /do not know/); t('take the lead', /nothing like that/); t('take desk', /stays/); t('look', /corner of the BASIC team/); t('desk', /Start with|know/); t('drop all', /note: You put/); t('i', /nothing but/);
  t('e, n', /./); t('take bag', /Taken/); t('open bag', /not going to be the first/); t('wait', /minute/); const before = g.v('minute'); g.say('help'); ok(g.v('minute') === before, 'HELP takes no time');
  // everything named can be looked at, everywhere, without a crash
  for (const r of S.PLACES) { g.m.ram[sym.room] = S.at(r); g.m.ram[sym.locs + S.no('TORCH') - 1] = 255; g.m.ram[sym.flags + S.fl('torch')] = 1; const l = g.say('look'); ok(l.length > 40, 'look at ' + r, l); }
}
if (part('light')) {
  const g = new Game(); g.begin(); g.m.ram[sym.room] = S.at('hall'); ok(/pitch dark/.test(g.say('n')), 'the stock room is dark'); ok(/lose a finger/.test(g.say('take string')), 'nothing can be done in the dark'); ok(/half moon|cellar/.test(g.say('s')), 'but you can go back');
  g.m.ram[sym.flags + S.fl('power')] = 1; g.m.ram[sym.room] = S.at('hall'); ok(/Shelves|string/.test(g.say('n')), 'with the power on you can see'); ok(/steel box/.test(g.say('enter lift')) && g.room === 'lift', 'into the lift', g.room); g.say('press button'); g.say('out'); ok(g.room === 'landing', 'and out upstairs', g.room); g.say('lights off'); ok(/ Clunk|They/.test(' ' + g.say('lights on')), 'lights on again'); g.say('d'); ok(/locked/i.test(g.say('s')), 'the front door is locked'); g.m.ram[sym.locs + S.no('KEY') - 1] = 255; g.say('open door'); g.say('s'); ok(g.room === 'yard', 'outside', g.room); g.picture('lit'); ok(/Lights/.test(g.say('e')) && !g.v('over'), 'Ray sends you back for the lights');
}
if (part('ends')) {
  const g = new Game(); g.begin(); for (const [n, x] of [['power', 1], ['up', 0], ['down', 0], ['door', 1]]) g.m.ram[sym.flags + S.fl(n)] = x; g.m.ram[sym.room] = S.at('hall'); g.say('out'); const e2 = g.say('get in the van'); ok(/Did you leave one on/.test(e2) && /empty seat/.test(e2), 'the sad end', e2.slice(-200)); g.keys(' '); g.run(80);
  g.m.ram[0x4036] = 1; g.run(60); let s = ''; for (let i = 0; i < 960; i++) s += String.fromCharCode(g.m.iris.vram[0x3800 + i * 2]); ok(g.m.cpu.im === 1, 'ESC on the title goes back to BASIC', g.m.cpu.im);
  const q = new Game(); q.begin(); q.m.ram[0x4036] = 1; q.run(30); ok(/Stop\?/.test(q.rows.join(' ')), 'ESC asks first', q.rows.slice(-3)); q.keys('N'); q.run(30); ok(q.waits === 'line', 'N goes on'); for (let i = 0; i < 40; i++) q.say(i & 1 ? 'w' : 'e'); ok(q.waits === 'line', 'forty moves on'); ok(q.v('hour') === 0 && q.v('minute') === 10, 'and it is past midnight', [q.v('hour'), q.v('minute')]);
}
if (part('tape')) {
  const tape = new Tape(); tape.loadATB(fs.readFileSync(path.join(ROOT, 'tapes', 'lastone.atb'))); const m = new Aurora(rom, { tape }); const run = (n) => { while (n--) m.runFrame(); }; run(200);
  const type = (t) => { for (const c of t) { while (((m.ram[0x4013] + 1) & 15) === m.ram[0x4014]) m.runFrame(); m.ram[0x4003 + m.ram[0x4013]] = c.charCodeAt(0); m.ram[0x4013] = (m.ram[0x4013] + 1) & 15; } }; const line = () => { let s = ''; for (let i = 0; i < 960; i++) s += String.fromCharCode(m.iris.vram[0x3800 + i * 2]); return s; };
  type('LOAD ""\r'); run(10); tape.play(); let f = 0; while (!/Ready[^]*Ready/.test(line()) && f++ < 3000) m.runFrame(); tape.stop(); type('RUN\r'); run(10); tape.play(); f = 0; while (m.cpu.im !== 2 && f++ < 20000) m.runFrame(); ok(m.cpu.im === 2, 'the tape loads and starts', f); ok(Buffer.from(m.ram.slice(0x5000, 0x5000 + code.length)).equals(code), 'byte for byte');
}
console.log(`${pass} passed, ${fail} failed`); process.exitCode = fail ? 1 : 0;
