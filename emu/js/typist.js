// The typist: pastes text into the Aurora by pressing its keys, one after the
// other, as a very quick person would. The Aurora cannot tell the difference,
// so it works in BASIC and in every program that reads the keyboard.
// And the other way round: the BASIC program in memory as text.
'use strict';

(function (root) {
  const Keyboard = typeof module !== 'undefined' && module.exports ? require('./keyboard.js') : root.Keyboard;
  const BASIC_START = 0x4530, CURLINE = 0x4040, KBHEAD = 0x4013, KBTAIL = 0x4014;
  const HOLD = 3, REST = 3;    // frames; the ROM believes a key after two scans

  // Text from anywhere, in characters that the Aurora has a key for.
  function clean(text) {
    let s = text.replace(/\r\n?/g, '\n').replace(/[\u2028\u2029]/g, '\n').replace(/[\u200b-\u200d\ufeff]/g, '')
      .replace(/[\u2018\u2019\u201a\u2032]/g, "'").replace(/[\u201c\u201d\u201e\u2033]/g, '"')
      .replace(/[\u2010-\u2015\u2212]/g, '-').replace(/\u2026/g, '...').replace(/[\t\u00a0\u2000-\u200a\u202f]/g, ' ');
    if (s.includes('\n') && !s.endsWith('\n')) s += '\n';   // the last line of a listing counts too
    let lost = 0;
    s = [...s].filter((c) => c === '\n' || c === ' ' || (c !== '`' && Keyboard.CHARS[c.toLowerCase()]) || (lost++, false)).join('');
    return { text: s.replace(/^\n+/, ''), lost };
  }

  class Typist {
    constructor() { this.queue = ''; this.at = 0; this.step = 0; this.patience = 0; }
    get busy() { return this.at < this.queue.length || this.step > 0; }
    // Returns how many characters had no key.
    type(text) {
      const c = clean(text);
      this.queue = this.queue.slice(this.at) + c.text; this.at = 0;
      return c.lost;
    }
    stop(machine) { this.queue = ''; this.at = 0; this.step = 0; machine.keyboard.release('Typist'); }
    // Once before every frame.
    frame(machine) {
      if (!this.busy) return;
      if (this.step > 0) {
        if (--this.step === REST) machine.keyboard.release('Typist');
        if (this.step) return;
        if (this.at >= this.queue.length) return;
      }
      // Do not run ahead of the Aurora: after RETURN wait until it has read
      // everything, otherwise until there is room. A program with a keyboard
      // of its own never empties this buffer, so there is an end to waiting.
      const r = machine.ram, waiting = (r[KBHEAD] - r[KBTAIL]) & 15, after = this.queue[this.at - 1] === '\n';
      if (waiting > (after ? 0 : 6) && this.patience++ < 100) return;
      if (after && this.patience < 100 && !this.settled) { this.settled = true; this.step = REST; return; }
      this.settled = false; this.patience = 0;
      const ch = this.queue[this.at++];
      const k = ch === '\n' ? [3, 3, false] : ch === ' ' ? [9, 0, false] : Keyboard.CHARS[ch.toLowerCase()];
      const letter = /[a-z]/i.test(ch);
      machine.keyboard.pressAt('Typist', k[0], k[1], letter ? (ch !== ch.toLowerCase()) !== !!machine.capsLed : k[2]);
      this.step = HOLD + REST;
    }
  }

  // Is BASIC waiting for a line, with no program running?
  Typist.ready = (m) => m.cpu.im === 1 && !m.ram[CURLINE] && !m.ram[CURLINE + 1] && m.frameCount > 200;

  // The program in memory, as LIST shows it.
  let words = null;
  function keywords(rom) {
    if (words) return words;
    const sign = [...'PRIN'].map((c) => c.charCodeAt(0)).concat('T'.charCodeAt(0) | 128, 'G'.charCodeAt(0));
    let a = -1;
    for (let i = 0; i < rom.length && a < 0; i++) if (sign.every((b, k) => rom[i + k] === b)) a = i;
    if (a < 0) return [];
    words = [];
    for (let w = ''; words.length < 128 && a < rom.length; a++) { w += String.fromCharCode(rom[a] & 127); if (rom[a] & 128) { words.push(w); w = ''; } }
    return words;
  }
  Typist.listing = function (m, rom) {
    const w = keywords(rom), r = m.ram, out = [];
    for (let a = BASIC_START; r[a] && a < 0xff00; a += r[a]) {
      let s = (r[a + 1] | r[a + 2] << 8) + ' ', quoted = false, raw = false;
      for (let i = a + 3; r[i]; i++) {
        const c = r[i];
        if (!raw && c === 34) quoted = !quoted;
        else if (!raw && !quoted && c === 39) raw = true;
        else if (!raw && !quoted && c >= 128) { const t = w[c - 128] || ''; s += t; if (t === 'REM' || t === 'DATA') raw = true; continue; }
        s += c < 127 ? String.fromCharCode(c) : '';
      }
      out.push(s);
    }
    return out.length ? out.join('\n') + '\n' : '';
  };
  Typist.clean = clean;

  if (typeof module !== 'undefined' && module.exports) module.exports = Typist;
  else root.Typist = Typist;
})(typeof window !== 'undefined' ? window : globalThis);
