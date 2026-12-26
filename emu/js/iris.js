// IRIS video chip of the Albion Aurora (see IRIS.md).
// Renders one scanline at a time into a 32-bit RGBA frame buffer. A colour that
// changes while the line is being drawn shows at once, from that dot on: the
// machine calls beam() after such an instruction.
'use strict';

(function (root) {
  // Visible picture: 256x192 plus border. The canvas shows 32 px of border
  // left and right and 24 lines above and below.
  const BORDER_X = 32, BORDER_Y = 24;
  const WIDTH = 256 + 2 * BORDER_X, HEIGHT = 192 + 2 * BORDER_Y;
  const LINES = 312;

  // 64 colours, 2 bits per channel: levels 0, &55, &AA, &FF.
  const RGBA = new Uint32Array(64);
  for (let c = 0; c < 64; c++) {
    const r = ((c >> 4) & 3) * 0x55, g = ((c >> 2) & 3) * 0x55, b = (c & 3) * 0x55;
    RGBA[c] = (0xff << 24) | (b << 16) | (g << 8) | r;
  }

  const DEFAULT_PALETTE = [0x00, 0x02, 0x20, 0x22, 0x08, 0x0a, 0x24, 0x2a, 0x15, 0x17, 0x35, 0x37, 0x1d, 0x1f, 0x3d, 0x3f];

  // The bits of registers 0-15 that exist; the others read as 0.
  const BITS = [0x7f, 0x0f, 0x38, 0x38, 0x7f, 0, 0xff, 0xff, 0xff, 0x03, 0, 0, 0, 0, 0, 0];

  class Iris {
    constructor(revision = 2) {
      this.revision = revision;
      this.vram = new Uint8Array(16384);
      this.frame = new Uint32Array(WIDTH * HEIGHT);
      this.lineIdx = new Uint8Array(256);   // colour index per pixel (for priority and sprites)
      this.linePri = new Uint8Array(256);   // 1 = priority tile pixel over sprites
      this.prevTail = new Uint8Array(8);    // rev 1 scroll bug: last 8 pixels of the previous line
      this.spriteCover = new Int8Array(256);
      this.rowIdx = new Uint8Array(WIDTH);  // palette register per dot on the canvas line; 16 + n = border
      this.row = -1;                        // where that line is in the frame buffer, -1 = not on the canvas
      this.edge = new Uint32Array(BORDER_X); // the left border of the next line, already on its way
      this.changed = 0;                     // colours changed by this instruction
      this.edgeSet = 0;                     // dots of that border that are fixed
      this.reset();
    }

    reset() {
      this.regs = new Uint8Array(32);
      for (let i = 0; i < 16; i++) this.regs[16 + i] = DEFAULT_PALETTE[i];
      this.addr = 0;
      this.latch = 0;
      this.toggle = false;
      this.readBuf = 0;
      this.regSel = 0;
      this.status = 0;
      this.sprNum = 0;
    }

    // ---- CPU interface: ports &10..&13 ----
    read(port) {
      switch (port & 3) {
        case 0: {
          const v = this.readBuf;
          this.readBuf = this.vram[this.addr];
          this.addr = (this.addr + 1) & 0x3fff;
          return v;
        }
        case 1: {
          const v = this.status;
          this.status = 0;
          this.toggle = false;
          return v;
        }
        case 2: return 0xff;
        default:
          if (this.regSel === 10) return this.sprNum;
          if (this.regSel === 15) return this.revision;
          return this.regs[this.regSel] & (this.regSel < 16 ? BITS[this.regSel] : 0x3f);
      }
    }

    write(port, v) {
      switch (port & 3) {
        case 0:
          this.vram[this.addr] = v;
          this.addr = (this.addr + 1) & 0x3fff;
          return;
        case 1:
          if (!this.toggle) { this.latch = v; this.toggle = true; }
          else {
            this.toggle = false;
            this.addr = this.latch | ((v & 0x3f) << 8);
            if (!(v & 0x40)) {           // read mode: prefetch
              this.readBuf = this.vram[this.addr];
              this.addr = (this.addr + 1) & 0x3fff;
            }
          }
          return;
        case 2: this.regSel = v & 31; return;
        default:
          if (this.regSel === 10 || this.regSel === 15) return;
          if (this.regSel >= 16) { v &= 0x3f; if (this.regs[this.regSel] !== v) this.changed |= 1 << (this.regSel - 16); }
          else if (this.regSel === 1 && this.regs[1] !== v) this.changed |= 0x10000;
          this.regs[this.regSel] = v;
      }
    }

    // ---- interrupts ----
    get intLine() {
      const r0 = this.regs[0];
      return !!(((this.status & 0x80) && (r0 & 0x20)) || ((this.status & 0x40) && (r0 & 0x40)));
    }
    frameInterrupt() { this.status |= 0x80; }
    lineEnd(line) { if (line === this.regs[8]) this.status |= 0x40; }

    // ---- rendering ----
    colour(i) { return RGBA[this.regs[16 + (i & 15)]]; }

    // A colour changed at T-state t of the line that is on its way (0 = its
    // first dot): the rest of the line gets the new one. The left border comes
    // in the last 16 T-states before a line.
    beam(t) {
      const ch = this.changed; this.changed = 0;
      if (t >= 208) {
        const to = Math.min(BORDER_X, (t - 208) * 2), c = this.wasBorder;
        while (this.edgeSet < to) this.edge[this.edgeSet++] = c;
      }
      this.wasBorder = this.colour(this.regs[1]);
      if (this.row < 0 || t >= 144) return;
      const out = this.frame, ri = this.rowIdx, b = this.regs[1] & 15;
      for (let x = BORDER_X + Math.max(0, t * 2); x < WIDTH; x++) {
        const i = ri[x];
        if (i > 15 ? ch & (0x10000 | 1 << b) : ch >> i & 1) out[this.row + x] = this.colour(i > 15 ? b : i);
      }
    }

    // line: 0..311 (0..191 = picture). Draws the line if it is on the canvas.
    renderLine(line) {
      this.changed = 0;
      this.drawLine(line);
      if (this.row >= 0) for (let x = 0; x < this.edgeSet; x++) this.frame[this.row + x] = this.edge[x];
      this.edgeSet = 0; this.wasBorder = this.colour(this.regs[1]);
    }

    drawLine(line) {
      let y;
      this.row = -1;
      if (line < 192 + BORDER_Y) y = line + BORDER_Y;
      else if (line >= LINES - BORDER_Y) y = line - (LINES - BORDER_Y);
      else return;
      const out = this.frame, row = y * WIDTH, ri = this.rowIdx;
      this.row = row; ri.fill(16);
      const border = this.colour(this.regs[1]);
      const r0 = this.regs[0];
      if (line >= 192 || !(r0 & 4)) { out.fill(border, row, row + WIDTH); return; }

      out.fill(border, row, row + BORDER_X);
      out.fill(border, row + BORDER_X + 256, row + WIDTH);
      const mode = r0 & 3;
      const idx = this.lineIdx, pri = this.linePri;
      pri.fill(0);
      const v = this.vram;

      if (mode === 0) {
        // text 40x24, 6x8 characters, 8 px margin each side in the border colour
        const names = (this.regs[2] & 0x38) << 8, font = (this.regs[3] & 0x38) << 8;
        const rowBase = names + (line >> 3) * 80, fy = line & 7;
        const x0 = row + BORDER_X;
        out.fill(border, x0, x0 + 8);
        out.fill(border, x0 + 248, x0 + 256);
        for (let col = 0; col < 40; col++) {
          const ch = v[(rowBase + col * 2) & 0x3fff], attr = v[(rowBase + col * 2 + 1) & 0x3fff];
          const bits = v[(font + ch * 8 + fy) & 0x3fff];
          const fg = this.colour(attr & 15), bg = this.colour(attr >> 4);
          const px = x0 + 8 + col * 6;
          for (let b = 0; b < 6; b++) { const on = bits & (0x80 >> b); out[px + b] = on ? fg : bg; ri[px - row + b] = on ? attr & 15 : attr >> 4; }
        }
        return; // no sprites in text mode
      }

      if (mode === 1) {
        const names = (this.regs[2] & 0x38) << 8;
        const sx = this.regs[6], sy = this.regs[7];
        const yy = (line + sy) & 255, trow = yy >> 3, fy = yy & 7;
        const bug = this.revision === 1 && (sx & 7) === 7;
        for (let x = 0; x < 256; x++) {
          if (bug && x >= 248) { idx[x] = this.prevTail[x - 248]; continue; }
          const xx = (x + sx) & 255;
          const ea = (names + (trow * 32 + (xx >> 3)) * 2) & 0x3fff;
          const entry = v[ea] | (v[(ea + 1) & 0x3fff] << 8);
          const tile = entry & 0x1ff;
          let px = xx & 7, py = fy;
          if (entry & 0x200) px = 7 - px;
          if (entry & 0x400) py = 7 - py;
          const byte = v[(tile * 32 + py * 4 + (px >> 1)) & 0x3fff];
          const c = (px & 1) ? byte & 15 : byte >> 4;
          idx[x] = c;
          pri[x] = (entry & 0x800) && c ? 1 : 0;
        }
        for (let i = 0; i < 8; i++) this.prevTail[i] = idx[248 + i];
      } else if (mode === 2) {
        const base = line * 64, grp = (this.regs[9] & 3) * 4;
        for (let x = 0; x < 256; x++) idx[x] = grp + ((v[base + (x >> 2)] >> (6 - 2 * (x & 3))) & 3);
      } else {
        const base = line * 64;
        for (let x = 0; x < 256; x++) {
          const p = x >> 1, byte = v[base + (p >> 1)];
          idx[x] = (p & 1) ? byte & 15 : byte >> 4;
        }
      }

      this.drawSprites(line);

      const x0 = row + BORDER_X;
      for (let x = 0; x < 256; x++) { out[x0 + x] = this.colour(idx[x]); ri[BORDER_X + x] = idx[x]; }
      if (r0 & 8) { out.fill(border, x0, x0 + 8); ri.fill(16, BORDER_X, BORDER_X + 8); } // left column blank
    }

    drawSprites(line) {
      const v = this.vram, r0 = this.regs[0];
      const sat = (this.regs[4] & 0x7f) << 7;
      const mag = (r0 & 0x10) ? 1 : 0, size = 16 << mag;
      const found = [];
      for (let s = 0; s < 32; s++) {
        const e = (sat + s * 4) & 0x3fff;
        const sy = v[e];
        if (sy === 0xd0) break;
        const rowInSprite = (line - ((sy + 1) & 0xff)) & 0xff;
        if (rowInSprite >= size) continue;
        if (found.length === 4) {
          if (!(this.status & 0x20)) { this.status |= 0x20; this.sprNum = s; }
          break;
        }
        found.push([s, rowInSprite]);
      }
      if (!found.length) return;
      const cover = this.spriteCover, idx = this.lineIdx, pri = this.linePri;
      cover.fill(-1);
      for (const [s, rowInSprite] of found) {
        const e = (sat + s * 4) & 0x3fff;
        const flags = v[(e + 3) & 0x3fff];
        const x0 = v[(e + 1) & 0x3fff] - ((flags & 0x80) ? 32 : 0);
        const tile = v[(e + 2) & 0x3fff] | ((flags & 1) << 8);
        const py = rowInSprite >> mag;
        for (let sxp = 0; sxp < size; sxp++) {
          const x = x0 + sxp;
          if (x < 0 || x > 255) continue;
          let px = sxp >> mag;
          if (flags & 2) px = 15 - px;
          const t = tile + (px >= 8 ? 1 : 0) + (py >= 8 ? 2 : 0);
          const byte = v[(t * 32 + (py & 7) * 4 + ((px & 7) >> 1)) & 0x3fff];
          const c = (px & 1) ? byte & 15 : byte >> 4;
          if (!c) continue;
          if (cover[x] >= 0) { this.status |= 0x10; continue; } // lower number already there
          cover[x] = s;
          if (!pri[x]) idx[x] = c;
        }
      }
    }
  }

  Iris.WIDTH = WIDTH; Iris.HEIGHT = HEIGHT; Iris.LINES = LINES;
  Iris.BORDER_X = BORDER_X; Iris.BORDER_Y = BORDER_Y; Iris.RGBA = RGBA;
  if (typeof module !== 'undefined' && module.exports) module.exports = Iris;
  else root.Iris = Iris;
})(typeof window !== 'undefined' ? window : globalThis);
