// The two houses, in print: Albion Micro (dark sky, five fine lines, plain
// letters) and Manchester Magic (a stage: curtains, bulbs, playing cards and
// Stanley's hat). Used by tools/leaflets.js.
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
module.exports = { exercise, pattern, timecard, lines, stage, hat, cards, bulbs, RED, DEEP, GOLD, CREAM, DARK, NORTH };
