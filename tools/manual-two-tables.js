// The tables of chapter 9, measured and not copied: every instruction goes
// through the assembler and then runs on the emulated Z80.
'use strict';
const { assemble } = require('./asm.js'), Z80 = require('../emu/js/z80.js'), Iris = require('../emu/js/iris.js');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
// shown = what is measured. No '=': as it stands, with r b, n 5, nn &8000, d 3.
const GROUPS = {
  load: ['One byte', ['ld r,r=ld b,c', 'ld r,n', 'ld r,(hl)', 'ld (hl),r', 'ld (hl),n', 'ld r,(ix+d)', 'ld (ix+d),r', 'ld (ix+d),n', 'ld a,(bc)', 'ld (bc),a', 'ld a,(nn)', 'ld (nn),a', 'ld a,i', 'ld i,a']],
  load2: ['Two bytes', ['ld bc,nn', 'ld ix,nn', 'ld hl,(nn)', 'ld (nn),hl', 'ld bc,(nn)', 'ld (nn),bc', 'ld ix,(nn)', 'ld (nn),ix', 'ld sp,hl', 'ld sp,ix', 'push bc', 'pop bc', 'push ix', 'pop ix', 'ex de,hl', "ex af,af'", 'exx', 'ex (sp),hl', 'ex (sp),ix']],
  sums: ['Sums with one byte', ['add a,r', 'add a,n', 'add a,(hl)', 'add a,(ix+d)', 'adc a,r', 'sub r', 'sbc a,r', 'and r', 'or r', 'xor r', 'cp r', 'inc r', 'dec r', 'inc (hl)', 'inc (ix+d)', 'neg', 'cpl', 'scf', 'ccf', 'daa']],
  sums2: ['Sums with two', ['inc bc', 'dec bc', 'inc ix', 'add hl,bc', 'add ix,bc', 'adc hl,bc', 'sbc hl,bc']],
  bits: ['Bits', ['rlca', 'rrca', 'rla', 'rra', 'rlc r', 'rrc r', 'rl r', 'rr r', 'sla r', 'sra r', 'srl r', 'rl (hl)', 'rl (ix+d)', 'rld', 'rrd', 'bit 3,r', 'bit 3,(hl)', 'bit 3,(ix+d)', 'set 3,r', 'set 3,(hl)', 'set 3,(ix+d)']],
  jumps: ['Jumps', ['jp nn', 'jp nz,nn', 'jp (hl)', 'jp (ix)', 'jr nn=jr &6010', 'jr nz,nn=jr nz,&6010', 'djnz nn=djnz &6010', 'call nn', 'call nz,nn', 'ret', 'ret nz', 'rst &28', 'reti', 'retn']],
  blocks: ['Whole blocks', ['ldi', 'ldir', 'ldd', 'lddr', 'cpi', 'cpir', 'ini', 'inir', 'outi', 'otir']],
  doors: ['Doors, bells and rest', ['in a,(n)', 'in r,(c)', 'out (n),a', 'out (c),r', 'di', 'ei', 'im 1', 'halt', 'nop']],
};
const code = (op) => { const a = assemble('        org &6000\n        ' + op + '\n'), o = []; for (let i = 0x6000; a.written[i]; i++) o.push(a.image[i]); return o; };
let seed = 1; const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >> 8) % n; };
function measure(shown) {
  let [name, op] = shown.split('='); if (!op) op = name.replace(/\bnn\b/, '&8000').replace(/\bn\b/, '5').replace(/\br\b/, 'b').replace(/\+d\)/, '+3)');
  const b = code(op), T = new Set(), seen = [[], [], [], []], MASK = [0x80, 0x40, 0x04, 0x01], mem = new Uint8Array(65536);
  for (let k = 0; k < 3000; k++) {
    const c = new Z80({ read: (x) => mem[x], write: (x, v) => { mem[x] = v; }, input: () => rnd(256), output: () => {}, intVector: () => 255 }), f = rnd(256);
    for (const r of ['a', 'b', 'c', 'd', 'e', 'h', 'l']) c[r] = rnd(256); if (k % 3 === 0) { c.b = 0; c.c = 1; } if (k % 7 === 0) c.b = 1; c.h = 0x70; c.f = f; c.ix = 0x7300; c.iy = 0x7300; c.sp = 0x7800; mem[c.h << 8 | c.l] = k % 5 ? rnd(256) : c.a; mem[0x7303] = rnd(256); mem.set(b, 0x6000); c.pc = 0x6000;
    T.add(c.step()); MASK.forEach((m, i) => seen[i].push([f & m ? 1 : 0, c.f & m ? 1 : 0]));
  }
  let flags = seen.map((s) => s.every(([x, y]) => x === y) ? '&middot;' : s.every(([, y]) => y === 0) ? '0' : s.every(([, y]) => y === 1) ? '1' : '<b>+</b>');
  if (/^bit/.test(name)) flags = ['?', flags[1], '?', flags[3]]; if (/^(ini|outi)/.test(name)) flags = ['?', flags[1], '?', '?']; if (/^(inir|otir)/.test(name)) flags = ['?', '1', '?', '?'];   // (no two books agree about these)
  if (name === "ex af,af'") flags = Array(4).fill('<b>+</b>'); if (name === 'ld a,i') flags = ['<b>+</b>', '<b>+</b>', '<b>+</b>', '&middot;']; if (/^(adc|sbc) hl/.test(name)) flags[1] = '<b>+</b>';   // (the second set, I and an exact zero do not come along by chance)
  if (/^(ldir|lddr|cpir)$/.test(name)) flags = name === 'cpir' ? ['<b>+</b>', '<b>+</b>', '<b>+</b>', '&middot;'] : ['&middot;', '&middot;', '0', '&middot;'];                             // (after the last round)
  return { name, bytes: b.length, T: [...T].sort((x, y) => y - x), flags };
}
const table = (g) => { const [t, list] = GROUPS[g]; return `<table class="ops"><tr><th>${t}</th><th>Bytes</th><th>Ticks</th><th>S</th><th>Z</th><th>P</th><th>C</th></tr>` + list.map(measure).map((m) => `<tr><td><code>${esc(m.name)}</code></td><td>${m.bytes}</td><td>${m.T.join(' / ')}</td>${m.flags.map((f) => `<td>${f}</td>`).join('')}</tr>`).join('') + '</table>'; };
// All 256 first bytes, from the assembler itself.
function grid() {
  const R = ['b', 'c', 'd', 'e', 'h', 'l', '(hl)', 'a'], P = ['bc', 'de', 'hl', 'sp'], C = ['nz', 'z', 'nc', 'c', 'po', 'pe', 'p', 'm'], all = [];
  for (const r of R) { all.push(`ld ${r},n`, `inc ${r}`, `dec ${r}`); for (const q of R) if (r !== '(hl)' || q !== '(hl)') all.push(`ld ${r},${q}`); for (const o of ['add a,', 'adc a,', 'sub ', 'sbc a,', 'and ', 'xor ', 'or ', 'cp ']) all.push(o + r); }
  for (const o of ['add a,', 'adc a,', 'sub ', 'sbc a,', 'and ', 'xor ', 'or ', 'cp ']) all.push(o + 'n');
  for (const p of P) all.push(`ld ${p},nn`, `inc ${p}`, `dec ${p}`, `add hl,${p}`); for (const p of ['bc', 'de', 'hl', 'af']) all.push('push ' + p, 'pop ' + p);
  for (const c of C) all.push(`jp ${c},nn`, `call ${c},nn`, `ret ${c}`); for (const c of C.slice(0, 4)) all.push(`jr ${c},nn`); for (let i = 0; i < 8; i++) all.push('rst &' + (i * 8).toString(16).padStart(2, '0'));
  all.push('nop', 'halt', 'di', 'ei', 'exx', 'daa', 'cpl', 'scf', 'ccf', 'rlca', 'rrca', 'rla', 'rra', 'ret', 'jp nn', 'call nn', 'jr nn', 'djnz nn', 'jp (hl)', 'ex de,hl', 'ex (sp),hl', "ex af,af'", 'ld sp,hl', 'ld a,(bc)', 'ld (bc),a', 'ld a,(de)', 'ld (de),a', 'ld a,(nn)', 'ld (nn),a', 'ld hl,(nn)', 'ld (nn),hl', 'in a,(n)', 'out (n),a');
  const o = Array(256).fill(null); for (const x of all) { const near = /^(jr|djnz)/.test(x), b = code(x.replace(/\bnn\b/, near ? '&6010' : '&8000').replace(/\bn\b/, '5'))[0]; if (o[b]) throw new Error('twice: ' + x + ' and ' + o[b]); o[b] = x; }
  Object.assign(o, { 0xcb: '<b>bits</b>', 0xed: '<b>more</b>', 0xdd: '<b>IX</b>', 0xfd: '<b>IY</b>' }); if (o.some((x) => !x)) throw new Error('a hole in the grid: ' + o.findIndex((x) => !x).toString(16)); return o;
}
function opcodes(half) { const g = grid(), H = (n) => n.toString(16).toUpperCase(); let o = '<table class="grid"><tr><th></th>' + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<th>${H(i)}/${H(i + 8)}</th>`).join('') + '</tr>';
  for (let r = half * 16; r < half * 16 + 16; r++) o += `<tr><th>${H(r >> 1)}${r & 1 ? '8' : '0'}</th>` + g.slice(r * 8, r * 8 + 8).map((x) => `<td>${x.startsWith('<') ? x : esc(x)}</td>`).join('') + '</tr>'; return o + '</table>'; }
const POTS = ['black', 'dark blue', 'dark red', 'purple', 'dark green', 'sea green', 'brown', 'light grey', 'dark grey', 'blue', 'red', 'pink', 'green', 'cyan', 'yellow', 'white'];
function pots() { const Aurora = require('../emu/js/aurora.js'), fs = require('fs'), m = new Aurora(new Uint8Array(fs.readFileSync(require('path').join(__dirname, '..', 'rom', 'aurora.rom')))); for (let i = 0; i < 230; i++) m.runFrame();
  const c = POTS.map((n, i) => `<td>${i}</td><td>${n}</td><td><code>&amp;${m.iris.regs[16 + i].toString(16).toUpperCase().padStart(2, '0')}</code></td>`); return '<table class="pots">' + c.slice(0, 8).map((x, i) => `<tr>${x}${c[i + 8]}</tr>`).join('') + '</table>'; }
function periods() { const N = 'C C# D D# E F F# G G# A A# B'.split(' '); return '<table class="notes"><tr><th></th>' + [2, 3, 4, 5, 6, 7].map((o) => `<th>${o}</th>`).join('') + '</tr>' + N.map((n, i) => `<tr><td><b>${n}</b></td>` + [2, 3, 4, 5, 6, 7].map((o) => `<td>${Math.round(109375 / (440 * 2 ** ((o * 12 + 12 + i - 69) / 12)))}</td>`).join('') + '</tr>').join('') + '</table>'; }
module.exports = { fill: (t) => t.replace(/\{z80:(\w+)\}/g, (_, g) => table(g)).replace(/\{opcodes:(\d)\}/g, (_, h) => opcodes(+h)).replace('{pots}', pots).replace('{periods}', periods), measure, GROUPS, grid };
if (require.main === module) for (const [k, [t, l]] of Object.entries(GROUPS)) { console.log(`-- ${k} (${l.length}) ${t}`); console.log(l.map(measure).map((m) => `${m.name}: ${m.bytes}b ${m.T.join('/')} ${m.flags.join('').replace(/<\/?b>/g, '').replace(/&middot;/g, '.')}`).join(' | ')); }
