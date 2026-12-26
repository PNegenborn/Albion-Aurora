// Tests for Copperplate: a robot that types, walks, cuts and changes looks
// next to a simple text in JavaScript, with the lines worked out a second time;
// the paper, read back from the dots; and saving and loading.
// Usage: node tools/test-copper.js [--part use|print|robot1..4|tape] [--picture folder]
'use strict';
const fs = require('fs'), path = require('path');
const Aurora = require('../emu/js/aurora.js'), Tape = require('../emu/js/tape.js'), { printerOf, read, picture: paperPicture } = require('./printer.js');
const { build, file, plain, TEXTS } = require('./copper.js'), { picture } = require('./program.js');
const ROOT = path.join(__dirname, '..'), rom = new Uint8Array(fs.readFileSync(path.join(ROOT, 'rom', 'aurora.rom')));
const { program, symbols } = build(), S = (n) => { if (!symbols.has(n)) throw new Error('no symbol ' + n); return symbols.get(n); };
let pass = 0, fail = 0; const ok = (c, name, got) => { if (c) pass++; else if (++fail < 12) console.log('FAIL ' + name + (got !== undefined ? ': ' + JSON.stringify(got) : '')); return c; };
const at = (k) => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; }, part = (n) => !at('--part') || at('--part') === n;
const pic = (m, n) => { if (at('--picture')) { m.runFrame(); picture(m, path.join(at('--picture'), 'cp-' + n + '.png')); } };

const frames = (m, n) => { while (n--) m.runFrame(); }, push = (m, k) => { m.ram[0x4003 + m.ram[0x4013]] = typeof k === 'number' ? k : k.charCodeAt(0); m.ram[0x4013] = (m.ram[0x4013] + 1) & 15; };
const type = (m, s) => { for (const c of s) { push(m, c === '\n' ? 13 : c); frames(m, 4); } };
const cells = (m, y) => { const a = []; for (let x = 0; x < 40; x++) a.push([m.iris.vram[0x3800 + (y * 40 + x) * 2], m.iris.vram[0x3801 + (y * 40 + x) * 2]]); return a; };
const rows = (m) => Array.from({ length: 24 }, (_, y) => String.fromCharCode(...cells(m, y).map((c) => c[0])));
const idle = (m) => { let n = 0; do { m.runFrame(); if (++n > 6000) throw new Error('never ready, pc ' + m.cpu.pc.toString(16) + '\n' + rows(m).join('\n')); } while (!(m.cpu.halted && m.ram[0x4013] === m.ram[0x4014])); return n; };
const UP = 0x1e, DOWN = 0x1f, LEFT = 0x1c, RIGHT = 0x1d, F = (n) => 0x80 + n, CTRL = (c) => c.charCodeAt(0) & 31;
let slowest = [0, '']; let stack = 0xffff;
const key = (m, k, mods = []) => { for (const x of mods) m.keyboard.press(x); if (mods.length) frames(m, 2); push(m, k); const n = idle(m); if (n > slowest[0]) slowest = [n, k]; for (const x of mods) m.keyboard.release(x); if (mods.length) frames(m, 2); return n; };
const word = (m, s) => { for (const c of s) key(m, c === '\n' ? 13 : c); };
const W = (m, a) => m.ram[a] | m.ram[a + 1] << 8;
function start(text, page, printer) {
  const m = new Aurora(rom, { printer }); frames(m, 200); type(m, 'HIMEM &5000\nMODE 0\n'); frames(m, 30); m.ram.set(program, 0x5000); if (text === undefined) type(m, 'CALL &5000\n');
  else { m.ram.fill(0, S('V'), S('V') + 0x280); m.ram[S('V')] = 2; m.ram[S('V') + 1] = 1; m.ram.set(file(text, page), S('HEAD')); type(m, 'CALL &5003\n'); }
  frames(m, 60); idle(m); return m;
}
const textOf = (m) => { let s = ''; for (let p = S('TEXT'); p < W(m, S('gs')); p++) s += String.fromCharCode(m.ram[p]); const c = s.length; for (let p = W(m, S('ge')); p < S('TEND'); p++) s += String.fromCharCode(m.ram[p]); return [s, c]; };

// The lines of the screen: [from, to, looks at the beginning]
function layout(t) {
  const L = []; let a = 0, st = 0;
  for (;;) {
    let i = a, col = 0, br = -1, bst = 0, s = st, end = false;
    for (;;) {
      const c = t.charCodeAt(i); if (i >= t.length) { end = true; break; } if (c === 13 || c === 12) { i++; s = 0; break; }
      let w = 1; if (c === 9) { w = 8 - (col & 7); if (col + w > 39) w = Math.max(39 - col, 1); }
      if (col + w > 39) { if (c === 32) { i++; } else if (c !== 9 && br >= 0) { i = br; s = bst; } break; }
      col += w; i++; if (c >= 1 && c <= 3) s ^= [0, 1, 2, 4][c]; if (c === 32 || c === 45 || c === 9) { br = i; bst = s; }
    }
    L.push([a, i, st]); if (end) return L; a = i; st = s;
  }
}
const INK = [0, 1, 2, 8, 3, 3, 3, 3];
function drawn(t, [a, b, st], sel) { // what a line must look like
  const out = []; let s = st;
  for (let i = a; i < b; i++) {
    const c = t.charCodeAt(i), col = out.length, at = (sel && i >= sel[0] && i < sel[1] ? 0x40 : 0xf0) | INK[s];
    if (c === 13) { if (sel) out.push([32, at]); break; }
    if (c === 12) { const x = '---- new page '.padEnd(40, '-'); for (let k = 0; out.length < 40; k++) out.push([x.charCodeAt(k), 0xf2]); break; }
    if (c === 9) { let w = 8 - (col & 7); if (col + w > 39) w = Math.max(39 - col, 1); while (w--) out.push([32, at]); } else if (c < 32) { out.push(['?BUW?CR'.charCodeAt(c), 0x5f]); if (c < 4) s ^= [0, 1, 2, 4][c]; } else out.push([c, at]);
  }
  while (out.length < 40) out.push([32, 0xf0]); return out;
}
function check(m, t, cur, anchor, what) {
  const [got, c] = textOf(m); if (!ok(got === t && c === cur, what + ': the text', [got.length, t.length, c, cur])) return false;
  const L = layout(t), top = W(m, S('top')), first = L.findIndex((x) => x[0] === top); if (!ok(first >= 0, what + ': the top is a line', top)) return false;
  let line = 0; L.forEach((x, i) => { if (x[0] <= cur) line = i; }); if (!ok(line >= first && line < first + 22, what + ': the cursor is in sight', [first, line])) return false;
  const sel = anchor === null ? null : [Math.min(anchor, cur), Math.max(anchor, cur)];
  for (let y = 0; y < 22; y++) {
    const want = L[first + y] ? drawn(t, L[first + y], sel) : Array(40).fill([32, 0xf0]), have = cells(m, y + 1);
    for (let x = 0; x < 40; x++) if (have[x][0] !== want[x][0] || (have[x][1] !== want[x][1] && have[x][1] !== 0x0f)) return ok(false, `${what}: line ${y}, column ${x}`, [have.map((q) => String.fromCharCode(q[0])).join(''), want.map((q) => String.fromCharCode(q[0])).join(''), have[x], want[x]]);
  }
  return ok(true);
}

for (const n of [1, 2, 3, 4]) if (part('robot' + n)) {
  let seed = n * 77; const rnd = (k) => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return (seed >> 8) % k; };
  const words = ['a', 'tea', 'Aurora', 'the', 'half-past', 'Manchester', 'biscuit', 'I', 'long-distance', 'x'.repeat(45), 'fish', '`4.95'];
  let t = plain(n === 1 ? '' : n === 2 ? TEXTS.GUIDE.text : n === 3 ? TEXTS.MENU.text + '{p}' + TEXTS.REPLY.text : TEXTS.GUIDE.text.repeat(12)), cur = 0, anc = null, clip = '', goal = null;
  const m = start(n === 1 ? undefined : (n === 2 ? TEXTS.GUIDE.text : n === 3 ? TEXTS.MENU.text + '{p}' + TEXTS.REPLY.text : TEXTS.GUIDE.text.repeat(12)));
  const ins = (s) => { t = t.slice(0, cur) + s + t.slice(cur); cur += s.length; };
  for (let i = 0; i < 260 && fail < 3; i++) {
    let what; const k = rnd(20), was = goal; goal = null;
    if (k < 6) { const w = words[rnd(words.length)] + [' ', ' ', ' ', ', '][rnd(4)]; what = 'type ' + w; anc = null; for (const c of w) { key(m, c); ins(c); } }
    else if (k === 6) { what = 'return'; anc = null; key(m, 13); ins('\r'); }
    else if (k === 7) { what = 'tab'; anc = null; key(m, 9); ins('\t'); }
    else if (k === 8 && anc === null) { what = 'del'; for (let j = rnd(12); j--;) { key(m, 8); if (cur) { t = t.slice(0, cur - 1) + t.slice(cur); cur--; } } }
    else if (k < 12) { // left and right, letters and words, with and without SHIFT
      const sh = rnd(3) === 0, ct = rnd(2), right = rnd(2); what = `${sh ? 'shift ' : ''}${ct ? 'ctrl ' : ''}${right ? 'right' : 'left'}`;
      for (let j = 1 + rnd(9); j--;) {
        if (sh && anc === null) anc = cur; if (!sh) anc = null; key(m, right ? RIGHT : LEFT, [...(sh ? ['ShiftLeft'] : []), ...(ct ? ['ControlLeft'] : [])]);
        const sp = (c) => c <= ' '; if (!ct) cur = Math.max(0, Math.min(t.length, cur + (right ? 1 : -1))); else if (right) { while (cur < t.length && !sp(t[cur])) cur++; while (cur < t.length && sp(t[cur])) cur++; } else { while (cur && sp(t[cur - 1])) cur--; while (cur && !sp(t[cur - 1])) cur--; }
      }
    } else if (k < 15) { // up and down keep to their column
      const sh = rnd(4) === 0, ct = rnd(4) === 0, down = rnd(2); what = `${sh ? 'shift ' : ''}${ct ? 'ctrl ' : ''}${down ? 'down' : 'up'}`; 
      goal = was; const L = layout(t), colOf = (l, p) => { let c = 0; for (let i = l[0]; i < p; i++) { if (t[i] === '\t') { const w = 8 - (c & 7); c += c + w > 39 ? Math.max(39 - c, 1) : w; } else c++; } return c; };
      for (let j = 1 + rnd(5); j--;) {
        if (sh && anc === null) anc = cur; if (!sh) anc = null; key(m, down ? DOWN : UP, [...(sh ? ['ShiftLeft'] : []), ...(ct ? ['ControlLeft'] : [])]);
        let l = 0; L.forEach((x, i) => { if (x[0] <= cur) l = i; }); if (goal === null) goal = colOf(L[l], cur);
        for (let s = ct ? 20 : 1; s--;) { const to = l + (down ? 1 : -1); if (!L[to]) break; l = to; let p = L[l][0]; const lim = l === L.length - 1 ? t.length : L[l][1] - 1; while (p < lim && t[p] !== '\r' && t[p] !== '\f' && colOf(L[l], p + 1) <= goal) p++; cur = p; }
      }
    } else if (k === 15) { what = 'copy'; key(m, 3); if (anc !== null) { const s = t.slice(Math.min(anc, cur), Math.max(anc, cur)); if (s.length <= 2000) clip = s; } }
    else if (k === 16 && anc !== null && Math.abs(anc - cur) <= 2000 && Math.abs(anc - cur) < 300) { what = 'cut'; const a = Math.min(anc, cur), b = Math.max(anc, cur); key(m, 24); clip = t.slice(a, b); t = t.slice(0, a) + t.slice(b); cur = a; anc = null; }
    else if (k === 17) { what = 'paste'; key(m, 22); if (clip) { anc = null; ins(clip); } }
    else if (k === 18) { // a look
      const c = [1, 2, 3, 12][rnd(4)]; what = 'look ' + c; key(m, F(3)); key(m, { 1: 'b', 2: 'u', 3: 'w', 12: 'p' }[c]);
      if (c === 12 || anc === null) { anc = null; ins(String.fromCharCode(c)); } else { const a = Math.min(anc, cur), b = Math.max(anc, cur), x = String.fromCharCode(c); t = t.slice(0, a) + x + t.slice(a, b) + x + t.slice(b); cur = a + 1; anc = null; }
    } else { // the middle, the right, or as usual
      const c = [5, 6, 0][rnd(3)]; what = 'place ' + c; key(m, F(3)); key(m, { 5: 'c', 6: 'r', 0: 'l' }[c]); let a = cur; while (a && t[a - 1] !== '\r' && t[a - 1] !== '\f') a--; anc = null;
      if (t[a] === '\x05' || t[a] === '\x06') { t = t.slice(0, a) + t.slice(a + 1); if (cur > a) cur--; } if (c) { t = t.slice(0, a) + String.fromCharCode(c) + t.slice(a); cur++; }
    }
    if (process.env.TRACE) console.log(i, what, cur, anc); check(m, t, cur, anc, `robot ${n}, step ${i}, ${what}`);
  }
  pic(m, 'robot' + n);
}

if (part('use')) {
  let m = start(); pic(m, 'new'); const say = () => rows(m)[23].trim();
  word(m, 'Dear Kevin,\n\nWhere is the big screwdriver? The screwdriver is not in the box.\n'); pic(m, 'typed'); ok(rows(m)[1].startsWith('Dear Kevin,') && rows(m)[3].startsWith('Where is the big screwdriver? The'), 'typing', rows(m).slice(0, 5));
  key(m, CTRL('G')); key(m, 't'); key(m, CTRL('F')); word(m, 'SCREW\n'); ok(textOf(m)[1] === 13 + 'Where is the big screw'.length, 'find', textOf(m)[1]); key(m, 12); const c2 = textOf(m)[1]; key(m, 12); ok(textOf(m)[1] === c2 && /Not from here/.test(say()), 'find on, and no more', say());
  key(m, CTRL('G')); key(m, 't'); key(m, CTRL('R')); for (let i = 0; i < 6; i++) key(m, 8); word(m, 'screwdriver\nhammer\n'); key(m, 'n'); key(m, 'y'); ok(/Changed: *1/.test(say()) && /big screwdriver\? The hammer is/.test(textOf(m)[0]), 'change, no and yes', [say(), textOf(m)[0]]);
  const before = textOf(m)[0]; key(m, CTRL('G')); key(m, 't'); key(m, CTRL('R')); for (let i = 0; i < 24; i++) key(m, 8); word(m, 'e\n'); for (let i = 0; i < 24; i++) key(m, 8); word(m, 'ee\n'); key(m, 'a'); ok(textOf(m)[0] === before.replace(/e/g, 'ee'), 'change all', textOf(m)[0]); ok(Number(/Changed: *(\d+)/.exec(say())?.[1]) === before.split('e').length - 1, 'how many', say());
  key(m, F(1)); pic(m, 'help'); ok(/Cursor keys/.test(rows(m)[2]), 'help'); key(m, 27);
  key(m, F(4)); pic(m, 'files'); ok(/14 words/.test(rows(m)[5]), 'words', rows(m)[5]); key(m, 27);
  key(m, F(2)); key(m, DOWN); key(m, RIGHT); key(m, UP); key(m, LEFT); pic(m, 'page'); ok(m.ram[S('p_left')] === 9 && m.ram[S('p_wide')] === 63, 'the page'); key(m, UP); for (let i = 0; i < 20; i++) key(m, RIGHT); ok(m.ram[S('p_wide')] === 71, 'it stays on the paper', m.ram[S('p_wide')]); key(m, 13);
  key(m, CTRL('A')); key(m, 24); ok(textOf(m)[0] === '', 'cut everything'); key(m, 22); ok(textOf(m)[0].length > 60, 'and back');
  // a full memory
  m = start('word '.repeat(6560)); const n0 = textOf(m)[0].length; key(m, CTRL('G')); key(m, 'e'); for (let i = 0; i < 12; i++) word(m, 'abcdefghij'); const free = W(m, S('ge')) - W(m, S('gs')); ok(free < 8 ? /full/.test(say()) : textOf(m)[0].length === n0 + 120, 'a long text', [free, say()]);
  while (W(m, S('ge')) - W(m, S('gs')) > 6 && !fail) { m.ram[S('changed')] = 1; const g = W(m, S('gs')), l = W(m, S('ge')) - g - 6; for (let i = 0; i < l; i++) m.ram[g + i] = 32; m.ram[S('gs')] = (g + l) & 255; m.ram[S('gs') + 1] = (g + l) >> 8; } key(m, LEFT); key(m, RIGHT); for (let i = 0; i < 5; i++) key(m, 'z'); ok(/memory is full/.test(say()), 'full', say());
  // speed: the first letter of a long paragraph, at the top of a long text
  m = start(('Some words to fill a line or two of this. '.repeat(20) + '\n').repeat(30)); key(m, DOWN); console.log(`a letter in a paragraph of 800: ${key(m, 'x')} frames; to the end: `, (key(m, CTRL('G')), key(m, 'e'))); ok(key(m, 'q') < 12, 'fast at the end');
}

// A line with wide letters: every column of dots against the font
const FONT = new Uint8Array(fs.readFileSync(path.join(ROOT, 'rom', 'font.bin')));
function wideOk(p, page, y, l) {
  const have = new Map(); for (const [dy, x, pins] of p.dots) if (dy === page * 792 + y * 12) have.set(x >> 1, (have.get(x >> 1) || 0) | (pins & 255));
  const want = new Map(), col = (c, i) => { let v = 0; for (let r = 0; r < 8; r++) if (FONT[(c - 32) * 8 + r] & 0x80 >> i) v |= 1 << r; return v; };
  let x = 0; for (let i = 0; i < l.length; i++) { const w = l[i + 1] === '\x01' ? 2 : 1; for (let k = 0; k < 6 * w; k++) { const v = col(l.charCodeAt(i), Math.floor(k / w)); if (v) want.set(x + k, v); } x += 6 * w; if (w === 2) i++; }
  for (const [k, v] of have) if (!v) have.delete(k); return have.size === want.size && [...want].every(([k, v]) => have.get(k) === v);
}
// The paper, worked out here
function paper(text, [wide, left, lines, space, just, num]) {
  const t = plain(text), out = [[]]; let i = 0, st = 0, al = 0;
  const put = (s) => { let p = out[out.length - 1]; if (p.length === lines) { out.push([]); p = out[out.length - 1]; } p.push(s); if (space === 2 && p.length < lines) p.push(''); };
  while (i < t.length) {
    let col = 0, used = 0, br = -1, b = null, line = [], kind = 0, q = i; const snap = () => ({ st, n: line.length, used }); if (true) {
      for (;;) {
        if (q >= t.length) break; const c = t.charCodeAt(q); if (c === 13 || c === 12) { kind = c; q++; break; }
        if (c < 4) { st ^= [0, 1, 2, 4][c]; q++; continue; } if (c < 9) { al = c; q++; continue; }
        const w = c === 9 ? 8 - (col & 7) : st & 4 ? 2 : 1; if (col + w > wide) { kind = 1; if (c === 32) q++; else if (c !== 9 && br >= 0) { q = br; st = b.st; line.length = b.n; used = b.used; } break; }
        col += w; q++; if (c === 9) line.push('\t' + w); else line.push(String.fromCharCode(c) + w); if (c !== 32) used = col; if (c === 32 || c === 45 || c === 9) { br = q; b = snap(); }
      }
    }
    while (line.length && line[line.length - 1][0] === ' ') line.pop(); i = q; const over = wide - used, tab = line.some((x) => x[0] === '\t'); let lead = line.findIndex((x) => x[0] !== ' '); if (lead < 0) lead = line.length; const gaps = line.slice(lead).filter((x) => x[0] === ' ').length;
    let off = al === 6 ? over : al === 5 ? over >> 1 : 0, s = ''; let acc = 0, seen = false;
    const jj = just && !al && kind === 1 && !tab && gaps; for (const x of line) { const w = +x[1]; if (x[0] === '\t') s += ' '.repeat(w); else { s += x[0] + (w === 2 ? '' : ''); if (w === 2) s += '\x01'; } if (x[0] !== ' ') seen = true; else if (jj && seen) { acc += over; while (acc >= gaps) { acc -= gaps; s += ' '; } } }
    if (kind === 13 || used || kind === 1) put((' '.repeat(left + off) + s).trimEnd()); if (kind !== 1) { st = 0; al = 0; } if (kind === 12) out.push([]);
  }
  if (!out[out.length - 1].length) out.pop(); return out;
}
if (part('print')) {
  const p = printerOf(), m = start(TEXTS.GUIDE.text, TEXTS.GUIDE.page, p), done = () => { let n = 0; idle(m); while (p.working || !p.idle) { m.runFrame(); if (++n > 9000) throw new Error('prints for ever'); } return n; };
  key(m, F(5)); pic(m, 'see'); key(m, RIGHT); pic(m, 'see2'); key(m, 27);
  let page0 = 0; for (const [n, x] of [...Object.entries(TEXTS), ['two pages', { text: 'One{p}' + TEXTS.GUIDE.text.repeat(2), page: [50, 5, 40, 2, 1, 1] }], ['narrow', { text: '   In front. ' + TEXTS.GUIDE.text, page: [30, 0, 60, 1, 1, 0] }]]) {
    m.ram[S('V')] = 2; const mm = start(x.text, x.page, p); mm.runFrame(); const go = () => { key(mm, F(4)); push(mm, 'p'); let k = 0; do { mm.runFrame(); if (++k > 40000) throw new Error('prints for ever'); } while (!mm.cpu.halted || p.working || !p.idle); return k; };
    const page0b = page0, t = go(), all = read(p).slice(page0), want = paper(x.text, x.page); page0 = read(p).length;
    if (at('--picture') && n in TEXTS) paperPicture(p, page0 - 1, path.join(at('--picture'), 'cp-paper-' + n + '.png'));
    ok(all.filter((q) => q.some((l) => l.trim())).length === want.length, n + ': pages', [all.length, want.length]);
    want.forEach((w, i) => { const got = all[i] || []; w.forEach((l, y) => { const g = (got[y] || '').trimEnd(); const flat = (s) => s.replace(/\x01/g, '').replace(/\s+/g, ' ').trim(), wideline = /\x01/.test(l); ok(wideline ? wideOk(p, page0b + i, y, l) : g === l, `${n}, page ${i + 1}, line ${y + 1}`, [g, l]); }); if (x.page[5]) ok(got.some((l) => l.trim() === `- ${i + 1} -`), n + ': the number of the page', got.slice(-12)); });
    console.log(`${n}: ${want.length} page(s) in ${(t / 50).toFixed(0)} s`);
  }
  const no = start('Hello'); key(no, F(4)); key(no, 'p'); ok(/Is there a printer/.test(rows(no)[23]), 'no printer');
}

if (part('tape')) {
  const until = (m, c, max, what) => { let f = 0; while (!c()) { m.runFrame(); if (++f > max) throw new Error(what + '\n' + rows(m).join('\n')); } }, clear = (m) => { for (let i = 0; i < 8; i++) key(m, 8); };
  const tape = new Tape(); tape.loadATB(fs.readFileSync(path.join(ROOT, 'tapes', 'copper.atb'))); const m = new Aurora(rom, { tape }), up = () => rows(m)[0].startsWith(' COPPERPLATE ') && rows(m)[23].trim(); frames(m, 200);
  tape.play(); type(m, 'LOAD ""\n'); frames(m, 20); until(m, () => !tape.motor, 3000, 'the loader'); frames(m, 5); type(m, 'RUN\n'); until(m, up, 9000, 'Copperplate loads'); frames(m, 20);
  for (const n of Object.keys(TEXTS)) { tape.rewind(); tape.play(); key(m, F(4)); word(m, 'l'); clear(m); word(m, n); push(m, 13); frames(m, 60); until(m, up, 9000, n); frames(m, 30); idle(m); pic(m, n); ok(rows(m)[23].startsWith('Here it is') && textOf(m)[0] === plain(TEXTS[n].text) && !rows(m)[0].includes('*'), n + ' from tape', rows(m)[23]); }
  for (let i = 0; i < 6; i++) key(m, DOWN); word(m, 'More'); const [t, c] = textOf(m); tape.eject(); tape.record(); key(m, F(4)); word(m, 'n'); clear(m); word(m, 'MINE\n'); push(m, 'S'); until(m, () => /any key/i.test(rows(m).join('')), 900, 'SAVE asks'); type(m, ' '); frames(m, 100); until(m, up, 9000, 'saved'); frames(m, 30);
  ok(rows(m)[23].startsWith('The text is saved') && !rows(m)[0].includes('*') && textOf(m)[0] === t && textOf(m)[1] === c, 'saved, and nothing moved', rows(m)[23]);
  key(m, F(4)); word(m, 'x'); ok(textOf(m)[0] === '', 'a new text'); tape.stop(); tape.rewind(); tape.play(); key(m, F(4)); word(m, 'l'); word(m, 'MINE'); push(m, 13); frames(m, 60); until(m, up, 9000, 'MINE'); frames(m, 30); ok(textOf(m)[0] === t && textOf(m)[1] === c, 'and back, with the cursor in its place', [textOf(m)[1], c]);
  key(m, F(4)); push(m, 'q'); frames(m, 60); ok(rows(m).join('').includes('Ready'), 'Q: BASIC', rows(m)); type(m, 'PRINT 6*7\n'); frames(m, 20); ok(rows(m).join('').includes('42'), 'BASIC still works');
}
if (slowest[0] > 1) console.log('the slowest key:', slowest);
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
