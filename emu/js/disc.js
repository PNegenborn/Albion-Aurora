// The FD-1 disk drive interface: a WD1770 controller, one 5.25 inch drive
// (80 tracks, two sides) and the disc in it. See DISC.md.
//
// Ports: &80 status / command, &81 track, &82 sector, &83 data,
//        &84 read: bit 7 INTRQ, bit 6 DRQ; write: bit 1 the side of the disc.
// The disc turns at 300 rpm: one turn is 700,000 T-states of the Aurora, and
// a byte passes the head every 112.
'use strict';

(function (root) {
  const SIDES = 2, TRACKS = 80, SECTORS = 9, SIZE = 512;
  const REV = 700000, BYTE = 112, STEP = [21000, 42000, 70000, 105000], SETTLE = 105000;
  const FIRST = 146, APART = 658, ID = 60;       // in bytes: see DISC.md
  const DATA = (s) => (FIRST + (s - 1) * APART + ID) * BYTE;   // where the data of sector s starts

  // A track is null (never formatted) or its nine sectors in a row.
  class Disc {
    constructor() { this.tracks = new Array(TRACKS * SIDES).fill(null); this.protect = false; this.changed = false; }
    // .AFD: "AFD1", write protect, then for each track 0, or 1 and for each
    // sector 0 + the byte it is full of, or 1 + 512 bytes.
    toAFD() {
      const out = [0x41, 0x46, 0x44, 0x31, this.protect ? 1 : 0];
      for (const t of this.tracks) {
        if (!t) { out.push(0); continue; }
        out.push(1);
        for (let s = 0; s < SECTORS; s++) {
          const d = t.subarray(s * SIZE, (s + 1) * SIZE);
          if (d.every((b) => b === d[0])) out.push(0, d[0]); else { out.push(1); for (const b of d) out.push(b); }
        }
      }
      return Uint8Array.from(out);
    }
    static fromAFD(a) {
      if (String.fromCharCode(...a.subarray(0, 4)) !== 'AFD1') throw new Error('this is not an .AFD disc');
      const d = new Disc(); d.protect = a[4] === 1; let p = 5;
      for (let t = 0; t < TRACKS * SIDES; t++) {
        if (p >= a.length) throw new Error('the disc is cut short');
        if (!a[p++]) continue;
        const tr = d.tracks[t] = new Uint8Array(SECTORS * SIZE);
        for (let s = 0; s < SECTORS; s++) {
          if (a[p++]) { if (p + SIZE > a.length) throw new Error('the disc is cut short'); tr.set(a.subarray(p, p + SIZE), s * SIZE); p += SIZE; } else tr.fill(a[p++], s * SIZE, (s + 1) * SIZE);
        }
      }
      return d;
    }
  }

  class FD1 {
    constructor() { this.disc = null; this.head = 0; this.steps = 0; this.knocks = []; this.touched = false; this.powerOn(); }
    powerOn() {
      this.status = 0; this.track = 0; this.sector = 1; this.data = 0; this.side = 0;
      this.drq = this.intrq = false; this.cmd = null; this.motor = false; this.idle = 0; this.typeOne = true;
    }
    // Without a disc the controller has no clock and no holes to count: a
    // command that is busy then waits for ever.
    insert(disc) { this.disc = disc; }
    eject() { const d = this.disc; this.disc = null; return d; }
    stop() { this.cmd = null; this.drq = false; this.status &= ~1; }
    get formatting() { return !!this.cmd && this.cmd.format && !!this.disc; }

    // ---- the time: do everything that has happened up to T-state t ----
    sync(t) {
      const c = this.cmd;
      if (!c) { if (this.motor && t > this.idle) this.motor = false; return; }
      if (t < c.at) return;
      c.run(t);
    }
    done(t, bits = 0) {
      this.status = (this.status | bits) & ~1;
      this.cmd = null; this.drq = false; this.intrq = true; this.idle = t + 9 * REV;
    }
    // the first moment after t that the disc is at angle a (in T-states)
    when(t, a) { const x = Math.floor(t / REV) * REV + a; return x >= t ? x : x + REV; }
    here() { return this.disc && this.disc.tracks[this.head * SIDES + this.side]; }

    command(v, t) {
      if ((v & 0xf0) === 0xd0) {                 // force interrupt
        if (this.cmd) { this.stop(); this.idle = t + 9 * REV; } else { this.typeOne = true; this.status = 0; }
        if (v & 8) this.intrq = true; return;
      }
      if (this.cmd) return;
      this.intrq = false; this.drq = false; this.status = 1;
      let go = t + 100;
      if (!this.motor) { this.motor = true; if (!(v & 8)) go = t + 6 * REV; }
      this.typeOne = v < 0x80;
      if (v < 0x80) this.seek(v, go); else if (v < 0xc0) this.sectorCommand(v, go + (v & 4 ? SETTLE : 0));
      else if ((v & 0xf0) === 0xf0) this.writeTrack(go + (v & 4 ? SETTLE : 0));
      else this.cmd = { at: go + 5 * REV, run: (n) => this.done(n, 0x10) };   // READ ADDRESS and READ TRACK: not used
    }
    seek(v, go) {
      let left;
      if (v < 0x10) { this.track = 255; left = -255; } else if (v < 0x20) left = this.data - this.track;
      else { if (v >= 0x60) this.dir = -1; else if (v >= 0x40) this.dir = 1; left = this.dir || 1; }
      const update = v < 0x20 || (v & 0x10), restore = v < 0x10;
      const c = this.cmd = { at: go, run: (t) => {
        while (t >= c.at) {
          if (restore && this.head === 0) { this.track = 0; left = 0; }
          if (!left) {
            if (!(v & 4)) return this.done(c.at);
            const bad = !this.here() || this.track !== this.head;
            c.at += SETTLE + (bad ? 5 * REV : REV / 9); c.run = (n) => { if (n >= c.at) this.done(c.at, bad ? 0x10 : 0); }; return c.run(t);
          }
          const d = Math.sign(left); left -= d; this.dir = d;
          this.head = Math.max(0, Math.min(TRACKS - 1, this.head + d)); this.steps++; if (this.knocks.length < 64) this.knocks.push(c.at);
          if (update) this.track = (this.track + d) & 255;
          c.at += STEP[v & 3];     // 6, 12, 20 or 30 ms
        }
      } };
    }
    sectorCommand(v, go) {
      const write = !!(v & 0x20), s = this.sector;
      if (write && this.disc && this.disc.protect) { this.cmd = { at: go, run: (t) => this.done(t, 0x40) }; return; }
      const c = this.cmd = { at: go, run: (t) => {
        const tr = this.here();
        if (!this.disc) { c.at = Infinity; return; }      // no index holes to count: it waits for ever
        if (!tr || s < 1 || s > SECTORS || this.track !== this.head) { c.at = go + 5 * REV; c.run = (n) => this.done(c.at, 0x10); return this.sync(t); }
        const start = this.when(go, DATA(s) - ID * BYTE) + ID * BYTE, off = (s - 1) * SIZE; let i = 0;
        if (!write) {
          c.at = start + BYTE;
          c.run = (n) => {
            if (!this.disc) { c.at = Infinity; return; }
            while (n >= c.at) {
              if (i === SIZE) { const lost = this.drq; if (lost && n < c.at + 2 * BYTE) return; this.intrq = false; return this.done(c.at + 2 * BYTE, lost ? 4 : 0); }
              if (this.drq) this.status |= 4;
              this.data = tr[off + i++]; this.drq = true; c.at += BYTE;
              if (i === SIZE) c.at += BYTE;
            }
          };
        } else {
          const buf = new Uint8Array(SIZE);
          c.at = start - 20 * BYTE;
          c.run = (n) => {
            this.drq = true; c.at = start;
            c.run = (m) => {
              if (!this.disc) { c.at = Infinity; return; }
              while (m >= c.at) {
                if (i === SIZE) { tr.set(buf, off); this.disc.changed = this.touched = true; return this.done(c.at); }
                if (this.drq) { this.status |= 4; if (!i) return this.done(c.at); }
                buf[i++] = this.drq ? 0 : this.data; this.drq = i < SIZE; c.at += i < SIZE ? BYTE : 3 * BYTE;
              }
            };
            this.sync(n);
          };
        }
        this.sync(t);
      } };
    }
    writeTrack(go) {
      if (this.disc && this.disc.protect) { this.cmd = { at: go, run: (t) => this.done(t, 0x40) }; return; }
      const raw = []; this.drq = true;
      const c = this.cmd = { format: true, at: this.when(go, 0), run: (t) => {
        if (!this.disc) { c.at = Infinity; return; }
        while (t >= c.at) {
          if (raw.length === REV / BYTE) { this.disc.tracks[this.head * SIDES + this.side] = FD1.parse(raw, this.head, this.side); this.disc.changed = this.touched = true; return this.done(c.at); }
          if (this.drq) { this.status |= 4; if (!raw.length) return this.done(c.at); }
          raw.push(this.drq ? 0 : this.data); this.drq = true; c.at += BYTE;
        }
      } };
    }
    // What a formatting program sent: look for the ID marks and the data after
    // them (F5 = A1, F7 = two bytes of CRC). Null unless all nine are right.
    static parse(raw, head, side) {
      const tr = new Uint8Array(SECTORS * SIZE); let found = 0;
      for (let p = 1; p < raw.length; p++) {
        if (raw[p] !== 0xfe || raw[p - 1] !== 0xf5) continue;
        const [c, h, s, n, crc] = raw.slice(p + 1, p + 6);
        if (c !== head || h !== side || n !== 2 || s < 1 || s > SECTORS || crc !== 0xf7) continue;
        let q = p + 6; while (q < p + 60 && !(raw[q] === 0xfb && raw[q - 1] === 0xf5)) q++;
        if (raw[q] !== 0xfb || raw[q + 1 + SIZE] !== 0xf7) continue;
        tr.set(raw.slice(q + 1, q + 1 + SIZE), (s - 1) * SIZE); found |= 1 << s;
      }
      return found === 0x3fe ? tr : null;
    }

    // ---- the ports ----
    input(p, t) {
      this.sync(t);
      if (p === 0x80) {
        this.intrq = false;
        let s = this.status | (this.motor ? 0x80 : 0);
        if (this.typeOne) { s &= ~6; if (this.head === 0) s |= 4; if (this.motor && this.disc && t % REV < 14000) s |= 2; if (this.disc && this.disc.protect) s |= 0x40; } else if (this.drq) s |= 2;
        return s;
      }
      if (p === 0x81) return this.track;
      if (p === 0x82) return this.sector;
      if (p === 0x83) { this.drq = false; return this.data; }
      if (p === 0x84) return (this.intrq ? 0x80 : 0) | (this.drq ? 0x40 : 0) | 0x3f;
      return 0xff;
    }
    output(p, v, t) {
      this.sync(t);
      if (p === 0x80) this.command(v, t);
      else if (p === 0x81) this.track = v;
      else if (p === 0x82) this.sector = v;
      else if (p === 0x83) { this.data = v; this.drq = false; }
      else if (p === 0x84) this.side = (v >> 1) & 1;
    }
  }

  FD1.Disc = Disc;
  if (typeof module !== 'undefined' && module.exports) module.exports = FD1;
  else root.FD1 = FD1;
})(typeof window !== 'undefined' ? window : globalThis);
