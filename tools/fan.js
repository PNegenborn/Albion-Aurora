// Makes manual/fathers-computer.html: the history of the Aurora as told by
// Jonathan Sugden of Halifax. The story is manual/text/fathers-computer.txt;
// the headings are in the Aurora's own letters, out of the ROM's font.
// Usage: node tools/fan.js        (node tools/train.js dir makes the two photographs of the train)
'use strict';
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), at = (...p) => path.join(root, ...p);
const { LISTING } = require('./train-listing.js');
const font = fs.readFileSync(at('rom', 'font7.bin'));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// Rows 0-6 are bits 7-2 of a letter's seven bytes; row 7 is in bits 1-0 of the
// first three, as font_row in rom/aurora.asm unpacks it.
const row = (c, y) => { const b = (c.charCodeAt(0) - 32) * 7; return y < 7 ? font[b + y] & 252 : (font[b] & 3) << 6 | (font[b + 1] & 3) << 4 | (font[b + 2] & 3) << 2; };
// a line of text, seven dots to a letter, as one path
function letters(text) {
  let d = '';
  [...text].forEach((c, i) => { for (let y = 0; y < 8; y++) { const b = row(c, y); for (let x = 0; x < 8; x++) if (b & 128 >> x) { let n = 1; while (x + n < 8 && b & 128 >> (x + n)) n++; d += `M${i * 7 + x} ${y}h${n}v1h-${n}z`; x += n; } } });
  return `<svg viewBox="0 0 ${text.length * 7} 8" style="width:${text.length * .875}em" aria-hidden="true"><path d="${d}" fill="currentColor"/></svg>`;
}
const heading = (n, t) => `<h2 id="l${n}"><span class="n" aria-hidden="true">${letters(String(n))}</span><span class="v">${esc(t)}</span><span class="w" aria-hidden="true">${t.replace(/’/g, "'").split(' ').map(letters).join(' ')}</span></h2>`;
const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>').replace(/`(.+?)`/g, '<code>$1</code>').replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2">$1</a>');
const shot = (file, alt, cap, w = 1800, h = 1350) => `<figure><img src="screens/${file}" alt="${alt}" width="${w}" height="${h}" loading="lazy"><figcaption>${cap}</figcaption></figure>`;
const FIGS = {
  front: '',
  fox: shot('borealis-plate.png', 'Borealis: a fox in the snow at night, catching falling stars', 'Borealis, with the fox at the speed that Kevin meant.'),
  listing: `<figure class="paper listing"><pre>${LISTING.trim().split('\n').map((l) => `<span>${esc(l)}</span>`).join('')}</pre><figcaption>It still works. Type it in on an Aurora, or copy it and press Ctrl+V there. Then RUN, and stop it with a key.</figcaption></figure>`,
  bug: shot('train-seven.png', 'The train on its viaduct. At the right-hand edge a strip of eight dots is missing', 'November 1984. Look at the right-hand edge: the last eight dots of the train, and of the viaduct.', 960, 720),
  letter: `<figure class="paper sheet"><p class="head"><b>AURORA</b> <span>Albion Micro Ltd, Albion Works, Pollard Street, Manchester</span></p><p class="r">19 December 1984</p><p>Dear Mr. Sugden,</p><p>You are right and the chip is wrong. When the picture has been moved by seven, the last tile on the right is not fetched. The mistake is mine and nobody else’s, and I am sorry.</p><p>The enclosed one is correct. Please switch off first. The legs will bend once, but they will not bend back twice. Mr. Holden says to touch something metal before you begin.</p><p>You may keep the old one. It is quite right for one, two, three, four, five and six.</p><p>I should be interested to know what you were scrolling.</p><p>Yours sincerely,</p><p class="hand">Tom Ashcroft</p></figure>`,
  train: shot('train-right.png', 'The same train on the same viaduct, now complete to the right-hand edge', 'Christmas 1984. The same program, and a different chip.', 960, 720),
  forge: shot('v2-forge.png', 'The editor of Forge with a machine code program on the screen', 'Forge, and somebody else’s program. Mine had more mistakes.', 0, 0),
  swap: `<figure class="paper swap"><p>HAVE an Aurora. Do not want to swap it. Only wanted to say so. J. S., Halifax.</p></figure>`,
  father: `<figure class="paper sheet carbon"><p class="r">17th June 1985</p><p>Dear Mr. Whitlam,</p><p>Thank you for yours about the hundred pounds. You have no need to be sorry. I have been sold worse for more, and sold it myself.</p><p>I do not use the computer. I bought it because it looked like something. It is my lad who is on it, from when he gets in until he is told. I do not know what he does and when he explains it I know less. But he used to look at the floor, and he does not now.</p><p>I would have paid the four hundred.</p><p>Please do not mention this if you should ever meet him. He would want a disc drive.</p><p>Yours faithfully,</p><p>G. Sugden<br>Sugden Bathrooms</p></figure>`,
  reply: `<div class="paper sheet reply"><p class="r">Halifax</p><p>Dear Mr. Ashcroft,</p><p>Thank you for your letter of 19 December 1984. I am sorry to be so late with this.</p><p>It was a train.</p><p>Yours sincerely,</p><p class="hand">Jonathan Sugden</p></div>`,
};
let n = 0; const body = [];
for (const block of fs.readFileSync(at('manual', 'text', 'fathers-computer.txt'), 'utf8').replace(/\r/g, '').split(/\n(?=# )/)) {
  const [head, ...rest] = block.split('\n'); n += 10; const out = [];
  for (const p of rest.join('\n').split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean)) {
    if (p[0] === '@') { if (!(p.slice(1) in FIGS)) throw new Error(p); out.push(FIGS[p.slice(1)]); } else if (p[0] === '>') out.push(`<p class="said">${inline(p.slice(2))}</p>`); else out.push(`<p>${inline(p)}</p>`);
  }
  body.push(`<section>${heading(n, head.slice(2))}${out.join('\n')}</section>`);
}
// the front room, November 1984
const keys = []; for (let r = 0; r < 5; r++) for (let i = 0; i < 17; i++) keys.push(`<rect x="${(436 + r * -3 + i * (17.2 + r * .35)).toFixed(1)}" y="${(404 + r * 8.6).toFixed(1)}" width="14.500" height="6.400" rx="1.300" fill="${r === 0 && i < 5 ? ['#2fa866', '#1fa98a', '#1c9fb5', '#2f6fc4', '#6a4bc0'][i] : '#79828a'}"/>`);
const lights = ['#005500', '#00aa55', '#00aaaa', '#0055aa', '#5555ff', '#5500aa', '#aa00aa', '#5500aa', '#0055aa', '#00aaaa', '#00aa55', '#005500'];
const bands = [0, 1, 2].map((k) => lights.map((c, i) => `<rect x="500" y="${150 + (k * 12 + i) * 9}" width="190" height="9.500" fill="${c}"/>`).join('')).join('');
const room = `<svg class="room" viewBox="0 0 1200 560" preserveAspectRatio="xMidYMax slice" role="img" aria-label="A front room in 1984: on a long teak sideboard stand a hi-fi, a television with bands of green, turquoise and violet light, the Aurora in front of it, and a framed photograph"><defs><pattern id="wp" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M30 6 Q48 30 30 54 Q12 30 30 6Z M0 -24 Q18 0 0 24 Q-18 0 0 -24Z M60 -24 Q78 0 60 24 Q42 0 60 -24Z M0 36 Q18 60 0 84 Q-18 60 0 36Z M60 36 Q78 60 60 84 Q42 60 60 36Z" fill="#6b4a2f" opacity=".5"/></pattern><radialGradient id="glow" cx="595" cy="250" r="430" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#35c9b0" stop-opacity=".55"/><stop offset=".45" stop-color="#2f6fc4" stop-opacity=".2"/><stop offset="1" stop-color="#2f6fc4" stop-opacity="0"/></radialGradient><clipPath id="tube"><rect x="500" y="168" width="190" height="148" rx="16"/></clipPath><linearGradient id="teak" x2="0" y2="1"><stop offset="0" stop-color="#8a5630"/><stop offset="1" stop-color="#5e3719"/></linearGradient></defs>
<rect width="1200" height="560" fill="#3e2a1e"/><rect width="1200" height="560" fill="url(#wp)"/><rect width="1200" height="560" fill="url(#glow)"/>
<g><rect x="150" y="258" width="210" height="50" rx="3" fill="#b9bcbd"/><rect x="150" y="310" width="210" height="44" rx="3" fill="#a7abad"/><rect x="150" y="356" width="210" height="44" rx="3" fill="#b9bcbd"/><rect x="146" y="238" width="218" height="20" rx="3" fill="#2a2a2c"/><rect x="164" y="270" width="112" height="16" fill="#23313a"/><path d="M176 282 V274 M192 282 V276 M208 282 V274 M224 282 V276 M240 282 V274 M256 282 V276" stroke="#8fe3c4" stroke-width="1.500"/><circle cx="326" cy="283" r="15" fill="#83888b"/><circle cx="184" cy="332" r="9" fill="#6d7275"/><circle cx="212" cy="332" r="9" fill="#6d7275"/><circle cx="240" cy="332" r="9" fill="#6d7275"/><circle cx="326" cy="332" r="12" fill="#6d7275"/><rect x="176" y="366" width="96" height="24" rx="2" fill="#3a3f42"/><circle cx="204" cy="378" r="7" fill="#0f1214"/><circle cx="244" cy="378" r="7" fill="#0f1214"/><path d="M290 384 h56" stroke="#5f6467" stroke-width="8" stroke-dasharray="9 3"/></g>
<g><rect x="478" y="150" width="284" height="184" rx="12" fill="#4b3222"/><rect x="486" y="156" width="218" height="172" rx="10" fill="#191a1c"/><g clip-path="url(#tube)"><rect x="500" y="168" width="190" height="148" fill="#000"/><g class="drift">${bands}</g></g><rect x="500" y="168" width="190" height="148" rx="16" fill="none" stroke="#2b2d30" stroke-width="5"/><circle cx="733" cy="186" r="13" fill="#2a2a2c" stroke="#8d8f90" stroke-width="2"/><circle cx="733" cy="222" r="13" fill="#2a2a2c" stroke="#8d8f90" stroke-width="2"/><path d="M716 252 h34 M716 262 h34 M716 272 h34 M716 282 h34 M716 292 h34 M716 302 h34" stroke="#2a1a10" stroke-width="4"/><path d="M500 334 l-6 46 M740 334 l6 46" stroke="#2a1a10" stroke-width="8"/><rect x="468" y="334" width="304" height="8" fill="#6f4527"/></g>
<g><path d="M432 380 H732 L738 398 H426 Z" fill="#5b6268"/><path d="M426 397 H738 L754 452 H410 Z" fill="#4a5055"/><path d="M410 452 H754 V458 H410 Z" fill="#c9ced1"/><path d="M590 383 h118 v2 h-118z" fill="#2fa866"/><path d="M590 385.500 h118 v2 h-118z" fill="#1c9fb5"/><path d="M590 388 h118 v2 h-118z" fill="#6a4bc0"/><path d="M448 389 h52" stroke="#f3f3ee" stroke-width="3.500" stroke-dasharray="6 3"/><circle cx="520" cy="389" r="2.300" fill="#7dff9a"/>${keys.join('')}<rect x="508" y="446.500" width="130" height="5" rx="1.300" fill="#79828a"/></g>
<g><path d="M890 262 h150 v126 h-150z" fill="#c8a04a"/><path d="M899 271 h132 v108 h-132z" fill="#e8dfc8"/><path d="M906 278 h118 v94 h-118z" fill="#8fa3a6"/><circle cx="944" cy="314" r="12" fill="#dcb596"/><path d="M922 372 q0 -44 22 -44 t22 44z" fill="#2c3440"/><circle cx="987" cy="310" r="13" fill="#dcb596"/><path d="M962 372 q2 -46 25 -46 t25 46z" fill="#7a2230"/><path d="M970 334 q17 26 34 0" fill="none" stroke="#e8c25a" stroke-width="4"/><path d="M890 388 l-14 8 h178 l-14 -8z" fill="#7d5f22"/></g>
<rect x="60" y="400" width="1080" height="16" fill="none"/><path d="M40 458 H1160 V474 H40Z" fill="#a56a3d"/><path d="M52 474 H1148 V560 H52Z" fill="url(#teak)"/><path d="M412 474 V560 M784 474 V560" stroke="#44260f" stroke-width="3"/><path d="M212 498 h44 M578 498 h44 M948 498 h44" stroke="#d9c39a" stroke-width="5" stroke-linecap="round"/>
</svg>`.replace('<g><rect x="150"', '<g transform="translate(0 58)"><rect x="150"').replace('<g><path d="M890', '<g transform="translate(0 62)"><path d="M890');
const css = `@font-face{font-family:x;src:local("x")}
:root{--ink:#262b2f;--page:#e9ecea;--wall:#3e2a1e;--soft:#5b646a;--link:#0b6a72;--text:Candara,"Gill Sans","Gill Sans MT",Optima,"Trebuchet MS",sans-serif}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--page);color:var(--ink);font:1.2rem/1.62 var(--text)}
a{color:var(--link)}a:focus-visible{outline:3px solid var(--link);outline-offset:3px}img{display:block;width:100%;height:auto}
header{background:var(--wall);color:#f6ecd9}header .t{max-width:62rem;margin:auto;padding:clamp(2rem,6vw,4.500rem) 1.25rem 1.5rem}
h1{margin:0;font:700 clamp(2.500rem,7.500vw,5.200rem)/1 var(--text);letter-spacing:-.02em;text-wrap:balance}header p{margin:1rem 0 0;max-width:32em;font-size:1.3rem;line-height:1.45}
.room{display:block;width:100%;height:min(47vw,560px);min-height:270px}.drift{animation:drift 14s linear infinite}@keyframes drift{from{transform:translateY(-108px)}to{transform:none}}
main{max-width:62rem;margin:auto;padding:0 1.25rem 3rem}section{max-width:36rem;margin:clamp(3rem,8vw,5.500rem) auto 0}
h2{position:relative;margin:0 0 1.500rem;font-size:clamp(1.500rem,5.500vw,2rem);line-height:1.3;color:var(--ink)}h2 svg{display:inline-block;height:1em;vertical-align:-.125em;overflow:visible}h2 .n{color:var(--c);margin-right:1rem}h2 .w{word-spacing:.6em}
.v{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
section:nth-of-type(5n+1){--c:#23824f}section:nth-of-type(5n+2){--c:#127f69}section:nth-of-type(5n+3){--c:#127b8d}section:nth-of-type(5n+4){--c:#2f6fc4}section:nth-of-type(5n){--c:#6a4bc0}
p{margin:0 0 1.1em}.said{margin:1.600rem 0;font-size:1.65rem;line-height:1.3;color:var(--c);text-wrap:balance}
code,pre{font-family:"Courier New",monospace;font-weight:700}figure{margin:2.200rem 0}figcaption{margin-top:.6rem;font-size:1rem;line-height:1.45;color:var(--soft)}
.paper{background:#fbfaf4;color:#24272a;box-shadow:0 .2rem .9rem #1d232733;padding:1.600rem 1.700rem}.paper p{margin:0 0 .9em}.paper p:last-child{margin-bottom:0}
.sheet{font:1.02rem/1.6 "Courier New",monospace;font-weight:600}.sheet .head{font-family:Futura,"Century Gothic","Trebuchet MS",sans-serif;font-size:.8rem;border-bottom:4px solid;border-image:linear-gradient(90deg,#2fa866,#1fa98a,#1c9fb5,#2f6fc4,#6a4bc0) 1;padding-bottom:.6rem}.head b{letter-spacing:.35em;margin-right:.8rem;font-size:1rem}.r{text-align:right}.hand{font:italic 1.9rem/1.2 "Segoe Script","Bradley Hand","Snell Roundhand",cursive}
.carbon{background:#f3efdb;color:#3d3f78}.listing pre{margin:0;font-size:clamp(.58rem,2.300vw,.8rem);line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}.listing span{display:block;padding-left:1.800em;text-indent:-1.800em}
.swap{background:repeating-linear-gradient(#f7f5ea 0 1.700rem,#d5e6d3 1.700rem 3.400rem);font:700 1.05rem/1.7rem "Courier New",monospace;padding-top:1.700rem;padding-bottom:1.700rem}
.reply{margin:3rem 0 0}
footer{background:var(--wall);color:#eadfca;padding:2.500rem 1.25rem;font-size:1.05rem}footer div{max-width:36rem;margin:auto}footer a{color:#8fdccb}footer p{margin:0 0 1em}
@media(min-width:66rem){h2 .n{position:absolute;right:100%;top:0}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}.drift{animation:none}}
@media print{body{font-size:11pt;background:none}header,.paper{-webkit-print-color-adjust:exact;print-color-adjust:exact}figure,h2{break-inside:avoid}h2{break-after:avoid}}`.replace(/^@font-face.*\n/, '');
const size = (f) => { const b = fs.readFileSync(at('manual', 'screens', f)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
let html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>My Father’s Computer</title>
<meta name="description" content="The history of the Albion Aurora, told by somebody whose father bought one and never touched it.">
<style>
${css}
</style></head><body>
<header><div class="t"><h1>My Father’s Computer</h1><p>The Albion Aurora, by somebody who was allowed to dust it. Jonathan Sugden, Halifax.</p></div>${room}</header>
<main>
${body.join('\n\n')}
</main>
<footer><div><p>There was no Jonathan Sugden, no Dougie, and no Albion Aurora. The Baby is real, and stands in the Science and Industry Museum in Manchester. So was the sky over Halifax on 10 May 2024.</p><p>The train is real as well, in a way: both photographs were taken from his program, once with the first chip and once with the second. In <a href="../emu/index.html">the emulator</a> it is the button <i>IRIS rev</i>.</p><p><a href="history.html">The history, year by year</a>. <a href="people.html">The people</a>. <a href="../index.html">Everything else</a>.</p></div></footer>
</body></html>
`;
html = html.replace(/(<img src="screens\/([^"]+)"[^>]*?) width="\d+" height="\d+"/g, (m, a, f) => { const [w, h] = size(f); return `${a} width="${w}" height="${h}"`; });
fs.writeFileSync(at('manual', 'fathers-computer.html'), html); console.log(body.length + ' chapters, ' + html.replace(/<style[\s\S]*?<\/style>|<svg[\s\S]*?<\/svg>|<[^>]+>/g, ' ').split(/\s+/).length + ' words');
