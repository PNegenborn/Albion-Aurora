; ===========================================================================
;  ALBYMAN                                            by Jude Ansell
;  (C) 1985 Albion Micro Ltd, Manchester
;
;  All machine code; BASIC only loads it (loader.bas). The sound
;  player is Neil's, from Space Attack!.
;
;  The maze is 26 x 24 tiles. In RAM there is a byte for every tile: 0 wall,
;  1 way, 2 dot, 3 power dot, 32 bytes to a row, so that row and column give
;  the address with a few shifts. Everybody has a place in pixels, the middle
;  of the body. A corridor runs through the middle of its tiles: (x and 7) = 4.
;
;  Directions: 0 up, 1 left, 2 down, 3 right. XOR 2 turns round, and 0-3 is
;  also the order in which a boggart prefers them when two are just as good.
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
R_LINE  equ 8

DOORX   equ 104                 ; before the door of the house
DOORY   equ 60
INY     equ 84                  ; and in it
TUNNEL  equ 10                  ; the row of the tunnel
WIDE    equ 26*8

; A boggart: 16 bytes, IX points to it
GX      equ 0
GY      equ 1
GDIR    equ 2
GSTATE  equ 3                   ; 0 at home, 1 going out, 2 in the maze,
                                ; 3 only eyes, 4 going in
GSCARED equ 4
GACC    equ 5                   ; parts of a pixel
GTURN   equ 6                   ; 1: turn round at the next tile
GNO     equ 7
GTX     equ 8                   ; the tile it wants to go to
GTY     equ 9

        org &8000

start:  di
        ld (oldsp),sp
        ld a,i
        ld (oldi),a
        call silence
        call video_init
        ld a,&FD                ; the interrupt vector: IM 2 reads &FDFF
        ld i,a
        ld hl,interrupt
        ld (&FDFF),hl
        im 2
        xor a
        ld (night),a
        ld (flash),a
        ei
        ld hl,&0100             ; nobody starts with a best score of nothing
        ld (best),hl
        xor a
        ld (best+2),a
main:   call title
        jr c,quit
        call play
        jr main

; ---- back to BASIC ----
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
.key:   ld a,1                  ; wait until ESC is up
        out (KBD),a
        in a,(KBD)
        bit 5,a
        jr z,.key
        ei
        ret

; ===========================================================================
;  Interrupt: the frame clock
; ===========================================================================
interrupt:
        push af
        push hl
        in a,(VCTRL)
        ld hl,clock
        inc (hl)
        jr nz,.low
        inc hl
        inc (hl)
.low:   ld a,1
        ld (newframe),a
        pop hl
        pop af
        ei
        reti

; The walls: register 14 inside, 15 for the edges and the coloured letters.
; FLASH, if it is not 0, takes the place of the edge.
walls:  ld a,30
        out (VREG),a
        ld a,(night)
        out (VVAL),a
        ld a,31
        out (VREG),a
        ld a,(flash)
        or a
        jr nz,.f
        ld a,(edge)
.f:     out (VVAL),a
        ret

; Every level has a colour of its own, five by turns.
wall_colour:
        ld a,(level)
.m:     sub 5
        jr nc,.m
        add a,5
        add a,a
        ld e,a
        ld d,0
        ld hl,colours
        add hl,de
        ld a,(hl)
        ld (night),a
        inc hl
        ld a,(hl)
        ld (edge),a
        ret
colours: db &10,&39, &01,&17, &05,&1F, &11,&37, &04,&1D ; levels 5, 1, 2, 3, 4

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
        ld bc,4*32
        call copy
        ld c,&11                ; the font in white, and in register 15
        call font
        ld c,&FF
        call font
        ld hl,T_SPR*32
        call setw0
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
        ld c,&25                ; tiles, picture, frame interrupt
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
        db 16,0, 17,&3F, 18,&3C, 19,&34, 20,&30, 21,&3B, 22,&0F, 23,&38
        db 24,&03, 25,&13, 26,&3E, 27,&0C, 28,&20, 29,0, 30,0, 31,&1D
        db 255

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

; Print the text at DE, up to a 0: row B, column C, in white or in the
; colour of the walls.
print:  ld hl,T_WHITE-33
        jr printhl
printa: ld hl,T_AURORA-33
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

; Put picture A (4 tiles) in the map: row B, column C.
icon:   ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        ld de,T_SPR
        add hl,de
        ex de,hl                ; DE = the tile
        call .two
        inc b
.two:   call place
        call setw
        call .one
.one:   ld a,e
        out (VDATA),a
        ld a,d
        inc de
        nop
        out (VDATA),a
        ret
no_icon:                        ; ... and take it away
        call .two
        inc b
.two:   call place
        call setw
        ld a,4
.z:     push af
        xor a
        out (VDATA),a
        pop af
        dec a
        jr nz,.z
        ret

; ===========================================================================
;  Once a frame
; ===========================================================================
; Wait for the frame; then sprites, sound and colours.
frame:  ld hl,newframe
.w:     ld a,(hl)
        or a
        jr z,.w
        ld (hl),0
        call put_sprites
        call sound
        jp walls

; The sprites: Albyman always first, so he is always seen. The others take
; turns: with more than four on a line it is not always the same one that is
; missing. A sprite is [y][x][picture][flags], y = 0: not there.
put_sprites:
        ld hl,SPRTAB
        call setw
        ld ix,sprites
        call .one
        ld a,(turn)
        inc a
        cp NSPR-1
        jr c,.t
        xor a
.t:     ld (turn),a
        ld c,a                  ; C = the first of the others, from 0
        ld b,NSPR-1
.s:     push bc
        ld a,c
        inc a
        add a,a
        add a,a
        ld e,a
        ld d,0
        ld ix,sprites
        add ix,de
        call .one
        pop bc
        inc c
        ld a,c
        cp NSPR-1
        jr c,.n
        ld c,0
.n:     djnz .s
        ld a,&D0
        out (VDATA),a
        ret
.one:   ld a,(ix+0)
        or a
        ret z
        dec a
        out (VDATA),a
        ld a,(ix+1)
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
        ret

no_sprites:
        ld hl,sprites
        ld b,NSPR*4
.z:     ld (hl),0
        inc hl
        djnz .z
        ret

; Sprite IY: the middle at x = E, y = D, picture B, flags C. IY goes on.
; Left of the edge of the screen it needs the "32 pixels early" flag.
spr:    ld a,d
        sub 8
        ld (iy+0),a
        ld a,e
        sub 8
        jr nc,.in
        add a,32
        set 7,c
.in:    ld (iy+1),a
        ld (iy+2),b
        ld (iy+3),c
skip:   ld de,4
        add iy,de
        ret
nospr:  ld (iy+0),0
        jr skip

; The controls. WANT = the direction you want; it stays when you let go, so
; you can choose a corner before you are there. FIRED = 1: fire just went
; down. A key that has just gone down wins from one that was down already.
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
.nof:   ld a,(ctrl)
        cpl
        and b
        and 1
        ld (fired),a
        ld a,b
        ld (ctrl),a
        rrca
        or c
        and 15
        ld b,a                  ; B = the directions
        ld a,(oldirs)
        cpl
        and b
        ld c,a                  ; C = the new ones
        ld a,b
        ld (oldirs),a
        ld a,c
        or a
        jr nz,.pick
        ld a,(want)             ; is the old choice still down?
        ld hl,dirbits
        ld e,a
        ld d,0
        add hl,de
        ld a,(hl)
        and b
        ret nz
        ld a,b
        or a
        ret z
.pick:  ld c,0
        rrca
        jr c,.got
        ld c,2
        rrca
        jr c,.got
        dec c
        rrca
        jr c,.got
        ld c,3
.got:   ld a,c
        ld (want),a
        ret
dirbits: db 1,4,2,8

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

; ===========================================================================
;  Sound: three effects at once, one on each channel of the AY
; ===========================================================================
; An effect: per frame [period][period, bit 7 = noise][volume].
; play_a, play_b, play_c: start the effect at HL.
play_a: ld (chan),hl
        ret
play_b: ld (chan+2),hl
        ret
play_c: ld (chan+4),hl
        ret

silence:
        ld hl,x_none
        ld (chan),hl
        ld (chan+2),hl
        ld (chan+4),hl
        xor a
        ld (music),a
sound:  ld a,(music)
        or a
        call nz,tune
        ld a,&38                ; mixer: tones on, noise off
        ld (mixer),a
        ld ix,chan
        ld c,0                  ; C = the channel
.ch:    ld l,(ix+0)
        ld h,(ix+1)
        ld a,h
        or l
        jr z,.off
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        ld a,(hl)
        inc hl
        cp 254
        jr c,.tone
        jr nz,.end
        ld l,(ix+6)             ; 254: again from the start
        ld h,(ix+7)
        ld (ix+0),l
        ld (ix+1),h
        jr .ch
.end:   ld (ix+0),0
        ld (ix+1),0
.off:   xor a
        ld b,a
        jr .vol
.tone:  ld (ix+0),l
        ld (ix+1),h
        ld b,a                  ; the volume
        bit 7,d
        jr nz,.noise
        ld a,c                  ; the period: registers 0-5
        add a,a
        out (AYREG),a
        push af
        ld a,e
        out (AYVAL),a
        pop af
        inc a
        out (AYREG),a
        ld a,d
        out (AYVAL),a
        jr .vol
.noise: ld a,6
        out (AYREG),a
        ld a,e
        out (AYVAL),a
        ld a,c                  ; tone off, noise on: 0->&31... per channel
        ld hl,noisebits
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
noisebits: db &09,&12,&24       ; tone bit on (= off), noise bit off (= on)
x_none: db 0,0,255

; An effect that repeats needs to know where it starts.
loop_a: ld (chan+6),hl
        jp play_a

; Start a tune: HL = its three voices, one after the other, C = the number of
; steps, A = 1 to go on for ever, 2 for once.
start_tune:
        ld (music),a
        ld a,c
        ld (mlen),a
        ld (mvoices),hl
        xor a
        ld (mstep),a
        ld hl,voice+2           ; all quiet
        ld (hl),a
        ld (voice+8),a
        ld (voice+14),a
        inc a
        ld (mtick),a
        ld a,255
        ld (sirenno),a
        ret

; The tune: a step every 6 frames, three voices. Every voice gets a
; little effect of its own in RAM: one frame, repeated, with the volume
; going down.
tune:   ld hl,mtick
        dec (hl)
        jr nz,.fade
        ld (hl),6
        ld a,(mstep)
        ld hl,mlen
        cp (hl)
        jr c,.step
        ld a,(music)            ; the end: again, or silence
        dec a
        jp nz,silence
.step:  ld e,a
        inc a
        ld (mstep),a
        ld d,0
        ld hl,(mvoices)
        ld ix,voice
        ld bc,&0D00             ; the loudness to start with
        call .play
        ld b,8
        call .play
        ld b,12
        call .play
        jr .set
.fade:  ld a,(hl)               ; quieter, by turns
        ld ix,voice
        cp 4
        jr z,.quiet
        cp 1
        jr nz,.set
.quiet: ld b,3
        ld de,6
.q:     ld a,(ix+2)
        cp 4
        jr c,.nq
        dec (ix+2)
.nq:    add ix,de
        djnz .q
.set:   ld hl,voice
        ld (chan),hl
        ld hl,voice+6
        ld (chan+2),hl
        ld hl,voice+12
        ld (chan+4),hl
        ret
; One voice: DE = the step. HL goes on to the next one.
.play:  push hl
        call .voice
        pop hl
        ld a,(mlen)
        add a,l
        ld l,a
        ret nc
        inc h
        ret
.voice: add hl,de
        ld a,(hl)
        or a
        jr z,.next              ; hold
        dec a
        jr z,.rest
        dec a
        push de
        ld l,a
        ld h,0
        add hl,hl
        ld de,m_notes
        add hl,de
        pop de
        ld a,(hl)
        ld (ix+0),a
        inc hl
        ld a,(hl)
        ld (ix+1),a
        ld (ix+2),b
        jr .next
.rest:  ld (ix+2),0
.next:  ld (ix+5),255
        ld bc,6
        add ix,bc
        ret

; ===========================================================================
;  The title page. Carry set: ESC, back to BASIC.
; ===========================================================================
title:  call silence
        call no_sprites
        call frame
        call wipe
        ld a,&1F
        ld (edge),a
        xor a
        ld (flash),a
        ld hl,T_MAZE*32         ; the logo takes the place of the maze
        call setw
        ld hl,g_logo
        ld bc,N_LOGO*32
        call copy
        ld hl,g_word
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
        add a,T_MAZE
        out (VDATA),a
        ld a,0
        nop
        out (VDATA),a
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
        jr z,.dots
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
.dots:  ld bc,&110A             ; what a dot looks like
        call place
        call setw
        ld a,1
        out (VDATA),a
        ld bc,&120A
        call place
        call setw
        ld a,2
        out (VDATA),a
        ld bc,&1612
        ld hl,best
        call number
        ld hl,m_t0
        ld c,M_T
        ld a,1
        call start_tune
        ld a,255
        ld (ctrl),a             ; a key still down does not count
.up:    call frame
        call escape
        jr z,.up
.loop:  call frame
        call .cast
        ld a,(clock)
        and 63
        ld de,t_press
        jr z,.put
        cp 44
        ld de,t_nopress
        jr nz,.key
.put:   ld bc,&1406
        call printa
.key:   call controls
        call escape
        jr z,.esc
        ld a,(fired)
        or a
        jr z,.loop
        call silence
        or a
        ret
.esc:   call silence
        scf
        ret
; The four boggarts beside their names, and the chase under them.
.cast:  ld iy,sprites
        ld a,(clock)            ; Albyman: from left to right, and back
        ld e,a
        ld a,(clockh)
        and 1
        jr nz,.back
        ld b,P_HERO             ; away from Bertie
        call .hero
        ld a,e
        sub 40
        ld e,a
        ld b,P_BOG
        jr .chase
.back:  ld a,e                  ; and after him
        cpl
        ld e,a
        call .heroback
        ld a,e
        sub 40
        ld e,a
        ld b,P_SCARED
.chase: ld a,(clock)
        rrca
        rrca
        rrca
        and 1
        add a,b
        ld b,a
        ld c,0
        ld d,15*8+4
        ld a,e
        cp 216                  ; not where 8 bits go round
        jr c,.seen
        call nospr
        jr .four
.seen:  call spr
.four:
        ld hl,castrow
        ld bc,&0400+P_BOG
.c:     push bc
        ld a,(clock)
        rrca
        rrca
        rrca
        and 1
        add a,c
        ld b,a
        ld c,0
        ld d,(hl)
        inc hl
        ld e,44
        push hl
        call spr
        pop hl
        pop bc
        ld a,c
        add a,6
        ld c,a
        djnz .c
        ret
.hero:  ld a,(clock)
        rrca
        and 3
        cp 3
        jr nz,.h
        ld a,1
.h:     add a,b
        ld b,a
        ld c,0
        ld d,15*8+4
        push de
        call spr
        pop de
        ret
.heroback:
        ld b,P_HERO
        call .hero
        set 1,(iy-1)            ; mirrored
        ld a,(sprites+1)
        ret
castrow: db 7*8+4,9*8+4,11*8+4,13*8+4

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
        ld (first),a
.level: call new_level
.life:  call new_life
.loop:  call frame
        call controls
        call escape
        jp z,.over
        call pause
        ld a,(freeze)           ; everything stands still for a moment
        or a
        jr z,.go
        dec a
        ld (freeze),a
        jr nz,.shown
        ld a,255
        ld (popup),a
        jr .shown
.go:    call modes
        call hero
        call touch
        call house
        call boggarts
        call touch
        call fruit
.shown: call blink
        call siren
        call show
        ld a,(dead)
        or a
        jr nz,.dead
        ld a,(dots)
        or a
        jr nz,.loop
        call won
        ld hl,level
        ld a,(hl)
        cp 99
        jr nc,.level
        inc (hl)
        cp 2                    ; tea after levels 2, 5 and 9, 13, 17 ...
        jr z,.tea
        cp 5
        jr z,.tea
        cp 9
        jr c,.level
        and 3
        dec a
        jr nz,.level
.tea:   call teabreak
        jr .level
.dead:  call die
        ld hl,lives
        dec (hl)
        jr nz,.life
.over:  call silence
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
        ld bc,&0D08
        call printa
        ld b,170
.wait:  push bc
        call frame
        pop bc
        djnz .wait
        ret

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
        call silence
        call no_sprites
        call frame
        call wipe
        ld hl,T_MAZE*32
        call setw
        ld hl,g_maze
        ld bc,N_MAZE*32
        call copy
        ld a,(level)            ; the prize of this level: 8 tiles
        dec a
        cp 8
        jr c,.p
        ld a,7
.p:     ld (prizeno),a
        ld h,a
        ld l,0                  ; x 256
        ld de,g_prizes
        add hl,de
        push hl
        ld hl,(T_SPR+P_PRIZE*4)*32
        call setw
        pop hl
        ld bc,256
        call copy
        call fill_maze
        ld a,DOTS
        ld (dots),a
        xor a
        ld (eaten),a
        ld (flash),a
        ld (fruitT),a
        ld (fruitS),a
        call wall_colour
        call draw_maze
        ld de,t_score
        ld bc,&001A
        call printa
        call show_score
        ld de,t_best
        ld bc,&031A
        call printa
        call show_best
        ld de,t_level
        ld bc,&061A
        call printa
        ld bc,&071C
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
        ld a,P_PRIZE
        ld bc,&141B
        call icon
        call set_speeds
        ret

; The ways, from the left half: MAZE = 32 bytes a row.
fill_maze:
        ld hl,maze
        ld de,maze+1
        ld bc,767
        ld (hl),0
        ldir
        ld de,g_ways
        ld hl,maze
        ld c,24
.r:     push hl
        push hl
        ld a,l
        add a,25
        ld l,a
        ex (sp),hl              ; HL goes right, the one on the stack left
        ld b,13
.c:     ld a,(de)
        inc de
        ld (hl),a
        inc hl
        ex (sp),hl
        ld (hl),a
        dec hl
        ex (sp),hl
        djnz .c
        pop hl
        pop hl
        ld a,l
        add a,32
        ld l,a
        jr nc,.nc
        inc h
.nc:    dec c
        jr nz,.r
        ld a,1                  ; the tunnel goes on outside
        ld (maze+TUNNEL*32+26),a
        ld (maze+TUNNEL*32+31),a
        ret

; Draw it all: walls, dots, and the tiles that hide who comes out of the
; tunnel on the right.
draw_maze:
        ld b,0
.r:     push bc
        ld c,0
        call place
        call setw
        pop bc
        push bc
        ld a,b                  ; DE = the walls, x 13
        ld l,a
        ld h,0
        ld d,h
        ld e,l
        add hl,hl
        add hl,de
        add hl,hl
        add hl,hl
        add hl,de
        ld de,g_walls
        add hl,de
        ex de,hl
        ld a,b                  ; HL = the ways
        rrca
        rrca
        rrca
        ld l,a
        and 31
        add a,maze/256
        ld h,a
        ld a,l
        and &E0
        ld l,a
        ld b,13
.left:  ld a,(de)
        inc de
        ld c,0
        call .tile
        djnz .left
        ld b,13                 ; and back again, mirrored
.right: dec de
        ld a,(de)
        ld c,2
        call .tile
        djnz .right
        pop bc
        inc b
        ld a,b
        cp 24
        jr c,.r
        ld b,TUNNEL-1
.mask:  push bc
        ld c,26
        call place
        call setw
        ld a,2
.m:     push af
        ld a,3
        out (VDATA),a
        ld a,8                  ; before the sprites
        nop
        out (VDATA),a
        pop af
        dec a
        jr nz,.m
        pop bc
        inc b
        ld a,b
        cp TUNNEL+2
        jr c,.mask
        ret
.tile:  or a
        jr z,.way
        add a,T_MAZE-1
        out (VDATA),a
        ld a,c
        inc hl
        out (VDATA),a
        ret
.way:   ld a,(hl)
        inc hl
        dec a
        jp p,.dot
        xor a
.dot:   out (VDATA),a           ; tile 0, 1 or 2
        xor a
        nop
        out (VDATA),a
        ret

; ---- everybody in his place ----
new_life:
        ld hl,boginit
        ld de,bog
        ld bc,4*16
        ldir
        ld a,DOORX
        ld (hx),a
        ld a,19*8+4
        ld (hy),a
        ld a,1
        ld (hdir),a
        ld (want),a
        ld (moving),a
        xor a
        ld (hacc),a
        ld (hwait),a
        ld (dead),a
        ld (freeze),a
        ld (idle),a
        ld (housedots),a
        ld (frightT),a
        ld (frightT+1),a
        ld (chain),a
        ld (modeno),a
        ld (fruitT),a
        ld (fruitS),a
        dec a
        ld (popup),a
        call load_mode
        call show_lives
        call show
        ld de,t_ready
        ld bc,&0D0A
        call printa
        ld b,90
        ld a,(first)
        or a
        jr z,.wait
        xor a
        ld (first),a
        ld hl,m_j0
        ld c,M_J
        ld a,2
        call start_tune
        ld b,200
.wait:  push bc
        call frame
        call controls
        call blink
        pop bc
        djnz .wait
        ld de,t_noready
        ld bc,&0D0A
        jp printa
boginit:                        ; x, y, direction, state, 0, 0, 0, number
        db DOORX,DOORY,1,2,0,0,0,0, 0,0,0,0,0,0,0,0
        db DOORX,INY,2,0,0,0,0,1, 0,0,0,0,0,0,0,0
        db DOORX-16,INY,0,0,0,0,0,2, 0,0,0,0,0,0,0,0
        db DOORX+16,INY,0,0,0,0,0,3, 0,0,0,0,0,0,0,0

; Speeds in 1/64 pixel a frame, and how long the power lasts. A row is
; [Albyman][with power][boggart][scared][in the tunnel].
set_speeds:
        ld a,(level)
        ld hl,speeds
        dec a
        jr z,.s
        ld hl,speeds+5
        cp 4
        jr c,.s
        ld hl,speeds+10
        cp 20
        jr c,.s
        ld hl,speeds+15
.s:     ld de,speed
        ld bc,5
        ldir
        ld a,(level)
        dec a
        cp 18
        jr c,.f
        ld a,18
.f:     ld e,a
        ld d,0
        ld hl,powers
        add hl,de
        ld l,(hl)               ; half seconds x 25 frames
        ld h,0
        ld d,h
        ld e,l
        add hl,hl
        add hl,hl
        add hl,hl
        ld b,h
        ld c,l
        add hl,hl
        add hl,bc
        add hl,de
        ld (power),hl
        ld a,(level)            ; when the last two may leave
        ld hl,24*256+48
        dec a
        jr z,.h
        ld hl,36
        dec a
        jr z,.h
        ld hl,0
.h:     ld (limits),hl          ; [the last one][the one before]
        ld a,(level)            ; and the table of moods
        ld hl,moods
        dec a
        jr z,.m
        ld hl,moods+16
        cp 4
        jr c,.m
        ld hl,moods+32
.m:     ld (moodtab),hl
        ret
speeds: db 78,87,73,48,39, 87,92,82,53,44, 97,97,92,58,48, 87,87,92,58,48
powers: db 12,10,8,6,4,10,4,4,2,10,4,2,2,6,2,2,0,2,0
; Scatter and chase by turns, in frames. The last one never ends.
moods:  dw 350,1000,350,1000,250,1000,250,&FFFF
        dw 350,1000,350,1000,250,51650,1,&FFFF
        dw 250,1000,250,1000,250,51850,1,&FFFF

; ---- the mood of the boggarts ----
load_mode:
        ld a,(modeno)
        add a,a
        ld e,a
        ld d,0
        ld hl,(moodtab)
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ld (modeT),de
        ret
modes:  ld hl,(frightT)         ; scared: that comes first
        ld a,h
        or l
        jr z,.mood
        dec hl
        ld (frightT),hl
        ld a,h
        or l
        ret nz
        ld (chain),a
        ld b,4
        ld de,16
        ld hl,bog+GSCARED
.calm:  ld (hl),0
        add hl,de
        djnz .calm
        ret
.mood:  ld hl,(modeT)
        ld a,h
        and l
        inc a
        ret z                   ; &FFFF: for ever
        dec hl
        ld (modeT),hl
        ld a,h
        or l
        ret nz
        ld hl,modeno
        inc (hl)
        call load_mode
turn_all:                       ; those in the maze turn round
        ld b,4
        ld de,16
        ld ix,bog
.t:     ld a,(ix+GSTATE)
        cp 2
        jr nz,.n
        ld (ix+GTURN),1
.n:     add ix,de
        djnz .t
        ret

; ===========================================================================
;  Ways
; ===========================================================================
; What is in the tile next to x = E, y = D in direction A? HL = its place in
; MAZE, A = what is there, Z = a wall. Keeps BC and DE.
ahead:  push bc
        ld c,a
        ld b,0
        ld hl,dirx
        add hl,bc
        ld a,e
        rrca
        rrca
        rrca
        and 31
        add a,(hl)
        and 31
        push af                 ; the column
        ld hl,diry
        add hl,bc
        ld a,d
        rrca
        rrca
        rrca
        and 31
        add a,(hl)
        rrca                    ; the row x 32
        rrca
        rrca
        ld l,a
        and 31
        add a,maze/256
        ld h,a
        ld a,l
        and &E0
        ld l,a
        pop af
        or l
        ld l,a
        ld a,(hl)
        or a
        pop bc
        ret
dirx:   db 0,-1,0,1
diry:   db -1,0,1,0

; One pixel in direction A: E and D change. Through the tunnel x goes round.
onepixel:
        or a
        jr z,.up
        dec a
        jr z,.left
        dec a
        jr z,.down
        inc e
        ld a,e
        cp WIDE
        ret c
        ld e,0
        ret
.up:    dec d
        ret
.down:  inc d
        ret
.left:  dec e
        ld a,e
        cp 255
        ret nz
        ld e,WIDE-1
        ret

; ===========================================================================
;  Albyman
; ===========================================================================
hero:   ld hl,hwait             ; eating takes a moment
        ld a,(hl)
        or a
        jr z,.go
        dec (hl)
        ret
.go:    ld hl,speed
        ld a,(frightT)
        ld b,a
        ld a,(frightT+1)
        or b
        jr z,.s
        inc hl
.s:     ld a,(hacc)
        add a,(hl)
        ld c,a
        and 63
        ld (hacc),a
        ld a,c
        rlca
        rlca
        and 3                   ; whole pixels
        ret z
        ld b,a
.step:  push bc
        call .one
        pop bc
        ld a,(hwait)            ; he has just eaten
        or a
        ret nz
        djnz .step
        ret
.one:   ld de,(hx)              ; E = x, D = y
        ld a,(want)
        ld c,a
        call ahead
        jr z,.on
        ld a,c
        ld (hdir),a
.on:    ld a,(hdir)
        ld c,a
        call ahead
        jr nz,.free
        ld a,d                  ; a wall: up to the middle of this tile
        bit 0,c
        jr z,.v
        ld a,e
.v:     and 7
        cp 4
        jr nz,.free
        xor a
        ld (moving),a
        jr .centre
.free:  ld a,c
        call onepixel
        ld a,1
        ld (moving),a
.centre:
        bit 0,c                 ; a corner may be cut: the other way he goes
        jr z,.cx                ; to the middle of the corridor meanwhile
        ld a,d
        and 7
        cp 4
        jr z,.there
        jr c,.dn
        dec d
        jr .there
.dn:    inc d
        jr .there
.cx:    ld a,e
        and 7
        cp 4
        jr z,.there
        jr c,.rt
        dec e
        jr .there
.rt:    inc e
.there: ld (hx),de
        ; what is there to eat?
        ld a,d                  ; (y / 8) x 32
        rrca
        rrca
        rrca
        and 31
        rrca
        rrca
        rrca
        ld l,a
        and 3
        add a,maze/256
        ld h,a
        ld a,l
        and &E0
        ld l,a
        ld a,e
        rrca
        rrca
        rrca
        and 31
        or l
        ld l,a
        ld a,(hl)
        cp 2
        ret c
        ld (hl),1
        push af
        ld a,h                  ; its place in the map: x 2
        sub maze/256
        ld h,a
        add hl,hl
        ld de,MAP
        add hl,de
        call setw
        xor a
        out (VDATA),a
        ld (idle),a
        ld hl,housedots
        inc (hl)
        ld hl,eaten
        inc (hl)
        ld hl,dots
        dec (hl)
        ld hl,wakaka            ; two sounds by turns
        ld a,(hl)
        xor 1
        ld (hl),a
        ld hl,x_wa
        jr z,.wa
        ld hl,x_ka
.wa:    pop af
        cp 3
        jr z,.power
        call play_b
        ld a,1
        ld (hwait),a
        ld de,1
        call add_score
        ld a,(eaten)            ; time for a prize?
        cp 54
        jr z,.prize
        cp 130
        ret nz
.prize: ld hl,480
        ld (fruitT),hl
        xor a
        ld (fruitS),a
        ret
.power: ld hl,x_power
        call play_b
        ld a,3
        ld (hwait),a
        ld de,5
        call add_score
        call turn_all
        ld hl,(power)
        ld (frightT),hl
        xor a
        ld (chain),a
        ld a,h
        or l
        ret z
        ld b,4
        ld ix,bog
        ld de,16
.sc:    ld a,(ix+GSTATE)
        cp 3
        jr nc,.nsc
        ld (ix+GSCARED),1
.nsc:   add ix,de
        djnz .sc
        ret

; ===========================================================================
;  The boggarts
; ===========================================================================
; Who may leave the house? In turn, by the number of dots eaten; or when
; nothing has been eaten for four seconds.
house:  ld hl,idle
        ld a,(hl)
        cp 255
        jr z,.i
        inc (hl)
.i:     ld ix,bog+16
        ld b,3
        ld de,16
.f:     ld a,(ix+GSTATE)
        or a
        jr z,.first
        add ix,de
        djnz .f
        ret
.first: ld a,(ix+GNO)
        dec a
        jr z,.go                ; Mabel does not wait
        ld hl,limits+1
        dec a
        jr z,.l
        dec hl
.l:     ld a,(housedots)
        cp (hl)
        jr nc,.go
        ld a,(idle)
        cp 200
        ret c
        xor a
        ld (idle),a
.go:    ld (ix+GSTATE),1
        ret

boggarts:
        ld ix,bog
        ld b,4
.b:     push bc
        call .one
        ld de,16
        add ix,de
        pop bc
        djnz .b
        ret
.one:   call bogspeed
        ld c,a
        ld a,(ix+GACC)
        add a,c
        ld c,a
        and 63
        ld (ix+GACC),a
        ld a,c
        rlca
        rlca
        and 3
        ret z
        ld b,a
.step:  push bc
        ld e,(ix+GX)
        ld d,(ix+GY)
        ld a,(ix+GSTATE)
        or a
        jr z,.home
        dec a
        jr z,.out
        dec a
        jr z,.walk
        dec a
        jr z,.eyes
        ld a,d                  ; 4: down into the house
        cp INY
        jr nc,.in
        inc d
        ld (ix+GDIR),2
        jr .done
.in:    ld (ix+GSTATE),1        ; well again, and out
        ld (ix+GSCARED),0
        jr .done
.home:  ld a,(ix+GDIR)          ; up and down
        or a
        jr z,.up
        inc d
        ld a,d
        cp INY+4
        jr c,.done
        ld (ix+GDIR),0
        jr .done
.up:    dec d
        ld a,d
        cp INY-3
        jr nc,.done
        ld (ix+GDIR),2
        jr .done
.out:   ld a,e
        cp DOORX
        jr z,.climb
        jr c,.right
        dec e
        ld (ix+GDIR),1
        jr .done
.right: inc e
        ld (ix+GDIR),3
        jr .done
.climb: ld (ix+GDIR),0
        dec d
        ld a,d
        cp DOORY
        jr nz,.done
        ld (ix+GSTATE),2
        ld (ix+GDIR),1
        ld (ix+GTURN),0
        jr .done
.eyes:  ld a,e                  ; before the door?
        cp DOORX
        jr nz,.walk
        ld a,d
        cp DOORY
        jr nz,.walk
        ld (ix+GSTATE),4
        jr .done
.walk:  ld a,e                  ; in the middle of a tile: which way now?
        and 7
        cp 4
        jr nz,.move
        ld a,d
        and 7
        cp 4
        jr nz,.move
        call choose
.move:  ld a,(ix+GDIR)
        call onepixel
.done:  ld (ix+GX),e
        ld (ix+GY),d
        pop bc
        dec b
        jp nz,.step
        ret

; A = the speed of boggart IX.
bogspeed:
        ld a,(ix+GSTATE)
        cp 3
        jr c,.no
        ld a,128                ; eyes: two pixels a frame
        ret
.no:    cp 2
        jr z,.maze
        ld a,32
        ret
.maze:  ld a,(ix+GY)            ; slow in the tunnel
        cp TUNNEL*8+4
        jr nz,.nt
        ld a,(ix+GX)
        sub 5*8
        cp 16*8
        jr c,.nt
        ld a,(speed+4)
        ret
.nt:    ld a,(ix+GSCARED)
        or a
        ld a,(speed+3)
        ret nz
        ld a,(speed+2)
        ld c,a
        ld a,(ix+GNO)           ; Bertie gets faster towards the end
        or a
        ld a,c
        ret nz
        ld a,(dots)
        cp 24
        ld a,c
        ret nc
        add a,5
        ld c,a
        ld a,(dots)
        cp 12
        ld a,c
        ret nc
        add a,5
        ret

; Boggart IX is in the middle of tile E, D (in pixels): choose a direction.
; Keeps DE.
choose: ld a,(ix+GTURN)
        or a
        jr z,.think
        ld (ix+GTURN),0
        ld a,(ix+GDIR)
        xor 2
        call ahead
        ld a,(ix+GDIR)
        jr z,.think
        xor 2
        ld (ix+GDIR),a
        ret
.think: ld a,(ix+GSCARED)
        or a
        jr z,.aim
        call random             ; scared: anywhere, but not back
        and 3
        ld b,4
.try:   ld c,a
        ld a,(ix+GDIR)
        xor 2
        cp c
        jr z,.next
        ld a,c
        call ahead
        jr nz,.this
.next:  ld a,c
        inc a
        and 3
        djnz .try
        ret
.this:  ld (ix+GDIR),c
        ret
.aim:   push de
        call target
        pop de
        ld hl,&FFFF
        ld (least),hl
        ld a,(ix+GDIR)
        ld (chosen),a
        xor 2
        ld (back),a
        ld c,0                  ; try 0, 1, 2, 3
.d:     ld a,(back)
        cp c
        jr z,.no
        ld a,c
        call ahead
        jr z,.no
        push bc
        push de
        ld b,0                  ; how far is it from there? (squared)
        ld hl,dirx
        add hl,bc
        ld a,e
        rrca
        rrca
        rrca
        and 31
        add a,(hl)
        sub (ix+GTX)
        push af
        ld hl,diry
        add hl,bc
        ld a,d
        rrca
        rrca
        rrca
        and 31
        add a,(hl)
        sub (ix+GTY)
        call square
        pop af
        push de
        call square
        pop hl
        add hl,de
        ex de,hl
        ld hl,(least)
        or a
        sbc hl,de
        jr c,.far
        jr z,.far
        ld (least),de
        ld a,c
        ld (chosen),a
.far:   pop de
        pop bc
.no:    inc c
        ld a,c
        cp 4
        jr c,.d
        ld a,(chosen)
        ld (ix+GDIR),a
        ret

; DE = A squared (A from -63 to 63). Keeps BC.
square: or a
        jp p,.p
        neg
.p:     add a,a
        ld e,a
        ld d,0
        ld hl,squares
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ret

; Where does boggart IX want to go?
;   Bertie: to you.                       Mabel: four tiles before you.
;   Norris: twice as far from Bertie as the place two tiles before you.
;   Clive: to you, until he is near; then he goes home.
target: ld a,(ix+GSTATE)
        cp 3
        jr nz,.t
        ld de,&070D             ; eyes: the door
        jr .set
.t:     ld a,(hx)               ; E, D = Albyman's tile
        rrca
        rrca
        rrca
        and 31
        ld e,a
        ld a,(hy)
        rrca
        rrca
        rrca
        and 31
        ld d,a
        ld a,(modeno)
        rrca
        jr c,.chase
        ld a,(ix+GNO)           ; scatter, but Bertie not near the end
        or a
        jr nz,.corner
        ld a,(dots)
        cp 24
        jr c,.set
.corner:
        ld a,(ix+GNO)
        add a,a
        ld c,a
        ld b,0
        ld hl,corners
        add hl,bc
        ld e,(hl)
        inc hl
        ld d,(hl)
.set:   ld (ix+GTX),e
        ld (ix+GTY),d
        ret
.chase: ld a,(ix+GNO)
        or a
        jr z,.set
        dec a
        jr z,.mabel
        dec a
        jr z,.norris
        ld a,(ix+GX)            ; Clive: how far?
        rrca
        rrca
        rrca
        and 31
        sub e
        push de
        call square
        ex de,hl
        pop de
        push hl
        ld a,(ix+GY)
        rrca
        rrca
        rrca
        and 31
        sub d
        push de
        call square
        ex de,hl
        pop de
        pop bc
        add hl,bc
        ld bc,65
        or a
        sbc hl,bc
        jr c,.corner
        jr .set
.mabel: ld b,4
        call .before
        jr .set
.norris:
        ld b,2
        call .before
        ld a,(bog+GX)
        rrca
        rrca
        rrca
        and 31
        ld c,a
        ld a,e
        add a,a
        sub c
        ld e,a
        ld a,(bog+GY)
        rrca
        rrca
        rrca
        and 31
        ld c,a
        ld a,d
        add a,a
        sub c
        ld d,a
        jr .set
.before:                        ; B tiles on in his direction
        ld a,(hdir)
        push de
        ld e,a
        ld d,0
        ld hl,dirx
        add hl,de
        ld c,(hl)
        ld hl,diry
        add hl,de
        ld a,(hl)
        pop de
        ld l,a
.bf:    ld a,e
        add a,c
        ld e,a
        ld a,d
        add a,l
        ld d,a
        djnz .bf
        ret
corners: db 23,-3, 2,-3, 25,24, 0,24

; ---- does anybody touch Albyman? ----
touch:  ld a,(dead)
        or a
        ret nz
        ld a,(freeze)
        or a
        ret nz
        ld ix,bog
        ld b,4
.b:     ld a,(ix+GSTATE)
        cp 2
        jr nz,.n
        ld a,(hx)
        sub (ix+GX)
        add a,6
        cp 13
        jr nc,.n
        ld a,(hy)
        sub (ix+GY)
        add a,6
        cp 13
        jr nc,.n
        ld a,(ix+GSCARED)
        or a
        jr nz,.eat
        ld a,1
        ld (dead),a
        ret
.n:     ld de,16
        add ix,de
        djnz .b
        ret
.eat:   ld (ix+GSTATE),3
        ld (ix+GSCARED),0
        ld (ix+GTURN),0
        ld a,(ix+GNO)
        ld (popup),a
        ld a,40
        ld (freeze),a
        ld hl,chain
        ld a,(hl)
        inc (hl)
        and 3
        ld (popupno),a
        add a,a
        ld e,a
        ld d,0
        ld hl,bogpoints
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        call add_score
        ld hl,x_gobble
        call play_b
        ld hl,x_crunch
        jp play_c
bogpoints: dw &20,&40,&80,&160

; ---- the prize under the house ----
fruit:  ld hl,(fruitT)
        ld a,h
        or l
        ret z
        dec hl
        ld (fruitT),hl
        ld a,(fruitS)           ; has it been eaten? then it is a number
        or a
        ret nz
        ld a,(hy)
        cp 13*8+4
        ret nz
        ld a,(hx)
        sub DOORX-6
        cp 13
        ret nc
        ld a,1
        ld (fruitS),a
        ld hl,90
        ld (fruitT),hl
        ld a,(prizeno)
        add a,a
        ld e,a
        ld d,0
        ld hl,prizepoints
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        call add_score
        ld hl,x_fruit
        jp play_c
prizepoints: dw &10,&30,&50,&70,&100,&200,&300,&500

; The power dots go on and off.
blink:  ld a,(clock)
        and 7
        ret nz
        ld a,(clock)
        rrca
        rrca
        rrca
        and 1
        rlca
        ld c,a                  ; tile 0 or 2
        ld hl,maze+3*32+1
        ld de,MAP+(3*32+1)*2
        call .one
        ld hl,maze+3*32+24
        ld de,MAP+(3*32+24)*2
        call .one
        ld hl,maze+20*32+1
        ld de,MAP+(20*32+1)*2
        call .one
        ld hl,maze+20*32+24
        ld de,MAP+(20*32+24)*2
.one:   ld a,(hl)
        cp 3
        ret nz
        ex de,hl
        call setw
        ld a,c
        out (VDATA),a
        ret

; The sound behind it all, on channel A: eyes, scared, or a siren that goes
; up as the dots go.
siren:  ld a,(dead)
        or a
        ret nz
        ld a,(music)
        or a
        ret nz
        ld hl,bog+GSTATE
        ld de,16
        ld b,4
.e:     ld a,(hl)
        cp 3
        ld a,5
        jr nc,.this
        add hl,de
        djnz .e
        ld hl,(frightT)
        ld a,h
        or l
        ld a,4
        jr nz,.this
        ld a,(eaten)
        ld c,-1
.q:     inc c
        sub 48
        jr nc,.q
        ld a,c
.this:  ld hl,sirenno
        cp (hl)
        ret z
        ld (hl),a
        add a,a
        ld e,a
        ld d,0
        ld hl,sirens
        add hl,de
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        jp loop_a
sirens: dw x_siren0,x_siren1,x_siren2,x_siren3,x_fright,x_run

; ---- everybody on the screen ----
show:   ld iy,sprites
        ld a,(popup)            ; a boggart has just been eaten: points
        cp 255
        jr z,.hero
        call bogaddr
        ld e,(ix+GX)
        ld d,(ix+GY)
        ld a,(popupno)
        add a,P_PTS
        ld b,a
        ld c,0
        call spr
        jr .bogs
.hero:  ld de,(hx)
        ld a,(moving)
        or a
        ld b,1
        jr z,.pose
        ld a,(clock)            ; shut, half, open, half
        rrca
        and 3
        ld b,a
        cp 3
        jr nz,.pose
        ld b,1
.pose:  ld a,(hdir)
        call looks              ; A = 0-2, C = mirrored or not
        ld l,a
        add a,a
        add a,l
        add a,b
        add a,P_HERO
        ld b,a
        call spr
.bogs:  xor a
.b:     push af
        ld c,a
        ld a,(popup)
        cp c
        jr z,.none
        ld a,c
        call bogaddr
        ld e,(ix+GX)
        ld d,(ix+GY)
        ld a,(ix+GDIR)
        call looks
        ld l,a
        ld a,(ix+GSTATE)
        cp 3
        jr c,.whole
        ld a,l
        add a,P_EYES
        ld b,a
        jr .put
.whole: ld a,(clock)
        rrca
        rrca
        rrca
        and 1
        ld b,a                  ; B = the step
        ld a,(ix+GSCARED)
        or a
        jr nz,.scared
        ld a,l
        add a,a
        add a,b
        ld b,a
        ld a,(ix+GNO)
        add a,a
        ld l,a
        add a,a
        add a,l                 ; x 6
        add a,b
        add a,P_BOG
        ld b,a
        jr .put
.scared:
        ld c,0
        ld a,b
        add a,P_SCARED
        ld b,a
        ld a,(frightT+1)        ; the last two seconds it goes white and blue
        or a
        jr nz,.put
        ld a,(frightT)
        cp 100
        jr nc,.put
        bit 3,a
        jr z,.put
        inc b
        inc b
.put:   call spr
        jr .n
.none:  call nospr
.n:     pop af
        inc a
        cp 4
        jr c,.b
        ld hl,(fruitT)
        ld a,h
        or l
        jp z,nospr
        ld a,(fruitS)
        add a,P_PRIZE
        ld b,a
        ld c,0
        ld de,(13*8+4)*256+DOORX
        jp spr

; IX = boggart A.
bogaddr:
        add a,a
        add a,a
        add a,a
        add a,a
        ld l,a
        ld h,0
        push de
        ld de,bog
        add hl,de
        pop de
        push hl
        pop ix
        ret

; Direction A: A = which set of pictures (0 side, 1 up, 2 down), C = flags.
looks:  ld c,0
        or a
        jr z,.up
        dec a
        jr z,.left
        dec a
        ld a,2                  ; down
        ret z
        xor a                   ; right
        ret
.left:  ld c,2
        ret
.up:    inc a
        ret

; ===========================================================================
;  The end of a life, the end of a level, and tea
; ===========================================================================
wait:   push bc                 ; B frames
        call frame
        pop bc
        djnz wait
        ret

die:    call silence
        ld a,255
        ld (sirenno),a
        ld b,45                 ; one moment to see what went wrong
        call wait
        call no_sprites
        ld a,&30                ; the walls go red
        ld (flash),a
        ld hl,x_fall
        call play_a
        ld hl,x_fall2
        call play_b
        ld hl,x_pop
        call play_c
        xor a
.f:     push af
        add a,P_DIE
        ld b,a
        ld c,0
        ld de,(hx)
        ld iy,sprites
        call spr
        ld b,11
        call wait
        pop af
        inc a
        cp 8
        jr c,.f
        call no_sprites
        ld b,25
        call wait
        xor a
        ld (flash),a
        ret

; All dots gone: the walls flash.
won:    call silence
        ld a,255
        ld (sirenno),a
        ld b,30
        call wait
        ld iy,sprites           ; only Albyman stays, and looks at it
        call skip
        ld b,5
.z:     push bc
        call nospr
        pop bc
        djnz .z
        ld hl,x_won1
        call play_a
        ld hl,x_won2
        call play_b
        ld hl,x_won3
        call play_c
        ld b,120
.w:     push bc
        ld c,0
        bit 3,b
        jr z,.dark
        ld c,&3F
.dark:  ld a,c
        ld (flash),a
        call frame
        pop bc
        djnz .w
        xor a
        ld (flash),a
        ret

; Tea: Bertie after Albyman, and then the other way round.
teabreak:
        call silence
        call no_sprites
        call frame
        call wipe
        ld de,t_tea
        ld bc,&050B
        call printa
        ld hl,m_j0
        ld c,M_J
        ld a,2
        call start_tune
        ld a,248                ; to the left
.l:     push af
        ld e,a
        ld d,100
        ld c,2
        call .hero
        pop af
        push af
        add a,34
        ld e,a
        ld b,P_BOG
        ld c,2
        jr c,.lgone
        call .bog
        jr .lf
.lgone: call nospr
.lf:    call frame
        pop af
        sub 2
        cp 6
        jr nc,.l
        ld a,8                  ; and back
.r:     push af
        ld e,a
        ld d,100
        ld b,P_SCARED
        ld c,0
        ld iy,sprites
        call .bog
        pop af
        push af
        sub 40
        jr c,.rgone
        cp 8
        jr c,.rgone
        ld e,a
        ld c,0
        call .hero2
        jr .rf
.rgone: call nospr
.rf:    call frame
        pop af
        add a,2
        cp 246
        jr c,.r
        call no_sprites
        ld b,20
        jp wait
.hero:  ld iy,sprites
.hero2: ld d,100
        ld a,(clock)
        rrca
        and 3
        cp 3
        jr nz,.h
        ld a,1
.h:     add a,P_HERO
        ld b,a
        jp spr
.bog:   ld d,100
        ld a,(clock)
        rrca
        rrca
        rrca
        and 1
        add a,b
        ld b,a
        jp spr

; ===========================================================================
;  Score and lives
; ===========================================================================
; Add DE tens of points (BCD). One extra life, at 10,000.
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
        cp &10
        jr c,show_score
        ld a,1
        ld (extra),a
        ld hl,lives
        inc (hl)
        ld hl,x_extra
        call play_c
        call show_lives
show_score:
        ld hl,score
        ld bc,&011A
        jp number
show_best:
        ld hl,best
        ld bc,&041A
        jp number
show_lives:                     ; those that wait, in two columns
        ld a,(lives)
        dec a
        ld e,a
        ld bc,&0E1A
        ld d,4
.l:     push de
        push bc
        ld a,e
        or a
        jr z,.none
        ld a,P_HERO+1
        call icon
        jr .n
.none:  call no_icon
.n:     pop bc
        pop de
        ld a,e
        or a
        jr z,.z
        dec e
.z:     ld a,c
        add a,3
        ld c,a
        cp 32
        jr c,.same
        ld c,26
        inc b
        inc b
.same:  dec d
        jr nz,.l
        ret

titletext:
        db 5,8,"BY JUDE ANSELL",0
        db 7,8,"BERTIE  IS AFTER YOU",0
        db 9,8,"MABEL   CUTS YOU OFF",0
        db 11,8,"NORRIS  HELPS BERTIE",0
        db 13,8,"CLIVE   IS SHY",0
        db 17,13,"10 POINTS",0
        db 18,13,"50 AND POWER",0
        db 22,10,"BEST",0
        db 23,3,"(C) 1985 ALBION MICRO LTD",0
        db 255
t_press:   db "PRESS FIRE TO START",0
t_nopress: db "                   ",0
t_score:   db "SCORE",0
t_best:    db "BEST",0
t_level:   db "LEVEL",0
t_ready:   db "READY!",0
t_noready: db "      ",0
t_over:    db "GAME  OVER",0
t_tea:     db "TEA  BREAK",0

        include "gfx.inc"

; ===========================================================================
;  Variables (not on the tape)
; ===========================================================================
maze    equ &F000               ; 32 x 24
V       equ &F400
oldsp   equ V
oldi    equ V+2
clock   equ V+7
clockh  equ V+8                 ; its high byte
newframe equ V+10
seed    equ V+11
ctrl    equ V+13
fired   equ V+14
best    equ V+15                ; 3 bytes, tens of points in BCD
mixer   equ V+18
music   equ V+19
mtick   equ V+20
mstep   equ V+21
mlen    equ V+22
mvoices equ V+23
edge    equ V+25
night   equ V+26                ; the inside of the walls
flash   equ V+27                ; not 0: all edges in this colour
want    equ V+28
oldirs  equ V+29
turn    equ V+30
sirenno equ V+31
chan    equ V+32                ; 3 x where the effect is ...
                                ; ... and at +6: where it starts, if it loops
voice   equ V+48                ; 3 x 6: the tune
NSPR    equ 6
sprites equ V+72                ; Albyman, 4 boggarts, the prize
score   equ V+112               ; 3 bytes
lives   equ V+115
level   equ V+116
extra   equ V+117
wakaka  equ V+118
score_end equ V+119
first   equ V+120
dots    equ V+121
eaten   equ V+122
prizeno equ V+123
speed   equ V+125               ; 5
power   equ V+130
limits  equ V+132
moodtab equ V+134
modeno  equ V+136
modeT   equ V+137
frightT equ V+139
chain   equ V+141
popup   equ V+142               ; the boggart that has just been eaten, or 255
popupno equ V+143
freeze  equ V+144
dead    equ V+145
hx      equ V+146               ; Albyman
hy      equ V+147
hdir    equ V+148
hacc    equ V+149
hwait   equ V+150
moving  equ V+151
idle    equ V+152
housedots equ V+153
fruitT  equ V+154
fruitS  equ V+156
least   equ V+157
chosen  equ V+159
back    equ V+160
bog     equ V+176               ; 4 x 16
