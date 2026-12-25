// The two houses, in print: Albion Micro (dark sky, five fine lines, plain
// letters) and Manchester Magic (a stage: curtains, bulbs, playing cards and
// Stanley's hat; Chip Shop Panic has its own shop front). Used by tools/leaflets.js.
'use strict';
const { NORTH } = require('./manual-ink.js');
const RED = '#b3202c', DEEP = '#7d1220', GOLD = '#f0b93a', CREAM = '#f8f0dc', DARK = '#17131a';
const f = (n) => +n.toFixed(2);

// Five lines in the colours of the machine, over the whole width.
const lines = (w, y, k = 0) => NORTH.map((c, i) => { let d = ''; for (let x = -2; x <= w + 2; x += 3) d += `${d ? 'L' : 'M'}${x} ${f(y + i * 2 + Math.sin(x / 15 + k + i * 0.25) * 2.6)}`; return `<path d="${d}" fill="none" stroke="${c}" stroke-width="1.1"/>`; }).join('');

// The name on playing cards, each a little crooked. One row for every word group.
function cards(rows, w, top, size) {
  let s = '', n = 0;
  rows.forEach((row, r) => {
    const step = Math.min(size, (w - 6) / row.length), cw = step * 0.9, ch = step * 1.28, x0 = (w - step * row.length) / 2;
    [...row].forEach((c, i) => { if (c === ' ') return; const red = n++ % 2, x = x0 + i * step + step / 2, y = top + r * (size * 1.5) + ch / 2;
      s += `<g transform="translate(${f(x)} ${f(y)}) rotate(${[-4, 3, -2, 5, -5, 2][n % 6]})"><rect x="${f(-cw / 2)}" y="${f(-ch / 2)}" width="${f(cw)}" height="${f(ch)}" rx="${f(step * 0.09)}" fill="${red ? RED : '#fff'}" stroke="${DARK}" stroke-width=".35"/><text y="${f(step * 0.34)}" text-anchor="middle" font-size="${f(step * 0.96)}" font-weight="900" fill="${red ? '#fff' : DARK}" font-family="Rockwell,'Roboto Slab',Georgia,serif">${c}</text></g>`; });
  });
  return s;
}
const bulbs = (x, y, w, h) => { let s = ''; const dot = (a, b, i) => { s += `<circle cx="${f(a)}" cy="${f(b)}" r=".95" fill="${i % 2 ? GOLD : '#fff3c4'}" stroke="${DEEP}" stroke-width=".2"/>`; }; const nx = Math.round(w / 3.6), ny = Math.round(h / 3.6);
  for (let i = 0; i <= nx; i++) { dot(x + i * w / nx, y, i); dot(x + i * w / nx, y + h, i + 1); } for (let i = 1; i < ny; i++) { dot(x, y + i * h / ny, i); dot(x + w, y + i * h / ny, i + 1); } return s; };
// The hat with the wand against it; the brim is 20 wide.
const hat = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-6.6 -11 L-5.6 0 Q0 1.6 5.6 0 L6.6 -11 Z" fill="${DARK}"/><path d="M-6.15 -5.6 L-5.75 -2.2 Q0 -.8 5.75 -2.2 L6.15 -5.6 Q0 -4.2 -6.15 -5.6Z" fill="${RED}"/><ellipse cx="0" cy="-11" rx="10" ry="2.3" fill="#2b2530" stroke="#5d5366" stroke-width=".3"/><ellipse cx="0" cy="-11" rx="6.3" ry="1.3" fill="#000"/><path d="M8 .8 L14.5 -12.5" stroke="${DARK}" stroke-width="1.3"/><path d="M13.7 -10.9 L14.5 -12.5" stroke="#fff" stroke-width="1.3"/><path d="M15.4 -17.4l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z" fill="${GOLD}"/></g>`;
// The whole stage, w x h, with a drawing coming out of the hat.
function stage(w, h, rows, size, { top = 13, line = '', guest = '' } = {}) {
  const folds = (x0, dir) => Array.from({ length: 5 }, (_, i) => `<path d="M${f(x0 + dir * i * w * 0.026)} 0 q${f(dir * 1.6)} ${h / 2} 0 ${h * 0.86} h${f(dir * w * 0.026)} q${f(dir * 1.6)} ${-h / 2} 0 ${-h * 0.86}z" fill="${i % 2 ? RED : DEEP}"/>`).join('');
  const drape = Array.from({ length: 7 }, (_, i) => `<path d="M${f(i * w / 7)} 0 h${f(w / 7)} q${f(-w / 14)} ${f(h * 0.11)} ${f(-w / 7)} 0z" fill="${i % 2 ? RED : '#c93340'}" stroke="${GOLD}" stroke-width=".5"/>`).join('');
  const box = rows.length * size * 1.5 + 4;
  return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><rect width="${w}" height="${h}" fill="#241a2e"/><path d="M${w * 0.5} 0 L${w * 0.12} ${h * 0.9} H${w * 0.88}Z" fill="#4a3658"/><rect y="${h * 0.86}" width="${w}" height="${h * 0.14}" fill="#8a5a2c"/>` +
    Array.from({ length: 6 }, (_, i) => `<path d="M0 ${f(h * (0.86 + i * 0.024))}H${w}" stroke="#5d3a1a" stroke-width=".3"/>`).join('') + folds(0, 1) + folds(w, -1) + drape +
    `<rect x="${f(w * 0.1)}" y="${top}" width="${f(w * 0.8)}" height="${f(box)}" rx="1.5" fill="${DARK}"/>` + cards(rows, w * 0.78, 0, size).replace(/^/, `<g transform="translate(${f(w * 0.11)} ${top + 2.6})">`) + '</g>' + bulbs(w * 0.1, top, w * 0.8, box) +
    guest + hat(w * 0.46, h * 0.91, w / 66) + (line ? `<text x="${w / 2}" y="${f(top + box + w * 0.115)}" text-anchor="middle" font-size="${f(w * 0.056)}" font-weight="700" fill="${CREAM}" font-family="Rockwell,'Roboto Slab',Georgia,serif">${line}</text>` : '') + '</svg>';
}
// Chip Shop Panic: no stage, but the shop itself, on a wet Friday night.
function chippy() {
  const R = 'font-family="Rockwell,\'Roboto Slab\',Georgia,serif" font-weight="900" text-anchor="middle"', BLUE = '#1c4fa0';
  const tube = (t, y, size, c, w) => `<g ${R} font-size="${size}" fill="none" stroke-linejoin="round"><text x="33" y="${y}" stroke="${c}" stroke-width="2.6" opacity=".22">${t}</text><text x="33" y="${y}" stroke="${c}" stroke-width="1.3">${t}</text><text x="33" y="${y}" stroke="#fff" stroke-width=".45">${t}</text></g>`.replace(/<text /g, `<text textLength="${w}" lengthAdjust="spacingAndGlyphs" `);
  let bricks = ''; for (let r = 0; r < 24; r++) for (let c = -1; c < 11; c++) bricks += `<rect x="${f(c * 6.4 + (r & 1 ? 3.2 : 0))}" y="${f(44 + r * 2.1)}" width="6" height="1.75" fill="${['#8a4526', '#94502d', '#7e3d22'][(r * 7 + c * 5 + 99) % 3]}"/>`;
  let awning = ''; for (let i = 0; i < 11; i++) awning += `<path d="M${6 * i} 39h6v8.5a3 3 0 0 1-6 0z" fill="${i % 2 ? CREAM : RED}"/>`;
  let tiles = ''; for (let i = 0; i < 9; i++) for (let r = 0; r < 2; r++) tiles += `<rect x="${f(4 + i * 4.05)}" y="${f(80 + r * 3.6)}" width="3.8" height="3.35" fill="${(i + r) % 2 ? '#fff' : BLUE}"/>`;
  const chip = (x, h, a) => `<rect x="${x}" y="${-h}" width="1.9" height="13" rx=".3" fill="${GOLD}" stroke="#a9741a" stroke-width=".25" transform="rotate(${a})"/>`;
  return `<svg viewBox="0 0 66 102" aria-hidden="true"><rect width="66" height="102" fill="#10163a"/>${tube('CHIP SHOP', 16, 10.5, '#4fd9ea', 54)}${tube('PANIC!', 32, 17, '#ff5fae', 54)}<path d="M14 35v4M52 35v4" stroke="#555" stroke-width=".8"/>`
    + `<g><rect y="44" width="66" height="51" fill="#4c2413"/>${bricks}</g><rect x="4" y="52" width="36.6" height="27" fill="#ffd75e" stroke="${CREAM}" stroke-width="1"/><path d="M4.5 61h13M27 61h13" stroke="#a9741a" stroke-width=".7"/>`
    + `<g fill="${BLUE}"><rect x="6.5" y="56.5" width="2.6" height="4.2" rx=".5"/><rect x="33" y="56.5" width="2.6" height="4.2" rx=".5"/></g><g fill="${RED}"><rect x="11" y="56.5" width="2.6" height="4.2" rx=".5"/><rect x="29" y="56.5" width="2.6" height="4.2" rx=".5"/></g>`
    + `<g transform="translate(21.5 73)">${chip(-6.5, 13, -14)}${chip(-3.8, 16, -8)}${chip(-1.2, 14, -2)}${chip(1.4, 17, 4)}${chip(4, 14, 11)}<path d="M-8.4 -5.4 L-6 6 H6 L8.4 -5.4 Q0 -2.2 -8.4 -5.4Z" fill="#fff" stroke="#998" stroke-width=".3"/><path d="M-5.6 -.6H-1M-5 1.2H2M-4.6 3H-.4M1 -.6H5.4M3 3H4.8" stroke="#aaa" stroke-width=".4"/></g>`
    + `<rect x="3" y="78.5" width="38.6" height="1.6" fill="#c9ccd2"/>${tiles}<rect x="3" y="87.2" width="38.6" height="1" fill="${DARK}"/><rect x="45.5" y="55" width="14" height="33.4" fill="#f59a2c" stroke="${CREAM}" stroke-width="1"/><path d="M45.5 88.4L52 80H59.5V88.4Z" fill="#a9561a"/>`
    + `<g transform="translate(52.5 88.2)"><ellipse cx="0" cy="-15.6" rx="2.9" ry="3.1" fill="#e7b08a"/><path d="M-3.3 -16.6q.3-3.4 3.4-3.4t3.5 3.4l-7.8.6z" fill="#4a4f57"/><path d="M-3.9 0 L-3.3 -10.8 Q0 -13.6 3.3 -10.8 L3.9 0Z" fill="#1f5a3c"/><path d="M-.1 -11.6V0" stroke="${DARK}" stroke-width=".3"/></g>`
    + `<rect y="88.4" width="66" height="13.6" fill="#343942"/><path d="M0 88.4H66" stroke="#7d8590" stroke-width=".6"/><path d="M6 90.4h33l5 11.6H1z" fill="#ffd75e" opacity=".16"/>${awning}<path d="M0 39H66" stroke="${DARK}" stroke-width=".8"/></svg>`;
}
// Loose Ends of Oldham: the card you put in the clock at the gate. Somebody
// has not clocked out yet.
function timecard(g) {
  const T = 'font-family="Courier New,monospace" font-weight="700"', INK = '#2b3a67', RED = '#a3301f';
  const days = [['MON', '10.30', '6.00'], ['TUE', '10.30', '6.01'], ['WED', '10.29', '6.00'], ['THU', '10.31', '6.02'], ['FRI', '10.30', '']];
  const row = ([d, a, b], i) => { const y = 75.6 + i * 3.5; return `<path d="M4.5 ${y + 1}H61.5" stroke="${INK}" stroke-width=".12"/><text x="6" y="${y}" font-size="2.7" ${T} fill="${INK}">${d}</text><text x="25" y="${y - 0.2}" font-size="3" ${T} fill="${INK}" transform="rotate(${[-2, 1, -1, 2, 0][i]} 25 ${y})">${a}</text><text x="45" y="${y}" font-size="3" ${T} fill="${RED}" transform="rotate(${[1, -2, 2, -1, 0][i]} 45 ${y})">${b}</text>`; };
  return `<svg viewBox="0 0 66 102" aria-hidden="true"><rect width="66" height="102" fill="#4a5a52"/><path d="M2 2H57L64 9V100H2Z" fill="#ecd7a4"/><circle cx="33" cy="6" r="1.7" fill="#4a5a52"/>`
    + `<text x="4.5" y="12.5" font-size="3.1" ${T} fill="${INK}">LOOSE ENDS, OLDHAM</text><text x="61.5" y="12.5" text-anchor="end" font-size="3.1" ${T} fill="${INK}">No. ${g.year}</text><path d="M4.5 14.4H61.5" stroke="${INK}" stroke-width=".5"/>`
    + `<text x="4.5" y="18" font-size="2.2" ${T} fill="${INK}">NAME</text><text x="33" y="27" text-anchor="middle" font-size="9.6" ${T} fill="${RED}" textLength="57" lengthAdjust="spacingAndGlyphs">${g.title.toUpperCase()}</text><path d="M4.5 29.4H61.5" stroke="${INK}" stroke-width=".2"/>`
    + `<rect x="4.5" y="67.6" width="57" height="4.2" fill="${INK}"/><text x="6" y="70.7" font-size="2.7" ${T} fill="#ecd7a4">DAY</text><text x="25" y="70.7" font-size="2.7" ${T} fill="#ecd7a4">IN</text><text x="45" y="70.7" font-size="2.7" ${T} fill="#ecd7a4">OUT</text>${days.map(row).join('')}`
    + `<path d="M23 71.8V91M43 71.8V91" stroke="${INK}" stroke-width=".12"/><text x="4.5" y="94.6" font-size="2.6" ${T} fill="${INK}">${g.line.replace('&rsquo;', '\u2019')}</text><text x="4.5" y="98" font-size="2.3" ${T} fill="${INK}">by ${g.by}, for the Albion Aurora</text></svg>`;
}
// Halliwell & Daughter of Darwen: a page from the pattern book. The paper is
// their own, number 1862, and the photograph is pasted in as a sample.
function pattern(g) {
  const DEEP = '#1f5a3c', MID = '#2f7a52', PALE = '#e9dfc3', GOLD = '#c79a3a', ROSE = '#b8485a', SERIF = "font-family=\"'Bookman Old Style',Georgia,serif\"";
  const petals = (n, r, w, c) => Array.from({ length: n }, (_, i) => `<ellipse cx="0" cy="${-r * 0.62}" rx="${w}" ry="${r * 0.42}" fill="${c}" transform="rotate(${i * 360 / n})"/>`).join('');
  const motif = `<g id="m">${[-1, 1].map((s) => `<path d="M0 11C${s * 7} 9 ${s * 8} 2 ${s * 3.4} -1M0 11C${s * 3} 14 ${s * 8} 14 ${s * 8.5} 10" fill="none" stroke="${MID}" stroke-width=".9"/><path d="M${s * 6.3} 5C${s * 10} 4 ${s * 10} -1 ${s * 8} -3C${s * 5} -1 ${s * 5} 3 ${s * 6.3} 5Z" fill="${MID}"/>`).join('')}<g transform="translate(0 -2)">${petals(10, 6, 1.25, ROSE)}${petals(10, 3.8, 0.8, PALE)}<circle r="1.3" fill="${GOLD}"/></g></g>`;
  let paper = ''; for (let r = -1; r < 6; r++) for (let c = -1; c < 4; c++) paper += `<use href="#m" x="${c * 22 + (r & 1 ? 11 : 0) + 11}" y="${r * 21 + 9}"/>`;
  return `<svg viewBox="0 0 66 102" aria-hidden="true"><defs>${motif}</defs><rect width="66" height="102" fill="${DEEP}"/>${paper}`
    + `<rect x="7" y="9" width="52" height="22" fill="${PALE}"/><rect x="8" y="10" width="50" height="20" fill="none" stroke="${GOLD}" stroke-width=".4"/><text x="33" y="20" text-anchor="middle" font-size="6.9" ${SERIF} font-weight="700" fill="${DEEP}">${g.title}</text><text x="33" y="26" text-anchor="middle" font-size="2.7" ${SERIF} font-style="italic" fill="${ROSE}">${g.line}</text>`
    + `<rect x="5.6" y="35.6" width="54.8" height="41.3" fill="${PALE}"/><path d="M4 39L11 34M62 39L55 34M4 73L11 78.500M62 73L55 78.500" stroke="${GOLD}" stroke-width="2.200" opacity=".85"/>`
    + `<rect x="7" y="82" width="52" height="14" fill="${PALE}"/><rect x="8" y="83" width="50" height="12" fill="none" stroke="${GOLD}" stroke-width=".3"/><text x="33" y="88" text-anchor="middle" font-size="3.6" ${SERIF} font-weight="700" fill="${DEEP}">Halliwell &amp; Daughter</text><text x="33" y="92.6" text-anchor="middle" font-size="1.95" ${SERIF} fill="${DEEP}">Darwen. Pattern no. 1862, for the Albion Aurora</text></svg>`;
}
// Keith Openshaw, aged 14: a page from an exercise book, and four felt tips.
function exercise(g) {
  const G = '#1f8a3a', INK = '#24408e', HAND = "font-family=\"'Comic Sans MS','Segoe Print','Bradley Hand',cursive\""; let sq = '';
  for (let x = 0; x <= 66; x += 3.3) sq += `<path d="M${f(x)} 0V102" stroke="#9dbfe0" stroke-width=".14"/>`; for (let y = 0; y <= 102; y += 3.3) sq += `<path d="M0 ${f(y)}H66" stroke="#9dbfe0" stroke-width=".14"/>`;
  const box = (x, y, c, hatch) => { let s = `<path d="M${x} ${y}l10 -.4 .3 10.100 -10.400 .3z" fill="none" stroke="${c}" stroke-width=".9" stroke-linejoin="round"/>`; for (let i = 1; i < hatch; i++) s += `<path d="M${f(x + 0.4)} ${f(y + i * 10 / hatch)}L${f(x + 9.800)} ${f(y + i * 10 / hatch - 0.9)}" stroke="${c}" stroke-width=".95"/>`; return s; };
  return `<svg viewBox="0 0 66 102" aria-hidden="true"><rect width="66" height="102" fill="#fbfaf3"/>${sq}<path d="M9.900 0V102" stroke="#d9606a" stroke-width=".25"/>`
    + `<g transform="rotate(-3 33 15)"><text x="37" y="15" text-anchor="middle" font-size="12.500" font-weight="700" ${HAND} fill="${G}" textLength="28">AND</text><text x="37" y="27.500" text-anchor="middle" font-size="12.500" font-weight="700" ${HAND} fill="#1b1b1f" textLength="44">NOW?</text><path d="M15 30.500q11 -1.600 22 0t22 -.8" fill="none" stroke="#c8322b" stroke-width=".8"/></g>`
    + `<rect x="7.500" y="36.300" width="52" height="38.500" fill="#fff" stroke="#0003" stroke-width=".2"/><path d="M29 34.600l9 -.4v3.600l-9 .4z" fill="#e8d98a" opacity=".85"/><path d="M28 73.500l10 .3v3.400l-10 -.3z" fill="#e8d98a" opacity=".85"/>`
    + `${box(14, 80, G, 9)}${box(41, 80, '#1b1b1f', 13)}<text x="24.800" y="87" font-size="2.900" ${HAND} fill="${INK}">\u2190 you</text><text x="40" y="87" text-anchor="end" font-size="2.900" ${HAND} fill="${INK}"></text><text x="52.800" y="87" font-size="2.900" ${HAND} fill="${INK}">\u2190 him</text>`
    + `<text x="36" y="97.500" text-anchor="middle" font-size="3.300" ${HAND} fill="${INK}">by K. Openshaw, aged 14</text></svg>`;
}
// The Last One Out: a brown label with a string, as the liquidator tied to everything.
function lotlabel(g) {
  const SLAB = 'Rockwell,"Roboto Slab",Georgia,serif';
  const T = "font-family='Courier New,monospace' font-weight='700'", rule = (y) => `<path d="M9 ${y}H57" stroke="#2a2018" stroke-width=".2" stroke-dasharray=".5 .5"/>`;
  return `<svg viewBox="0 0 66 102" aria-hidden="true"><rect width="66" height="102" fill="#3d4148"/><path d="M12 3H54L62 12V98H4V12Z" fill="#c9a26b"/><path d="M12 3H54L62 12V98H4V12Z" fill="none" stroke="#8a6a3c" stroke-width=".4"/><circle cx="33" cy="9" r="4" fill="#a63a2a"/><circle cx="33" cy="9" r="1.900" fill="#3d4148"/><path d="M33 9C30 4 24 5 19 0M33 9C35 4 40 4 43 0" fill="none" stroke="#efe6d2" stroke-width=".7"/>`
    + `<text x="9" y="19.500" font-size="2.900" font-family='${SLAB}' fill="#2a2018">IN LIQUIDATION</text><text x="57" y="19.500" text-anchor="end" font-size="2.900" font-family='${SLAB}' fill="#2a2018">LOT No.</text>${rule(27)}<text x="9" y="26" font-size="3.600" ${T} fill="#1f2a55">ALBION MICRO LTD</text><text x="57" y="26" text-anchor="end" font-size="3.600" ${T} fill="#1f2a55">none</text>`
    + `<rect x="8" y="30" width="50" height="38" fill="#efe6d2"/><text x="33" y="75.500" text-anchor="middle" font-size="5" textLength="48" ${T} fill="#1f2a55">THE LAST ONE OUT</text>${rule(77)}<text x="9" y="81.500" font-size="3" ${T} fill="#1f2a55">1 cassette. Not for sale</text>${rule(83)}<text x="9" y="87.500" font-size="3" ${T} fill="#1f2a55">by M. Doyle</text>${rule(89)}<g transform="rotate(-9 44 87)" opacity=".75"><rect x="30" y="84" width="27" height="7.600" fill="none" stroke="#a63a2a" stroke-width=".7"/><text x="43.500" y="89.500" text-anchor="middle" font-size="4.300" font-weight="700" font-family='${SLAB}' fill="#a63a2a">CLAIMED</text></g><text x="9" y="95" font-size="2.600" font-family='${SLAB}' fill="#2a2018">for the Albion Aurora</text></svg>`;
}
// Golden Mile Software of Blackpool: a deckchair, and over it a sign full of bulbs.
function deckchair(g) {
  const SLAB = 'Rockwell,"Roboto Slab",Georgia,serif', ROCK = '#d02c5a', SEA = '#1d8a99', T = `font-family='${SLAB}' font-weight="900" text-anchor="middle"`; let s = '';
  for (let i = 0; i < 11; i++) s += `<rect x="${i * 6}" width="6" height="102" fill="${[ROCK, '#fff6e4', SEA, '#fff6e4'][i % 4]}"/>`; for (let y = 1; y < 102; y += 1.4) s += `<path d="M0 ${f(y)}H66" stroke="#000" stroke-width=".15" opacity=".12"/>`;
  const W = 9, bulb = (x, y, i) => `<circle cx="${f(x)}" cy="${f(y)}" r="1.25" fill="${['#ffe27a', '#fff', '#ffb43c'][i % 3]}" stroke="#7a4a10" stroke-width=".2"/>`; let ring = '', k = 0; const X0 = 5, X1 = 61, Y0 = 6, Y1 = 77;
  for (let i = 0; i < 16; i++) ring += bulb(X0 + i * (X1 - X0) / 16, Y0, k++); for (let i = 0; i < 20; i++) ring += bulb(X1, Y0 + i * (Y1 - Y0) / 20, k++); for (let i = 0; i < 16; i++) ring += bulb(X1 - i * (X1 - X0) / 16, Y1, k++); for (let i = 0; i < 20; i++) ring += bulb(X0, Y1 - i * (Y1 - Y0) / 20, k++);
  return `<svg viewBox="0 0 66 102" aria-hidden="true">${s}<rect x="2.4" y="3.4" width="61.2" height="76.2" rx="3" fill="#8c1838"/><rect x="7.4" y="8.4" width="51.2" height="66.2" rx="1" fill="#141a3c"/>${ring}<g ${T} fill="#ffe27a"><text x="33" y="20" font-size="11" textLength="30">NINE</text><text x="33" y="32" font-size="11.5" textLength="45">TABLES</text></g><rect x="8" y="83.500" width="50" height="14.500" rx="1.2" fill="#fff6e4" stroke="${ROCK}" stroke-width=".7"/><g ${T}><text x="33" y="89" font-size="3.300" textLength="44" lengthAdjust="spacingAndGlyphs" fill="${ROCK}">${g.line}</text><text x="33" y="92.800" font-size="2.300" textLength="44" lengthAdjust="spacingAndGlyphs" fill="#141a3c">GOLDEN MILE SOFTWARE, BLACKPOOL</text><text x="33" y="96" font-size="2.300" font-weight="400" fill="#141a3c">for the Albion Aurora</text></g></svg>`;
}
// Two Pint Software of Wigan: a beer mat on a table that has seen a few glasses.
function beermat(g) {
  const RED = '#9c1f24', T = `font-family='"Cooper Black",Rockwell,Georgia,serif' font-weight="900" text-anchor="middle"`; let wood = '';
  for (let i = 0; i < 6; i++) { wood += `<rect y="${i * 17}" width="66" height="17" fill="${['#6b3f1d', '#744621', '#623819'][i % 3]}"/><path d="M0 ${i * 17}H66" stroke="#2c170a" stroke-width=".5"/>`; for (let k = 0; k < 5; k++) wood += `<path d="M0 ${f(i * 17 + 3 + k * 2.900)}q16 ${(k * 7 + i * 3) % 5 - 2} 33 0t33 0" fill="none" stroke="#2c170a" stroke-width=".16" opacity=".5"/>`; }
  const ring = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#e9c48a" stroke-width="1.1" opacity=".2"/><circle cx="${x}" cy="${y}" r="${r - 1.1}" fill="none" stroke="#1d0e05" stroke-width=".5" opacity=".35"/>`;
  return `<svg viewBox="0 0 66 102" aria-hidden="true">${wood}${ring(58, 9, 13)}${ring(9, 95, 15)}${ring(51, 98, 13)}<rect x="4" y="7" width="59" height="85" rx="6" fill="#0006"/><rect x="3.500" y="6" width="59" height="85" rx="6" fill="#f3e6c8"/><rect x="5.500" y="8" width="55" height="81" rx="4.500" fill="none" stroke="${RED}" stroke-width="1.100"/><rect x="7.300" y="9.800" width="51.400" height="77.400" rx="3.300" fill="none" stroke="${RED}" stroke-width=".35"/>`
    + `<g ${T}><text x="33" y="27" font-size="13" textLength="46" lengthAdjust="spacingAndGlyphs" fill="${RED}">LOCK-IN</text><text x="33" y="16" font-size="2.900" fill="#3c2413">TWO PINT SOFTWARE</text><text x="33" y="75.500" font-size="3.300" textLength="42" lengthAdjust="spacingAndGlyphs" fill="${RED}">${g.line}</text><text x="33" y="80" font-size="2.500" font-weight="400" fill="#3c2413">for the Albion Aurora</text><text x="33" y="84.500" font-size="2.300" font-weight="400" fill="#3c2413">Please put your glass on something else</text></g></svg>`;
}
// Wet Weekend of Rochdale: scissors, glue, the brightest paper there was, and the
// photocopier of the school.
function xerox(g) {
  let q = 41; const rnd = (n) => { q = (q * 1103515245 + 12345) & 0x7fffffff; return (q >> 12) % n; }, FONTS = ['Impact,sans-serif', 'Rockwell,Georgia,serif', '"Courier New",monospace', '"Arial Black",Arial,sans-serif', 'Georgia,serif']; let s = '';
  for (let i = 0; i < 260; i++) s += `<circle cx="${rnd(660) / 10}" cy="${rnd(1020) / 10}" r="${f(0.05 + rnd(14) / 100)}" fill="#111" opacity=".6"/>`; s += '<path d="M0 0H66V1.600L40 .9 12 2 0 1.200z" fill="#111" opacity=".85"/><path d="M0 0H1.500L.8 40 1.700 102H0z" fill="#111" opacity=".8"/>';
  const cut = (t, x0, y, w, h) => [...t].map((c, i) => { const x = x0 + i * w, a = rnd(17) - 8, dark = rnd(5) < 2, d = () => (rnd(9) - 4) / 10; return `<g transform="rotate(${a} ${f(x + w / 2)} ${y})"><path d="M${f(x + d())} ${f(y - h / 2 + d())}L${f(x + w - 0.3 + d())} ${f(y - h / 2 + d())}L${f(x + w - 0.3 + d())} ${f(y + h / 2 + d())}L${f(x + d())} ${f(y + h / 2 + d())}z" fill="${dark ? '#111' : '#fff'}" stroke="#111" stroke-width=".35"/><text x="${f(x + w / 2 - 0.15)}" y="${f(y + h * 0.31)}" text-anchor="middle" font-family='${FONTS[rnd(5)]}' font-weight="900" font-size="${f(h * 0.86)}" fill="${dark ? '#fff' : '#111'}">${c}</text></g>`; }).join('');
  s += cut('INVADER', 6, 12, 7.8, 10) + cut('OVERDRIVE', 3.2, 24.5, 6.7, 10.5); const tape = (x, y, a) => `<rect x="${x - 6}" y="${y - 1.800}" width="12" height="3.600" fill="#fff" opacity=".7" stroke="#111" stroke-width=".15" transform="rotate(${a} ${x} ${y})"/>`;
  return `<svg viewBox="0 0 66 102" aria-hidden="true">${s}<rect x="5" y="33" width="56.500" height="45" fill="#111" transform="rotate(-1.500 33 55)"/><g font-family='"Courier New",monospace' font-weight="700" fill="#111"><g transform="rotate(1 33 85)"><rect x="4" y="81.500" width="58" height="6" fill="#fff" stroke="#111" stroke-width=".25"/><text x="33" y="85.700" text-anchor="middle" font-size="3.300" textLength="54" lengthAdjust="spacingAndGlyphs">${g.line}</text></g><text x="5" y="93" font-size="3">WET WEEKEND, Rochdale</text><text x="5" y="97" font-size="2.500">for the Albion Aurora. &#163;1.50 or a swap</text></g></svg>`
    + `<svg class="tape" viewBox="0 0 66 102" aria-hidden="true">${tape(8, 35, -40)}${tape(59, 33.500, 38)}${tape(9, 77, 35)}</svg>`;
}
module.exports = { xerox, beermat, deckchair, lotlabel, exercise, pattern, timecard, lines, stage, chippy, hat, cards, bulbs, RED, DEEP, GOLD, CREAM, DARK, NORTH };
