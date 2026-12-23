// Builds Forge, the editor and assembler: the lists of instructions and
// registers, the loading screen, the examples and the tape.
// Run: node tools/forge.js [--pictures folder]
'use strict';
const fs = require('fs');
const path = require('path');
const { assemble } = require('./asm.js');
const DIR = path.join(__dirname, '..', 'tapes', 'forge');

// ---- the instructions: name, routine, extra byte; the busiest ones first ----
const INSTR = [['LD', 'h_ld'], ['CALL', 'h_jp', 0xcd], ['JR', 'h_jr', 0x18], ['DB', 'h_db'], ['RET', 'h_ret', 0xc0], ['JP', 'h_jp', 0xc3], ['INC', 'h_inc', 4], ['POP', 'h_push', 0xc1], ['PUSH', 'h_push', 0xc5],
  ['ADD', 'h_alu', 0x80], ['OR', 'h_alu', 0xb0], ['CP', 'h_alu', 0xb8], ['DEC', 'h_inc', 5], ['AND', 'h_alu', 0xa0], ['XOR', 'h_alu', 0xa8], ['SUB', 'h_alu', 0x90], ['DJNZ', 'h_jr', 0x10], ['EQU', 'h_equ'], ['OUT', 'h_out'],
  ['EX', 'h_ex'], ['SBC', 'h_alu', 0x98], ['ADC', 'h_alu', 0x88], ['BIT', 'h_bit', 0x40], ['RES', 'h_bit', 0x80], ['SET', 'h_bit', 0xc0], ['IN', 'h_in'], ['DW', 'h_dw'], ['DS', 'h_ds'], ['ORG', 'h_org'],
  ...[['RLC', 0], ['RRC', 1], ['RL', 2], ['RR', 3], ['SLA', 4], ['SRA', 5], ['SLL', 6], ['SRL', 7]].map(([n, y]) => [n, 'h_rot', y << 3]),
  ...Object.entries({ RLCA: 7, RRCA: 15, RLA: 23, RRA: 31, NOP: 0, HALT: 0x76, DI: 0xf3, EI: 0xfb, EXX: 0xd9, CPL: 0x2f, SCF: 0x37, CCF: 0x3f, DAA: 0x27 }).map(([n, b]) => [n, 'h_one', b]),
  ...Object.entries({ LDIR: 0xb0, LDDR: 0xb8, LDI: 0xa0, LDD: 0xa8, NEG: 0x44, CPIR: 0xb1, CPDR: 0xb9, CPI: 0xa1, CPD: 0xa9, INIR: 0xb2, INDR: 0xba, INI: 0xa2, IND: 0xaa, OTIR: 0xb3, OTDR: 0xbb, OUTI: 0xa3, OUTD: 0xab, RLD: 0x6f, RRD: 0x67, RETI: 0x4d, RETN: 0x45 }).map(([n, b]) => [n, 'h_ed', b]),
  ['RST', 'h_rst'], ['IM', 'h_im'], ['ALIGN', 'h_align'], ['DEFB', 'h_db'], ['DEFM', 'h_db'], ['DEFW', 'h_dw'], ['DEFS', 'h_ds'], ['SL1', 'h_rot', 0x30]];
const REGS = [...[...'BCDEHL'].map((n, i) => [n, 1, i]), ['A', 1, 7], ['HL', 2, 2], ['BC', 2, 0], ['DE', 2, 1], ['IX', 2, 2, 0xdd], ['IY', 2, 2, 0xfd], ['SP', 2, 3], ['AF', 3, 0],
  ['NZ', 9, 0], ['Z', 9, 1], ['NC', 9, 2], ['PO', 9, 4], ['PE', 9, 5], ['P', 9, 6], ['M', 9, 7], ['IXH', 1, 4, 0xdd], ['IXL', 1, 5, 0xdd], ['IYH', 1, 4, 0xfd], ['IYL', 1, 5, 0xfd], ['I', 8, 0], ['R', 8, 1], ['F', 10, 0]];
const OPS = [['|', 1, 'x_or'], ['^', 2, 'x_xor'], ['&', 3, 'x_and'], ['<', 4, 'x_shl'], ['>', 4, 'x_shr'], ['+', 5, 'x_add'], ['-', 5, 'x_sub'], ['*', 6, 'x_mul'], ['/', 6, 'x_div'], ['%', 6, 'x_mod']];
// 32 chains by a sum of the first two letters, so that looking one up takes a few steps
const chain = (n) => (n.charCodeAt(0) * 2 + (n.charCodeAt(1) || 0)) & 31;
// ---- machine code back to text: templates, where a capital is something to fill in
const TM = { 0: ['nop', "ex af,af'", 'djnz E', 'jr E', 'jr K,E'], 1: ['ld P,N', 'add H,P'], 2: ['ld (bc),a', 'ld a,(bc)', 'ld (de),a', 'ld a,(de)', 'ld M,H', 'ld H,M', 'ld M,a', 'ld a,M'], 3: ['inc P', 'dec P'], 4: ['inc Y'], 5: ['dec Y'], 6: ['ld Y,B'], 7: ['rlca', 'rrca', 'rla', 'rra', 'daa', 'cpl', 'scf', 'ccf'],
  8: ['ret C'], 9: ['pop Q', 'ret', 'exx', 'jp (H)', 'ld sp,H'], 10: ['jp C,N'], 11: ['jp N', '?', 'out (B),a', 'in a,(B)', 'ex (sp),H', 'ex de,hl', 'di', 'ei'], 12: ['call C,N'], 13: ['push Q', 'call N'], 14: ['AB'], 15: ['rst X'],
  16: ['in Y,(c)', 'in f,(c)'], 17: ['out (c),Y', 'out (c),0'], 18: ['sbc hl,P', 'adc hl,P'], 19: ['ld M,P', 'ld P,M'], 20: ['neg'], 21: ['retn', 'reti'], 22: ['im 0', 'im 0', 'im 1', 'im 2'], 23: ['ld i,a', 'ld r,a', 'ld a,i', 'ld a,r', 'rrd', 'rld', 'nop', 'nop'], ALU: ['AZ'], LD: ['ld Y,Z', 'halt'], CB: ['RZ', 'bit T,Z', 'res T,Z', 'set T,Z'], BLOCK: ['L'] };
const KIND = [3, 1, 2, 1, 0, 0, 0, 2, 0, 4, 0, 2, 0, 4, 0, 0, 5, 5, 1, 1, 0, 6, 7, 2];
const CODES = { A: 'c_alu', B: 'c_byte', C: 'c_cond', E: 'c_rel', H: 'c_hl', K: 'c_cond4', L: 'c_block', M: 'c_mem', N: 'c_word', P: 'c_pair', Q: 'c_push', R: 'c_rot', T: 'c_digit', X: 'c_rst', Y: 'c_y', Z: 'c_z' };
const last = (list) => list.map((s) => '        db ' + [...s].map((c, i) => c.charCodeAt(0) + (i === s.length - 1 ? 128 : 0)).join(',') + ' ; ' + s + '\n').join('');
const backwards = (() => {
  const all = [], at = {}; for (const k of [...Array(24).keys(), 'ALU', 'LD', 'CB', 'BLOCK']) { at[k] = all.length; all.push(...TM[k]); }
  return ['ALU', 'LD', 'CB', 'BLOCK'].map((k) => `TM_${k} equ ${at[k]}\n`).join('') + 't_tmp:\n' + last(all) + 't_group:\n' + KIND.map((k, i) => `        db ${at[i]},${k}\n`).join('') +
    't_code:\n' + Array.from({ length: 26 }, (_, i) => `        dw ${CODES[String.fromCharCode(65 + i)] || 0}\n`).join('') +
    Object.entries({ s_reg: [...'bcdehl?a'], s_pair: ['bc', 'de', '?', 'sp'], s_af: ['af'], s_hl: ['hl'], s_ix: ['ix'], s_iy: ['iy'], s_db: ['db '], s_cond: ['nz', 'z', 'nc', 'c', 'po', 'pe', 'p', 'm'], s_alu: ['add a,', 'adc a,', 'sub ', 'sbc a,', 'and ', 'xor ', 'or ', 'cp '],
      s_rot: ['rlc ', 'rrc ', 'rl ', 'rr ', 'sla ', 'sra ', 'sll ', 'srl '], s_block: 'ldi cpi ini outi ldd cpd ind outd ldir cpir inir otir lddr cpdr indr otdr'.split(' ') }).map(([n, l]) => n + ':\n' + last(l)).join('');
})();
const name = (n, w) => `"${n}"${',0'.repeat(w - n.length)}`;
const tables = '; Made by tools/forge.js. Do not edit.\n' +
  't_mnem:\n' + Array.from({ length: 32 }, (_, i) => `        dw c_${i}\n`).join('') +
  Array.from({ length: 32 }, (_, i) => `c_${i}:\n` + INSTR.filter(([n]) => chain(n) === i).map(([n, h, c]) => `        db ${name(n, 5)}\n        dw ${h}\n        db ${c || 0}\n`).join('') + '        db 0\n').join('') +
  't_res:\n' + REGS.map(([n, k, r, x]) => `        db ${name(n, 3)},${k},${r},${x || 0}\n`).join('') + '        db 0\n' +
  't_ops:\n' + OPS.map(([c, p, h]) => `        db '${c}',${p}\n        dw ${h}\n`).join('') + '        db 0\n' + backwards;

// A text the way Forge keeps it: TABs for runs of spaces, 13 behind every line, 0 at the end.
function pack(text) {
  const out = [];
  for (const line of text.replace(/\r/g, '').replace(/\n+$/, '').split('\n')) {
    const l = line.trimEnd(); if (l.length > 79) throw new Error('longer than 79: ' + l);
    for (let i = 0; i < l.length;) {
      let j = i; while (j < l.length && l[j] === ' ' && (j === i || j & 7)) j++;
      if (j - i > 1 && !(j & 7)) { out.push(9); i = j; } else out.push(l.charCodeAt(i++));
    }
    out.push(13);
  }
  return Uint8Array.from([...out, 0]);
}
function build() {
  fs.writeFileSync(path.join(DIR, 'tables.inc'), tables);
  const { image, symbols } = assemble(fs.readFileSync(path.join(DIR, 'forge.asm'), 'utf8'), { baseDir: DIR, fileName: 'forge.asm', fill: 0 });
  const end = symbols.get('codeend');
  fs.writeFileSync(path.join(DIR, 'forge.sym'), [...symbols].sort((a, b) => a[1] - b[1]).map(([k, v]) => (v & 0xffff).toString(16).toUpperCase().padStart(4, '0') + ' ' + k).join('\n') + '\n');
  return { program: image.slice(0x5000, end), end, symbols };
}

// ---- the loading screen: 128 x 192 fat dots ----
const K = require('./spaceattack.js');
function painting() {
  const { near, BAYER, glyph } = K, W = 128, q = new Uint8Array(W * 192);
  const shade = (a, y, c) => { const t = (BAYER[(y & 3) * 4 + (a & 3)] / 16 - 0.47) * 80; return near(...c.map((v) => v + t)); };
  const fill = (test, col) => { for (let y = 0; y < 168; y++) for (let a = 0; a < W; a++) { const x = a * 2 + 1; if (test(x, y)) { const c = typeof col === 'function' ? col(x, y) : col; q[y * W + a] = typeof c === 'number' ? c : shade(a, y, c); } } };
  const box = (x0, y0, x1, y1) => (x, y) => x >= x0 && x < x1 && y >= y0 && y < y1;
  // a dark smithy, lit from the anvil; bricks behind it
  fill(() => true, (x, y) => { const d = Math.hypot(x - 128, (y - 92) * 1.25), g = Math.max(0, 1 - d / 150), j = (y % 14 < 2) || ((x + (Math.floor(y / 14) & 1) * 16) % 32 < 3); return [g * g * 300 * (j ? 0.35 : 1), g * g * 110 * (j ? 0.3 : 1), g * g * 30]; });
  fill(box(0, 156, 256, 168), (x) => [Math.max(20, 150 - Math.abs(x - 128)), Math.max(10, 70 - Math.abs(x - 128) * 0.5), 10]);
  // the anvil: a horn, a waist and a foot
  const steel = (x, y) => [60 + (118 - y) * 2.4, 70 + (118 - y) * 2.2, 100 + (118 - y) * 2.2];
  const anvil = (x, y, k) => (y >= 100 - k && y < 118 + k && x > 82 - k && x < 186 + k) || (y >= 100 - k && y < 114 + k && x > 44 + (y - 100) * 2.6 - k && x <= 84) || (y >= 118 && y < 140 && Math.abs(x - 130) < 24 + ((y - 129) / 11) ** 2 * 14 + k) || (y >= 138 - k && y < 156 && Math.abs(x - 130) < 54 + k);
  fill((x, y) => anvil(x, y, 3), 0); fill((x, y) => anvil(x, y, 0), (x, y) => (y < 103 ? 15 : steel(x, Math.min(y, 134))));
  // the iron on it, white in the middle
  fill(box(92, 91, 232, 101), 0); fill(box(94, 93, 230, 100), (x) => { const h = Math.max(0, 1 - Math.abs(x - 126) / 78); return [90 + h * 260, h * 300 - 20, h * 330 - 160]; });
  // the hammer, coming down
  const head = (k) => (x, y) => x > 104 - k && x < 150 + k && y > 58 - k && y < 86 + k && !(x < 110 && y < 62) , shaft = (k) => (x, y) => x >= 148 && x < 236 + k && Math.abs(y - 71 + (x - 150) * 0.12) < 4 + k;
  fill(shaft(2), 0); fill(shaft(0), (x, y) => (y + (x - 150) * 0.12 < 70 ? [215, 140, 60] : [130, 70, 25])); fill(head(2), 0); fill(head(0), (x, y) => (y > 81 ? [255, 190, 90] : [150 - (y - 58) * 3, 160 - (y - 58) * 3, 190 - (y - 58) * 3]));
  // sparks: they fly in arcs, always the same ones
  let seed = 5; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 46; i++) { const a = -Math.PI * (0.06 + rnd() * 0.88), v = 30 + rnd() * 85, t0 = 0.45 + rnd() * 0.6; for (let t = t0; t < t0 + 0.16; t += 0.02) { const x = 126 + Math.cos(a) * v * t, y = 92 + Math.sin(a) * v * t * 0.8 + 26 * t * t; if (y > 40 && y < 154 && x > 2 && x < 254 && !(x > 100 && x < 154 && y < 90)) q[Math.floor(y) * W + Math.floor(x / 2)] = t > t0 + 0.09 ? 15 : v > 80 ? 10 : 14; } }
  // the name, hot at the bottom
  const text = 'FORGE', cw = 40, x0 = 28;
  const on = (X, y) => { const c = Math.floor(X / cw); if (c < 0 || c >= text.length || y < 0 || y >= 35) return 0; return glyph(text[c])[Math.floor(y / 5)] >> (7 - Math.floor((X - c * cw) / 5)) & 1; };
  for (let y = -2; y < 38; y++) for (let X = -4; X < 206; X += 2) { const a = (x0 + X) >> 1, Y = y + 5; if (Y < 0) continue; if (on(X, y)) q[Y * W + a] = shade(a, y, [255, Math.min(255, 40 + y * 7), Math.max(0, y * 9 - 120)]); else if ([[-2, 0], [2, 0], [0, -2], [0, 2], [4, 3], [2, 2]].some(([i, j]) => on(X - i, y - j))) q[Y * W + a] = 0; }
  return q;
}
const EXAMPLES = ['colours', 'ball', 'siren'];
const examples = () => EXAMPLES.map((f) => [f.toUpperCase(), pack(fs.readFileSync(path.join(DIR, f + '.txt'), 'utf8')), 0x8c00]);
function main() {
  const b = build(), q = painting(), vram = new Uint8Array(12288); for (let i = 0; i < q.length; i += 2) vram[i >> 1] = q[i] << 4 | q[i + 1];
  const pic = process.argv.indexOf('--pictures');
  if (pic > 0) K.png(path.join(process.argv[pic + 1], 'fo-loading.png'), 512, 384, (x, y) => K.PAL[q[(y >> 1) * 128 + (x >> 2)]]);
  const t = K.writeTape(path.join(DIR, '..', 'forge'), DIR, 'FORGE', vram, b.program, 0x5000, examples());
  console.log(`Forge: ${b.program.length} bytes, up to &${b.end.toString(16).toUpperCase()} (room to &8510); tape ${t.toFixed(0)} s`);
}
module.exports = { pack, build, examples, INSTR, REGS, DIR };
if (require.main === module) main();
