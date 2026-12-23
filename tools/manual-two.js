// Makes Volume 2 of the manual. Run: node tools/manual-two.js -> manual/volume2.html
// Every program goes through Forge on an emulated Aurora, loaded from its disc,
// as a reader would do it: F3 runs it, and it has to come back in one piece.
'use strict';
process.env.AURORA_SPOT = '#5d48a5';                    // the violet end of the band
const fs = require('fs');
const path = require('path');
const Aurora = require('../emu/js/aurora.js'), FD1 = require('../emu/js/disc.js');
const Iris = require('../emu/js/iris.js');
const { build, inColour, shot, develop, frames, type, rows } = require('./manual.js');
const { pack, build: buildForge } = require('./forge.js');
const LISTINGS = require('./manual-two-listings.js');
const ROOT = path.join(__dirname, '..'), read = (...p) => new Uint8Array(fs.readFileSync(path.join(ROOT, ...p)));
const rom = read('rom', 'aurora.rom'), dos = read('rom', 'carts', 'fd1.rom');
const { symbols } = buildForge(), at = (n) => symbols.get(n), F = (n) => String.fromCharCode(0x80 + n), CTRL = (c) => String.fromCharCode(c.charCodeAt(0) - 64);
const word = (m, n) => m.ram[at(n)] | m.ram[at(n) + 1] << 8;
const last = (m) => rows(m)[23];
const until = (m, f, max, what) => { for (let i = 0; i < max; i++) { m.runFrame(); if (f()) return i; } throw new Error(`${what}:\n${rows(m).filter(Boolean).join('\n')}`); };
const plain = () => { const m = new Aurora(rom); frames(m, 230); return m; };
// Forge, from its own disc, with this text in it
function forge(text) {
  const fd = new FD1(); fd.insert(FD1.Disc.fromAFD(read('discs', 'forge.afd'))); const m = new Aurora(rom, { cartridge: dos, device: fd }); frames(m, 230);
  type(m, 'LOAD "FORGE"\n'); frames(m, 200); type(m, 'RUN\n'); until(m, () => last(m).startsWith('Strike while'), 1500, 'Forge does not start');
  type(m, F(4)); frames(m, 20); type(m, 'X'); frames(m, 20); if (/Y or N/.test(last(m))) { type(m, 'Y'); frames(m, 20); } if (rows(m)[1].trim()) { type(m, '\x1b'); frames(m, 10); }
  const t = pack(text); m.ram.set(t, 0x8c00); const e = 0x8c00 + t.length - 1; m.ram[at('tend')] = e & 255; m.ram[at('tend') + 1] = e >> 8; m.ram[at('curln')] = m.ram[at('curln') + 1] = 0; type(m, F(1) + ' '); frames(m, 40); return m;
}
const Z80 = require('../emu/js/z80.js');
// The code in memory again, on a bare Z80, to time it: T-states until its RET.
function clock(m) {
  const mem = m.ram.slice(), c = new Z80({ read: (x) => mem[x], write: (x, v) => { mem[x] = v; }, input: () => 255, output: () => {}, intVector: () => 255 });
  c.sp = 0xd000; mem[0xd000] = 0; mem[0xd001] = 0x46; c.pc = 0xe000; let T = 0; while (c.pc !== 0x4600) { T += c.step(); if (T > 1e8) throw new Error('it does not end'); } return { T, c, mem };
}
const must = (ok, what, got) => { if (!ok) throw new Error(`${what}: ${JSON.stringify(got)}`); };
const good = (m, k) => { type(m, F(2)); frames(m, 60); if (last(m).startsWith('Two passes')) until(m, () => !last(m).startsWith('Two passes'), 1500, k + ' takes too long'); frames(m, 5); must(last(m).startsWith('Good.'), k + ' does not assemble', last(m)); };
function run(m, name) {
  type(m, F(3)); frames(m, 50); if (/^Not saved/.test(last(m))) type(m, F(3)); frames(m, 80); if (name) shot(m, name); const seen = { rows: rows(m), border: m.iris.regs[1], vram: m.iris.vram.slice() };
  m.keyboard.press('Space'); frames(m, 8); m.keyboard.release('Space'); until(m, () => last(m).startsWith('Back in one piece'), 300, 'it does not come back'); return seen;
}
function check() {
  for (const [k, l] of Object.entries(LISTINGS)) if (l.asm || l.part) for (const x of l.text.split('\n')) must(x.length < 40, k + ': too long for the screen of Forge', x);
  // chapter 1: the same work twice
  let m = plain(); type(m, LISTINGS.slow.text + '\nCLS\n'); frames(m, 10); type(m, 'RUN\n'); let n = 0; while (m.iris.vram[0x3800 + 959 * 2] !== 42 && n < 2000) { m.runFrame(); n++; } must(Math.abs(n / 50 - 6.3) < 0.2, 'BASIC takes 6.3 s', n / 50);
  m = forge(LISTINGS.fast.text); good(m, 'fast'); const s = clock(m).T / 3.5e6; must(Math.abs(s - 0.017) < 0.0005, 'machine code takes 0.017 s', s); const r = run(m, 'v2-fast'); must(r.rows.every((x) => x === '*'.repeat(40)) && r.vram[0x3801] === 15, 'a screen full', r.rows);
  // typed by hand, with the indent that Forge puts in front
  m = forge(''); type(m, LISTINGS.edge.text.split('\n').map((x) => x.trim()).join('\n')); frames(m, 30); good(m, 'edge by hand'); must(last(m).includes('11 bytes'), 'eleven bytes', last(m)); shot(m, 'v2-edge'); must(run(m).border === 9, 'a blue border');
  { const fd = new FD1(); fd.insert(FD1.Disc.fromAFD(read('discs', 'forge.afd'))); m = new Aurora(rom, { cartridge: dos, device: fd }); frames(m, 230); type(m, 'LOAD "FORGE"\n'); frames(m, 200); type(m, 'RUN\n'); until(m, () => last(m).startsWith('Strike while'), 1500, 'Forge'); shot(m, 'v2-forge'); }
  m = forge(LISTINGS.edge.text.replace('out (&12),a', 'oot (&12),a')); type(m, F(2)); frames(m, 60); must(last(m).startsWith('There is no such instruction') && word(m, 'curln') === 2, 'the mistake', last(m)); shot(m, 'v2-mistake');
  // chapter 2
  m = forge(LISTINGS.adding.text); type(m, CTRL('D')); frames(m, 40); shot(m, 'v2-step0'); const AB = []; for (let i = 0; i < 4; i++) { type(m, ' '); frames(m, 25); AB.push([word(m, 'UAF') >> 8, word(m, 'UBC') >> 8]); } must(JSON.stringify(AB) === '[[5,0],[8,0],[8,8],[16,8]]', 'the table of steps', AB); shot(m, 'v2-step4');
  type(m, ' '); frames(m, 30); must(last(m).startsWith('That was the last RET'), 'the last RET', last(m));
  m = forge(LISTINGS.memory.text); type(m, CTRL('D')); frames(m, 40); must(m.ram[0xe007] === 41, 'box', m.ram[0xe007]); type(m, '    '); frames(m, 60); must(m.ram[0xe007] === 42 && rows(m)[17].includes('2A'), '&29 becomes &2A', rows(m)[17]);
  for (const [k, a, v] of [['count', 0xe00b, 15], ['biggest', 0xe018, 31]]) { m = forge(LISTINGS[k].text); good(m, k); run(m); must(m.ram[a] === v, k, m.ram[a]); }
  m = forge(LISTINGS.count.text); type(m, CTRL('D')); frames(m, 40); type(m, '   '); frames(m, 60); type(m, 'n'); frames(m, 40); must(word(m, 'UAF') >> 8 === 15, 'N does the whole loop', word(m, 'UAF')); type(m, ' '); frames(m, 30); type(m, 'm'); frames(m, 20); type(m, 'answer\n'); frames(m, 40); must(rows(m)[17].includes('E00B 0F'), 'M answer', rows(m)[17]);
  m = forge(LISTINGS.hello.text); good(m, 'hello'); const h = run(m, 'v2-hello'); must(h.rows[12] === ' '.repeat(13) + 'AURORA!' && [0, 1, 2, 3, 4, 5, 6].every((i) => h.vram[0x3800 + 12 * 80 + 27 + i * 2] === 9 + i), 'seven colours', h.rows[12]);
  chapters34(); chapters56(); chapter7(); chapter8();
  // how long each instruction takes: the table at the end of chapter 2
  const { assemble } = require('./asm.js'); for (const [op, T, flag] of TIMES) { const mem = new Uint8Array(65536); mem.set(assemble('        org &E000\n        ' + op + '\n').image.slice(0xe000, 0xe004), 0xe000); const c = new Z80({ read: (x) => mem[x], write: () => {}, input: () => 255, output: () => {}, intVector: () => 255 }); c.pc = 0xe000; c.sp = 0xd000; c.b = 2; c.f = flag || 0; const t = c.step(); must(t === T, op + ' takes ' + T, t); }
}
// A whole program: what is printed on the other pages goes under it.
const whole = (k) => [LISTINGS[k].text, ...(LISTINGS[k].with || '').split(',').filter(Boolean).map((x) => LISTINGS[x].text)].join('\n');
const pixel = (m, x, y) => { const p = m.iris.frame[(y + 24) * Iris.WIDTH + x + 32]; return [p & 255, (p >> 8) & 255, (p >> 16) & 255].join(); };
const start = (m) => { type(m, F(3)); frames(m, 50); if (/^Not saved/.test(last(m))) type(m, F(3)); frames(m, 5); for (let i = 0; i < 900 && last(m).startsWith('Two passes'); i++) m.runFrame(); frames(m, 85); };
const leave = (m) => { m.keyboard.press('Space'); frames(m, 12); m.keyboard.release('Space'); frames(m, 30); if (!last(m).startsWith('Back in one piece')) { m.keyboard.press('Space'); frames(m, 8); m.keyboard.release('Space'); } until(m, () => last(m).startsWith('Back in one piece'), 300, 'it does not come back'); frames(m, 30); must(rows(m)[0].startsWith(' FORGE'), 'the screen of Forge', rows(m)[0]); };
function chapters34() {
  let m = forge(LISTINGS.under.text); good(m, 'under'); run(m); must(m.ram[0xd000] === rom[0x1000] && m.ram[0xd001] === rom[0x1000] && m.ram[0xd002] === 42 && rom[0x1000] !== 42, 'the RAM under the ROM', [...m.ram.slice(0xd000, 0xd003), rom[0x1000]]);
  type(m, CTRL('D')); frames(m, 40); type(m, 'm'); frames(m, 20); type(m, '&D000\n'); frames(m, 40); must(rows(m)[17].includes('D000') && rows(m)[17].includes(' 2A '), 'M &D000', rows(m)[17]);
  m = forge(LISTINGS.switches.text); good(m, 'switches'); start(m); for (const [keys, want] of [[[], 0], [['Digit1'], 1], [['Digit3'], 4], [['Digit1', 'Digit4'], 9], [['Digit1', 'Digit2', 'Digit3', 'Digit4'], 15]]) { keys.forEach((k) => m.keyboard.press(k)); frames(m, 4); must(m.iris.regs[1] === want, 'switches ' + keys, m.iris.regs[1]); keys.forEach((k) => m.keyboard.release(k)); frames(m, 4); } leave(m);
  // saved as machine code, and used from BASIC
  m = forge(LISTINGS.edge.text); type(m, F(2)); frames(m, 60); type(m, F(4)); frames(m, 20); type(m, 'N'); frames(m, 20); type(m, 'EDGE\n'); frames(m, 20); type(m, 'M'); until(m, () => /machine code is saved/.test(last(m)), 1500, 'M'); type(m, F(4)); frames(m, 20); type(m, 'Q'); frames(m, 60); if (/Y or N/.test(last(m))) { type(m, 'Y'); frames(m, 60); }
  must(rows(m).filter(Boolean).pop() === 'Ready', 'BASIC', rows(m).filter(Boolean)); type(m, 'NEW\n' + LISTINGS.bas.text + '\n'); frames(m, 300); must(m.iris.regs[1] === 9 && rows(m).filter(Boolean).pop() === 'Ready', 'from BASIC', [m.iris.regs[1], rows(m).filter(Boolean)]);
  // chapter 4
  const C = { 0: '0,0,0', 1: '0,0,170', 2: '170,0,0', 8: '85,85,85', 12: '85,255,85', 14: '255,255,85' };
  m = forge(whole('wall')); good(m, 'wall'); start(m); must(pixel(m, 0, 0) === C[2] && pixel(m, 3, 0) === C[8] && pixel(m, 9, 3) === C[8] && pixel(m, 253, 191) === C[8], 'bricks', [[0, 0], [3, 0], [9, 3], [253, 191]].map(([x, y]) => pixel(m, x, y))); shot(m, 'v2-wall'); leave(m);
  const panned = whole('wall').replace('        ei\n        ret\nbrick:', LISTINGS.pan.text + '\nbrick:'); must(panned !== whole('wall'), 'pan fits in'); m = forge(panned); good(m, 'pan'); start(m); const a = m.iris.regs[6]; frames(m, 10); must(((m.iris.regs[6] - a) & 255) === 10, 'one pixel in each picture', [a, m.iris.regs[6]]); leave(m);
  // "Try this": two steps at a time, and under the water
  m = forge(whole('duck').replace('step:   db 1', 'step:   db 2').replace('ld c,1 ', 'ld c,2 ')); good(m, 'duck 2'); start(m); { const seen = new Set(); for (let i = 0; i < 300; i++) { m.runFrame(); seen.add(m.iris.vram[0x3781]); } must(seen.has(0) || seen.has(2), 'back at the bank', [...seen].length); must(Math.max(...seen) <= 240, 'two at a time', Math.max(...seen)); } leave(m);
  m = forge(whole('duck').replace('ld a,2\n        out (&10),a\n        xor a', 'ld a,2\n        out (&10),a\n        ld a,8')); good(m, 'duck 3'); start(m); for (let i = 0; i < 400 && m.iris.vram[0x3781] !== 110; i++) m.runFrame(); must(pixel(m, 109 + 6, 104) === C[1] || pixel(m, 109 + 6, 104) === '85,85,255', 'under water', pixel(m, 115, 104)); leave(m);
  m = forge(whole('duck')); good(m, 'duck'); must(+/(\d+) bytes/.exec(last(m))[1] < 500, 'less than half a K', last(m)); start(m); let turned = 0, x0 = -1, shots = 0; for (let i = 0; i < 600; i++) { m.runFrame(); const [y, x, t, f] = m.iris.vram.slice(0x3780, 0x3784); must(y === 92 && t === 4 && x <= 240, 'the duck', [y, x, t, f]); if (x === 110 && !shots++) { must(pixel(m, x + 11, 94) === C[12] && pixel(m, x + 14, 96) === C[14] && pixel(m, 4, 104) === C[1] && pixel(m, 4, 60) === C[0], 'his colours', [pixel(m, x + 11, 94), pixel(m, x + 14, 96), pixel(m, 4, 104)]); shot(m, 'v2-duck'); } if (x0 >= 0 && f !== x0) turned++; x0 = f; } must(turned >= 2 && shots, 'he turns round at both banks', turned); leave(m);
}
// The duck of chapter 4, changed as the book tells you to change it.
const change = (t, list) => list.reduce((x, [a, c]) => { must(x.split(a).length === 2, 'one place to change', a); return x.replace(a, () => c); }, t);
const SKY = [['        call setup\n        ld hl,2*32', '        call setup\n        call bells\n        ld hl,2*32'], ['swim:   ei\n        halt            ; next picture\n        di\n', 'swim:   call frame\n'], ['        jr nz,swim\n        ei\n        ret', '        jr nz,swim\n        call quiet\n        ret']];
const TUNE = [['        call bells\n', '        call bells\n        call sound\n'], ['swim:   call frame\n', 'swim:   call frame\n        call music\n'], ['turn:   ', 'turn:   call splash\n        '], ['        call quiet\n', '        call hush\n        call quiet\n']];
const parts = (...k) => '\n' + k.map((x) => LISTINGS[x].text).join('\n');
// Lamplighter, step by step. What is not written yet has a stub, as in the book.
const STEPS = [['lamp1', 'lamppaint', 'lampbegin', 'lampbegin2', 'lamppiece', 'lampdata', 'lampsky', 'lamptiles', 'lamptune'], ['lampman', 'lampman2', 'lampman3', 'lampsprites'], ['lamplamp'], ['lampwind'], ['lampend']];
const DONE = [[], ['show', 'read', 'man', 'mandata'], ['lamp'], ['wind'], ['sunset', 'won', 'lost']];
function lamplighter(steps = 5) {
  const t = (k) => LISTINGS[k] ? LISTINGS[k].text : ['A', 'B', 'C'].filter((x) => LISTINGS[k + x]).map((x) => LISTINGS[k + x].text).join('\n'), mine = STEPS.slice(0, steps).flat().map(t), done = DONE.slice(0, steps).flat();
  let stubs = t('lampstubs').split('\n').filter((l) => !done.some((d) => l.startsWith(d + ':'))); if (steps > 1) stubs = steps === 5 ? [] : stubs; if (steps === 5) must(DONE.flat().length === t('lampstubs').split('\n').filter((l) => /^\w+:/.test(l)).length, 'every stub has gone', DONE.flat());
  const sky = t('sky').split('\nsky: ')[0], notes = '; from low C' + t('score').split('; from low C')[1];
  return [...mine, ...stubs, t('tools'), t('tools2'), t('bells'), sky, t('music'), t('music2'), notes, t('psg')].join('\n');
}
// A robot with a match: goes to the nearest dark lamp, by the ladders.
function robot(m, g) {
  const held = new Set(), want = (...ks) => { for (const k of [...held]) if (!ks.includes(k)) { m.keyboard.release(k); held.delete(k); } for (const k of ks) if (!held.has(k)) { m.keyboard.press(k); held.add(k); } };
  const LAD = [[4, 0], [6, 0], [9, 1], [10, 1]];
  return () => {
    const st = g('street'), x = g('manx'); if (g('todo') || g('black')) return want();
    const cost = (i) => Math.abs((i & 3) * 64 + 20 - x) / 2 + (i >> 2 === st ? 0 : 40 + 60 * Math.abs((i >> 2) - st));
    const i = [...Array(12).keys()].filter((k) => !g('lamps', k)).sort((p, q) => cost(p) - cost(q))[0]; if (i === undefined) return want();
    let tx = (i & 3) * 64 + 20, k = 'Space'; const s = i >> 2;
    if (s !== st) { const up = s < st; tx = LAD.filter(([l]) => l >> 2 === (up ? st : st + 1)).map(([l]) => (l & 3) * 64 + 52).sort((p, q) => Math.abs(p - x) - Math.abs(q - x))[0]; k = up ? 'ArrowUp' : 'ArrowDown'; }
    want(x < tx ? 'ArrowRight' : x > tx ? 'ArrowLeft' : k);
  };
}
// The finished text, for the Forge disc: the same as in the book.
const LAMPFILE = require('path').join(__dirname, '..', 'tapes', 'forge', 'lamplighter.txt');
function chapter7(steps = [1, 2, 3, 4, 5]) {
  const { assemble } = require('./asm.js'), whole5 = lamplighter() + '\n';
  if (steps.includes(5) && (!fs.existsSync(LAMPFILE) || fs.readFileSync(LAMPFILE, 'utf8') !== whole5)) { fs.writeFileSync(LAMPFILE, whole5); console.log('tapes/forge/lamplighter.txt is new: run node tools/make-discs.js'); }
  for (const n of steps) {
    const text = lamplighter(n), sy = assemble('        org &E000\n' + text + '\n').symbols, at = (k) => sy[k] ?? sy.get?.(k) ?? sy.get?.(k.toUpperCase());
    const m = forge(text), g = (k, o = 0) => m.ram[at(k) + o]; good(m, 'Lamplighter, step ' + n); if (n === 5) console.log('Lamplighter:', text.split('\n').length, 'lines,', last(m).trim());
    const tap = (k, f) => { m.keyboard.press(k); frames(m, f); m.keyboard.release(k); }, map = (l, r, c) => m.iris.vram[0x3880 + (l >> 2) * 0x1c0 + (l & 3) * 16 + r * 64 + c * 2];
    start(m); must(map(0, 2, 0) === 1 && map(11, 4, 1) === 8 && map(4, 3, 7) === 11 && map(5, 3, 7) === 0, 'the street in the dark', map(0, 2, 0)); must(m.iris.vram[0x3780] === (n === 1 ? 0xd0 : 159), 'the man', m.iris.vram[0x3780]);
    if (n === 1) shot(m, 'v2-street');
    if (n >= 2) { const x = g('manx'); tap('ArrowRight', 10); must(g('manx') > x + 14, 'he walks', g('manx')); const y = g('manx'); m.ay.portA = 0xfb; frames(m, 10); m.ay.portA = 0xff; must(g('manx') < y - 14 && g('look') === 2, 'and with a joystick', g('manx')); while (g('manx') !== 116) { const k = g('manx') < 116 ? 'ArrowRight' : 'ArrowLeft'; m.keyboard.press(k); m.runFrame(); m.keyboard.release(k); } tap('ArrowUp', 4); frames(m, 40); must(g('street') === 1 && g('many') === 104, 'up the ladder', [g('street'), g('many')]); tap('ArrowDown', 4); frames(m, 40); must(g('street') === 2 && g('many') === 160, 'and down', [g('street'), g('many')]); }
    if (n === 3) { const go = robot(m, g); for (let i = 0; i < 3000 && g('count') < 12; i++) { go(); m.runFrame(); if (g('count') === 5) must([...Array(12).keys()].every((l) => map(l, 2, 0) === (g('lamps', l) ? 17 : 1)), 'every lit lamp has its house'); if (g('count') === 11) break; } must(g('count') === 11, 'eleven lamps', g('count')); for (const k of ['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) m.keyboard.release(k); frames(m, 5); }
    if (n === 4) { const go = robot(m, g); let c = 0, out = 0; const windy = new Set(); let wx = -1; for (let i = 0; i < 4000 && !(out && windy.size > 1); i++) { go(); m.runFrame(); if (!g('pause')) { windy.add(g('gusts')); const v = g('gustd'), d = (g('gustx') - wx) & 255; must([2, 254].includes(v), 'the wind walks', v); must(wx < 0 || d === v || d === 0 || d === (2 * v & 255), 'the wind does not jump', [wx, g('gustx')]); wx = g('gustx'); } else wx = -1; if (g('count') < c && g('count')) out++; c = g('count'); } must(out, 'the wind blows one out'); 
      for (const s of [0, 1, 2]) { m.ram[at('gusts')] = s; m.ram[at('gustx')] = 100; m.ram[at('gustd')] = 2; m.ram[at('pause')] = 0; frames(m, 3); must(m.iris.vram[0x3784] === 47 + 56 * s, 'the wind is seen where it blows', [s, m.iris.vram[0x3784]]); }
      // sheltered: the man at a lamp keeps it
      m.ram[at('street')] = 2; m.ram[at('many')] = 160; m.ram[at('todo')] = 0; m.ram[at('manx')] = 84; m.ram[at('lamps') + 9] = 16; m.ram[at('lamps') + 10] = 16; m.ram[at('gusts')] = 2; m.ram[at('gustx')] = 60; m.ram[at('gustd')] = 2; m.ram[at('pause')] = 0; for (const k of ['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) m.keyboard.release(k); frames(m, 60); must(g('lamps', 9) === 16 && g('lamps', 10) === 0, 'he shelters lamp 9, and 10 goes out', [g('lamps', 9), g('lamps', 10)]); }
    if (n === 5) { const go = robot(m, g); let won = 0, lost = 0, photo = 0; for (let i = 0; i < 9000 && !(won && lost); i++) { go(); m.runFrame(); const k = g('night'); if (k > won) won = k; if (!photo && g('count') === 7 && !g('pause')) { photo = 1; shot(m, 'v2-lamplighter'); inColour(m, 'v2-lamplighter'); } if (g('black')) lost = 1; if (won > 1 && !lost) { /* and now he goes to sleep */ for (let j = 0; j < 2500 && !g('black'); j++) m.runFrame(); lost = g('black'); } } must(won > 1 && lost && photo, 'he wins, and he loses', [won, lost, photo]); for (const k of ['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) m.keyboard.release(k); frames(m, 20); must(m.iris.vram[0x3800] === 29 && m.iris.vram[0x3800 + won * 2] === 0, 'a moon for each night'); tap('Space', 10); frames(m, 60); must(g('night') === 0 && g('black') === 0 && m.iris.vram[0x3800] === 0, 'and begins again', g('night')); }
    tap('Escape', 14); frames(m, 30); tap('Space', 10); until(m, () => last(m).startsWith('Back in one piece'), 300, 'ESC ends it, step ' + n); must(m.iris.regs[19] === 0x22, 'purple is purple again', m.iris.regs[19]);
  }
}
// Chapter 8: from Forge to the disc, and from there into BASIC.
function toBasic(k, name) {
  const m = forge(whole(k)); good(m, k); const n = +/(\d+) bytes/.exec(last(m))[1]; type(m, F(4)); frames(m, 20); type(m, 'N'); frames(m, 20); type(m, name + '\n'); frames(m, 20); type(m, 'M'); until(m, () => /machine code is saved/.test(last(m)), 1500, 'M');
  type(m, F(4)); frames(m, 20); type(m, 'Q'); frames(m, 60); if (/Y or N/.test(last(m))) { type(m, 'Y'); frames(m, 60); } type(m, 'NEW\nCLS\n'); frames(m, 30); return Object.assign(m, { size: n });
}
const text = (m) => rows(m).filter(Boolean), idle = (m, max, what) => until(m, () => text(m).pop() === 'Ready' && m.ram[0x4040] === 0 && m.ram[0x4041] === 0, max, what);
function chapter8(steps = [1, 2, 3, 4]) {
  const { PAINTED } = require('./manual-two-basic.js'), count = (b) => rom.slice(0, 0x4000).filter((x) => x === b).length;
  if (steps.includes(1)) { const m = plain(); type(m, LISTINGS.seek.text + '\nCLS\n'); frames(m, 10); type(m, 'RUN\n'); const n = until(m, () => text(m).includes(String(count(201))), 20000, 'the slow search'); console.log('chapter 8: BASIC looks for', (n / 50).toFixed(1), 's, finds', count(201)); must(Math.abs(n / 50 - SLOW) < 1, 'as long as the book says', n / 50); }
  if (steps.includes(2)) { const m = toBasic('counter', 'COUNTER'), T = (() => { const c = m.ram.slice(); m.ram.set(rom.slice(0, 0x4000), 0); m.ram[0xe002] = 201; const r = clock(m); m.ram.set(c); must((r.c.h << 8 | r.c.l) === count(201), 'the same answer', r.c.l); return r.T / 3.5e6; })(); console.log('machine code', T.toFixed(3), 's'); must(Math.abs(T - QUICK) < 0.006, 'as fast as the book says', T);
    type(m, LISTINGS.asking.text + '\nCLS\nRUN\n'); until(m, () => text(m).some((x) => x.startsWith('WHICH BYTE')), 500, 'WHICH BYTE'); type(m, '201\n'); frames(m, 60); must(text(m).includes(count(201) + ' TIMES'), 'USR', text(m)); shot(m, 'v2-asking'); type(m, 'CLS\nPOKE &E002,0:PRINT USR(&E000)\n'); frames(m, 60); must(text(m).includes(String(count(0))), 'and once more', text(m)); }
  if (steps.includes(3)) { let m = toBasic('paint', 'PAINT'); must(m.size === PAINTED.bytes.length, 'the size', m.size); type(m, 'HIMEM &E000\nLOAD "PAINT.BIN" CODE\n'); frames(m, 200); type(m, LISTINGS.maker.text + '\nCLS\nRUN\n'); idle(m, 600, 'the maker'); must(LISTINGS.typein.text.split('\n').filter((x) => /DATA \d/.test(x)).every((x) => text(m).includes(x)), 'the maker makes the DATA of the listing', text(m)); shot(m, 'v2-maker');
    m = plain(); type(m, LISTINGS.typein.text + '\nRUN\n'); const cols = new Set(); for (let i = 0; i < 700; i++) { m.runFrame(); const a = m.iris.vram[0x3800 + 5 * 80 + 8 * 2 + 1] & 15; if (rows(m)[5].includes('FRIDAY')) cols.add(a); if (i === 500) shot(m, 'v2-friday'); } must([9, 10, 11, 12, 13, 14, 15].every((x) => cols.has(x)), 'Friday in seven colours', [...cols]);
    m = plain(); type(m, LISTINGS.typein.text.replace(/(200 DATA \d+),\d+/, '$1,77') + '\nCLS\nRUN\n'); frames(m, 200); must(text(m).includes('LOOK AT THE DATA'), 'a typing mistake is found', text(m)); }
  if (steps.includes(4)) { const m = toBasic('waltz', 'WALTZ'); console.log('waltz:', m.size, 'bytes'); type(m, LISTINGS.waltzbas.text + '\nCLS\n'); frames(m, 60); const log = listen(m); type(m, 'RUN\n'); until(m, () => text(m).includes('MAY I HAVE THIS DANCE?'), 500, 'the dance'); frames(m, 20); shot(m, 'v2-dance');
    const heard = (from) => { const reg = new Uint8Array(16), o = []; for (const [i, r, v] of log) { reg[r] = v; if (r === 8 && v === 13 && i >= from) o.push([i, reg[0] | reg[1] << 8]); } return o; }, t0 = heard(0)[0][0];
    type(m, 'LIST\n10 FOR i=1 TO 200\n20 PRINT i;\n30 NEXT\nRUN\n'); frames(m, 700); must(text(m).join('').includes('199200'), 'BASIC works on', text(m)); const P = (n) => +LISTINGS.score.text.split('notes:')[1].match(/\d+/g)[n - 1], tune = LISTINGS.score.text.split('tune:')[1].split('255')[0].match(/\d+/g).map(Number), h = heard(0); let t = t0; must(h.length > 20, 'many notes', h.length); for (let i = 0; i < h.length; i++) { const k = i * 2 % tune.length; must(Math.abs(h[i][0] - t) < 2 && h[i][1] === P(tune[k]), 'note ' + i, [h[i], t, P(tune[k])]); t += tune[k + 1]; }
    const time = () => m.ram[0x4000] | m.ram[0x4001] << 8, a = time(); frames(m, 100); must(time() - a === 100, 'the clock is right', time() - a);
    type(m, 'CALL &E003\n'); frames(m, 30); const n = log.length; frames(m, 60); must(log.length === n && [8, 9, 10].every((r) => log.filter(([, x]) => x === r).pop()[2] === 0), 'silence', log.length - n); type(m, 'CALL &E000\n'); frames(m, 60); must(log.length > n + 4, 'and on again'); type(m, 'CLS\nPRINT "GOOD"\n'); frames(m, 30); must(text(m).includes('GOOD'), 'BASIC is alive', text(m)); }
}
const SLOW = 58.5, QUICK = 0.244;                          // seconds, as chapter 8 says
// what the sound chip hears: [picture, register, value]
const listen = (m) => { const log = [], run = m.runFrame, write = m.ay.writeData; let f = 0; m.runFrame = function () { f++; return run.apply(this, arguments); }; m.ay.writeData = function (v, p) { log.push([f, this.sel, v]); return write.call(this, v, p); }; return log; };
function chapters56() {
  let m = forge(whole('bell1')); good(m, 'bell1'); start(m); { const at = []; let b = m.iris.regs[1]; for (let i = 0; i < 240; i++) { m.runFrame(); if (m.iris.regs[1] !== b) { at.push(i); b = m.iris.regs[1]; } } must(at.length >= 4 && at.slice(1).every((x, i) => x - at[i] === 50), 'a new border every second', at); m.pressReset(); frames(m, 5); m.resetButton = false; frames(m, 60); must(m.iris.regs[1] !== b, 'RESET does not disturb it', b); } leave(m);
  const dusk = change(whole('duck'), SKY) + parts('bells', 'sky'); m = forge(dusk); good(m, 'sky'); start(m);
  const line = (y) => pixel(m, 2, y), rgb = (c) => [c >> 4 & 3, c >> 2 & 3, c & 3].map((x) => x * 85).join(); let shots = 0;
  for (let i = 0; i < 400; i++) { m.runFrame(); for (const [y, c] of [[0, 1], [8, 1], [9, 2], [17, 2], [18, 0x12], [53, 0x31], [54, 0x30], [89, 0x39], [90, 0x3d], [103, 0x3d]]) must(line(y) === rgb(c), 'the sky at line ' + y, [i, line(y), rgb(c)]); must(line(104) === '0,0,170', 'the water'); if (m.iris.vram[0x3781] === 110 && !shots++) { const n = new Set(m.iris.frame).size; console.log('colours on the screen:', n); must(n > 16, 'more than sixteen', n); shot(m, 'v2-sky'); inColour(m, 'v2-sky'); } } leave(m);
  // how long the bell may take before the next line begins: 96 ticks
  { const { assemble } = require('./asm.js'), head = LISTINGS.sky.text.split('\n').slice(0, 5).join('\n').replace('(next)', '(&D000)'), a = assemble('        org &E000\n' + head + '\n').image, mem = new Uint8Array(65536); mem.set(a.slice(0xe000, 0xe020), 0xe000); const c = new Z80({ read: (x) => mem[x], write: () => {}, input: () => 255, output: () => {}, intVector: () => 255 }); c.pc = 0xe000; c.sp = 0xd000; let T = 13 + 10; for (let i = 0; i < 5; i++) T += c.step(); console.log('ticks until the new colour:', T); must(T === 76, '76 ticks', T); }
  m = forge(whole('note')); good(m, 'note'); { const w = listen(m); start(m); const on = w.find(([, r, v]) => r === 8 && v === 15), off = w.find(([i, r, v]) => r === 8 && v === 0 && on && i > on[0]); must(on && off && Math.abs(off[0] - on[0] - 25) < 2 && w.some(([, r, v]) => r === 0 && v === 209), 'half a second of 209', [on, off]); } leave(m);
  const all = change(dusk, TUNE) + parts('music', 'music2', 'score', 'splash', 'psg'); m = forge(all); good(m, 'music'); console.log('the duck with sky and music:', last(m).trim()); const log = listen(m); start(m); { const reg = new Uint8Array(16), seen = [[], []], splashes = []; for (let i = 0; i < 1100; i++) { m.runFrame(); if (i > 100) must(line(9) === rgb(2) && line(176) === '0,0,170', 'the sky stays steady with music', [i, line(9), line(176)]); }
    for (const [i, r, v] of log) { reg[r] = v; if (r === 8 && v === 13) seen[0].push([i, reg[0] | reg[1] << 8]); if (r === 9 && v === 13) seen[1].push([i, reg[2] | reg[3] << 8]); if (r === 13) splashes.push(i); }
    const P = (n) => +LISTINGS.score.text.split('notes:')[1].match(/\d+/g)[n - 1], notes = (k) => LISTINGS.score.text.split(k + ':')[1].split('255')[0].match(/\d+/g).map(Number); for (const [k, v] of [['tune', 0], ['bass', 1]]) { const n = notes(k); let t = seen[v][0][0]; for (let i = 0; i < n.length; i += 2) { const g = seen[v][i / 2]; must(g && g[0] === t && g[1] === P(n[i]), `${k}, note ${i / 2}`, [g, t, P(n[i])]); t += n[i + 1]; } must(seen[v][n.length / 2][1] === P(n[0]), k + ' begins again'); }
    must(P(37) === 209, 'C5 is 209', P(37)); must(splashes.length >= 3, 'a splash at each bank', splashes); must(reg[7] === 0x1c, 'the mixer', reg[7]); } leave(m); must([8, 9, 10].every((r) => log.filter(([, x]) => x === r).pop()[2] === 0), 'silence');
  m = forge(whole('stick')); good(m, 'stick'); start(m); for (const [v, want] of [[0xff, 0], [0xfe, 1], [0xf5, 10]]) { m.ay.portA = v; frames(m, 3); must((m.iris.regs[1] & 15) === want, 'the joystick', [v, m.iris.regs[1]]); } m.ay.portA = 0xef; frames(m, 5); m.ay.portA = 0xff; frames(m, 20); m.keyboard.press('Space'); frames(m, 8); m.keyboard.release('Space'); until(m, () => last(m).startsWith('Back in one piece'), 300, 'fire ends it');
}
const TIMES = [['ld a,b', 4], ['ld a,5', 7], ['ld a,(hl)', 7], ['ld hl,&3800', 10], ['inc a', 4], ['add a,b', 4], ['cp 5', 7], ['inc hl', 6], ['jr nz,&E000', 12], ['jr z,&E000', 7], ['djnz &E000', 13], ['call &E000', 17], ['ret', 10], ['push bc', 11], ['pop bc', 10], ['out (&10),a', 11]];
function main() {
  check(); const dir = path.join(ROOT, 'manual', 'text2');
  const text = fs.readdirSync(dir).filter((f) => f.endsWith('.html')).sort().map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n').replace(/^[\s\S]*$/, require('./manual-two-tables.js').fill).replace('{matrix}', () => fs.readFileSync(path.join(ROOT, 'KEYBOARD.md'), 'utf8').split(/\r?\n/).filter((l) => /^\| \*\*\d\*\*/.test(l)).map((l) => '<tr>' + l.split('|').slice(1, 10).map((c) => `<td>${c.trim().replace(/\*/g, '')}</td>`).join('') + '</tr>').join('')).replace('{times}', () => { const c = TIMES.map(([o, t]) => `<td><code>${o.replace('&E000', 'more').replace(/&/g, '&amp;')}</code></td><td>${t}</td>`); return '<table class="signs ticks">' + c.slice(0, 8).map((x, i) => `<tr>${x}${c[i + 8]}</tr>`).join('') + '</table>'; });
  build({ text, file: 'volume2.html', title: 'Volume 2: Under the Bonnet', listings: LISTINGS, prefix: 'v2-' }); return develop(false);
}
module.exports = { chapter8, lamplighter, chapter7, chapters56, forge, plain, until, word, last, F, CTRL, LISTINGS, at };
if (require.main === module) main();
