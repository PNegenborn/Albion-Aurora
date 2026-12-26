; ===========================================================================
;  CHIP SHOP PANIC
;  (C) 1985 Manchester Magic
;
;  All machine code; BASIC only loads it (loader.bas).
;
;  Four hatches, one above the other, 40 lines each from line 16. On the left
;  four things to cook with, on the right the queues, and you in between.
;  Nothing needs a button: walk up to a pan to put something in or take it
;  out, walk up to the counter to hand it over.
;
;  Everybody is two sprites, one on top of the other: 12 customers and the
;  cook. IRIS shows four sprites on a line, and that is exactly the cook and
;  a queue of three. At the end of a day all 32 sprites dance.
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
SKYREG  equ 16                  ; palette register 0: black, or the sky on the title page
FLOORREG equ 24                 ; palette register 8: the floor
LEFT    equ 32                  ; the cook: against the pans
RIGHT   equ 80                  ; and against the counter
TOP     equ 16
BOTTOM  equ 144
QUEUE   equ 132                 ; where the first in the queue stands
FULL    equ 32                  ; all the patience there is
; a customer
C_ST    equ 0                   ; 0 nobody, 1 in the queue, 2 off happy, 3 off cross
C_X     equ 1
C_POS   equ 2                   ; 0 is at the counter
C_HEAD  equ 3
C_BODY  equ 4
C_ORD   equ 5                   ; 1 fish, 2 chips, 4 peas, 8 pie
C_SIZE  equ 8
; a hatch
L_ON    equ 0                   ; 0 nobody, 1 waiting, more: a message, counts down
L_ORD   equ 1                   ; what he still wants
L_PAT   equ 2
L_TIM   equ 3
; a pan
S_ST    equ 0                   ; 0 empty, 1 cooking, 2 ready, 3 burnt
S_TIM   equ 1
S_N     equ 2                   ; portions, or scrapes to go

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
        ld a,&FD                ; the interrupt vector: IM 2 reads &FDFF
        ld i,a
        ld hl,interrupt
        ld (&FDFF),hl
        im 2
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
;  Interrupt: only the clock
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

; IRIS register C = A.
setreg: di
        push af
        ld a,c
        out (VREG),a
        pop af
        out (VVAL),a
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
        jr z,.pal
        ld c,(hl)
        inc hl
        call vreg
        jr .r
.pal:   ld hl,palette
        ld b,16
.p:     ld a,32
        sub b
        ld c,(hl)
        inc hl
        call vreg
        djnz .p
.tiles: ld hl,0
        call setw0
        ld hl,g_misc
        ld bc,N_MISC*32
        call copy
        ld c,&11                ; the font in white and in yellow
        call font
        ld c,&22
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

; Print the text at DE, up to a 0: row B, column C, in white or in yellow.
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

; Texts from HL: [row][column][text]0 ... 255. Row 1 and what starts with
; column + 128 in yellow.
texts:  ld b,(hl)
        inc hl
        ld a,b
        cp 255
        ret z
        ld c,(hl)
        inc hl
        ex de,hl
        ld a,c
        res 7,c
        rlca
        push af
        call c,printa
        pop af
        call nc,print
        ex de,hl
        inc hl                  ; past the 0
        jr texts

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

; Two digits: A, at row B, column C.
print2: push af
        call place
        call setw
        pop af
        ld c,'0'-1
.ten:   inc c
        sub 10
        jr nc,.ten
        add a,10+'0'
        ld e,a
        ld a,c
        ld hl,T_WHITE-33
        call putc
        ld a,e
        jp putc

; A picture of 2 x 2 tiles, from tile D, at row B, column C. Keeps BC.
quad:   call .row
        inc b
        call .row
        dec b
        ret
.row:   call place
        call setw
        call .t
.t:     ld a,d
        out (VDATA),a
        inc d
        xor a
        nop
        out (VDATA),a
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
        jp sound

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
        ld a,(sprites+31*4)
        or a                    ; all 32: then there is no place for an end
        ret nz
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

; Sprite IY: x = E, y = D, picture B, flags C. IY goes on. Keeps BC, DE.
spr:    ld (iy+0),d
        ld (iy+1),e
        ld (iy+2),b
        ld (iy+3),c
skip:   push de
        ld de,4
        add iy,de
        pop de
        ret
nospr:  ld (iy+0),0
        jr skip

; Somebody: head B, and 16 lines lower body L.
person: call spr
        ld b,l
        ld a,d
        add a,16
        ld d,a
        jr spr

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

; The controls. DIRS: bit 0 up, 1 down, 2 left, 3 right, now. FIRED = 1: fire
; just went down.
controls:
        ld a,9
        out (KBD),a
        in a,(KBD)
        cpl
        and 31
        ld b,a                  ; bit 0 fire, then up, down, left, right
        ld a,14                 ; joystick 1
        out (AYREG),a
        in a,(AYVAL)
        cpl
        ld c,a                  ; bit 0 up, 1 down, 2 left, 3 right, 4-5 fire
        and &30
        jr z,.nof
        set 0,b
.nof:   ld a,b
        srl a
        ld d,a
        ld a,c
        and 15
        or d
        ld (dirs),a
        ld a,(ctrl)
        cpl
        and b
        and 1
        ld (fired),a
        ld a,b
        ld (ctrl),a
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
        ld a,(step)             ; it swings: long, short, long, short
        rrca
        ld a,(tempo)
        jr c,.short
        add a,4
.short: sub 2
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
.lf:    ld a,c                  ; a crushed note: it comes in a semitone low
        cp 2
        jr nc,.lp
        ld d,h
        ld e,l
        ld b,4
.cr:    srl d
        rr e
        djnz .cr
        add hl,de
.lp:    ld (out_a),hl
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
leadenv:                        ; the piano in the pub: hard, and soon gone
        db 15,14,13,13,12,11,11,10,10,9,9,9,8,8,8,7,7,7,7,6,6,6,6,6
        db 5,5,5,5,5,5,4,4,4,4,4,4,4,3,3,3,3,3,3,3,3,2,2,2
chordenv: db 11,11,10,10,9,8,7,6,5,4,3,2
bassenv: db 13,13,13,13,12,12,12,12,11,11,11,10,10,10,9,9,9,8,8,8,7,7,7,6

; ===========================================================================
;  The title page. Carry set: ESC, back to BASIC.
; ===========================================================================
title:  call no_sprites
        call frame
        call wipe
        ld hl,T_STAGE*32        ; the stage goes where the shop was
        call setw
        ld hl,g_stage
        ld bc,N_STAGE*32
        call copy
        ld a,1                  ; night: dark blue for the sky, and the border
        ld c,FLOORREG
        call setreg
        ld a,1
        ld c,SKYREG
        call setreg
        ld a,8
        ld c,1
        call setreg
        call draw_stage
        ld hl,titletext
        call texts
        ld bc,&1611
        ld hl,best
        call number
        ld a,S_TITLE
        call song
        ld a,255
        ld (ctrl),a             ; a key still down does not count
.up:    call frame
        call escape
        jr z,.up
.loop:  call frame
        call bulbs
        call neon
        call .act
        ld a,(clock)
        and 63
        ld de,t_press
        jr z,.put
        cp 44
        ld de,t_nopress
        jr nz,.key
.put:   ld bc,&0E06
        call printa
.key:   call random
        call controls
        call escape
        jr z,.esc
        ld a,(fired)
        or a
        jr z,.loop
        call .leave
        or a
        ret
.esc:   call .leave
        scf
        ret
.leave: xor a                   ; black is black again
        ld c,SKYREG
        call setreg
        jp no_sound
; The cook comes up behind the window, looks round, and is gone again; and
; people come round the corner, three at a time, and go in at the door.
.act:   ld iy,sprites
        ld a,(clock)
        ld b,a
        cp 128                  ; 0-31 up, 32-95 there, 96-127 down
        jr nc,.nocook
        cp 32
        jr c,.rise
        cp 96
        jr c,.there
        cpl
        and 31
        jr .rise
.there: ld a,31
.rise:  ld c,a
        ld a,150                ; behind the wall, 31 lines further up
        sub c
        ld d,a
        ld e,60
        ld a,b                  ; left, front, right
        rrca
        rrca
        rrca
        rrca
        and 3
        ld bc,P_CHEAD*256
        ld l,P_CBODY+4
        jr z,.cook
        ld b,P_CHEAD+1
        dec a
        jr z,.cook
        ld b,P_CHEAD
        ld c,2
        dec a
        jr z,.cook
        ld bc,(P_CHEAD+1)*256
.cook:  call spr
        ld a,d
        add a,16
        ld d,a
        cp 145                  ; not under the pavement
        jr nc,.nobody
        ld b,l
        ld c,0
        call spr
        jr .queue
.nocook:
        call nospr
.nobody: call nospr
.queue: ld a,(clock)
        neg                     ; to the left
        ld e,a
        ld b,3
.q:     push bc
        push de
        ld a,e
        cp 148                  ; through the door
        jr c,.away
        cp 241
        jr nc,.away
        ld a,(clock+1)          ; other people every time
        add a,b
        add a,b
        and 3
        ld c,a
        ld a,b
        dec a
        add a,c
        add a,P_HEAD
        ld b,a
        ld a,c
        add a,a
        add a,P_BODY
        ld l,a
        ld a,(clock)
        rrca
        rrca
        rrca
        and 1
        add a,l
        ld l,a
        ld c,0
        ld d,136
        call person
        jr .nq
.away:  call nospr
        call nospr
.nq:    pop de
        ld a,e
        add a,27
        ld e,a
        pop bc
        djnz .q
        ret

; One letter of the neon is loose: off, on, off, and on again.
neon:   ld a,(clock)
        and 127
        ld hl,g_dark
        cp 70
        jr z,.go
        cp 78
        jr z,.go
        ld hl,g_stage+FLICK*32
        cp 74
        jr z,.go
        cp 92
        ret nz
.go:    push hl
        ld hl,(T_STAGE+FLICK)*32
        call setw
        pop hl
        ld bc,N_FLICK*32
        jp copy

; ===========================================================================
;  A game
; ===========================================================================
play:   ld hl,score
        ld b,score_end-score
.z:     ld (hl),0
        inc hl
        djnz .z
        ld a,3
        ld (stars),a
        ld a,2
        ld (scraps),a
.day:   call day_card
        ret c
        call new_day
.loop:  call frame
        call controls
        call escape
        ret z
        call pause
        call cook
        call touch
        call pans
        call gulls
        call customers
        call hatches
        call spawn
        call scrap
        call hurry
        call show
        ld a,(stars)
        or a
        jr z,.over
        ld a,(todo)
        or a
        jr nz,.loop
        ld hl,ending            ; a moment for the last one
        inc (hl)
        ld a,(hl)
        cp 60
        jr c,.loop
        call day_done
        ret c
        ld hl,day
        inc (hl)
        ld a,(hl)
        cp 5
        jr c,.day
        ld (hl),0               ; Monday again, and everybody in more of a hurry
        ld hl,week
        inc (hl)
        ld a,(stars)            ; and a star for getting through Friday
        cp 5
        jr nc,.day
        inc a
        ld (stars),a
        jr .day
.over:  call no_sound
        ld a,S_OVER
        call song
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
.no:    call no_sprites
        ld hl,t_over
        call texts
        ld b,240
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

; ---- the card before the day. Carry: ESC ----
day_card:
        call no_sprites
        call no_sound
        call frame
        call wipe
        ld a,1
        ld c,FLOORREG
        call setreg
        xor a
        ld c,1
        call setreg
        call day_name
        ld bc,&070B
        call printa
        ld hl,t_card
        call texts
        ld a,(week)
        inc a
        ld bc,&0912
        call print2
        call day_data
        ld (dayptr),hl
        ld a,(week)             ; two more for every week
        add a,a
        add a,(hl)
        cp 99
        jr c,.n
        ld a,99
.n:     ld (todo),a
        ld (tocome),a
        ld bc,&0B09
        call print2
        ld a,(day)              ; what is new today
        add a,a
        ld e,a
        ld d,0
        ld hl,tips
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ld bc,&0F02
        call print
        ld a,(day)
        add a,S_DAY0
        call song
        ld b,150
.w:     push bc
        call frame
        call controls
        call escape
        pop bc
        jr nz,.go
        scf
        ret
.go:    ld a,(fired)
        or a
        ret nz
        djnz .w
        or a
        ret

day_name:                       ; DE = its name
        ld a,(day)
        ld e,a
        add a,a
        add a,a
        add a,a
        add a,e
        add a,e                 ; x 10
        ld e,a
        ld d,0
        ld hl,daynames
        add hl,de
        ex de,hl
        ret
day_data:                       ; HL = its 11 bytes
        ld a,(day)
        ld e,a
        add a,a
        add a,a
        add a,e
        add a,a
        add a,e                 ; x 11
        ld e,a
        ld d,0
        ld hl,g_days
        add hl,de
        ret

; ---- a new day ----
new_day:
        call no_sprites
        call frame
        call wipe
        ld hl,T_FRONT*32        ; the shop goes where the stage was
        call setw
        ld hl,g_shop
        ld bc,N_SHOP*32
        call copy
        ld a,(day)              ; the floor gets darker through the week
        ld e,a
        ld d,0
        ld hl,floors
        add hl,de
        ld a,(hl)
        ld c,FLOORREG
        call setreg
        ld hl,shopvars
        ld de,shopvars+1
        ld bc,shopend-shopvars-1
        ld (hl),0
        ldir
        ld a,56
        ld (px),a
        ld a,60
        ld (py),a
        ld a,3
        ld (pdir),a
        ld a,30
        ld (spawnT),a
        ld a,20
        ld (gullT),a
        ld hl,(dayptr)          ; the pace, week by week, up to the fourth
        inc hl
        ld a,(week)
        cp 4
        jr c,.wk
        ld a,3
.wk:    ld b,a
        add a,a
        add a,a
        ld c,a                  ; 4 a week
        ld a,(hl)
        sub c
        sub c
        sub c
        ld (pace),a
        inc hl
        ld a,(hl)
        sub c
        ld (patient),a
        ld hl,MAP+64            ; the awning
        call setw
        ld b,16
.aw:    ld a,T_AWNING
        call .put
        ld a,T_AWNING+1
        call .put
        djnz .aw
        xor a
.hatch: push af
        call draw_hatch
        pop af
        inc a
        cp 4
        jr c,.hatch
        ld hl,t_top
        call texts
        call day_name
        ld bc,&001D
        call place
        call setw
        ld b,3
        ld hl,T_COLOUR-33
.dn:    ld a,(de)
        inc de
        call putc
        djnz .dn
        call show_score
        call show_best
        call show_tray
        call show_todo
        call show_scraps
        jp show_stars
.put:   out (VDATA),a
        xor a
        nop
        nop
        out (VDATA),a
        ret
floors: db &01,&05,&11,&04,&10

; Hatch A: the pan, the floor, the counter and the shop.
draw_hatch:
        ld (thelane),a
        call row_of
        ld b,a
        ld a,(thelane)
        add a,a
        add a,a
        add a,a
        ld e,a                  ; 8 tiles for every pan
        ld a,e
        add a,T_COOK
        ld d,a
        call .four              ; what is in it: two rows
        inc b
        call .four
        inc b
        ld a,e
        add a,T_FRONT
        ld d,a
        call .four              ; and the front with the name
        inc b
        call .four
        inc b
        ld c,0                  ; tiles under it
        call place
        call setw
        ld d,4
.w:     ld a,T_WALL
        call new_day.put
        dec d
        jr nz,.w
        ld a,(thelane)
        call row_of
        ld b,a
        ld c,5
.floor: push bc                 ; the floor, five rows of eight
        ld c,4
        call place
        call setw
        ld c,8
.f:     ld a,b
        add a,c
        and 1
        add a,T_FLOOR
        call new_day.put
        dec c
        jr nz,.f
        ld e,T_BOARD            ; the counter
        ld d,4
        call .run
        ld e,T_HALL             ; the shop
        ld d,16
        call .run
        pop bc
        inc b
        dec c
        jr nz,.floor
        dec b                   ; the rail between the queues
        ld c,16
        call place
        call setw
        ld b,8
.rail:  ld a,T_POST
        call new_day.put
        ld a,T_RAIL
        call new_day.put
        djnz .rail
        ld a,(thelane)
        call draw_pan
        ld a,(thelane)
        jp draw_order
.run:   ld a,e
        call new_day.put
        dec d
        jr nz,.run
        ret
.four:  ld c,0
        call place
        call setw
        ld c,4
.t:     ld a,d
        inc d
        call new_day.put
        dec c
        jr nz,.t
        ret

; A = the first row of hatch A.
row_of: ld l,a
        add a,a
        add a,a
        add a,l
        add a,2
        ret
; IY = hatch A, IX = pan A. Keep the rest.
lane_iy:
        push de
        add a,a
        add a,a
        ld e,a
        ld d,0
        ld iy,lanes
        add iy,de
        pop de
        ret
pan_ix: push de
        add a,a
        add a,a
        ld e,a
        ld d,0
        ld ix,panlist
        add ix,de
        pop de
        ret

; ===========================================================================
;  The cook
; ===========================================================================
cook:   xor a
        ld (walking),a
        ld a,(dirs)
        ld c,a
        ld hl,py
        bit 0,c
        jr z,.nu
        ld a,(hl)
        cp TOP+1
        jr c,.nu
        dec (hl)
        dec (hl)
        ld b,2
        call .turn
.nu:    bit 1,c
        jr z,.nd
        ld a,(hl)
        cp BOTTOM
        jr nc,.nd
        inc (hl)
        inc (hl)
        ld b,3
        call .turn
.nd:    ld hl,px
        bit 2,c
        jr z,.nl
        ld b,0
        call .look
        ld a,(hl)
        cp LEFT+1
        jr c,.nl
        dec (hl)
        dec (hl)
        call .turn
.nl:    bit 3,c
        ret z
        ld b,1
        call .look
        ld a,(hl)
        cp RIGHT
        ret nc
        inc (hl)
        inc (hl)
.turn:  ld a,1
        ld (walking),a
.look:  ld a,b
        ld (pdir),a
        ret

; Which hatch is he at? A = 0-3.
at_lane:
        ld a,(py)               ; 16-39 is 0, 40-79 is 1 ...
        ld b,255
.l:     inc b
        sub 40
        jr nc,.l
        ld a,b
        ret

; Against the pans or against the counter: that is all there is to it.
touch:  ld a,(clock)
        and 3
        ret nz
        ld a,(px)
        cp LEFT
        jr z,.pan
        cp RIGHT
        ret nz
        call at_lane
        jp serve
.pan:   call at_lane
        ld c,a
        ld a,(gull)             ; a gull goes first
        dec a
        cp c
        jp z,shoo
        ld a,c
        call pan_ix
        ld a,(ix+S_ST)
        or a
        jr z,.fill
        dec a
        ret z                   ; still cooking
        dec a
        jr z,.take
        dec (ix+S_N)            ; burnt: scrape it out
        ld hl,x_scrape
        jr nz,.done
        ld (ix+S_ST),0
        jr .done
.fill:  ld (ix+S_ST),1
        ld a,c
        call times
        ld a,(hl)
        ld (ix+S_TIM),a
        ld hl,x_drop
        jr .done
.take:  ld b,c                  ; one of everything on the tray
        call bit_of
        ld b,a
        ld a,(tray)
        and b
        ret nz
        ld a,(tray)
        or b
        ld (tray),a
        ld hl,x_take
        dec (ix+S_N)
        jr nz,.some
        ld (ix+S_ST),0
.some:  push bc
        call play_b
        call show_tray
        pop bc
        ld a,c
        jp draw_pan
.done:  push bc
        call play_b
        pop bc
        ld a,c
        jp draw_pan

; A = 1, 2, 4, 8 for B = 0-3.
bit_of: ld a,1
        inc b
        jr .e
.l:     add a,a
.e:     djnz .l
        ret
; HL = [to cook][stays good][portions] of pan A, in steps of 16 frames
times:  ld e,a
        add a,a
        add a,e
        ld e,a
        ld d,0
        ld hl,.t
        add hl,de
        ret
.t:     db 14,32,3, 11,30,4, 16,50,4, 18,40,3

; ===========================================================================
;  The pans: every four frames one of them
; ===========================================================================
pans:   ld a,(clock)
        ld c,a
        and 3
        cp 2
        ret nz
        ld a,c
        rrca
        rrca
        and 3
        ld c,a
        call pan_ix
        ld a,(ix+S_ST)
        or a
        ret z
        cp 3
        ret z
        dec (ix+S_TIM)
        jr nz,.draw
        inc (ix+S_ST)
        cp 1
        jr nz,.burnt
        ld a,c                  ; ready!
        call times
        inc hl
        ld a,(hl)
        ld (ix+S_TIM),a
        inc hl
        ld a,(hl)
        ld (ix+S_N),a
        ld hl,x_ding
        jr .snd
.burnt: ld (ix+S_N),5
        ld hl,x_burnt
.snd:   push bc
        call play_a
        pop bc
.draw:  ld a,c
; Draw what is in pan A, and how many portions.
draw_pan:
        ld (thepan),a
        call pan_ix
        ld a,(ix+S_ST)
        ld b,0
        or a
        jr z,.p
        inc b
        dec a
        jr nz,.r
        ld a,(clock)            ; it bubbles
        and 16
        jr z,.p
        inc b
        jr .p
.r:     ld b,3
        dec a
        jr z,.good
        inc b
        jr .p
.good:  ld a,(ix+S_TIM)         ; nearly too late: it blinks
        cp 9
        jr nc,.p
        rrca
        jr nc,.p
        inc b
.p:     ld a,(thepan)           ; picture = pan x 5 + B, 256 bytes each
        ld e,a
        add a,a
        add a,a
        add a,e
        add a,b
        ld d,a
        ld e,0
        ld hl,g_cook
        add hl,de
        push hl
        ld a,(thepan)
        ld h,a                  ; tiles T_COOK + pan x 8
        ld l,0
        ld de,T_COOK*32
        add hl,de
        call setw
        pop hl
        ld bc,256
        call copy
        ld a,(thepan)
        call row_of
        add a,4
        ld b,a
        ld c,0
        call place
        call setw
        ld e,(ix+S_N)
        ld a,(ix+S_ST)
        cp 2
        jr z,.pips
        ld e,0
.pips:  ld b,4
.pip:   ld a,T_WALL
        dec e
        bit 7,e
        jr nz,.w
        ld a,T_PIP
.w:     call new_day.put
        djnz .pip
        ret

; ===========================================================================
;  Gulls: from Thursday on. One sits down at something that is ready and eats
;  it, until you come and chase it away.
; ===========================================================================
gulls:  ld a,(clock)
        and 15
        cp 5
        ret nz
        ld a,(week)
        or a
        jr nz,.on
        ld a,(day)
        cp 3
        ret c
.on:    ld a,(gull)
        or a
        jr nz,.here
        ld hl,gullT
        dec (hl)
        ret nz
        inc (hl)                ; nothing ready? then try again
        call random
        and 3
        ld c,a
        call pan_ix
        ld a,(ix+S_ST)
        cp 2
        ret nz
        ld (hl),6
        ld a,c
        inc a
        ld (gull),a
        ld hl,x_gull
        call play_a
        jr .draw
.here:  dec a
        ld c,a
        call pan_ix
        ld a,(ix+S_ST)
        cp 2
        jr nz,gone
        ld hl,gullT
        dec (hl)
        jr nz,.draw
        ld (hl),6
        dec (ix+S_N)
        jr nz,.more
        ld (ix+S_ST),0
        call gone
        ld a,c
        jp draw_pan
.more:  ld a,c
        push bc
        call draw_pan
        pop bc
.draw:  ld a,(gull)             ; it flaps
        dec a
        call row_of
        ld b,a
        ld c,2
        ld a,(clock)
        and 16
        ld d,T_GULL
        jr z,.q
        ld d,T_GULL+4
.q:     jp quad

shoo:   ld hl,x_shoo            ; C = the pan
        push bc
        call play_a
        ld de,5
        call add_score
        pop bc
; The gull at pan C is gone: the right half of the pan comes back.
gone:   xor a
        ld (gull),a
        call random
        and 31
        add a,16
        ld (gullT),a
        ld a,c
        call row_of
        ld b,a
        ld a,c
        add a,a
        add a,a
        add a,a
        add a,T_COOK+2
        ld d,a
        call .r
        inc b
        inc d
        inc d
.r:     push bc
        ld c,2
        call place
        call setw
        pop bc
        ld a,d
        inc d
        call new_day.put
        ld a,d
        inc d
        jp new_day.put

; ===========================================================================
;  The people
; ===========================================================================
customers:
        ld ix,people
        ld c,0
.l:     ld b,3
.s:     push bc
        call .one
        pop bc
        ld de,C_SIZE
        add ix,de
        djnz .s
        inc c
        ld a,c
        cp 4
        jr c,.l
        ret
.one:   ld a,(ix+C_ST)
        or a
        ret z
        dec a
        jr nz,.leave
        ld a,(ix+C_POS)         ; 28 pixels for everybody
        ld e,a
        add a,a
        add a,a
        add a,a
        sub e
        add a,a
        add a,a
        add a,QUEUE
        cp (ix+C_X)
        jr z,.there
        dec (ix+C_X)
        ret
.there: ld a,(ix+C_POS)
        or a
        ret nz
        ld a,c
        call lane_iy
        ld a,(iy+L_ON)
        or a
        ret nz
        ld (iy+L_ON),1          ; at the counter: this is what he wants
        ld a,(ix+C_ORD)
        ld (iy+L_ORD),a
        ld (iy+L_PAT),FULL
        ld a,(patient)
        ld (iy+L_TIM),a
        ld a,c
        push bc
        call draw_order
        pop bc
        ld a,c
        jp draw_bar
.leave: ld a,(ix+C_X)
        add a,2
        ld (ix+C_X),a
        cp 254
        ret c
        ld (ix+C_ST),0
        ret

; The first in queue C goes: A = 2 happy, 3 cross. The others move up.
front_goes:
        push af
        call queue_ix
        pop af
        ld e,a
        ld b,3
.s:     ld a,(ix+C_ST)
        dec a
        jr nz,.n
        ld a,(ix+C_POS)
        or a
        jr z,.him
        dec (ix+C_POS)
        jr .n
.him:   ld (ix+C_ST),e
.n:     push de
        ld de,C_SIZE
        add ix,de
        pop de
        djnz .s
        ld hl,todo
        dec (hl)
        push bc
        call show_todo
        pop bc
        ret
queue_ix:                       ; IX = the three of queue C
        ld a,c
        add a,a
        add a,c
        add a,a
        add a,a
        add a,a                 ; x 24
        ld e,a
        ld d,0
        ld ix,people
        add ix,de
        ret

; Somebody comes in, if there is room.
spawn:  ld hl,spawnT
        dec (hl)
        ret nz
        ld (hl),25
        ld a,(tocome)
        or a
        ret z
        call random             ; any queue; if it is full, the next one
        and 3
        ld c,a
        ld b,4
.q:     push bc
        call queue_ix
        ld b,3
        ld d,0                  ; D = how many are waiting
.c:     ld a,(ix+C_ST)
        dec a
        jr nz,.nw
        inc d
.nw:    push de
        ld de,C_SIZE
        add ix,de
        pop de
        djnz .c
        ld a,d
        ld (waiting),a
        call queue_ix
        ld b,3
.f:     ld a,(ix+C_ST)
        or a
        jr z,.in
        ld de,C_SIZE
        add ix,de
        djnz .f
        pop bc
        ld a,c
        inc a
        and 3
        ld c,a
        djnz .q
        ret
.in:    pop bc
        ld (ix+C_ST),1
        ld (ix+C_X),255
        ld a,(waiting)
        ld (ix+C_POS),a
.h:     call random             ; one of six heads
        and 7
        cp 6
        jr nc,.h
        ld (ix+C_HEAD),a
        call random
        and 3
        ld (ix+C_BODY),a
        call random
        and 7
        add a,3
        ld e,a
        ld d,0
        ld hl,(dayptr)
        add hl,de
        ld a,(hl)
        ld (ix+C_ORD),a
        ld hl,tocome
        dec (hl)
        ld a,(pace)
        ld (spawnT),a
        ret

; ===========================================================================
;  The counter
; ===========================================================================
; What is on the tray and on the order of hatch A goes over the counter.
serve:  ld c,a
        call lane_iy
        ld a,(iy+L_ON)
        cp 1
        ret nz
        ld a,(tray)
        and (iy+L_ORD)
        ret z
        ld b,a
        ld a,(tray)
        xor b
        ld (tray),a
        ld a,(iy+L_ORD)
        xor b
        ld (iy+L_ORD),a
        ld d,0                  ; 20 points for each
.n:     srl b
        jr nc,.z
        inc d
        inc d
.z:     jr nz,.n
        ld e,d
        ld d,0
        push bc
        call add_score
        call show_tray
        pop bc
        ld a,(iy+L_ORD)
        or a
        ld hl,x_hand
        jr nz,.more
        ld a,(iy+L_PAT)         ; and a tip for being quick: 10 to 90
        rrca
        rrca
        and 15
        inc a
        ld e,a
        ld d,0
        push bc
        call add_score
        pop bc
        ld (iy+L_ON),45
        ld (iy+L_PAT),0
        ld a,2
        push iy
        call front_goes
        pop iy
        ld hl,x_till
        push bc
        call play_b
        pop bc
        ld e,T_ICON+16          ; the coin
        jr message
.more:  push bc
        call play_b
        pop bc
        ld a,c
        jr draw_order

; A picture in the middle of the board of hatch C: from tile E.
message:
        push de
        push bc
        ld a,c
        call draw_order.clear
        pop bc
        pop de
        push bc
        ld a,c
        call row_of
        inc a
        ld b,a
        ld c,13
        ld d,e
        call quad
        pop bc
        ld a,c
        jr draw_bar

; What hatch A still wants, everything in its own place.
draw_order:
        push af
        call lane_iy
        pop af
        ld e,(iy+L_ORD)
        jr .go
.clear: ld e,0
.go:    call row_of
        ld b,a
        ld c,12
        ld d,T_ICON
        call .two
        inc b
        inc b
.two:   call .one
        inc c
        inc c
        call .one
        dec c
        dec c
        ret
.one:   rr e
        jr nc,.none
        jp quad                 ; D goes on by itself
.none:  push de
        call .blank
        inc b
        call .blank
        dec b
        pop de
        inc d
        inc d
        inc d
        inc d
        ret
.blank: call place
        call setw
        ld a,T_BOARD
        call new_day.put
        ld a,T_BOARD
        jp new_day.put

; The patience of hatch A: green, and red when it is nearly gone.
draw_bar:
        push af
        call lane_iy
        pop af
        call row_of
        add a,4
        ld b,a
        ld c,12
        call place
        call setw
        ld c,(iy+L_PAT)
        ld e,T_BAR
        ld a,c
        cp 10
        jr nc,.g
        ld e,T_BAR+5
.g:     ld b,4
.t:     ld a,c
        cp 8
        jr c,.p
        ld a,8
.p:     ld d,a
        srl a
        add a,e
        call new_day.put
        ld a,c
        sub d
        ld c,a
        djnz .t
        ret

; The patience runs, and the messages go.
hatches:
        ld c,0
.l:     push bc
        call .one
        pop bc
        inc c
        ld a,c
        cp 4
        jr c,.l
        ret
.one:   ld a,c
        call lane_iy
        ld a,(iy+L_ON)
        or a
        ret z
        dec a
        jr z,.wait
        ld (iy+L_ON),a
        cp 1
        ret nz
        ld (iy+L_ON),0
        ld (iy+L_ORD),0
        ld a,c
        jp draw_order
.wait:  dec (iy+L_TIM)
        ret nz
        ld a,(patient)
        ld (iy+L_TIM),a
        dec (iy+L_PAT)
        jr z,.cross
        ld a,(iy+L_PAT)
        cp 7
        ld hl,x_tick
        push bc
        call c,play_a
        pop bc
        ld a,c
        jp draw_bar
.cross: ld (iy+L_ON),60         ; that is it: a star less
        ld a,3
        push iy
        call front_goes
        pop iy
        ld hl,x_huff
        push bc
        call play_a
        ld hl,stars
        dec (hl)
        call show_stars
        pop bc
        ld e,T_ICON+20          ; !
        jp message

; Fire: free scraps for everybody who waits. Nobody can be cross then.
scrap:  ld a,(fired)
        or a
        ret z
        ld hl,scraps
        ld a,(hl)
        or a
        ret z
        dec (hl)
        ld hl,x_scraps
        call play_b
        call show_scraps
        ld c,0
.l:     ld a,c
        call lane_iy
        ld a,(iy+L_ON)
        dec a
        jr nz,.n
        ld (iy+L_PAT),FULL
        push bc
        ld a,c
        call draw_bar
        pop bc
.n:     inc c
        ld a,c
        cp 4
        jr c,.l
        ret

; The band hears it when somebody is running out of patience.
hurry:  ld hl,(songtop)
        dec hl
        ld b,(hl)
        ld iy,lanes
        ld de,4
        ld c,4
.l:     ld a,(iy+L_ON)
        dec a
        jr nz,.n
        ld a,(iy+L_PAT)
        cp 10
        jr nc,.n
        dec b
        jr .set
.n:     add iy,de
        dec c
        jr nz,.l
.set:   ld a,b
        ld (tempo),a
        ret

; ===========================================================================
;  Everybody on the screen
; ===========================================================================
show:   ld iy,sprites
        ld a,(px)
        ld e,a
        ld a,(py)
        ld d,a
        ld a,(clock)            ; the step
        rrca
        rrca
        and 1
        ld h,a
        ld a,(walking)
        and h
        ld h,a
        ld c,0
        ld a,(pdir)             ; 0 left, 1 right, 2 up, 3 down
        cp 2
        jr nc,.updown
        or a
        jr z,.side
        ld c,2                  ; to the right: mirrored
.side:  ld l,P_CBODY
        ld a,(tray)
        or a
        jr z,.empty
        ld l,P_CBODY+2          ; with something on the tray
.empty: ld b,P_CHEAD
        jr .cook
.updown:
        ld b,P_CHEAD+2
        ld l,P_CBODY+6
        jr z,.cook
        dec b
        dec l
        dec l
.cook:  ld a,l
        add a,h
        ld l,a
        call person
        ld ix,people
        ld c,0
.l:     ld b,3
.s:     push bc
        call .one
        pop bc
        ld de,C_SIZE
        add ix,de
        djnz .s
        inc c
        ld a,c
        cp 4
        jr c,.l
        ret
.one:   ld a,(ix+C_ST)
        or a
        jr nz,.yes
        call nospr
        jp nospr
.yes:   ld a,c                  ; y = 20 + 40 x queue
        add a,a
        add a,a
        add a,c
        add a,a
        add a,a
        add a,a
        add a,20
        ld d,a
        ld e,(ix+C_X)
        ld b,P_HEAD
        ld h,0                  ; H = 1: he walks
        ld a,(ix+C_ST)
        cp 2
        jr nc,.off
        ld a,(ix+C_POS)
        ld l,a
        add a,a
        add a,a
        add a,a
        sub l
        add a,a
        add a,a
        add a,QUEUE
        cp e
        jr nz,.walks
        ld a,l
        or a
        jr nz,.stand
        push iy
        ld a,c                  ; at the counter: how cross is he?
        call lane_iy
        ld a,(iy+L_ON)
        ld l,(iy+L_PAT)
        pop iy
        dec a
        jr nz,.stand
        ld a,l
        cp 10
        jr nc,.stand
        ld b,P_CROSS
        ld a,(clock)            ; he taps his foot
        and 4
        jr z,.stand
        inc h
.stand: ld c,0
        jr .put
.walks: ld c,0
        jr .step
.off:   jr z,.happy
        ld b,P_CROSS
.happy: ld c,2                  ; to the right
.step:  ld a,(clock)
        rrca
        rrca
        rrca
        and 1
        ld h,a
.put:   ld a,(ix+C_BODY)
        add a,a
        add a,h
        add a,P_BODY
        ld l,a
        ld a,(ix+C_HEAD)
        add a,b
        ld b,a
        jp person

; ===========================================================================
;  The end of a day: all 32 sprites. Carry: ESC.
; ===========================================================================
day_done:
        call no_sprites
        call frame
        call wipe
        call no_sound
        ld a,S_WON
        call song
        call day_name
        ld bc,&010B
        call printa
        ld hl,t_done
        call texts
        ld a,(stars)            ; 100 for every star
        ld b,a
        xor a
.b:     add a,&10
        djnz .b
        ld e,a
        ld d,0
        call add_score.quiet
        ld bc,&0412
        ld hl,score
        call number
        ld hl,scraps            ; and new scraps
        ld a,(hl)
        cp 5
        jr nc,.full
        inc (hl)
.full:  ld b,250
.w:     push bc
        call .dance
        call frame
        call controls
        call escape
        pop bc
        jr nz,.go
        scf
        ret
.go:    ld a,b
        cp 190
        jr nc,.on
        ld a,(fired)
        or a
        ret nz
.on:    djnz .w
        or a
        ret
; Sixteen people, four on a line.
.dance: ld iy,sprites
        ld c,0
.p:     push bc
        ld a,c                  ; x = 40 + 48 x column, y = 48 + 34 x row
        and 3
        ld e,a
        add a,a
        add a,e
        add a,a
        add a,a
        add a,a
        add a,a
        add a,48
        ld e,a
        ld a,c
        rrca
        rrca
        and 3
        ld d,a
        add a,a
        add a,a
        add a,a
        add a,a
        add a,d
        add a,a
        add a,50
        ld d,a
        ld a,(clock)
        rrca
        rrca
        rrca
        add a,c
        ld h,a                  ; they turn, and jump by turns
        bit 0,a
        jr z,.nj
        dec d
        dec d
.nj:    ld a,c
.six:   sub 6
        jr nc,.six
        add a,6+P_HEAD
        ld b,a
        ld a,h
        and 1
        ld l,a
        ld a,c
        and 3
        add a,a
        add a,l
        add a,P_BODY
        ld l,a
        ld a,h
        and 2
        ld c,a
        call person
        pop bc
        inc c
        ld a,c
        cp 16
        jr c,.p
        ret

; ===========================================================================
;  Score and the rest of the figures
; ===========================================================================
; Add DE tens of points (BCD). A star at 10,000, once.
add_score:
        call .quiet
        ld bc,&0005
        ld hl,score
        jp number
.quiet: ld hl,score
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
        ret nz
        ld a,(score+1)
        cp &10
        ret c
        ld a,1
        ld (extra),a
        ld hl,stars
        ld a,(hl)
        cp 5
        ret nc
        inc (hl)
        ld hl,x_extra
        call play_a
        ld a,(todo)             ; not on the page at the end of the day
        or a
        ret z
        jp show_stars
show_score:
        ld bc,&0005
        ld hl,score
        jp number
show_best:
        ld bc,&0011
        ld hl,best
        jp number
show_todo:
        ld a,(todo)
        ld bc,&1614
        jp print2
show_stars:
        ld a,(stars)
        ld bc,&161A
        ld e,T_STAR
        jr five
show_scraps:
        ld a,(scraps)
        ld bc,&171A
        ld e,T_SCRAP
five:   ld d,a                  ; D times tile E, and empty places up to five
        call place
        call setw
        ld b,5
.l:     xor a
        dec d
        bit 7,d
        jr nz,.p
        ld a,e
.p:     call new_day.put
        djnz .l
        ret
show_tray:
        ld a,(tray)
        ld e,a
        ld bc,&1605
        ld d,T_ICON
.l:     push bc
        call draw_order.one
        pop bc
        inc c
        inc c
        ld a,c
        cp 13
        jr c,.l
        ret

daynames:
        db "MONDAY   ",0,"TUESDAY  ",0,"WEDNESDAY",0,"THURSDAY ",0,"FRIDAY   ",0
titletext:
        db 0,131,"MANCHESTER MAGIC PRESENTS",0
        db 11,5,"AT A PAN: COOK OR TAKE",0
        db 12,5,"AT THE COUNTER: SERVE",0
        db 22,12,"BEST",0
        db 23,3,"(C) 1985 MANCHESTER MAGIC",0
        db 255
t_press:   db "PRESS FIRE TO START",0
t_nopress: db "                   ",0
t_top:  db 0,0,"SCORE        BEST",0, 22,0,"TRAY",0, 22,142,"QUEUE",0, 23,142,"SCRAPS: FIRE",0, 255
t_card: db 9,13,"WEEK",0, 11,12,"HUNGRY PEOPLE",0, 255
t_done: db 1,20,"IS DONE",0, 4,9,"TAKINGS",0, 255
t_over: db 11,133,"                      ",0, 12,133," THE SHOP IS CLOSED.  ",0, 13,133,"   NO STARS ARE LEFT. ",0, 14,133,"                      ",0, 255
tips:   dw .mon,.tue,.wed,.thu,.fri
.mon:   db "FISH AND CHIPS. MIND THE PANS",0
.tue:   db "MUSHY PEAS ON THE MENU TODAY",0
.wed:   db "WEDNESDAY IS PIE DAY",0
.thu:   db "THE GULLS HAVE FOUND US!",0
.fri:   db "FRIDAY NIGHT. GOOD LUCK, LOVE",0

        include "../magic/stage.asm"
        include "gfx.inc"

; ===========================================================================
;  Variables (not on the tape)
; ===========================================================================
V       equ &F400
oldsp   equ V
oldi    equ V+2
best    equ V+8                 ; 3 bytes, tens of points in BCD
clock   equ V+15                ; 2
newframe equ V+17
seed    equ V+18                ; 2
ctrl    equ V+21
fired   equ V+22
dirs    equ V+23
thelane equ V+24
thepan  equ V+25
waiting equ V+26
dayptr  equ V+28                ; 2
pace    equ V+30
patient equ V+31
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
stars   equ V+131
scraps  equ V+132
day     equ V+133               ; 0-4
week    equ V+134
extra   equ V+135
score_end equ V+136
todo    equ V+136               ; customers still to be dealt with
tocome  equ V+137               ; and still outside
; one day
shopvars equ V+144
px      equ V+144
py      equ V+145
pdir    equ V+146
walking equ V+147
tray    equ V+148
spawnT  equ V+149
gull    equ V+150               ; 0, or 1 + the pan
gullT   equ V+151
ending  equ V+152
panlist equ V+160               ; 4 x 4
lanes   equ V+176               ; 4 x 4
people  equ V+192               ; 4 x 3 x 8
shopend equ V+288
NSPR    equ 32
sprites equ V+&140
