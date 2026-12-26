// Lamplighter, the game of chapter 7 of Volume 2. The reader types it in five
// steps; after each step there is something to see. The pictures are drawn here
// with letters, the colours 0 to F, and the listings get their bytes from them.
'use strict';
const T = {                                         // 8 by 8 each, tiles 1 to 15
  brick: '22822222 22822222 88888888 22222822 22222822 88888888 22822222 88888888',
  window: '22888822 28EE8E82 28EE8E82 28888882 28EE8E82 28EE8E82 88888888 22222222',
  roof: '66866686 88888888 86668666 88888888 66866686 88888888 86668666 11111111',
  chimney: '........ ........ .888888. .222222. .228222. .222282. .222222. .228222.',
  head: '22888222 28FFF822 28EFE822 28EFE822 28EEE822 22888222 22181222 22818222',
  post: '22818222 22818222 88818888 22818822 22818822 88818888 22818222 88818888',
  foot: '22818222 22818222 88818888 22818822 22818822 88111888 21111122 11111111',
  door: '28888882 28666682 28688682 28688682 28688682 28688682 28666682 28666682',
  step: '28666682 286666E2 28666682 28666682 28688682 28688682 28666682 87777778',
  path: '77777777 88888888 78887888 88888888 88788878 88888888 11111111 11111111',
  ladder: '.6....6. .666666. .6....6. .6....6. .666666. .6....6. .6....6. .666666.',
  water: '11111111 11991111 11111111 11111199 11111111 19911111 11111111 11119911',
  moon: '..FFF... .FF..... FF...... FF...... FF....F. .FFFFF.. ..FFF... ........',
};
const MAN = `......1111......
.....111111.....
....11111111....
.....FFFFF......
.....F1FFF.....E
......FFF.....EE
....7777777...6.
...77777777777..
...77.7777...6..
...F..7777...6..
......7777...6..
......8888...6..
......8..8......
.....88..88.....
.....88...8.....
.....111..111...`;
const LEGS = `......7777......
......8888......
.......88.......
.......88.......
.......88.......
.......111......`;                                   // the last six rows, together
const WIND = `................
.......777......
......7...7.....
..........7.....
..FFFFFFFF......
................
.777777777777...
.............7..
..........7..7..
...........77...
.FFFFFFFF.......
.........F......
.....F...F......
......FFF.......
................
................`;
const hex = (rows) => rows.flatMap((x) => x.replace(/\./g, '0').match(/../g).map((k) => '&' + k));
const lines = (b, n = 8) => { const o = []; for (let i = 0; i < b.length; i += n) o.push(' db ' + b.slice(i, i + n).join(',')); return o; };
const tile = (k) => hex(T[k].split(/\s+/));
const quarters = (a) => { const r = a.trim().split(/\s+/); return [[0, 0], [0, 8], [8, 0], [8, 8]].flatMap(([y, x]) => hex(r.slice(y, y + 8).map((l) => l.slice(x, x + 8)))); };
const step = [...MAN.split('\n').slice(0, 10), ...LEGS.split('\n')].join('\n');

module.exports = (score) => {
  const L = {};
  L.lamp1 = { asm: true, text: `; LAMPLIGHTER
start:  di
        call setup
        call paint
        call bells
        call sound
        xor a
        ld (night),a
new:    call begin
play:   call frame
        call music
        call show
        call read
        call man
        call lamp
        call wind
        call sunset
        ld a,(count)    ; all twelve?
        cp 12
        jp z,won
        ld a,(black)    ; too late?
        or a
        jp nz,lost
        ld a,1          ; ESC?
        out (&20),a
        in a,(&20)
        bit 5,a
        jr nz,play
        call hush
        ld de,&1322     ; purple again
        call reg
        jp quiet` };
  L.lampstubs = { part: true, text: `; not written yet:
show:
read:
man:
lamp:
wind:
sunset: ret
won:
lost:   jp new
mandata:` };
  L.lamppaint = { part: true, text: `; the tiles, dark and lit
paint:  ld de,&0100     ; border: sky
        call reg
        ld de,&1301     ; pot 3: dark
        call reg
        ld hl,32
        call place
        ld hl,tiles     ; first: dark
        ld bc,480
.dark:  ld a,(hl)
        rrca
        rrca
        rrca
        rrca
        call dim        ; the left dot
        add a,a
        add a,a
        add a,a
        add a,a
        ld e,a
        ld a,(hl)
        call dim        ; the right dot
        or e
        out (&10),a
        inc hl
        dec bc
        ld a,b
        or c
        jr nz,.dark
        ld hl,17*32     ; then: lit
        call place
        ld hl,tiles
        ld bc,&10       ; 256
        otir
        ld b,480-256
        otir
        ld hl,32*32     ; the sprites
        call place
        ld hl,mandata
        ld b,0
        otir
        ld b,128
        otir
        ret
dim:    push hl
        and 15
        ld hl,night1
        add a,l
        ld l,a
        jr nc,.ok
        inc h
.ok:    ld a,(hl)
        pop hl
        ret
; what is left of each colour at night
night1: db 0,3,1,1,1,1,1,1
        db 3,1,1,1,1,1,3,8` };
  L.lampbegin = { part: true, text: `; a new night
begin:  ld hl,count
        ld b,black-count+1
.zero:  ld (hl),0
        inc hl
        djnz .zero
        ld a,11
        ld (dusk),a
        ld hl,&A078     ; Y 160, X 120
        ld (manx),hl
        ld a,2
        ld (street),a
        ld a,(night)    ; now harder
        cp 11
        jr c,.ok
        ld a,11
.ok:    add a,a
        ld c,a
        add a,a
        add a,a
        add a,c         ; ten times
        ld c,a
        ld a,185
        sub c
        ld (pace),a
        ld (ticks),a
        ld (pause),a
        call colour
        ld hl,&3800     ; the moons
        call place
        ld a,(night)
        ld c,a
        ld b,32
.moon:  ld a,c
        or a
        jr z,.none
        dec c
        ld a,29
.none:  out (&10),a
        xor a
        out (&10),a
        djnz .moon` };
  L.lampbegin2 = { part: true, text: `        ld hl,&3DC0     ; the canal
        call place
        ld b,32
.water: ld a,28
        out (&10),a
        xor a
        out (&10),a
        djnz .water
        ld c,0          ; twelve pieces
.piece: push bc
        call frame
        call music
        pop bc
        call piece
        inc c
        ld a,c
        cp 12
        jr nz,.piece
        ret
; the sky: nine bands out of the list
colour: ld hl,evening
        ld a,(dusk)
        ld e,a
        ld d,0
        add hl,de
        ld a,(hl)
        ld (sky+17),a   ; the top one
        ld de,sky+1
        ld b,8
.band:  inc hl
        ld a,(hl)
        ld (de),a
        inc de
        inc de
        djnz .band
        ret
evening:
        db 0,0,0,0,0,0,0,0,0,0,1,1
        db 2,&12,&22,&21
        db &31,&30,&34,&39` };
  L.lamppiece = { part: true, text: `; draw the piece of street of lamp C
piece:  push bc
        ld b,0
        ld hl,stairs
        add hl,bc
        ld a,(hl)       ; 11: a ladder
        ld (steps),a
        ld hl,lamps
        add hl,bc
        ld a,(hl)       ; 0, or 16: lit
        ld (light),a
        ld a,c
        rrca
        rrca
        and 3           ; which street
        add a,a
        ld hl,rows
        add a,l
        ld l,a
        ld a,h
        adc a,0
        ld h,a
        ld e,(hl)
        inc hl
        ld d,(hl)
        ld a,c
        and 3           ; how far along
        add a,a
        add a,a
        add a,a
        add a,a
        ld l,a
        ld h,0
        add hl,de       ; on the map
        ld de,house
        ld c,7
.row:   call place
        ld b,8
.tile:  ld a,(de)
        inc de
        cp 11
        jr nz,.no
        ld a,(steps)
.no:    or a
        jr z,.sky       ; sky stays sky
        push hl
        ld hl,light
        or (hl)
        pop hl
.sky:   out (&10),a
        xor a
        out (&10),a
        djnz .tile
        push de
        ld de,64        ; a line down
        add hl,de
        pop de
        dec c
        jr nz,.row
        pop bc
        ret` };
  L.lampdata = { part: true, text: `rows:   dw &3880,&3A40,&3C00
house:  db 0,0,0,0,0,4,0,11
        db 3,3,3,3,3,3,3,11
        db 1,2,1,5,1,2,1,11
        db 1,1,1,6,1,1,1,11
        db 1,8,1,6,1,2,1,11
        db 1,9,1,7,1,1,1,11
        db 10,10,10,10,10,10,10,10
; where the ladders are; none below
stairs: db 0,0,0,0, 11,0,11,0
        db 0,11,11,0, 0,0,0,0
; what we remember
night:  db 0
dusk:   db 0
manx:   db 0
many:   db 0            ; behind MANX
street: db 0
pace:   db 0
ticks:  db 0
pause:  db 0
steps:  db 0
light:  db 0
keys:   db 0
chance: db 1
count:  db 0            ; from here: 0
lamps:  ds 12
todo:   db 0
way:    db 0
look:   db 0
gustx:  db 0
gusts:  db 0
gustd:  db 0
black:  db 0            ; to here` };
  L.lampsky = { part: true, text: `sky:    db 23,0,44,0,65,0,86,0
        db 107,0,128,0,149,0,170,0
        db 255,0` };
  const names = Object.keys(T);
  names.splice(10, 0); // tile numbers: brick 1 ... foot 7, door 8, step 9, path 10, ladder 11, water 12, moon 13
  const tiles = names.flatMap((k, i) => [`; ${i + 1}: ${k}`, ...lines(tile(k))]); tiles.push('; 14, 15: free', ' ds 64');
  L.lamptiles = { part: true, text: 'tiles:\n' + tiles.join('\n') };
  L.lampsprites = { part: true, text: ['mandata:', '; standing', ...lines(quarters(MAN)), '; a step', ...lines(quarters(step)), '; the wind', ...lines(quarters(WIND))].join('\n') };
  L.lampman = { part: true, text: `; keys and joystick, in one byte
read:   ld a,9
        out (&20),a
        in a,(&20)
        cpl
        and %11111
        ld e,a
        ld a,14
        out (&30),a
        in a,(&31)
        cpl
        and %11111
        add a,a         ; like row 9
        or e
        ld (keys),a
        ret
; the sprites
show:   ld hl,&3780
        call place
        ld a,(many)
        dec a
        out (&10),a
        ld a,(manx)
        out (&10),a
        rrca            ; 8 dots a step
        and 4
        add a,32
        out (&10),a
        ld a,(look)
        out (&10),a
        ld a,(pause)    ; any wind?
        or a
        jr nz,.no
        ld a,(gusts)    ; times 56
        ld b,a
        or a
        ld a,47
        jr z,.top
.down:  add a,56
        djnz .down
.top:   out (&10),a
        ld a,(gustx)
        out (&10),a
        ld a,40
        out (&10),a
        ld a,(gustd)
        rlca            ; to the left?
        and 1
        add a,a
        out (&10),a
.no:    ld a,&D0
        out (&10),a
        ret` };
  L.lampman2 = { part: true, text: `man:    ld a,(todo)     ; on a ladder?
        or a
        jr z,.walk
        dec a
        ld (todo),a
        ld hl,way
        ld a,(many)
        add a,(hl)
        ld (many),a
        ret
.walk:  ld a,(keys)
        ld c,a
        ld a,(manx)
        bit 4,c         ; right
        jr z,.left
        cp 240
        ret z
        add a,2
        ld (manx),a
        xor a
        ld (look),a
        ret
.left:  bit 3,c
        jr z,.up
        or a
        ret z
        sub 2
        ld (manx),a
        ld a,2
        ld (look),a
        ret
.up:    ld a,(street)
        bit 1,c
        jr z,.down
        call ladder
        ret z
        ld bc,&FEFF     ; 2 up
        jr .climb
.down:  bit 2,c
        ret z
        inc a
        call ladder
        ret z
        ld bc,&0201
.climb: ld a,b
        ld (way),a
        ld a,(street)
        add a,c
        ld (street),a
        ld a,28
        ld (todo),a
        ld a,(manx)     ; the middle
        sub 48
        and &C0
        add a,52
        ld (manx),a
        ret` };
  L.lampman3 = { part: true, text: `; a ladder up from street A, here?
ladder: add a,a
        add a,a
        ld e,a
        ld a,(manx)
        sub 48
        ld d,a
        and 63
        cp 9
        jr c,.near
        xor a
        ret
.near:  ld a,d
        rlca
        rlca
        and 3
        add a,e
        ld e,a
        ld d,0
        ld hl,stairs
        add hl,de
        ld a,(hl)
        or a
        ret` };
  L.lamplamp = { part: true, text: `lamp:   ld a,(keys)
        and &21         ; space, fire
        ret z
        call near
        ret nc
        ld a,(hl)
        or a
        ret nz          ; it burns
        ld (hl),16
        ld hl,count
        inc (hl)
        call piece
ding:   ld de,&0738     ; C: tone
        call psg
        ld de,&0445
        call psg
        ld de,&0500
        call psg
        jr fades
hiss:   ld de,&071C     ; C: hiss
        call psg
        ld de,&0610
        call psg
fades:  ld de,&0B00
        call psg
        ld de,&0C10
        call psg
        ld de,&0A10
        call psg
        ld de,&0D09
        jp psg
; carry: the man is at lamp C, HL there
near:   ld a,(todo)
        or a
        ret nz
        ld a,(street)
        ld e,a
        ld a,(manx)
        sub 12
        ld c,a
        and 63
        cp 16
        ret nc
which:  ld a,c          ; C and E to C
        rlca
        rlca
        and 3
        add a,e
        add a,e
        add a,e
        add a,e
        ld c,a
        ld b,0
        ld hl,lamps
        add hl,bc
        scf
        ret` };
  L.lampwind = { part: true, text: `wind:   ld hl,pause
        ld a,(hl)
        or a
        jr z,.blow
        dec (hl)
        ret nz
        call random     ; which street?
        and 3
        cp 3
        jr nz,.ok
        ld a,1
.ok:    ld (gusts),a
        ld b,2          ; how fast?
        ld a,(night)
        cp 3
        jr c,.slow
        ld b,4
.slow:  call random     ; which way?
        rlca
        ld a,b
        jr c,.way
        neg
.way:   ld (gustd),a
        ret
.blow:  ld hl,gustd
        ld a,(gustx)
        add a,(hl)
        ld (gustx),a
        jr nz,.on
        ld a,(pace)     ; it is gone
        ld (pause),a
        ret
.on:    sub 20          ; at a lamp?
        ld c,a
        and 63
        ret nz
        ld a,(gusts)
        ld e,a
        call which
        ld a,(hl)
        or a
        ret z           ; not lit
        push hl
        push bc
        call near       ; the man?
        pop de
        pop hl
        jr nc,.out
        ld a,c
        cp e
        ret z           ; sheltered
.out:   ld (hl),0
        ld c,e
        ld hl,count
        dec (hl)
        call piece
        jp hiss
random: ld a,(chance)
        ld c,a          ; (B is in use)
        ld a,r          ; any number
        add a,c
        rrca
        xor c
        ld (chance),a
        ret` };
  L.lampend = { part: true, text: `sunset: ld hl,ticks
        dec (hl)
        ret nz
        ld a,(pace)
        ld (hl),a
        ld hl,dusk
        ld a,(hl)
        or a
        jr z,.dark
        dec (hl)
        jp colour
.dark:  inc a
        ld (black),a
        ret
; twelve lamps, all at once
won:    ld a,1
        ld (pause),a
        ld b,120
.wait:  push bc
        call frame
        call music
        call show
        pop bc
        ld a,b
        and 15
        push bc
        call z,ding
        pop bc
        djnz .wait
        ld hl,night
        inc (hl)
        jp new
; the night was first
lost:   call hiss
.wait:  call frame
        call music
        call read
        ld a,(keys)
        and &21
        jr z,.wait
        xor a
        ld (night),a
        jp new` };
  const s = score('A4 C5 E5 D5 | C5:2 A4:2 | B4 D5 G4 B4 | A4:4 | E4 A4 C5 B4 | A4:2 F4:2 | G#4 B4 A4 G#4 | A4:4 | E5 D5 C5 B4 | C5:2 E5:2 | D5 C5 B4 A4 | G4:4 | F4 A4 C5 A4 | E4:2 A4:2 | B4 A4 G#4 B4 | A4:4',
    'A2:2 E3:2 | F2:2 C3:2 | G2:2 D3:2 | A2:2 E3:2 | A2:2 E3:2 | F2:2 C3:2 | E2:2 B2:2 | A2:2 E3:2 | A2:2 E3:2 | A2:2 C3:2 | D3:2 F2:2 | C3:2 G2:2 | F2:2 C3:2 | A2:2 E3:2 | E2:2 B2:2 | A2:4', 16, 4);
  L.lamptune = { part: true, text: s.split('\n; from low C')[0] };
  // Long pieces go over two pages or three: nameA, nameB, nameC.
  const cut = (k, ...at) => { let t = L[k].text; const o = []; for (const a of at) { const i = t.indexOf('\n' + a); if (i < 0) throw new Error(k + ': no ' + a); o.push(t.slice(0, i)); t = t.slice(i + 1); } o.push(t); const e = Object.entries(L); for (const x of Object.keys(L)) delete L[x]; for (const [x, v] of e) if (x === k) o.forEach((q, i) => { L[k + 'ABC'[i]] = { part: true, text: q }; }); else L[x] = v; };
  cut('lamppaint', '        ld hl,17*32'); cut('lampbegin', '        call colour'); cut('lampbegin2', '; the sky: nine'); cut('lamppiece', '        ld a,c\n        and 3 '); cut('lamptiles', '; 8: door'); cut('lampsprites', '; a step');
  cut('lampman', '; the sprites'); cut('lampman2', '.up:'); cut('lamplamp', 'hiss:'); cut('lampwind', '.blow:', 'random:'); cut('lampend', '; twelve lamps');
  return { listings: L, art: { MAN, WIND } };
};
