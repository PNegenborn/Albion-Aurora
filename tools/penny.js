// Penny: a very small language that becomes Z80 assembly. Made for the rules of
// Nine Tables, where nine games had to be readable enough to be checked.
// Everything is a 16-bit whole number. Words (var, func, const, extern, byte
// and word lists, if, else, while, for, return) and expressions look like C.
// Texts become capitals: the letters of the game have no others.
// Variables have a fixed place, so a function cannot call itself.
'use strict';
function compile(src, { vars = 0xf200, consts = {} } = {}) {
  const T = []; const re = /(\s+|\/\/.*)|("[^"]*")|('.')|(0x[0-9a-fA-F]+|\d+)|([A-Za-z_]\w*)|(==|!=|<=|>=|<<|>>|&&|\|\||\+\+|--|\+=|-=|[-+*\/%&|^~!<>=(){}\[\],;?:])/gy; let line = 1, m;
  while (re.lastIndex < src.length) { const p = re.lastIndex; m = re.exec(src); if (!m) throw new Error(`line ${line}: what is ${src.slice(p, p + 12)}`); if (m[2] !== undefined) T.push({ s: m[2].slice(1, -1).toUpperCase(), line }); else if (m[3]) T.push({ n: m[3].charCodeAt(1), line }); else if (m[4]) T.push({ n: +m[4], line }); else if (m[5]) T.push({ id: m[5], line }); else if (m[6]) T.push({ op: m[6], line }); line += (m[0].match(/\n/g) || []).length; }
  T.push({ end: true, line }); let i = 0; const err = (t) => { throw new Error(`line ${T[i].line}: ${t}`); };
  const is = (o) => T[i].op === o || T[i].id === o, eat = (o) => (is(o) ? (i++, true) : false), need = (o) => { if (!eat(o)) err(`${o} expected`); }, name = () => T[i].id ? T[i++].id : err('a name expected');
  const G = new Map(), F = new Map(), S = new Map(); let L = new Map(), fn = '', labels = 0, at = vars; const out = [], data = [], equ = []; const e = (s) => out.push('        ' + s), lab = () => 'L' + ++labels, put = (l) => out.push(l + ':');
  for (const [k, v] of Object.entries(consts)) G.set(k, { k: 'const', v });
  const find = (n) => L.get(n) || G.get(n) || err('unknown name ' + n), room = (l, n) => { equ.push(`${l} equ ${at}`); at += n; };
  // ---- expressions become trees ----
  const P = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '<=', '>', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%']];
  const prim = () => {
    const t = T[i++]; if (t.n !== undefined) return { c: t.n }; if (t.s !== undefined) { if (!S.has(t.s)) S.set(t.s, 's' + S.size); return { a: S.get(t.s) }; }
    if (t.op === '(') { const x = expr(); need(')'); return x; } if (t.op === '-') { const x = prim(); return x.c !== undefined ? { c: -x.c } : { b: '-', l: { c: 0 }, r: x }; } if (t.op === '!') return { not: prim() };
    if (t.id) { if (eat('(')) { const args = []; if (!eat(')')) do args.push(expr()); while (!eat(')') && (need(','), true)); return { call: t.id, args, line: t.line }; }
      i--; const n = name(), v = find(n); if (eat('[')) { const x = expr(); need(']'); if (v.k !== 'list') err(n + ' is no list'); return { list: v, x }; } return v.k === 'const' ? { c: v.v } : v.k === 'list' ? { a: v.l } : { v: v.l }; }
    i--; err('something is missing here');
  };
  const expr = (d = 0) => { if (d === P.length) return prim(); let l = expr(d + 1); while (P[d].includes(T[i].op)) { const b = T[i++].op, r = expr(d + 1); const a = l.c, z = r.c; l = a !== undefined && z !== undefined && '+-*|&'.includes(b) ? { c: { '+': a + z, '-': a - z, '*': a * z, '|': a | z, '&': a & z }[b] } : { b, l, r }; } return l; };
  // ---- and trees become code: the answer is in HL ----
  const easy = (x) => x.c !== undefined || x.a || x.v, load = (x, r) => e(x.c !== undefined ? `ld ${r},${x.c & 0xffff}` : x.a ? `ld ${r},${x.a}` : `ld ${r},(${x.v})`);
  const two = (l, r) => { if (easy(r)) { val(l); load(r, 'de'); } else { val(l); e('push hl'); val(r); e('ex de,hl'); e('pop hl'); } };
  const where = (x) => { val(x.x); if (x.list.w) e('add hl,hl'); e(`ld de,${x.list.l}`); e('add hl,de'); };
  const CMP = ['==', '!=', '<', '<=', '>', '>='];
  const val = (x) => {
    if (easy(x)) return load(x, 'hl'); if (x.list) { where(x); if (x.list.w) { e('ld e,(hl)'); e('inc hl'); e('ld d,(hl)'); e('ex de,hl'); } else { e('ld l,(hl)'); e('ld h,0'); } return; }
    if (x.call) { const f = x.call === 'peek' || x.call === 'poke' ? null : F.get(x.call) || (() => { throw new Error(`line ${x.line}: unknown ${x.call}`); })(); if (!f) { val(x.args[0]); if (x.call === 'peek') { e('ld l,(hl)'); e('ld h,0'); } else { e('push hl'); val(x.args[1]); e('ld a,l'); e('pop hl'); e('ld (hl),a'); } return; }
      if (f.args.length !== x.args.length) throw new Error(`line ${x.line}: ${x.call} wants ${f.args.length}`); if (x.args.length && x.args.every((a) => a.c !== undefined || a.a)) { f.thunk = true; e('call c_' + x.call); e('dw ' + x.args.map((a) => a.a || a.c & 0xffff).join(',')); return; } const plain = x.args.every((a, n) => n === x.args.length - 1 || !hasCall(x.args.slice(n + 1), x.call)); if (plain) x.args.forEach((a, n) => { val(a); e(`ld (${f.args[n]}),hl`); }); else { x.args.forEach((a) => { val(a); e('push hl'); }); [...f.args].reverse().forEach((a) => { e('pop hl'); e(`ld (${a}),hl`); }); } e('call f_' + x.call); return; }
    if (x.not || CMP.includes(x.b) || x.b === '&&' || x.b === '||') { const no = lab(), end = lab(); test(x, no); e('ld hl,1'); e('jr ' + end); put(no); e('ld hl,0'); put(end); return; }
    if ((x.b === '+' || x.b === '-') && x.r.c >= 0 && x.r.c < 4) { val(x.l); for (let n = 0; n < x.r.c; n++) e(x.b === '+' ? 'inc hl' : 'dec hl'); return; }
    if (x.b === '*' && [2, 4, 8].includes(x.r.c)) { val(x.l); for (let n = x.r.c; n > 1; n >>= 1) e('add hl,hl'); return; } two(x.l, x.r);
    if (x.b === '+') e('add hl,de'); else if (x.b === '-') { e('or a'); e('sbc hl,de'); } else if ('&|^'.includes(x.b)) { const o = { '&': 'and', '|': 'or', '^': 'xor' }[x.b]; e('ld a,l'); e(o + ' e'); e('ld l,a'); e('ld a,h'); e(o + ' d'); e('ld h,a'); } else e('call ' + { '*': 'r_mul', '/': 'r_div', '%': 'r_mod', '<<': 'r_shl', '>>': 'r_shr' }[x.b]);
  };
  // may working out these arguments change the parameters of f? (any call of a Penny function may)
  const hasCall = (xs, f) => xs.some((x) => x && (x.call ? (x.call === f || !(F.get(x.call) || {}).ext && x.call !== 'peek' || hasCall(x.args, f)) : hasCall([x.l, x.r, x.x, x.not], f)));
  const test = (x, no) => {
    if (x.not) { const yes = lab(); test(x.not, yes); e('jp ' + no); put(yes); return; } if (x.b === '&&') { test(x.l, no); test(x.r, no); return; } if (x.b === '||') { const r = lab(), yes = lab(); test(x.l, r); e('jp ' + yes); put(r); test(x.r, no); put(yes); return; }
    if (CMP.includes(x.b)) { if ((x.b === '==' || x.b === '!=') && x.r.c === 0) { val(x.l); e('ld a,h'); e('or l'); e(`jp ${x.b === '==' ? 'nz' : 'z'},${no}`); return; } if (x.b === '>' || x.b === '<=') { two(x.l, x.r); e('ex de,hl'); } else two(x.l, x.r); if (x.b === '==' || x.b === '!=') { e('or a'); e('sbc hl,de'); e(`jp ${x.b === '==' ? 'nz' : 'z'},${no}`); } else { e('call r_less'); e(`jp ${x.b === '<' || x.b === '>' ? 'nc' : 'c'},${no}`); } return; }
    if (x.c !== undefined) { if (!x.c) e('jp ' + no); return; } val(x); e('ld a,h'); e('or l'); e(`jp z,${no}`);
  };
  const simple = () => {
    if (T[i].id && T[i + 1].op === '(') { val(prim()); return; } const n = name(), v = find(n); let x = null; if (eat('[')) { x = { list: v, x: expr() }; need(']'); }
    const o = T[i++].op, r = o === '++' || o === '--' ? { c: 1 } : o === '=' || o === '+=' || o === '-=' ? expr() : err('= expected'), cur = x || { v: v.l }, value = o === '=' ? r : { b: o[0], l: cur, r }; if (!x) { if (v.k !== 'var') err(n + ' cannot change'); val(value); e(`ld (${v.l}),hl`); return; }
    if (easy(value)) { where(x); load(value, 'de'); } else { val(value); e('push hl'); where(x); e('pop de'); } e('ld (hl),e'); if (v.w) { e('inc hl'); e('ld (hl),d'); }
  };
  const vars_ = () => { do { const n = name(), l = `v_${fn ? fn + '_' : ''}${n}`; room(l, 2); (fn ? L : G).set(n, { k: 'var', l }); if (eat('=')) { val(expr()); e(`ld (${l}),hl`); } } while (eat(',')); need(';'); };
  const stmt = () => {
    if (eat('{')) { while (!eat('}')) stmt(); return; } if (eat('var')) return vars_();
    if (eat('if')) { need('('); const x = expr(); need(')'); const no = lab(); test(x, no); stmt(); if (eat('else')) { const end = lab(); e('jp ' + end); put(no); stmt(); put(end); } else put(no); return; }
    if (eat('while')) { need('('); const top = lab(), no = lab(); put(top); test(expr(), no); need(')'); stmt(); e('jp ' + top); put(no); return; }
    if (eat('for')) { need('('); simple(); need(';'); const top = lab(), no = lab(); put(top); test(expr(), no); need(';'); const a = i; let d = 0; while (d || !is(')')) { if (is('(')) d++; if (is(')')) d--; i++; } i++; stmt(); const b = i; i = a; simple(); i = b; e('jp ' + top); put(no); return; }
    if (eat('return')) { if (!is(';')) val(expr()); need(';'); e('ret'); return; } simple(); need(';');
  };
  const head = () => { const n = name(), args = []; need('('); if (!eat(')')) do args.push(name()); while (!eat(')') && (need(','), true)); return [n, args]; };
  // first the names of all functions, so that the order does not matter
  for (i = 0; !T[i].end; i++) if (T[i].id === 'func' || T[i].id === 'extern') { const ext = T[i].id === 'extern'; i++; const [n, args] = head(); if (F.has(n)) err('two times ' + n); const l = args.map((a) => `v_${n}_${a}`); l.forEach((x) => room(x, 2)); F.set(n, { args: l, names: args, ext }); i--; }
  i = 0; while (!T[i].end) {
    if (eat('const')) { do { const n = name(); need('='); const x = expr(); if (x.c === undefined) err('no number'); G.set(n, { k: 'const', v: x.c }); } while (eat(',')); need(';'); } else if (eat('var')) vars_(); else if (eat('extern')) { head(); need(';'); }
    else if (is('byte') || is('word')) { const w = T[i++].id === 'word'; do { const n = name(), l = 'v_' + n; need('['); const size = is(']') ? 0 : expr().c; need(']'); G.set(n, { k: 'list', l, w }); if (eat('=')) { need('{'); const v = []; do { const x = expr(); v.push(x.a || x.c); } while (eat(',')); need('}'); data.push(`${l}:`); for (let k = 0; k < v.length; k += 12) data.push(`        ${w ? 'dw' : 'db'} ${v.slice(k, k + 12).map((q) => (typeof q === 'number' ? q & (w ? 65535 : 255) : q)).join(',')}`); } else room(l, size * (w ? 2 : 1)); } while (eat(',')); need(';'); }
    else if (eat('func')) { const [n] = head(); fn = n; L = new Map(F.get(n).names.map((a, k) => [a, { k: 'var', l: F.get(n).args[k] }])); put('f_' + n); if (!is('{')) err('{ expected'); stmt(); e('ret'); fn = ''; L = new Map(); } else err('what is this');
  }
  // Calls with nothing but fixed values: the values stand behind the call, r_const copies them.
  for (const [n, f] of F) if (f.thunk) out.push(`c_${n}: ld hl,f_${n}`, `        ld de,${f.args[0]}`, `        ld bc,${f.args.length * 2}`, '        jp r_const');
  // What has just been put away need not be fetched.
  for (let k = out.length - 1; k > 0; k--) { const a = /^ +ld \((v_\w+)\),hl$/.exec(out[k - 1]); if (a && out[k] === `        ld hl,(${a[1]})`) out.splice(k, 1); }
  // A jump to the next line, and a second RET.
  for (let k = out.length - 1; k > 0; k--) if (out[k] === '        ret' && out[k - 1] === '        ret') out.splice(k, 1);
  for (const [s, l] of S) data.push(`${l}: db ${[...s].map((c) => c.charCodeAt(0)).concat(0).join(',')}`);
  return { asm: [...equ, ...out, ...data].join('\n') + '\n', end: at, strings: [...S.keys()] };
}
module.exports = { compile };
