; ===========================================================================
;  Sound. An effect is [period][period, bit 7 = hiss][loud] for every picture,
;  255 ends it; it takes the place of the music on channel A or B.
;  The music has LAYERS. With HEAT 0 there is only the bass. 1 brings the
;  drums, 2 the chords, 3 the tune, 4 the cymbals; and every step is faster.
; ===========================================================================
f_sfx:  ld a,(v_sfx_n)
sfx_a:  push hl
        ld hl,chan
        jps sfx_go
sfx_b:  push hl
        ld hl,chan+2
sfx_go: push de
        push bc
        ex de,hl
        ld l,a
        ld h,0
        add hl,hl
        ld bc,effects
        add hl,bc
        ld c,(hl)
        inc hl
        ld b,(hl)
        ex de,hl
        ld (hl),c
        inc hl
        ld (hl),b
        pop bc
        pop de
        pop hl
        ret
f_music:                        ; tune n from the start, 0 is silence
        ld a,(v_music_n)
        ld (music),a
        or a
        ret z
        dec a
        add a,a
        ld l,a
        ld h,0
        ld de,tunes
        add hl,de
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        ld (tune),hl
        ld a,255
        ld (mstep),a
        ld (macc),a
        ret
f_heat: ld a,(v_heat_h)
        ld (heat),a
        ld e,a                  ; from 137 to 190 beats a minute
        add a,a
        add a,e
        add a,47
        ld (tempo),a
        ret
hush:   ld bc,&0308
.h:     ld a,c
        out (AYREG),a
        xor a
        out (AYVAL),a
        inc c
        djnz .h
        ret

sound:  call band
        ld a,&38
        ld (mixer),a
        ld ix,chan
        ld c,0
.ch:    ld a,c
        cp 2
        jps z,.band
        ld l,(ix+0)
        ld h,(ix+1)
        ld a,h
        or l
        jps z,.band
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        ld b,(hl)
        inc hl
        ld a,b
        inc a
        jps z,.end
        ld (ix+0),l
        ld (ix+1),h
        jps .play
.end:   ld (ix+0),a
        ld (ix+1),a
.band:  ld hl,voice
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
        jps nz,.noise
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
        jps .vol
.noise: ld a,6
        out (AYREG),a
        ld a,e
        out (AYVAL),a
        ld a,c
        or a
        ld a,&09
        jps z,.nb
        dec c
        ld a,&12
        jps z,.nb1
        ld a,&24
.nb1:   inc c
.nb:    ld hl,mixer
        xor (hl)
        ld (hl),a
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
        jps c,.ch
        ld a,7
        out (AYREG),a
        ld a,(mixer)
        out (AYVAL),a
        ret

band:   xor a
        ld (voice+2),a
        ld (voice+5),a
        ld (voice+8),a
        ld a,(music)
        or a
        ret z
        ld a,(tempo)
        ld b,a
        ld a,(macc)
        add a,b
        ld (macc),a
        ld hl,mtick
        jps c,.step
        inc (hl)
        jps .same
.step:  ld (hl),0
        ld hl,mstep
        inc (hl)
        ld e,(hl)
        ld d,0
        ld hl,(tune)            ; 256 steps of tune
        add hl,de
        ld a,(hl)
        or a
        jps z,.nolead
        cp 1
        jps z,.rest
        call period
        ld (leadper),bc
        ld a,13
        ld (leadvol),a
        xor a
        ld (leadage),a
        jps .nolead
.rest:  xor a
        ld (leadvol),a
.nolead: ld hl,(tune)           ; the chord of this bar: 3 notes and a bass
        inc h
        ld a,e
        rrca
        rrca
        and &3C
        ld c,a
        ld b,0
        add hl,bc
        ld (chord),hl
        ld bc,3
        add hl,bc
        ld c,(hl)
        ld hl,(tune)
        inc h
        ld a,e
        and 15
        add a,64
        ld e,a
        add hl,de
        ld a,(hl)
        or a
        jps z,.nobass
        dec a
        add a,c
        call period
        ld (bassper),bc
        ld a,14
        ld (bassvol),a
.nobass: ld a,(mstep)
        and 31
        add a,80
        ld e,a
        ld hl,(tune)
        inc h
        add hl,de
        ld a,(hl)
        ld (drum),a
.same:  ld a,(heat)
        cp 3
        jps c,.nol
        ld hl,(leadper)         ; the tune, trembling when it is held
        ld a,(leadage)
        inc a
        jps z,.old
        ld (leadage),a
.old:   cp 12
        jps c,.still
        and 4
        jps z,.still
        inc hl
.still: ld (voice),hl
        ld a,(leadvol)
        ld (voice+2),a
        ld a,(leadage)
        and 7
        jps nz,.nol
        ld hl,leadvol
        ld a,(hl)
        cp 8
        jps c,.nol
        dec (hl)
.nol:   ld a,(heat)
        cp 2
        jps c,.noarp
        ld hl,arpn              ; the chord, a note every second picture
        inc (hl)
        ld a,(hl)
        cp 12
        jps c,.an
        xor a
        ld (hl),a
.an:    rrca
        and 7
        ld c,0
        cp 3
        jps c,.lo
        sub 3
        ld c,12
.lo:    ld e,a
        ld d,0
        ld hl,(chord)
        add hl,de
        ld a,(hl)
        add a,c
        call period
        ld (voice+3),bc
        ld a,(mtick)
        ld b,a
        ld a,10
        sub b
        jps nc,.av
        xor a
.av:    ld (voice+5),a
.noarp: ld hl,(bassper)
        ld (voice+6),hl
        ld hl,bassvol
        ld a,(mtick)
        and 1
        jps z,.bv
        ld a,(hl)
        cp 7
        jps c,.bv
        dec (hl)
.bv:    ld a,(hl)
        ld (voice+8),a
        ld a,(heat)
        ld b,a
        or a
        ret z
        ld a,(drum)
        or a
        ret z
        ld c,a
        ld a,(mtick)
        dec c
        jps z,.kick
        dec c
        jps z,.snare
        or a
        ret nz
        ld a,b
        cp 4
        ret c
        ld hl,&8001
        ld b,10
        jps .drum
.snare: cp 4
        ret nc
        ld hl,&8007
        add a,a
        add a,a
        ld b,a
        ld a,15
        sub b
        ld b,a
        jps .drum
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
kicks:  dw 650,1200,2300
period: push hl                 ; BC = the period of note A. Keeps DE, HL
        push de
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
        pop hl
        ret
chan    equ SV+0
voice   equ SV+6
mixer   equ SV+15
music   equ SV+16
tune    equ SV+17
mstep   equ SV+19
macc    equ SV+20
mtick   equ SV+21
heat    equ SV+22
tempo   equ SV+23
leadper equ SV+24
leadvol equ SV+26
leadage equ SV+27
chord   equ SV+28
bassper equ SV+30
bassvol equ SV+32
drum    equ SV+33
arpn    equ SV+34
