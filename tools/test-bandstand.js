// Tests for Bandstand: plays the title music of Hop It! frame by frame next to
// the player in the game itself, listens to all sixteen sounds, presses every
// key on every page, saves a tune on tape, loads it back and plays it from a
// BASIC program.
// Usage: node tools/test-bandstand.js [--picture folder] [--part music|sounds|keys|tape]
// (the parts can run side by side)
'use strict';
const fs = require('fs');
const path = require('path');
const Aurora = require('../emu/js/aurora.js');
const Iris = require('../emu/js/iris.js');
const Tape = require('../emu/js/tape.js');
const Z80 = require('../emu/js/z80.js');
const { png } = require('./spaceattack.js');
const { SOUNDS, NO, songBytes } = require('./bandstand.js');

const ROOT = path.join(__dirname, '..');
const rom = new Uint8Array(fs.readFileSync(path.join(ROOT, 'rom', 'aurora.rom')));
const read = (f) => fs.readFileSync(path.join(ROOT, 'tapes', f));
const symbols = (f) => Object.fromEntries(read(f).toString().split('\n').filter(Boolean).map((l) => { const [a, n] = l.split(' '); return [n, parseInt(a, 16)]; }));
const sym = symbols('bandstand/bandstand.sym'), program = read('bandstand/bandstand.bin');
let pass = 0, fail = 0;
const ok = (c, name, got) => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (got !== undefined ? ': got ' + JSON.stringify(got) : '')); } };
const partAt = process.argv.indexOf('--part'), part = (n) => partAt < 0 || process.argv[partAt + 1] === n;
const picAt = process.argv.indexOf('--picture');
const picture = (m, name) => { if (picAt > 0) png(path.join(process.argv[picAt + 1], 'bt-' + name + '.png'), Iris.WIDTH * 2, Iris.HEIGHT * 2, (x, y) => { const p = m.iris.frame[(y >> 1) * Iris.WIDTH + (x >> 1)]; return [p & 255, (p >> 8) & 255, (p >> 16) & 255]; }); };

// Only the Z80, some memory and the sound chip's registers.
function bench(bin, s) {
  const mem = new Uint8Array(65536), regs = new Uint8Array(16); mem.set(bin, 0x8000); let sel = 0, shapes = 0;
  const cpu = new Z80({ read: (a) => mem[a], write: (a, v) => { mem[a] = v; }, input: () => 0xff, output: (p, v) => { p &= 255; if (p === 0x30) sel = v & 15; else if (p === 0x31) { regs[sel] = v; if (sel === 13) shapes++; } }, intVector: () => 255 });
  const call = (at, a = 0, c = 0) => { cpu.sp = 0x7000; mem[0x7000] = 0; mem[0x7001] = 0x60; cpu.a = a; cpu.c = c; cpu.pc = s[at]; let t = 0; while (cpu.pc !== 0x6000) { t += cpu.step(); if (t > 5e6) throw new Error(at + ' hangs'); } return t; };
  const voices = () => [0, 1, 2].map((c) => { const vol = regs[8 + c] & 31, t = !(regs[7] >> c & 1), n = !(regs[7] >> (c + 3) & 1); return vol && (t || n || vol === 16) ? { p: regs[c * 2] | regs[c * 2 + 1] << 8, vol, t, n: n ? regs[6] : null } : null; });
  return { mem, regs, cpu, call, voices, shapes: () => shapes };
}

// ---- 1. the same music as the game ----
if (part('music')) {
  const hs = symbols('hopit/game.sym'), H = bench(read('hopit/game.bin'), hs), B = bench(program, sym);
  H.call('song', 5); B.call('e_start');
  const wrong = {}; let first = '', frames = 0, slowest = 0; const N = 30 * 32 * 6 + 400;
  for (let f = 0; f < N; f++) {
    H.mem[hs.clock]++; H.call('sound'); slowest = Math.max(slowest, B.call('e_frame')); frames++;
    const x = H.voices(), y = B.voices(); for (let c = 0; c < 3; c++) {
      const X = x[c], Y = y[c], kick = X && X.p >= 512 && !(X.p & 255) && X.vol === 15;
      const w = !X !== !Y ? 'on or off' : !X ? '' : X.t !== Y.t || X.n !== Y.n ? 'tone or noise' : Math.abs(X.vol - Y.vol) > 1 ? 'volume' : X.t && Math.abs(X.p - Y.p) > (kick ? 16 : 1) ? 'pitch' : '';
      if (w) { wrong[w] = (wrong[w] || 0) + 1; first = first || [f, c, JSON.stringify(X), JSON.stringify(Y)].join(' '); }
    }
  }
  ok(!Object.keys(wrong).length, 'Hop It! sounds as in the game', [wrong, first]);
  ok(frames === N && B.mem[sym.e_place] === 1 + 1 - 1 + Math.floor((N - 1) / 192) % 30 - 1, 'the song goes round', B.mem[sym.e_place]);
  console.log(`the player takes at most ${slowest} T-states of the 69888 in a frame`);
  ok(slowest < 12000, 'the player is quick', slowest);
}

// ---- 2. every sound ----
if (part('sounds')) {
  const listen = (snd, note, chord, n, change) => { const B = bench(program, sym); B.call('e_start'); B.call('e_stop'); if (change) for (const [o, v] of change) B.mem[sym.S_SOUNDS + snd * 48 + o] = v; B.cpu.ix = sym.e_tracks; B.call('e_note', note, chord << 4 | snd); const out = []; for (let f = 0; f < n; f++) { B.call('e_frame'); out.push({ ...(B.voices()[0] || { vol: 0 }), shape: B.regs[13], rate: B.regs[11] | B.regs[12] << 8, shapes: B.shapes() }); } return out; };
  SOUNDS.forEach((s, i) => { const h = listen(i, 48, 0, 40); ok(h[0].vol > 0, s.name + ' sounds', h[0]); if (!s.end) { const len = s.vol.length * (s.pace || 1); if (len < 40) ok(h[len].vol === 0, s.name + ' ends', h.findIndex((x) => !x.vol)); } else ok(h[39].vol > 0, s.name + ' goes on'); });
  const per = (n) => program.readUInt16LE(sym.e_notes - 0x8000 + n * 2);
  let h = listen(NO.BANJO, 48, 1, 9); ok([0, 1, 2, 3, 4, 5].every((f) => h[f].p === per(48 + [0, 4, 7][f % 3])), 'a chord on one channel', h.map((x) => x.p));
  h = listen(NO.PUB, 48, 0, 6); ok(h[0].p > per(48) && h[1].p > per(48) && h[2].p === per(48), 'a crushed note', h.map((x) => x.p));
  h = listen(NO.KICK, 32, 0, 4); ok(h[1].p - h[0].p === 256 && h[3].p - h[2].p === 256, 'slide down', h.map((x) => x.p));
  h = listen(NO.CORNET, 60, 0, 6, [[4, 256 - 3]]); ok(h[1].p === h[0].p - 4 && h[5].p === h[0].p - 20, 'slide up', h.map((x) => x.p));
  h = listen(NO.LASER, 90, 0, 16, [[4, 10]]); ok(h.every((x) => !x.vol || x.p < 4096), 'a slide stops at the end', h.map((x) => x.p));
  h = listen(NO.FLUTE, 60, 0, 30); ok(h.slice(0, 14).every((x) => x.p === per(60)) && new Set(h.slice(14).map((x) => x.p)).size === 2, 'tremble after a while', h.map((x) => x.p));
  h = listen(NO.BUZZ, 24, 0, 5); ok(h[0].vol === 16 && h[0].shape === 8 && Math.abs(h[0].rate * 16 - per(24)) <= 8 && h[4].shapes === 1, 'the buzz has the pitch of the note', h[0]);
  h = listen(NO.BUZZ, 24, 0, 5, [[10, 3]]); ok(h[0].shape === 10 && Math.abs(h[0].rate * 32 - per(24)) <= 16, 'also with a tent', h[0]);
  h = listen(NO.BELL, 60, 0, 5); ok(h[0].shape === 9 && h[0].rate === 1 << 13 && h[0].t, 'a shape at its own speed', h[0]);
  for (let w = 1; w <= 8; w++) ok(listen(NO.BUZZ, 40, 0, 2, [[10, w]])[0].shape === w + 7, 'shape ' + (w + 7));
  h = listen(NO.SNARE, 48, 0, 5); ok(h.every((x, f) => !x.t && x.n === 8 + f && x.vol === 14 - 2 * f), 'noise that slides', h.map((x) => x.n));
}

// ---- the whole machine ----
const buf = new Float32Array(441);
const frames = (m, n, see) => { for (let i = 0; i < n; i++) { m.runFrame(); m.ay.render(buf, 441, 22050); if (see) see(); } };
function type(m, text) { for (const c of text) { while (((m.ram[0x4013] + 1) & 15) === m.ram[0x4014]) m.runFrame(); m.ram[0x4003 + m.ram[0x4013]] = c.charCodeAt(0); m.ram[0x4013] = (m.ram[0x4013] + 1) & 15; } }
const text = (m) => { let s = ''; for (let i = 0; i < 960; i++) s += String.fromCharCode(m.iris.vram[0x3800 + i * 2]); return s; };
const hands = (m) => ({ m, v: (n, o = 0) => m.ram[(sym[n] || n) + o], set: (n, x, o = 0) => { m.ram[(sym[n] || n) + o] = x; },
  key: (k, n = 3, shift) => { if (shift) { m.keyboard.press('ShiftLeft'); frames(m, 2); } m.keyboard.press(k); frames(m, n); m.keyboard.release(k); if (shift) m.keyboard.release('ShiftLeft'); frames(m, 6); } });

// ---- 3. every key ----
if (part('keys')) {
  const m = new Aurora(rom, { revision: 2 }); frames(m, 200); type(m, 'HIMEM &8000\r'); frames(m, 10); m.ram.set(program, 0x8000); type(m, 'CALL &8000\r'); frames(m, 60);
  const G = hands(m), { v, key } = G; const cell = (p, s, t) => { const a = 0xc400 + p * 256 + s * 8 + t * 2; return [m.ram[a], m.ram[a + 1]]; }; const pat = (p) => [...m.ram.slice(0xc400 + p * 256, 0xc500 + p * 256)].join();
  // what the tile map says, as text
  const L = require('./bandstand.js'), row = (r) => { let s = ''; for (let c = 0; c < 32; c++) { const a = 0x3800 + r * 64 + c * 2, t = m.iris.vram[a] | (m.iris.vram[a + 1] & 1) << 8; const w = t - L.T.T_WHITE, y = t - L.T.T_COLOUR; s += t === 0 ? ' ' : L.LETTERS[y >= 0 ? y : w] || '?'; } return s; };
  picture(m, 'start'); ok(row(0).includes('BANDSTAND') && row(0).includes('HOP IT!'), 'the page is there', row(0)); ok(/C   F   C   G/.test(row(14)), 'the names of the chords', row(14)); ok(v('pitch') === cell(0, 0, 0)[0] - 2, 'the cursor is at the first note', v('pitch'));
  key('ArrowRight'); key('ArrowUp'); ok(v('step') === 1, 'cursor right', v('step')); const p0 = v('pitch');
  key('ArrowUp', 3, true); ok(v('pitch') === p0 + 12, 'SHIFT: an octave', v('pitch')); key('ArrowDown', 3, true); key('ArrowRight', 3, true); ok(v('step') === 5, 'SHIFT: four steps', v('step')); key('ArrowRight', 40); ok(v('step') > 9 && v('step') < 18, 'cursor repeats', v('step')); 
  while (v('step') !== 1) key('ArrowLeft'); const before = pat(0);
  G.set('pitch', 60); key('Enter'); ok(cell(0, 1, 0).join() === [62, NO.CORNET].join() && v('step') === 2, 'RETURN writes a note', cell(0, 1, 0)); key('ArrowLeft'); key('KeyR'); ok(cell(0, 1, 0)[1] === NO.BANJO, 'R: another sound', cell(0, 1, 0)); key('KeyY'); ok(cell(0, 1, 0)[1] === (16 | NO.BANJO), 'Y: a chord', cell(0, 1, 0)); key('KeyT'); key('KeyE'); ok(cell(0, 1, 0)[1] === NO.CORNET, 'E and T back', cell(0, 1, 0));
  key('Backspace'); ok(cell(0, 1, 0)[0] === 0, 'DEL', cell(0, 1, 0)); key('ArrowLeft'); key('Minus'); ok(cell(0, 1, 0)[0] === 1, '-: a rest', cell(0, 1, 0)); void before;
  // the piano
  const all = 'KeyZ KeyS KeyX KeyD KeyC KeyV KeyG KeyB KeyH KeyN KeyJ KeyM Comma KeyL Period Semicolon Slash'.split(' '), base = v('win') * 12, stay = pat(0); let good = 0;
  all.forEach((k, i) => { m.keyboard.press(k); frames(m, 5); if (v('e_tracks', 1) === base + i && m.ay.regs[8]) good++; m.keyboard.release(k); frames(m, 4); }); ok(good === 17, 'seventeen piano keys sound', good); ok(pat(0) === stay, 'and change nothing'); ok(m.ay.regs[8] === 0, 'and stop', m.ay.regs[8]);
  key('KeyO'); ok(v('rec') === 1 && row(15).includes('YES'), 'O: record', row(15)); while (v('step') !== 8) key('ArrowRight'); key('KeyC'); key('KeyB'); ok(cell(0, 8, 0)[0] === base + 4 + 2 && cell(0, 9, 0)[0] === base + 7 + 2, 'step by step', [cell(0, 8, 0), cell(0, 9, 0)]);
  key('BracketRight'); ok(v('skip') === 2, ']: a bigger step', v('skip')); key('KeyZ'); ok(v('step') === 12, 'and the cursor takes it', v('step')); key('BracketLeft');
  // drums, silence, the clipboard
  key('Digit4'); ok(v('trk') === 3, '4: the drums'); while (v('step') !== 4) key('ArrowLeft'); key('KeyS'); ok(cell(0, 4, 3)[1] === NO.SNARE, 'a drum on every key', cell(0, 4, 3)); key('KeyO'); key('KeyA'); ok(v('e_tracks', 96 + 14) === 1 && row(20).includes('SILENT'), 'A: silent', row(20)); key('KeyA'); key('Digit1'); key('KeyA', 3, true); ok([0, 32, 64, 96].map((o) => v('e_tracks', o + 14)).join() === '0,1,1,1', 'SHIFT+A: alone'); key('KeyA', 3, true); ok([0, 32, 64, 96].every((o) => !v('e_tracks', o + 14)), 'and together again');
  key('KeyK'); const kept = pat(0); key('Backspace', 3, true); ok(Array.from({ length: 32 }, (_, s) => cell(0, s, 0)[0]).every((x) => !x) && cell(0, 0, 3)[0], 'SHIFT+DEL: the track is empty'); key('Digit0'); ok(pat(0) === kept, '0: as it was'); key('KeyW'); ok(v('place') === 1 && v('pat') === 1, 'W: the next place', v('place')); const was = pat(1); key('KeyF'); ok(pat(1) === kept, 'F: fetch'); key('Digit0'); ok(pat(1) === was, 'undo'); key('KeyQ'); 
  key('KeyU'); ok(v('win') === base / 12 - 1, 'U: an octave down', v('win')); key('KeyI'); 
  // Winifred
  ['Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9'].forEach((k, i) => { key(k); frames(m, 20); const notes = [1, 2, 3].map((t) => Array.from({ length: 32 }, (_, s) => cell(0, s, t)[0]).filter((x) => x > 1)); ok(notes.every((n) => n.length > 3), 'Winifred, style ' + (i + 5), notes.map((n) => n.length)); ok(/C.*F.*C.*G/.test(row(14)), 'and she keeps the chords', row(14)); ok(notes[1].every((n) => n >= 2 && n < 50), 'the bass is low', notes[1]); });
  picture(m, 'winifred');
  // playing
  key('KeyP'); frames(m, 250); ok(v('e_play') === 1 && v('e_place') === 0 && v('e_patno') === 0, 'P: round and round'); key('KeyO'); const n0 = v('e_now'); key('KeyC'); ok(v('rec') === 1, 'recording'); ok([0, 1, 2].some((d) => cell(0, (n0 + d) & 31, 0)[0] === base + 6), 'live into the pattern', [n0, [0, 1, 2].map((d) => cell(0, (n0 + d) & 31, 0))]); key('Escape'); frames(m, 5); ok(v('e_play') === 0 && [8, 9, 10].every((r) => !m.ay.regs[r]), 'ESC: silence');
  key('Space'); frames(m, 420); ok(v('e_play') === 1 && v('place') === 2 && row(17).includes('> 3'), 'SPACE: the screen follows', [v('place'), row(17)]); picture(m, 'playing'); key('Space');
  // sounds
  key('F3'); frames(m, 30); picture(m, 'sound'); ok(row(2).includes('TONE') && v('page') === 3, 'F3', row(2)); G.set('sound', NO.BELL); key('KeyR'); frames(m, 30); ok(v('sound') === NO.WIND && row(16).startsWith('WIND'), 'R: the next', row(16)); const S = sym.S_SOUNDS + NO.WIND * 48;
  const fields = [[0, 0, 1], [1, 0, 2], [2, 0, 31], [3, -15, 15], [4, -10, 10], [5, 0, 31], [6, 1, 15], [7, 0, 60], [8, 0, 15], [9, 1, 15], [10, 0, 8], [11, 0, 15], [12, 1, 32], [13, 1, 15], [14, 0, 2], [15, 0, 31], [16, 0, 95]];
  fields.forEach(([o, lo, hi], i) => { ok(v('field') === i, 'field ' + i, v('field')); const keep = v(S + o); G.set(S + o, hi & 255); key('ArrowRight'); const a = v(S + o); key('ArrowLeft'); const b = v(S + o); G.set(S + o, lo & 255); key('ArrowLeft'); const c = v(S + o); key('ArrowRight'); const d = v(S + o); ok(a === (hi & 255) && b === (hi - 1 & 255) && c === (lo & 255) && d === (lo + 1 & 255), 'field ' + i + ' has its ends', [a, b, c, d]); G.set(S + o, keep); key('ArrowDown'); });
  key('Enter'); ok(v('drawing') === 1, 'RETURN: draw'); while (v('step')) key('ArrowLeft'); const lv = v(S + 32) >> 4; key('ArrowUp'); ok(v(S + 32) >> 4 === lv + 1, 'louder', v(S + 32)); key('ArrowRight'); const l2 = v(S + 32) & 15; key('ArrowDown'); ok((v(S + 32) & 15) === l2 - 1 && v(S + 32) >> 4 === lv + 1, 'softer, next door stays', v(S + 32)); key('Enter');
  key('KeyA'); for (let i = 0; i < 9; i++) key('Backspace'); 'MY OWN'.split('').forEach((c) => key(c === ' ' ? 'Space' : 'Key' + c)); picture(m, 'typing'); key('Enter'); frames(m, 30); ok(row(16).startsWith('MY OWN '), 'A: a name', row(16)); key('KeyC', 6); ok(v('e_tracks', 3) + v('e_tracks', 4) * 256 === S, 'the piano plays this sound');
  // the song
  key('F4'); frames(m, 20); ok(row(15).includes('TEMPO   6') && row(15).includes('30') && row(16).includes('20'), 'F4', [row(15), row(16)]); G.set('place', 0); key('ArrowRight'); const list = () => [...m.ram.slice(0xc020, 0xc020 + v('S_LEN'))]; const l0 = list(); G.set('S_LOOP', 5); key('KeyI'); ok(list().join() === [...l0.slice(0, 1), l0[1], ...l0.slice(1)].join() && v('S_LOOP') === 6, 'I: twice', list()); key('Backspace'); ok(list().join() === l0.join() && v('S_LOOP') === 5, 'DEL: once', [list(), v('S_LOOP')]);
  key('KeyN'); ok(v('S_NPAT') === 21 && list()[v('place')] === 20 && /^[0,]+$/.test(pat(20)), 'N: an empty pattern', list()); key('KeyE'); ok(list()[v('place')] === 19, 'E: another pattern', list()[v('place')]); key('KeyC'); ok(v('S_NPAT') === 22 && pat(21) === pat(19), 'C: a copy'); key('KeyT'); ok(v('S_TEMPO') === 7, 'T: slower'); key('KeyY'); key('KeyH'); ok(v('S_SWING') === 1, 'H: swing'); key('KeyG'); key('KeyL'); ok(v('S_LOOP') === v('place'), 'L: on from here'); key('KeyL'); ok(v('S_LOOP') === 255, 'and stop at the end'); G.set('place', v('S_LEN') - 1); key('Backspace'); ok(v('place') === v('S_LEN') - 1, 'the last place', [v('place'), v('S_LEN')]); while (v('S_LEN') > 1) key('Backspace'); key('Backspace'); ok(v('S_LEN') === 1, 'one place stays'); G.set('S_NPAT', 50); key('KeyN'); ok(v('S_NPAT') === 50, 'no room'); picture(m, 'song');
  for (let k = 0; k < 95; k++) key('KeyI', 2); ok(v('S_LEN') === 96, '96 places', v('S_LEN')); key('KeyI'); ok(v('S_LEN') === 96 && v('S_SOUNDS', 24) === 75, 'and no more');
  // help, tape, nothing
  key('F1'); ok(row(2).includes('F2 NOTES'), 'F1', row(2)); picture(m, 'help'); key('F5'); ok(row(4).includes('HOP IT!'), 'F5', row(4)); picture(m, 'tape'); key('KeyX'); ok(v('S_NPAT') === 50, 'X asks first'); key('KeyX', 3, true); frames(m, 10); ok(v('S_NPAT') === 1 && v('S_LEN') === 1 && row(0).includes('NEW TUNE'), 'SHIFT+X: nothing', row(0)); key('F2'); frames(m, 20); picture(m, 'empty');
  // Winifred with only a melody: G B D, and A C E
  const put = (s, n) => { G.set(0xc400 + s * 8, n + 2); G.set(0xc401 + s * 8, 6); }; [55, 59, 62, 59].forEach((n, i) => put(i * 2, n)); [57, 60, 64, 57].forEach((n, i) => put(8 + i * 2, n)); [53, 57, 60, 53].forEach((n, i) => put(16 + i * 2, n)); key('Digit5'); frames(m, 20); ok(/G   Am  F/.test(row(14)), 'Winifred finds the chords', row(14)); picture(m, 'found');
  key('F5'); key('KeyB'); frames(m, 60); type(m, 'PRINT 6*7\r'); frames(m, 60); ok(m.cpu.pc < 0x4000 && (m.iris.regs[0] & 3) !== 1 || text(m).includes('42'), 'B: back to BASIC');
}

// ---- 4. the tape: load Bandstand, save a tune, load it, play it in BASIC ----
if (part('tape')) {
  const until = (m, cond, max, what) => { let f = 0; while (!cond()) { m.runFrame(); m.ay.render(buf, 441, 22050); if (++f > max) { ok(false, what, text(m).replace(/ +/g, ' ').trim()); return false; } } return true; };
  const tape = new Tape(); tape.loadATB(read('bandstand.atb'));
  const m = new Aurora(rom, { tape }), G = hands(m); frames(m, 200);
  tape.play(); type(m, 'LOAD ""\r'); frames(m, 20); until(m, () => !tape.motor, 3000, 'the loader loads'); frames(m, 5);
  type(m, 'RUN\r'); frames(m, 20); until(m, () => m.cpu.im === 2, 16000, 'Bandstand loads'); picture(m, 'loaded'); frames(m, 60);
  ok(Buffer.from(m.ram.slice(0x8000, 0xb000)).equals(program.slice(0, 0x3000)) && Buffer.from(m.ram.slice(0xc400, 0x8000 + program.length)).equals(program.slice(0x4400)), 'byte for byte');
  // change something, give it a name and save it
  G.set(0xc400, 40); G.set('S_TEMPO', 7); G.key('F5'); G.key('KeyN'); for (let i = 0; i < 12; i++) G.key('Backspace'); for (const k of ['KeyM', 'KeyY', 'Space', 'KeyO', 'KeyN', 'KeyE']) G.key(k); G.key('Enter'); frames(m, 20);
  const song = Buffer.from(m.ram.slice(0xb600, 0xc400 + 20 * 256)); ok(song.slice(0xa10, 0xa16).toString() === 'MY ONE', 'the name', song.slice(0xa10, 0xa1c).toString());
  tape.eject(); tape.record(); G.key('KeyS'); until(m, () => m.cpu.im === 1 && /any key/i.test(text(m)), 600, 'SAVE asks for the tape'); type(m, ' '); frames(m, 100); until(m, () => m.cpu.im === 2, 9000, 'and comes back after saving'); tape.stop(); frames(m, 40); ok(G.v('page') === 5 && G.v(0xc400) === 40, 'where it was', G.v('page')); picture(m, 'saved');
  const mine = tape.toATB();
  // start with nothing, and load it
  G.key('KeyX', 3, true); frames(m, 10); ok(G.v('S_NPAT') === 1, 'nothing'); G.key('KeyL'); frames(m, 60); tape.rewind(); tape.play(); until(m, () => m.cpu.im === 2, 9000, 'LOAD comes back'); frames(m, 60);
  const same = (p) => Buffer.from(m.ram.slice(0xb600 + 0xa00, 0xb600 + song.length)).equals(song.slice(0xa00)); ok(G.v('S_NPAT') === 20 && G.v(0xc400) === 40 && G.v('S_TEMPO') === 7, 'the tune is back', [G.v('S_NPAT'), G.v(0xc400)]); void same; G.key('Space'); frames(m, 30); ok(G.v('e_play') === 1 && m.ay.regs[8] + m.ay.regs[9] + m.ay.regs[10] > 0, 'and plays');
  // in a BASIC program of your own
  const t2 = new Tape(); t2.loadATB(mine); const b = new Aurora(rom, { tape: t2 }); frames(b, 200);
  for (const l of ['10 HIMEM &B600', '20 LOAD "" CODE', '30 CALL &B609:BAND 60,1,5:BAND 100,1,9', '40 n%=n%+1:PRINT n%:GOTO 40']) type(b, l + '\r'); t2.play(); type(b, 'RUN\r'); frames(b, 40); until(b, () => !t2.motor, 9000, 'loads the tune'); frames(b, 20);
  let steps = new Set(), loud = 0; for (let i = 0; i < 600; i++) { frames(b, 1); steps.add(b.ram[sym.e_place] * 32 + b.ram[sym.e_now]); if (b.ay.regs[8] || b.ay.regs[9]) loud++; }
  ok(steps.size >= 85 && steps.size <= 87, 'BASIC plays the tune at the right speed', steps.size); ok(loud > 400, 'and you can hear it', loud); const n = +(text(b).match(/\d+(?=\s*$)/) || [0])[0]; ok(n > 50, 'while the program goes on', n);
  b.keyboard.press('Escape'); frames(b, 10); b.keyboard.release('Escape'); frames(b, 20); { const s0 = b.ram[sym.e_now]; frames(b, 30); ok(b.ram[sym.e_now] !== s0, 'it goes on after ESC'); } type(b, 'CALL &B60C\r'); frames(b, 20); ok([8, 9, 10].every((r) => !b.ay.regs[r]), 'CALL &B60C is silence');
}
console.log(`${pass} passed, ${fail} failed`);
process.exitCode = fail ? 1 : 0;
