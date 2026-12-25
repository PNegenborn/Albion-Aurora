// The keyboard board as drawn in KiCad, on the plug of the main board as drawn in KiCad, with the real ROM:
// every one of the 81 switches is pressed, and must give what is printed on its cap.
// Usage: node tools/test-keyboard.js [--spoil S1.1=S9.1]     (first: make-schematic.js --check, which writes the netlists)
'use strict';
const fs = require('fs'), path = require('path'), HW = path.join(__dirname, '..', 'hardware', 'kicad');
const Aurora = require('../emu/js/aurora.js'), { parts } = require('../hardware/kicad/keyboard.js'), { pinsOf } = require('./netlist-board.js');
let failed = 0; const say = (ok, t) => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + t); };

// ---- the wires: from the pins of the main board through the cable to the switches ----
const main = pinsOf(path.join(HW, 'aurora.net')).at, kb = pinsOf(path.join(HW, 'keyboard', 'keyboard.net')), at = kb.at;
const sp = process.argv.indexOf('--spoil'); if (sp > 0) for (const s of process.argv[sp + 1].split(',')) { const [a, b] = s.split('='); [at[a], at[b]] = [at[b], at[a]]; }
const cable = (net) => { const p = Object.keys(main).find((k) => k.startsWith('J3.') && main[k] === net); return p && at['J1' + p.slice(2)]; };
const ROW = [1, 2, 3, 4, 5, 6, 7, 9, 10, 11].map((p) => cable(main['U40.' + p]));                             // the outputs 0 to 9 of the 74LS145
const COL = Array.from({ length: 8 }, (_, b) => { const D = main['U1.' + [14, 15, 12, 8, 7, 9, 10, 13][b]], o = [18, 16, 14, 12, 9, 7, 5, 3], i = [2, 4, 6, 8, 11, 13, 15, 17]; return cable(main['U38.' + i[o.findIndex((p) => main['U38.' + p] === D)]]); });
const SW = Object.keys(kb.comp).filter((r) => /^S\d/.test(r)).map((r) => ({ ref: r, name: kb.comp[r].replace('\\\\', '\\'), a: at[r + '.1'], b: at[r + '.2'] }));

// what the columns show when row r is low: everything that hangs together through closed switches, ghosts and all
const read = (down) => (r) => { const low = new Set([ROW[r]]); if (r < 10) for (let more = true; more;) { more = false; for (const s of down) if (low.has(s.a) !== low.has(s.b)) { low.add(s.a); low.add(s.b); more = true; } } return COL.reduce((v, c, b) => v | (low.has(c) ? 0 : 1 << b), 0); };

// ---- the ROM ----
const rom = new Uint8Array(fs.readFileSync(path.join(__dirname, '..', 'rom', 'aurora.rom'))), KEYBUF = 0x4003, KBHEAD = 0x4013;
const m = new Aurora(rom); let down = new Set(); m.keyboard.read = (r) => read(down)(r); for (let i = 0; i < 300; i++) m.runFrame();
const hit = (...keys) => { const h = m.ram[KBHEAD]; for (const k of keys) { down.add(k); for (let i = 0; i < 3; i++) m.runFrame(); } down.clear(); for (let i = 0; i < 4; i++) m.runFrame(); const n = (m.ram[KBHEAD] - h) & 15; return n === 1 ? m.ram[KEYBUF + h] : n ? 'x' + n : null; };
const key = (n) => SW.filter((s) => s.name === n), CODES = { SPACE: 32, F1: 0x81, F2: 0x82, F3: 0x83, F4: 0x84, F5: 0x85, TR: 0x86 }, NOT = ['ESC'];
const asm = fs.readFileSync(path.join(__dirname, '..', 'rom', 'aurora.asm'), 'utf8');
for (const [n, k] of [['DEL', 'K_DEL'], ['TAB', 'K_TAB'], ['RETURN', 'K_RET'], ['↑', 'K_UP'], ['↓', 'K_DOWN'], ['←', 'K_LEFT'], ['→', 'K_RIGHT']]) { const e = new RegExp('^' + k + '\\s+equ\\s+(&?)([0-9A-F]+)', 'mi').exec(asm); if (!e) throw new Error('no ' + k); CODES[n] = parseInt(e[2], e[1] ? 16 : 10); } CODES['KP ENTER'] = CODES.RETURN;
const plain = (n) => CODES[n] ?? n.replace(/^KP /, '').charCodeAt(0);
// a British keyboard; the pound sign is code &60
const OVER = { 1: '!', 2: '"', 3: '`', 4: '$', 5: '%', 6: '^', 7: '&', 8: '*', 9: '(', 0: ')', '-': '_', '=': '+', '[': '{', ']': '}', ';': ':', "'": '@', '#': '~', '\\': '|', ',': '<', '.': '>', '/': '?' };
const MOD = ['SHIFT', 'CTRL', 'AURORA', 'CAPS'], shifts = key('SHIFT'), wrong = [], bad = (s, t, got, want) => { if (got !== want) wrong.push(`${s.ref} ${t}: ${got}, must be ${want}`); };

const caps0 = !!m.capsLed; hit(key('CAPS')[0]); const caps1 = !!m.capsLed; say(caps0 !== caps1, `CAPS turns its light ${caps1 ? 'on' : 'off'}`); if (caps1) hit(key('CAPS')[0]);
for (const s of SW) if (!MOD.includes(s.name) && !NOT.includes(s.name)) bad(s, s.name, hit(s), /^[A-Z]$/.test(s.name) ? s.name.toLowerCase().charCodeAt(0) : plain(s.name));
say(!wrong.length && SW.length === 81, `${SW.length} switches; the ${SW.filter((s) => !MOD.includes(s.name) && !NOT.includes(s.name)).length} that type give what is on the cap${wrong.map((w) => '\n       ' + w).join('')}`);
wrong.length = 0; for (const sh of shifts) for (const s of SW) if (!MOD.includes(s.name) && !NOT.includes(s.name)) bad(s, 'SHIFT ' + sh.ref + ' + ' + s.name, hit(sh, s), OVER[s.name] ? OVER[s.name].charCodeAt(0) : plain(s.name));
say(!wrong.length && shifts.length === 2, `the same with each of the ${shifts.length} SHIFT keys${wrong.slice(0, 12).map((w) => '\n       ' + w).join('')}`);
{ // ESC is not a character: it stops a program
  const line = (t) => { for (const c of t) { const s = key(c === ' ' ? 'SPACE' : c)[0]; hit(s); } hit(key('RETURN')[0]); }, screen = () => { let t = ''; for (let i = 0; i < 960; i++) t += String.fromCharCode(m.iris.vram[0x3800 + i * 2]); return t; };
  hit(key('CAPS')[0]); hit(key('RETURN')[0]); line('CLS'); line('10 GOTO 10'); line('RUN'); for (let i = 0; i < 20; i++) m.runFrame(); const a = /Escape/.test(screen()); hit(key('ESC')[0]); for (let i = 0; i < 5; i++) m.runFrame(); say(!a && /Escape/.test(screen()), 'a program typed on the switches runs, and ESC stops it'); hit(key('CAPS')[0]); }
wrong.length = 0; for (const s of SW) if (/^[A-Z]$/.test(s.name)) bad(s, 'CTRL + ' + s.name, hit(key('CTRL')[0], s), s.name.charCodeAt(0) - 64);
say(!wrong.length, `CTRL with the 26 letters gives codes 1 to 26${wrong.slice(0, 6).map((w) => '\n       ' + w).join('')}`);
wrong.length = 0; const col = [...'0123456789ABCDEF'].map((c) => hit(key('AURORA')[0], key(c)[0])); say(new Set(col).size === 16 && col.every((c, i) => c === col[0] + i), `AURORA with 0 to F gives sixteen codes in a row: ${col[0]} to ${col[15]}`);

// ---- against the table of KEYBOARD.md, bit by bit ----
{ const md = fs.readFileSync(path.join(__dirname, '..', 'KEYBOARD.md'), 'utf8'), miss = [];
  for (const l of md.split(/\r?\n/)) { const e = /^\| \*\*(\d)\*\* \| (.*) \|$/.exec(l); if (e) e[2].split(' | ').forEach((n, b) => { for (const s of key(n.trim())) { const v = read(new Set([s]))(+e[1]); if (v !== (0xff & ~(1 << b))) miss.push(`${n} (${s.ref}): row ${e[1]} reads ${v}`); } if (!key(n.trim()).length) miss.push('no switch ' + n); }); }
  say(!miss.length, `the 80 places of the table in KEYBOARD.md${miss.slice(0, 5).map((w) => '\n       ' + w).join('')}`); }

// ---- the light ----
{ const p = Object.keys(main).find((k) => k.startsWith('J3.') && main[k] === 'CAPSLED'), n = (p2) => (at['D1.' + p2] || '').replace(/^\//, ''); say(p && at['J1' + p.slice(2)] === at['D1.2'] && n(1) === 'GND' && Object.keys(main).some((k) => k.startsWith('J3.') && main[k] === 'GND' && at['J1' + k.slice(2)] === at['D1.1']), 'the light: anode on CAPSLED, cathode on ground'); }

// ---- electrical: does a column get high in time after the last row? ----
{ const T = 1e3 / 3.5, window = 11 * T - 80 - 30 - 95 - 80;            // the end of WR of OUT (n),A to the sample of IN A,(n), less the 74LS175, the 74LS145 and the 74LS244
  const line = 60 + 50 + 15, V0 = 4.75, R = 4.7e3 * 1.05, rise = (lines, leak) => { const end = V0 - R * leak; return end > 2 ? R * lines * line * 1e-3 * Math.log((end - 0.5) / (end - 2.0)) : Infinity; };        // pF of cable, board and pins
  const one = rise(2, 270e-6), all = rise(9, 20e-6 + 8 * 5e-6);
  say(one < window && all < window, `a column rises in ${one.toFixed(0)} ns with one key held, ${all.toFixed(0)} ns with a whole column held; the ROM waits ${window.toFixed(0)} ns`);
  const mA = 8 * (5.25 / (4.7e3 * 0.95) * 1e3 + 0.4); say(mA < 24, `a row pulls at most ${mA.toFixed(0)} mA low, all columns at once (the 74LS145 gives 0.4 V at 24)`);
}

// ---- the places of the keys ----
{ const k = parts.filter((p) => p.at && p.w), box = k.map((p) => [p.at[0] - p.w * 9.525, p.at[0] + p.w * 9.525, p.at[1] - 9.525, p.at[1] + 9.525]); let over = 0;
  box.forEach((a, i) => box.forEach((b, j) => { if (j > i && a[0] < b[1] - 0.01 && b[0] < a[1] - 0.01 && a[2] < b[3] - 0.01 && b[2] < a[3] - 0.01) { over++; console.log('     ', k[i].name, 'on', k[j].name); } }));
  const w = Math.max(...box.map((b) => b[1])) - Math.min(...box.map((b) => b[0])), h = Math.max(...box.map((b) => b[3])) - Math.min(...box.map((b) => b[2])); say(!over && w < 476 - 20, `no two keys overlap; the block is ${w.toFixed(1)} x ${h.toFixed(1)} mm`); }
console.log(failed ? failed + ' FAILED' : 'all right'); process.exit(failed ? 1 : 0);
