// Makes the leaflets of all programs: cassette inlays for the games, cards for
// the small things. (The booklets are made by tools/booklets.js.)
// Run: node tools/leaflets.js [--pictures]   -> manual/<name>.html
// --pictures: the test robots play every program first and new photographs of
// the screen are developed. It takes a few minutes; without it the old ones stay.
// --pictures nightshift: only the photographs of that program.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const { spawn } = require('child_process');
const { GAMES } = require('./leaflet-games.js');
const { xerox, beermat, deckchair, lotlabel, exercise, pattern, timecard, lines, stage, chippy, RED, CREAM, DARK } = require('./leaflet-style.js');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'manual');

// [test, part, picture, name in manual/screens, plate (colour) or photo (one ink)]
const PICTURES = [
  ['spaceattack', 'game', 'saucer', 'spaceattack-plate', 'plate'], ['bluejax', 'play2', 'bx-painted', 'bluejax-plate', 'plate'], ['xversion', 'rules', 'laser', 'xversion-plate', 'plate'],
  ['astroman', 'build', 'am-launch', 'astroman-plate', 'plate'],
  ['ninetables', 'roulette', 'nt-spun', 'ninetables-plate', 'plate'],
  ['lockin', 'games', 'li-lockin', 'lockin-plate', 'plate'],
  ['overdrive', 'plate', 'od-plate', 'overdrive-plate', 'plate'],
  ['lastone', 'story', 'lo-aurora', 'lastone-plate', 'plate'],
  ['andnow', 'game1', 'an-level2', 'andnow-plate', 'plate'],
  ['nightshift', 'boss3', 'ns-fight15', 'nightshift-plate', 'plate'],
  ['underglass', 'rooms', 'ug-room6', 'underglass-plate', 'plate'],
  ['hopit', 'play', 'ho-company', 'hopit-plate', 'plate'], ['chipshop', 'robot4', 'cs-robot4-7500', 'chipshop-plate', 'plate'], ['shipcanal', 'play2', 'sc-bridge', 'shipcanal-plate', 'plate'],
  ['bandstand', 'keys', 'bt-start', 'bt-start', 'photo'], ['bandstand', 'keys', 'bt-sound', 'bt-sound', 'photo'], ['bandstand', 'keys', 'bt-winifred', 'bt-winifred', 'photo'],
  ['ledger', 'use', 'le-chips', 'bo-chips', 'photo'], ['copper', 'use', 'cp-typed', 'bo-typed', 'photo'], 
  ['pigeon', 'use', 'ph-club', 'bo-club', 'photo'], ['wallchart', 'use', 'wc-chips', 'bo-bars', 'photo'], ['wallchart', 'use', 'wc-house', 'bo-pie', 'photo'], 
  ['studio', 'panel', 'as-work', 'st-panel', 'photo'], ['studio', 'tape', 'as-pot', 'st-pot', 'photo'],
  ['forge', 'use', 'fo-editor', 'fo-editor', 'photo'], ['blaise', 'use', 'bl-wrong', 'bl-wrong', 'photo'],
  ['formby', 'use', 'fy-wrong', 'fy-wrong', 'photo'], ['formby', 'examples', 'fy-ripple', 'fy-ripple', 'photo'],
];
// A PNG of the tests is twice as large as the screen: every second dot of every second line.
function unpack(file) {
  const b = fs.readFileSync(file), w = b.readUInt32BE(16), h = b.readUInt32BE(20), type = b[25], parts = []; let p = 8, pal = null;
  while (p < b.length) { const n = b.readUInt32BE(p), t = b.toString('latin1', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + n); if (t === 'IDAT') parts.push(d); if (t === 'PLTE') pal = d; p += n + 12; }
  const raw = zlib.inflateSync(Buffer.concat(parts)), bpp = { 2: 3, 3: 1, 6: 4 }[type]; if (b[24] !== 8 || !bpp) throw new Error('what kind of PNG is ' + file);
  const row = w * bpp + 1, frame = new Uint32Array((w >> 1) * (h >> 1));
  for (let y = 0; y < h; y += 2) { if (raw[y * row]) throw new Error('a filtered PNG'); for (let x = 0; x < w; x += 2) { let q = y * row + 1 + x * bpp, s = raw; if (pal) { q = raw[q] * 3; s = pal; } frame[(y >> 1) * (w >> 1) + (x >> 1)] = s[q] | s[q + 1] << 8 | s[q + 2] << 16; } }
  return frame;
}
async function pictures(only) {
  const list = only ? PICTURES.filter(([t]) => t === only) : PICTURES; if (!list.length) throw new Error('no photographs of ' + only);
  const { shot, inColour, develop } = require('./manual.js'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aurora-leaflets-'));
  const jobs = [...new Set(list.map(([t, p]) => t + ' ' + p))];
  const run = async () => { for (let j; (j = jobs.shift());) { const [t, p] = j.split(' '), to = path.join(dir, t); fs.mkdirSync(to, { recursive: true });
    await new Promise((ok, no) => spawn(process.execPath, [path.join(__dirname, `test-${t}.js`), '--part', p, '--picture', to], { stdio: 'ignore' }).on('exit', (c) => (c ? no(new Error(j + ' fails')) : ok()))); } };
  await Promise.all([1, 2, 3, 4, 5, 6].map(run));
  for (const [t, , file, name, how] of list) { const m = { iris: { frame: unpack(path.join(dir, t, file + '.png')) } }; if (how === 'plate') inColour(m, name.replace(/-plate$/, '')); else shot(m, name); }
  await develop(false); fs.rmSync(dir, { recursive: true }); console.log(list.length + ' photographs');
}
const SANS = 'Futura,"Century Gothic","Avenir Next","Trebuchet MS",sans-serif', SLAB = 'Rockwell,"Roboto Slab","Bookman Old Style",Georgia,serif';
const CSS = `*{box-sizing:border-box}body{margin:0;background:#4b4642;color:#1d2327;font:6.9pt/1.33 ${SANS}}
main{display:flex;justify-content:center;padding:12mm 6mm;zoom:1.6}.strip{display:flex;box-shadow:0 1mm 4mm #0008}
.panel{width:66mm;height:102mm;padding:4.5mm 4.5mm 4mm;position:relative;overflow:hidden;background:var(--paper)}.panel+.panel{border-left:.15mm dashed #0003}
h2{font-size:11.5pt;line-height:1.12;margin:0 0 2mm;color:var(--spot)}h3{font-size:7.6pt;line-height:1.2;margin:2.2mm 0 .8mm;color:var(--spot);text-transform:uppercase;letter-spacing:.06em}h3:first-child{margin-top:0}
p{margin:0 0 1.3mm}ul,ol{margin:0 0 1.3mm;padding-left:4mm}code{font:700 6.7pt "Courier New",monospace;white-space:nowrap}
table{border-collapse:collapse;width:100%;margin:0 0 1.5mm;border-top:.3mm solid var(--spot);border-bottom:.3mm solid var(--spot)}td{padding:.42mm 0;vertical-align:top;line-height:1.22}td:first-child{font-weight:700;width:18.5mm;padding-right:1.5mm}tr+tr{border-top:.1mm solid #0004}
.tip{border-left:.9mm solid var(--spot);padding-left:1.8mm}.sign{font:italic 11pt "Segoe Script","Bradley Hand",cursive;margin:1mm 0}.small{position:absolute;left:4.5mm;right:4.5mm;bottom:3mm;margin:0;font-size:5pt;line-height:1.3;opacity:.8}
.front{padding:0}.front>svg{position:absolute;inset:0;width:100%;height:100%}.front img{display:block}
.albion .front{background:#10151d;color:#fff}.albion .front h1{position:absolute;left:4.5mm;right:4.5mm;top:15mm;margin:0;font-size:21pt;line-height:1.02;letter-spacing:-.01em}.albion .front h1.long{font-size:15.5pt}.brand{position:absolute;top:4.2mm;left:4.5mm;right:4.5mm;font-weight:700;font-size:6.6pt;letter-spacing:.22em}.brand i{float:right;font-style:normal;font-weight:400;letter-spacing:.04em}
.albion .art{position:absolute;left:4.5mm;right:4.5mm;top:38mm;height:42.5mm;background:var(--spot);overflow:hidden;border-radius:1mm}.albion .art img{width:100%;height:100%;object-fit:cover}.albion .art svg{width:100%;height:100%}
.line{position:absolute;left:4.5mm;right:4.5mm;top:82.5mm;font-weight:700;font-size:7.6pt}.by{position:absolute;left:4.5mm;bottom:4mm;font-size:6.2pt}
.albion{font-size:7.4pt}.albion h3{font-size:8pt}.albion code{font-size:7.1pt}.magic{font-family:${SLAB}}.magic .panel:not(.front){border-top:3mm solid ${RED};padding-top:3.5mm}.magic h2{color:${RED}}.magic .foot{position:absolute;bottom:2.6mm;left:0;right:0;text-align:center;font-weight:700;font-size:6.6pt;color:${CREAM}}.magic .shot{width:100%;display:block;margin:0 0 1.5mm;border:.5mm solid ${DARK}}
.loose{font:700 6.3pt/1.3 "Courier New",monospace}.loose .art{position:absolute;left:4.5mm;right:4.5mm;top:30.5mm;height:35.5mm;overflow:hidden}.loose .art img{width:100%;height:100%;object-fit:cover}.loose .panel:not(.front){background:repeating-linear-gradient(#0000 0 3.4mm,#2b3a6722 3.4mm 3.5mm),var(--paper)}.loose h2{border-bottom:.5mm solid #2b3a67;padding-bottom:1mm;font-size:10.5pt}.loose h3{color:#2b3a67;font-size:7.2pt}.loose code{font-size:6.3pt}
.paper{font:7pt/1.32 "Bookman Old Style",Georgia,serif}.paper .art{position:absolute;left:7mm;right:7mm;top:37mm;height:38.5mm;overflow:hidden}.paper .art img{width:100%;height:100%;object-fit:cover}.paper .panel:not(.front){padding:6mm 6mm 5mm;box-shadow:inset 0 0 0 2mm var(--paper),inset 0 0 0 2.25mm #c79a3a}.paper h2{font-size:11pt}.paper h3{font-size:7.6pt;color:#b8485a;letter-spacing:.03em}.paper code{font-size:6.4pt}.paper .small{left:6mm;right:6mm;bottom:4.5mm}.paper td:first-child{width:17mm}
.home{font:7pt/3.3mm "Comic Sans MS","Segoe Print","Bradley Hand",cursive;color:#24408e}.home .art{position:absolute;left:8.5mm;right:7.5mm;top:37.3mm;height:36.5mm;overflow:hidden}.home .art img{width:100%;height:100%;object-fit:cover}.home .panel:not(.front){background:repeating-linear-gradient(#0000 0 3.15mm,#9dbfe088 3.15mm 3.3mm),repeating-linear-gradient(90deg,#0000 0 3.15mm,#9dbfe088 3.15mm 3.3mm),var(--paper);padding:6.6mm 5mm 4mm}.home h2,.home h3{text-transform:none;letter-spacing:0;color:var(--spot);text-decoration:underline}.home h2{font-size:10.5pt}.home h3{font-size:8pt}.home table{border-color:#24408e}.home code{color:#1b1b1f}
.lot{font:700 6.5pt/1.34 "Courier New",monospace;color:#1f2a55}.lot .art{position:absolute;left:9mm;right:9mm;top:31mm;height:36mm;overflow:hidden}.lot .art img{width:100%;height:100%;object-fit:cover}.lot .panel:not(.front){background:linear-gradient(90deg,#0000 0 99%,#0001),var(--paper)}.lot h2{font-size:10pt;text-transform:uppercase}.lot h3{letter-spacing:0;font-size:7.4pt}.lot code{font-size:6.5pt}.lot table{border-color:#1f2a55}.lot td:first-child{width:21mm}
.mile{font:6.7pt/1.33 ${SLAB};color:#141a3c}.mile .art{position:absolute;left:8mm;right:8mm;top:36mm;height:37.5mm;overflow:hidden}.mile .art img{width:100%;height:100%;object-fit:cover}.mile .panel:not(.front){border-left:2.4mm solid;border-image:repeating-linear-gradient(#d02c5a 0 4mm,#fff6e4 4mm 8mm,#1d8a99 8mm 12mm,#fff6e4 12mm 16mm) 1;padding:4mm 4mm 3mm 4.5mm}.mile h2{color:#d02c5a;font-size:11pt}.mile h3{color:#1d8a99;font-size:8pt}.mile code{font-size:6.4pt}.mile p{margin:0 0 1.1mm}.mile td:first-child{width:18mm}
.wet{font:6.1pt/1.25 "Courier New",monospace;font-weight:600;color:#111}.wet .art{position:absolute;left:7mm;right:7mm;top:34.500mm;height:41mm;overflow:hidden;transform:rotate(-1.500deg)}.wet .art img{width:100%;height:100%;object-fit:cover;filter:grayscale(1) contrast(1.700) brightness(1.150)}.wet .front svg.tape{position:absolute;inset:0}.wet .panel:not(.front){padding:4.500mm 4.300mm 3mm}.wet h2,.wet h3{font-family:Impact,"Arial Black",sans-serif;font-weight:400;color:#fff;background:#111;display:table;padding:.3mm 1.500mm;text-transform:none;letter-spacing:.02em;border:0}.wet h2{font-size:10pt;transform:rotate(-1deg)}.wet h3{font-size:7.500pt;margin:1.300mm 0 .7mm}.wet p{margin:0 0 .9mm}.wet code{font-size:6pt}.wet td:first-child{width:14mm}.wet table{border-color:#111}.wet .sign{font-style:italic}
.pint{font:6.7pt/1.33 Georgia,serif;color:#3c2413}.pint .art{position:absolute;left:9.5mm;right:9.5mm;top:30.5mm;height:38mm;overflow:hidden;border-radius:1.5mm}.pint .art img{width:100%;height:100%;object-fit:cover}.pint .panel:not(.front){box-shadow:inset 0 0 0 1.4mm var(--paper),inset 0 0 0 1.75mm #9c1f24;padding:5mm 4.8mm 3.5mm}.pint h2,.pint h3{font-family:"Cooper Black",Rockwell,Georgia,serif;color:#9c1f24;text-transform:none;letter-spacing:0}.pint h2{font-size:11pt}.pint h3{font-size:8.5pt}.pint code{font-size:6.4pt}.pint p{margin:0 0 1.1mm}.pint td:first-child{width:17mm}.pint table{border-color:#9c1f24}
.colophon{color:#ddd;text-align:center;font:9pt/1.5 ${SANS};margin:0 0 10mm;padding:0 5mm}
@media screen and (max-width:1750px){main{zoom:1.25}}@media screen and (max-width:1360px){.strip{flex-wrap:wrap;width:132mm;box-shadow:none}main{zoom:1.4}}@media screen and (max-width:800px){.strip{width:66mm}main{zoom:1.3;padding:4mm 0}}
@media print{@page{size:A4 landscape;margin:8mm}body{background:none}main{zoom:1;padding:0;justify-content:flex-start}.strip{box-shadow:none;border:.1mm solid #0005;flex-wrap:nowrap;width:auto}.panel{-webkit-print-color-adjust:exact;print-color-adjust:exact}.colophon{display:none}}`;
// Ship Canal kept the curtains at home: the name is ten little ships.
function fleet() {
  const boat = (c, x, y) => `<g transform="translate(${x} ${y})"><rect x="-3.6" y="-9" width="7.2" height="9" rx=".8" fill="${CREAM}"/><text y="-1.6" text-anchor="middle" font-size="8.4" font-weight="900" fill="${RED}" font-family='${SLAB}'>${c}</text><path d="M-5.2 0H5.2L4 3.4H-4Z" fill="#2447a8"/><path d="M-4.2 3.4H4.2L3.8 4.4H-3.8Z" fill="${RED}"/><circle cx="-2" cy="1.5" r=".55" fill="#fff"/><circle cx="2" cy="1.5" r=".55" fill="#fff"/></g>`;
  const sea = (y, c) => `<path d="M0 ${y} ${Array.from({ length: 12 }, () => 'q2.75 -1.6 5.5 0').join(' ')} V102 H0Z" fill="${c}"/>`;
  return `<svg viewBox="0 0 66 102" aria-hidden="true"><rect width="66" height="102" fill="#f5b75c"/><rect width="66" height="26" fill="#e98a4b"/><circle cx="50" cy="36" r="6" fill="#fff3c4"/>${sea(38, '#3f7fc0')}${[...'SHIP'].map((c, i) => boat(c, 14 + i * 12.6, 36 + (i % 2))).join('')}${sea(39.5, '#336fb2')}${[...'CANAL'].map((c, i) => boat(c, 8.4 + i * 12.3, 55 + (i % 2))).join('')}${sea(58.6, '#245a9c')}</svg>`;
}
// What an inlay tells you to type must be on the Games disc (or, for BASICODE, on Forge).
const GAMES_DISC = ['games', 'forge'].map((d) => fs.readFileSync(path.join(ROOT, 'discs', d + '.afd')).toString('latin1')).join('');
function leaflet(g) {
  for (const p of g.panels) for (const [, n] of p.matchAll(/LOAD "([^"]+)"/g)) if (!GAMES_DISC.includes(n.padEnd(12))) throw new Error(`${g.file}: there is no ${n} on the disc`);
  const albion = g.house === 'albion', loose = g.house === 'loose', paper = g.house === 'paper', home = g.house === 'home', lot = g.house === 'lot', mile = g.house === 'mile', pint = g.house === 'pint', wet = g.house === 'wet', photo = g.front && `<img src="screens/${g.front}-plate.png" alt="${g.title} on the screen of the Aurora">`;
  if (g.front && !fs.existsSync(path.join(OUT, 'screens', g.front + '-plate.png'))) throw new Error('no photograph for ' + g.file + ': use --pictures');
  const front = wet ? `<section class="panel front">${xerox(g)}<div class="art">${photo}</div></section>` : pint ? `<section class="panel front">${beermat(g)}<div class="art">${photo}</div></section>` : mile ? `<section class="panel front">${deckchair(g)}<div class="art">${photo}</div></section>` : lot ? `<section class="panel front">${lotlabel(g)}<div class="art">${photo}</div></section>` : home ? `<section class="panel front">${exercise(g)}<div class="art">${photo}</div></section>` : paper ? `<section class="panel front">${pattern(g)}<div class="art">${photo}</div></section>` : loose ? `<section class="panel front">${timecard(g)}<div class="art">${photo}</div></section>` : albion ? `<section class="panel front"><svg viewBox="0 0 66 102" aria-hidden="true">${lines(66, 30, g.title.length)}</svg><div class="brand">ALBION MICRO<i>${g.year}</i></div><h1${g.title.length > 14 ? ' class="long"' : ''}>${g.title}</h1><div class="art">${photo || g.drawing}</div><div class="line">${g.line}</div><div class="by">by ${g.by}<br>for the Albion Aurora</div></section>`
    : `<section class="panel front">${g.ship ? fleet() : g.shop ? chippy() : stage(66, 102, g.rows, g.rows.length > 1 ? 8 : 10, { line: g.line, guest: g.guest })}${g.ship || g.shop ? `<div class="line" style="top:${g.shop ? 88.9 : 72}mm;color:${CREAM};text-align:center">${g.line}</div>` : ''}<div class="foot">MANCHESTER MAGIC<br>for the Albion Aurora</div></section>`;
  const inner = g.panels.map((p, i) => `<section class="panel">${g.house === 'magic' && i === 1 ? `<img class="shot" src="screens/${g.front}-plate.png" alt="${g.title} on the screen of the Aurora">` : ''}${p}</section>`).join('');
  const html = `<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${g.title}: the ${g.panels.length > 2 ? 'inlay' : 'card'}</title><style>:root{--spot:${g.house === 'magic' ? RED : g.spot};--paper:${wet ? '#eef25c' : pint ? '#f3e6c8' : mile ? '#fff6e4' : lot ? '#f2ecdc' : home ? '#fbfaf3' : loose ? '#f3e4bd' : paper ? '#f4eedb' : albion ? '#f7f2e6' : CREAM}}${CSS}</style></head><body><main class="${g.house}"><div class="strip">${front}${inner}</div></main><p class="colophon">The Albion Aurora, Albion Micro, Manchester Magic, Loose Ends, Halliwell &amp; Daughter, Golden Mile Software, Two Pint Software and Wet Weekend never existed. The program does: you can play it in the emulator.</p></body></html>\n`;
  fs.writeFileSync(path.join(OUT, g.file + '.html'), html); return g.file;
}
module.exports = { leaflet, PICTURES };
if (require.main === module) (async () => { if (process.argv.includes('--pictures')) await pictures(process.argv[process.argv.indexOf('--pictures') + 1]); console.log('manual/: ' + GAMES.map(leaflet).join(', ')); })().catch((e) => { console.error(e.message); process.exitCode = 1; });
