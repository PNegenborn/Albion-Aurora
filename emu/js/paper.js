// The paper in the DP-1: fanfold with holes at the sides and green bars, a
// canvas for every page, and the dots that the printer strikes.
'use strict';

(function (root) {
  const SIDE = 60, MARGIN = 30, WIDTH = 1140, HEIGHT = 1320, Y = 120 / 72;   // 120 dots an inch
  const TOP = 4;                                                            // the first line keeps clear of the fold
  const MOST = 25;                                                          // pages in the tray

  class Paper {
    constructor(box) { this.box = box; this.clear(0); }
    clear(first) { this.first = first; this.pages = []; this.box.textContent = ''; this.used = false; this.page(first); }
    page(n) {
      let c = this.pages[n - this.first];
      while (!c && n >= this.first) {
        c = document.createElement('canvas'); c.width = WIDTH; c.height = HEIGHT;
        const g = c.getContext('2d');
        g.fillStyle = '#f7f4e8'; g.fillRect(0, 0, WIDTH, HEIGHT);
        g.fillStyle = '#e0eedb'; for (let y = 60; y < HEIGHT; y += 120) g.fillRect(SIDE, y, WIDTH - 2 * SIDE, 60);
        g.fillStyle = '#26272a'; for (let y = 30; y < HEIGHT; y += 60) for (const x of [30, WIDTH - 30]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
        g.strokeStyle = '#c9c4b0'; g.setLineDash([5, 5]); g.beginPath(); for (const x of [SIDE, WIDTH - SIDE]) { g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, HEIGHT); } g.moveTo(0, HEIGHT - 0.5); g.lineTo(WIDTH, HEIGHT - 0.5); g.stroke();
        this.pages.push(c); this.box.append(c);
        if (this.pages.length > MOST) { this.pages.shift().remove(); this.first++; }
        c = this.pages[n - this.first];
      }
      return c;
    }
    strike(y, x, pins, bold) {
      this.used = true;
      for (let i = 0; i < 9; i++) if (pins & 1 << i) {
        const at = y + i, n = Math.floor(at / 792), c = this.page(n); if (!c) continue;
        const g = c.getContext('2d'); g.fillStyle = `rgba(38,36,52,${0.72 + (i * 7 + (x | 0)) % 5 * 0.05})`;
        for (let k = 0; k < (bold ? 2 : 1); k++) { g.beginPath(); g.arc(SIDE + MARGIN + x + 1 + k, (at % 792 + TOP) * Y, 1.15, 0, 7); g.fill(); }
      }
    }
    // Everything up to and with page last as one picture
    picture(last) {
      const p = this.pages.slice(0, last - this.first + 1), c = document.createElement('canvas'); c.width = WIDTH; c.height = HEIGHT * p.length;
      p.forEach((q, i) => c.getContext('2d').drawImage(q, 0, i * HEIGHT)); return c;
    }
  }
  root.Paper = Paper;
})(window);
