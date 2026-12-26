// The case in measures: the only place where they are written down. tools/make-case.js draws and checks it (HARDWARE.md, chapter 19).
// Millimetres. x from the MAINS side (left, seen from the back), y from the front, z up from the top of the steel base plate.
'use strict';
const U = 19.05, W = 476.25, D = 198.12, WALL = 2.5, PLATE = 1.5, FEET = 2.5;      // U: one key width
const RIDGE = 8.2 * U, STEP = 0.25 * U, SLOPE = 0.17, COS = 1 / Math.hypot(1, SLOPE);
// the outside of the lid; the inside is WALL lower, and 2 mm square to the steep step
const top = (y) => { const a = 0.9 * U + SLOPE * Math.min(y, RIDGE); return y <= RIDGE ? a : a + 0.55 * U * Math.min(1, (y - RIDGE) / STEP); };
const RISE = 0.55 * U / STEP, STEPWALL = 2, INSET = STEPWALL * Math.hypot(1, RISE) / RISE;
const ceiling = (y) => Math.min(top(D) - WALL, Math.max(0.9 * U + SLOPE * y - WALL, top(RIDGE) + (y - INSET - RIDGE) * RISE));
// the keyboard board counts from its own corner, along the slope; its back edge is at y = 145.9
const key = (x, y) => [W - 0.9 * U - x, 145.9 - (y + 3) * COS];
// The main board stands on spacers of 3, not 5: on 5 the front row of chips would touch the keyboard board. The supply board, with the
// mains on it, does stand on 5
const SPACER = 3, BOARD = SPACER + 1.6, SUPPLY = 5;                               // BOARD: top of the main board
const KEYS = { board: 12.4, spacer: 3.5, plate: 1.5, post: 12.4 - 1.6 - 5 - WALL };   // square to the slope: from the outside of the lid to the underside of the board

// ---- openings for the keys: x and row in key widths, as in manual-art.js, 0.6 mm wider than the keys' places ----
const E = 0.6 / U;
const KEYHOLES = { 'main block': [[-E, -0.25 - E], [7.5 + E, -0.25 - E], [7.5 + E, 1 - E], [15 + E, 1 - E], [15 + E, 5 + E], [12 + E, 5 + E], [12 + E, 6 + E], [2.5 - E, 6 + E], [2.5 - E, 5 + E], [-E, 5 + E]],
  'cursor keys': [[16.5 - E, 4 - E], [17.5 + E, 4 - E], [17.5 + E, 5 - E], [18.5 + E, 5 - E], [18.5 + E, 6 + E], [15.5 - E, 6 + E], [15.5 - E, 5 - E], [16.5 - E, 5 - E]],
  'number pad': [[19.25 - E, 1 - E], [23.25 + E, 1 - E], [23.25 + E, 5 + E], [19.25 - E, 5 + E]] };
const keyholes = Object.entries(KEYHOLES).map(([name, l]) => ({ name, pts: l.map(([x, r]) => key(x * U, (r + 0.25) * U)) }));

// ---- openings in the walls: middle, width, height. open: runs on down to the base plate, because that socket passes through the
// wall and the lid has to come down over it ----
const B = BOARD;
const BACK = [
  { id: 'B1', name: 'MAINS', x: 29.5, z: 27.2, w: 27.6, h: 31.5, note: 'Schurter 6220' },
  { id: 'B2', name: 'POWER', x: 72.5, z: 42, w: 19.8, h: 12.9, note: 'Marquardt 1855, on its side' },
  { id: 'B3', name: 'TV', x: 108.8, z: 27.2, d: 10, note: 'to suit the socket you buy' },
  { id: 'B4', name: 'VIDEO', x: 137.13, z: B + 6.6, w: 14, h: 14, open: true, round: true, note: 'barrel 2.9 mm outside' },
  { id: 'B5', name: 'RGB', x: 167.73, z: B + 10, d: 18, note: 'recess of 0.8 inside, 21.5 wide' },
  { id: 'B6', name: 'HI-FI', x: 199.47, z: B + 10, d: 18, note: 'the same' },
  { id: 'B7', name: 'CASSETTE', x: 235.73, z: B + 10, d: 18, note: 'the same' },
  { id: 'B8', name: 'PRINTER', x: 294.67, z: B + 7.85, w: 70, h: 18, open: true, note: 'shell 5.7 mm outside' },
  { id: 'B9', name: 'EXPANSION', x: 393.83, z: 5, w: 87, h: 14, open: true, note: 'gets a cover' }];
const RIGHT = [                                                                  // the MAINS side: here x stands for y
  { id: 'R1', name: 'joystick 1', x: 84, z: B + 6.3, w: 31.4, h: 14, open: true, note: 'height of the D socket not in a drawing' },
  { id: 'R2', name: 'joystick 2', x: 122, z: B + 6.3, w: 31.4, h: 14, open: true, note: 'the same' },
  { id: 'R3', name: 'volume', x: 145.5, z: 21.9, w: 13, h: 2, note: 'wheel of 1 mm' },
  { id: 'R4', name: 'RESET', x: 160, z: 21.9, d: 13.5, note: 'cap of 13 mm at most' }];
const LEFT = [{ id: 'L1', name: 'speaker', x: 170, z: 34.8, d: 28, grille: true, note: '19 holes of 3 mm; speaker of 28 mm' }];
// in the ridge. The air slots over the mains part are grooves of 1 mm, not holes: nothing may fall in there
const slots = Array.from({ length: 16 }, (_, i) => ({ x: W - (15 + 0.55 * i) * U, y: 176.7, w: 3, h: 14.3 })).map((s) => ({ ...s, blind: s.x < 108 }));
// the base plate stops short under EXPANSION: the plug of a card is 9.4 thick and reaches below the top of the plate
const NOTCH = { x0: 349.5, x1: 438.1, y: 184 };
const LAMP = { x: W - 7.85 * U, y: 174.8, w: 9.5, h: 4.8 };

// ---- what holds it together ----
// eight screws from below, never a ninth. Three of them pass through holes of the main board and hold that too
const SCREWS = [[12, 8], [160, 8], [316, 8], [464, 8], [8.5, 189], [133.5, 168], [333.5, 190], [468, 190]].map(([x, y], i) => ({ id: 'S' + (i + 1), x, y, r: 4, z: i < 5 ? 0 : BOARD }));
const keyposts = (holes) => holes.map(([x, y], i) => { const [a, b] = key(x, y); return { id: 'K' + (i + 1), x: a, y: b, r: 3.5 }; });
const MOD = { x0: 194, x1: 262, y0: 161.5, y1: 194.5, z0: 27.2, z1: 49.2, plug: 13 };  // the UHF modulator, under the lid
// it lies at the back on a ledge of the wall, between HI-FI and CASSETTE, and in front on a strip of plastic between the two posts
const LEDGE = { x0: 212, x1: 223, y0: 190.5, z0: 24.7, z1: MOD.z0 }, STRIP = { wide: 8, thick: 1.5 };
const HOLDER = [[189, 164.5], [266.5, 177]].map(([x, y], i) => ({ id: 'M' + (i + 1), x, y, r: 4, z: MOD.z0 }));
const SPEAKER = { x0: 463.7, x1: W - WALL, y0: 156, y1: 184, z0: 20.8, z1: 48.8 };
const EARTH = { x: 10, y: 148, d: 4.3, r: 5, z: 12 };                             // the screw for mains earth, used for nothing else
const FEETAT = [[22, 24], [454, 24], [238, 24], [70, 141], [300, 141], [454, 141]].map(([x, y]) => ({ x, y, r: 6 }));
module.exports = { U, W, D, WALL, PLATE, FEET, RIDGE, STEP, SLOPE, COS, top, ceiling, key, SPACER, BOARD, SUPPLY, NOTCH, KEYS, keyholes, BACK, RIGHT, LEFT, slots, LAMP, SCREWS, keyposts, MOD, LEDGE, STRIP, HOLDER, SPEAKER, EARTH, FEETAT };
