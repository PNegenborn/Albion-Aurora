// The main board, chip by chip: what is on every pin. See HARDWARE.md.
// tools/make-schematic.js draws it in KiCad. '-' = not connected.
'use strict';
const fs = require('fs'), path = require('path');
const parts = [];
const V = '+5V', G = 'GND', range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const dip = (n) => `Package_DIP:DIP-${n}_W${n >= 28 ? '15.24' : '7.62'}mm_Socket`;
let sheet = '';
// pins: a list from pin 1 on, or { pin: net }
const part = (ref, lib, value, footprint, pins) => { parts.push({ ref, lib, value, footprint, sheet, pins: Array.isArray(pins) ? Object.fromEntries(pins.map((n, i) => [i + 1, n])) : pins }); };
const ic = (ref, lib, value, pins) => { if (pins.length % 2) throw new Error(ref); part(ref, lib, value, dip(pins.length), pins); };
let nr = 0, nc = 0;
const res = (value, a, b) => part('R' + ++nr, 'Device:R', value, 'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal', [a, b]);
const cap = (value, a, b) => part('C' + ++nc, 'Device:C', value, 'Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P5.00mm', [a, b]);
const elco = (value, a, b) => part('C' + ++nc, 'Device:C_Polarized', value, 'Capacitor_THT:CP_Radial_D10.0mm_P5.00mm', [a, b]);

// ---------------------------------------------------------------- 1
sheet = '1 Processor and clock';
ic('U1', 'CPU:Z84C00xxP', 'Z80A', ['A11', 'A12', 'A13', 'A14', 'A15', 'ZCLK', 'D4', 'D3', 'D5', 'D6', V, 'D2', 'D7', 'D0', 'D1', '/INT', '/NMI', '/HALT', '/MREQ', '/IORQ',
  '/RD', '/WR', '/BUSAK', '/WAIT', '/BUSRQ', '/RESET', '/M1', '/RFSH', G, 'A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9', 'A10']);
part('X1', 'Oscillator:CXO_DIP14', '14.000 MHz', 'Oscillator:Oscillator_DIP-14', { 1: '-', 7: G, 8: 'OSC14', 14: V });
// a clock on CLKIN while the reset lasts sets the flip-flop, and that takes the place of the oscillator
ic('U2', '74xx:74HCT00', '74HCT00', ['CLKIN', 'RESETH', 'CKARM', 'OSC14', 'INTSEL', 'CK1', G, 'CK2', 'CLKIN', 'EXTSEL', 'CLK14', 'CK1', 'CK2', V]);
ic('U3', '74xx:74LS74', '74HCT74', ['/POR', V, 'CKARM', V, 'EXTSEL', 'INTSEL', G, '-', '-', V, G, G, V, V]);
ic('U4', '74xx:74LS163', '74HC163', [V, 'CLK14', G, G, G, G, V, G, V, V, '-', 'Q1M75', 'Q3M5', '-', '-', V]);
ic('U5', '74xx:74HC04', '74HC04', ['Q3M5', 'ZCLKD', 'Q3M5', 'SLOTCLKD', 'Q1M75', 'AYCLK', G, '-', G, '-', G, '-', G, V]);
res('33', 'ZCLKD', 'ZCLK'); res('33', 'SLOTCLKD', 'SLOTCLK');
res('10k', V, '/POR'); cap('100n', '/POR', G); part('D1', 'Device:D', '1N4148', 'Diode_THT:D_DO-35_SOD27_P7.62mm_Horizontal', [V, '/POR']);
res('10k', 'CLKIN', G);
// reset: 200 ms after the supply is right and the FPGA says it has its program
ic('U6', 'Power_Supervisor:TL7705A', 'TL7705A', ['REF', 'CDONE', 'CT', G, '/RESET', '-', V, V]);
cap('100n', 'REF', G); elco('15u', 'CT', G); res('10k', 'CDONE', G); res('2k2', V, '/RESET');
part('J1', 'Connector_Generic:Conn_01x02', 'CDONE (PGM1 pin 5)', 'Connector_PinHeader_2.54mm:PinHeader_1x02_P2.54mm_Vertical', ['CDONE', G]);
// the RESET button: an NMI, and bit 7 of port 0
part('J2', 'Connector_Generic:Conn_01x02', 'RESET button', 'Connector_PinHeader_2.54mm:PinHeader_1x02_P2.54mm_Vertical', ['BTNSW', G]);
res('2k2', V, 'BTN'); res('100', 'BTN', 'BTNSW'); elco('10u', 'BTN', G);
ic('U7', '74xx:74LS14', '74LS14', ['BTN', 'PRESSED', 'PRESSED', '/PRESSED', '/RESET', 'RESETH', G, '-', G, '-', G, '-', G, V]);
ic('U8', '74xx:74LS07', '74LS07', ['/PRESSED', '/NMI', '/FINT', '/INT', 'CAPS', 'CAPSLED', G, '-', G, '-', G, '-', G, V]);
res('2k2', V, '/NMI'); res('1k', V, '/INT'); res('270', V, 'CAPSLED');
for (const n of ['/WAIT', '/BUSRQ', '/MREQ', '/IORQ', '/RD', '/WR']) res('4k7', V, n);
for (let i = 0; i < 8; i++) res('4k7', V, 'D' + i);
// buffers: the Z80 can pull only 1.8 mA low. And the video signals for the slot.
ic('U9', '74xx:74LS244', '74LS244', [G, '/RD', 'PCLK', '/WR', 'CSYNC', 'FHSYNC', '-', 'FVSYNC', '-', G, G, 'VSYNC', G, 'HSYNC', 'FCSYNC', '/WRB', 'FPCLK', '/RDB', G, V]);

// ---------------------------------------------------------------- 2
sheet = '2 Memory';
ic('U10', '74xx:74LS04', '74LS04', ['/MREQ', 'RASH', 'LB0', '/LB0', 'A0', '/A0', G, '-', G, '-', G, '-', G, V]);
ic('U11', '74xx:74LS04', '74S04', ['RASH', '/RASD', G, '-', G, '-', G, '-', G, '-', G, '-', G, V]);
ic('U12', 'albion:DELAY_100', 'DDU7-100', ['RASH', '-', '-', 'MUXS', '-', 'D80', G, '-', '-', '-', '-', '-', '-', V]);
ic('U13', '74xx:74LS00', '74LS00', ['D80', 'CASEN', '/CASD', G, G, '-', G, '-', G, G, '-', G, G, V]);
res('33', '/RASD', '/RAS'); res('33', '/CASD', '/CAS'); res('33', '/WR', '/DWE'); res('1k', V, 'PIN1');
const mux = (ref, n) => ic(ref, '74xx:74LS157', '74LS157', ['MUXS', `A${n}`, `A${n + 8}`, `MAD${n}`, `A${n + 1}`, `A${n + 9}`, `MAD${n + 1}`, G, `MAD${n + 2}`, `A${n + 10}`, `A${n + 2}`, `MAD${n + 3}`, `A${n + 11}`, `A${n + 3}`, G, V]);
mux('U14', 0); mux('U15', 4);
for (let i = 0; i < 8; i++) res('33', 'MAD' + i, 'MA' + i);
// pin 1: refresh on the MB8265 (must be high), nothing on the MSM3764A
for (let i = 0; i < 8; i++) ic('U' + (16 + i), 'Memory_RAM:MK4164N', '4164-15', ['PIN1', 'D' + i, '/DWE', '/RAS', 'MA0', 'MA2', 'MA1', V, 'MA7', 'MA5', 'MA4', 'MA3', 'MA6', 'RQ' + i, '/CAS', G]);
const buf = (ref, value, oe, i, o) => ic(ref, '74xx:74LS244', value, [oe, i[0], o[7], i[1], o[6], i[2], o[5], i[3], o[4], G, i[4], o[3], i[5], o[2], i[6], o[1], i[7], o[0], oe, V]);
buf('U24', '74LS244', '/RAMOE', range(8, (i) => 'RQ' + i), range(8, (i) => 'D' + i));
ic('U25', 'Memory_EPROM:27128', '27128-25', [V, 'A12', 'A7', 'A6', 'A5', 'A4', 'A3', 'A2', 'A1', 'A0', 'D0', 'D1', 'D2', G, 'D3', 'D4', 'D5', 'D6', 'D7', G, 'A10', '/ROMCS', 'A11', 'A9', 'A8', 'A13', V, V]);
ic('U26', 'Logic_Programmable:PAL16L8', 'PAL16L8A (memory)', ['A14', 'A15', '/MREQ', '/RD', '/RFSH', 'ROMON', 'EXPON', '/PRESENT', G, G, G, '-', '-', '-', '-', 'CASEN', '/RAMOE', '/EXPROM', '/ROMCS', V]);

// ---------------------------------------------------------------- 3
sheet = '3 Ports and sound';
ic('U27', 'Logic_Programmable:PAL16L8', 'PAL16L8A (ports)', ['A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', '/IORQ', G, '/M1', '-', '/PSTSEL', '/PRDSEL', '/CASSEL', '/AYSEL', '/KBDSEL', '/SYSSEL', '/IRISCS', V]);
const or = (ref, l) => ic(ref, '74xx:74LS32', '74LS32', [l[0], l[1], l[2], l[3], l[4], l[5], G, l[8], l[6], l[7], l[11], l[9], l[10], V]);
or('U28', ['/SYSSEL', '/WRB', '/WSYS', '/KBDSEL', '/WRB', '/WKBD', '/CASSEL', '/WRB', '/WCAS', '/PRDSEL', '/WRB', '/WPRD']);
or('U29', ['/SYSSEL', '/RDB', '/RSYS', '/KBDSEL', '/RDB', '/RKBD', '/CASSEL', '/RDB', '/RCAS', '/PRDSEL', '/RDB', '/RPRD']);
or('U30', ['/PSTSEL', '/WRB', '/WPST', G, G, '-', G, G, '-', G, G, '-']);
buf('U31', '74LS244', G, range(8, (i) => 'D' + i), range(8, (i) => 'LB' + i));     // the data bus for the latches
ic('U32', '74xx:74LS175', '74LS175', ['/RESET', '-', 'ROMON', '/LB0', 'LB1', '-', 'EXPON', G, '/WSYS', 'CAPS', '-', 'LB2', G, '-', '-', V]);
ic('U33', '74xx:74LS175', '74LS175', ['/RESET', 'KR0', '-', 'LB0', 'LB1', '-', 'KR1', G, '/WKBD', 'KR2', '-', 'LB2', 'LB3', '-', 'KR3', V]);
ic('U34', '74xx:74LS74', '74LS74', ['/RESET', 'LB0', '/WCAS', V, 'CASOUT', '-', G, '-', 'MOTOR', V, '/WCAS', 'LB1', '/RESET', V]);
ic('U35', '74xx:74LS374', '74LS374', [G, 'PD0', 'LB0', 'LB1', 'PD1', 'PD2', 'LB2', 'LB3', 'PD3', G, '/WPRD', 'PD4', 'LB4', 'LB5', 'PD5', 'PD6', 'LB6', 'LB7', 'PD7', V]);
ic('U36', '74xx:74LS123', '74LS123', [G, '/WPST', V, '/PSTROBE', '-', '-', '-', G, V, G, V, '-', '-', 'OSC', 'OSRC', V]);
res('10k', V, 'OSRC'); cap('470p', 'OSRC', 'OSC');
buf('U37', '74LS244', '/RSYS', ['ROMON', 'EXPON', V, V, V, V, '/PRESENT', '/PRESSED'], range(8, (i) => 'D' + i));
buf('U38', '74LS244', '/RKBD', range(8, (i) => 'KC' + i), range(8, (i) => 'D' + i));
ic('U39', '74xx:74LS125', '74LS125', ['/RCAS', 'EAR', 'D7', '/RPRD', 'BUSY', 'D0', G, '-', G, V, '-', G, V, V]);
ic('U40', '74xx:74LS145', '74LS145', [...range(7, (i) => 'KROW' + i), G, 'KROW7', 'KROW8', 'KROW9', 'KR3', 'KR2', 'KR1', 'KR0', V]);
for (let i = 0; i < 8; i++) res('4k7', V, 'KC' + i);
res('4k7', V, '/PRESENT'); res('4k7', V, 'BUSY');
part('J3', 'Connector_Generic:Conn_02x10_Odd_Even', 'Keyboard board', 'Connector_IDC:IDC-Header_2x10_P2.54mm_Vertical', [...range(10, (i) => 'KROW' + i), ...range(8, (i) => 'KC' + i), 'CAPSLED', G]);
part('J4', 'Connector_Generic:Conn_02x18_Top_Bottom', 'PRINTER (Centronics)', 'albion:Centronics-36_A-57-36FR', ['/PSTROBE', ...range(8, (i) => 'PD' + i), '-', 'BUSY', '-', '-', '-', '-', G, '-', '-', ...range(12, () => G), '/PINIT', '-', G, '-', '-', G]);
res('4k7', V, '/PINIT');
// BC1 = (write and A0 = 0) or (read and A0 = 1), when the AY is meant; BDIR = write
ic('U41', '74xx:74LS02', '74LS02', ['AYW', '/WRB', 'A0', 'AYR', '/RD', '/A0', G, '/AYSEL', '/WR', 'BDIR', G, G, '-', V]);
ic('U42', '74xx:74LS02', '74S02', ['/AYBC', 'AYW', 'AYR', 'BC1', '/AYSEL', '/AYBC', G, G, G, '-', G, G, '-', V]);
const joy = (p, i) => (i < 6 ? `${p}${i}` : '-');
ic('U43', 'albion:AY-3-8910', 'AY-3-8910', [G, '-', 'AYB', 'AYA', '-', ...range(8, (i) => joy('JB', 7 - i)), ...range(8, (i) => joy('JA', 7 - i)), 'AYCLK', '/RESET', G, V, '-', 'BDIR', V, 'BC1', ...range(8, (i) => 'D' + (7 - i)), 'AYC', '-', V]);
for (const [r, p, n] of [['J5', 'JA', 1], ['J6', 'JB', 2]]) part(r, 'Connector:DE9_Pins_MountingHoles', `Joystick ${n}`, 'Connector_Dsub:DSUB-9_Pins_Horizontal_P2.77x2.84mm_EdgePinOffset7.70mm_Housed_MountingHolesOffset9.12mm', { 1: p + 0, 2: p + 1, 3: p + 2, 4: p + 3, 5: '-', 6: p + 4, 7: V, 8: G, 9: p + 5, SH: G });   // the shell is ground

// ---------------------------------------------------------------- 4
sheet = '4 IRIS';
// the four cables; the pins of the FPGA come from hardware/iris/iris_olimex.pcf
const plugs = range(4, () => range(40, (i) => (i === 0 ? V : i === 2 || i === 4 ? '+3V3' : i === 5 ? '-' : i % 2 ? G : '-')));
const board = (s) => { const m = /^(\w+?)(?:\[(\d+)\])?$/.exec(s), i = m[2];
  return { vd: 'FVD' + i, va: 'VA' + i, vwe_n: '/VWE' + i, voe_n: '/VOE', vd_dir: 'VDDIR', d: 'FD' + i, a: 'FA' + i, cs_n: '/FCS', rd_n: '/FRD', wr_n: '/FWR', clk14: 'FCLK14', rst_n: '/FRESET',
    int_n: '/FINT', d_dir: 'DDIR', rgb: 'RGB' + i, hsync_n: 'FHSYNC', vsync_n: 'FVSYNC', csync_n: 'FCSYNC', pclk: 'FPCLK' }[m[1]]; };
let ext = 0; const fpga = [];
for (const l of fs.readFileSync(path.join(__dirname, '..', 'iris', 'iris_olimex.pcf'), 'utf8').split(/\r?\n/)) {
  const e = /^# EXT(\d)/.exec(l); if (e) ext = +e[1];
  const s = /^set_io (\S+)\s+\S+\s+# contact (\d+)/.exec(l); if (s) { plugs[ext - 1][s[2] - 1] = board(s[1]); fpga.push({ signal: s[1], ref: 'J' + (6 + ext), pin: s[2] }); }
}
for (let i = 0; i < 4; i++) part('J' + (7 + i), 'Connector_Generic:Conn_02x20_Odd_Even', `EXT${i + 1} (Olimex iCE40HX8K-EVB)`, 'Connector_PinHeader_1.27mm:PinHeader_2x20_P1.27mm_Vertical', plugs[i]);
// 74LVC245 on 3.3 V; A to B when DIR is high
const lvc = (ref, dir, a, b) => ic(ref, '74xx:74LS245', '74LVC245A', [dir, ...a, G, ...b.slice().reverse(), G, '+3V3']);
lvc('U44', 'DDIR', range(8, (i) => 'FD' + i), range(8, (i) => 'D' + i));
lvc('U45', 'VDDIR', range(8, (i) => 'FVD' + i), range(8, (i) => 'VD' + i));
lvc('U46', 'VDDIR', range(8, (i) => 'FVD' + (i + 8)), range(8, (i) => 'VD' + (i + 8)));
lvc('U47', '+3V3', ['A0', 'A1', '/IRISCS', '/RD', '/WR', 'CLK14', '/RESET', G], ['FA0', 'FA1', '/FCS', '/FRD', '/FWR', 'FCLK14', '/FRESET', '-']);
res('4k7', 'DDIR', G); res('4k7', 'VDDIR', G);              // until the FPGA has its program
const vram = (ref, n) => { const d = (i) => 'VD' + (i + n * 8); ic(ref, 'Memory_RAM:HY6264AxP', n ? '6264-15 (odd)' : '6264-15 (even)', ['-', 'VA12', 'VA7', 'VA6', 'VA5', 'VA4', 'VA3', 'VA2', 'VA1', 'VA0', d(0), d(1), d(2), G, d(3), d(4), d(5), d(6), d(7), G, 'VA10', '/VOE', 'VA11', 'VA9', 'VA8', V, '/VWE' + n, V]); };
vram('U48', 0); vram('U49', 1);

// ---------------------------------------------------------------- 5
sheet = '5 Slot and supply';
part('J11', 'Connector_Generic:Conn_02x25_Row_Letter_First', 'EXPANSION', 'albion:Edge_2x25_P2.54mm', {
  ...Object.fromEntries([V, G, ...range(16, (i) => 'A' + i), '/M1', '/RFSH', '/HALT', '/BUSRQ', '/BUSAK', 'SOUNDIN', '+12V'].map((n, i) => ['a' + (i + 1), n])),
  ...Object.fromEntries(['SLOTCLK', G, ...range(8, (i) => 'D' + i), '/MREQ', '/IORQ', '/RD', '/WR', '/WAIT', '/INT', '/NMI', '/RESET', '/EXPROM', '/PRESENT', 'HSYNC', 'VSYNC', 'PCLK', G, 'CLKIN'].map((n, i) => ['b' + (i + 1), n])) });
part('J12', 'Connector_Generic:Conn_01x06', 'Supply', 'Connector_JST:JST_VH_B6P-VH_1x06_P3.96mm_Vertical', [V, V, G, G, '+12V', G]);
elco('1000u', V, G); elco('220u', V, G); elco('220u', '+12V', G); elco('47u', '+3V3', G);

// ---------------------------------------------------------------- 6
sheet = '6 Picture';
let nq = 0, nl = 0;
const npn = (value, c, b, e) => part('Q' + ++nq, 'Transistor_BJT:' + value, value, 'Package_TO_SOT_THT:TO-92_Wide', [c, b, e]);
const coil = (value, a, b) => part('L' + ++nl, 'Device:L', value, 'Inductor_THT:L_Axial_L12.0mm_D5.0mm_P15.24mm_Horizontal_Fastron_MISC', [a, b]);
const trim = (ref, value, a, w, b) => part(ref, 'Device:R_Potentiometer_Trim', value, 'Potentiometer_THT:Potentiometer_Piher_PT-10-V10_Vertical', [a, w, b]);
// a quiet +5 V of its own for the picture: noise on it would be seen
coil('22u', V, 'V5A'); elco('220u', 'V5A', G);
// the levels of a 74HCT output are 0 and 5 V sharp; those of the FPGA (3.3 V) and of 74LS are not
ic('U50', '74xx:74LS244', '74HCT244', [G, 'RGB0', '-', 'RGB1', 'CSYNCB', 'RGB2', 'VR1', 'RGB3', 'VR0', G, 'RGB4', 'VG1', 'RGB5', 'VG0', 'CSYNC', 'VB1', G, 'VB0', G, 'V5A']);
// two bits become four levels: 0, 0.23, 0.47 and 0.7 V in 75 ohms. A follower drives the cable
[['R', 1], ['G', 2], ['B', 3]].forEach(([c, pin]) => {
  res('1k', 'V' + c + '1', c + 'MIX'); res('2k', 'V' + c + '0', c + 'MIX'); res('1k', 'V5A', c + 'MIX'); res('430', c + 'MIX', G);
  npn('BC547', 'V5A', c + 'MIX', c + 'OUT'); res('470', c + 'OUT', G); res('75', c + 'OUT', c + 'DIN');
  res('390', c + 'OUT', c + 'DIV'); res('1k', c + 'DIV', G); elco('22u', c + 'ENC', c + 'DIV');         // 1 V for the encoder
});
res('330', 'CSYNCB', 'SYNCDIN');                    // about 1 V in 75 ohms, TTL in a TTL monitor
part('J13', 'Connector:DIN-6', 'RGB', 'albion:DIN-6_SDS-60J', ['RDIN', 'GDIN', 'BDIN', 'SYNCDIN', G, '-']);
// PAL: the circuit of the data sheet, pin 20 open. The chroma filter is one coil instead of a TOKO transformer
part('U51', 'albion:MC1377', 'MC1377P', dip(20), ['RAMP', 'CSYNCB', 'RENC', 'GENC', 'BENC', 'YOUT', 'VCLAMP', 'YIN', 'CVBS', 'CHIN', 'BYCL', 'RYCL', 'CHOUT', '+12V', G, 'VREF8', 'XIN', 'XOUT', 'QUAD', '-']);
res('56k', 'VREF8', 'RAMP'); part('C' + ++nc, 'Device:C', '1n 5%', 'Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P5.00mm', ['RAMP', G]);
cap('100n', 'VREF8', G); cap('10n', 'VCLAMP', G); cap('100n', 'BYCL', G); cap('100n', 'RYCL', G); cap('10n', 'QUAD', G); elco('100u', '+12V', G);
part('Y1', 'Device:Crystal', '4.433619 MHz', 'Crystal:Crystal_HC49-U_Vertical', ['XIN', 'XTRIM']); part('CT1', 'Device:C_Trim', '5-30p', 'Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P5.00mm', ['XTRIM', G]);
cap('220p', 'XIN', 'XOUT'); cap('220p', 'XOUT', G);
cap('1n', 'CHOUT', 'CH1'); res('1k8', 'CH1', 'CH2'); coil('22u', 'CH2', G); cap('33p', 'CH2', G); part('CT2', 'Device:C_Trim', '5-30p', 'Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P5.00mm', ['CH2', G]); res('8k2', 'CH2', G); cap('1n', 'CH2', 'CHIN');
// the colour comes 150 ns late out of that filter, so the brightness waits as long
res('1k', 'YOUT', 'Y0'); cap('22p', 'Y0', G); coil('47u', 'Y0', 'Y1'); cap('47p', 'Y1', G); coil('47u', 'Y1', 'Y2'); cap('47p', 'Y2', G); coil('47u', 'Y2', 'YIN'); cap('22p', 'YIN', G); res('1k1', 'YIN', G);
res('150', 'CVBS', G); elco('470u', 'CVBS', 'CVAC'); res('68', 'CVAC', 'CVOUT'); res('10k', 'CVAC', G);
part('J14', 'Connector:Conn_Coaxial', 'VIDEO', 'albion:Phono_RCJ-01x', ['CVOUT', G]);
// the UHF modulator is a bought box with its own TV socket: 5 V, picture, sound. Level and bias to be set for the type
res('470', 'CVBS', 'MODA'); trim('RV1', '1k', 'MODA', 'MODW', G); part('C' + ++nc, 'Device:C', '100u bipolar', 'Capacitor_THT:CP_Radial_D10.0mm_P5.00mm', ['MODW', 'MODVID']); trim('RV2', '10k', 'V5A', 'MODB', G); res('1k', 'MODB', 'MODVID');
part('J15', 'Connector_Generic:Conn_01x04', 'UHF modulator', 'Connector_PinHeader_2.54mm:PinHeader_1x04_P2.54mm_Vertical', ['V5A', G, 'MODVID', 'MODSND']);
// ---------------------------------------------------------------- 7
sheet = '7 Sound and cassette';
// the AY outputs are current sources: 1 k each, then mixed with SOUNDIN of the slot
for (const c of 'ABC') { res('1k', 'AY' + c, G); res('10k', 'AY' + c, 'MIX'); }
elco('1u', 'SNDAC', 'SOUNDIN'); res('10k', 'SNDAC', 'MIX'); res('100k', 'SNDAC', G); cap('2n2', 'MIX', G);
res('1k', '+12V', 'V12S'); elco('100u', 'V12S', G);
elco('1u', 'SB', 'MIX'); res('100k', 'V12S', 'SB'); res('100k', 'SB', G); npn('BC547', 'V12S', 'SB', 'SE'); res('10k', 'SE', G);
elco('10u', 'SE', 'SND'); res('100k', 'SND', G);
res('1k', 'SND', 'HIFI'); part('J16', 'Connector:DIN-5_180degree', 'HI-FI', 'albion:DIN-5_SDS-50J', ['HIFI', G, 'HIFI', '-', '-']);   // a 3-pin plug fits a 5-pin socket
trim('RV3', '10k', 'SND', 'MODSW', G); res('1k', 'MODSW', 'MODSND');
// the speaker, with the volume wheel on the side
res('4R7', V, 'V5S'); elco('470u', 'V5S', G);
res('18k', 'SND', 'VOLT'); part('J17', 'Connector_Generic:Conn_01x03', 'VOLUME 10k log', 'Connector_PinHeader_2.54mm:PinHeader_1x03_P2.54mm_Vertical', [G, 'VOLW', 'VOLT']);
ic('U52', 'Amplifier_Audio:LM386', 'LM386N-1', ['-', G, 'VOLW', G, 'SPK', 'V5S', 'BYP', '-']);
res('100k', 'VOLW', G); elco('10u', 'BYP', G); elco('220u', 'SPK', 'SPKO'); res('10', 'SPK', 'ZOB'); cap('47n', 'ZOB', G);
part('J18', 'Connector_Generic:Conn_01x02', 'Speaker 8 ohm', 'Connector_PinHeader_2.54mm:PinHeader_1x02_P2.54mm_Vertical', ['SPKO', G]);
// EAR: hum out below 100 Hz, hiss out above 15 kHz, cut off at 0.7 V, and a comparator with hysteresis
res('1k', 'EARIN', G); cap('22n', 'EARIN', 'EAR1'); res('10k', 'EAR1', 'EARX'); res('47k', 'EARX', 'VMID'); cap('1n', 'EARX', G);
const diode = (ref, k, a) => part(ref, 'Device:D', '1N4148', 'Diode_THT:D_DO-35_SOD27_P7.62mm_Horizontal', [k, a]);
diode('D2', 'EARX', 'VMID'); diode('D3', 'VMID', 'EARX');
res('10k', V, 'VMID'); res('10k', 'VMID', G); elco('10u', 'VMID', G); res('10k', 'VMID', 'EARR'); res('1M', 'EARR', 'EAR'); res('2k2', V, 'EAR');
ic('U53', 'Comparator:LM393', 'LM393', ['EAR', 'EARX', 'EARR', G, G, 'VMID', '-', V]);
// MIC: some 20 mV. The motor relay makes and breaks the REM wire, with a snubber over it
res('22k', 'CASOUT', 'MICD'); res('150', 'MICD', G); cap('100n', 'MICD', G); elco('1u', 'MICD', 'MIC');
res('3k3', 'MOTOR', 'MB'); npn('BC337', 'COIL', 'MB', G); diode('D4', V, 'COIL');
part('K1', 'Relay:G5V-1', '5 V, 1 A contact', 'Relay_THT:Relay_SPDT_Omron_G5V-1', { 1: '-', 2: V, 5: 'REM1', 6: 'REM1', 9: 'COIL', 10: 'REM2' });
res('100', 'REM1', 'SNUB'); cap('100n', 'SNUB', 'REM2');
part('J19', 'Connector:DIN-5_180degree', 'CASSETTE', 'albion:DIN-5_SDS-50J', ['REM1', G, 'REM2', 'EARIN', 'MIC']);

sheet = '5 Slot and supply';
// to measure at
['VB0', 'VB1', 'VG0', 'VG1', 'VR0', 'VR1', 'CSYNCB', 'AYA', 'AYB', 'AYC', 'SOUNDIN', 'CASOUT', 'MOTOR', 'EAR'].forEach((n, i) => part('TP' + (i + 1), 'Connector:TestPoint', n, 'TestPoint:TestPoint_THTPad_D1.5mm_Drill0.7mm', [n]));
// a capacitor at every chip
for (const p of parts.filter((q) => /^U|^X/.test(q.ref))) cap('100n', /LVC/.test(p.value) ? '+3V3' : /MC1377/.test(p.value) ? '+12V' : /HCT244/.test(p.value) ? 'V5A' : /LM386/.test(p.value) ? 'V5S' : V, G);
for (const [i, n] of [V, G, '+12V', '+3V3', 'V5A', 'V5S'].entries()) part('#FLG' + (i + 1), 'power:PWR_FLAG', 'PWR_FLAG', '', [n]);

module.exports = { parts, fpga, name: 'aurora', title: 'main board' };
