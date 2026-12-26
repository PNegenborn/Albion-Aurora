// The LP-1 light pen: ports &88 to &8B (see SYSTEM.md). It goes on the
// expansion slot and passes the slot on, so a disc drive fits behind it.
// In the emulator the mouse is the pen: the left button is the tip pressed
// against the glass, the right button is the one on the side.
'use strict';

(function (root) {
  class LightPen {
    constructor() { this.lift(); }
    lift() { this.x = 0; this.y = 0; this.seen = false; this.held = []; this.tip = this.side = false; this.tipped = this.sided = false; }
    // x and y are pixels of the picture; outside it the pen sees nothing
    move(x, y) { this.seen = x >= 0 && x < 256 && y >= 0 && y < 192; if (this.seen) { this.x = x | 0; this.y = y | 0; } }
    press(side, down) { if (side) { this.side = down; if (down) this.sided = true; } else { if (down) { this.tipped = true; this.held = [[this.x, this.y]]; } else if (this.tip) this.held.push([this.x, this.y]); this.tip = down; } }
    input(p) {
      // where the tip came down and where it left are kept until Y has been read
      if (p === 0x88) return this.held.length ? this.held[0][0] : this.x;
      if (p === 0x89) { return this.held.length ? this.held.shift()[1] : this.y; }
      if (p === 0x8b) return 0x4c;             // "L": there is a pen
      // a short press is kept until somebody has looked
      const v = (this.tip || this.tipped ? 1 : 0) | (this.side || this.sided ? 2 : 0) | (this.seen ? 0x80 : 0);
      this.tipped = this.sided = false;
      return v;
    }
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = LightPen;
  else root.LightPen = LightPen;
})(typeof window !== 'undefined' ? window : globalThis);
