// Turns the netlist that KiCad makes of the schematic into Verilog, so that tools/test-board.js --schematic
// can start the real ROM on exactly what is drawn. Every pin is wired by its number, as on the board.
// Used by test-board.js; alone: node tools/netlist-board.js <folder>  (needs hardware/kicad/aurora.net: make-schematic.js --check)
'use strict';
const fs = require('fs'), path = require('path'); const HW = path.join(__dirname, '..', 'hardware');
function parse(t) {
  let i = 0; const v = () => { while (/\s/.test(t[i])) i++; if (t[i] === '(') { i++; const l = []; for (;;) { while (/\s/.test(t[i])) i++; if (t[i] === ')') { i++; return l; } l.push(v()); } } if (t[i] === '"') { const e = /"((?:[^"\\]|\\.)*)"/y; e.lastIndex = i; const m = e.exec(t); i = e.lastIndex; return m[1]; } const m = /[^\s()]+/y; m.lastIndex = i; const r = m.exec(t)[0]; i = m.lastIndex; return r; };
  return v();
}
const kid = (x, n) => x.find((k) => k[0] === n), kids = (x, n) => x.filter((k) => Array.isArray(k) && k[0] === n);

// ---- the PALs: from the equations that go to the programmer ----
const PAL = {
  pal1: ['PAL16L8A, U26: memory. All outputs are active low, so each line says when the pin is low.',
    { a14: 1, a15: 2, mreq_n: 3, rd_n: 4, rfsh_n: 5, rom: 6, exp: 7, present_n: 8 },
    { romcs_n: [19, '!mreq_n & !rd_n & !a15 & !a14 & rom'], exprom_n: [18, '!mreq_n & !rd_n & a15 & a14 & exp & !present_n'],
      ramoe_n: [17, '!mreq_n & !rd_n & !a15 & a14 # !mreq_n & !rd_n & a15 & !a14 # !mreq_n & !rd_n & !a15 & !a14 & !rom # !mreq_n & !rd_n & a15 & a14 & !exp # !mreq_n & !rd_n & a15 & a14 & present_n'],
      casen: [16, 'mreq_n # !rfsh_n'] }],
  pal2: ['PAL16L8A, U27: ports. All outputs are active low.',
    { a0: 1, a1: 2, a2: 3, a3: 4, a4: 5, a5: 6, a6: 7, a7: 8, iorq_n: 9, m1_n: 11 },
    Object.fromEntries([['iris_n', 19, 0x10, 0xfc], ['sys_n', 18, 0x00, 0xff], ['kbd_n', 17, 0x20, 0xff], ['ay_n', 16, 0x30, 0xfe], ['cas_n', 15, 0x40, 0xff], ['prd_n', 14, 0x50, 0xff], ['pst_n', 13, 0x51, 0xff]]
      .map(([n, pin, v, m]) => [n, [pin, '!iorq_n & m1_n & ' + [7, 6, 5, 4, 3, 2, 1, 0].filter((b) => m >> b & 1).map((b) => (v >> b & 1 ? '' : '!') + 'a' + b).join(' & ')]]))],
};
function pals(dir) {
  for (const [n, [title, ins, outs]] of Object.entries(PAL)) {
    fs.writeFileSync(path.join(HW, 'board', n + '.pld'), `Name ${n};\nDevice p16l8;\n/* ${title}\n   Made by tools/netlist-board.js; the simulation uses the same equations. */\n\n${Object.entries(ins).map(([k, p]) => `Pin ${p} = ${k};`).join('\n')}\n${Object.entries(outs).map(([k, [p]]) => `Pin ${p} = ${k};`).join('\n')}\n\n${Object.entries(outs).map(([k, [, e]]) => { const t = e.split(' # '); if (t.length > 7) throw new Error('too many terms: ' + k); return `!${k} = ${t.join('\n    # ')};`; }).join('\n')}\n`);
    fs.writeFileSync(path.join(dir, n + '.vh'), Object.values(outs).map(([p, e]) => `  assign #(\`D(25)) p${p} = ~(${e.split(' # ').map((t) => `(${t})`).join(' | ')});`).join('\n') + '\n');
  }
}

const MODEL = [[/^74(HCT|LS)00$/, 'n7400'], [/^74LS02$/, 'n7402'], [/^74S02$/, 'n7402', 5.5], [/^74(LS|HC)04$/, 'n7404'], [/^74S04$/, 'n7404', 5], [/^74LS14$/, 'n7404', 22], [/^74LS07$/, 'n7407'], [/^74LS32$/, 'n7432'], [/^74(HCT|LS)74$/, 'n7474'],
  [/^74LS175$/, 'n74175'], [/^74LS374$/, 'n74374'], [/^74HC163$/, 'n74163'], [/^74LS123$/, 'n74123'], [/^74LS125$/, 'n74125'], [/^74LS145$/, 'n74145'], [/^74LS157$/, 'n74157'], [/^74(LS|HCT)244$/, 'n74244'], [/^74LVC245A$/, 'lvc245'],
  [/memory/, 'pal_memory'], [/ports/, 'pal_ports'], [/^DDU7/, 'delay_100'], [/^TL7705/, 'tl7705'], [/^4164/, 'd4164'], [/^27128/, 'e27128'], [/^6264/, 's6264'], [/^AY-/, 'ay8910']];
const ohm = (v) => { const m = /^(\d+)([RkM]?)(\d*)$/.exec(v); return +(m[1] + '.' + (m[3] || 0)) * ({ k: 1e3, M: 1e6 }[m[2]] || 1); };
const ANALOG = /^(MC1377|LM386|LM393)/, RAIL = /^(GND|\+5V|\+3V3|\+12V)$/;     // tools/test-analog.js does those

// what is on every pin, and the value of every part
function pinsOf(file) {
  const x = parse(fs.readFileSync(file, 'utf8')), comp = {}, at = {};
  for (const c of kids(kid(x, 'components'), 'comp')) comp[kid(c, 'ref')[1]] = kid(c, 'value')[1];
  for (const n of kids(kid(x, 'nets'), 'net')) for (const d of kids(n, 'node')) at[kid(d, 'ref')[1] + '.' + kid(d, 'pin')[1]] = kid(n, 'name')[1];
  return { comp, at };
}

// writes board-net.v and state.vh into dir; edit(nets) may spoil the netlist on purpose
function build(dir, edit) {
  const { comp, at } = pinsOf(path.join(HW, 'kicad', 'aurora.net')), on = {};
  // the keyboard board: its pins are called K.S1.1 and so on
  const kb = pinsOf(path.join(HW, 'kicad', 'keyboard', 'keyboard.net')); for (const k in kb.at) at['K.' + k] = kb.at[k];
  if (edit) edit(at, comp);
  // a small resistor in a line is a piece of wire here
  const same = {}, root = (n) => { while (same[n]) n = same[n]; return n; };
  for (const r in comp) if (/^R\d/.test(r) && ohm(comp[r]) <= 100 && !RAIL.test(at[r + '.1']) && !RAIL.test(at[r + '.2'])) { const a = root(at[r + '.1']), b = root(at[r + '.2']); if (a !== b) same[a] = b; }
  const id = {}, name = (n) => { n = root(n); if (n === '+5V' || n === '+3V3') return 'vcc'; if (n === 'GND') return 'gnd'; return (id[n] = id[n] || 'w' + Object.keys(id).length + '_' + n.replace(/^.*\//, (s) => (/[^/]\/$/.test(s) ? '' : '')).replace(/[^A-Za-z0-9]+/g, '_')); };
  const net = (ref, pin) => { const n = at[`${ref}.${pin}`]; if (n === undefined) throw new Error('no net on ' + ref + '.' + pin); return name(n); };
  const cable = {}; for (let p = 1; p <= 20; p++) cable[at['K.J1.' + p]] = at['J3.' + p];              // pin on pin
  const keyNet = (k) => cable[at[k]] || 'keyboard' + at[k]; for (const k in at) if (k.startsWith('K.') && !k.startsWith('K.J1.')) at[k] = keyNet(k);
  for (const k in at) if (!k.startsWith('K.')) (on[root(at[k])] = on[root(at[k])] || []).push(k);
  const data = new Set(Array.from({ length: 8 }, (_, i) => root(at['U1.' + [14, 15, 12, 8, 7, 9, 10, 13][i]])));
  const out = [], U1 = (p) => net('U1', p);
  // what the test bench holds: the Z80, the crystal, the keys, the recorder
  out.push(`  tran ${[14, 15, 12, 8, 7, 9, 10, 13].map((p, i) => `(db[${i}], ${U1(p)})`).join(', ')};`);
  out.push(`  assign ${[30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 1, 2, 3, 4, 5].map((p, i) => `${U1(p)} = a[${i}]`).join(', ')};`);
  out.push(`  assign ${U1(27)} = m1_n, ${U1(19)} = mreq_n, ${U1(20)} = iorq_n, ${U1(21)} = rd_n, ${U1(22)} = wr_n, ${U1(28)} = rfsh_n, ${net('X1', 8)} = clk14, ${net('TP14', 1)} = ear;`);
  out.push(`  assign zclk = ${U1(6)}, int_n = ${U1(16)}, kb_row_n = {${[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((p) => net('J3', p)).join(', ')}}, rgb = {${[6, 5, 4, 3, 2, 1].map((p) => net('TP' + p, 1)).join(', ')}}, hsync_n = ${net('J11', 'b21')}, vsync_n = ${net('J11', 'b22')}, csync_n = ${net('TP7', 1)}, pclk = ${net('J11', 'b23')};`);
  // the switches; which one is down says the test bench, by what is on the cap (keys[row][bit] of KEYBOARD.md)
  const { MATRIX } = require('../hardware/kicad/keyboard.js');
  for (const r in kb.comp) if (/^S\d/.test(r)) { const n = kb.comp[r].replace('\\\\', '\\'), y = MATRIX.findIndex((l) => l.includes(n)); out.push(`  tranif1 K${r} (${net('K.' + r, 1)}, ${net('K.' + r, 2)}, board_tb.keys[${y}][${MATRIX[y].indexOf(n)}]);`); }
  const state = {};
  for (const r in comp) {
    if (/^U/.test(r) && r !== 'U1' && !ANALOG.test(comp[r])) {
      const m = MODEL.find(([e]) => e.test(comp[r])); if (!m) throw new Error('no model for ' + comp[r]);
      const pins = Object.keys(at).filter((k) => k.startsWith(r + '.') && !/^unconnected/.test(at[k])).map((k) => [k.slice(r.length + 1), name(at[k])]);
      const drives = pins.some(([p]) => data.has(root(at[`${r}.${p}`]))) && r !== 'U31';
      const extra = [m[2] ? `.T(${m[2]})` : '', drives ? '.LOAD(30)' : '', m[1] === 'delay_100' ? '.SKEW(SKEW)' : '', r === 'U13' ? '.T(SKEW ? 4 : 15)' : ''].filter(Boolean).map((s) => ', ' + s).join('');
      out.push(`  ${m[1]} #(.SLOW(SLOW)${extra}) ${r} (${m[1] === 'tl7705' ? '.go(reset_n), ' : ''}${pins.map(([p, n]) => `.p${p}(${n})`).join(', ')});`);
    }
    if (/^R\d/.test(r) && ohm(comp[r]) > 100) {
      const [a, b] = [root(at[r + '.1']), root(at[r + '.2'])]; if (!RAIL.test(a) && !RAIL.test(b)) continue;
      if (!on[RAIL.test(a) ? b : a].some((k) => /^U/.test(k) && !ANALOG.test(comp[k.split('.')[0]]))) continue;            // of the analogue part
      const up = a === '+5V' || b === '+5V', n = a === '+5V' || a === 'GND' ? b : a; if (/OSRC/.test(n)) continue;
      const big = on[n].some((k) => /^C/.test(k)); if (big && !/POR/.test(n)) { out.push(`  assign (weak1, weak0) ${name(n)} = 1'b${up ? 1 : 0};`); continue; }
      if (big) { out.push(`  reg por = 0; initial #5000 por = 1; assign ${name(n)} = por;`); continue; }
      out.push(`  pull #(.T(SLOW ? ${Math.max(5, Math.round(ohm(comp[r]) * 0.0766))} : 20), .UP(${up ? 1 : 0})) ${r} (${name(n)});`);
    }
  }
  // IRIS at the end of its four cables
  const f = {}; let ext = 0;
  for (const l of fs.readFileSync(path.join(HW, 'iris', 'iris_olimex.pcf'), 'utf8').split(/\r?\n/)) { const e = /^# EXT(\d)/.exec(l); if (e) ext = +e[1]; const s = /^set_io (\w+)(?:\[(\d+)\])?\s+\S+\s+# contact (\d+)/.exec(l); if (s) (f[s[1]] = f[s[1]] || [])[s[2] || 0] = net('J' + (6 + ext), s[3]); }
  out.push(`  iris_fpga #(.SLOW(SLOW)) fpga (${Object.entries(f).map(([s, n]) => `.${s}(${n.length > 1 ? `{${n.slice().reverse().join(', ')}}` : n[0]})`).join(', ')});`);
  fs.writeFileSync(path.join(dir, 'board-net.v'), `// Made by tools/netlist-board.js from hardware/kicad/aurora.net
\`timescale 1ns / 1ps
\`default_nettype none
module aurora_board #(parameter SLOW = 1, SKEW = 0) (input wire clk14, reset_n, output wire zclk, input wire [15:0] a, inout wire [7:0] db, input wire m1_n, mreq_n, iorq_n, rd_n, wr_n, rfsh_n,
  output wire int_n, output wire [9:0] kb_row_n, input wire [7:0] kb_col, input wire ear, resetbtn_n, present_n, output wire [5:0] rgb, output wire hsync_n, vsync_n, csync_n, pclk);
  integer errors = 0; supply1 vcc; supply0 gnd;
  wire ${Object.values(id).join(', ')};
${out.join('\n')}
endmodule
\`default_nettype wire\n`);
  pals(dir);
  // the state of the latches, for a start in the middle
  fs.writeFileSync(path.join(dir, 'state.vh'), `b.U32.f0.s = ~st[48][0]; b.U32.f1.s = st[48][1]; b.U32.f2.s = st[48][2]; b.U33.f0.s = st[49][0]; b.U33.f1.s = st[49][1]; b.U33.f2.s = st[49][2]; b.U33.f3.s = st[49][3]; b.U34.a.s = st[52][0]; b.U34.b.s = st[52][1]; b.U43.c.sel = st[50][3:0]; ear = st[51][0];\n`);
  return Object.keys(id).length;
}
module.exports = { build, pinsOf };
if (require.main === module) console.log(build(process.argv[2]) + ' nets');
