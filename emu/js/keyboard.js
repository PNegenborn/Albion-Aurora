// Keyboard matrix of the Albion Aurora (see KEYBOARD.md):
// maps browser key codes to [row, column] of the 10x8 matrix.
'use strict';

(function (root) {
  const ROWS = [
    ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8'],
    ['Digit9', 'Digit0', 'Minus', 'Equal', 'Backspace', 'Escape', 'Tab', 'BracketLeft'],
    ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI'],
    ['KeyO', 'KeyP', 'BracketRight', 'Enter', 'KeyA', 'KeyS', 'KeyD', 'KeyF'],
    ['KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote', 'Backslash'],
    ['IntlBackslash', 'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM'],
    ['Comma', 'Period', 'Slash', 'F1', 'F2', 'F3', 'F4', 'F5'],
    ['Numpad0', 'Numpad1', 'Numpad2', 'Numpad3', 'Numpad4', 'Numpad5', 'Numpad6', 'Numpad7'],
    ['Numpad8', 'Numpad9', 'NumpadDecimal', 'NumpadEnter', 'NumpadAdd', 'NumpadSubtract', 'CapsLock', 'NumpadMultiply'],
    ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ControlLeft', 'AltLeft'],
  ];
  const MAP = {};
  ROWS.forEach((r, row) => r.forEach((code, col) => { MAP[code] = [row, col]; }));
  // extra keys wired in parallel
  MAP.ShiftRight = [9, 5];
  MAP.ControlRight = [9, 6];
  MAP.AltRight = [9, 7];
  MAP.Backquote = [5, 0];      // '\' on keyboards without the ISO key
  MAP.Delete = [1, 4];

  // What every position types, without and with SHIFT (the ROM's key tables;
  // the Aurora's pound sign is SHIFT+3). Used by the PC layout below.
  const PLAIN = ['12345678', '90-=\0\0\0[', 'qwertyui', 'op]\0asdf', "ghjkl;'#", '\\zxcvbnm', ',./'];
  const SHIFTED = ['!"£$%^&*', '()_+\0\0\0{', 'QWERTYUI', 'OP}\0ASDF', 'GHJKL:@~', '|ZXCVBNM', '<>?'];
  const CHARS = {};
  [[PLAIN, false], [SHIFTED, true]].forEach(([tab, shift]) => tab.forEach((r, row) =>
    [...r].forEach((ch, col) => { if (ch !== '\0') CHARS[ch] = [row, col, shift]; })));
  CHARS['`'] = CHARS['£'];     // no pound key on most PC keyboards: ` types it
  // Keys that are "dead" on international layouts (they wait for a letter):
  // what they are on a plain US keyboard, without and with SHIFT.
  const DEAD = { Quote: ["'", '"'], Backquote: ['`', '~'], Digit6: ['6', '^'] };

  // The PC layout: the character the PC key makes, as [row, col, shift] on
  // the Aurora. shift is true or false when the Aurora needs SHIFT down or up
  // for it, undefined when the real SHIFT key decides. For letters that is so
  // unless you say whether CAPS is on (`caps`): then they come out as the PC
  // means them. null: not a
  // character, so the key goes to its own place in the matrix.
  function charFor(e, caps) {
    if (/^Numpad|^Space$/.test(e.code)) return null;
    let ch = e.key;
    if (ch === 'Dead' && DEAD[e.code]) ch = DEAD[e.code][e.shiftKey ? 1 : 0];
    if (!ch || ch.length !== 1) return null;
    if (/[a-z]/i.test(ch)) { const k = CHARS[ch.toLowerCase()]; return [k[0], k[1], caps === undefined ? undefined : (ch !== ch.toLowerCase()) !== !!caps]; }
    return CHARS[ch] || null;
  }

  class Keyboard {
    constructor() { this.rows = new Uint8Array(10); this.down = new Map(); }
    // A key on the PC keyboard goes down at its own place in the matrix.
    press(code) {
      const k = MAP[code];
      if (!k) return false;
      return this.pressAt(code, k[0], k[1]);
    }
    // ... or anywhere: PC key `code` holds down matrix position row/col,
    // and while it is the latest key down, SHIFT is held as `shift` says.
    pressAt(code, row, col, shift) {
      this.down.delete(code);
      this.down.set(code, { row, col, shift });
      this.update();
      return true;
    }
    release(code) {
      if (!this.down.delete(code)) return false;
      this.update();
      return true;
    }
    releaseAll() { this.down.clear(); this.update(); }
    update() {
      this.rows.fill(0);
      let force;
      for (const k of this.down.values()) {
        this.rows[k.row] |= 1 << k.col;
        if (k.shift !== undefined) force = k.shift;
      }
      if (force === true) this.rows[9] |= 1 << 5;
      if (force === false) this.rows[9] &= ~(1 << 5);
    }
    // Read row r (0..9); pressed keys read as 0. No diodes: ghosting.
    read(r) {
      if (r > 9) return 0xff;
      let cols = this.rows[r];
      if (cols) for (let r2 = 0; r2 < 10; r2++) if (r2 !== r && (this.rows[r2] & cols)) cols |= this.rows[r2];
      return (~cols) & 0xff;
    }
  }
  // CAPS follows the Caps Lock of the PC: when the Aurora's light says
  // something else, this presses the Aurora's own CAPS key, as you would.
  class CapsFollower {
    constructor() { this.pc = null; this.wait = 0; this.tap = 0; }
    // What a PC event says about Caps Lock.
    see(on) { if (on !== this.pc) { this.pc = on; this.wait = 0; } }
    // Once a frame. One press a second at most: a program may use the light
    // for something else, and then pressing does not help.
    frame(machine) {
      if (this.wait) this.wait--;
      if (this.tap) { if (--this.tap === 0) machine.keyboard.release('CapsLock'); return; }
      if (this.pc === null || this.wait || machine.frameCount < 200) return;
      if (!!machine.capsLed === this.pc || machine.keyboard.down.size) return;
      machine.keyboard.press('CapsLock');
      this.tap = 4; this.wait = 50;
    }
  }
  Keyboard.CapsFollower = CapsFollower;
  Keyboard.charFor = charFor;
  Keyboard.MAP = MAP;
  Keyboard.CHARS = CHARS;

  if (typeof module !== 'undefined' && module.exports) module.exports = Keyboard;
  else root.Keyboard = Keyboard;
})(typeof window !== 'undefined' ? window : globalThis);
