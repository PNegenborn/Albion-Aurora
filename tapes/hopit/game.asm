; ===========================================================================
;  HOP IT!
;  (C) 1985 Manchester Magic
;
;  All machine code; BASIC only loads it (loader.bas).
;
;  Eleven lanes of 16 lines, from row 1 of the screen: 0 the hedge with five
;  bays, 1-4 the river, 5 the pavement, 6-9 the road, 10 the bank where you
;  start. A lane is 16 places of 16 pixels, and it goes round: 256 pixels, as
;  wide as the tile map. So nothing on the river or the road is ever moved.
;  At the end of every lane the line interrupt gives IRIS another horizontal
;  scroll, and a border of the right colour. Smooth, and nearly for nothing.
;
;  The frog's place is the top left of its sprite: y = lane x 16 + 8.
; ===========================================================================

VDATA   equ &10
VCTRL   equ &11
VREG    equ &12
VVAL    equ &13
KBD     equ &20
AYREG   equ &30
AYVAL   equ &31
MAP     equ &3800               ; in video RAM: 32 x 24 words
SPRTAB  equ &3F80               ; sprite table
R_SCROLL equ 6
R_LINE  equ 8
UNITS   equ 60                  ; time, in half seconds
C_BLACK equ 0                   ; colours for the border
C_HEDGE equ 4
C_WATER equ 8
C_ROAD  equ 10
C_PAVE  equ 11

        org &8000

start:  di
        ld (oldsp),sp
        ld a,i
        ld (oldi),a
        call no_sound
        ld hl,V+8               ; all variables 0
        ld de,V+9
        ld bc,&2F0
        ld (hl),0
        ldir
        call video_init
        call table_init
        ld a,&FD                ; the interrupt vector: IM 2 reads &FDFF
        ld i,a
        ld hl,interrupt
        ld (&FDFF),hl
        im 2
        ld a,R_SCROLL
        out (VREG),a
        ei
        ld hl,&0100             ; nobody starts with a best score of nothing
        ld (best),hl
main:   call title
        jr c,quit
        call play
        jr main

; ---- back to BASIC ----
quit:   di
        call no_sound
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
.key:   ld a,1                  ; wait until ESC is up
        out (KBD),a
        in a,(KBD)
        bit 5,a
        jr z,.key
        ei
        ret

; ===========================================================================
;  Interrupt: at the end of every lane, and once a frame
; ===========================================================================
; The scroll register is chosen beforehand and its value is ready, so it is
; out 54 T-states after the line ends; the border colour follows.
interrupt:
        push af
        ld a,(nextscr)
        out (VVAL),a
        ld a,1
        out (VREG),a
        ld a,(nextcol)
        out (VVAL),a
        push hl
        in a,(VCTRL)
        rlca
        jr nc,.line
        ld hl,(clock)
        inc hl
        ld (clock),hl
        ld a,1
        ld (newframe),a
        ld hl,lines             ; from the top again
        ld (lineptr),hl
.line:  ld hl,(lineptr)
        ld a,R_LINE             ; the next line, and what must come after it
        out (VREG),a
        ld a,(hl)
        out (VVAL),a
        inc hl
        ld a,(hl)
        ld (nextscr),a
        inc hl
        ld a,(hl)
        ld (nextcol),a
        inc hl
        ld (lineptr),hl
        ld a,R_SCROLL
        out (VREG),a
        pop hl
        pop af
        ei
        reti

; The table: 12 x [line][scroll][border], at lines 7, 23, 39 ... 183. After
; the last one: line 255, which never comes.
table_init:
        ld hl,lines
        ld de,borders
        ld bc,&0C07
.l:     ld (hl),c
        inc hl
        ld (hl),0
        inc hl
        ld a,(de)
        inc de
        ld (hl),a
        inc hl
        ld a,c
        add a,16
        ld c,a
        djnz .l
        ld (hl),255
        inc hl
        ld (hl),0
        inc hl
        ld (hl),0
        ld hl,lines
        ld (lineptr),hl
        ret
borders: db C_HEDGE,C_WATER,C_WATER,C_WATER,C_WATER,C_PAVE,C_ROAD,C_ROAD,C_ROAD,C_ROAD,C_PAVE,C_BLACK

; IRIS register C = A, and leave the scroll register chosen.
setreg: di
        push af
        ld a,c
        out (VREG),a
        pop af
        out (VVAL),a
        ld a,R_SCROLL
        out (VREG),a
        ei
        ret

; ===========================================================================
;  Video RAM
; ===========================================================================
; Write from HL on. The two bytes belong together: no interrupt in between.
; (The interrupt reads the status, and that resets the two steps.)
setw:   ld a,l
        di
        out (VCTRL),a
        ld a,h
        or &40
        out (VCTRL),a
        ei
        ret
setr:   ld a,l
        di
        out (VCTRL),a
        ld a,h
        out (VCTRL),a
        ei
        ret

; BC bytes from HL to where setw points.
copy:   ld a,(hl)
        inc hl
        out (VDATA),a
        dec bc
        ld a,b
        or c
        jr nz,copy
        ret

; Registers, tiles and font, with interrupts off.
video_init:
        xor a                   ; picture and interrupts off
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
.tiles: ld hl,0
        call setw0
        ld hl,g_misc
        ld bc,N_MISC*32
        call copy
        ld c,&11                ; the font in white and in green
        call font
        ld c,&33
        call font
        ld hl,g_meta
        ld bc,N_META*32
        call copy
        ld hl,g_logo
        ld bc,N_LOGO*32
        call copy
        ld hl,g_spr
        ld bc,N_SPR*32
        call copy
        ld hl,MAP
        call setw0
        call wipe1
        ld hl,SPRTAB
        call setw0
        ld a,&D0
        out (VDATA),a
        xor a
        ld c,&65                ; tiles, picture, frame and line interrupt
vreg:   out (VREG),a            ; IRIS register A = C
        ld a,c
        out (VVAL),a
        ret

setw0:  ld a,l
        out (VCTRL),a
        ld a,h
        or &40
        out (VCTRL),a
        ret

vregs:  db 1,0, 2,&38, 4,&7F, 6,0, 7,0, 8,255, 9,0
        db 16,0, 17,&3F, 18,&3C, 19,&0C, 20,&08, 21,&30, 22,&38, 23,&24
        db 24,&06, 25,&0B, 26,&15, 27,&2A, 28,&3B, 29,0, 30,&1F, 31,&10
        db 255

; The light: day, evening and night by turns. [hedge][water][ripples]
; [road][pavement]
light:  ld a,(level)
.m:     sub 3
        jr nc,.m
        add a,3
        ld e,a
        add a,a
        add a,a
        add a,e
        ld e,a
        ld d,0
        ld hl,lights
        add hl,de
        ld a,(hl)
        inc hl
        ld c,20
        call setreg
        ld a,(hl)
        inc hl
        ld c,24
        call setreg
        ld a,(hl)
        inc hl
        ld c,25
        call setreg
        ld a,(hl)
        inc hl
        ld c,26
        call setreg
        ld a,(hl)
        ld c,27
        jp setreg
lights: db &04,&01,&02,&00,&15  ; levels 3, 6 ...: night
        db &08,&06,&0B,&15,&2A  ; 1, 4 ...: day
        db &04,&11,&22,&15,&25  ; 2, 5 ...: evening

; 58 characters of 8 bytes, from "!", become tiles. C = the colour, twice.
font:   ld hl,g_font
        ld de,58*8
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

; Clear the tile map.
wipe:   ld hl,MAP
        call setw
wipe1:  ld bc,32*24*2
.l:     xor a
        out (VDATA),a
        dec bc
        ld a,b
        or c
        jr nz,.l
        ret

; HL = the place in the map of row B, column C.
place:  ld l,b
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl               ; x 64
        ld a,c
        add a,a
        add a,l
        ld l,a
        ld a,h
        adc a,MAP/256
        ld h,a
        ret

; Print the text at DE, up to a 0: row B, column C, in white or in green.
print:  ld hl,T_WHITE-33
        jr printhl
printa: ld hl,T_COLOUR-33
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
putc:   cp ' '                  ; character A in the font at HL
        jr z,.space
        push hl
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
.space: xor a
        out (VDATA),a
        nop
        nop
        out (VDATA),a
        ret

; Print the 3-byte BCD number at HL and a last 0, 6 places, with spaces in
; front. Row B, column C.
number: push hl
        call place
        call setw
        pop hl
        inc hl
        inc hl
        ld c,0                  ; C = 0: only noughts so far
        ld a,(hl)               ; (the first digit is never used)
        call .digit
        dec hl
        call .two
        dec hl
        call .two
        ld c,1
        xor a
        jr .digit
.two:   ld a,(hl)
        rrca
        rrca
        rrca
        rrca
        call .digit
        ld a,(hl)
.digit: and 15
        jr nz,.yes
        bit 0,c
        jr nz,.yes
        ld a,' '
        jr .out
.yes:   ld c,1
        add a,'0'
.out:   push hl
        ld hl,T_WHITE-33
        call putc
        pop hl
        ret

; Draw lane A from CELLS: two rows of tiles. Lanes 1, 3, 7 and 9 go to the
; right, so what is in them is mirrored.
draw_lane:
        ld (thelane),a
        add a,a
        inc a
        ld b,a
        ld c,0                  ; upper half of the pictures
        call .row
        inc b
        ld c,2
.row:   push bc
        push bc
        ld c,0
        call place
        call setw
        pop bc
        ld a,(thelane)
        call cells_of
        ld e,c
        ld d,0
        ld a,(thelane)
        push hl
        ld hl,mirrored
        add a,l
        ld l,a
        jr nc,.nh
        inc h
.nh:    ld a,(hl)
        pop hl
        ld b,16
        or a
        jr nz,.mir
.c:     ld a,(hl)
        inc hl
        add a,a
        add a,a
        add a,T_META
        add a,e
        out (VDATA),a
        ld c,a
        ld a,d
        nop
        out (VDATA),a
        ld a,c
        inc a
        nop
        out (VDATA),a
        ld a,d
        nop
        nop
        out (VDATA),a
        djnz .c
        pop bc
        ret
.mir:   ld a,(hl)
        inc hl
        add a,a
        add a,a
        add a,T_META+1
        add a,e
        out (VDATA),a
        ld c,a
        ld a,2
        nop
        out (VDATA),a
        ld a,c
        dec a
        nop
        out (VDATA),a
        ld a,2
        nop
        nop
        out (VDATA),a
        djnz .mir
        pop bc
        ret
mirrored: db 0,1,0,1,0,0,0,1,0,1,0

; HL = the 16 places of lane A. Keeps BC and DE.
cells_of:
        add a,a
        add a,a
        add a,a
        add a,a
        ld hl,cells
        add a,l
        ld l,a
        ret nc
        inc h
        ret

; ===========================================================================
;  Once a frame
; ===========================================================================
; Wait for the frame; then first what must be ready before line 7: the
; scrolls. Then sprites, sound, and the things that swim.
frame:  ld hl,newframe
.w:     ld a,(hl)
        or a
        jr z,.w
        ld (hl),0
        call put_scrolls
        call put_sprites
        call sound
        jp swim

put_scrolls:
        ld hl,lanes+1
        ld de,lines+3+1
        ld b,8
.l:     ld a,(rev)              ; the first IRIS cannot scroll by 7
        cp 1
        ld a,(hl)
        jr nz,.ok
        ld c,a
        and 7
        cp 7
        ld a,c
        jr nz,.ok
        dec a
.ok:    ld (de),a
        ld a,l                  ; the next lane: 5 further
        add a,5
        ld l,a
        ld a,e
        add a,3
        ld e,a
        ld a,b
        cp 5                    ; over the pavement
        jr nz,.n
        inc e
        inc e
        inc e
.n:     djnz .l
        ret

; A sprite is [y][x][picture][flags], y = 0: not there. Never more than four
; on a line.
put_sprites:
        ld hl,SPRTAB
        call setw
        ld ix,sprites
        ld b,NSPR
.s:     ld a,(ix+0)
        or a
        jr z,.n
        dec a
        out (VDATA),a
        ld a,(ix+1)
        nop
        out (VDATA),a
        ld l,(ix+2)
        ld h,0
        add hl,hl
        add hl,hl
        ld de,T_SPR
        add hl,de
        ld a,l
        out (VDATA),a
        ld a,h
        or (ix+3)
        out (VDATA),a
.n:     ld de,4
        add ix,de
        djnz .s
        ld a,&D0
        out (VDATA),a
        ret

no_sprites:
        ld hl,sprites
        ld b,NSPR*4
.z:     ld (hl),0
        inc hl
        djnz .z
        ret

; Sprite IY: x = E, y = D, picture B, flags C. IY goes on.
spr:    ld (iy+0),d
        ld (iy+1),e
        ld (iy+2),b
        ld (iy+3),c
skip:   ld de,4
        add iy,de
        ret
nospr:  ld (iy+0),0
        jr skip

; The turtles paddle, and some of them dive: the tiles themselves change,
; and all turtles on the river with them.
swim:   ld a,(clock)
        and 7
        ret nz
        ld a,(divetime)         ; 64 steps of 8 frames: 10 seconds
        inc a
        and 63
        ld (divetime),a
        ld c,a
        and 3                   ; paddling: 0 1 2 1
        cp 3
        jr nz,.p
        ld a,1
.p:     ld b,a
        ld hl,(T_META+M_TURTLE*4)*32
        push bc
        call .put
        pop bc
        ld a,c
        sub 40
        jr c,.up                ; 0-39 up, 40-43 going, 44-52 under, -56 coming
        ld b,3
        cp 4
        jr c,.up
        inc b
        cp 13
        jr c,.up
        dec b
        cp 17
        jr c,.up
        ld b,0
.up:    ld a,b
        cp 4
        ld a,0
        jr nz,.d
        inc a
.d:     ld (under),a
        ld hl,(T_META+M_DIVER*4)*32
.put:   call setw               ; picture B, 128 bytes
        ld h,b
        ld l,0
        srl h
        rr l
        ld de,g_turtle
        add hl,de
        ld bc,128
        jp copy

; ===========================================================================
;  The lanes
; ===========================================================================
; A lane: 5 bytes, [place, 1/256][place][speed][speed][pixels in this frame]
move_lanes:
        ld hl,lanes
        ld b,8
.l:     push bc
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        ld c,(hl)
        inc hl
        ld b,(hl)
        inc hl
        ex de,hl
        ld a,h
        add hl,bc
        ld c,a
        ld a,h
        sub c
        ld (de),a               ; how far it went
        ex de,hl
        dec hl
        dec hl
        dec hl
        ld (hl),d
        dec hl
        ld (hl),e
        ld de,5
        add hl,de
        pop bc
        djnz .l
        ret

; IX = what moves in lane A (1-4, 6-9).
lane_ix:
        cp 6
        jr c,.r
        dec a
.r:     dec a
        ld l,a
        add a,a
        add a,a
        add a,l
        ld l,a
        ld h,0
        ld de,lanes
        add hl,de
        push hl
        pop ix
        ret

; What is at pixel E of the screen in lane A? A = the picture. Needs IX.
; Keeps DE.
what_at:
        call cells_of
        ld a,e
        add a,(ix+1)
        rrca
        rrca
        rrca
        rrca
        and 15
        add a,l
        ld l,a
        jr nc,.n
        inc h
.n:     ld a,(hl)
        ret

; The lanes of this level, and all that is beside them.
load_level:
        ld a,(level)
        dec a
.m:     cp N_LEVEL              ; after 8 come 6, 7 and 8 again
        jr c,.ok
        sub 3
        jr .m
.ok:    ld de,18*8
        ld hl,g_lanes
        ld b,a
        inc b
        jr .e
.a:     add hl,de
.e:     djnz .a
        ld ix,lanes
        ld de,cells+16
        ld b,8
.l:     ld a,b                  ; the pavement is not in the list
        cp 4
        jr nz,.go
        push hl
        ld hl,16
        add hl,de
        ex de,hl
        pop hl
.go:    ld a,(hl)
        inc hl
        ld (ix+2),a
        ld a,(hl)
        inc hl
        ld (ix+3),a
        push bc
        ld bc,16
        ldir
        ld c,5
        add ix,bc
        pop bc
        djnz .l
        ld a,M_PAVE
        ld hl,cells+5*16
        call .fill
        ld hl,cells+10*16
        call .fill
        ld a,M_HEDGE
        ld hl,cells
.fill:  ld b,16
.f:     ld (hl),a
        inc hl
        djnz .f
        ret

; The bays are not on places of 16 pixels, so they come over the hedge.
; A = the bay (0-4), C = the picture.
draw_bay:
        ld b,a
        add a,a
        add a,b
        add a,a
        add a,3                 ; column 3, 9, 15, 21, 27
        ld e,a
        ld a,c
        add a,a
        add a,a
        add a,T_META
        ld d,a
        ld b,1
        call .two
        inc b
.two:   ld c,e
        call place
        call setw
        call .one
.one:   ld a,d
        out (VDATA),a
        inc d
        xor a
        nop
        nop
        out (VDATA),a
        ret

; Z if ESC is down.
escape: ld a,1
        out (KBD),a
        in a,(KBD)
        bit 5,a
        ret

; A = a random number (0-255). Keeps the other registers.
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

; The controls. PRESS = 0, or 1 + a direction: 0 up, 1 left, 2 down, 3 right.
; It stays until the frog takes it, so you can press during a hop. FIRED = 1:
; fire just went down.
controls:
        ld a,9
        out (KBD),a
        in a,(KBD)
        cpl
        ld b,a                  ; bit 0 fire, 1 up, 2 down, 3 left, 4 right
        ld a,14                 ; joystick 1
        out (AYREG),a
        in a,(AYVAL)
        cpl
        ld c,a                  ; bit 0 up, 1 down, 2 left, 3 right, 4-5 fire
        and &30
        jr z,.nof
        set 0,b
.nof:   ld a,c
        and 15
        add a,a
        or b
        and 31
        ld b,a
        ld a,(ctrl)
        cpl
        and b                   ; what has just gone down
        ld c,a
        ld a,b
        ld (ctrl),a
        ld a,c
        and 1
        ld (fired),a
        ld a,c
        rrca
        ld b,1
        rrca
        jr c,.got
        ld b,3
        rrca
        jr c,.got
        dec b
        rrca
        jr c,.got
        ld b,4
        rrca
        ret nc
.got:   ld a,b
        ld (press),a
        ret

; ===========================================================================
;  Sound: a tune in three voices with drums, and effects over it
; ===========================================================================
no_sound:
        xor a
        ld (playing),a
        ld h,a
        ld l,a
        ld (fx),hl
        ld (fx+2),hl
        ld (fx+4),hl
        ld e,8
.v:     ld a,e
        out (AYREG),a
        xor a
        out (AYVAL),a
        inc e
        ld a,e
        cp 11
        jr c,.v
        ret

; Effect HL on channel A, B or C. The tune goes on behind it.
play_a: ld (fx),hl
        ret
play_b: ld (fx+2),hl
        ret
play_c: ld (fx+4),hl
        ret

; Song A from the start.
song:   add a,a
        ld e,a
        ld d,0
        ld hl,songs
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld a,(hl)
        ld (tempo),a
        inc hl
        ld (songpos),hl
        ld (songtop),hl
        ld a,1
        ld (tick),a
        ld (playing),a
        xor a
        ld (step),a
        ld (drum),a
        ld a,200                ; three silent voices
        ld (leadage),a
        ld (chordage),a
        ld (bassage),a
        ret

sound:  ld a,&38                ; mixer: tones on, noise off
        ld (mixer),a
        ld hl,out_a             ; silence, if nobody says otherwise
        ld b,9
.z:     ld (hl),0
        inc hl
        djnz .z
        ld a,(playing)
        or a
        call nz,music
        ld ix,fx                ; the effects
        ld iy,out_a
        ld c,0
.ch:    ld l,(ix+0)
        ld h,(ix+1)
        ld a,h
        or l
        jr z,.next
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        ld a,(hl)
        inc hl
        cp 255
        jr nz,.on
        ld hl,0
        ld (ix+0),l
        ld (ix+1),h
        jr .next
.on:    ld (ix+0),l
        ld (ix+1),h
        ld (iy+2),a
        ld hl,noisebits
        ld b,0
        add hl,bc
        ld a,(hl)               ; this channel: tone
        cpl
        ld b,a
        ld a,(mixer)
        and b
        ld b,a
        ld a,(hl)
        and &38
        or b
        bit 7,d
        jr z,.tone
        ld b,a                  ; or noise
        ld a,e
        ld (noise),a
        ld a,b
        xor (hl)
        ld (mixer),a
        jr .next
.tone:  ld (mixer),a
        ld (iy+0),e
        ld (iy+1),d
.next:  ld de,2
        add ix,de
        inc e
        add iy,de
        inc c
        ld a,c
        cp 3
        jr c,.ch
        ; and all of it to the AY
        ld hl,out_a
        ld de,&0800             ; D = the volume register, E = the period
.o:     ld a,e
        out (AYREG),a
        ld a,(hl)
        inc hl
        out (AYVAL),a
        inc e
        ld a,e
        out (AYREG),a
        ld a,(hl)
        inc hl
        out (AYVAL),a
        inc e
        ld a,d
        out (AYREG),a
        ld a,(hl)
        inc hl
        out (AYVAL),a
        inc d
        ld a,d
        cp 11
        jr c,.o
        ld a,6
        out (AYREG),a
        ld a,(noise)
        out (AYVAL),a
        ld a,7
        out (AYREG),a
        ld a,(mixer)
        out (AYVAL),a
        ret
noisebits: db &09,&12,&24       ; tone off, noise on

music:  ld hl,tick
        dec (hl)
        jp nz,.voices
        ld a,(tempo)
        ld (hl),a
        ld a,(step)
        or a
        jr nz,.go
.pat:   ld hl,(songpos)         ; the next pattern
        ld a,(hl)
        inc hl
        cp 255
        jr nz,.nl
        ld hl,(songtop)
        ld a,(hl)
        inc hl
.nl:    cp 254
        jr nz,.pt
        xor a                   ; the end
        ld (playing),a
        ret
.pt:    ld (songpos),hl
        ld h,a                  ; x 128
        ld l,0
        srl h
        rr l
        ld de,patterns
        add hl,de
        ld (pattern),hl
        xor a
.go:    ld e,a
        inc a
        and 31
        ld (step),a
        ld d,0
        ld hl,(pattern)
        add hl,de
        ld a,(hl)               ; the lead
        ld bc,32
        add hl,bc
        push hl
        or a
        jr z,.chord
        dec a
        jr z,.rest
        dec a
        call .note
        ld (leadper),de
        xor a
        ld (leadage),a
        jr .chord
.rest:  ld a,200
        ld (leadage),a
.chord: pop hl
        ld a,(hl)
        ld bc,32
        add hl,bc
        push hl
        or a
        jr z,.bass
        sub 2
        ld e,a                  ; three periods: 6 bytes
        add a,a
        add a,e
        add a,a
        ld e,a
        ld d,0
        ld hl,m_chords
        add hl,de
        ld (chord),hl
        xor a
        ld (chordage),a
.bass:  pop hl
        ld a,(hl)
        ld bc,32
        add hl,bc
        push hl
        or a
        jr z,.drum
        sub 2
        call .note
        ld (bassper),de
        xor a
        ld (bassage),a
.drum:  pop hl
        ld a,(hl)
        or a
        jr z,.voices
        ld (drum),a
        xor a
        ld (drumage),a

; ---- what the three voices sound like now ----
.voices:
        ld hl,leadage           ; the lead: a stroke, then a slight tremble
        ld a,(hl)
        cp 200
        jr nc,.nolead
        inc (hl)
        cp 47
        jr c,.la
        ld a,47
.la:    ld c,a
        ld hl,leadenv
        ld b,0
        add hl,bc
        ld a,(hl)
        ld (out_a+2),a
        ld hl,(leadper)
        ld a,c
        cp 9
        jr c,.lf
        ld a,(clock)
        and 4
        jr z,.lf
        inc hl
.lf:    ld (out_a),hl
.nolead:
        ld hl,chordage          ; the chord: three notes by turns, one a frame
        ld a,(hl)
        cp 200
        jr nc,.nochord
        inc (hl)
        ld c,a
        srl a
        cp 11
        jr c,.ca
        ld a,11
.ca:    ld hl,chordenv
        add a,l
        ld l,a
        jr nc,.ch2
        inc h
.ch2:   ld a,(hl)
        ld (out_a+5),a
        ld a,c
.m3:    sub 3
        jr nc,.m3
        add a,3
        add a,a
        ld e,a
        ld d,0
        ld hl,(chord)
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ld (out_a+3),de
.nochord:
        ld hl,bassage
        ld a,(hl)
        cp 200
        jr nc,.nobass
        inc (hl)
        cp 23
        jr c,.ba
        ld a,23
.ba:    ld e,a
        ld d,0
        ld hl,bassenv
        add hl,de
        ld a,(hl)
        ld (out_a+8),a
        ld hl,(bassper)
        ld (out_a+6),hl
.nobass:
        ld a,(drum)             ; the drums take the bass for a moment
        or a
        ret z
        ld b,a
        ld hl,drumage
        ld a,(hl)
        inc (hl)
        ld c,a
        dec b
        jr z,.kick
        dec b
        jr z,.snare
        cp 2                    ; 3: hi-hat, over the bass
        jr nc,.nodrum
        ld a,2
        ld (noise),a
        ld a,(mixer)
        and &1F
        ld (mixer),a
        ret
.kick:  cp 4                    ; 1: a tone that falls like a stone
        jr nc,.nodrum
        add a,2
        ld h,a
        ld l,0
        ld (out_a+6),hl
        ld a,15
        ld (out_a+8),a
        ret
.snare: cp 5
        jr nc,.nodrum
        ld a,8
        add a,c
        ld (noise),a
        ld a,(mixer)            ; noise in the place of the tone
        and &1F
        or 4
        ld (mixer),a
        ld a,14
        sub c
        sub c
        ld (out_a+8),a
        ret
.nodrum:
        xor a
        ld (drum),a
        ret
.note:  ld l,a                  ; DE = the period of note A
        ld h,0
        add hl,hl
        ld de,m_notes
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ret
leadenv:
        db 14,14,14,13,13,13,12,12,12,12,11,11,11,11,11,10,10,10,10,10,10,9,9,9
        db 9,9,9,9,8,8,8,8,8,8,7,7,7,7,7,7,6,6,6,6,6,6,5,5
chordenv: db 11,11,10,10,9,8,7,6,5,4,3,2
bassenv: db 13,13,13,13,12,12,12,12,11,11,11,10,10,10,9,9,9,8,8,8,7,7,7,6

; ===========================================================================
;  The title page. Carry set: ESC, back to BASIC.
; ===========================================================================
title:  call no_sprites
        xor a
        ld (level),a
        inc a
        ld (level),a
        call load_level
        call frame
        call wipe
        call light
        ld hl,lines+2           ; no hedge and no river here
        ld b,6
        ld de,3
.b:     ld (hl),C_BLACK
        add hl,de
        djnz .b
        ld a,C_BLACK
        ld (lines+10*3+2),a
        ld hl,lanes+1           ; and no scroll up there
        ld b,4
.s:     push bc
        ld (hl),0
        inc hl
        ld (hl),0
        inc hl
        ld (hl),0
        inc hl
        inc hl
        inc hl
        pop bc
        djnz .s
        ld hl,g_word            ; the logo
        ld bc,&0105
        ld d,3
.row:   push hl
        call place
        call setw
        pop hl
        push bc
        ld b,21
.t:     ld a,(hl)
        inc hl
        push hl
        ld l,a
        ld h,0
        push de
        ld de,T_LOGO
        add hl,de
        pop de
        ld a,l
        out (VDATA),a
        ld a,h
        nop
        out (VDATA),a
        pop hl
        djnz .t
        pop bc
        inc b
        dec d
        jr nz,.row
        ld hl,titletext
.text:  ld b,(hl)               ; [row][column][text]0 ... 255
        inc hl
        ld a,b
        cp 255
        jr z,.traffic
        ld c,(hl)
        inc hl
        ex de,hl
        ld a,b
        cp 5
        push af
        call z,printa
        pop af
        call nz,print
        ex de,hl
        inc hl                  ; past the 0
        jr .text
.traffic:
        ld a,6
.tr:    push af
        call draw_lane
        pop af
        inc a
        cp 10
        jr c,.tr
        ld bc,&1512
        ld hl,best
        call number
        ld a,S_TITLE
        call song
        ld a,255
        ld (ctrl),a             ; a key still down does not count
        xor a
        ld (demohop),a
.up:    call frame
        call escape
        jr z,.up
.loop:  call frame
        call move_lanes
        call .frog
        ld a,(clock)
        and 63
        ld de,t_press
        jr z,.put
        cp 44
        ld de,t_nopress
        jr nz,.key
.put:   ld bc,&0B06
        call printa
.key:   call random
        call controls
        call escape
        jr z,.esc
        ld a,(fired)
        or a
        jr z,.loop
        call no_sound
        or a
        ret
.esc:   call no_sound
        scf
        ret
; A frog crosses while you look: a hop every second, through cars and all.
.frog:  ld a,(clock)
        and 7
        ld b,a
        ld a,(clock)
        and 56
        ld a,(demohop)
        jr nz,.sit
        ld a,b
        or a
        ld a,(demohop)
        jr nz,.mid
        inc a
        cp 11
        jr c,.dh
        xor a
.dh:    ld (demohop),a
.mid:   ld c,a                  ; in the air: 16 pixels in 8 frames
        ld a,7
        sub b
        add a,a
        ld b,P_FROG+1
        jr .at
.sit:   ld c,a
        xor a
        ld b,P_FROG
.at:    ld d,a                  ; y = 184 - 16 x hop + the rest of it
        ld a,c
        add a,a
        add a,a
        add a,a
        add a,a
        ld e,a
        ld a,184
        sub e
        add a,d
        ld iy,sprites
        cp 104                  ; only on the road and the bank
        jp c,nospr
        cp 176
        jp nc,nospr
        ld d,a
        ld e,120
        ld c,0
        jp spr

; ===========================================================================
;  A game
; ===========================================================================
play:   ld hl,score
        ld b,score_end-score
.z:     ld (hl),0
        inc hl
        djnz .z
        ld a,4
        ld (lives),a
        ld a,1
        ld (level),a
.level: call new_level
.frog:  call new_frog
.loop:  call frame
        call controls
        call escape
        jp z,.over
        call pause
        call world
        call frog
        call clock_tick
        call show
        ld a,(state)            ; 0 alive, 1 squashed, 2 drowned, 3 home
        or a
        jr z,.loop
        cp 3
        jr z,.home
        call die
        ld hl,lives
        dec (hl)
        jr nz,.frog
        call show_lives
.over:  ld a,(lives)            ; the last tune, unless it was ESC
        or a
        ld a,S_OVER
        push af
        call no_sound
        pop af
        call z,song
        ld hl,(score+1)         ; a new best score?
        ld de,(best+1)
        or a
        sbc hl,de
        jr c,.no
        jr nz,.new
        ld a,(score)
        ld hl,best
        cp (hl)
        jr c,.no
.new:   ld hl,score
        ld de,best
        ld bc,3
        ldir
        call show_best
.no:    call escape
        ret z
        call no_sprites
        ld de,t_over
        ld bc,&0C0A
        call printa
        ld b,230
.wait:  push bc
        call frame
        call move_lanes
        pop bc
        djnz .wait
        ret
.home:  ld hl,homes
        inc (hl)
        ld a,(hl)
        cp 5
        jr nc,.won
        ld a,(variation)        ; the tune in another dress for every frog
        inc a
        cp 5
        jr c,.v
        xor a
.v:     ld (variation),a
        call song
        jp .frog
.won:   call won
        ld hl,level
        ld a,(hl)
        cp 99
        jp nc,.level
        inc (hl)
        jp .level

; P stops the game until P is pressed again.
pause:  call .p
        ret nz
.up:    call frame
        call .p
        jr z,.up
.down:  call frame
        call .p
        jr nz,.down
.up2:   call frame
        call .p
        jr z,.up2
        ret
.p:     ld a,3
        out (KBD),a
        in a,(KBD)
        bit 1,a
        ret

; ---- a new level ----
new_level:
        call no_sprites
        call frame
        call wipe
        call table_init
        call load_level
        call light
        in a,(VCTRL)            ; which IRIS is this?
        di
        ld a,15
        out (VREG),a
        in a,(VVAL)
        ld (rev),a
        ld a,R_SCROLL
        out (VREG),a
        ei
        xor a
.l:     push af
        call draw_lane
        pop af
        inc a
        cp 11
        jr c,.l
        ld hl,bays              ; five empty bays
        ld b,5
.b:     ld (hl),0
        inc hl
        djnz .b
        xor a
.d:     push af
        ld c,M_BAY
        call draw_bay
        pop af
        inc a
        cp 5
        jr c,.d
        xor a
        ld (homes),a
        ld (guest),a
        ld (ladyon),a
        ld (snakeon),a
        ld (popup),a
        ld a,250
        ld (guestT),a
        ld de,t_top
        ld bc,&0000
        call printa
        call show_score
        call show_best
        ld bc,&001E
        call place
        call setw
        ld a,(level)
        ld c,'0'-1
.ten:   inc c
        sub 10
        jr nc,.ten
        add a,10+'0'
        push af
        ld a,c
        ld hl,T_WHITE-33
        call putc
        pop af
        call putc
        ld de,t_time
        ld bc,&170C
        call printa
        xor a
        ld (variation),a
        jp song                 ; song 0

new_frog:
        ld a,120
        ld (frogx),a
        ld a,10*16+8
        ld (fy),a
        ld a,10
        ld (lane),a
        ld (far),a
        xor a
        ld (fdir),a
        ld (hop),a
        ld (press),a
        ld (state),a
        ld (carried),a
        ld a,UNITS
        ld (time),a
        ld a,25
        ld (timeT),a
        call show_lives
        jp show_time

; ---- all that moves by itself ----
world:  call move_lanes
        call guests
        call lady
        jp snake

; The guests in the bays: a fly, worth 200, or from level 2 on a crocodile,
; that first only looks over the edge.
guests: ld hl,guestT
        dec (hl)
        ret nz
        ld a,(guest)
        or a
        jr z,.new
        cp 2                    ; the crocodile comes up
        jr nz,.gone
        ld (hl),110
        inc a
        ld (guest),a
        ret
.gone:  xor a
        ld (guest),a
        call random
        or &80
        ld (hl),a
        ret
.new:   ld (hl),1               ; find a free bay; if not, next frame
        call random
        and 7
        cp 5
        ret nc
        ld e,a
        ld d,0
        ld hl,bays
        add hl,de
        ld a,(hl)
        or a
        ret nz
        ld a,e
        ld (guestbay),a
        ld a,(level)
        cp 2
        ld b,1
        jr c,.fly
        call random
        rrca
        jr c,.fly
        inc b
.fly:   ld a,b
        ld (guest),a
        ld a,220
        dec b
        jr z,.t
        ld a,60
.t:     ld (guestT),a
        ret

; The lady frog sits on a log in lane 3 and wants to go home too.
lady:   ld a,(ladyon)
        or a
        jr nz,.on
        ld a,(clock)            ; once in a while, if nobody is carried
        or a
        ret nz
        ld a,(carried)
        or a
        ret nz
        call random
        and 15
        ld e,a
        ld d,0
        ld hl,cells+3*16
        add hl,de
        ld a,(hl)
        cp M_LOG+1
        ret nz
        ld a,e                  ; her place in the lane
        add a,a
        add a,a
        add a,a
        add a,a
        ld (ladyx),a
        ld a,1
        ld (ladyon),a
        ret
.on:    ld a,(state)            ; is the frog there?
        or a
        ret nz
        ld a,(hop)
        or a
        ret nz
        ld a,(lane)
        cp 3
        ret nz
        call lady_x
        ld b,a
        ld a,(frogx)
        sub b
        add a,10
        cp 21
        ret nc
        xor a
        ld (ladyon),a
        inc a
        ld (carried),a
        ld hl,x_kiss
        jp play_b
lady_x: ld a,(lanes+2*5+1)
        ld b,a
        ld a,(ladyx)
        sub b
        ret

; From level 3 on a snake crawls over the pavement.
snake:  ld a,(level)
        cp 3
        ret c
        ld a,(snakeon)
        or a
        jr nz,.on
        ld a,(clock)
        cp 128
        ret nz
        ld a,1
        ld (snakeon),a
        xor a
        ld (snakex),a
        call random
        and 2                   ; 0 to the right, 2 to the left
        ld (snakedir),a
        ret z
        ld a,240
        ld (snakex),a
        ret
.on:    ld a,(clock)
        rrca
        ret c
        ld hl,snakex
        ld a,(snakedir)
        or a
        jr z,.right
        dec (hl)
        jr .m
.right: inc (hl)
.m:     ld a,(hl)
        cp 241
        jr c,.bite
        xor a
        ld (snakeon),a
        ret
.bite:  ld a,(state)
        or a
        ret nz
        ld a,(fy)
        sub 5*16+8-9
        cp 19
        ret nc
        ld a,(frogx)
        sub (hl)
        add a,11
        cp 23
        ret nc
        ld a,1
        ld (state),a
        ret

; ===========================================================================
;  The frog
; ===========================================================================
frog:   ld a,(state)
        or a
        ret nz
        ld a,(hop)
        or a
        jr nz,.fly
        call drift
        ld a,(state)
        or a
        ret nz
        ld a,(press)
        or a
        jp z,.road
        ld c,a
        xor a
        ld (press),a
        ld a,c
        dec a
        ld (fdir),a
        jr z,.go                ; up: always
        dec a
        jr z,.left
        dec a
        jr z,.down
        ld a,(frogx)              ; right
        cp 225
        jr nc,.bump
        jr .go
.left:  ld a,(frogx)
        cp 16
        jr c,.bump
        jr .go
.down:  ld a,(lane)
        cp 10
        jr nc,.bump
.go:    ld a,8
        ld (hop),a
        ld hl,x_hop
        call play_b
        jr .fly
.bump:  ld hl,x_bump
        call play_b
        jr .road
.fly:   ld a,(fdir)             ; 16 pixels in 8 frames
        ld hl,fy
        or a
        jr z,.minus
        cp 2
        jr z,.plus
        ld hl,frogx
        jr nc,.plus
.minus: dec (hl)
        dec (hl)
        jr .moved
.plus:  inc (hl)
        inc (hl)
.moved: ld hl,hop
        dec (hl)
        jr nz,.road
        ld a,(fy)               ; down again
        rrca
        rrca
        rrca
        rrca
        and 15
        ld (lane),a
        call landed
; On the road: is there anything where the body is? Also in the air.
.road:  ld a,(state)
        or a
        ret nz
        ld a,(fy)
        rrca
        rrca
        rrca
        rrca
        and 15
        ld c,a
        cp 6
        ret c
        cp 10
        ret nc
        call lane_ix
        ld a,(frogx)
        add a,4
        call .hit
        ld a,(frogx)
        add a,11
.hit:   ld e,a
        ld a,c
        call what_at
        cp M_ROAD
        ret z
        ld a,1
        ld (state),a
        ret

; Carried along by what he sits on, or into the water.
drift:  ld a,(lane)
        dec a
        cp 4
        ret nc
        inc a
        ld c,a
        call lane_ix
        ld a,(frogx)
        sub (ix+4)
        ld (frogx),a
        cp 241                  ; off the screen, on either side
        jr nc,.drown
        add a,8                 ; something under the middle, or nearly?
        call .safe
        ret z
        ld a,(frogx)
        add a,3
        call .safe
        ret z
        ld a,(frogx)
        add a,12
        call .safe
        ret z
.drown: ld a,2
        ld (state),a
        ret
.safe:  ld e,a                  ; Z = he can sit there
        ld a,c
        call what_at
        cp M_WATER
        jr z,.no
        cp M_CROC               ; the end that bites
        jr z,.no
        cp M_DIVER
        jr z,.div
        xor a
        ret
.div:   ld a,(under)
        or a
        ret
.no:    or 1
        ret

; He has just come down in LANE.
landed: ld a,(lane)
        or a
        jr z,.home
        ld hl,far               ; ten points for every lane, once
        cp (hl)
        ret nc
        ld (hl),a
        ld de,1
        jp add_score
.home:  ld a,(frogx)              ; in one of the bays?
        sub 24-7
        ld b,0
.b:     cp 15
        jr c,.in
        sub 48
        jr c,.miss
        inc b
        ld c,a
        ld a,b
        cp 5
        ld a,c
        jr c,.b
.miss:  ld a,1
        ld (state),a
        ret
.in:    ld e,b
        ld d,0
        ld hl,bays
        add hl,de
        ld a,(hl)
        or a
        jr nz,.miss
        ld a,(guest)            ; is there somebody in?
        or a
        jr z,.free
        ld a,(guestbay)
        cp b
        jr nz,.free
        ld a,(guest)
        cp 1
        jr nz,.miss
        push bc                 ; a fly!
        push hl
        call bonus
        xor a
        ld (guest),a
        ld a,200
        ld (guestT),a
        pop hl
        pop bc
.free:  ld (hl),1
        ld a,b
        ld (lastbay),a
        ld c,M_HOME
        call draw_bay
        ld a,3
        ld (state),a
        ld a,(carried)
        or a
        call nz,bonus
        ld a,(time)             ; 50, and 10 for every half second left
        add a,5
        ld b,a
        xor a
.bcd:   add a,1
        daa
        djnz .bcd
        ld e,a
        ld d,0
        jp add_score

; 200 extra, in the place where he is.
bonus:  ld a,60
        ld (popup),a
        ld a,(frogx)
        ld (popx),a
        ld hl,x_fly
        call play_b
        ld de,&0020
        jp add_score

; ---- time ----
clock_tick:
        ld hl,timeT
        dec (hl)
        ret nz
        ld (hl),25
        ld a,(state)
        or a
        ret nz
        ld hl,time
        dec (hl)
        jr nz,.on
        ld a,1
        ld (state),a
.on:    ld a,(hl)
        cp 11
        ld hl,x_tick
        call c,play_b
show_time:                      ; 15 tiles of four half seconds
        ld bc,&1711
        call place
        call setw
        ld a,(time)
        ld c,a
        ld e,T_BAR
        cp 11
        jr nc,.g
        ld e,T_BAR+5            ; red
.g:     ld b,15
.t:     ld a,c
        cp 4
        jr c,.p
        ld a,4
.p:     ld d,a
        add a,e
        out (VDATA),a
        ld a,c
        sub d
        ld c,a
        xor a
        out (VDATA),a
        djnz .t
        ret

; ---- everybody on the screen ----
show:   ld iy,sprites
        ld a,(state)
        cp 3
        jr z,.nofrog
        ld a,(fdir)             ; 0 up, 1 left, 2 down, 3 right
        ld c,0
        ld b,0
        or a
        jr z,.pose
        ld b,4
        cp 2
        jr z,.pose
        ld b,2
        jr nc,.pose
        ld c,2                  ; left: the right one mirrored
.pose:  ld a,(hop)              ; stretched in the middle of a hop
        cp 2
        jr c,.sit
        inc b
.sit:   ld a,(carried)          ; with company he goes pink by turns
        or a
        jr z,.g
        ld a,(clock)
        and 16
        jr z,.g
        ld a,b
        add a,P_LADY-P_FROG
        ld b,a
.g:     ld a,b
        add a,P_FROG
        ld b,a
        ld a,(frogx)
        ld e,a
        ld a,(fy)
        ld d,a
        call spr
        jr .guest
.nofrog:
        call nospr
.guest: ld a,(guest)
        or a
        jr z,.nog
        ld c,a
        ld a,(guestbay)
        call bay_x
        ld b,P_BCROC-2
        ld a,c
        dec a
        jr nz,.cr
        ld a,(clock)
        rrca
        rrca
        and 1
        add a,P_FLY
        ld b,a
        jr .gp
.cr:    ld a,b
        add a,c
        ld b,a
.gp:    ld d,8
        ld c,0
        call spr
        jr .lady
.nog:   call nospr
.lady:  ld a,(ladyon)
        or a
        jr z,.nol
        call lady_x
        ld e,a
        ld d,3*16+8
        ld a,(clock)            ; she moves a little
        ld bc,(P_LADY+2)*256
        and 32
        jr z,.lp
        ld c,2
.lp:    push de
        push bc
        call spr
        pop bc
        pop de
        ld a,e                  ; half off the right edge: also on the left
        cp 241
        jr c,.nol2
        add a,32
        ld e,a
        set 7,c
        call spr
        jr .snake
.nol:   call nospr
.nol2:  call nospr
.snake: ld a,(snakeon)
        or a
        jr z,.nos
        ld a,(snakex)
        ld e,a
        ld d,5*16+8
        ld a,(clock)
        rrca
        rrca
        rrca
        and 3
        add a,P_SNAKE
        ld b,a
        ld a,(snakedir)
        xor 2
        ld c,a
        call spr
        jr .pop
.nos:   call nospr
.pop:   ld hl,popup             ; 200
        ld a,(hl)
        or a
        jp z,nospr
        dec (hl)
        ld a,(popx)
        ld e,a
        ld d,24
        ld bc,P_P200*256
        jp spr

; E = the x of bay A.
bay_x:  ld e,a
        add a,a
        add a,e
        add a,a
        add a,a
        add a,a
        add a,a                 ; x 48
        add a,24
        ld e,a
        ret

; ---- the end of a frog ----
die:    ld a,(state)
        cp 2
        jr z,.wet
        ld hl,x_squash
        call play_a
        ld hl,x_crunch
        call play_c
        ld b,P_SQUASH
        ld c,2
        jr .show
.wet:   ld hl,x_splash
        call play_c
        ld hl,x_glug
        call play_a
        ld b,P_SPLASH
        ld c,4
.show:  xor a                   ; the band stops for him
        ld (playing),a
.p:     push bc
        ld a,b
        ld b,40
        dec c
        dec c
        jr z,.t
        ld b,20
.t:     call .hold
        pop bc
        inc b
        dec c
        jr nz,.p
        ld a,P_SKULL
        ld b,45
        call .hold
        ld a,(variation)
        jp song
.hold:  push bc                 ; picture A, B frames
        push af
        call frame
        call world
        call show
        pop af
        push af
        ld (sprites+2),a
        xor a
        ld (sprites+3),a
        ld a,(frogx)              ; not half round the edge
        cp 248
        jr c,.in
        xor a
.in:    cp 241
        jr c,.in2
        ld a,240
.in2:   ld (sprites+1),a
        pop af
        pop bc
        djnz .hold
        ret

; Five frogs home: 1000 points, and the band plays.
won:    ld de,&0100
        call add_score
        ld a,S_WON
        call song
        ld b,200
.w:     push bc
        call frame
        call move_lanes
        call no_sprites
        ld a,(clock)            ; four of them dance on the pavement
        ld iy,sprites
        ld d,a
        xor a
.f:     push af
        push de
        call bay_x
        ld a,d
        pop de
        push de
        rrca
        rrca
        rrca
        rrca
        ld c,a
        ld a,e
        pop de
        pop af
        push af
        push de
        push af
        call bay_x
        pop af
        add a,c
        and 1
        ld bc,P_FROG*256
        ld d,5*16+8
        jr z,.s
        inc b
        ld d,5*16+4
.s:     call spr
        pop de
        pop af
        inc a
        cp 4                    ; four on a line
        jr c,.f
        pop bc
        djnz .w
        jp no_sprites

; ===========================================================================
;  Score and lives
; ===========================================================================
; Add DE tens of points (BCD). One extra frog, at 20,000.
add_score:
        ld hl,score
        ld a,(hl)
        add a,e
        daa
        ld (hl),a
        inc hl
        ld a,(hl)
        adc a,d
        daa
        ld (hl),a
        inc hl
        ld a,(hl)
        adc a,0
        daa
        ld (hl),a
        ld a,(extra)
        or a
        jr nz,show_score
        ld a,(score+1)
        cp &20
        jr c,show_score
        ld a,1
        ld (extra),a
        ld hl,lives
        inc (hl)
        ld hl,x_extra
        call play_a
        call show_lives
show_score:
        ld hl,score
        ld bc,&0005
        jp number
show_best:
        ld hl,best
        ld bc,&0011
        jp number
show_lives:                     ; those that wait
        ld bc,&1700
        call place
        call setw
        ld a,(lives)
        ld c,a
        ld b,8
.l:     ld a,c
        cp 2
        jr c,.none
        dec c
        ld a,1
        jr .p
.none:  xor a
.p:     out (VDATA),a
        xor a
        nop
        nop
        out (VDATA),a
        djnz .l
        ret

titletext:
        db 5,7,"BY MANCHESTER MAGIC",0
        db 7,3,"ONE LANE FURTHER     10",0
        db 8,3,"A FROG HOME          50",0
        db 9,3,"A FLY, OR A LADY    200",0
        db 21,13,"BEST",0
        db 22,3,"(C) 1985 MANCHESTER MAGIC",0
        db 255
t_press:   db "PRESS FIRE TO START",0
t_nopress: db "                   ",0
t_top:     db "SCORE        BEST       LEVEL",0
t_time:    db "TIME",0
t_over:    db "GAME  OVER",0

        include "gfx.inc"

; ===========================================================================
;  Variables (not on the tape)
; ===========================================================================
V       equ &F400
oldsp   equ V
oldi    equ V+2
best    equ V+8                 ; 3 bytes, tens of points in BCD
nextscr equ V+11
nextcol equ V+12
lineptr equ V+13
clock   equ V+15                ; 2
newframe equ V+17
seed    equ V+18                ; 2
rev     equ V+20
ctrl    equ V+21
fired   equ V+22
press   equ V+23
thelane equ V+24
divetime equ V+25
under   equ V+26
demohop equ V+27
lines   equ V+32                ; 13 x 3: for the interrupt
; the tune
playing equ V+80
tempo   equ V+81
tick    equ V+82
step    equ V+83
songpos equ V+84
songtop equ V+86
pattern equ V+88
leadper equ V+90
leadage equ V+92
chord   equ V+93
chordage equ V+95
bassper equ V+96
bassage equ V+98
drum    equ V+99
drumage equ V+100
mixer   equ V+101
noise   equ V+102
out_a   equ V+104               ; 3 x [period][period][volume]
fx      equ V+116               ; 3 x where the effect is
; the game
score   equ V+128               ; 3 bytes
lives   equ V+131
level   equ V+132
extra   equ V+133
score_end equ V+134
variation equ V+135
homes   equ V+136
bays    equ V+137               ; 5
guest   equ V+142               ; 0, 1 a fly, 2 half a crocodile, 3 all of it
guestT  equ V+143
guestbay equ V+144
ladyon  equ V+145
ladyx   equ V+146
carried equ V+147
snakeon equ V+148
snakex  equ V+149
snakedir equ V+150
popup   equ V+151
popx    equ V+152
frogx   equ V+153               ; the frog
fy      equ V+154
lane    equ V+155
far     equ V+156
fdir    equ V+157
hop     equ V+158
state   equ V+159
time    equ V+160
timeT   equ V+161
lastbay equ V+162
NSPR    equ 6
sprites equ V+168               ; frog, guest, lady (2), snake, 200
lanes   equ V+&100              ; 8 x 5
cells   equ V+&180              ; 11 x 16
