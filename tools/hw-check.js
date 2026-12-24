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
check('IRIS does not fit a 40-pin DIP', irisIo > 38, `${irisIo} signals, without power`);

// ---- one line: pixel clocks of 1/7 us ----
const LINE = { picture: 256, 'right border': 54, 'front porch': 11, sync: 33, 'back porch': 40, 'left border': 54 };
const total = Object.values(LINE).reduce((a, b) => a + b);
check('line', total === 448, `${total} pixel clocks = ${total / 7} us; sync ${(33 / 7).toFixed(2)} us, blanking ${((11 + 33 + 40) / 7).toFixed(2)} us`);

// ---- Z80A at 3.5 MHz; numbers from the SGS Z8400 data sheet, Z8400A column ----
const T = 1e9 / 3.5e6, HALF = T / 2;
const MREQF = 85, RDF = 95, ADDR = 110, IORQF = 75, SETUP_M1 = 35, SETUP_MX = 50;
const LOAD = 10 + 30;                     // the bus is heavier than 50 pF: 10 ns control, 30 ns data
// 4164-15, the slowest we accept: tRAC 150, tCAC 100, tRP 100, tRAH 20
const GATE = 15, MUX_AT = 40, CAS_AT = 60, LINE_TOL = 5, BUF = 18;
const mreqToData = 1.5 * T - MREQF - SETUP_M1;
margin('DRAM opcode fetch, by /RAS', mreqToData, GATE + 150 + BUF + LOAD);
margin('DRAM opcode fetch, by /CAS', mreqToData, GATE + CAS_AT + LINE_TOL + GATE + 100 + BUF + LOAD);
margin('DRAM row address hold', MUX_AT - LINE_TOL, 20);
margin('DRAM precharge between fetch and refresh', HALF - 20, 100);
margin('DRAM /RAS low in refresh', T - 30, 150);
check('DRAM refresh', 128 * 23 * T / 1e6 < 2, `128 rows in at most ${(128 * 23 * T / 1e6).toFixed(2)} ms (longest instruction 23 T, one fetch each); 2 ms allowed`);
margin('EPROM 27128-25, from the address', 2 * T - ADDR - SETUP_M1, 250 + LOAD);
margin('EPROM 27128-25, from /RD (tOE 100)', 1.5 * T - RDF - SETUP_M1, 100 + 35 + LOAD);
margin('AY-3-8910 read (tDA 500)', 2.5 * T - IORQF - SETUP_MX, 500 + 35 + 30);
margin('AY-3-8910 write pulse (500)', 2.5 * T - 65, 500);
margin('VRAM 6264-15, one slot', 2 * 1000 / 7, 150 + 2 * 10 + 30);

// ---- power at +5 V, mA, on the high side; estimates ----
const P5 = { Z80A: 200, '8 x 4164': 360, '27128': 100, 'AY-3-8910': 85, '2 x 6264': 110, 'FPGA module': 500, '74LS and PALs': 900, 'light, relay, sound, RF': 150, 'expansion slot': 500 };
const i5 = Object.values(P5).reduce((a, b) => a + b);
check('+5 V', i5 < 0.7 * 6000, `${i5} mA of 6000 mA`);

console.log(bad ? `\n${bad} FAILED` : '\nall sums are right');
process.exit(bad ? 1 : 0);
