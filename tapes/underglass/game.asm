; ===========================================================================
;  UNDER GLASS                                      by Ruth Halliwell
;  (C) 1985 Halliwell & Daughter, Darwen
;
;  A glasshouse, a gardener, and a copper kettle. The water that lifts her is
;  the water that the plants get.
;
;  THE POND is not drawn. IRIS counts the lines, and we take three from the
;  scroll register for every one of them: so the house stands upside down in
;  it, half as high, with every leaf that has just grown.
;  THE SKY is two colours in a check. A line interrupt changes one of them,
;  the next one the other, and the glass mixes the rest.
;  A PLANT is made in main memory first and then put on the screen, so that
;  it never blinks.
; ===========================================================================
VDATA   equ &10
VCTRL   equ &11
VREG    equ &12
VVAL    equ &13
KBD     equ &20
AYREG   equ &30
AYVAL   equ &31
SPRTAB  equ &3F80               ; behind the last row of the map
BG      equ &E800               ; 24 rows of the room without its plants
GRID    equ &EE00               ; 24 x 32: bit 0 to stand on, bits 4-7 plant
VEC     equ &FDFF

NPLANTS equ 8
PLEN    equ 16                  ; row, column, height, flower, grown, drops,
P_G     equ 4                   ; what is on the screen, clock
P_W     equ 5
P_SHOWN equ 6
P_T     equ 7
NDROPS  equ 18
DLEN    equ 6                   ; kind, x, y, vx, vy, age
D_DROP  equ 1
D_SPRAY equ 2
D_SPL   equ 3
D_PUFF  equ 4
NBUGS   equ 7
BLEN    equ 16                  ; kind, x.x, y.y, vx, vy, age, hits, state, plant
B_APHID equ 1
B_SNAIL equ 2
B_WASP  equ 3
B_BALL  equ 4
B_BFLY  equ 5
FULL    equ 80                  ; a kettle of water
FLOOR   equ 19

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
        ld hl,&1862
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
; Line 192: the picture is done. Everything back for the top of the next.
i_frame:
        push af
        push hl
        push bc
        in a,(VCTRL)
        ld a,6
        out (VREG),a
        xor a
        out (VVAL),a
        ld a,7
        out (VREG),a
        xor a
        out (VVAL),a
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

; The end of a band of the sky: one colour, and quickly.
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
        cp 151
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
.last:  ld hl,i_pond
        ld (VEC),hl
        pop hl
        pop af
        ei
        reti

; Line 151: the stone edge. It only has colours that stay as they are, so
; nobody sees that the others get wet. Then we wait for line 157 in a HALT:
; from there on every line takes exactly 224 T-states.
i_pond: push af
        push hl
        push bc
        in a,(VCTRL)
        ld a,8
        out (VREG),a
        ld a,157
        out (VVAL),a
        ld hl,i_sync
        ld (VEC),hl
        ld hl,wetpal
        ld bc,&0C14
.p:     ld a,c
        out (VREG),a
        ld a,(hl)
        out (VVAL),a
        inc hl
        inc c
        djnz .p
        ld a,6
        out (VREG),a
        ei
        halt
        ld hl,pondtab
        ld b,32
        ld a,24                 ; 391 T-states: the end of line 159
.w:     dec a
        jr nz,.w
        nop
.line:  ld a,(hl)               ; 7    to the left or right
        out (VVAL),a            ; 11
        inc hl                  ; 6
        ld a,7                  ; 7
        out (VREG),a            ; 11
        ld a,(hl)               ; 7    and which line it is
        out (VVAL),a            ; 11
        inc hl                  ; 6
        ld a,6                  ; 7
        out (VREG),a            ; 11
        ld a,7                  ; 7
.d:     dec a                   ; 107
        jr nz,.d
        ld a,r                  ; 9
        nop                     ; 4
        djnz .line              ; 13: 224 together
        ld hl,i_frame
        ld (VEC),hl
        ld a,8
        out (VREG),a
        ld a,255
        out (VVAL),a
        pop bc
        pop hl
        pop af
        ei
        reti
i_sync: in a,(VCTRL)
        reti                    ; interrupts stay off: we are still in i_pond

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
        xor a
        out (VCTRL),a
        ld a,&40
        out (VCTRL),a
        ld hl,g_tiles
        ld bc,N_TILES*32
        call copy
        ld hl,&3800             ; the bar is black
        call setw
        ld b,128
.b:     xor a
        out (VDATA),a
        djnz .b
        di
        call no_sprites
        call spr_begin
        ld a,1
        ld (today),a
        call set_sky
        call pond
        ld c,&65
        xor a
        jp vreg
vregs:  db 1,0, 2,&38, 4,&7F, 6,0, 7,0, 8,255, 9,0, 255
no_sprites:
        ld a,SPRTAB&255
        out (VCTRL),a
        ld a,SPRTAB/256+&40
        out (VCTRL),a
        ld a,&D0
        out (VDATA),a
        ret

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
; A = what is in GRID at pixel C, B. Keeps the others.
look:   push hl
        push de
        ld a,b
        rrca
        rrca
        rrca
        and 31
        ld d,a
        ld a,c
        rrca
        rrca
        rrca
        and 31
        ld e,a
        call grid
        ld a,d
        cp 24
        ld a,(hl)
        jps c,.in
        xor a
.in:    pop de
        pop hl
        ret

; Row A of BG to the screen.
bgrow:  ld d,a
        ld e,0
        call place
        push hl
        ld a,h
        add a,&38
        ld h,a
        call setw
        pop hl
        ld a,h
        add a,BG/256
        ld h,a
        ld b,64
.o:     ld a,(hl)
        out (VDATA),a
        inc hl
        djnz .o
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

; The text at DE under the bar for a while.
message:
        push de
        call message_off
        pop de
        ld (msgp),de
        ld a,130
        ld (msgt),a
        ld b,3
        jp say
message_off:
        push ix                 ; a plant may be busy with it
        ld a,3
        call bgrow
        ld a,3
        call plants_in
        pop ix
        ret
; Row A has been wiped: plants that come there must be drawn again.
plants_in:
        inc a
        ld c,a
        ld ix,plant
        ld b,NPLANTS
.p:     ld a,(ix+0)
        or a
        jps z,.n
        sub (ix+2)
        sub 5
        cp c
        jps nc,.n
        ld (ix+P_SHOWN),255
.n:     ld de,PLEN
        add ix,de
        djnz .p
        ret

; ===========================================================================
;  A frame
; ===========================================================================
frame:  ld hl,newframe
.w:     ld a,(hl)
        or a
        jps z,.w
        ld (hl),0
        call pond
        call put_sprites
        call hud
        ld a,(msgt)
        or a
        jps z,.nomsg
        dec a
        ld (msgt),a
        call z,message_off
.nomsg: jp sound

; What the scroll registers must be in every line of the pond. Line 160 shows
; line 151, 161 shows 149, and so on; and the water moves.
pond:   ld a,(clock)
        ld e,a
        ld d,g_wave1/256
        ld a,(rough)
        or a
        jps z,.calm
        dec a
        ld (rough),a
        inc d
        inc d
.calm:  ld hl,pondtab
        ld b,32
        ld c,-9
.l:     ld a,(de)
        ld (hl),a
        inc hl
        inc d
        ld a,(de)
        dec d
        add a,c
        ld (hl),a
        inc hl
        ld a,e
        add a,13
        ld e,a
        dec c
        dec c
        dec c
        djnz .l
        ret

; The sky of now, from today and the time.
; Every step of the clock changes one of the eleven colours to that of the
; next part of the day, the ones near the ground first.
set_sky:
        ld a,(step)             ; part A of the day, and B steps in it
        ld b,255
.d:     inc b
        sub 11
        jps nc,.d
        add a,11
        ld c,a                  ; C = how many have changed
        ld l,b                  ; HL = 11 x B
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
        ld de,now
        ld b,11
.c:     ld a,b
        dec a
        cp c                    ; the last C of them are of the next part
        push hl
        jps nc,.this
        push de
        ld de,11
        add hl,de
        pop de
.this:  ld a,(hl)
        ld (de),a
        pop hl
        inc hl
        inc de
        djnz .c
        ld a,(now)
        ld (pal+4),a
        ld a,(now+1)
        ld (pal+5),a
        ld hl,now+2
        ld ix,skylist
        ld b,9                  ; nine changes, every fifteenth line
        ld c,20
        ld d,29
.l:     ld (ix+0),d
        ld (ix+1),c
        ld a,(hl)
        ld (ix+2),a
        inc hl
        ld a,c
        xor 1
        ld c,a
        ld a,d
        add a,14
        ld d,a
        inc ix
        inc ix
        inc ix
        djnz .l
        ld (ix+0),151
        ld hl,wetpots+6         ; the pond: the evening is in it as well
        ld de,wetpal+2
        ld bc,10
        ldir
        ld a,(now+8)
        call wet
        ld (wetpal),a
        ld a,(now+6)
        call wet
        ld (wetpal+1),a
        ret
; Colour A a little darker: a third of red and of green goes.
wet:    ld b,a
        and &30
        jps z,.g
        ld a,b
        sub &10
        ld b,a
.g:     ld a,b
        and &0C
        ld a,b
        ret z
        sub 4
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
        ld hl,&3814
        call setw
        ld a,(step)             ; every step is six minutes
        ld bc,&0B0A             ; from noon on
.h:     inc b
        sub c
        jps nc,.h
        add a,c
        ld e,a
        ld a,b
        cp 13
        jps c,.noon
        sub 12
.noon:  ld d,' '
        cp 10
        jps c,.one
        sub 10
        ld d,'1'
.one:   push af
        ld a,d
        call putc
        pop af
        call digit
        ld a,'.'
        call putc
        ld a,e                  ; six times
        add a,a
        add a,e
        add a,a
        ld bc,&FF0A
.m:     inc b
        sub c
        jps nc,.m
        add a,c
        ld e,a
        ld a,b
        call digit
        ld a,e
        call digit
        ld a,'P'
        call putc
        ld a,'M'
        call putc
        ld hl,&3828
        ld de,t_hi
        call print
        ld hl,best
        call number
        ld hl,&3842             ; hats, and the kettle
        call setw
        ld a,(lives)
        ld e,a
        ld b,6
.hat:   ld a,e
        or a
        ld c,0
        jps z,.nohat
        dec e
        ld c,T_HAT-256*(T_HAT/256)
.nohat: ld a,c
        out (VDATA),a
        xor a
        nop
        out (VDATA),a
        djnz .hat
        ld hl,&3854
        ld de,t_water
        call print
        ld a,(water)
        ld e,a
        ld b,10
.tank:  ld a,e
        ld c,T_TANK
        sub 8
        jps nc,.full
        ld a,e
        ld c,T_TANKH
        cp 4
        jps nc,.none
        ld c,T_TANKE
.none:  xor a
.full:  ld e,a
        ld a,c
        out (VDATA),a
        xor a
        nop
        out (VDATA),a
        djnz .tank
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


; The band: a music box with a bass and a small drum. The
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
        ld a,15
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
        ld (voice+3),bc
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
.bv:    ld a,(hl)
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
        and 3
        jps nz,.hold
        ld a,(leadvol)
        cp 4
        jps c,.hold
        dec a
        ld (leadvol),a
.hold:  ld a,c
        cp 14
        jps c,.still
        ld a,(clock)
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
title:  call clear_all
        xor a
        ld (lives),a
        ld (step),a
        ld (evening),a
        ld a,FULL
        ld (water),a
        ld a,1
        ld (newhud),a
        call set_sky
        ld hl,g_name            ; the name, just above the water: rows 11-18
        ld de,BG+11*64+12
        ld b,8
.n:     push bc
        ld bc,40
        ldir
        ex de,hl
        ld bc,24
        add hl,bc
        ex de,hl
        pop bc
        djnz .n
        call show_room
        ld ix,plant             ; and a flower on each side
        ld (ix+0),FLOOR-1
        ld (ix+1),2
        ld (ix+2),4
        ld (ix+3),2
        ld (ix+PLEN+0),FLOOR-1
        ld (ix+PLEN+1),28
        ld (ix+PLEN+2),4
        ld (ix+PLEN+3),1
        ld hl,t_title
.t:     ld b,(hl)
        inc hl
        ld a,b
        inc a
        jps z,.told
        ex de,hl
        push de
        call say
        pop hl
.end:   ld a,(hl)
        inc hl
        or a
        jps nz,.end
        jps .t
.told:  ld hl,m_day
        call set_tune
        ld a,38
        ld (tempo),a
        ld hl,&F800             ; she comes from the left
        ld (demo),hl
.loop:  call frame
        ld a,(clock)
        and 7
        jps nz,.nogrow
        ld ix,plant
        call .grow
        ld ix,plant+PLEN
        call .grow
.nogrow:
        ld a,(clock)            ; a whole day in two minutes
        and 63
        jps nz,.day
        ld hl,step
        inc (hl)
        ld a,(hl)
        cp 87
        jps c,.still
        ld (hl),0
.still: call set_sky
        ld a,1
        ld (newhud),a
.day:   call plants
        call spr_begin
        ld hl,(demo)            ; Hettie, up and down over the letters
        ld de,&0140
        add hl,de
        ld (demo),hl
        ld a,h
        ld e,a
        ld a,(clock)
        call sine
        sra a
        sra a
        sra a
        add a,68
        ld d,a
        ld a,h
        cp 240
        jps nc,.away
        push de
        ld a,(clock)
        rrca
        rrca
        rrca
        and 1
        add a,S_FLY
        ld c,0
        call spr_add
        pop de
        ld a,(clock)
        and 7
        jps nz,.away
        ld a,e
        add a,6
        ld c,a
        ld a,d
        add a,15
        ld b,a
        ld de,&0100
        ld a,D_DROP
        call new_drop
.away:  call drops
        ld a,(evening)
        inc a
        ld (evening),a
        and 32
        ld de,t_press
        ld a,(evening)
        jps z,.p
        and 31
        ld a,9
        call z,bgrow
        jps .keys
.p:     and 31
        ld b,9
        call z,say
.keys:
        call key_m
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
.grow:  ld a,(ix+2)
        add a,a
        add a,3
        cp (ix+P_G)
        ret z
        inc (ix+P_G)
        ret

; An empty house, without anybody in it.
clear_all:
        ld hl,field
        ld de,field+1
        ld bc,FIELDLEN-1
        ld (hl),0
        ldir
        xor a
        ld (music),a
        call spr_begin
        ld hl,GRID
        ld de,GRID+1
        ld bc,767
        ld (hl),0
        ldir
        ld hl,BG                ; the bar is black
        ld de,BG+1
        ld bc,127
        ld (hl),0
        ldir
        ld hl,g_house
        ld de,BG+128
        ld bc,17*64
        ldir
        ex de,hl                ; the stone edge, and water in the middle
        ld de,FLOOR*256
.e:     ld a,e
        cp 10
        jps c,.stone
        cp 22
        jps nc,.stone
        ld a,T_WATER-256*(T_WATER/256)
        jps .w
.stone: and 3
        ld a,T_STONE-256*(T_STONE/256)
        jps z,.g
        inc a
.g:     push hl
        push af
        call grid
        ld (hl),1
        pop af
        pop hl
.w:     ld (hl),a
        inc hl
        ld (hl),T_STONE/256
        inc hl
        inc e
        ld a,e
        cp 32
        jps c,.e
        ret
show_room:
        ld a,2
.r:     push af
        call bgrow
        pop af
        inc a
        cp 20
        jps c,.r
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
        ld (nextlife),a         ; an extra hat at 20,000
.room:  call new_room
.loop:  call escape
        jp z,.over
        call key_p
        call z,pause
        call key_m
        call z,mute
        call controls
        call tick
        call frame
        ld a,(dead)
        or a
        jps z,.alive
        dec a
        ld (dead),a
        jps nz,.loop
        ld a,(lives)
        or a
        jps z,.over
        call at_door
        jps .loop
.alive: ld a,(done)             ; everything is in bloom
        or a
        jps z,.loop
        dec a
        ld (done),a
        jps nz,.loop
        call daylight
        ld hl,room
        inc (hl)
        ld a,(hl)
        cp N_ROOMS
        jps c,.room
        ld (hl),0
        ld hl,lap
        inc (hl)
        call prize
        jps .room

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
        call world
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

; The daylight that is left is worth points: 50 for every six minutes.
daylight:
        ld a,(step)
        cp 76
        ret nc
        inc a
        ld (step),a
        call set_sky
        ld a,&05
        call add_score
        ld hl,x_tick
        call play_b
        call world
        call frame
        jps daylight

; Eight rooms in flower: the show.
prize:  call clear_all
        ld a,44
        ld (step),a
        call set_sky
        call show_room
        ld ix,plant
        ld bc,&0600             ; six flowers side by side
.f:     ld (ix+0),FLOOR-1
        ld a,c
        cp 3
        jps c,.l
        add a,2
.l:     add a,a
        add a,a
        add a,1
        ld (ix+1),a
        ld a,c
        and 1
        add a,a
        add a,5
        ld (ix+2),a
        ld (ix+3),c
        ld (ix+P_G),5
        ld de,PLEN
        add ix,de
        inc c
        djnz .f
        ld de,t_prize
        ld b,4
        call say
        ld de,t_prize2
        ld b,6
        call say
        ld hl,m_day
        call set_tune
        ld a,46
        ld (tempo),a
        ld b,0
.w:     push bc
        ld a,b
        and 15
        jps nz,.no
        ld a,&50
        call add_score
        ld ix,plant
        ld b,6
.g:     push bc
        call title.grow
        ld de,PLEN
        add ix,de
        pop bc
        djnz .g
.no:    call plants
        call spr_begin
        ld a,(clock)
        rrca
        rrca
        and 1
        add a,S_BFLY
        ld de,&5078
        ld c,0
        call spr_add
        call drops
        call frame
        pop bc
        djnz .w
        ret

; ===========================================================================
;  A room
; ===========================================================================
new_room:
        call clear_all
        ld a,(room)
        add a,a
        ld e,a
        ld d,0
        ld hl,rooms
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld de,pace
        ld bc,6                 ; how fast the day goes, and who comes
        ldir
        push hl                 ; the name
.name:  ld a,(hl)
        inc hl
        or a
        jps nz,.name
.shelf: ld d,(hl)               ; row, column, length
        inc hl
        ld a,d
        inc a
        jps z,.pots
        ld e,(hl)
        inc hl
        ld b,(hl)
        inc hl
        push hl
        call place
        ld a,h
        add a,BG/256
        ld h,a
        push hl
        call grid
        pop ix
        ld c,b
.s:     ld (hl),1
        inc hl
        ld a,b                  ; a bracket at both ends
        cp c
        ld a,T_SHELFL-256*(T_SHELFL/256)
        ld d,T_SHELFL/256
        jps z,.b
        djnz .mid
        inc b
        ld d,T_SHELFL/256+2
        jps .b
.mid:   inc b
        inc a
.b:     ld (ix+0),a
        ld (ix+1),d
        inc ix
        inc ix
        djnz .s
        pop hl
        jps .shelf
.pots:  ld ix,plant
        ld b,0
.p:     ld a,(hl)
        inc hl
        cp 255
        jps z,.set
        dec a
        ld (ix+0),a
        ld a,(hl)
        inc hl
        ld (ix+1),a
        ld a,(hl)
        inc hl
        ld (ix+2),a
        ld a,(hl)
        inc hl
        ld (ix+3),a
        ld (ix+P_SHOWN),255
        ld de,PLEN
        add ix,de
        inc b
        jps .p
.set:   ld a,b
        ld (togo),a
        ld a,FULL
        ld (water),a
        ld a,(lap)              ; every year the days get shorter
        ld b,a
        add a,a
        add a,a
        add a,a
        ld c,a
        ld a,(pace)
        sub c
        cp 30
        jps nc,.pace
        ld a,30
.pace:  ld (pace),a
        ld (stept),a
        ld a,(every)
        ld (bugt),a
        call set_sky
        call show_room
        call at_door
        call plants
        pop de
        call message
        ld hl,m_day
        call set_tune
        ld a,42
        ld (tempo),a
        ld a,1
        ld (newhud),a
        ret

; Hettie, on the stone edge on the left.
at_door:
        ld a,72
        ld (hx+1),a
        ld a,FLOOR*8-16
        ld (hy+1),a
        ld hl,0
        ld (hvx),hl
        ld (hvy),hl
        ld a,l
        ld (facing),a
        ld a,130
        ld (safe),a
        ld a,(water)
        cp 40
        ret nc
        ld a,40
        ld (water),a
        ret

tick:   call hettie
        call the_day
        call visitors
world:  call plants
        call spr_begin
        call show_hettie
        call bugs
        jp drops

; ---- the sun ----
the_day:
        ld a,(done)
        or a
        ret nz
        ld a,(dead)
        or a
        ret nz
        ld hl,stept
        dec (hl)
        ret nz
        ld a,(pace)
        ld (hl),a
        ld a,1
        ld (newhud),a
        ld hl,step
        inc (hl)
        call set_sky
        ld a,(step)
        cp 55                   ; half past five: the other tune
        jps nz,.no
        ld hl,m_dusk
        call set_tune
        ld a,48
        ld (tempo),a
        ld de,t_dusk
        jp message
.no:    cp 77
        ret c
        ld a,60                 ; dark. It costs a hat, and there is a little
        ld (step),a             ; more of the evening
        call set_sky
        ld de,t_dark
        call message
        jp knocked

; ===========================================================================
;  Hettie
; ===========================================================================
hettie: ld a,(safe)
        or a
        jps z,.s
        dec a
        ld (safe),a
.s:     ld a,(dead)
        or a
        jp nz,.fall
        ld a,(held)
        ld b,a
        ld hl,(hvx)             ; left and right
        ld de,0
        bit 2,b
        jps z,.nl
        ld de,-26
        ld a,2
        ld (facing),a
.nl:    bit 3,b
        jps z,.nr
        ld de,26
        xor a
        ld (facing),a
.nr:    ld a,d
        or e
        jps nz,.push
        ld d,h                  ; nothing pressed: slow down
        ld e,l
        sra d
        rr e
        sra d
        rr e
        sra d
        rr e
        ld a,(ground)
        or a
        jps nz,.brake
        sra d
        rr e
        sra d
        rr e
.brake: or a
        sbc hl,de
        ld a,h                  ; -1 would never become 0
        and l
        inc a
        jps nz,.gone
        ld hl,0
        jps .gone
.push:  add hl,de
        ld de,440
        call limit
.gone:  ld (hvx),hl
        ld de,(hx)
        ex de,hl
        add hl,de
        ld a,h
        cp 241
        jps c,.inside
        ld a,d                  ; the glass: a little bounce
        rla
        ld h,0
        jps c,.left
        ld h,240
.left:  ld l,0
        push hl
        ld hl,0
        or a
        sbc hl,de
        sra h
        rr l
        ld (hvx),hl
        pop hl
.inside:
        ld (hx),hl

        ld hl,(hvy)             ; down goes by itself
        ld de,20
        add hl,de
        ld a,(held)
        bit 0,a
        jps z,.nojet
        ld a,(water)
        or a
        jps z,.nojet
        ld de,-58
        add hl,de
        push hl
        ld a,(clock)
        and 3
        call z,jet
        pop hl
.nojet: call wading
        ld de,512
        call limit
        ld (hvy),hl
        ld de,(hy)
        ld a,d
        add a,15                ; the line under her boots, before
        ld c,a
        ex de,hl
        add hl,de
        ld a,h
        cp 16
        jps nc,.roof
        ld hl,&1000
        push hl
        ld hl,20
        ld (hvy),hl
        pop hl
.roof:  xor a
        ld (ground),a
        bit 7,d
        jps nz,.up
        ld a,h                  ; going down: did a new row begin?
        add a,16
        ld b,a
        xor c
        and &F8
        jps z,.up
        ld a,b
        and &F8
        ld b,a
        ld a,(held)             ; down: through a shelf, not through stone
        bit 1,a
        jps z,.feet
        ld a,b
        cp FLOOR*8
        jps nz,.up
.feet:  ld a,(hx+1)
        add a,4
        ld c,a
        call look
        rrca
        jps c,.land
        ld a,c
        add a,7
        ld c,a
        call look
        rrca
        jps nc,.up
.land:  ld a,b
        sub 16
        ld h,a
        ld l,0
        ld de,(hvy)
        ld a,d
        or a
        jps z,.soft
        push hl
        ld hl,x_knock
        call play_c
        pop hl
.soft:  ld de,0
        ld (hvy),de
        ld a,1
        ld (ground),a
.up:    ld (hy),hl
        ld a,(held)             ; SPACE: the hose
        and 16
        ret z
        ld hl,reload
        ld a,(hl)
        or a
        jps z,.spray
        dec (hl)
        ret
.spray: ld a,(water)
        or a
        ret z
        ld (hl),7
        call use_water
        ld a,(facing)
        or a
        ld a,(hx+1)
        ld d,4
        jps z,.right
        ld d,-4
        sub 10
        jps nc,.x
        xor a
        jps .x
.right: add a,10
        jps nc,.x
        ld a,250
.x:     ld c,a
        ld a,(hy+1)
        add a,6
        ld b,a
        ld e,0
        ld a,D_SPRAY
        call new_drop
        ld hl,x_spray
        jp play_b
.fall:  ld hl,(hvy)             ; hit: she drops where she was
        ld de,24
        add hl,de
        ld (hvy),hl
        ld de,(hy)
        add hl,de
        ld a,h
        cp FLOOR*8-14
        ret nc
        ld (hy),hl
        ret

; In the pond the kettle fills, and she floats.
wading: ld a,(hy+1)
        cp FLOOR*8-14
        ret c
        ld de,-46
        add hl,de
        ld a,(rough)
        or a
        jps nz,.wet
        push hl
        ld hl,x_splosh
        call play_c
        ld a,(hx+1)
        add a,2
        ld c,a
        ld b,FLOOR*8-6
        ld de,0
        ld a,D_SPL
        call new_drop
        pop hl
.wet:   ld a,24
        ld (rough),a
        ld a,(water)
        cp FULL
        ret nc
        inc a
        ld (water),a
        ld (newhud),a
        and 7
        ret nz
        push hl
        ld hl,x_drink
        call play_b
        pop hl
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

use_water:
        ld hl,water
        dec (hl)
        ld a,1
        ld (newhud),a
        ret
; What lifts her: a drop.
jet:    ld a,(hx+1)
        add a,6
        ld c,a
        ld a,(hy+1)
        add a,14
        ld b,a
        ld de,&0002
        ld a,D_DROP
        call new_drop
        call use_water
        ld hl,x_jet
        jp play_b

show_hettie:
        ld a,(hy+1)
        ld d,a
        ld a,(hx+1)
        ld e,a
        ld a,1
        ld (sprfirst),a
        ld a,(dead)
        or a
        ld c,0
        ld a,S_STUN
        jps nz,.a
        ld a,(safe)             ; new here: she blinks
        and 4
        jps z,.see
        xor a
        ld (sprfirst),a
        ret
.see:   ld a,(facing)
        ld c,a
        ld a,(ground)
        or a
        jps z,.air
        ld hl,(hvx)
        ld a,h
        or a
        jps z,.slow
        inc a
.slow:  ld a,S_STAND
        jps nz,.go
        ld a,l
        cp 40
        ld a,S_STAND
        jps c,.a
.go:    ld a,e
        rrca
        rrca
        rrca
        and 1
        add a,S_STAND
        jps .a
.air:   ld a,(clock)
        rrca
        rrca
        rrca
        and 1
        add a,S_FLY
.a:     call spr_add
        ld a,d                  ; low over the water she sees herself
        cp 80
        ret c
        ld a,(clock)
        rrca
        rrca
        rrca
        and 1
        add a,e
        ld e,a
        ld a,151-15             ; every second line, from 160 on
        sub d
        jps nc,.pos
        xor a
.pos:   srl a
        add a,160
        cp 184
        ret nc
        ld d,a
        ld a,S_GHOST
        jp spr_add

; A hat less.
hurt:   ld a,(safe)
        ld b,a
        ld a,(done)
        or b
        ret nz
knocked:
        ld a,(dead)
        or a
        ret nz
        ld a,90
        ld (dead),a
        ld hl,-300
        ld (hvy),hl
        ld hl,lives
        ld a,(hl)
        or a
        jps z,.none
        dec (hl)
.none:  ld a,1
        ld (newhud),a
        ld hl,x_sting
        jp play_a

; ===========================================================================
;  Water: drops, the hose, splashes, and puffs
; ===========================================================================
; Kind A at C, B with the speed D, E.
new_drop:
        push ix
        push hl
        push bc
        ld ix,drop
        push de
        ld de,DLEN
        ld l,NDROPS
        ld h,a
.f:     ld a,(ix+0)
        or a
        jps z,.free
        add ix,de
        dec l
        jps nz,.f
        pop de
        jps .no
.free:  pop de
        ld (ix+0),h
        ld (ix+1),c
        ld (ix+2),b
        ld (ix+3),d
        ld (ix+4),e
        ld (ix+5),0
.no:    pop bc
        pop hl
        pop ix
        ret

drops:  ld ix,drop
        ld b,NDROPS
.d:     push bc
        ld a,(ix+0)
        or a
        call nz,.one
        ld de,DLEN
        add ix,de
        pop bc
        djnz .d
        ret
.one:   inc (ix+5)
        cp D_SPL
        jps nc,.show2
        ld a,(ix+5)
        and 7
        jps nz,.v
        ld a,(ix+4)
        cp 5
        jps nc,.v
        inc (ix+4)
.v:     ld a,(ix+1)
        add a,(ix+3)
        cp 249
        jps nc,.away
        ld (ix+1),a
        ld a,(ix+2)
        add a,(ix+4)
        ld (ix+2),a
        cp FLOOR*8-2
        jps nc,.ground
        ld b,a
        ld a,(ix+1)
        add a,3
        ld c,a
        call look
        and &F0
        jps z,.air
        call feed               ; a plant drinks it
        jps c,.splash
.air:   ld a,(ix+0)
        cp D_SPRAY
        jps nz,.pic
        ld a,(ix+5)
        cp 22
        jps nc,.away
.pic:   ld e,(ix+1)
        ld a,(ix+2)
        sub 6
        ld d,a
        ld a,e
        sub 4
        jps nc,.x
        xor a
.x:     ld e,a
        ld c,0
        ld a,(ix+0)
        add a,S_DROP-1
        jp spr_add
.ground:
        ld a,(ix+1)             ; stone or water?
        sub 78
        cp 98
        jps nc,.splash
        ld a,12
        ld (rough),a
.splash:
        ld (ix+0),D_SPL
        ld (ix+5),0
        ret
.away:  ld (ix+0),0
        ret
.show2: ld a,(ix+5)
        cp 12
        jps nc,.away
        ld e,(ix+1)
        ld a,(ix+2)
        sub 8
        ld d,a
        ld a,(ix+0)             ; S_SPLASH or S_PUFF, and the second picture
        cp D_SPL
        ld b,S_SPLASH
        jps z,.b
        ld b,S_PUFF
.b:     ld a,(ix+5)
        cp 6
        ccf
        ld a,0
        adc a,b
        ld c,0
        jp spr_add

; ===========================================================================
;  Plants
; ===========================================================================
; Plant A/16 gets a drop. Carry: it was glad of it.
feed:   push ix
        rrca
        rrca
        rrca
        rrca
        and 15
        dec a
        call plant_a
        ld a,(iy+2)             ; in bloom already?
        add a,a
        cp (iy+P_G)
        ccf
        jps nc,.no
        inc (iy+P_W)
        ld a,(iy+P_W)
        cp 2
        jps c,.yes
        ld (iy+P_W),0
        inc (iy+P_G)
        ld a,1
        call add_score
        ld hl,x_grow
        ld a,(iy+2)
        add a,a
        cp (iy+P_G)
        jps nc,.grow
        ld (iy+P_T),0           ; a bud. From here on it goes by itself
        ld hl,x_bud
.grow:  call play_b
.yes:   scf
.no:    pop ix
        ret
; IY = plant A. Spoils DE.
plant_a:
        add a,a
        add a,a
        add a,a
        add a,a
        ld e,a
        ld d,0
        ld iy,plant
        add iy,de
        ret

plants: ld ix,plant
        ld b,NPLANTS
        ld c,&10                ; its number in GRID
.p:     push bc
        ld a,(ix+0)
        or a
        call nz,.one
        pop bc
        ld a,c
        add a,&10
        ld c,a
        ld de,PLEN
        add ix,de
        djnz .p
        ret
.one:   ld a,c
        ld (me),a
        ld a,(ix+2)             ; a bud opens by itself: 1, 2, 3
        add a,a
        ld b,a
        ld a,(ix+P_G)
        sub b
        jps c,.draw
        jps z,.draw
        cp 3
        jps nc,.draw
        inc (ix+P_T)
        ld b,a
        ld a,(ix+P_T)
        cp 22
        jps c,.draw
        ld (ix+P_T),0
        inc (ix+P_G)
        ld a,b
        cp 2
        call z,open
.draw:  ld a,(ix+P_G)
        cp (ix+P_SHOWN)
        ret z
        ld a,(drawn)            ; one plant a frame is enough
        ld hl,clock
        cp (hl)
        ret z
        ld a,(hl)
        ld (drawn),a
        ld a,(ix+P_G)
        ld (ix+P_SHOWN),a
        call draw_plant
        ld a,(msgt)             ; a message stays in front of it
        or a
        ret z
        ld de,(msgp)
        ld b,3
        jp say

; In flower.
open:   ld a,(togo)
        or a
        ret z                   ; the title page
        dec a
        ld (togo),a
        push af
        ld a,&25
        call add_score
        ld hl,x_bloom
        call play_a
        ld hl,x_bloom2
        call play_b
        ld a,(ix+1)             ; and that brings a butterfly
        add a,a
        add a,a
        add a,a
        ld c,a
        ld a,(ix+0)
        sub (ix+2)
        sub 4
        add a,a
        add a,a
        add a,a
        ld b,a
        ld a,B_BFLY
        push ix
        call new_bug
        pop ix
        pop af
        ret nz
        ld a,150                ; that was the last one
        ld (done),a
        xor a
        ld (music),a
        ld hl,x_clear
        call play_a
        ld hl,x_clear2
        call play_b
        ld de,t_clear
        jp message

; The plant at IX in PBUF: 4 tiles wide, height + 5 rows. Then on the screen.
draw_plant:
        ld a,(ix+0)
        sub (ix+2)
        sub 4
        ld d,a                  ; the top row
        ld e,(ix+1)
        dec e
        push de
        ld a,(ix+2)
        add a,5
        ld (rowsn),a
        ld b,a
        call place
        ld a,h
        add a,BG/256
        ld h,a
        ld de,pbuf
.bg:    push bc                 ; what is behind it
        ld bc,8
        ldir
        ld bc,56
        add hl,bc
        pop bc
        djnz .bg
        pop de
        push de                 ; nothing in GRID
        call grid
        ld a,(rowsn)
        ld b,a
        ld de,29
.g:     xor a
        ld (hl),a
        inc hl
        ld (hl),a
        inc hl
        ld (hl),a
        inc hl
        ld (hl),a
        add hl,de
        djnz .g

        ld a,(rowsn)            ; from the pot up. IY = its place in PBUF
        dec a
        call prow
        ld a,(ix+0)
        ld d,a
        ld e,(ix+1)
        call grid               ; HL = the pot in GRID
        ld de,T_POT
        call pair
        ld a,(ix+P_G)
        ld c,a
        ld b,(ix+2)
        ld a,b
        add a,a
        cp c
        jps nc,.notyet
        ld c,a                  ; in flower: the whole stalk
.notyet:
        ld e,1                  ; E counts the tiles
.stalk: ld a,c
        or a
        jps z,.top
        call up
        ld a,c
        dec a
        jps z,.halfway
        dec c
        dec c
        jps nz,.whole
        ld a,(ix+2)             ; the tip, unless there is a flower on it
        add a,a
        cp (ix+P_G)
        jps c,.whole
        push de
        ld de,T_TIPB
        call pair
        pop de
        jps .top
.halfway:
        push de
        ld de,T_TIPA
        call pair
        pop de
        jps .top
.whole: push de
        ld de,T_STALK
        call pair
        pop de
        ld a,e
        inc e
        rrca
        jps nc,.stalk           ; a leaf on every odd one: left, right
        rrca
        jps c,.right
        ld a,T_LEAF-256*(T_LEAF/256)
        ld (iy+0),a
        inc a
        ld (iy+2),a
        ld (iy+1),T_LEAF/256
        ld (iy+3),T_LEAF/256
        ld a,(me)
        inc a
        dec hl
        ld (hl),a
        inc hl
        ld (hl),a
        jps .stalk
.right: ld a,T_LEAF-256*(T_LEAF/256)
        ld (iy+6),a
        inc a
        ld (iy+4),a
        ld (iy+7),T_LEAF/256+2
        ld (iy+5),T_LEAF/256+2
        ld a,(me)
        inc a
        inc hl
        ld (hl),a
        inc hl
        ld (hl),a
        dec hl
        dec hl
        jps .stalk

.top:   ld a,(ix+2)
        add a,a
        ld b,a
        ld a,(ix+P_G)
        sub b
        jps c,.show
        jps z,.show
        ld c,a                  ; 1 bud, 2 half, 3 open
        ld a,(ix+3)             ; eight tiles for every flower
        add a,a
        add a,a
        add a,a
        ld e,a
        ld d,0
        ld a,c
        dec a
        add a,a
        add a,e
        ld e,a
        push hl
        ld hl,T_BLOOM0
        add hl,de
        ex de,hl
        pop hl
        ld a,c
        cp 3
        jps z,.open
        inc de                  ; two tiles high: the lower one first
        call up
        call pair
        dec de
        call up
        call pair
        jps .show
.open:  call up                 ; four rows, from below: upside down
        ld a,4
        call quad
        call up
        inc de
        inc de
        ld a,4
        call quad
        call up
        xor a
        call quad
        call up
        dec de
        dec de
        xor a
        call quad
        ld a,(me)               ; you can stand on a flower
        inc a
        ld (hl),a
        inc hl
        ld (hl),a

.show:  pop de                  ; and all of it on the screen
        call place
        ld a,h
        add a,&38
        ld h,a
        ld a,(rowsn)
        ld b,a
        ld de,pbuf
.r:     push bc
        call setw
        ld b,8
.o:     ld a,(de)
        out (VDATA),a
        inc de
        djnz .o
        ld bc,64
        add hl,bc
        pop bc
        djnz .r
        ret
; IY = row A of PBUF
prow:   add a,a
        add a,a
        add a,a
        ld e,a
        ld d,0
        ld iy,pbuf
        add iy,de
        ret
; A row higher, in PBUF and in GRID.
up:     push de
        ld de,-8
        add iy,de
        ld de,-32
        add hl,de
        pop de
        ret
; Tile DE in the middle, and next to it in a mirror. It is this plant's.
pair:   ld (iy+2),e
        ld (iy+3),d
        ld (iy+4),e
        ld a,d
        or 2
        ld (iy+5),a
        ld a,(me)
        ld (hl),a
        inc hl
        ld (hl),a
        dec hl
        ret
; Half a row of an open flower: tiles DE and DE+1, A = 4: upside down.
quad:   or d
        ld (iy+1),a
        ld (iy+3),a
        or 2
        ld (iy+5),a
        ld (iy+7),a
        ld (iy+0),e
        ld (iy+6),e
        ld a,e
        inc a
        ld (iy+2),a
        ld (iy+4),a
        ld a,(me)
        ld (hl),a
        inc hl
        ld (hl),a
        dec hl
        ret

; ===========================================================================
;  Greenfly, snails, wasps, a football, and butterflies
; ===========================================================================
visitors:
        ld a,(done)
        or a
        ret nz
        ld hl,bugt
        dec (hl)
        ret nz
        ld a,(every)
        ld (hl),a
        ld e,4
        call dice
        ld e,a
        ld d,0
        ld hl,guests
        add hl,de
        call random
        ld b,40
        rrca
        ld c,0
        jps c,.left
        ld c,240
.left:  ld a,(hl)
        cp B_SNAIL
        jps nz,.fly
        ld b,FLOOR*8-16
.fly:   cp B_BALL
        jps nz,new_bug
        push af
        ld hl,x_glass           ; through the window
        call play_a
        pop af
; Kind A at C, B.
new_bug:
        ld ix,bug
        ld l,NBUGS
        ld de,BLEN
        ld h,a
.f:     ld a,(ix+0)
        or a
        jps z,.free
        add ix,de
        dec l
        jps nz,.f
        ret
.free:  ld (ix+0),h
        ld (ix+2),c
        ld (ix+4),b
        ld (ix+9),0
        ld (ix+11),0
        ld a,h
        cp B_SNAIL
        ld a,1
        jps z,.two
        ld a,h
        cp B_WASP
        ld a,1
        jps nz,.hp
.two:   inc a
.hp:    ld (ix+10),a
        ld de,150               ; the first way to go
        ld a,h
        cp B_BALL
        jps z,.ball
        ld de,70
        cp B_BFLY
        jps z,.ball
        ld de,56
.ball:  bit 7,c
        jps z,.r
        xor a
        sub e
        ld e,a
        sbc a,a
        sub d
        ld d,a
.r:     ld (ix+5),e
        ld (ix+6),d
        ld (ix+7),0
        ld (ix+8),0
        ld (ix+12),255          ; no plant yet
        ret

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
        jp z,b_aphid
        dec a
        jp z,b_snail
        dec a
        jp z,b_wasp
        dec a
        jp z,b_ball
        jp b_bfly
.show:  ld a,(ix+0)
        or a
        ret z
        cp B_BFLY
        call nz,hosed
        ld a,(ix+0)
        or a
        ret z
        ld b,a
        ld e,(ix+2)
        ld d,(ix+4)
        ld c,0
        bit 7,(ix+6)
        jps z,.face
        ld c,2
.face:  ld a,b                  ; the aphid and the wasp beat their wings
        dec a
        add a,a
        add a,S_APHID
        cp S_BALL-2
        jps nz,.notball
        ld a,S_BALL
        jp spr_add
.notball:
        jps c,.wings
        ld a,S_BFLY
.wings: ld b,a
        ld a,(ix+9)
        rrca
        rrca
        bit 0,(ix+0)            ; the snail takes its time
        jps nz,.q
        rrca
        rrca
.q:     and 1
        add a,b
        jp spr_add

; Does the hose hit the thing at IX?
hosed:  ld iy,drop
        ld b,NDROPS
.d:     ld a,(iy+0)
        cp D_SPRAY
        jps nz,.n
        ld a,(iy+1)
        sub (ix+2)
        add a,6
        cp 20
        jps nc,.n
        ld a,(iy+2)
        sub (ix+4)
        add a,5
        cp 23
        jps nc,.n
        ld (iy+0),D_SPL
        ld (iy+5),0
        ld a,(ix+0)
        cp B_BALL
        jps z,.ball
        dec (ix+10)
        jps z,.dead
        ld a,(iy+3)             ; pushed back
        add a,a
        ld (ix+6),a
        sra a
        ret
.n:     ld de,DLEN
        add iy,de
        djnz .d
        ret
.ball:  ld a,(iy+3)
        sra a
        ld (ix+6),a
        ld hl,x_knock
        jp play_c
.dead:  ld a,(ix+0)
        ld hl,points-1
        ld e,a
        ld d,0
        add hl,de
        ld a,(hl)
        call add_score
        ld a,(ix+2)
        ld c,a
        ld a,(ix+4)
        add a,8
        ld b,a
        ld (ix+0),0
        ld a,D_PUFF
        ld de,0
        call new_drop
        ld hl,x_squash
        jp play_a
points: db &05,&08,&10

; IX moves with its speed.
move:   ld l,(ix+1)
        ld h,(ix+2)
        ld e,(ix+5)
        ld d,(ix+6)
        add hl,de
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
; The other way when it is at the glass.
walls:  ld a,(ix+2)
        cp 241
        ret c
        bit 7,(ix+6)
        ld b,0
        jps nz,.l
        ld b,240
.l:     ld (ix+2),b
turn_x: xor a
        sub (ix+5)
        ld (ix+5),a
        ld a,0
        sbc a,(ix+6)
        ld (ix+6),a
        ret
; Carry: Hettie is there.
touch:  ld a,(hx+1)
        sub (ix+2)
        add a,10
        cp 21
        ret nc
        ld a,(hy+1)
        sub (ix+4)
        add a,11
        cp 23
        ret
; Find a plant that is worth a bite: grown, and not in bloom. Carry: found.
hungry: ld e,NPLANTS
        call dice
        ld c,a
        ld b,NPLANTS
.t:     ld a,c
        and NPLANTS-1
        ld (ix+12),a
        call plant_a
        ld a,(iy+0)
        or a
        jps z,.n
        call tasty
        ret c
.n:     inc c
        djnz .t
        ld (ix+12),255
        or a
        ret
tasty:  ld a,(iy+P_G)           ; carry: 0 < grown <= 2 x height
        dec a
        cp (iy+2)
        ret c
        sub (iy+2)
        cp (iy+2)
        ret
; The plant of IX in IY. Carry: still good to eat.
mine:   ld a,(ix+12)
        cp 255
        ret z
        call plant_a
        jps tasty

; A bite every so often. The leaf was somebody's step.
bite:   ld a,(ix+9)
        and 63
        ret nz
        dec (iy+P_G)
        ld (iy+P_W),0
        ld hl,x_chew
        jp play_c

b_aphid:
        call mine
        jps c,.go
        ld a,(ix+9)
        and 15
        call z,hungry
        call move               ; nothing to eat: about the house
        ld a,(ix+9)
        call sine
        sra a
        sra a
        ld (ix+7),a
        rla
        sbc a,a
        ld (ix+8),a
        jp walls
.go:    ld a,(iy+1)             ; to the top of the stalk
        add a,a
        add a,a
        add a,a
        ld c,a
        ld a,(iy+P_G)
        inc a
        srl a
        ld b,a
        ld a,(iy+0)
        sub b
        add a,a
        add a,a
        add a,a
        sub 6
        ld b,a
        push bc
        ld a,c
        sub (ix+2)
        call toward
        ld (ix+5),l
        ld (ix+6),h
        pop bc
        ld a,b
        push de
        sub (ix+4)
        call toward
        ld (ix+7),l
        ld (ix+8),h
        pop bc
        ld a,d
        or b
        jps nz,move
        call move
        jp bite
; HL = a speed for a distance A (signed, more or less), D = 0: there.
toward: ld d,0
        ld hl,0
        jps c,.neg
        cp 3
        ret c
        inc d
        ld hl,90
        ret
.neg:   cp -2
        ret nc
        inc d
        ld hl,-90
        ret

b_snail:
        call mine               ; at a pot?
        jps nc,.walk
        ld a,(iy+0)             ; up the stalk, slowly
        sub 4
        add a,a
        add a,a
        add a,a
        cp (ix+4)
        jps nc,bite
        ld a,(ix+9)
        and 3
        ret nz
        dec (ix+4)
        ret
.walk:  ld (ix+12),255
        call move
        call walls
        ld a,(ix+4)             ; is there something under it?
        add a,16
        ld b,a
        ld a,(ix+2)
        add a,8
        ld c,a
        call look
        rrca
        jps c,.stands
        inc (ix+4)              ; no: down it goes
        inc (ix+4)
        ld a,(ix+4)
        cp 150
        ret c
        ld (ix+0),0             ; in the pond
        ld a,40
        ld (rough),a
        ret
.stands:
        ld a,(ix+4)
        and &F8
        ld (ix+4),a
        ld a,c                  ; the edge of the stone: turn round
        bit 7,(ix+6)
        jps nz,.back
        add a,20
.back:  sub 10
        ld c,a
        call look
        rrca
        call nc,turn_x
        ld a,(ix+2)
        add a,8
        ld c,a
        ld a,b
        sub 4
        ld b,a
        call look
        and &F0
        ret z
        rrca
        rrca
        rrca
        rrca
        dec a
        ld (ix+12),a
        call mine
        ret c
        ld (ix+12),255
        ret

b_wasp: ld a,(ix+9)
        and 3
        jps nz,.fly
        push ix                 ; she is followed, but not very well
        pop hl
        ld de,5
        add hl,de
        ld a,(ix+2)
        ld b,a
        ld a,(hx+1)
        call pull
        inc hl
        inc hl
        ld a,(ix+4)
        ld b,a
        ld a,(hy+1)
        call pull
.fly:   call move
        call walls
        ld a,(ix+4)
        cp 16
        jps nc,.low
        ld (ix+4),16
        ld (ix+8),0
.low:   call touch
        ret nc
        jp hurt
; The speed at HL a little towards A, from B.
pull:   sub b
        ld de,14
        jps nc,.p
        ld de,-14
.p:     push hl
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        add hl,de
        ld de,230
        call limit
        ex de,hl
        pop hl
        ld (hl),e
        inc hl
        ld (hl),d
        dec hl
        ret

b_ball: ld l,(ix+7)             ; heavier than she is
        ld h,(ix+8)
        ld de,26
        add hl,de
        ld (ix+7),l
        ld (ix+8),h
        ld a,(ix+4)
        add a,13
        ld c,a
        push bc
        call move
        pop bc
        call walls
        bit 7,(ix+8)
        jps nz,.up
        ld a,(ix+4)
        add a,14
        ld b,a
        xor c
        and &F8
        jps z,.up
        ld a,(ix+2)
        add a,8
        ld c,a
        call look
        rrca
        jps nc,.up
        ld a,b
        and &F8
        sub 14
        ld (ix+4),a
        ld l,(ix+7)             ; up again, a little less high
        ld h,(ix+8)
        ex de,hl
        ld hl,40
        or a
        sbc hl,de
        bit 7,h
        jps nz,.lively
        ld hl,-60
.lively:
        ld (ix+7),l
        ld (ix+8),h
        ld hl,x_knock
        call play_c
.up:    ld a,(ix+4)
        cp 154
        jps nc,.pond
        ld a,(ix+9)             ; twice 256 frames, and it has had enough
        or a
        jps nz,.on
        inc (ix+11)
        bit 1,(ix+11)
        jps z,.on
        ld (ix+0),0
        ret
.on:    call touch
        ret nc
        jp hurt
.pond:  ld (ix+0),0
        ld a,40
        ld (rough),a
        ld hl,x_splosh
        jp play_c

b_bfly: ld a,(ix+9)
        add a,a
        call sine
        ld (ix+7),a
        rla
        sbc a,a
        ld (ix+8),a
        call move
        ld a,(ix+2)
        cp 241
        jps nc,.away
        ld a,(ix+4)
        cp 17
        jps nc,.low
        ld (ix+4),17
.low:   call touch
        ret nc
        ld a,&50
        call add_score
        ld hl,x_catch
        call play_a
        ld a,(ix+2)
        ld c,a
        ld a,(ix+4)
        add a,8
        ld b,a
        ld de,0
        ld a,D_PUFF
        call new_drop
.away:  ld (ix+0),0
        ret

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
t_hi:    db "HI ",0
t_water: db "KETTLE ",0
t_title: db 3,"HALLIWELL AND DAUGHTER, DARWEN",0
         db 5,"UP TO FLY, SPACE FOR THE HOSE",0
         db 7,"FILL THE KETTLE IN THE POND",0
         db 255
t_press: db " PRESS SPACE TO START ",0
t_dusk:  db " IT IS GETTING LATE ",0
t_dark:  db " TOO DARK TO GARDEN ",0
t_clear: db " EVERYTHING IS IN BLOOM ",0
t_over:  db " THE GATE IS SHUT ",0
t_prize: db " FIRST PRIZE ",0
t_prize2: db " DARWEN FLOWER SHOW 1862 ",0

        include "gfx.inc"
        org (($+255)/256)*256
g_sine:                         ; a sine, and four pages of ripples
g_wave1 equ g_sine+256
        include "waves.inc"

; ===========================================================================
;  Variables (not on the tape)
; ===========================================================================
sprlist equ &F100               ; 32 x 4, at the start of a page
V       equ &F180
oldsp     equ V+0
oldi      equ V+2
pad       equ V+3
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
today     equ V+58
drawn     equ V+59
me        equ V+60
rowsn     equ V+61
pal       equ V+62
wetpal    equ V+78
now       equ V+90
skylist   equ V+101
pondtab   equ V+131
pbuf      equ V+195
score     equ V+299
lives     equ V+302
nextlife  equ V+303
lap       equ V+304
room      equ V+305
score_end equ V+306
field     equ V+306
step      equ V+306
stept     equ V+307
pace      equ V+308
every     equ V+309
guests    equ V+310
bugt      equ V+314
togo      equ V+315
water     equ V+316
msgt      equ V+317
rough     equ V+318
evening   equ V+319
demo      equ V+320
hx        equ V+322
hy        equ V+324
hvx       equ V+326
hvy       equ V+328
facing    equ V+330
ground    equ V+331
safe      equ V+332
dead      equ V+333
done      equ V+334
reload    equ V+335
plant     equ V+336
drop      equ V+464
bug       equ V+572
msgp      equ V+684
field_end equ V+686
FIELDLEN equ field_end-field
VLEN    equ field_end-V
