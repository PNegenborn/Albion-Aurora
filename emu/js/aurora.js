// The Albion Aurora machine: memory, I/O and the timing of one frame
// (see SYSTEM.md). 312 lines of 224 T-states = 69888 T-states per frame.
'use strict';

(function (root) {
  const isNode = typeof module !== 'undefined' && module.exports;
  const Z80 = isNode ? require('./z80.js') : root.Z80;
  const Iris = isNode ? require('./iris.js') : root.Iris;
  const AY = isNode ? require('./ay.js') : root.AY;
  const Keyboard = isNode ? require('./keyboard.js') : root.Keyboard;
  const Tape = isNode ? require('./tape.js') : root.Tape;

  const T_LINE = 224, T_ACTIVE = 128, T_FRAME = T_LINE * 312;

  class Aurora {
    constructor(rom, opts = {}) {
      this.ram = new Uint8Array(65536);
      this.rom = new Uint8Array(16384).fill(0xff);
      this.rom.set(rom.subarray(0, 16384));
      this.expRom = opts.cartridge ? new Uint8Array(16384).fill(0xff) : null;
      if (opts.cartridge) this.expRom.set(opts.cartridge.subarray(0, 16384));
      this.iris = new Iris(opts.revision || 2);
      this.ay = new AY();
      this.keyboard = new Keyboard();
      this.cpu = new Z80(this);
      this.frameCount = 0;
      // the cassette recorder is not part of the machine: it survives a power cycle
      this.tape = opts.tape || new Tape();
      this.tape.now = 0;
      this.tape.motor = 0;
      // the box in the expansion slot (the FD-1): its disc survives as well
      this.device = opts.device || null;
      if (this.device) this.device.powerOn();
      this.pen = opts.pen || null;           // the LP-1 light pen, between the slot and the rest
      this.printer = opts.printer || null;   // what is on the PRINTER socket
      this.printerData = 0;
      if (this.printer) { this.printer.powerOn(); this.printer.last = 0; }
      this.capsLed = 0;
      this.resetButton = false;
      this.reset();
    }

    reset() {
      this.romOn = 1;
      this.expOn = 0;
      this.capsLed = 0;
      this.cpu.reset();
      this.iris.reset();
      this.ay.reset();
      this.t = 0;
      this.lineT = 0;
    }

    // ---- bus for the Z80 ----
    read(a) {
      if (a < 0x4000 && this.romOn) return this.rom[a];
      if (a >= 0xc000 && this.expOn && this.expRom) return this.expRom[a - 0xc000];
      return this.ram[a];
    }
    write(a, v) { this.ram[a] = v; }   // writes always go to RAM
    intVector() { return 0xff; }

    input(port) {
      const p = port & 0xff;
      if (p === 0x00) return (this.romOn | (this.expOn << 1)) | 0x3c | (this.expRom ? 0 : 0x40) | (this.resetButton ? 0 : 0x80);
      if (p >= 0x10 && p <= 0x13) return this.iris.read(p);
      if (p === 0x20) return this.keyboard.read(this.kbRow ?? 15);
      if (p === 0x31) return this.ay.readData();
      if (p === 0x40) { this.tape.sync(this.clock()); return 0x7f | (this.tape.level ? 0x80 : 0); }
      if (p === 0x50) { if (!this.printer) return 0xff; this.printer.sync(this.clock()); return this.printer.busy ? 0xff : 0xfe; }   // no printer: busy for ever
      if (p >= 0x88 && p <= 0x8b && this.pen) return this.pen.input(p);
      if (p >= 0x80 && this.device) return this.device.input(p, this.clock());
      return 0xff;
    }

    output(port, v) {
      const p = port & 0xff;
      if (p === 0x00) { this.romOn = v & 1; this.expOn = (v >> 1) & 1; this.capsLed = (v >> 2) & 1; return; }
      if (p >= 0x10 && p <= 0x13) { this.iris.write(p, v); return; }
      if (p === 0x20) { this.kbRow = v & 15; return; }
      if (p === 0x30) { this.ay.select(v); return; }
      if (p === 0x31) { this.ay.writeData(v, this.t / T_FRAME); return; }
      if (p === 0x40) { this.tape.out(this.clock(), v & 1, (v >> 1) & 1); return; }
      if (p === 0x50) { this.printerData = v; return; }
      if (p === 0x51) { if (this.printer) this.printer.put(this.printerData, this.clock()); return; }
      if (p >= 0x80 && this.device) this.device.output(p, v, this.clock());
    }

    // ---- timing ----
    clock() { return this.frameCount * T_FRAME + this.t; }   // T-states since power on

    runUntil(t) {
      const cpu = this.cpu, iris = this.iris;
      while (this.t < t) {
        cpu.intLine = iris.intLine;
        this.t += cpu.step();
        if (iris.changed) iris.beam(this.t - 1 - this.lineT);   // OUT puts its byte on the bus just before its end
      }
    }

    // Emulate one whole frame. Lines 0..191 are the picture; the frame
    // interrupt comes at the start of line 192.
    runFrame() {
      const iris = this.iris;
      this.tape.edges.length = 0;   // the edges of this frame, for the sound
      for (let line = 0; line < 312; line++) {
        const t0 = this.lineT = line * T_LINE;
        if (line === 192) iris.frameInterrupt();
        iris.renderLine(line);
        this.runUntil(t0 + T_ACTIVE);
        if (line < 192) iris.lineEnd(line);
        this.runUntil(t0 + T_LINE);
      }
      this.tape.sync(this.clock());
      if (this.device) this.device.sync(this.clock());
      if (this.printer) this.printer.sync(this.clock());
      this.t -= T_FRAME;   // carry over the overshoot of the last instruction
      this.frameCount++;
    }

    // The RESET button on the side gives an NMI.
    pressReset() { this.resetButton = true; this.cpu.nmiPending = true; }
    releaseReset() { this.resetButton = false; }
  }

  Aurora.T_FRAME = T_FRAME;
  Aurora.FPS = 3500000 / T_FRAME;
  if (isNode) module.exports = Aurora;
  else root.Aurora = Aurora;
})(typeof window !== 'undefined' ? window : globalThis);
