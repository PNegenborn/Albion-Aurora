// The keyboard board: 81 switches on a matrix of 10 rows and 8 columns (KEYBOARD.md), the light in
// CAPS and the plug of the cable. tools/make-schematic.js draws it in KiCad.
'use strict';
const parts = [], G = 'GND', U = 19.05;
const part = (ref, lib, value, footprint, pins, more) => { parts.push({ ref, lib, value, footprint, sheet: '1 Keys', pins: Object.fromEntries(pins.map((n, i) => [i + 1, n])), ...more }); };

// pin for pin the same as J3 on the main board
part('J1', 'Connector_Generic:Conn_02x10_Odd_Even', 'Main board', 'Connector_IDC:IDC-Header_2x10_P2.54mm_Vertical',
  [...Array.from({ length: 10 }, (_, i) => 'KROW' + i), ...Array.from({ length: 8 }, (_, i) => 'KC' + i), 'CAPSLED', G]);

// ---- where the keys are: [legend, width] from left to right, in key widths of 19.05 mm ----
const keys = []; const row = (y, x, list) => { for (const k of list) { const [name, w] = Array.isArray(k) ? k : [k, 1]; keys.push({ name, x: x + w / 2, y: y + 0.5, w }); x += w; } };
const pad = (l) => l.map((k) => (Array.isArray(k) ? ['KP ' + k[0], k[1]] : 'KP ' + k));
row(-0.25, 0, ['F1', 'F2', 'F3', 'F4', 'F5'].map((k) => [k, 1.5]));
row(1, 0, ['ESC', ...'1234567890-=', ['DEL', 2]]);                          row(1, 19.25, pad([...'789-']));
row(2, 0, [['TAB', 1.5], ...'QWERTYUIOP[]', ['RETURN', 1.5]]);              row(2, 19.25, pad([...'456+']));
row(3, 0, [['CTRL', 1.5], ['CAPS', 1.5], ..."ASDFGHJKL;'#"]);               row(3, 19.25, pad([...'123', 'ENTER']));
row(4, 0, [['SHIFT', 1.5], ...'\\ZXCVBNM,./', ['SHIFT', 2.5]]);             row(4, 16.5, ['↑']); row(4, 19.25, [...pad([['0', 2], '.']), 'TR']);
row(5, 2.5, [['AURORA', 1.5], ['SPACE', 8]]);                               row(5, 15.5, ['←', '↓', '→']);

// ---- the matrix: row by row, bit 0 first ----
const MATRIX = [[...'12345678'], ['9', '0', '-', '=', 'DEL', 'ESC', 'TAB', '['], [...'QWERTYUI'], ['O', 'P', ']', 'RETURN', ...'ASDF'], [..."GHJKL;'#"], [...'\\ZXCVBNM'],
  [',', '.', '/', 'F1', 'F2', 'F3', 'F4', 'F5'], pad([...'01234567']), [...pad(['8', '9', '.', 'ENTER', '+', '-']), 'CAPS', 'TR'], ['SPACE', '↑', '↓', '←', '→', 'SHIFT', 'CTRL', 'AURORA']];

let n = 0;
MATRIX.forEach((r, ry) => r.forEach((name, cx) => {
  const here = keys.filter((k) => k.name === name); if (!here.length) throw new Error('no key ' + name);
  here.forEach((k, second) => {
    k.done = true; const fp = [1, 1.5, 2].includes(k.w) ? k.w : 1;           // wider ones: the same switch, the plate holds the stabiliser
    // at: the middle of the key in mm, from the top left corner of the key block. Pin 1 is 2.54 mm right of it and 5.08 mm up
    part('S' + ++n, 'Switch:SW_Push', name.replace('\\', '\\\\'), `Button_Switch_Keyboard:SW_Cherry_MX_${fp.toFixed(2)}u_Plate`, ['KROW' + ry, 'KC' + cx], { at: [k.x * U, (k.y + 0.25) * U], w: k.w, cell: [cx, ry + (second ? 1 : 0)], name });
  });
}));
if (keys.some((k) => !k.done)) throw new Error('not in the matrix: ' + keys.filter((k) => !k.done).map((k) => k.name));

// the light shines through the cap; its 270 ohms are on the main board. LED: pin 1 is the cathode
const caps = keys.find((k) => k.name === 'CAPS');
part('D1', 'Device:LED', 'green 3 mm', 'LED_THT:LED_D3.0mm', [G, 'CAPSLED'], { at: [caps.x * U, (caps.y + 0.25) * U + 5.08], w: 0 });
// where the board is held, in the same millimetres: the corners, the gap left of the cursor keys, and two between the keys
const HOLES = [[-4.5, 3], [-4.5, 114], [447.4, 3], [447.4, 114], [325.8, 52.4], [220, 7], [262, 109.5]];
HOLES.forEach((at, i) => part('H' + (i + 1), 'Mechanical:MountingHole', 'M3', 'MountingHole:MountingHole_3.2mm_M3', [], { at, w: 0 }));
// the plug hangs under the board, right of F5, and opens to the back: from there the cable goes down to the main board
parts[0].footprint = 'Connector_IDC:IDC-Header_2x10_P2.54mm_Horizontal'; parts[0].at = [171.5, 10]; parts[0].w = 0;
// the outline. The step at the right is for the front joystick socket, which stands higher than this board hangs
const OUTLINE = [[-9, -3], [451.9, -3], [451.9, 38], [441.4, 38], [441.4, 84], [451.9, 84], [451.9, 121], [-9, 121]];
['CAPSLED', G].forEach((k, i) => part('#FLG' + (i + 1), 'power:PWR_FLAG', 'PWR_FLAG', '', [k]));

module.exports = { parts, MATRIX, OUTLINE, name: 'keyboard', title: 'keyboard board' };
