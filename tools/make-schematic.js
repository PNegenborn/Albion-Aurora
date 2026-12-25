// Draws the schematics for KiCad: the main board from hardware/kicad/parts.js, and the keyboard board
// from hardware/kicad/keyboard.js into hardware/kicad/keyboard/, the supply board from supply.js into supply/.
// Usage: node tools/make-schematic.js [main | keyboard | supply] [--check]     (--check: also KiCad's electrical rules check and the netlist)
// It overwrites hardware/kicad/*.kicad_sch: change those two, not the drawing. Symbols come from the
// KiCad libraries (KICAD = folder of KiCad), except the few in albion.kicad_sym, made here.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), { spawnSync } = require('child_process');
const which = ['main', 'keyboard', 'supply'].find((b) => process.argv.includes(b));
if (!which) {                            // all, side by side
  const { spawn } = require('child_process'), args = process.argv.slice(2); let bad = 0;
  for (const b of ['main', 'keyboard', 'supply']) { let out = ''; const p = spawn(process.execPath, [__filename, b, ...args]); p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d)); p.on('close', (c) => { console.log(b + ' board: ' + out.trim()); if (c) process.exitCode = ++bad; }); }
  return;
}
const SRC = which === 'main' ? 'parts.js' : which + '.js', { parts, name: BOARD, title: TITLE } = require('../hardware/kicad/' + SRC);
const OUT = path.join(__dirname, '..', 'hardware', 'kicad', which === 'main' ? '' : BOARD); fs.mkdirSync(OUT, { recursive: true });
const KICAD = process.env.KICAD || [path.join(process.env.LOCALAPPDATA || '', 'Programs/KiCad/10.0'), 'C:/Program Files/KiCad/10.0', '/usr'].find((d) => fs.existsSync(path.join(d, 'share/kicad/symbols')));
if (!KICAD) throw new Error('KiCad 10 not found: set KICAD');
const uuid = (s) => { const h = crypto.createHash('md5').update(BOARD + ' ' + s).digest('hex'); return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20)}`; };

// ---- S-expressions: a list is an array, a string {q} ----
function parse(t) {
  let i = 0; const ws = () => { while (/\s/.test(t[i])) i++; };
  const v = () => {
    ws();
    if (t[i] === '(') { i++; const l = []; for (;;) { ws(); if (t[i] === ')') { i++; return l; } l.push(v()); } }
    if (t[i] === '"') { let s = ''; i++; while (t[i] !== '"') s += t[i] === '\\' ? t[i++] + t[i++] : t[i++]; i++; return { q: s }; }
    let s = ''; while (!/[\s()]/.test(t[i])) s += t[i++]; return s;
  };
  return v();
}
const show = (x) => (Array.isArray(x) ? `(${x.map(show).join(' ')})` : x.q !== undefined ? `"${x.q}"` : x), str = (x) => (x.q !== undefined ? x.q : x);
const kid = (x, n) => x.find((k) => Array.isArray(k) && k[0] === n), kids = (x, n) => x.filter((k) => Array.isArray(k) && k[0] === n);

// ---- the symbols of our own: a plain box, pins as [number, name, type] on the left and on the right ----
function box(name, ref, left, right) {
  const h = (Math.max(left.length, right.length) + 1) * 1.27, w = 12.7, fx = '(effects (font (size 1.27 1.27)))';
  const pin = ([n, label, type], i, l) => `(pin ${type} line (at ${l ? -w - 2.54 : w + 2.54} ${(h - 2.54 - i * 2.54).toFixed(2)} ${l ? 0 : 180}) (length 2.54) (name "${label}" ${fx}) (number "${n}" ${fx}))`;
  return `(symbol "${name}" (exclude_from_sim no) (in_bom yes) (on_board yes) (property "Reference" "${ref}" (at 0 ${h + 1.27} 0) ${fx}) (property "Value" "${name}" (at 0 ${-h - 1.27} 0) ${fx}) (property "Footprint" "" (at 0 0 0) (effects (font (size 1.27 1.27)) (hide yes))) (property "Datasheet" "" (at 0 0 0) (effects (font (size 1.27 1.27)) (hide yes))) (symbol "${name}_0_1" (rectangle (start ${-w} ${h}) (end ${w} ${-h}) (stroke (width 0.254) (type default)) (fill (type background)))) (symbol "${name}_1_1" ${[...left.map((p, i) => pin(p, i, true)), ...right.map((p, i) => pin(p, i, false))].join(' ')}))`;
}
const I = 'input', O = 'output', B = 'bidirectional', P = 'power_in', N = 'no_connect', bus = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const OWN = `(kicad_symbol_lib (version 20241209) (generator "albion") (generator_version "9.0")
${box('AY-3-8910', 'U', [...bus(8, (i) => [37 - i, 'DA' + i, B]), [27, 'BDIR', I], [28, 'BC2', I], [29, 'BC1', I], [25, 'A8', I], [24, '~{A9}', I], [23, '~{RESET}', I], [22, 'CLOCK', I], [26, 'TEST2', N], [39, 'TEST1', N], [40, 'VCC', P], [1, 'GND', P]],
    [[4, 'A', O], [3, 'B', O], [38, 'C', O], ...bus(8, (i) => [21 - i, 'IOA' + i, B]), ...bus(8, (i) => [13 - i, 'IOB' + i, B]), [2, 'NC', N], [5, 'NC', N]])}
${box('MC1377', 'U', [[14, 'VCC', P], [2, 'SYNC', I], [3, 'R', I], [4, 'G', I], [5, 'B', I], [1, 'TRISE', 'passive'], [17, 'OSCIN', I], [18, 'OSCOUT', O], [20, 'NTSC/PAL', I], [15, 'GND', P]],
    [[9, 'VIDEO', O], [13, 'CHROMA OUT', O], [10, 'CHROMA IN', I], [6, '-Y OUT', O], [8, '-Y IN', I], [16, 'VB 8.2 V', 'power_out'], [7, 'VIDEO CLAMP', 'passive'], [11, 'B-Y CLAMP', 'passive'], [12, 'R-Y CLAMP', 'passive'], [19, 'QUAD', 'passive']])}
${box('RACM30-05SK', 'PS', [[2, 'AC/L', P], [1, 'AC/N', P]], [[5, '+Vout', 'power_out'], [4, '-Vout', 'passive']])}
${box('TMR3-0512', 'U', [[2, '+Vin', P], [1, '-Vin', P], [3, 'REMOTE', 'passive'], [5, 'NC', N]], [[6, '+Vout', 'power_out'], [7, '-Vout', 'passive'], [8, 'NC', N]])}
${box('DELAY_100', 'U', [[1, 'IN', I], [14, 'VCC', P], [7, 'GND', P], [2, 'NC', N]], [[13, '10 ns', O], [3, '20 ns', O], [12, '30 ns', O], [4, '40 ns', O], [11, '50 ns', O], [5, '60 ns', O], [10, '70 ns', O], [6, '80 ns', O], [9, '90 ns', O], [8, '100 ns', O]])})`;

// ---- symbols from the libraries, a derived one written out in full ----
const libs = { albion: parse(OWN) }, cache = {};
function symbol(id) {
  if (cache[id]) return cache[id];
  const [l, n] = id.split(':'); libs[l] = libs[l] || parse(fs.readFileSync(path.join(KICAD, 'share/kicad/symbols', l + '.kicad_sym'), 'utf8'));
  const find = (name) => { const s = kids(libs[l], 'symbol').find((k) => str(k[1]) === name); if (!s) throw new Error('no symbol ' + id); return s; };
  let s = find(n), root = s; const own = kids(s, 'property'); while (kid(root, 'extends')) root = find(str(kid(root, 'extends')[1]));
  const old = str(root[1]), props = kids(root, 'property').map((p) => own.find((o) => str(o[1]) === str(p[1])) || p);
  const def = ['symbol', { q: id }, ...root.slice(2).filter((k) => k[0] !== 'property' && k[0] !== 'symbol'), ...props, ...kids(root, 'symbol').map((u) => ['symbol', { q: str(u[1]).replace(old, n) }, ...u.slice(2)])];
  const pins = [], units = new Set();
  for (const u of kids(root, 'symbol')) {
    const m = /_(\d+)_(\d+)$/.exec(str(u[1])); if (+m[2] > 1) continue;
    for (const p of kids(u, 'pin')) { const at = kid(p, 'at'); units.add(+m[1]); pins.push({ unit: +m[1], num: str(kid(p, 'number')[1]), type: p[1], x: +at[1], y: +at[2], a: +(at[3] || 0) }); }
  }
  // how far the drawing itself reaches
  let r = { l: 0, r: 0, t: 0, b: 0 }; for (const u of kids(root, 'symbol')) for (const g of kids(u, 'rectangle')) { const a = kid(g, 'start'), b = kid(g, 'end'); r = { l: Math.min(r.l, +a[1], +b[1]), r: Math.max(r.r, +a[1], +b[1]), t: Math.min(r.t, -a[2], -b[2]), b: Math.max(r.b, -a[2], -b[2]) }; }
  return (cache[id] = { def, pins, units: [...units].filter((u) => u > 0).sort((a, b) => a - b), r });
}

// ---- the drawing ----
const ROOT = uuid('root'), sheets = [...new Set(parts.map((p) => p.sheet))], where = {};
for (const p of parts) for (const n of Object.values(p.pins)) (where[n] = where[n] || new Set()).add(p.sheet);
const esc = (n) => n.replace(/^\/(.*)$/, '~{$1}'), POWER = { '+5V': 1, GND: 1, '+12V': 1, '+3V3': 1 }, f2 = (n) => String(+n.toFixed(2));
const PAPER = { w: 594, h: 420 };        // A2
let pwr = 0;
function drawSheet(name, number) {
  const id = uuid('sheet ' + name), used = {}, out = [], me = parts.filter((p) => p.sheet === name); let x = 25.4, y = 25.4, rowH = 0;
  const inst = (key, lib, ref, value, fp, X, Y, unit, hide, r, rot = 0) => {
    used[lib] = 1; const small = '(effects (font (size 1.27 1.27))', gone = `(at ${f2(X)} ${f2(Y)} 0) ${small} (hide yes))`;
    // the texts: above the part, beside its top pin if there is one, or right of a small part
    const small2 = r.side ? [X + 2.54, Y - 1.27, Y + 1.27] : [r.top ? X + 1.9 : X, Y + r.t - 3.81, r.cell ? Y + 3.81 : Y + r.t - 1.27], just = r.side || r.top ? ' (justify left)' : '', [tx, ry, vy] = small2;
    return `(symbol (lib_id "${lib}") (at ${f2(X)} ${f2(Y)} ${rot}) (unit ${unit}) (exclude_from_sim no) (in_bom ${hide ? 'no' : 'yes'}) (on_board yes) (dnp no) (uuid "${uuid(key)}")
  (property "Reference" "${ref}" ${hide ? gone : `(at ${f2(tx)} ${f2(ry)} 0) ${small}${just})`}) (property "Value" "${value}" ${hide === 2 ? gone : hide ? `(at ${f2(X + r.vx)} ${f2(Y + r.vy)} ${rot % 180 ? 90 : 0}) ${small}${r.vj ? ` (justify ${rot === 90 ? { left: 'right', right: 'left' }[r.vj] : r.vj})` : ''})` : `(at ${f2(tx)} ${f2(vy)} 0) ${small}${just})`}) (property "Footprint" "${fp}" ${gone}) (property "Datasheet" "" ${gone})
  (instances (project "${BOARD}" (path "/${ROOT}/${id}" (reference "${ref}") (unit ${unit})))))`;
  };
  const flow = me.filter((p) => !p.cell), top = () => y + rowH + 10; let grid0 = 0;
  for (const p of [...flow, ...me.filter((q) => q.cell)]) {
    const s = symbol(p.lib);
    for (const u of s.units.length ? s.units : [1]) {
      const pins = s.pins.filter((q) => q.unit === u || q.unit === 0), reach = { l: s.r.l, r: s.r.r, t: s.r.t, b: s.r.b };
      const text = (q) => { const n = p.pins[q.num]; return n === '-' ? 2.54 : POWER[n] ? 7.62 : 2.54 + 4 + esc(n).length * 1.15; };
      for (const q of pins) { const L = text(q); const e = { 0: 'l', 180: 'r', 90: 'b', 270: 't' }[q.a], c = { l: q.x - L, r: q.x + L, b: -q.y + L, t: -q.y - L }[e]; reach[e] = e === 'l' || e === 't' ? Math.min(reach[e], c) : Math.max(reach[e], c); }
      const w = reach.r - reach.l + 10.16, h = reach.b - reach.t + 12.7;
      if (x + w > PAPER.w - 20) { x = 25.4; y += rowH; rowH = 0; }
      const grid = (v) => Math.ceil(v / 2.54) * 2.54, X = grid(p.cell ? 50 + p.cell[0] * 58 : x - reach.l), Y = grid(p.cell ? (grid0 = grid0 || top()) + 10 + p.cell[1] * 25.4 : y - reach.t + 5.08);
      if (!p.cell) { x += w; rowH = Math.max(rowH, h); } if (y + h > PAPER.h - 40) throw new Error(`sheet ${name} is full`);
      out.push(inst(p.ref + ' ' + u, p.lib, p.ref, p.value, p.footprint, X, Y, u, p.ref[0] === '#' ? 2 : 0, { cell: p.cell, t: Math.min(s.r.t, -Math.max(...pins.map((q) => (q.a === 270 || q.a === 90 ? 2.54 : q.y)))), top: pins.some((q) => q.a === 270), side: /^(R|C)\d/.test(p.ref) }));
      const seen = new Set();
      for (const q of pins) {
        const n = p.pins[q.num]; if (n === undefined) throw new Error(`${p.ref} pin ${q.num}: no net`);
        const px = X + q.x, py = Y - q.y, k = `${p.ref} ${u} ${q.num}`; if (seen.has(px + ' ' + py)) continue; seen.add(px + ' ' + py);
        if (n === '-') { if (q.type !== 'no_connect') out.push(`(no_connect (at ${f2(px)} ${f2(py)}) (uuid "${uuid('nc ' + k)}"))`); continue; }
        const [dx, dy] = { 0: [-2.54, 0], 180: [2.54, 0], 90: [0, 2.54], 270: [0, -2.54] }[q.a], ex = px + dx, ey = py + dy;
        out.push(`(wire (pts (xy ${f2(px)} ${f2(py)}) (xy ${f2(ex)} ${f2(ey)})) (stroke (width 0) (type default)) (uuid "${uuid('wire ' + k)}"))`);
        if (POWER[n]) out.push(inst('power ' + k, 'power:' + n, '#PWR' + String(++pwr).padStart(3, '0'), n, '', ex, ey, 1, 1, dx ? { t: 0, vx: dx < 0 ? -3 : 3, vy: 0, vj: dx < 0 ? 'right' : 'left' } : { t: 0, vx: 0, vy: dy > 0 ? 3.8 : -3.8 },
          // pointing away from the part
          { '-1 0': n === 'GND' ? 270 : 90, '1 0': n === 'GND' ? 90 : 270, '0 1': n === 'GND' ? 0 : 180, '0 -1': n === 'GND' ? 180 : 0 }[Math.sign(dx) + ' ' + Math.sign(dy)]));
        else {
          const ang = { 0: 180, 180: 0, 90: 270, 270: 90 }[q.a], global = where[n].size > 1;
          out.push(`(${global ? 'global_label' : 'label'} "${esc(n)}" ${global ? '(shape passive) ' : ''}(at ${f2(ex)} ${f2(ey)} ${ang}) (effects (font (size 1.27 1.27)) (justify ${ang === 180 || ang === 270 ? 'right' : 'left'}${global ? '' : ' bottom'})) (uuid "${uuid('label ' + k)}"))`);
        }
      }
    }
  }
  const defs = Object.keys(used).map((l) => show(symbol(l).def)).join('\n');
  fs.writeFileSync(path.join(OUT, file(name)), `(kicad_sch (version 20250114) (generator "albion") (generator_version "9.0") (uuid "${id}") (paper "A2")
(title_block (title "Albion Aurora, ${TITLE}: ${name.slice(2)}") (date "2026-12-24") (rev "0.1") (company "Albion Micro") (comment 1 "Drawn by tools/make-schematic.js from hardware/kicad/${SRC}"))
(lib_symbols
${defs})
${out.join('\n')}
(sheet_instances (path "/" (page "1"))) (embedded_fonts no))\n`);
}
const file = (n) => n.toLowerCase().replace(/ /g, '-') + '.kicad_sch';
sheets.forEach(drawSheet);
fs.writeFileSync(path.join(OUT, BOARD + '.kicad_sch'), `(kicad_sch (version 20250114) (generator "albion") (generator_version "9.0") (uuid "${ROOT}") (paper "A4")
(title_block (title "Albion Aurora, ${TITLE}") (date "2026-12-24") (rev "0.1") (company "Albion Micro") (comment 1 "Drawn by tools/make-schematic.js from hardware/kicad/${SRC}"))
(lib_symbols)
${sheets.map((n, i) => `(sheet (at 40 ${30 + i * 25}) (size 80 15) (exclude_from_sim no) (in_bom yes) (on_board yes) (dnp no) (stroke (width 0.15) (type solid)) (fill (color 0 0 0 0)) (uuid "${uuid('sheet ' + n)}")
  (property "Sheetname" "${n}" (at 40 ${29 + i * 25} 0) (effects (font (size 1.5 1.5)) (justify left bottom))) (property "Sheetfile" "${file(n)}" (at 40 ${46 + i * 25} 0) (effects (font (size 1.27 1.27)) (justify left top)))
  (instances (project "${BOARD}" (path "/${ROOT}" (page "${i + 2}")))))`).join('\n')}
(sheet_instances (path "/" (page "1"))) (embedded_fonts no))\n`);
fs.writeFileSync(path.join(OUT, 'albion.kicad_sym'), OWN + '\n');
fs.writeFileSync(path.join(OUT, 'sym-lib-table'), '(sym_lib_table\n  (version 7)\n  (lib (name "albion") (type "KiCad") (uri "${KIPRJMOD}/albion.kicad_sym") (options "") (descr "Parts KiCad does not have"))\n)\n');
const pro = path.join(OUT, BOARD + '.kicad_pro'); if (!fs.existsSync(pro)) fs.writeFileSync(pro, JSON.stringify({ meta: { filename: BOARD + '.kicad_pro', version: 3 }, sheets: [], text_variables: {} }, null, 2) + '\n');
console.log(`${parts.filter((p) => p.ref[0] !== '#').length} parts on ${sheets.length} sheets, ${Object.keys(where).length - 1} nets`);

if (process.argv.includes('--check')) {
  const cli = path.join(KICAD, 'bin', process.platform === 'win32' ? 'kicad-cli.exe' : 'kicad-cli'), cfg = fs.mkdtempSync(path.join(os.tmpdir(), 'kicad-'));
  // a configuration of its own with KiCad's standard library lists, so that it works before KiCad was ever started
  for (const d of [cfg, path.join(cfg, '10.0')]) { fs.mkdirSync(d, { recursive: true }); for (const t of ['sym-lib-table', 'fp-lib-table']) fs.copyFileSync(path.join(KICAD, 'share/kicad/template', t), path.join(d, t)); }
  const env = { ...process.env, KICAD_CONFIG_HOME: cfg, KICAD10_SYMBOL_DIR: path.join(KICAD, 'share/kicad/symbols'), KICAD10_FOOTPRINT_DIR: path.join(KICAD, 'share/kicad/footprints') };
  const run = (...a) => { const r = spawnSync(cli, a, { encoding: 'utf8', env }); if (r.error) throw r.error; return r; };
  const erc = path.join(OUT, 'erc.json'), net = path.join(OUT, BOARD + '.net'), src = path.join(OUT, BOARD + '.kicad_sch');
  const e = run('sch', 'erc', '--format', 'json', '--severity-all', '-o', erc, src); if (!fs.existsSync(erc)) throw new Error(e.stdout + e.stderr);
  const all = JSON.parse(fs.readFileSync(erc, 'utf8')).sheets.flatMap((s) => s.violations), sum = {}; fs.unlinkSync(erc);
  for (const v of all) { const k = `${v.severity} ${v.type}: ${v.description}`; (sum[k] = sum[k] || []).push(v.items.map((i) => i.description).join(' | ')); }
  for (const k in sum) console.log(`  ${sum[k].length} x ${k}\n      ${sum[k].slice(0, 3).join('\n      ')}`);
  run('sch', 'export', 'netlist', '-o', net, src); fs.rmSync(cfg, { recursive: true, force: true });
  // the netlist KiCad makes of the drawing must be parts.js again
  const x = parse(fs.readFileSync(net, 'utf8')), got = {}; let wrong = 0;
  for (const n of kids(kid(x, 'nets'), 'net')) for (const d of kids(n, 'node')) got[str(kid(d, 'ref')[1]) + '.' + str(kid(d, 'pin')[1])] = str(kid(n, 'name')[1]);
  const names = {}; for (const p of parts) if (p.ref[0] !== '#') for (const [k, n] of Object.entries(p.pins)) { if (n === '-') { if (got[p.ref + '.' + k] && !/^unconnected/.test(got[p.ref + '.' + k])) { wrong++; console.log('should be open:', p.ref, k); } continue; } const g = got[p.ref + '.' + k]; (names[n] = names[n] || new Set()).add(g); }
  const back = {}; for (const n in names) { if (names[n].size !== 1 || names[n].has(undefined)) { wrong++; console.log('net in pieces:', n, [...names[n]]); } for (const g of names[n]) { if (back[g]) { wrong++; console.log('joined:', n, back[g]); } back[g] = n; } }
  const bad = all.filter((v) => v.severity === 'error').length;
  console.log(`electrical rules: ${bad} errors, ${all.length - bad} warnings; netlist: ${wrong ? wrong + ' differences' : 'the same as ' + SRC}`); process.exit(bad || wrong ? 1 : 0);
}
