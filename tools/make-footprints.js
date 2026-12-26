// The footprints KiCad does not have, from the drawings of the makers, into hardware/kicad/albion.pretty.
// Usage: node tools/make-footprints.js      then it also checks that every pin of every part on both
// boards has a pad in its footprint, and says which parts have pads that no pin uses.
// All sockets look the same way: their front is at the bottom (+y), at the back edge of the board. x = 0 is their middle.
'use strict';
const fs = require('fs'), path = require('path'), HW = path.join(__dirname, '..', 'hardware', 'kicad'), OUT = path.join(HW, 'albion.pretty');
const KICAD = process.env.KICAD || [path.join(process.env.LOCALAPPDATA || '', 'Programs/KiCad/10.0'), 'C:/Program Files/KiCad/10.0', '/usr'].find((d) => fs.existsSync(path.join(d, 'share/kicad/footprints')));
fs.mkdirSync(OUT, { recursive: true });
const n = (v) => String(+v.toFixed(3));
const pad = (no, x, y, drill, size, shape = 'circle') => `  (pad "${no}" thru_hole ${shape} (at ${n(x)} ${n(y)}) (size ${n(size)} ${n(size)}) (drill ${n(drill)}) (layers "*.Cu" "*.Mask"))`;
const peg = (x, y, drill) => `  (pad "" np_thru_hole circle (at ${n(x)} ${n(y)}) (size ${n(drill)} ${n(drill)}) (drill ${n(drill)}) (layers "*.Cu" "*.Mask"))`;
const line = (pts, layer, w = 0.12) => pts.slice(1).map((p, i) => `  (fp_line (start ${n(pts[i][0])} ${n(pts[i][1])}) (end ${n(p[0])} ${n(p[1])}) (stroke (width ${w}) (type solid)) (layer "${layer}"))`).join('\n');
const rect = (x0, y0, x1, y1, layer, w) => line([[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]], layer, w);
const text = (s, x, y, layer = 'F.Fab') => `  (fp_text user "${s}" (at ${n(x)} ${n(y)}) (layer "${layer}") (effects (font (size 1 1) (thickness 0.15))))`;
function put(name, descr, body, top, bottom, attr = 'through_hole') {
  const eff = '(effects (font (size 1 1) (thickness 0.15)))';
  fs.writeFileSync(path.join(OUT, name + '.kicad_mod'), `(footprint "${name}" (version 20241229) (generator "albion") (layer "F.Cu")\n  (descr "${descr}")\n  (property "Reference" "REF**" (at 0 ${n(top - 1.5)} 0) (layer "F.SilkS") ${eff})\n  (property "Value" "${name}" (at 0 ${n(bottom + 1.5)} 0) (layer "F.Fab") ${eff})\n  (attr ${attr})\n${body.join('\n')}\n)\n`);
}

// ---- DIN sockets, Same Sky SDS-50J and SDS-60J (data sheet 09/12/2024). y = 0: the two pins of the shell,
// 2.5 mm behind the front. The shell has the number of the pin that is ground. ----
const din = (name, what, shell, pins, back) => { const top = -Math.max(-back, ...pins.map((p) => p[2] + 1.1)) - 0.5; put(name, `Same Sky ${what}. Front at y = 2.5. The shell is on pin ${shell}`, [
  ...pins.map(([no, x, y]) => pad(no, x, -y, 1.3, 2.2, no === 1 ? 'rect' : 'circle')), pad(shell, -2.5, 0, 1.3, 2.2), pad(shell, 2.5, 0, 1.3, 2.2), peg(-7.5, -5, 2.4), peg(7.5, -5, 2.4),
  rect(-10, back, 10, 2.5, 'F.Fab', 0.1), line([[-10.12, back + 1], [-10.12, 2.62], [10.12, 2.62], [10.12, back + 1]], 'F.SilkS'), rect(-10.5, top, 10.5, 3, 'F.CrtYd', 0.05), text('back edge', 0, 3.8, 'Dwgs.User')], top, 4); };
din('DIN-5_SDS-50J', 'SDS-50J, 5-pin DIN 180 degrees, right angle', 2, [[1, 7.5, 10], [2, 0, 10], [3, -7.5, 10], [4, 5, 12.5], [5, -5, 12.5]], -13.3);
din('DIN-6_SDS-60J', 'SDS-60J, 6-pin DIN, right angle', 5, [[1, 7.5, 10], [2, 5, 12.5], [3, 0, 10], [4, -5, 12.5], [5, -7.5, 10], [6, 0, 15]], -13);

// ---- phono, Same Sky RCJ-01x (data sheet 08/12/2026). y = 0: the centre pin ----
put('Phono_RCJ-01x', 'Same Sky RCJ-014 phono socket, yellow, right angle. Pin 1 centre, 2 shell. The flange is at y = 5.25, the barrel sticks out 8 mm', [
  pad(1, 0, 0, 1.7, 2.7, 'rect'), pad(2, -5, 0, 2.6, 3.8), pad(2, 5, 0, 2.6, 3.8), pad(2, 0, 4.5, 2.6, 3.5),
  rect(-5.5, -1.25, 5.5, 5.25, 'F.Fab', 0.1), rect(-4.15, 5.25, 4.15, 13.25, 'F.Fab', 0.1), rect(-7.2, -2.2, 7.2, 13.5, 'F.CrtYd', 0.05), line([[-5.6, 2.3], [-5.6, 5.4], [-2.2, 5.4]], 'F.SilkS'), line([[5.6, 2.3], [5.6, 5.4], [2.2, 5.4]], 'F.SilkS')], -2.2, 13.5);

// ---- Centronics, 36 pins, Assmann A-57/36 FR/KL (drawing ASS 0361 CO rev 04). y = 0: the board locks, halfway between the rows.
// Seen from outside, wide side up, pin 1 is top right and 19 is below it (Winford connector guide). The upper contacts go to
// the row at the back, or they would cross the lower ones: the drawing does not say so in words. ----
put('Centronics-36_A-57-36FR', 'Assmann A-57/36 FR/KL, 36-way Centronics socket, right angle. The flange is at y = 11.7. The board locks are on pin 33 (ground)', [
  ...Array.from({ length: 36 }, (_, i) => pad(i + 1, 18.36 - (i % 18) * 2.16, i < 18 ? -2.145 : 2.145, 0.8, 1.4, i ? 'circle' : 'rect')), pad(33, -29.8, 0, 3.2, 5), pad(33, 29.8, 0, 3.2, 5),
  rect(-33.85, -4.3, 33.85, 11.7, 'F.Fab', 0.1), rect(-24.65, 11.7, 24.65, 20.2, 'F.Fab', 0.1), rect(-34.35, -4.8, 34.35, 20.7, 'F.CrtYd', 0.05), line([[-33.97, 11.5], [-33.97, -4.42], [33.97, -4.42], [33.97, 11.5]], 'F.SilkS'), text('1', 18.36, -5.6, 'F.SilkS')], -5.5, 20.7);

// ---- the edge connector, for a socket like the EDAC 345-050 (sheet 345/395): 25 fingers a side, 1.40 wide, 8.89 mm deep.
// y = 0: the edge. A on the component side, B on the other. A slot of 1.07 between 4 and 5, for a key in the socket, so that
// nothing goes in the wrong way round; the fingers beside it are narrower. ----
{ const W = 65.6, F = 8.89, X = (i) => (i - 13) * 2.54, slot = (X(4) + X(5)) / 2, body = [];
  for (let i = 1; i <= 25; i++) for (const s of ['a', 'b']) { const w = i === 4 || i === 5 ? 1.05 : 1.4, dx = i === 4 ? -0.175 : i === 5 ? 0.175 : 0; body.push(`  (pad "${s}${i}" connect rect (at ${n(X(i) + dx)} ${n(-0.6 - (F - 0.6) / 2)}) (size ${n(w)} ${n(F - 0.6)}) (layers "${s === 'a' ? 'F' : 'B'}.Cu" "${s === 'a' ? 'F' : 'B'}.Mask"))`); }
  const e = [[-W / 2, -F], [-W / 2, -1], [-W / 2 + 1, 0], [slot - 0.535, 0], [slot - 0.535, -F], [slot + 0.535, -F], [slot + 0.535, 0], [W / 2 - 1, 0], [W / 2, -1], [W / 2, -F]];
  body.push(line(e, 'Edge.Cuts', 0.1), text('A1', X(1), -F - 1.2, 'F.SilkS'), text('A25', X(25), -F - 1.2, 'F.SilkS'), text('gold, bevel 45 degrees', 0, -F - 2.8, 'Dwgs.User'), rect(-W / 2 - 0.5, -F - 0.3, W / 2 + 0.5, 0.5, 'F.CrtYd', 0.05), rect(-W / 2 - 0.5, -F - 0.3, W / 2 + 0.5, 0.5, 'B.CrtYd', 0.05));
  put('Edge_2x25_P2.54mm', 'Edge connector of the expansion slot, 2 x 25 fingers, board 1.6 mm, with a slot for a key between 4 and 5. The outline has to be joined to the edge of the board', body, -F - 2, 0.5, 'exclude_from_pos_files exclude_from_bom'); }

// ---- the two modules of the supply board. RECOM RACM30-K, pinning P12 (data sheet rev. 5-2026, page 10); pin 1 at 0,0. TRACO TMR 3 single (7 August 2025, page 5) ----
put('RACM30-K_P12', 'RECOM RACM30-05SK/277, 52.5 x 40 x 25.5 mm. 1 N, 2 L, 4 -Vout, 5 +Vout. No copper under it but its own', [pad(1, 0, 0, 1.3, 2.6, 'rect'), pad(2, 0, 20.32, 1.3, 2.6), pad(4, 45.72, 10.16, 1.3, 2.6), pad(5, 45.72, 0, 1.3, 2.6),
  rect(-3.38, -9.84, 49.12, 30.16, 'F.Fab', 0.1), rect(-3.5, -9.96, 49.24, 30.28, 'F.SilkS'), rect(-3.68, -10.14, 49.42, 30.46, 'F.CrtYd', 0.05), text('MAINS SIDE', 9, 10.16, 'F.SilkS')], -10.14, 30.46);
put('TMR3_single', 'TRACO TMR 3, single output, SIP. 1 -Vin, 2 +Vin, 3 remote, 6 +Vout, 7 -Vout', [[1, 0], [2, 2.54], [3, 5.08], [5, 10.16], [6, 12.7], [7, 15.24], [8, 17.78]].map(([k, x]) => pad(k, x, 0, 0.8, 1.6, k === 1 ? 'rect' : 'circle')).concat([
  rect(-2, -3.5, 19.8, 5.6, 'F.Fab', 0.1), rect(-2.12, -3.62, 19.92, 5.72, 'F.SilkS'), rect(-2.25, -3.75, 20.05, 5.85, 'F.CrtYd', 0.05)]), -3.75, 5.85);

fs.mkdirSync(path.join(HW, 'supply'), { recursive: true });
for (const d of [HW, path.join(HW, 'keyboard'), path.join(HW, 'supply')]) fs.writeFileSync(path.join(d, 'fp-lib-table'), `(fp_lib_table\n  (version 7)\n  (lib (name "albion") (type "KiCad") (uri "\${KIPRJMOD}/${d === HW ? '' : '../'}albion.pretty") (options "") (descr "Footprints KiCad does not have"))\n)\n`);
console.log(fs.readdirSync(OUT).length + ' footprints in albion.pretty');

// ---- every pin a pad ----
if (!KICAD) throw new Error('KiCad 10 not found: set KICAD');
let bad = 0; const pads = {};
const padsOf = (fp) => { if (pads[fp]) return pads[fp]; const [l, f] = fp.split(':'), file = path.join(l === 'albion' ? OUT : path.join(KICAD, 'share/kicad/footprints', l + '.pretty'), f + '.kicad_mod'); if (!fs.existsSync(file)) return null; return (pads[fp] = new Set([...fs.readFileSync(file, 'utf8').matchAll(/\(pad "([^"]+)"/g)].map((m) => m[1]))); };
for (const b of ['parts.js', 'keyboard.js', 'supply.js']) {
  const { parts } = require(path.join(HW, b)); let count = 0, pins = 0; const spare = {};
  for (const p of parts) {
    if (p.ref[0] === '#') continue; count++;
    const have = p.footprint && padsOf(p.footprint); if (!have) { bad++; console.log(`FAIL ${b} ${p.ref} ${p.value}: ${p.footprint ? 'no footprint ' + p.footprint : 'has no footprint'}`); continue; }
    for (const k in p.pins) { pins++; if (!have.has(k)) { bad++; console.log(`FAIL ${b} ${p.ref} ${p.value}: pin ${k} has no pad in ${p.footprint}`); } }
    const left = [...have].filter((k) => !(k in p.pins)); if (left.length) (spare[`${p.footprint.split(':')[1]}: ${left.join(' ')}`] ??= []).push(p.ref);
  }
  console.log(`${bad ? '    ' : 'ok  '} ${b}: ${count} parts, ${pins} pins`); for (const k in spare) console.log(`     pads without a pin, ${k} (${spare[k].join(' ')})`);
}
// ---- side by side on the back, at the places of the drawing in the manual (tools/manual-art.js) ----
const art = fs.readFileSync(path.join(__dirname, 'manual-art.js'), 'utf8'), at = {};
for (const m of art.matchAll(/\['\d', '([A-Z-]+)', (\d+)\]/g)) at[m[1]] = (m[2] - 30) * 476 / 840;
// half the width in mm: with the wire clips of the printer socket folded out, and the wall of a slot of 71 mm
const half = { VIDEO: 7.2, RGB: 10.5, 'HI-FI': 10.5, CASSETTE: 10.5, PRINTER: 45, EXPANSION: 35.5 }, row = Object.keys(half);
row.slice(1).forEach((b, i) => { const a = row[i], room = at[b] - at[a] - half[a] - half[b]; if (!(room > 0)) bad++; console.log(`${room > 0 ? 'ok  ' : 'FAIL'} between ${a} and ${b}: ${room.toFixed(1)} mm`); });
process.exit(bad ? 1 : 0);
