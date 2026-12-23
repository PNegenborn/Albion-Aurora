; ===========================================================================
;  SHIP CANAL
;  (C) 1985 Manchester Magic
;
;  All machine code; BASIC only loads it (loader.bas).
;
;  A steamer from the Mersey to Manchester, seen from the side. She has no
;  brakes, only a telegraph: astern, stop, slow, half and full. Whistle for the
;  swing bridges and for whoever is in the way, hook barrels aboard, take in
;  coal, and in the lock let the water in yourself.
;
;  IRIS shows four sprites on a line. The steamer is three of them, so one
;  thing at a time comes floating down. The land scrolls between line 16 and
;  line 159; the sky has five colours in one palette register.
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
SKYREG  equ 19                  ; palette register 3

        org &5400

start:  di
        ld (oldsp),sp
        ld a,i
        ld (oldi),a
        call no_sound
        ld hl,V+8               ; all variables 0
        ld de,V+9
        ld bc,&1F0
        ld (hl),0
        ldir
        ld a,255
        ld (lines),a
        ld hl,lines
        ld (lineptr),hl
        ld a,15
        out (VREG),a
        in a,(VVAL)
        ld (rev),a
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
;  Interrupts. Per frame: the clock. Per line, from a table of [line]
;  [register][value]: the canal scrolls and the figures do not, and the sky
;  changes colour on its way down.
; ===========================================================================
interrupt:
        push af
        push hl
        in a,(VCTRL)
        rlca
        jr c,.frame
        push bc
        ld hl,(lineptr)
        ld a,8                  ; one line early: now wait for the line itself
        out (VREG),a
        ld a,(hl)
        cp 255                  ; the table has just been switched off
        jr z,.none
        out (VVAL),a
        inc hl
        ld c,(hl)
        inc hl
        ld b,(hl)
        inc hl
        ld (lineptr),hl
        ld a,c
        out (VREG),a
.wait:  in a,(VCTRL)
        and &40
        jr z,.wait
        ld a,b
        out (VVAL),a
.none:  pop bc
        jr .next
.frame: ld hl,(clock)
        inc hl
        ld (clock),hl
        ld a,1
        ld (newframe),a
        ld hl,lines             ; from the top again
        ld (lineptr),hl
.next:  ld a,8
        out (VREG),a
        ld a,(hl)
        cp 255
        jr z,.last
        dec a
.last:  out (VVAL),a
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
        ld c,&11                ; the font in white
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
        ld c,&65                ; tiles, picture, both interrupts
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
print:  ld hl,T_FONT-33
        jr printhl
printa: ld hl,T_FONT-33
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
        ld hl,T_FONT-33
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
        ld hl,T_FONT-33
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
        call after_frame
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
        ld e,a
        ld a,(dirs)
        cpl
        and e
        ld (edge),a
        ld a,e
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
        ld a,(clock)            ; two reeds, not quite in tune
        and 2
        jr z,.reed
        ld d,0
        ld e,l
        srl e
        srl e
        srl e
        srl e
        srl e
        srl e
        inc e
        add hl,de
.reed:  ld (out_a),hl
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
leadenv:                        ; the bellows: they swell, and they hold
        db 11,13,14,14,14,13,13,13,13,12,12,12,12,12,12,11,11,11,11,11,11,11,11,10
        db 10,10,10,10,10,10,10,10,9,9,9,9,9,9,9,9,9,8,8,8,8,8,8,8
chordenv: db 10,11,10,9,8,7,6,5,4,3,2,1
bassenv: db 13,14,14,13,13,12,12,11,11,10,10,9,9,8,8,7,7,6,6,5,5,4,4,3

; ===========================================================================
;  The title page. Carry set: ESC, back to BASIC.
; ===========================================================================
title:  call flat
        ld hl,T_WORLD*32        ; the canal, and the letters in between
        call setw
        ld hl,g_world
        ld bc,N_WORLD*32
        call copy
        ld de,g_title
        ld b,N_TITLE
.let:   push bc
        ld a,(de)               ; where this tile goes
        inc de
        ld l,a
        ld h,0
        ld bc,T_WORLD
        add hl,bc
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        call setw
        ex de,hl
        ld bc,32
        call copy
        ex de,hl
        pop bc
        djnz .let
        ld hl,MAP
        call setw
        ld hl,g_titlemap
        ld bc,32*20
.map:   ld a,(hl)
        inc hl
        push hl
        ld l,a
        ld h,0
        dec a                   ; the water is in front of her
        cp W_BED
        jr nc,.beh
        ld h,8
.beh:   ld de,T_WORLD
        add hl,de
        ld a,l
        out (VDATA),a
        ld a,h
        nop
        out (VDATA),a
        pop hl
        dec bc
        ld a,b
        or c
        jr nz,.map
        ld hl,titletext
        call texts
        ld bc,&1610
        ld hl,best
        call number
        xor a
        ld (coaling),a
        ld (titleX),a
        ld a,S_TITLE
        call song
        ld hl,x_whistle         ; there she goes
        call play_a
        ld hl,x_whistle2
        call play_b
        ld a,255
        ld (ctrl),a             ; a key still down does not count
        call frame
        ld a,(t_lines+20)
        ld c,SKYREG
        call setreg
        ld hl,t_lines
        ld de,lines
        ld bc,22
        ldir
.up:    call .one
        call escape
        jr z,.up
.loop:  call .one
        ld a,(clock)
        and 63
        ld de,t_press
        jr z,.put
        cp 44
        ld de,t_nopress
        jr nz,.key
.put:   ld bc,&1506
        call print
.key:   call random
        call controls
        call escape
        scf
        jr z,.end
        ld a,(fired)
        or a
        jr z,.loop
        or a
.end:   push af
        call no_sound
        call flat
        ld hl,T_WORLD*32        ; the letters make room for the land again
        call setw
        ld hl,g_world
        ld bc,N_WORLD*32
        call copy
        pop af
        ret
; One frame: the land goes by under the letters, and she sails on the spot.
.one:   call frame
        ld a,(clock)
        rrca
        jr c,.still
        ld hl,titleX
        inc (hl)
.still: ld a,(titleX)
        ld c,a
        and 7                   ; the first IRIS cannot scroll by 7
        cp 7
        jr nz,.any
        ld a,(rev)
        dec a
        jr nz,.any
        dec c
.any:   ld a,c
        ld (lines+8),a
        ld iy,sprites
        ld a,(clock)
        rrca
        rrca
        rrca
        rrca
        rrca
        and 1
        ld d,a
        ld a,120
        sub d
        ld d,a
        ld e,104
        call ship_at
        jp puffs_at
; [line][register][value]: two skies, the land starts to move, three more skies
t_lines: db 23,SKYREG,&23, 47,SKYREG,&33, 63,6,0, 79,SKYREG,&38, 95,SKYREG,&3D, 159,6,0, 167,SKYREG,&12, 255

; An empty screen that does not scroll and has no split.
flat:   call no_sprites
        ld a,255
        ld (lines),a
        ld (pend),a
        xor a
        ld (rqn),a
        ld (hs),a
        ld (split),a
        call frame
        ld a,&65                ; the whole width
        ld c,0
        call setreg
        xor a
        ld c,6
        call setreg
        jp wipe

; ===========================================================================
;  A game
; ===========================================================================
play:   xor a
        ld (extra),a
        ld hl,score
        ld b,score_end-score
.z:     ld (hl),0
        inc hl
        djnz .z
        ld a,5
        ld (hull),a
        ld a,44
        ld (coal),a
.reach: call card
        ret c
        call begin
.loop:  call frame
        call controls
        call escape
        ret z
        call pause
        call sail
.one:   call bridges
        call floats
        call anglers
        call stage_coal
        call lock
        call seconds
        call message
        call show
        ld a,(hull)
        or a
        jp z,.sunk
        ld a,(time)
        or a
        jr z,.late
        ld a,(done)
        or a
        jr z,.loop
        call arrive
        ret c
        ld a,(reachno)          ; a harbour: Nell goes ashore
        or a
        call z,harbour
        ret c
        ld hl,reachno
        inc (hl)
        ld a,(hl)
        cp 5
        jr c,.reach
        ld (hl),0               ; and back for the next cargo, in less time
        ld hl,voyage
        inc (hl)
        jr .reach
.late:  ld de,t_late
        jr .over
.sunk:  ld a,S_OVER
        call song
        ld b,26                 ; she goes down, the flag last
.down:  push bc
        ld hl,sinking
        inc (hl)
        call show
        call frame
        call frame
        call frame
        pop bc
        djnz .down
        ld de,t_sunk
.over:  push de
        ld a,S_OVER
        call song
        ld b,3
        ld c,11
.box:   push bc                 ; the map goes round: place by place
        ld b,c
        ld c,0
.bz:    push bc
        call place_scr
        call setw
        xor a
        out (VDATA),a
        nop
        nop
        out (VDATA),a
        pop bc
        inc c
        bit 5,c
        jr z,.bz
        pop bc
        inc c
        djnz .box
        pop de
        call no_sprites
        ld hl,(cam)             ; the text goes along with the land
        call text_mid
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
.no:    ld b,250
.wait:  push bc
        call frame
        pop bc
        djnz .wait
        ret

; Row B, column C of the screen, while the land has scrolled.
place_scr:
        ld a,(camcol)
        inc a
        add a,c
        and 31
        ld c,a
        jp place
; The text at DE, in the middle of row 12, character by character (the map
; goes round).
text_mid:
        ld c,4
.c:     ld a,(de)
        or a
        ret z
        inc de
        push de
        push bc
        push af
        ld b,12
        call place_scr
        call setw
        pop af
        ld hl,T_FONT-33
        call putc
        pop bc
        pop de
        inc c
        jr .c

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

; ---- the card before a reach. Carry: ESC ----
card:   call flat
        call reach_data         ; 7 bytes on: land, width, lock, seconds
        ld hl,t_card
        call texts
        ld a,(voyage)
        inc a
        ld bc,&0714
        call print2
        ld a,(reachno)
        inc a
        ld bc,&0914
        call print2
        ld bc,&0B0B
        call name_at
        ld a,(reachno)          ; what is new here
        add a,a
        ld e,a
        ld d,0
        ld hl,tips
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ld bc,&0E02
        call print
        ld a,S_REACH0
        ld hl,reachno
        add a,(hl)
        call song
        ld b,240
.wait:  push bc
        call frame
        call controls
        pop bc
        call escape
        scf
        ret z
        ld a,(fired)
        or a
        jr nz,.go
        djnz .wait
.go:    or a
        ret

name_at:                        ; the name of this reach, row B, column C
        ld a,(reachno)
        add a,a
        ld e,a
        ld d,0
        ld hl,names
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        jp print
reach_data:                     ; HL = its bytes
        ld a,(reachno)
        add a,a
        ld e,a
        ld d,0
        ld hl,reaches
        add hl,de
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        ret

; ---- a new reach ----
begin:  call flat
        ld hl,shipvars
        ld de,shipvars+1
        ld bc,shipend-shipvars-1
        ld (hl),0
        ldir
        call reach_data
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        ld (land),de
        ld a,(hl)
        inc hl
        ld (width),a
        ld a,(hl)
        inc hl
        ld (lockcol),a
        ld a,(voyage)           ; every voyage 4 seconds less, up to 5 times
        cp 5
        jr c,.v
        ld a,5
.v:     add a,a
        add a,a
        ld b,a
        ld a,(hl)
        inc hl
        sub b
        ld b,a
        ld a,(extra)
        add a,b
        ld (time),a
        xor a
        ld (extra),a
        push hl                 ; the sky: 5 colours
        ld de,lines
        ld hl,g_lines
        ld bc,22
        ldir
        pop hl
        ld a,(hl)
        inc hl
        ld (lines+20),a         ; the first one for the next frame
        ld c,SKYREG
        call setreg
        ld de,lines+5
        ld b,4
.sky:   ld a,(hl)
        inc hl
        ld (de),a
        inc de
        inc de
        inc de
        djnz .sky
        ld ix,bridge            ; [column][state][timer][-]
        ld b,4
        ld de,4
.b:     ld a,(hl)
        inc hl
        ld (ix+0),a
        add ix,de
        djnz .b
        ld de,angler            ; [column][state]
        ld b,4
.a:     ld a,(hl)
        inc hl
        ld (de),a
        inc de
        inc de
        djnz .a
        ld a,(hl)
        inc hl
        ld (coalcol),a
        ld (flptr),hl
        ld hl,48
        ld (sx),hl
        ld a,1
        ld (gear),a
        ld a,255
        ld (lastmsg),a
        ld (lastpos),a
        ld (pend),a
        call camera
        ld a,255
        ld (pend),a
        ld a,(camcol)
        ld b,33
.cols:  push af
        push bc
        call drawcol
        pop bc
        pop af
        inc a
        djnz .cols
        ld hl,t_bar
        call texts
        ld bc,&0016
        call name_at
        ld bc,&0101             ; the way to go
        call place
        call setw
        ld b,31
.way:   ld a,T_LINE
        out (VDATA),a
        xor a
        nop
        out (VDATA),a
        djnz .way
        call show_score
        call show_time
        call show_hull
        call show_coal
        call show_gear
        call show
        call frame
        ld a,1
        ld (split),a
        ld a,&6D                ; the left column out of sight
        ld c,0
        jp setreg

; [line][register][value]: at the end of line 15 the scroll, then the sky
g_lines: db 15,6,0, 31,SKYREG,0, 47,SKYREG,0, 63,SKYREG,0, 79,SKYREG,0, 159,6,0, 167,SKYREG,0, 255

; ===========================================================================
;  Once a frame, straight after the picture: scroll, sprites, new columns
; ===========================================================================
after_frame:
        ld a,(split)
        or a
        jr z,.noscr
        ld a,(hs)
        ld (lines+2),a
.noscr: call put_sprites
        ld a,(pend)
        cp 255
        jr z,.nop
        call drawcol
        ld a,255
        ld (pend),a
.nop:   ld b,3                  ; and what has changed, three columns at a time
.r:     ld a,(rqn)
        or a
        ret z
        dec a
        ld (rqn),a
        ld hl,rqcol
        ld a,(hl)
        inc (hl)
        ld c,a                  ; on the screen?
        ld hl,camcol
        sub (hl)
        dec a
        cp 32
        jr nc,.r
        ld a,c
        push bc
        call drawcol
        pop bc
        djnz .r
        ret

; Draw columns A up to A + B again. What was still waiting stays in it.
redraw: ld c,a
        add a,b
        ld b,a                  ; C up to B
        ld a,(rqn)
        or a
        jr z,.new
        ld hl,rqcol
        ld e,a
        ld a,(hl)
        ld d,a
        add a,e                 ; the old end
        cp b
        jr c,.end
        ld b,a
.end:   ld a,d
        cp c
        jr nc,.new
        ld c,a
.new:   ld a,c
        ld (rqcol),a
        ld a,b
        sub c
        ld (rqn),a
        ret

; ---- column A of the land, with everything on it that can change ----
drawcol:
        ld c,a
        ld a,(width)
        dec a
        cp c
        ret c                   ; past the end
        ld b,0
        ld hl,(land)
        add hl,bc
        add hl,bc
        ld e,(hl)
        inc hl
        ld d,(hl)               ; DE = bottom x 512 + top
        push bc
        ld a,d
        srl a
        push af
        ld a,d
        and 1
        ld h,a
        ld l,e
        ld d,h
        add hl,hl               ; x 10
        add hl,hl
        add hl,de
        add hl,hl
        ld de,tops
        add hl,de
        ld de,colbuf
        ld bc,LAND
        ldir
        pop af
        ld l,a                  ; x 8
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        ld bc,bottoms
        add hl,bc
        ld bc,ROWS-LAND
        ldir
        pop bc
        ld ix,angler
        ld b,4
.ang:   push bc
        ld a,(ix+1)
        dec a
        ld hl,o_angler1
        jr z,.wet
        ld hl,o_angler0
.wet:   ld b,(ix+0)
        ld d,LAND-2
        call over
        pop bc
        inc ix
        inc ix
        djnz .ang
        ld ix,bridge
        ld b,4
.br:    push bc
        ld b,(ix+0)
        ld a,b
        cp 255
        jr z,.nb
        ld a,(ix+1)
        cp 3
        jr z,.open
        cp 2
        jr z,.half
        cp 4
        jr z,.half
        ld hl,o_shut
        ld d,LAND-4
        call over
        ld a,(ix+1)             ; the last bus, while the bell rings
        or a
        jr z,.red
        inc b
        ld hl,o_bus
        ld d,LAND-2
        call over
        dec b
        jr .red
.half:  dec b
        ld hl,o_half
        ld d,LAND-4
        call over
        inc b
.red:   ld hl,o_red
        jr .light
.open:  dec b
        dec b
        dec b
        ld hl,o_open
        ld d,LAND-4
        call over
        inc b
        inc b
        inc b
        ld hl,o_green
.light: ld a,b
        sub 5
        ld b,a
        ld d,LAND-2
        call over
.nb:    pop bc
        ld de,4
        add ix,de
        djnz .br
        call lock_over
        ; and up the screen with it
        ld a,c
        and 31
        add a,a
        ld l,a
        ld h,(MAP+128)/256
        ld de,colbuf
        ld a,l
        add a,(MAP+128)&255
        ld l,a
        ld b,ROWS
.put:   ld a,l
        di
        out (VCTRL),a
        ld a,h
        or &40
        out (VCTRL),a
        ei
        ld a,(de)
        inc de
        push hl
        ld l,a
        ld h,0
        ld a,l                  ; water is in front of the ships
        or a
        jr z,.beh
        cp W_STONE
        jr c,.front
        cp W_FILL
        jr c,.beh
        cp W_FILL+8
        jr nc,.beh
.front: ld h,8
.beh:   push de
        ld de,T_WORLD
        add hl,de
        pop de
        ld a,l
        out (VDATA),a
        ld a,h
        nop
        out (VDATA),a
        pop hl
        ld a,l
        add a,64
        ld l,a
        jr nc,.nc
        inc h
.nc:    djnz .put
        ret

; Put picture HL, whose first column is B, top row D, in the column buffer, if
; column C is part of it. Keeps BC.
over:   ld a,c
        sub b
        cp (hl)
        ret nc
        inc hl
        push bc
        ld b,(hl)               ; how high
        inc hl
        or a
        jr z,.at
        ld c,a
        xor a
.m:     add a,b
        dec c
        jr nz,.m
        ld c,a
        push bc
        ld b,0
        add hl,bc
        pop bc
.at:    ex de,hl                ; DE = the tiles, H = the row
        ld a,h
        add a,colbuf&255
        ld l,a
        ld h,colbuf/256
.t:     ld a,(de)
        inc de
        or a                    ; sky: see through
        jr z,.n
        ld (hl),a
.n:     inc hl
        djnz .t
        pop bc
        ret

; The lock in the column buffer: gates, water and its light.
lock_over:
        ld a,(lockcol)
        ld b,a
        ld a,(ls)
        or a
        ld hl,o_green
        jr z,.l
        cp 4
        jr z,.l
        ld hl,o_red
.l:     dec b
        ld d,LAND-2
        call over
        inc b
        ld a,c
        sub b
        cp LOCKW
        ret nc
        or a
        jr z,.lower
        cp LOCKW-1
        jr z,.upper
        ld a,(level)            ; the water: 24 lines and the level
        add a,24
.water: sub 48                  ; A - (16 - row) x 8, from row LAND on
        ld e,a
        ld hl,colbuf+LAND
        ld b,7
.w:     ld a,e
        add a,8
        ld e,a
        sub 8
        jr z,.dry
        bit 7,a
        jr nz,.dry
        cp 9
        jr nc,.deep
        add a,W_FILL-1
        jr .st
.deep:  ld a,W_DEEP
.st:    ld (hl),a
.dry:   inc hl
        djnz .w
        ret
.lower: ld a,(ls)
        or a
        jr nz,.shut
        ld hl,colbuf+LAND
        ld b,LOW-LAND
.o:     ld (hl),W_GATEOPEN
        inc hl
        djnz .o
        ld a,24
        jr .water
.upper: ld a,(ls)
        cp 4
        ld a,56
        jr z,.water
.shut:  ld hl,colbuf+LAND
        ld (hl),W_GATETOP
        ld b,6
.g:     inc hl
        ld (hl),W_GATE
        djnz .g
        ret

; ===========================================================================
;  The ship
; ===========================================================================
gears:  dw -100,0,96,192,320    ; pixels a frame, x 256
burn:   db 2,0,1,2,5
sail:   ld a,(ls)               ; made fast in the lock: no engine
        dec a
        cp 3
        jr c,.nogear
        ld hl,gear
        ld a,(edge)
        bit 3,a
        jr z,.nor
        ld a,(hl)
        cp 4
        jr z,.nogear
        inc (hl)
        jr .rang
.nor:   bit 2,a
        jr z,.nogear
        ld a,(hl)
        or a
        jr z,.nogear
        dec (hl)
.rang:  ld hl,x_bell            ; the telegraph
        call play_a
        call show_gear
.nogear:
        xor a
        ld (whistle),a
        ld hl,whisT
        ld a,(hl)
        or a
        jr z,.may
        dec (hl)
        jr .nowh
.may:   ld a,(fired)
        or a
        jr z,.nowh
        ld (hl),44
        ld (whistle),a
        ld hl,x_whistle
        call play_a
        ld hl,x_whistle2
        call play_b
.nowh:  ld a,(gear)             ; the speed she is going to
        ld b,a
        ld a,(coal)
        or a
        jr nz,.steam
        ld a,b                  ; no coal: dead slow
        cp 3
        jr c,.steam
        ld b,2
.steam: ld a,b
        add a,a
        ld e,a
        ld d,0
        ld hl,gears
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ld hl,(speed)
        push hl
        or a
        sbc hl,de               ; how much too fast
        ld b,h
        ld a,h
        or l
        pop hl
        jr z,.same
        bit 7,b
        jr nz,.faster
        dec hl
        dec hl
        ld a,(gear)             ; astern: she brakes twice as hard
        or a
        jr nz,.chk
        dec hl
        dec hl
        jr .chk
.faster:
        inc hl
        inc hl
        inc hl
.chk:   push hl                 ; past it? then exactly it
        or a
        sbc hl,de
        ld a,h
        pop hl
        xor b
        bit 7,a
        jr z,.same2
        ex de,hl
.same2: ld (speed),hl
.same:  ld hl,(speed)
        ld c,0
        bit 7,h
        jr z,.pos
        dec c
.pos:   ld a,(sxf)
        add a,l
        ld (sxf),a
        ld a,(sx)
        adc a,h
        ld (sx),a
        ld a,(sx+1)
        adc a,c
        ld (sx+1),a
        ld hl,(sx)              ; not further back than this
        ld de,24
        ld a,(ls)
        or a
        jr z,.min
        ld a,(lockcol)
        inc a
        call times8
        ex de,hl
        ld hl,(sx)
.min:   push hl
        or a
        sbc hl,de
        pop hl
        jr nc,.inside
        ld (sx),de
        ld hl,0
        ld (speed),hl
.inside:
        ld a,(gear)             ; the coal
        ld e,a
        ld d,0
        ld hl,burn
        add hl,de
        ld a,(burnt)
        add a,(hl)
        ld (burnt),a
        cp 120
        jr c,camera
        xor a
        ld (burnt),a
        ld hl,coal
        ld a,(hl)
        or a
        jr z,camera
        dec (hl)
        call show_coal

; The screen follows her: she stays at 40, as long as there is land.
camera: ld hl,(sx)
        ld de,-40
        add hl,de
        jr c,.left
        ld hl,0
.left:  push hl
        ld a,(width)
        sub 32
        call times8
        ex de,hl                ; DE = as far as it goes
        pop hl
        push hl
        or a
        sbc hl,de
        pop hl
        jr c,.ok
        ex de,hl
.ok:    ld (cam),hl
        ld a,(rev)              ; the first IRIS cannot scroll by 7
        dec a
        ld a,l
        jr nz,.any
        and 7
        cp 7
        ld a,l
        jr nz,.any
        dec a
.any:   ld (hs),a
        srl h
        rr l
        srl h
        rr l
        srl h
        rr l
        ld a,(camcol)
        ld b,a
        ld a,l
        ld (camcol),a
        cp b
        ret z
        ld b,32
        jr nc,.right
        ld b,1
.right: add a,b
        ld (pend),a
        ret

times8: ld l,a                  ; HL = A x 8
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        ret

; HL = her bow - column A, in pixels.
bow_from:
        call times8
        ex de,hl
        ld hl,(sx)
        ld bc,47
        add hl,bc
        or a
        sbc hl,de
        ret

; She has run HL pixels too far into something. Slowly: nothing broken.
bump:   ex de,hl
        ld hl,(sx)
        or a
        sbc hl,de
        dec hl
        ld (sx),hl
        ld hl,(speed)
        ld de,0
        ld (speed),de
        ld a,1
        ld (gear),a
        push hl
        call show_gear
        call camera
        pop hl
        bit 7,h
        ret nz
        ld de,72
        or a
        sbc hl,de
        ld hl,x_clang
        jp c,play_c
damage: ld hl,hull
        ld a,(hl)
        or a
        ret z
        dec (hl)
        ld hl,x_crunch
        call play_c
        ld hl,x_clang
        call play_a
        jp show_hull

; ===========================================================================
;  Swing bridges: 0 shut, 1 the bell rings, 2 opening, 3 open, 4 closing
; ===========================================================================
bridges:
        ld ix,bridge
        ld b,4
.b:     push bc
        ld a,(ix+0)
        cp 255
        call nz,.one
        pop bc
        ld de,4
        add ix,de
        djnz .b
        ret
.one:   ld a,(ix+1)
        cp 3
        jp z,.open
        ld a,(ix+0)             ; shut: do not run into it
        call bow_from
        ld a,h
        or a
        jr nz,.clear
        ld a,l
        sub 4
        jr c,.clear
        cp 28
        jr nc,.clear
        ld l,a
        ld h,0
        call bump
.clear: ld a,(ix+1)
        or a
        jr nz,.busy
        ld a,(whistle)          ; can he hear it?
        or a
        ret z
        ld a,(camcol)
        ld b,a
        ld a,(ix+0)
        sub b
        ret c
        sub 4
        cp 29
        ret nc
        ld a,(reachno)          ; further up they take their time
        add a,a
        add a,a
        add a,a
        add a,30
        ld (ix+2),a
        ld (ix+1),1
        ld hl,x_bell
        call play_b
        jr .draw
.busy:  dec (ix+2)
        ret nz
        cp 4
        jr z,.shut
        inc a
        ld (ix+1),a
        cp 3
        ld a,250                ; open: 500 frames, and not one more
        jr z,.t
        ld a,24
.t:     ld (ix+2),a
.creak: ld hl,x_gate
        call play_b
.draw:  ld a,(ix+0)
        sub 5
        ld b,11
        jp redraw
.shut:  ld (ix+1),0
        jr .creak
.open:  ld a,(ix+0)
        call bow_from           ; is she past it, or under it?
        bit 7,h
        jr nz,.before
        ld de,48+28
        or a
        sbc hl,de
        jr nc,.close
        ret
.before:
        ld a,(clock)
        rrca
        ret nc
        dec (ix+2)
        ret nz
.close: ld (ix+1),4
        ld (ix+2),24
        jr .creak

; ===========================================================================
;  What comes floating down: one at a time
; ===========================================================================
F_BARREL equ 0
F_SWAN  equ 2
drift:  db 64,96,56,112         ; pixels a frame, x 256
worth:  db &10,&20,&05,&10
floats: ld a,(flon)
        or a
        jr nz,.move
        ld hl,(flptr)
        ld b,(hl)               ; what
        inc b
        ret z
        dec b
        inc hl
        ld a,(camcol)
        add a,32
        ret c
        cp (hl)                 ; where
        ret c
        inc hl
        ld (flptr),hl
        ld hl,lockcol           ; not in the lock
        cp (hl)
        ret nc
        ld a,b
        ld (fltype),a
        ld a,1
        ld (flon),a
        ld hl,(cam)
        ld de,256
        add hl,de
        ld (flx),hl
        xor a
        ld (fly),a
        ret
.move:  cp 3
        jp z,.splash
        ld a,(fltype)
        ld e,a
        ld d,0
        ld hl,drift
        add hl,de
        ld b,(hl)
        ld a,(flf)
        sub b
        ld (flf),a
        ld hl,(flx)
        jr nc,.nb
        dec hl
        ld (flx),hl
.nb:    ld de,8                 ; gone at the left?
        add hl,de
        ld de,(cam)
        or a
        sbc hl,de
        jp c,.gone
        ld a,(flon)
        cp 2
        jr z,.away
        ld hl,(flx)             ; how far from her bow
        ld de,(sx)
        or a
        sbc hl,de
        ld de,-46
        add hl,de
        ld a,(fltype)
        cp F_SWAN
        jr nc,.alive
        ld a,(edge)             ; the boat hook
        bit 1,a
        jr z,.hit
        push hl
        ld hl,x_hook
        call play_b
        pop hl
        ld de,4
        add hl,de
        ld a,h
        or a
        ld a,l
        ld de,-4
        add hl,de
        jr nz,.hit
        cp 30
        jr nc,.hit
        ld hl,x_catch
        call play_c
        call .points
.sp:    ld a,3
        ld (flon),a
        ld a,20
        ld (fly),a
        ret
.alive: ld a,(whistle)
        or a
        jr z,.hit
        ld a,h                  ; does he see her?
        or a
        jr nz,.hit
        ld a,2
        ld (flon),a
        ld hl,x_honk
        call play_c
        jr .points
.hit:   ld de,3
        add hl,de
        bit 7,h
        ret z
        ld a,l
        cp 256-46
        ret c
        ld hl,(speed)           ; she does not even slow down much
        srl h
        rr l
        bit 6,h
        jr nz,.ast
        ld (speed),hl
.ast:   call damage
        jr .sp
.away:  ld hl,fly               ; the swan takes off, the rower pulls over
        ld a,(fltype)
        cp F_SWAN
        jr z,.up
        ld a,(hl)
        cp 9
        ret nc
        ld a,(clock)
        and 3
        ret nz
        inc (hl)
        ret
.up:    inc (hl)
        ld a,(hl)
        cp 90
        ret c
.gone:  xor a
        ld (flon),a
        ret
.splash:
        ld hl,fly
        dec (hl)
        ret nz
        jr .gone
.points:
        ld a,(fltype)
        ld e,a
        ld d,0
        ld hl,worth
        add hl,de
        ld e,(hl)
        jp add_score

; ===========================================================================
;  Somebody fishing: go past at half speed and he stays dry
; ===========================================================================
anglers:
        ld ix,angler
        ld b,4
.a:     push bc
        ld a,(ix+1)
        or a
        jr nz,.n
        ld a,(ix+0)
        cp 255
        jr z,.n
        call bow_from
        bit 7,h
        jr nz,.n
        ld a,l
        cp 16
        jr c,.n
        ld hl,(speed)
        ld de,224
        or a
        sbc hl,de
        jp m,.dry
        ld (ix+1),1
        ld hl,x_splash
        call play_c
        ld a,(ix+0)
        ld b,2
        call redraw
        jr .n
.dry:   ld (ix+1),2
        ld hl,dry
        inc (hl)
        ld hl,x_dry
        call play_b
        ld de,&0005
        call add_score
.n:     pop bc
        inc ix
        inc ix
        djnz .a
        ret

; ===========================================================================
;  The coal stage: stop with the hatch under the chute
; ===========================================================================
stage_coal:
        xor a
        ld (coaling),a
        ld a,(coalcol)
        call bow_from           ; the hatch is 12 behind the bow, the chute
        ld de,-26               ; 24 past the column: 36, give or take 10
        add hl,de
        ld a,h
        or a
        ret nz
        ld a,l
        cp 21
        ret nc
        ld hl,(speed)
        ld a,h
        or l
        ret nz
        ld hl,coal
        ld a,(hl)
        cp 64
        ret nc
        ld a,1
        ld (coaling),a
        ld a,(clock)
        and 3
        ret nz
        inc (hl)
        ld a,(clock)
        and 7
        ld hl,x_coal
        call z,play_c
        jp show_coal

; ===========================================================================
;  The lock: 0 open at the bottom, 1 the gate closes, 2 filling, 3 the top gate
;  opens, 4 on you go
; ===========================================================================
flow:   db 0,16,34,56           ; lines a frame, x 256
strain: db -3,-1,1,3            ; on the ropes, every 4 frames
lock:   ld a,(ls)
        or a
        jr z,.in
        dec a
        jr z,.closing
        dec a
        jr z,.fill
        dec a
        jp z,.opening
        ld a,(lockcol)          ; far enough past it: the end of this reach
        add a,LOCKW+14
        call bow_from
        ld de,-47
        add hl,de
        bit 7,h
        ret nz
        ld a,1
        ld (done),a
        ret
.in:    ld a,(lockcol)
        add a,LOCKW-1
        call bow_from
        bit 7,h
        jr nz,.notop
        call bump               ; the top gate
.notop: ld hl,(speed)
        ld a,h
        or l
        ret nz
        ld a,(lockcol)
        inc a
        call bow_from
        ld de,-47
        add hl,de
        bit 7,h
        ret nz                  ; her stern is still outside
        ld a,1
        ld (ls),a
        ld (gear),a
        call show_gear
        ld a,S_LOCK
        call song
        ld hl,x_gate
        call play_a
        ld hl,t_ropes           ; ropes and paddles, instead of the message
        call texts
        call show_ropes
        ld a,40
.wait:  ld (lockT),a
.draw:  ld a,(lockcol)
        dec a
        ld b,LOCKW+1
        jp redraw
.closing:
        ld hl,lockT
        dec (hl)
        ret nz
        ld a,2
        ld (ls),a
        ret
.fill:  ld hl,paddles
        ld a,(edge)
        rrca
        jr nc,.nup
        ld a,(hl)
        cp 3
        jr nc,.set
        inc (hl)
        jr .turn
.nup:   rrca
        jr nc,.set
        ld a,(hl)
        or a
        jr z,.set
        dec (hl)
.turn:  ld hl,x_gear
        call play_a
        call show_ropes
.set:   ld a,(paddles)
        ld e,a
        ld d,0
        ld hl,flow
        add hl,de
        ld a,(levelf)
        add a,(hl)
        ld (levelf),a
        jr nc,.nolev
        ld hl,level
        inc (hl)
        ld a,(hl)
        cp 32
        jr nc,.full
        push de
        ld hl,x_water
        call play_c
        call .draw
        pop de
.nolev: ld a,(clock)
        and 3
        ret nz
        ld hl,strain
        add hl,de
        ld a,(rope)
        add a,(hl)
        jp p,.pos
        xor a
.pos:   ld (rope),a
        cp 64
        jr c,show_ropes
        ld a,24                 ; a rope snaps
        ld (rope),a
        xor a
        ld (paddles),a
        call damage
        ld hl,x_snap
        call play_b
        jr show_ropes
.full:  ld a,3
        ld (ls),a
        xor a
        ld (paddles),a
        ld de,&0025
        call add_score
        ld hl,x_gate
        call play_a
        ld a,40
        jp .wait
.opening:
        ld hl,lockT
        dec (hl)
        ret nz
        ld a,4
        ld (ls),a
        ld a,255
        ld (lastmsg),a
        ld hl,x_whistle
        call play_b
        ld a,S_REACH0
        ld hl,reachno
        add a,(hl)
        call song
        jp .draw

show_ropes:
        ld a,(paddles)
        add a,'0'
        ld bc,&1719
        push af
        call place
        call setw
        pop af
        ld hl,T_FONT-33
        call putc
        ld a,(rope)
        ld bc,&1707
        ld e,T_BAR
        cp 40
        jr c,gauge
        ld e,T_RED
; Eight tiles for A = 0-64, from tile E on, at row B, column C.
gauge:  push af
        call place
        call setw
        pop af
        ld b,8
.g:     ld c,a
        cp 8
        jr c,.part
        ld a,8
.part:  srl a
        add a,e
        out (VDATA),a
        xor a
        nop
        out (VDATA),a
        ld a,c
        sub 8
        jr nc,.n
        xor a
.n:     djnz .g
        ret
show_coal:
        ld a,(coal)
        ld bc,&1606
        ld e,T_BAR
        cp 12
        jr nc,gauge
        ld e,T_RED
        jr gauge
show_hull:
        ld bc,&1616
        call place
        call setw
        ld a,(hull)
        ld d,a
        ld b,5
.h:     ld a,d
        or a
        ld e,T_NONE
        jr z,.p
        dec d
        ld e,T_HULL
.p:     ld a,e
        out (VDATA),a
        xor a
        nop
        out (VDATA),a
        djnz .h
        ret
; The hand of the telegraph, under the words.
show_gear:
        ld bc,&1501
        call place
        call setw
        ld a,(gear)
        ld e,a
        ld b,5
.g:     push bc
        ld a,5
        sub b
        cp e
        ld d,T_NONE
        jr nz,.no
        ld d,T_HAND
.no:    ld b,6
.t:     ld a,b
        cp 4
        ld a,d
        jr z,.p
        xor a
.p:     out (VDATA),a
        xor a
        nop
        out (VDATA),a
        djnz .t
        pop bc
        djnz .g
        ret
show_time:
        ld bc,&0012
        call place
        call setw
        ld a,(time)
        ld c,'0'-1
.hun:   inc c
        sub 100
        jr nc,.hun
        add a,100
        push af
        ld a,c
        ld hl,T_FONT-33
        call putc
        pop af
        ld bc,&0013
        jp print2

; ---- the clock ----
seconds:
        ld a,(ls)               ; not while they wind the gates
        cp 4
        ret z
        ld hl,frac
        inc (hl)
        ld a,(hl)
        cp 50
        ret c
        ld (hl),0
        ld hl,time
        dec (hl)
        ld a,(hl)
        cp 15
        jr nc,.calm
        ld hl,x_hurry
        call play_b
        ld a,5
        ld (tempo),a
.calm:  jr show_time

add_score:                      ; DE = tens of points, in BCD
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
show_score:
        ld bc,&0006
        ld hl,score
        jp number

; ===========================================================================
;  A word from the pilot: what is the next thing to think of
; ===========================================================================
message:
        ld a,(ls)               ; in the lock: the ropes have that line
        dec a
        cp 3
        ret c
        ld c,0
        inc a
        jr nz,.say
        ld c,M_COALING
        ld a,(coaling)
        or a
        jr nz,.say
        ld a,(lockcol)
        ld c,M_LOCK
        call .near
        jr c,.say
        ld ix,bridge
        ld b,4
        ld de,4
.b:     ld a,(ix+1)
        or a
        jr nz,.nb
        ld a,(ix+0)
        ld c,M_BRIDGE
        call .near
        jr c,.say
.nb:    add ix,de
        djnz .b
        ld a,(flon)
        dec a
        jr nz,.nofl
        ld a,(fltype)
        ld c,M_HOOK
        cp F_SWAN
        jr c,.say
        ld c,M_WHISTLE
        jr .say
.nofl:  ld a,(coal)
        cp 50
        jr nc,.nocoal
        ld a,(coalcol)
        ld c,M_COAL
        call .near
        jr c,.say
.nocoal:
        ld ix,angler
        ld b,4
        ld c,M_ANGLER
.a:     ld a,(ix+1)
        or a
        jr nz,.na
        ld a,(ix+0)
        call .near
        jr c,.say
.na:    inc ix
        inc ix
        djnz .a
        ld c,0
.say:   ld a,(lastmsg)
        cp c
        ret z
        ld a,c
        ld (lastmsg),a
        push af
        ld bc,&1700
        call place
        call setw
        ld b,64
.z:     xor a
        nop
        out (VDATA),a
        djnz .z
        pop af
        add a,a
        ld e,a
        ld d,0
        ld hl,messages
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ld bc,&1701
        jp print
; Carry: column A is on the screen, ahead of her.
.near:  ld hl,camcol
        sub (hl)
        jr c,.no
        cp 8
        jr c,.no
        cp 31
        ret
.no:    or a
        ret

; ===========================================================================
;  Everything on the screen
; ===========================================================================
show:   ld iy,sprites
        ld a,(ls)               ; where the water is
        or a
        ld b,0
        jr z,.low
        ld a,(level)
        ld b,a
.low:   ld a,104                ; 24 above it
        sub b
        ld b,a
        ld a,(clock)
        rrca
        rrca
        rrca
        rrca
        rrca
        and 1
        ld c,a
        ld a,b
        sub c
        ld hl,sinking
        add a,(hl)
        ld d,a
        ld hl,(sx)
        ld bc,(cam)
        or a
        sbc hl,bc
        ld e,l
        push de
        call ship_at
        pop de
        call puffs_at
        ; what floats
        ld a,(flon)
        or a
        jr z,.nofl
        ld c,a
        ld hl,(flx)
        ld de,(cam)
        or a
        sbc hl,de
        ld a,h
        or a
        jr nz,.nofl
        ld e,l
        ld d,120                ; 8 under the water
        ld a,c
        cp 3
        jr z,.spl
        ld a,(clock)
        rrca
        rrca
        rrca
        rrca
        and 1
        ld b,a
        ld a,(fltype)
        add a,a
        add a,b
        cp F_SWAN*2+2
        jr c,.pic
        add a,P_ROWER-P_FLY
.pic:   add a,P_BARREL
        ld b,a
        ld a,c
        cp 2
        jr nz,.fl
        ld a,(fly)
        ld h,a
        ld a,d
        sub h
        ld d,a
        ld a,(fltype)
        cp F_SWAN
        jr nz,.fl
        ld a,b                  ; it flies
        add a,P_FLY-P_SWAN
        ld b,a
        jr .fl
.spl:   ld a,(fly)
        cp 10
        ld b,P_SPLASH
        jr nc,.fl
        inc b
.fl:    ld c,0
        call spr
        jr .coal
.nofl:  call nospr
.coal:  ld a,(coaling)
        or a
        jr z,.noc
        ld a,(coalcol)
        call times8
        ld de,(cam)
        or a
        sbc hl,de
        ld a,l
        add a,16
        ld e,a
        ld a,(clock)
        and 7
        add a,74
        ld d,a
        ld bc,P_COAL*256
        call spr
        jr .gull
.noc:   call nospr
.gull:  ld hl,(clock)           ; a gull, now and then
        ld a,h
        and 1
        jr nz,.nog
        ld a,l
        cp 9
        jr c,.nog
        cp 240
        jr nc,.nog
        ld e,a
        rrca
        rrca
        rrca
        ld b,a
        and 7
        add a,34
        ld d,a
        ld a,b
        and 1
        add a,P_GULL
        ld b,a
        ld c,0
        call spr
        jr .way
.nog:   call nospr
.way:   ld hl,(sx)              ; where she is on the way
        add hl,hl
        add hl,hl
        ld a,(lastpos)
        cp h
        ret z
        ld c,a
        ld a,h
        ld (lastpos),a
        push af
        ld a,c
        cp 255
        ld d,T_LINE
        call nz,.mark
        pop af
        ld c,a
        ld d,T_HULL
.mark:  ld b,1
        inc c
        ld a,c
        cp 32
        ret nc
        push de
        call place
        call setw
        pop de
        ld a,d
        out (VDATA),a
        xor a
        nop
        out (VDATA),a
        ret

; The ship, x = E, y = D: 3 x 2 sprites. Keeps B.
ship_at:
        push bc
        ld bc,P_SHIP*256
        call .three
        ld a,(clock)            ; the flag, in the third one
        and 8
        jr z,.f
        ld (iy-2),P_SHIP+6
.f:     ld a,d
        add a,16
        ld d,a
        call .three
        pop bc
        ret
.three: push de
        call spr
        inc b
        ld a,e
        add a,16
        ld e,a
        call spr
        inc b
        ld a,e
        add a,16
        ld e,a
        call spr
        inc b
        pop de
        ret
; Three puffs from her funnel. E = her x, D = her y (or its second half).
puffs_at:
        ld a,(iy-24)            ; her top: the first of the six
        sub 16                  ; not on a line with her
        ld d,a
        ld a,(iy-23)
        add a,9
        ld e,a
        ld b,3
.p:     push bc
        push de
        ld a,(coaling)          ; the coal needs a place on those lines
        cp b
        jr z,.no
        ld a,b
        add a,a
        add a,a
        add a,b
        add a,a
        add a,a
        add a,b                 ; 21, 42, 63 frames apart
        ld c,a
        ld a,(clock)
        add a,c
        and 63
        ld c,a
        srl a
        ld h,a
        ld a,e                  ; the wind
        sub h
        ld e,a
        ld a,c
        srl a
        srl a
        ld h,a
        ld a,d
        sub h
        ld d,a
        ld a,c
        rlca
        rlca
        rlca
        rlca
        and 3
        add a,P_PUFF
        ld b,a
        ld c,0
        ld a,e
        cp 9
        jr c,.no
        call spr
        jr .n
.no:    call nospr
.n:     pop de
        pop bc
        djnz .p
        ret

; ===========================================================================
;  Through the lock: what it was worth. Carry: ESC
; ===========================================================================
arrive: call flat
        ld a,S_WON
        call song
        ld hl,t_done
        call texts
        ld bc,&0608
        call name_at
        ld a,(reachno)
        cp 4
        ld hl,t_home
        call z,texts
        ld a,(dry)              ; 100 for everybody who stayed dry
        ld bc,&0C14
        call print2
        ld a,(dry)
        ld b,a
.dry:   push bc
        or a
        jr z,.nodry
        ld de,&0010
        call add_score
        pop bc
        push bc
        ld a,b
        dec a
.nodry: pop bc
        inc b
        dec b
        jr z,.time
        djnz .dry
.time:  ld a,(time)             ; and 10 for every second
        or a
        jr z,.hull
        dec a
        ld (time),a
        ld bc,&0A14
        call print2
        ld de,&0001
        call add_score
        ld a,(time)
        and 3
        ld hl,x_count
        call z,play_b
        call frame
        call escape
        scf
        ret z
        jr .time
.hull:  ld hl,hull              ; a night on the slipway
        ld a,(hl)
        cp 5
        jr nc,.sound
        inc (hl)
        ld hl,t_mend
        call texts
.sound: ld b,200
.wait:  push bc
        call frame
        call controls
        pop bc
        call escape
        scf
        ret z
        ld a,(fired)
        or a
        ret nz
        djnz .wait
        or a
        ret

titletext:
        db 20,6,"MERSEY TO MANCHESTER",0
        db 22,10,"BEST",0, 23,4,"(C) 1985 MANCHESTER MAGIC",0, 255
t_press:   db "PRESS FIRE TO START",0
t_nopress: db "                   ",0
t_card: db 7,9,"VOYAGE",0, 9,9,"REACH",0
        db 17,2,"LEFT AND RIGHT: TELEGRAPH",0, 18,2,"FIRE: WHISTLE  DOWN: BOAT HOOK",0, 19,2,"IN A LOCK, UP AND DOWN: WATER",0, 255
t_bar:  db 0,1,"SCORE",0, 0,13,"TIME",0, 20,1,"BACK  STOP  SLOW  HALF  FULL",0, 22,1,"COAL",0, 22,17,"HULL",0, 255
t_ropes: db 23,1,"ROPES           PADDLES        ",0, 255
t_done: db 4,8,"SAFELY THROUGH",0, 0,1,"SCORE",0, 10,8,"TIME LEFT",0, 12,8,"KEPT DRY",0, 255
t_home: db 16,3,"MANCHESTER! PUT THE KETTLE",0, 17,3,"ON, AND THEN BACK FOR MORE.",0, 255
t_mend: db 14,8,"HULL MENDED",0, 255
t_sunk: db "SHE LIES ON THE BOTTOM",0
t_late: db "THE TIDE DID NOT WAIT",0
tips:   dw .a,.b,.c,.d,.e
.a:     db "WHISTLE EARLY FOR THE BRIDGE",0
.b:     db "HALF SPEED KEEPS ANGLERS DRY",0
.c:     db "THREE BRIDGES. SAVE YOUR COAL",0
.d:     db "TWO BRIDGES TOGETHER, CAPTAIN",0
.e:     db "LAST LOCK. MIND THE ROPES",0
M_COALING equ 1
M_LOCK  equ 2
M_BRIDGE equ 3
M_HOOK  equ 4
M_WHISTLE equ 5
M_COAL  equ 6
M_ANGLER equ 7
messages: dw .none,.coaling,.lock,.bridge,.hook,.whistle,.coal,.angler
.none:  db 0
.coaling: db "COAL! STAY WHERE YOU ARE",0
.lock:  db "LOCK AHEAD. STOP INSIDE IT",0
.bridge: db "BRIDGE SHUT. WHISTLE!",0
.hook:  db "HOOK IT ABOARD: DOWN",0
.whistle: db "WHISTLE, OR WE HIT IT!",0
.coal:  db "STOP UNDER THE COAL CHUTE",0
.angler: db "SOMEBODY FISHING. HALF SPEED",0

        include "harbour.asm"
        include "gfx.inc"

; ===========================================================================
;  Variables (not on the tape)
; ===========================================================================
V       equ &F900
oldsp   equ V
oldi    equ V+2
best    equ V+8                 ; 3 bytes, tens of points in BCD
clock   equ V+15                ; 2
newframe equ V+17
seed    equ V+18                ; 2
ctrl    equ V+21
fired   equ V+22
dirs    equ V+23
edge    equ V+24                ; what has just been pressed
rev     equ V+25                ; the revision of IRIS
lineptr equ V+26
split   equ V+28
extra   equ V+30                ; seconds that Nell has brought aboard
titleX  equ V+29                ; how far the land of the title page is
lines   equ V+32                ; 7 x 3 and 255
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
; the voyage
score   equ V+128               ; 3 bytes
hull    equ V+131
coal    equ V+132               ; 0-64
reachno equ V+133
voyage  equ V+134
score_end equ V+135
; this reach
shipvars equ V+136
land    equ V+136               ; 2
width   equ V+138
lockcol equ V+139
time    equ V+140
frac    equ V+141
sxf     equ V+142               ; her x: a fraction and 2 bytes
sx      equ V+143
speed   equ V+145               ; 2, signed, x 256
gear    equ V+147
burnt   equ V+148
cam     equ V+149               ; 2
camcol  equ V+151
hs      equ V+152
pend    equ V+153               ; the column that comes on, or 255
rqcol   equ V+154
rqn     equ V+155
whistle equ V+156
whisT   equ V+157
flptr   equ V+158               ; 2
flon    equ V+160               ; 0 nothing, 1 floats, 2 gets away, 3 splash
fltype  equ V+161
flx     equ V+162               ; 2
flf     equ V+164
fly     equ V+165
coalcol equ V+166
coaling equ V+167
ls      equ V+168
lockT   equ V+169
level   equ V+170
levelf  equ V+171
paddles equ V+172
rope    equ V+173
done    equ V+174
dry     equ V+175
sinking equ V+176
lastmsg equ V+177
lastpos equ V+178
bridge  equ V+180               ; 4 x 4
angler  equ V+196               ; 4 x 2
shipend equ V+204
colbuf  equ V+208               ; 18, in one page
NSPR    equ 32
sprites equ V+&100
