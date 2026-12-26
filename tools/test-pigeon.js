// Tests for Pigeonhole: the order of the cards, a robot that writes, changes,
// finds, sorts and throws away cards next to a simple box in JavaScript, the
// paper read back from the dots, letters for everybody, and saving and loading.
// Usage: node tools/test-pigeon.js [--part order|use|print|letters|robot1..3|tape] [--picture folder]
'use strict';
const fs = require('fs'), path = require('path');
const Aurora = require('../emu/js/aurora.js'), Tape = require('../emu/js/tape.js'), Z80 = require('../emu/js/z80.js'), { printerOf, read, picture: paperPicture } = require('./printer.js');
const { build, box, BOXES } = require('./pigeon.js'), copper = require('./copper.js'), { picture } = require('./program.js');
const ROOT = path.join(__dirname, '..'), rom = new Uint8Array(fs.readFileSync(path.join(ROOT, 'rom', 'aurora.rom')));
const { program, symbols } = build(), S = (n) => { if (!symbols.has(n)) throw new Error('no symbol ' + n); return symbols.get(n); };
let pass = 0, fail = 0; const ok = (c, name, got) => { if (c) pass++; else if (++fail < 12) console.log('FAIL ' + name + (got !== undefined ? ': ' + JSON.stringify(got) : '')); return c; };
const at = (k) => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; }, part = (n) => !at('--part') || at('--part') === n;
const pic = (m, n) => { if (at('--picture')) { m.runFrame(); picture(m, path.join(at('--picture'), 'ph-' + n + '.png')); } };

const frames = (m, n) => { while (n--) m.runFrame(); }, push = (m, k) => { m.ram[0x4003 + m.ram[0x4013]] = typeof k === 'number' ? k : k.charCodeAt(0); m.ram[0x4013] = (m.ram[0x4013] + 1) & 15; };
const type = (m, s) => { for (const c of s) { push(m, c === '\n' ? 13 : c); frames(m, 4); } };
const cells = (m, y) => { const a = []; for (let x = 0; x < 40; x++) a.push([m.iris.vram[0x3800 + (y * 40 + x) * 2], m.iris.vram[0x3801 + (y * 40 + x) * 2]]); return a; };
const rows = (m) => Array.from({ length: 24 }, (_, y) => String.fromCharCode(...cells(m, y).map((c) => c[0])));
const idle = (m) => { let n = 0; do { m.runFrame(); if (++n > 6000) throw new Error('never ready, pc ' + m.cpu.pc.toString(16) + '\n' + rows(m).join('\n')); } while (!(m.cpu.halted && m.ram[0x4013] === m.ram[0x4014])); return n; };
const UP = 0x1e, DOWN = 0x1f, LEFT = 0x1c, RIGHT = 0x1d, F = (n) => 0x80 + n, CTRL = (c) => c.charCodeAt(0) & 31;
let slowest = [0, '']; let stack = 0xffff;
const key = (m, k, mods = []) => { for (const x of mods) m.keyboard.press(x); if (mods.length) frames(m, 2); push(m, k); const n = idle(m); if (n > slowest[0]) slowest = [n, k]; for (const x of mods) m.keyboard.release(x); if (mods.length) frames(m, 2); return n; };
const word = (m, s) => { for (const c of s) key(m, c === '\n' ? 13 : c); };
const W = (m, a) => m.ram[a] | m.ram[a + 1] << 8, clear = (m) => key(m, 21);
function start(b, printer) {
  const m = new Aurora(rom, { printer }); frames(m, 200); type(m, 'HIMEM &5000\nMODE 0\n'); frames(m, 30); m.ram.set(program, 0x5000); if (!b) type(m, 'CALL &5000\n');
  else { m.ram.fill(0, S('V'), S('VEND')); m.ram.set(Buffer.from('1,2,3'), S('DIGS')); m.ram.set(Buffer.from('TEST'), S('name')); m.ram[S('V')] = 2; m.ram[S('V') + 1] = 1; m.ram.set(box(b), S('HEAD')); type(m, 'CALL &5003\n'); }
  frames(m, 60); idle(m); return m;
}
// the cards in the order of the memory, checked on the way
function cardsOf(m) { const out = []; let p = S('CARDS'); while (m.ram[p]) { const c = []; let q = p + 1; for (let i = 0; i < 8; i++) { let s = ''; while (m.ram[q]) s += String.fromCharCode(m.ram[q++]); q++; c.push(s); } if (q !== p + m.ram[p]) throw new Error('a card with a wrong length'); out.push([p, c]); p = q; } if (p !== W(m, S('cend'))) throw new Error('cend is wrong'); return out; }
// the order, a second time: pieces of digits as numbers, but behind a point letter by letter
function before(a, b) {
  const cut = (s) => { const o = []; let i = 0, pt = false; while (i < s.length) { if (/\d/.test(s[i]) && !pt) { const d = /^\d+/.exec(s.slice(i))[0]; o.push(['n', d.replace(/^0+/, '')]); i += d.length; } else { const c = s[i++].toLowerCase(); o.push(['c', c]); pt = c === '.' || (pt && /\d/.test(c)); } } return o; };
  const x = cut(a), y = cut(b);
  for (let i = 0; ; i++) {
    const p = x[i], q = y[i]; if (!p && !q) return 0; if (!p) return -1; if (!q) return 1;
    if (p[0] === 'n' && q[0] === 'n') { if (p[1].length !== q[1].length) return p[1].length - q[1].length; if (p[1] !== q[1]) return p[1] < q[1] ? -1 : 1; continue; }
    const ch = (z, s) => z[0] === 'c' ? z[1] : '0'; const u = p[0] === 'c' ? p[1] : 'digit', v = q[0] === 'c' ? q[1] : 'digit'; const code = (w) => (w === 'digit' ? 0x35 : w.charCodeAt(0)); const d = code(u) - code(v); if (d) return d;
  }
}

if (part('order')) {
  const mem = new Uint8Array(65536); mem.set(program, 0x5000); const cpu = new Z80({ read: (a) => mem[a], write: (a, v) => { mem[a] = v; }, input: () => 0xff, output: () => {}, intVector: () => 0xff });
  const call = (n, set = {}) => { Object.assign(cpu, set); cpu.sp = 0x6ffe; mem[0x6ffe] = 0; mem[0x6fff] = 0x46; cpu.pc = S(n); let T = 0; while (cpu.pc !== 0x4600) { T += cpu.step(); if (T > 3e9) throw new Error(n + ' hangs'); } return T; };
  const cmp = (a, b) => { mem.fill(0, 0xc000, 0xc100); mem.set(Buffer.from(a), 0xc000); mem.set(Buffer.from(b), 0xc080); call('compare', { h: 0xc0, l: 0, d: 0xc0, e: 0x80 }); return cpu.f & 1 ? -1 : cpu.f & 0x40 ? 0 : 1; };
  for (const [a, b, w] of [['9', '10', -1], ['Flat 10', 'flat 9', 1], ['007', '7', 0], ['4.5', '4.45', 1], ['4.50', '10.00', -1], ['', 'a', -1], ['Hyde', 'hyde', 0], ['a', 'ab', -1], ['12b', '12a', 1], ['1985-05-14', '1985-11-02', -1], ['0', '', 1], ['x1y2', 'x1y10', -1], ['3.10', '3.9', -1], ['0', '1.50', -1]]) ok(cmp(a, b) === w, `${a} and ${b}`, cmp(a, b));
  let seed = 5; const rnd = (n) => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return (seed >> 8) % n; };
  for (let i = 0; i < 4000; i++) { const w = () => Array.from({ length: rnd(7) }, () => 'aB 19.05'[rnd(8)]).join(''); const a = w(), b = w(); const mix = /\d/; let e = Math.sign(before(a, b)); const g = cmp(a, b); if (g !== e) { // a digit next to a letter: the simple way
      const x = [...a.toLowerCase()], y = [...b.toLowerCase()]; ok(cmp(b, a) === -g, `${a} | ${b} both ways`, [g, e]); if (!/[.]/.test(a + b)) ok(false, `${a} | ${b}`, [g, e]); } else ok(true); }
  const many = Array.from({ length: 800 }, (_, i) => ['Name ' + rnd(5000), 'x' + rnd(9)]); mem.fill(0, S('V'), S('VEND')); mem.set(box({ fields: ['A', 'B'], cards: many }), S('HEAD')); const T = call('openbox'); ok(!(cpu.f & 1), '800 cards'); const order = Array.from({ length: 800 }, (_, i) => { const p = mem[S('VIEW') + 2 * i] | mem[S('VIEW') + 2 * i + 1] << 8; let s = ''; for (let q = p + 1; mem[q]; q++) s += String.fromCharCode(mem[q]); return s; });
  ok(order.every((x, i) => !i || +order[i - 1].slice(5) <= +x.slice(5)) && new Set(order).size === new Set(many.map((c) => c[0])).size, 'sorted'); console.log(`800 cards sorted in ${(T / 3.5e6).toFixed(1)} s`);
}

const pad = (s, n) => s.slice(0, n).padEnd(n);
function model(x) { return { fields: [...x.fields], sort: x.sort || 0, cards: x.cards.map((c, i) => ({ c: Array.from({ length: 8 }, (_, k) => c[k] || ''), age: i })), age: 1000, find: '', at: 0, shift: 0 }; }
function view(b) {
  let f = -1, t = b.find; b.fields.forEach((n, i) => { if (f < 0 && t.toLowerCase().startsWith(n.toLowerCase() + '=')) { f = i; t = b.find.slice(n.length + 1); } }); t = t.toLowerCase();
  return b.cards.filter((x) => (f < 0 ? x.c : [x.c[f]]).some((s) => s.toLowerCase().includes(t))).sort((p, q) => before(p.c[b.sort], q.c[b.sort]) || p.age - q.age);
}
const line = (c, sh, n) => ' ' + pad(c[0], 14) + ' ' + (sh + 1 < n ? pad(c[sh + 1], 11) : pad('', 11)) + ' ' + (sh + 2 < n ? pad(c[sh + 2], 11) : pad('', 11)) + ' ';
function check(m, b, what) {
  const v = view(b), r = rows(m), top = W(m, S('vt')), n = b.fields.length;
  if (!ok(W(m, S('vn')) === v.length && W(m, S('total')) === b.cards.length && W(m, S('vc')) === (v.length ? b.at : 0), what + ': the numbers', [W(m, S('vn')), v.length, W(m, S('total')), b.cards.length, W(m, S('vc')), b.at])) return;
  ok(!v.length || (b.at >= top && b.at < top + 20), what + ': in sight', [top, b.at]); ok(r[2] === line([...b.fields, ...Array(8).fill('')], b.shift, n), what + ': the names', r[2]);
  for (let y = 0; y < 20; y++) { const want = v[top + y] ? line(v[top + y].c, b.shift, n) : ' '.repeat(40), a = cells(m, y + 3)[1][1]; if (!ok(r[y + 3] === want && a === (v[top + y] ? (top + y === b.at ? 0x60 : 0x20) : 0x17), `${what}: line ${y}`, [r[y + 3], want, a])) return; }
  const c = cardsOf(m); ok(c.length === b.cards.length && b.cards.every((x) => c.some(([, d]) => d.every((s, i) => s === x.c[i]))), what + ': the box');
}
for (const n of [1, 2, 3]) if (part('robot' + n)) {
  let seed = n * 131; const rnd = (k) => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return (seed >> 8) % k; };
  const src = n === 1 ? BOXES.boxes.CLUB : n === 2 ? { fields: ['One', 'Two'], cards: [] } : { fields: ['Name', 'Town', 'Age', 'D', 'E', 'F', 'G', 'H'], sort: 2, cards: Array.from({ length: 150 }, (_, i) => ['Person ' + (i * 37 % 150), ['Hyde', 'Ancoats', 'Droylsden'][i % 3], String(i * 7 % 90), 'd', '', 'f' + i, '', 'h']) };
  const m = start(src), b = model(src), words = ['Hyde', 'fish', '10', '9', 'x', '4.50', 'Ancoats', 'a long line to fill it up', '`3', '']; check(m, b, 'begin');
  for (let i = 0; i < 170 && fail < 3; i++) {
    const k = rnd(14), v = view(b); let what;
    const store = (x, isNew) => { const w = view(b); b.at = Math.max(0, w.indexOf(x)); if (w.indexOf(x) < 0) b.at = null; };
    if (k < 3) { // new cards
      what = 'new'; key(m, F(2)); b.find = ''; const c = Array(8).fill(''); for (let f = 0; f < b.fields.length; f++) { c[f] = words[rnd(10)]; word(m, c[f]); if (f < b.fields.length - 1) key(m, 13); } key(m, 27);
      const old = v[b.at]; if (c.some((s) => s)) { const x = { c, age: b.age++ }; b.cards.push(x); store(x); } else b.at = Math.max(0, Math.min(b.at, b.cards.length - 1));
      if (!c.some((s) => s)) b.at = W(m, S('vc'));
    } else if (k < 6 && v.length) { // change one
      const f = rnd(b.fields.length), t = words[rnd(10)], x = v[b.at], was = b.at; what = `change ${f} into ${t}`; key(m, 13); for (let j = 0; j < f; j++) key(m, DOWN); clear(m); word(m, t); key(m, 27);
      x.c[f] = t; x.age = b.age++; store(x); if (b.at === null) b.at = Math.max(0, Math.min(was, view(b).length - 1));
    } else if (k === 6 && v.length) { what = 'throw away'; key(m, 8); key(m, rnd(4) ? 'y' : 'n'); if (W(m, S('total')) !== b.cards.length) { b.cards.splice(b.cards.indexOf(v[b.at]), 1); b.at = Math.max(0, Math.min(b.at, v.length - 2)); } }
    else if (k < 9) { const d = rnd(2), c = rnd(3) === 0, t = 1 + rnd(4); what = 'walk'; for (let j = t; j--;) { key(m, d ? DOWN : UP, c ? ['ControlLeft'] : []); b.at = Math.max(0, Math.min(v.length - 1, b.at + (d ? 1 : -1) * (c ? 19 : 1))); } }
    else if (k === 9) { const d = rnd(2); what = 'sideways'; key(m, d ? RIGHT : LEFT); b.shift = d ? (b.shift + 2 < b.fields.length ? b.shift + 1 : b.shift) : Math.max(0, b.shift - 1); }
    else if (k === 10) { const t = ['hyde', 'fish', 'x', b.fields[1] + '=an', 'nobody at all', '1'][rnd(6)]; what = 'find ' + t; key(m, F(3)); clear(m); word(m, t + '\n'); b.find = t; b.at = 0; }
    else if (k === 11) { what = 'all'; const x = v[b.at]; key(m, 27); if (b.find) { b.find = ''; b.at = x ? view(b).indexOf(x) : 0; } }
    else if (k === 12) { const f = rnd(b.fields.length), x = v[b.at]; what = 'sort by ' + f; key(m, F(5)); key(m, 's'); key(m, String(f + 1)); key(m, 27); b.sort = f; b.at = x ? view(b).indexOf(x) : 0; }
    else { const c = 'hx1'[rnd(3)]; what = 'to ' + c; key(m, c); if (v.length) { let a = v.findIndex((x) => (x.c[b.sort][0] || '\0').toLowerCase() >= c); b.at = a < 0 ? v.length - 1 : a; } }
    if (process.env.TRACE) console.log(i, what); if (!view(b).length) b.at = 0; check(m, b, `robot ${n}, step ${i}, ${what}`);
  }
  pic(m, 'robot' + n);
}

if (part('use')) {
  let m = start(); const say = () => rows(m)[23].trim(); pic(m, 'empty'); ok(/An empty box/.test(say()), 'welcome');
  key(m, F(2)); word(m, 'Tom\nPollard Street\nAncoats\n'); pic(m, 'card'); key(m, UP); key(m, LEFT); key(m, LEFT); key(m, 8); word(m, 'X'); word(m, '"'); key(m, 13); word(m, '061\nnote\n'); word(m, 'Ray\n'); key(m, 27); pic(m, 'two'); let c = cardsOf(m); ok(c.length === 2 && c[0][1][2] === 'AncoX"ts' && c[0][1][4] === 'note' && c[1][1][0] === 'Ray', 'two cards, typed on', c);
  key(m, F(5)); pic(m, 'box'); word(m, '6'); word(m, 'Birthday\n'); word(m, '1'); clear(m); word(m, 'Who\n'); word(m, '2'); clear(m); key(m, 13); ok(/Only the last/.test(say()), 'not one in the middle', say()); key(m, 13); word(m, '6'); clear(m); key(m, 13); key(m, 27); ok(m.ram[S('nf')] === 5 && rows(m)[2].startsWith(' Who '), 'the lines', rows(m)[2]);
  key(m, F(1)); pic(m, 'help'); key(m, 27); key(m, F(4)); pic(m, 'files'); word(m, 'x'); word(m, 'n'); word(m, 'x'); word(m, 'y'); ok(W(m, S('total')) === 0, 'a new box');
  m = start(BOXES.boxes.CLUB); pic(m, 'club'); key(m, F(3)); word(m, 'town=hyde\n'); pic(m, 'hyde'); ok(W(m, S('vn')) === 4, 'four in Hyde'); key(m, 13); const a = rows(m)[7]; key(m, DOWN, ['ControlLeft']); pic(m, 'open'); ok(rows(m)[2].includes('2 of 4') && rows(m)[7] !== a, 'the next card', rows(m)[2]); key(m, 27);
  // full: 800 cards, and no memory
  m = start({ fields: ['N'], cards: Array.from({ length: 800 }, (_, i) => ['c' + i]) }); key(m, F(2)); ok(/800 cards/.test(say()), '800 is all', say()); console.log('one card changed among 800:', (key(m, 13), word(m, 'z'), key(m, 27)), 'frames'); ok(cardsOf(m).length === 800, 'still 800');
  m = start({ fields: ['N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U'], cards: Array.from({ length: 143 }, () => Array(8).fill('w'.repeat(27))) }); while (W(m, S('cend')) < 0xff00 - 240) { key(m, F(2)); for (let i = 0; i < 8; i++) { word(m, 'v'.repeat(27)); if (i < 7) key(m, 13); } key(m, 27); } key(m, F(2)); ok(/memory is full/.test(say()), 'full', say()); ok(cardsOf(m).length > 142, 'and all there');
}

const wait = (m, p) => { let k = 0; do { m.runFrame(); if (++k > 60000) throw new Error('prints for ever'); } while (!m.cpu.halted || p.working || !p.idle); return k; };
if (part('print')) {
  for (const n of ['CLUB', 'TAPES']) {
    const x = BOXES.boxes[n], p = printerOf(), m = start(x, p), b = model(x), v = view(b); key(m, F(4)); push(m, 'p'); wait(m, p); if (at('--picture')) paperPicture(p, 0, path.join(at('--picture'), 'ph-paper-' + n + '.png'));
    const w = x.fields.map((f, i) => Math.max(f.length, ...v.map((c) => c.c[i].length))), total = w.reduce((a, q) => a + q + 2, -2), pg = read(p)[0], row = (c) => c.slice(0, w.length).map((s, i) => (i < w.length - 1 ? s.padEnd(w[i] + 2) : s)).join('').trimEnd(); console.log(n, total, 'letters wide'); ok(total <= 80, n + ' fits'); ok(pg[2] === row(x.fields) && v.every((c, i) => pg[3 + i] === row(c.c)), n + ' as a list', pg.slice(0, 6));
  }
  const x = BOXES.boxes.REPAIRS, p = printerOf(), m = start({ ...x, fields: [...x.fields, 'More'], cards: Array.from({ length: 70 }, (_, i) => [String(i), 'n'.repeat(20), 't'.repeat(20), 'f'.repeat(20), 'c'.repeat(10), 'd', 'm'.repeat(27)]) }, p); key(m, F(4)); push(m, 'p'); wait(m, p); ok(new Set(p.dots.map((d) => Math.floor(d[0] / 792))).size === 2, 'a wide list on two pages');
  const q = printerOf(), k = start(BOXES.boxes.CLUB, q); key(k, F(4)); key(k, 'a'); clear(k); word(k, '12,3,4\n'); wait(k, q); if (at('--picture')) paperPicture(q, 0, path.join(at('--picture'), 'ph-paper-labels.png'));
  const v = view(model(BOXES.boxes.CLUB)), pg = read(q)[0]; ok(v.every((c, i) => { const l = [c.c[0] + ' ' + c.c[1], c.c[2], c.c[3]].filter((s) => s); return [0, 1, 2, 3, 4, 5].every((y) => (pg[(i >> 1) * 6 + y].padEnd(80).slice(i & 1 ? 40 : 0, i & 1 ? 80 : 40)).trimEnd() === (l[y] || '')); }), 'labels', pg.slice(0, 14));
  const no = start(BOXES.boxes.CLUB); key(no, F(4)); key(no, 'p'); ok(/Is there a printer/.test(rows(no)[23]), 'no printer');
}

const { INVITE } = BOXES;
function letters(x, b, find) { // what must come out
  const v = view({ ...model(b), find }); const t = copper.plain(x.text);
  return v.map((c) => { const get = (_, n) => { const i = b.fields.findIndex((f) => f.toLowerCase() === n.toLowerCase()); return i < 0 ? _ : c.c[i]; }; return t.replace(/(?<=^|\r)<(\w+)>\r/g, (a, n) => { const i = b.fields.findIndex((f) => f.toLowerCase() === n.toLowerCase()); return i >= 0 && !c.c[i] ? '' : a; }).replace(/<(\w+)>/g, get); }).join('\f');
}
if (part('letters')) {
  const go = (x, b, find) => {
    const m = start(b); if (find) { key(m, F(3)); word(m, find + '\n'); } key(m, F(4)); key(m, 'w'); if (/Not saved/.test(rows(m)[23])) key(m, 'y'); word(m, 'INVITE'); push(m, 13); frames(m, 60); ok(m.ram[S('req')] === 3 && String.fromCharCode(...m.ram.slice(S('lname'), S('lname') + 6)) === 'INVITE', 'it asks BASIC for the letter');
    m.ram.set(copper.file(x.text, x.page), W(m, S('fadr'))); m.ram[S('done')] = 1; type(m, 'CALL &5003\n'); frames(m, 60); idle(m); return m;
  };
  for (const find of ['', 'Town=Ancoats']) { const m = go(INVITE, BOXES.boxes.CLUB, find); pic(m, 'letters'); ok(/Save them as: LETTERS/.test(rows(m)[23]), 'a name', rows(m)[23]); push(m, 13); frames(m, 60); const a = W(m, S('fadr')), l = W(m, S('flen')), s = String.fromCharCode(...m.ram.slice(a, a + l)); ok(m.ram[S('req')] === 4 && s.startsWith('COPP\x01<\n6') && s.slice(16) === letters(INVITE, BOXES.boxes.CLUB, find) + '\0', `letters ${find}`, (() => { const x = s.slice(16), y = letters(INVITE, BOXES.boxes.CLUB, find) + '\0'; let i = 0; while (i < x.length && x[i] === y[i]) i++; return [x.length, y.length, x.slice(i - 60, i + 30), y.slice(i - 60, i + 30)]; })()); }
  const odd = go({ text: '<first>, <Nothing> 3 < 4 <Town', page: INVITE.page }, BOXES.boxes.CLUB, 'Pickles'); push(odd, 13); frames(odd, 60); ok(String.fromCharCode(...odd.ram.slice(W(odd, S('fadr')) + 16, W(odd, S('fadr')) + W(odd, S('flen')) - 1)) === 'Arthur, <Nothing> 3 < 4 <Town', 'what it does not know stays');
  const big = go({ text: 'word '.repeat(1200), page: INVITE.page }, BOXES.boxes.CLUB, ''); ok(/Too much/.test(rows(big)[23]) && cardsOf(big).length === 14, 'too many letters', rows(big)[23]);
}

if (part('tape')) {
  const until = (m, c, max, what) => { let f = 0; while (!c()) { m.runFrame(); if (++f > max) throw new Error(what + '\n' + rows(m).join('\n')); } };
  const tape = new Tape(); tape.loadATB(fs.readFileSync(path.join(ROOT, 'tapes', 'pigeon.atb'))); const m = new Aurora(rom, { tape }), up = () => rows(m)[0].startsWith(' PIGEONHOLE ') && rows(m)[23].trim(); frames(m, 200);
  const save = () => { until(m, () => /any key/i.test(rows(m).join('')), 900, 'SAVE asks'); type(m, ' '); frames(m, 100); until(m, up, 9000, 'saved'); frames(m, 30); };
  tape.play(); type(m, 'LOAD ""\n'); frames(m, 20); until(m, () => !tape.motor, 3000, 'the loader'); frames(m, 5); type(m, 'RUN\n'); until(m, up, 9000, 'Pigeonhole loads'); frames(m, 20);
  for (const n of ['REPAIRS', 'TAPES', 'CLUB']) { tape.rewind(); tape.play(); key(m, F(4)); word(m, 'l'); clear(m); word(m, n); push(m, 13); frames(m, 60); until(m, up, 9000, n); frames(m, 30); idle(m); pic(m, n); ok(rows(m)[23].startsWith('Here it is'), n + ' says so', rows(m)[23]); check(m, model(BOXES.boxes[n]), n + ' from tape'); }
  tape.rewind(); tape.play(); key(m, F(3)); word(m, 'Town=Hyde\n'); key(m, F(4)); word(m, 'w'); word(m, 'INVITE'); push(m, 13); frames(m, 60); until(m, () => /Save them as/.test(rows(m)[23]), 9000, 'INVITE'); tape.eject(); tape.record(); push(m, 13); frames(m, 10); save(); ok(/Copperplate can print/.test(rows(m)[23]) && W(m, S('vn')) === 4, 'the letters are on tape', rows(m)[23]);
  key(m, 27); key(m, 13); word(m, '!'); key(m, 27); const want = JSON.stringify(cardsOf(m)); key(m, F(4)); word(m, 'n'); clear(m); word(m, 'MINE\n'); push(m, 'S'); save(); ok(/The box is saved/.test(rows(m)[23]) && !rows(m)[0].includes('*'), 'saved', rows(m)[23]);
  key(m, F(4)); word(m, 'x'); ok(cardsOf(m).length === 0, 'a new box'); tape.stop(); tape.rewind(); tape.play(); key(m, F(4)); word(m, 'l'); word(m, 'MINE'); push(m, 13); frames(m, 60); until(m, up, 9000, 'MINE'); frames(m, 30); ok(JSON.stringify(cardsOf(m)) === want, 'and back');
  key(m, F(4)); push(m, 'q'); frames(m, 60); ok(rows(m).join('').includes('Ready'), 'Q: BASIC', rows(m)); type(m, 'PRINT 6*7\n'); frames(m, 20); ok(rows(m).join('').includes('42'), 'BASIC still works');
}
if (slowest[0] > 1) console.log('the slowest key:', slowest);
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
