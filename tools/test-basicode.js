// Tests of the BASICODE reader: the tape goes in, a program comes in as sound,
// and what stands in memory afterwards must be the right Aurora BASIC.
// Usage: node tools/test-basicode.js [--part name] [--picture dir]
'use strict';
const fs = require('fs'), path = require('path');
const Aurora = require('../emu/js/aurora.js'), Iris = require('../emu/js/iris.js'), Tape = require('../emu/js/tape.js');
const { start, picture } = require('./program.js'), ROOT = path.join(__dirname, '..');
const arg = (k) => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; };
const part = arg('--part'), pics = arg('--picture'); let good = 0, bad = 0;
const ok = (what, yes, more = '') => { yes ? good++ : bad++; console.log((yes ? 'ok   ' : 'FAIL ') + what + (more === '' ? '' : '  (' + more + ')')); };
const text = (m) => Array.from({ length: 24 }, (_, r) => Array.from({ length: 40 }, (_, c) => String.fromCharCode(m.iris.vram[0x3800 + (r * 40 + c) * 2])).join('').trimEnd()).join('\n');
const KEYS = fs.readFileSync(path.join(ROOT, 'rom/basic.asm'), 'latin1').split('\nkeywords:')[1].split('\n').slice(1).map((l) => /strbit7 "(.+?)"/.exec(l)?.[1] ?? (/db &FF/.test(l) ? '?' : /db 0/.test(l) ? null : undefined)).filter((x) => x !== undefined);
const TOKENS = KEYS.slice(0, KEYS.indexOf(null));

function listing(m) {
  const out = {}; let p = 0x4530;
  while (m.ram[p]) { let s = ''; for (let i = p + 3; m.ram[i]; i++) s += m.ram[i] < 128 ? String.fromCharCode(m.ram[i]) : TOKENS[m.ram[i] - 128]; out[m.ram[p + 1] | m.ram[p + 2] << 8] = s; p += m.ram[p]; }
  return out;
}
// The reader from its own tape once, then kept for every test.
let base = null;
function reader() {
  if (!base) { base = start(path.join(ROOT, 'tapes/basicode.atb')); }
  const r = start.call(null, path.join(ROOT, 'tapes/basicode.atb')); return r;
}
// change: what happens to the sound on its way
function hear(src, { change = (p) => p, bytes = null, limit = 40000 } = {}) {
  const r = reader(), t = r.m.tape; r.run(20);
  t.eject(); t.pulses = change(Tape.encode([{ speed: 2, bytes: bytes || Tape.basicodeBytes(src) }])); t.play(); r.type(' ');
  let f = 0; r.run(5); while (!/Ready\s*$/.test(text(r.m).trimEnd()) && f++ < limit) r.m.runFrame();
  r.f = f; r.run(10); return r;
}
const samples = (p, rate, shape) => { const n = Math.floor(p.reduce((a, b) => a + b, 0) / 3500000 * rate), x = new Float32Array(n); let k = 0, end = p[0], from = 0, s = 1; for (let i = 0; i < n; i++) { const T = i / rate * 3500000; while (T >= end && k < p.length - 1) { from = end; end += p[++k]; s = -s; } x[i] = p[k] > 5000 ? 0 : shape(s * Math.sin(Math.PI * (T - from) / (end - from)), i); } return x; };
const guard = (name, fn) => { if (part && part !== name) return; try { fn(); } catch (e) { ok(name, false, e.message.slice(0, 700)); } };

guard('lines', () => {
  const T = [
    ['1000 A=100:GOTO 20:REM Test: IF THEN', '1000 a=100:GOTO 20:REM Test: IF THEN'],
    ['1010 IFB=ATHEN2000', '1010 IF b=a THEN 2000'],
    ['1020 FORI=1TO10STEP2:PRINTI:NEXTI', '1020 FOR i=1 TO 10 STEP 2:PRINT i:NEXT i'],
    ['1030 PRINT "Hi, THEN ^2";TAB(5);A$;', '1030 PRINT "Hi, THEN ^2";TAB(5);a$;'],
    ['1040 IN$="":HO=3:VE=INT(X/2)', '1040 in$="":ho=3:ve=INT(x/2)'],
    ['1050 A=B^2+C', '1050 a=FN square(b)+c'],
    ['1060 A=(B+1)^3*2', '1060 a=FN power((b+1),3)*2'],
    ['1070 A=SIN(X)^2+COS(X)^2', '1070 a=FN square(SIN(x))+FN square(COS(x))'],
    ['1080 A=2^A(I,J)-1', '1080 a=FN power(2,a(i,j))-1'],
    ['1090 A=2^(B^2+1)^.5', '1090 a=FN power(FN power(2,(FN square(b)+1)),.5)'],
    ['1100 A=X^-2:B=X^2.5:C=2^LEN("a)b")', '1100 a=FN power(x,-2):b=FN power(x,2.5):c=FN power(2,LEN("a)b"))'],
    ['1110 IF NOT(A=1)ANDB=1ORC=1THENPRINT"X":GOTO1010', '1110 IF NOT (a=1) AND b=1 OR c=1 THEN PRINT "X":GOTO 1010'],
    ['1120 ON A GOTO 10,20,30:ONKGOSUB1000', '1120 ON a GOTO 10,20,30:ON k GOSUB 1000'],
    ['1130 DATA 1, two ,"Three, 3",4', '1130 DATA 1, two ,"Three, 3",4'],
    ['1140 READA,B$:RESTORE:DIMA(10),C$(3,4)', '1140 READ a,b$:RESTORE:DIM a(10),c$(3,4)'],
    ['1150 A=1E5+1.5E-3+A1:PRINT "open', '1150 a=1E5+1.5E-3+a1:PRINT "open"'],
    ['1160 DEF FNA(X)=X^2+1', '1160 DEF FN a(x)=FN square(x)+1'],
    ['1170 A=FNA(3)^2+LEFT$(A$,2)+MID$(A$,2,1)', '1170 a=FN square(FN a(3))+LEFT$(a$,2)+MID$(a$,2,1)'],
    ['1180 LETA=5:STOP:END:RUN', '1180 LET a=5:STOP:END:RUN'],
    ['1190 PRINT:PRINT :PRINT', '1190 PRINT:PRINT:PRINT'],
    ['1200 IFA>=BANDC<>DTHENGOSUB250:RETURN', '1200 IF a>=b AND c<>d THEN GOSUB 250:RETURN'],
    ['1210 A=X^N:B=X^N(1):C=-X^2:D=A(1)^B(2)^C', '1210 a=FN power(x,n):b=FN power(x,n(1)):c=-FN square(x):d=FN power(FN power(a(1),b(2)),c)'],
    ['32767 REM the last', '32767 REM the last'],
  ];
  const r = hear(T.map((x) => x[0]).join('\n') + '\n'), L = listing(r.m); let wrong = '';
  for (const [, want] of T) { const n = parseInt(want, 10), got = n + ' ' + L[n]; if (got !== want) wrong += `\n   wanted ${want}\n   got    ${got}`; }
  ok('every kind of line is translated', !wrong, wrong || T.length + ' lines'); const s = text(r.m);
  ok('it says so', /checksum is right/.test(s) && new RegExp(T.length + ' lines').test(s), s.trim().split('\n').slice(0, 5).join(' / '));
  ok('its own subroutines stay, its loader goes', L[20] && L[990] && L[962] && Object.keys(L).filter((n) => n >= 1000).length === T.length);
});
guard('sums', () => {
  const P = ['2^10', '2^.5', '(-2)^3', '0^2', '5^0', '0^3', '(-3)^2', '10^-2', '2^3^2', '10^6', '3^4', '1.5^2.5'], W = [1024, Math.SQRT2, -8, 0, 1, 0, 9, 0.01, 64, 1e6, 81, 1.5 ** 2.5];
  const r = hear('1000 A=99:GOTO 20\n' + P.map((p, i) => `${1010 + i * 10} PRINT ${p}`).join('\n') + '\n2000 SR=-3.14159:CT=8:CN=2:GOSUB 310:PRINT SR$\n2010 SR=.05:CT=5:CN=2:GOSUB 310:PRINT SR$\n2020 SR=12345:CT=4:CN=0:GOSUB 310:PRINT SR$\n2030 SR=7:CT=3:CN=0:GOSUB 310:PRINT SR$\n2040 HO=5:VE=20:GOSUB 110:GOSUB 120:PRINT HO;VE;:GOSUB 270:PRINT " ";FR\n');
  r.type('RUN\r'); r.run(150); const s = text(r.m).split('\n'), got = s.slice(0, P.length).map(Number);
  ok('powers', got.every((x, i) => Math.abs(x - W[i]) <= 2e-8 * Math.max(1, Math.abs(W[i]))) && s[0] === '1024' && s[10] === '81', s.slice(0, 12).join(' '));
  ok('numbers in columns (310)', s[12] === '   -3.14' && s[13] === ' 0.05' && s[14] === '****' && s[15] === '  7', JSON.stringify(s.slice(12, 16)));
  ok('the cursor (110, 120) and free memory (270)', /^ {5}520 [34]\d{4}$/.test(s[20]), s[20]);
});
guard('sound', () => {
  const src = fs.readFileSync(path.join(ROOT, 'tapes/basicode/leak.txt'), 'utf8'), want = JSON.stringify(listing(hear(src).m));
  let seed = +(arg('--seed') || 7); const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff - 0.5;
  const via = (rate, shape) => (p) => { const t = new Tape(); t.loadSamples(samples(p, rate, shape), rate); return t.pulses; };
  const same = (name, change) => { const r = hear(src, { change }); ok(name, JSON.stringify(listing(r.m)) === want && /is right/.test(text(r.m)), text(r.m).trim().split('\n')[4]); };
  for (const k of [0.88, 1.12]) same(`a recorder that runs ${k < 1 ? 'fast' : 'slow'}`, (p) => p.map((x) => Math.round(x * k)));
  same('wow and flutter', (p) => p.map((x, i) => Math.round(x * (1 + 0.06 * Math.sin(i / 900) + 0.03 * Math.sin(i / 37)))));
  same('the other way round', (p) => [5000, ...p]);
  same('a real recording: round waves at 44100 Hz', via(44100, (v) => v * 0.6));
  same('hiss, hum and very soft', via(44100, (v, i) => v * 0.05 + rnd() * 0.012 + 0.03 * Math.sin(i / 140)));
  same('a small MP3 rate, 11025 Hz', via(11025, (v) => v * 0.5));
});
guard('trouble', () => {
  const src = '1000 A=1:GOTO 20\n1010 PRINT "HELLO"\n', b = Tape.basicodeBytes(src); let s;
  const flip = b.slice(); flip[30] ^= 1; s = text(hear('', { bytes: flip }).m); ok('one wrong letter: the checksum says so, the program stays', /WRONG/.test(s) && /2 lines/.test(s));
  s = text(hear('', { bytes: b.slice(0, 30) }).m); ok('the end is missing', /end is missing/.test(s), s.trim().split('\n').slice(3, 6).join(' / '));
  s = hear('1000 A=1:GOTO 20\n1010 A=' + 'X^3+'.repeat(40) + '1\n1020 END\n'); ok('a line that grows too long is left out, and named', /left out: line 1010/.test(text(s.m)) && listing(s.m)[1020] === 'END');
  const big = Array.from({ length: 700 }, (_, i) => `${1000 + i * 10} PRINT "${'ABCDEFGHIJ'.repeat(4)}":REM X`).join('\n') + '\n'; s = hear(big);
  ok('a very long program', /(700 lines)|(No more room|Too long)/.test(text(s.m)), text(s.m).trim().split('\n').slice(3, 7).join(' / ') + ', ' + Object.keys(listing(s.m)).length);
  const r = reader(); r.run(20); r.m.tape.eject(); r.type(' '); r.run(30); r.m.keyboard.press('Escape'); r.run(20); r.m.keyboard.release('Escape'); r.run(10); ok('ESC stops the listening', /Escape\s+Ready/.test(text(r.m)), text(r.m).trim().split('\n').slice(-3).join(' / '));
});
guard('leak', () => {
  const r = hear(fs.readFileSync(path.join(ROOT, 'tapes/basicode/leak.txt'), 'utf8')); r.type('RUN\r'); r.run(60);
  if (pics) picture(r.m, path.join(pics, 'bc-title.png')); r.type(' '); let shot = false;
  for (let i = 0; i < 700; i++) { r.run(12); const s = text(r.m).split('\n'); if (/mayor stands/.test(s[12])) break; if (/ in line/.test(s.join(' '))) throw new Error(s.join('/')); if (i % 3 === 0) { const k = s[6].indexOf('O'); if (k >= 0) r.type(String((k + 1) / 4)); } if (i === 160 && pics) { picture(r.m, path.join(pics, 'bc-leak.png')); shot = true; } }
  const s = text(r.m); ok('The Leak: a robot at the dike', +/STOPPED (\d+)/.exec(s)[1] > 5, s.split('\n')[2] + ' / ' + s.split('\n')[15]);
  r.type('SAVE'.slice(0, 0)); const L = listing(r.m); ok('it is an ordinary Aurora program', L[1000].startsWith('a=300'));
});
guard('houses', () => {
  const r = hear(fs.readFileSync(path.join(ROOT, 'tapes/basicode/houses.txt'), 'utf8')); r.type('RUN\r'); let f = 0; const at = () => { const c = r.m.ram[0x4040] | r.m.ram[0x4041] << 8; return r.m.ram[c + 1] | r.m.ram[c + 2] << 8; }; while (at() !== 210 && f++ < 9000) r.m.runFrame(); r.run(20);
  if (pics) picture(r.m, path.join(pics, 'bc-houses.png')); if (f >= 9000) console.log(at()); let n = 0; for (let i = 0; i < 0x3000; i++) if (r.m.iris.vram[i]) n++; ok('A Row of Houses: BASICODE-3, lines and tones', f < 9000 && n > 800, `${(f / 50).toFixed(0)} s to draw, ${n} bytes`);
  r.type('q'); r.run(60); ok('Q ends it', r.m.ram[0x4040] + r.m.ram[0x4041] === 0);
});
guard('tapes', () => {
  for (const f of ['leak', 'houses']) { const a = fs.readFileSync(path.join(ROOT, 'tapes', f + '.atb')), t = new Tape(); t.loadATB(a); const u = new Tape(); u.loadATB(t.toATB()); const w = new Tape(); w.loadWAV(t.toWAV()); ok(`${f}.atb goes round, also as .WAV`, Buffer.compare(Buffer.from(u.toATB()), a) === 0 && Buffer.compare(Buffer.from(w.toATB()), a) === 0, a.length + ' bytes'); }
});
console.log(`${good} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
