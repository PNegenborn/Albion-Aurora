// Makes the discs of the shelf from the tapes in tapes/: every file is read
// from the tape signal itself and put on a formatted disc (see DISC.md).
// A loader gets the names of its own files, because on a disc two files of
// the same type cannot have the same name.
// Run: node tools/make-discs.js   -> discs/*.afd and discs/discs.json
'use strict';
const fs = require('fs');
const path = require('path');
const Tape = require('../emu/js/tape.js');
const { Disc } = require('../emu/js/disc.js');
const ROOT = path.join(__dirname, '..');

// A formatted disc with nothing on it, exactly as FORMAT leaves it.
function formatted(label) {
  const d = new Disc();
  for (let i = 0; i < 160; i++) d.tracks[i] = new Uint8Array(4608).fill(0xe5);
  d.tracks[0].fill(0); d.tracks[1].fill(0, 0, 1024);
  d.tracks[0].set(Buffer.from('AUFD\x01')); d.tracks[0].set(Buffer.from(label.padEnd(12)), 8);
  d.tracks[0][512] = d.tracks[0][513] = 255;
  return d;
}
const sector = (d, n) => { const t = Math.floor(n / 9); return d.tracks[t].subarray((n % 9) * 512, (n % 9 + 1) * 512); };

function put(d, name, type, addr, data, from = 1) {
  const fat = (b) => { const s = sector(d, 1 + (b >> 8)); return { get: () => s[(b & 255) * 2] | s[(b & 255) * 2 + 1] << 8, set: (v) => { s[(b & 255) * 2] = v & 255; s[(b & 255) * 2 + 1] = v >> 8; } }; };
  let e = null;
  for (let i = 0; i < 128 && !e; i++) { const s = sector(d, 3 + (i >> 4)).subarray((i & 15) * 32, (i & 15) * 32 + 32); if (!s[0]) e = s; }
  let first = 0xffff, last = 0, b = from - 1;
  for (let p = 0; p < data.length; p += 1536) {
    do { b++; if (b > 474) throw new Error('the disc is full'); } while (fat(b).get());
    fat(b).set(0xffff); if (last) fat(last).set(b); else first = b; last = b;
    for (let s = 0; s < 3; s++) sector(d, 15 + 3 * b + s).set(data.subarray(p + s * 512, p + s * 512 + 512));
  }
  e[0] = type + 1; e.set(Buffer.from(name.padEnd(12).slice(0, 12)), 1);
  [Math.min(data.length, 65535), addr, first].forEach((v, i) => { e[14 + i * 2] = v & 255; e[15 + i * 2] = v >> 8; });
}

// The files on a tape.
function files(name) {
  const t = new Tape(); t.loadATB(fs.readFileSync(path.join(ROOT, 'tapes', name + '.atb')));
  const out = []; let f = null;
  for (const { bytes: b } of Tape.decode(t.pulses)) {
    if (b.reduce((x, y) => x ^ y, 0)) throw new Error(name + ': a spoilt record');
    if (b[0] === 0xa5) { f = { name: String.fromCharCode(...b.slice(2, 14)).trim(), type: b[1], len: b[14] | b[15] << 8, addr: b[16] | b[17] << 8, data: [] }; out.push(f); } else f.data.push(...b.slice(2, 258));
  }
  for (const x of out) { if (x.data.length < x.len) throw new Error(name + ': too short'); x.data = Uint8Array.from(x.data.slice(0, x.len)); }
  return out;
}
// Other texts in a tokenised program: the length byte of the line follows.
function change(data, pairs) {
  const out = []; let p = 0;
  while (data[p]) {
    let s = Buffer.from(data.subarray(p + 1, p + data[p])).toString('latin1');
    for (const [a, b] of pairs) s = s.split(a).join(b);
    out.push(s.length + 1, ...Buffer.from(s, 'latin1')); p += data[p];
  }
  return Uint8Array.from([...out, ...data.subarray(p)]);
}

const DISCS = [
  { file: 'games', label: 'GAMES', name: 'Games', by: 'Albion Micro, Manchester Magic, Loose Ends, Halliwell & Daughter, Golden Mile Software, Two Pint Software, Wet Weekend, Mark Doyle and Keith Openshaw', year: 1985, text: 'Seventeen on one disc: Borealis, Space Attack!, Albyman, Blue Jax, Hop It!, Chip Shop Panic, Ship Canal, X-Version, Astroman, Night Shift, Under Glass, Nine Tables, Lock-In, Invader Overdrive, The Last One Out, And Now? and the kaleidoscope',
    put: [['borealis', 'BOREALIS'], ['spaceattack', 'SPACE ATTACK', 'SPACE'], ['albyman', 'ALBYMAN', 'ALBYMAN'], ['bluejax', 'BLUE JAX', 'BLUEJAX'], ['hopit', 'HOP IT!', 'HOPIT'], ['chipshop', 'CHIP SHOP', 'CHIPSHOP'], ['shipcanal', 'SHIP CANAL', 'CANAL'], ['xversion', 'X-VERSION', 'XVERSION'], ['astroman', 'ASTROMAN', 'ASTRO'], ['nightshift', 'NIGHT SHIFT', 'NIGHT'], ['underglass', 'UNDER GLASS', 'GLASS'], ['ninetables', 'NINE TABLES', 'TABLES'], ['lockin', 'LOCK-IN', 'LOCKIN'], ['overdrive', 'OVERDRIVE', 'ODRIVE'], ['lastone', 'LAST ONE', 'LASTONE'], ['andnow', 'AND NOW?'], ['kaleido', 'KALEIDOSCOPE'], ['demo', 'DEMO']] },
  { file: 'music', label: 'MUSIC', name: 'Music', by: 'Manchester Magic', year: 1985, text: 'Bandstand, sixteen tunes from Bach to the duck pond, Low Tide for the evenings, and room for your own', put: [['bandstand', 'BANDSTAND', 'BAND'], ['lowtide', 'LOW TIDE']], tunes: true },
  { file: 'studio', label: 'STUDIO', name: 'Aurora Studio', by: 'Albion Micro', year: 1985, text: 'The drawing program from the box, two pictures to begin with, and room for forty-nine of your own. Put the light pen on with the button Pen', put: [['studio', 'STUDIO', 'STUDIO-1']] },
  { file: 'forge', label: 'FORGE', name: 'Forge', by: 'Albion Micro', year: 1985, text: 'The editor and assembler, three examples, the game Lamplighter as a text, BASICODE for programs from the radio, and room for your own', put: [['forge', 'FORGE', 'FORGE-1'], ['basicode', 'BASICODE', 'BASICODE']], texts: [['LAMPS', 'forge/lamplighter.txt']] },
  { file: 'blaise', label: 'BLAISE', name: 'Blaise', by: 'Albion Micro', year: 1985, text: 'Pascal for the Aurora: an editor and a compiler that makes machine code, four examples, and room for your own', put: [['blaise', 'BLAISE', 'BLAISE-1']] },
  { file: 'formby', label: 'FORMBY', name: 'Formby', by: 'Albion Micro', year: 1986, text: 'Fortran for the Aurora: an editor that knows about punched cards and a compiler that makes machine code, four examples, and room for your own', put: [['formby', 'FORMBY', 'FORMBY-1']] },
  { file: 'office', label: 'BACK OFFICE', name: 'Back Office', by: 'Albion Micro', year: 1985, text: 'Ledger, the spreadsheet, Copperplate, the word processor, Pigeonhole, the card index, and Wallchart, for charts, with examples; how to print from BASIC; and room for your own', put: [['ledger', 'LEDGER', 'LEDGER-1'], ['copper', 'COPPER', 'COPPER-1'], ['pigeon', 'PIGEON', 'PIGEON-1'], ['wallchart', 'CHARTS', 'CHARTS-1'], ['printer', 'PRINTER']] },
  { file: 'cantdo', label: 'ROARRR!!', name: "It Can't Do That", by: 'Roarrr!!', year: 2023, text: 'A demo from forty years later, with music: a plasma, two towers, a tunnel and a solid that bounces over a floor', put: [['cantdo', 'CANT']] },
  { file: 'stillcant', label: 'ROARRR!! 2', name: "It Still Can't", by: 'Roarrr!!', year: 2024, text: 'A film of half a minute with music, that plays straight from the disc while it turns. Only on disc: it is fifteen times as large as the memory', put: [], film: 'stillcant' },
  { file: 'onemore', label: 'ROARRR!! 4', name: 'One More Go', by: 'Roarrr!!', year: 2024, text: 'A gold coin rolls through eight games that never were, in 3D, to a medley of famous old tunes. Straight from the turning disc, three times round in three sets of colours. Only on disc', put: [], film: 'onemore', start: 'ONE' },
  { file: 'goon', label: 'ROARRR!! 3', name: 'Oh, Go On Then', by: 'Roarrr!!', year: 2025, text: 'A flight you steer yourself, through a valley worked out on the spot. The disc drive hums the bass, the printer is the drum, and the television makes the colours', put: [['goon', 'GO ON']] },
];
function build(x) {
  const d = formatted(x.label);
  for (const [tape, name, short] of x.put) for (const f of files(tape)) {
    if (f.type === 0) put(d, name, 0, f.addr, short ? change(f.data, [['"PICTURE"', `"${short}.PIC"`], ['"GAME"', `"${short}.BIN"`], ['"PROGRAM"', `"${short}.BIN"`], ['Put in the tape with your tune.', 'Which tune?'], ['Put in the tape with your text.', 'Which text?'], ['Put in the tape with your sheet.', 'Which sheet?'], ['"Put in the tape with ";n$;"."', '"Looking for ";n$']]) : f.data);
    else put(d, f.name === 'PICTURE' ? short + '.PIC' : f.name === 'GAME' || f.name === 'PROGRAM' ? short + '.BIN' : f.name, f.type, f.addr, f.data);
  }
  for (const [name, file] of x.texts || []) put(d, name, 1, 0x8c00, require('./forge.js').pack(fs.readFileSync(path.join(ROOT, 'tapes', file), 'utf8')));
  if (x.film) { // it does not come from a tape, and it must begin on track 2: block 7
    const f = (n) => new Uint8Array(fs.readFileSync(path.join(ROOT, 'tapes', x.film, n))), l = f('loader.bin');
    put(d, x.start || 'STILL', 0, l[0] | l[1] << 8, l.slice(2)); put(d, 'PLAYER', 1, 0x8000, f('player.bin')); put(d, 'THE FILM', 1, 0, f('reel.bin'), 7);
  }
  if (x.tunes) for (const t of require('./tunes.js').all()) put(d, t.name, 1, 0xb600, t.bytes);
  return d;
}
module.exports = { formatted, build, DISCS };
if (require.main === module) {
  const dir = path.join(ROOT, 'discs'); fs.mkdirSync(dir, { recursive: true });
  for (const x of DISCS) { const a = build(x).toAFD(); fs.writeFileSync(path.join(dir, x.file + '.afd'), a); console.log(`discs/${x.file}.afd: ${a.length} bytes`); }
  fs.writeFileSync(path.join(dir, 'discs.json'), JSON.stringify(DISCS.map(({ file, name, by, year, text }) => ({ file, name, by, year, text })), null, 1) + '\n');
  const r = require('./shelf.js').make(); console.log(`emu/shelf: ${r.files} files, ${r.changed} changed`);
}
