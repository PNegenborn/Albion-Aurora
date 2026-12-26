// The cassette recorder of the Albion Aurora (see CASSETTE.md).
//
// A tape is a list of half waves: how many T-states the signal stays at
// one level before it flips. Playing it sets the level the Aurora reads on
// port &40; recording keeps the time between the edges the Aurora writes.
// The tape only moves while PLAY (or RECORD) is down AND the Aurora's
// motor relay is on, as on the real thing.
//
// Files: .ATB (Aurora Tape, Blocks) holds the records as bytes; .WAV the
// sound. Both turn into half waves when they go in.
'use strict';

(function (root) {
  // timings in T-states at 3.5 MHz (CASSETTE.md, section 2)
  const PILOT = 1400, SYNC1 = 400, SYNC2 = 600;
  const BIT = [[875, 1750], [437, 875]];          // [speed][bit]
  const PILOT_HEADER = 10000, PILOT_BLOCK = 625; // 4 s and 0.25 s
  const GAP = 3500000;                            // a second of silence after a file
  const CLOCK = 3500000;
  // BASICODE: 1200 bits a second. A 0 is one wave of 1200 Hz, a 1 is two
  // waves of 2400 Hz. A letter is a 0, eight bits (the lowest first), 1, 1.
  const SHORT = CLOCK / 4800, LONG = CLOCK / 2400, BC_LEADER = 24000, BASICODE = 2;

  class Tape {
    constructor() {
      this.pulses = [];      // half waves in T-states
      this.pos = 0;          // the half wave being played
      this.left = 0;         // T-states left of it
      this.level = 0;
      this.state = 'stop';   // 'stop', 'play' or 'record'
      this.motor = 0;
      this.now = 0;          // the machine's clock when we last looked
      this.lastOut = 0;
      this.since = 0;        // record: T-states since the last edge
      this.edges = [];       // this frame: [T-state, level] for the sound
      this.changed = false;  // something was recorded since the last save
    }

    get running() { return this.state !== 'stop' && this.motor; }

    // Move the tape on to the machine's time t (T-states since power on).
    sync(t) {
      const dt = t - this.now;
      this.now = t;
      if (!this.running || dt <= 0) return;
      if (this.state === 'record') { this.since += dt; return; }
      let left = this.left - dt;
      while (left <= 0) {
        // the end of a half wave: the signal flips, even after the last one
        this.level ^= 1;
        this.edges.push([t + left, this.level]);
        if (this.pos >= this.pulses.length) { this.state = 'stop'; left = 0; break; }
        left += this.pulses[this.pos++];
      }
      this.left = left;
    }

    // The Aurora wrote to port &40.
    out(t, bit, motor) {
      this.sync(t);
      if (this.state === 'record' && this.motor && bit !== this.lastOut) {
        this.pulses.push(Math.max(1, Math.round(this.since)));
        this.pos = this.pulses.length;
        this.since = 0;
        this.changed = true;
        this.edges.push([t, bit]);
      }
      this.lastOut = bit;
      if (motor !== this.motor) {
        this.motor = motor;
        if (!motor && this.state === 'record' && this.since > 0) this.flushGap();
      }
    }

    flushGap() {
      // keep the silence (up to a second), so files stay apart
      this.pulses.push(Math.min(GAP, Math.max(1, Math.round(this.since))));
      this.pos = this.pulses.length;
      this.since = 0;
    }

    // ---- the buttons ----
    play() { this.state = 'play'; if (this.left <= 0) this.left = this.pulses[this.pos++] || 0; }
    record() {
      this.pulses.length = this.pos;   // recording wipes what comes after
      this.state = 'record';
      this.since = 0;
    }
    stop() {
      if (this.state === 'record' && this.since > 0) this.flushGap();
      this.state = 'stop';
    }
    rewind() { this.stop(); this.pos = 0; this.left = 0; this.level = 0; }
    eject() { this.stop(); this.pulses = []; this.pos = 0; this.left = 0; this.changed = false; }

    // seconds played so far, and in all
    seconds(upTo = this.pos) {
      let t = 0;
      for (let i = 0; i < upTo && i < this.pulses.length; i++) t += this.pulses[i];
      return t / CLOCK;
    }

    // ---- .ATB: "ATB" 1, then per record: speed, length (2 bytes), the bytes ----
    // (speed 2: a BASICODE text as it goes on the air, STX to checksum)
    static encode(records) {
      const p = [];
      const half = (n, len) => { for (let i = 0; i < n; i++) p.push(len); };
      for (const r of records) {
        if (r.speed === BASICODE) {
          let t = 0, done = 0;     // whole T-states, without drifting away
          const wave = (n, len) => { while (n--) { t += len; const w = Math.round(t) - done; done += w; p.push(w); } };
          wave(BC_LEADER, SHORT);
          for (const b of r.bytes) for (let i = 0, w = b << 1 | 0x600; i < 11; i++, w >>= 1) w & 1 ? wave(4, SHORT) : wave(2, LONG);
          wave(BC_LEADER / 5, SHORT);
          p.push(GAP);
          continue;
        }
        half(r.bytes[0] === 0xa5 ? PILOT_HEADER : PILOT_BLOCK, PILOT);
        p.push(SYNC1, SYNC2);
        for (const b of r.bytes) {
          for (let i = 7; i >= 0; i--) half(2, BIT[r.speed][(b >> i) & 1]);
        }
        if (r.last) p.push(GAP);
      }
      return p;
    }

    // Read the records back out of the half waves, by the ROM's rules: after
    // a pilot tone and the sync come the bytes, a bit per full wave. A header
    // (24 bytes from &A5) is always at speed 0; its byte 18 gives the speed
    // of the blocks (259 bytes from &5A) that follow.
    static decode(pulses) {
      const n = pulses.length, records = [];
      const readBytes = (i, sp, count) => {
        const out = [];
        for (let k = 0; k < count; k++) {
          let b = 0;
          for (let j = 0; j < 8; j++, i += 2) {
            if (i + 1 >= n) return null;
            const w = pulses[i] + pulses[i + 1];
            if (w > (sp ? 2400 : 4800)) return null;     // silence or pilot: the record ended
            b = (b << 1) | (w > (sp ? 1312 : 2625) ? 1 : 0);
          }
          out.push(b);
        }
        return { bytes: out, end: i };
      };
      let i = 0, speed = 0;
      while (i < n) {
        let run = 0;   // a pilot tone: 200 half waves of about 1400 T
        let high = 0;  // or the leader of BASICODE: 2000 of about 729 T
        while (i < n && run < 200 && high < 2000) {
          run = pulses[i] > 1100 && pulses[i] < 1750 ? run + 1 : 0;
          high = pulses[i] > 500 && pulses[i] < 1000 ? high + 1 : 0;
          i++;
        }
        if (high === 2000) {
          const r = Tape.basicode(pulses, i);
          if (r.bytes.length > 3) records.push({ speed: BASICODE, bytes: r.bytes });
          i = r.end;
          continue;
        }
        while (i < n && pulses[i] >= 700) i++;
        i += 2;        // the sync
        for (const sp of [speed, 0]) {
          const m = readBytes(i, sp, 1);
          if (!m) continue;
          const len = m.bytes[0] === 0xa5 && sp === 0 ? 24 : m.bytes[0] === 0x5a ? 259 : 0;
          if (!len) continue;
          const r = readBytes(i, sp, len);
          if (!r) continue;
          records.push({ speed: sp, bytes: r.bytes });
          if (len === 24) speed = r.bytes[18] & 1;
          i = r.end;
          break;
        }
      }
      return records;
    }

    // The letters of a BASICODE text, from half wave i to the silence after it.
    static basicode(pulses, i) {
      const out = [], n = pulses.length, wide = (k) => k + 1 < n && pulses[k] + pulses[k + 1] > 2187;
      for (;;) {
        const from = i;
        while (i < n && pulses[i] < 1094) i++;
        if (i >= n || pulses[i] > 4000 || out.length && i - from > 2000) return { bytes: out, end: i };
        i += 2;
        let b = 0;
        for (let j = 0; j < 8; j++) if (wide(i)) i += 2; else { b |= 1 << j; i += 4; }
        out.push(b);
        if (out.length > 65000) return { bytes: out, end: i };
      }
    }

    // A BASICODE text as bytes for the tape: bit 7 is always 1, except perhaps
    // in the last one, the checksum.
    static basicodeBytes(text) {
      const b = [0x82, ...[...text.replace(/\r?\n/g, '\r')].map((c) => c.charCodeAt(0) & 127 | 128), 0x83];
      return [...b, b.reduce((x, y) => x ^ y, 0)];
    }

    toATB() {
      const recs = Tape.decode(this.pulses);
      const out = [0x41, 0x54, 0x42, 1];
      for (const r of recs) out.push(r.speed, r.bytes.length & 255, r.bytes.length >> 8, ...r.bytes);
      return new Uint8Array(out);
    }

    loadATB(data) {
      if (data[0] !== 0x41 || data[1] !== 0x54 || data[2] !== 0x42) throw new Error('not an ATB file');
      const recs = [];
      for (let i = 4; i + 3 <= data.length;) {
        const len = data[i + 1] | (data[i + 2] << 8);
        recs.push({ speed: data[i] & 3, bytes: Array.from(data.subarray(i + 3, i + 3 + len)) });
        i += 3 + len;
      }
      // a gap after the last block of every file
      recs.forEach((r, k) => { r.last = k === recs.length - 1 || recs[k + 1].bytes[0] === 0xa5 || recs[k + 1].speed === BASICODE; });
      this.eject();
      this.pulses = Tape.encode(recs);
    }

    // ---- .WAV: 8 bit mono, 44100 Hz, a square wave ----
    toWAV(rate = 44100) {
      let total = 0;
      for (const p of this.pulses) total += p;
      const n = Math.ceil(total * rate / CLOCK);
      const buf = new Uint8Array(44 + n);
      const dv = new DataView(buf.buffer);
      const str = (o, s) => { for (let i = 0; i < s.length; i++) buf[o + i] = s.charCodeAt(i); };
      str(0, 'RIFF'); dv.setUint32(4, 36 + n, true); str(8, 'WAVEfmt ');
      dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
      dv.setUint32(24, rate, true); dv.setUint32(28, rate, true);
      dv.setUint16(32, 1, true); dv.setUint16(34, 8, true);
      str(36, 'data'); dv.setUint32(40, n, true);
      let lvl = 0, k = 0, next = this.pulses[0] || Infinity;
      for (let s = 0; s < n; s++) {
        const ts = s * CLOCK / rate;
        while (ts >= next && k < this.pulses.length) { lvl ^= 1; k++; next += this.pulses[k] || Infinity; }
        buf[44 + s] = lvl ? 0xc0 : 0x40;
      }
      return buf;
    }

    // any PCM .WAV: the edges are where the signal crosses the middle
    loadWAV(data) {
      const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);
      let o = 12, rate = 44100, bits = 8, ch = 1, start = 0, len = 0;
      while (o + 8 <= data.length) {
        const id = String.fromCharCode(data[o], data[o + 1], data[o + 2], data[o + 3]);
        const size = dv.getUint32(o + 4, true);
        if (id === 'fmt ') { ch = dv.getUint16(o + 10, true); rate = dv.getUint32(o + 12, true); bits = dv.getUint16(o + 22, true); }
        if (id === 'data') { start = o + 8; len = Math.min(size, data.length - start); break; }
        o += 8 + size + (size & 1);
      }
      if (!start) throw new Error('not a WAV file');
      const step = (bits / 8) * ch, count = Math.floor(len / step);
      const sample = (i) => bits === 8 ? data[start + i * step] - 128 : dv.getInt16(start + i * step, true) / 256;
      const all = new Float32Array(count);
      for (let i = 0; i < count; i++) all[i] = sample(i) / 128;
      this.loadSamples(all, rate);
    }

    // Sound of any kind, -1 to 1: a real recording, from a WAV or an MP3. What
    // the comparator behind the socket does: take away the hum and the slope,
    // follow how loud it is, and note where the signal goes through the middle.
    loadSamples(x, rate) {
      const pulses = [], slow = Math.exp(-1 / (rate * 0.0005)), fall = Math.exp(-1 / (rate * 0.3));
      let mean = 0, loud = 0.05, lvl = (x[0] || 0) > 0 ? 1 : 0, last = 0, before = 0, cross = 0;
      for (let i = 0; i < x.length; i++) {
        mean = mean * slow + x[i] * (1 - slow);
        const v = x[i] - mean;
        loud = Math.max(Math.abs(v), loud * fall, 0.01);
        if (before <= 0 !== v <= 0) cross = i - (v === before ? 0 : v / (v - before));
        const l = v > loud * 0.2 ? 1 : v < -loud * 0.2 ? 0 : lvl;
        if (l !== lvl) { pulses.push(Math.max(1, Math.round((cross - last) * CLOCK / rate))); last = cross; lvl = l; }
        before = v;
      }
      this.eject();
      this.pulses = pulses;
    }
  }

  Tape.PILOT = PILOT;
  if (typeof module !== 'undefined' && module.exports) module.exports = Tape;
  else root.Tape = Tape;
})(typeof window !== 'undefined' ? window : globalThis);
