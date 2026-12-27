// The supply board: the only board with mains on it (HARDWARE.md, chapters 8 and 15). TO BE CHECKED BY
// SOMEBODY QUALIFIED before the plug goes in. tools/make-schematic.js draws it, tools/make-supply.py makes the board.
'use strict';
const parts = [], V = '+5V', G = 'GND';
// at: where pin 1 is, in mm, in the case (x from the MAINS side seen from the back, y from the front edge), and the turn in degrees
const part = (ref, lib, value, footprint, pins, at) => parts.push({ ref, lib, value, footprint, sheet: '1 Supply', at, pins: Array.isArray(pins) ? Object.fromEntries(pins.map((n, i) => [i + 1, n])) : pins });
let nr = 0; const res = (value, a, b, x, y, up) => part('R' + ++nr, 'Device:R', value, 'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_' + (up ? 'P2.54mm_Vertical' : 'P10.16mm_Horizontal'), [a, b], [x, y, 0]);

// mains comes in behind the fuse and the double-pole switch. Mains earth does not come here: it goes to the base plate
part('J1', 'Connector:Screw_Terminal_01x02', 'MAINS 230 V, N and L', 'TerminalBlock_MetzConnect:TerminalBlock_MetzConnect_Type703_RT10N02HGLU_1x02_P9.52mm_Horizontal', ['N', 'L'], [32, 152.5, 270]);
part('PS1', 'albion:RACM30-05SK', 'RACM30-05SK/277', 'albion:RACM30-K_P12', { 1: 'N', 2: 'L', 4: G, 5: V }, [48.88, 156.84, 0]);

// 12 V from the 5 V. A coil and a capacitor on both sides keep the noise of the converter away from the logic and the picture
part('L1', 'Device:L', '10u 2A', 'Inductor_THT:L_Radial_D10.0mm_P5.00mm_Fastron_07M', [V, 'V5F'], [107.7, 160.6, 0]);
part('C1', 'Device:C_Polarized', '100u 16V', 'Capacitor_THT:CP_Radial_D8.0mm_P3.50mm', ['V5F', G], [108.3, 150.8, 0]);
part('C2', 'Device:C', '100n', 'Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P5.00mm', ['V5F', G], [100.1, 174, 270]);
part('U1', 'albion:TMR3-0512', 'TMR 3-0512', 'albion:TMR3_single', { 1: G, 2: 'V5F', 3: '-', 5: '-', 6: 'V12R', 7: G, 8: '-' }, [104.9, 176.2, 0]);
part('L2', 'Device:L', '100u 0.5A', 'Inductor_THT:L_Radial_D10.0mm_P5.00mm_Fastron_07M', ['V12R', '+12V'], [104.5, 189.2, 0]);
part('C3', 'Device:C_Polarized', '100u 25V', 'Capacitor_THT:CP_Radial_D8.0mm_P3.50mm', ['+12V', G], [115, 186.4, 0]);
part('C4', 'Device:C', '100n', 'Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P5.00mm', ['+12V', G], [113.6, 192.9, 0]);

// too high a voltage: at 5.9 V the TL431 opens, the BC327 fires the thyristor, and that shorts the 5 V. The module then stops
// and tries again. The module itself only steps in between 7.5 and 9.75 V, and the chips stand no more than 7
res('3k3 1%', V, 'REF', 53.2, 189.3); res('2k4 1%', 'REF', G, 65.6, 189.3); res('470', V, 'BASE', 78, 189.3); res('220', 'BASE', 'KAT', 91, 189.3, true);
res('47', 'FIRE', 'GATE', 53.2, 192.5); res('220', 'GATE', G, 65.6, 192.5);
part('C5', 'Device:C', '10n', 'Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P5.00mm', ['REF', G], [79, 192.5, 0]);
part('C6', 'Device:C', '100n', 'Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P5.00mm', ['GATE', G], [87, 192.5, 0]);
part('U2', 'Reference_Voltage:TL431LP', 'TL431ACLP', 'Package_TO_SOT_THT:TO-92_Inline_Wide', { 1: 'REF', 2: G, 3: 'KAT' }, [108.2, 169.8, 0]);
part('Q1', 'Transistor_BJT:BC327', 'BC327-25', 'Package_TO_SOT_THT:TO-92_Inline_Wide', { 1: 'FIRE', 2: 'BASE', 3: V }, [100, 169.8, 0]);
part('D1', 'Triac_Thyristor:TIC126', 'BT151-500R', 'Package_TO_SOT_THT:TO-220-3_Vertical', { 1: G, 2: V, 3: 'GATE' }, [100.3, 157.5, 270]);

// pin for pin the same as J12 on the main board; and the 0 V to mains earth, on one point: a wire to the earth screw of the plate, that can be taken off
part('J2', 'Connector_Generic:Conn_01x06', 'Main board', 'Connector_JST:JST_VH_B6P-VH_1x06_P3.96mm_Vertical', [V, V, G, G, '+12V', G], [121.8, 149.7, 270]);
part('J3', 'Connector_Generic:Conn_01x01', '0 V to earth', 'Connector_Pin:Pin_D1.3mm_L11.0mm', [G], [100.4, 182, 0]);
// the green light on the ridge, on two wires; pin 1 is the long leg. About 10 mA
res('270', V, 'LAMP', 97, 189.3, true);
part('J4', 'Connector_Generic:Conn_01x02', 'Green light', 'Connector_PinHeader_2.54mm:PinHeader_1x02_P2.54mm_Vertical', ['LAMP', G], [95.3, 192.6, 90]);
[[41.6, 149.6], [40.7, 167.4], [48.4, 191.1], [102.3, 150.4], [123.4, 191.1]].forEach(([x, y], i) => part('H' + (i + 1), 'Mechanical:MountingHole', 'M3 nylon', 'MountingHole:MountingHole_3.2mm_M3', [], [x, y, 0]));
['N', 'L', G, 'V5F', '+12V'].forEach((k, i) => part('#FLG' + (i + 1), 'power:PWR_FLAG', 'PWR_FLAG', '', [k]));

// a corner is cut away: the inlet and its wires are above it
const OUTLINE = [[22, 146], [126.9, 146], [126.9, 194.6], [44.2, 194.6], [44.2, 171], [22, 171]];
module.exports = { parts, OUTLINE, name: 'supply', title: 'supply board' };
