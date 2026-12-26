; ===========================================================================
;  The player of Bandstand. It goes on tape with every song, so a BASIC
;  program can play it too:
;
;    HIMEM &B600:LOAD "TUNE" CODE:CALL &B609
;
;  &B609 plays the song by itself, whatever BASIC is doing, until &B60C.
;  In machine code: &B600 starts the song, &B603 is one frame of it, &B606
;  stops it.
;
;  Four tracks for three channels: A, B and C, and the drums, which borrow
;  channel C for as long as they sound.
; ===========================================================================
SONG    equ &C000               ; "BAND", and then:
S_TEMPO equ SONG+4              ; frames in a step
S_SWING equ SONG+5              ; so much longer and shorter by turns
S_LEN   equ SONG+6              ; places in the song
S_LOOP  equ SONG+7              ; at the end, on from here (255: stop)
S_NPAT  equ SONG+8              ; patterns there are
S_SIZE  equ SONG+14             ; bytes for the tape, from ENGINE on
S_NAME  equ SONG+16             ; 12 characters and a 0
S_LIST  equ SONG+&20            ; 96 places: a pattern each
S_SOUNDS equ SONG+&80           ; 16 sounds of 48 bytes
S_PATS  equ SONG+&400           ; patterns: 32 steps x 4 tracks x [note][chord, sound]
                                ; note: 0 go on, 1 rest, 2-97 C1 to B8
; a sound
I_TONE  equ 0                   ; 1: the square wave
I_NOISE equ 1                   ; 1: noise, 2: noise on top of what channel C plays
I_NPITCH equ 2                  ; 0 (high) to 31 (low)
I_NSLIDE equ 3                  ; added every frame
I_SLIDE equ 4                   ; -10 to 10: every step twice as fast
I_DEPTH equ 5                   ; the tremble: how deep, how fast, after how long
I_TSPEED equ 6
I_DELAY equ 7
I_CRUSH equ 8                   ; frames a semitone low, like a pub pianist
I_ARP   equ 9                   ; frames for each note of a chord
I_WAVE  equ 10                  ; 0, or 1-8: the chip's own shapes 8-15
I_WSPEED equ 11                 ; 0: as fast as the note, or 1 (fast) to 15 (slow)
I_LEN   equ 12                  ; steps in the curve
I_SPEED equ 13                  ; frames for each of them
I_END   equ 14                  ; then: 0 stop, 1 hold, 2 loop
I_LOOP  equ 15
I_OWN   equ 16                  ; the note it has as a drum
I_COLOUR equ 17
I_NAME  equ 24                  ; 8 characters
I_CURVE equ 32                  ; 32 volumes, two in a byte
I_SIZE  equ 48
; a track
T_ON    equ 0
T_NOTE  equ 1
T_CHORD equ 2
T_SND   equ 3                   ; 2
T_POS   equ 5                   ; in the curve
T_CNT   equ 6
T_AGE   equ 7
T_SL    equ 8                   ; 2
T_ARPC  equ 10
T_ARPT  equ 11
T_TREM  equ 12
T_NOIS  equ 13
T_MUTE  equ 14
T_VOL   equ 15                  ; this comes out
T_PER   equ 16                  ; 2
T_MIX   equ 18                  ; bit 0 tone, 1 noise, 2 the chip's shape, 3 on top
T_NOUT  equ 19
T_FRESH equ 20
T_SIZE  equ 32

e_tracks equ &BF10              ; 4 x 32
e_play  equ &BF90
e_tick  equ &BF91
e_step  equ &BF92
e_pos   equ &BF93
e_place equ &BF94               ; the place that sounds now
e_patno equ &BF95
e_pat   equ &BF96               ; 2
e_only  equ &BF98               ; 0, or 1 + the pattern that goes round
e_now   equ &BF99               ; the step that sounds now
e_mix   equ &BF9A
e_last  equ &BF9B

ENGINE:
        jp e_start
        jp e_frame
        jp e_stop
        jp e_auto
        jp e_quiet

; By itself: on every interrupt first the ROM does its work, bands of colour
; and all, and then comes the music, once a frame and with interrupts on.
e_auto: di
        call e_start
        ld a,&BE
        ld i,a
        ld hl,e_irq
        ld (&BEFF),hl
        im 2
        ei
        ret
e_quiet: di
        im 1
        call e_stop
        ei
        ret
e_irq:  push hl
        ld hl,.after            ; the ROM returns to here
        ex (sp),hl
        jp &0038
.after: push af
        push hl
        ld a,(&4000)            ; the frame counter of the ROM
        ld hl,e_last
        cp (hl)
        jr z,.no                ; (that was a line)
        ld (hl),a
        push bc
        push de
        call e_frame
        pop de
        pop bc
.no:    pop hl
        pop af
        ret

e_start:
        xor a
        ld (e_only),a
        ld (e_tracks+T_MUTE),a
        ld (e_tracks+T_SIZE+T_MUTE),a
        ld (e_tracks+2*T_SIZE+T_MUTE),a
        ld (e_tracks+3*T_SIZE+T_MUTE),a
e_from: push af                 ; from place A
        call e_stop
        pop af
        ld (e_pos),a
        ld a,1
        ld (e_tick),a
        ld (e_play),a
        ret

e_stop: xor a
        ld (e_play),a
        ld (e_step),a
        ld (e_now),a
        ld (e_tracks),a
        ld (e_tracks+T_SIZE),a
        ld (e_tracks+2*T_SIZE),a
        ld (e_tracks+3*T_SIZE),a
        ld e,a
        ld d,8
        call e_reg
        inc d
        call e_reg
        inc d
        call e_reg
        ld de,&073F
; Register D of the chip = E.
e_reg:  ld a,d
        out (&30),a
        ld a,e
        out (&31),a
        ret

; ---- one frame ----
e_frame:
        push ix
        push iy
        ld a,(e_play)
        or a
        jp z,e_voices
        ld hl,e_tick
        dec (hl)
        jp nz,e_voices
        ld a,(S_SWING)          ; long, short, long, short
        ld b,a
        ld a,(e_step)
        rrca
        ld a,(S_TEMPO)
        jr c,.short
        add a,b
        add a,b
.short: sub b
        ld (hl),a
        ld a,(e_step)
        or a
        call z,e_next
        ld a,(e_play)
        or a
        jp z,e_voices
        ld a,(e_step)
        ld (e_now),a
        ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        ld de,(e_pat)
        add hl,de
        ld ix,e_tracks
        ld b,4
.cell:  ld a,(hl)
        inc hl
        ld c,(hl)
        inc hl
        sub 1
        jr c,.none              ; 0: go on
        jr nz,.note
        ld (ix+T_ON),0          ; 1: rest
        jr .none
.note:  dec a
        push hl
        push bc
        call e_note
        pop bc
        pop hl
.none:  ld de,T_SIZE
        add ix,de
        djnz .cell
        ld a,(e_step)
        inc a
        and 31
        ld (e_step),a
        jp e_voices

; The next pattern.
e_next: ld a,(e_only)
        or a
        jr z,.song
        dec a
        jr .set
.song:  ld a,(e_pos)
        ld hl,S_LEN
        cp (hl)
        jr c,.ok
        ld a,(S_LOOP)
        cp (hl)
        jr c,.ok
        xor a                   ; the end
        ld (e_play),a
        ret
.ok:    ld (e_place),a
        ld e,a
        inc a
        ld (e_pos),a
        ld d,0
        ld hl,S_LIST
        add hl,de
        ld a,(hl)
.set:   ld (e_patno),a
        add a,S_PATS/256
        ld h,a
        ld l,0
        ld (e_pat),hl
        ret

; Track IX plays note A (0-95), C = [chord][sound].
e_note: ld (ix+T_NOTE),a
        ld a,c
        rrca
        rrca
        rrca
        rrca
        and 15
        ld (ix+T_CHORD),a
        ld a,c
        call e_sound
        ld (ix+T_SND),l
        ld (ix+T_SND+1),h
        push hl
        pop iy
        xor a
        ld (ix+T_POS),a
        ld (ix+T_AGE),a
        ld (ix+T_SL),a
        ld (ix+T_SL+1),a
        ld (ix+T_ARPC),a
        ld (ix+T_TREM),a
        inc a
        ld (ix+T_ON),a
        ld (ix+T_FRESH),a
        ld a,(iy+I_SPEED)
        ld (ix+T_CNT),a
        ld a,(iy+I_ARP)
        ld (ix+T_ARPT),a
        ld a,(iy+I_NPITCH)
        ld (ix+T_NOIS),a
        ret
; HL = sound A and 15
e_sound:
        and 15
        ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        ld d,h
        ld e,l
        add hl,hl
        add hl,de               ; x 48
        ld de,S_SOUNDS
        add hl,de
        ret

e_voices:
        ld ix,e_tracks
        ld b,4
.t:     push bc
        call e_voice
        ld a,(ix+T_MUTE)
        or a
        jr z,.loud
        ld (ix+T_VOL),0
        ld (ix+T_MIX),0
.loud:  ld de,T_SIZE
        add ix,de
        pop bc
        djnz .t
        ld a,&3F                ; everything off, and then what is on
        ld (e_mix),a
        ld ix,e_tracks
        ld c,0
        call e_out
        ld ix,e_tracks+T_SIZE
        ld c,1
        call e_out
        ld c,2
        ld ix,e_tracks+2*T_SIZE
        ld a,(e_tracks+3*T_SIZE+T_MIX)
        or a
        jr z,.last              ; no drum
        bit 3,a
        jr z,.drum
        ld a,(ix+T_MIX)         ; on top of the bass, if there is one
        or a
        jr z,.drum
        call e_out
        ld a,(e_tracks+3*T_SIZE+T_NOUT)
        ld e,a
        ld d,6
        call e_reg
        ld hl,e_mix
        res 5,(hl)
        jr .mixer
.drum:  ld ix,e_tracks+3*T_SIZE
.last:  call e_out
.mixer: ld a,(e_mix)
        ld e,a
        ld d,7
        call e_reg
        pop iy
        pop ix
        ret

; Track IX goes to channel C of the chip (0-2).
e_out:  ld a,c
        add a,a
        ld d,a
        ld e,(ix+T_PER)
        call e_reg
        inc d
        ld e,(ix+T_PER+1)
        call e_reg
        ld b,c                  ; the bit of this channel
        inc b
        ld a,&80
.bit:   rlca
        djnz .bit
        ld b,a
        ld hl,e_mix
        bit 0,(ix+T_MIX)
        jr z,.notone
        ld a,b
        cpl
        and (hl)
        ld (hl),a
.notone:
        bit 1,(ix+T_MIX)
        jr z,.nonoise
        ld a,b
        add a,a
        add a,a
        add a,a
        cpl
        and (hl)
        ld (hl),a
        ld d,6
        ld e,(ix+T_NOUT)
        call e_reg
.nonoise:
        ld e,(ix+T_VOL)
        bit 2,(ix+T_MIX)
        jr z,.vol
        call e_wave
        ld e,16
.vol:   ld a,c
        add a,8
        ld d,a
        jp e_reg

; The chip's own shape. At the speed of the note it becomes a wave itself:
; the buzz.
e_wave: ld l,(ix+T_SND)
        ld h,(ix+T_SND+1)
        ld de,I_WAVE
        add hl,de
        ld a,(hl)
        ld b,a                  ; 1-8
        inc hl
        ld a,(hl)
        or a
        jr z,.note
        ld hl,1                 ; a speed of its own
.sp:    add hl,hl
        dec a
        jr nz,.sp
        jr .set
.note:  ld l,(ix+T_PER)
        ld h,(ix+T_PER+1)
        ld de,8
        add hl,de
        ld e,4
        ld a,b                  ; up and down takes twice as long
        and 3
        cp 3
        jr nz,.sh
        inc e
.sh:    srl h
        rr l
        dec e
        jr nz,.sh
        ld a,h
        or l
        jr nz,.set
        inc l
.set:   ld e,l
        ld d,11
        call e_reg
        ld e,h
        inc d
        call e_reg
        ld a,(ix+T_FRESH)       ; writing the shape starts it again
        or a
        ret z
        ld (ix+T_FRESH),0
        ld a,b
        add a,7
        ld e,a
        inc d
        jp e_reg

; What track IX sounds like in this frame.
e_voice:
        xor a
        ld (ix+T_VOL),a
        ld (ix+T_MIX),a
        ld a,(ix+T_ON)
        or a
        ret z
        ld l,(ix+T_SND)
        ld h,(ix+T_SND+1)
        push hl
        pop iy
        ld c,(ix+T_POS)         ; how loud
        call e_level
        ld (ix+T_VOL),a
        ld c,(iy+I_TONE)
        ld a,(iy+I_NOISE)
        or a
        jr z,.quiet
        set 1,c
        dec a
        jr z,.quiet
        set 3,c
.quiet: ld a,(iy+I_WAVE)
        or a
        jr z,.nowave
        set 2,c
.nowave:
        ld (ix+T_MIX),c
        ld a,(ix+T_CHORD)       ; the notes of a chord by turns
        or a
        jr z,.one
        ld e,a
        add a,a
        add a,e
        add a,(ix+T_ARPC)
        ld e,a
        ld d,0
        ld hl,e_chords
        add hl,de
        dec (ix+T_ARPT)
        jr nz,.same
        ld a,(iy+I_ARP)
        ld (ix+T_ARPT),a
        ld a,(ix+T_ARPC)
        inc a
        cp 3
        jr c,.arp
        xor a
.arp:   ld (ix+T_ARPC),a
.same:  ld a,(hl)
.one:   add a,(ix+T_NOTE)
        cp 96
        jr c,.high
        ld a,95
.high:  ld l,a
        ld h,0
        add hl,hl
        ld de,e_notes
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl                ; HL = the period
        ld a,(ix+T_AGE)
        cp (iy+I_CRUSH)
        jr nc,.clean
        ld d,h
        ld e,l
        ld b,4
.cr:    srl d
        rr e
        djnz .cr
        add hl,de
.clean: ld a,(iy+I_DEPTH)
        or a
        jr z,.steady
        ld a,(ix+T_AGE)
        cp (iy+I_DELAY)
        jr c,.steady
        ld a,(ix+T_TREM)
        inc a
        ld c,(iy+I_TSPEED)
        sla c
        cp c
        jr c,.tr
        xor a
.tr:    ld (ix+T_TREM),a
        cp (iy+I_TSPEED)
        jr c,.steady
        ld e,(iy+I_DEPTH)
        ld d,0
        add hl,de
.steady:
        ld a,(iy+I_SLIDE)
        or a
        jr z,.still
        ld e,(ix+T_SL)
        ld d,(ix+T_SL+1)
        add hl,de
        push hl
        ld hl,0
        bit 7,a
        jr z,.down
        neg
.down:  scf                     ; 1, 2, 4 ... 512
.dbl:   adc hl,hl
        or a
        dec a
        jr nz,.dbl
        bit 7,(iy+I_SLIDE)
        jr z,.add
        ex de,hl
        or a
        sbc hl,de
        jr .kept
.add:   add hl,de
.kept:  ld (ix+T_SL),l
        ld (ix+T_SL+1),h
        pop hl
        bit 7,h                 ; not off either end
        jr z,.pos
        ld hl,1
.pos:   ld a,h
        cp 16
        jr c,.still
        ld hl,&0FFF
.still: ld a,h
        or l
        jr nz,.per
        inc l
.per:   ld (ix+T_PER),l
        ld (ix+T_PER+1),h
        ld a,(ix+T_NOIS)
        ld (ix+T_NOUT),a
        add a,(iy+I_NSLIDE)
        and 31
        ld (ix+T_NOIS),a
        inc (ix+T_AGE)
        jr nz,.age
        dec (ix+T_AGE)
.age:   dec (ix+T_CNT)          ; on through the curve
        ret nz
        ld a,(iy+I_SPEED)
        ld (ix+T_CNT),a
        inc (ix+T_POS)
        ld a,(ix+T_POS)
        cp (iy+I_LEN)
        ret c
        ld a,(iy+I_END)
        or a
        jr z,.stop
        dec a
        jr z,.hold
        ld a,(iy+I_LOOP)
        cp (iy+I_LEN)
        jr c,.loop
        xor a
.loop:  ld (ix+T_POS),a
        ret
.hold:  dec (ix+T_POS)
        ret
.stop:  ld (ix+T_ON),0
        ret

; A = step C of the curve of sound IY.
e_level:
        push iy
        pop hl
        ld a,c
        rrca
        and 15
        add a,I_CURVE
        ld e,a
        ld d,0
        add hl,de
        ld a,(hl)
        bit 0,c
        jr nz,.odd
        rrca
        rrca
        rrca
        rrca
.odd:   and 15
        ret

; The chords: three notes, upwards from the lowest.
e_chords:
        db 0,0,0, 0,4,7, 0,3,8, 0,5,9, 0,3,7, 0,4,9, 0,5,8, 0,4,10
        db 0,3,10, 0,5,7, 0,3,6, 0,4,8, 0,12,24, 0,7,12, 0,4,11, 0,2,7
e_notes: incbin "notes.bin"
e_end:
