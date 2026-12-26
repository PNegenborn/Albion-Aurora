// The hedgehog of The Spare Room No. 8: a listing to type in.
//
//   S P O I L E R   This file knows which line has the misprint.
//   If you mean to find it yourself, stop reading here.
//
// Usage: node tools/hedgehog.js            type both versions in on an Aurora, and compare
//        node tools/hedgehog.js --picture folder
// The page prints printed(); the right version is only here, until No. 9.
'use strict';
const fs = require('fs'), path = require('path');
const LISTING = `10 REM ** THE HEDGEHOG, ONCE MORE **
20 REM For the Albion Aurora
30 COLOUR 9,0:MODE 1:SPRITE SIZE 2
40 FOR i%=0 TO 9:READ c%:PALETTE i%,c%:NEXT
50 BORDER 0:DIM r$(15)
60 REM the pictures are in the DATA
70 FOR n%=0 TO 11
80 IF n% MOD 4=0 THEN PROC read
90 a%=(n% AND 1)*8+1
100 b%=(n% AND 2)*4
110 DEFTILE 384+n%,FN s$(0),FN s$(1),FN s$(2),FN s$(3),FN s$(4),FN s$(5),FN s$(6),FN s$(7)
120 NEXT
130 REM stars above and snow below
140 FOR i%=1 TO 30
150 TILE RND(32)-1,RND(14),46
160 NEXT
170 s$="99999999":DEFTILE 200,s$,s$,"89999999",s$,"99998999",s$,s$,s$
180 FOR y%=22 TO 23:FOR x%=0 TO 31
190 TILE x%,y%,200:NEXT:NEXT
200 REM off he goes
210 REPEAT
220 SPRITE 1,96,144,392
230 FOR x%=224 TO 0 STEP -1
240 y%=146-(x% AND 3)
250 f%=(x% DIV 4 AND 1)*4
260 SPRITE 0,x%,y%,384+f%
270 IF x%=108 THEN PROC munch
280 WAIT 2
290 NEXT
300 UNTIL 0
310 DEF PROC read
320 FOR r%=0 TO 15:READ r$(r%):NEXT
330 ENDPROC
340 DEF FN s$(k%)=MID$(r$(b%+k%),a%,8)
350 DEF PROC munch
360 FOR i%=1 TO 6
370 SOUND 0,900-i%*40,12,3
380 WAIT 9:NEXT
390 SPRITE 1 OFF
400 ENDPROC
410 REM ten colours
420 DATA 1,0,48,56,20,41,58,37,43,63
430 REM one foot forward
440 DATA "0000000040400000"
450 DATA "0000004545454000"
460 DATA "0000045454545400"
470 DATA "0000454545454540"
480 DATA "0004545454545454"
490 DATA "0045454545454545"
500 DATA "0066545454545454"
510 DATA "0666654545454545"
520 DATA "0661665454545454"
530 DATA "6666666545454545"
540 DATA "1666666454545454"
550 DATA "0666666645454540"
560 DATA "0006666666666600"
570 DATA "0000666666666000"
580 DATA "0000660000066000"
590 DATA "0000770000077000"
600 REM the other foot
610 DATA "0000000040400000"
620 DATA "0000004545454000"
630 DATA "0000045454545400"
640 DATA "0000454545454540"
650 DATA "0004545454545454"
660 DATA "0045454545454545"
670 DATA "0066545454545454"
680 DATA "0666654545454545"
690 DATA "0661665454545454"
700 DATA "6666666545454545"
710 DATA "1666666454545454"
720 DATA "0666666645454540"
730 DATA "0006666666666600"
740 DATA "0000666666666000"
750 DATA "0000066000660000"
760 DATA "0000077000770000"
770 REM something to eat
780 DATA "0000000000000000"
790 DATA "0000000000000000"
800 DATA "0000000000000000"
810 DATA "0000000000000000"
820 DATA "0000000000000000"
830 DATA "0000000000000000"
840 DATA "0000000000000000"
850 DATA "0000000040000000"
860 DATA "0000002242200000"
870 DATA "0000023222220000"
880 DATA "0000223222222000"
890 DATA "0000222222222000"
900 DATA "0000222222222000"
910 DATA "0000222222222000"
920 DATA "0000022222220000"
930 DATA "0000002202200000"
`;
const RIGHT = '240 y%=146-(x% AND 3)', WRONG = '240 y%=146-(x% AND 33)';
const printed = () => LISTING.replace(RIGHT, WRONG);
module.exports = { LISTING, printed };

if (require.main === module) {
  const Aurora = require('../emu/js/aurora.js'), { picture } = require('./program.js');
  const rom = new Uint8Array(fs.readFileSync(path.join(__dirname, '..', 'rom', 'aurora.rom')));
  const i = process.argv.indexOf('--picture'), dir = i < 0 ? null : process.argv[i + 1]; let bad = 0;
  const ok = (c, what, got) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + what, got === undefined ? '' : JSON.stringify(got)); };
  const walk = (text, name) => {
    const m = new Aurora(rom), run = (n) => { while (n--) m.runFrame(); }; run(200);
    // typed in by somebody with all the time in the world
    for (const c of text + 'RUN\n') { let g = 0; while (m.ram[0x4013] !== m.ram[0x4014] && g++ < 200) run(1); m.ram[0x4003 + m.ram[0x4013]] = c === '\n' ? 13 : c.charCodeAt(0); m.ram[0x4013] = (m.ram[0x4013] + 1) & 15; run(c === '\n' ? 8 : 2); }
    const at = (n) => { const v = m.iris.vram, a = (m.iris.regs[4] & 0x7f) * 128 + n * 4; return { y: v[a], x: v[a + 1], tile: v[a + 2] | (v[a + 3] & 1) << 8 }; };
    let g = 0; while (at(0).tile !== 384 && at(0).tile !== 388) { run(1); if (++g > 2000) { if (dir) picture(m, path.join(dir, 'hh-' + name + '-stuck.png')); throw new Error(name + ': no hedgehog'); } }
    const ys = new Set(), xs = new Set(), tiles = new Set(); let apple = 0, gone = 0;
    for (let f = 0; f < 1500; f++) { run(1); const h = at(0); ys.add(h.y); xs.add(h.x); tiles.add(h.tile); if (at(1).y < 192) apple++; else gone++; if (dir && (f === 150 || f === 330 || f === 700)) picture(m, path.join(dir, `hh-${name}-${f}.png`)); }
    return { m, jump: Math.max(...ys) - Math.min(...ys), range: xs.size, feet: tiles.size, apple, gone };
  };
  const a = LISTING.split('\n'), b = printed().split('\n'), diff = a.filter((l, k) => l !== b[k]);
  ok(diff.length === 1 && a.length === b.length, 'exactly one line is different');
  const r = walk(LISTING, 'right'); delete r.m; ok(r.jump <= 4 && r.feet === 2 && r.range > 200 && r.apple && r.gone, 'as meant, he walks, and eats', r);
  const w = walk(printed(), 'printed'); delete w.m; ok(w.jump > 20 && w.range > 200, 'as printed, it runs without a message, but not as meant', w);
  const page = path.join(__dirname, '..', 'manual', 'magazine8.html');
  if (fs.existsSync(page)) { const t = [...fs.readFileSync(page, 'utf8').matchAll(/<pre class="listing">([^]*?)<\/pre>/g)].map((x) => x[1]).join('\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').split('\n').map((l) => l.trimEnd()).filter(Boolean).join('\n') + '\n'; ok(t === printed(), 'the page prints exactly this listing'); }
  console.log(bad ? bad + ' wrong' : 'all right'); process.exit(bad ? 1 : 0);
}
