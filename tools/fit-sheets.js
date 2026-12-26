// The three boards and the key plate at true size on A4, to print and lay the real parts on (HARDWARE.md, chapter 16).
// Run: node tools/fit-sheets.js   -> hardware/fit-sheets.pdf   Needs KiCad 10 and Microsoft Edge or Chrome (BROWSER=path)
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process'), { pathToFileURL } = require('url');
const HW = path.join(__dirname, '..', 'hardware'), OUT = path.join(HW, 'fit-sheets.pdf'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'fit-'));
const KICAD = process.env.KICAD || path.join(os.homedir(), 'AppData/Local/Programs/KiCad/10.0');
const browser = [process.env.BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find((f) => f && fs.existsSync(f));
if (!browser) throw new Error('no browser found: set BROWSER');
const BOARDS = [['aurora', 'Main board', 'F.Fab,Dwgs.User'], ['keyboard/keyboard', 'Keyboard board', 'F.Fab,B.Fab'], ['supply/supply', 'Supply board', 'F.Fab'], ['key-plate', 'Key plate', null]];
const WIDE = 250, OVER = 10, pages = [];
// what to lay on the paper; the first ones matter most
const LIST = [
  ['Main board', 'J4 PRINTER', 'Pins and both board locks through the paper. <b>With a meter: which row of pins belongs to contacts 1 to 18?</b> A mistake swaps every signal with ground'],
  ['Main board', 'J13, J14, J16, J19', 'RGB, VIDEO, HI-FI, CASSETTE: every pin in its hole, the front of the socket at the edge of the board'],
  ['Main board', 'J5, J6', 'Joystick sockets: the pins, the locks, and the front at the edge'],
  ['Main board', 'FPGA board', 'The Olimex board on its four holes, and the four flat cables to their plugs: long enough, and not twisted'],
  ['Main board', 'J11 EXPANSION', 'The fingers against an EDAC 345-050: 25 contacts a side, and the key slot in the right place'],
  ['Main board', 'U1, the 4164s, U51', 'A socket for every width of chip; pin 1 at the square pad'],
  ['Main board', 'AY-3-8910, delay line', 'Their pin numbers were typed in by hand: compare them with the data sheet of the part you bought'],
  ['Main board', 'Capacitors, coils, relay', 'Diameter and distance between the legs of what you bought'],
  ['Keyboard board', 'Switches', 'Three in a row, and one at both ends of a row: pins and stem in their holes. Then put caps on: do they stay clear of each other?'],
  ['Keyboard board', 'Space bar, SHIFT', 'The wide caps on their switch'],
  ['Keyboard board', 'J1', 'Sits <b>under</b> the board; the sheet shows it from above, as if through the board'],
  ['Key plate', 'Stabilisers', '<b>Before you have the plate cut:</b> lay a real Cherry plate-mounted stabiliser on DEL, KP 0, SHIFT and SPACE. The shape of these four openings does not come from a drawing by Cherry'],
  ['Supply board', 'PS1, U1', 'The two modules: all pins, and the outline'],
  ['Supply board', 'J1, J2, J4, D1', 'Terminal block, plug, two pins for the green light, thyristor. Is J2 the same way round as J12 on the main board?'],
  ['All', 'Holes', 'An M3 screw with its washer: no copper or part under it'],
];
const page = (title, body) => pages.push(`<section><h1>${title}</h1>${body}</section>`);
page('Albion Aurora: do the real parts fit?', `<p>Print at <b>100%, "actual size"</b>; not "fit to page". First measure both rulers on every sheet: they must be 100 mm, to within half a millimetre. Cut sheet 2 of a board along its dashed line and lay it on the dashed line of sheet 1. Glue the paper on cardboard or foam, and push the real parts through it.</p>
<table><tr><th></th><th>Board</th><th>Part</th><th>What to look at</th></tr>${LIST.map((r) => `<tr><td class="box"></td>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>
<p class="s">Seen from the side of the parts. Purple: the metal of a pad. White inside it: the hole. Black: a hole without metal. Mains: nothing on these sheets says that the supply board is safe. Somebody qualified has to check that.</p>`);
for (const [file, name, fab] of BOARDS) {
  const svg = path.join(TMP, path.basename(file) + '.svg');
  if (!fab) fs.copyFileSync(path.join(HW, file + '.svg'), svg);       // made by tools/make-plate.py
  const r = fab && spawnSync(path.join(KICAD, 'bin/kicad-cli.exe'), ['pcb', 'export', 'svg', '--layers', 'F.Courtyard,F.Mask,Edge.Cuts,' + fab, '--mode-single', '--page-size-mode', '2', '--exclude-drawing-sheet', '--drill-shape-opt', '2', '-o', svg, path.join(HW, 'kicad', file + '.kicad_pcb')], { encoding: 'utf8' });
  if (!fs.existsSync(svg)) throw new Error(r.stdout + r.stderr);
  fs.rmSync(path.join(HW, 'kicad', file + '.kicad_prl'), { force: true });
  fs.writeFileSync(svg, fs.readFileSync(svg, 'utf8').replace(/#D0D2CD/gi, '#000000').replace(/#AFAFAF|#C2C2C2/gi, '#444444'));       // darker edge and names, for the printer
  const [, w, h] = fs.readFileSync(svg, 'utf8').match(/width="([\d.]+)mm" height="([\d.]+)mm"/).map(Number), n = Math.max(1, Math.ceil((w - OVER) / (WIDE - OVER)));
  for (let i = 0; i < n; i++) {
    const x = i * (WIDE - OVER), cw = Math.min(WIDE, w - x), cut = (at) => `<i style="left:${at}mm;height:${h + 6}mm"></i>`;
    page(`${name}${n > 1 ? `, sheet ${i + 1} of ${n}` : ''} <small>${w.toFixed(1)} × ${h.toFixed(1)} mm, seen from ${fab ? 'the side of the parts' : 'above'}</small>`,
      `<div class="b" style="width:${cw}mm;height:${h}mm"><div class="c"><img src="${path.basename(svg)}" style="left:${-x}mm;width:${w}mm;height:${h}mm"></div>${i ? cut(OVER / 2) : ''}${i < n - 1 ? cut(WIDE - OVER / 2) : ''}</div>`);
  }
  console.log(`${name}: ${w} x ${h} mm, ${n} sheet${n > 1 ? 's' : ''}`);
}
const ticks = Array.from({ length: 21 }, (_, i) => `M${i * 5 + 0.1} 0v${i % 2 ? 2 : 4}`).join('');
const ruler = `<svg class="rh" viewBox="0 0 101 9"><path d="M0 .1H100.2${ticks}"/><text x="50" y="8">100 mm</text></svg><svg class="rv" viewBox="0 0 9 101"><g transform="translate(9 0) rotate(90)"><path d="M0 .1H100.2${ticks}"/><text x="50" y="8">100 mm</text></g></svg>`;
const html = path.join(TMP, 'fit.html');
fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><title>Albion Aurora: the boards at true size</title><style>
@page{size:297mm 210mm;margin:0}*{box-sizing:border-box}body{margin:0;font:10pt/1.35 Arial,sans-serif;color:#000}
section{position:relative;width:297mm;height:209.5mm;overflow:hidden;break-after:page;padding:8mm 12mm}section:last-child{break-after:auto}
h1{font-size:13pt;margin:0 0 3mm}small{font-weight:400;font-size:9pt;margin-left:3mm}p{margin:0 0 3mm;max-width:255mm}.s{margin-top:3mm;font-size:9pt}
table{border-collapse:collapse;width:262mm}td,th{border:.2mm solid #888;padding:.9mm 2mm;text-align:left;font-size:9pt;vertical-align:top}.box{width:7mm}td:nth-child(2){white-space:nowrap}td:nth-child(3){white-space:nowrap}
.b{position:absolute;left:12mm;top:20mm}.c{position:absolute;inset:0;overflow:hidden}img{position:absolute;top:0;max-width:none}i{position:absolute;top:-3mm;border-left:.2mm dashed #000}
.rh{position:absolute;left:12mm;top:187mm;width:101mm;height:9mm}.rv{position:absolute;left:276mm;top:20mm;width:9mm;height:101mm}svg path{fill:none;stroke:#000;stroke-width:.2}svg text{font-size:3.4px;text-anchor:middle}
</style>${pages.map((p, i) => (i ? p.replace('</section>', ruler + '</section>') : p)).join('\n')}`);
fs.rmSync(OUT, { force: true });
spawnSync(browser, ['--headless', '--disable-gpu', '--no-pdf-header-footer', '--user-data-dir=' + path.join(TMP, 'profile'), '--print-to-pdf=' + OUT, pathToFileURL(html).href], { encoding: 'utf8', timeout: 60000 });
if (!fs.existsSync(OUT)) throw new Error('the browser made no PDF');
try { fs.rmSync(TMP, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch { /* the browser still holds a file; it is a temporary folder */ }
console.log(`${pages.length} pages in hardware/fit-sheets.pdf`);
