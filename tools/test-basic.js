// Tests for Aurora BASIC: type programs into the emulated machine (straight
// into the keyboard buffer) and compare what ends up on the text screen.
// Usage: node tools/test-basic.js [name filter]
'use strict';
const fs = require('fs');
const path = require('path');
const Aurora = require('../emu/js/aurora.js');

const rom = new Uint8Array(fs.readFileSync(path.join(__dirname, '..', 'rom', 'aurora.rom')));
const KEYBUF = 0x4003, KBHEAD = 0x4013, KBTAIL = 0x4014;

function boot() {
  const m = new Aurora(rom);
  for (let f = 0; f < 200; f++) m.runFrame();   // through the Aurora effect
  return m;
}

// Type text ('\n' = RETURN, '\x1b' = ESC) and let the machine run.
function type(m, text, settle = 2) {
  for (const ch of text.replace(/\n/g, '\r')) {
    if (ch === '\x1b') { m.ram[0x4036] = 1; m.runFrame(); continue; }
    let guard = 0;
    while (((m.ram[KBHEAD] + 1) & 15) === m.ram[KBTAIL]) { m.runFrame(); if (++guard > 2000) throw new Error('keyboard buffer stays full'); }
    m.ram[KEYBUF + m.ram[KBHEAD]] = ch.charCodeAt(0);
    m.ram[KBHEAD] = (m.ram[KBHEAD] + 1) & 15;
    if (ch === '\r') for (let i = 0; i < settle; i++) m.runFrame();
  }
  m.runFrame();
}

function run(m, frames) { for (let f = 0; f < frames; f++) m.runFrame(); }

function screen(m) {
  const rows = [];
  for (let r = 0; r < 24; r++) {
    let l = '';
    for (let c = 0; c < 40; c++) l += String.fromCharCode(m.iris.vram[0x3800 + (r * 40 + c) * 2]);
    rows.push(l.trimEnd());
  }
  return rows;
}

// The lines printed after the last command typed (everything after the line
// that holds `marker`).
function after(m, marker) {
  const rows = screen(m);
  let i = rows.length - 1;
  while (i >= 0 && rows[i] !== marker) i--;
  return rows.slice(i + 1).filter((r, k, a) => !(r === '' && a.slice(k).every(x => x === '')));
}

const tests = [];
const test = (name, fn) => tests.push({ name, fn });

// Run a program and return its output (up to "Ready").
function prog(lines, opts = {}) {
  const m = boot();
  type(m, 'NEW\n');
  for (const l of lines) type(m, l + '\n');
  type(m, 'CLS\n');
  type(m, 'RUN\n', 1);
  if (opts.input) for (const s of opts.input) { run(m, 5); type(m, s + '\n'); }
  // run until "Ready" comes back (or the time is up)
  const limit = opts.frames || 1500;
  let out = null;
  for (let f = 0; f < limit; f++) {
    m.runFrame();
    const rows = screen(m);
    const start = rows.indexOf('RUN');
    const end = rows.indexOf('Ready', start + 1);
    if (start >= 0 && end > start) { out = rows.slice(start + 1, end); break; }
    if (opts.frames && f === limit - 1) out = rows.slice(start + 1).filter(r => r);
  }
  if (!out) throw new Error('no Ready after ' + limit + ' frames:\n' + screen(m).join('\n'));
  return { out, m };
}
function direct(cmd, frames = 30) {
  const m = boot();
  type(m, 'CLS\n');
  type(m, cmd + '\n');
  run(m, frames);
  const rows = screen(m);
  const i = rows.indexOf(cmd.slice(0, 40).trimEnd());
  return rows.slice(i + Math.ceil(cmd.length / 40)).filter(r => r !== 'Ready' && r !== '');
}

const eq = (a, b) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) throw new Error(`expected ${y}\n     got      ${x}`); };

test('print sums', () => eq(direct('PRINT 2+3*4;(2+3)*4;-7 DIV 2;-7 MOD 2;7/2'), ['1420-3-13.5']));
test('print separators', () => eq(direct('PRINT 1,2;"A";3'), ['1         2A3']));
test('print tab', () => eq(direct('PRINT "AB";TAB(5);"C"'), ['AB   C']));
test('comparisons', () => eq(direct('P. 1<2;1>2;2=2;2<>2;1<=1;2>=3;-1<1'), ['-10-10-10-1']));
test('logic', () => eq(direct('PRINT 12 AND 10;" ";12 OR 3;" ";NOT 0;" ";5 EOR 1'), ['8 15 -1 4']));
test('hex and range', () => eq(direct('PRINT &FF;" ";&7FFF+1;" ";32767'), ['255 32768 32767']));
test('too big', () => eq(direct('x%=70000'), ['Number too big']));
test('div zero', () => eq(direct('PRINT 1/0'), ['Division by zero']));
test('missing bracket', () => eq(direct('PRINT (1+2'), ['Missing )']));
test('no such variable', () => eq(direct('PRINT zz'), ['No such variable']));
test('mistake', () => eq(direct('PRINT 1+'), ['Mistake']));
test('functions', () => eq(direct('PRINT ABS(-5);SGN(-3);SGN(0);SGN(9);INT(7)'), ['5-101' + '1'.slice(0, 0) + '7'].map(s => '5-1017')));
test('variables', () => eq(direct('a=5:score%=a*3:PRINT a;" ";score%'), ['5 15']));
test('peek poke', () => eq(direct('POKE &9000,77:DPOKE &9002,1234:PRINT PEEK(&9000);" ";DPEEK(&9002)'), ['77 1234']));
test('vpoke vpeek', () => eq(direct('VPOKE &1000,99:PRINT VPEEK(&1000)'), ['99']));

test('for next', () => eq(prog(['10 FOR i=1 TO 5', '20 PRINT i;', '30 NEXT i', '40 PRINT', '50 FOR j=10 TO 1 STEP -3:PRINT j;" ";:NEXT']).out, ['12345', '10 7 4 1']));
test('nested for', () => eq(prog(['10 FOR a=1 TO 3:FOR b=1 TO a:PRINT b;:NEXT:PRINT:NEXT']).out, ['1', '12', '123']));
test('for overflow', () => eq(prog(['10 FOR i=32765 TO 32767:PRINT i;" ";:NEXT']).out, ['32765 32766 32767']));
test('gosub', () => eq(prog(['10 GOSUB 100:GOSUB 100:END', '100 PRINT "SUB"', '110 RETURN']).out, ['SUB', 'SUB']));
test('return without gosub', () => eq(prog(['10 RETURN']).out, ['RETURN without GOSUB in line 10']));
test('the other "without" messages', () => {
  eq(prog(['10 NEXT']).out, ['NEXT without FOR in line 10']);
  eq(prog(['10 UNTIL 1']).out, ['UNTIL without REPEAT in line 10']);
  eq(prog(['10 WEND']).out, ['WEND without WHILE in line 10']);
  eq(prog(['10 WHILE 0']).out, ['WHILE without WEND in line 10']);
});
test('if then else', () => eq(prog(['10 FOR i=1 TO 3', '20 IF i=2 THEN PRINT "TWO" ELSE PRINT "NOT";i', '30 NEXT']).out, ['NOT1', 'TWO', 'NOT3']));
test('if line number', () => eq(prog(['10 IF 1 THEN 30', '20 PRINT "NO"', '30 PRINT "YES"']).out, ['YES']));
test('if false skips line', () => eq(prog(['10 IF 0 THEN PRINT "A":PRINT "B"', '20 PRINT "C"']).out, ['C']));
test('repeat until', () => eq(prog(['10 n=0', '20 REPEAT:n=n+1:PRINT n;:UNTIL n=4']).out, ['1234']));
test('while wend', () => eq(prog(['10 n=0', '20 WHILE n<3', '30 n=n+1:PRINT n;', '40 WEND', '50 WHILE 0:PRINT "X":WEND', '60 PRINT "!"']).out, ['123!']));
test('on goto gosub', () => eq(prog(['10 FOR i=1 TO 3:ON i GOSUB 100,200,300:NEXT:END', '100 PRINT "A";:RETURN', '200 PRINT "B";:RETURN', '300 PRINT "C";:RETURN']).out, ['ABC']));
test('read data', () => eq(prog(['10 FOR i=1 TO 5:READ x:PRINT x;" ";:NEXT', '20 DATA 1,-2, &10', '30 REM DATA 9', '40 DATA 4,5']).out, ['1 -2 16 4 5']));
test('restore', () => eq(prog(['10 READ a,b:RESTORE 40:READ c:PRINT a;b;c', '30 DATA 1,2', '40 DATA 3']).out, ['123']));
test('out of data', () => eq(prog(['10 READ a,b', '20 DATA 1']).out, ['Out of DATA in line 10']));
test('dim', () => eq(prog(['10 DIM a(5),m%(2,3)', '20 FOR i=0 TO 5:a(i)=i*i:NEXT', '30 m%(2,3)=7:m%(1,1)=5', '40 PRINT a(4);" ";m%(2,3);" ";m%(1,1);" ";m%(0,0)']).out, ['16 7 5 0']));
test('subscript', () => eq(prog(['10 DIM a(3)', '20 a(4)=1']).out, ['Subscript out of range in line 20']));
test('bad dim', () => eq(prog(['10 DIM a(3):DIM a(2)']).out, ['Bad DIM in line 10']));
test('rnd', () => {
  const r = prog(['10 FOR i=1 TO 200:r=RND(6):IF r<1 OR r>6 THEN PRINT "BAD";r', '20 c=c+(r=6):NEXT:PRINT -c']).out;
  const n = +r[0]; if (!(r.length === 1 && n > 15 && n < 60)) throw new Error('got ' + r);
});
test('input', () => eq(prog(['10 INPUT "AGE";a', '20 PRINT a*2'], { input: ['21'] }).out, ['AGE? 21', '42']));
test('input retry', () => eq(prog(['10 INPUT a,b', '20 PRINT a+b'], { input: ['x', '3', '4'] }).out, ['? x', 'Number please', '? 3', '? 4', '7']));
test('stop', () => eq(prog(['10 PRINT 1', '20 STOP', '30 PRINT 2']).out, ['1', 'Stopped in line 20']));
test('escape', () => {
  const m = boot();
  type(m, '10 GOTO 10\nRUN\n'); run(m, 20); type(m, '\x1b'); run(m, 5);
  eq(screen(m).includes('Escape in line 10'), true);
});
test('not yet', () => eq(direct('MERGE "x"'), ['Not in this ROM yet']));

test('list and abbreviations', () => {
  const m = boot();
  type(m, 'NEW\n20 P."HI";:G.20\n10 REM hello PRINT\n15   FOR i=1 TO 2:NEXT\nCLS\nLIST\n');
  eq(after(m, 'LIST').filter(r => r !== 'Ready'), ['10 REM hello PRINT', '15   FOR i=1 TO 2:NEXT', '20 PRINT"HI";:GOTO20']);
});
test('replace and delete lines', () => {
  const m = boot();
  type(m, 'NEW\n10 PRINT 1\n20 PRINT 2\n30 PRINT 3\n20 PRINT 22\n10\nDELETE 25,40\nCLS\nLIST\n');
  eq(after(m, 'LIST').filter(r => r !== 'Ready'), ['20 PRINT 22']);
});
test('list range', () => {
  const m = boot();
  type(m, 'NEW\n10 A=1\n20 A=2\n30 A=3\n40 A=4\nCLS\nLIST 20,30\n');
  eq(after(m, 'LIST 20,30').filter(r => r !== 'Ready'), ['20 A=2', '30 A=3']);
});
test('keyword inside a string', () => eq(prog(['10 PRINT "GOTO PRINT"']).out, ['GOTO PRINT']));
test('time and wait', () => eq(prog(['10 TIME=0:WAIT 10:t=TIME:PRINT t>=10 AND t<=11'], {}).out, ['-1']));
test('colour', () => {
  const r = prog(['10 COLOUR 14,4:PRINT "X"']);
  const m = r.m; let at = -1;
  for (let i = 0; i < 960; i++) if (m.iris.vram[0x3800 + i * 2] === 88) at = i;
  eq(m.iris.vram[0x3800 + at * 2 + 1], 0x4E);
});
test('palette and border', () => {
  const r = prog(['10 PALETTE 3,1,2,3:BORDER 5']);
  eq([r.m.iris.regs[16 + 3], r.m.iris.regs[1]], [0x1B, 5]);
});
test('sound queue', () => {
  const r = prog(['10 SOUND 1,300,15,20:SOUND 1,200,12,20'], { frames: 4 });
  const ay = r.m.ay;
  const reg = (i) => { for (const [, r, v] of ay.pending) ay.apply(r, v); ay.pending.length = 0; return ay.regs[i]; };
  eq([reg(2) | (reg(3) << 8), reg(9), reg(7) & 2], [300, 15, 0]);
  run(r.m, 22);
  eq([reg(2) | (reg(3) << 8), reg(9)], [200, 12]);
  run(r.m, 25);
  eq([reg(9), reg(7) & 2], [0, 2]);
});
test('memory', () => eq(prog(['10 DIM a(30000)']).out, ['Out of memory in line 10']));
test('gosub recursion', () => eq(prog(['10 GOSUB 10']).out, ['Out of memory in line 10']));

// ---- phase 2: numbers with a point ----
// The printed number (9 digits) must be close to the true one.
const near = (rows, want, rel = 6e-9) => {
  const got = Number(rows[0]);
  const tol = Math.max(Math.abs(want) * rel, 1e-12);
  if (!(Math.abs(got - want) <= tol)) throw new Error(`expected about ${want}\n     got      ${JSON.stringify(rows)}`);
};
test('float divide', () => eq(direct('PRINT 1/3;" ";2/3;" ";-1/8'), ['0.333333333 0.666666667 -0.125']));
test('float sums', () => eq(direct('PRINT 0.1+0.2;" ";1.5*2;" ";2.5-0.5;" ";.5'), ['0.3 3 2 0.5']));
test('float formats', () => eq(direct('PRINT 1E10;" ";1.5E-5;" ";0.01;" ";0.001;" ";-2.5'), ['1E10 1.5E-5 0.01 1E-3 -2.5']));
test('float digits', () => eq(direct('PRINT 123456789;" ";1234567890;" ";100000*100000'), ['123456789 1.23456789E9 1E10']));
test('float big', () => eq(direct('PRINT 1E38*10'), ['Number too big']));
test('float small', () => eq(direct('PRINT 1E-30*1E-30'), ['0']));
test('float compare', () => eq(direct('PRINT 0.5<1;0.5=0.5;2.5>3;-0.5<0'), ['-1-10-1']));
test('float to whole', () => eq(direct('a%=2.9:b%=-2.9:PRINT a%;" ";b%'), ['2 -2']));
test('INT ABS SGN', () => eq(direct('PRINT INT(2.7);" ";INT(-2.5);" ";ABS(-2.5);" ";SGN(-0.5);" ";INT(-3)'), ['2 -3 2.5 -1 -3']));
test('SQR', () => eq(direct('PRINT SQR(16);" ";SQR(2);" ";SQR(0.25)'), ['4 1.41421356 0.5']));
test('SQR below 0', () => eq(direct('PRINT SQR(-1)'), ['Bad value']));
test('PI', () => eq(direct('PRINT PI'), ['3.14159265']));
test('SIN', () => near(direct('PRINT SIN(PI/6)'), 0.5));
test('SIN 2', () => near(direct('PRINT SIN(2)'), Math.sin(2)));
test('SIN -10', () => near(direct('PRINT SIN(-10)'), Math.sin(-10)));
test('COS', () => near(direct('PRINT COS(1)'), Math.cos(1)));
test('TAN', () => near(direct('PRINT TAN(0.5)'), Math.tan(0.5)));
test('ATN', () => near(direct('PRINT ATN(1)*4'), Math.PI));
test('ATN 2', () => near(direct('PRINT ATN(-0.2)'), Math.atan(-0.2)));
test('ATN 3', () => near(direct('PRINT ATN(7)'), Math.atan(7)));
test('LOG', () => near(direct('PRINT LOG(10)'), Math.log(10)));
test('LOG 2', () => near(direct('PRINT LOG(0.3)'), Math.log(0.3)));
test('LOG 0', () => eq(direct('PRINT LOG(0)'), ['Bad value']));
test('EXP', () => near(direct('PRINT EXP(1)'), Math.E));
test('EXP 2', () => near(direct('PRINT EXP(-7.5)'), Math.exp(-7.5)));
test('EXP 3', () => near(direct('PRINT EXP(50)'), Math.exp(50), 2e-8));
test('RND 1', () => {
  const r = prog(['10 FOR i=1 TO 20:x=RND(1):IF x<0 OR x>=1 THEN PRINT "BAD"', '20 NEXT:PRINT "OK"']);
  eq(r.out, ['OK']);
});
test('float FOR', () => eq(prog(['10 FOR x=0 TO 1 STEP 0.25:PRINT x;" ";:NEXT']).out, ['0 0.25 0.5 0.75 1']));
test('float FOR down', () => eq(prog(['10 FOR x=1 TO 0 STEP -0.5:PRINT x;" ";:NEXT']).out, ['1 0.5 0']));
test('float vars', () => eq(prog(['10 a=1.5:b=a*a:c%=b:PRINT a;" ";b;" ";c%']).out, ['1.5 2.25 2']));
test('float array', () => eq(prog(['10 DIM v(3):v(2)=1.25:v(3)=v(2)*2:PRINT v(2);" ";v(3);" ";v(1)']).out, ['1.25 2.5 0']));
test('whole overflow', () => eq(direct('PRINT 300*300;" ";-200*200;" ";32767+1'), ['90000 -40000 32768']));
test('minus 32768', () => eq(direct('a%=-32768:PRINT a%;" ";-a%'), ['-32768 32768']));

// ---- phase 2: strings ----
test('string var', () => eq(direct('a$="HELLO":PRINT a$;LEN(a$)'), ['HELLO5']));
test('string join', () => eq(direct('a$="AB"+"CD":PRINT a$+"!"'), ['ABCD!']));
test('LEFT RIGHT MID', () => eq(direct('PRINT LEFT$("ABCDEF",2);RIGHT$("ABCDEF",3);MID$("ABCDEF",2,3);MID$("ABCDEF",5);MID$("AB",3);"."'), ['ABDEFBCDEF.']));
test('CHR ASC', () => eq(direct('PRINT CHR$(65);ASC("B");ASC("")'), ['A660']));
test('STR VAL', () => eq(direct('PRINT STR$(3.5)+"x";VAL("12.5")*2;VAL("-&10");VAL("hi")'), ['3.5x25-160']));
test('HEX', () => eq(direct('PRINT HEX$(255);" ";HEX$(0);" ";HEX$(-1);" ";HEX$(&A00)'), ['FF 0 FFFF A00']));
test('STRING INSTR UPPER', () => eq(direct('PRINT STRING$(3,"ab");INSTR("HELLO","LL");INSTR("HELLO","X");UPPER$("abc1")'), ['ababab30ABC1']));
test('string compare', () => eq(direct('PRINT "A"<"B";"ABC"="ABC";"AB"<"ABC";"B">"AB";"X"<>"X"'), ['-1-1-1-10']));
test('string array', () => eq(prog(['10 DIM n$(3):n$(1)="X":n$(2)="YY":PRINT n$(1)+n$(2);LEN(n$(3))']).out, ['XYY0']));
test('string grows', () => eq(prog(['10 a$="":FOR i=1 TO 60:a$=a$+"x":NEXT:PRINT LEN(a$);RIGHT$(a$,2)']).out, ['60xx']));
test('string shared', () => eq(prog(['10 a$="ONE":b$=a$:a$="TWO":PRINT a$;b$']).out, ['TWOONE']));
test('string nested', () => eq(direct('PRINT LEFT$("ABC"+"DEF",LEN("XX"+"YYY"))+"!"'), ['ABCDE!']));
test('string self', () => eq(prog(['10 a$="HELLO":a$=MID$(a$,2):a$=a$+a$:PRINT a$']).out, ['ELLOELLO']));
test('string READ', () => eq(prog(['10 READ a$,b$,c:PRINT a$;"/";b$;"/";c', '20 DATA "hi, there",bye,2.5']).out, ['hi, there/bye/2.5']));
test('string INPUT', () => eq(prog(['10 INPUT n$:PRINT "HI ";n$'], { input: ['Maggie Doyle'] }).out, ['? Maggie Doyle', 'HI Maggie Doyle']));
test('string mismatch', () => eq(direct('a$=1'), ['Type mismatch']));
test('string mismatch 2', () => eq(direct('PRINT "a"+1'), ['Type mismatch']));
test('string too long', () => eq(direct('PRINT STRING$(200,"ab")'), ['String too long']));
test('string IF', () => eq(prog(['10 a$="yes":IF a$="yes" THEN PRINT "Y" ELSE PRINT "N"']).out, ['Y']));
test('INKEY', () => eq(direct('PRINT LEN(INKEY$)'), ['0']));
test('too complex', () => eq(direct('PRINT ' + '('.repeat(40) + '1' + ')'.repeat(40)), ['Too complex']));

// ---- phase 3: procedures and functions ----
test('PROC simple', () => eq(prog(['10 PROC hello:PROC hello:END', '20 DEF PROC hello', '30 PRINT "HI";', '40 ENDPROC']).out, ['HIHI']));
test('PROC args', () => eq(prog(['10 PROC show(3,"ab",2.5):END', '20 DEF PROC show(n%,t$,x)', '30 PRINT n%;t$;x', '40 ENDPROC']).out, ['3ab2.5']));
test('PROC restores', () => eq(prog(['10 n=7:t$="old":PROC p(1,"new"):PRINT n;t$:END', '20 DEF PROC p(n,t$):PRINT n;t$:ENDPROC']).out, ['1new', '7old']));
test('PROC recursion', () => eq(prog(['10 PROC count(4):END', '20 DEF PROC count(n)', '30 IF n=0 THEN ENDPROC', '40 PROC count(n-1):PRINT n;', '50 ENDPROC']).out, ['1234']));
test('PROC args first', () => eq(prog(['10 x=1:y=2:PROC sw(y,x):END', '20 DEF PROC sw(x,y):PRINT x;y:ENDPROC']).out, ['21']));
test('LOCAL', () => eq(prog(['10 i=5:a$="keep":PROC p:PRINT i;a$:END', '20 DEF PROC p:LOCAL i,a$:PRINT i;"[";a$;"]";', '30 FOR i=1 TO 3:NEXT:a$="x":ENDPROC']).out, ['0[]5keep']));
test('PROC in loop', () => eq(prog(['10 FOR k=1 TO 3:PROC sq(k):NEXT:END', '20 DEF PROC sq(v):PRINT v*v;" ";:ENDPROC']).out, ['1 4 9']));
test('PROC GOSUB inside', () => eq(prog(['10 PROC p:PRINT "B":END', '20 DEF PROC p:GOSUB 40:ENDPROC', '40 PRINT "A";:RETURN']).out, ['AB']));
test('PROC ELSE', () => eq(prog(['10 IF 0 THEN PRINT "no" ELSE PROC p:PRINT "!"', '15 END', '20 DEF PROC p:PRINT "yes";:ENDPROC']).out, ['yes!']));
test('PROC direct', () => { const m = prog(['10 END', '20 DEF PROC hi(a):PRINT a*2:ENDPROC']).m; type(m, 'CLS\n'); type(m, 'PROC hi(21)\n', 5); eq(after(m, 'PROC hi(21)').filter(r => r !== 'Ready'), ['42']); });
test('FN simple', () => eq(prog(['10 PRINT FN sq(7);" ";FN sq(1.5)', '20 DEF FN sq(x)=x*x']).out, ['49 2.25']));
test('FN string', () => eq(prog(['10 PRINT FN twice$("ab")+"!"', '20 DEF FN twice$(s$)=s$+s$']).out, ['abab!']));
test('FN nested', () => eq(prog(['10 x=10:PRINT FN f(FN f(2));" ";x', '20 DEF FN f(x)=x+1']).out, ['4 10']));
test('FN two args', () => eq(prog(['10 PRINT FN hyp(3,4)', '20 DEF FN hyp(a,b)=SQR(a*a+b*b)']).out, ['5']));
test('FN no args', () => eq(prog(['10 r=3:PRINT FN area', '20 DEF FN area=PI*r*r']).out, ['28.2743339']));
test('FN in expression', () => eq(prog(['10 PRINT 1+FN d(5)*2', '20 DEF FN d(n%)=n% DIV 2']).out, ['5']));
test('DEF skipped', () => eq(prog(['10 DEF FN a(x)=x', '20 PRINT "ran"']).out, ['ran']));
test('no such PROC', () => eq(prog(['10 PROC nothere']).out, ['No such PROC or FN in line 10']));
test('no such FN', () => eq(prog(['10 PRINT FN nope(1)', '20 DEF FN nope2(x)=x']).out, ['No such PROC or FN in line 10']));
test('wrong arguments', () => eq(prog(['10 PROC p(1,2)', '20 DEF PROC p(a):ENDPROC']).out, ['Wrong arguments in line 10']));
test('too few arguments', () => eq(prog(['10 PROC p(1)', '20 DEF PROC p(a,b):ENDPROC']).out, ['Wrong arguments in line 10']));
test('ENDPROC outside', () => eq(direct('ENDPROC'), ['Not in a PROC']));
test('LOCAL outside', () => eq(direct('LOCAL a'), ['Not in a PROC']));
test('PROC type mismatch', () => eq(prog(['10 PROC p("x")', '20 DEF PROC p(a):ENDPROC']).out, ['Type mismatch in line 10']));
test('FN error line', () => eq(prog(['10 PRINT FN bad(0)', '20 DEF FN bad(x)=1/x']).out, ['Division by zero in line 20']));
// Every keyword goes in as its token and comes out of LIST as typed: the
// table has no token bytes, the place in the table is the token.
test('every keyword round trip', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'rom', 'basic.asm'), 'utf8');
  const kw = [...src.slice(src.indexOf('\nkeywords:')).matchAll(/strbit7 "([^"]+)"/g)].map(x => x[1]);
  eq(kw.length, 122, 'keywords');
  for (let i = 0; i < kw.length; i += 16) {
    const part = kw.slice(i, i + 16), m = boot();
    type(m, 'NEW\n');
    part.forEach((k, j) => type(m, `${100 + j} ${k}\n`));
    type(m, 'CLS\nLIST\n', 12);
    eq(after(m, 'LIST').filter(r => r !== 'Ready'), part.map((k, j) => `${100 + j} ${k}`), 'from ' + part[0]);
  }
});
test('one-letter short forms', () => {
  const m = boot();
  type(m, 'NEW\n10 L.:R.:I.:C.:RE.:LO.:DE.:CO.\nCLS\nLIST\n', 5);
  eq(after(m, 'LIST').filter(r => r !== 'Ready').join(''), '10 LIST:RUN:INPUT:CLS:RETURN:LOAD:DEF:COLOUR');
});
test('PROC LIST', () => { const m = boot(); type(m, 'NEW\n'); type(m, '10 DEF PROC draw(x%,n$):LOCAL i\n'); type(m, 'CLS\n'); type(m, 'LIST\n', 5); eq(after(m, 'LIST').filter(r => r !== 'Ready'), ['10 DEF PROC draw(x%,n$):LOCAL i']); });
test('deep recursion', () => eq(prog(['10 PROC r(200):PRINT "done"', '15 END', '20 DEF PROC r(n):IF n>0 THEN PROC r(n-1)', '30 ENDPROC'], { frames: 3000 }).out, ['done']));

// ---- graphics and sprites: run a program, then look in the video RAM ----
function gfx(lines, frames = 400) {
  const m = boot();
  type(m, 'NEW\n');
  for (const l of lines) type(m, l + '\n');
  type(m, 'RUN\n', 1);
  run(m, frames);
  return m;
}
const vr = (m, a) => m.iris.vram[a & 0x3fff];
const word = (m, a) => vr(m, a) | (vr(m, a + 1) << 8);
// the number PRINTed last on the text screen of mode 0
test('MODE 1 regs', () => { const m = gfx(['10 MODE 1:END']); eq([m.iris.regs[0] & 7, m.iris.regs[4], m.ram[0x40F9]], [5, 0x3780 >> 7, 32]); });
test('MODE 1 font tiles', () => { const m = gfx(['10 MODE 1:END']); const a = [...Array(32)].map((_, i) => vr(m, 65 * 32 + i)); eq([vr(m, 32 * 32), vr(m, 32 * 32 + 31), a.some(b => (b & 15) === 15 || (b >> 4) === 15), a.every(b => [0x11, 0x1f, 0xf1, 0xff].includes(b))], [0x11, 0x11, true, true]); });
test('MODE 1 PRINT', () => { const m = gfx(['10 MODE 1:PRINT "QZ";:END']); eq([word(m, 0x3800), word(m, 0x3802)], [81, 90]); });
test('TILE', () => { const m = gfx(['10 MODE 1:TILE 3,2,300,5:t=TILE(3,2):MODE 0:PRINT t;" ";t AND 511']); eq(after(m, 'RUN')[0], '2860 300'); });
test('TILE map word', () => { const m = gfx(['10 MODE 1:TILE 31,31,511,127:END']); eq(word(m, 0x3800 + (31 * 32 + 31) * 2), 511 | (127 << 9)); });
test('DEFTILE', () => { const m = gfx(['10 DEFTILE 300,"0123456789ABCDEF","fedcba98","1"']); eq([...Array(12)].map((_, i) => vr(m, 300 * 32 + i)), [0x01, 0x23, 0x45, 0x67, 0xfe, 0xdc, 0xba, 0x98, 0x10, 0, 0, 0]); });
test('SPRITE', () => { const m = gfx(['10 MODE 1:SPRITE 3,100,50,384:END']); eq([0, 1, 2, 3].map(i => vr(m, 0x3780 + 12 + i)), [49, 100, 128, 1]); });
test('SPRITE move', () => { const m = gfx(['10 MODE 1:SPRITE 3,100,50,7:SPRITE 3,20,30:END']); eq([0, 1, 2, 3].map(i => vr(m, 0x3780 + 12 + i)), [29, 20, 7, 0]); });
test('SPRITE OFF', () => { const m = gfx(['10 MODE 1:SPRITE 0,1,1,0:SPRITE 1,2,2,0:SPRITE 0 OFF:END']); eq([vr(m, 0x3780), vr(m, 0x3784)], [0xC0, 1]); });
test('SPRITE all OFF', () => { const m = gfx(['10 MODE 1:SPRITE 0,1,1,0:SPRITE 31,2,2,0:SPRITE OFF:END']); eq([vr(m, 0x3780), vr(m, 0x3780 + 124)], [0xC0, 0xC0]); });
test('SPRITE SIZE', () => { const m = gfx(['10 MODE 1:SPRITE SIZE 2:END']); eq(m.iris.regs[0] & 0x10, 0x10); });
test('HIT', () => { const m = gfx(['10 MODE 1:SPRITE 0,10,10,0:SPRITE 1,20,20,0:a=HIT(0,1):SPRITE 1,30,10:b=HIT(0,1):SPRITE SIZE 2:c=HIT(0,1):SPRITE 1 OFF:d=HIT(0,1)', '20 MODE 0:PRINT a;b;c;d']); eq(after(m, 'RUN')[0], '-10-10'); });
test('SCROLL', () => { const m = gfx(['10 MODE 1:SCROLL 5,7:END']); eq([m.iris.regs[6], m.iris.regs[7]], [5, 7]); });
test('PLOT mode 3', () => { const m = gfx(['10 MODE 3:GCOLOUR 5:PLOT 10,20:PLOT 13,20:a=POINT(10,20):b=POINT(11,20):c=POINT(200,0):d=POINT(13,20)', '20 MODE 0:PRINT a;b;c;d']); eq(after(m, 'RUN')[0], '51-15'); });
test('PLOT mode 3 bytes', () => { const m = gfx(['10 MODE 3:GCOLOUR 5:PLOT 10,20:PLOT 13,20:END']); eq([vr(m, 20 * 64 + 5), vr(m, 20 * 64 + 6)], [0x51, 0x15]); });
test('PLOT mode 2', () => { const m = gfx(['10 MODE 2:GCOLOUR 2:PLOT 5,100:END']); eq(vr(m, 100 * 64 + 1), 0x65); });
test('POINT mode 2', () => { const m = gfx(['10 MODE 2:GCOLOUR 2:PLOT 5,0:a=POINT(5,0):b=POINT(4,0)', '20 MODE 0:PRINT a;b']); eq(after(m, 'RUN')[0], '21'); });
test('PLOT text mode', () => { const m = gfx(['10 PLOT 5,5:PRINT POINT(5,5)']); eq(after(m, 'RUN')[0], '-1'); });
test('DRAW', () => { const m = gfx(['10 MODE 3:MOVE 0,0:DRAW 9,0:a=POINT(9,0):b=POINT(10,0):MOVE 0,10:DRAW 5,15:c=POINT(3,13):DRAW 0,20:d=POINT(2,18)', '20 MODE 0:PRINT a;b;c;d']); eq(after(m, 'RUN')[0], '1511515'); });
test('DRAW clipped', () => { const m = gfx(['10 MODE 2:MOVE -50,-50:DRAW 300,300:END']); eq([vr(m, 10 * 64 + 2), vr(m, 191 * 64 + 47), [...m.iris.vram.slice(0x3000, 0x3780)].every(b => b === 0)], [0x5D, 0x57, true]); });
test('CIRCLE mode 2', () => { const m = gfx(['10 MODE 2:CIRCLE 100,100,20:a=POINT(120,100):b=POINT(100,80):c=POINT(80,100):d=POINT(100,100)', '20 MODE 0:PRINT a;b;c;d']); eq(after(m, 'RUN')[0], '3331'); });
test('CIRCLE mode 3', () => { const m = gfx(['10 MODE 3:CIRCLE 64,96,20:a=POINT(74,96):b=POINT(64,76):c=POINT(84,96)', '20 MODE 0:PRINT a;b;c']); eq(after(m, 'RUN')[0], '15151'); });
test('MODE 3 then 0', () => { const m = gfx(['10 MODE 3:MODE 0:PRINT "back"']); eq(after(m, 'RUN')[0], 'back'); });
test('MODE 3 scroll', () => { const m = gfx(['10 MODE 3:FOR i=1 TO 30:PRINT i:NEXT:END'], 900); eq([m.ram[0x402C], m.ram[0x402B]], [23, 0]); });
test('MODE bad', () => eq(direct('MODE 4'), ['Bad value']));

// ---- events ----
test('EVERY', () => eq(prog(['10 EVERY 10 GOSUB 100', '20 TIME=0:REPEAT:UNTIL TIME>=105:EVERY OFF', '30 PRINT n:m=n:WAIT 30:PRINT n=m:END', '100 n=n+1:RETURN']).out, ['10', '-1']));
test('AFTER', () => eq(prog(['10 TIME=0:AFTER 20 GOSUB 100', '20 WAIT 60:PRINT n;" ";t>=20 AND t<=22:END', '100 n=n+1:t=TIME:RETURN']).out, ['1 -1']));
test('AFTER OFF', () => eq(prog(['10 n=0:AFTER 5 GOSUB 100:AFTER OFF:WAIT 20:PRINT n:END', '100 n=1:RETURN']).out, ['0']));
test('a WAIT keeps its length with events in it', () => eq(prog(['10 EVERY 7 GOSUB 100:TIME=0:WAIT 50:t=TIME:PRINT n;" ";t>=50 AND t<=52:END', '100 n=n+1:RETURN']).out, ['7 -1']));
test('WAIT in a handler', () => eq(prog(['10 AFTER 5 GOSUB 100:TIME=0:WAIT 40:t=TIME:PRINT s>=10 AND s<=12;t>=40 AND t<=42:END', '100 u=TIME:WAIT 10:s=TIME-u:RETURN']).out, ['-1-1']));
test('a handler is not interrupted', () => eq(prog(['10 i=0:b=0:EVERY 3 GOSUB 100:AFTER 4 GOSUB 200:WAIT 60:PRINT b;" ";a:END', '100 IF i THEN b=1', '110 i=1:WAIT 5:i=0:RETURN', '200 IF i THEN b=1', '210 a=a+1:RETURN']).out, ['0 1']));
test('a handler longer than its EVERY does not stop the program', () => eq(prog(['10 n=0:EVERY 1 GOSUB 100:FOR i=1 TO 10:NEXT:EVERY OFF:PRINT n>5;i:END', '100 WAIT 3:n=n+1:RETURN']).out, ['-111']));
test('GOSUB in a handler, and after it', () => eq(prog(['10 EVERY 5 GOSUB 100:GOSUB 300:GOSUB 300:PRINT n>=14:END', '100 GOSUB 200:RETURN', '200 n=n+1:RETURN', '300 WAIT 40:RETURN']).out, ['-1']));
test('events in FOR, IF and PROC', () => eq(prog(['10 EVERY 1 GOSUB 100', '20 FOR i=1 TO 60:IF i MOD 2 THEN a=a+1 ELSE b=b+1', '30 PROC p(i):NEXT', '40 PRINT a;" ";b;" ";c;" ";n>5:END', '50 DEF PROC p(x):LOCAL y:y=x:c=c+y:ENDPROC', '100 n=n+1:z=99:RETURN']).out, ['30 30 1830 -1']));
test('RUN and CLEAR stop events', () => eq(prog(['10 EVERY 2 GOSUB 100:CLEAR:n=0:WAIT 20:PRINT n:END', '100 n=n+1:RETURN']).out, ['0']));
test('event errors', () => {
  eq(prog(['10 EVERY 0 GOSUB 10']).out, ['Bad value in line 10']);
  eq(prog(['10 EVERY 5 GOSUB 77']).out, ['No such line in line 10']);
  eq(prog(['10 AFTER 5 GOTO 10']).out, ['Mistake in line 10']);
  eq(prog(['10 AFTER 2 GOSUB 100:WAIT 9:PRINT n:RETURN', '100 n=1:RETURN']).out, ['1', 'RETURN without GOSUB in line 10']);
});
test('an error in a handler does not block the next RUN', () => {
  const { m } = prog(['10 AFTER 2 GOSUB 100:WAIT 9:PRINT n:END', '100 IF q=0 THEN n=1/0', '110 n=5:RETURN']);
  type(m, '100 REM\nCLS\nRUN\n'); run(m, 60);
  eq(after(m, 'RUN')[0], '5');
});
test('ON SPRITE', () => { const m = gfx(['10 MODE 1:DEFTILE 384,"FFFFFFFF","FFFFFFFF","FFFFFFFF","FFFFFFFF","FFFFFFFF","FFFFFFFF","FFFFFFFF","FFFFFFFF"',
  '20 SPRITE 0,10,50,384:SPRITE 1,100,50,384:n=0:WAIT 3:ON SPRITE GOSUB 100:WAIT 5:a=n:SPRITE 1,12,50:WAIT 5:b=n', '30 SPRITE GOSUB OFF:c=n:WAIT 5:MODE 0:PRINT a;b>0;c=n:END', '100 n=n+1:RETURN'], 200);
  eq(after(m, 'RUN')[0], '0-1-1'); });
// The picture line on which a handler writes the scroll register, per frame.
function splitLines(m, frames) {
  const seen = [], out = m.iris.write.bind(m.iris);
  let sel = 0;
  m.iris.write = (p, v) => { if ((p & 3) === 2) sel = v & 31; else if ((p & 3) === 3 && sel === 6) seen.push([Math.floor(m.t / 224), v]); return out(p, v); };
  run(m, frames); m.iris.write = out; return seen;
}
test('ON LINE: once a frame, soon after its line, with bands round it', () => {
  const { m } = prog(['10 MODE 1:BAND 99,1,5:BAND 100,2,7:BAND 101,2,9:BAND ON', '20 ON LINE 30 GOSUB 100:ON LINE 100 GOSUB 100', '30 REPEAT:WAIT 1:SCROLL 0,0:UNTIL 0', '100 SCROLL 50,0:RETURN'], { frames: 100 });
  const s = splitLines(m, 20).filter(x => x[1] === 50).map(x => x[0]);
  if (s.length < 19 || s.length > 21) throw new Error('fired ' + s.length + ' times: ' + s);
  if (s.some(l => l < 99 || l > 150)) throw new Error('lines ' + s);
  eq(m.ram[0x4039], 4, 'places in the band table');
});
test('LINE GOSUB OFF keeps the bands', () => {
  const { m } = prog(['10 BAND 10,1,5:BAND 60,2,7:ON LINE 30 GOSUB 100:WAIT 5:LINE GOSUB OFF:a=n:WAIT 5:PRINT a>0;a=n:END', '100 n=n+1:RETURN']);
  eq(screen(m).includes('-1-1'), true); eq(Array.from(m.ram.slice(0x4200, 0x4207)), [10, 1, 5, 60, 2, 7, 255]); eq(m.ram[0x4039], 2);
});

// ---- HIMEM ----
test('HIMEM keeps BASIC below it', () => {
  eq(prog(['10 HIMEM &FE00:FOR i%=0 TO 99:POKE &FE00+i%,i%:NEXT', '20 GOSUB 100:s%=0:FOR i%=0 TO 99:s%=s%+PEEK(&FE00+i%):NEXT:PRINT s%:END', '100 a$=STRING$(200,"x"):DIM b(200):RETURN']).out, ['4950']);
  eq(prog(['10 HIMEM &100']).out, ['Bad value in line 10']);
  eq(prog(['10 HIMEM &5000:HIMEM 0:DIM a(2000):PRINT 1:END']).out, ['1']);
});

// ---- CONT and AUTO ----
const typed = (lines, cmds) => { const m = boot(); for (const l of lines) type(m, l + '\n'); type(m, 'CLS\n'); for (const c of cmds) { type(m, c + (c === '\x1b' ? '' : '\n')); run(m, 20); } return m; };
const cont = m => after(m, 'CONT').filter(r => r && r !== 'Ready');
test('CONT after STOP keeps loops, GOSUBs and variables', () => {
  const p = ['10 FOR i%=1 TO 3:GOSUB 100:NEXT:PRINT "end";i%:END', '100 IF i%=2 THEN STOP', '110 PRINT i%:RETURN'];
  eq(cont(typed(p, ['RUN', 'CONT'])), ['2', '3', 'end4']);
  eq(cont(typed(p, ['RUN', 'PRINT i%*10', 'rubbish', 'i%=3', 'CONT'])), ['3', 'end4'], 'with direct lines between');
  eq(cont(typed(['10 DEF PROC p(x)', '20 LOCAL y:y=5:STOP:PRINT x;y:ENDPROC', '30 y=1:PROC p(7):PRINT y:END'], ['GOTO 30', 'CONT'])), ['75', '1']);
});
test('CONT after ESC loses and repeats nothing', () => {
  for (let k = 0; k < 24; k++) {
    const m = typed(['10 FOR i%=1 TO 300:a%=a%+1', '20 b%=b%+1:NEXT', '30 PRINT a%;" ";b%;" ";i%:END'], []);
    type(m, 'RUN\n'); run(m, 6 + k);
    type(m, '\x1b'); run(m, 5);
    if (!screen(m).some(r => r.startsWith('Escape in line'))) throw new Error('no Escape: ' + screen(m).join('|'));
    type(m, 'CONT\n'); run(m, 120);
    eq(cont(m), ['300 300 301'], 'round ' + k);
  }
});
test('CONT in GET, WAIT and with events', () => {
  const m = typed(['10 a%=GET:PRINT a%:END'], ['RUN', '\x1b', 'CONT']); type(m, 'A'); run(m, 10); eq(cont(m), ['65']);
  const e = typed(['10 EVERY 2 GOSUB 100:WAIT 100:PRINT n%>20:END', '100 n%=n%+1:RETURN'], ['RUN', '\x1b', 'CONT']); run(e, 200); eq(cont(e), ['-1']);
});
test("Can't CONT", () => {
  const no = ["Can't CONT"];
  eq(cont(typed([], ['CONT'])), no);
  eq(cont(typed(['10 STOP', '20 PRINT 1'], ['RUN', '30 REM', 'CONT'])), no, 'after an edit');
  eq(cont(typed(['10 STOP', '20 PRINT 1:PRINT 1/0'], ['RUN', 'CLEAR', 'CONT'])), no, 'after CLEAR');
  eq(cont(typed(['10 PRINT 1/0'], ['RUN', 'CONT'])), no, 'after an error');
  eq(cont(typed(['10 END'], ['RUN', 'CONT'])), no, 'after END');
});
test('AUTO', () => {
  const list = m => { type(m, 'CLS\nLIST\n'); run(m, 10); return after(m, 'LIST').filter(r => r && r !== 'Ready'); };
  eq(list(typed([], ['AUTO', 'PRINT 1', 'GOTO 10', ''])), ['10 PRINT 1', '20 GOTO 10']);
  eq(list(typed(['100 REM old'], ['AUTO 100,5', 'REM a', 'REM b', '\x1b'])), ['100 REM a', '105 REM b']);
  eq(list(typed([], ['AUTO 7', 'REM', ''])), ['7 REM']);
  eq(list(typed([], ['AUTO 32760,10', 'REM', 'PRINT "x"'])), ['32760 REM'], 'stops at 32767');
  eq(typed([], ['AUTO 0']).ram.length > 0 && after(typed([], ['AUTO 0']), 'AUTO 0')[0], 'Bad value');
});

// An argument picks the tests with that text in their name; "--part 2/4" runs
// the second quarter, so that four can run at the same time.
const part = process.argv[2] === '--part' ? process.argv[3].split('/').map(Number) : null;
const filter = part ? null : process.argv[2];
let pass = 0, fail = 0;
for (const [i, t] of tests.entries()) {
  if (part && i % part[1] !== part[0] - 1) continue;
  if (filter && !t.name.includes(filter)) continue;
  try { t.fn(); pass++; }
  catch (e) { fail++; console.log(`FAIL ${t.name}: ${e.message}`); }
}
console.log(`${pass} passed, ${fail} failed`);
process.exitCode = fail ? 1 : 0;
