// Tests for Formby, the FORTRAN of the Aurora. Programs are compiled and run on
// the emulated machine, and what they write is compared with what it should be;
// sums are made up and worked out a second time in JavaScript.
// Usage: node tools/test-formby.js [--part language|io|wrong|sums1..3|use|examples|tape] [--picture folder]
'use strict';
const fs = require('fs'), path = require('path');
const Aurora = require('../emu/js/aurora.js'), Tape = require('../emu/js/tape.js'), { picture } = require('./program.js');
const { build, examples, pack, TXT, DIR } = require('./formby.js');
const ROOT = path.join(__dirname, '..'), rom = new Uint8Array(fs.readFileSync(path.join(ROOT, 'rom', 'aurora.rom')));
const { program, symbols } = build(), S = (n) => { if (!symbols.has(n)) throw new Error('no symbol ' + n); return symbols.get(n); };
let pass = 0, fail = 0; const ok = (c, name, got) => { if (c) pass++; else if (++fail < 16) console.log('FAIL ' + name + (got !== undefined ? ': ' + JSON.stringify(got) : '')); return c; };
const at = (k) => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; }, part = (n) => !at('--part') || at('--part') === n;
const pic = (m, n) => { if (at('--picture')) { m.runFrame(); picture(m, path.join(at('--picture'), 'fy-' + n + '.png')); } };
const frames = (m, n) => { while (n--) m.runFrame(); }, push = (m, k) => { m.ram[0x4003 + m.ram[0x4013]] = typeof k === 'number' ? k : k.charCodeAt(0); m.ram[0x4013] = (m.ram[0x4013] + 1) & 15; };
const type = (m, s) => { for (const c of s) { push(m, c === '\n' ? 13 : c); frames(m, 4); } };
const rows = (m) => Array.from({ length: 24 }, (_, y) => String.fromCharCode(...Array.from({ length: 40 }, (_, x) => m.iris.vram[0x3800 + (y * 40 + x) * 2])));
const idle = (m, max = 3000) => { let n = 0; do { m.runFrame(); if (++n > max) throw new Error('never ready, pc ' + m.cpu.pc.toString(16) + '\n' + rows(m).join('\n')); } while (!(m.cpu.halted && m.ram[0x4013] === m.ram[0x4014])); return n; };
const UP = 0x1e, DOWN = 0x1f, LEFT = 0x1c, RIGHT = 0x1d, F = (n) => 0x80 + n, CTRL = (c) => c.charCodeAt(0) & 31;
const key = (m, k, mods = []) => { for (const x of mods) m.keyboard.press(x); if (mods.length) frames(m, 2); push(m, k); const n = idle(m); for (const x of mods) m.keyboard.release(x); if (mods.length) frames(m, 2); return n; };
const word = (m, s) => { for (const c of s) key(m, c === '\n' ? 13 : c); };
const W = (m, a) => m.ram[a] | m.ram[a + 1] << 8, text = (m, a) => { let s = ''; while (m.ram[a]) s += String.fromCharCode(m.ram[a++]); return s; };

// ---- one machine for everything: compile a text, and run what comes out ----
// What it prints goes to a port that the real Aurora does not have.
let M = null, PRINT = 0; const PORT = 0xee, DRIVE = S('CLIP');
function machine() {
  const m = new Aurora(rom); frames(m, 200); type(m, 'HIMEM &5000\nMODE 0\n'); frames(m, 30); m.ram.set(program, 0x5000);
  const print = S('R_PRINT'); for (let a = S('r_putc'); ; a++) if (m.ram[a] === 0xcd && W(m, a + 1) === print) { m.ram.set([0xd3, PORT, 0], a); PRINT = a; break; }
  m.printed = ''; const out = m.cpu.bus.output; m.cpu.bus.output = function (p, v) { if ((p & 255) === PORT) { m.printed += v === 13 ? '\n' : v === 8 ? '\b' : String.fromCharCode(v); return; } return out.call(this, p, v); };
  return m;
}
function call(m, addr, max, keys = '') {
  m.ram.set([0x31, S('STACK') & 255, S('STACK') >> 8, 0xcd, addr & 255, addr >> 8, 0x9f, 0x32, DRIVE + 14 & 255, DRIVE + 14 >> 8, 0x76, 0x18, 0xfd], DRIVE); m.cpu.pc = DRIVE; m.cpu.halted = false; m.cpu.iff1 = m.cpu.iff2 = 1; m.ram[0x4013] = m.ram[0x4014] = 0;
  let n = 0, w = 0; const list = [...keys]; while (!(m.cpu.halted && m.cpu.pc >= DRIVE && m.cpu.pc < DRIVE + 14)) { if (list.length && m.ram[0x4013] === m.ram[0x4014] && (m.cpu.halted || ++w > 20)) push(m, list[0] === '\n' ? (list.shift(), 13) : list.shift()); m.runFrame(); if (++n > max) return -1; } return m.ram[DRIVE + 14] ? -2 : n;
}
function compile(src) {
  const m = M || (M = machine()), t = pack(src); m.ram.set(t, TXT); m.ram[S('tend')] = TXT + t.length - 1 & 255; m.ram[S('tend') + 1] = TXT + t.length - 1 >> 8; m.ram[S('r_run')] = 0;
  const r = call(m, S('compile'), 1500); if (r === -1) { M = null; return { wrong: 'THE COMPILER HANGS at ' + m.cpu.pc.toString(16) }; }
  if (r === -2) return { wrong: text(m, W(m, S('msgp'))), line: W(m, S('aln')), col: m.ram[S('acol')] };
  const intact = Buffer.from(m.ram.slice(TXT, TXT + t.length)).equals(Buffer.from(t)); return { size: W(m, S('codelen')), at: W(m, S('codelo')), frames: r, intact };
}
function run(src, keys = '', max = 3000) {
  const c = compile(src); if (c.wrong !== undefined) return { out: `<${c.wrong}> line ${c.line + 1}:${c.col + 1}`, c }; const m = M; m.printed = '';
  const r = call(m, W(m, S('entry')), max, keys); if (r === -1) { const pc = m.cpu.pc; M = null; return { out: m.printed + '<HANGS at ' + pc.toString(16) + '>', c }; }
  return { out: m.printed, err: m.ram[S('r_err')], c, frames: r };
}
const where = (src) => { const r = run(src), m = M; if (!r.err) return [0, 0, r.out]; const pc = W(m, S('r_pc')); m.ram[S('stopat')] = pc & 255; m.ram[S('stopat') + 1] = pc >> 8; const q = call(m, S('comp1'), 1500); return [r.err, q === -2 ? W(m, S('aln')) + 1 : 0, r.out]; };
const says = (name, src, want, keys) => { const r = run(src, keys); ok(r.out === want && r.c.intact !== false, name, [r.out, want]); return r; };
// a program: every line goes to column 7, unless it starts with a number, C, * or &
const fold = (l) => { if (l.length < 73) return l; let k = 71; while (k > 7 && !/[,+()]/.test(l[k - 1])) k--; return l.slice(0, k) + '\n' + fold('     +' + l.slice(k)); };
const card = (s) => s.split('\n').map((l) => /^[C*]/.test(l) && !/^(CALL|CHARACTER|COMMON|CONTINUE|C *\(|C *=)/.test(l) ? l : /^&/.test(l) ? '     +' + l.slice(1) : /^\d/.test(l) ? l.replace(/^(\d+) ?(.*)/, (_, n, t) => n.padEnd(6) + t) : '      ' + l).map(fold).join('\n');
const P = (body) => card(body + '\nEND');
module.exports = { run, compile, where, machine, card, P, get M() { return M; }, S };
if (require.main !== module) return;

const wrong = (name, src, line, re) => { const r = compile(P(src)); ok(r.wrong !== undefined && re.test(r.wrong) && r.line + 1 === line, name, [r.wrong, r.line + 1]); };
const fails = (name, src, line, re) => { const r = where(P(src)); ok(r[1] === line && re.test(r[2]), name, r); };
if (part('language')) {
  says('numbers and texts', P("I=3\nX=1.5\nPRINT *,I,I*2+1,-I,X,X*2,'A',7/2,7./2"), ' 3 7 -3 1.5 3. A 3 3.5\n');
  says('DO, a step back, GOTO its end', P("DO 10 I=10,1,-3\nIF (I.EQ.7) GOTO 10\nPRINT *,I\n10 CONTINUE\nDO 20 I=2,1\n20 PRINT *,'NO'\nPRINT *,I"), ' 10\n 4\n 1\n 2\n');
  says('DO with a step that is worked out', P("K=5\nDO I=1,K*4,K+1\nPRINT *,I\nEND DO\nDO 1 I=32760,32767,3\n1 PRINT *,I"), ' 1\n 7\n 13\n 19\n 32760\n 32763\n 32766\n');
  says('two loops, one end', P("INTEGER A(3,2)\nDO 1 J=1,2\nDO 1 I=1,3\n1 A(I,J)=I*10+J\nPRINT *,A,A(2,2)"), ' 11 21 31 12 22 32 22\n');
  says('DO WHILE', P("I=1\nDO WHILE (I.LT.100)\nI=I*3\nEND DO\nPRINT *,I"), ' 243\n');
  says('IF, ELSE IF, ELSE', P("DO 5 I=1,4\nIF (I.EQ.1) THEN\nPRINT *,'ONE'\nELSE IF (I.EQ.2.OR.I.EQ.3) THEN\nIF (I.EQ.3) THEN\nPRINT *,'THREE'\nENDIF\nELSE\nPRINT *,'MORE'\nEND IF\n5 CONTINUE"), 'ONE\nTHREE\nMORE\n');
  says('IF with three numbers', P("DO 9 I=-1,1\nIF (I) 1,2,3\n1 PRINT *,'NEG'\nGOTO 9\n2 PRINT *,'ZERO'\nIF (X-1.5) 9,3,3\n3 PRINT *,'POS'\n9 CONTINUE"), 'NEG\nZERO\nPOS\n');
  says('GO TO (..), I', P("DO 1 I=0,4\nGO TO (10,20,30),I\nPRINT *,'NONE'\nGOTO 1\n10 PRINT *,'ONE'\nGOTO 1\n20 PRINT *,'TWO'\nGOTO 1\n30 STOP 3\n1 CONTINUE"), 'NONE\nONE\nTWO\nSTOP 3\n');
  says('logic', P("LOGICAL A,B\nA=.TRUE.\nB=.NOT.A\nPRINT *,A,B,A.AND.B,A.OR.B,A.EQV.B,A.NEQV.B,1.LT.2.AND.2.0.GE.3,.NOT.(1.EQ.2)"), ' T F F T F T F T\n');
  says('powers', P("X=2.0\nPRINT *,X**3,2**10,X**(-2),2**(-1),(-1)**3,3**2,-3**2,2**3**2,X**0.5"), ' 8. 1024 0.25 0 -1 9 -9 512 1.41421356\n');
  says('functions', P("PRINT *,SQRT(16.),MOD(17,5),MOD(-17,5),MAX(3,9,4),MIN(2.5,1.0),ABS(-3),ABS(-2.5),INT(-2.7),NINT(2.5),REAL(3)/2,AMOD(7.5,2.),LOG10(1000.),ATAN2(-1.,-1.),ICHAR('A')"), ' 4. 2 -2 9 1. 3 2.5 -2 3 1.5 1.5 3. -2.35619449 65\n');
  says('texts', P("CHARACTER*6 N(2),B*3\nDATA N/'ABCDEFGH','X'/\nB=N(1)\nPRINT *,N,B,'|','IT''S',CHAR(66)\nIF (N(1).LT.N(2)) PRINT *,'LESS'\nIF (B.EQ.'ABC   ') PRINT *,'SAME'\nIF (B.GE.'ABCD') PRINT *,'NO'"), "ABCDEFX     ABC|IT'SB\nLESS\nSAME\n");
  says('PARAMETER, DATA', P("REAL A(5)\nLOGICAL L\nPARAMETER (K=3,PI=3.14159,M=K*2-1)\nDATA A/1.,2*2.5,2*0/,L/.TRUE./,I,J/4,-5/,B/9./\nA(K+1)=PI*K\nPRINT *,A,L,I,J,M,B"), ' 1. 2.5 2.5 9.42477 0. T 4 -5 5 9.\n');
  says('IMPLICIT', P("IMPLICIT INTEGER (A-C,X), REAL (I)\nA=7.9\nI=1.5\nX=3\nPRINT *,A,I,X,Y"), ' 7 1.5 3 0.\n');
  says('SUBROUTINE and FUNCTION', P("CALL SWAP(I,J)\nPRINT *,I,J,FACT(5.),FACT(FACTI(3))\nEND\nSUBROUTINE SWAP(I,J)\nI=3\nJ=4\nRETURN\nEND\nFUNCTION FACTI(N)\nFACTI=N\nEND\nFUNCTION FACT(X)\nFACT=1.\nDO 1 I=1,INT(X)\n1 FACT=FACT*I"), ' 3 4 120. 6.\n');
  says('REAL FUNCTION, INTEGER FUNCTION', P("INTEGER H\nREAL K\nPRINT *,H(2),K(3)\nEND\nINTEGER FUNCTION H(I)\nH=I*2.6\nEND\nREAL FUNCTION K(I)\nK=I/2.\nEND\nSUBROUTINE UNUSED\nCALL UNUSED2\nEND\nSUBROUTINE UNUSED2"), ' 5 1.5\n');
  says('COMMON', P("COMMON /Q/ A(3),I\nCOMMON J\nI=7\nJ=9\nA(2)=1.5\nCALL S\nPRINT *,A(1)\nEND\nSUBROUTINE S\nCOMMON /Q/ X,Y,Z,N//M\nPRINT *,Y,N,M\nX=5"), ' 1.5 7 9\n 5.\n');
  says('arrays for others', P("REAL B(2,3)\nCALL FILL(B,2,3)\nCALL FILL(B(1,2),2,1)\nWRITE(*,'(3F6.1)') ((B(I,J),J=1,3),I=1,2)\nEND\nSUBROUTINE FILL(A,N,M)\nREAL A(N,*)\nDO 1 J=1,M\nDO 1 I=1,N\n1 A(I,J)=A(I,J)+I+J/10."), '   1.1   2.3   1.3\n   2.1   4.3   2.3\n');
  says('EXTERNAL', P("EXTERNAL F,E\nPRINT *,G(F,2.0),G(E,1.)\nEND\nFUNCTION F(X)\nF=X*X+1\nEND\nFUNCTION E(X)\nE=-X\nEND\nFUNCTION G(H,Y)\nEXTERNAL H\nG=H(Y)+H(Y+1.)"), ' 15. -3.\n');
  says('what comes in stays the same', P("I=5\nCALL S(I+0,(I),I)\nPRINT *,I\nEND\nSUBROUTINE S(J,K,L)\nJ=1\nK=2\nL=L+1"), ' 6\n');
  says('it keeps its variables', P("DO 1 I=1,3\n1 CALL S\nEND\nSUBROUTINE S\nSAVE N\nN=N+1\nPRINT *,N"), ' 1\n 2\n 3\n');
  says('notes and long statements', 'C a note\n* and one\n      PRINT *, 1 +   ! this too\n     +  2\nC in between\n     +  +3\n\n      END', ' 6\n');
  says('small letters, a tab', '      program t\n\tinteger ab\n        AB=3\n\n      print *,aB\n      end', ' 3\n');
}
if (part('io')) {
  says('I and F', P("WRITE(*,1) 5,-5,123456.,.5,-.25,2.5,-0.001\n1 FORMAT(I3,I1,F6.1,F3.2,F4.2,F5.0,F7.2)"), '  5*******.50-.25   3.   0.00\n');
  says('E', P("WRITE(*,1) 12345.678,-0.00012345,0.0,1.,.99999,1.E30\n1 FORMAT(E11.4)"), ' 0.1235E+05\n-0.1235E-03\n 0.0000E+00\n 0.1000E+01\n 0.1000E+01\n 0.1000E+31\n');
  says('L, A, T, H, G', P("WRITE(*,1) .TRUE.,'ABC','ABC',1.5\n1 FORMAT(L3,A2,A5,T20,5HHELLO,G10.3)"), '  TAB  ABC         HELLO       1.5\n');
  says('again and again', P("WRITE(*,1) 243,(J,J=1,7)\n1 FORMAT(' I=',I4,3(/2X,2(I2,',')),$)\nPRINT 2,(I,I=1,5)\n2 FORMAT('<',2(I2))"), ' I= 243\n   1, 2,\n   3, 4,\n   5, 6,\n\n   7,< 1 2\n 3 4\n 5\n');
  says('no values, two lines', P("WRITE(*,1)\nWRITE(*,1) 5\n1 FORMAT(' A'/' B',:,I3)\nWRITE(*,*)\nPRINT *"), ' A\n B\n A\n B  5\n\n\n');
  says('READ', P("CHARACTER*8 N\nLOGICAL L\nINTEGER A(3)\nREAD(*,*) I,X,N,L\nPRINT *,I,X,N,L\nREAD *,A,(Y,J=1,2)\nPRINT *,A,Y"), '12,-2.5e2 TOM, T\n 12 -250. TOM      T\n1 2\n3,4 5\n 1 2 3 5.\n', '12,-2.5e2 TOM, T\n1 2\n3,4 5\n');
  says('READ something odd', P("READ *,I\nPRINT *,I"), 'x\nNumber? 7\n 7\n', 'x\n7\n');
  const m = M || (M = machine()), out = m.cpu.bus.output, inp = m.cpu.bus.input; let paper = '', last = 0;
  m.cpu.bus.output = function (p, v) { if ((p & 255) === 0x50) last = v; if ((p & 255) === 0x51) { paper += String.fromCharCode(last); return; } return out.call(this, p, v); }; m.cpu.bus.input = function (p) { return (p & 255) === 0x50 ? 0 : inp.call(this, p); };
  says('unit 7 is the printer', P("WRITE(7,1) 1.5\n1 FORMAT(' X=',F4.1/' END')\nWRITE(6,*) 'DONE'"), 'DONE\n'); ok(paper === ' X= 1.5\r\n END\r\n', 'what is on paper', paper); m.cpu.bus.output = out; m.cpu.bus.input = inp;
}
if (part('wrong')) {
  for (const [s, l, re] of [["X=1\nIF (X.GT.0) THEN\nY=2", 2, /IF has no END/], ["DO 10 I=1,3\nX=I", 1, /DO has no end/], ['GOTO 99', 1, /no line with/], ['10 X=1\n10 Y=2', 2, /is a line/], ['X=SIN(1.0,2.0)', 1, /be \)/], ['CALL NOPE', 1, /find NOPE/], ["X='TEXT'", 1, /types/], ['I=(1+2', 1, /be \)/], ['INTEGER A(3)\nA=1', 2, /Which one of A/], ['INTEGER A(3)\nA(1,2)=1', 2, /dimensions: A/], ['IMPLICIT NONE\nX=1', 2, /what is X/], ['X=1\nREAL Y', 2, /before the first/], ['CALL S(1)\nEND\nSUBROUTINE S(X)\nY=X', 4, /types for S/], ['CALL S(1,2)\nEND\nSUBROUTINE S(I)\nY=I', 4, /number for S/], ['DO 5 X=1,3\n5 Y=1', 1, /INTEGER, not X/], ['ELSE', 1, /no IF/], ['BLAH', 1, /do not know/], ['WRITE(*,9) X\n9 Y=1', 1, /no FORMAT/], ['GOTO 9\n9 FORMAT(I3)', 1, /is a FORMAT/], ['IF (1.EQ.1) DO 5 I=1,2', 1, /cannot come after/], ['DATA X/1.,2./', 1, /too many/], ['DATA X,Y/1./', 1, /not enough/], ['I=40000', 1, /too big/], ['RETURN', 1, /STOP/], ["CHARACTER C\nC='ABC", 2, /no end/], ['IF (1) X=2', 1, /types/], ['COMMON A\nCALL S\nEND\nSUBROUTINE S\nCOMMON A,B\nA=1', 6, /shorter before/], ['DO 1 I=1,2\nIF (I.EQ.1) THEN\n1 CONTINUE\nEND IF', 3, /no end yet/], ['REAL A(100,100)\nA(1,1)=1', 2, /full/]]) wrong(s, s, l, re);
  ok(/number/.test(compile('X=1\n      END').wrong), 'a statement in column 1'); ok(/column 7/.test(compile('     +X=1\n      END').wrong), 'the first line goes on'); ok(/END/.test(compile('      X=1').wrong), 'no END');
  fails('division by 0', 'I=0\nJ=1\nK=J/I', 3, /Division by 0/); fails('outside an array', 'INTEGER A(5)\nN=6\nPRINT *,1\nA(N)=1', 4, /Outside/); fails('FORMAT without a place', "PRINT 1,3\n1 FORMAT('X')", 1, /does not fit/); fails('a wrong letter', 'PRINT 1,3\n1 FORMAT(F5.1)', 1, /does not fit/); fails('no such letter', 'PRINT 1,3\n1 FORMAT(Q5)', 1, /wrong in the FORMAT/); fails('root', 'X=-1\n\nPRINT *,SQRT(X)', 3, /Bad value/);
  fails('in a FUNCTION', 'Y=F(0.)\nEND\nFUNCTION F(X)\nF=1.\nF=1/X', 5, /Division/);
  const m = M, r = compile(P('5 GOTO 5')); let n = 0; ok(!r.wrong, 'an endless one'); m.printed = ''; const t = setTimeout(() => {}, 0); clearTimeout(t); m.ram[S('ESCFLAG')] = 0;
  const rf = m.runFrame.bind(m); m.runFrame = () => { if (++n === 20) m.ram[S('ESCFLAG')] = 1; return rf(); }; call(m, W(m, S('entry')), 200); delete m.runFrame; ok(/Stopped/.test(m.printed) && n < 40, 'ESC stops it', [m.printed, n]);
}
// ---- sums, made up here and worked out twice ----
for (let q = 1; q <= 3; q++) if (part('sums' + q)) {
  let seed = q * 7919; const rnd = (n) => (seed = seed * 1103515245 + 12345 & 0x7fffffff, (seed >> 8) % n), i16 = (v) => v << 16 >> 16;
  const V = { I: 7, J: -13, K: 250, N: 3 }, X = { X: 2.5, Y: -0.75, Z: 123.456 }, names = (o) => Object.keys(o)[rnd(Object.keys(o).length)];
  const int = (d) => { if (!d || !rnd(5)) { if (rnd(2)) { const n = names(V); return [n, V[n]]; } const c = rnd(60); return ['' + c, c]; } const [a, x] = int(d - 1), [b, y] = int(d - 1); switch (rnd(8)) { case 0: case 1: return [`(${a}+${b})`, i16(x + y)]; case 2: case 3: return [`(${a}-(${b}))`, i16(x - y)]; case 4: return [`(${a})*(${b})`, i16(Math.imul(x, y))]; case 5: return y && x !== -32768 ? [`(${a})/(${b})`, i16(Math.trunc(x / y))] : ['1', 1]; case 6: return y && x !== -32768 ? [`MOD(${a},${b})`, x % y | 0] : ['2', 2]; default: return [`MAX(${a},${b})`, Math.max(x, y)]; } };
  const real = (d) => { if (!d || !rnd(5)) { if (rnd(2)) { const n = names(X); return [n, X[n]]; } const c = rnd(900) / 100 + 0.25; return [c.toFixed(2), +c.toFixed(2)]; } if (!rnd(6)) { const [a, x] = int(1); return [`(${a})*1.5`, x * 1.5]; } const [a, x] = real(d - 1), [b, y] = real(d - 1); switch (rnd(7)) { case 0: case 1: return [`(${a}+${b})`, x + y]; case 2: return [`(${a}-(${b}))`, x - y]; case 3: return [`(${a})*(${b})`, x * y]; case 4: return Math.abs(y) > 1e-3 ? [`(${a})/(${b})`, x / y] : ['1.5', 1.5]; case 5: return [`ABS(${a})`, Math.abs(x)]; default: return [`SQRT(ABS(${a}))`, Math.sqrt(Math.abs(x))]; } };
  const cond = (d) => { if (!d) { if (rnd(2)) { const [a, x] = int(1), [b, y] = int(1), k = rnd(6); return [`(${a}.${['LT', 'LE', 'EQ', 'NE', 'GE', 'GT'][k]}.${b})`, [x < y, x <= y, x === y, x !== y, x >= y, x > y][k]]; } const [a, x] = real(1), [b, y] = real(1); return Math.abs(x - y) > 1e-6 ? [`(${a}.LT.${b})`, x < y] : ['.TRUE.', true]; } const [a, x] = cond(d - 1), [b, y] = cond(d - 1); return [[`(${a}.AND.${b})`, x && y], [`(${a}.OR.${b})`, x || y], [`(.NOT.${a})`, !x]][rnd(3)]; };
  const list = []; while (list.length < 170) { const k = list.length % 3, e = k === 0 ? int(3) : k === 1 ? real(3) : cond(2); if (e[0].length < 900 && !(k === 1 && (Math.abs(e[1]) > 1e9 || e[1] !== 0 && Math.abs(e[1]) < 1e-3))) list.push([k, ...e]); }
  for (let i = 0; i < list.length; i += 10) { const some = list.slice(i, i + 10), r = run(P("I=7\nJ=-13\nK=250\nN=3\nX=2.5\nY=-.75\nZ=123.456\n" + some.map((e) => `PRINT *,${e[1]}`).join('\n'))), got = r.out.trim().split('\n'); some.forEach(([k, s, v], j) => { const g = (got[j] || '').trim(); ok(k === 0 ? +g === v : k === 2 ? g === (v ? 'T' : 'F') : Math.abs(+g - v) <= Math.abs(v) * 2e-6 + 2e-6, s, [g, v]); }); }
}
// ---- the editor, by hand ----
const LB = (m) => text(m, S('LBUF')), say = (m) => rows(m)[23].trim(), here = (m) => [W(m, S('curln')) + 1, m.ram[S('curx')] + 1];
const attr = (m, y, x) => m.iris.vram[0x3801 + (y * 40 + x) * 2];
function start(src) {
  const m = new Aurora(rom); frames(m, 200); type(m, 'HIMEM &5000\nMODE 0\n'); frames(m, 30); m.ram.set(program, 0x5000); m.ram.fill(0, S('V'), S('CLIPTOP')); m.ram[S('V')] = 2; m.ram[S('V') + 1] = 1; m.ram.set(Buffer.from('TEST'), S('name')); m.ram.set(pack(src), TXT); type(m, 'CALL &5003\n'); frames(m, 40); idle(m); return m;
}
// what the loader does when F3 is pressed
function f3(m, keys = '') {
  push(m, F(3)); frames(m, 200); let n = 0; const at0 = () => rows(m).some((r) => /Ready/.test(r)); while (!at0() && n++ < 100) m.runFrame(); if (!at0()) return false; if (m.ram[S('req')] !== 4) return false;
  type(m, 'MODE 0:CALL &5006\n'); frames(m, 60); for (const k of keys) { push(m, k); frames(m, 5); } frames(m, 60); const shown = rows(m); m.keyboard.press('Space'); frames(m, 6); m.keyboard.release('Space'); frames(m, 20); type(m, `POKE &${S('done').toString(16).toUpperCase()},1:CALL &5003\n`); frames(m, 60); idle(m); return shown;
}
if (part('use')) {
  let m = start(fs.readFileSync(path.join(DIR, 'hello.for'), 'utf8')); pic(m, 'edit'); ok(rows(m)[0].startsWith(' FORMBY TEST') && rows(m)[3].startsWith('      PROGRAM HELLO'), 'the text', rows(m).slice(0, 3));
  const C = { label: 14, key: 14, text: 15, num: 10, str: 11, note: 5, oper: 13 }, at2 = (y, x, c, n) => ok(attr(m, y, x) === c, 'colour of ' + n, attr(m, y, x)); at2(1, 8, C.note, 'a note'); at2(3, 7, C.key, 'PROGRAM'); at2(3, 16, C.text, 'a name'); at2(7, 3, C.label, 'a number in front'); at2(7, 16, C.str, 'a text'); at2(8, 5, C.oper, 'the + of a long line'); at2(9, 9, C.num, 'a number');
  key(m, F(2)); pic(m, 'good'); ok(/^No mistakes\. +\d+ bytes/.test(say(m)), 'F2', say(m)); key(m, F(1)); pic(m, 'help'); key(m, 27); key(m, F(4)); pic(m, 'files'); ok(rows(m)[21].includes('&'), 'the address', rows(m)[21]); key(m, 27);
  let shown = f3(m); ok(shown && shown.join('').includes('3.16228'), 'F3 runs it', shown); ok(say(m) === 'Back in one piece.', 'and back', say(m));
  m = start('      INTEGER A(5)\n      N = 6\nC     too far\n      A(N) = 1\n      END'); shown = f3(m); ok(shown && shown.join('').includes('Outside the array'), 'the program says it', shown); ok(say(m) === 'Outside the array' && here(m).join() === '4,7', 'and so does Formby, at the line', [say(m), here(m)]); pic(m, 'stopped');
  m = start('      X = 1\n      Y = NO(X\n      END'); key(m, F(2)); pic(m, 'wrong'); ok(/^Here should be \)/.test(say(m)) && here(m)[0] === 2, 'the cursor goes to the mistake', [say(m), here(m)]);
  // the columns: TAB goes to 7, RETURN stays there, a number in front moves nothing
  m = start(''); key(m, 9); ok(here(m)[1] === 7, 'TAB', here(m)); word(m, 'DO 10 I = 1, 3\n'); ok(here(m).join() === '2,7', 'RETURN', here(m)); key(m, 9); ok(here(m)[1] === 10, 'TAB again', here(m)); word(m, 'PRINT *, I\n'); ok(here(m).join() === '3,10', 'it stays in', here(m)); key(m, 8); ok(here(m)[1] === 7, 'and out again', here(m));
  word(m, 'CONTINUE'); key(m, LEFT, ['ShiftLeft']); ok(here(m)[1] === 1, 'to the front', here(m)); word(m, '   10'); ok(LB(m) === '   10 CONTINUE', 'a number in front moves nothing', LB(m)); key(m, RIGHT, ['ShiftLeft']); key(m, 13); ok(here(m).join() === '4,7', 'below it', here(m)); word(m, 'END'); key(m, F(2)); ok(/^No mistakes/.test(say(m)), 'typed', [say(m), rows(m).slice(1, 6)]); pic(m, 'typed');
}
if (part('tape')) {
  const until = (m, c, max, what) => { let f = 0; while (!c()) { m.runFrame(); if (++f > max) throw new Error(what + '\n' + rows(m).join('\n')); } };
  const tape = new Tape(); tape.loadATB(fs.readFileSync(path.join(ROOT, 'tapes', 'formby.atb'))); const m = new Aurora(rom, { tape }), up = () => rows(m)[0].startsWith(' FORMBY ') && say(m) && m.cpu.halted && m.ram[S('req')] === 0; frames(m, 200);
  tape.play(); type(m, 'LOAD ""\n'); frames(m, 20); until(m, () => !tape.motor, 3000, 'the loader'); frames(m, 5); type(m, 'RUN\n'); until(m, up, 12000, 'Formby loads'); frames(m, 20); ok(rows(m)[1].startsWith('C     The first one') && /^Column 7/.test(say(m)), 'it is there', rows(m).slice(0, 3)); pic(m, 'tape');
  push(m, F(3)); until(m, () => rows(m).join('').includes('3.16228'), 900, 'F3 runs HELLO'); frames(m, 30); m.keyboard.press('Space'); frames(m, 6); m.keyboard.release('Space'); until(m, up, 900, 'and back'); idle(m); ok(say(m) === 'Back in one piece.', 'F3', say(m));
  const name = (n) => { for (let i = 0; i < 8; i++) key(m, 8); word(m, n); }; tape.rewind(); tape.play(); key(m, F(4)); word(m, 'l'); name('TEA'); push(m, 13); frames(m, 60); until(m, up, 12000, 'TEA'); idle(m); ok(rows(m)[1].startsWith('C     A mug of tea'), 'TEA', rows(m)[1]);
  // save the machine code, and run it from BASIC without Blaise
  key(m, F(2)); const addr = W(m, S('entry')), len = W(m, S('codelen')); tape.eject(); tape.record(); key(m, F(4)); push(m, 'M'); until(m, () => /any key/i.test(rows(m).join('')), 900, 'SAVE asks'); type(m, ' '); frames(m, 100); until(m, up, 9000, 'saved'); frames(m, 10); tape.stop(); ok(/machine code is saved/.test(say(m)), 'M', say(m)); const mine = tape.toATB();
  const b = new Tape(); b.loadATB(fs.readFileSync(path.join(ROOT, 'tapes', 'formby.atb'))); const q = new Aurora(rom, { tape: b }); frames(q, 200); b.play(); type(q, 'HIMEM &5000\nLOAD "RUNTIME" CODE\n'); frames(q, 60); until(q, () => !b.motor, 12000, 'RUNTIME'); frames(q, 20); b.eject(); b.loadATB(mine); b.play(); type(q, 'LOAD "TEA.BIN" CODE\n'); frames(q, 60); until(q, () => !b.motor, 6000, 'TEA.BIN'); frames(q, 20);
  ok(Buffer.from(q.ram.slice(addr, addr + len)).equals(Buffer.from(m.ram.slice(addr, addr + len))), 'the code came back'); type(q, `CALL &${addr.toString(16).toUpperCase()}\n`); until(q, () => rows(q).join('').includes('DRINK IT AFTER  9.2'), 1500, 'TEA on its own'); frames(q, 60); type(q, 'PRINT 6*7\n'); frames(q, 20); ok(rows(q).join('').includes('42') && rows(q).join('').includes('TIME CONSTANT'), 'and BASIC is still there', rows(q));
}
if (part('examples')) for (const f of ['hello', 'primes', 'tea', 'ripple']) {
  const r = run(fs.readFileSync(path.join(DIR, f + '.for'), 'utf8').replace(/\r/g, ''), '', 4000); console.log(f, 'code', r.c.size, 'compiled in', r.c.frames, 'ran', r.frames, 'frames'); ok(!r.err && !/[<]/.test(r.out), f, r.out); if (at('--picture')) picture(M, path.join(at('--picture'), 'fy-' + f + '.png'));
  if (f === 'primes') ok(/8000: 1007 PRIMES/.test(r.out), 'there are 1007', r.out); if (f === 'tea') console.log(r.out);
}
process.on('exit', () => { console.log(`${pass} passed, ${fail} failed`); if (fail) process.exitCode = 1; });
