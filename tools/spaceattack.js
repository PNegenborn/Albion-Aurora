// Builds Space Attack!: draws the graphics, works out the sounds, assembles
// tapes/spaceattack/game.asm, paints the loading screen and puts it all on
// one tape (tapes/spaceattack.atb and .wav): the BASIC loader, the picture
// (a SCREEN file) and the machine code (a CODE file).
// Usage: node tools/spaceattack.js [--pictures folder]
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { assemble } = require('./asm.js');
const Aurora = require('../emu/js/aurora.js');
const Iris = require('../emu/js/iris.js');
const Tape = require('../emu/js/tape.js');

const DIR = path.join(__dirname, '..', 'tapes', 'spaceattack');
const OUT = path.join(__dirname, '..', 'tapes', 'spaceattack');

// ---------------------------------------------------------------------------
//  Drawings. A letter is a palette register of the game:
//  W white, g/G green, c/C cyan, v/V violet, p/P pink (light and dark),
//  y yellow, o orange, r red, s/S grey, A the aurora colour of the line
// ---------------------------------------------------------------------------
const INK = '.WgGcCvVpPyorsSA';
const ink = (ch) => { const i = INK.indexOf(ch); if (i < 0) throw new Error('no such ink: ' + ch); return i; };

const ALIENS = [   // top row first; 12 x 8, two steps of the walk
  [['....pppp....', '..pppppppp..', '.ppWWppWWpp.', '.ppWSppSWpp.', '.pppppppppp.', '..PpP..PpP..', '.Pp..PP..pP.', '..P......P..'],
   ['....pppp....', '..pppppppp..', '.ppWWppWWpp.', '.ppWSppSWpp.', '.pppppppppp.', '..PpP..PpP..', '..pP.PP.Pp..', '.P........P.']],
  [['.....vv.....', '..vvvvvvvv..', '.vvvWWWWvvv.', 'vvvWWSSWWvvv', 'vvvvWWWWvvvv', '.VvvvvvvvvV.', '.V.V.VV.V.V.', 'V..V.VV.V..V'],
   ['.....vv.....', '..vvvvvvvv..', '.vvvWWWWvvv.', 'vvvWWSSWWvvv', 'vvvvWWWWvvvv', '.VvvvvvvvvV.', '..V.V..V.V..', '.V..V..V..V.']],
  [['..c......c..', '...c....c...', '..cccccccc..', '.ccWSccSWcc.', 'cccccccccccc', 'cCccccccccCc', 'c.c......c.c', '...CC..CC...'],
   ['..c......c..', 'c..c....c..c', 'c.cccccccc.c', 'cccWSccSWccc', 'cccccccccccc', '.CccccccccC.', '..c......c..', '.C........C.']],
  [['...gggggg...', '.gggggggggg.', 'gggWWggWWggg', 'gggWSggSWggg', 'gggggggggggg', '..GGg..gGG..', '.GG.GGGG.GG.', 'GG........GG'],
   ['...gggggg...', '.gggggggggg.', 'gggWWggWWggg', 'gggWSggSWggg', 'gggggggggggg', '..GGg..gGG..', '.GG..GG..GG.', '..GG....GG..']],
  [['.y..yyyy..y.', '.yyyyyyyyyy.', '.yWSyyyySWy.', 'yyyyyyyyyyyy', 'yyooooooooyy', '.yyyyyyyyyy.', '..oo....oo..', '.oo......oo.'],
   ['.y..yyyy..y.', '.yyyyyyyyyy.', '.yWSyyyySWy.', 'yyyyyyyyyyyy', 'yyooooooooyy', '.yyyyyyyyyy.', '...oo..oo...', '..oo....oo..']],
];
const E16 = '................';
const pad16 = (rows, top = 0) => { const r = Array(top).fill(E16).concat(rows.map((x) => x.padEnd(16, '.'))); while (r.length < 16) r.push(E16); return r; };
let seed = 1984;
const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >>> 8) % n; };
const wreck = (n) => { const g = Array.from({ length: 16 }, () => Array(16).fill('.')); for (let i = 0; i < n; i++) { const y = 15 - Math.floor(rnd(100) * rnd(100) / 1000) - 0; const x = Math.max(0, Math.min(15, 7 + rnd(9) + rnd(9) - 8)); g[Math.max(3, y)][x] = 'yorWoy'[rnd(6)]; } for (let x = 2; x < 13; x++) if (rnd(3)) g[15][x] = 'o'; return g.map((r) => r.join('')); };
const MINI = { 0: '757', 1: '262', 3: '717', 5: '747' };
const SMALL = { '0': ['###', '#.#', '#.#', '#.#', '###'], '1': ['.#.', '##.', '.#.', '.#.', '###'], '3': ['###', '..#', '.##', '..#', '###'], '5': ['###', '#..', '###', '..#', '###'] };
const points = (s) => { const w = s.length * 4 - 1, l = (16 - w) >> 1; return pad16([0, 1, 2, 3, 4].map((y) => '.'.repeat(l) + [...s].map((c) => SMALL[c][y].replace(/#/g, 'W')).join('.')), 1); };
const bomb = (rows) => pad16(rows.map((r) => '......' + r));
const SPRITES = {
  SHIP: pad16(['.......W', '......WWW', '......WAW', '..AAAAAAAAAAA', '.AAAAAAAAAAAAA', '.AWWWWWWWWWWWA', '.AAAAAAAAAAAAA', '.sssssssssssss'], 8),
  WRECK: wreck(70), WRECK2: wreck(46),
  BULLET: pad16(['.......W', '.......W', '.......W', '.......A', '.......A', '.......A']),
  BOMB: bomb(['.r.', 'r..', '.r.', '..r', '.r.', 'r..', '.y.']), BOMB2: bomb(['.r.', '..r', '.r.', 'r..', '.r.', '..r', '.y.']),
  DART: bomb(['.o.', '.o.', 'ooo', '.o.', '.o.', '.o.', '.y.']), DART2: bomb(['.o.', '.o.', '.o.', '.o.', 'ooo', '.o.', '.y.']),
  BANG: pad16(['...o...y...o', '....o..W..o', '..y..o.W.o..y', '...y..WWW..y', 'ooo.WWWWWWW.ooo', '...y..WWW..y', '..y..o.W.o..y', '....o..W..o', '...o...y...o']),
  PUFF: pad16(['....y..y', '......o..y', '...o.yyo..o', '.....oWWy', '..y.oWWWo.y', '.....yWo', '...o..oy..o', '......y..o', '....o...y']),
  SAUCER: pad16(['.....rrrrrr', '...rrrrrrrrrr', '..rrrWWWWWWrrr', '.rryrryrryrryrr', 'rrrrrrrrrrrrrrrr', '..ooo..oo..ooo', '...o........o']),
  P50: points('50'), P100: points('100'), P150: points('150'), P300: points('300'),
};
const SHIELD = [   // 24 x 16
  '.....AAAAAAAAAAAAAA.....', '....AAAAAAAAAAAAAAAA....', '...AAAAAAAAAAAAAAAAAA...', '..AAAAAAAAAAAAAAAAAAAA..',
  '.AAAAAAAAAAAAAAAAAAAAAA.', '.AAAAAAAAAAAAAAAAAAAAAA.', '.AAAAAAAAAAAAAAAAAAAAAA.', '.AAAAAAAAAAAAAAAAAAAAAA.',
  '.AAAAAAAAAAAAAAAAAAAAAA.', '.AAAAAAAAAAAAAAAAAAAAAA.', '.AAAAAAAAAAAAAAAAAAAAAA.', '.AAAAAAAA......AAAAAAAA.',
  '.AAAAAAA........AAAAAAA.', '.AAAAAA..........AAAAAA.', '.AAAAAA..........AAAAAA.', '.AAAAAA..........AAAAAA.'];
const T8 = '........';
const LITTLE = [   // tiles 1-7: stars, the ground, a spare ship
  [T8, T8, '...S....', T8, T8, T8, T8, T8], [T8, T8, T8, T8, T8, '......s.', T8, T8],
  [T8, '.S......', T8, T8, T8, T8, '.....S..', T8], [T8, T8, T8, '....W...', T8, T8, T8, T8],
  [T8, 'AAAAAAAA', 'CCCCCCCC', T8, T8, T8, T8, T8],
  ['......WW', '......WW', '.AAAAAAA', 'AAAAAAAA', 'AAAAAAAA', 'ssssssss', T8, T8], [T8, T8, 'AAAAA...', 'AAAAAA..', 'AAAAAA..', 'ssssss..', T8, T8]];

// an 8 x 8 font, 5 or 6 pixels wide, thick uprights
const FONT = { ' ': '0000000000000000', '!': '1818181818001800', '"': '6C6C480000000000', '(': '0C18303030180C00', ')': '30180C0C0C183000', '*': '0024187E18240000', '+': '0018187E18180000', ',': '0000000000181830', '-': '0000007E00000000', '.': '0000000000181800', '/': '02060C1830604000', ':': '0018180018180000', '=': '00007E007E000000', '?': '3C660C1818001800', "'": '1818300000000000',
  0: '3C666E7666663C00', 1: '1838181818187E00', 2: '3C66060C18307E00', 3: '7E0C180C06663C00', 4: '0C1C3C6C7E0C0C00', 5: '7E607C0606663C00', 6: '1C30607C66663C00', 7: '7E060C1830303000', 8: '3C66663C66663C00', 9: '3C66663E060C3800',
  A: '183C66667E666600', B: '7C66667C66667C00', C: '3C66606060663C00', D: '786C6666666C7800', E: '7E60607C60607E00', F: '7E60607C60606000', G: '3C66606E66663E00', H: '6666667E66666600', I: '3C18181818183C00', J: '1E0C0C0C0C6C3800', K: '666C7870786C6600', L: '6060606060607E00', M: 'C6EEFED6C6C6C600', N: '66767E7E6E666600', O: '3C66666666663C00', P: '7C66667C60606000', Q: '3C6666666A6C3600', R: '7C66667C786C6600', S: '3C66603C06663C00', T: '7E18181818181800', U: '6666666666663C00', V: '66666666663C1800', W: 'C6C6C6D6FEEEC600', X: '66663C183C666600', Y: '6666663C18181800', Z: '7E060C1830607E00' };
const glyph = (c) => (FONT[c] || FONT[' ']).match(/../g).map((h) => parseInt(h, 16));

// ---- pictures to tiles ----
const tileOf = (get) => { const b = []; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x += 2) b.push(get(x, y) << 4 | get(x + 1, y)); return b; };
const fromRows = (rows, x0 = 0, y0 = 0) => tileOf((x, y) => ink((rows[y0 + y] || '')[x0 + x] || '.'));
const tiles = [fromRows([])];
for (const l of LITTLE) tiles.push(fromRows(l));
// Every alien: 2 steps x (3 shifts of 2 tiles, and the last shift as head,
// middle, tail, and tail with the head of the next one)
for (const [f1, f2] of ALIENS) for (const f of [f1, f2]) {
  const at = (x, y) => (x >= 0 && x < 12 ? ink(f[y][x]) : 0);
  for (const s of [0, 2, 4]) for (const c of [0, 8]) tiles.push(tileOf((x, y) => at(x + c - s, y)));
  for (const c of [0, 8, 16]) tiles.push(tileOf((x, y) => at(x + c - 6, y)));
  tiles.push(tileOf((x, y) => at(x + 16 - 6, y) || at(x - 6, y)));
}
if (tiles.length !== 108) throw new Error('aliens: ' + tiles.length);
const SHIELDS = 108, FONT_W = SHIELDS + 24, FONT_A = FONT_W + 64, LOGO = FONT_A + 64;
const shieldTiles = []; for (const y of [0, 8]) for (const x of [0, 8, 16]) shieldTiles.push(fromRows(SHIELD, x, y));

// the logo: 7 x 7 letters, three times as big, lit from the top left
const BIG = { S: ['.#####.', '##...##', '##.....', '.#####.', '.....##', '##...##', '.#####.'], P: ['######.', '##...##', '##...##', '######.', '##.....', '##.....', '##.....'], A: ['..###..', '.##.##.', '##...##', '##...##', '#######', '##...##', '##...##'], C: ['.#####.', '##...##', '##.....', '##.....', '##.....', '##...##', '.#####.'], E: ['#######', '##.....', '##.....', '#####..', '##.....', '##.....', '#######'], T: ['#######', '#######', '..###..', '..###..', '..###..', '..###..', '..###..'], K: ['##...##', '##..##.', '##.##..', '####...', '##.##..', '##..##.', '##...##'], '!': ['..##...', '..##...', '..##...', '..##...', '..##...', '.......', '..##...'] };
function word(s) {
  const w = s.length * 24, on = (x, y) => { if (x < 0 || y < 0 || y > 20) return false; const c = Math.floor(x / 24), k = BIG[s[c]]; return !!k && (k[Math.floor(y / 3)][Math.floor((x - c * 24) / 3)] === '#'); };
  const lines = [];
  for (let y = 0; y < 24; y++) { let r = ''; for (let x = 0; x < w; x++) r += on(x, y) ? (!on(x, y - 1) || !on(x - 1, y) ? 'W' : 'A') : (on(x - 2, y - 2) || on(x - 1, y - 1) ? 'V' : '.'); lines.push(r); }
  return lines;
}
const logoMaps = [], logoIdx = new Map();
const logoTiles = [];
for (const s of ['SPACE', 'ATTACK!']) {
  const L = word(s), map = [];
  for (let y = 0; y < 24; y += 8) for (let x = 0; x < s.length * 24; x += 8) {
    const t = fromRows(L, x, y), k = t.join();
    if (!logoIdx.has(k)) { logoIdx.set(k, logoTiles.length); logoTiles.push(t); }
    map.push(logoIdx.get(k));
  }
  logoMaps.push(map);
}
const SPR = LOGO + logoTiles.length;
const names = Object.keys(SPRITES);
const sprTiles = [];
for (const n of names) for (const [x, y] of [[0, 0], [8, 0], [0, 8], [8, 8]]) sprTiles.push(fromRows(SPRITES[n], x, y));
if (SPR + sprTiles.length > 444) throw new Error('too many tiles: ' + (SPR + sprTiles.length));

// ---------------------------------------------------------------------------
//  Sound. An effect is a list of frames: period (2 bytes, +&8000 = noise with
//  the low byte as its period), volume. A volume of 255 ends it, 254 repeats.
// ---------------------------------------------------------------------------
const per = (hz) => Math.min(4095, Math.round(1750000 / 16 / hz));
const tone = (n, hz, vol) => Array.from({ length: n }, (_, i) => [per(hz(i, n)), vol(i, n)]);
const hiss = (n, p, vol) => Array.from({ length: n }, (_, i) => [0x8000 | Math.round(p(i, n)), vol(i, n)]);
const fade = (top) => (i, n) => Math.max(0, Math.round(top * (1 - i / n)));
const SFX = {
  STEP1: tone(9, () => 73, fade(13)), STEP2: tone(9, () => 65, fade(13)), STEP3: tone(9, () => 58, fade(13)), STEP4: tone(9, () => 55, fade(13)),
  SHOT: tone(14, (i) => 1900 * Math.pow(0.84, i), fade(12)),
  HIT: hiss(14, (i) => 6 + i, fade(13)),
  CHIP: hiss(5, () => 14, fade(9)),
  BOOM: hiss(60, (i, n) => 10 + 20 * i / n, (i, n) => Math.round((i % 7 < 5 ? 15 : 10) * (1 - i / n))),
  WAIL: tone(16, (i) => 620 + 170 * Math.sin(i / 16 * 2 * Math.PI), () => 8),
  PRIZE: tone(24, (i) => [523, 659, 784, 1047][(i >> 1) & 3] * (i > 12 ? 2 : 1), fade(13)),
  // the second and third layer of the big ones, and little tunes for three voices
  ZAP: tone(12, (i) => 880 * Math.pow(0.86, i), fade(13)),
  DOWN: tone(60, (i) => 420 * Math.pow(0.955, i) * (i & 2 ? 1 : 1.12), fade(14)),
  RUMBLE: tone(60, (i) => 62 - i * 0.45 + (i & 1) * 9, fade(15)),
  WARP: tone(44, (i) => 110 * Math.pow(1.065, i) * (i & 2 ? 1.5 : 1), (i, n) => Math.round(12 * Math.sin(Math.PI * (i + 1) / (n + 1)))),
  WARP2: hiss(44, (i, n) => 30 - 28 * i / n, (i, n) => Math.round(9 * Math.sin(Math.PI * (i + 1) / (n + 1)))),
  WIN1: tone(88, (i) => [523, 659, 784, 1047, 880, 988, 1175, 1319][Math.min(7, i >> 3)], (i) => (i < 56 ? 13 - (i & 7) : Math.max(0, 14 - ((i - 56) >> 1)))),
  WIN2: tone(88, (i) => [330, 392, 523, 659, 698, 784, 988, 1047][Math.min(7, i >> 3)], (i) => (i < 56 ? 11 - (i & 7) : Math.max(0, 12 - ((i - 56) >> 1)))),
  WIN3: tone(88, (i) => [131, 131, 131, 131, 175, 196, 196, 131][Math.min(7, i >> 3)] * (i & 4 ? 1 : 0.5), (i) => (i < 56 ? 13 - (i & 3) : Math.max(0, 14 - ((i - 56) >> 1)))),
  OVER1: tone(100, (i) => [659, 622, 587, 494, 440][Math.min(4, i >> 4)] * (1 + 0.006 * Math.sin(i)), (i) => Math.max(0, i < 64 ? 13 - ((i & 15) >> 1) : 13 - ((i - 64) / 2.7 | 0))),
  OVER2: tone(100, (i) => [523, 494, 466, 415, 330][Math.min(4, i >> 4)], (i) => Math.max(0, i < 64 ? 11 - ((i & 15) >> 1) : 11 - ((i - 64) / 3.2 | 0))),
  OVER3: tone(100, (i) => [220, 208, 196, 165, 110][Math.min(4, i >> 4)] / (i & 8 ? 2 : 1), (i) => Math.max(0, i < 64 ? 14 - (i & 7) : 14 - ((i - 64) / 2.6 | 0))),
  EXTRA: tone(40, (i) => (i & 4 ? 1319 : 988), (i) => (i % 8 < 6 ? 12 : 0)),
};
const LOOPS = { WAIL: true };

// The title tune: steps of 6 frames. Per step a note, - to hold, . for silence
const NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const noteNo = (s) => { const m = /^([A-G]#?)(\d)$/.exec(s); if (!m) throw new Error('note ' + s); return (+m[2] - 1) * 12 + NOTE[m[1]] + 2; };
const chords = [['A1', 'A3 C4 E4'], ['A1', 'A3 C4 E4'], ['F1', 'F3 A3 C4'], ['G1', 'G3 B3 D4'], ['A1', 'A3 C4 E4'], ['C2', 'G3 C4 E4'], ['D2', 'F3 A3 D4'], ['E1', 'G#3 B3 E4']];
const bass = [], arp = [];
for (const [b, tri] of chords) { const t = tri.split(' '), up = b[0] + (b.length > 2 ? '#' : '') + (+b.slice(-1) + 1); bass.push(b, '-', b, up, '-', b, b, up, b, '-', b, up, '-', b, up, up); for (let i = 0; i < 16; i++) arp.push(t[[0, 1, 2, 1][i & 3]]); }
const lead = ('. . . . . . . . . . . . . . . . E5 - - - D5 - C5 - B4 - C5 - A4 - - - ' +
  'A4 - C5 - F5 - - - E5 - D5 - C5 - - - D5 - - - B4 - - - G4 - A4 - B4 - - - ' +
  'E5 - - - A5 - - - G5 - E5 - D5 - C5 - E5 - - - G5 - - - E5 - D5 - C5 - - - ' +
  'F5 - - - D5 - - - A4 - D5 - F5 - A5 - G#5 - - - E5 - - - B4 - D5 - E5 - - -').split(' ');
const tune = [lead, arp, bass].map((ch) => { if (ch.length !== 128) throw new Error('tune: ' + ch.length); return ch.map((n) => (n === '-' ? 0 : n === '.' ? 1 : noteNo(n))); });
const periods = []; for (let n = 0; n < 72; n++) periods.push(per(32.703 * Math.pow(2, n / 12)));

// ---------------------------------------------------------------------------
//  The include file for the game
// ---------------------------------------------------------------------------
const hex = (n) => '&' + n.toString(16).toUpperCase().padStart(2, '0');
const dbs = (a, n = 16) => { const o = []; for (let i = 0; i < a.length; i += n) o.push('        db ' + a.slice(i, i + n).map(hex).join(',')); return o.join('\n'); };
let inc = '; Made by tools/spaceattack.js. Change the drawings and sounds there.\n';
inc += `T_ALIEN equ 8\nT_SHIELD equ ${SHIELDS}\nT_WHITE equ ${FONT_W}\nT_AURORA equ ${FONT_A}\nT_LOGO  equ ${LOGO}\nT_SPR   equ ${SPR}\n`;
names.forEach((n, i) => { inc += `S_${n.padEnd(6)} equ ${SPR + i * 4}\n`; });
inc += `N_FIRST equ ${tiles.length}\nN_LOGO  equ ${logoTiles.length}\nN_SPR   equ ${sprTiles.length}\n`;
inc += 'g_first:                        ; blank, stars, ground, ship, aliens\n' + dbs(tiles.flat()) + '\n';
inc += 'g_shield:\n' + dbs(shieldTiles.flat()) + '\n';
inc += 'g_logo:                         ; the logo and the sprites\n' + dbs(logoTiles.flat()) + '\n' + dbs(sprTiles.flat()) + '\n';
inc += 'g_font:                         ; characters 32-95\n' + dbs(Array.from({ length: 64 }, (_, i) => glyph(String.fromCharCode(32 + i))).flat()) + '\n';
inc += 'g_word1:\n' + dbs(logoMaps[0], 15) + '\ng_word2:\n' + dbs(logoMaps[1], 21) + '\n';
for (const [n, fr] of Object.entries(SFX)) inc += `x_${n.toLowerCase()}:\n` + dbs(fr.flatMap(([p, v]) => [p & 255, p >> 8, v]).concat(LOOPS[n] ? [0, 0, 254] : [0, 0, 255]), 18) + '\n';
inc += 'm_lead:\n' + dbs(tune[0]) + '\nm_arp:\n' + dbs(tune[1]) + '\nm_bass:\n' + dbs(tune[2]) + '\n';
inc += 'm_notes:\n        dw ' + periods.map((p) => p).join(',').replace(/((?:\d+,){11}\d+),/g, '$1\n        dw ') + '\n';

// ---------------------------------------------------------------------------
//  The loading screen: MODE 3, 128 x 192, the sixteen colours after power-on
// ---------------------------------------------------------------------------
const PAL = [0x00, 0x02, 0x20, 0x22, 0x08, 0x0a, 0x24, 0x2a, 0x15, 0x17, 0x35, 0x37, 0x1d, 0x1f, 0x3d, 0x3f].map((c) => [(c >> 4 & 3) * 85, (c >> 2 & 3) * 85, (c & 3) * 85]);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const near = (r, g, b) => { let best = 0, d = 1e9; PAL.forEach((p, i) => { if (i === 7 || i === 8) return; const e = (p[0] - r) ** 2 * 0.9 + (p[1] - g) ** 2 * 1.2 + (p[2] - b) ** 2 * 0.7; if (e < d) { d = e; best = i; } }); return best; };
function painting() {
  const W = 128, H = 192, px = new Uint8Array(W * H);
  const curtain = (x, y) => {   // northern lights, x and y in square pixels
    let r = 0, g = 0, b = 0;
    for (const [amp, len, ph, base, h, col] of [[16, 41, 0.4, 104, 78, [20, 230, 110]], [12, 29, 2.1, 92, 70, [30, 190, 220]], [20, 57, 4.0, 74, 62, [150, 60, 235]]]) {
      const foot = base + amp * Math.sin(x / len + ph) + 5 * Math.sin(x / 11 + ph * 3), up = foot - y;
      if (up < 0 || up > h) continue;
      const k = Math.pow(1 - up / h, 1.5) * Math.min(1, up / 5) * (0.62 + 0.38 * Math.sin(x / 3.1 + 4 * Math.sin(x / 23)));
      r += col[0] * k; g += col[1] * k; b += col[2] * k;
    }
    return [r, g, b];
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = x * 2 + 1; let c;
    const t = (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.47) * 84;
    const [r, g, b] = curtain(X, y); c = near(r + t, g + t, b + t);
    if (r + g + b < 40) c = 0;
    const dy = y - 520, hill = Math.sqrt((X - 128) ** 2 + dy * dy);   // the edge of a planet
    if (hill < 380) { const k = Math.max(0, 1 - (380 - hill) / 34); c = k > 0.93 ? 13 : near(20 * k + t, 150 * k + t, 230 * k + t); if (hill < 347) c = 0; }
    px[y * W + x] = c;
  }
  for (let i = 0; i < 70; i++) { const x = rnd(W), y = rnd(140); if (!px[y * W + x]) px[y * W + x] = [8, 7, 15][rnd(3)]; }
  const set = (X, y, c) => { const x = X >> 1; if (x >= 0 && x < W && y >= 0 && y < H) px[y * W + x] = c; };
  // the big one: the green alien, 12 pixels to a pixel, with a bevel
  const DEF = { g: [12, 4, 15], G: [4, 0, 12], W: [15, 7, 15], S: [2, 0, 10], c: [13, 5, 15], C: [5, 1, 13], p: [11, 3, 15], P: [3, 1, 11], y: [14, 6, 15], o: [6, 2, 14], v: [9, 1, 13], V: [1, 0, 9] };
  const monster = (f, X0, y0, s, back) => {
    const on = (i, j) => (f[j] || '')[i] && f[j][i] !== '.';
    for (let pass = back ? 0 : 1; pass < 2; pass++) for (let j = 0; j < 8; j++) for (let i = 0; i < 12; i++) {
      if (!on(i, j)) continue;
      const [m, d, l] = DEF[f[j][i]], b = s > 6 ? 2 : 1;
      for (let v = 0; v < s; v++) for (let u = 0; u < s; u++) {
        if (!pass) { set(X0 + i * s + u + 4, y0 + j * s + v + 4, 0); set(X0 + i * s + u - 3, y0 + j * s + v, 0); set(X0 + i * s + u, y0 + j * s + v - 2, 0); continue; }
        const same = (a, c) => on(a, c) && f[c][a] === f[j][i];
        let c = m;
        if ((v < b && !same(i, j - 1)) || (u < b * 2 && !same(i - 1, j))) c = l;
        else if ((v >= s - b && !same(i, j + 1)) || (u >= s - b * 2 && !same(i + 1, j))) c = d;
        set(X0 + i * s + u, y0 + j * s + v, c);
      }
    }
  };
  monster(ALIENS[0][0], 6, 58, 4, true); monster(ALIENS[2][1], 202, 62, 4, true);
  monster(ALIENS[1][0], 14, 100, 3, true); monster(ALIENS[4][0], 208, 104, 3, true);
  monster(ALIENS[3][0], 62, 56, 11, true);
  // the gun and its shot
  for (let y = 139; y < 146; y++) { set(127, y, 15); set(129, y, 13); }
  const gun = ['......##......', '......##......', '..##########..', '.############.', '##############', '##############'];
  gun.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '#') for (let u = 0; u < 4; u++) for (let v = 0; v < 2; v++) set(100 + i * 4 + u, 148 + j * 2 + v, j < 2 ? 15 : j === 2 ? 15 : j === 5 ? 8 : 7); }));
  // the title
  const title = (s, y0, sx, sy) => {
    const w = s.length * 8 * sx - sx, x0 = (256 - w) >> 1, on = (x, y) => { const c = Math.floor(x / (8 * sx)), k = BIG[s[c]], r = k && k[Math.floor(y / sy)]; return x >= 0 && y >= 0 && !!r && r[Math.floor((x - c * 8 * sx) / sx)] === '#'; };
    for (let pass = 0; pass < 2; pass++) for (let y = -2; y < 7 * sy + 4; y++) for (let x = -4; x < w + 8; x++) {
      if (!pass) { if (on(x - 4, y - 3) || on(x - 2, y - 2)) set(x0 + x, y0 + y, 2); else if (on(x + 2, y) || on(x - 2, y) || on(x, y + 2) || on(x, y - 2)) set(x0 + x, y0 + y, 0); continue; }
      if (on(x, y)) { const k = y / (7 * sy); set(x0 + x, y0 + y, !on(x, y - 1) ? 15 : k < 0.45 ? 14 : k < 0.6 ? ((x >> 1) + y & 1 ? 14 : 10) : k < 0.85 ? 10 : ((x >> 1) + y & 1 ? 10 : 2)); }
    }
  };
  title('SPACE', 4, 4, 3); title('ATTACK!', 29, 4, 3);
  return px;
}

// ---- output helpers ----
function png(file, W, H, rgb) {
  const raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) raw.set(rgb(x, y), y * (W * 3 + 1) + 1 + x * 3);
  const crc = (b) => { let c = ~0; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; } return ~c >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const q = Buffer.concat([Buffer.from(t), d]), c = Buffer.alloc(4); c.writeUInt32BE(crc(q)); return Buffer.concat([l, q, c]); };
  const h = Buffer.alloc(13); h.writeUInt32BE(W, 0); h.writeUInt32BE(H, 4); h[8] = 8; h[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
// one file on tape, as the ROM writes it (CASSETTE.md, section 3)
function tapeFile(type, name, bytes, addr, speed) {
  const xor = (a) => a.reduce((x, b) => x ^ b, 0), n = Math.ceil(bytes.length / 256);
  const h = [0xa5, type, ...Buffer.from(name.padEnd(12)), bytes.length & 255, bytes.length >> 8, addr & 255, addr >> 8, speed, n, 0, 0, 0];
  const recs = [{ speed: 0, bytes: [...h, xor(h)] }];
  for (let i = 0; i < n; i++) { const d = Array.from(bytes.slice(i * 256, i * 256 + 256)); while (d.length < 256) d.push(0); const b = [0x5a, i, ...d]; recs.push({ speed, bytes: [...b, xor(b)] }); }
  recs[recs.length - 1].last = true;
  return recs;
}

function main() {
  fs.writeFileSync(path.join(DIR, 'gfx.inc'), inc);
  const { image, written, symbols } = assemble(fs.readFileSync(path.join(DIR, 'game.asm'), 'utf8'), { baseDir: DIR, fileName: 'game.asm', fill: 0 });
  let end = 65536; while (!written[end - 1]) end--;
  const code = image.slice(0x8000, end);
  fs.writeFileSync(path.join(DIR, 'game.bin'), code);
  fs.writeFileSync(path.join(DIR, 'game.sym'), [...symbols.entries()].sort((a, b) => a[1] - b[1]).map(([k, v]) => (v & 0xffff).toString(16).toUpperCase().padStart(4, '0') + ' ' + k).join('\n') + '\n');
  const px = painting(), vram = new Uint8Array(12288);
  for (let i = 0; i < px.length; i += 2) vram[i >> 1] = px[i] << 4 | px[i + 1];
  const pic = process.argv.indexOf('--pictures');
  if (pic > 0) {
    png(path.join(process.argv[pic + 1], 'loading.png'), 512, 384, (x, y) => PAL[px[(y >> 1) * 128 + (x >> 2)]]);
  }
  const t = writeTape(OUT, DIR, 'SPACE ATTACK', vram, code);
  console.log(`tiles ${SPR + sprTiles.length} of 444, logo ${logoTiles.length}; machine code ${code.length} bytes; tape ${t.toFixed(0)} s`);
}

// Loader, picture and game on one tape. The loader is typed in and tokenised
// by the Aurora itself. Gives the length in seconds.
// vram: null for no picture; more: files behind the game, [name, bytes, address]
function writeTape(out, dir, name, vram, code, at = 0x8000, more = [], codeName = 'GAME') {
  const rom = new Uint8Array(fs.readFileSync(path.join(__dirname, '..', 'rom', 'aurora.rom')));
  const m = new Aurora(rom); for (let f = 0; f < 200; f++) m.runFrame();
  for (const l of fs.readFileSync(path.join(dir, 'loader.bas'), 'utf8').split(/\r?\n/).filter(Boolean)) for (const ch of l + '\r') {
    while (((m.ram[0x4013] + 1) & 15) === m.ram[0x4014]) m.runFrame();
    m.ram[0x4003 + m.ram[0x4013]] = ch.charCodeAt(0); m.ram[0x4013] = (m.ram[0x4013] + 1) & 15; if (ch === '\r') for (let i = 0; i < 4; i++) m.runFrame();
  }
  for (let i = 0; i < 40; i++) m.runFrame(); // the last line needs its time too
  const progEnd = m.ram[0x4043] | m.ram[0x4044] << 8;
  const recs = [...tapeFile(0, name, m.ram.slice(0x4530, progEnd), 0x4530, 0), ...(vram ? tapeFile(3, 'PICTURE', vram, 0, 1) : []), ...tapeFile(1, codeName, code, at, 1), ...more.flatMap(([n, b, a]) => tapeFile(1, n, b, a, 1))];
  const tape = new Tape(); tape.pulses = Tape.encode(recs);
  fs.writeFileSync(out + '.atb', tape.toATB()); fs.writeFileSync(out + '.wav', tape.toWAV());
  return tape.seconds(tape.pulses.length);
}
module.exports = { SPRITES, ALIENS, png, writeTape, glyph, tileOf, SMALL, BIG, PAL, BAYER, near, per, tone, hiss, fade, noteNo, periods, hex, dbs };
if (require.main === module) main();
