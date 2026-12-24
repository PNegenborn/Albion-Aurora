; ===========================================================================
;  ASTROMAN                                        by Peter Negenborn
;  (C) 1985 Albion Micro Ltd
;
;  Five pieces of a rocket lie about on a planet. Put them on the pad in the
;  right order, bring five tanks of fuel, and leave.
;
;  PLACES from left to right are words: the high byte counts pairs of dots,
;  and &1000 is the left edge of the picture. So a thing can be half outside
;  it, and IRIS slides it in with the "early" bit.
;  THE SKY is two colours in a check, changed in turns by line interrupts.
; ===========================================================================
VDATA   equ &10
VCTRL   equ &11
VREG    equ &12
VVAL    equ &13
KBD     equ &20
AYREG   equ &30
AYVAL   equ &31
SPRTAB  equ &3F80               ; behind the last row of the map
BG      equ &E800               ; 24 rows of the planet, without the pieces
GRID    equ &EE00               ; 24 x 32: 1 = rock
VEC     equ &FDFF

NBUGS   equ 10
BLEN    equ 16                  ; kind, x.x, y.y, vx, vy, age, hits, state, timer
B_METEOR equ 1
B_JELLY equ 2
B_DRONE equ 3
B_SPLIT equ 4
B_SMALL equ 5
B_LAYER equ 6
B_MINE  equ 7
B_SHOT  equ 8
B_PLANT equ 9
B_BOSS  equ 10
NSHOTS  equ 6
SLEN    equ 5                   ; on, x.x, y, and how it goes: bit 0 left, 1-2 up/down
NITEMS  equ 4
ILEN    equ 8                   ; kind, x.x, y, resting, age
I_FUEL  equ 1
I_GEM   equ 2
I_SHIELD equ 5
NPUFFS  equ 6
PLEN    equ 5                   ; picture, x.x, y, age
RKTX    equ &7C00               ; the rocket stands on column 27
PADY    equ 152
GROUNDY equ 176
JETMAX  equ 200

        org &6000

start:  di
        ld (oldsp),sp
        ld a,i
        ld (oldi),a
        ld hl,V+4
        ld de,V+5
        ld bc,VLEN-5
        ld (hl),0
        ldir
        call silence
        call video_init
        ld a,&FD                ; IM 2 reads VEC
        ld i,a
        ld hl,i_frame
        ld (VEC),hl
        im 2
        ld hl,&0010             ; a best score to beat: 10,000
        ld (best+1),hl
        ld hl,&1969
        ld (seed),hl
        ei
main:   call title
        jps c,quit
        call play
        jps main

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
        jps z,.pal
        ld a,8
        out (VREG),a
        ld a,255
        out (VVAL),a
        ld a,(&402E)            ; the register the ROM had chosen
        out (VREG),a
        ld a,(oldi)
        ld i,a
        im 1
        ld sp,(oldsp)
.key:   call escape
        jps z,.key
        ei
        ret

; ===========================================================================
;  Interrupts. Each one says which is the next.
; ===========================================================================
i_frame:
        push af
        push hl
        push bc
        in a,(VCTRL)
        ld hl,pal
        ld bc,&1010
.p:     ld a,c
        out (VREG),a
        ld a,(hl)
        out (VVAL),a
        inc hl
        inc c
        djnz .p
        ld a,8
        out (VREG),a
        ld hl,skylist
        ld a,(hl)
        out (VVAL),a
        inc hl
        ld a,(hl)
        out (VREG),a            ; the register is ready before the line comes
        inc hl
        ld a,(hl)
        ld (skycol),a
        inc hl
        ld (skyp),hl
        ld hl,i_sky
        ld (VEC),hl
        ld hl,clock
        inc (hl)
        ld a,1
        ld (newframe),a
        pop bc
        pop hl
        pop af
        ei
        reti
i_sky:  push af
        ld a,(skycol)
        out (VVAL),a
        push hl
        in a,(VCTRL)
        ld a,8
        out (VREG),a
        ld hl,(skyp)
        ld a,(hl)
        out (VVAL),a
        inc hl
        inc a
        jps z,.last
        ld a,(hl)
        out (VREG),a
        inc hl
        ld a,(hl)
        ld (skycol),a
        inc hl
        ld (skyp),hl
        pop hl
        pop af
        ei
        reti
.last:  ld hl,i_frame
        ld (VEC),hl
        pop hl
        pop af
        ei
        reti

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
        jps nz,copy
        ret

vreg:   out (VREG),a            ; register A = C; interrupts are off
        ld a,c
        out (VVAL),a
        ret

video_init:
        xor a
        ld c,0
        call vreg
        in a,(VCTRL)
        ld hl,vregs
.r:     ld a,(hl)
        inc hl
        cp 255
        jps z,.pots
        ld c,(hl)
        inc hl
        call vreg
        jps .r
.pots:  ld hl,pots
        ld de,pal
        ld bc,16
        ldir
        ld hl,0
        call setw
        ld hl,g_tiles
        ld bc,N_BASE*32
        call copy
        ld hl,&3800             ; the bar is black
        call setw
        ld b,128
.b:     xor a
        out (VDATA),a
        djnz .b
        ld hl,SPRTAB
        call setw
        ld a,&D0
        out (VDATA),a
        call spr_begin
        xor a
        call set_sky
        ld c,&65
        xor a
        jp vreg
vregs:  db 1,0, 2,&38, 4,&7F, 6,0, 7,0, 8,255, 9,0, 255

; HL = 64 x row D + 2 x column E. Spoils A.
place:  ld a,d
        rrca
        rrca
        ld h,a
        and &C0
        add a,e
        add a,e
        ld l,a
        ld a,h
        and 7
        ld h,a
        ret
; HL = the place in GRID of row D, column E. Spoils A.
grid:   ld a,d
        rrca
        rrca
        rrca
        ld h,a
        and &E0
        add a,e
        ld l,a
        ld a,h
        and 3
        add a,GRID/256
        ld h,a
        ret

; A = the rock at unit H, dot row B; 0 outside the picture. Keeps the others.
look:   ld a,h
        sub 16
        cp 128
        jps nc,.out
        push hl
        push de
        rrca
        rrca
        and 31
        ld e,a
        ld a,b
        rrca
        rrca
        rrca
        and 31
        ld d,a
        call grid
        ld a,d
        cp 24
        ld a,(hl)
        pop de
        pop hl
        ret c
.out:   xor a
        ret

; Row A of BG to the screen.
bgrow:  ld d,a
        ld e,0
        ld b,32
; B tiles of BG at row D, column E.
bgpart: call place
        push hl
        ld a,h
        add a,&38
        ld h,a
        call setw
        pop hl
        ld a,h
        add a,BG/256
        ld h,a
.o:     ld a,(hl)
        out (VDATA),a
        inc hl
        ld a,(hl)
        inc hl
        out (VDATA),a
        djnz .o
        ret
; Tile C (from 256 on: B = 1) at row D, column E of the screen.
poke:   call place
        ld a,h
        add a,&38
        ld h,a
        call setw
        ld a,c
        out (VDATA),a
        ld a,b
        nop
        out (VDATA),a
        ret

; ---- letters ----
; The text at DE to HL in video RAM.
print:  call setw
.c:     ld a,(de)
        or a
        ret z
        inc de
        call putc
        jps .c
putc:   add a,T_FONT-32
        out (VDATA),a
        xor a
        nop
        out (VDATA),a
        ret
digit:  and 15
        add a,'0'
        jps putc
; The score at HL (3 bytes BCD, low first) and a last 0. The place is set.
number: inc hl
        inc hl
        ld b,3
.b:     ld a,(hl)
        rrca
        rrca
        rrca
        rrca
        call digit
        ld a,(hl)
        call digit
        dec hl
        djnz .b
        xor a
        jps digit

; The text at DE in the middle of row B.
say:    push de
        ld c,33
.len:   ld a,(de)
        inc de
        dec c
        or a
        jps nz,.len
        srl c
        ld d,b
        ld e,c
        call place
        ld a,h
        add a,&38
        ld h,a
        pop de
        jp print

message:                        ; the text at DE in the sky for a while
        push de
        call message_off
        pop de
        ld a,120
        ld (msgt),a
        ld b,2
        jp say
message_off:
        xor a
        ld (msgt),a
        ld a,2
        jp bgrow

; ===========================================================================
;  A frame
; ===========================================================================
frame:  ld hl,newframe
.w:     ld a,(hl)
        or a
        jps z,.w
        ld (hl),0
        call put_sprites
        call hud
        ld a,(msgt)
        or a
        jps z,.nomsg
        dec a
        ld (msgt),a
        call z,message_off
.nomsg: jp sound

; The sky of planet A.
set_sky:
        ld l,a                  ; eleven colours each
        ld h,0
        ld e,l
        ld d,h
        add hl,hl
        add hl,hl
        add hl,de
        add hl,hl
        add hl,de
        ld de,g_skies
        add hl,de
        ld a,(hl)
        ld (pal+4),a
        inc hl
        ld a,(hl)
        ld (pal+5),a
        inc hl
        ld ix,skylist
        ld bc,&0914             ; nine changes, in registers 20 and 21
        ld d,27
.l:     ld (ix+0),d
        ld (ix+1),c
        ld a,(hl)
        ld (ix+2),a
        inc hl
        ld a,c
        xor 1
        ld c,a
        ld a,d
        add a,17
        ld d,a
        inc ix
        inc ix
        inc ix
        djnz .l
        ld (ix+0),255
        ret

; ---- the bar ----
hud:    ld a,(newhud)
        or a
        ret z
        xor a
        ld (newhud),a
        ld hl,&3802
        call setw
        ld hl,score
        call number
        ld a,' '
        call putc
        ld a,(combo)            ; how many times
        ld de,t_none
        cp 2
        jps c,.x1
        push af
        ld a,'X'
        call putc
        pop af
        call digit
        jps .x2
.x1:    call print.c
.x2:    ld hl,&3818
        ld de,t_hi
        call print
        ld hl,best
        call number
        ld hl,&3830
        ld de,t_stage
        call print
        ld a,(stage)
        inc a
        ld b,'0'-1
.ten:   inc b
        sub 10
        jps nc,.ten
        add a,10
        push af
        ld a,b
        call putc
        pop af
        call digit
        ld hl,&3842             ; astronauts, and the jetpack
        call setw
        ld a,(lives)
        ld e,a
        ld b,5
.man:   ld a,e
        or a
        ld c,0
        ld d,c
        jps z,.noman
        dec e
        ld c,T_MAN&255
        ld d,T_MAN/256
.noman: call out2
        djnz .man
        ld hl,&384E
        ld de,t_jet
        call print
        ld a,(jet)
        ld e,a
        ld b,8                  ; 25 to a cell
.jet:   ld a,e
        ld c,T_JET2&255
        sub 25
        jps nc,.full
        ld a,e
        ld c,T_JET1&255
        cp 12
        jps nc,.half
        ld c,T_JET0&255
.half:  xor a
.full:  ld e,a
        ld d,T_JET0/256
        call out2
        djnz .jet
        ld hl,&386A
        ld a,(bosshp)
        or a
        jps nz,.boss
        ld a,(piece)            ; what is next
        ld de,t_goal
.g:     or a
        jps z,.say
        dec a
.skip:  push af
.s:     ld a,(de)
        inc de
        or a
        jps nz,.s
        pop af
        jps .g
.say:   call print
        ld a,(piece)
        cp 5
        ret nz
        ld hl,&3874
        call setw
        ld a,(fuel)
        jp digit
.boss:  ld e,a                  ; the mothership: a cell for every 4 hits
        call setw
        ld b,11
.b:     ld a,e
        or a
        ld c,0
        ld d,c
        jps z,.nob
        ld c,T_BOSS&255
        ld d,T_BOSS/256
        sub 4
        jps nc,.bb
        xor a
.bb:    ld e,a
.nob:   call out2
        djnz .b
        ret
out2:   ld a,c
        out (VDATA),a
        ld a,d
        nop
        out (VDATA),a
        ret

; ---- sprites ----
spr_begin:
        ld hl,sprlist
        ld (sprend),hl
        ret
; Picture A at E, D; C = 2: mirrored. Keeps DE, IX, IY.
spr_add:
        ld hl,(sprend)
        push af
        ld a,l
        cp (sprlist+128)&255
        jps z,.full
        ld a,d
        dec a
        cp &D0                  ; never the end of the list by accident
        jps z,.full
        ld (hl),a
        inc hl
        ld (hl),e
        inc hl
        pop af
        add a,a                 ; four tiles each, 64 pictures
        add a,a
        ld (hl),a
        inc hl
        ld (hl),c
        inc hl
        ld (sprend),hl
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
        jps z,.end
        ld b,a
        ld a,(sprfirst)         ; so many always come first
        ld c,a
        ld hl,sprlist
        or a
        jps z,.rest
.f:     call .one
        dec b
        dec c
        jps nz,.f
.rest:  ld a,b                  ; B others, from HL on
        or a
        jps z,.end
        ld (sprbase),hl
        ld a,(turn)
        add a,3
.mod:   cp b
        jps c,.ok
        sub b
        jps .mod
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
        jps c,.nw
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

; Picture A at place HL, row D; C = 2: mirrored. Nothing if it is outside.
; Keeps HL, DE, IX, IY.
spr:    push bc
        push de
        push af
        ld a,l
        rla
        ld a,h
        rla
        jps c,.right
        cp 32
        jps nc,.in
        set 7,c                 ; IRIS takes 32 off it
        jps .go
.in:    sub 32
.go:    ld e,a
        pop af
        push hl
        call spr_add
        pop hl
        pop de
        pop bc
        ret
.right: cp 32                   ; from 256 on
        jps nc,.off
        sub 32
        jps .go
.off:   pop af
        pop de
        pop bc
        ret
; Place HL round the world.
wrap:   ld a,h
        cp 8
        jps c,.l
        cp 144
        ret c
        sub 136
        ld h,a
        ret
.l:     add a,136
        ld h,a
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
        jps z,.nf
        or 16
.nf:    ld c,a
        ld a,14
        out (AYREG),a
        in a,(AYVAL)
        cpl
        ld b,a
        and &30
        jps z,.j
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


; A = a random number below E. Keeps BC, DE, HL.
dice:   call random
        push hl
        push de
        ld l,0
        ld h,a
        ld d,0
        xor a
        ld b,b
        push bc
        ld b,8                  ; the high byte of A x E
        ld a,h
        ld hl,0
.m:     add hl,hl
        rla
        jps nc,.n
        add hl,de
        adc a,0
.n:     djnz .m
        ld a,h
        pop bc
        pop de
        pop hl
        ret

sine:   push hl                 ; A = 127 x sin(A)
        ld l,a
        ld h,g_sine/256
        ld a,(hl)
        pop hl
        ret

; ===========================================================================
;  Sound. An effect: per frame [period][period, bit 7 = noise][volume], 255
;  is the end. An effect takes the place of the music on its channel.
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
        jps z,.band
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        ld a,(hl)
        inc hl
        inc a
        jps z,.end
        dec a
        ld (ix+0),l
        ld (ix+1),h
        ld b,a
        jps .play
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
        ld hl,noisebits
        ld a,c
        add a,l
        ld l,a
        jps nc,.nh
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
        jps c,.ch
        ld a,7
        out (AYREG),a
        ld a,(mixer)
        out (AYVAL),a
        ret
noisebits: db &09,&12,&24


; The band. The
; tempo is a number that is added up every frame: it can be any speed.
;   A  the melody, B  a run over the chord with an echo, C  bass and drums
band:   ld hl,voice+2
        ld de,3
        ld (hl),0
        add hl,de
        ld (hl),0
        add hl,de
        ld (hl),0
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
        ld a,(hl)
        inc a
        and 127
        ld (hl),a
        ld e,a
        ld d,0
        ld hl,(tune)
        add hl,de
        ld a,(hl)
        or a
        jps z,.nolead
        call period
        ld (leadgoal),bc
        ld a,5
        ld (leadvol),a
        xor a
        ld (leadage),a
.nolead:
        ld bc,128
        add hl,bc
        ld a,(hl)
        or a
        ld (bassnew),a
        jps z,.nobass
        call period
        ld (bassper),bc
        ld a,11                 ; the envelope at the same pitch: 16 steps
        out (AYREG),a           ; are one wave. It never fits exactly, and
        ld a,c                  ; that is what makes it sound like a synth
        add a,8
        ld c,a
        jps nc,.er
        inc b
.er:    srl b
        rra
        srl b
        rra
        srl b
        rra
        srl b
        rra
        out (AYVAL),a
        ld a,12
        out (AYREG),a
        xor a
        out (AYVAL),a
        ld a,13
        out (AYREG),a
        ld a,8                  ; a saw
        out (AYVAL),a
        ld a,13
        ld (bassvol),a
.nobass:
        ld a,e
        and 15
        ld e,a
        ld hl,(tune)
        inc h                   ; the drums are 256 on
        add hl,de
        ld a,(hl)
        ld (drum),a
.same:  call .lead
        ld a,(mtick)
        cp 3
        ld a,(mstep)
        ld c,9
        jps c,.now
        sub 3                   ; an echo of three steps ago
        and 127
        ld c,7
.now:   ld e,a
        ld d,0
        ld a,(mtick)
        ld b,a
        ld a,c
        sub b
        jps nc,.loud
        xor a
.loud:  ld (voice+5),a
        ld hl,(tune)
        ld bc,272
        add hl,bc
        add hl,de
        ld a,(hl)
        call period
        ld a,(clock)            ; it floats a little, slowly
        rrca
        rrca
        rrca
        and 7
        ld hl,tremble
        add a,l
        ld l,a
        jps nc,.fl
        inc h
.fl:    ld a,(hl)
        ld l,a
        rla
        sbc a,a
        ld h,a
        add hl,bc
        ld (voice+3),hl
        ld hl,(bassper)
        ld (voice+6),hl
        ld hl,bassvol           ; the bass dies away
        ld a,(clock)
        and 1
        jps z,.bv
        ld a,(hl)
        cp 6
        jps c,.bv
        dec (hl)
.bv:    ld b,(hl)
        ld a,(mtick)            ; a buzz first, and then it closes
        cp 3
        jps nc,.shut
        ld b,16
.shut:  ld a,b
        ld (voice+8),a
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
        ld hl,&8001
        ld b,9
        jps .drum
.snare: cp 4
        ret nc
        ld hl,&8006
        add a,a
        add a,a
        ld b,a
        ld a,14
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
.lead:  ld hl,(leadgoal)        ; half of the way every frame
        ld de,(leadper)
        or a
        sbc hl,de
        sra h
        rr l
        ld a,h
        or l
        jps nz,.slide
        ld de,(leadgoal)
.slide: add hl,de
        ld (leadper),hl
        ld a,(leadage)
        inc a
        jps z,.old
        ld (leadage),a
.old:   ld c,a
        cp 13
        jps nc,.fade
        rrca
        jps c,.hold
        ld a,(leadvol)
        inc a
        ld (leadvol),a
        jps .hold
.fade:  and 7
        jps nz,.hold
        ld a,(leadvol)
        cp 5
        jps c,.hold
        dec a
        ld (leadvol),a
.hold:  ld a,c
        cp 24
        jps c,.still
        ld a,(clock)            ; slower than a flute does it
        rrca
        rrca
        and 7
        ld de,tremble
        add a,e
        ld e,a
        jps nc,.nc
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
period: push hl                 ; BC = the period of note A. Keeps DE, HL.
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
; Tune HL from the start.
set_tune:
        ld (tune),hl
        ld a,127
        ld (mstep),a
        ld a,255
        ld (macc),a
        ld a,(quiet)
        xor 1
        ld (music),a
        ret

; ===========================================================================
;  The title page. Carry: ESC, back to BASIC.
; ===========================================================================
title:  xor a
        ld (stage),a
        ld (piece),a
        ld (fuel),a
        ld (lives),a
        ld (bosshp),a
        ld (combo),a
        ld a,JETMAX
        ld (jet),a
        call clear_field
        ld hl,planet0
        call planet_in
        xor a                   ; the name
        call load_set
        ld de,&0502
        call put_set
        call pad
        ld d,10                 ; a dark window for the words
.pr:    ld e,1
.pc:    call place
        ld a,h
        add a,BG/256
        ld h,a
        ld (hl),0
        inc hl
        ld (hl),0
        inc e
        ld a,e
        cp 27
        jps c,.pc
        inc d
        ld a,d
        cp 18
        jps c,.pr
        call show
        ld hl,t_title
        call lines
        ld b,5                  ; a rocket that is ready
.r:     push bc
        ld a,b
        dec a
        call seg_tiles
        pop bc
        djnz .r
        ld hl,m_title
        call set_tune
        ld a,48
        ld (tempo),a
        ld hl,&0800
        ld (hx),hl
        ld hl,0
        ld (evening),hl
        ld a,1
        ld (newhud),a
.loop:  call frame
        call spr_begin
        ld hl,(hx)              ; Astroman flies by, and somebody after him
        ld de,150
        add hl,de
        ld (hx),hl
        ld a,h
        cp 160
        jps c,.on
        ld h,8
        ld (hx),hl
.on:    ld a,(clock)
        call sine
        sra a
        sra a
        sra a
        add a,112
        ld d,a
        ld a,(clock)
        rrca
        rrca
        and 1
        add a,S_FLY
        ld c,0
        call spr
        ld a,h
        sub 22
        jps c,.alone
        ld h,a
        ld a,(clock)
        add a,a
        call sine
        sra a
        sra a
        sra a
        sra a
        add a,110
        ld d,a
        ld a,(clock)
        rrca
        rrca
        rrca
        and 1
        add a,S_JELLY
        call spr
.alone: ld hl,(evening)
        inc hl
        ld (evening),hl
        ld a,l
        and 31
        jps nz,.noblink
        ld a,l
        and 32
        jps z,.see
        ld a,17
        ld d,a
        ld e,2
        ld b,22
        call bgpart
        jps .noblink
.see:   ld hl,&3C44
        ld de,t_press
        call print
.noblink:
        ld a,(evening)          ; the other page after some time
        or a
        jps nz,.keys
        ld a,(evening+1)
        rrca
        ld hl,t_title
        jps nc,.first
        ld hl,t_rules
.first: push hl
        ld a,10
.w:     push af
        ld d,a
        ld e,1
        ld b,24
        call bgpart
        pop af
        inc a
        cp 16
        jps c,.w
        pop hl
        call lines
.keys:  call key_m
        call z,mute
        call controls
        call escape
        scf
        ret z
        ld a,(fresh)
        and 16
        jps z,.loop
        call random
        or a
        ret
; Texts at HL: row, column, text, 0 ... 255
lines:  ld d,(hl)
        inc hl
        ld a,d
        inc a
        ret z
        ld e,(hl)
        inc hl
        push hl
        call place
        ld a,h
        add a,&38
        ld h,a
        pop de
        call print
        ex de,hl
        inc hl                  ; past its 0
        jps lines

; ===========================================================================
;  A planet
; ===========================================================================
clear_field:
        ld hl,field
        ld de,field+1
        ld bc,FIELDLEN-1
        ld (hl),0
        ldir
        xor a
        ld (music),a
        jp spr_begin

; The planet at HL: colours, sky, stars, hills and ground in BG and GRID.
planet_in:
        ld de,hazard
        ld bc,5
        ldir
        ld de,pal+12
        ld bc,4
        ldir
        ld (pname),hl
        ld a,(world)
        call set_sky
        ld hl,GRID
        ld de,GRID+1
        ld bc,767
        ld (hl),0
        ldir
        ld hl,BG                ; the bar
        ld de,BG+1
        ld bc,127
        ld (hl),0
        ldir
        ld hl,BG+128            ; 18 rows of sky with a star here and there
        ld de,18*32
.s:     push hl
        push de
        call random
        ld c,a
        call random
        pop de
        pop hl
        cp 11
        ld a,T_SKY&255
        jps nc,.sky
        ld a,c
        and 3
        jps z,.sky0
        dec a
.sky0:  add a,T_STAR&255
.sky:   ld (hl),a
        inc hl
        ld (hl),T_SKY/256
        inc hl
        dec de
        ld a,d
        or e
        jps nz,.s
        ld d,20                 ; hills
.h:     ld e,0
.hc:    ld a,d
        sub 20
        add a,a
        add a,a
        add a,a
        ld c,a
        ld a,e
        and 7
        add a,c
        add a,T_HILL&255
        call bg_put
        inc e
        bit 5,e
        jps z,.hc
        inc d
        ld a,d
        cp 22
        jps c,.h
.g:     ld e,0                  ; and rock
.gc:    ld a,d
        sub 22
        add a,a
        add a,a
        ld c,a
        ld a,e
        and 3
        add a,c
        add a,T_GROUND&255
        call bg_put
        call rock
        inc e
        bit 5,e
        jps z,.gc
        inc d
        ld a,d
        cp 24
        jps c,.g
        ret
; Tile 256 + A at row D, column E of BG. Keeps DE.
bg_put: push af
        call place
        ld a,h
        add a,BG/256
        ld h,a
        pop af
        ld (hl),a
        inc hl
        ld (hl),1
        ret
rock:   call grid
        ld (hl),1
        ret

; Set A of the tiles that come and go: to video RAM. setw is for main memory.
load_set:
        add a,a
        ld e,a
        ld d,0
        ld hl,sets
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld c,(hl)
        inc hl
        ld b,(hl)
        inc hl
        ld a,(hl)
        ld (setwide),a
        inc hl
        ld a,(hl)
        ld (sethigh),a
        inc hl
        push hl
        ld hl,N_BASE*32
        call setw
        pop hl
        ld (setdat),hl
        call copy
        ld (setmap),hl
        ret
; Its picture in BG, from row D, column E on.
put_set:
        call place
        ld a,h
        add a,BG/256
        ld h,a
        ld de,(setmap)
        ex de,hl                ; DE = in BG
        ld a,(sethigh)
.r:     push af
        push de
        ld a,(setwide)
        add a,a
        ld c,a
        ld b,0
        ldir
        pop de
        ex de,hl
        ld bc,64
        add hl,bc
        ex de,hl
        pop af
        dec a
        jps nz,.r
        ret

; The launch pad, in BG and GRID.
pad:    ld de,19*256+24
.p:     ld a,T_PAD&255
        call bg_put
        call rock
        inc e
        bit 5,e
        jps z,.p
        ld de,20*256+25
        call .leg
        ld de,20*256+30
.leg:   ld a,T_LEG&255
        call bg_put
        inc d
        ld a,T_LEG&255
        jp bg_put

show:   ld a,2                  ; rows 2 to 23
.r:     push af
        call bgrow
        pop af
        inc a
        cp 24
        jps c,.r
        ret

; Everything for the planet of this stage.
new_stage:
        call clear_field
        ld a,(stage)
.m:     cp 5
        jps c,.w
        sub 5
        jps .m
.w:     ld (world),a
        add a,a
        ld e,a
        ld d,0
        ld hl,planets
        add hl,de
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        call planet_in
        ld a,(body)
        call load_set
        ld de,(body+1)          ; row, column
        ld a,d
        ld d,e
        ld e,a
        call put_set
        ld a,(stage)            ; five platforms
.t:     cp 3
        jps c,.lay
        sub 3
        jps .t
.lay:   ld b,a
        ld hl,layouts
        ld de,15
        inc b
.la:    dec b
        jps z,.plats
        add hl,de
        jps .la
.plats: ld de,plats
        push de
        ld bc,15
        ldir
        pop ix
        ld b,5
.pl:    push bc
        ld c,1
        call platform
        ld de,3
        add ix,de
        pop bc
        djnz .pl
        call pad
        ld a,(hazard)           ; hungry plants
        cp 3
        jps nz,.noplants
        ld hl,&2C00
        call .plant
        ld hl,&4400
        call .plant
        ld hl,&6800
        call .plant
.noplants:
        ld a,JETMAX
        ld (jet),a
        ld a,150
        ld (spawnt),a
        ld (bonust),a
        ld (powert),a
        ld a,200
        ld (stormt),a
        ld a,3                  ; the next change is the first one
        ld (phasen),a
        call show
        call gauge
        ; who lies where: a round of five from anywhere, in steps of 1 to 4
        ld e,5
        call dice
        ld c,a
        ld e,4
        call dice
        inc a
        ld b,a
        ld hl,where
        ld e,5
.o:     ld (hl),c
        inc hl
        push hl
        ld a,c
        add a,a
        add a,c
        ld l,a
        ld h,0
        push de
        ld de,plats+2
        add hl,de
        ld a,(hl)               ; the length
        dec hl
        dec a
        ld e,a
        call dice
        add a,(hl)              ; somewhere on it
        pop de
        pop hl
        ld (hl),a
        inc hl
        ld a,c
        add a,b
        cp 5
        jps c,.nm
        sub 5
.nm:    ld c,a
        dec e
        jps nz,.o
        ld a,1
        ld (newhud),a
        ld a,(world)
        add a,a
        ld e,a
        ld d,0
        ld hl,tunes
        add hl,de
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        call set_tune
        ld a,(body+3)
        ld (tempo),a
        ld de,(pname)
        jp message
.plant: ld c,GROUNDY-16
        ld a,B_PLANT
        jp new_bug

; Mix tile 256 + A with the planet at row D, column E, as tile HL: where A has
; the sky, the planet stays. Keeps DE and HL.
blend:  push hl
        push de
        push af
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        call setw
        call place
        ld a,h
        add a,BG/256
        ld h,a
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        ld de,N_BASE            ; from the planet, or from the others
        or a
        sbc hl,de
        ld de,(setdat)
        jps nc,.own
        ld de,N_BASE
        add hl,de
        ld de,g_tiles
.own:   add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,de
        ex de,hl                ; DE = what is there
        pop af
        ld l,a
        ld h,1
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        ld bc,g_tiles
        add hl,bc               ; HL = what comes
        ld b,32
.b:     ld a,(hl)
        ld c,a
        and &E0
        cp &40
        jps nz,.l
        ld a,(de)
        xor c
        and &F0
        xor c
        ld c,a
.l:     ld a,(hl)
        and &0E
        cp 4
        jps nz,.o
        ld a,(de)
        xor c
        and &0F
        xor c
        ld c,a
.o:     ld a,c
        out (VDATA),a
        inc hl
        inc de
        djnz .b
        pop de
        pop hl
        ret

tunes:  dw m_space,m_rust,m_frost,m_rust,m_frost

; Platform IX in BG (or away again: C = 0) and in GRID.
platform:
        push ix
        pop hl
        ld a,l
        sub plats&255
        add a,a                 ; six tiles each
        ld (cell),a
        ld d,(ix+0)
        ld e,(ix+1)
        ld b,(ix+2)
.t:     push bc
        ld a,(cell)
        ld l,a
        ld h,0
        add hl,hl
        ld bc,under
        add hl,bc
        pop bc
        push bc
        push de
        push hl
        call place
        ld a,h
        add a,BG/256
        ld h,a                  ; HL = in BG, DE = what was there before
        pop de
        ld a,c
        or a
        jps nz,.keep
        ex de,hl
        ldi
        ldi
        pop de
        jps .done
.keep:  ldi
        ldi
        pop de
        pop bc
        push bc
        ld a,b                  ; both ends, and the middle
        cp 1
        ld a,T_PLAT+2&255
        jps z,.put
        ld a,e
        cp (ix+1)
        ld a,T_PLAT&255
        jps z,.put
        inc a
        ld l,a
        ld a,(hazard)
        cp 2
        ld a,l
        jps nz,.put
        ld a,T_ICE&255
.put:   push af
        ld a,(cell)
        ld l,a
        ld h,0
        ld bc,SLOTS+20
        add hl,bc
        pop af
        call blend
        ld b,h
        ld c,l
        call place
        ld a,h
        add a,BG/256
        ld h,a
        ld (hl),c
        inc hl
        ld (hl),b
.done:  ld hl,cell
        inc (hl)
        call grid
        pop bc
        ld (hl),c
        inc e
        djnz .t
        ret

; The piece A as it stands in the rocket.
seg_tiles:
        ld c,a
        add a,a
        ld b,a
        ld a,17
        sub b
        ld d,a
        ld e,27
        ld a,c
; Piece A with its top left at row D, column E, on the screen.
piece_at:
        add a,a
        add a,a
        add a,T_RKT&255
        ld c,a
        ld b,T_RKT/256
        call .two
        inc d
.two:   call .one
        inc e
        call .one
        dec e
        ret
.one:   call poke
        inc c
        ret
; Where piece A lies: row D, column E.
lies:   add a,a
        ld l,a
        ld h,0
        ld de,where
        add hl,de
        ld a,(hl)
        inc hl
        ld e,(hl)
        ld l,a
        add a,a
        add a,l
        ld l,a
        ld h,0
        push de
        ld de,plats
        add hl,de
        pop de
        ld a,(hl)
        sub 2
        ld d,a
        ret
lay:    push af                 ; draw it there, with the planet behind it
        call lies
        pop af
        add a,a
        add a,a
        ld c,a
        ld b,0
        ld hl,SLOTS
        add hl,bc
        add a,T_RKT&255
        call .two
        inc d
.two:   call .one
        inc e
        call .one
        dec e
        ret
.one:   push af
        call blend
        ld b,h
        ld c,l
        push hl
        call poke
        pop hl
        inc hl
        pop af
        inc a
        ret
lift:   call lies               ; and take it away
        push de
        ld b,2
        call bgpart
        pop de
        inc d
        ld b,2
        jp bgpart

gauge:  ld a,(fuel)             ; five lamps beside the rocket
        ld c,a
        ld de,18*256+30
        ld b,5
.l:     push bc
        ld a,c
        or a
        ld c,T_GAUGE&255
        jps z,.off
        ld c,T_GAUGE1&255
.off:   ld b,T_GAUGE/256
        call poke
        dec d
        pop bc
        ld a,c
        or a
        jps z,.n
        dec c
.n:     djnz .l
        ret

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
        ld a,2
        ld (nextlife),a         ; another astronaut at 20,000
.stage: call new_stage
        ld a,(stage)
        or a
        call nz,landing
        call scatter
        call enter
        ld hl,x_ready
        call play_a
        ld a,(world)
        cp 4
        call z,boss_in
.loop:  call escape
        jp z,.over
        call key_p
        call z,pause
        call key_m
        call z,mute
        call controls
        call tick
        call frame
        ld a,(away)             ; on board
        or a
        jps nz,.launch
        ld a,(dead)
        or a
        jps z,.loop
        dec a
        ld (dead),a
        jps nz,.loop
        ld a,(lives)
        or a
        jps z,.over
        call enter
        jps .loop
.launch:
        call launch
        ld hl,stage
        inc (hl)
        ld a,(hl)
        cp 99
        jps c,.stage
        ld (hl),0
        jps .stage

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
        ld de,t_over
        call message
        ld a,255
        ld (msgt),a
        ld b,230
.wait:  push bc
        call world_go
        call frame
        call controls
        pop bc
        ld a,b
        cp 140
        jps nc,.stay
        ld a,(fresh)
        and 16
        ret nz
.stay:  djnz .wait
        ret

; The rocket comes down, and falls to pieces.
landing:
        ld hl,x_land
        call play_a
        ld hl,&A800             ; 168 dots up
        ld (rise),hl
.l:     call spr_begin
        call rocket_spr
        ld a,1
        call flame
        call frame
        ld hl,(rise)
        ld a,h                  ; slower and slower
        srl a
        srl a
        add a,a
        add a,a
        add a,a
        add a,40
        ld e,a
        ld a,h
        cp 100
        ld d,0
        jps c,.slow
        inc d
.slow:  or a
        sbc hl,de
        jps c,.down
        ld (rise),hl
        jps .l
.down:  ld hl,x_boom2
        call play_a
        ld b,20                 ; a moment, and then: bang
.b:     push bc
        call spr_begin
        ld hl,0
        ld (rise),hl
        call rocket_spr
        call frame
        pop bc
        djnz .b
        ld bc,&0588
.p:     push bc
        ld a,b
        add a,a
        add a,a
        add a,a
        add a,a
        cpl
        add a,PADY+1
        ld c,a
        ld hl,RKTX
        call new_puff
        pop bc
        djnz .p
        ret
; The pieces on their platforms, one by one.
scatter:
        ld b,0
.p:     push bc
        ld a,b
        call lay
        pop bc
        push bc
        ld a,b
        call lies
        call at_tile
        call new_puff
        ld hl,x_place
        call play_c
        ld b,7
.w:     push bc
        call spr_begin
        call puffs
        call frame
        pop bc
        djnz .w
        pop bc
        inc b
        ld a,b
        cp 5
        jps c,.p
        ret
; HL, C = the place of row D, column E.
at_tile:
        ld a,e
        add a,a
        add a,a
        add a,16
        ld h,a
        ld l,0
        ld a,d
        add a,a
        add a,a
        add a,a
        ld c,a
        ret

launch: call message_off
        ld de,t_clear
        call message
        ld hl,x_clear
        call play_a
        ld hl,x_clear2
        call play_b
        ld hl,x_launch
        call play_c
        xor a
        ld (music),a
        ld hl,0
        ld (rise),hl
        ld (speed),hl
        ld d,9                  ; the tiles make way for sprites
.t:     push de
        ld e,27
        ld b,2
        call bgpart
        pop de
        inc d
        ld a,d
        cp 19
        jps c,.t
.l:     call spr_begin
        call rocket_spr
        ld a,(clock)
        rrca
        and 1
        call flame
        call puffs
        ld a,(clock)            ; smoke
        and 7
        jps nz,.nosmoke
        ld a,(rise+1)
        cp 40
        jps nc,.nosmoke
        call random
        and 31
        add a,&6C
        ld h,a
        ld l,0
        ld c,PADY-10
        call new_puff
.nosmoke:
        call frame
        ld hl,(speed)
        ld de,9
        add hl,de
        ld (speed),hl
        ld de,(rise)
        add hl,de
        ld (rise),hl
        ld a,h
        cp 184
        jps c,.l
        ld b,40
.w:     push bc
        call spr_begin
        call puffs
        call frame
        pop bc
        djnz .w
        ld a,(stage)            ; 1000 for every stage, up to 5000
        inc a
        cp 5
        jps c,.pts
        ld a,5
.pts:   ld b,a
.add:   ld a,&50
        call add_score
        call add_score
        djnz .add
        ret

; Five sprites, "rise" dots above the pad. Outside the picture: nothing.
rocket_spr:
        ld b,5
        ld c,0
.s:     push bc
        ld a,c                  ; piece C
        add a,a
        add a,a
        add a,a
        add a,a
        ld d,a
        ld a,(rise+1)
        add a,d
        jps c,.no
        cp PADY+1               ; up to 16 above the edge
        jps nc,.no
        ld d,a
        ld a,PADY-16
        sub d
        ld d,a
        ld a,S_SEG0
        add a,c
        ld hl,RKTX
        ld c,0
        call spr
.no:    pop bc
        inc c
        djnz .s
        ret
flame:  add a,S_FLAME
        ld e,a
        ld a,(rise+1)
        cp PADY
        ret nc
        ld d,a
        ld a,PADY-1
        sub d
        ld d,a
        ld a,e
        ld hl,RKTX
        ld c,0
        jp spr

; Astroman, on the ground.
enter:  ld hl,&4C00
        ld (hx),hl
        ld hl,(GROUNDY-16)*256
        ld (hy),hl
        ld hl,0
        ld (hvx),hl
        ld (hvy),hl
        xor a
        ld (facing),a
        ld (turbo),a
        ld (spread),a
        ld a,130
        ld (safe),a
        ld a,JETMAX
        ld (jet),a
        ret

tick:   call player
        call shooting
        call carrying
        call spawning
        call weather
world_go:
        call spr_begin
        call show_player
        call shots
        call bugs
        call items
        jp puffs

; ===========================================================================
;  Astroman
; ===========================================================================
player: ld hl,safe
        call count
        ld hl,turbo
        call count
        ld hl,spread
        call count
        ld a,(combot)           ; the chain of hits
        or a
        jps z,.nochain
        dec a
        ld (combot),a
        jps nz,.nochain
        ld (combo),a
        inc a
        ld (newhud),a
.nochain:
        ld a,(dead)
        or a
        ret nz
        ld a,(hazard)           ; on ice nothing goes quickly
        cp 2
        ld bc,&1216             ; to speed up, and to slow down
        jps nz,.rough
        ld bc,&0803
.rough: ld a,(ground)
        or a
        jps nz,.legs
        ld bc,&0E04
.legs:  ld hl,(hvx)
        ld a,(held)
        bit 2,a
        jps z,.nl
        ld a,2
        ld (facing),a
        ld a,b
        neg
        ld e,a
        ld d,255
        jps .push
.nl:    bit 3,a
        jps z,.brake
        xor a
        ld (facing),a
        ld e,b
        ld d,a
.push:  add hl,de
        jps .max
.brake: ld b,0                  ; C off it, but not past 0
        bit 7,h
        jps nz,.neg
        or a
        sbc hl,bc
        jps nc,.max
        ld hl,0
        jps .max
.neg:   add hl,bc
        jps nc,.max
        ld hl,0
.max:   ld de,185
        ld a,(carry)
        or a
        jps z,.free
        ld de,140
.free:  ld a,(turbo)
        or a
        jps z,.lim
        ld de,240
.lim:   call limit
        ld (hvx),hl
        ld a,(wind)             ; the storm pushes as well
        ld e,a
        rla
        sbc a,a
        ld d,a
        add hl,de
        ld de,(hx)
        add hl,de
        call wrap
        push hl                 ; a wall? In the way he goes
        ld a,(hvx+1)
        ld b,3
        rla
        jps c,.lft
        ld b,5
.lft:   ld a,h
        add a,b
        ld h,a
        ld a,(hy+1)
        add a,4
        ld b,a
        call look
        or a
        jps nz,.wall
        ld a,b
        add a,8
        ld b,a
        call look
        or a
.wall:  pop hl
        jps nz,.stop
        ld (hx),hl
        jps .y
.stop:  ld hl,0
        ld (hvx),hl

.y:     ld hl,(hvy)
        ld de,22
        add hl,de
        xor a
        ld (jetting),a
        ld a,(held)
        rrca
        jps nc,.nojet
        ld a,(turbo)
        or a
        jps nz,.jet
        ld a,(jet)
        or a
        jps nz,.use
        push hl                 ; empty: it only coughs
        ld a,(clock)
        and 15
        ld hl,x_empty
        call z,play_b
        pop hl
        jps .nojet
.use:   dec a
        ld (jet),a
        and 7
        jps nz,.jet
        inc a
        ld (newhud),a
.jet:   ld a,1
        ld (jetting),a
        ld de,-54
        ld a,(carry)
        or a
        jps z,.light
        ld de,-44
.light: add hl,de
        push hl
        ld a,(clock)
        and 3
        ld hl,x_jet
        call z,play_b
        pop hl
.nojet: bit 7,h                 ; at most 2.4 down and 1.8 up
        ld de,600
        jps z,.fast
        ld de,460
.fast:  call limit
        ld (hvy),hl
        ld de,(hy)
        ld a,d
        add a,15
        ld c,a                  ; the line under his feet, before
        ex de,hl
        add hl,de
        xor a
        ld (ground),a
        bit 7,d
        jps nz,.up
        ld a,h
        add a,16
        ld b,a
        xor c
        and &F8
        jps z,.sety
        ld a,b
        and &F8
        ld b,a
        push hl
        call feet
        pop hl
        jps z,.sety
        ld a,b
        sub 16
        ld h,a
        ld l,0
        ld de,0
        ld (hvy),de
        ld a,1
        ld (ground),a
        ld a,(jet)              ; and the jetpack fills up
        cp JETMAX
        jps nc,.sety
        add a,3
        cp JETMAX
        jps c,.j
        ld a,JETMAX
.j:     ld (jet),a
        ld a,(clock)
        and 7
        jps nz,.sety
        inc a
        ld (newhud),a
        jps .sety
.up:    ld a,h                  ; the top of the picture, and rock overhead
        cp 16
        jps c,.roof
        ld b,h
        push hl
        call feet
        pop hl
        jps z,.sety
        ld a,h
        and &F8
        add a,8
        ld h,a
        jps .bump
.roof:  ld h,16
.bump:  ld l,0
        ld de,0
        ld (hvy),de
.sety:  ld (hy),hl
        ret
; NZ: rock on row B under one of his feet.
feet:   ld hl,(hx)
        ld a,h
        add a,2
        ld h,a
        call look
        or a
        ret nz
        ld a,h
        add a,3
        ld h,a
        call look
        or a
        ret
count:  ld a,(hl)
        or a
        ret z
        dec (hl)
        ret

; HL between -DE and DE.
limit:  bit 7,h
        jps nz,.neg
        push hl
        or a
        sbc hl,de
        pop hl
        ret c
        ex de,hl
        ret
.neg:   push hl
        add hl,de
        bit 7,h
        pop hl
        ret z
        ld hl,0
        or a
        sbc hl,de
        ret

show_player:
        ld a,1
        ld (sprfirst),a
        ld a,(hy+1)
        ld d,a
        ld hl,(hx)
        ld c,0
        ld a,(dead)
        or a
        jps z,.alive
        cp 60
        ld a,S_STUN
        jps nc,.first
        xor a
        ld (sprfirst),a
        ret
.alive: ld a,(safe)             ; new here: he blinks
        and 4
        jps z,.see
        xor a
        ld (sprfirst),a
        jps .load
.see:   ld a,(facing)
        ld c,a
        ld a,(ground)
        or a
        jps z,.air
        ld a,(held)
        and 12
        ld a,S_STAND
        jps z,.first
        ld a,h
        rrca
        rrca
        and 1
        add a,S_STAND
        jps .first
.air:   ld a,(jetting)
        or a
        ld a,S_WALK
        jps z,.first
        ld a,(clock)
        rrca
        rrca
        and 1
        add a,S_FLY
.first: call spr
.load:  ld a,(shield)
        or a
        jps z,.bare
        ld a,(clock)
        and 2
        jps z,.bare
        ld a,S_RING
        call spr
.bare:  ld a,(carry)            ; what he carries is over his head
        or a
        ret z
        ld b,a
        ld a,d
        sub 14
        ld d,a
        ld a,b
        add a,S_SEG0-1          ; the tank comes after the five pieces
        ld c,0
        jp spr

; Something got him.
hurt:   ld a,(safe)
        ld b,a
        ld a,(dead)
        ld c,a
        ld a,(away)
        or b
        or c
        ret nz
        ld a,(shield)
        or a
        jps z,.naked
        xor a
        ld (shield),a
        ld a,60
        ld (safe),a
        ld hl,x_power
        jp play_a
.naked: ld a,100
        ld (dead),a
        ld hl,lives
        ld a,(hl)
        or a
        jps z,.none
        dec (hl)
.none:  xor a
        ld (combo),a
        inc a
        ld (newhud),a
        ld hl,x_die
        call play_a
        ld hl,x_boom2
        call play_b
        ld a,(carry)            ; a piece goes back, a tank falls down
        or a
        ret z
        ld b,a
        xor a
        ld (carry),a
        ld a,b
        dec a
        cp 5
        jp c,lay
        ld hl,(hx)
        ld a,h                  ; not beyond the edge
        cp 20
        jps nc,.l
        ld h,20
.l:     ld a,h
        cp 132
        jps c,.r
        ld h,132
.r:     ld a,(hy+1)
        ld c,a
        ld a,I_FUEL
        push ix                 ; it was the turn of somebody else
        call new_item
        pop ix
        ret

; ===========================================================================
;  His laser
; ===========================================================================
shooting:
        ld hl,reload
        call count
        ld a,(dead)
        ld b,a
        ld a,(held)
        and 16
        ret z
        ld a,(hl)
        or b
        ret nz
        ld (hl),9
        ld hl,x_laser
        call play_c
        ld b,0
        call .one
        ld a,(spread)
        or a
        ret z
        ld b,2                  ; and up and down
        call .one
        ld b,4
.one:   ld ix,shot
        ld de,SLEN
        ld c,NSHOTS
.f:     ld a,(ix+0)
        or a
        jps z,.free
        add ix,de
        dec c
        jps nz,.f
        ret
.free:  ld (ix+0),1
        ld hl,(hx)
        ld a,(facing)
        rrca                    ; 2 becomes 1: to the left
        or b
        ld (ix+4),a
        rrca
        ld a,7
        jps nc,.r
        ld a,-7
.r:     add a,h
        ld h,a
        ld (ix+1),l
        ld (ix+2),h
        ld a,(hy+1)
        ld (ix+3),a
        ret

shots:  ld ix,shot
        ld b,NSHOTS
.s:     push bc
        ld a,(ix+0)
        or a
        call nz,.one
        ld de,SLEN
        add ix,de
        pop bc
        djnz .s
        ret
.one:   ld a,(ix+4)
        rrca
        ld a,(ix+2)
        ld b,4                  ; eight dots a frame
        jps nc,.right
        ld b,-4
.right: add a,b
        ld (ix+2),a
        cp 9
        jps c,.gone
        cp 144
        jps nc,.gone
        ld h,a
        ld l,(ix+1)
        ld a,(ix+4)
        and 6
        jps z,.level
        and 2
        ld a,-2
        jps nz,.v
        ld a,2
.v:     add a,(ix+3)
        ld (ix+3),a
        cp 12
        jps c,.gone
.level: ld a,(ix+3)
        ld d,a
        add a,9
        ld b,a
        push hl
        ld a,h
        add a,4
        ld h,a
        call look
        pop hl
        or a
        jps nz,.gone
        ld a,(ix+4)
        and 1
        add a,a
        ld c,a
        ld a,S_LASER
        jp spr
.gone:  ld (ix+0),0
        ret

; ===========================================================================
;  Pieces and fuel
; ===========================================================================
carrying:
        ld a,(deny)
        or a
        jps z,.nd
        dec a
        ld (deny),a
.nd:    ld a,(flying)           ; on its way down into the rocket
        or a
        jps nz,falling
        ld a,(dead)
        or a
        ret nz
        ld a,(carry)
        or a
        jps z,.empty
        ld a,(hx+1)             ; over the pad?
        sub RKTX/256-4
        cp 9
        ret nc
        ld a,(hy+1)
        cp PADY-15
        ret nc
        ld (flyy),a
        ld a,(carry)
        ld (flying),a
        xor a
        ld (carry),a
        ret
.empty: ld a,(piece)
        cp 6
        jps z,.board
        cp 5
        ret nc
        ld b,0                  ; does he touch a piece?
.p:     ld a,(piece)
        cp b
        jps z,.look
        jps nc,.next            ; that one stands already
.look:  push bc
        ld a,b
        call lies
        call at_tile
        pop de                  ; D = which
        ld a,(hx+1)
        sub h
        add a,6
        cp 13
        jps nc,.no
        ld a,(hy+1)
        sub c
        add a,12
        cp 25
        jps nc,.no
        ld a,(piece)
        cp d
        jps nz,.wrong
        inc a
        ld (carry),a
        dec a
        call lift
        ld hl,x_pick
        jp play_a
.wrong: ld a,(deny)
        or a
        ret nz
        ld a,70
        ld (deny),a
        ld hl,x_deny
        call play_a
        ld de,t_first
        jp message
.no:    ld b,d
.next:  inc b
        ld a,b
        cp 5
        jps c,.p
        ret
.board: ld a,(bosshp)           ; not while she is there
        or a
        ret nz
        ld a,(hx+1)
        sub RKTX/256-4
        cp 9
        ret nc
        ld a,(hy+1)
        cp PADY-80
        ret c
        cp PADY
        ret nc
        ld a,1
        ld (away),a
        ret

falling:
        ld a,(flying)
        ld b,a
        cp 6
        ld c,PADY-64            ; a tank goes in halfway
        jps z,.to
        dec a                   ; a piece on top of the others
        add a,a
        add a,a
        add a,a
        add a,a
        ld c,a
        ld a,PADY-16
        sub c
        ld c,a
.to:    ld a,(flyy)
        add a,3
        ld (flyy),a
        cp c
        ret c
        xor a
        ld (flying),a
        ld a,&10
        call add_score
        ld a,b
        cp 6
        jps z,.tank
        dec a
        call seg_tiles
        ld hl,x_place
        call play_a
        ld hl,piece
        inc (hl)
        ld a,1
        ld (newhud),a
        ld a,(hl)
        cp 5
        ret c
        ld a,60
        ld (fuelt),a
        ld de,t_built
        jp message
.tank:  ld hl,x_fuel
        call play_a
        ld hl,tempo             ; every tank, the band gets more nervous
        inc (hl)
        ld hl,fuel
        inc (hl)
        ld a,1
        ld (newhud),a
        call gauge
        ld a,60
        ld (fuelt),a
        ld a,(fuel)
        cp 5
        ret c
        ld a,6
        ld (piece),a
        ld a,(bosshp)
        or a
        ld de,t_board
        jps z,.say
        ld de,t_mother
.say:   jp message

; ---- things that come down by parachute ----
; Kind A at place HL, row C.
new_item:
        ld ix,item
        ld b,NITEMS
        ld de,ILEN
        push af
.f:     ld a,(ix+0)
        or a
        jps z,.free
        add ix,de
        djnz .f
        pop af
        ret
.free:  pop af
        ld (ix+0),a
        ld (ix+1),l
        ld (ix+2),h
        ld (ix+3),c
        ld (ix+4),0
        ld (ix+5),0
        ld (ix+6),0
        ret
; Kind A from the sky, not over the rocket.
drop:   push af
        ld e,82
        call dice
        add a,20
        ld h,a
        ld l,0
        ld c,240                ; just above the picture
        pop af
        jps new_item

items:  ld a,(flying)
        or a
        jps z,.none
        dec a
        add a,S_SEG0
        ld hl,(flyy-1)          ; H = the row
        ld d,h
        ld hl,RKTX
        ld c,0
        call spr
.none:  ld ix,item
        ld b,NITEMS
.i:     push bc
        ld a,(ix+0)
        or a
        call nz,.one
        ld de,ILEN
        add ix,de
        pop bc
        djnz .i
        ret
.one:   inc (ix+5)
        jps nz,.age
        inc (ix+6)
.age:   ld h,(ix+2)
        ld l,(ix+1)
        ld a,(ix+4)
        or a
        jps nz,.rests
        ld a,(clock)            ; down, not quickly
        and 3
        jps z,.see
        inc (ix+3)
        ld a,(ix+3)
        cp 232
        jps nc,.see
        add a,16
        ld b,a
        push hl
        ld a,h
        add a,4
        ld h,a
        call look
        pop hl
        or a
        jps z,.see
        ld (ix+4),1
        jps .see
.rests: ld a,(ix+0)             ; only fuel waits for ever
        cp I_FUEL
        jps z,.still
        ld a,(ix+6)
        cp 2
        jps c,.still
        ld a,(ix+5)
        cp 100
        jps nc,.gone
        and 4
        jps nz,.touch
.still: ld a,(ix+3)             ; is the platform still there?
        add a,16
        ld b,a
        push hl
        ld a,h
        add a,4
        ld h,a
        call look
        pop hl
        ld (ix+4),a
.see:   ld d,(ix+3)
        ld a,(ix+0)
        add a,S_FUEL-1
        ld c,0
        call spr
        ld a,(ix+4)
        or a
        jps nz,.touch
        ld a,d
        sub 13
        ld d,a
        cp 208
        jps z,.touch
        ld a,S_CHUTE
        ld c,0
        call spr
.touch: ld a,(dead)
        or a
        ret nz
        ld a,(hx+1)
        sub h
        add a,6
        cp 13
        ret nc
        ld a,(hy+1)
        sub (ix+3)
        add a,12
        cp 25
        ret nc
        ld a,(ix+0)
        cp I_FUEL
        jps nz,.nice
        ld a,(carry)
        ld b,a
        ld a,(flying)
        or b
        ret nz
        ld a,6
        ld (carry),a
        ld hl,x_pick
        call play_a
.gone:  ld (ix+0),0
        ret
.nice:  ld (ix+0),0
        sub I_SHIELD
        jps nc,.power
        add a,I_SHIELD-I_GEM    ; 250, 500, 750
        ld b,a
        inc b
.v:     ld a,&25
        call add_score
        djnz .v
        ld hl,x_bonus
        jp play_a
.power: push af
        ld hl,x_power
        call play_a
        pop af
        jps z,.sh
        dec a
        jps z,.sp
        dec a
        jps z,.tu
        ld iy,bug               ; the bomb: everybody
        ld b,NBUGS
.b:     push bc
        push ix
        push iy
        pop ix
        ld a,(ix+0)
        or a
        jps z,.n
        cp B_BOSS
        jps nz,.k
        ld a,(bosshp)
        sub 8
        jps nc,.bh
        xor a
.bh:    inc a
        ld (bosshp),a
        jps .n
.k:     cp B_PLANT
        call nz,kill
.n:     pop ix
        ld de,BLEN
        add iy,de
        pop bc
        djnz .b
        ld a,1
        ld (newhud),a
        ld hl,x_boom2
        jp play_b
.sh:    inc a
        ld (shield),a
        ld de,t_shield
        jp message
.sp:    dec a
        ld (spread),a
        ld de,t_spread
        jp message
.tu:    dec a
        ld (turbo),a
        ld a,JETMAX
        ld (jet),a
        ld de,t_turbo
        jp message

; ===========================================================================
;  Who comes, and when
; ===========================================================================
spawning:
        ld a,(piece)            ; a tank, if there is none
        cp 5
        jps nz,.nofuel
        ld a,(carry)
        ld b,a
        ld a,(flying)
        or b
        jps nz,.nofuel
        ld hl,item
        ld de,ILEN
        ld b,NITEMS
.f:     ld a,(hl)
        cp I_FUEL
        jps z,.nofuel
        add hl,de
        djnz .f
        ld hl,fuelt
        ld a,(hl)
        or a
        jps z,.fuel
        dec (hl)
        jps .nofuel
.fuel:  ld a,I_FUEL
        call drop
.nofuel:
        ld a,(clock)
        and 3
        jps nz,.enemies
        ld hl,bonust            ; every fourteen seconds something to have
        dec (hl)
        jps nz,.nobonus
        ld (hl),175
        ld e,3
        call dice
        add a,I_GEM
        call drop
.nobonus:
        ld hl,powert
        dec (hl)
        jps nz,.enemies
        ld (hl),230
        ld e,4
        call dice
        add a,I_SHIELD
        call drop
.enemies:
        ld hl,spawnt
        dec (hl)
        ret nz
        ld a,(stage)            ; from 112 frames down to 52
        add a,a
        add a,a
        add a,a
        ld b,a
        ld a,(stage)
        cp 8
        jps c,.ok
        ld b,60
.ok:    ld a,112
        sub b
        ld (hl),a
        ld ix,bug               ; how many are there?
        ld b,NBUGS
        ld c,0
        ld de,BLEN
.c:     ld a,(ix+0)
        or a
        jps z,.n
        cp B_SMALL
        jps c,.y
        cp B_LAYER
        jps nz,.n
.y:     inc c
.n:     add ix,de
        djnz .c
        ld a,(stage)
        srl a
        add a,4
        cp 7
        jps c,.m
        ld a,7
.m:     cp c
        ret z
        ret c
        ld a,(stage)            ; more kinds as we go on
        ld e,3
        or a
        jps z,.pick
        ld e,5
        dec a
        jps z,.pick
        ld e,6
        dec a
        jps z,.pick
        ld e,8
.pick:  call dice
        ld e,a
        ld d,0
        ld hl,kinds
        add hl,de
        ld b,(hl)
        ld e,120                ; from the left or from the right
        ld a,b
        cp B_LAYER
        jps nz,.any
        ld e,40
.any:   call dice
        add a,24
        ld c,a
        ld hl,&0800
        call random
        rrca
        jps c,.side
        ld h,&90
.side:  ld a,b
; Kind A at place HL, row C. IX = the thing; Z: there was no room.
new_bug:
        ld ix,bug
        ld b,NBUGS
        ld de,BLEN
        push af
.f:     ld a,(ix+0)
        or a
        jps z,.free
        add ix,de
        djnz .f
        pop af
        xor a
        ret
.free:  push ix
        pop de
        ld b,BLEN
.z:     ld (de),a
        inc de
        djnz .z
        pop af
        ld (ix+0),a
        ld (ix+1),l
        ld (ix+2),h
        ld (ix+4),c
        ld (ix+10),1
        push hl
        ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        ld de,speeds-4
        add hl,de               ; how fast it comes in, and how many hits
        ld a,(hl)
        ld b,a
        ld a,(stage)            ; a little faster every stage
        cp 8
        jps c,.st
        ld a,8
.st:    add a,a
        add a,a
        add a,8
        bit 7,b
        jps z,.nn
        xor a
.nn:    add a,b
        and 127
        ld e,a
        ld d,0
        inc hl
        ld a,(hl)
        ld (ix+7),a
        rla
        sbc a,a
        ld (ix+8),a
        inc hl
        ld a,(hl)
        ld (ix+10),a
        pop hl
        ld a,h
        cp 72
        jps c,.right
        xor a
        sub e
        ld e,a
        sbc a,a
        ld d,a
.right: ld (ix+5),e
        ld (ix+6),d
        call random             ; not all in step
        ld (ix+9),a
        and 63
        add a,100
        ld (ix+12),a
        or 1
        ret
kinds:  db B_METEOR,B_METEOR,B_JELLY,B_JELLY,B_DRONE,B_SPLIT,B_LAYER,B_DRONE
; speed (bit 7: always the same), down, hits, points
speeds: db 85,60,1,&03
        db 40,0,1,&05
        db 60,0,1,&08
        db 60,70,1,&06
        db 110,-90,1,&04
        db 72,0,1,&12
        db 128,90,1,&03
        db 128,0,255,0
        db 128,0,3,&15
        db 128,0,255,0

; ---- the storm, and platforms that come and go ----
weather:
        ld a,(hazard)
        cp 4
        jps z,phase
        dec a
        ret nz
        ld a,(clock)
        and 1
        ret nz
        ld hl,stormt
        dec (hl)
        jps nz,.blow
        ld a,(wind)
        or a
        jps z,.start
        xor a                   ; calm again
        ld (wind),a
        ld (hl),220
        ret
.start: ld (hl),150
        call random
        rrca
        ld a,70
        jps c,.w
        ld a,-70
.w:     ld (wind),a
        ld hl,x_wind
        call play_c
        ld de,t_storm
        jp message
.blow:  ld a,(wind)
        or a
        ret z
        ld a,(hl)               ; sand
        and 7
        ret nz
        ld e,140
        call dice
        add a,24
        ld c,a
        ld a,(wind)
        rla
        ld hl,&0900
        jps nc,.s
        ld h,&8F
.s:     call new_puff
        ld (ix+0),S_DUST
        ret

; Every two and a half seconds the state of one of two platforms changes.
phase:  ld hl,phaset
        inc (hl)
        ld a,(hl)
        cp 125
        ret c
        ld (hl),0
        ld hl,phasen
        ld a,(hl)
        inc a
        and 3
        ld (hl),a
        ld c,0                  ; 0: first goes, 1: comes; 2, 3: the second
        rrca
        jps nc,.g
        inc c
.g:     ld ix,plats+3
        rrca
        jps nc,.p
        ld ix,plats+9
.p:     call platform
        ld d,(ix+0)
        ld e,(ix+1)
        ld b,(ix+2)
        jp bgpart

; ===========================================================================
;  Visitors
; ===========================================================================
bugs:   ld ix,bug
        ld b,NBUGS
.b:     push bc
        ld a,(ix+0)
        or a
        call nz,.one
        ld de,BLEN
        add ix,de
        pop bc
        djnz .b
        ret
.one:   inc (ix+9)
        ld hl,.show
        push hl
        dec a
        add a,a
        ld e,a
        ld d,0
        ld hl,.how
        add hl,de
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        jp (hl)
.how:   dw b_meteor,b_jelly,b_drone,b_split,b_split,b_layer,b_mine,b_shot,b_plant,b_boss
.show:  ld a,(ix+0)
        or a
        ret z
        cp B_BOSS
        ret z                   ; she does that herself
        cp B_SHOT
        call nz,shot_at
        ld a,(ix+0)
        or a
        ret z
        ld l,(ix+1)
        ld h,(ix+2)
        ld d,(ix+4)
        ld c,0
        bit 7,(ix+6)
        jps z,.f
        ld c,2
.f:     ld a,(ix+0)
        cp B_PLANT
        ld a,(ix+11)
        jps z,.pic
        ld a,(ix+9)
        rrca
        rrca
        rrca
        and 1
.pic:   ld b,a
        ld a,(ix+0)
        dec a
        add a,a
        add a,S_METEOR
        add a,b
        call spr
        ld a,(ix+0)             ; a plant bites only when it is open
        cp B_PLANT
        jps nz,.bite
        ld a,(ix+11)
        or a
        ret z
.bite:  call touch
        ret nc
        ld a,(safe)
        ld b,a
        ld a,(dead)
        or b
        ret nz
        ld a,(ix+0)
        cp B_PLANT
        call nz,burst
        jp hurt

; Carry: it is where Astroman is.
touch:  ld a,(hx+1)
        sub (ix+2)
        add a,5
        cp 11
        ret nc
        ld a,(hy+1)
        sub (ix+4)
        add a,11
        cp 23
        ret

; Is one of the lasers in it?
shot_at:
        ld iy,shot
        ld b,NSHOTS
.s:     ld a,(iy+0)
        or a
        jps z,.n
        ld a,(iy+2)
        sub (ix+2)
        add a,8
        cp 17
        jps nc,.n
        ld a,(iy+3)
        sub (ix+4)
        add a,8
        cp 16
        jps nc,.n
        ld (iy+0),0
        dec (ix+10)
        jps z,kill
        ld hl,x_hit
        jp play_a
.n:     ld de,SLEN
        add iy,de
        djnz .s
        ret

; The thing at IX is hit for good: points, times the chain.
kill:   ld hl,combo
        ld a,(hl)
        cp 8
        jps nc,.top
        inc (hl)
.top:   ld b,(hl)
        ld a,100
        ld (combot),a
        ld a,(ix+0)
        ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        ld de,speeds-1
        add hl,de
        ld a,(hl)
.pts:   call add_score
        djnz .pts
        ld a,(ix+0)
        cp B_SPLIT
        jps z,.split
        cp B_PLANT
        jps nz,burst
        ld (ix+11),2            ; its root is still there
        ld (ix+12),0
        call .puff
        ld (ix+4),240
        ret
.split: call burst              ; two little ones
        push ix
        ld l,(ix+1)
        ld h,(ix+2)
        ld c,(ix+4)
        push hl
        push bc
        ld a,B_SMALL
        call new_bug
        pop bc
        pop hl
        ld a,B_SMALL
        call new_bug
        jps z,.full
        call turn_x
        ld (ix+7),90
        ld (ix+8),0
.full:  pop ix
        ret
burst:  ld (ix+0),0
.puff:
kill.puff:
        push ix
        ld l,(ix+1)
        ld h,(ix+2)
        ld c,(ix+4)
        call new_puff
        pop ix
        ld hl,x_boom
        jp play_a

new_puff:                       ; at place HL, row C
        ld ix,puff
        ld b,NPUFFS
        ld de,PLEN
.f:     ld a,(ix+0)
        or a
        jps z,.free
        add ix,de
        djnz .f
        ld ix,puff
.free:  ld (ix+0),S_PUFF
        ld (ix+1),l
        ld (ix+2),h
        ld (ix+3),c
        ld (ix+4),0
        ret
puffs:  ld ix,puff
        ld b,NPUFFS
.p:     push bc
        ld a,(ix+0)
        or a
        call nz,.one
        ld de,PLEN
        add ix,de
        pop bc
        djnz .p
        ret
.one:   inc (ix+4)
        ld l,(ix+1)
        ld h,(ix+2)
        ld d,(ix+3)
        ld c,0
        cp S_DUST
        jps z,.sand
        ld a,(ix+4)
        cp 16
        jps nc,.gone
        rrca
        rrca
        rrca
        and 1
        add a,S_PUFF
        jp spr
.sand:  ld a,(wind)
        or a
        jps z,.gone
        rla
        ld a,2
        jps nc,.w
        ld a,-2
.w:     add a,h
        ld h,a
        ld (ix+2),a
        cp 8
        jps c,.gone
        cp 145
        jps nc,.gone
        ld a,S_DUST
        jp spr
.gone:  ld (ix+0),0
        ret

; IX moves with its speed, and comes back on the other side.
move:   ld l,(ix+1)
        ld h,(ix+2)
        ld e,(ix+5)
        ld d,(ix+6)
        add hl,de
        call wrap
        ld (ix+1),l
        ld (ix+2),h
move_y: ld l,(ix+3)
        ld h,(ix+4)
        ld e,(ix+7)
        ld d,(ix+8)
        add hl,de
        ld (ix+3),l
        ld (ix+4),h
        ret
turn_x: xor a
        sub (ix+5)
        ld (ix+5),a
        ld a,0
        sbc a,(ix+6)
        ld (ix+6),a
        ret
turn_y: xor a
        sub (ix+7)
        ld (ix+7),a
        ld a,0
        sbc a,(ix+8)
        ld (ix+8),a
        ret
; Carry: rock in the middle of it.
in_rock:
        ld a,(ix+2)
        add a,4
        ld h,a
        ld a,(ix+4)
        add a,8
        ld b,a
        call look
        rrca
        ret

b_meteor:
        call move
        ld a,(ix+4)
        cp 16
        call c,turn_y
        call in_rock
        ret nc
        jp burst

b_jelly:                        ; it comes after him, slowly
        ld a,(ix+9)
        and 3
        jps nz,.go
        ld bc,&0703
        ld de,52
        call chase
.go:    call move
        ld a,(ix+9)
        add a,a
        call sine
        rla
        jps c,.up
        inc (ix+4)
        bit 0,(ix+9)
        ret z
        dec (ix+4)
        ret
.up:    dec (ix+4)
        bit 0,(ix+9)
        ret z
        inc (ix+4)
        ret

; The speed of IX towards Astroman: B more a time from left to right, C x 4
; from top to bottom, and at most DE.
chase:  push de
        ld a,(hx+1)
        sub (ix+2)
        ld a,b
        jps nc,.r
        neg
.r:     call .wide
        ex de,hl
        ld l,(ix+5)
        ld h,(ix+6)
        add hl,de
        pop de
        push de
        call limit
        ld (ix+5),l
        ld (ix+6),h
        ld a,(hy+1)
        sub (ix+4)
        ld a,c
        jps nc,.d
        neg
.d:     add a,a
        add a,a
        call .wide
        ex de,hl
        ld l,(ix+7)
        ld h,(ix+8)
        add hl,de
        pop de
        call limit
        ld (ix+7),l
        ld (ix+8),h
        ret
.wide:  ld l,a
        rla
        sbc a,a
        ld h,a
        ret

b_drone:
        ld a,(ix+11)
        or a
        jps nz,.busy
        ld a,(ix+9)
        and 3
        jps nz,.move
        ld bc,&0803
        ld de,90
        call chase
        dec (ix+12)             ; a second or four
        jps z,.aim
        ld a,(ix+12)
        cp 70
        jps nc,.move
        ld (ix+12),40
.aim:   ld (ix+11),1
        ld (ix+12),32
        ret
.busy:  dec (ix+12)
        dec a
        jps nz,.dash
        ld a,(ix+12)            ; it stands still and shakes: take care
        and 2
        dec a
        add a,(ix+4)
        ld (ix+4),a
        ld a,(ix+12)
        or a
        ret nz
        ld (ix+11),2
        ld (ix+12),40
        ld a,(hx+1)             ; and there it goes
        sub (ix+2)
        ld l,a
        sbc a,a
        ld h,a
        add hl,hl
        add hl,hl
        ld de,300
        call limit
        ld (ix+5),l
        ld (ix+6),h
        ld a,(hy+1)
        sub (ix+4)
        ld l,a
        sbc a,a
        ld h,a
        add hl,hl
        add hl,hl
        ld de,560
        call limit
        ld (ix+7),l
        ld (ix+8),h
        ld hl,x_shot
        jp play_a
.dash:  ld a,(ix+12)
        or a
        jps nz,.move
        ld (ix+11),0
        ld (ix+12),130
.move:  call move
        ld a,(ix+4)             ; between the bar and the ground
        cp 18
        jps nc,.lo
        ld (ix+4),18
.lo:    cp GROUNDY-16
        ret c
        ld (ix+4),GROUNDY-16
        ret

b_split:
        ld l,(ix+1)             ; off everything it touches
        ld h,(ix+2)
        push hl
        ld l,(ix+3)
        ld h,(ix+4)
        push hl
        ld l,(ix+1)
        ld h,(ix+2)
        ld e,(ix+5)
        ld d,(ix+6)
        add hl,de
        call wrap
        ld (ix+1),l
        ld (ix+2),h
        call in_rock
        pop de
        pop hl
        jps nc,.y
        ld (ix+1),l
        ld (ix+2),h
        push de
        call turn_x
        pop de
.y:     push de
        call move_y
        call in_rock
        pop de
        jps c,.back
        ld a,(ix+4)
        cp 16
        jps c,.back
        cp GROUNDY-13
        ret c
.back:  ld (ix+3),e
        ld (ix+4),d
        jp turn_y

b_layer:
        ld l,(ix+1)
        ld h,(ix+2)
        ld e,(ix+5)
        ld d,(ix+6)
        add hl,de
        ld (ix+1),l
        ld (ix+2),h
        ld a,h                  ; it goes by once
        cp 7
        jps c,.gone
        cp 145
        jps nc,.gone
        dec (ix+12)
        ret nz
        ld (ix+12),75
        ld l,(ix+1)
        ld h,(ix+2)
        ld a,(ix+4)
        add a,8
        ld c,a
        ld a,B_MINE
        push ix
        call new_bug
        pop ix
        ld hl,x_mine
        jp play_c
.gone:  ld (ix+0),0
        ret

b_mine: ld a,(ix+9)
        cp 255
        jps nz,.on
        inc (ix+13)
        ld a,(ix+13)
        cp 3
        jp z,burst
.on:    ld a,(ix+2)             ; down until there is something
        add a,4
        ld h,a
        ld a,(ix+4)
        add a,15
        ld b,a
        call look
        or a
        ret nz
        jp move_y

b_shot: ld l,(ix+1)
        ld h,(ix+2)
        ld e,(ix+5)
        ld d,(ix+6)
        add hl,de
        ld (ix+1),l
        ld (ix+2),h
        call move_y
        ld a,(ix+2)
        cp 9
        jps c,.gone
        cp 144
        jps nc,.gone
        ld a,(ix+4)
        cp GROUNDY-10
        ret c
.gone:  ld (ix+0),0
        ret

b_plant:
        ld a,(ix+11)
        cp 2
        jps z,.root
        ld a,(hx+1)             ; is there somebody?
        sub (ix+2)
        add a,12
        cp 25
        jps nc,.shut
        ld a,(hy+1)
        cp 120
        jps c,.shut
        ld a,(ix+12)
        inc a
        ld (ix+12),a
        cp 28
        ret c
        ld (ix+12),28
        ld a,(ix+11)
        or a
        ret nz
        ld (ix+11),1
        ld hl,x_snap
        jp play_c
.shut:  ld (ix+11),0
        ld (ix+12),0
        ret
.root:  ld a,(ix+9)             ; it grows again after some fifteen seconds
        and 3
        ret nz
        inc (ix+12)
        ld a,(ix+12)
        cp 190
        ret c
        ld (ix+11),0
        ld (ix+12),0
        ld (ix+10),3
        ld (ix+4),GROUNDY-16
        ret

; ===========================================================================
;  The mothership
; ===========================================================================
boss_in:
        ld hl,&4C00
        ld c,216                ; from above
        ld a,B_BOSS
        call new_bug
        ld (ix+4),200
        ld (ix+4),&F0
        ld a,36
        ld (bosshp),a
        ld (newhud),a
        ld hl,m_boss
        call set_tune
        ld a,59
        ld (tempo),a
        ld hl,x_siren
        call play_a
        ld de,t_boss
        jp message

b_boss: ld a,(bosshp)
        or a
        jp z,.dies
        ld a,(ix+9)             ; to and fro, high up
        ld b,a
        and 1
        jps nz,.fly
        inc (ix+13)
.fly:   ld a,(ix+13)
        call sine
        sra a
        ld e,a
        sra a
        sra a
        ld d,a
        ld a,e
        sub d                   ; 3/8 of a sine
        add a,80
        ld (ix+2),a
        ld a,(ix+4)
        cp 40
        jps z,.there
        inc a                   ; she comes down first
        ld (ix+4),a
        jp .show
.there: ld a,(bosshp)
        cp 19
        ld c,95
        jps nc,.calm
        ld c,55                 ; half gone, and angry
.calm:  inc (ix+12)
        ld a,(ix+12)
        cp c
        jps c,.hits
        ld (ix+12),0
        call .fire
.hits:  ld iy,shot
        ld b,NSHOTS
.s:     ld a,(iy+0)
        or a
        jps z,.n
        ld a,(iy+2)
        sub (ix+2)
        add a,14
        cp 29
        jps nc,.n
        ld a,(iy+3)
        sub (ix+4)
        add a,8
        cp 17
        jps nc,.n
        ld (iy+0),0
        ld hl,bosshp
        dec (hl)
        ld a,1
        ld (newhud),a
        ld (ix+11),4
        ld hl,x_hit
        call play_a
        ld a,(bosshp)
        or a
        jps nz,.show
        ld (ix+12),0
        jps .show
.n:     ld de,SLEN
        add iy,de
        djnz .s
.show:  ld a,(hx+1)             ; do not fly into her
        sub (ix+2)
        add a,12
        cp 25
        jps nc,.draw
        ld a,(hy+1)
        sub (ix+4)
        add a,11
        cp 23
        call c,hurt
.draw:  ld a,(ix+11)
        or a
        jps z,.see
        dec (ix+11)
        rrca
        ret c
.see:   ld l,(ix+1)
        ld h,(ix+2)
        ld d,(ix+4)
        ld c,0
        ld a,S_BOSSC
        call spr
        ld a,h
        sub 8
        ld h,a
        ld a,S_BOSSL
        call spr
        ld a,h
        add a,16
        ld h,a
        ld c,2
        ld a,S_BOSSL
        jp spr
.fire:  ld b,3                  ; three at once, not all the same way
.sh:    push bc
        push ix
        ld l,(ix+1)
        ld h,(ix+2)
        ld a,(ix+4)
        add a,12
        ld c,a
        ld a,b
        push af
        ld a,B_SHOT
        call new_bug
        pop bc                  ; B = 3, 2, 1
        jps z,.no
        ld a,(hx+1)
        sub (ix+2)
        ld l,a
        sbc a,a
        ld h,a
        add hl,hl
        ld a,b
        sub 2                   ; -1, 0, 1
        add a,a
        add a,a
        add a,a
        add a,a
        add a,a
        add a,a
        ld e,a
        rla
        sbc a,a
        ld d,a
        add hl,de
        ld de,220
        call limit
        ld (ix+5),l
        ld (ix+6),h
        ld (ix+7),&30
        ld (ix+8),1
.no:    pop ix
        pop bc
        djnz .sh
        ld hl,x_shot
        jp play_a
.dies:  inc (ix+12)
        ld a,(ix+12)
        cp 90
        jps z,.gone
        and 7
        jps nz,.draw
        ld a,(ix+12)
        and 16
        add a,(ix+2)
        sub 8
        ld h,a
        ld l,0
        ld c,(ix+4)
        push ix
        call new_puff
        pop ix
        ld hl,x_boom
        call play_a
        jps .draw
.gone:  ld (ix+0),0
        ld b,10
.p:     ld a,&50
        call add_score
        djnz .p
        ld hl,x_boom2
        call play_a
        ld hl,m_frost
        call set_tune
        ld a,(body+3)
        ld (tempo),a
        ld de,t_won
        jp message

pause:  ld a,(music)
        push af
        xor a
        ld (music),a
.u1:    call frame
        call key_p
        jps z,.u1
.d:     call frame
        call key_p
        jps nz,.d
.u2:    call frame
        call key_p
        jps z,.u2
        pop af
        ld (music),a
        ret

mute:   ld hl,quiet
        ld a,(hl)
        xor 1
        ld (hl),a
        xor 1
        ld (music),a
.u:     call frame
        call key_m
        jps z,.u
        ret

new_best:
        ld hl,score+2
        ld de,best+2
        ld b,3
.c:     ld a,(de)
        cp (hl)
        jps c,.yes
        ret nz
        dec hl
        dec de
        djnz .c
        ret
.yes:   ld hl,score
        ld de,best
        ld bc,3
        ldir
        ld a,1
        ld (newhud),a
        ret

; Add A tens of points (BCD). Keeps everything.
add_score:
        push af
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
        ld (newhud),a
        ld b,(hl)               ; an extra ship? B = the digits of the
        dec hl                  ; 100,000s and the 10,000s
        ld a,(hl)
        srl b
        rra
        srl b
        rra
        srl b
        rra
        srl b
        rra
        ld b,a
        ld a,(nextlife)
        ld c,a
        ld a,b
        cp c
        jps c,.no
        ld a,c                  ; the next one 40,000 on
        add a,4
        daa
        ld (nextlife),a
        call more_life
.no:    pop bc
        pop hl
        pop af
        ret
more_life:
        ld hl,lives
        ld a,(hl)
        cp 6
        ret nc
        inc (hl)
        ld a,1
        ld (newhud),a
        ld hl,x_life
        jp play_a

; ===========================================================================
t_none:  db "  ",0
t_hi:    db "HI ",0
t_stage: db "STAGE ",0
t_jet:   db "JET ",0
t_goal:  db "1 ENGINE   ",0,"2 TANK     ",0,"3 CABIN    ",0,"4 DECK     ",0,"5 NOSE     ",0,"FUEL   OF 5",0,"ALL ABOARD ",0
t_title: db 11,2,"FIVE PIECES. PUT THEM",0
         db 12,2,"ON THE PAD, IN ORDER.",0
         db 13,2,"THEN FIVE TANKS OF FUEL.",0
         db 15,2,"PETER NEGENBORN  1985",0,255
t_rules: db 10,2,"UP       JETPACK",0
         db 11,2,"SPACE    LASER",0
         db 12,2,"S SHIELD   3 SPREAD",0
         db 13,2,"T TURBO    B BOMB",0
         db 15,2,"HIT AFTER HIT: TO X8",0,255
t_press: db "PRESS SPACE TO START",0
t_first: db " THE OTHER ONE FIRST ",0
t_built: db " IT STANDS. NOW FUEL ",0
t_board: db " ALL FULL. GET IN ",0
t_mother: db " FULL. NOW THE MOTHERSHIP ",0
t_storm: db " SANDSTORM ",0
t_shield: db " SHIELD ",0
t_spread: db " THREE LASERS ",0
t_turbo: db " TURBO ",0
t_boss:  db " MOTHERSHIP COMING ",0
t_won:   db " MOTHERSHIP GONE. GET AWAY ",0
t_clear: db " WE HAVE LIFT-OFF ",0
t_over:  db " NOBODY LEFT TO FLY IT ",0

        include "gfx.inc"
        org (($+255)/256)*256
g_sine:
        include "waves.inc"

; ===========================================================================
;  Variables (not on the tape)
; ===========================================================================
sprlist equ &F100               ; 32 x 4, at the start of a page
V       equ &F180
oldsp     equ V+0
oldi      equ V+2
pad0      equ V+3
clock     equ V+4
newframe  equ V+5
skyp      equ V+6
skycol    equ V+8
best      equ V+9
seed      equ V+12
held      equ V+14
fresh     equ V+15
sprend    equ V+16
sprfirst  equ V+18
sprbase   equ V+19
turn      equ V+21
chan      equ V+22
voice     equ V+28
mixer     equ V+37
music     equ V+38
quiet     equ V+39
tune      equ V+40
tempo     equ V+42
macc      equ V+43
mtick     equ V+44
mstep     equ V+45
leadper   equ V+46
leadgoal  equ V+48
leadvol   equ V+50
leadage   equ V+51
bassper   equ V+52
bassvol   equ V+54
bassnew   equ V+55
drum      equ V+56
newhud    equ V+57
pal       equ V+58
skylist   equ V+74
setwide   equ V+104
sethigh   equ V+105
setmap    equ V+106
evening   equ V+108
hazard    equ V+110
body      equ V+111
pname     equ V+115
world     equ V+117
score     equ V+118
lives     equ V+121
nextlife  equ V+122
stage     equ V+123
score_end equ V+124
field     equ V+124
msgt      equ V+124
hx        equ V+125
hy        equ V+127
hvx       equ V+129
hvy       equ V+131
facing    equ V+133
ground    equ V+134
jetting   equ V+135
safe      equ V+136
dead      equ V+137
away      equ V+138
reload    equ V+139
jet       equ V+140
turbo     equ V+141
spread    equ V+142
shield    equ V+143
combo     equ V+144
combot    equ V+145
wind      equ V+146
stormt    equ V+147
phaset    equ V+148
phasen    equ V+149
spawnt    equ V+150
bonust    equ V+151
powert    equ V+152
fuelt     equ V+153
piece     equ V+154
fuel      equ V+155
carry     equ V+156
deny      equ V+157
flying    equ V+158
flyy0     equ V+159
flyy      equ V+160
bosshp    equ V+161
rise      equ V+162
speed     equ V+164
plats     equ V+166
where     equ V+181
shot      equ V+191
item      equ V+221
puff      equ V+253
bug       equ V+283
field_end equ V+443
FIELDLEN equ field_end-field
VLEN    equ field_end-V
setdat    equ field_end          ; not cleared for a planet
cell      equ field_end+2
under     equ field_end+3        ; what the platforms hide
