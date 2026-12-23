// The programs of Volume 2, exactly as they are printed. asm: goes through Forge.
'use strict';
// a drawing in letters (0-F, a dot is 0) -> its tiles as lines of DB
const tiles = (art) => { const r = art.trim().split(/\s+/), o = []; for (let y = 0; y < r.length; y += 8) for (let x = 0; x < r[0].length; x += 8) for (let i = 0; i < 8; i++) o.push('        db ' + r[y + i].slice(x, x + 8).replace(/\./g, '0').match(/../g).map((h) => '&' + h).join(',')); return o; };
const named = (name, art) => { const o = tiles(art); o[0] = (name + ':').padEnd(8) + o[0].slice(8); return o.join('\n'); };
const BRICK = '222A2222 222A2222 222A2222 88888888 22222A22 22222A22 22222A22 88888888'.replace(/A/g, '8');
const WATER = '11111111 11991111 11111111 11111199 11111111 19911111 11111111 11111111';
const DUCK = `
  ................  ..........CCC...  .........CCCCC..  .........CCC1CEE
  .........CCCCCEE  ..........CCC...  ..........FFF...  7.........666...
  77.......6666...  .7777777666666..  .78888887766666.  ..788888877666..
  ...7777777666...  ....77777766....  ................  ................`;
// A small waltz of our own for chapter 6: note and length, a beat is 18 pictures.
function score(TUNE, BASS, beat = 18, bar = 3) {
  const N = 'C C# D D# E F F# G G# A A# B'.split(' '), no = (t) => N.indexOf(t.slice(0, -1)) + 1 + 12 * (+t.slice(-1) - 2);
  TUNE = TUNE || 'E4 G4 A4 | C5:2 A4 | G4 E4 G4 | D4:3 | E4 G4 A4 | C5 D5 C5 | A4 G4 E4 | G4:3 | C5 D5 E5 | D5:2 A4 | C5 A4 G4 | E4:3 | D4 E4 G4 | A4 G4 E4 | D4 E4 D4 | C4:3';
  BASS = BASS || 'C3 G3:2 | F2 C3:2 | C3 G3:2 | G2 D3:2 | C3 G3:2 | F2 C3:2 | A2 E3:2 | G2 D3:2 | F2 C3:2 | G2 D3:2 | A2 E3:2 | C3 G3:2 | G2 D3:2 | F2 C3:2 | G2 D3:2 | C3 G3:2';
  const beats = (t) => t.split(' | ').map((b) => b.split(' ').reduce((n, x) => n + +(x.split(':')[1] || 1), 0)); if ([...beats(TUNE), ...beats(BASS)].some((x) => x !== bar)) throw new Error('a bar is not full');
  const db = (name, t) => { const v = t.split(/ \| | /).map((x) => { const [k, l] = x.split(':'); return no(k) + ',' + beat * (l || 1); }), o = []; for (let i = 0; i < v.length; i += 4) o.push('        db ' + v.slice(i, i + 4).join(',')); o.push('        db 255'); o[0] = (name + ':').padEnd(8) + o[0].slice(8); return o; };
  const w = Array.from({ length: 48 }, (_, i) => Math.round(109375 / (440 * 2 ** ((i + 36 - 69) / 12)))), dw = []; for (let i = 0; i < 48; i += 5) dw.push((i ? '        ' : 'notes:  ') + 'dw ' + w.slice(i, i + 5).join(','));
  return [...db('tune', TUNE), ...db('bass', BASS), '; from low C up, four octaves', ...dw].join('\n');
}
module.exports = {
  // chapter 1
  slow: { text: '10 FOR i=0 TO 959\n20 VPOKE &3800+i*2,42\n30 NEXT' },
  fast: { asm: true, text: `start:  di
        in a,(&11)      ; IRIS, listen
        ld a,&00        ; address &3800
        out (&11),a
        ld a,&38+&40    ; &40: I write
        out (&11),a
        ld bc,960       ; so many
again:  ld a,'*'
        out (&10),a     ; the sign
        ld a,&0F
        out (&10),a     ; white, black
        dec bc
        ld a,b
        or c            ; is BC nought?
        jr nz,again
        ei
        ret` },
  edge: { asm: true, text: `start:  di
        ld a,1
        out (&12),a
        ld a,9
        out (&13),a
        ei
        ret` },
  // chapter 2
  adding: { asm: true, text: `start:  ld a,5
        add a,3
        ld b,a
        add a,b
        ret` },
  memory: { asm: true, text: `start:  ld hl,box
        ld a,(hl)
        inc a
        ld (hl),a
        ret
box:    db 41` },
  count: { asm: true, text: `start:  ld b,5
        ld a,0
more:   add a,b
        djnz more
        ld (answer),a
        ret
answer: db 0` },
  biggest: { asm: true, text: `start:  ld hl,list
        ld b,6          ; six numbers
        ld a,0          ; best so far
look:   cp (hl)
        jr nc,smaller
        ld a,(hl)       ; a better one
smaller: inc hl
        djnz look
        ld (best),a
        ret
list:   db 12,7,31,5,28,9
best:   db 0` },
  hello: { asm: true, text: `; a word in many colours
start:  di
        ld hl,&3800+12*80+26
        call place
        ld hl,words
        ld c,9          ; first colour
next:   ld a,(hl)
        or a            ; the end?
        jr z,done
        out (&10),a     ; the letter
        ld a,c
        out (&10),a     ; its colour
        inc c
        inc hl
        jr next
done:   ei
        ret

; IRIS will write from address HL on
place:  in a,(&11)
        ld a,l
        out (&11),a
        ld a,h
        or &40
        out (&11),a
        ret

words:  db "AURORA!",0` },
  // chapter 3
  under: { asm: true, text: `start:  di
        ld hl,&1000
        ld a,(hl)       ; the ROM
        ld (&D000),a
        ld (hl),42      ; write to it!
        ld a,(hl)       ; no difference
        ld (&D001),a
        ld a,0
        out (&00),a     ; ROM out
        ld a,(hl)       ; and now?
        ld (&D002),a
        ld a,1
        out (&00),a     ; ROM in
        ei
        ret` },
  switches: { asm: true, text: `start:  di
again:  ld a,0          ; row 0: 1 to 8
        out (&20),a
        in a,(&20)
        cpl             ; 1 = down
        and %1111       ; only four
        ld e,a
        ld a,1          ; the border
        out (&12),a
        ld a,e
        out (&13),a
        ld a,9          ; row 9
        out (&20),a
        in a,(&20)
        bit 0,a         ; the space bar
        jr nz,again
        ei
        ret` },
  bas: { text: 'HIMEM &E000\nLOAD "EDGE.BIN" CODE\nCALL &E000' },
  // chapter 4: the tools go under every program
  tools: { part: true, text: `; TOOLS - goes under every program
; mode 1, everything empty
setup:  ld de,&0005     ; mode 1, dark
        call reg
        ld de,&0238     ; map at &3800
        call reg
        ld de,&046F     ; sprites there
        call reg
        ld de,&0600     ; no scroll
        call reg
        ld de,&0700
        call reg
        ld hl,0
        call place
        ld bc,&4000     ; all of it
.wipe:  xor a
        out (&10),a
        dec bc
        ld a,b
        or c
        jr nz,.wipe
        ld hl,&3780
        call place
        ld a,&D0        ; no sprites
        out (&10),a
        ld de,&0025     ; picture on` },
  tools2: { part: true, text: `; register D of IRIS becomes E
reg:    ld a,d
        out (&12),a
        ld a,e
        out (&13),a
        ret
; IRIS will write from address HL on
place:  in a,(&11)
        ld a,l
        out (&11),a
        ld a,h
        or &40
        out (&11),a
        ret` },
  wall: { asm: true, with: 'tools,tools2', text: `start:  di
        call setup
        ld hl,1*32      ; tile 1
        call place
        ld hl,brick
        ld bc,32*256+&10
        otir            ; 32 bytes out
        ld hl,&3800     ; the map
        call place
        ld bc,32*32
fill:   ld a,1          ; tile 1
        out (&10),a
        xor a
        out (&10),a
        dec bc
        ld a,b
        or c
        jr nz,fill
        ei
        ret
` + named('brick', BRICK) },
  pan: { part: true, text: `        ld e,0
pan:    ei
        halt            ; next picture
        di
        inc e
        ld d,6          ; sideways
        call reg
        ld a,9          ; space bar?
        out (&20),a
        in a,(&20)
        bit 0,a
        jr nz,pan
        ei
        ret` },
  duck: { asm: true, text: `start:  di
        call setup
        ld hl,2*32      ; tile 2
        call place
        ld hl,water
        ld bc,32*256+&10
        otir
        ld b,128        ; tiles 4 to 7
        ld hl,4*32
        call place
        ld hl,duck
        otir
        ld hl,&3800+13*64
        call place      ; the canal
        ld bc,19*32
fill:   ld a,2
        out (&10),a
        xor a
        out (&10),a
        dec bc
        ld a,b
        or c
        jr nz,fill
        ld c,1          ; X
        ld b,0          ; to the right` },
  swim: { part: true, text: `swim:   ei
        halt            ; next picture
        di
        call show
        ld a,(step)
        add a,c
        ld c,a
        jr z,turn       ; one bank
        cp 240
        jr nz,look      ; not the other
turn:   ld a,(step)
        neg             ; 1 or -1
        ld (step),a
        ld a,b
        xor 2           ; mirror him
        ld b,a
look:   ld a,9          ; space bar?
        out (&20),a
        in a,(&20)
        bit 0,a
        jr nz,swim
        ei
        ret` },
  duckdata: { part: true, text: `; the duck in the sprite table
show:   ld hl,&3780
        call place
        ld a,92         ; Y
        out (&10),a
        ld a,c          ; X
        out (&10),a
        ld a,4          ; first tile
        out (&10),a
        ld a,b          ; which way
        out (&10),a
        ld a,&D0        ; that is all
        out (&10),a
        ret
step:   db 1
` + named('water', WATER) },
  duckart: { part: true, text: named('duck', DUCK) },
  // chapter 5
  bell1: { asm: true, with: 'bell2,tools,tools2', text: `start:  di
        ld a,&C3        ; JP
        ld (&0038),a    ; under the ROM
        ld hl,bell
        ld (&0039),hl   ; to here
        ld hl,&45ED     ; RETN
        ld (&0066),hl   ; for RESET
        ld a,0
        out (&00),a     ; ROM out
        ei
work:   ld a,9          ; space bar?
        out (&20),a
        in a,(&20)
        bit 0,a
        jr nz,work
        di
        ld a,1
        out (&00),a     ; ROM in
        ei
        ret` },
  bell2: { part: true, text: `bell:   push af
        push de
        in a,(&11)      ; yes, I heard
        ld a,(tick)
        inc a
        cp 50           ; one second?
        jr c,.not
        ld a,(edge)
        inc a
        and 15
        ld (edge),a
        ld e,a
        ld d,1          ; the border
        call reg
        xor a
.not:   ld (tick),a
        pop de
        pop af
        ei
        ret
tick:   db 0
edge:   db 0` },
  bells: { part: true, text: `; our own bell, for every line
bells:  ld de,&0065     ; both bells on
        call reg
        ld a,&C3        ; JP
        ld (&0038),a
        ld hl,bell
        ld (&0039),hl
        ld hl,&45ED     ; RETN
        ld (&0066),hl
        ld hl,sky
        ld (where),hl
        xor a
        out (&00),a     ; ROM out
        ret
; wait for the end of the picture
frame:  ei
.wait:  halt
        ld a,(done)
        or a
        jr z,.wait
        xor a
        ld (done),a
        di
        ret
; everything as it was
quiet:  ld de,&0025
        call reg
        ld de,&1000     ; pot 0: black
        call reg
        ld a,1
        out (&00),a     ; ROM in
        ei
        ret` },
  sky: { part: true, text: `bell:   push af
        ld a,16         ; pot 0
        out (&12),a
        ld a,(next)
        out (&13),a     ; just in time
        push hl
        in a,(&11)      ; which bell?
        rlca
        jr c,.top
        ld hl,(where)
.set:   ld a,8          ; wake me here
        out (&12),a
        ld a,(hl)
        out (&13),a
        inc hl
        ld a,(hl)       ; next colour
        ld (next),a
        inc hl
        ld (where),hl
        pop hl
        pop af
        ei
        ret
.top:   ld a,1
        ld (done),a     ; for FRAME
        ld hl,sky
        jr .set
next:   db 1
done:   db 0
where:  dw sky
sky:    db 8,&02,17,&12,26,&22,35,&21
        db 44,&31,53,&30,62,&34,71,&38
        db 80,&39,89,&3D,103,&01
        db 255,&01` },
  // chapter 6
  note: { asm: true, with: 'psg', text: `start:  ld de,&0738     ; tones on
        call psg
        ld de,&00D1     ; 209: how high
        call psg
        ld de,&0100
        call psg
        ld de,&080F     ; loudest
        call psg
        ld b,25         ; half a second
.wait:  halt
        djnz .wait
        ld de,&0800     ; silence
        call psg
        ret` },
  psg: { part: true, text: `; sound register D becomes E
psg:    ld a,d
        out (&30),a
        ld a,e
        out (&31),a
        ret` },
  splash: { part: true, text: `; a splash, on voice C
splash: ld de,&0608     ; a dark hiss
        call psg
        ld de,&0B00
        call psg
        ld de,&0C10     ; dies slowly
        call psg
        ld de,&0A10     ; let it die
        call psg
        ld de,&0D09     ; now!
        jp psg` },
  music: { part: true, text: `; the band plays on: once a picture
music:  push bc
        ld ix,voice1
        call voice
        ld ix,voice2
        call voice
        pop bc
        ret
voice:  dec (ix+2)      ; still busy?
        jr nz,.fade
        ld l,(ix+0)
        ld h,(ix+1)
.next:  ld a,(hl)       ; which note
        inc hl
        cp 255
        jr nz,.note
        ld l,(ix+3)     ; end: again
        ld h,(ix+4)
        jr .next
.note:  ld c,(hl)       ; how long
        inc hl
        ld (ix+2),c
        ld (ix+0),l
        ld (ix+1),h
        add a,a         ; two bytes
        ld e,a
        ld d,0
        ld hl,notes-2
        add hl,de
        ld d,(ix+5)
        ld e,(hl)
        call psg
        inc hl
        inc d
        ld e,(hl)
        call psg
        ld a,13` },
  music2: { part: true, text: `.loud:  ld (ix+7),a
        ld d,(ix+6)
        ld e,a
        jp psg
.fade:  ld a,(ix+2)     ; softer, now
        and 3           ; and then
        ret nz
        ld a,(ix+7)
        or a
        ret z
        dec a
        jr .loud
; the start and the end
sound:  ld de,&071C     ; tones, hiss
        jp psg
hush:   ld de,&0800
        call psg
        ld d,9
        call psg
        ld d,10
        jp psg
; place, time, start, registers, level
voice1: dw tune
        db 1
        dw tune
        db 0,8,0
voice2: dw bass
        db 1
        dw bass
        db 2,9,0` },
  score: { part: true, text: score() },
  stick: { asm: true, with: 'tools,tools2', text: `start:  di
again:  ld a,14         ; joystick 1
        out (&30),a
        in a,(&31)
        cpl             ; 1 = pushed
        and %11111
        ld e,a
        ld d,1          ; the border
        call reg
        bit 4,e         ; fire?
        jr z,again
        ei
        ret` },
};
module.exports.duck.with = 'swim,duckdata,duckart,tools,tools2';
const LAMP = require('./manual-two-lamp.js')(score); Object.assign(module.exports, LAMP.listings);
Object.assign(module.exports, require('./manual-two-basic.js').listings);
Object.defineProperty(module.exports, 'ART', { value: { BRICK, DUCK, ...LAMP.art } });   // (not a listing)
