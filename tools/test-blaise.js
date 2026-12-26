// Tests for Blaise, the Pascal of the Aurora. Programs are compiled and run on
// the emulated machine, and what they write is compared with what it should be;
// sums are made up and worked out a second time in JavaScript.
// Usage: node tools/test-blaise.js [--part language|wrong|sums1..3|use|examples|tape] [--picture folder]
'use strict';
const fs = require('fs'), path = require('path');
const Aurora = require('../emu/js/aurora.js'), Tape = require('../emu/js/tape.js'), { picture } = require('./program.js');
const { build, examples, pack, TXT, DIR } = require('./blaise.js');
const ROOT = path.join(__dirname, '..'), rom = new Uint8Array(fs.readFileSync(path.join(ROOT, 'rom', 'aurora.rom')));
const { program, symbols } = build(), S = (n) => { if (!symbols.has(n)) throw new Error('no symbol ' + n); return symbols.get(n); };
let pass = 0, fail = 0; const ok = (c, name, got) => { if (c) pass++; else if (++fail < 16) console.log('FAIL ' + name + (got !== undefined ? ': ' + JSON.stringify(got) : '')); return c; };
const at = (k) => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; }, part = (n) => !at('--part') || at('--part') === n;
const pic = (m, n) => { if (at('--picture')) { m.runFrame(); picture(m, path.join(at('--picture'), 'bl-' + n + '.png')); } };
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
// (the editor has no lines longer than 79)
const wrap = (l) => { while (l.length > 78) { let q = false, k = 0; for (let i = 0; i < 78; i++) { if (l[i] === "'") q = !q; if (!q && (l[i] === ' ' || l[i] === ';' || l[i] === ',' || l[i] === ')' || l[i] === '(' && l[i + 1] !== '*')) k = i + 1; } return l.slice(0, k) + '\n' + wrap(l.slice(k)); } return l; };
function compile(src) {
  const m = M || (M = machine()), t = pack(src.split('\n').map(wrap).join('\n')); m.ram.set(t, TXT); m.ram[S('tend')] = TXT + t.length - 1 & 255; m.ram[S('tend') + 1] = TXT + t.length - 1 >> 8; m.ram[S('r_run')] = 0;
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
const P = (decl, body) => `program t;\n${decl}\nbegin\n${body}\nend.`;
module.exports = { run, compile, where, machine, get M() { return M; }, S };
if (require.main !== module) return;

if (part('language')) {
  says('hello', "program t; begin writeln('Hello') end.", 'Hello\n');
  says('for, width', P('var i:integer;', "for i:=1 to 5 do write(i*i:4);\nwriteln;\ni:=17;\nwriteln(i div 5,' ',i mod 5,' ',-i div 5,' ',-i mod 5)"), '   1   4   9  16  25\n3 2 -3 -2\n');
  says('no header, notes, quotes', "{ a note\n over lines } var c:char; (* and * another *)\nbegin c:='''';writeln(c,'it''s',c);writeln('') end.", "'it's'\n\n");
  says('constants', P("const a=5; b=-a; c='x'; d='text'; e=1.5; f=-e; g=&FF; h=pi;", "writeln(a,b,c,d,e:4:1,f:5:1,g);writeln(h:8:5,maxint,true,false:6)"), '5-5xtext 1.5 -1.5255\n 3.1415932767TRUE FALSE\n'.replace('3.14159', '3.14159'));
  says('if and else', P('var i:integer;', "for i:=1 to 4 do if i<3 then if i=1 then write('a') else write('b') else begin write('c');write('d') end"), 'abcdcd');
  says('while, repeat, downto', P('var i:integer;', "i:=3;while i>0 do begin write(i);i:=i-1 end;repeat i:=i+2;write(i) until i>=6;for i:=3 downto 1 do write(i);for i:=2 to 1 do write('no')"), '321246321');
  says('case', P('var i:integer; c:char;', "for i:=0 to 7 do case i of 1:write('one');2,3:write('few');4..6:begin write('more') end else write('?') end;\nc:='q';case c of 'a'..'p':write(1);'q':write(2);end"), '?onefewfewmoremoremore?2');
  says('in', P('var c:char;', "for c:='a' to 'z' do if c in ['a','e','i','o','u'] then write(c) else if c in ['v'..'x'] then write('-');\nif not (5 in [1..4,6]) then write('ok')"), 'aeiou---ok');
  says('own types', P("type day=(mon,tue,wed,thu,fri); work=tue..thu; small=1..9;\nvar d:day; w:work; s:small; n:array[day] of integer;", "for d:=mon to fri do n[d]:=ord(d)*10;d:=succ(tue);w:=d;s:=9;\nwriteln(ord(w),n[w],n[pred(w)],s,d=wed,d<>wed,d>tue)"), '220109TRUEFALSETRUE\n');
  says('arrays', P('var a:array[1..3,0..4] of integer; b:array[-2..2] of char; i,j:integer; r:array[1..4] of real;', "for i:=1 to 3 do for j:=0 to 4 do a[i,j]:=i*10+j;write(a[2,3],a[3][4],a[1,0]);\nfor i:=-2 to 2 do b[i]:=chr(ord('c')+i);for i:=2 downto -2 do write(b[i]);\nfor i:=1 to 4 do r[i]:=i/4;write(r[1]+r[4]:6:2)"), '233410edcba  1.25');
  says('records', P("type p=record x,y:integer; name:array[1..5] of char; v:real end;\nvar a,b:p; l:array[1..3] of p; i:integer;", "a.x:=3;a.y:=4;a.name:='Tom';a.v:=2.5;b:=a;b.x:=7;l[2]:=b;l[2].name[4]:='!';\nwriteln(a.x,b.x,b.y,l[2].x,'[',l[2].name,']',l[2].v:3:1)"), '37' + '47[Tom! ]2.5\n');
  says('texts in arrays', P("type s=array[1..6] of char; var a,b:s;", "a:='letter';b:='A';write(a,'|',b,'|');b:=a;b[1]:='b';write(b,a:8);a:='';write('<',a,'>');a:='far too long';write(a)"), 'letter|A     |better  letter<      >far to');
  says('procedures', P("var g:integer;\nprocedure swap(var a,b:integer);var t:integer;begin t:=a;a:=b;b:=t end;\nprocedure show(a:integer;c:char;r:real;b:boolean);begin write(a,c,r:4:1,b,' ') end;\nfunction fact(n:integer):integer;begin if n<2 then fact:=1 else fact:=n*fact(n-1) end;\nvar x,y:integer;", "x:=1;y:=2;swap(x,y);show(x,'c',3,x>y);write(fact(7));write(y)"), '2c 3.0TRUE 50401');
  says('local arrays, var records', P("type v=array[1..5] of integer; q=record n:integer;a:v end;\nvar z:q;\nprocedure fill(var w:v;k:integer);var i:integer;t:v;begin for i:=1 to 5 do t[i]:=i*k;w:=t end;\nfunction sum(var w:v):integer;var i,s:integer;begin s:=0;for i:=1 to 5 do s:=s+w[i];sum:=s end;", "fill(z.a,3);z.n:=sum(z.a);write(z.n,z.a[5])"), '4515');
  says('large locals', P("procedure p(k:integer);var a:array[1..90] of integer;i:integer;c:char;r:real;begin for i:=1 to 90 do a[i]:=i+k;c:='z';r:=k/2;a[90]:=a[89]+a[1];write(a[90],c,r:5:2) end;", "p(10)"), '110z 5.00');
  says('towers of Hanoi', P("var n:integer;procedure h(d,a,b,c:integer);begin if d>0 then begin h(d-1,a,c,b);n:=n+1;h(d-1,c,b,a) end end;", "n:=0;h(8,1,2,3);write(n)"), '255');
  says('real functions', P("function hyp(a,b:real):real;begin hyp:=sqrt(sqr(a)+sqr(b)) end;\nfunction half(i:integer):real;begin half:=i/2 end;", "write(hyp(3,4):5:2,half(5):5:2,hyp(half(6),4)+1:6:2)"), ' 5.00 2.50  6.00');
  says('functions', P('', "write(abs(-5),abs(-2.5):4:1,sqr(12),sqr(1.5):5:2,trunc(3.7),trunc(-3.7),round(3.5),round(-3.5),round(2.4),odd(3),odd(4),ord('A'),chr(66),succ('c'),pred(10));\nwriteln;write(sin(1):8:5,cos(1):8:5,arctan(1):8:5,ln(10):8:5,exp(1):8:5,sqrt(2):8:5)"), '5 2.5144 2.253-34-42TRUEFALSE65Bd9\n' + [Math.sin(1), Math.cos(1), Math.atan(1), Math.log(10), Math.E, Math.SQRT2].map((x) => x.toFixed(5).padStart(8)).join(''));
  says('writing reals', P('', "write(1/3,' ',1/3:0:3,' ',2/3:0:0,' ',0.05:0:1,' ',-1.005:7:2,' ',1e6:0:1,' ',1e12:0:0,' ',0.0:0:2,' ',99.99:0:1)"), '0.333333333 0.333 1 0.1   -1.01 1000000.0 1E12 0.00 100.0'.replace('0.1  ', '0.1  '));
  says('writing', P('var i:integer;', "i:=3;write(1:i,'a':i,true:i+3,'ab':1,-32767,' ':2,7:i*2)"), '  1  a  TRUEab-32767       7'.replace('-32767  ', '-32767  '));
  says('booleans', P('var a,b:boolean;i:integer;', "i:=5;a:=i>3;b:=not a or (i=4);write(a,b,a and not b,(i>3) and (i<5),(i>3) or (i<5),a=b,a>b);if a then write('y');if not b then write('n');while a do a:=false"), 'TRUEFALSETRUEFALSETRUEFALSETRUEyn');
  says('hidden names', P("var i:integer;procedure p;var i:integer;begin i:=9;write(i) end;procedure q(write:integer);begin i:=write end;", "i:=1;p;write(i);q(4);write(i)"), '914');
  says('read', P("var i:integer;c:char;r:real;s:array[1..4] of char;", "readln(i,r);readln(s);readln(c);writeln(i,r:6:2,s,c);read(i);write(i*2)"), '12 3.5\nabcdef\nq\n12  3.50abcdq\nx\nNumber? 7\n14', '12 3.5\nabcdef\nq\nx\n7\n');
  says('key, peek, poke, hex', P("var c:char;", "repeat c:=key until c<>chr(0);write(c);poke(&9550,77);write(peek(&9550))"), 'z77', 'z');
  says('halt', P('', "write('a');halt;write('b')"), 'a'); says('random', P('var i,n:integer;', "n:=0;for i:=1 to 300 do begin if not (random(6) in [0..5]) then n:=n+100;if random(2)=1 then n:=n+1 end;write((n>100) and (n<200))"), 'TRUE');
  says('case does not matter', "PROGRAM T; VAR Total:Integer; BEGIN TOTAL:=3; WriteLn(total) END.", '3\n'); says('many brackets', P('', 'write(' + '('.repeat(20) + '1+(2*(3+(4*(5+6))))' + ')'.repeat(21)), '95');
  const big = Array.from({ length: 400 }, (_, i) => `x:=x+${i};`).join('\n'), r = says('a long one', P('var x:integer;', `x:=0;\n${big}\nwrite(x)`), String(((400 * 399 / 2) + 32768) % 65536 - 32768)); console.log('400 lines in', (r.c.frames / 50).toFixed(1), 's,', r.c.size, 'bytes');
}


if (part('wrong')) {
  const bad = (src, msg, line, col) => { const c = compile(src); ok(c.wrong === msg && (!line || c.line + 1 === line && (!col || c.col + 1 === col)), 'mistake: ' + msg + ' in ' + src.split('\n').slice(-2)[0], [c.wrong, c.line + 1, c.col + 1]); };
  const G = 'These types do not go together', V = 'var i:integer; c:char; r:real; b:boolean; a:array[1..5] of integer;', S1 = (x) => `program t;\n${V}\nbegin\n  ${x}\nend.`;
  bad(S1('i:=x+1'), 'What is X?', 4, 6); bad(S1('i:=1.5'), G, 5); bad(S1("i:='a'"), G); bad(S1('c:=65'), G); bad(S1('b:=1'), G); bad(S1('i:=i+b'), G); bad(S1('i:=1/2'), G); bad(S1('if i then i:=1'), G, 4); bad(S1('r:=5 div 2.0'), G); bad(S1("b:=c>1"), G); bad(S1('i:=not i'), G); bad(S1('b:=b and i'), G); bad(S1('r:=c'), G); bad(S1('i:=-c'), G); bad(S1("write(i:r)"), G); bad(S1('write(a)'), G); bad(S1('a:=i'), G);
  bad(S1("a['x']:=1"), G); bad(S1("case i of 'a':i:=1 end"), G); bad(S1("b:=i in ['a']"), G); bad(S1('i:=trunc(c)'), G);
  bad(S1('i:=1 i:=2'), 'Here should come END', 4, 8); bad(S1('i=1'), 'Here should come :='); bad(S1('while b i:=1'), 'Here should come DO'); bad(S1('if b i:=1'), 'Here should come THEN'); bad(S1('for i:=1 i:=2'), 'Here should come TO'); bad(S1('repeat i:=1'), 'Here should come UNTIL', 5); bad(S1('i:=(1'), 'Here should come )', 5); bad(S1('a[1:=2'), 'Here should come ]');
  bad('program t;\nbegin\nend', 'Here should come .'); bad('program t\nbegin end.', 'Here should come ;', 2, 1); bad('program 5;', 'Here should come a name'); bad('var i integer;', 'Here should come :'); bad('write', 'Here should come BEGIN', 1, 1); bad('', 'Here should come BEGIN');
  bad(S1("write('abc)"), 'This text has no end', 4); bad('begin { abc\nend.', 'This note has no end'); bad(S1('i:=40000'), 'Number too big'); bad(S1('r:=1e99'), 'Number too big'); bad(S1('i:=5?'), 'Here should come END'); bad(S1('i:=;'), 'Here a value should come', 4, 6); bad(S1('5:=i'), 'I do not know what to do with this', 4, 3); bad(S1('c.x:=1'), 'There is no such field'); bad(S1('i[1]:=1'), 'That is not an array'); bad(S1('true:=b'), 'That is not something to do'); bad(S1('i:=write'), 'That has no value');
  bad('var i:integer;i:char;begin end.', 'There is one with that name already', 1, 15); bad('var a:array[1..x] of char;begin end.', 'What is X?'); bad('var i:integer;a:array[1..i] of char;begin end.', 'That has to be a constant'); bad('type t=9..1;begin end.', 'The first is more than the last'); bad('var a:array[integer] of char;begin end.', 'The memory is full'); bad('var a:array[0..200,0..200] of integer;begin end.', 'The memory is full'); bad('var a,b:array[1..9000] of integer;begin end.', 'The memory is full');
  bad('procedure p;procedure q;begin end;begin end;begin end.', 'Not inside another one'); bad('type v=array[1..2] of char;procedure p(a:v);begin end;begin end.', 'An array or record needs VAR here'); bad('function f:integer;begin end;begin f:=1 end.', 'Only inside the function itself'); bad(`procedure p(var i:integer);begin end;\nbegin p(5) end.`, 'Here a variable should come'); bad('var c:char;procedure p(var i:integer);begin end;begin p(c) end.', G); bad('procedure p(i:integer);begin end;begin p(1,2) end.', 'Here should come )'); bad('procedure p(i:integer);begin end;begin p end.', 'Here should come (');
  bad('var r:real;begin for r:=1 to 2 do end.', 'FOR needs a variable of its own'); bad(S1('goto 5'), 'What is GOTO?'); bad(P('', 'write(' + '('.repeat(300) + '1' + ')'.repeat(301)), 'That is too deep for me');
  // while it runs: which mistake, in which line
  const R = 'var i,j:integer; r:real; s:1..5; a:array[2..4] of integer;'; const stop = (name, lines, err, line, out) => { const w = where(`program t;\n${R}\n${lines.join('\n')}`); ok(w[0] === err && w[1] === line && (out === undefined || w[2].startsWith(out)), 'stops: ' + name, w); };
  stop('division', ['begin', 'i:=0;', 'write(1);', 'j:=5 div i;', 'write(2)', 'end.'], 1, 6, '1Division by 0\n'); stop('mod', ['begin', 'i:=5 mod j', 'end.'], 1, 4); stop('real division', ['begin', 'r:=0;', 'r:=1/r', 'end.'], 1, 5); stop('index', ['begin', 'i:=5;', 'a[2]:=1;', 'a[i]:=1', 'end.'], 4, 6); stop('index below', ['begin', 'i:=1;', 'j:=a[i]', 'end.'], 4, 5); stop('part of a type', ['begin', 'i:=6;', 's:=i;', 'end.'], 4, 5);
  stop('too big', ['begin', 'r:=1e30;', 'i:=1;', 'r:=r*r', 'end.'], 2, 6); stop('trunc', ['begin', 'r:=1e5;', '', 'i:=trunc(r)', 'end.'], 2, 6); stop('root', ['begin', 'r:=-1;', 'r:=sqrt(r)', 'end.'], 3, 5); stop('out of memory', ['procedure p;', 'var k:integer;', 'begin', 'p;', 'end;', 'begin', 'p', 'end.'], 5, 5, '\n'.slice(1) + 'Out of memory'); stop('in a function', ['function f(x:integer):integer;', 'begin', 'f:=10 div x', 'end;', 'begin', 'write(f(5));', 'write(f(0))', 'end.'], 1, 5, '2Div'); stop('no plot in mode 0', ['begin', 'plot(1,1)', 'end.'], 3, 4); stop('at', ['begin', 'i:=1;', 'at(40,1)', 'end.'], 3, 5);
  ok(run(P('', 'write(7)')).out === '7', 'and afterwards all is well');
}
for (const n of [1, 2, 3]) if (part('sums' + n)) {
  let seed = n * 7919 >>> 0; const rnd = (k) => { seed = seed * 1103515245 + 12345 >>> 0; return (seed >>> 8) % k; }, I = (x) => ((x + 32768) % 65536 + 65536) % 65536 - 32768;
  // integers of every kind of variable, booleans, and reals; each with its value
  const vi = { i: 7, j: -13, k: 300, lo: 5, far: -2, 'w[3]': 44, 'w[lo-1]': 9, 'q.x': -100, 'q.a[2]': 12 }, vr = { r: 2.5, s: -0.75, 'v[2]': 10.125, 'q.r': 3 };
  const int = (d) => { const o = rnd(d ? 9 : 3); if (o < 1) { const c = rnd(2) ? rnd(20) : rnd(3000); return [String(c), c]; } if (o < 4) { const k = Object.keys(vi)[rnd(9)]; return [k, vi[k]]; }
    const [a, x] = int(d - 1), [b, y] = int(d - 1); if (o === 4) return [`(${a}+${b})`, I(x + y)]; if (o === 5) return [`(${a}-${b})`, I(x - y)]; if (o === 6) return [`(${a}*${b})`, I(Math.imul(x, y))]; if (o === 7) { if (!y || !I(x) && 0) return [`(-${a})`, I(-x)]; return rnd(2) ? [`(${a} div ${b})`, I(Math.trunc(x / y))] : [`(${a} mod ${b})`, x % y + 0]; }
    const [c, z] = bool(d - 1); return [`(ord(${c})+${b})`, I((z ? 1 : 0) + y)]; };
  const bool = (d) => { const o = rnd(d > 0 ? 6 : 3); if (o < 3) { const [a, x] = int(d - 1 < 0 ? 0 : d - 1), [b, y] = int(0), c = rnd(6); return [`(${a}${['=', '<>', '<', '<=', '>', '>='][c]}${b})`, [x === y, x !== y, x < y, x <= y, x > y, x >= y][c]]; } const [a, x] = bool(d - 1); if (o === 3) return [`(not ${a})`, !x]; const [b, y] = bool(d - 1); return o === 4 ? [`(${a} and ${b})`, x && y] : [`(${a} or ${b})`, x || y]; };
  const real = (d) => { const o = rnd(d ? 7 : 3); if (o < 1) { const c = rnd(999) / 8; return [c.toFixed(3), c]; } if (o < 3) { const k = Object.keys(vr)[rnd(4)]; return [k, vr[k]]; } const m = rnd(4), [a, x] = m === 0 ? int(1) : real(d - 1), [b, y] = m === 1 ? int(1) : real(d - 1); if (o === 3) return [`(${a}+${b})`, x + y]; if (o === 4) return [`(${a}-${b})`, x - y]; if (o === 5 || Math.abs(y) < 0.01) return [`(${a}*${b})`, x * y]; return [`(${a}/${b})`, x / y]; };
  for (let t = 0; t < 12; t++) {
    const xs = [], want = []; for (let i = 0; i < 14; i++) { const k = rnd(3), e = (k === 0 ? int : k === 1 ? bool : real)(3); if (k === 2 && (Math.abs(e[1]) > 1e7 || !isFinite(e[1]))) { i--; continue; } xs.push(k === 0 ? `writeln(${e[0]});` : k === 1 ? `if ${e[0]} then writeln('yes') else writeln('no');` : `writeln(${e[0]}:0:3);`); want.push(k === 1 ? e[1] ? 'yes' : 'no' : k === 0 ? e[1] : e[1]); }
    const src = `program t;\ntype rec=record x:integer;r:real;a:array[1..3] of integer end;\nvar i:integer;r:real;q:rec;w:array[1..5] of integer;\nprocedure p(j:integer;s:real;var k:integer);\nvar big:array[1..80] of integer;lo,far:integer;v:array[0..2] of real;\nbegin\nlo:=5;far:=-2;v[2]:=10.125;\n${xs.join('\n')}\nend;\nbegin\ni:=7;r:=2.5;w[3]:=44;w[4]:=9;q.x:=-100;q.a[2]:=12;q.r:=3;w[5]:=300;\np(-13,-0.75,w[5])\nend.`;
    const o = run(src), got = o.out.split('\n'); if (o.c.wrong) { ok(false, 'sums compile', o.out + src); continue; }
    want.forEach((w, i) => ok(typeof w === 'string' || Number.isInteger(w) && !/:0:3/.test(xs[i]) ? got[i] === String(w) : Math.abs(got[i] - w) <= 0.0011 + Math.abs(w) * 3e-8, 'sum ' + xs[i], [got[i], w]));
  }
}
if (part('examples')) for (const n of ['hello', 'hanoi', 'garden', 'maze']) {
  const src = fs.readFileSync(path.join(DIR, n + '.pas'), 'utf8').replace(/\r/g, ''), c = compile(src); if (!ok(c.wrong === undefined, n, c)) continue; const m = M; m.ram.set([0xcd, S('R_PRINT') & 255, S('R_PRINT') >> 8], PRINT); m.cpu.h = m.cpu.l = 0; call(m, S('rt_mode'), 50); m.ram[0x402d] = 15;
  ok(src.split('\n').every((l) => l.length < 50), n + ' is not too wide'); const r = call(m, W(m, S('entry')), 9000, ''); if (n !== 'maze') ok(r > 0 && !m.ram[S('r_err')], n + ' runs', [r, m.ram[S('r_err')]]); pic(m, n); console.log(n, c.size, 'bytes,', (r / 50).toFixed(1), 's');
  if (n === 'hello') ok(rows(m)[0].startsWith('Hello from Ancoats') && /Pi is about 3\.14159/.test(rows(m).join('')), 'HELLO', rows(m)); if (n === 'hanoi') ok(/Moves: 63/.test(rows(m)[21]), 'HANOI', rows(m)[21]);
  if (n === 'maze') { // the shortest way out, and then walk it
    const t = rows(m), from = new Map([['1,1', null]]), q = [[1, 1]]; let end; while (q.length) { const [x, y] = q.shift(); if (y === 20) { end = [x, y]; break; } for (const [dx, dy, k] of [[1, 0, RIGHT], [-1, 0, LEFT], [0, 1, DOWN], [0, -1, UP]]) { const a = x + dx + ',' + (y + dy); if (t[y + dy][x + dx] !== '#' && !from.has(a)) { from.set(a, [x, y, k]); q.push([x + dx, y + dy]); } } }
    if (!ok(end, 'there is a way out', t)) continue; const way = []; for (let p = from.get(end.join()); p; p = from.get(p[0] + ',' + p[1])) way.unshift(p[2]); for (const k of way) { push(m, k); frames(m, 4); } frames(m, 20); pic(m, 'maze2'); ok(/Out in \d+ seconds/.test(rows(m)[22]), 'and it is out', rows(m)); M = null; }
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
  let m = start(fs.readFileSync(path.join(DIR, 'hello.pas'), 'utf8')); pic(m, 'edit'); ok(rows(m)[0].startsWith(' BLAISE TEST') && rows(m)[1].startsWith('program hello;'), 'the text', rows(m).slice(0, 3));
  const C = { key: 14, text: 15, num: 10, str: 11, note: 5, oper: 13 }; ok(attr(m, 1, 3) === C.key && attr(m, 1, 9) === C.text && attr(m, 2, 5) === C.note && attr(m, 1, 13) === C.oper && attr(m, 4, 10) === C.num, 'the colours', [attr(m, 1, 3), attr(m, 1, 9), attr(m, 2, 5), attr(m, 1, 13), attr(m, 4, 10)]);
  key(m, F(2)); pic(m, 'good'); ok(/^No mistakes\. +\d+ bytes/.test(say(m)), 'F2', say(m)); key(m, F(1)); pic(m, 'help'); key(m, 27); key(m, F(4)); pic(m, 'files'); ok(rows(m)[21].includes('CALL') || rows(m)[21].includes('&'), 'the address', rows(m)[21]); key(m, 27);
  let shown = f3(m); ok(shown && shown[0].includes('Hello from Ancoats'), 'F3 runs it', shown); ok(say(m) === 'Back in one piece.' && rows(m)[1].startsWith('program hello;'), 'and back', say(m)); pic(m, 'back');
  // a mistake: the cursor goes there
  m = start('program x;\nvar i: integer;\nbegin\n  i := 1;\n  i := j\nend.'); key(m, F(2)); pic(m, 'wrong'); ok(say(m) === 'What is J?' && here(m).join() === '5,8', 'the cursor goes to the mistake', [say(m), here(m)]); key(m, 8); ok(say(m) !== 'What is J?', 'the message goes'); key(m, 'x'); ok(LB(m) === '  i :=xj', 'typing there', LB(m));
  // it goes wrong on the way
  m = start('program x;\nvar i: integer;\nbegin\n  i := 0;\n  writeln(10 div i)\nend.'); shown = f3(m); ok(shown && shown.join('').includes('Division by 0'), 'the program says it', shown); ok(say(m) === 'Division by 0' && here(m)[0] === 5, 'and so does Blaise, at the line', [say(m), here(m)]); pic(m, 'stopped');
  m = start('var n: integer;\nbegin\n  readln(n);\n  writeln(n * 2)\nend.'); shown = f3(m, ['2', '1', 13]); ok(shown && shown.join('').includes('42'), 'reading from the keyboard', shown); m = start('begin\nwhile true do\nend.'); push(m, F(3)); frames(m, 200); type(m, 'MODE 0:CALL &5006\n'); frames(m, 60); m.ram[S('ESCFLAG')] = 1; frames(m, 20); ok(rows(m).join('').includes('Stopped'), 'ESC stops it', rows(m));
  // typing a program from nothing, with the indents
  m = start(''); word(m, "begin\n  write('a');\nwrite('b')\nend."); ok(LB(m) === '  end.', 'the next line starts under the last one', LB(m)); key(m, F(2)); ok(/^No mistakes/.test(say(m)), 'typed', say(m)); pic(m, 'typed');
}
if (part('tape')) {
  const until = (m, c, max, what) => { let f = 0; while (!c()) { m.runFrame(); if (++f > max) throw new Error(what + '\n' + rows(m).join('\n')); } };
  const tape = new Tape(); tape.loadATB(fs.readFileSync(path.join(ROOT, 'tapes', 'blaise.atb'))); const m = new Aurora(rom, { tape }), up = () => rows(m)[0].startsWith(' BLAISE ') && say(m) && m.cpu.halted && m.ram[S('req')] === 0; frames(m, 200);
  tape.play(); type(m, 'LOAD ""\n'); frames(m, 20); until(m, () => !tape.motor, 3000, 'the loader'); frames(m, 5); type(m, 'RUN\n'); until(m, up, 12000, 'Blaise loads'); frames(m, 20); ok(rows(m)[1].startsWith('program hello;') && /^Program first/.test(say(m)), 'it is there', rows(m).slice(0, 3)); pic(m, 'tape');
  push(m, F(3)); until(m, () => rows(m).join('').includes('3.14159'), 900, 'F3 runs HELLO'); frames(m, 30); m.keyboard.press('Space'); frames(m, 6); m.keyboard.release('Space'); until(m, up, 900, 'and back'); idle(m); ok(say(m) === 'Back in one piece.', 'F3', say(m));
  const name = (n) => { for (let i = 0; i < 8; i++) key(m, 8); word(m, n); }; tape.rewind(); tape.play(); key(m, F(4)); word(m, 'l'); name('HANOI'); push(m, 13); frames(m, 60); until(m, up, 12000, 'HANOI'); idle(m); ok(rows(m)[1].startsWith('program hanoi;'), 'HANOI', rows(m)[1]);
  // save the machine code, and run it from BASIC without Blaise
  key(m, F(2)); const addr = W(m, S('entry')), len = W(m, S('codelen')); tape.eject(); tape.record(); key(m, F(4)); push(m, 'M'); until(m, () => /any key/i.test(rows(m).join('')), 900, 'SAVE asks'); type(m, ' '); frames(m, 100); until(m, up, 9000, 'saved'); frames(m, 10); tape.stop(); ok(/machine code is saved/.test(say(m)), 'M', say(m)); const mine = tape.toATB();
  const b = new Tape(); b.loadATB(fs.readFileSync(path.join(ROOT, 'tapes', 'blaise.atb'))); const q = new Aurora(rom, { tape: b }); frames(q, 200); b.play(); type(q, 'HIMEM &5000\nLOAD "RUNTIME" CODE\n'); frames(q, 60); until(q, () => !b.motor, 12000, 'RUNTIME'); frames(q, 20); b.eject(); b.loadATB(mine); b.play(); type(q, 'LOAD "HANOI.BIN" CODE\n'); frames(q, 60); until(q, () => !b.motor, 6000, 'HANOI.BIN'); frames(q, 20);
  ok(Buffer.from(q.ram.slice(addr, addr + len)).equals(Buffer.from(m.ram.slice(addr, addr + len))), 'the code came back'); type(q, `CALL &${addr.toString(16).toUpperCase()}\n`); until(q, () => rows(q).join('').includes('as few as it can be'), 1500, 'HANOI on its own'); frames(q, 60); type(q, 'PRINT 6*7\n'); frames(q, 20); ok(rows(q).join('').includes('42') && rows(q).join('').includes('Moves: 63'), 'and BASIC is still there', rows(q));
}
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
