// Draws the Albion test card for the SC-1 Service Cartridge and turns it
// into IRIS tiles: rom/carts/testcard-tiles.bin, testcard-map.bin and
// testcard.inc. Called by tools/build.js.
//
// The card is drawn on a 256x192 grid of 16-pixel cells, in tile mode
// (MODE 1), with exactly the 16 colours below. The clock in the bottom box
// uses tiles 0-21, which the cartridge writes into the map once a second.
'use strict';
const fs = require('fs');
const path = require('path');

const W = 256, H = 192, CX = 128, CY = 96, R = 88;

// The 16 palette registers (colour codes 00RRGGBB, each channel 0-3).
const PALETTE = [
  0x00, // 0 black
  0x3f, // 1 white
  0x2a, // 2 grey: the background and the castellation
  0x15, // 3 dark grey
  0x28, // 4 yellow
  0x0a, // 5 cyan
  0x08, // 6 green
  0x22, // 7 magenta
  0x20, // 8 red
  0x02, // 9 blue
  0x19, // 10 teal
  0x17, // 11 light blue
  0x25, // 12 pink
  0x24, // 13 ochre
  0x18, // 14 olive
  0x27, // 15 violet
];
const K = 0, WH = 1, GR = 2, DG = 3;

function loadFont() {
  return new Uint8Array(fs.readFileSync(path.join(__dirname, '..', 'rom', 'font.bin')));
}

function draw(font) {
  const img = new Uint8Array(W * H);
  const set = (x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < H) img[y * W + x] = c; };
  const rect = (x0, y0, x1, y1, c) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) set(x, y, c); };
  const text = (s, x0, y0, c) => {
    for (let i = 0; i < s.length; i++) {
      const g = (s.charCodeAt(i) - 32) * 8;
      for (let r = 0; r < 8; r++) for (let b = 0; b < 6; b++) if (font[g + r] & (0x80 >> b)) set(x0 + i * 6 + b, y0 + r, c);
    }
  };

  // ---- outside the circle: grey cells with white lines ----
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) img[y * W + x] = (x % 16 === 0 || y % 16 === 0) ? WH : GR;
  // the edges: black and white blocks, as on a broadcast card
  for (let c = 0; c < 16; c++) {
    const col = c % 2 ? WH : K;
    rect(c * 16 + 1, 0, c * 16 + 16, 3, col);
    rect(c * 16 + 1, H - 3, c * 16 + 16, H, col);
  }
  for (let r = 0; r < 12; r++) {
    const col = r % 2 ? WH : K;
    rect(0, r * 16 + 1, 5, r * 16 + 16, col);
    rect(W - 5, r * 16 + 1, W, r * 16 + 16, col);
  }
  // the colour bars at the sides
  rect(17, 17, 32, 96, 10); rect(17, 97, 32, 176, 12);   // teal, pink
  rect(33, 17, 48, 48, 11); rect(33, 145, 48, 176, 13);  // light blue, ochre
  rect(209, 17, 224, 48, 11); rect(209, 145, 224, 176, 13);
  rect(225, 17, 240, 96, 14); rect(225, 97, 240, 176, 15); // olive, violet

  // ---- inside the circle ----
  const grating = (x, period) => {
    const v = Math.cos((x - 48) * 2 * Math.PI / period);
    const level = Math.round((v + 1) * 1.5);       // 0..3
    return [K, DG, GR, WH][level];
  };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dx = x - CX + 0.5, dy = y - CY + 0.5;
      if (dx * dx + dy * dy >= R * R) continue;
      let c;
      if (y < 16) c = WH;                                           // white cap
      else if (y < 32) c = (x >= 72 && x < 184) ? K : WH;          // top box
      else if (y < 40) c = (x >= 80 && x < 176) ? WH : K;          // white middle, black sides
      else if (y < 56) c = ((x >> 3) & 1) ? K : GR;                // castellation
      else if (y < 88) c = [4, 5, 6, 7, 8, 9][Math.max(0, Math.min(5, (x - 32) >> 5))]; // colour bars
      else if (y < 104) c = (y === 96 || x % 16 === 0) ? WH : K;   // cross-hatch
      else if (y < 136) {                                           // frequency gratings
        if (x < 48 || x >= 208) c = K;
        else if (x < 80) c = grating(x, 16);
        else if (x < 112) c = grating(x, 8);
        else if (x < 144) c = grating(x, 4);
        else if (x < 176) c = grating(x, 3);
        else c = ((x >> 0) & 1) ? WH : K;                           // finest: one pixel
      }
      else if (y < 152) c = [K, DG, GR, WH][Math.max(0, Math.min(3, (x - 32) / 48 | 0))]; // grey steps
      else if (y < 168) c = (x >= 88 && x < 168) ? K : WH;         // bottom box (the clock)
      else c = (x >= 120 && x < 136) ? 8 : 4;                      // yellow, red centre
      img[y * W + x] = c;
    }
  }
  // the centre: a black block with a white line, from the bars into the gratings
  rect(120, 72, 136, 120, K);
  for (let y = 72; y < 120; y++) set(128, y, WH);
  for (let x = 120; x < 136; x++) set(x, 96, WH);
  // the name in the top box
  text('ALBION AURORA', 128 - 39, 20, WH);
  return img;
}

// ---- tiles ----
function tileOf(img, tx, ty) {
  const t = new Uint8Array(64);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) t[y * 8 + x] = img[(ty * 8 + y) * W + tx * 8 + x];
  return t;
}
function flip(t, h, v) {
  const o = new Uint8Array(64);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) o[y * 8 + x] = t[(v ? 7 - y : y) * 8 + (h ? 7 - x : x)];
  return o;
}
const key = (t) => Buffer.from(t).toString('hex');
function pack(t) {
  const b = new Uint8Array(32);
  for (let i = 0; i < 32; i++) b[i] = (t[i * 2] << 4) | t[i * 2 + 1];
  return b;
}

// The clock glyphs: 0-9 and ':', white on black, split over two tiles so
// that the 7-row glyph sits in the middle of the 16-pixel box.
function clockTiles(font) {
  const tiles = [];
  for (const ch of '0123456789:') {
    const g = (ch.charCodeAt(0) - 32) * 8;
    const big = new Uint8Array(8 * 16);
    for (let r = 0; r < 8; r++) for (let b = 0; b < 6; b++) if (font[g + r] & (0x80 >> b)) big[(r + 4) * 8 + b + 1] = WH;
    tiles.push(big.slice(0, 64), big.slice(64, 128));
  }
  return tiles;
}

function make(outDir) {
  const font = loadFont();
  const img = draw(font);
  const tiles = clockTiles(font);          // tiles 0-21
  const known = new Map();                 // key -> tile number | flags
  tiles.forEach((t, i) => known.set(key(t), i));
  const map = new Uint16Array(32 * 24);
  for (let ty = 0; ty < 24; ty++) for (let tx = 0; tx < 32; tx++) {
    const t = tileOf(img, tx, ty);
    let entry = known.get(key(t));
    if (entry === undefined) {
      for (const [h, v, f] of [[1, 0, 0x200], [0, 1, 0x400], [1, 1, 0x600]]) {
        const e = known.get(key(flip(t, h, v)));
        if (e !== undefined && !(e & 0x600)) { entry = e | f; break; }
      }
    }
    if (entry === undefined) { entry = tiles.length; tiles.push(t); known.set(key(t), entry); }
    map[ty * 32 + tx] = entry;
  }
  // the clock starts at 00:00:00, in columns 12-19 of rows 19 and 20
  const CLOCK = '00:00:00';
  for (let i = 0; i < 8; i++) {
    const g = CLOCK[i] === ':' ? 10 : +CLOCK[i];
    map[19 * 32 + 12 + i] = g * 2;
    map[20 * 32 + 12 + i] = g * 2 + 1;
  }
  if (tiles.length > 448) throw new Error(`test card: ${tiles.length} tiles, IRIS has room for 448`);

  const tileBin = Buffer.concat(tiles.map((t) => Buffer.from(pack(t))));
  const mapBin = Buffer.from(map.buffer);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'testcard-tiles.bin'), tileBin);
  fs.writeFileSync(path.join(outDir, 'testcard-map.bin'), mapBin);
  fs.writeFileSync(path.join(outDir, 'testcard.inc'),
    '; Generated by tools/testcard.js - do not edit.\n' +
    `TC_TILES equ ${tiles.length}\n` +
    'tc_palette:\n        db ' + PALETTE.map((c) => '&' + c.toString(16).toUpperCase().padStart(2, '0')).join(',') + '\n');
  return { tiles: tiles.length, bytes: tileBin.length + mapBin.length };
}

module.exports = { make, draw, PALETTE };
if (require.main === module) console.log(make(path.join(__dirname, '..', 'rom', 'carts')));
