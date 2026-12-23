// Makes the manual: puts the pictures of tools/manual-art.js into the text,
// types every listing into the emulated Aurora and takes the screens from it.
// Run: node tools/manual.js   -> manual/volume1.html (A5 pages; it prints as a book)
// In the text: <page> is one page, {page:id} the number of <page id="id">, {pic:name}, {screen:name}, {listing:name},
// {address} and {phone}.
'use strict';
const fs = require('fs');
const path = require('path');
const Aurora = require('../emu/js/aurora.js');
const Iris = require('../emu/js/iris.js');
const Tape = require('../emu/js/tape.js');
const { photo, matrix, SPOT, plate } = require('./press.js');
const { WORDS, LATER, MESSAGES } = require('./manual-words.js');
const { PICS, ADDRESS, PHONE, INK } = require('./manual-art.js');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'manual');
const rom = new Uint8Array(fs.readFileSync(path.join(ROOT, 'rom', 'aurora.rom')));

// The listings, exactly as they are typed. want: what has to be on the screen.
const LISTINGS = {
  hello: { text: 'PRINT "HELLO"', want: ['HELLO'] },
  sum: { text: 'PRINT 12*12', want: ['144'] },
  colours: { plate: true, text: '10 FOR I%=1 TO 15\n20 COLOUR I%:PRINT "HELLO FROM COLOUR ";I%\n30 NEXT', run: true, want: ['HELLO FROM COLOUR 1', 'HELLO FROM COLOUR 15'] },
  // chapter 2
  small: { text: 'print "HELLO"', want: ['Mistake'] },
  wrong: { text: '10 PRINT "GOOD MORNIG"\n20 PRINT "MANCHESTER"', then: 'LIST\n', want: ['10 PRINT "GOOD MORNIG"'] },
  right: { before: '10 PRINT "GOOD MORNIG"\n20 PRINT "MANCHESTER"\n', text: '10 PRINT "GOOD MORNING"\nLIST', want: ['10 PRINT "GOOD MORNING"', '20 PRINT "MANCHESTER"'], shot: true },
  ever: { text: '10 PRINT "THE AURORA IS PATIENT"\n20 GOTO 10', run: true, esc: true, want: ['Escape in line '], after: 'CONT\n', shot: true },
  // chapter 3
  meet: { text: '10 PRINT "WHAT IS YOUR NAME";\n20 INPUT N$\n30 PRINT "HOW DO YOU DO, ";N$', run: true, answer: 'HAROLD\n', want: ['WHAT IS YOUR NAME? HAROLD', 'HOW DO YOU DO, HAROLD'], shot: true },
  // chapter 6
  test: { text: 'PRINT 2+2', want: ['4'] },
  average: { text: '10 total=0\n20 FOR i=1 TO 3\n30 READ n:total=total+n\n40 NEXT\n50 PRINT "AVERAGE ";total/i\n60 DATA 4,5,6', run: true, want: ['AVERAGE 3.75'] },
  look: { before: '10 total=0\n20 FOR i=1 TO 3\n30 READ n:total=total+n\n40 NEXT\n50 PRINT "AVERAGE ";total/i\n60 DATA 4,5,6\nRUN\n', text: 'PRINT total,i', want: ['15        4'] },
  // chapter 4
  sums: { text: 'PRINT 7/2\nPRINT 2+3*4\nPRINT (2+3)*4', want: ['3.5', '14', '20'] },
  quoted: { text: 'PRINT "7*8=";7*8', want: ['7*8=56'] },
  apples: { text: '10 apples=12\n20 PRINT apples\n30 apples=apples-1\n40 PRINT "ONE EATEN, ";apples;" LEFT"', run: true, want: ['12', 'ONE EATEN, 11 LEFT'] },
  age: { text: '10 INPUT "WHAT IS YOUR NAME";name$\n20 INPUT "HOW OLD ARE YOU";age\n30 PRINT "IN 2000 YOU WILL BE ";age+16;", ";name$', run: true, answer: 'WINIFRED\n44\n', want: ['IN 2000 YOU WILL BE 60, WINIFRED'], shot: true },
  teapot: { text: 'PRINT "TEA"+"POT"', want: ['TEAPOT'] },
  choice: { text: '10 INPUT "WHAT IS 7*8";a\n20 IF a=56 THEN PRINT "YES" ELSE PRINT "NO, ";7*8', run: true, answer: '54\n', want: ['NO, 56'] },
  table: { text: '10 INPUT "WHICH TABLE";t\n20 FOR i=1 TO 10\n30 PRINT i;" TIMES ";t;" IS ";i*t\n40 NEXT', run: true, answer: '7\n', want: ['1 TIMES 7 IS 7', '10 TIMES 7 IS 70'], shot: true },
  liftoff: { text: '10 FOR n=10 TO 0 STEP -1\n20 PRINT n\n30 WAIT 25\n40 NEXT\n50 PRINT "LIFT OFF"', run: true, frames: 350, want: ['10', '0', 'LIFT OFF'] },
  dice: { text: '10 REPEAT\n20 PRINT "YOU THROW ";RND(6);" AND ";RND(6)\n30 INPUT "AGAIN (Y/N)";a$\n40 UNTIL a$="N"', run: true, answer: 'Y\nN\n', want: ['AGAIN (Y/N)? N', 'Ready'] },
  guess: { text: '10 secret=RND(100)\n20 tries=0\n30 REPEAT\n40 INPUT "YOUR GUESS";g\n50 tries=tries+1\n60 IF g<secret THEN PRINT "HIGHER"\n70 IF g>secret THEN PRINT "LOWER"\n80 UNTIL g=secret\n90 PRINT "YES! IN ";tries;" TRIES"', run: true, play: halve, want: [], shot: true },
  sign: { text: '10 PROC sign("OPEN")\n20 PROC sign("BACK IN TEN MINUTES")\n30 END\n100 DEF PROC sign(t$)\n110 PRINT STRING$(LEN(t$)+4,"*")\n120 PRINT "* ";t$;" *"\n130 PRINT STRING$(LEN(t$)+4,"*")\n140 ENDPROC', run: true, want: ['* OPEN *', '* BACK IN TEN MINUTES *'], shot: true },
  weather: { text: '10 DIM w$(5)\n20 FOR i=1 TO 5\n30 READ w$(i)\n40 NEXT\n50 PRINT "MANCHESTER TODAY:"\n60 PRINT w$(RND(5));", THEN ";w$(RND(5))\n70 DATA RAIN,DRIZZLE,SHOWERS\n80 DATA FOG,"SUN, BRIEFLY"', run: true, want: ['MANCHESTER TODAY:'], shot: true },
  // chapter 5
  green: { text: 'COLOUR 14,4:BORDER 4:CLS', want: ['Ready'], check: (m) => screenHas(m, 14, 4) },
  orange: { before: 'COLOUR 14,4:BORDER 4:CLS\n', text: 'PALETTE 4,3,1,0', want: ['Ready'], check: (m) => colourAt(m, 200, 100, [255, 85, 0]) },
  sky: { text: `10 COLOUR 15,1:BORDER 0:CLS
20 FOR i=0 TO 11
30 READ k:BAND i*16,1,k
40 NEXT
50 BAND ON
60 PRINT TAB(12);"GOOD EVENING"
70 DATA 1,2,3,19,34,33
80 DATA 49,53,56,57,61,62`, run: true, want: ['            GOOD EVENING'], plate: true, check: (m) => { colourAt(m, 200, 5, [0, 0, 85]); colourAt(m, 200, 185, [255, 255, 170]); } },
  star: { text: `10 COLOUR 15,0:MODE 3:BORDER 0
20 FOR a=0 TO 96 STEP 4
30 GCOLOUR 9+(a DIV 4) MOD 7
40 MOVE 64,a:DRAW 64+a*2/3,96
50 DRAW 64,192-a:DRAW 64-a*2/3,96
60 DRAW 64,a
70 NEXT
80 REM wait for a key
90 REPEAT:UNTIL INKEY$<>"""`, run: true, frames: 300, want: [], plate: true },
  one: { text: 'SOUND 0,209,12,50', want: ['Ready'], notes: [209] },
  scale: { text: `10 FOR i=1 TO 8
20 READ n
30 SOUND 0,n,12,15
40 NEXT
50 DATA 418,372,332,313
60 DATA 279,248,221,209`, run: true, frames: 200, want: ['Ready'], notes: [418, 372, 332, 313, 279, 248, 221, 209] },
  tune: { text: `10 REPEAT
20 READ n,d
30 IF n>0 THEN SOUND 0,n,12,d:SOUND 1,n*2,8,d
40 UNTIL n=0
50 DATA 279,10,209,10,209,20,248,10
60 DATA 221,10,279,20,313,10,248,10
70 DATA 332,10,279,10,372,20,418,40,0,0`, run: true, frames: 260, want: ['Ready'], notes: [279, 209, 248, 221, 279, 313, 248, 332, 279, 372, 418] },
  teatime: { text: `10 REM ** TEATIME **
20 COLOUR 14,0:MODE 1:BORDER 0
30 FOR t=200 TO 204 STEP 4
40 READ a$,b$,c$,d$,e$,f$,g$,h$
50 DEFTILE t,a$,b$,c$,d$,e$,f$,g$,h$
60 NEXT
70 SPRITE SIZE 2
80 x%=120:sugar%=0:lost%=0
90 REPEAT
100 u%=RND(236):v%=8
110 REPEAT
120 IF KEY(75) AND x%>3 THEN x%=x%-4
130 IF KEY(76) AND x%<237 THEN x%=x%+4
140 v%=v%+2+sugar% DIV 5
150 SPRITE 0,x%,172,200
160 SPRITE 1,u%,v%,204
170 WAIT 1
180 UNTIL v%>164
190 hit%=ABS(u%-x%)<13
200 IF hit% THEN PROC plop ELSE PROC oops
210 UNTIL lost%=3
220 PRINT "THE TEA IS COLD"
230 END
300 DEF PROC plop
310 sugar%=sugar%+1:SOUND 0,209,12,4
320 SOUND 0,140,12,6
330 CLS:PRINT "SUGAR ";sugar%
340 ENDPROC
400 DEF PROC oops
410 lost%=lost%+1:NOISE 2,20,12,10
420 ENDPROC
500 DATA 00000000,FFFFFF00,F6666FFF,FFFFFF0F
510 DATA FFFFFFFF,FFFFFF00,0FFFF000,DDDDDDDD
520 DATA 00000000,00000000,00FFFF00,00FFF700
530 DATA 00FFF700,00777700,00000000,00000000`, run: true, play: tea, frames: 1, want: [] },
  load: { text: 'LOAD ""', tape: true }, save: { text: 'SAVE "MEET"', tape: true }, verify: { text: 'VERIFY "MEET"', tape: true },
};
for (const k of ['hello', 'sum', 'colours']) LISTINGS[k].shot = true;
// Plays the guessing game by halving, and proves "never more than seven turns".
function halve(m) {
  let lo = 1, hi = 100;
  for (let turn = 1; turn <= 7; turn++) {
    const g = (lo + hi) >> 1; type(m, g + '\n'); frames(m, 30);
    const r = rows(m).filter(Boolean); if (r.some((x) => x === `YES! IN ${turn} TRIES`)) return;
    if (r[r.length - 2] === 'HIGHER') lo = g + 1; else if (r[r.length - 2] === 'LOWER') hi = g - 1; else throw new Error('guess: no hint\n' + r.join('\n'));
  }
  throw new Error('guess: more than seven turns');
}
// What chapter 5 says about colours, notes and its game.
function colourAt(m, x, y, c) { const p = m.iris.frame[(y + 24) * Iris.WIDTH + x + 32], got = [p & 255, (p >> 8) & 255, (p >> 16) & 255]; if (c.some((v, i) => v !== got[i])) throw new Error(`colour at ${x},${y}: ${got}, not ${c}`); }
function screenHas(m, f, b) { if (m.iris.vram[0x3800 + 41 * 2 + 1] !== (b << 4 | f)) throw new Error('not in those colours'); }
// A robot drinks tea: it runs to every lump until it gets too fast, takes the picture on the way, and loses in the end.
function tea(m) {
  frames(m, 60); const v = m.iris.vram, sp = (m.iris.regs[4] & 127) << 7, map = (m.iris.regs[2] & 0x38) << 8, k = m.keyboard;
  const row = (y) => Array.from({ length: 32 }, (_, x) => String.fromCharCode(v[map + (y * 32 + x) * 2] & 127)).join('').trimEnd();
  let photographed = false;
  for (let i = 0; i < 15000; i++) {
    m.runFrame(); const cup = v[sp + 1], lump = v[sp + 5]; k.release('l'); k.release('r'); if (lump < cup - 4) k.pressAt('l', 9, 3); else if (lump > cup + 4) k.pressAt('r', 9, 4);
    const got = +(/^SUGAR (\d+)/.exec(row(0)) || [0, 0])[1]; if (!photographed && got === 7 && v[sp + 4] > 70 && v[sp + 4] < 100) { shot(m, 'teatime'); photographed = true; }
    if (row(1) === 'THE TEA IS COLD') { if (got < 10 || !photographed) throw new Error('teatime: too hard, only ' + got); k.release('l'); k.release('r'); return; }
  }
  throw new Error('teatime: it does not end');
}
// The drawing of the cup on squared paper, from the DATA of the game.
function cup() {
  const r = LISTINGS.teatime.text.match(/DATA (.*)/g).slice(0, 2).map((l) => l.slice(5).split(',')).flat(); let s = '';
  const TONE = { 0: 'none', 6: INK, F: '#fff', D: SPOT };
  r.forEach((l, y) => [...l].forEach((c, x) => { s += `<rect x="${x * 8 + 0.5}" y="${y * 6 + 0.5}" width="8" height="6" fill="${TONE[c]}" stroke="${INK}" stroke-width=".15"/><text x="${x * 8 + 4.5}" y="${y * 6 + 4.9}" text-anchor="middle" font-size="3.6" fill="${c === '6' || c === 'D' ? '#fff' : INK}">${c}</text>`; }));
  return `<svg viewBox="0 0 112 49" font-family="var(--sans)">${s}` + [['0', 'look through it'], ['6', 'brown: the tea'], ['F', 'white: the cup'], ['D', 'cyan: the saucer']].map(([c, t], i) => `<text x="71" y="${12 + i * 8}" font-size="3.8" fill="${INK}"><tspan font-weight="700">${c}</tspan>  ${t}</text>`).join('') + '</svg>';
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const frames = (m, n) => { for (let i = 0; i < n; i++) m.runFrame(); };
function type(m, t) { for (const c of t) { while (((m.ram[0x4013] + 1) & 15) === m.ram[0x4014]) m.runFrame(); m.ram[0x4003 + m.ram[0x4013]] = c === '\n' ? 13 : c.charCodeAt(0); m.ram[0x4013] = (m.ram[0x4013] + 1) & 15; } }
const rows = (m) => Array.from({ length: 24 }, (_, y) => Array.from({ length: 40 }, (_, x) => String.fromCharCode(m.iris.vram[0x3800 + (y * 40 + x) * 2] & 127)).join('').trimEnd());
// The photographs are developed by a few workers at once; it is most of the work.
const { Worker, isMainThread, workerData } = require('worker_threads');
const film = [];
function shot(m, name) { film.push([m.iris.frame.slice(), 'photo', name + '.png']); }
const develop = (words = true) => Promise.all([0, 1, 2, 3].map((n) => new Promise((ok, no) => { const w = new Worker(__filename, { workerData: { n: words ? n : -1, film: film.filter((_, i) => i % 4 === n) } }); w.on('error', no); w.on('exit', ok); })));

// Chapter 7: every word, tried on the machine, and every message, provoked.
function tryWords(n) {
  const run = (ex, keys) => { const m = new Aurora(rom); frames(m, 230); type(m, 'CLS\n' + ex + (/^\d/.test(ex) ? '\nCLS\nRUN\n' : '\n')); if (keys) { frames(m, 20); type(m, keys); } frames(m, 70); return rows(m); };
  const says = (r, t) => r.some((l) => l.startsWith(t));
  WORDS.filter((_, i) => i % 4 === n).forEach(([, form, , ex, want, keys]) => { if (ex === '-') return; const r = run(ex, keys); if (want ? !r.includes(want.trimEnd()) : MESSAGES.some(([t]) => says(r, t))) throw new Error(`${form}: not ${want || 'quiet'}:\n${r.filter(Boolean).join('\n')}`); });
  [...LATER.map(([, ex]) => ['Not in this ROM', '', ex]), ...MESSAGES].filter((_, i) => i % 4 === n).forEach(([t, , ex]) => { if (ex && !says(run(ex), t)) throw new Error('no message ' + t); });
}
// The words and the messages fill as many pages as they need.
function tables() {
  const tok = [...fs.readFileSync(path.join(ROOT, 'rom', 'basic.asm'), 'utf8').matchAll(/strbit7 "([^"]+)"/g)].map((x) => x[1]), all = ` ${LATER.map((l) => l[0]).join(' ')} ${WORDS.map((w) => w[0] + ' ' + w[1]).join(' ').replace(/[(,.=)]/g, ' ')} `;
  const gone = tok.filter((k) => !all.includes(` ${k} `)); if (gone.length) throw new Error('not in chapter 7: ' + gone);
  const lines = (t, n) => Math.ceil(t.replace(/\{.*?\}/g, '00').length / n);
  const split = (list, title, id) => { let out = '', used = 1e9, first = true; for (const [html, h] of list) { if (used + h > 158) { out += (first ? '' : '</table></page>\n') + `<page${first && id ? ` id="${id}"` : ''}><h2>${title}${first ? '' : ', continued'}</h2><table class="words">`; used = 0; first = false; } out += html; used += h; } return out + '</table></page>\n'; };
  const QUIET = /RND|TIME|VPEEK|INKEY|FIRE|HIT|STICK|KEY/;
  const w = WORDS.map(([word, form, what, ex, want]) => { const show = want && !/^\d/.test(ex) && !QUIET.test(word) && word !== 'AUTO';
    return [`<tr><td><code>${esc(what ? form : word)}</code></td><td>${esc(what || form)}${show ? `<br><code>${esc(ex)} <i>&rarr;</i> ${esc(want).replace(/ /g, '&nbsp;')}</code>` : ''}</td></tr>`, 1.5 + 4.3 * Math.max(lines(what ? form : word, 20), lines(what || form, 46) + (show ? lines(ex + want + '   ', 40) : 0))]; });
  return { words: split(w, 'Every word'), messages: split(MESSAGES.map(([t, why]) => [`<tr><td><code>${esc(t)}</code></td><td>${esc(why)}</td></tr>`, 1.5 + 4.3 * Math.max(lines(t, 20), lines(why, 46))]), 'Every message', 'messages') };
}
const inColour = (m, name) => film.push([m.iris.frame.slice(), 'plate', name + '-plate.png']);

function screens() {
  fs.mkdirSync(path.join(OUT, 'screens'), { recursive: true });
  let m = new Aurora(rom); frames(m, 100); shot(m, 'boot'); frames(m, 130); { const seen = () => new Set(Array.from(m.iris.frame.slice(Iris.WIDTH * 64, Iris.WIDTH * 72))).size > 1; for (let i = 0; i < 60 && !seen(); i++) m.runFrame(); if (!seen()) throw new Error('no cursor'); } shot(m, 'ready');
  const need = (m, name, want) => { const r = rows(m); for (const w of want) if (!r.some((x) => x === w || (/ $/.test(w) && x.startsWith(w)))) throw new Error(`${name}: no "${w}" on the screen:\n${r.filter(Boolean).join('\n')}`); };
  for (const [name, l] of Object.entries(LISTINGS)) {
    if (l.tape) continue;                                                                   // those are in cassettes()
    m = new Aurora(rom); frames(m, 230); m.ay.pending.length = 0; if (l.before) type(m, l.before + 'CLS\n'); if (l.run) type(m, 'CLS\n');
    type(m, l.text + '\n' + (l.then || '') + (l.run ? 'CLS:RUN\n' : '')); if (l.answer) { frames(m, 20); type(m, l.answer); } if (l.play) { frames(m, 20); l.play(m); } frames(m, l.esc ? 25 : l.frames || 150);
    if (l.esc) { m.ram[0x4036] = 1; frames(m, 20); }
    if (l.shot) shot(m, name); if (l.plate) inColour(m, name); need(m, name, l.want); if (l.check) l.check(m);
    if (l.notes) { const heard = []; let lo = 0, hi = 0; for (const [, r, v] of m.ay.pending) { if (r === 0) lo = v; if (r === 1) hi = v; if (r === 8 && v && (hi << 8 | lo) !== heard[heard.length - 1]) heard.push(hi << 8 | lo); } if (heard.join() !== l.notes.join()) throw new Error(`${name}: heard ${heard}`); }
    if (l.after) { type(m, l.after); frames(m, 60); if (rows(m).filter(Boolean).pop() === 'Ready') throw new Error(name + ': it did not go on'); }
  }
  cassettes(need);
}
// Chapter 3: the cassette in the box, and saving, checking and listing one's own.
function cassettes(need) {
  const until = (m, ok, max, what) => { for (let i = 0; i < max; i++) { m.runFrame(); if (ok(rows(m).filter(Boolean))) return i; } throw new Error('cassette: ' + what + '\n' + rows(m).filter(Boolean).join('\n')); };
  const last = (t) => (r) => r[r.length - 1] === t;
  let t = new Tape(), m = new Aurora(rom, { tape: t }); t.loadATB(new Uint8Array(fs.readFileSync(path.join(ROOT, 'tapes', 'borealis.atb'))));
  frames(m, 230); type(m, LISTINGS.load.text + '\n'); until(m, last('Press PLAY on tape'), 60, 'no question'); t.play();
  until(m, last('Loading 12 of 35'), 3000, 'no block 12'); frames(m, 30); shot(m, 'loading');
  const sec = (until(m, last('Ready'), 5000, 'Borealis does not load') + 1200) / 50; if (sec > 90) throw new Error('"about a minute" is not true');
  t.stop(); type(m, 'RUN\n'); frames(m, 700); shot(m, 'borealis'); inColour(m, 'borealis'); if (!rows(m).join(' ').includes('CATCH STARS')) throw new Error('no title page');
  t = new Tape(); m = new Aurora(rom, { tape: t }); frames(m, 230); const save = (cmd) => { t.record(); type(m, cmd + '\n'); until(m, last('Press REC and PLAY, then any key'), 60, 'no question'); type(m, ' '); until(m, last('Ready'), 3000, 'not saved'); t.stop(); };
  type(m, LISTINGS.meet.text + '\n'); save(LISTINGS.save.text); t.rewind(); t.play(); type(m, 'CLS\n' + LISTINGS.verify.text + '\n'); until(m, last('Verifying 1 of 1'), 2000, 'not checked'); until(m, last('Ready'), 500, 'VERIFY'); t.stop();
  type(m, 'NEW\n' + LISTINGS.colours.text + '\n'); save('SAVE "COLOURS"'); type(m, 'NEW\n' + LISTINGS.ever.text + '\n'); save('SPEED 1:SAVE "PATIENCE"');
  t.rewind(); t.play(); type(m, 'CLS\nCAT\n'); until(m, (r) => r[r.length - 1].startsWith('BASIC "PATIENCE"'), 4000, 'CAT'); frames(m, 60); shot(m, 'cat');
}
const CSS = `
:root{--ink:${INK};--paper:#f5edd8;--spot:${SPOT};--sans:Futura,"Century Gothic","Avenir Next","Trebuchet MS",sans-serif}*{box-sizing:border-box}
body{margin:0;background:#5d5650;color:var(--ink);font:10.2pt/1.4 "Century Schoolbook","New Century Schoolbook",Georgia,serif}
main{display:grid;grid-template-columns:repeat(2,148mm);justify-content:center;row-gap:9mm;padding:10mm 0}
.page{width:148mm;height:210mm;background:var(--paper);position:relative;overflow:hidden;padding:18mm 13mm 15mm 21mm;break-after:page}
.page.left{padding:18mm 21mm 15mm 13mm}
/* old paper: darker at the edges, and the shadow of the binding */
.page:not(.cover)::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,#8a6a3a38,transparent 9mm,transparent 141mm,#8a6a3a22);box-shadow:inset 0 0 14mm #a8854a30}
.page.left:not(.cover)::after{transform:scaleX(-1)}
.page:not(.cover)::before{content:"";z-index:1;position:absolute;top:11mm;bottom:11mm;left:5.5mm;width:6mm;background:radial-gradient(circle at 3mm 50%,#5d5650 2.7mm,transparent 2.8mm) 0 0/6mm 47mm repeat-y}
.page.left:not(.cover)::before{left:auto;right:5.5mm}
.no{position:absolute;bottom:7.5mm;right:13mm;font:700 9pt var(--sans)}.left>.no{right:auto;left:13mm}
.head{position:absolute;top:8mm;left:21mm;right:13mm;font:700 7.6pt var(--sans);text-align:right;border-bottom:.35mm solid var(--ink);padding-bottom:1.2mm}.left>.head{left:13mm;right:21mm;text-align:left}
.cover{padding:0!important}.cover svg{width:100%;height:100%;display:block}
h1{font:700 22pt/1.15 var(--sans);margin:0 0 6mm;color:var(--spot)}h2{font:700 14pt/1.2 var(--sans);margin:5mm 0 2.4mm;color:var(--spot)}h2:first-of-type{margin-top:0}
p{margin:0 0 2.5mm;text-align:justify;hyphens:auto}figure{margin:2mm 0 3mm}figure svg{width:100%;height:auto;display:block}figure.small{width:62%}figure.grid{width:88mm;margin:1mm 0 2mm}figure.mid{width:112mm;margin-left:auto;margin-right:auto}
ol,ul{margin:0 0 2.5mm;padding-left:6mm}li{margin-bottom:1mm}.tight li{margin:0}
code{font:700 9.6pt "Courier New",Courier,monospace}
.listing{margin:1mm 0 3.5mm 6mm;position:relative}.listing svg{display:block}.listing pre{position:absolute;inset:0;margin:0;color:transparent;font:3.6mm/4.3mm "Courier New",Courier,monospace}
.plate{background:#fbf9f2;padding-top:12mm!important}.photo{display:block;width:104mm;margin:0 auto 2mm}.cap{font:8.6pt/1.35 var(--sans);width:104mm;margin:0 auto 5mm;text-align:left}.notes th,.notes td{text-align:center;width:12.5%}.address{font-weight:700;text-align:left}.screen{display:block;width:76mm;margin:1mm auto 3mm;mix-blend-mode:multiply}.two{display:flex;gap:4mm}.two .screen{width:calc(50% - 2mm)}
.tip,.warn{font:8.8pt/1.4 var(--sans);margin:3.5mm 0;text-align:left;hyphens:manual}.tip{border:solid var(--spot);border-width:.8mm 0 .3mm;padding:1.8mm 0}.tip b:first-child{color:var(--spot)}.warn{border:1mm solid var(--ink);padding:2.4mm 3.5mm}
table{border-collapse:collapse;margin:0 0 3mm;width:100%;border-top:.5mm solid var(--ink);border-bottom:.5mm solid var(--ink)}td,th{padding:.75mm 2mm .75mm 0;text-align:left;vertical-align:top}tr+tr{border-top:.15mm solid var(--ink)}th{font:700 8.6pt var(--sans);color:var(--spot)}.signs td{padding:.7mm 2mm}.signs td:nth-child(odd){font-weight:700;width:10mm}.colours td{padding:.5mm 2mm}.colours td:nth-child(odd){font-weight:700;width:9mm}.help td{padding:1.5mm 3mm 1.5mm 0}.help td:first-child{width:34%;font-weight:700}
.ops td,.ops th{padding:.42mm 1mm;font-size:8.8pt;line-height:1.25;text-align:center}.ops code{font-size:8.4pt;white-space:nowrap}.ops td:first-child,.ops th:first-child{text-align:left;width:40mm;padding-left:0}.ops th{font-size:7.6pt}.grid{table-layout:fixed}.grid td,.grid th{padding:1.5mm .2mm;font:6.1pt/1.1 var(--sans);text-align:center;letter-spacing:-.02em;overflow:hidden}.grid th{font-weight:700;color:var(--spot)}.grid th:first-child{width:6.5mm}.grid td+td{border-left:.1mm solid var(--ink)}.pots td{padding:.7mm 1mm}.pots td:nth-child(3n+1){font-weight:700;width:8mm}.regs td{padding:.6mm 2mm .6mm 0;font-size:9.4pt;line-height:1.3}.regs td:first-child{font-weight:700;width:22mm}.words td:first-child{width:43mm}.words td{font-size:9.2pt;line-height:4.3mm;padding:.7mm 1mm .6mm 0}.words code{font-size:8.6pt}.words td:first-child code{font-size:8.8pt}.words i{color:var(--spot);font-style:normal}.modes td:first-child{font-weight:700}
.form{border:.4mm dashed var(--ink);padding:3mm 4mm;margin:0 0 3mm;font:8.8pt/1.5 var(--sans)}.form div{border-bottom:.2mm solid var(--ink);height:6.6mm;padding-top:2.2mm;line-height:4.2mm}.box{white-space:nowrap}.form p{margin:2.4mm 0 0;text-align:left;hyphens:manual}
.opener{color:var(--paper)}.opener .art{position:absolute;inset:0;width:100%;height:100%}.opener .num,.opener h1,.opener .lead{position:relative}.opener .num{font:700 128pt/1 var(--sans);margin-top:10mm}.opener h1{font-size:29pt;margin:2mm 0 4mm;color:inherit}.lead{font:700 11pt/1.45 var(--sans);max-width:104mm;text-align:left;hyphens:manual}
.leaflet .lead:first-of-type{margin-top:6mm}.leaflet h1{font-size:40pt;line-height:1.05;margin:3mm 0 6mm}.leaflet .card{position:relative;background:var(--paper);padding:7mm 5mm 4mm;margin:12mm 0 0;border:.6mm solid var(--ink)}.speed td,.speed th{width:33%}
.contents ol{padding-left:8mm;font:700 11pt/1.35 var(--sans)}.contents li{margin-bottom:4.2mm}.contents li b{display:block}a{color:inherit;text-decoration:none}@media screen{a:hover{color:var(--spot)}}.contents a{display:flex;justify-content:space-between}.contents .note a{display:inline}.contents i{font-style:normal}.keys td,.keys th{text-align:center;font-size:7.6pt;padding:.5mm .3mm}.keys td:first-child{font-weight:700}.ticks code{white-space:nowrap}.ticks td{width:auto!important}.contents li::marker{color:var(--spot)}.contents span{font:400 10pt "Century Schoolbook",Georgia,serif}.note{margin-top:9mm}
.low{position:absolute;bottom:22mm;left:21mm;right:13mm;font-size:8.8pt}.low p{text-align:left}.page.left .low{left:13mm;right:21mm}.sign{font:italic 17pt "Segoe Script","Bradley Hand",cursive;margin:8mm 0 1mm}.job{font:8.6pt var(--sans)}
.colophon{grid-column:1/-1;color:#fff;text-align:center;font:9pt/1.5 var(--sans)}
@media screen and (max-width:1150px){main{grid-template-columns:148mm}}
@media screen and (max-width:600px){main{zoom:.62}}
@media print{@page{size:A5;margin:0}:root{--paper:#fff}.screen{mix-blend-mode:normal}body{background:none}main{display:block;padding:0}.colophon{display:none}.page{-webkit-print-color-adjust:exact;print-color-adjust:exact}.page:not(.cover)::before,.page:not(.cover)::after{display:none}}
`;
const wave = (y, a, k) => { let d = ''; for (let x = -4; x <= 152; x += 4) d += `${d ? 'L' : 'M'}${x} ${(y + Math.sin(x / 24 + k) * a + Math.sin(x / 11 + k * 2) * a * 0.28).toFixed(1)}`; return d; };
const opener = (n) => { let dots = ''; for (let r = 0; r < 70; r++) for (let c = 0; c < 54; c++) dots += `<circle cx="${c * 2.8 + (r % 2) * 1.4}" cy="${(110 + r * 1.4).toFixed(1)}" r="${(0.62 * Math.sin(Math.PI * (r + 1) / 72)).toFixed(2)}"/>`;
  return `<svg class="art" viewBox="0 0 148 210" aria-hidden="true"><rect width="148" height="210" fill="${SPOT}"/><g fill="${INK}">${dots}</g>` + Array.from({ length: 11 }, (_, i) => `<path d="${wave(136 + i * 6.2, 7, n + i * 0.22)}" fill="none" stroke="${INK}" stroke-width="${(0.7 + i * 0.42).toFixed(1)}"/>`).join('') + '</svg>'; };
function main() {
  screens();
  const text = fs.readdirSync(path.join(OUT, 'text')).filter((f) => f.endsWith('.html')).sort().map((f) => fs.readFileSync(path.join(OUT, 'text', f), 'utf8')).join('\n').replace(/^\{(words|messages)\}$/gm, (_, k) => tables()[k]);
  build({ text, file: 'volume1.html', title: 'Volume 1: First Light', listings: LISTINGS });
}
// Makes a book of a text: also the supplements, see tools/manual-fd1.js.
function build({ text: src, file, title, listings, prefix = '', chapter = '' }) {
  let n = 0; const unused = new Set(Object.keys(listings));
  const at = {}; [...src.matchAll(/<page(?: class="[^"]*")?(?: id="(\w+)")?>/g)].forEach((x, i) => { if (x[1]) at[x[1]] = i + 1; });
  let chapters = 0; const openers = [...src.matchAll(/<page[^>]*>/g)].map((x, i) => (/opener/.test(x[0]) ? i + 1 : 0)).filter(Boolean);
  const body = src.replace(/<page(?: class="([^"]*)")?(?: id="\w+")?>([\s\S]*?)<\/page>/g, (_, c = '', t) => {
    n++; const plain = /cover|plain|opener|plate/.test(c); if (/opener/.test(c) && !/leaflet/.test(c)) chapter = /<h1>(.*?)<\/h1>/.exec(t)[1];
    if (/contents/.test(c)) t = t.replace(/<li><b>(.*?)<\/b>/g, (_, name) => { const p = openers[chapters++]; if (!p) return `<li><b>${name}</b>`; return `<li><b><a href="#p${p}">${name}<i>${p}</i></a></b>`; });
    t = t.replace(/\{(\w+)(?::([\w-]+))?\}/g, (all, k, a) => {
      if (k === 'pic') { if (!PICS[a]) throw new Error('no picture ' + a); return PICS[a][1].trim(); }
      if (k === 'screen') return `<img class="screen" src="screens/${prefix}${a}.png" alt="The screen of the Aurora">`;
      if (k === 'plate') return `<img class="photo" src="screens/${a}-plate.png" alt="The screen of the Aurora, in colour">`;
      if (k === 'page') { if (!at[a]) throw new Error('no page ' + a); return `<a href="#p${at[a]}">${at[a]}</a>`; }
      if (k === 'grid') return cup();
      if (k === 'listing') { unused.delete(a); return `<div class="listing">${matrix(listings[a].text)}<pre>${esc(listings[a].text)}</pre></div>`; }
      if (k === 'address') return ADDRESS.join(', '); if (k === 'phone') return PHONE; if (k === 'number') return PHONE.replace('Telephone ', ''); throw new Error('what is ' + all); });
    // the cover is page 1, on the right by itself; even pages are left-hand pages
    return `<section id="p${n}" class="page ${c} ${n % 2 ? 'right' : 'left'}">${/opener/.test(c) ? opener(n) : ''}${t}${plain ? '' : chapter && `<div class="head">${chapter}</div>`}${n < 3 || /opener/.test(c) ? '' : `<div class="no">${n}</div>`}</section>`;
  });
  if (unused.size) throw new Error('listings that are not in the book: ' + [...unused]);
  fs.writeFileSync(path.join(OUT, file), `<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Albion Aurora, ${title}</title><style>${CSS}@media screen and (min-width:1151px){.cover,.leaflet{grid-column:2}}</style></head><body><main>${body}<p class="colophon">The Albion Aurora and Albion Micro never existed. The machine does work: you can try everything in this book in the emulator.</p></main></body></html>\n`);
  console.log(`manual/${file}: ${n} pages, ${Object.keys(listings).length} listings typed and run`);
}
module.exports = { build, inColour, shot, develop, frames, type, rows, LISTINGS };
if (isMainThread) { if (require.main === module) { main(); develop(); } } else { tryWords(workerData.n); for (const [frame, how, file] of workerData.film) (how === 'plate' ? plate : photo)(frame, Iris.WIDTH, Iris.HEIGHT, path.join(OUT, 'screens', file)); }
