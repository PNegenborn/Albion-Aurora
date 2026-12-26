; ===========================================================================
;  X-VERSION                                       by Peter Negenborn
;  (C) 1985 Albion Micro Ltd, Manchester
;
;  A ship on a grid eats every pod. Round the grid runs a track, and what
;  rides on it shoots inwards as soon as you are in front of it. A skull that
;  is hit bursts into eight pieces, a mine burns a cross, a nuke is a nuke.
;
;  Everything on the grid is a TILE: the pods, the laser beams and the
;  blasts. The crossings of the grid are 8 pixels apart, just like the tiles,
;  so a pod costs two bytes. The ship, the enemies and the shots are sprites;
;  they take turns when there are more than four on a line, but the ship is
;  always number one and never flickers.
;
;  The track is four palette registers that change places: the colours run
;  round the screen and not one byte of video RAM is written for it.
; ===========================================================================

VDATA   equ &10
VCTRL   equ &11
VREG    equ &12
VVAL    equ &13
KBD     equ &20
AYREG   equ &30
AYVAL   equ &31
MAP     equ &3800
SPRTAB  equ &3F80

; the grid on the screen, in tiles; the track runs round it
GX      equ 3
GY      equ 4
GW      equ 26
GH      equ 17
LEFT    equ 8                   ; the track, in pixels
RIGHT   equ 240
TOP     equ 16
BOTTOM  equ 176
STARTX  equ (GX+13)*8
STARTY  equ (GY+8)*8

; directions
UP      equ 1
DOWN    equ 2
WEST    equ 3
EAST    equ 4

; what is in a cell
C_POD   equ 1
C_SKULL equ 2
C_MINE  equ 3
C_NUKE  equ 4
C_ITEM  equ 5
C_WALL  equ 6                   ; from here on nobody can fly

NFOES   equ 8
FOELEN  equ 10
NSHOTS  equ 20
SHOTLEN equ 12
NLASERS equ 6
NNUKES  equ 40
NBANGS  equ 4

        org &8000

start:  di
        ld (oldsp),sp
        ld a,i
        ld (oldi),a
        ld hl,V+8               ; all variables 0
        ld de,V+9
        ld bc,VLEN-9
        ld (hl),0
        ldir
        call silence
        call video_init
        ld a,&FD                ; the interrupt vector: IM 2 reads &FDFF
        ld i,a
        ld hl,interrupt
        ld (&FDFF),hl
        im 2
        ld hl,noline
        ld (lines),hl
        ld (lineptr),hl
        ld de,logolines         ; the logo is on lines 32-55
        ld a,31
        ld b,13
.ll:    ld (de),a
        inc de
        inc de
        add a,2
        djnz .ll
        ld a,255
        ld (de),a
        ld hl,&0100             ; a best score to beat: 1000
        ld (best),hl
        ei
main:   call title
        jr c,quit
        call play
        jr main

quit:   di
        call silence
        ld hl,&4080             ; the palette as BASIC knows it
        ld c,16
.pal:   ld a,c
        out (VREG),a
        ld a,(hl)
        out (VVAL),a
        inc hl
        inc c
        bit 5,c
        jr z,.pal
        ld a,(&402E)            ; the register the ROM had chosen
        out (VREG),a
        ld a,(oldi)
        ld i,a
        im 1
        ld sp,(oldsp)
.key:   call escape
        jr z,.key
        ei
        ret

; ===========================================================================
;  Interrupt. Register 31 is always the chosen one, so a new colour for it is
;  out at once. The table has [line][colour]; line 255 never comes.
; ===========================================================================
interrupt:
        push af
        ld a,(nextcol)
        out (VVAL),a
        in a,(VCTRL)
        rlca
        jr c,.frame
        push hl
        ld hl,(lineptr)
        jr .next
.frame: push hl
        ld hl,clock
        inc (hl)
        ld a,1
        ld (newframe),a
        ld hl,(lines)
.next:  ld a,8
        out (VREG),a
        ld a,(hl)
        inc hl
        out (VVAL),a
        ld a,31
        out (VREG),a
        ld a,(hl)
        inc hl
        ld (nextcol),a
        ld (lineptr),hl
        pop hl
        pop af
        ei
        reti

; Palette register C = A.
setpal: push af
        ld a,c
        di
        out (VREG),a
        pop af
        out (VVAL),a
        ld a,31
        out (VREG),a
        ei
        ret

; ===========================================================================
;  Video RAM
; ===========================================================================
setw:   ld a,l                  ; write from HL on
        di
        out (VCTRL),a
        ld a,h
        or &40
        out (VCTRL),a
        ei
        ret

copy:   ld a,(hl)               ; BC bytes from HL
        inc hl
        out (VDATA),a
        dec bc
        ld a,b
        or c
        jr nz,copy
        ret

video_init:                     ; interrupts are off, so no setw here
        xor a
        ld c,0
        call vreg
        in a,(VCTRL)
        ld hl,vregs
.r:     ld a,(hl)
        inc hl
        cp 255
        jr z,.tiles
        ld c,(hl)
        inc hl
        call vreg
        jr .r
.tiles: xor a
        out (VCTRL),a
        ld a,&40
        out (VCTRL),a
        ld hl,g_first
        ld bc,N_FIRST*32
        call copy
        ld c,&11                ; the font in white and in cyan
        call font
        ld c,&33
        call font
        ld hl,g_logo
        ld bc,(N_LOGO+N_SPR)*32
        call copy
        xor a
        out (VCTRL),a
        ld a,&78
        out (VCTRL),a
        ld bc,2048
.map:   xor a
        out (VDATA),a
        dec bc
        ld a,b
        or c
        jr nz,.map
        ld a,&80
        out (VCTRL),a
        ld a,&7F
        out (VCTRL),a
        ld a,&D0
        out (VDATA),a
        xor a
        ld c,&65                ; tiles, picture, frame and line interrupt
        call vreg
        ld a,31
        out (VREG),a
        ret
vreg:   out (VREG),a            ; IRIS register A = C
        ld a,c
        out (VVAL),a
        ret

vregs:  db 1,0, 2,&38, 4,&7F, 6,0, 7,0, 8,255, 9,0
        db 16,0, 17,&3F, 18,&20, 19,&1F, 20,&0A, 21,&33, 22,&23, 23,&13
        db 24,&23, 25,&31, 26,&27, 27,&38, 28,&1D, 29,&3C, 30,&15, 31,&3F
        db 255

font:   ld hl,g_font            ; 64 characters; C = the colour, twice
        ld de,512
.byte:  ld b,(hl)
        inc hl
        push de
        ld e,4
.pair:  xor a
        rl b
        jr nc,.p1
        or &F0
.p1:    rl b
        jr nc,.p2
        or &0F
.p2:    and c
        out (VDATA),a
        dec e
        jr nz,.pair
        pop de
        dec de
        ld a,d
        or e
        jr nz,.byte
        ret

; HL = the place in the map of row B, column C.
place:  ld l,b
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        ld a,c
        add a,a
        add a,l
        ld l,a
        ld a,h
        adc a,MAP/256
        ld h,a
        ret

; The text at DE up to a 0, at row B, column C: white, or cyan.
print:  ld hl,T_WHITE-32
        jr printhl
printc: ld hl,T_CYAN-32
printhl:
        push hl
        call place
        call setw
        pop hl
.c:     ld a,(de)
        or a
        ret z
        inc de
        call putc
        jr .c
putc:   push hl
        add a,l
        ld l,a
        ld a,h
        adc a,0
        ld h,a
        ld a,l
        out (VDATA),a
        ld a,h
        nop
        out (VDATA),a
        pop hl
        ret

; Text DE in the middle of row B.
middle: push de
        ld c,32
.len:   ld a,(de)
        inc de
        or a
        jr z,.go
        dec c
        jr .len
.go:    srl c
        pop de
        jr print

; The score at HL (3 bytes BCD, low first) and a last 0. The place is set.
number: inc hl
        inc hl
        ld c,3
.b:     ld a,(hl)
        rrca
        rrca
        rrca
        rrca
        call digit
        ld a,(hl)
        call digit
        dec hl
        dec c
        jr nz,.b
        xor a
digit:  and 15
        add a,'0'
        push hl
        ld hl,T_WHITE-32
        call putc
        pop hl
        ret

; A (0-99) as two digits.
two:    ld b,-1
.t:     inc b
        sub 10
        jr nc,.t
        add a,10
        push af
        ld a,b
        call digit
        pop af
        jr digit

; ===========================================================================
;  The cells: a byte for every tile of the screen, 32 to a row, from &F000.
;  Off the grid it is 255.
; ===========================================================================
; HL = the cell under pixel E, D (x, y).
cell_at:
        ld a,d
        and &F8
        ld l,a
        ld h,cells/1024
        add hl,hl
        add hl,hl
        ld a,e
        rrca
        rrca
        rrca
        and 31
        or l
        ld l,a
        ret

; The other way: E, D = the pixels of cell HL.
cell_xy:
        ld a,l
        and 31
        add a,a
        add a,a
        add a,a
        ld e,a
        ld a,h
        sub cells/256
        ld d,a
        ld a,l
        srl d                   ; (H L) / 32 x 8 = / 4
        rra
        srl d
        rra
        and &F8
        ld d,a
        ret

; Show the cell at HL as it is. Keeps HL, BC and DE.
draw_cell:
        ld a,(hl)
        cp 7
        ret nc
        cp C_ITEM
        jr z,.item
        or a
        jr z,.empty
        cp C_WALL
        ld a,T_WALL
        jr z,poke_cell
        ld a,(hl)
        add a,T_POD-1
        jr poke_cell
.item:  ld a,(itemkind)
        add a,T_I_S
        jr poke_cell
.empty: push hl                 ; here and there a star. Where? The BASIC ROM
        ld a,h                  ; is as good as any list of random numbers
        and 3
        or &10
        ld h,a
        ld a,(hl)
        pop hl
        and 63
        cp 7
        ld a,T_STAR
        jr z,poke_cell
        push hl
        ld a,h
        and 3
        or &14
        ld h,a
        ld a,(hl)
        pop hl
        and 63
        cp 30
        ld a,T_STAR2
        jr z,poke_cell
        ld a,T_EMPTY
; Tile A on the place of cell HL.
poke_cell:
        push hl
        push af
        ld a,h
        sub cells/256
        ld h,a
        add hl,hl
        ld a,l
        di
        out (VCTRL),a
        ld a,h
        add a,MAP/256+&40
        out (VCTRL),a
        ei
        pop af
        out (VDATA),a
        pop hl
        xor a
        out (VDATA),a
        ret

; One row of the grid, A = 0-16.
draw_row:
        add a,GY
        add a,a
        add a,a
        add a,a
        ld d,a
        ld e,GX*8
        call cell_at
        ld b,GW
.c:     call draw_cell
        inc l
        djnz .c
        ret
draw_all:
        xor a
.r:     push af
        call draw_row
        pop af
        inc a
        cp GH
        jr c,.r
        ret

; Everything off the screen, but not the track.
wipe_grid:
        ld b,GY-1
.r:     ld c,2
        call place
        call setw
        ld c,56
.c:     xor a
        out (VDATA),a
        dec c
        jr nz,.c
        inc b
        ld a,b
        cp GY+GH+1
        jr c,.r
        ret
wipe_row:                       ; row B, the whole width
        ld c,0
        call place
        call setw
        ld c,64
.c:     xor a
        out (VDATA),a
        dec c
        jr nz,.c
        ret

; The track. Its tiles take the four colours by turns.
draw_track:
        ld b,TOP/8
        ld c,LEFT/8
        ld de,0                 ; D = the number of the tile, E = its flags
.top:   ld a,c
        cp LEFT/8
        jr z,.c1
        cp RIGHT/8
        jr z,.c2
        xor a
        jr .t1
.c2:    ld e,2
.c1:    ld a,2
.t1:    call .put
        ld e,0
        inc c
        ld a,c
        cp RIGHT/8+1
        jr c,.top
        dec c
        inc b
.rt:    ld a,1
        call .put
        inc b
        ld a,b
        cp BOTTOM/8
        jr c,.rt
        ld e,6
        ld a,2
        call .put
        ld e,0
        dec c
.bot:   xor a
        call .put
        dec c
        ld a,c
        cp LEFT/8
        jr nz,.bot
        ld e,4
        ld a,2
        call .put
        ld e,0
        dec b
.lf:    ld a,1
        call .put
        dec b
        ld a,b
        cp TOP/8
        jr nz,.lf
        ret
.put:   push bc
        ld l,a                  ; kind + 3 x colour
        ld a,d
        inc d
        and 3
        ld h,a
        add a,a
        add a,h
        add a,l
        add a,T_TRACK
        push af
        call place
        call setw
        pop af
        out (VDATA),a
        ld a,e
        nop
        out (VDATA),a
        pop bc
        ret

; ===========================================================================
;  Once a frame
; ===========================================================================
frame:  ld hl,newframe
.w:     ld a,(hl)
        or a
        jr z,.w
        ld (hl),0
        call put_sprites
        call colours
        jp sound

colours:
        ld hl,flashrest
        ld a,(hl)
        or a
        jr z,.fr
        dec (hl)
.fr:
        ld a,(clock)            ; the lasers and the engine flicker
        and 2
        ld a,&3F
        jr z,.fl
        ld a,&36
.fl:    ld (noline+1),a
        ld (noline+3),a
        ld a,(clock)            ; the track: four colours change places
        and 3
        jr nz,.flash
        ld a,(clock)
        rrca
        rrca
        and 3
        ld b,a
        ld c,21
.t:     ld a,b
        and 3
        ld hl,running
        add a,l
        ld l,a
        jr nc,.nc
        inc h
.nc:    ld a,(hl)
        call setpal
        dec b
        inc c
        ld a,c
        cp 25
        jr c,.t
.flash: ld a,(flash)            ; the whole television lights up
        or a
        ret z
        dec a
        ld (flash),a
        ld hl,flashes
        add a,l
        ld l,a
        jr nc,.n2
        inc h
.n2:    ld a,(hl)
        ld c,16
        jp setpal
running: db &33,&22,&13,&07
flashes: db 0,&10,&20,&24,&34,&39,&3E,&3F

; ---- sprites ----
; Every frame the game makes a list: first the ship, then the rest. The rest
; starts at another one every time.
spr_begin:
        ld hl,sprlist
        ld (sprend),hl
        ret
; Picture A for the cell at pixels E, D; C = 2: mirrored. Keeps DE, IX, IY.
spr_add:
        ld hl,(sprend)
        push af
        ld a,l
        cp (sprlist+128)&255
        jr z,.full
        ld a,d
        sub 5                   ; 4 up, and Y is one less
        ld (hl),a
        inc hl
        ld a,e
        sub 4
        bit 1,c                 ; mirrored, the middle is one pixel further
        jr z,.x
        dec a
.x:     ld (hl),a
        inc hl
        pop af
        push de
        ld e,a
        ld d,0
        ex de,hl
        add hl,hl
        add hl,hl
        push bc
        ld bc,T_SPR
        add hl,bc
        pop bc
        ex de,hl
        ld (hl),e
        inc hl
        ld a,d
        or c
        ld (hl),a
        inc hl
        ld (sprend),hl
        pop de
        ret
.full:  pop af
        ret

put_sprites:
        ld hl,SPRTAB
        call setw
        ld a,(sprend)           ; the list is at the start of a page
        rrca
        rrca
        and 63
        jr z,.end
        ld b,a
        ld a,(sprfirst)         ; so many always come first
        ld c,a
        ld hl,sprlist
        or a
        jr z,.rest
.f:     call .one
        dec b
        dec c
        jr nz,.f
.rest:  ld a,b                  ; B others, from HL on
        or a
        jr z,.end
        ld (sprbase),hl
        ld a,(turn)
        add a,3
.mod:   cp b
        jr c,.ok
        sub b
        jr .mod
.ok:    ld (turn),a
        ld c,a
        ld e,b                  ; E = how many
        add a,a
        add a,a
        add a,l
        ld l,a
.o:     call .one
        inc c
        ld a,c
        cp e
        jr c,.nw
        ld c,0
        ld hl,(sprbase)
.nw:    djnz .o
.end:   ld a,&D0
        out (VDATA),a
        ret
.one:   ld a,(hl)
        out (VDATA),a
        inc hl
        ld a,(hl)
        inc hl
        out (VDATA),a
        ld a,(hl)
        inc hl
        out (VDATA),a
        ld a,(hl)
        inc hl
        out (VDATA),a
        ret

; ---- keys and joystick: up, down, left, right, fire in bits 0-4 ----
controls:
        ld a,9
        out (KBD),a
        in a,(KBD)
        cpl
        ld b,a
        rrca
        and 15
        bit 0,b
        jr z,.nf
        or 16
.nf:    ld c,a
        ld a,14
        out (AYREG),a
        in a,(AYVAL)
        cpl
        ld b,a
        and &30
        jr z,.j
        ld a,16
.j:     or c
        ld c,a
        ld a,b
        and 15
        or c
        ld c,a
        ld a,(held)
        cpl
        and c
        ld (fresh),a
        ld a,c
        ld (held),a
        ret

escape: ld a,1                  ; Z: ESC is down
        out (KBD),a
        in a,(KBD)
        bit 5,a
        ret
key_p:  ld a,3
        out (KBD),a
        in a,(KBD)
        bit 1,a
        ret
key_m:  ld a,5
        out (KBD),a
        in a,(KBD)
        bit 7,a
        ret

random: push hl
        ld hl,(seed)
        ld a,r
        xor h
        ld h,l
        rrca
        rrca
        xor l
        add a,&3D
        ld l,a
        ld (seed),hl
        pop hl
        ret

; ===========================================================================
;  Sound. An effect: per frame [period][period, bit 7 = noise][volume], 255
;  is the end. An effect on a channel takes the place of the music there.
; ===========================================================================
play_a: ld (chan),hl
        ret
play_b: ld (chan+2),hl
        ret
play_c: ld (chan+4),hl
        ret

silence:
        ld hl,0
        ld (chan),hl
        ld (chan+2),hl
        ld (chan+4),hl
        xor a
        ld (music),a
sound:  call band
        ld a,&38
        ld (mixer),a
        ld ix,chan
        ld c,0
.ch:    ld l,(ix+0)
        ld h,(ix+1)
        ld a,h
        or l
        jr z,.band
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        ld a,(hl)
        inc hl
        inc a
        jr z,.end
        dec a
        ld (ix+0),l
        ld (ix+1),h
        ld b,a
        jr .play
.end:   ld (ix+0),a
        ld (ix+1),a
.band:  ld hl,voice             ; what the music wants here
        ld a,c
        add a,a
        add a,c
        add a,l
        ld l,a
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        ld b,(hl)
.play:  bit 7,d
        jr nz,.noise
        ld a,c
        add a,a
        out (AYREG),a
        ld h,a
        ld a,e
        out (AYVAL),a
        ld a,h
        inc a
        out (AYREG),a
        ld a,d
        out (AYVAL),a
        jr .vol
.noise: ld a,6
        out (AYREG),a
        ld a,e
        out (AYVAL),a
        ld hl,noisebits
        ld a,c
        add a,l
        ld l,a
        jr nc,.nh
        inc h
.nh:    ld a,(mixer)
        xor (hl)
        ld (mixer),a
.vol:   ld a,8
        add a,c
        out (AYREG),a
        ld a,b
        out (AYVAL),a
        inc ix
        inc ix
        inc c
        ld a,c
        cp 3
        jr c,.ch
        ld a,7
        out (AYREG),a
        ld a,(mixer)
        out (AYVAL),a
        ret
noisebits: db &09,&12,&24

; The band. Music = 1: everything (the title page); 2: no melody, so that
; channel A is free for the game. A step is 5 frames: 150 beats a minute.
;   A  the melody: it slides from note to note and trembles when it stays
;   B  runs over the chord, and in the last two frames of every step the note
;      of three steps ago comes back, softly: an echo without an echo machine
;   C  a bass that jumps octaves, with the drums in between
band:   ld hl,voice+2           ; silent, unless
        ld de,3
        ld (hl),0
        add hl,de
        ld (hl),0
        add hl,de
        ld (hl),0
        ld a,(music)
        or a
        ret z
        ld hl,mtick
        inc (hl)
        ld a,(hl)
        cp 5
        jr c,.same
        ld (hl),0
        ld hl,mstep
        ld a,(hl)
        inc a
        and 127
        ld (hl),a
        ld e,a
        ld d,0
        ld hl,m_lead
        add hl,de
        ld a,(hl)
        or a
        jr z,.nolead
        call period
        ld (leadgoal),bc
        ld a,14
        ld (leadvol),a
        xor a
        ld (leadage),a
.nolead:
        ld hl,m_bass
        add hl,de
        ld a,(hl)
        or a
        jr z,.nobass
        call period
        ld (bassper),bc
.nobass:
        ld a,e
        and 15
        ld e,a
        ld hl,m_drums
        add hl,de
        ld a,(hl)
        ld (drum),a
.same:  ld a,(music)
        dec a
        call z,.lead
        ld a,(mtick)            ; the run and its echo
        cp 3
        ld a,(mstep)
        ld c,10
        jr c,.now
        sub 3
        and 127
        ld c,8
.now:   ld e,a
        ld d,0
        ld a,(mtick)
        ld b,a
        ld a,c
        sub b
        ld c,a                  ; 10 9 8, then 5 4
        ld a,(music)            ; softer in a game
        dec a
        jr z,.loud
        dec c
        dec c
.loud:  ld a,c
        ld (voice+5),a
        ld hl,m_run
        add hl,de
        ld a,(hl)
        call period
        ld (voice+3),bc
        ld hl,(bassper)
        ld (voice+6),hl
        ld a,(mtick)
        cpl
        add a,14                ; 13 12 11 10 9
        ld (voice+8),a
        ld a,(drum)
        or a
        ret z
        ld c,a
        ld a,(mtick)
        dec c
        jr z,.kick
        dec c
        jr z,.snare
        or a                    ; the hi-hat: one frame
        ret nz
        ld hl,&8001
        ld b,9
        jr .drum
.snare: cp 4
        ret nc
        ld hl,&8007
        add a,a
        add a,a
        ld b,a
        ld a,14
        sub b
        ld b,a
        jr .drum
.kick:  cp 3
        ret nc
        add a,a
        ld e,a
        ld d,0
        ld hl,kicks
        add hl,de
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        ld b,15
.drum:  ld (voice+6),hl
        ld a,b
        ld (voice+8),a
        ret

.lead:  ld hl,(leadgoal)        ; a quarter of the way every frame
        ld de,(leadper)
        or a
        sbc hl,de
        sra h
        rr l
        sra h
        rr l
        ld a,h
        or l
        jr nz,.slide
        ld de,(leadgoal)
.slide: add hl,de
        ld (leadper),hl
        ld a,(leadage)
        inc a
        jr z,.old
        ld (leadage),a
.old:   ld c,a
        and 15
        jr nz,.hold             ; it fades slowly
        ld a,(leadvol)
        cp 7
        jr c,.hold
        dec a
        ld (leadvol),a
.hold:  ld a,c
        cp 12
        jr c,.still
        ld a,(clock)
        and 7
        ld de,tremble
        add a,e
        ld e,a
        jr nc,.nc
        inc d
.nc:    ld a,(de)
        ld e,a
        rla
        sbc a,a
        ld d,a
        add hl,de
.still: ld (voice),hl
        ld a,(leadvol)
        ld (voice+2),a
        ret
tremble: db 0,1,2,1,0,-1,-2,-1
kicks:  dw 700,1300,2400
; BC = the period of note A (2 = the first). Keeps DE.
period: push de
        sub 2
        add a,a
        ld e,a
        ld d,0
        ld hl,m_notes
        add hl,de
        ld c,(hl)
        inc hl
        ld b,(hl)
        pop de
        ret

; ===========================================================================
;  The title page. Carry: ESC, back to BASIC.
; ===========================================================================
title:  call new_field
        call spr_begin
        call frame
        ld b,1
        call wipe_row
        ld b,23
        call wipe_row
        call wipe_grid
        call draw_track
        xor a
        ld (level),a
        ld (lives),a
        call hud
        ld hl,g_word            ; the logo
        ld b,4
        ld d,3
.row:   ld c,(32-LOGOW)/2
        push hl
        call place
        call setw
        pop hl
        ld e,LOGOW
.lt:    ld a,(hl)
        inc hl
        add a,T_LOGO&255
        out (VDATA),a
        ld a,0
        adc a,T_LOGO/256
        out (VDATA),a
        dec e
        jr nz,.lt
        inc b
        dec d
        jr nz,.row
        ld hl,t_title
.txt:   ld b,(hl)               ; [row][column][tile][text]
        inc hl
        ld a,b
        or a
        jr z,.done
        ld c,(hl)
        inc hl
        ld a,(hl)
        inc hl
        ex de,hl
        or a
        jr z,.words
        push af
        call place
        call setw
        pop af
        out (VDATA),a
        inc c
        xor a
        inc c
        out (VDATA),a
.words: call print
        inc de
        ex de,hl
        jr .txt
.done:  ld hl,logolines
        ld (lines),hl
        ld a,1
        ld (level),a
        ld (hinv),a             ; nobody shoots on the title page
        call make_foes
        ld a,1
        ld (music),a
        ld a,4
        ld (mtick),a
        ld hl,250
        ld (leadper),hl
        ld (leadgoal),hl
        ld a,127
        ld (mstep),a
        ld a,255
        ld (held),a
.up:    call .show
        call escape
        jr z,.up
.loop:  call .show
        ld a,(clock)
        and 63
        jr z,.press
        cp 44
        jr nz,.keys
        ld de,t_blank
        jr .p
.press: ld de,t_press
.p:     ld b,20
        call middle
.keys:  call controls
        call escape
        jr z,.esc
        ld a,(fresh)
        and 16
        jr z,.loop
        call random
        or a
.out:   push af
        call silence
        ld hl,noline
        ld (lines),hl
        pop af
        ret
.esc:   scf
        jr .out
.show:  call spr_begin
        xor a
        ld (sprfirst),a
        call foes
        call show_foes
        ld a,(clock)            ; the colours fall through the logo
        rrca
        and 15
        ld c,a
        ld hl,logolines+1
        ld b,13
.lc:    ld a,c
        inc c
        and 15
        ld de,rainbow
        add a,e
        ld e,a
        jr nc,.ne
        inc d
.ne:    ld a,(de)
        ld (hl),a
        inc hl
        inc hl
        djnz .lc
        jp frame
rainbow: db &37,&37,&33,&33,&23,&23,&13,&13,&17,&1B,&1F,&1F,&1B,&17,&27,&27

; ===========================================================================
;  A game
; ===========================================================================
play:   ld hl,score
        ld b,score_end-score
.z:     ld (hl),0
        inc hl
        djnz .z
        ld a,3
        ld (lives),a
        ld a,1
        ld (level),a
        ld hl,&0010             ; an extra ship at 10,000
        ld (nextlife),hl
        ld a,2
        ld (music),a

.level: call new_level
.loop:  call escape
        jp z,.over
        call key_p
        call z,pause
        call key_m
        call z,mute
        call controls
        call tick
        call draw_sprites
        call frame
        ld a,(hdead)
        or a
        jr z,.lives
        dec a                   ; the ship is gone: wait a moment
        ld (hdead),a
        jr nz,.loop
        ld hl,lives
        dec (hl)
        jr z,.over
        call respawn
        jr .loop
.lives: ld hl,(podsleft)
        ld a,h
        or l
        jr nz,.loop
        call cleared
        ld hl,level
        ld a,(hl)
        cp 99
        jr nc,.level
        inc (hl)
        jr .level

.over:  call escape             ; ESC: no ceremony
        push af
        xor a
        ld (music),a
        call new_best
        pop af
        ret z
        ld hl,x_over
        call play_a
        ld hl,x_over2
        call play_b
        ld b,12
        ld de,t_overb
        call middle
        ld b,11
        ld de,t_over
        call middle
        ld b,10
        ld de,t_overb
        call middle
        ld b,200
.wait:  push bc
        call spr_begin
        xor a
        ld (sprfirst),a
        call show_foes
        call frame
        call controls
        pop bc
        ld a,b
        cp 100                  ; not too soon
        jr nc,.stay
        ld a,(fresh)
        and 16
        ret nz
.stay:  djnz .wait
        ret

pause:  ld b,23
        ld de,t_pause
        call middle
.u1:    call .f
        jr z,.u1
.d:     call .f
        jr nz,.d
.u2:    call .f
        jr z,.u2
        jp message_off
.f:     xor a                   ; no bass while we wait
        ld (voice+8),a
        ld hl,music
        ld b,(hl)
        ld (hl),a
        push bc
        call frame
        pop bc
        ld a,b
        ld (music),a
        jp key_p

mute:   ld a,(music)
        xor 2
        ld (music),a
.u:     call frame
        call key_m
        jr z,.u
        ret

new_best:
        ld hl,score+2
        ld de,best+2
        ld b,3
.c:     ld a,(de)
        cp (hl)
        jr c,.yes
        ret nz
        dec hl
        dec de
        djnz .c
        ret
.yes:   ld hl,score
        ld de,best
        ld bc,3
        ldir
        jp hud

; ---- one step of everything ----
tick:   ld a,(clock)
        rrca
        call c,powers
        call hero
        ld a,(slow)             ; slow time: every other frame
        or a
        jr z,.go
        ld a,(clock)
        rrca
        jr c,.slow
.go:    call foes
        call shots
        call lasers
        call nukes
.slow:  call bangs
        call items
        ld a,(newscore)
        or a
        ret z
        xor a
        ld (newscore),a
        jp hud

; Shots, lasers, blasts, power: all gone.
new_field:
        ld hl,shot
        ld de,shot+1
        ld bc,field_end-shot-1
        ld (hl),0
        ldir
        ld a,150
        ld (itemtime),a
        ret

respawn:
        ld hl,(itemcell)        ; an item goes too
        ld a,h
        or l
        jr z,.ni
        ld a,(hl)
        cp C_ITEM
        jr nz,.ni
        ld (hl),0
.ni:    call new_field
        call place_hero
        ld hl,foe+5             ; whoever waited for a shot goes on
        ld b,NFOES
        ld de,FOELEN
.f:     ld (hl),0
        add hl,de
        djnz .f
        ld hl,x_respawn
        call play_a
        call draw_all
        call message_off
        jp hud

place_hero:
        ld a,STARTX
        ld (shipx),a
        ld a,STARTY
        ld (shipy),a
        xor a
        ld (hdir),a
        ld (want),a
        ld (hdead),a
        ld (facing),a
        ld (lastkey),a
        inc a
        ld (hface),a
        ld a,100                ; two seconds in which nothing can happen
        ld (hinv),a
        ld a,255
        ld (held),a
        ret

; ---- a new level ----
new_level:
        call new_field
        call place_hero
        ld hl,cells             ; off the grid everywhere
        ld de,cells+1
        ld bc,767
        ld (hl),255
        ldir
        ld a,(level)            ; which picture
        dec a
.mod:   cp N_LEVELS
        jr c,.this
        sub N_LEVELS
        jr .mod
.this:  add a,a
        add a,a
        ld e,a
        ld d,0
        ld hl,level_tab
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        ld (levname),hl
        ld hl,0
        ld (podsleft),hl
        ld hl,cells+GY*32+GX
        ld c,GH
.row:   ld b,GW/2
.pair:  ld a,(de)
        rrca
        rrca
        rrca
        rrca
        call .put
        ld a,(de)
        inc de
        call .put
        djnz .pair
        push bc
        ld bc,32-GW
        add hl,bc
        pop bc
        dec c
        jr nz,.row
        call speeds
        call make_foes
        call spr_begin
        call frame
        call wipe_grid
        ld b,23
        call wipe_row
        call draw_track
        call hud
        xor a                   ; the grid comes in from the middle
.in:    push af
        ld b,a
        ld a,GH/2
        sub b
        call draw_row
        pop af
        push af
        add a,GH/2
        call draw_row
        call frame
        pop af
        inc a
        cp GH/2+1
        jr c,.in
        ld hl,x_ready
        call play_a
        ld b,8                  ; LEVEL 01 and its name, on a clear patch
        ld de,t_blank
        call middle
        ld b,9
        ld de,t_level
        call middle
        ld bc,&0912
        call place
        call setw
        ld a,(level)
        call two
        ld b,10
        ld de,t_blank
        call middle
        ld b,10
        ld de,(levname)
        call middle
        ld b,11
        ld de,t_blank
        call middle
        ld b,55
.w:     push bc
        call draw_ship
        call show_foes
        call frame
        pop bc
        djnz .w
        ld a,4
.back:  push af
        call draw_row
        pop af
        inc a
        cp 8
        jr c,.back
        ret
.put:   and 15
        ld (hl),a
        inc hl
        ret z
        cp C_WALL
        ret z
        push hl
        ld hl,(podsleft)
        inc hl
        ld (podsleft),hl
        pop hl
        ret

; The speeds of this level, in 1/256 pixels a frame.
speeds: ld a,(level)
        dec a
        ld b,a
        ld hl,185               ; enemies: 185 + 29 a level, at most 480
        ld de,29
        ld c,b
        call .grow
        ld de,480
        call .most
        ld (foespeed),hl
        ld hl,290               ; their shots: 290 + 10, at most 365
        ld de,10
        call .grow
        ld de,365
        call .most
        ld (bombspeed),hl
        ld hl,400               ; pieces of skull: 400 + 32, at most 670
        ld de,32
        call .grow
        ld de,670
        call .most
        ld (shardspeed),hl
        ld d,h                  ; at an angle: x 0.7 = 1/2 + 1/8 + 1/16
        ld e,l
        srl d
        rr e
        push de
        srl d
        rr e
        srl d
        rr e
        pop hl
        add hl,de
        srl d
        rr e
        add hl,de
        ld (slantspeed),hl
        ret
.grow:  ld a,b
        or a
        ret z
.g:     add hl,de
        dec a
        jr nz,.g
        ret
.most:  or a
        sbc hl,de
        add hl,de
        ret c
        ex de,hl
        ret

; ---- the end of a level ----
cleared:
        ld a,(music)
        push af
        call silence
        ld hl,x_clear
        call play_a
        ld hl,x_clear2
        call play_c
        ld a,(level)            ; 500 points x the level
        ld b,a
.bonus: ld a,&50
        call add_score
        djnz .bonus
        call hud
        ld b,23
        ld de,t_clear
        call middle
        ld b,110
.w:     push bc
        ld a,b                  ; the grid itself is glad
        and 15
        ld hl,rainbow
        add a,l
        ld l,a
        jr nc,.n
        inc h
.n:     ld a,(hl)
        ld c,18
        call setpal
        call spr_begin
        call draw_ship
        call bangs
        call frame
        pop bc
        djnz .w
        ld a,&20
        ld c,18
        call setpal
        pop af
        ld (music),a
        ; fall through
message_off:
        ld b,23
        ld de,t_blank
        jp middle

; ===========================================================================
;  Score and lives
; ===========================================================================
; Add A tens of points (BCD). Keeps BC, DE, HL.
add_score:
        push hl
        push bc
        ld hl,score
        add a,(hl)
        daa
        ld (hl),a
        inc hl
        ld a,(hl)
        adc a,0
        daa
        ld (hl),a
        inc hl
        ld a,(hl)
        adc a,0
        daa
        ld (hl),a
        ld a,1
        ld (newscore),a
        ld bc,(score+1)         ; an extra ship?
        ld hl,(nextlife)
        ld a,b
        cp h
        jr c,.no
        jr nz,.yes
        ld a,c
        cp l
        jr c,.no
.yes:   ld a,l                  ; and the next one 10,000 on
        add a,&10
        daa
        ld l,a
        ld a,h
        adc a,0
        daa
        ld h,a
        ld (nextlife),hl
        ld hl,lives
        ld a,(hl)
        cp 6
        jr nc,.no
        inc (hl)
        ld hl,x_life
        call play_b
        push de
        ld b,23
        ld de,t_extra
        call middle
        ld a,12
        ld (powname),a
        pop de
.no:    pop bc
        pop hl
        ret

; The top line, the ships and the level.
hud:    ld bc,&0001
        ld de,t_score
        call printc
        ld hl,score
        call number
        ld bc,&0010
        ld de,t_times
        call printc
        call mult
        call digit
        ld bc,&0014
        ld de,t_hi
        call printc
        ld hl,best
        call number
        ld bc,&1701
        call place
        call setw
        ld a,(lives)
        ld c,a
        ld b,6
.l:     ld a,c
        or a
        jr z,.gone
        dec c
        ld a,T_LIFE
.gone:  out (VDATA),a
        xor a
        nop
        out (VDATA),a
        djnz .l
        ld a,(level)            ; none on the title page
        or a
        ret z
        ld bc,&171B
        ld de,t_l
        call printc
        ld a,(level)
        jp two

; A = 1-5: ten pods in a row, and the next ones count double, and so on.
mult:   ld a,(combo)
        ld c,0
.m:     inc c
        sub 10
        jr nc,.m
        ld a,c
        cp 6
        ret c
        ld a,5
        ret

; ===========================================================================
;  The ship
; ===========================================================================
swing:  ld a,(hface)            ; the shortest way round, 0 = up, 2 = right
        ld hl,facings-1
        add a,l
        ld l,a
        jr nc,.n
        inc h
.n:     ld a,(hl)
        ld hl,facing
        sub (hl)
        and 7
        ret z
        cp 5
        ld a,1
        jr c,.on
        ld a,-1
.on:    add a,(hl)
        and 7
        ld (hl),a
        ret
facings: db 0,4,6,2

steps:  dw 0,-32,32,-1,1        ; to the next cell

; Carry: no way from the cell of the ship in direction A.
closed: ld c,a
        call hero_cell
        ld a,c
        add a,a
        ld c,a
        ld b,0
        push hl
        ld hl,steps
        add hl,bc
        ld c,(hl)
        inc hl
        ld b,(hl)
        pop hl
        add hl,bc
        ld a,C_WALL-1
        cp (hl)
        ret
hero_cell:                      ; HL = the cell it is nearest to
        ld a,(shipx)
        add a,4
        ld e,a
        ld a,(shipy)
        add a,4
        ld d,a
        jp cell_at

hero:   ld a,(hdead)
        or a
        ret nz
        ld a,(clock)            ; the ship turns in steps of 45 degrees
        rrca
        call c,swing
        ld hl,hinv
        ld a,(hl)
        or a
        jr z,.steer
        dec (hl)
.steer: ld a,(fresh)            ; a key that has just gone down
        and 15
        jr nz,.new
        ld a,(want)
        or a
        jr nz,.back
        ld a,(held)             ; the newest key, for as long as it is down
        ld c,a
        ld hl,lastkey
        and (hl)
        ld (hl),a
        jr nz,.last
        ld a,(hdir)             ; an older one only when we stand still
        or a
        jr nz,.back
        ld a,c
        and 15
        jr z,.back
.new:   ld c,1
.bit:   rrca
        jr c,.got
        inc c
        jr .bit
.got:   ld a,c
        ld (lastdir),a
        ld hl,dirbits
        ld b,0
        add hl,bc
        ld b,(hl)
        ld hl,lastkey
        ld (hl),b
.last:  ld a,(lastdir)
        ld hl,hdir
        cp (hl)
        jr z,.back
        ld (want),a
.back:  ld a,(hdir)             ; turning round can be done anywhere
        or a
        jr z,.move
        dec a
        xor 1
        inc a
        ld hl,want
        cp (hl)
        jr nz,.move
        ld (hl),0
        ld (hdir),a
        ld (hface),a
.move:  ld hl,hfrac             ; 1.6 pixels a frame
        ld a,(hl)
        add a,154
        ld (hl),a
        call c,.one
.one:   ld a,(hdir)
        or a
        jr nz,.fly
        ld a,(want)             ; standing still
        or a
        ret z
        call closed
        ld hl,want
        ld a,(hl)
        ld (hl),0
        ret c
        ld (hdir),a
        ld (hface),a
.fly:   ld hl,shipy
        cp WEST
        jr c,.v
        ld hl,shipx
        sub 2
.v:     dec a                   ; 0 = back, 1 = on
        jr nz,.inc
        dec (hl)
        jr .there
.inc:   inc (hl)
.there: ld a,(shipx)
        ld hl,shipy
        or (hl)
        and 7
        ret nz
        call hero_cell          ; on a crossing
        call eat
        ld a,(want)
        or a
        jr z,.on
        call closed
        ld hl,want
        ld a,(hl)
        ld (hl),0
        jr c,.on
        ld (hdir),a
        ld (hface),a
        ret
.on:    ld a,(hdir)
        call closed
        ret nc
        xor a
        ld (hdir),a
        ret
dirbits: db 0,1,2,4,8           ; the key of each direction

; Eat what is in cell HL.
eat:    ld a,(hl)
        or a
        ret z
        cp C_WALL
        ret nc
        cp C_ITEM
        jp z,take
        ld (hl),0
        push af
        call draw_cell
        ld hl,(podsleft)
        dec hl
        ld (podsleft),hl
        call mult
        ld d,a
        ld hl,combo
        ld a,(hl)
        cp 250
        jr nc,.full
        inc (hl)
.full:  ld a,30
        ld (combotime),a
        call mult
        cp d
        ld d,a                  ; D = times so much
        ld hl,x_combo
        call nz,play_b
        pop af
        cp C_POD
        ld e,5                  ; 50 points
        jr nz,.big
        ld e,1                  ; 10
        ld a,(combo)            ; the note goes up as you go on
        dec a
        and 15
        add a,a
        ld c,a
        ld b,0
        ld hl,eat_tab
        add hl,bc
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        jr .snd
.big:   ld hl,x_skull
        cp C_SKULL
        jr z,.snd
        ld hl,x_defuse
        cp C_MINE
        jr z,.snd
        ld hl,x_geiger
.snd:   call play_a
.pts:   ld a,e
        call add_score
        dec d
        jr nz,.pts
        ret

; Something hit the ship.
hit:    ld a,(hdead)
        ld hl,hinv
        or (hl)
        ret nz
        ld a,(shield)
        or a
        jr z,.dead
        ld hl,x_shhit
        jp play_b
.dead:  ld a,90
        ld (hdead),a
        ld a,7
        ld (flash),a
        ld a,(shipx)
        ld e,a
        ld a,(shipy)
        ld d,a
        push de
        call bang
        pop de
        ld a,3                  ; eight sparks that hurt nobody
        call burst
        ld hl,x_die
        call play_a
        ld hl,x_die2
        jp play_b

; Is the ship within 5 pixels of E, D? Carry: yes. Keeps DE.
near_hero:
        ld a,(shipx)
        sub e
        add a,4
        cp 9
        ret nc
        ld a,(shipy)
        sub d
        add a,4
        cp 9
        ret

; ===========================================================================
;  Those on the track: [x][y][direction][1 = against the clock][0 = rides,
;  1 = waits, 2 = turns][shot is flying][wait][fraction][turning][turned]
; ===========================================================================
make_foes:
        ld a,(level)            ; four, and one more every five levels
        dec a
        ld b,3
.five:  inc b
        sub 5
        jr nc,.five
        ld a,b
        cp NFOES+1
        jr c,.ok
        ld a,NFOES
.ok:    ld (nfoes),a
        ld b,a
        ld c,0
        ld ix,foe
        ld hl,foeplace
.f:     ld a,(hl)
        inc hl
        ld (ix+0),a
        ld a,(hl)
        inc hl
        ld (ix+1),a
        ld a,c                  ; by turns with and against the clock
        and 1
        ld (ix+3),a
        ld a,(hl)
        inc hl
        ld (ix+2),a
        xor a
        ld (ix+4),a
        ld (ix+5),a
        ld (ix+7),a
        ld (ix+9),a
        ld a,c
        add a,a
        add a,a
        add a,a
        add a,a
        add a,50
        ld (ix+6),a
        ld de,FOELEN
        add ix,de
        inc c
        djnz .f
        ret
foeplace:
        db 72,TOP,EAST, RIGHT,120,UP, 176,BOTTOM,WEST, LEFT,72,DOWN
        db 152,TOP,EAST, RIGHT,56,UP, 88,BOTTOM,WEST, LEFT,136,DOWN

foes:   ld a,(nfoes)
        ld b,a
        ld ix,foe
.f:     push bc
        call foe_one
        ld de,FOELEN
        add ix,de
        pop bc
        djnz .f
        ret

foe_one:
        ld a,(ix+4)
        or a
        jr z,.ride
        dec a
        jr z,.wait
        dec (ix+8)              ; turning round in a corner
        ret nz
        ld (ix+4),0
        ld (ix+9),1
        call corner
        ld (ix+2),a
        ret
.wait:  ld a,(ix+5)
        or a
        ret nz
        ld (ix+4),a
        ld (ix+6),15
        ret
.ride:  ld a,(ix+6)
        or a
        jr z,.cool
        dec (ix+6)
.cool:  ld hl,(foespeed)
        ld a,(ix+7)
        add a,l
        ld (ix+7),a
        ld a,h
        adc a,0
        ret z
        ld b,a
.step:  ld a,(ix+0)
        or (ix+1)
        and 7
        jr nz,.go
        push bc
        call crossing
        pop bc
        ret c
.go:    ld a,(ix+2)
        dec a
        jr z,.up
        dec a
        jr z,.down
        dec a
        jr z,.left
        inc (ix+0)
        jr .n
.left:  dec (ix+0)
        jr .n
.up:    dec (ix+1)
        jr .n
.down:  inc (ix+1)
.n:     djnz .step
        ret

; On a crossing: turn, shoot or bounce. Carry: it goes no further now.
crossing:
        call corner
        or a
        jr z,.side
        ld a,(ix+9)
        ld (ix+9),0
        or a
        jr nz,.free
        ld (ix+4),2
        ld (ix+8),16
        scf
        ret
.side:  ld a,(ix+6)
        or a
        jr nz,.free
        call sees
        jp c,fire
.free:  call blocked
        ret nc
        ld a,(ix+3)             ; somebody is in the way: back
        xor 1
        ld (ix+3),a
        call corner
        or a
        jr nz,.d
        ld a,(ix+2)
        dec a
        xor 1
        inc a
.d:     ld (ix+2),a
        ld a,(music)            ; (not on the title page)
        dec a
        ld hl,x_bounce
        call nz,play_b
        jp blocked              ; both ways? then it stays here

; A = the direction out of this corner, or 0: this is not a corner.
corner: ld a,(ix+0)
        cp LEFT
        ld c,0
        jr z,.x
        cp RIGHT
        ld c,1
        jr nz,.no
.x:     ld a,(ix+1)
        cp TOP
        jr z,.y
        cp BOTTOM
        jr nz,.no
        set 1,c
.y:     ld a,(ix+3)
        add a,a
        add a,a
        add a,c
        ld hl,corners
        add a,l
        ld l,a
        ld a,(hl)
        ret nc
        inc h
        ld a,(hl)
        ret
.no:    xor a
        ret
corners: db EAST,DOWN,UP,WEST   ; with the clock: top left, right, bottom
        db DOWN,WEST,EAST,UP    ; against it

; Carry: the ship is right in front of it.
sees:   ld a,(hinv)
        ld hl,hdead
        or (hl)
        ret nz                  ; (OR clears the carry)
        ld a,(ix+1)
        cp TOP
        jr z,.col
        cp BOTTOM
        jr z,.col
        ld b,a
        ld a,(shipy)
        jr .c
.col:   ld b,(ix+0)
        ld a,(shipx)
.c:     add a,4
        and &F8
        cp b
        jr z,.yes
        or a
        ret
.yes:   scf
        ret

; Carry: another one is on, or coming to, the next cell.
blocked:
        ld e,(ix+0)
        ld d,(ix+1)
        ld a,(ix+2)
        dec a
        jr z,.u
        dec a
        jr z,.d
        dec a
        jr z,.l
        ld a,e
        add a,8
        ld e,a
        jr .look
.l:     ld a,e
        sub 8
        ld e,a
        jr .look
.u:     ld a,d
        sub 8
        ld d,a
        jr .look
.d:     ld a,d
        add a,8
        ld d,a
.look:  ld a,(nfoes)
        ld b,a
        ld iy,foe
.o:     push ix                 ; not itself
        pop hl
        ld a,l
        cp iyl
        jr z,.next
        ld a,(iy+0)
        sub e
        add a,11
        cp 23
        jr nc,.next
        ld a,(iy+1)
        sub d
        add a,11
        cp 23
        ret c
.next:  push de
        ld de,FOELEN
        add iy,de
        pop de
        djnz .o
        or a
        ret

; It shoots, and waits until the shot is gone. Gives carry.
fire:   call new_shot
        jr nz,.no
        ld (iy+0),1
        push ix
        pop hl
        ld (iy+9),l             ; whose it is
        ld (iy+10),h
        ld a,(nfoes)            ; its colour: number and 3
        ld b,a
        ld de,FOELEN
        ld hl,foe
        ld c,-1
.who:   inc c
        ld a,l
        cp (iy+9)
        jr z,.is
        add hl,de
        jr .who
.is:    ld a,c
        and 3
        add a,S_BOMB0
        ld (iy+11),a
        ld e,(ix+0)
        ld d,(ix+1)
        ld hl,(bombspeed)
        ld a,d
        cp TOP
        jr z,.down
        cp BOTTOM
        jr z,.up
        ld a,e
        cp LEFT
        jr z,.right
        ld e,RIGHT-8
        call minus
        jr .hor
.right: ld e,LEFT+8
.hor:   ld bc,0
        jr .set
.up:    ld d,BOTTOM-8
        call minus
        jr .ver
.down:  ld d,TOP+8
.ver:   ld b,h
        ld c,l
        ld hl,0
.set:   call aim
        ld (ix+4),1
        ld (ix+5),1
        ld hl,x_fire
        call play_b
.no:    scf
        ret
minus:  xor a                   ; HL = -HL
        sub l
        ld l,a
        sbc a,a
        sub h
        ld h,a
        ret

; ===========================================================================
;  Shots: [0 = none, 1 = shot, 2 = piece of skull, 3 = spark][x][y] and
;  their speeds, 8.8; then whose it is and its picture
; ===========================================================================
; IY = a free one, with Z.
new_shot:
        ld iy,shot
        ld b,NSHOTS
        ld de,SHOTLEN
.s:     ld a,(iy+0)
        or a
        ret z
        add iy,de
        djnz .s
        inc b                   ; NZ
        ret
; From E, D with speeds HL and BC.
aim:    ld (iy+1),0
        ld (iy+2),e
        ld (iy+3),0
        ld (iy+4),d
        ld (iy+5),l
        ld (iy+6),h
        ld (iy+7),c
        ld (iy+8),b
        ret

; Eight of kind A from E, D.
burst:  ld (kind),a
        ld a,8
.b:     push af
        push de
        call new_shot
        pop de
        jr z,.free
        pop af
        ret
.free:  ld a,(kind)
        ld (iy+0),a
        ld hl,S_SHARD&255
        cp 3
        jr nz,.pic
        ld hl,S_SPARK&255
.pic:   ld (iy+11),l
        pop af
        push af
        dec a                   ; bits 0-1: which way, bit 2: straight
        ld c,a
        push de
        ld hl,(slantspeed)
        bit 2,c
        jr nz,.straight
        ld d,h
        ld e,l
        bit 0,c
        call nz,minus
        ex de,hl
        bit 1,c
        call nz,minus
        ex de,hl
        jr .aim
.straight:
        ld hl,(shardspeed)
        ld de,0
        bit 0,c
        call nz,minus
        bit 1,c
        jr z,.aim
        ex de,hl
.aim:   ld b,d
        ld c,e
        pop de
        call aim
        pop af
        dec a
        jr nz,.b
        ret

shots:  ld ix,shot
        ld b,NSHOTS
.s:     ld a,(ix+0)
        or a
        jr z,.n
        push bc
        call shot_one
        pop bc
.n:     ld de,SHOTLEN
        add ix,de
        djnz .s
        ret

shot_one:
        ld l,(ix+1)
        ld h,(ix+2)
        ld e,(ix+5)
        ld d,(ix+6)
        add hl,de
        ld (ix+1),l
        ld (ix+2),h
        ld c,h
        ld l,(ix+3)
        ld h,(ix+4)
        ld e,(ix+7)
        ld d,(ix+8)
        add hl,de
        ld (ix+3),l
        ld (ix+4),h
        ld a,h                  ; still inside the track?
        sub TOP+6
        cp BOTTOM-TOP-10
        jr nc,.gone
        ld a,c
        sub LEFT+6
        cp RIGHT-LEFT-10
        jr nc,.gone
        ld a,(ix+0)
        cp 3
        ret z                   ; a spark
        ld d,h
        ld e,c
        call near_hero
        jr nc,.cell
        ld a,(hdead)
        ld hl,hinv
        or (hl)
        jr nz,.cell
        call hit
        jr .gone
.cell:  ld a,d
        add a,4
        ld d,a
        ld a,e
        add a,4
        ld e,a
        call cell_at
        ld a,(hl)
        cp C_SKULL
        ret c
        cp C_ITEM
        ret z
        jr c,.bang
        cp C_WALL
        ret nz
        ld hl,x_clink
        call play_b
        jr .gone
.bang:  call detonate
        ; fall through
.gone:  ld a,(ix+0)
        ld (ix+0),0
        dec a
        ret nz
        ld l,(ix+9)             ; whose it was can go on
        ld h,(ix+10)
        ld de,5
        add hl,de
        ld (hl),0
        ret

; ===========================================================================
;  Skulls, mines and nukes
; ===========================================================================
; Set off cell HL. Keeps HL, BC, DE and IX. When there is no room for another
; laser or blast it stays as it is.
detonate:
        push hl
        push bc
        push de
        ld a,(hl)
        cp C_SKULL
        jr z,.skull
        push hl
        ld hl,laser
        ld b,NLASERS
        cp C_MINE
        jr z,.room
        ld hl,nuke
        ld b,NNUKES
.room:  ld a,(hl)
        or a
        jr z,.free
        inc hl
        inc hl
        inc hl
        djnz .room
        pop hl
        jr .out
.free:  ld b,h
        ld c,l
        pop hl
        ld a,(hl)
        push af
        call .take
        ld a,1                  ; [time][x][y]
        ld (bc),a
        inc bc
        ld a,e
        ld (bc),a
        inc bc
        ld a,d
        ld (bc),a
        pop af
        cp C_MINE
        jr nz,.nuke
        ld hl,x_charge
        call play_b
        jr .out
.nuke:  ld hl,flashrest         ; one flash for a whole row of them
        ld a,(hl)
        ld (hl),75
        or a
        jr nz,.dark
        ld a,8
        ld (flash),a
.dark:
        ld hl,x_nuke
        call play_b
        ld hl,x_nuke2
        call play_c
        jr .out
.skull: call .take
        push de
        call bang
        pop de
        ld a,2
        call burst
        ld hl,x_explode
        call play_b
.out:   pop de
        pop bc
        pop hl
        ret
.take:  ld (hl),0
        call draw_cell
        call cell_xy
        ld hl,(podsleft)
        dec hl
        ld (podsleft),hl
        ret

; ---- lasers: 18 frames to charge, 35 to burn ----
lasers: ld ix,laser
        ld b,NLASERS
.l:     ld a,(ix+0)
        or a
        jr z,.n
        push bc
        call .one
        pop bc
.n:     inc ix
        inc ix
        inc ix
        djnz .l
        ret
.one:   inc (ix+0)
        cp 1
        jr z,.thin
        cp 18
        ret c
        jr z,.hot
        cp 53
        jr nc,.off
.burn:  ld a,(shipx)               ; is the ship on the cross?
        sub (ix+1)
        add a,3
        cp 7
        jp c,hit
        ld a,(shipy)
        sub (ix+2)
        add a,3
        cp 7
        jp c,hit
        ret
.thin:  ld a,T_LAS_H
        call beams
        push ix
        call .lit               ; those that burn stay on top
        pop ix
        ret
.hot:   ld hl,x_laser
        call play_b
        ld a,T_HOT_H
        call beams
        ld a,1                  ; everything on the cross goes off
        call beams
        jr .burn
.off:   ld (ix+0),0
        xor a
        call beams
        push ix                 ; that may have rubbed out another one
        ld ix,laser
        ld b,NLASERS
.o:     ld a,(ix+0)
        cp 2
        jr c,.o2
        cp 19
        ld a,T_LAS_H
        call c,.again
.o2:    inc ix
        inc ix
        inc ix
        djnz .o
        call .lit
        pop ix
        ret
.lit:   ld ix,laser
        ld b,NLASERS
.b:     ld a,(ix+0)
        cp 19
        ld a,T_HOT_H
        call nc,.again
        inc ix
        inc ix
        inc ix
        djnz .b
        ret
.again: push bc
        call beams
        pop bc
        ret

; Over the row and the column of the laser at IX. A = the first tile of the
; beam, 0: show the cells again, 1: set off what is there.
beams:  ld (kind),a
        ld d,(ix+2)
        ld e,GX*8
        call cell_at
        ld b,GW
.h:     ld c,0
        call .do
        inc l
        djnz .h
        ld d,GY*8
        ld e,(ix+1)
        call cell_at
        ld b,GH
.v:     ld c,2
        call .do
        ld de,32
        add hl,de
        djnz .v
        ret
.do:    ld a,(kind)
        or a
        jp z,draw_cell
        dec a
        jr z,.set
        ld a,(hl)
        cp 2                    ; only over nothing and over pods
        ret nc
        add a,c
        ld c,a
        ld a,(kind)
        add a,c
        jp poke_cell
.set:   ld a,(hl)
        cp C_SKULL
        ret c
        cp C_ITEM
        ret nc
        jp detonate

; ---- blasts: they grow in three steps, burn, smoke and are gone ----
nukes:  ld ix,nuke
        ld b,NNUKES
.l:     ld a,(ix+0)
        or a
        jr z,.n
        push bc
        call .one
        pop bc
.n:     inc ix
        inc ix
        inc ix
        djnz .l
        ret
.one:   inc (ix+0)
        ld c,0                  ; a moment's delay: a row of them goes off
        cp 5                    ; one after the other
        jr z,blast
        inc c
        cp 10
        jr z,blast
        inc c
        cp 16
        jr z,blast
        cp 26
        jr c,.burn
        ld c,3
        jr z,blast
        cp 60
        ret c
        ld (ix+0),0
        ld c,4
        jr blast
.burn:  ld a,(shipx)               ; within 2.9 crossings, but not in a corner
        sub (ix+1)
        jr nc,.x
        neg
.x:     ld b,a
        ld a,(shipy)
        sub (ix+2)
        jr nc,.y
        neg
.y:     cp 21
        ret nc
        ld c,a
        ld a,b
        cp 21
        ret nc
        add a,c
        cp 29
        ret nc
        ld a,(ix+0)             ; it has to be that big first
        cp 16
        jr nc,.hit
        ld a,b
        cp 12
        ret nc
        ld a,c
        cp 12
        ret nc
.hit:   jp hit

; The 21 cells round (IX): C = 0-2 the fire grows, 3 smoke, 4 all gone.
blast:  ld a,(ix+1)
        sub 16
        ld e,a
        ld a,(ix+2)
        sub 16
        ld d,a
        call cell_at
        ld de,disc
        ld b,25
.c:     ld a,(de)
        inc de
        cp 3
        jr nc,.n
        cp c
        jr z,.in
        jr nc,.n
.in:    ld a,(hl)
        cp C_WALL
        jr nc,.n
        call .cell
.n:     inc hl
        ld a,b                  ; after five of them the next row
        dec a
.five:  sub 5
        jr z,.row
        jr nc,.five
        or a
        jr .same
.row:   push de
        ld de,27
        add hl,de
        pop de
.same:  djnz .c
        ret
.cell:  ld a,c
        cp 4
        jp z,draw_cell
        cp 3
        jr z,.smoke
        ld a,(hl)
        or a
        jr z,.fire
        cp C_ITEM
        jr z,.gone
        cp C_POD
        jp nz,detonate
        push hl
        ld hl,(podsleft)
        dec hl
        ld (podsleft),hl
        pop hl
.gone:  ld (hl),0
.fire:  ld a,l
        and 1
        add a,T_BLAST
        jp poke_cell
.smoke: ld a,(hl)
        or a
        ret nz
        ld a,T_SMOKE
        jp poke_cell
disc:   db 3,2,2,2,3, 2,1,0,1,2, 2,0,0,0,2, 2,1,0,1,2, 3,2,2,2,3

; ---- little explosions: [time][x][y] ----
bang:   ld hl,bangl             ; at E, D
        ld b,NBANGS
.b:     ld a,(hl)
        or a
        jr z,.free
        inc hl
        inc hl
        inc hl
        djnz .b
        ret
.free:  ld (hl),16
        inc hl
        ld (hl),e
        inc hl
        ld (hl),d
        ret
bangs:  ld hl,bangl
        ld b,NBANGS
.b:     ld a,(hl)
        or a
        jr z,.n
        dec (hl)
.n:     inc hl
        inc hl
        inc hl
        djnz .b
        ret

; ===========================================================================
;  Power: S shield, T slow time, M magnet, B smart bomb
; ===========================================================================
powers: ld hl,shield            ; every other frame
        call .down
        inc hl                  ; slow
        call .down
        inc hl                  ; magnet
        call .down
        ld a,(clock)
        and 7
        dec a
        call z,.names
        ld hl,combotime         ; the chain breaks after 0.6 s
        ld a,(hl)
        or a
        jr z,.mag
        dec (hl)
        jr z,.broke
        dec (hl)
        jr nz,.mag
.broke: xor a
        ld (hl),a
        ld (combo),a
        inc a
        ld (newscore),a
.mag:   ld a,(magnet)
        or a
        ret z
        ld a,(hdead)
        or a
        ret nz
        ld a,(clock)
        and 2
        ret z
        call hero_cell          ; one pod every 4 frames, the nearest first
        ex de,hl
        ld hl,pull
        ld b,36
.look:  ld a,(hl)
        inc hl
        push hl
        ld h,(hl)
        ld l,a
        add hl,de
        ld a,(hl)
        cp C_POD
        jr z,.got
        pop hl
        inc hl
        djnz .look
        ret
.got:   call eat
        pop hl
        ret
.down:  ld a,(hl)
        or a
        ret z
        dec (hl)
        ret
.names: ld a,(powname)          ; the name goes away with the power
        or a
        ret z
        ld hl,powname
        dec (hl)
        ret nz
        jp message_off
; The 36 cells round the ship, the nearest first
pull:   dw 1,-1,32,-32, 33,-33,31,-31, 2,-2,64,-64
        dw 34,-34,30,-30, 65,-65,63,-63, 66,-66,62,-62
        dw 3,-3,96,-96, 35,-35,29,-29, 97,-97,95,-95

items:  ld a,(clock)
        and 3
        ret nz
        ld hl,itemtime
        ld a,(hl)
        or a
        jr z,.zero
        dec (hl)
        ret nz
.zero:  ld hl,(itemcell)
        ld a,h
        or l
        jr z,.new
        ld a,(hl)               ; ten seconds were enough
        cp C_ITEM
        jr nz,.taken
        ld (hl),0
        call draw_cell
.taken: ld hl,0
        ld (itemcell),hl
        call random             ; the next in 13 to 20 seconds
        and 127
        add a,125
        ld (itemtime),a
        ret
.new:   ld a,(hdead)
        or a
        ret nz
.x:     call random
        and 31
        cp GW
        jr nc,.x
        add a,GX
        add a,a
        add a,a
        add a,a
        ld e,a
.y:     call random
        and 31
        cp GH
        jr nc,.y
        add a,GY
        add a,a
        add a,a
        add a,a
        ld d,a
        call cell_at
        ld a,(hl)
        or a
        ret nz                  ; next time better
        ld a,(shipx)               ; not too near
        sub e
        add a,32
        cp 65
        jr nc,.far
        ld a,(shipy)
        sub d
        add a,32
        cp 65
        ret c
.far:   ld (hl),C_ITEM
        ld (itemcell),hl
        call random
        and 3
        ld (itemkind),a
        call draw_cell
        ld a,125
        ld (itemtime),a
        ld hl,x_spawn
        jp play_b

take:   ld (hl),0
        call draw_cell
        ld a,&10
        call add_score
        ld hl,0
        ld (itemcell),hl
        call random
        and 127
        add a,125
        ld (itemtime),a
        ld hl,x_power
        call play_b
        ld a,(itemkind)
        ld de,t_shield
        ld hl,shield
        ld b,200
        or a
        jr z,.set
        ld de,t_slow
        ld hl,slow
        ld b,150
        dec a
        jr z,.set
        ld de,t_magnet
        ld hl,magnet
        ld b,200
        dec a
        jr z,.set
        call smart
        ld de,t_smart
        ld hl,kind
.set:   ld (hl),b
        ld b,23
        call middle
        ld a,12
        ld (powname),a
        ret

smart:  ld a,8
        ld (flash),a
        ld hl,x_smart
        call play_b
        ld hl,x_nuke
        call play_c
        ld hl,shot              ; the shots, the lasers and the blasts
        ld de,shot+1
        ld bc,shot_end-shot-1
        ld (hl),0
        ldir
        ld hl,foe+5
        ld de,FOELEN
        ld b,NFOES
.f:     ld (hl),0
        add hl,de
        djnz .f
        jp draw_all

; ===========================================================================
;  Everything that is a sprite
; ===========================================================================
draw_sprites:
        call spr_begin
        call draw_ship.more
        ld hl,bangl
        ld b,NBANGS
.b:     push bc
        ld a,(hl)
        inc hl
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        or a
        jr z,.nb
        push hl
        dec a                   ; 15-0 becomes picture 0-3
        cpl
        and 15
        rrca
        rrca
        add a,S_BANG1
        ld c,0
        call spr_add
        pop hl
.nb:    pop bc
        djnz .b
        call show_foes
        ld iy,shot
        ld b,NSHOTS
.s:     push bc
        ld a,(iy+0)
        or a
        jr z,.ns
        ld e,(iy+2)
        ld d,(iy+4)
        ld a,(iy+11)
        ld c,0
        call spr_add
.ns:    ld de,SHOTLEN
        add iy,de
        pop bc
        djnz .s
        ret

draw_ship:                      ; the ship, and first in the list
        call spr_begin
.more:  xor a
        ld (sprfirst),a
        ld a,(hdead)
        or a
        ret nz
        ld a,(hinv)             ; blinking: you cannot be hit yet
        and 4
        ret nz
        ld a,(shipx)
        ld e,a
        ld a,(shipy)
        ld d,a
        ld a,(facing)
        add a,a
        ld hl,ships
        add a,l
        ld l,a
        jr nc,.nh
        inc h
.nh:    ld a,(hl)
        inc hl
        ld c,(hl)
        call spr_add
        ld a,1
        ld (sprfirst),a
        ld a,(shield)
        or a
        ret z
        cp 40                   ; nearly over: it blinks
        jr nc,.on
        and 4
        ret z
.on:    ld a,S_SHIELD
        ld c,0
        call spr_add
        ld a,2
        ld (sprfirst),a
        ret

ships:  db S_SHIP_U,0, S_SHIP_UR,0, S_SHIP_R,0, S_SHIP_DR,0
        db S_SHIP_D,0, S_SHIP_DR,2, S_SHIP_R,2, S_SHIP_UR,2

show_foes:
        ld a,(nfoes)
        ld b,a
        ld c,0
        ld iy,foe
.f:     push bc
        ld e,(iy+0)
        ld d,(iy+1)
        ld a,c                  ; the colour: 3 pictures each
        and 3
        ld c,a
        add a,a
        add a,c
        add a,S_FOE0U
        ld b,a
        ld a,(iy+4)
        cp 1
        jr z,.inward
        ld c,(iy+2)
        cp 2
        jr nz,.dir
        ld a,(iy+8)             ; twice round in the corner
        rrca
        and 3
        ld hl,round
        add a,l
        ld l,a
        jr nc,.nr
        inc h
.nr:    ld c,(hl)
        jr .dir
.inward:
        ld c,DOWN
        ld a,d
        cp TOP
        jr z,.dir
        ld c,UP
        cp BOTTOM
        jr z,.dir
        ld c,EAST
        ld a,e
        cp LEFT
        jr z,.dir
        ld c,WEST
.dir:   ld a,c
        ld c,0
        dec a
        jr z,.p
        inc b
        dec a
        jr z,.p
        inc b
        dec a
        jr nz,.p
        ld c,2
.p:     ld a,b
        call spr_add
        ld de,FOELEN
        add iy,de
        pop bc
        inc c
        djnz .f
        ret
round:  db UP,WEST,DOWN,EAST

; ===========================================================================
t_title:
        db 8,3,0,"WRITTEN BY PETER NEGENBORN",0
        db 11,5,T_POD,"EAT EVERY ONE OF THEM",0
        db 12,5,T_SKULL,"BURSTS WHEN IT IS HIT",0
        db 13,5,T_MINE,"BURNS A CROSS",0
        db 14,5,T_NUKE,"STAND WELL BACK",0
        db 15,5,T_I_S,"SHIELD",0
        db 15,16,T_I_T,"SLOW TIME",0
        db 16,5,T_I_M,"MAGNET",0
        db 16,16,T_I_B,"SMART BOMB",0
        db 18,6,0,"CURSORS OR JOYSTICK",0
        db 23,3,0,"(C) 1985 ALBION MICRO LTD",0
        db 0
t_press: db " PRESS SPACE OR FIRE ",0
t_blank: db "                    ",0
t_score: db "SCORE ",0
t_hi:    db "HI ",0
t_times: db "X",0
t_l:     db "L ",0
t_level: db "      LEVEL         ",0
t_over:  db "  GAME OVER  ",0
t_overb: db "             ",0
t_pause: db "    P TO GO ON      ",0
t_clear: db "    GRID CLEARED    ",0
t_extra: db "     EXTRA SHIP     ",0
t_shield: db "       SHIELD       ",0
t_slow:   db "     SLOW TIME      ",0
t_magnet: db "       MAGNET       ",0
t_smart:  db "     SMART BOMB     ",0
noline: db 255,&3F
        db 255,&3F

        include "gfx.inc"

; ===========================================================================
;  Variables (not on the tape)
; ===========================================================================
cells   equ &F000               ; 768
sprlist equ &F300               ; 32 x 4, at the start of a page
logolines equ &F380             ; 14 x [line][colour]
V       equ &F400
oldsp   equ V
oldi    equ V+2
nextcol equ V+8
clock   equ V+9
newframe equ V+10
lineptr equ V+11
lines   equ V+13
best    equ V+15
seed    equ V+18
held    equ V+20
fresh   equ V+21
flash   equ V+22
sprend  equ V+23
sprfirst equ V+25
sprbase equ V+26
turn    equ V+28
kind    equ V+29
leadgoal equ V+6                ; (V+4 to 7 are free otherwise)
chan    equ V+30                ; 6
voice   equ V+36                ; 3 x [period][volume]
mixer   equ V+45
music   equ V+46
mtick   equ V+47
mstep   equ V+48
leadper equ V+49
leadvol equ V+51
bassper equ V+52
drum    equ V+54
leadage equ V+55
level   equ V+56
levname equ V+57
podsleft equ V+59
foespeed equ V+61
bombspeed equ V+63
shardspeed equ V+65
slantspeed equ V+67
nfoes   equ V+69
lastdir equ V+77
flashrest equ V+78
score   equ V+70                ; tens of points, BCD
lives   equ V+73
nextlife equ V+74
newscore equ V+76
score_end equ V+77              ; (lastdir comes after it)
shipx      equ V+80
shipy      equ V+81
hdir    equ V+82
want    equ V+83
hface   equ V+84
hinv    equ V+85
hdead   equ V+86
hfrac   equ V+87
facing  equ V+88
lastkey equ V+89
foe     equ V+90                ; 8 x 10
shot    equ V+256               ; from here on: empty in a new level
laser   equ shot+NSHOTS*SHOTLEN-0
nuke    equ laser+NLASERS*3
shot_end equ nuke+NNUKES*3
bangl   equ shot_end
shield  equ bangl+NBANGS*3
slow    equ shield+1
magnet  equ shield+2
powname equ shield+3
combo   equ shield+4
combotime equ shield+5
itemtime equ shield+6
itemcell equ shield+7
itemkind equ shield+9
field_end equ shield+10
VLEN    equ field_end-V
