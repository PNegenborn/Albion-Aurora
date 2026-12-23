// The DP-1, Albion's dot printer, on the PRINTER socket (see PRINTER.md).
// It knows nothing of the web page: it says which pins strike where, and
// whoever looks after the paper draws the dots.
'use strict';

(function (root) {
  const CPU = 3500000;
  const BUFFER = 2048;            // characters it can keep
  const LEFT = 960;               // the widest line, in steps of 1/120 inch
  const PAGE = 792;               // the length of a page, in steps of 1/72 inch
  const HEAD = 960 / CPU;         // steps the head moves in one T-state: 80 characters a second
  const FEED = PAGE / 3 / CPU;    // and the paper: three seconds a page

  class Printer {
    // font: 96 characters of 8 rows, from 32; the leftmost dot is bit 7
    constructor(font) {
      this.font = font;
      this.paper = 0;             // steps of paper since the top of the first page
      this.strike = null;         // (y, x, pins, bold) for every column of dots
      this.queue = []; this.jobs = [];
      this.last = 0; this.head = 0; this.struck = 0;
      this.reset();
    }
    reset() {                     // ESC @: the looks as after switching on
      this.wide = this.small = this.bold = this.under = false;
      this.spacing = 12;          // six lines an inch
      this.line = []; this.x = 0; this.esc = null;
    }
    powerOn() { this.queue.length = this.jobs.length = 0; this.reset(); }
    get busy() { return this.queue.length >= BUFFER; }
    get working() { return this.jobs.length > 0; }
    get idle() { return !this.jobs.length && !this.queue.length; }
    get page() { return Math.floor(this.paper / PAGE) + 1; }
    put(b, now) { this.sync(now); if (!this.busy) this.queue.push(b); }

    // ---- the characters ----
    column(pins, step) {
      if (this.x + step > LEFT + 0.5) this.end(true);   // a full line goes on below
      if (pins) this.line.push([this.x, pins, this.bold]);
      this.x += step;
    }
    letter(c) {
      const step = (this.small ? LEFT / 132 / 6 : 2), n = this.wide ? 2 : 1;
      if (this.x + step * 6 * n > LEFT + 0.5) this.end(true);
      for (let i = 0; i < 6; i++) {
        let pins = this.under ? 256 : 0;                // pin 9 is for the line under a word
        for (let r = 0; r < 8; r++) if (this.font[(c - 32) * 8 + r] & 0x80 >> i) pins |= 1 << r;
        for (let k = 0; k < n; k++) this.column(pins, step);
      }
    }
    // Print the line; the paper moves on if feed is true
    end(feed) {
      if (this.line.length) this.jobs.push({ dots: this.line, k: 0, from: this.line[0][0], to: this.line[this.line.length - 1][0] + 2, t: 0 });
      if (feed) this.jobs.push({ feed: this.spacing, t: 0 });
      this.line = []; this.x = 0;
    }
    take(b) {
      if (this.esc) return this.escape(b);
      if (b >= 32 && b < 128) return this.letter(b);
      if (b === 13) this.end(false);
      else if (b === 10) { const x = this.x; this.end(true); this.x = x; }
      else if (b === 12) { this.end(false); this.jobs.push({ form: true, t: 0 }); }
      else if (b === 14) this.wide = true;
      else if (b === 20) this.wide = false;
      else if (b === 15) this.small = true;
      else if (b === 18) this.small = false;
      else if (b === 27) this.esc = [];
    }
    escape(b) {
      const e = this.esc; e.push(b);
      const c = String.fromCharCode(e[0]);
      if (c === 'E' || c === 'F') this.bold = c === 'E';
      else if (c === '@') { this.end(false); this.reset(); }
      else if (c === '-') { if (e.length < 2) return; this.under = !!(b & 1); }
      else if (c === 'A') { if (e.length < 2) return; this.spacing = Math.min(b, 85); }
      else if (c === 'K') {                             // ESC K low high, then columns: bit 7 on top
        if (e.length < 3) return;
        if (e.length === 3) { e.left = e[1] + e[2] * 256; if (e.left) return; }
        else { let p = 0; for (let i = 0; i < 8; i++) if (b & 0x80 >> i) p |= 1 << i; this.column(p, 2); if (--e.left) { e.length = 3; return; } }
      }
      this.esc = null;
    }

    // ---- the mechanism: up to T-state now ----
    sync(now) {
      let t = now - this.last; this.last = now;
      while (t > 0) {
        while (!this.jobs.length && this.queue.length) this.take(this.queue.shift());
        const j = this.jobs[0];
        if (!j) return;
        if (j.dots) {
          if (!j.t) j.back = Math.abs(this.head - j.to) < Math.abs(this.head - j.from);   // it prints both ways
          const start = j.back ? j.to : j.from, run = Math.abs(this.head - start) / 2, all = run + j.to - j.from;
          if (!j.t) j.run = run, j.all = all;
          const step = Math.min(t, (j.all - j.t) / HEAD); t -= step; j.t += step * HEAD;
          const done = j.t - j.run;
          while (j.k < j.dots.length) {
            const d = j.dots[j.back ? j.dots.length - 1 - j.k : j.k];
            if ((j.back ? j.to - d[0] : d[0] - j.from) > done) break;
            j.k++; this.struck++;
            if (this.strike) this.strike(this.paper, d[0], d[1], d[2]);
          }
          if (j.t >= j.all - 1e-6) { this.head = j.back ? j.from : j.to; this.jobs.shift(); }
        } else {
          if (j.form) { j.feed = PAGE - this.paper % PAGE; j.form = false; }
          const step = Math.min(t, (j.feed - j.t) / FEED); t -= step; j.t += step * FEED;
          if (j.t >= j.feed - 1e-6) { this.paper += j.feed; this.jobs.shift(); }
        }
      }
    }
  }
  // The letters of the printer are those of the Aurora, seven bytes each in
  // the ROM (see tools/build.js).
  Printer.unpack = (f) => { const o = new Uint8Array(768); for (let c = 0; c < 96; c++) { for (let i = 0; i < 7; i++) o[c * 8 + i] = f[c * 7 + i] & 0xfc; o[c * 8 + 7] = (f[c * 7] & 3) << 6 | (f[c * 7 + 1] & 3) << 4 | (f[c * 7 + 2] & 3) << 2; } return o; };
  Object.assign(Printer, { LEFT, PAGE, BUFFER });
  if (typeof module !== 'undefined' && module.exports) module.exports = Printer;
  else root.Printer = Printer;
})(typeof window !== 'undefined' ? window : globalThis);
