// Z80 CPU core for the Albion Aurora emulator.
// Instruction-exact timing in T-states; documented behaviour plus the common
// undocumented parts (IXH/IXL, SLL, flags 3 and 5, DDCB register copies).
// Works in the browser and in Node (for the tools and tests).
'use strict';

(function (root) {
  const FC = 0x01, FN = 0x02, FPV = 0x04, FX = 0x08, FH = 0x10, FY = 0x20, FZ = 0x40, FS = 0x80;

  const SZ53 = new Uint8Array(256), SZ53P = new Uint8Array(256), PAR = new Uint8Array(256);
  for (let i = 0; i < 256; i++) {
    let p = 0;
    for (let b = 0; b < 8; b++) p ^= (i >> b) & 1;
    PAR[i] = p ? 0 : FPV;
    SZ53[i] = (i & (FS | FX | FY)) | (i ? 0 : FZ);
    SZ53P[i] = SZ53[i] | PAR[i];
  }

  class Z80 {
    // bus: { read(addr), write(addr, v), input(port), output(port, v), intVector() }
    constructor(bus) {
      this.bus = bus;
      this.reset();
    }

    reset() {
      this.a = 0xff; this.f = 0xff;
      this.b = 0; this.c = 0; this.d = 0; this.e = 0; this.h = 0; this.l = 0;
      this.a_ = 0xff; this.f_ = 0xff;
      this.b_ = 0; this.c_ = 0; this.d_ = 0; this.e_ = 0; this.h_ = 0; this.l_ = 0;
      this.ix = 0xffff; this.iy = 0xffff;
      this.sp = 0xffff; this.pc = 0;
      this.i = 0; this.r = 0;
      this.iff1 = 0; this.iff2 = 0; this.im = 0;
      this.halted = false;
      this.eiDelay = false;
      this.intLine = false;     // level-triggered /INT
      this.nmiPending = false;  // edge-triggered /NMI
    }

    // ---- register pairs ----
    get bc() { return (this.b << 8) | this.c; }
    set bc(v) { this.b = (v >> 8) & 0xff; this.c = v & 0xff; }
    get de() { return (this.d << 8) | this.e; }
    set de(v) { this.d = (v >> 8) & 0xff; this.e = v & 0xff; }
    get hl() { return (this.h << 8) | this.l; }
    set hl(v) { this.h = (v >> 8) & 0xff; this.l = v & 0xff; }
    get af() { return (this.a << 8) | this.f; }
    set af(v) { this.a = (v >> 8) & 0xff; this.f = v & 0xff; }

    // ---- memory helpers ----
    rd(a) { return this.bus.read(a & 0xffff); }
    wr(a, v) { this.bus.write(a & 0xffff, v & 0xff); }
    rd16(a) { return this.rd(a) | (this.rd(a + 1) << 8); }
    wr16(a, v) { this.wr(a, v); this.wr(a + 1, v >> 8); }
    incR() { this.r = (this.r & 0x80) | ((this.r + 1) & 0x7f); }
    fetchOp() { const v = this.rd(this.pc); this.pc = (this.pc + 1) & 0xffff; this.incR(); return v; }
    fetch8() { const v = this.rd(this.pc); this.pc = (this.pc + 1) & 0xffff; return v; }
    fetch16() { const v = this.rd16(this.pc); this.pc = (this.pc + 2) & 0xffff; return v; }
    fetchD() { const v = this.fetch8(); return v < 128 ? v : v - 256; }
    push(v) { this.sp = (this.sp - 2) & 0xffff; this.wr16(this.sp, v); }
    pop() { const v = this.rd16(this.sp); this.sp = (this.sp + 2) & 0xffff; return v; }

    // ---- one instruction (or interrupt); returns T-states ----
    step() {
      if (this.nmiPending) {
        this.nmiPending = false;
        this.halted = false;
        this.iff1 = 0;
        this.incR();
        this.push(this.pc);
        this.pc = 0x66;
        return 11;
      }
      const delay = this.eiDelay;
      this.eiDelay = false;
      if (this.intLine && this.iff1 && !delay) return this.interrupt();
      if (this.halted) { this.incR(); return 4; }
      return this.exec(this.fetchOp(), 0);
    }

    interrupt() {
      this.halted = false;
      this.iff1 = this.iff2 = 0;
      this.incR();
      this.push(this.pc);
      if (this.im === 2) {
        const vec = (this.i << 8) | (this.bus.intVector ? this.bus.intVector() : 0xff);
        this.pc = this.rd16(vec);
        return 19;
      }
      this.pc = 0x38; // IM 1, and IM 0 with RST 38 (&FF) on the bus
      return 13;
    }

    // ---- 8-bit register access by code (0..7 = B C D E H L (HL) A) ----
    // idx: 0 = HL, 1 = IX, 2 = IY (H and L become IXH/IXL etc.)
    getR(code, idx) {
      switch (code) {
        case 0: return this.b; case 1: return this.c;
        case 2: return this.d; case 3: return this.e;
        case 4: return idx === 0 ? this.h : idx === 1 ? this.ix >> 8 : this.iy >> 8;
        case 5: return idx === 0 ? this.l : idx === 1 ? this.ix & 0xff : this.iy & 0xff;
        case 7: return this.a;
      }
      throw new Error('getR ' + code);
    }
    setR(code, idx, v) {
      v &= 0xff;
      switch (code) {
        case 0: this.b = v; return; case 1: this.c = v; return;
        case 2: this.d = v; return; case 3: this.e = v; return;
        case 4:
          if (idx === 0) this.h = v;
          else if (idx === 1) this.ix = (this.ix & 0xff) | (v << 8);
          else this.iy = (this.iy & 0xff) | (v << 8);
          return;
        case 5:
          if (idx === 0) this.l = v;
          else if (idx === 1) this.ix = (this.ix & 0xff00) | v;
          else this.iy = (this.iy & 0xff00) | v;
          return;
        case 7: this.a = v; return;
      }
      throw new Error('setR ' + code);
    }
    getHL(idx) { return idx === 0 ? this.hl : idx === 1 ? this.ix : this.iy; }
    setHL(idx, v) { v &= 0xffff; if (idx === 0) this.hl = v; else if (idx === 1) this.ix = v; else this.iy = v; }
    // address of (HL) / (IX+d) / (IY+d); reads the displacement
    addrHL(idx) { return idx === 0 ? this.hl : ((idx === 1 ? this.ix : this.iy) + this.fetchD()) & 0xffff; }

    getRP(p, idx) { switch (p) { case 0: return this.bc; case 1: return this.de; case 2: return this.getHL(idx); default: return this.sp; } }
    setRP(p, idx, v) { switch (p) { case 0: this.bc = v; break; case 1: this.de = v; break; case 2: this.setHL(idx, v); break; default: this.sp = v & 0xffff; } }
    getRP2(p, idx) { return p === 3 ? this.af : this.getRP(p, idx); }
    setRP2(p, idx, v) { if (p === 3) this.af = v; else this.setRP(p, idx, v); }

    cond(y) {
      switch (y) {
        case 0: return !(this.f & FZ); case 1: return !!(this.f & FZ);
        case 2: return !(this.f & FC); case 3: return !!(this.f & FC);
        case 4: return !(this.f & FPV); case 5: return !!(this.f & FPV);
        case 6: return !(this.f & FS); default: return !!(this.f & FS);
      }
    }

    // ---- ALU ----
    add8(v, cy) {
      const a = this.a, r = a + v + cy;
      this.f = SZ53[r & 0xff] | (r > 0xff ? FC : 0) | ((a ^ v ^ r) & FH) | (((a ^ r) & (v ^ r) & 0x80) ? FPV : 0);
      this.a = r & 0xff;
    }
    sub8(v, cy, store) {
      const a = this.a, r = a - v - cy;
      const f = FN | (r < 0 ? FC : 0) | ((a ^ v ^ r) & FH) | (((a ^ v) & (a ^ r) & 0x80) ? FPV : 0);
      if (store) { this.a = r & 0xff; this.f = f | SZ53[r & 0xff]; }
      else this.f = f | (SZ53[r & 0xff] & ~(FX | FY)) | (v & (FX | FY)); // CP: flags 3,5 from operand
    }
    alu(y, v) {
      switch (y) {
        case 0: this.add8(v, 0); break;
        case 1: this.add8(v, this.f & FC); break;
        case 2: this.sub8(v, 0, true); break;
        case 3: this.sub8(v, this.f & FC, true); break;
        case 4: this.a &= v; this.f = SZ53P[this.a] | FH; break;
        case 5: this.a ^= v; this.f = SZ53P[this.a]; break;
        case 6: this.a |= v; this.f = SZ53P[this.a]; break;
        case 7: this.sub8(v, 0, false); break;
      }
    }
    inc8(v) {
      const r = (v + 1) & 0xff;
      this.f = (this.f & FC) | SZ53[r] | ((r & 0x0f) === 0 ? FH : 0) | (r === 0x80 ? FPV : 0);
      return r;
    }
    dec8(v) {
      const r = (v - 1) & 0xff;
      this.f = (this.f & FC) | FN | SZ53[r] | ((v & 0x0f) === 0 ? FH : 0) | (v === 0x80 ? FPV : 0);
      return r;
    }
    add16(a, b) {
      const r = a + b;
      this.f = (this.f & (FS | FZ | FPV)) | ((r >> 8) & (FX | FY)) | (((a ^ b ^ r) >> 8) & FH) | (r > 0xffff ? FC : 0);
      return r & 0xffff;
    }
    adc16(v) {
      const hl = this.hl, r = hl + v + (this.f & FC);
      this.f = ((r >> 8) & (FS | FX | FY)) | (((hl ^ v ^ r) >> 8) & FH) | (r > 0xffff ? FC : 0) |
        ((r & 0xffff) ? 0 : FZ) | (((hl ^ r) & (v ^ r) & 0x8000) ? FPV : 0);
      this.hl = r & 0xffff;
    }
    sbc16(v) {
      const hl = this.hl, r = hl - v - (this.f & FC);
      this.f = FN | ((r >> 8) & (FS | FX | FY)) | (((hl ^ v ^ r) >> 8) & FH) | (r < 0 ? FC : 0) |
        ((r & 0xffff) ? 0 : FZ) | (((hl ^ v) & (hl ^ r) & 0x8000) ? FPV : 0);
      this.hl = r & 0xffff;
    }
    rot(y, v) {
      let r, c;
      switch (y) {
        case 0: c = v >> 7; r = ((v << 1) | c) & 0xff; break;                 // RLC
        case 1: c = v & 1; r = (v >> 1) | (c << 7); break;                    // RRC
        case 2: c = v >> 7; r = ((v << 1) | (this.f & FC)) & 0xff; break;     // RL
        case 3: c = v & 1; r = (v >> 1) | ((this.f & FC) << 7); break;        // RR
        case 4: c = v >> 7; r = (v << 1) & 0xff; break;                        // SLA
        case 5: c = v & 1; r = (v >> 1) | (v & 0x80); break;                   // SRA
        case 6: c = v >> 7; r = ((v << 1) | 1) & 0xff; break;                  // SLL (undocumented)
        default: c = v & 1; r = v >> 1; break;                                 // SRL
      }
      this.f = SZ53P[r] | c;
      return r;
    }
    bit(n, v, xy) {
      let f = (this.f & FC) | FH | (xy & (FX | FY));
      if (v & (1 << n)) { if (n === 7) f |= FS; } else f |= FZ | FPV;
      this.f = f;
    }
    daa() {
      const a = this.a;
      let t = 0, c = this.f & FC, h;
      if ((this.f & FH) || (a & 0x0f) > 9) t = 0x06;
      if (c || a > 0x99) { t |= 0x60; c = FC; }
      if (this.f & FN) { h = (this.f & FH) && (a & 0x0f) < 6; this.a = (a - t) & 0xff; }
      else { h = (a & 0x0f) > 9; this.a = (a + t) & 0xff; }
      this.f = (this.f & FN) | SZ53P[this.a] | (h ? FH : 0) | c;
    }

    // ---- main opcode table ----
    exec(op, idx) {
      const x = op >> 6, y = (op >> 3) & 7, z = op & 7, p = y >> 1, q = y & 1;
      switch (x) {
        case 0:
          switch (z) {
            case 0:
              switch (y) {
                case 0: return 4;                                       // NOP
                case 1: {                                               // EX AF,AF'
                  let t = this.a; this.a = this.a_; this.a_ = t;
                  t = this.f; this.f = this.f_; this.f_ = t; return 4;
                }
                case 2: {                                               // DJNZ
                  const d = this.fetchD();
                  this.b = (this.b - 1) & 0xff;
                  if (this.b) { this.pc = (this.pc + d) & 0xffff; return 13; }
                  return 8;
                }
                case 3: { const d = this.fetchD(); this.pc = (this.pc + d) & 0xffff; return 12; }
                default: {                                              // JR cc
                  const d = this.fetchD();
                  if (this.cond(y - 4)) { this.pc = (this.pc + d) & 0xffff; return 12; }
                  return 7;
                }
              }
            case 1:
              if (!q) { this.setRP(p, idx, this.fetch16()); return 10; }
              this.setHL(idx, this.add16(this.getHL(idx), this.getRP(p, idx))); return 11;
            case 2:
              switch (y) {
                case 0: this.wr(this.bc, this.a); return 7;
                case 1: this.a = this.rd(this.bc); return 7;
                case 2: this.wr(this.de, this.a); return 7;
                case 3: this.a = this.rd(this.de); return 7;
                case 4: this.wr16(this.fetch16(), this.getHL(idx)); return 16;
                case 5: this.setHL(idx, this.rd16(this.fetch16())); return 16;
                case 6: this.wr(this.fetch16(), this.a); return 13;
                default: this.a = this.rd(this.fetch16()); return 13;
              }
            case 3:
              this.setRP(p, idx, (this.getRP(p, idx) + (q ? -1 : 1)) & 0xffff); return 6;
            case 4:
              if (y === 6) { const a = this.addrHL(idx); this.wr(a, this.inc8(this.rd(a))); return idx ? 19 : 11; }
              this.setR(y, idx, this.inc8(this.getR(y, idx))); return 4;
            case 5:
              if (y === 6) { const a = this.addrHL(idx); this.wr(a, this.dec8(this.rd(a))); return idx ? 19 : 11; }
              this.setR(y, idx, this.dec8(this.getR(y, idx))); return 4;
            case 6:
              if (y === 6) { const a = this.addrHL(idx); this.wr(a, this.fetch8()); return idx ? 15 : 10; }
              this.setR(y, idx, this.fetch8()); return 7;
            default:
              switch (y) {
                case 0: { const c = this.a >> 7; this.a = ((this.a << 1) | c) & 0xff; this.f = (this.f & (FS | FZ | FPV)) | (this.a & (FX | FY)) | c; return 4; }
                case 1: { const c = this.a & 1; this.a = (this.a >> 1) | (c << 7); this.f = (this.f & (FS | FZ | FPV)) | (this.a & (FX | FY)) | c; return 4; }
                case 2: { const c = this.a >> 7; this.a = ((this.a << 1) | (this.f & FC)) & 0xff; this.f = (this.f & (FS | FZ | FPV)) | (this.a & (FX | FY)) | c; return 4; }
                case 3: { const c = this.a & 1; this.a = (this.a >> 1) | ((this.f & FC) << 7); this.f = (this.f & (FS | FZ | FPV)) | (this.a & (FX | FY)) | c; return 4; }
                case 4: this.daa(); return 4;
                case 5: this.a ^= 0xff; this.f = (this.f & (FS | FZ | FPV | FC)) | FH | FN | (this.a & (FX | FY)); return 4;
                case 6: this.f = (this.f & (FS | FZ | FPV)) | FC | (this.a & (FX | FY)); return 4;
                default: this.f = (this.f & (FS | FZ | FPV)) | ((this.f & FC) ? FH : FC) | (this.a & (FX | FY)); return 4;
              }
          }
        case 1:
          if (op === 0x76) { this.halted = true; return 4; }   // HALT
          if (y === 6) { const a = this.addrHL(idx); this.wr(a, this.getR(z, 0)); return idx ? 15 : 7; }
          if (z === 6) { const a = this.addrHL(idx); this.setR(y, 0, this.rd(a)); return idx ? 15 : 7; }
          this.setR(y, idx, this.getR(z, idx)); return 4;
        case 2:
          if (z === 6) { const a = this.addrHL(idx); this.alu(y, this.rd(a)); return idx ? 15 : 7; }
          this.alu(y, this.getR(z, idx)); return 4;
        default:
          switch (z) {
            case 0:
              if (this.cond(y)) { this.pc = this.pop(); return 11; }
              return 5;
            case 1:
              if (!q) { this.setRP2(p, idx, this.pop()); return 10; }
              switch (p) {
                case 0: this.pc = this.pop(); return 10;                 // RET
                case 1: {                                                // EXX
                  let t;
                  t = this.b; this.b = this.b_; this.b_ = t; t = this.c; this.c = this.c_; this.c_ = t;
                  t = this.d; this.d = this.d_; this.d_ = t; t = this.e; this.e = this.e_; this.e_ = t;
                  t = this.h; this.h = this.h_; this.h_ = t; t = this.l; this.l = this.l_; this.l_ = t;
                  return 4;
                }
                case 2: this.pc = this.getHL(idx); return 4;              // JP (HL)
                default: this.sp = this.getHL(idx); return 6;             // LD SP,HL
              }
            case 2: { const nn = this.fetch16(); if (this.cond(y)) this.pc = nn; return 10; }
            case 3:
              switch (y) {
                case 0: this.pc = this.fetch16(); return 10;
                case 1: return idx ? this.execIndexCB(idx) : this.execCB();
                case 2: { const n = this.fetch8(); this.bus.output((this.a << 8) | n, this.a); return 11; }
                case 3: { const n = this.fetch8(); this.a = this.bus.input((this.a << 8) | n) & 0xff; return 11; }
                case 4: {                                                // EX (SP),HL
                  const v = this.rd16(this.sp); this.wr16(this.sp, this.getHL(idx)); this.setHL(idx, v); return 19;
                }
                case 5: { const t = this.de; this.de = this.hl; this.hl = t; return 4; } // EX DE,HL
                case 6: this.iff1 = this.iff2 = 0; return 4;             // DI
                default: this.iff1 = this.iff2 = 1; this.eiDelay = true; return 4; // EI
              }
            case 4: {
              const nn = this.fetch16();
              if (this.cond(y)) { this.push(this.pc); this.pc = nn; return 17; }
              return 10;
            }
            case 5:
              if (!q) { this.push(this.getRP2(p, idx)); return 11; }
              switch (p) {
                case 0: { const nn = this.fetch16(); this.push(this.pc); this.pc = nn; return 17; }
                case 1: return 4 + this.exec(this.fetchOp(), 1);         // DD
                case 2: return this.execED();                            // ED
                default: return 4 + this.exec(this.fetchOp(), 2);        // FD
              }
            case 6: this.alu(y, this.fetch8()); return 7;
            default: this.push(this.pc); this.pc = y * 8; return 11;     // RST
          }
      }
    }

    // ---- CB prefix ----
    execCB() {
      const op = this.fetchOp(), x = op >> 6, y = (op >> 3) & 7, z = op & 7;
      if (z === 6) {
        const a = this.hl, v = this.rd(a);
        switch (x) {
          case 0: this.wr(a, this.rot(y, v)); return 15;
          case 1: this.bit(y, v, a >> 8); return 12;
          case 2: this.wr(a, v & ~(1 << y)); return 15;
          default: this.wr(a, v | (1 << y)); return 15;
        }
      }
      const v = this.getR(z, 0);
      switch (x) {
        case 0: this.setR(z, 0, this.rot(y, v)); return 8;
        case 1: this.bit(y, v, v); return 8;
        case 2: this.setR(z, 0, v & ~(1 << y)); return 8;
        default: this.setR(z, 0, v | (1 << y)); return 8;
      }
    }

    // ---- DDCB / FDCB: displacement first, then the opcode ----
    execIndexCB(idx) {
      const a = ((idx === 1 ? this.ix : this.iy) + this.fetchD()) & 0xffff;
      const op = this.fetch8(), x = op >> 6, y = (op >> 3) & 7, z = op & 7;
      const v = this.rd(a);
      let r;
      switch (x) {
        case 0: r = this.rot(y, v); break;
        case 1: this.bit(y, v, a >> 8); return 16;  // 4 (DD) + 16 = 20
        case 2: r = v & ~(1 << y); break;
        default: r = v | (1 << y); break;
      }
      this.wr(a, r);
      if (z !== 6) this.setR(z, 0, r);  // undocumented register copy
      return 19;                          // 4 (DD) + 19 = 23
    }

    // ---- ED prefix ----
    execED() {
      const op = this.fetchOp(), x = op >> 6, y = (op >> 3) & 7, z = op & 7, p = y >> 1, q = y & 1;
      if (x === 1) {
        switch (z) {
          case 0: {                                                   // IN r,(C)
            const v = this.bus.input(this.bc) & 0xff;
            this.f = (this.f & FC) | SZ53P[v];
            if (y !== 6) this.setR(y, 0, v);
            return 12;
          }
          case 1: this.bus.output(this.bc, y === 6 ? 0 : this.getR(y, 0)); return 12;
          case 2: if (q) this.adc16(this.getRP(p, 0)); else this.sbc16(this.getRP(p, 0)); return 15;
          case 3: {
            const nn = this.fetch16();
            if (q) this.setRP(p, 0, this.rd16(nn)); else this.wr16(nn, this.getRP(p, 0));
            return 20;
          }
          case 4: { const v = this.a; this.a = 0; this.sub8(v, 0, true); return 8; } // NEG
          case 5: this.iff1 = this.iff2; this.pc = this.pop(); return 14;           // RETN / RETI
          case 6: this.im = [0, 0, 1, 2][y & 3]; return 8;
          default:
            switch (y) {
              case 0: this.i = this.a; return 9;
              case 1: this.r = this.a; return 9;
              case 2: this.a = this.i; this.f = (this.f & FC) | SZ53[this.a] | (this.iff2 ? FPV : 0); return 9;
              case 3: this.a = this.r; this.f = (this.f & FC) | SZ53[this.a] | (this.iff2 ? FPV : 0); return 9;
              case 4: {                                               // RRD
                const v = this.rd(this.hl);
                this.wr(this.hl, ((this.a << 4) | (v >> 4)) & 0xff);
                this.a = (this.a & 0xf0) | (v & 0x0f);
                this.f = (this.f & FC) | SZ53P[this.a];
                return 18;
              }
              case 5: {                                               // RLD
                const v = this.rd(this.hl);
                this.wr(this.hl, ((v << 4) | (this.a & 0x0f)) & 0xff);
                this.a = (this.a & 0xf0) | (v >> 4);
                this.f = (this.f & FC) | SZ53P[this.a];
                return 18;
              }
              default: return 8;
            }
        }
      }
      if (x === 2 && z <= 3 && y >= 4) return this.block(y, z);
      return 8; // undefined ED: acts as two NOPs
    }

    // ---- block instructions: LDI CPI INI OUTI (+ D, R, DR variants) ----
    block(y, z) {
      const dec = y & 1, rep = y & 2, step = dec ? -1 : 1;
      switch (z) {
        case 0: {                                                     // LDI/LDD/LDIR/LDDR
          const v = this.rd(this.hl);
          this.wr(this.de, v);
          this.hl = (this.hl + step) & 0xffff;
          this.de = (this.de + step) & 0xffff;
          this.bc = (this.bc - 1) & 0xffff;
          const n = (v + this.a) & 0xff;
          this.f = (this.f & (FS | FZ | FC)) | (this.bc ? FPV : 0) | (n & FX) | ((n & 0x02) ? FY : 0);
          if (rep && this.bc) { this.pc = (this.pc - 2) & 0xffff; return 21; }
          return 16;
        }
        case 1: {                                                     // CPI/CPD/CPIR/CPDR
          const v = this.rd(this.hl), r = (this.a - v) & 0xff;
          const h = ((this.a & 0x0f) - (v & 0x0f)) & 0x10;
          this.hl = (this.hl + step) & 0xffff;
          this.bc = (this.bc - 1) & 0xffff;
          const n = (r - (h ? 1 : 0)) & 0xff;
          this.f = (this.f & FC) | FN | (SZ53[r] & ~(FX | FY)) | h | (this.bc ? FPV : 0) | (n & FX) | ((n & 0x02) ? FY : 0);
          if (rep && this.bc && r) { this.pc = (this.pc - 2) & 0xffff; return 21; }
          return 16;
        }
        case 2: {                                                     // INI/IND/INIR/INDR
          const v = this.bus.input(this.bc) & 0xff;
          this.wr(this.hl, v);
          this.b = (this.b - 1) & 0xff;
          this.hl = (this.hl + step) & 0xffff;
          this.f = SZ53[this.b] | FN;
          if (rep && this.b) { this.pc = (this.pc - 2) & 0xffff; return 21; }
          return 16;
        }
        default: {                                                    // OUTI/OUTD/OTIR/OTDR
          const v = this.rd(this.hl);
          this.b = (this.b - 1) & 0xff;
          this.bus.output(this.bc, v);
          this.hl = (this.hl + step) & 0xffff;
          this.f = SZ53[this.b] | FN;
          if (rep && this.b) { this.pc = (this.pc - 2) & 0xffff; return 21; }
          return 16;
        }
      }
    }
  }

  Z80.FLAGS = { FC, FN, FPV, FX, FH, FY, FZ, FS };
  if (typeof module !== 'undefined' && module.exports) module.exports = Z80;
  else root.Z80 = Z80;
})(typeof window !== 'undefined' ? window : globalThis);
