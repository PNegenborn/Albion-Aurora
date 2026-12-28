// Makes the booklets of the programs and the printer, A5 like the manual.
// Run: node tools/booklets.js   -> manual/forge.html, blaise.html, formby.html, backoffice.html, dp1.html, bandstand.html, studio.html
// Every listing is run on the emulated Aurora first. Each booklet has a colour
// of its own, and the one of Manchester Magic does not look like Albion's.
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'manual');
const BOOKS = { forge: '#c8561b', blaise: '#2f5fa8', formby: '#8d6b1e', backoffice: '#2f7d4a', dp1: '#5a6670', bandstand: '#b3202c', studio: '#c2327e' };
const which = process.argv[2];
if (!which) { let bad = 0; for (const b of Object.keys(BOOKS)) { const r = spawnSync(process.execPath, [__filename, b], { stdio: 'inherit', env: { ...process.env, AURORA_SPOT: BOOKS[b] } }); bad += r.status ? 1 : 0; } process.exit(bad); }
const { build, frames, type, rows } = require('./manual.js');
const { INK } = require('./manual-art.js'), { stage, RED, CREAM, GOLD, DARK } = require('./leaflet-style.js');
const read = (...p) => new Uint8Array(fs.readFileSync(path.join(ROOT, ...p)));
const must = (ok, what, got) => { if (!ok) throw new Error(`${which}: ${what}: ${JSON.stringify(got)}`); };
const SPOT = BOOKS[which], P = '#f5edd8';
const page = (t) => `<rect x="2" y="2" width="296" height="176" fill="${P}"/>${t}`;
const svg = (t) => `<svg viewBox="0 0 300 180" aria-hidden="true">${t}</svg>`;
const ART = {
  anvil: svg(`<path d="M58 62 H226 Q262 62 282 50 Q276 92 222 96 H196 Q184 112 196 132 H214 V150 H92 V132 H110 Q124 112 108 96 H92 Q62 92 58 62Z" fill="${INK}"/><path d="M58 62 H226 Q262 62 282 50 L280 58 Q258 70 226 70 H60Z" fill="${SPOT}"/><rect x="112" y="46" width="66" height="14" fill="${SPOT}" stroke="${INK}" stroke-width="2.5"/><text x="145" y="57" text-anchor="middle" font-size="11" font-weight="700" font-family="Courier New,monospace" fill="${P}">3E 01 C9</text><g transform="rotate(-24 196 30)"><rect x="196" y="24" width="86" height="7" fill="${SPOT}" stroke="${INK}" stroke-width="2"/><rect x="172" y="10" width="28" height="36" fill="${INK}"/></g>${[[100, 34, -30], [92, 48, -8], [116, 24, -58], [138, 18, -84]].map(([x, y, a]) => `<path d="M0 0h13" transform="translate(${x} ${y}) rotate(${a + 180})" stroke="${INK}" stroke-width="3"/>`).join('')}`),
  triangle: svg((() => { let s = ''; const v = []; for (let r = 0; r < 6; r++) { v[r] = []; for (let c = 0; c <= r; c++) { v[r][c] = c && c < r ? v[r - 1][c - 1] + v[r - 1][c] : 1; const x = 150 + (c - r / 2) * 44, y = 20 + r * 28; s += `<rect x="${x - 20}" y="${y - 12}" width="40" height="25" fill="${v[r][c] % 2 ? SPOT : P}" stroke="${INK}" stroke-width="2"/><text x="${x}" y="${y + 6}" text-anchor="middle" font-size="15" font-weight="700" font-family="Futura,Century Gothic,sans-serif" fill="${v[r][c] % 2 ? P : INK}">${v[r][c]}</text>`; } } return s; })()),
  desk: svg(`${Array.from({ length: 9 }, (_, i) => `<rect x="30" y="${14 + i * 17}" width="150" height="8.5" fill="${SPOT}" opacity=".35"/>`).join('')}<rect x="30" y="6" width="150" height="160" fill="none" stroke="${INK}" stroke-width="2.5"/>${Array.from({ length: 10 }, (_, i) => `<circle cx="37" cy="${14 + i * 16}" r="2.2" fill="${INK}"/><circle cx="173" cy="${14 + i * 16}" r="2.2" fill="${INK}"/>`).join('')}${[34, 58, 46, 84, 70, 108].map((h, i) => `<rect x="${52 + i * 18}" y="${146 - h}" width="13" height="${h}" fill="${i % 2 ? INK : SPOT}"/>`).join('')}<path d="M48 146H166" stroke="${INK}" stroke-width="2.5"/><path d="M206 60h62v46q0 22-31 22t-31-22z" fill="${SPOT}" stroke="${INK}" stroke-width="3"/><path d="M268 70q22-2 20 17-2 17-24 17" fill="none" stroke="${INK}" stroke-width="5"/><path d="M222 48q-7-9 0-18t0-18M246 48q-7-9 0-18t0-18" fill="none" stroke="${INK}" stroke-width="3"/><path d="M196 140h84" stroke="${INK}" stroke-width="4"/><path d="M196 164l66-10 14 3-13 6z" fill="${INK}"/>`),
  printer: svg(`<path d="M70 4H230V78H70Z" fill="${P}" stroke="${INK}" stroke-width="2.5"/>${[14, 34, 54].map((y) => `<rect x="82" y="${y}" width="136" height="9" fill="${SPOT}" opacity=".4"/>`).join('')}${Array.from({ length: 6 }, (_, i) => `<circle cx="76" cy="${12 + i * 12}" r="2" fill="${INK}"/><circle cx="224" cy="${12 + i * 12}" r="2" fill="${INK}"/>`).join('')}<path d="M92 24h90M92 44h112M92 64h60" stroke="${INK}" stroke-width="3" stroke-dasharray="9 3"/><path d="M36 74H264L286 104V160H14V104Z" fill="${SPOT}" stroke="${INK}" stroke-width="3"/><path d="M52 82H248L256 95H44Z" fill="${INK}"/><rect x="128" y="80" width="26" height="14" fill="${P}" stroke="${INK}" stroke-width="2"/><path d="M14 106H286" stroke="${INK}" stroke-width="2"/><text x="32" y="138" font-size="17" font-weight="700" font-family="Futura,Century Gothic,sans-serif" fill="${P}">ALBION DP-1</text>${[196, 220, 244].map((x) => `<rect x="${x}" y="124" width="17" height="11" fill="${P}" stroke="${INK}" stroke-width="1.6"/>`).join('')}<circle cx="272" cy="129" r="4" fill="${P}" stroke="${INK}" stroke-width="1.6"/><rect x="8" y="160" width="284" height="12" fill="${INK}"/><text x="150" y="169.5" text-anchor="middle" font-size="8.5" font-weight="700" font-family="Futura,Century Gothic,sans-serif" fill="${P}">MANCHESTER TELEPHONE DIRECTORY, A TO K</text>`),
  stage: stage(148, 210, ['BAND', 'STAND'], 22, { top: 26, line: 'a music program for the Aurora', guest: `<g transform="translate(66 158)" fill="${GOLD}" stroke="${DARK}" stroke-width=".6"><ellipse cx="-12" cy="4" rx="5.6" ry="4.2" transform="rotate(-20 -12 4)"/><path d="M-7.4 2.6V-24l18-5V-3h-1.6V-22L-5.8 -17.6V3z"/><ellipse cx="5.8" cy="-1.4" rx="5.6" ry="4.2" transform="rotate(-20 5.8 -1.4)"/></g>` }),
};
const DOTS = [[60, 44, 13], [92, 26, 16], [130, 22, 12], [166, 32, 15], [44, 82, 15], [196, 60, 11]];
ART.pots = svg(`<path d="M150 8C70 8 18 44 18 96S76 174 142 174c26 0 24-20 14-32s0-28 24-28h42c34 0 54-14 54-40C276 36 216 8 150 8Z" fill="${P}" stroke="${INK}" stroke-width="4"/>${DOTS.map(([x, y, r], i) => `<circle cx="${x}" cy="${y + 10}" r="${r}" fill="${i % 2 ? INK : SPOT}"/>`).join('')}<ellipse cx="96" cy="130" rx="17" ry="13" fill="${P}" stroke="${INK}" stroke-width="4"/><g transform="rotate(38 224 96)"><rect x="216" y="6" width="17" height="92" rx="4" fill="${SPOT}" stroke="${INK}" stroke-width="3"/><path d="M216 98h17l-8.500 26z" fill="${INK}"/><rect x="221" y="62" width="7" height="20" fill="${P}" stroke="${INK}" stroke-width="2"/><path d="M224 6C224-30 262-22 262 14" fill="none" stroke="${INK}" stroke-width="4"/></g>`);
ART.card = svg((() => { // a punched card, with a curve through its holes
  let s = `<path d="M30 12H292V168H8V34Z" fill="${P}" stroke="${INK}" stroke-width="3.500"/><path d="M8 34 30 12H292V40H8Z" fill="${SPOT}"/><path d="M30 12H292V168H8V34Z" fill="none" stroke="${INK}" stroke-width="3.500"/><text x="40" y="33" font-size="16" font-weight="700" letter-spacing="6" font-family="Courier New,monospace" fill="${P}">C  FORMBY</text>`;
  for (let c = 0; c < 26; c++) { const y = Math.round(4.500 - 4 * Math.cos((c - 12.500) * 0.62) / (1 + Math.abs(c - 12.500) * 0.12)); for (let r = 0; r < 10; r++) { const hole = r === y; s += `<rect x="${20 + c * 10.200}" y="${49 + r * 11.400}" width="4.600" height="8" fill="${hole ? INK : 'none'}" stroke="${hole ? INK : SPOT}" stroke-width=".8" opacity="${hole ? 1 : 0.6}"/>`; } }
  return s; })());
const prepare = {
  forge() {
    const { forge, F, last } = require('./manual-two.js');
    const L = { first: { text: "        org &E000\nstart:  ld b,40\nagain:  ld a,b\n        out (&FE),a\n        djnz again\n        ret" } };
    const src = `        org &E000\nstart:  ld hl,&5800\n        ld b,8\nagain:  ld (hl),b\n        inc hl\n        djnz again\n        ret`; L.first.text = src;
    const m = forge(src); type(m, F(2)); frames(m, 80); must(last(m).startsWith('Good.'), 'the listing', last(m)); type(m, F(3)); frames(m, 50); if (/^Not saved/.test(last(m))) type(m, F(3)); frames(m, 100); m.keyboard.press('Space'); frames(m, 8); m.keyboard.release('Space'); frames(m, 40);
    must([8, 7, 6, 5, 4, 3, 2, 1].every((v, i) => m.ram[0x5800 + i] === v), 'eight bytes', [...m.ram.slice(0x5800, 0x5808)]);
    L.basic = { text: 'LOAD "NAME.BIN" CODE\nCALL &E000' }; return L;
  },
  blaise() {
    const { run } = require('./test-blaise.js');
    const L = { tea: { text: "program tea;\nvar\n  cups, i: integer;\nbegin\n  write('How many cups? ');\n  readln(cups);\n  for i := 1 to cups do\n    writeln('Tea for number ', i);\n  writeln(cups * 0.05:0:2, ' pounds')\nend." },
      stars: { text: "program stars;\nvar\n  i: integer;\nbegin\n  mode(3);\n  for i := 1 to 200 do\n  begin\n    ink(1 + random(15));\n    plot(random(128), random(192))\n  end;\n  repeat until key <> chr(0)\nend." },
      alone: { text: 'HIMEM &5000:LOAD "RUNTIME" CODE\nLOAD "TEA.BIN" CODE\nCALL &9C3E' } };
    const t = run(L.tea.text, '3\n'); must(/Tea for number 1\nTea for number 2\nTea for number 3\n0\.15 pounds\n$/.test(t.out), 'tea', t.out);
    const s = run(L.stars.text, ' '); must(!s.err && s.c.wrong === undefined, 'stars', s); return L;
  },
  formby() {
    const { run, S, call } = require('./test-formby.js');
    const L = { yards: { text: "C     Yards into metres\n      PROGRAM YARDS\n      WRITE (*,10)\n   10 FORMAT (' YARDS  METRES')\n      DO 30 I = 20, 100, 20\n         X = I*0.9144\n         WRITE (*,20) I, X\n   20    FORMAT (I6,F8.2)\n   30 CONTINUE\n      END" } };
    const r = run(L.yards.text); must(/ YARDS  METRES\n    20   18\.29\n[^]*   100   91\.44\n$/.test(r.out), 'yards', r.out);
    L.alone = { text: `HIMEM &5000:LOAD "RUNTIME" CODE\nLOAD "YARDS.BIN" CODE\nCALL &${r.c.at.toString(16).toUpperCase()}` }; return L;
  },
  backoffice() { return {}; },
  studio() { // the disc test types this listing too (tools/test-studio.js --part disc)
    const own = '10 HIMEM &8F80:MODE 3\n20 LOAD "MILL" CODE\n30 CALL &8F80\n40 GOTO 40', Aurora = require('../emu/js/aurora.js'), FD1 = require('../emu/js/disc.js'), { pictures } = require('./studio.js');
    const d = new FD1(); d.insert(FD1.Disc.fromAFD(read('discs', 'studio.afd'))); const m = new Aurora(read('rom', 'aurora.rom'), { device: d, cartridge: read('rom', 'carts', 'fd1.rom') }); frames(m, 300); type(m, own + '\nRUN\n'); frames(m, 700);
    const p = pictures.MILL(); let bad = 0; p.forEach((c, i) => { const b = m.iris.vram[i >> 1]; if ((i & 1 ? b & 15 : b >> 4) !== c) bad++; }); must(!bad, 'the mill in a program', bad);
    const pen = '10 MODE 3:COLOUR 15,0:CLS\n20 IF IN(&8A)<>129 THEN GOTO 20\n30 PLOT IN(&88) DIV 2,IN(&89)\n40 GOTO 20', LightPen = require('../emu/js/pen.js'), q = new LightPen(), n = new Aurora(read('rom', 'aurora.rom'), { pen: q }); frames(n, 230); type(n, pen + '\nRUN\n'); frames(n, 80); q.move(101, 60); q.press(false, true); frames(n, 40);
    const b = n.iris.vram[60 * 64 + 25]; must((b >> 4) === 15 || (b & 15) === 15, 'the pen from BASIC', [b, n.iris.regs[0]]); return { own: { text: own }, pen: { text: pen } };
  },
  bandstand() { return { own: { text: '10 HIMEM &B600\n20 LOAD "TUNE" CODE\n30 CALL &B609' } }; },
  dp1() {
    const { printerOf, read: letters } = require('./printer.js'), Aurora = require('../emu/js/aurora.js');
    const lp = '1000 DEF PROC lp(t$)\n1010 LOCAL i:t$=t$+CHR$(13)+CHR$(10)\n1020 FOR i=1 TO LEN(t$)\n1030 REPEAT:UNTIL (IN(&50) AND 1)=0\n1040 OUT &50,ASC(MID$(t$,i,1)):OUT &51,0\n1050 NEXT i\n1060 ENDPROC';
    const L = { lp: { text: lp }, hello: { text: '10 PROC lp("HELLO, PAPER")\n20 END' }, bold: { text: 'e$=CHR$(27)\nPROC lp(e$+"E"+"BOLD"+e$+"F")' }, screen: { text: 'CALL &BF00' } };
    const m = new Aurora(read('rom', 'aurora.rom')), p = printerOf(); m.printer = p; frames(m, 230); type(m, lp + '\n' + L.hello.text + '\nRUN\n'); frames(m, 200); type(m, L.bold.text + '\n'); frames(m, 200);
    const got = letters(p)[0] || []; must(got[0] === 'HELLO, PAPER' && got[1] === 'BOLD', 'on paper', got.slice(0, 3)); must(p.dots.some((d) => d[3]), 'bold', 0); return L;
  },
};
const TITLE = { forge: 'Forge', blaise: 'Blaise', formby: 'Formby', backoffice: 'Back Office', dp1: 'The DP-1 dot printer', bandstand: 'Bandstand', studio: 'Aurora Studio' };
const listings = prepare[which]();
const text = fs.readFileSync(path.join(OUT, 'supplements', which + '.html'), 'utf8').replace(/\{art:(\w+)\}/g, (_, k) => ART[k]);
build({ text, file: which + '.html', title: TITLE[which], listings, chapter: TITLE[which], prefix: { forge: 'fo-', blaise: 'bl-', formby: 'fy-', backoffice: 'bo-', bandstand: 'bt-', studio: 'st-' }[which] });
const file = path.join(OUT, which + '.html'); let h = fs.readFileSync(file, 'utf8');
// a program on cassette comes in a box, not in the ring binder: no holes
h = h.replace('</style>', '.page:not(.cover)::before{display:none!important}.keyt td:first-child{width:37mm;font-weight:700}.keyt td{font-size:9.2pt;line-height:1.3;padding:.6mm 2mm .6mm 0}.page p,.page li{overflow-wrap:break-word}.page.left .leaflet,.nomargin{margin:0}</style>');
if (which === 'bandstand') h = h.replace('Albion Aurora, Bandstand', 'Manchester Magic, Bandstand').replace('The Albion Aurora and Albion Micro never existed', 'The Albion Aurora and Manchester Magic never existed')
  .replace(/--paper:#f5edd8/, '--paper:' + CREAM).replace('</style>', `body{font-family:Rockwell,"Roboto Slab","Bookman Old Style",Georgia,serif;font-size:9.9pt}:root{--sans:Rockwell,"Roboto Slab","Bookman Old Style",Georgia,serif}.page:not(.cover){border-top:6mm solid ${RED};padding-top:17mm!important}.head{border:0!important;top:5mm!important}.head::before{content:"\\2660 \\2665 \\2663 \\2666 ";color:${RED}}.page:not(.cover)::after{top:0}</style>`);
fs.writeFileSync(file, h);
