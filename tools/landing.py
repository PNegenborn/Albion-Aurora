"""Writes index.html (everything of the Aurora in one place), manual/people.html
and manual/quickstart.html.
Pictures: tools/covers.py, tools/portraits.py, tools/northernlight.js.
  python tools/landing.py
"""
import os, re
from PIL import Image
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
esc = lambda t: t.replace('&', '&amp;').replace("'", '&rsquo;')
def cover(name, alt, root='manual/'):
    w, h = Image.open('manual/covers/%s.jpg' % name).size
    return '<img src="%scovers/%s.jpg" alt="%s" width="%d" height="%d" loading="lazy">' % (root, name, esc(alt), w, h)

# name, what, years, story. The text agrees with "The people" in LORE.md.
HOUSES = [
 ('Albion Micro', 'Albion Works, Pollard Street, Manchester, 1982 to 1986', [
  ('tom', 'Tom Ashcroft', 'Founder, and the one who drew IRIS', "Learned to solder behind the counter of his father's radio shop in Salford. Made colour televisions, then gate arrays. He could talk beautifully about his machine, could not say no to an improvement, and was bad with money.", 'Every home computer treats colour as an afterthought. We treat it as the point.'),
  ('ray', 'Ray Holden', 'Circuit boards, power, and the word no', "Met Tom in 1967 on the test benches and built things with him for twenty years. Tom drew the beautiful idea and Ray made it buildable. Two things he never told him. One was in a shopping bag.", "Aye. It's also in the shops."),
  ('harold', 'Harold Whitlam', 'Sales', "Thirty-five years in wireless and television, with a sample case and a Ford Anglia. Had retired, came to look, and stayed until the last day. Afterwards he wrote to every dealer, by hand, to say thank you.", 'We sold it to the fathers. The sons had already chosen.'),
  ('mark', 'Mark Doyle', 'Aurora BASIC', "Designed the language and wrote its heart. The map of the ROM hung on the wall on squared paper, and nobody added a byte without asking. The red pencil was Mark's.", None),
  ('jude', 'Jude Ansell', 'Numbers, Albyman, Low Tide', "A mathematician who had never written a line of machine code, and learned it in a month. She would rather lose a week than a last digit.", 'Round once, round right.'),
  ('neil', 'Neil Barraclough', 'Everything that touches the hardware', "Began on a ZX81 in his bedroom in Huddersfield. The fastest coder in the building, and the untidiest. Wrote Space Attack! and Blue Jax, and saw before anybody else what was the matter with the Aurora.", "Nothing. That's what's wrong with it."),
  ('kevin', 'Kevin Ostler', 'Placement student, Borealis, later Loose Ends', "Typed in hundreds of programs from magazines to see what would break. Wrote the game in the box in his evenings, spent a summer as a night watchman, and made a game about that as well.", None)]),
 ('Manchester Magic', 'Above the conjurors\' supplies in Stockport', [
  ('denise', 'Denise Hargreaves', 'Programs', "Used to make the timetables for the buses, and learned there to keep many things moving at once. Bought one of the first Auroras from the takings of the shop. Told her father in December.", None),
  ('stanley', 'Stanley Hargreaves', 'The top hat', "Thirty years of magic in the working men's clubs. The hat and the wand on every cassette are his.", 'One trick at a time, but do it properly.'),
  ('winifred', 'Winifred Hargreaves', 'Music', "Taught the piano and arranged marches for the brass band. Had never touched a computer, and did not see why that should matter.", 'No bar may be empty, love, people have paid.'),
  ('martin', 'Martin Yates', 'Pictures', "Drew them on squared paper in the reading room of the library, because it was heated.", None)]),
 ('Loose Ends', 'Second floor, the old Co-op, Oldham', [
  ('maureen', 'Maureen Shawcross', 'Pictures', "Twenty-two years a weaver. Had never seen a pixel, and could not see the difference from pattern paper. She answered all the letters about the man who never clocked out.", "It's a small cloth, that's all."),
  ('colin', 'Colin Bright', 'Music', "Drummer in a band that never got out of Oldham. The clack in Night Shift is a loom, and he had to begin again until Maureen said that it was running properly.", None)]),
 ('Halliwell & Daughter', 'Paper stainers, Darwen', [
  ('ruth', 'Ruth Halliwell', 'The daughter', "Kept the books and mixed the colours. Learned machine code from Volume 2 and wrote to Tom about two mistakes in it.", 'Sixteen pots. Grandfather had twelve.'),
  ('edwin', 'Edwin Halliwell', 'Flowers and stained glass', "A flower on wallpaper is one quarter, printed four times. When he heard that IRIS can turn a tile round he had six of them ready on Sunday.", "So it's a block."),
  ('alice', 'Alice Entwistle', 'Music', "Played the organ in the chapel, and asked for a music box, because an organ would frighten the greenfly.", None)]),
 ('Everybody else', 'In front rooms, spare rooms and one post office', [
  ('pauline', 'Pauline Raistrick', 'The Spare Room', "Spent a wet day at Albion Works with a notebook, and wrote down that it went quiet.", 'But who, exactly, is going to buy it?'),
  ('keith', 'Keith Openshaw', 'Aged 11, and later 14', "Saved for 125 weeks. By then the company had gone, so he bought two. His own game begins with a green block and a black block.", "I only knew there was something coming."),
  ('brenda', 'Brenda Cartwright', 'Editor of The Northern Light', "School secretary in Todmorden. Put a card in the window of the post office, and has been the Aurora User Group ever since.", None)])]
IDS = [p for h in HOUSES for p in h[2]]

FONT = '--sans:Futura,"Century Gothic","Avenir Next","Trebuchet MS",sans-serif;--serif:"Century Schoolbook","New Century Schoolbook",Georgia,serif'
BASE = ':root{--ink:#1d2327;--paper:#f5edd8;--night:#10151d;--spot:#00717a;--glow:#7fd6c2;' + FONT + '}*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--paper);color:var(--ink);font:1.125rem/1.6 var(--serif)}img{display:block;width:100%;height:auto}p{margin:0}h1,h2,h3{font-family:var(--sans);margin:0;text-wrap:balance}a{color:var(--spot)}a:focus-visible{outline:3px solid var(--spot);outline-offset:4px}.px{image-rendering:pixelated}footer{background:var(--night);color:#e9e2d0;font:1rem/1.6 var(--sans);padding:3rem 1.25rem}footer>div{max-width:46rem;margin:auto}footer p+p{margin-top:1em}footer a{color:var(--glow)}@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}'

def people():
    out = ''
    for house, where, folk in HOUSES:
        out += '<section><header><h2>%s</h2><p>%s</p></header><div class="folk">\n' % (esc(house), esc(where))
        for i, name, what, text, said in folk:
            out += '<article id="%s"><img class="px" src="people/%s.png" alt="" width="24" height="28"><div><h3>%s</h3><p class="what">%s</p><p>%s</p>%s</div></article>\n' % (i, i, name, esc(what), esc(text), '<p class="said">&ldquo;%s&rdquo;</p>' % esc(said) if said else '')
        out += '</div></section>\n'
    open('manual/people.html', 'w', encoding='utf8', newline='\n').write('''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>The people of the Albion Aurora</title><meta name="description" content="Nineteen people who made, sold, bought and kept a computer that never existed.">
<style>%s
.top{max-width:72rem;margin:auto;padding:clamp(2rem,6vw,4.5rem) 1.25rem 2.5rem}h1{font-size:clamp(2.2rem,6vw,4rem);line-height:1.04;letter-spacing:-.02em;max-width:13em}.top p{font-size:1.2rem;max-width:34em;margin-top:1.1rem}
section{max-width:72rem;margin:auto;padding:0 1.25rem 3.5rem}section>header{border-top:.4rem solid var(--ink);padding:.7rem 0 1.6rem;display:flex;flex-wrap:wrap;gap:.2rem 1.5rem;align-items:baseline}h2{font-size:1.9rem}section>header p{font:1rem var(--sans)}
.folk{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2.4rem 3rem}article{display:grid;grid-template-columns:7.5rem minmax(0,1fr);gap:1.3rem;align-items:start;scroll-margin-top:2rem}article>img{width:7.5rem}article:target{outline:3px solid var(--spot);outline-offset:.8rem}
h3{font-size:1.3rem;line-height:1.2}.what{font:700 .92rem/1.4 var(--sans);color:var(--spot);margin:.1rem 0 .5rem}.said{font-size:1.22rem;line-height:1.35;margin-top:.6rem;font-style:italic}
@media(max-width:52rem){.folk{grid-template-columns:1fr}}@media(max-width:26rem){article{grid-template-columns:5rem minmax(0,1fr)}article>img{width:5rem}}
</style></head><body><div class="top"><h1>The people who made it, sold it and kept it</h1><p>Kevin drew these on an Aurora for the Christmas card of 1984. He went on for years, whenever somebody new came along.</p></div>
%s<footer><div><p>None of them exists, and none of the portraits was drawn after a real person. Each is 24 dots wide, in colours that the Aurora really has.</p><p><a href="history.html">What happened to them all</a> is another page. <a href="../index.html">Back to everything else</a>.</p></div></footer></body></html>
''' % (BASE, out))

BOOKS = [('volume1', 'Volume 1: First Light', 'From the plug to your own game'), ('volume2', 'Volume 2: Under the Bonnet', 'Machine code, with a whole game in it'), ('fd1', 'The FD-1', 'The disc drive'), ('dp1', 'The DP-1', 'The dot printer'),
         ('backoffice', 'Back Office', 'For the work that has to be done'), ('forge', 'Forge', 'Editor, assembler, monitor'), ('blaise', 'Blaise', 'Pascal'), ('formby', 'Formby', 'Fortran'), ('bandstand', 'Bandstand', 'Winifred plays along'), ('studio', 'Aurora Studio', 'Sixteen pots of paint')]
GAMES = [('borealis', 'Borealis'), ('spaceattack', 'Space Attack!'), ('hopit', 'Hop It!'), ('chipshop', 'Chip Shop Panic'), ('albyman', 'Albyman'), ('bluejax', 'Blue Jax'), ('astroman', 'Astroman'), ('xversion', 'X-Version'), ('underglass', 'Under Glass'), ('nightshift', 'Night Shift'), ('shipcanal', 'Ship Canal'), ('ninetables', 'Nine Tables'), ('lockin', 'Lock-In'), ('overdrive', 'Invader Overdrive'), ('lastone', 'The Last One Out'), ('andnow', 'And Now?')]

def index():
    item = lambda f, t, s='': '<a class="thing" href="manual/%s.html">%s<b>%s</b>%s</a>' % (f, cover(f, ''), esc(t), '<span>%s</span>' % esc(s) if s else '')
    ad = lambda img, link, year, t, alt: '<figure class="%s"><a href="manual/%s">%s</a><figcaption><b>%s</b> %s</figcaption></figure>' % (img, link, cover(img, alt), year, esc(t))
    faces = ''.join('<a href="manual/people.html#%s"><img class="px" src="manual/people/%s.png" alt="" width="24" height="28"><span>%s</span></a>' % (i, i, n.split()[0]) for i, n, *_ in IDS)
    open('index.html', 'w', encoding='utf8', newline='\n').write('''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>The Albion Aurora</title><meta name="description" content="A British home computer of 1984 that never existed, with everything that was kept: the machine itself, its history, its people, magazines, advertisements, books and games.">
<style>%s
.w{max-width:76rem;margin:auto;padding-inline:1.25rem}
.hero{background:var(--night);color:#f7f2e6;padding-top:clamp(1.5rem,4vw,3.5rem)}.hero .w{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);gap:clamp(1.5rem,4vw,3.5rem);align-items:center}
h1{font-size:clamp(2.4rem,5.6vw,4.6rem);line-height:.98;letter-spacing:-.03em}.hero p{font-size:1.25rem;max-width:25em;margin:1.4rem 0 1.8rem}
.on{display:inline-block;background:#f7f2e6;color:var(--night);font:700 1.2rem var(--sans);text-decoration:none;padding:.85em 1.4em;border-radius:.25em}.on:hover{background:var(--glow)}.on:focus-visible{outline-color:var(--glow)}
.hero .go{display:flex;flex-wrap:wrap;gap:1rem 1.6rem;align-items:center;margin:0}.how{color:var(--glow);font:700 1.1rem var(--sans);text-underline-offset:.3em}
.desk{background:linear-gradient(var(--night) 38%%,var(--paper) 38%%)}.desk img{width:min(100%%,62rem);margin:auto}
nav{font:700 1.05rem var(--sans);display:flex;flex-wrap:wrap;gap:.4rem 1.8rem;justify-content:center;padding:1.5rem 1.25rem 0}nav a{padding:.5rem 0;color:var(--ink);text-underline-offset:.3em}
section{padding:clamp(3rem,8vw,6rem) 0 0;scroll-margin-top:0}h2{font-size:clamp(2rem,4.4vw,3.2rem);line-height:1.05;letter-spacing:-.02em}h2+p{font-size:1.2rem;max-width:34em;margin:.9rem 0 0}.more{font:700 1.1rem var(--sans);margin-top:1.3rem}
.story{display:grid;grid-template-columns:minmax(0,6fr) minmax(0,5fr);gap:3rem;align-items:center}.snap{transform:rotate(1.4deg);box-shadow:0 .3rem 1.2rem #0005}
.faces{background:var(--night);margin-top:2.2rem}.faces .w{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:1px;padding-block:1.25rem}.faces a{color:#f7f2e6;text-decoration:none;font:.95rem var(--sans)}.faces span{display:block;padding:.35rem 0 .8rem}.faces a:hover span{color:var(--glow)}
.paper{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:3rem;max-width:54rem;margin-top:2.4rem;align-items:start}.thing{display:block;text-decoration:none;color:var(--ink);line-height:1.4}.thing img{box-shadow:0 .25rem .9rem #0004;transition:transform .18s ease-out}.thing:hover img{transform:translateY(-.4rem)}.thing b{display:block;font:700 1.05rem/1.3 var(--sans);margin-top:.8rem}.thing span{font-size:1rem}
.ads{background:#4d4136;color:#fff3d9;margin-top:clamp(3rem,8vw,6rem);padding-block:clamp(2.5rem,6vw,4.5rem)}.wall{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:2.2rem 1.8rem;margin-top:2.4rem;align-items:start}figure{margin:0;grid-column:span 4}figcaption{font:1rem/1.45 "Segoe Print","Bradley Hand",cursive;margin-top:.7rem}.wall img{box-shadow:0 .3rem 1rem #0007}.wall a:focus-visible{outline-color:#ffd67a}
.ad-1985{grid-column:span 6}.ad-1986,.ad-1987{grid-column:span 3}.ad-1984 img,.ad-1987 img{transform:rotate(-.7deg)}.ad-tree img,.ad-1986 img{transform:rotate(.8deg)}
.club{display:grid;grid-template-columns:minmax(0,4fr) minmax(0,6fr);gap:clamp(1.5rem,5vw,4.5rem);align-items:center}.club .sheet{transform:rotate(-1.6deg);box-shadow:0 .3rem 1.2rem #0005}
.shelf{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:2.4rem 2rem;margin-top:2.2rem}.shelf.games{grid-template-columns:repeat(6,minmax(0,1fr));gap:2rem 1.5rem}
footer{margin-top:clamp(3.5rem,9vw,7rem)}
@media(max-width:52rem){.hero .w,.story,.club{grid-template-columns:minmax(0,1fr)}.club .sheet{max-width:24rem}.wall figure{grid-column:span 6}.shelf.games{grid-template-columns:repeat(3,minmax(0,1fr))}.shelf{grid-template-columns:repeat(2,minmax(0,1fr))}.paper{gap:1.2rem}.faces .w{grid-template-columns:repeat(5,minmax(0,1fr))}}
@media(max-width:34rem){.wall .ad-1985,.wall .ad-1984{grid-column:span 12}.shelf.games{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(prefers-reduced-motion:reduce){.thing img{transition:none}}
</style></head><body>
<div class="hero"><div class="w"><div><h1>The Albion Aurora.<br>You must have missed it.</h1><p>The most beautiful home computer of 1984 came too late, cost too much, and never existed. It works all the same.</p><p class="go"><a class="on" href="emu/index.html">Switch it on</a> <a class="how" href="manual/quickstart.html">Quick start: a game in one minute</a></p></div>
<img src="manual/screens/aurora-plate.png" alt="A television with the start-up screen of the Aurora: slow bands of green, turquoise and violet" width="1800" height="1350"></div></div>
<div class="desk"><div class="w"><img src="manual/pictures/aurora.svg" alt="The Albion Aurora, seen from the front: a wedge-shaped case with a full keyboard" width="900" height="440"></div></div>
<nav aria-label="On this page"><a href="#history">History</a><a href="#people">People</a><a href="#magazines">Magazines</a><a href="#ads">Advertisements</a><a href="#club">The club</a><a href="#books">Books</a><a href="#games">Games</a></nav>
<main>
<section id="history"><div class="w story"><div><h2>What happened</h2><p>Two friends in Manchester wanted a computer that treated colour as the point. At twenty to three one night in March 1983 it gave its first picture, and the picture was wrong. They left it like that.</p><p class="more"><a href="manual/history.html">The history of the Aurora, year by year</a></p><p style="margin-top:1.4rem">Or have it told by somebody whose father bought one in 1984, put it on the sideboard, and never touched it.</p><p class="more"><a href="manual/fathers-computer.html">My Father&rsquo;s Computer</a></p></div><a href="manual/history.html"><img class="snap" src="manual/photos/prototype.jpg" alt="A faded snapshot of a circuit board covered in red and green wires, with a yellow note on it" loading="lazy"></a></div></section>
<section id="people"><div class="w"><h2>The people</h2><p>A man who could not say no to an improvement, a man who could, and seventeen others.</p><p class="more"><a href="manual/people.html">Meet all nineteen</a></p></div><div class="faces"><div class="w">%s</div></div></section>
<section id="magazines"><div class="w"><h2>In the magazines</h2><p>The Spare Room, for people with a computer in it. These were Keith&rsquo;s. He wrote in them.</p><div class="paper">%s%s</div></div></section>
<section id="ads" class="ads"><div class="w"><h2>The advertisements</h2><p>Harold Whitlam kept them all in a scrapbook. You will see how it went.</p><div class="wall">%s</div></div></section>
<section id="club"><div class="w club"><a href="manual/northernlight.html"><img class="sheet" src="manual/covers/northern-light.jpg" alt="The first page of The Northern Light: a newsletter printed on green-barred computer paper under a handwritten title" width="700" height="993" loading="lazy"></a><div><h2>The Aurora User Group</h2><p>It began with a card in the window of the post office in Todmorden: &ldquo;Who else has one of these?&rdquo; Nine people rang. One of them wanted a hamster.</p><p class="more"><a href="manual/northernlight.html">Read The Northern Light, No. 1</a></p></div></div></section>
<section id="books"><div class="w"><h2>The books</h2><p>Two volumes, and a booklet for everything that you could plug in or load. They are complete, and they are correct.</p><div class="shelf">%s</div></div></section>
<section id="games"><div class="w"><h2>The games</h2><p>All of them run. The inlays tell you how. The tapes are beside the machine, under Tapes, and the <a href="manual/quickstart.html">quick start</a> shows how to load one.</p><div class="shelf games">%s</div></div></section>
</main>
<footer><div><p><b>There was no Albion Aurora.</b> There was no Albion Micro, hardly anybody on this page is real, and The Spare Room was never printed. Everything the machine does could have been done with the parts of 1984. That was the only rule.</p><p>The snapshot was made from a photograph of a <a href="https://commons.wikimedia.org/wiki/File:Computerplatine_Wire-wrap_backplane_detail_Z80_Doppel-Europa-Format_1977.jpg">wire-wrapped Z80 computer of 1977</a> by Wikinaut, <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>, which we cropped, faded and wrote on. Our version has the same licence.</p></div></footer></body></html>
''' % (BASE, faces,
       '<a class="thing" href="manual/magazine.html">%s<b>No. 7, November 1984</b><span>A visit to Albion Works, a verdict, and a kettle</span></a>' % cover('spare-room-7', ''),
       '<a class="thing" href="manual/magazine8.html">%s<b>No. 8, December 1984</b><span>The hedgehog, to type in yourself. Four people have checked it</span></a>' % cover('spare-room-8', ''),
       ad('ad-1984', 'magazine.html#telly', '1984', 'The large one. It hung in dentists.', 'Advertisement: Your telly has never looked this good') + ad('ad-wait', 'magazine.html#wait', '1984', "Tom's favourite. Nobody else's.", 'Advertisement: No waiting. Ever.') + ad('ad-tree', 'magazine8.html#tree', '1984', 'For Christmas. It was a lovely Christmas.', 'Advertisement: Put it under the tree. Then try to get it back.')
       + ad('ad-1985', 'magazine.html#book', '1985', 'I was against "Now".'.replace('"Now"', '&ldquo;Now&rdquo;').replace('&', '&'), 'Advertisement: The Aurora. Now 249 pounds.').replace('&amp;ldquo;', '&ldquo;').replace('&amp;rdquo;', '&rdquo;') + ad('ad-1986', 'magazine.html#book', '1986', 'My own words, and I meant them.', 'Advertisement: Still a beautiful machine') + ad('ad-1987', 'magazine.html#book', '1987', 'Not ours.', 'Clearance advertisement: 99 pounds'),
       ''.join(item(*b) for b in BOOKS), ''.join(item(*g) for g in GAMES)))

# name on the disc, page, name, what
PICKS = [('OVERDRIVE', 'overdrive', 'Invader Overdrive', 'Noise, stress and five bosses. The music gets more nervous as you do'),
         ('HOP IT!', 'hopit', 'Hop It!', 'Five frogs, a road, a river, and a tune that will not leave'),
         ('LOCK-IN', 'lockin', 'Lock-In', 'A pub fruit machine. Watch the reels shiver when they land'),
         ('NINE TABLES', 'ninetables', 'Nine Tables', 'Cards, dice and a wheel, for paper money'),
         ('LAST ONE', 'lastone', 'The Last One Out', 'An adventure at midnight. Type what you want to do'),
         ('ASTROMAN', 'astroman', 'Astroman', 'Put your rocket together before the neighbours object')]
OTHERS = [('Music', 'bandstand', 'BANDSTAND', 'Write tunes on a stave, or listen to sixteen of ours. <code>LOAD "LOW TIDE"</code> is for the evening: only the sea.'),
          ('Aurora Studio', 'studio', 'STUDIO', 'Draw in sixteen colours. Switch the button <b class="key">Pen</b> to LP-1 and your mouse is a light pen. The button on its side opens the panel.'),
          ('Back Office', 'backoffice', 'LEDGER', 'A spreadsheet. <code>COPPER</code> is the word processor, <code>PIGEON</code> the card index and <code>CHARTS</code> draws the charts.'),
          ('Forge', 'forge', 'FORGE', 'Write machine code on the Aurora itself, and run it one step at a time.'),
          ('Blaise', 'blaise', 'BLAISE', 'Pascal, with a compiler that makes real machine code.'),
          ('Formby', 'formby', 'FORMBY', 'Fortran, for people with sums to do. <code>RIPPLE</code> is worth the wait.')]
def quickstart():
    picks = ''.join('<li><a href="%s.html">%s</a><div><h3>%s</h3><p>%s.</p><code>LOAD "%s"</code></div></li>\n' % (f, cover(f, 'The inlay of ' + n, ''), esc(n), esc(t), d) for d, f, n, t in PICKS)
    others = ''.join('<div><dt>%s</dt><dd><code>LOAD "%s"</code><p>%s <a href="%s.html">The booklet</a></p></dd></div>\n' % (n, d, t, f) for n, f, d, t in OTHERS)
    open('manual/quickstart.html', 'w', encoding='utf8', newline='\n').write('''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Albion Aurora: quick start</title><meta name="description" content="Switch on the Albion Aurora, load a game from disc or tape, and see the best of it.">
<style>@BASE@
.w{max-width:66rem;margin:auto;padding-inline:1.25rem}
.top{background:var(--night);color:#f7f2e6;padding-block:clamp(2rem,5vw,4rem)}.top .w{display:grid;grid-template-columns:minmax(0,6fr) minmax(0,5fr);gap:clamp(1.5rem,4vw,3.5rem);align-items:center}
h1{font-size:clamp(2.3rem,5.4vw,4.2rem);line-height:1;letter-spacing:-.03em}.top p{font-size:1.2rem;margin:1.2rem 0 1.6rem;max-width:26em}
.on{display:inline-block;background:#f7f2e6;color:var(--night);font:700 1.15rem var(--sans);text-decoration:none;padding:.8em 1.3em;border-radius:.25em}.on:hover{background:var(--glow)}.on:focus-visible{outline-color:var(--glow)}
.caps{background:var(--glow);color:var(--night);padding-block:1.1rem;font:1.1rem/1.45 var(--sans)}
section{padding-top:clamp(2.8rem,7vw,5rem)}h2{font-size:clamp(1.8rem,3.8vw,2.7rem);line-height:1.08;letter-spacing:-.02em}h2+p{font-size:1.15rem;max-width:36em;margin-top:.8rem}h3{font-size:1.2rem;line-height:1.25}
code,kbd{font-family:Consolas,"Courier New",monospace;font-size:1em}code{font-weight:700;overflow-wrap:anywhere}b.key,kbd{font:700 .95em var(--sans);border:2px solid currentColor;border-radius:.3em;padding:.05em .4em;white-space:nowrap}
.ways{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2.5rem 3.5rem;margin-top:1.8rem}.ways>div{border-top:.4rem solid var(--ink);padding-top:.9rem}
ol.steps{padding-left:1.5em;margin:.9rem 0 0}.steps li{padding-left:.3em;margin-bottom:.7rem}.steps li::marker{font:700 1em var(--sans);color:var(--spot)}.aside{margin-top:1rem}section .w>.type{margin-top:1.2rem}
.type{display:block;background:var(--night);color:var(--glow);padding:.55rem .9rem;margin-top:.4rem;border-radius:.2em}
.picks{list-style:none;padding:0;margin:2rem 0 0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2rem 3rem}.picks li{display:grid;grid-template-columns:7rem minmax(0,1fr);gap:1.2rem;align-items:start}.picks img{box-shadow:0 .25rem .9rem #0004}.picks p{margin:.3rem 0 .5rem;line-height:1.45}
dl{margin:1.6rem 0 0}dl>div{display:grid;grid-template-columns:11rem minmax(0,1fr);gap:.2rem 1.5rem;border-top:2px solid var(--ink);padding:.9rem 0}dt{font:700 1.1rem/1.5 var(--sans)}dd{margin:0}
footer{margin-top:clamp(3rem,8vw,6rem)}footer>div{max-width:66rem}
@media(max-width:48rem){.top .w,.ways,.picks{grid-template-columns:minmax(0,1fr)}dl>div{grid-template-columns:minmax(0,1fr)}}
@media print{.on{display:none}.top,.caps,footer{background:none;color:#000}section{break-inside:avoid}}
</style></head><body>
<header class="top"><div class="w"><div><h1>Quick start</h1><p>One minute from here to a game. The two proper manuals can wait; they have waited since 1984.</p><a class="on" href="../emu/index.html" target="_blank">Open the Aurora in a new tab</a></div><img src="screens/aurora-plate.png" alt="A television with the start-up screen of the Aurora" width="1800" height="1350"></div></header>
<div class="caps"><div class="w"><b>First of all: put Caps Lock on.</b> The Aurora only knows its commands in capitals. <code>LOAD</code> works; <code>load</code> is a Mistake. Press <kbd>Enter</kbd> after every line that you type. You need a real keyboard: a telephone will not do.</div></div>
<main>
<section><div class="w"><h2>Load a game</h2><p>Disc or tape, the games are the same. Wait for the coloured bands to finish and for the word Ready.</p>
<div class="ways"><div><h3>From disc: the quick way</h3><ol class="steps">
<li>Click <b class="key">Slot</b> and choose <b>FD-1 disc drive</b>. The Aurora starts again, with a drive underneath.</li>
<li>At the drive, click <b class="key">Discs&hellip;</b> and choose <b>Games</b>.</li>
<li>Type this. In a moment it says Ready.<code class="type">LOAD "HOP IT!"</code></li>
<li>Then type<code class="type">RUN</code></li></ol><p class="aside"><code>CAT</code> shows everything that is on the disc.</p></div>
<div><h3>From tape: the way it was</h3><ol class="steps">
<li>At the recorder, click <b class="key">Real speed</b>, so that it says <b class="key">Fast loading</b>.</li>
<li>Click <b class="key">Tapes&hellip;</b> and choose one. It goes in with PLAY already down.</li>
<li>Type this, with nothing between the quotes.<code class="type">LOAD ""</code></li>
<li>When it says Ready, type<code class="type">RUN</code></li></ol><p class="aside">Is the disc drive in the slot? Then type <code>TAPE</code> first.</p></div></div></div></section>
<section><div class="w"><h2>About Fast loading</h2><p>At real speed most games take two to four minutes, with the stripes and the screeching and the picture that comes in line by line. You should do that once. It is lovely two or three times. After that, leave the button on <b>Fast loading</b>: the same tape is in within @FAST@ seconds. It is silent, and the Aurora does not notice.</p></div></section>
<section><div class="w"><h2>Begin with these</h2><p>All six are on the disc Games, and on a tape of their own. Click an inlay for the rules and the keys.</p><ul class="picks">
@PICKS@</ul></div></section>
<section><div class="w"><h2>In the game</h2><dl>
<div><dt>Nearly always</dt><dd><kbd>&larr;</kbd> <kbd>&rarr;</kbd> <kbd>&uarr;</kbd> <kbd>&darr;</kbd> to move and <kbd>Space</kbd> for everything else.</dd></div>
<div><dt>To stop</dt><dd><kbd>Esc</kbd>, and once more on the title page. If that does not help, click <b class="key">Power</b>.</dd></div>
<div><dt>Another game</dt><dd>Click <b class="key">Power</b>, and load the next one. The disc stays in.</dd></div>
<div><dt>Too much snow?</dt><dd><b class="key">TV (RF)</b> is an aerial lead of 1984. Click it for a monitor.</dd></div>
<div><dt>No sound?</dt><dd>Look whether the button says <b class="key">Sound off</b>, and click it.</dd></div></dl></div></section>
<section><div class="w"><h2>It is not only games</h2><p>Six more discs, under <b class="key">Discs&hellip;</b>. Load, then <code>RUN</code>.</p><dl>
@OTHERS@</dl></div></section>
<section><div class="w"><h2>Now you</h2><p>This is where everybody began. Type it in, and press <kbd>Esc</kbd> when you have seen enough.</p><code class="type">10 COLOUR RND(15)<br>20 PRINT "HELLO ";<br>30 GOTO 10<br>RUN</code><p class="aside">You can also copy it here and press <kbd>Ctrl</kbd>+<kbd>V</kbd> in the emulator. <kbd>Ctrl</kbd>+<kbd>C</kbd> there copies your own program, and the button <b>Listing&hellip;</b> shows it.</p><p class="aside">Want to go on? <a href="volume1.html">Volume 1: First Light</a> starts here and ends with a game of your own. <a href="magazine8.html">The Spare Room, No. 8</a> has a hedgehog to type in. Four people have checked it.</p></div></section>
</main><footer><div><p>There was no Albion Aurora, but it works. Everything else is on <a href="../index.html">the front page</a>: the history, the people, the magazines and all the books.</p></div></footer></body></html>
'''.replace('@BASE@', BASE).replace('@PICKS@', picks).replace('@OTHERS@', others).replace('@FAST@', 'ten'))
people(); index(); quickstart(); print(len(IDS), 'people')
