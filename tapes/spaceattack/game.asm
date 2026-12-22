; ===========================================================================
;  SPACE ATTACK!                                 by Neil Barraclough
;  (C) 1984 Albion Micro Ltd, Manchester
;
;  The whole game is machine code; BASIC only loads it (loader.bas). It
;  takes the Aurora over: its own interrupt routine (IM 2) and its own
;  keyboard reading, and it gives everything back when you press ESC.
;
;  The invaders are TILES, not sprites: IRIS shows at most four sprites on a
;  line, and there are eleven invaders in a row. Every invader is in the
;  tiles four times, two pixels further each time, so a row can move by two
;  pixels. Ship, shots, bombs, saucer and explosions are sprites.
;
;  The sky is palette register 0, which the line interrupt changes every two
;  lines; every fourth time it is the turn of register 15 (the ship, the
;  shields, the logo). So one interrupt only has to change one colour.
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

SHIPY   equ 160                 ; sprite; the ship is its lower half
GROUND  equ 177
SHIELDR equ 17                  ; the shields are on rows 17 and 18
PITCH   equ 16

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
        call lines_init
        xor a                   ; the first interrupt writes a colour too:
        ld (nextcol),a          ; let it be black, in register 16
        ld a,16
        out (VREG),a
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
;  Interrupt: a colour at the end of every second line, and the frame clock
; ===========================================================================
; The register for the next colour is chosen beforehand and the colour is
; ready, so it is out 54 T-states after the line ends: in the border.
interrupt:
        push af
        ld a,(nextcol)
        out (VVAL),a
        in a,(VCTRL)
        rlca
        jr c,.frame
        push hl
        ld hl,(lineptr)
        ld a,R_LINE             ; the next line, register and colour
        out (VREG),a
        ld a,(hl)
        inc hl
        out (VVAL),a
        ld a,(hl)
        inc hl
        out (VREG),a
        ld a,(hl)
        inc hl
        ld (nextcol),a
        ld (lineptr),hl
        pop hl
        pop af
        ei
        reti
.frame: push hl
        ld hl,lines
        ld a,R_LINE
        out (VREG),a
        ld a,(hl)
        inc hl
        out (VVAL),a
        ld a,16                 ; the top of the picture is black
        out (VREG),a
        xor a
        out (VVAL),a
        ld a,31
        out (VREG),a
        ld a,(topcol)
        out (VVAL),a
        ld a,(hl)
        inc hl
        out (VREG),a
        ld a,(hl)
        inc hl
        ld (nextcol),a
        ld (lineptr),hl
        ld hl,clock
        inc (hl)
        ld a,1
        ld (newframe),a
        pop hl
        pop af
        ei
        reti

; The table for it: 90 x [line][register][colour], lines 1, 3, 5 ... 179.
; After the last one line 255, which never comes.
lines_init:
        ld hl,lines
        ld b,90
        ld c,1
.l:     ld (hl),c
        inc hl
        ld a,c                  ; lines 7, 15, 23 ... are for register 15
        and 7
        cp 7
        ld a,16
        jr nz,.sky
        ld a,31
.sky:   ld (hl),a
        inc hl
        ld (hl),0
        inc hl
        inc c
        inc c
        djnz .l
        ld (hl),255
        inc hl
        ld (hl),16
        inc hl
        ld (hl),0
        ld hl,lines
        ld (lineptr),hl
        ret

; Work out the colours of this frame: the sky one frame, register 15 the
; other. The sky is black with one or two ribbons of northern light in it,
; which go slowly up and down. SKYLEV says how bright they are.
sky:    ld a,(clock)
        rrca
        jp c,.accent
        ld hl,skybuf
        ld de,skybuf+1
        ld bc,67
        ld (hl),0
        ldir
        ld a,(clock2)
        rrca
        rrca
        and 31
        ld c,a
        ld a,(skylev)
        cp 2
        jr c,.one               ; the second ribbon comes later
        push bc
        ld a,c
        add a,11
        and 31
        ld c,a
        ld d,32
        call .ribbon
        pop bc
.one:   ld d,7
        call .ribbon
        ld hl,skybuf            ; and into the table: three out of four
        ld de,lines+2
        ld b,22
.out:   push bc
        ld b,3
.o3:    ld a,(hl)
        inc hl
        ld (de),a
        inc de
        inc de
        inc de
        djnz .o3
        inc de
        inc de
        inc de
        pop bc
        djnz .out
        xor a
        ld (de),a               ; black for the ground
        ret
.ribbon:                        ; phase C, place D
        ld hl,wave
        ld b,0
        add hl,bc
        ld a,(hl)
        add a,d
        ld c,a
        ld hl,skybuf
        add hl,bc
        push hl
        ld a,(skylev)           ; 28 colours a ribbon
        ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        ld d,h
        ld e,l
        add hl,hl
        add hl,hl
        add hl,hl
        or a
        sbc hl,de               ; x 28
        ld de,ribbons
        add hl,de
        pop de
        ld bc,28
        ldir
        ret
.accent:
        ld a,(clock)
        rrca
        rrca
        and 31
        ld c,a
        ld hl,rainbow
        ld b,0
        add hl,bc
        ld a,(hl)
        ld (topcol),a
        ld de,lines+9+2         ; line 7
        ld b,22
.a:     ld a,c
        inc a
        and 31
        ld c,a
        push bc
        ld hl,rainbow
        ld b,0
        add hl,bc
        ld a,(hl)
        ld (de),a
        ld hl,12
        add hl,de
        ex de,hl
        pop bc
        djnz .a
        ret

wave:   db 0,0,0,0,1,1,1,2,2,3,3,3,4,4,4,4,4,4,4,4,3,3,3,2,2,1,1,1,0,0,0,0
; From the top: violet, blue, sea green, green, and a sharp lower edge.
; Two colours by turns look like the one in between.
ribbons:
        db 0,0,0,0,0,0,&01,0,0,&01,0,&01,0,&01,&01,&01,&01,&05,&01,&05,&05,&01,&05,&05,&04,0,0,0
        db 0,0,0,&11,0,0,&01,0,&11,0,&01,&01,&01,&01,&01,&05,&01,&05,&05,&05,&05,&05,&05,&04,&05,&04,0,0
        db 0,&11,0,0,&11,0,&11,&01,&01,&11,&01,&01,&05,&01,&05,&05,&05,&05,&05,&05,&09,&05,&05,&04,&05,&04,&04,0
        db &11,0,&11,0,&11,&11,&01,&11,&11,&01,&06,&01,&05,&06,&05,&05,&05,&05,&09,&05,&05,&09,&05,&09,&04,&05,&04,0
        db &11,&11,&12,&11,&12,&12,&22,&12,&13,&12,&17,&12,&06,&16,&06,&0A,&06,&0A,&0A,&0E,&0A,&0D,&09,&0D,&09,&08,&04,&04
rainbow:                        ; green, sea green, blue, violet, and back
        db &1D,&1D,&1D,&1D,&1E,&1E,&1F,&1F,&1F,&1F,&1B,&1B,&1B,&17,&17,&17
        db &27,&27,&27,&37,&37,&37,&27,&27,&27,&17,&17,&1B,&1B,&1F,&1F,&1E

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

; Registers, tiles and font. Interrupts are off; setw switches them on, so
; it is done by hand here: IRIS gives no interrupts until the end.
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
        ld hl,g_first
        ld bc,N_FIRST*32
        call copy
        ld hl,g_shield          ; four shields
        ld a,4
.sh:    push af
        push hl
        ld bc,6*32
        call copy
        pop hl
        pop af
        dec a
        jr nz,.sh
        ld c,&11                ; the font in white, and in register 15
        call font
        ld c,&FF
        call font
        ld hl,g_logo
        ld bc,(N_LOGO+N_SPR)*32
        call copy
        call wipe0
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
        db 16,0, 17,&3F, 18,&1D, 19,&08, 20,&1F, 21,&0A, 22,&27, 23,&12
        db 24,&37, 25,&21, 26,&3D, 27,&38, 28,&34, 29,&2A, 30,&15, 31,&1D
        db 255

; 64 characters of 8 bytes become tiles. C = the colour, twice.
font:   ld hl,g_font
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

; Clear the tile map.
wipe:   ld hl,MAP
        call setw
        jr wipe1
wipe0:  ld hl,MAP
        call setw0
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
; aurora colour.
print:  ld hl,T_WHITE-32
        jr printhl
printa: ld hl,T_AURORA-32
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
putc:   push hl                 ; character A in the font at HL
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

; Print the BCD number at HL (low byte first, C bytes) and a last 0.
; The place has been set.
number: ld b,0
        dec c
        add hl,bc
        inc c
.b:     ld a,(hl)
        rrca
        rrca
        rrca
        rrca
        call .digit
        ld a,(hl)
        call .digit
        dec hl
        dec c
        jr nz,.b
        xor a
.digit: and 15
        add a,'0'
        push hl
        ld hl,T_WHITE-32
        call putc
        pop hl
        ret

; ===========================================================================
;  Once a frame
; ===========================================================================
; Wait for the frame; then sprites, sound and sky.
frame:  ld hl,newframe
.w:     ld a,(hl)
        or a
        jr z,.w
        ld (hl),0
        ld a,(clock)            ; a second clock, a third slower
        and 3
        jr z,.c2
        ld hl,clock2
        inc (hl)
.c2:    call put_sprites
        call sound
        jp sky

; The sprites, in turns: when there are more than four on a line, it is not
; always the same one that is missing. [y][x][picture number] x 10
put_sprites:
        ld hl,SPRTAB
        call setw
        ld a,(clock)
        rrca
        ld hl,sprites
        ld de,3
        jr nc,.up
        ld hl,sprites+9*3
        ld de,-3
.up:    ld b,10
.s:     ld a,(hl)
        or a
        jr z,.no                ; y = 0: not there
        push hl
        dec a
        out (VDATA),a
        inc hl
        ld c,(hl)
        inc hl
        ld a,(hl)               ; the picture; bit 7: 32 pixels to the left
        push af
        ld a,c
        out (VDATA),a
        pop af
        ld c,0
        add a,a
        rl c                    ; C bit 0 = early
        ld l,a
        ld h,0
        add hl,hl               ; picture x 4
        ld a,l
        add a,T_SPR&255
        out (VDATA),a
        ld a,h
        adc a,T_SPR/256
        rrc c
        or c
        out (VDATA),a
        pop hl
.no:    add hl,de
        djnz .s
        ld a,&D0
        out (VDATA),a
        ret

; The controls: A = CTRL, bit 0 left, 1 right, 2 fire. FIRED = 1 when fire
; has just gone down.
controls:
        ld a,9
        out (KBD),a
        in a,(KBD)
        cpl
        ld c,0
        bit 3,a
        jr z,.r
        set 0,c
.r:     bit 4,a
        jr z,.f
        set 1,c
.f:     rrca
        jr nc,.joy
        set 2,c
.joy:   ld a,14                 ; joystick 1
        out (AYREG),a
        in a,(AYVAL)
        cpl
        ld b,a
        rrca
        rrca
        and 3
        or c
        ld c,a
        ld a,b
        and &30
        jr z,.done
        set 2,c
.done:  ld a,(ctrl)
        cpl
        and c
        and 4
        ld (fired),a
        ld a,c
        ld (ctrl),a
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
loop_b: ld (chan+2+6),hl
        jp play_b

; The title tune: a step every 6 frames, three voices. Every voice gets a
; little effect of its own in RAM: one frame, repeated, with the volume
; going down.
tune:   ld hl,mtick
        dec (hl)
        jr nz,.fade
        ld (hl),6
        ld a,(mstep)
        ld e,a
        inc a
        and 127
        ld (mstep),a
        ld d,0
        ld hl,m_lead
        ld ix,voice
        ld bc,&0D00             ; the loudness to start with
        call .voice
        ld hl,m_arp
        ld b,8
        call .voice
        ld hl,m_bass
        ld b,12
        call .voice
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
title:  call clear_all
        ld a,3
        ld (skylev),a
        ld hl,g_word1           ; SPACE, then ATTACK!
        ld bc,&0108
        ld a,15
        call logo
        ld hl,g_word2
        ld bc,&0405
        ld a,21
        call logo
        ld de,t_by
        ld bc,&0806
        call print
        ld de,t_mystery
        ld bc,&0B05
        call print
        xor a                   ; the five invaders and what they are worth
.inv:   push af
        ld l,a
        call .where
        inc c
        inc c
        inc c
        push bc
        ld h,0
        ld de,values
        add hl,de
        ld a,(hl)
        ld (score),a
        ld de,t_points
        call print
        pop bc
        call place
        call setw
        ld a,(score)
        call number.digit
        xor a
        call number.digit
        pop af
        inc a
        cp 5
        jr c,.inv
        ld de,t_keys
        ld bc,&1202
        call print
        ld de,t_best
        ld bc,&160B
        call printa
        ld hl,best
        ld c,2
        call number
        ld de,t_copy
        ld bc,&1704
        call print
        ld a,1
        ld (music),a
        ld (mtick),a
        xor a
        ld (mstep),a
        ld (ctrl),a
        dec a
        ld (ctrl),a             ; a key still down does not count
.up:    call frame
        call escape
        jr z,.up
.loop:  call frame
        call .walk
        ld a,(clock)
        and 63
        jr z,.show
        cp 44
        jr nz,.key
        ld de,t_nopress
        jr .put
.show:  ld de,t_press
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
; Row B, column C of invader A: two columns of three, with the saucer first.
.where: inc a
        ld c,2
        cp 3
        jr c,.left
        sub 3
        ld c,18
.left:  add a,a
        add a,11
        ld b,a
        ret
.walk:  ld a,(clock)            ; the invaders walk on the spot
        and 31
        ret nz
        ld a,(step)
        xor 10
        ld (step),a
        xor a
.w:     push af
        call .where
        call place
        call setw
        pop af
        push af
        ld c,a                  ; tile 8 + 20 x the invader + the step
        add a,a
        add a,a
        add a,c
        add a,a
        add a,a
        add a,T_ALIEN
        ld hl,step
        add a,(hl)
        ld c,a
        out (VDATA),a
        xor a
        out (VDATA),a
        ld a,c
        inc a
        out (VDATA),a
        xor a
        out (VDATA),a
        pop af
        inc a
        cp 5
        jr c,.w
        ld hl,sprites           ; and the saucer
        ld (hl),89
        inc hl
        ld (hl),14
        inc hl
        ld (hl),(S_SAUCER-T_SPR)/4
        ret

; A word of the logo: HL = its tiles (3 rows of A), row B, column C.
logo:   ld e,a
        ld d,3
.row:   push hl
        call place
        call setw
        pop hl
        push bc
        ld b,e
.t:     ld a,(hl)
        inc hl
        add a,T_LOGO&255
        out (VDATA),a
        ld a,0
        adc a,T_LOGO/256
        out (VDATA),a
        djnz .t
        pop bc
        inc b
        dec d
        jr nz,.row
        ret

clear_all:
        xor a
        ld hl,sprites
        ld de,sprites+1
        ld bc,29
        ld (hl),a
        ldir
        call frame
        jp wipe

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
        ld (wave_no),a
.wave:  call new_wave
.loop:  call frame
        call controls
        call escape
        jr z,.over
        call pause
        call ship
        ld a,(dead)             ; everything stands still for a lost ship
        or a
        jr nz,.still
        call shot
        call march
        call bombs
.still: call saucer
        call bangs
        ld a,(landed)
        or a
        jr z,.ours
        call lose               ; they have landed: that is the end of it
.fall:  call frame
        call ship
        call bangs
        ld a,(dead)
        cp 30
        jr nc,.fall
        jr .over
.ours:
        ld a,(dead)
        cp 1                    ; the last frame of it?
        jr nz,.alive
        xor a
        ld (dead),a
        ld hl,lives
        dec (hl)
        call show_lives
        ld a,(lives)
        or a
        jr z,.over
.alive: ld a,(count)
        or a
        jr nz,.loop
        ld a,(dead)             ; the last one took the ship with it
        or a
        jr nz,.loop
        call won
        ld hl,wave_no
        ld a,(hl)
        cp 99
        jr nc,.wave
        inc (hl)
        jr .wave

.over:  ld hl,(score+1)         ; a new best score?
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
        ld hl,x_over1
        call play_a
        ld hl,x_over2
        call play_b
        ld hl,x_over3
        call play_c
        ld de,t_over
        ld bc,&0A0B
        call printa
        ld b,180
.wait:  push bc
        call frame
        ld a,(dead)
        cp 2
        call nc,ship
        call bangs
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

; ---- a new wave ----
new_wave:
        call clear_all
        xor a
        ld (skylev),a
        ld hl,swarm             ; no shots, bombs, bangs
        ld b,swarm_end-swarm
.z:     ld (hl),0
        inc hl
        djnz .z
        call background
        call show_score
        call show_best
        call show_lives
        ld de,t_score
        ld bc,0
        call printa
        ld de,t_wave
        ld bc,&0019
        call printa
        ld bc,&001E
        call show_wave
        ld de,t_wave
        ld bc,&0A0C
        call printa
        ld bc,&0A11
        call show_wave
        ld a,120
        ld (shipx),a
        ld hl,x_warp
        call play_b
        ld hl,x_warp2
        call play_c
        ld b,50
.w:     push bc
        call frame
        pop bc
        djnz .w
        ld a,10                 ; the words go
        call draw_back
        ld hl,alive             ; everyone is there
        ld b,55
.a:     ld (hl),1
        inc hl
        djnz .a
        ld a,55
        ld (count),a
        ld hl,rows_left
        ld b,5
.r:     ld (hl),11
        inc hl
        djnz .r
        ld b,11
.c:     ld (hl),5               ; (cols_left comes after rows_left)
        inc hl
        djnz .c
        ld a,(wave_no)          ; every wave starts a row lower, up to five
        dec a
.mod:   cp 6
        jr c,.low
        sub 3
        jr .mod
.low:   add a,a
        add a,a
        add a,a
        add a,32
        ld hl,row_y
        ld b,5
.y:     ld (hl),a
        inc hl
        add a,PITCH
        djnz .y
        ld b,5
.x:     ld (hl),40              ; (row_x comes after row_y)
        inc hl
        djnz .x
        ld a,40
        ld (swarmx),a
        ld a,2
        ld (dir),a
        ld a,4
.d:     push af                 ; row by row, from below
        call draw_aliens
        call random
        ld hl,x_chip
        call play_c
        ld b,5
.dw:    push bc
        call frame
        pop bc
        djnz .dw
        pop af
        dec a
        jp p,.d
        ld a,4
        ld (mrow),a
        ld a,20
        ld (mwait),a
        ld a,90
        ld (bombwait),a
        ld hl,900
        ld (saucwait),hl
        ret

; The background: stars, four shields and the ground, in RAM (a byte per
; tile) and on the screen.
background:
        ld hl,back
        ld bc,768
.s:     call random
        and 31                  ; one place in ten has a star
        cp 3
        inc a
        jr c,.star
        xor a
.star:  ld (hl),a
        inc hl
        dec bc
        ld a,b
        or c
        jr nz,.s
        ld hl,back              ; nothing behind the score and the lives
        ld b,64
.top:   ld (hl),0
        inc hl
        djnz .top
        ld hl,back+22*32
        ld b,32
.g:     ld (hl),5               ; tile 5: the ground
        inc hl
        djnz .g
        ld b,32
.b:     ld (hl),0
        inc hl
        djnz .b
        ld hl,back+SHIELDR*32+4
        ld a,T_SHIELD
        ld b,4
.shield:
        push bc
        push hl
        call .three
        ld de,29
        add hl,de
        call .three
        pop hl
        ld de,7
        add hl,de
        pop bc
        djnz .shield
        ld hl,T_SHIELD*32       ; and their tiles as new
        call setw
        ld b,4
.new:   push bc
        ld hl,g_shield
        ld bc,6*32
        call copy
        pop bc
        djnz .new
        ld a,1
.show:  push af
        call draw_back
        pop af
        inc a
        cp 24
        jr c,.show
        ret
.three: ld b,3
.t:     ld (hl),a
        inc hl
        inc a
        djnz .t
        ret

; DE = the place in BACK of row A. Changes HL.
back_row:
        ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        ld de,back
        add hl,de
        ex de,hl
        ret

; Draw the background of row A.
draw_back:
        ld b,a
        call back_row
        push de
        ld c,0
        call place
        call setw
        pop hl
; 32 tiles from HL.
row_out:
        ld bc,32*256+VDATA
        xor a
.l:     outi
        out (VDATA),a
        jr nz,.l
        ret

; Draw swarm row A (0-4) with the background round it.
draw_aliens:
        ld (thisrow),a
        ld l,a
        ld h,0
        ld de,row_y
        add hl,de
        ld a,(hl)
        rrca
        rrca
        rrca
        and 31
        ld (thisty),a
        call back_row
        ex de,hl
        ld de,buffer
        ld bc,32
        ldir
        ld a,(thisrow)          ; where it is, and which tiles
        ld l,a
        ld h,0
        ld de,row_x
        add hl,de
        ld a,(hl)
        ld b,a
        rrca
        rrca
        rrca
        and 31
        add a,buffer&255
        ld e,a
        ld d,buffer/256
        ld a,(thisrow)
        ld c,a
        add a,a
        add a,a
        add a,c
        add a,a
        add a,a                 ; row x 20
        add a,T_ALIEN
        ld c,a
        ld hl,row_step
        ld a,(thisrow)
        add a,l
        ld l,a
        ld a,(hl)
        add a,c
        ld c,a                  ; + 10 for the second step
        ld a,b
        and 6
        add a,c
        ld c,a                  ; + 2 for every two pixels
        push bc
        ld a,(thisrow)
        call alive_row
        pop bc
        ld a,b
        and 6
        cp 6
        ld b,11
        jr z,.last
; When the outer columns are gone the swarm runs off the edge of the screen
; and its x goes round through 0. The buffer goes round with it (32 places,
; at the start of a page), so those who are left are in the right place.
.a:     res 5,e
        ld a,(hl)
        inc hl
        or a
        jr z,.none
        ld a,c
        ld (de),a
        inc de
        inc a
        ld (de),a
        inc de
        djnz .a
        jr .done
.none:  inc de
        inc de
        djnz .a
        jr .done
.last:  res 5,e
        ld a,(hl)               ; six pixels on: it sticks out into the
        inc hl                  ; place of the next one
        or a
        jr z,.none2
        push hl
        ld l,c
        inc l
        inc l                   ; L = the tile of a tail
        ld a,(de)
        cp l
        ld a,c
        jr nz,.head
        add a,3                 ; a tail and a head in one
.head:  ld (de),a
        inc de
        ld a,c
        inc a
        ld (de),a
        inc de
        inc a
        ld (de),a
        pop hl
        djnz .last
        jr .done
.none2: inc de
        inc de
        djnz .last
.done:  ld a,(thisty)           ; an invader on a shield wears it away
        cp SHIELDR
        jr z,.wear
        cp SHIELDR+1
        jr nz,.out
.wear:  call back_row
        ld hl,buffer
        ld b,32
.c:     ld a,(de)
        cp (hl)
        jr z,.same
        xor a
        ld (de),a
.same:  inc hl
        inc de
        djnz .c
.out:   ld a,(thisty)
        ld b,a
        ld c,0
        call place
        call setw
        ld hl,buffer
        jp row_out

; HL = the 11 invaders of row A.
alive_row:
        ld c,a
        add a,a
        ld b,a
        add a,a
        add a,a
        add a,b
        add a,c                 ; x 11
        ld hl,alive
        add a,l
        ld l,a
        ret nc
        inc h
        ret

; ---- the march: one row at a time ----
march:  ld hl,mwait
        dec (hl)
        ret nz
.next:  ld a,(mrow)
        cp 5
        jr c,.row
        call new_step           ; all rows have been
        ld a,4
.row:   ld c,a
        dec a
        ld (mrow),a             ; (after row 0 comes 255)
        ld b,0
        ld hl,rows_left
        add hl,bc
        ld a,(hl)
        or a
        jr nz,.go
        ld a,(count)
        or a
        ret z
        jr .next                ; an empty row takes no time
.go:    ld a,(count)            ; fewer invaders: faster
        rrca
        rrca
        rrca
        and 15
        inc a
        ld (mwait),a
        ld hl,row_step
        add hl,bc
        ld a,(hl)
        xor 10
        ld (hl),a
        ld hl,row_y
        add hl,bc
        ld a,(down)
        or a
        jr z,.side
        ld a,(hl)
        push bc
        push af
        push hl
        rrca
        rrca
        rrca
        and 31
        call draw_back          ; they leave this line
        pop hl
        pop af
        add a,8
        ld (hl),a
        pop bc
        cp SHIPY+1
        jr c,.draw
        ld (landed),a           ; the invasion
        jr .draw
.side:  ld hl,row_x
        add hl,bc
        ld a,(swarmx)
        ld (hl),a
.draw:  ld a,c
        jp draw_aliens

; A new step of the whole swarm: sideways, or down and turn round.
new_step:
        ld hl,beat              ; the four notes of the march
        ld a,(hl)
        inc a
        and 3
        ld (hl),a
        add a,a
        ld e,a
        ld d,0
        ld hl,beats
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ld a,(chan+1)           ; not through something louder
        or a
        jr z,.beat
        ld a,(loud)
        or a
        jr nz,.quiet
.beat:  xor a
        ld (loud),a
        ex de,hl
        call play_a
.quiet: ld a,(down)
        or a
        ld a,0
        ld (down),a
        jr nz,.move             ; they have just come down
        ld a,(dir)
        ld hl,cols_left
        ld b,0
        cp 2
        jr z,.right
.l:     ld a,(hl)               ; the leftmost one that is left
        or a
        jr nz,.lf
        inc hl
        inc b
        jr .l
.lf:    call .colx
        cp 6
        jr nc,.move
        jr .turn
.right: ld hl,cols_left+10
        ld b,10
.r:     ld a,(hl)
        or a
        jr nz,.rf
        dec hl
        dec b
        jr .r
.rf:    call .colx
        cp 240
        jr c,.move
.turn:  ld a,(dir)
        neg
        ld (dir),a
        ld a,1
        ld (down),a
        ret
.move:  ld a,(dir)
        ld hl,swarmx
        add a,(hl)
        ld (hl),a
        ret
.colx:  ld a,b                  ; A = the x of column B
        add a,a
        add a,a
        add a,a
        add a,a
        ld hl,swarmx
        add a,(hl)
        ret
beats:  dw x_step1,x_step2,x_step3,x_step4

; ---- the ship ----
ship:   ld a,(dead)
        or a
        jr nz,.dead
        ld a,(ctrl)
        ld c,a
        ld a,(shipx)
        rr c
        jr nc,.r
        sub 2
        cp 4
        jr nc,.r
        ld a,4
.r:     rr c
        jr nc,.x
        add a,2
        cp 238
        jr c,.x
        ld a,237
.x:     ld (shipx),a
        ld (sprites+1),a
        ld a,SHIPY
        ld (sprites),a
        ld a,(S_SHIP-T_SPR)/4
        ld (sprites+2),a
        ld a,(fired)
        or a
        ret z
        ld a,(shoty)
        or a
        ret nz                  ; one shot at a time
        ld a,(shipx)
        add a,7
        ld (shotx),a
        ld a,SHIPY+6
        ld (shoty),a
        ld hl,shots
        inc (hl)
        ld a,(sauc_on)
        or a
        ret nz                  ; the saucer needs that channel
        ld hl,x_shot
        jp play_b
.dead:  dec a
        ld (dead),a
        jr nz,.wreck
        inc a                   ; PLAY sees the 1 and takes the life
        ld (dead),a
        ret
.wreck: ld b,(S_WRECK-T_SPR)/4
        bit 2,a
        jr z,.w
        inc b
.w:     ld a,b
        ld (sprites+2),a
        ld a,(dead)
        cp 12
        ret nc
        xor a
        ld (sprites),a
        ret

; The ship is hit.
lose:   ld a,(dead)
        or a
        ret nz
        ld a,90
        ld (dead),a
        ld a,1
        ld (loud),a
        xor a
        ld (shoty),a
        ld (sprites+3),a
        ld hl,bomb
        ld b,3
        ld de,4
.b:     ld (hl),0
        add hl,de
        djnz .b
        ld (sprites+6),a
        ld (sprites+9),a
        ld (sprites+12),a
        ld hl,x_rumble
        call play_a
        ld hl,x_down
        call play_b
        ld hl,x_boom
        jp play_c

; ---- the shot: twice three pixels a frame ----
shot:   ld a,(shoty)
        or a
        jr z,.off
        ld b,2
.step:  push bc
        ld hl,shoty
        ld a,(hl)
        sub 3
        ld (hl),a
        cp 14
        jr nc,.look
        call .puff              ; the top of the picture
        jr .gone
.look:  call hit_invader
        jr c,.gone
        call hit_saucer
        jr c,.gone
        ld a,(shotx)
        ld e,a
        ld a,(shoty)
        ld d,a
        call hit_shield
        jr c,.shield
        pop bc
        djnz .step
        ld a,(shoty)
        ld (sprites+3),a
        ld a,(shotx)
        sub 7
        ld (sprites+4),a
        ld a,(S_BULLET-T_SPR)/4
        ld (sprites+5),a
        ret
.shield:
        ld hl,x_chip
        call quiet_c
.gone:  pop bc
        xor a
        ld (shoty),a
.off:   ld (sprites+3),a
        ret
.puff:  ld a,(shotx)
        sub 7
        ld e,a
        ld d,14
        ld c,(S_PUFF-T_SPR)/4
        jp bang

; Channel C, unless the ship is exploding there.
quiet_c:
        ld a,(dead)
        or a
        ret nz
        jp play_c

; Is there an invader at the shot? Then it goes, and carry is set.
hit_invader:
        ld b,5
        ld hl,row_y+4
.row:   ld a,(shoty)
        sub (hl)
        cp 8
        jr c,.found
        dec hl
        djnz .row
        or a
        ret
.found: ld c,b
        dec c                   ; C = the row
        ld b,0
        ld hl,row_x
        add hl,bc
        ld a,(shotx)            ; (this may go round through 0 as well)
        sub (hl)
        ld e,a
        and 15
        cp 12
        jr nc,.miss             ; between two of them
        ld a,e
        rrca
        rrca
        rrca
        rrca
        and 15
        cp 11
        jr nc,.miss
        ld e,a                  ; E = the column
        ld d,0
        push bc
        ld a,c
        call alive_row
        pop bc
        add hl,de
        ld a,(hl)
        or a
        ret z
        ld (hl),0
        ld b,0
        ld hl,rows_left
        add hl,bc
        dec (hl)
        ld hl,cols_left
        add hl,de
        dec (hl)
        ld hl,count
        dec (hl)
        push bc
        push de
        ld hl,values
        add hl,bc
        ld a,(hl)
        call add_score
        pop de
        pop bc
        ld hl,row_y             ; the bang where it was
        add hl,bc
        ld d,(hl)
        ld hl,row_x
        add hl,bc
        ld a,e
        add a,a
        add a,a
        add a,a
        add a,a
        add a,(hl)
        sub 2
        ld e,a
        push bc
        ld c,(S_BANG-T_SPR)/4
        call bang
        pop bc
        ld a,c
        call draw_aliens
        ld hl,x_hit
        call quiet_c
        ld a,(sauc_on)
        or a
        ld hl,x_zap
        call z,play_b
        call sky_level
        scf
        ret
.miss:  or a
        ret
values: db 5,4,3,2,1            ; tens of points

; The sky lights up: a step for every 14 invaders.
sky_level:
        ld a,55
        ld hl,count
        sub (hl)
        ld c,-1
.d:     inc c
        sub 14
        jr nc,.d
        ld a,c
        ld (skylev),a
        ret

; ---- the saucer ----
saucer: ld a,(sauc_on)
        or a
        jr nz,.fly
        ld a,(dead)
        or a
        ret nz
        ld hl,(saucwait)
        dec hl
        ld (saucwait),hl
        ld a,h
        or l
        ret nz
        ld a,(count)
        cp 8                    ; not at the very end
        ld hl,300
        ld (saucwait),hl
        ret c
        ld hl,0
        ld b,1
        ld a,(shots)            ; from which side? the shots decide
        rrca
        jr nc,.start
        ld hl,271
        ld b,-1
.start: ld (saucx),hl
        ld a,b
        ld (sauc_on),a
        ld hl,x_wail
        jp loop_b
.fly:   ld hl,(saucx)           ; 0-271: 16 more than the x on the screen
        ld e,a
        rlca
        sbc a,a
        ld d,a
        add hl,de
        ld (saucx),hl
        ld a,h
        or l
        jr z,.away
        ld de,272
        push hl
        sbc hl,de
        pop hl
        jr nc,.away
        ld a,17
        ld (sprites+18),a
        ld de,16
        or a
        sbc hl,de
        ld b,(S_SAUCER-T_SPR)/4
        jr nc,.in
        ld a,l                  ; still partly outside
        add a,32
        ld l,a
        set 7,b
.in:    ld a,l
        ld (sprites+19),a
        ld a,b
        ld (sprites+20),a
        ret
.away:  call sauc_off
        ld hl,1100
        ld (saucwait),hl
        ret
sauc_off:
        xor a
        ld (sauc_on),a
        ld (sprites+18),a
        ld a,(dead)
        or a
        ret nz
        ld hl,x_none
        jp play_b

; Is the shot in the saucer? 50, 100, 150 or 300 points: it depends on how
; many shots you have fired.
hit_saucer:
        ld a,(sauc_on)
        or a
        ret z
        ld a,(shoty)
        cp 25
        jr nc,.no
        ld a,(shotx)
        add a,16
        ld l,a
        ld a,0
        adc a,0
        ld h,a
        ld de,(saucx)
        sbc hl,de
        jr c,.no
        ld a,h
        or a
        jr nz,.no
        ld a,l
        cp 16
        jr nc,.no
        call sauc_off
        ld hl,900
        ld (saucwait),hl
        ld a,(shots)
        and 15
        ld l,a
        ld h,0
        ld de,mystery
        add hl,de
        ld c,(hl)               ; 0-3
        ld b,0
        ld hl,prizes
        add hl,bc
        ld a,(hl)
        push bc
        call add_score
        pop bc
        ld a,c
        add a,(S_P50-T_SPR)/4
        ld (sprites+23),a
        ld a,17
        ld (sprites+21),a
        ld a,(shotx)
        sub 7
        ld (sprites+22),a
        ld a,60
        ld (prizetime),a
        ld hl,x_prize
        call play_b
        ld hl,x_hit
        call play_c
        scf
        ret
.no:    or a
        ret
mystery: db 1,0,0,1,2,1,1,0,3,1,1,1,0,2,1,0
prizes: db &05,&10,&15,&30

; ---- bangs: two places for them, and the prize ----
; A bang at x = E, y = D with picture C.
bang:   ld hl,sprites+24
        ld a,(hl)
        or a
        jr z,.free
        ld hl,sprites+27
.free:  ld (hl),d
        inc hl
        ld (hl),e
        inc hl
        ld (hl),c
        ld de,bangtime-(sprites+26)
        add hl,de               ; (26 and 29 become two places in BANGTIME)
        ld (hl),12
        ret
bangs:  ld hl,bangtime
        ld de,sprites+24
        call .one
        ld hl,bangtime+3
        ld de,sprites+27
        call .one
        ld hl,prizetime
        ld de,sprites+21
.one:   ld a,(hl)
        or a
        ret z
        dec (hl)
        ret nz
        xor a
        ld (de),a
        ret

; ---- the bombs: three x [on][x][y][kind] ----
bombs:  call drop
        ld ix,bomb
        ld iy,sprites+6
        ld b,3
.b:     push bc
        ld a,(ix+0)
        or a
        call nz,.fall
        ld a,(ix+0)
        or a
        jr z,.hide
        ld a,(ix+2)
        sub 6                   ; y is the tip of the bomb
.hide:  ld (iy+0),a
        ld a,(ix+1)
        sub 7
        ld (iy+1),a
        ld a,(clock)
        rrca
        rrca
        and 1
        add a,(ix+3)
        add a,(S_BOMB-T_SPR)/4
        ld (iy+2),a
        ld de,4
        add ix,de
        dec de
        add iy,de
        pop bc
        djnz .b
        ret
.fall:  ld a,(wave_no)          ; one or two pixels; from wave 5 always two
        cp 5
        ld b,2
        jr nc,.speed
        ld a,(clock)
        and 1
        ld b,a
        inc b
.speed: push bc
        inc (ix+2)
        ld e,(ix+1)
        ld d,(ix+2)
        call hit_shield
        jr c,.chip
        ld a,(ix+2)
        cp GROUND+1
        jr nc,.ground
        cp SHIPY+11
        jr c,.shot
        ld a,(shipx)            ; the ship: 13 pixels wide
        ld c,a
        ld a,(ix+1)
        sub c
        cp 14
        jr nc,.on
        or a
        jr z,.on
        pop bc
        jp lose
.shot:  ld a,(shoty)            ; the player's shot?
        or a
        jr z,.on
        ld c,a
        ld a,(ix+2)
        sub c
        add a,3
        cp 12
        jr nc,.on
        ld a,(shotx)
        sub (ix+1)
        add a,2
        cp 5
        jr nc,.on
        xor a
        ld (shoty),a
        ld (sprites+3),a
        ld hl,x_zap
        ld a,(sauc_on)
        or a
        call z,play_b
        jr .bang
.on:    pop bc
        djnz .speed
        ret
.chip:  ld hl,x_chip
        call quiet_c
        jr .gone
.ground:
        ld hl,x_chip
        call quiet_c
.bang:  ld a,(ix+1)
        sub 7
        ld e,a
        ld a,(ix+2)
        sub 6
        ld d,a
        ld c,(S_PUFF-T_SPR)/4
        call bang
.gone:  pop bc
        ld (ix+0),0
        ret

; Time for a new bomb? Two at once in wave 1, then three.
drop:   ld hl,bombwait
        ld a,(hl)
        or a
        jr z,.now
        dec (hl)
        ret
.now:   ld b,3
        ld a,(wave_no)
        dec a
        jr nz,.slots
        dec b
.slots: ld ix,bomb
        ld de,4
.find:  ld a,(ix+0)
        or a
        jr z,.free
        add ix,de
        djnz .find
        ret
.free:  call random             ; one in three comes down on the ship
        cp 85
        jr nc,.any
        ld a,(shipx)
        add a,8
        ld hl,swarmx
        sub (hl)
        rrca
        rrca
        rrca
        rrca
        and 15
        jr .col
.any:   call random
        and 15
.col:   cp 11
        ret nc                  ; no such column: next frame
        ld e,a
        ld d,0
        ld b,5                  ; the lowest one of that column
.up:    ld a,b
        dec a
        push bc
        call alive_row
        pop bc
        add hl,de
        ld a,(hl)
        or a
        jr nz,.this
        djnz .up
        ret
.this:  dec b
        ld c,b
        ld b,0
        ld hl,row_y
        add hl,bc
        ld a,(hl)
        cp SHIPY-16             ; too low to drop anything
        ret nc
        add a,12
        ld (ix+2),a
        ld hl,row_x
        add hl,bc
        ld a,e
        add a,a
        add a,a
        add a,a
        add a,a
        add a,(hl)
        add a,6
        ld (ix+1),a
        ld (ix+0),1
        call random
        and 2
        ld (ix+3),a
        ld a,(wave_no)          ; how long until the next one
        cp 9
        jr c,.w
        ld a,9
.w:     add a,a
        add a,a
        ld c,a
        call random
        and 31
        add a,48
        sub c
        ld (bombwait),a
        ret

; ---- the shields ----
; Is there a piece of shield at x = E, y = D? Then a bite is taken out of
; it, and carry is set.
hit_shield:
        ld a,d
        sub SHIELDR*8
        cp 16
        jr nc,.no
        push de
        call pixel
        pop de
        jr z,.no
        ld hl,bite
        ld b,17
.b:     push bc
        ld a,(hl)
        inc hl
        add a,e
        ld c,a
        ld a,(hl)
        inc hl
        add a,d
        push hl
        push de
        ld d,a
        ld e,c
        sub SHIELDR*8
        cp 16
        jr nc,.next
        call pixel
        jr z,.next
        push af                 ; write the byte back without this pixel
        ld a,l
        di
        out (VCTRL),a
        ld a,h
        or &40
        out (VCTRL),a
        ei
        pop af
        ld a,c
        out (VDATA),a
.next:  pop de
        pop hl
        pop bc
        djnz .b
        scf
        ret
.no:    or a
        ret
bite:   db 0,0, -1,0, 1,0, 0,-1, 0,1, -1,-1, 1,1, -2,1, 2,-1, 1,-2, -1,2
        db 0,-3, 0,3, 2,2, -2,-2, 3,0, -3,1

; The shield pixel at x = E, y = D: Z if there is none. HL = its place in
; video RAM and C = the byte without it.
pixel:  ld a,d
        rrca
        rrca
        rrca
        and 31
        push de
        call back_row
        ld h,d
        ld l,e
        pop de
        ld a,e
        rrca
        rrca
        rrca
        and 31
        add a,l
        ld l,a
        ld a,h
        adc a,0
        ld h,a
        ld a,(hl)
        sub T_SHIELD
        cp 24
        jr nc,.none
        add a,T_SHIELD
        ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        ld a,d
        and 7
        add a,a
        add a,a
        ld c,a
        ld a,e
        and 7
        rrca                    ; carry: the right one of the two
        ld b,&F0
        jr nc,.left
        ld b,&0F
.left:  and 3
        or c
        or l
        ld l,a
        call setr
        ld a,b
        cpl
        ld c,a
        in a,(VDATA)
        ld d,a
        and c
        ld c,a
        ld a,d
        and b
        ret
.none:  xor a
        ret

; ===========================================================================
;  Score, lives, and the end of a wave
; ===========================================================================
; Add A tens of points (BCD). Every 5,000 points: a ship.
add_score:
        ld hl,score
        add a,(hl)
        daa
        ld (hl),a
        inc hl
        jr nc,show_score
        ld a,(hl)
        adc a,0
        daa
        ld (hl),a
        jr nc,.th
        inc hl
        ld a,(hl)
        adc a,0
        daa
        ld (hl),a
.th:    ld a,(score+1)          ; a new thousand: is it 5,000 or 10,000?
        and 15
        jr z,.ship
        cp 5
        jr nz,show_score
.ship:
        ld a,(lives)
        cp 6
        jr nc,show_score
        inc a
        ld (lives),a
        ld hl,x_extra
        call play_a
        ld a,1
        ld (loud),a
        call show_lives
show_score:
        ld bc,&0006
        call place
        call setw
        ld hl,score
        ld c,2
        jp number
show_best:
        ld de,t_hi
        ld bc,&000D
        call printa
        ld hl,best
        ld c,2
        jp number
show_wave:
        call place
        call setw
        ld a,(wave_no)
        ld c,'0'-1
.t:     inc c
        sub 10
        jr nc,.t
        add a,10+'0'
        push af
        ld a,c
        ld hl,T_WHITE-32
        call putc
        pop af
        jp putc
show_lives:                     ; the ships that wait, at the bottom left
        ld bc,&1701
        call place
        call setw
        ld a,(lives)
        ld c,a
        ld b,6
.l:     dec c
        ld a,6
        jr z,.none
        jp p,.ship
.none:  xor a
        ld c,a
.ship:  ld e,a
        out (VDATA),a
        xor a
        out (VDATA),a
        ld a,e
        or a
        jr z,.r
        inc a
.r:     out (VDATA),a
        xor a
        out (VDATA),a
        djnz .l
        ret

; The wave is over: the northern lights in full glory.
won:    call sauc_off
        ld b,20                 ; let the last bang finish
.b:     push bc
        call frame
        call controls
        call ship
        call bangs
        pop bc
        djnz .b
        ld a,4
        ld (skylev),a
        ld hl,x_win1
        call play_a
        ld hl,x_win2
        call play_b
        ld hl,x_win3
        call play_c
        ld de,t_won
        ld bc,&0A05
        call printa
        ld b,130
.w:     push bc
        call frame
        call controls
        xor a
        ld (fired),a
        call ship
        pop bc
        djnz .w
        xor a
        ld (skylev),a
        ret

t_by:      db "BY NEIL BARRACLOUGH",0
t_mystery: db "MYSTERY",0
t_points:  db "   POINTS",0
t_keys:    db "CURSORS + SPACE  OR JOYSTICK",0
t_press:   db "PRESS FIRE TO START",0
t_nopress: db "                   ",0
t_best:    db "BEST ",0
t_copy:    db "(C) 1984 ALBION MICRO LTD",0
t_score:   db "SCORE",0
t_hi:      db "HI ",0
t_wave:    db "WAVE",0
t_over:    db "GAME OVER",0
t_won:     db "THE NORTH IS SAFE AGAIN",0

        include "gfx.inc"

; ===========================================================================
;  Variables (not on the tape)
; ===========================================================================
back    equ &F000               ; 768: the background, a tile a byte
buffer  equ &F300               ; 48: one row of tiles (at the start of a page)
skybuf  equ &F340               ; 80: the sky
lines   equ &F600               ; 91 x 3: for the interrupt
V       equ &F400
oldsp   equ V
oldi    equ V+2
nextcol equ V+3
topcol  equ V+4
lineptr equ V+5
clock   equ V+7
clock2  equ V+8
newframe equ V+9
seed    equ V+10
ctrl    equ V+12
fired   equ V+13
best    equ V+14                ; 3 bytes, tens of points in BCD
mixer   equ V+17
music   equ V+18
mtick   equ V+19
mstep   equ V+20
step    equ V+21
skylev  equ V+22
thisrow equ V+23
thisty  equ V+24
loud    equ V+25
chan    equ V+32                ; 3 x where the effect is ...
                                ; ... and at +6: where it starts, if it loops
voice   equ V+48                ; 3 x 6: the tune
sprites equ V+80                ; 10 x [y][x][picture]: ship, shot, 3 bombs,
                                ; (5 = free), saucer, prize, 2 bangs
bangtime equ V+112              ; +0 and +3
prizetime equ V+118
score   equ V+128               ; 3 bytes
lives   equ V+131
wave_no equ V+132
shots   equ V+133
beat    equ V+134
score_end equ V+135
swarm   equ V+144               ; all zero at the start of a wave
count   equ V+144
rows_left equ V+145             ; 5
cols_left equ V+150             ; 11
row_y   equ V+161               ; 5
row_x   equ V+166               ; 5
row_step equ V+171              ; 5
swarmx  equ V+176
dir     equ V+177
down    equ V+178
mrow    equ V+179
mwait   equ V+180
landed  equ V+181
dead    equ V+182
shipx   equ V+183
shotx   equ V+184
shoty   equ V+185
bombwait equ V+186
bomb    equ V+187               ; 3 x 4
sauc_on equ V+199
saucx   equ V+200
saucwait equ V+202
swarm_end equ V+204
alive   equ V+208               ; 55
