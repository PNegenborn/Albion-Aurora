// Tests for the assembler and the Z80 core.  Run: node tools/test-z80.js
'use strict';
const { assemble } = require('./asm.js');
const Z80 = require('../emu/js/z80.js');

let failed = 0, passed = 0;
function check(name, got, want) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (ok) passed++;
  else { failed++; console.log(`FAIL ${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); }
}
const hex = (a) => a.map(b => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');

// ---------- assembler encodings ----------
function enc(line) {
  const { image, written } = assemble(' org 0\n ' + line + '\n');
  const out = [];
  for (let i = 0; written[i]; i++) out.push(image[i]);
  return hex(out);
}
const encodings = [
  ['nop', '00'], ['ld a,b', '78'], ['ld (hl),a', '77'], ['ld a,(hl)', '7E'],
  ['ld b,&12', '06 12'], ['ld (hl),$34', '36 34'], ['ld bc,&1234', '01 34 12'],
  ['ld hl,(&4000)', '2A 00 40'], ['ld (&4000),hl', '22 00 40'], ['ld de,(&4000)', 'ED 5B 00 40'],
  ['ld (&4000),sp', 'ED 73 00 40'], ['ld a,(&4000)', '3A 00 40'], ['ld (&4000),a', '32 00 40'],
  ['ld a,(bc)', '0A'], ['ld (de),a', '12'], ['ld a,i', 'ED 57'], ['ld r,a', 'ED 4F'],
  ['ld sp,hl', 'F9'], ['ld sp,ix', 'DD F9'], ['ld ix,&1234', 'DD 21 34 12'],
  ['ld (ix+5),&12', 'DD 36 05 12'], ['ld a,(iy-1)', 'FD 7E FF'], ['ld (ix+0),b', 'DD 70 00'],
  ['ld ixh,a', 'DD 67'], ['ld a,iyl', 'FD 7D'], ['ld ixl,&9', 'DD 2E 09'],
  ['push af', 'F5'], ['pop ix', 'DD E1'], ['ex af,af\'', '08'], ['ex de,hl', 'EB'], ['ex (sp),iy', 'FD E3'],
  ['add a,c', '81'], ['add hl,de', '19'], ['add ix,ix', 'DD 29'], ['adc hl,sp', 'ED 7A'], ['sbc hl,bc', 'ED 42'],
  ['sub 5', 'D6 05'], ['and (hl)', 'A6'], ['xor a', 'AF'], ['or (ix+2)', 'DD B6 02'], ['cp \'A\'', 'FE 41'],
  ['inc (iy+3)', 'FD 34 03'], ['dec bc', '0B'], ['inc ixh', 'DD 24'],
  ['rlc b', 'CB 00'], ['srl a', 'CB 3F'], ['bit 7,(iy-1)', 'FD CB FF 7E'], ['set 0,(hl)', 'CB C6'], ['res 3,(ix+4)', 'DD CB 04 9E'],
  ['jp &1234', 'C3 34 12'], ['jp nz,&1234', 'C2 34 12'], ['jp (hl)', 'E9'], ['jp (ix)', 'DD E9'],
  ['jr $', '18 FE'], ['jr c,$+2', '38 00'], ['djnz $', '10 FE'],
  ['call &38', 'CD 38 00'], ['call pe,&1000', 'EC 00 10'], ['ret', 'C9'], ['ret m', 'F8'], ['rst &38', 'FF'],
  ['in a,(&20)', 'DB 20'], ['in d,(c)', 'ED 50'], ['out (&10),a', 'D3 10'], ['out (c),e', 'ED 59'], ['out (c),0', 'ED 71'],
  ['im 1', 'ED 56'], ['im 2', 'ED 5E'], ['ldir', 'ED B0'], ['otir', 'ED B3'], ['neg', 'ED 44'], ['reti', 'ED 4D'],
  ['db "AB",13,&FF', '41 42 0D FF'], ['dw &1234,5', '34 12 05 00'], ['ds 3,&AA', 'AA AA AA'],
  ['strbit7 "OK"', '4F CB'], ['ld a,%1010', '3E 0A'], ['ld a,0FFh', '3E FF'], ['ld a,\';\'', '3E 3B'],
];
for (const [line, want] of encodings) {
  try { check('asm ' + line, enc(line), want); }
  catch (e) { failed++; console.log(`FAIL asm ${line}: ${e.message}`); }
}

// labels, locals, EQU, forward references
{
  const { image, symbols } = assemble(`
VALUE equ 3
        org &100
start:  ld b,VALUE
.loop:  djnz .loop
        jp later
other:  nop
.loop:  jr .loop
later:  ld hl,start
`);
  check('label start', symbols.get('start'), 0x100);
  check('local loops differ', symbols.get('start.loop') !== symbols.get('other.loop'), true);
  check('forward jp', hex([...image.slice(0x104, 0x107)]), 'C3 ' + hex([symbols.get('later') & 0xff, symbols.get('later') >> 8]));
}

// JPS: whatever form it takes, it must end up at its target, on a condition
// that still holds after every hop. 40 random programs of 60 jumps.
{
  let seed = 7;
  const rnd = n => (seed = (seed * 1103515245 + 12345) & 0x7fffffff, (seed >>> 8) % n);
  let wrong = 0, small = 0, jumps = 0;
  for (let p = 0; p < 40; p++) {
    const src = [' org &100'], want = [];
    for (let i = 0; i < 60; i++) {
      const cc = ['nz', 'z', 'nc', 'c', ''][rnd(5)], to = 't' + rnd(4);
      want.push([cc, to]);
      src.push(`j${i}: jps ${cc ? cc + ',' : ''}${to}`, ` ds ${rnd(30)}`);
      if (i % 15 === 7) src.push(`t${(i - 7) / 15}: nop`, ` ds ${rnd(200)}`);
    }
    const { image, symbols } = assemble(src.join('\n'));
    want.forEach(([cc, to], i) => {
      let at = symbols.get('j' + i), hops = 0;
      const own = ['nz', 'z', 'nc', 'c'].indexOf(cc), end = symbols.get(to);
      jumps++;
      if (image[at] !== 0xc3 && (image[at] & 0xe7) !== 0xc2) small++;
      while (at !== end && hops++ < 70) {
        const op = image[at], rel = op === 0x18 || (op & 0xe7) === 0x20, abs = op === 0xc3 || (op & 0xe7) === 0xc2;
        const c = op === 0x18 || op === 0xc3 ? -1 : (op >> 3) & 3;
        if (!(rel || abs) || (c !== -1 && c !== own)) { hops = 99; break; }
        at = rel ? at + 2 + ((image[at + 1] << 24) >> 24) : image[at + 1] | image[at + 2] << 8;
      }
      if (hops >= 70) wrong++;
    });
  }
  check('JPS always arrives', wrong, 0);
  check('JPS saves bytes', small > jumps / 2, true);
}

// ---------- CPU ----------
function run(src, setup, maxT = 1e6) {
  const { image } = assemble(src);
  const mem = new Uint8Array(65536);
  mem.set(image);
  const ports = {};
  const outs = [];
  const bus = {
    read: (a) => mem[a], write: (a, v) => { mem[a] = v; },
    input: (p) => ports[p & 0xff] ?? 0xff, output: (p, v) => outs.push([p & 0xff, v]),
    intVector: () => 0xff,
  };
  const cpu = new Z80(bus);
  if (setup) setup(cpu, mem, ports);
  let t = 0;
  while (!cpu.halted && t < maxT) t += cpu.step();
  return { cpu, mem, t, outs };
}

{ // multiply 13 * 11 with a loop
  const { cpu } = run(`
    org 0
    ld a,0
    ld b,11
loop: add a,13
    djnz loop
    halt`);
  check('mul', cpu.a, 143);
}
{ // DAA after BCD add and subtract
  const { cpu } = run(` org 0
    ld a,&15
    add a,&27
    daa
    ld b,a
    ld a,&42
    sub &15
    daa
    halt`);
  check('daa add', cpu.b, 0x42);
  check('daa sub', cpu.a, 0x27);
}
{ // flags of CP and SUB
  const { cpu } = run(` org 0
    ld a,5
    cp 7
    halt`);
  check('cp carry', cpu.f & 0x01, 1);
  check('cp sign', (cpu.f & 0x80) >> 7, 1);
  check('cp a kept', cpu.a, 5);
}
{ // overflow flag
  const { cpu } = run(` org 0
    ld a,&7F
    add a,1
    halt`);
  check('add overflow', (cpu.f >> 2) & 1, 1);
  check('add result', cpu.a, 0x80);
}
{ // 16 bit
  const { cpu } = run(` org 0
    ld hl,&8000
    ld de,&8001
    add hl,de
    push af
    ld hl,&1000
    ld bc,&1001
    or a
    sbc hl,bc
    halt`);
  check('sbc16', cpu.hl, 0xffff);
  check('sbc16 carry', cpu.f & 1, 1);
}
{ // LDIR and CPIR
  const { mem, cpu } = run(` org 0
    ld hl,src
    ld de,&8000
    ld bc,5
    ldir
    ld hl,src
    ld bc,5
    ld a,'L'
    cpir
    halt
src: db "HELLO"`);
  check('ldir', String.fromCharCode(...mem.slice(0x8000, 0x8005)), 'HELLO');
  check('cpir found', cpu.f & 0x40, 0x40);
  check('cpir bc', cpu.bc, 2);
}
{ // index registers and DDCB
  const { mem, cpu } = run(` org 0
    ld ix,&8000
    ld (ix+3),&41
    set 7,(ix+3)
    ld a,(ix+3)
    ld iy,&8010
    ld (iy-1),a
    bit 0,(iy-1)
    ld b,ixh
    halt`);
  check('ix store', mem[0x8003], 0xc1);
  check('iy store', mem[0x800f], 0xc1);
  check('bit z', cpu.f & 0x40, 0);
  check('ixh', cpu.b, 0x80);
}
{ // call / ret / stack / rst
  const { cpu } = run(` org 0
    jp main
    org &08
    inc c
    ret
    org &20
main: ld sp,&9000
    ld c,0
    call sub
    rst 8
    rst 8
    halt
sub: inc c
    ret`);
  check('call/rst', cpu.c, 3);
  check('sp back', cpu.sp, 0x9000);
}
{ // all the load forms with memory
  const { mem, cpu } = run(` org 0
    ld a,&11
    ld bc,&8000
    ld (bc),a
    ld de,&8001
    inc a
    ld (de),a
    ld hl,&3344
    ld (&8002),hl
    ld ix,&5566
    ld (&8004),ix
    ld sp,&7788
    ld (&8006),sp
    ld a,&99
    ld (&8008),a
    ld a,(bc)
    ld b,a
    ld a,(de)
    ld c,a
    ld hl,(&8004)
    ld de,(&8002)
    ld iy,(&8006)
    ld a,(&8008)
    halt`);
  check('ld (bc)/(de)', [mem[0x8000], mem[0x8001]], [0x11, 0x12]);
  check('ld (nn),hl/ix/sp', [...mem.slice(0x8002, 0x8008)], [0x44, 0x33, 0x66, 0x55, 0x88, 0x77]);
  check('ld (nn),a', mem[0x8008], 0x99);
  check('ld a,(bc)/(de)', [cpu.b, cpu.c], [0x11, 0x12]);
  check('ld hl/de/iy,(nn)', [cpu.hl, cpu.de, cpu.iy], [0x5566, 0x3344, 0x7788]);
  check('ld a,(nn)', cpu.a, 0x99);
}
{ // rotates and shifts
  const { cpu } = run(` org 0
    ld a,&81
    rlca
    ld b,a
    ld c,&81
    rr c
    ld d,&80
    sra d
    halt`);
  check('rlca', cpu.b, 0x03);
  check('rr c (carry in from rlca)', cpu.c, 0xc0);
  check('sra', cpu.d, 0xc0);
}
{ // timing: simple loop
  const { t } = run(` org 0
    ld b,10      ; 7
loop: djnz loop  ; 9*13 + 8
    halt         ; 4`);
  check('timing djnz', t, 7 + 9 * 13 + 8 + 4);
}
{ // IM 1 interrupt wakes HALT, EI delay
  const { image } = assemble(` org 0
    jp main
    org &38
    inc b
    ei
    reti
main: ld sp,&9000
    im 1
    ld b,0
    ei
    halt
    ld c,b
    di
    halt`);
  const mem = new Uint8Array(65536); mem.set(image);
  const cpu = new Z80({ read: a => mem[a], write: (a, v) => { mem[a] = v; }, input: () => 0xff, output: () => {} });
  let n = 0;
  while (n++ < 200 && !(cpu.halted && cpu.iff1 === 0)) {
    if (cpu.halted && cpu.iff1) cpu.intLine = true;
    cpu.step();
    if (cpu.pc === 0x38) cpu.intLine = false;
  }
  check('im1 handled', cpu.c, 1);
}
{ // IM 2 vector
  const { image } = assemble(` org 0
    ld sp,&9000
    ld a,&80
    ld i,a
    im 2
    ei
    halt
    halt
    org &80FF
    dw handler
handler: ld d,&77
    halt`);
  const mem = new Uint8Array(65536); mem.set(image);
  const cpu = new Z80({ read: a => mem[a], write: (a, v) => { mem[a] = v; }, input: () => 0xff, output: () => {}, intVector: () => 0xff });
  for (let i = 0; i < 20; i++) { cpu.step(); if (cpu.halted && cpu.iff1) cpu.intLine = true; if (cpu.d === 0x77) break; }
  check('im2 vector', cpu.d, 0x77);
}
{ // IN / OUT and port high byte
  const { cpu, outs } = run(` org 0
    ld a,&55
    out (&10),a
    ld bc,&3412
    ld e,&99
    out (c),e
    in a,(&20)
    halt`, (cpu, mem, ports) => { ports[0x20] = 0x5a; });
  check('out n', outs[0], [0x10, 0x55]);
  check('out (c)', outs[1], [0x12, 0x99]);
  check('in a,(n)', cpu.a, 0x5a);
}

console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
