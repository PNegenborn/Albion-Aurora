// Tests for Forge: every Z80 instruction and a lot of sums, next to the
// assembler that built the ROM; all its error messages; the editor under a
// robot that types at random, next to a simple editor in JavaScript; and
// saving, loading and running through BASIC, from tape.
// Usage: node tools/test-forge.js [--picture folder] [--part asm|errors|edit1..4|monitor|page|steps|use|tape]
// (the parts can run side by side)
'use strict';
const fs = require('fs');
const path = require('path');
const Aurora = require('../emu/js/aurora.js');
const Iris = require('../emu/js/iris.js');
const Tape = require('../emu/js/tape.js');
const Z80 = require('../emu/js/z80.js');
const { assemble } = require('./asm.js');
const { png } = require('./spaceattack.js');
const { pack, build, DIR } = require('./forge.js');

const ROOT = path.join(__dirname, '..');
const { program, symbols } = build(), S = (n) => { if (!symbols.has(n)) throw new Error('no symbol ' + n); return symbols.get(n); };
let pass = 0, fail = 0;
const ok = (c, name, got) => { if (c) pass++; else if (++fail < 25) console.log('FAIL ' + name + (got !== undefined ? ': got ' + JSON.stringify(got) : '')); };
const partAt = process.argv.indexOf('--part'), part = (n) => partAt < 0 || process.argv[partAt + 1] === n;
const picAt = process.argv.indexOf('--picture');
const picture = (m, name) => { if (picAt > 0) { if (/^(editor|good|files|help|find|mistake|mon.*)$/.test(name)) m.runFrame(); png(path.join(process.argv[picAt + 1], 'fo-' + name + '.png'), Iris.WIDTH * 2, Iris.HEIGHT * 2, (x, y) => { const p = m.iris.frame[(y >> 1) * Iris.WIDTH + (x >> 1)]; return [p & 255, (p >> 8) & 255, (p >> 16) & 255]; }); } };

// Only the Z80 and some memory: assemble this text.
function forge(text) {
  const mem = new Uint8Array(65536); mem.set(program, 0x5000); const t = typeof text === 'string' ? pack(text) : text; mem.set(t, 0x8c00);
  const w = (n) => mem[S(n)] | mem[S(n) + 1] << 8, end = 0x8c00 + t.length - 1;
  mem[S('tend')] = end & 255; mem[S('tend') + 1] = end >> 8;
  const cpu = new Z80({ read: (a) => mem[a], write: (a, v) => { mem[a] = v; }, input: () => 0xff, output: () => {}, intVector: () => 0xff });
  cpu.sp = 0x4400; mem[0x4400] = 0; mem[0x4401] = 0x46; cpu.pc = S('assemble'); let T = 0;
  while (cpu.pc !== 0x4600) { T += cpu.step(); if (T > 4e9) throw new Error('it hangs'); }
  const wrong = !!(cpu.f & 1); let msg = ''; if (wrong) for (let a = w('msgp'); mem[a]; a++) msg += String.fromCharCode(mem[a]);
  return { mem, wrong, msg, line: w('aln') + 1, lo: w('lo'), hi: w('hi'), entry: w('entry'), T, w, stack: cpu.sp };
}
function same(name, text) {
  let a; try { a = assemble(text, { fill: 0 }); } catch (e) { ok(false, name + ': the other assembler', e.message.slice(0, 300)); return; }
  const f = forge(text); if (f.wrong) { ok(false, name, [f.msg, text.split('\n')[f.line - 1]]); return f; }
  let lo = 65535, hi = 0; for (let i = 0; i < 65536; i++) if (a.written[i]) { lo = Math.min(lo, i); hi = Math.max(hi, i); }
  ok(f.lo === lo && f.hi === hi, name + ': the place', [f.lo, f.hi, lo, hi]);
  let bad = -1; for (let i = lo; i <= hi && bad < 0; i++) if (a.written[i] && a.image[i] !== f.mem[i]) bad = i;
  ok(bad < 0, name + ': every byte', bad < 0 ? 0 : [bad.toString(16), f.mem[bad], a.image[bad]]);
  return f;
}

// ---- 1. the assembler ----
const r = ['b', 'c', 'd', 'e', 'h', 'l', 'a'], X = ['ix', 'iy'], hx = ['ixh', 'ixl', 'iyh', 'iyl'], cc = ['nz', 'z', 'nc', 'c', 'po', 'pe', 'p', 'm'];
function everything() {
  const o = [], n = '18', nn = '&1234', d = (x) => [`(${x})`, `(${x}+5)`, `(${x}-128)`, `(${x} + 127)`];
  const all = [...r, '(hl)', ...d('ix'), ...d('iy')];
  for (const a of r) for (const b of all) o.push(`ld ${a},${b}`);
  for (const b of r) for (const a of all.slice(7)) o.push(`ld ${a},${b}`);
  for (const a of [...all, ...hx]) o.push(`ld ${a},${n}`, `inc ${a}`, `dec ${a}`);
  for (const h of hx) { for (const a of ['b', 'c', 'd', 'e', 'a']) o.push(`ld ${a},${h}`, `ld ${h},${a}`); for (const g of hx) if (g[1] === h[1]) o.push(`ld ${h},${g}`); }
  o.push('ld a,(bc)', 'ld a,(de)', `ld a,(${nn})`, 'ld (bc),a', 'ld (de),a', `ld (${nn}),a`, 'ld a,i', 'ld a,r', 'ld i,a', 'ld r,a', 'ld sp,hl', 'ld sp,ix', 'ld sp,iy');
  for (const p of ['bc', 'de', 'hl', 'sp', ...X]) o.push(`ld ${p},${nn}`, `ld ${p},(${nn})`, `ld (${nn}),${p}`, `inc ${p}`, `dec ${p}`);
  for (const p of ['bc', 'de', 'hl', 'af', ...X]) o.push(`push ${p}`, `pop ${p}`);
  for (const m of ['add', 'adc', 'sbc']) for (const a of [...all, ...hx, n]) o.push(`${m} a,${a}`);
  for (const m of ['sub', 'and', 'xor', 'or', 'cp']) for (const a of [...all, ...hx, n]) o.push(`${m} ${a}`);
  for (const p of ['bc', 'de', 'hl', 'sp']) o.push(`add hl,${p}`, `adc hl,${p}`, `sbc hl,${p}`);
  for (const x of X) for (const p of ['bc', 'de', x, 'sp']) o.push(`add ${x},${p}`);
  for (const m of ['rlc', 'rrc', 'rl', 'rr', 'sla', 'sra', 'sll', 'sl1', 'srl']) for (const a of all) o.push(`${m} ${a}`);
  for (const m of ['bit', 'set', 'res']) for (let b = 0; b < 8; b++) for (const a of [...r, '(hl)', '(ix+3)', '(iy-3)']) o.push(`${m} ${b},${a}`);
  o.push("ex af,af'", 'ex de,hl', 'ex (sp),hl', 'ex (sp),ix', 'ex (sp),iy', 'jp (hl)', 'jp (ix)', 'jp (iy)', `jp ${nn}`, `call ${nn}`, 'ret', 'im 0', 'im 1', 'im 2', `in a,(${n})`, `out (${n}),a`, 'in f,(c)', 'in (c)', 'out (c),0', 'jr $', 'jr $+129', 'jr $-126', 'djnz $', 'djnz $+2');
  for (const c of cc) o.push(`jp ${c},${nn}`, `call ${c},${nn}`, `ret ${c}`); for (const c of cc.slice(0, 4)) o.push(`jr ${c},$+7`);
  for (const a of r) o.push(`in ${a},(c)`, `out (c),${a}`); for (let i = 0; i < 64; i += 8) o.push(`rst ${i}`);
  for (const s of 'nop halt di ei exx daa cpl ccf scf rlca rrca rla rra neg retn reti rrd rld ldi cpi ini outi ldd cpd ind outd ldir cpir inir otir lddr cpdr indr otdr'.split(' ')) o.push(s);
  return o;
}
if (part('asm')) {
  const list = everything(), f = same('every instruction', '        org &E000\n' + list.map((l) => '        ' + l).join('\n'));
  console.log(`${list.length} instructions, ${((f ? f.T : 0) / 3.5e6).toFixed(1)} s on the Aurora`);
  same('in capitals', '        ORG &E000\n' + list.map((l, i) => (i % 5 ? '     ' : 'A' + i + ':  ') + l.toUpperCase().replace(',', ' , ') + (i % 5 ? '' : ' ; "a;')).join('\n'));
  same('sums', `        org &C000
size    equ 5
v       = size*2+1
        db 1+2*3,(1+2)*3,10-3-2,100/7,100%7,&F0|&0F,&FF^&55,&3C&&F0
        db 1<<3+1,256>>2,-1,-128,~5&255,'a','A'+1,';',',','''
        db "a string; with, all (sorts) of 'things'"
        db 13,0,"",'"',%1010,$20,0x1F,0FFh,10h,+4,--4
        dw &1234,-1,65535,$,$+2,later,later-$,(later-start)/2,size,v
        dw &FFFF>>4,300*200,65535/256,65535%1000,((((1+2))))
start:  ld hl,later
.loop:  dec hl
        jr nz,.loop
        ld a,(size+1)*2
        ld a,(size+1)
        ld a,((size+1)*2)
        ld (later+1),a
        jr .end
        ds 3
.end:   ds size,&AA
second: ld b,start.end-start
.loop:  djnz .loop
        call later
        call z,start.loop
        align 16
later:  db 1
        ds 0
        align 16
        align 1
        org &D000
UPPER_and.dot: dw upper_AND.DOT
_x:     dw _X,Later
`.replace(",'''\n", '\n'));
  for (const file of ['borealis.asm', ...fs.readdirSync(DIR).filter((x) => x.endsWith('.txt')).map((x) => 'forge/' + x)]) {
    const text = fs.readFileSync(path.join(ROOT, 'tapes', file), 'utf8').replace(/\r/g, '').split('\n').map((l) => l.slice(0, 79)).join('\n'); same(file, '        org &E000\n' + text);
  }
  // a long program with a lot of labels
  let seed = 7; const rnd = (n) => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % n; const big = ['        org &E000'];
  for (let i = 0; i < 500; i++) { big.push(`lab${i}: ` + list[rnd(list.length)]); if (i % 3 === 0) big.push(`        ld hl,lab${rnd(500)}`); if (i % 5 === 0) big.push(`.l:     djnz .l         ; round ${i}`); }
  const b = same('500 labels', big.join('\n')); console.log(`${big.length} lines, ${big.join('\n').length} characters: ${(b.T / 3.5e6).toFixed(1)} s on the Aurora`);
  ok(forge('        org &E100\n        nop\n        org &E000\nstart:  nop').entry === 0xe000 && forge('        org &E100\n        nop\n        org &E000\n        nop').entry === 0xe100 && forge('        ret').entry === 0xe000, 'where it starts');
  { const f = forge('here    nop\n.loop   djnz .loop\nsize = 5\n ld a,size\n  jr here'); ok(!f.wrong && [0, 0x10, 0xfe, 0x3e, 5, 0x18, 0xf9].every((b, i) => f.mem[0xe000 + i] === b), 'labels without a colon', f.msg); }
  ok(forge('; nothing\n\n').hi === 0, 'no code');
}

// ---- 2. mistakes ----
if (part('errors')) {
  const bad = (line, msg, before = '        nop\n') => { const f = forge(before + line + '\n        nop'); ok(f.wrong && f.msg.includes(msg) && f.line === before.split('\n').length && f.stack === 0x4402, line, [f.wrong, f.msg, f.line, f.stack]); };
  const I = '        ';
  for (const l of ['ld', 'ld a', 'ld b,(bc)', 'ld (hl),(hl)', 'ld h,ixl', 'ld ixh,l', 'ld ixh,iyl', 'ld ixl,(hl)', 'ld (ix+1),ixh', 'ld hl,de', 'ld sp,bc', 'ld bc,sp', 'ld i,b', 'ld (bc),b', 'ld a,(sp)', 'ld a,nz', 'push sp', 'push a', 'pop 5', 'add hl,ix', 'add ix,hl', 'adc ix,bc', 'sub hl,de', 'add b,c', 'and nz', 'inc af', 'inc', 'rl ixh', 'rl 5', 'bit 8,a', 'bit a,b', 'bit 1', 'jp a', 'jp (ix+1)', 'jp (de)', 'jr po,$', 'jr a,$', 'djnz nz,$', 'call (hl)', 'ret 5', 'ret a', 'rst 5', 'rst 64', 'im 3', 'in b,(5)', 'in a,(bc)', 'in ixh,(c)', 'out (5),b', 'out (c),1', 'out (c),(hl)', 'ex hl,de', 'ex af,af', 'ex (sp),bc', 'ex de,ix', 'nop 5', 'ldir a', 'ret nz,5', 'align 0']) bad(I + l, 'go together');
  for (const l of ['ldd2 a,b', 'move a,b', 'call.x 5', 'ld.a 5', 'nob']) bad(I + l, 'no such instruction');
  for (const l of ['ld a,5 6', 'ld a,', 'ld a,&', 'ld a,%2', 'ld a,5+', 'ld a,5 $', 'db 5,', '5 nop', 'ld a,b,c', 'db "a" "b"', "ld a,'ab'", 'ld a,1<2', 'org', 'ds 5 5', 'ld a,!5', 'nop: 5']) { const f = forge(I + l); ok(f.wrong && /understand|go together/.test(f.msg), l, f.msg); }
  bad(I + 'ld a,(5', ') is missing'); bad(I + 'ld a,(ix+5', ') is missing'); bad(I + 'ld a,((5)', ') is missing'); bad(I + 'ld a,((((((((((1))))))))))', 'brackets');
  bad(I + 'ld a,256', 'fit in a byte'); bad(I + 'ld a,-129', 'fit in a byte'); bad(I + 'db 1000', 'fit in a byte'); bad(I + 'ld a,nolabel', 'no such label'); bad(I + 'ld a,(ix+128)', 'Too far from IX'); bad(I + 'ld a,(ix-129)', 'Too far from IX'); bad(I + 'jr $+130', 'relative'); bad(I + 'djnz $-127', 'relative');
  bad(I + 'db "abc', 'quote'); bad(I + 'ld hl,70000', 'too big'); bad(I + 'ld hl,&12345', 'too big'); bad(I + 'ld a,5/0', 'Divided'); bad(I + 'ds later', 'known'); bad('x equ later', 'known'); bad(I + 'org later', 'known'); bad(I + 'equ 5', 'needs a name'); bad('a_name_of_16_chrs: nop', '15 characters'); bad('one: nop', 'already', 'one: nop\n'); bad('ONE = 5', 'already', 'one: nop\n');
  bad(I + 'nop', 'that is the text', I + 'org &8c00\n'); bad(I + 'nop', 'that is the text', I + 'org &5000\n');
  let many = ''; for (let i = 0; i < 2600; i++) many += `x${i}=1\n`; { const f = forge(many); ok(f.w('symend') < 0xff20 && (!f.wrong || /Too many/.test(f.msg)), 'too many labels', [f.msg, f.w('symend')]); }
}

// ---- the whole machine ----
const rom = new Uint8Array(fs.readFileSync(path.join(ROOT, 'rom', 'aurora.rom')));
const sound = new Float32Array(441), frames = (m, n) => { for (let i = 0; i < n; i++) { m.runFrame(); m.ay.render(sound, 441, 22050); } };
const rows = (m) => Array.from({ length: 24 }, (_, y) => Array.from({ length: 40 }, (_, x) => String.fromCharCode(m.iris.vram[0x3800 + (y * 40 + x) * 2] & 127)).join(''));
const inks = (m, y) => Array.from({ length: 40 }, (_, x) => m.iris.vram[0x3801 + (y * 40 + x) * 2]);
const text = (m) => rows(m).map((x) => x.trimEnd()).filter(Boolean).join('|');
const word = (m, n) => m.ram[S(n)] | m.ram[S(n) + 1] << 8, byte = (m, n) => m.ram[S(n)];
const push = (m, c) => { while (((m.ram[0x4013] + 1) & 15) === m.ram[0x4014]) m.runFrame(); m.ram[0x4003 + m.ram[0x4013]] = c; m.ram[0x4013] = (m.ram[0x4013] + 1) & 15; };
const type = (m, t) => { for (const c of t) push(m, c === '\n' ? 13 : c.charCodeAt(0)); };
// a key, and wait until Forge waits for the next one
function idle(m) { let f = 0; do { m.runFrame(); if (++f > 3000) throw new Error('Forge does not come back: ' + text(m)); } while (m.ram[0x4013] !== m.ram[0x4014] || !(m.cpu.halted || (m.cpu.pc >= S('getkey') && m.cpu.pc < S('edcell')) || m.cpu.pc < 0x4000)); }
const hold = { shift: 'ShiftLeft', ctrl: 'ControlLeft' };
function key(m, c, mod) { if (mod) { m.keyboard.press(hold[mod]); frames(m, 3); } push(m, typeof c === 'string' ? c.charCodeAt(0) : c); idle(m); if (mod) { m.keyboard.release(hold[mod]); frames(m, 3); } }
const word2 = (m, s) => { for (const c of s) key(m, c); };
const LEFT = 0x1c, RIGHT = 0x1d, UP = 0x1e, DOWN = 0x1f, F = (n) => 0x80 + n, CTRL = (c) => c.charCodeAt(0) - 64;
function start(source) {
  const m = new Aurora(rom); frames(m, 200); type(m, 'HIMEM &5000\nMODE 0\n'); frames(m, 30);
  m.ram.set(program, 0x5000); m.ram.set(pack(source), 0x8c00); type(m, 'CALL &5000\n'); frames(m, 30); idle(m); return m;
}
// the text in memory, unpacked, with the line that is being typed in its place
function lines(m, live = true) {
  const out = []; let a = 0x8c00, l = ''; for (; m.ram[a]; a++) { const c = m.ram[a]; if (c === 13) { out.push(l); l = ''; } else if (c === 9) do l += ' '; while (l.length & 7); else l += String.fromCharCode(c); }
  if (l) out.push('NO END ' + l); if (a !== word(m, 'tend')) out.push('WRONG END'); if (live) { let b = ''; for (let i = S('LBUF'); m.ram[i]; i++) b += String.fromCharCode(m.ram[i]); out[word(m, 'curln')] = b; } return out;
}

// ---- 3. the editor under a robot, next to this simple one ----
class Model {
  constructor(l) { this.l = l.slice(); this.was = l.slice(); this.x = this.y = this.want = 0; this.clip = []; this.last = 0; this.find = ''; }
  leave() { const t = this.l[this.y].trimEnd(); this.l[this.y] = t; this.was[this.y] = t; this.x = Math.min(this.x, t.length); }
  to(y) { this.leave(); this.y = Math.max(0, Math.min(this.l.length - 1, y)); this.x = Math.min(this.want, this.l[this.y].length); }
  put(c) { const t = this.l[this.y]; if (t.length >= 79) return false; this.l[this.y] = t.slice(0, this.x) + c + t.slice(this.x); this.x++; return true; }
  back() { const t = this.l[this.y]; this.l[this.y] = t.slice(0, this.x - 1) + t.slice(this.x); this.x--; }
  key(c, mod) {
    const last = this.last; this.last = c; const t = this.l[this.y];
    if ((c === UP || c === DOWN) && last !== UP && last !== DOWN) this.want = this.x;
    if (c >= 32 && c < 127) { this.put(String.fromCharCode(c)); return; }
    switch (c) {
      case LEFT: if (mod === 'shift') this.x = 0; else if (this.x) this.x--; else if (this.y) { this.want = 255; this.to(this.y - 1); } break;
      case RIGHT: if (mod === 'shift') this.x = t.length; else if (this.x < t.length) this.x++; else { this.want = 0; if (this.y < this.l.length - 1) this.to(this.y + 1); else this.leave(); } break;
      case UP: if (mod || this.y) this.to(mod === 'ctrl' ? 0 : this.y - (mod ? 21 : 1)); else this.leave(); break;
      case DOWN: if (!mod && this.y === this.l.length - 1) this.leave(); else this.to(mod === 'ctrl' ? 1e6 : this.y + (mod ? 21 : 1)); break;
      case 9: do { if (!this.put(' ')) break; } while (this.x & 7); break;
      case 8:
        if (this.x) { if (/^ *$/.test(t.slice(0, this.x))) do this.back(); while (this.x & 7); else this.back(); } else if (this.y) {
          this.leave(); const a = this.l[this.y - 1], b = this.l[this.y]; if (a.length + b.length >= 80) break;
          this.l.splice(this.y, 1); this.was.splice(this.y, 1); this.y--; this.l[this.y] = a + b; this.x = a.length; this.leave();
        } break;
      case 13: {
        const lead = /^ */.exec(t)[0].length; let n = 0; if (this.x) { n = lead === t.length ? this.x : lead; if (!n && t[0] !== ';') n = 8; if (this.x < t.length && this.x < n) n = 0; }
        let tail = t.slice(this.x); if (n) tail = tail.trimStart(); this.l[this.y] = t.slice(0, this.x); this.leave(); this.y++; this.l.splice(this.y, 0, ' '.repeat(n) + tail); this.was.splice(this.y, 0, ''); this.x = n; break; }
      case CTRL('Z'): this.l[this.y] = this.was[this.y]; this.x = Math.min(this.x, this.l[this.y].length); this.want = Math.max(0, this.want); break;
      case CTRL('C'): this.leave(); if (last !== c) this.clip = []; this.clip.push(this.l[this.y]); this.want = this.x; if (this.y < this.l.length - 1) this.to(this.y + 1); break;
      case CTRL('X'): this.leave(); if (last !== c) this.clip = []; this.clip.push(this.l[this.y]); this.want = 0; if (this.l.length === 1) { this.l = ['']; this.was = ['']; } else { this.l.splice(this.y, 1); this.was.splice(this.y, 1); this.y = Math.min(this.y, this.l.length - 1); } this.x = 0; break;
      case CTRL('V'): this.leave(); if (this.clip.length) { this.l.splice(this.y, 0, ...this.clip); this.was.splice(this.y, 0, ...this.clip); this.x = 0; this.want = 0; } break;
      case F(5): this.leave(); if (this.find) for (let i = 1; i <= this.l.length; i++) { const y = (this.y + i) % this.l.length, at = this.l[y].toUpperCase().indexOf(this.find); if (at >= 0) { this.want = at; this.to(y); break; } } break;
    }
  }
}
const demo = (n) => fs.readFileSync(path.join(DIR, n + '.txt'), 'utf8').replace(/\r/g, '').trimEnd();
for (let robot = 1; robot <= 4; robot++) if (part('edit' + robot)) {
  let seed = robot * 7919; const rnd = (n) => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) >> 8) % n;
  const src = robot === 1 ? '' : robot === 2 ? demo('colours') : demo('ball'), m = start(src || '\n'), M = new Model(lines(m)); const N = 1300, log = [];
  const pool = [[LEFT, 6], [RIGHT, 8], [UP, 6], [DOWN, 10], [13, 5], [8, 9], [9, 4], [CTRL('Z'), 1], [CTRL('C'), 2], [CTRL('X'), robot === 1 ? 1 : 3], [CTRL('V'), 2], [F(5), 1]].flatMap(([k, n]) => Array(n).fill(k)); let bad = 0;
  key(m, CTRL('F')); word2(m, 'ld a'); key(m, 13); M.find = 'LD A'; M.last = CTRL('F'); { const y = M.l.findIndex((x, i) => i > 0 && x.toUpperCase().includes('LD A')); if (y >= 0) { M.want = M.l[y].toUpperCase().indexOf('LD A'); M.to(y); } }
  for (let i = 0; i < N && !bad; i++) {
    let c, mod; if (rnd(10) < 5) c = 32 + (rnd(4) ? 65 + rnd(26) : rnd(95)); else c = pool[rnd(pool.length)]; if (c >= 28 && c < 32 && !rnd(5)) mod = c >= UP && rnd(2) ? 'ctrl' : 'shift';
    const many = c >= 32 && c < 127 && !rnd(12) ? 60 : 1; if ([CTRL('V')].includes(c) && M.l.length > 300) continue;
    for (let j = 0; j < many; j++) { log.push(c + (mod || '')); key(m, c, mod); M.key(c, mod); }
    const l = lines(m), at = [word(m, 'curln'), byte(m, 'curx')], left = byte(m, 'left'), r = rows(m), cy = byte(m, 'cury');
    const wrong = l.join('\n') !== M.l.join('\n') ? 'text' : at.join() !== [M.y, M.x].join() ? 'cursor' : '';
    if (wrong) { bad = 1; const d = l.findIndex((x, k) => x !== M.l[k]); ok(false, `robot ${robot}, key ${i}: ${wrong}`, [log.slice(-6), at, [M.y, M.x], d, l[d], M.l[d]]); break; }
    for (let y = 0; y < 22; y++) { const want = (M.l[M.y - cy + y] || '').slice(left, left + 40).padEnd(40); if (r[y + 1] !== want) { bad = 1; ok(false, `robot ${robot}, key ${i}: the screen`, [log.slice(-6), y, r[y + 1], want]); picture(m, 'bad' + robot); break; } }
    if (M.x < left || M.x > left + 39) { bad = 1; ok(false, 'the cursor is on the screen'); }
    if (m.cpu.sp < 0x8b00) { bad = 1; ok(false, 'the stack', m.cpu.sp); }
  }
  ok(!bad, 'robot ' + robot); key(m, UP); key(m, DOWN); key(m, DOWN); ok(rows(m)[0].startsWith(' FORGE  COLOURS* '), 'the bar', rows(m)[0]); console.log(`robot ${robot}: ${log.length} keys, ${M.l.length} lines`);
}

// ---- 3b. the monitor: back to text and to bytes again, and one step next to the real Z80 ----
const OPS = (() => {
  const o = [], D = [0x05, 0xfb], tail = [0x34, 0x92];
  for (let i = 0; i < 256; i++) if (![0xcb, 0xdd, 0xed, 0xfd].includes(i)) o.push([i, ...tail]);
  for (let i = 0; i < 256; i++) { o.push([0xcb, i, 0, 0]); o.push([0xed, i, ...tail]); for (const p of [0xdd, 0xfd]) for (const d of D) { o.push([p, 0xcb, d, i]); if (![0xcb, 0xdd, 0xed, 0xfd].includes(i)) o.push([p, i, d, 0x92]); } }
  return o;
})();
function bare(io) {
  const mem = new Uint8Array(65536); mem.set(program, 0x5000);
  const cpu = new Z80({ read: (a) => mem[a], write: (a, v) => { mem[a] = v; }, input: io.input, output: io.output, intVector: () => 0xff });
  const w = (a) => mem[a] | mem[a + 1] << 8, sw = (a, v) => { mem[a] = v & 255; mem[a + 1] = v >> 8 & 255; };
  const call = (n, hl = 0) => { cpu.sp = 0x4400; sw(0x4400, 0x4600); cpu.pc = S(n); cpu.hl = hl; let t = 0; while (cpu.pc !== 0x4600) { cpu.step(); if (++t > 200000) throw new Error(n + ' hangs'); } };
  return { mem, cpu, w, sw, call };
}
const hexes = (l) => l.map((x) => x.toString(16).padStart(2, '0')).join(' ');
if (part('monitor')) {
  const { mem, cpu, w, sw, call } = bare({ input: () => 0xff, output: () => {} }), at = 0x9000; let texts = 0, dbs = 0;
  for (const op of OPS) {
    mem.set([...op, 0, 0, 0, 0], at); call('dis', at); const len = cpu.hl - at; let t = ''; for (let i = S('TBUF'); mem[i]; i++) t += String.fromCharCode(mem[i]);
    call('ilen', at); ok(cpu.a === len && cpu.hl === at, 'how long is ' + hexes(op), [cpu.a, len, t]);
    ok(t.length <= 25, 'it fits', t); if (t.startsWith('db')) dbs++; else texts++;
    const idlePrefix = (op[0] | 0x20) === 0xfd && !/i[xy]/.test(t) && !t.startsWith('db');   // it does nothing there; the bytes on the screen show it
    let bytes; try { const a = assemble(`        org &${idlePrefix ? '9001' : '9000'}\n        ${t}\n`, { fill: 0 }); bytes = [...a.image.slice(idlePrefix ? at + 1 : at, at + len)]; } catch (e) { bytes = e.message.split('\n')[0]; }
    // some bytes have two spellings: those must do the same, so only documented ones have to be equal
    const twin = op[0] === 0xed && [0x63, 0x6b].includes(op[1]) || op[0] === 0xed && op[1] >= 0x40 && op[1] < 0x80 && [4, 5, 6, 7].includes(op[1] & 7) || (op[0] | 0x20) === 0xfd && op[1] === 0xcb && (op[3] & 7) !== 6;
    if (!twin) ok(String(bytes) === String(op.slice(idlePrefix ? 1 : 0, len)), hexes(op), [t, bytes]);
  }
  console.log(`${texts} instructions back to text, ${dbs} as bytes`);
  // no doubles: what the assembler knows, the monitor must not call bytes
  const known = everything().filter ? everything() : everything().split('\n'); let odd = [];
  for (const l of known) { const src = l.replace(/^\s*\w+:/, '').trim(); if (!src || /[^\x20-\x7e]/.test(src)) continue; let a; try { a = assemble('        org &9000\n        ' + src + '\n', { fill: 0 }); } catch (e) { continue; } mem.set(a.image.slice(at, at + 4), at); call('dis', at); let t = ''; for (let i = S('TBUF'); mem[i]; i++) t += String.fromCharCode(mem[i]); if (t.startsWith('db')) odd.push(src); }
  ok(!odd.length, 'every known instruction has a name', odd.slice(0, 8));
}
if (part('page')) {
  const src = `start:  ld b,3
        ld hl,&D000
loop:   ld (hl),b
        inc hl
        call twice
        djnz loop
.done   xor a
        ret
twice:  inc a
        inc a
        ret`;
  const show = (m, n) => { console.log('--- ' + n); console.log(rows(m).map((x) => x.trimEnd()).join('\n')); picture(m, n); };
  const u = (m, n) => word(m, n), say = (m) => rows(m)[23].trim();
  let m = start(src); key(m, 4); show(m, 'mon1');
  ok(u(m, 'UPC') === 0xe000 && rows(m)[6].includes('ld b,'), 'it starts at the beginning', rows(m)[6]);
  key(m, ' '); ok(u(m, 'UBC') >> 8 === 3 && u(m, 'UPC') === 0xe002, 'one step', [u(m, 'UBC'), u(m, 'UPC')]);
  key(m, ' '); key(m, ' '); key(m, ' '); key(m, 'n'); ok(u(m, 'UPC') === 0xe00a && u(m, 'UAF') >> 8 === 2, 'over a whole call', [u(m, 'UPC').toString(16), u(m, 'UAF') >> 8]); show(m, 'mon2');
  key(m, 'n'); ok(u(m, 'UPC') === 0xe00c && u(m, 'UAF') >> 8 === 6 && m.ram[0xd002] === 1, 'over a whole loop', [u(m, 'UPC').toString(16), u(m, 'UAF') >> 8]);
  key(m, ' '); key(m, ' '); ok(/last RET/.test(say(m)), 'the end', say(m)); key(m, ' '); ok(/last RET/.test(say(m)), 'not past the end', say(m));
  // registers, memory, bytes, breakpoint
  key(m, 'r'); word2(m, 'de=&1234+1'); key(m, 13); ok(u(m, 'UDE') === 0x1235, 'a register', u(m, 'UDE'));
  key(m, 'r'); word2(m, 'zz=1'); key(m, 13); ok(/Like this/.test(say(m)), 'no such register', say(m));
  key(m, 'r'); word2(m, 'pc=start'); key(m, 13); ok(u(m, 'UPC') === 0xe000 && u(m, 'USP') === S('USTACK') - 2, 'pc = a label', u(m, 'UPC'));
  key(m, 'm'); word2(m, '&d000'); key(m, 13); ok(u(m, 'maddr') === 0xd000, 'memory');
  key(m, 'e'); word2(m, '1,2,"Hi",&ff'); key(m, 13); ok([1, 2, 72, 105, 255].every((x, i) => m.ram[0xd000 + i] === x), 'bytes', [...m.ram.slice(0xd000, 0xd005)]);
  key(m, 'e'); word2(m, 'nonsense+'); key(m, 13); ok(say(m).length > 5 && m.cpu.sp > 0x8b00, 'a mistake in the bytes', say(m)); show(m, 'mon3');
  key(m, 'm'); word2(m, 'nowhere'); key(m, 13); ok(u(m, 'maddr') === 0xd000, 'no such label', say(m)); console.log(say(m));
  key(m, DOWN); ok(u(m, 'maddr') === 0xd008, 'down'); key(m, UP, 'shift'); ok(u(m, 'maddr') === 0xcfe0, 'a page up', u(m, 'maddr').toString(16));
  key(m, 'b'); word2(m, 'twice'); key(m, 13); ok(u(m, 'bp') === 0xe00e, 'a breakpoint', u(m, 'bp').toString(16));
  key(m, 't'); for (let i = 0; i < 400 && u(m, 'UPC') !== 0xe00e; i++) m.runFrame(); idle(m); ok(u(m, 'UPC') === 0xe00e && /wanted to stop/.test(say(m)), 'slowly to the breakpoint', [u(m, 'UPC').toString(16), say(m)]); show(m, 'mon4');
  // full speed, through BASIC: to the breakpoint, on from there, and to the end
  const go = () => { push(m, 'g'.charCodeAt(0)); frames(m, 60); type(m, 'CALL &5006\n'); frames(m, 60); const r = rows(m).join('\n'); m.keyboard.press('Space'); frames(m, 8); m.keyboard.release('Space'); frames(m, 20); type(m, 'POKE &8601,1:CALL &5003\n'); frames(m, 60); idle(m); return r; };
  go(); ok(u(m, 'UPC') === 0xe00e && /wanted to stop/.test(say(m)) && u(m, 'UBC') >> 8 === 2 && m.ram[0xe00e] === 0x3c, 'G: the next time round', [u(m, 'UPC').toString(16), say(m), u(m, 'UBC') >> 8, m.ram[0xe00e]]);
  go(); ok(u(m, 'UBC') >> 8 === 1, 'and once more', u(m, 'UBC') >> 8); go(); ok(/last RET/.test(say(m)) && u(m, 'UAF') >> 8 === 0, 'G to the end', [say(m), u(m, 'UPC').toString(16)]); show(m, 'mon7');
  key(m, 27); ok(rows(m)[1].includes('ld b,3') || rows(m)[1].includes('start:'), 'back to the text', rows(m)[1]); ok(lines(m).join('\n') === src, 'the text is whole');
  { m = start('start:  ld a,1\n        ret'); m.ram.fill(0x79, 0x8c20, 0x9c00); key(m, 4); ok(/^>E000 START {4}ld a/.test(rows(m)[6]), 'no old text behind a label', rows(m)[6]); }
  // a program that waits for ever can be stopped; ports of the screen are left alone
  m = start('w:      in a,(&11)\n        ld a,5\n        out (&13),a\n        jr w'); key(m, 4); push(m, 't'.charCodeAt(0)); frames(m, 100); idle2(m, 'x'); ok(/Stopped/.test(say(m)), 'a key stops it', say(m)); ok(rows(m)[0].startsWith(' FORGE'), 'the screen is whole');
  // the robot: many keys, and the text and the stack must survive
  m = start(demo('ball')); const before = lines(m).join('\n'); key(m, 4); show(m, 'mon5'); let seed = 5; const rnd = (n) => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) >> 8) % n;
  for (let i = 0; i < 400; i++) { key(m, ' nmbert'[rnd(4) ? 0 : 1 + rnd(1)]); if (!(i % 90)) { key(m, 'b'); word2(m, String(rnd(65536))); key(m, 13); } } ok(m.cpu.sp > 0x8b00 && rows(m)[0].startsWith(' FORGE'), 'still there', m.cpu.sp.toString(16)); show(m, 'mon6'); key(m, 27); ok(lines(m).join('\n') === before, 'the text survives');
}
function idle2(m, c) { push(m, c.charCodeAt(0)); idle(m); }
if (part('steps')) {
  let seed = 4711; const rnd = (n) => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) >> 8) % n;
  const portsA = [], portsB = [], A = bare({ input: (p) => { portsA.push(p & 255); return (p & 255) === 0x60 ? 0xff : (p * 7 + 3) & 255; }, output: (p, v) => portsA.push([p & 255, v]) }), B = bare({ input: (p) => { portsB.push(p & 255); return (p & 255) < 0x30 ? 0xff : (p * 7 + 3) & 255; }, output: (p, v) => portsB.push([p & 255, v]) });
  const PAIRS = [['UIX', 'ix'], ['UIY', 'iy'], ['UBC', 'bc'], ['UDE', 'de'], ['UHL', 'hl'], ['USP', 'sp']]; let n = 0;
  const alt = ['a_', 'f_', 'b_', 'c_', 'd_', 'e_', 'h_', 'l_'];
  for (const op of OPS) {
    if (op[0] === 0x76 || op[0] === 0xed && [0x47, 0x4f, 0x57, 0x5f].includes(op[1])) continue;   // HALT; I and R belong to the machine
    if ((op[0] | 0x20) === 0xfd && op[1] === 0x76) continue;
    for (let k = 0; k < 12; k++) {
      const area = () => 0xa000 + rnd(0x4000), pc = 0x9000 + rnd(0x700);
      for (const X of [A, B]) X.mem.fill(0, 0x9000); for (const [i, x] of alt.entries()) { const v = rnd(256); B.cpu[x] = v; A.mem[S('UALT') + [1, 0, 3, 2, 5, 4, 7, 6][i]] = v; } for (let i = 0xa000; i < 0xe100; i += 1 + rnd(9)) A.mem[i] = B.mem[i] = rnd(256);
      A.mem.set(op, pc); B.mem.set(op, pc);
      const set = { UIX: area(), UIY: area(), UBC: area(), UDE: area(), UHL: area(), USP: area() }; if (rnd(2)) set.UBC = rnd(65536); if (op[0] === 0xed && (op[1] & 0xf4) >= 0xb0) set.UBC = (1 + rnd(8)) << 8 | 1 + rnd(8);
      for (const [u, r2] of PAIRS) { A.sw(S(u), set[u]); B.cpu[r2] = set[u]; }
      const af = rnd(65536); A.sw(S('UAF'), af); B.cpu.a = af >> 8; B.cpu.f = af & 255; A.sw(S('UPC'), pc); B.cpu.pc = pc;
      portsA.length = portsB.length = 0; const io = op[0] === 0xdb || op[0] === 0xd3 || op[0] === 0xed;
      B.cpu.iff1 = B.cpu.iff2 = 0; let g = 0; do B.cpu.step(); while (op[0] === 0xed && (op[1] & 0xf4) === 0xb0 && B.cpu.pc === pc && ++g < 70000);
      try { A.call('step'); } catch (e) { ok(false, 'step ' + hexes(op) + ' hangs', [pc.toString(16), A.cpu.pc.toString(16), A.cpu.sp.toString(16), [...A.mem.slice(S('SBUF'), S('SBUF') + 12)].map((x) => x.toString(16)).join(' ')]); break; } n++; if ((op[0] | 0x20) === 0xfd && A.w(S('UPC')) === pc + 1) A.call('step');
      const alts = alt.map((x, i) => A.mem[S('UALT') + [1, 0, 3, 2, 5, 4, 7, 6][i]] === B.cpu[x]).every(Boolean);
      const got = PAIRS.map(([u]) => A.w(S(u))).concat(A.w(S('UAF')), A.w(S('UPC'))), want = PAIRS.map(([, r2]) => B.cpu[r2]).concat(B.cpu.a << 8 | B.cpu.f, B.cpu.pc);
      if (io) { got[6] &= 0xffd7; want[6] &= 0xffd7; }
      let m = -1; for (let i = 0x9000; i < 0xe200 && m < 0; i++) if (A.mem[i] !== B.mem[i]) m = i;
      const good = String(got) === String(want) && m < 0 && alts; ok(good, 'step ' + hexes(op), [got.map((x) => x.toString(16)).join(), want.map((x) => x.toString(16)).join(), m]); if (!good) break;
      ok(portsA.every((p) => (p.length ? p[0] : p) >= 0x30), 'hands off the screen: ' + hexes(op), portsA);
    }
  }
  console.log(n + ' single steps');
}

// ---- 4. the way a person uses it ----
if (part('use')) {
  let m = start(demo('colours')); picture(m, 'editor'); let r = rows(m);
  ok(/^ FORGE  COLOURS       1: 1  \d{5} free +$/.test(r[0]), 'the bar', r[0]); ok(r[23].startsWith('Strike while'), 'welcome', r[23]); ok(r[1].startsWith('; COLOURS') && inks(m, 1)[3] === S('C_NOTE'), 'the text');
  const lc = r.findIndex((x) => x.startsWith('start:')); ok([0, 8, 27].map((x) => inks(m, lc)[x]).join() === [S('C_LABEL'), S('C_TEXT'), S('C_NOTE')].join(), 'colours', inks(m, lc)); ok(inks(m, 0)[0] === S('C_BAR'), 'the bar glows');
  key(m, F(1)); ok(rows(m)[1].includes('RETURN') && rows(m)[23].startsWith('F1 help'), 'F1', rows(m)[1]); picture(m, 'help'); key(m, 32); ok(rows(m)[1].startsWith('; COLOURS'), 'and back');
  key(m, F(2)); ok(/^Good\. +\d+ bytes, &E000-&E[0-9A-F]{3} \^D: step *$/.test(rows(m)[23]), 'F2', rows(m)[23]); picture(m, 'good');
  key(m, CTRL('G')); word2(m, '14'); key(m, 13); ok(word(m, 'curln') === 13 && / 14: 1/.test(rows(m)[0]), 'CTRL+G', rows(m)[0]); key(m, CTRL('F')); word2(m, 'RAINbow'); picture(m, 'find'); key(m, 13); { const y = word(m, 'curln'); ok(lines(m)[y].includes('hl,rainbow') && byte(m, 'curx') === 14, 'CTRL+F', [y, byte(m, 'curx')]); key(m, F(5)); ok(lines(m)[word(m, 'curln')].startsWith('rainbow:'), 'F5'); key(m, F(5)); ok(word(m, 'curln') === y, 'round and round'); }
  key(m, CTRL('F')); for (let i = 0; i < 9; i++) key(m, 8); word2(m, 'zzz'); key(m, 13); ok(rows(m)[23].startsWith('Not found'), 'not found', rows(m)[23]); key(m, CTRL('G')); m.ram[0x4036] = 1; idle(m); ok(rows(m)[23].startsWith('F1 help'), 'ESC', rows(m)[23]);
  // a mistake
  key(m, UP, 'ctrl'); key(m, 13); key(m, UP); word2(m, '    ld q,5'); key(m, DOWN); key(m, F(2)); ok(rows(m)[23].startsWith('These do not go together') && word(m, 'curln') === 0, 'the cursor goes to the mistake', [rows(m)[23], word(m, 'curln')]); picture(m, 'mistake'); key(m, CTRL('X'));
  // files, without BASIC
  key(m, F(4)); picture(m, 'files'); ok(rows(m)[3].includes('Name: COLOURS'), 'F4', rows(m)[3]); word2(m, 'm'); ok(rows(m)[23].startsWith('Nothing assembled'), 'no code yet', rows(m)[23]); word2(m, 'x'); ok(rows(m)[23].startsWith('Not saved yet'), 'X asks', rows(m)[23]); word2(m, 'n'); ok(lines(m).length > 40, 'N: nothing happens');
  word2(m, 'n'); ok(rows(m)[23].startsWith('Name: COLOURS'), 'N', rows(m)[23]); for (let i = 0; i < 7; i++) key(m, 8); word2(m, 'my"game99x'); key(m, 13); ok(rows(m)[3].includes('Name: mygame99 '), 'eight characters, no quotes', rows(m)[3]); word2(m, 'xy'); ok(lines(m).join() === '' && rows(m)[0].startsWith(' FORGE           '), 'a new text', [lines(m), rows(m)[0]]);
  // type a program, run it
  word2(m, 'ld a,2'); key(m, 13); word2(m, 'ld (&d000),a'); key(m, 13); word2(m, 'loop:'); key(m, 13); word2(m, 'ret'); ok(lines(m).join('|') === 'ld a,2|        ld (&d000),a|        loop:|        ret', 'typing, with the indent', lines(m));
  key(m, F(3)); ok(rows(m)[23].startsWith('Not saved yet! Again'), 'it warns first', rows(m)[23]); const back = () => { for (let i = 0; i < 40; i++) m.runFrame(); }; push(m, F(3)); back(); ok(byte(m, 'req') === 4 && text(m).includes('Ready') || byte(m, 'req') === 4, 'F3 goes to BASIC', [byte(m, 'req'), text(m)]);
  type(m, 'CALL &5006\n'); frames(m, 60); ok(m.ram[0xd000] === 2, 'it ran', m.ram[0xd000]); m.keyboard.press('Space'); frames(m, 8); m.keyboard.release('Space'); frames(m, 20); type(m, 'POKE &8601,1:CALL &5003\n'); frames(m, 40); idle(m); ok(rows(m)[23].startsWith('Back in one piece') && lines(m).length === 4 && word(m, 'curln') === 3, 'and back again', rows(m)[23]);
  // memory full
  m = start('x\n'); const one = '; ' + 'abcdefghij '.repeat(7); { const big = Array(260).fill(one).join('\n'); const p = pack(big); m = start(big); ok(word(m, 'tend') === 0x8c00 + p.length - 1, 'a big text'); }
  key(m, CTRL('C')); for (let i = 0; i < 6; i++) key(m, CTRL('C')); for (let i = 0; i < 20; i++) key(m, CTRL('V')); ok(rows(m)[23].startsWith('The memory for text is full') && word(m, 'tend') < 0xe000, 'full', rows(m)[23]); key(m, 13); key(m, 13); key(m, 13); word2(m, 'abcde'); key(m, DOWN); ok(lines(m).every((l) => !/WRONG|NO END/.test(l)) && word(m, 'tend') < 0xe000, 'and nothing breaks');
  for (let i = 0; i < 9; i++) key(m, CTRL('C')); for (let i = 0; i < 20; i++) key(m, CTRL('C')); ok(word(m, 'clipend') <= 0x8b00, 'the clipboard does not overflow', word(m, 'clipend'));
  // rubbish instead of a text
  m = new Aurora(rom); frames(m, 200); type(m, 'HIMEM &5000\nMODE 0\n'); frames(m, 30); m.ram.set(program, 0x5000); for (let i = 0x8c00; i < 0xe000; i++) m.ram[i] = i * 7 + (i >> 8) & 255; type(m, 'CALL &5000\n'); frames(m, 60); idle(m); ok(lines(m).join() === '', 'rubbish is not a text', lines(m).length);
}

// ---- 5. from tape: load, run every example, save, load, use the code in BASIC ----
if (part('tape')) {
  const until = (m, cond, max, what) => { let f = 0; while (!cond()) { m.runFrame(); if (++f > max) { ok(false, what, text(m)); throw new Error(what); } } return f; };
  const inside = (m) => m.cpu.pc >= 0x5000 && m.cpu.pc < 0x8510 || rows(m)[0].startsWith(' FORGE ') && rows(m)[23].trim() !== '';
  const press = (m, k) => { m.keyboard.press(k); frames(m, 5); m.keyboard.release(k); frames(m, 5); };
  const tape = new Tape(); tape.loadATB(fs.readFileSync(path.join(ROOT, 'tapes', 'forge.atb'))); const m = new Aurora(rom, { tape }); frames(m, 200);
  tape.play(); type(m, 'LOAD ""\n'); frames(m, 20); until(m, () => !tape.motor, 3000, 'the loader loads'); frames(m, 5); type(m, 'RUN\n'); let shot = 0; until(m, () => { if (++shot === 900) picture(m, 'loading'); return rows(m)[0].startsWith(' FORGE '); }, 12000, 'Forge loads'); frames(m, 20);
  ok(Buffer.from(m.ram.slice(0x5000, 0x5000 + program.length)).equals(Buffer.from(program)), 'byte for byte'); ok(lines(m).join('\n') === demo('colours'), 'the first example');
  const run = (name, look) => { m.keyboard.press('F3'); frames(m, 260); ok(m.cpu.pc < 0xe000, name + ' waits until F3 is up'); m.keyboard.release('F3'); until(m, () => m.cpu.pc >= 0xe000 || (m.cpu.pc < 0x4000 && byte(m, 'req') === 4 && false), 1500, name + ' starts'); frames(m, 30); look(); press(m, 'Space'); until(m, () => m.cpu.pc < 0xe000, 100, name + ' stops'); press(m, 'Enter'); until(m, () => rows(m)[0].startsWith(' FORGE '), 600, 'and back in Forge'); frames(m, 30); ok(rows(m)[23].startsWith('Back in one'), name + ': back', rows(m)[23]); ok([8, 9, 10].every((r) => !m.ay.regs[r]), 'silent'); ok(m.iris.regs[16] === 0 && m.iris.regs[1] === 0, 'the colours too', [m.iris.regs[16], m.iris.regs[1]]); };
  const bars = () => { const v = []; for (let y = 0; y < Iris.HEIGHT; y++) v.push(m.iris.frame[y * Iris.WIDTH + 2]); return v; };
  run('COLOURS', () => { let odd = 0, prev = bars(); for (let i = 0; i < 40; i++) { frames(m, 1); const b = bars(); let up = 0; for (let y = 30; y < 200; y++) if (b[y] !== prev[y + 1]) up++; if (up) odd++; prev = b; } ok(odd === 0, 'the bars glide one line a frame', odd); ok(new Set(prev).size > 12, 'many colours', new Set(prev).size); picture(m, 'colours'); });
  const load = (name) => { push(m, F(4)); idle(m); push(m, 76); idle(m); for (let i = 0; i < 8; i++) { push(m, 8); idle(m); } word2(m, name); push(m, 13); frames(m, 60); tape.play(); until(m, () => rows(m)[0].startsWith(' FORGE '), 6000, name + ' loads'); frames(m, 30); ok(rows(m)[23].startsWith('Here it is') && lines(m).join('\n') === demo(name.toLowerCase()), name + ' is there', rows(m)[23]); };
  load('BALL'); let hits = 0; run('BALL', () => { const xs = new Set(), ys = []; let was = 0; for (let i = 0; i < 400; i++) { frames(m, 1); const y = m.iris.vram[0x3f80]; ys.push(y); xs.add(m.iris.vram[0x3f81]); if (y === 151 && was !== 151) hits++; was = y; if (i === 90) picture(m, 'ball'); } ok(xs.size > 80 && Math.max(...ys) === 151 && Math.min(...ys) > 5 && Math.min(...ys) < 90 && hits > 2, 'the ball bounces', [xs.size, Math.max(...ys), Math.min(...ys), hits]); ok(Math.max(...xs) < 240, 'inside the walls', Math.max(...xs)); });
  load('SIREN'); run('SIREN', () => { const p = []; for (let i = 0; i < 300; i++) { frames(m, 1); p.push(m.ay.regs[0] | m.ay.regs[1] << 8); } ok(Math.min(...p) === 130 && Math.max(...p) >= 258 && m.ay.regs[8] === 12, 'the siren goes up and down', [Math.min(...p), Math.max(...p)]); });
  // the monitor, with the real loader in between: G to a breakpoint and back
  key(m, 4); ok(word(m, 'UPC') === 0xe000 && /one step/.test(rows(m)[23]), 'the monitor', rows(m)[23]); key(m, ' '); const stop = word(m, 'UPC'); key(m, 'b'); word2(m, '$'); key(m, 13); ok(word(m, 'bp') === stop, '$ is where we are', word(m, 'bp'));
  key(m, 'r'); word2(m, 'pc=&E000'); key(m, 13); push(m, 71); until(m, () => !rows(m)[0].startsWith(' FORGE '), 600, 'G starts'); frames(m, 60); press(m, 'Space'); until(m, () => rows(m)[0].startsWith(' FORGE '), 900, 'G comes back'); frames(m, 30);
  ok(word(m, 'UPC') === stop && /wanted to stop/.test(rows(m)[23]), 'stopped there', [word(m, 'UPC').toString(16), rows(m)[23]]); key(m, 27); ok(lines(m).join('\n') === demo('siren'), 'and the text again');
  // change it, save the text and the code
  key(m, UP, 'ctrl'); word2(m, '; mine'); key(m, 13); key(m, F(4)); word2(m, 'n'); for (let i = 0; i < 8; i++) key(m, 8); word2(m, 'MINE'); key(m, 13); tape.eject(); tape.record();
  push(m, 83); until(m, () => /any key/i.test(text(m)), 600, 'SAVE asks for the tape'); type(m, ' '); frames(m, 100); until(m, () => rows(m)[0].startsWith(' FORGE '), 9000, 'S saves'); frames(m, 30); ok(rows(m)[23].startsWith('The text is saved') && !rows(m)[0].includes('*') && rows(m)[0].includes('MINE'), 'saved', [rows(m)[23], rows(m)[0]]); const mine = lines(m);
  key(m, F(2)); key(m, F(4)); push(m, 77); until(m, () => /any key/i.test(text(m)), 600, 'M: the code'); type(m, ' '); frames(m, 100); until(m, () => rows(m)[0].startsWith(' FORGE '), 9000, 'M saves'); frames(m, 30); ok(rows(m)[23].startsWith('The machine code is saved'), 'code saved', rows(m)[23]); const code = Buffer.from(m.ram.slice(word(m, 'codelo'), word(m, 'codelo') + word(m, 'codelen')));
  // ESC in the middle of loading, and GOTO 180
  tape.stop(); tape.rewind(); push(m, F(4)); idle(m); push(m, 76); idle(m); push(m, 13); frames(m, 60); press(m, 'Escape'); until(m, () => /Ready\s*\|?/.test(text(m).slice(-12)), 600, 'ESC stops the loading'); type(m, 'GOTO 180\n'); until(m, () => rows(m)[0].startsWith(' FORGE '), 600, 'GOTO 180'); frames(m, 30); ok(rows(m)[23].startsWith('That did not work'), 'it says so', rows(m)[23]); ok(lines(m).join('\n') === mine.join('\n'), 'the text is still there');
  // stop, and use the code from a BASIC program
  key(m, F(4)); push(m, 81); frames(m, 60); ok(text(m).includes('Ready') && !text(m).includes('FORGE'), 'Q: BASIC', text(m));
  tape.rewind(); const b = new Aurora(rom, { tape }); frames(b, 200); type(b, 'HIMEM &DFFF\nLOAD "MINE.BIN" CODE\n'); frames(b, 20); tape.play(); until(b, () => !tape.motor, 9000, 'BASIC loads the code'); frames(b, 20); ok(Buffer.from(b.ram.slice(0xe000, 0xe000 + code.length)).equals(code), 'the same bytes', text(b)); type(b, 'CALL &E000\n'); frames(b, 60); ok(b.ay.regs[8] === 12, 'and CALL runs it');
}
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
