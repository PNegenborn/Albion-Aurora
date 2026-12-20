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

  class Keyboard {
    constructor() { this.rows = new Uint8Array(10); this.down = new Set(); }
    press(code) {
      const k = MAP[code];
      if (!k) return false;
      this.down.add(code);
      this.rows[k[0]] |= 1 << k[1];
      return true;
    }
    release(code) {
      const k = MAP[code];
      if (!k) return false;
      this.down.delete(code);
      // recompute this position (parallel keys may still be held)
      let held = false;
      for (const c of this.down) { const m = MAP[c]; if (m[0] === k[0] && m[1] === k[1]) held = true; }
      if (!held) this.rows[k[0]] &= ~(1 << k[1]);
      return true;
    }
    releaseAll() { this.rows.fill(0); this.down.clear(); }
    // Read row r (0..9); pressed keys read as 0. No diodes: ghosting.
    read(r) {
      if (r > 9) return 0xff;
      let cols = this.rows[r];
      if (cols) for (let r2 = 0; r2 < 10; r2++) if (r2 !== r && (this.rows[r2] & cols)) cols |= this.rows[r2];
      return (~cols) & 0xff;
    }
  }
  Keyboard.MAP = MAP;

  if (typeof module !== 'undefined' && module.exports) module.exports = Keyboard;
  else root.Keyboard = Keyboard;
})(typeof window !== 'undefined' ? window : globalThis);
