// AY-3-8910 sound chip at 1.75 MHz, as used in the Albion Aurora.
// Register writes carry a time stamp (T-states into the frame) so that
// the sound changes at the right moment within a frame.
'use strict';

(function (root) {
  // Approximate AY volume curve (16 logarithmic steps).
  const VOL = [0, 0.0137, 0.0205, 0.0291, 0.0423, 0.0618, 0.0847, 0.1369,
    0.1691, 0.2647, 0.3527, 0.4499, 0.5704, 0.6873, 0.8482, 1.0];
  const MASK = [0xff, 0x0f, 0xff, 0x0f, 0xff, 0x0f, 0x1f, 0xff, 0x1f, 0x1f, 0x1f, 0xff, 0xff, 0x0f, 0xff, 0xff];

  class AY {
    constructor(clock = 1750000) {
      this.clock = clock;
      this.tickRate = clock / 8;   // internal step: tone toggles every TP steps
      this.reset();
    }

    reset() {
      this.regs = new Uint8Array(16);     // as the sound hears them
      this.written = new Uint8Array(16);  // as the Z80 reads them back
      this.sel = 0;
      this.toneCnt = [0, 0, 0];
      this.toneOut = [0, 0, 0];
      this.noiseCnt = 0;
      this.noiseLfsr = 1;
      this.noiseOut = 0;
      this.envCnt = 0;
      this.envStep = 15;
      this.envAttack = 0;
      this.envAlt = 0;
      this.envHold = 0;
      this.envHolding = false;
      this.pending = [];          // [frac of frame, reg, value]
      this.portA = 0xff;          // joystick 1 (active low)
      this.portB = 0xff;          // joystick 2
    }

    select(v) { this.sel = v & 15; }
    readData() {
      if (this.sel === 14) return this.portA;
      if (this.sel === 15) return this.portB;
      return this.written[this.sel];
    }
    // pos: position within the current frame, 0..1
    writeData(v, pos) { this.written[this.sel] = v & MASK[this.sel]; this.pending.push([pos, this.sel, v & MASK[this.sel]]); }

    apply(reg, v) {
      this.regs[reg] = v;
      if (reg === 13) {
        this.envStep = 15;
        this.envAttack = (v & 4) ? 15 : 0;
        if (v & 8) { this.envHold = v & 1; this.envAlt = v & 2; }
        else { this.envHold = 1; this.envAlt = this.envAttack; }
        this.envHolding = false;
        this.envCnt = 0;
      }
    }

    // Produce `n` samples for one frame at `rate` Hz into `out` (Float32Array).
    render(out, n, rate) {
      const r = this.regs;
      const steps = this.tickRate / rate;
      let acc = 0, p = 0;
      this.pending.sort((a, b) => a[0] - b[0]);
      for (let i = 0; i < n; i++) {
        while (p < this.pending.length && this.pending[p][0] * n <= i) { this.apply(this.pending[p][1], this.pending[p][2]); p++; }
        acc += steps;
        let sum = 0, count = 0;
        while (acc >= 1) {
          acc -= 1;
          // tones
          for (let c = 0; c < 3; c++) {
            const tp = (r[c * 2] | (r[c * 2 + 1] << 8)) || 1;
            if (++this.toneCnt[c] >= tp) { this.toneCnt[c] = 0; this.toneOut[c] ^= 1; }
          }
          // noise (half the rate of the tone step)
          const np = (r[6] || 1) * 2;
          if (++this.noiseCnt >= np) {
            this.noiseCnt = 0;
            const bit = (this.noiseLfsr ^ (this.noiseLfsr >> 3)) & 1;
            this.noiseLfsr = (this.noiseLfsr >> 1) | (bit << 16);
            this.noiseOut = this.noiseLfsr & 1;
          }
          // envelope
          const ep = ((r[11] | (r[12] << 8)) || 1) * 2;
          if (++this.envCnt >= ep) {
            this.envCnt = 0;
            if (!this.envHolding) {
              this.envStep--;
              if (this.envStep < 0) {
                if (this.envHold) {
                  if (this.envAlt) this.envAttack ^= 15;
                  this.envHolding = true;
                  this.envStep = 0;
                } else {
                  if (this.envAlt) this.envAttack ^= 15;
                  this.envStep = 15;
                }
              }
            }
          }
          const env = this.envStep ^ this.envAttack;
          const mix = r[7];
          let s = 0;
          for (let c = 0; c < 3; c++) {
            const on = (this.toneOut[c] | ((mix >> c) & 1)) & (this.noiseOut | ((mix >> (c + 3)) & 1));
            if (on) {
              const vr = r[8 + c];
              s += VOL[(vr & 16) ? env : vr & 15];
            }
          }
          sum += s; count++;
        }
        out[i] = count ? (sum / count) / 3 : (out[i - 1] || 0);
      }
      while (p < this.pending.length) { this.apply(this.pending[p][1], this.pending[p][2]); p++; }
      this.pending.length = 0;
    }
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = AY;
  else root.AY = AY;
})(typeof window !== 'undefined' ? window : globalThis);
