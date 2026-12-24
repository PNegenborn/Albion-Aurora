// The Northern Light No. 1, the paper of the Aurora User Group: typed by its
// editor and printed here on a DP-1, dot by dot, from the emulator's own printer.
// Usage: node tools/northernlight.js     writes manual/club/*.png and manual/northernlight.html
// In the text: {b}bold{b} {w}wide{w} {u}underlined{u}. A line holds 44 letters.
'use strict';
const fs = require('fs'), path = require('path');
const Printer = require('../emu/js/printer.js'), { png } = require('./spaceattack.js');
const OUT = path.join(__dirname, '..', 'manual'), WIDE = 44, LINES = 47;
const PAGES = [
  { no: 1, top: 11, text: `{b}HELLO{b}

If you are reading this you have an Aurora, or
you are the postman.

We are the Aurora User Group. There are 41 of
us. It began in March with a card in the
window of the post office in Todmorden: "WHO
ELSE HAS ONE OF THESE?" and a drawing. Nine
people rang. One of them wanted a hamster.

The factory has gone. The dealers have taken
the card out of the window. Nobody is going to
make anything for this machine any more, so
that leaves us. I am a school secretary and I
can type, so I am the editor.

{b}IN THIS NUMBER{b}
 2  Mr. Holden mends things
 3  The hedgehog: the truth
 3  A program by a member, aged 14
 8  Swaps, and one hamster

{b}WHERE WE MEET{b}
The first Saturday of the month, two o'clock,
in the reading room. Bring your own machine
and your own cup. There are three sockets.

               {b}Brenda Cartwright{b}, editor` },
  { no: 2, top: 0, text: `{w}Mr. Holden mends{w}

Mr. R. Holden of Bolton repairs radios, and
Auroras. He does not advertise. He asks us to
say that it is usually one of these:

{b}Nothing on the screen.{b} Is the television on
channel 36? He asks this first. He has asked
it for three years and it has been right more
often than not.

{b}Letters come out twice.{b} Crumbs. Turn it over
and tap it. It has a steel plate underneath
and it will not mind.

{b}The picture jumps when it scrolls.{b} You have
one of the first ones. It is not broken, it
was made like that, and he is sorry. Keep it.
"There weren't many," he says.

{b}It forgets things.{b} Put your hand on the back
after an hour. Warm is right. If you take your
hand away quickly, send it to him.

We asked what he charges. He said it depends
how it has been looked after. A lady in Hebden
Bridge had knitted a cover for hers and paid
nothing.

{b}We also asked{b} if there had ever been plans
for another Aurora, a cheaper one. He was
quiet for a bit. Then he said the kettle was
boiling, although we were on the telephone.` },
  { no: 3, top: 0, text: `{w}The hedgehog{w}

Many of you typed in the hedgehog from The
Spare Room, December 1984, and many of you
wrote to them. So did we. This is their
answer, complete:

  "It was correct when it left here."

There is one mistake in it. We know which line
it is. We had a vote on Saturday about whether
to print it, and it was 14 to 2 against. You
will be so pleased with yourself.

If you cannot sleep, send a stamped envelope.

{w}By a member{w}

From {b}Keith Openshaw{b}, Stalybridge, who is 14
and has two Auroras, "in case":

   10 COLOUR RND(15)
   20 PRINT "KEITH ";
   30 GOTO 10

He writes: "It works with other names." We ran
it on Saturday with all of ours. It took the
whole afternoon and nobody went home.

He also has a game, called {b}And Now?{b} Send him
an empty tape and a stamp. He does not want
any money. He would like to know how far you
got.` },
  { no: 8, top: 0, text: `{w}Swaps{w}

{b}HAVE{b} Night Shift, two of. {b}WANT{b} Under Glass, or
sight of it. C. B., Oldham.

{b}HAVE{b} a DP-1 that prints everything but the
letter E. Would suit a crossword setter.
Box 2.

{b}WANTED{b} Volume 2 of the manual. Mine was lent
to my brother-in-law, who is now in Canada.
Mrs. Pickup, Rochdale.

{b}HAVE{b} an Aurora. Do not want to swap it.
Only wanted to say so. J. S., Halifax.

{b}FREE{b} hamster. Box 1.

{w}The sum{w}

 41 members at 2.00             82.00
 Ribbon, one                     6.50
 Paper, green bars, one box     11.20
 Stamps                         14.76
 Custard creams                  4.10
                              -------
 Left in the tin                45.44

{b}NEXT TIME{b}
How many colours can you really get on the
screen? Somebody in Darwen says 27. She has
offered to prove it.

This paper was typed in Copperplate, on an
Aurora, and printed on a DP-1 on top of a
telephone directory. Then it was folded, and
stapled, by whoever was nearest.` },
];
const strip = (t) => t.replace(/\{.\}/g, '');
function print(p) {
  const rom = fs.readFileSync(path.join(__dirname, '..', 'rom', 'aurora.rom')), font = letters(rom), d = new Printer(font), dots = []; d.powerOn(); d.strike = (y, x, pins, bold) => dots.push([y, x, pins, bold]);
  const lines = p.text.split('\n'); if (lines.length + p.top > LINES) throw new Error(`page ${p.no}: ${lines.length + p.top} lines`);
  const on = { b: false, w: false, u: false }, code = { b: ['\x1bE', '\x1bF'], w: ['\x0e', '\x14'], u: ['\x1b-1', '\x1b-0'] }; let now = 0;
  const send = (s) => { for (const c of s) { while (d.busy) d.sync(now += 100000); d.put(c.charCodeAt(0), now); } };
  send('\r\n'.repeat(p.top));
  for (const l of lines) { const n = l.split('{w}').reduce((a, t, i) => a + strip(t).length * (i & 1 ? 2 : 1), 0); if (n > WIDE + 3) throw new Error(`page ${p.no}, ${n} letters: ${l}`); send(l.replace(/\{(.)\}/g, (_, k) => code[k][+!(on[k] = !on[k])]) + '\r\n'); }
  while (!d.idle) d.sync(now += 1000000);
  // two dots of the picture for every 1/120 inch across, 10/3 for every 1/72 inch down
  const W = 1240, H = Math.round(W * 210 / 148), ink = new Uint8Array(W * H), blob = (X, Y) => { for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const v = x * x + y * y; if (v > 5) continue; const i = Math.round(Y + y) * W + Math.round(X + x); if (i >= 0 && i < ink.length) ink[i] = Math.min(255, ink[i] + (v < 3 ? 190 : 80)); } };
  for (const [y, x, pins, bold] of dots) for (let r = 0; r < 9; r++) if (pins >> r & 1) { const X = 92 + x * 2, Y = 90 + (y + r) * 3.1; blob(X, Y); if (bold) blob(X + 2, Y); }
  // the green bars, and a ribbon that has done a few of these
  const bar = 12 * 3.1 * 3;
  fs.mkdirSync(path.join(OUT, 'club'), { recursive: true });
  png(path.join(OUT, 'club', `northern-light-${p.no}.png`), W, H, (x, y) => { const g = Math.floor((y - 84) / bar) & 1, b = g ? [226, 236, 220] : [247, 244, 234], k = ink[y * W + x] / 255 * (0.86 + 0.1 * Math.sin(y / 61 + x / 390)); return b.map((c, i) => Math.round((c + ([38, 36, 52][i] - c) * k) / 6) * 6); });
}
function letters(rom) { const { printerOf } = require('./printer.js'), Aurora = require('../emu/js/aurora.js'); return printerOf(new Aurora(new Uint8Array(rom))).font; }
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
for (const p of PAGES) print(p);
fs.writeFileSync(path.join(OUT, 'northernlight.html'), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>The Northern Light, No. 1</title>
<meta name="description" content="The first number of the paper of the Aurora User Group, autumn 1987: a club for a computer that never existed.">
<style>
*{box-sizing:border-box}body{margin:0;background:#59685c;color:#fff;font:1.05rem/1.6 Futura,"Century Gothic","Avenir Next","Trebuchet MS",sans-serif;padding:2rem 1rem}
main{max-width:76rem;margin:auto;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1.6rem .25rem}img{display:block;width:100%;height:auto}
.sheet{position:relative;container-type:inline-size;box-shadow:0 .4rem 1.4rem #0006;background:#f7f4ea}.sheet:nth-child(odd){transform:rotate(-.35deg)}.sheet:nth-child(even){transform:rotate(.3deg)}
.mast{position:absolute;left:7.5%;right:7%;top:4.2%;color:#26223a;font-family:"Segoe Print","Bradley Hand","Comic Sans MS",cursive}
h1{margin:0;font-size:9.3cqw;line-height:1;transform:rotate(-1.5deg);white-space:nowrap;letter-spacing:-.04em}.mast p{margin:.5em 0 0;font-size:2.75cqw;line-height:1.3;border-block:.25cqw solid;padding:.25em 0}
.staple{position:absolute;right:-.5cqw;width:.5cqw;height:4.5cqw;background:#a3a8a8;box-shadow:1px 1px 2px #0008;z-index:2}
.read{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:pre-wrap}
footer{max-width:44rem;margin:2.5rem auto 0}footer a{color:#ffe08a}a:focus-visible{outline:3px solid #ffe08a;outline-offset:3px}footer p{margin:0 0 1em}
@media(max-width:44rem){main{grid-template-columns:1fr;gap:1.2rem}.staple{display:none}}
@media print{body{background:#fff;color:#000;padding:0}.sheet{transform:none!important;box-shadow:none;break-inside:avoid}footer a{color:#000}}
</style></head><body><main>
${PAGES.map((p) => `<article class="sheet">${p.no === 1 ? '<div class="mast"><h1>The Northern Light</h1><p>No. 1, autumn 1987. The paper of the Aurora User Group.<br>Free to members. 30p to anybody else, or a stamp.</p></div>' : ''}<img src="club/northern-light-${p.no}.png" alt="" width="1240" height="1759"><div class="read">Page ${p.no}\n\n${esc(strip(p.text))}</div></article>`).join('\n')}
</main><footer><p>Four of the eight pages. The other four were lent to somebody.</p>
<p>There never was an Aurora User Group, and nobody in it is real. The page was printed on a <a href="dp1.html">DP-1</a> all the same, dot by dot, by the one in the emulator. The hedgehog is in <a href="magazine8.html">The Spare Room, No. 8</a>. <a href="../index.html">Back to everything else</a>.</p></footer></body></html>
`);
module.exports = { PAGES };
console.log(PAGES.length + ' pages');
