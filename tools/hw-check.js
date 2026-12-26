// Checks the sums behind HARDWARE.md: pins, timing, sync and power.
// node tools/hw-check.js
'use strict';

let bad = 0;
const check = (what, ok, detail) => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}: ${detail}`); };
const margin = (what, have, need) => check(what, have >= need, `${have.toFixed(0)} ns there, ${need.toFixed(0)} ns needed, ${(have - need).toFixed(0)} ns to spare`);

// ---- the expansion slot: A = component side, B = solder side ----
const SLOT_A = ['+5V', 'GND', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9', 'A10', 'A11', 'A12', 'A13', 'A14', 'A15', '/M1', '/RFSH', '/HALT', '/BUSRQ', '/BUSAK', 'SOUNDIN', '+12V'];
const SLOT_B = ['CLK', 'GND', 'D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', '/MREQ', '/IORQ', '/RD', '/WR', '/WAIT', '/INT', '/NMI', '/RESET', '/EXPROM', '/PRESENT', 'HSYNC', 'VSYNC', 'PCLK', 'GND', 'CLKIN'];
const pins = [...SLOT_A, ...SLOT_B], signals = pins.filter((p) => p !== 'GND');
check('slot, 25 contacts a side', SLOT_A.length === 25 && SLOT_B.length === 25, `${SLOT_A.length} + ${SLOT_B.length}`);
check('slot, no signal twice', new Set(signals).size === signals.length, `${signals.length} signals, ${pins.length - signals.length} grounds`);

// ---- the pins of IRIS ----
const IRIS = { 'VRAM address': 13, 'VRAM data': 16, 'VRAM /WE (even, odd) and /OE': 3, 'CPU data': 8, 'A0, A1': 2, '/CS /RD /WR': 3, '/INT, /RESET, 14 MHz': 3, 'RGB': 6, 'HSYNC VSYNC CSYNC PCLK': 4, 'direction of two level shifters': 2 };
const irisIo = Object.values(IRIS).reduce((a, b) => a + b);
// on the gate array itself the two signals for the level shifters are not there
check('IRIS fits a 64-pin DIP', irisIo - 2 + 6 <= 64, `${irisIo - 2} signals and 6 for power`);

// ---- what a chip has to pull low on the data bus, in mA ----
const R_PULL = 4700, C_BUS = 190e-12;      // up to 0.68 m of track is about 70 pF, the chips about 90, a card 30
const LOW = { 'pull-up': (5.25 - 0.4) / R_PULL * 1000, '74LS244 before the latches': 0.2, 'a card in the slot': 0.2, leakage: 0.1 };
const low = Object.values(LOW).reduce((a, b) => a + b);
check('data bus, the AY can pull it low', low <= 1.6, `${low.toFixed(2)} mA of 1.6 (Z80A: 1.8)`);
const rise = R_PULL * C_BUS * Math.log(5 / (5 - 2)) * 1e9;
check('data bus, the pull-ups are in time', rise < 700, `${rise.toFixed(0)} ns to a high level; an empty port has at least 700 ns`);

// ---- one line: pixel clocks of 1/7 us ----
const LINE = { picture: 256, 'right border': 54, 'front porch': 11, sync: 33, 'back porch': 40, 'left border': 54 };
const total = Object.values(LINE).reduce((a, b) => a + b);
check('line', total === 448, `${total} pixel clocks = ${total / 7} us; sync ${(33 / 7).toFixed(2)} us, blanking ${((11 + 33 + 40) / 7).toFixed(2)} us`);

// ---- Z80A at 3.5 MHz; numbers from the SGS Z8400 data sheet, Z8400A column ----
const T = 1e9 / 3.5e6, HALF = T / 2;
const MREQF = 85, RDF = 95, ADDR = 110, IORQF = 75, SETUP_M1 = 35, SETUP_MX = 50;
const LOAD = 10 + 30;                     // the bus is heavier than 50 pF: 10 ns control, 30 ns data
// 4164-15, the worst of Fujitsu MB8265-15 (data book 1982), MB8265A-15 (1984) and OKI MSM3764A-15 (1983):
// tRAC 150, tCAC 100, tRP 100, tRAH 20, tASC 0. 74LS157: 27 ns from its select (TI, 1981), 5 for the load.
const GATE = 15, MUX_AT = 40, CAS_AT = 80, LINE_TOL = 5, BUF = 18, MUX = 27 + 5, GATE_MIN = 4;
const mreqToData = 1.5 * T - MREQF - SETUP_M1;
margin('DRAM opcode fetch, by /RAS', mreqToData, GATE + 150 + BUF + LOAD);
margin('DRAM opcode fetch, by /CAS', mreqToData, GATE + CAS_AT + LINE_TOL + GATE + 100 + BUF + LOAD);
margin('DRAM row address hold', MUX_AT - LINE_TOL, 20);
margin('DRAM column address before /CAS (tASC 0)', CAS_AT - LINE_TOL + GATE_MIN, MUX_AT + LINE_TOL + MUX);
margin('DRAM precharge between fetch and refresh', HALF - 20, 100);
margin('DRAM /RAS low in refresh', T - 30, 150);
check('DRAM refresh', 128 * 23 * T / 1e6 < 2, `128 rows in at most ${(128 * 23 * T / 1e6).toFixed(2)} ms (longest instruction 23 T, one fetch each); 2 ms allowed`);
margin('EPROM 27128-25, from the address', 2 * T - ADDR - SETUP_M1, 250 + LOAD);
margin('EPROM 27128-25, from /RD (tOE 100)', 1.5 * T - RDF - SETUP_M1, 100 + 35 + LOAD);
// a PAL16L8A (25), two 74S gates, 30 for the load of the bus
margin('AY-3-8910 read (tDA 500)', 2.5 * T - IORQF - SETUP_MX, 500 + 25 + 10 + 30);
margin('AY-3-8910 write pulse (500)', 2.5 * T - 65, 500);
margin('VRAM 6264-15, one slot', 2 * 1000 / 7, 150 + 2 * 10 + 30);

// ---- the right-hand side, inside, in mm: x from the inside of the case + the wall, y from the front (HARDWARE.md, chapter 8) ----
// RESET is a 12 mm key switch (7.3 high, round cap) on a 1.6 mm board: 9.1 mm behind the wall, 10 with some room
const WALL = 2.5, RESET = { x1: WALL + 10, y0: 154, y1: 166 }, WHEEL = { x1: WALL + 3.2 + 9.5, y0: 138.5, y1: 152.5 }, JOY2 = 137.3;   // wheel: Alps RK10J12R0A0B, 14 mm; 3.2 from the wall to its centre, 9.5 to the pins
const CAP = { y0: 153.5, y1: 166.5 };                                              // the red cap is wider than the switch, but only at the wall
const LIVE = { 'the inlet and its wires': [18.5, 171.6, 40.5, 183.3], 'the mains terminal J1': [23.5, 147.2, 37, 167.3] };
const dist = (o, [x0, y0, , y1]) => Math.hypot(Math.max(0, x0 - o.x1), Math.max(0, y0 - o.y1, o.y0 - y1));
for (const k in LIVE) { const a = dist(RESET, LIVE[k]), b = dist(WHEEL, LIVE[k]); check(`RESET and volume, 8 mm from ${k}`, a >= 8 && b >= 8, `${a.toFixed(1)} and ${b.toFixed(1)} mm`); }
// the UHF modulator hangs flat under the lid, past the air slots, over the DIN sockets and the FPGA board; z from the base plate (chapter 12). The measures are in hardware/case.js; tools/make-case.js checks the whole case
const CASE = require('../hardware/case.js'), MOD = CASE.MOD, LID = CASE.ceiling(MOD.y0), SLOTS = (25 - 15) * 19.05, DIN = CASE.BOARD + 21.1, KEYS = 146.9, BACKWALL = 198.1 - WALL;
{ const g = { lid: LID - MOD.z1, 'DIN sockets': MOD.z0 - DIN, 'keyboard board': MOD.y0 - MOD.plug - KEYS, 'back wall': BACKWALL - MOD.y1, 'air slots': MOD.x0 - SLOTS };
  check('UHF modulator under the lid', Object.values(g).every((v) => v >= 0.5), Object.entries(g).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ') + ' mm'); }
check('volume between joystick 2 and RESET', WHEEL.y0 - JOY2 >= 1 && CAP.y0 - WHEEL.y1 >= 1, `${(WHEEL.y0 - JOY2).toFixed(1)} and ${(CAP.y0 - WHEEL.y1).toFixed(1)} mm`);

// ---- power at +5 V, mA: data sheet maxima at the real duty and wiring (HARDWARE.md, chapter 8) ----
// estimates: the FPGA board, the slot, and the modulator in 'light, relay, sound, RF'
const P5 = { Z80A: 200, '8 x 4164': 240, '27128': 105, 'AY-3-8910': 85, '2 x 6264': 192, 'FPGA board': 200, '74LS, 74S, PALs, delay line': 1132, picture: 109, 'light, relay, sound, RF': 178, 'pull-ups and bus': 50, 'expansion slot': 500 };
const P12 = { MC1377: 70, sound: 1, 'expansion slot': 100 };
const sum = (o) => Object.values(o).reduce((a, b) => a + b), i12 = sum(P12), i5 = sum(P5) + i12 * 12 / 5 / 0.81;       // the 12 V is made from the 5 V, at 81%
check('+12 V, TMR 3-0512', i12 < 0.8 * 250, `${i12} mA of 250 mA`);
check('+5 V, RACM30-05SK/277 at 60 degrees', i5 < 0.7 * 6000, `${i5.toFixed(0)} mA of 6000 mA`);

console.log(bad ? `\n${bad} FAILED` : '\nall sums are right');
process.exit(bad ? 1 : 0);
