; ===========================================================================
;  NIGHT SHIFT                                       by Kevin Ostler
;  (C) 1985 Loose Ends, Oldham
;
;  A cotton mill at night. The machines have come loose, and somebody has to
;  be on duty until six o'clock.
;
;  THE WALL is the tile map, 256 lines high, and IRIS scrolls it down for ever.
;  A rack of sleeping bobbins is part of the wall: forty of them cost nothing
;  and never flicker. One that wakes up leaves the wall and becomes a sprite.
;  THE THREAD you shoot is in the tiles as well.
;  THE BAR is a second map, in the hole behind the tiles, with an empty list
;  of sprites of its own, so that nothing ever flies through the score.
;  A BIG MACHINE hangs in the rows of the map that nobody sees. Two line
;  interrupts cut it out and give it scroll registers of its own.
; ===========================================================================
VDATA   equ &10
VCTRL   equ &11
VREG    equ &12
VVAL    equ &13
KBD     equ &20
AYREG   equ &30
AYVAL   equ &31
MAP     equ &3800
BAR     equ &3000
SPRTAB  equ &3080               ; and an empty one at &3100
SH      equ &E800               ; what the map should be: 2048 bytes

F_BOB   equ 1
F_MOTH  equ 2
F_NEED  equ 3
F_YARN  equ 4
F_BUTT  equ 5
F_SCIS  equ 6
F_BLAD  equ 7
F_SPOOL equ 8                   ; from here on nothing hurts
F_GIFT  equ 9
F_BANG  equ 10

E_RACK  equ &F0
E_BOSS  equ &FD
E_WAIT  equ &FE
E_END   equ &FF

NFOES   equ 16
FOELEN  equ 16
NPINS   equ 12
PINLEN  equ 8
NTHR    equ 12
THRLEN  equ 6
NRACK   equ 42
LAST    equ 15                  ; levels in a night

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
        ld a,&FD                ; IM 2 reads &FDFF
        ld i,a
        ld hl,interrupt
        ld (&FDFF),hl
        im 2
        ld hl,&0010             ; a best score to beat: 10,000
        ld (best+1),hl
        ld hl,&1985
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
;  Interrupts. Four registers do not fit between two lines, so the picture is
;  off for the whole of line 15 (and the last line of a big machine): black on
;  black, nobody sees it.
; ===========================================================================
interrupt:
        push af
        in a,(VCTRL)
        rlca
        jps c,.frame
        xor a
        out (VREG),a
        ld a,&61
        out (VVAL),a
        ld a,(iphase)
        or a
        jps nz,.low
        ld a,2                  ; under the bar: the wall, or a machine
        out (VREG),a
        ld a,&38
        out (VVAL),a
        ld a,6
        out (VREG),a
        ld a,(i_hs)
        out (VVAL),a
        ld a,7
        out (VREG),a
        ld a,(i_vs)
        out (VVAL),a
        xor a
        out (VREG),a
        ld a,&65
        out (VVAL),a
        ld a,4
        out (VREG),a
        ld a,&61
        out (VVAL),a
        ld a,8
        out (VREG),a
        ld a,(i_line)
        out (VVAL),a
        ld a,1
        ld (iphase),a
        jps .out
.low:   ld a,6                  ; under the machine: the wall
        out (VREG),a
        xor a
        out (VVAL),a
        ld a,7
        out (VREG),a
        ld a,(i_wall)
        out (VVAL),a
        ld a,4
.w:     dec a
        jps nz,.w
        xor a
        out (VREG),a
        ld a,&65
        out (VVAL),a
        ld a,8
        out (VREG),a
        ld a,255
        out (VVAL),a
.out:   pop af
        ei
        reti
.frame: push hl
        push bc
        ld hl,barregs
        ld b,5
.r:     ld a,(hl)
        out (VREG),a
        inc hl
        ld a,(hl)
        out (VVAL),a
        inc hl
        djnz .r
        ld hl,clock
        inc (hl)
        ld a,1
        ld (newframe),a
        xor a
        ld (iphase),a
        pop bc
        pop hl
        jps .out
barregs: db 2,&30, 4,&62, 6,0, 7,0, 8,14

setpal: push af                 ; palette register C = A
        ld a,c
        di
        out (VREG),a
        pop af
        out (VVAL),a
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
        ld b,16                 ; register 16 is the first
.p:     ld a,b
        out (VREG),a
        ld a,(hl)
        out (VVAL),a
        inc hl
        inc b
        bit 5,b
        jps z,.p
        xor a
        out (VCTRL),a
        ld a,&40
        out (VCTRL),a
        ld hl,g_tiles
        ld bc,N_TILES*32
        call copy
        xor a                   ; the bar and the two lists: empty
        out (VCTRL),a
        ld a,BAR/256+&40
        out (VCTRL),a
        ld b,0
.b:     xor a
        out (VDATA),a
        djnz .b
        out (VCTRL),a
        ld a,&71
        out (VCTRL),a
        ld a,&D0
        out (VDATA),a
        call no_sprites
        ld c,&65
        xor a
        jp vreg
vregs:  db 1,0, 2,&30, 4,&62, 6,0, 7,0, 8,14, 9,0, 255
no_sprites:
        ld a,SPRTAB&255
        out (VCTRL),a
        ld a,SPRTAB/256+&40
        out (VCTRL),a
        ld a,&D0
        out (VDATA),a
        ret

; ---- the wall ----
; HL = the place in SH of the tile at pixel E, line D of the screen; A = the
; pixel in it. Spoils E.
cell_of:
        ld a,(zoneh)
        or a
        jps z,.wall
        add a,15
        cp d
        jps c,.wall
        ld a,(hs)
        add a,e
        ld e,a
        ld a,(zoneh)            ; the machine: lines 192 to 271 of the map
        neg
        jps .go
.wall:  ld a,(wall)
.go:    add a,d
        and &F8
        ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        ld a,e
        and &F8
        rrca
        rrca
        or l
        ld l,a
        ld a,h
        add a,SH/256
        ld h,a
        ld a,e
        and 7
        ret

; HL = the place in SH of row B, column C.
at:     ld a,b
        and 31
        rrca
        rrca
        ld h,a
        and &C0
        ld l,a
        ld a,h
        and 7
        add a,SH/256
        ld h,a
        ld a,c
        add a,a
        add a,l
        ld l,a
        ret

; The tile at HL (in SH) on the screen: what SH says, or BC. Keeps HL.
show:   ld c,(hl)
        inc hl
        ld b,(hl)
        dec hl
poke:   ld a,l
        di
        out (VCTRL),a
        ld a,h
        sub &70                 ; &E8.. is &38.., and &40 for writing
        out (VCTRL),a
        ei
        ld a,c
        out (VDATA),a
        ld a,b
        nop
        out (VDATA),a
        ret

; B rows from row A are wall again, as soon as there is time.
wallrows:
        ld (qrow),a
        ld c,a
        ld a,b
        ld (qn),a
.r:     push bc
        ld b,c
        ld c,0
        call at
        ex de,hl
        ld hl,g_wall-SH
        add hl,de
        ld bc,64
        ldir
        pop bc
        inc c
        djnz .r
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

; The text at DE on the wall itself, in the middle of row B (in SH too, so a
; thread that flies through it does no harm).
wsay:   push de
        ld c,33
.len:   ld a,(de)
        inc de
        dec c
        or a
        jps nz,.len
        srl c
        pop de
wsayat: call at
.c:     ld a,(de)
        inc de
        or a
        ret z
        add a,T_FONT-32
        ld (hl),a
        inc hl
        ld (hl),0
        dec hl
        push de
        call show
        pop de
        inc hl
        inc hl
        jps .c

; A message on the wall for a while: DE, and HL two rows lower (or 0).
message:
        push hl
        push de
        call message_off
        ld a,(wall)
        add a,112
        rrca
        rrca
        rrca
        and 31
        ld (msgrow),a
        ld b,a
        pop de
        call wsay
        pop de
        ld a,100
        ld (msgt),a
        ld a,d
        or e
        ret z
        ld a,(msgrow)
        add a,2
        ld b,a
        jps wsay
message_off:
        ld a,(msgt)
        or a
        ret z
        xor a
        ld (msgt),a
        ld a,(msgrow)
        ld b,3
        jps wallrows
messages:
        ld a,(msgt)
        or a
        ret z
        dec a
        jps z,.off
        ld (msgt),a
        ret
.off:   ld a,(qn)               ; not while other rows are waiting
        or a
        ret nz
        jps message_off

; ===========================================================================
;  Once a picture: wait for the bell, then everything the eye must not catch
; ===========================================================================
frame:  ld hl,newframe
.w:     ld a,(hl)
        or a
        jps z,.w
        ld (hl),0
        ld a,(wall)
        ld (i_wall),a
        ld c,a
        ld b,0
        ld a,(zoneh)
        ld e,255
        cp 4
        jps c,.nz
        add a,14                ; the line before its last one
        ld e,a
        sub 14
        neg
        ld c,a
        ld a,(hs)
        ld b,a
.nz:    ld a,c
        ld (i_vs),a
        ld a,b
        ld (i_hs),a
        ld a,e
        ld (i_line),a
        call put_sprites
        call draw_threads
        call rows
        call load_more
        call hud
        call colours
        jp sound

; A row of SH to the screen, two if there is a queue.
rows:   call .one
.one:   ld a,(qn)
        or a
        ret z
        dec a
        ld (qn),a
        ld a,(qrow)
        ld b,a
        inc a
        and 31
        ld (qrow),a
        ld c,0
        call at
        ld a,h
        sub &B0
        ld h,a
        call setw
        ld a,h
        add a,&B0-&00
        ld h,a
        ld bc,64*256+VDATA
.o:     outi
        jps nz,.o
        ret

; The tiles of a big picture, eight at a time. A = which one.
load_big:
        add a,a
        add a,a
        ld e,a
        ld d,0
        ld hl,bigs
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        ld a,(hl)
        ld (lb_left),a
        ld (lb_src),de
        ld hl,T_BIG*32
        ld (lb_to),hl
        ret
bigs:   dw g_big0,N_BIG0,g_big1,N_BIG1,g_big2,N_BIG2,g_big3,N_BIG3
load_more:
        ld a,(lb_left)
        or a
        ret z
        ld b,a
        sub 8
        jps c,.few
        ld b,8
        jps .go
.few:   xor a
.go:    ld (lb_left),a
        ld hl,(lb_to)
        push hl
        call setw
        pop hl
        ld de,256
        add hl,de
        ld (lb_to),hl
        ld hl,(lb_src)
        ld a,b
        ld c,VDATA
.t:     ld b,32
.o:     outi
        jps nz,.o
        dec a
        jps nz,.t
        ld (lb_src),hl
        ret

; Map number A (0-3) into SH, the first row in B, column 5.
big_map:
        add a,a
        ld e,a
        ld d,0
        ld hl,maps
        add hl,de
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        ld a,10
.r:     push af
        push bc
        push hl
        ld c,5
        call at
        ex de,hl
        pop hl
        ld bc,44
        ldir
        pop bc
        inc b
        pop af
        dec a
        jps nz,.r
        ret

maps:   dw g_map0,g_map1,g_map2,g_map3

colours:
        ld a,(clock)            ; the flame
        and 2
        ld a,&3C
        jps z,.fl
        ld a,&34
.fl:    ld c,31
        call setpal
        ld a,(ouch)             ; a machine is hit: its eye flashes
        or a
        jps z,.ne
        dec a
        ld (ouch),a
        ld a,&3F
        jps nz,.eye
        ld a,&3D
.eye:   ld c,22
        call setpal
.ne:    ld a,(flash)            ; steam: the whole mill is white
        or a
        ret z
        dec a
        ld (flash),a
        ld c,a
        srl c
        ld b,0
        ld hl,flashes
        add hl,bc
        ld a,(hl)
        or a
        jps z,normal
        push af
        ld c,17
        call setpal
        pop af
        ld c,19
        jp setpal
flashes: db 0,&15,&15,&2A,&2A,&3F,&3F,&3F,&3F
; The colours of this hour: the sky in the windows gets lighter.
normal: ld a,&10
        ld c,17
        call setpal
        ld a,(level)
        ld l,a
        ld h,0
        ld de,sky
        add hl,de
        ld a,(hl)
        ld c,19
        jp setpal
sky:    db &01,&01,&01,&01,&01,&02,&01,&01,&02,&02,&12,&02,&12,&12,&22,&12,&35

; ---- the bar ----
hud:    ld a,(newhud)
        or a
        ret z
        xor a
        ld (newhud),a
        ld hl,BAR+2
        call setw
        ld hl,score
        call number
        ld hl,BAR+18
        call setw
        ld a,'X'
        call putc
        ld a,(chain)
        call times
        call digit
        ld a,(level)
        or a
        jps nz,.time
        inc a
.time:  dec a
        ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        ld de,times_of_day
        add hl,de
        ex de,hl
        ld hl,BAR+24
        call print
        ld hl,BAR+42
        ld de,t_hi
        call print
        ld hl,best
        call number
        ld hl,BAR+64+2          ; ships, steam, and the health of a machine
        call setw
        ld a,(lives)
        ld bc,6*256+T_LIFE
        call .row
        ld hl,BAR+64+18
        call setw
        ld a,(steam)
        ld bc,4*256+T_STEAM
        call .row
        ld hl,BAR+64+36
        call setw
        ld a,(bosshp)
        ld e,a
        ld a,(bossunit)
        ld d,a
        ld bc,12*256+T_REEL     ; every reel is so many hits
.hp:    ld a,e
        or a
        jps z,.gone
        sub d
        jps nc,.some
        xor a
.some:  ld e,a
        ld a,c
.gone:  out (VDATA),a
        xor a
        nop
        out (VDATA),a
        djnz .hp
        ret
.row:   ld e,a
.l:     ld a,e
        or a
        jps z,.no
        dec e
        ld a,c
.no:    out (VDATA),a
        xor a
        nop
        out (VDATA),a
        djnz .l
        ret

; A kills in a chain: times 1 to 5.
times:  ld b,0
.t:     inc b
        sub 5
        jps c,.ok
        bit 2,b
        jps z,.t
        inc b
.ok:    ld a,b
        cp 6
        ret c
        ld a,5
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


; The band. The drums and the bass go like a loom, clack-clack-click, and the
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
        ld a,14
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
        and 7
        jps nz,.hold
        ld a,(leadvol)
        cp 7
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
        ld (level),a
        ld (lives),a
        ld (steam),a
        ld (bosshp),a
        ld (chain),a
        ld (wall),a
        inc a
        ld (newhud),a
        call normal
        call spr_begin
        ld a,3
        call load_big
.lb:    call frame
        ld a,(lb_left)
        or a
        jps nz,.lb
        xor a
        ld b,32
        call wallrows
        ld a,3
        ld b,3
        call big_map
        ld hl,t_title
.txt:   ld b,(hl)               ; [row][column][picture][text]
        inc hl
        ld a,b
        or a
        jps z,.done
        ld c,(hl)
        inc hl
        ld a,(hl)
        inc hl
        ex de,hl
        or a
        jps z,.words
        push de
        call stamp
        pop de
        inc c
        inc c
        inc c
.words: call wsayat
        ex de,hl
        jps .txt
.done:  xor a                   ; again, now that it is all in SH
        ld (qrow),a
        ld a,32
        ld (qn),a
        ld a,46
        ld (tempo),a
        ld hl,m_night
        call set_tune
        ld a,255
        ld (held),a
.up:    call .show
        call escape
        jps z,.up
.loop:  call .show
        ld a,(clock)
        and 63
        jps z,.press
        cp 44
        jps nz,.keys
        ld de,t_blank
        jps .p
.press: ld de,t_press
.p:     ld b,21
        call wsay
.keys:  call controls
        call escape
        jps z,.esc
        ld a,(fresh)
        and 16
        jps z,.loop
        ld a,(clock)
        ld (seed),a
        or a
.out:   push af
        call silence
        pop af
        ret
.esc:   scf
        jps .out
; Four moths round the name.
.show:  call spr_begin
        ld b,4
.m:     push bc
        ld a,b
        rrca
        rrca
        ld c,a
        ld a,(clock)
        add a,c
        ld c,a
        call sine
        sra a
        ld e,a
        sra a
        add a,e
        add a,120
        ld e,a
        ld a,c
        add a,a
        add a,&30
        call sine
        sra a
        sra a
        add a,62
        ld d,a
        call moth_pic
        ld c,0
        call spr_add
        pop bc
        djnz .m
        xor a
        ld (sprfirst),a
        jp frame

moth_pic:
        ld a,(clock)
        add a,e
        rrca
        rrca
        and 3
        add a,S_MOTH
        cp S_MOTH+3
        ret c
        ld a,S_MOTH1
        ret

; Picture A on the wall at row B, column C: two by two tiles. Keeps BC.
stamp:  add a,a
        add a,a
        push bc
        ld d,a
        call .two
        inc b
        call .two
        pop bc
        ret
.two:   call at
        ld (hl),d
        inc hl
        ld (hl),0
        inc hl
        inc d
        ld (hl),d
        inc d
        inc hl
        ld (hl),0
        ret

; Everything that moves is gone.
clear_all:
        ld hl,field
        ld de,field+1
        ld bc,FIELDLEN-1
        ld (hl),0
        ldir
        jp spr_begin

; ===========================================================================
;  A night
; ===========================================================================
play:   call clear_all
        ld hl,score
        ld b,score_end-score
.z:     ld (hl),0
        inc hl
        djnz .z
        ld a,3
        ld (lives),a
        dec a
        ld (steam),a
        ld a,1
        ld (level),a
        ld a,2
        ld (nextlife),a         ; an extra ship at 20,000
        ld a,120
        ld (sx),a
        ld a,168
        ld (sy),a
        ld a,100
        ld (safe),a
        xor a
        ld b,32
        call wallrows
.level: call new_level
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
        ld a,120
        ld (sx),a
        ld a,168
        ld (sy),a
        ld a,120
        ld (safe),a
        jps .loop
.alive: ld a,(done)             ; the end of a level counts down
        or a
        jps z,.loop
        dec a
        ld (done),a
        jps nz,.loop
        ld hl,level
        ld a,(hl)
        cp LAST
        jps nc,.home
        inc (hl)
        jps .level
.home:  call morning
        ld a,1
        ld (level),a
        ld hl,lap
        inc (hl)
        jps .level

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
        ld hl,t_over2
        call message
        ld a,255
        ld (msgt),a
        ld b,220
.wait:  push bc
        call tick_world
        call frame
        call controls
        pop bc
        ld a,b
        cp 120
        jps nc,.stay
        ld a,(fresh)
        and 16
        ret nz
.stay:  djnz .wait
        ret

; Six o'clock.
morning:
        call clear_all
        ld hl,x_whistle
        call play_a
        ld a,16
        ld (level),a
        call normal
        ld a,1
        ld (newhud),a
        ld de,t_six
        ld hl,t_six2
        call message
        ld b,10                 ; ten thousand
.p:     push bc
        ld a,&99
        call add_score
        ld a,1
        call add_score
        ld b,20
.f:     push bc
        call spr_begin
        call show_ship
        ld a,(sy)               ; and home
        cp 20
        jps c,.top
        ld a,(clock)
        rrca
        jps c,.top
        ld hl,sy
        dec (hl)
.top:   call frame
        pop bc
        djnz .f
        pop bc
        djnz .p
        call message_off
        ld a,168
        ld (sy),a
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

; Points for a thing that is hit, times the chain. A = tens, BCD.
reward: push bc
        push af
        ld a,60
        ld (chaint),a
        ld a,(chain)
        cp 25
        jps nc,.full
        inc a
        ld (chain),a
.full:  call times
        pop af
.t:     call add_score
        djnz .t
        pop bc
        ret

; ===========================================================================
;  A level
; ===========================================================================
new_level:
        ld a,(level)
        dec a
        ld l,a
        ld h,0
        add hl,hl
        ld de,scripts
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld a,(hl)               ; how fast the wall goes
        inc hl
        ld (scroll),a
        ld (script),hl
        xor a
        ld (evn),a
        ld (evt),a
        ld (ended),a
        ld (caught),a
        ld (chaint),a
        ld (chain),a
        ld a,(lap)              ; quicker every hour, and every night
        cp 3
        jps c,.lap
        ld a,3
.lap:   ld b,a
        ld a,(level)
        add a,a
        add a,a
        inc b
        jps .add
.more:  add a,56
.add:   djnz .more
        ld (fast),a
        ld a,(level)            ; the tempo: from 125 to 175 beats
        ld b,a
        add a,42
        ld (tempo),a
        ld a,1
        ld (newhud),a
        ld (evt),a
        ld a,b
        cp 5
        jps z,.big
        cp 10
        jps z,.big
        cp LAST
        jps z,.big
        ld a,(level)            ; the night tune starts again after a machine
        cp 1
        jps z,.tune
        cp 6
        jps z,.tune
        cp 11
        jps nz,.same
.tune:  ld hl,m_night
        jps .set
.big:   ld hl,x_alarm
        call play_a
        ld hl,m_machine
.set:   call set_tune
.same:  call normal
        ld a,(level)
        dec a
        ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        ld de,times_of_day
        add hl,de
        push hl
        ld a,(level)
        ld b,a
        ld hl,t_names
.n:     dec b
        jps z,.found
.c:     ld a,(hl)
        inc hl
        or a
        jps nz,.c
        jps .n
.found: pop de
        jp message

; ---- one step of everything ----
tick:   call ship
        call shoot
        call blast
        call run_script
        ld hl,chaint            ; a chain that breaks
        ld a,(hl)
        or a
        jps z,tick_world
        dec (hl)
        jps nz,tick_world
        xor a
        ld (chain),a
        inc a
        ld (newhud),a
tick_world:
        call messages
        call scrolling
        call racks
        call boss
        call threads
        ld a,(fast)
        ld b,a
        ld a,(fastacc)
        add a,b
        ld (fastacc),a
        call c,foes
        call foes
        call pins
        call spr_begin
        call show_ship
        call show_foes
        jp show_pins

scrolling:
        ld a,(bossst)
        or a
        jps z,.go
        dec a
        ret nz                  ; a machine is here: the wall stands still
        ld a,(wall)             ; it is coming: hurry to line 0
        or a
        ret z
        dec a
        ld (wall),a
        ret
.go:    ld a,(scroll)
        ld b,a
        ld a,(scrollacc)
        add a,b
        ld (scrollacc),a
        ret nc
        ld hl,wall
        dec (hl)
        ret

; ---- the script: [kind][how many][frames between][x, 255 = any][dx][wait] ----
run_script:
        ld hl,evt
        ld a,(hl)
        or a
        jps z,.now
        dec (hl)
        ret
.now:   ld a,(evn)
        or a
        jps nz,.spawn
        ld a,(ended)
        or a
        jps nz,.finished
        ld hl,(script)
        ld a,(hl)
        cp E_END
        jps z,.end
        cp E_WAIT
        jps z,.wait
        cp E_BOSS
        jps z,.boss
        cp E_RACK
        jps z,.rack
        ld (evk),a
        inc hl
        ld a,(hl)
        ld (evn),a
        inc hl
        ld a,(hl)
        ld (evgap),a
        inc hl
        ld a,(hl)
        ld (evx),a
        inc hl
        ld a,(hl)
        ld (evdx),a
        inc hl
        ld a,(hl)
        ld (evwait),a
        inc hl
        ld (script),hl
.spawn: ld a,(evx)
        cp 255
        jps nz,.fix
        ld e,225
        call dice
        add a,8
        jps .put
.fix:   ld b,a
        ld a,(evdx)
        add a,b
        ld (evx),a
        ld a,b
.put:   ld e,a
        ld d,0
        ld a,(evk)
        call new_foe
        jps c,.later             ; no room: try again
        ld hl,evn
        dec (hl)
        ld a,(evgap)
        jps nz,.t
        ld a,(evwait)
.t:     ld (evt),a
        ret
.later: ld a,4
        ld (evt),a
        ret
.end:   ld (ended),a
        ret
.wait:  call nobody
        ret nz
.next:  inc hl
        ld (script),hl
        ret
.boss:  inc hl
        ld a,(hl)
        ld (bossno),a
        inc hl
        ld (script),hl
        call load_big
        ld a,1
        ld (bossst),a
        ret
.rack:  ld a,(racked)           ; one at a time, and not while rows wait
        ld b,a
        ld a,(qn)
        or b
        ret nz
        inc hl
        ld a,(hl)
        inc hl
        ld (script),hl
        jp new_rack
.finished:
        ld a,(done)
        or a
        ret nz
        call nobody
        ret nz
        ld a,(dead)
        or a
        ret nz
        ld a,(level)            ; reels: a prize for all of them
        cp 3
        jps z,.reels
        cp 8
        jps z,.reels
        cp 13
        jps z,.reels
        ld a,(bosskill)
        or a
        ld a,0
        ld (bosskill),a
        ld a,150
        jps nz,.set              ; (a machine makes its own noise)
        ld hl,x_level
        call play_a
        ld a,70
.set:   ld (done),a
        ret
.reels: ld hl,x_clear
        call play_a
        ld a,110
        ld (done),a
        ld a,(caught)
        ld b,0                  ; as text: so many of 32
.ten:   sub 10
        jps c,.un
        inc b
        jps .ten
.un:    add a,10+'0'
        ld hl,reeltext+1
        ld (hl),a
        dec hl
        ld a,b
        add a,'0'
        ld (hl),a
        inc hl
        inc hl
        ex de,hl
        ld hl,t_reels
        ld bc,t_reels_end-t_reels
        ldir
        ld hl,0
        ld a,(caught)
        cp 32
        jps nz,.say
        ld b,5
.prize: ld a,&99                ; five thousand (less 50)
        call add_score
        djnz .prize
        call more_life
        ld hl,t_all
.say:   ld de,reeltext
        jp message

; Z: no enemies, no bobbins on the wall, no machine.
nobody: ld a,(alive)
        ld b,a
        ld a,(racked)
        or b
        ld b,a
        ld a,(bossst)
        or b
        ret

; ===========================================================================
;  The ship
; ===========================================================================
ship:   ld a,(safe)
        or a
        jps z,.ns
        dec a
        ld (safe),a
.ns:    ld a,(dead)
        or a
        ret nz
        ld a,(held)
        ld c,a
        ld hl,sx
        ld b,0
        bit 2,c
        jps z,.nl
        ld a,(hl)
        cp 6
        jps c,.nl
        sub 3
        ld (hl),a
        dec b
.nl:    bit 3,c
        jps z,.nr
        ld a,(hl)
        cp 235
        jps nc,.nr
        add a,3
        ld (hl),a
        inc b
.nr:    ld a,b
        ld (leaning),a
        ld hl,sy
        bit 0,c
        jps z,.nu
        ld a,(hl)
        cp 108
        jps c,.nu
        dec (hl)
        dec (hl)
.nu:    bit 1,c
        ret z
        ld a,(hl)
        cp 172
        ret nc
        inc (hl)
        inc (hl)
        ret

show_ship:
        ld a,(dead)
        or a
        ld a,0
        jps nz,.first
        ld a,(safe)             ; new: it blinks
        and 4
        ld a,0
        jps nz,.first
        ld a,(sx)
        ld e,a
        ld a,(sy)
        ld d,a
        ld c,0
        ld a,(leaning)
        or a
        jps z,.up
        rla
        ld a,S_SHIPL
        jps nc,.right            ; the picture leans to the right
        ld c,2
        jps .right
.up:    ld a,(clock)
        rrca
        rrca
        and 1
        add a,S_SHIP
.right: call spr_add
        ld a,1
.first: ld (sprfirst),a
        ret

die:    ld a,(safe)
        ld b,a
        ld a,(dead)
        or b
        ld b,a
        ld a,(done)
        or b
        ret nz
        ld a,110
        ld (dead),a
        xor a
        ld (weapon),a
        ld (rapid),a
        ld (chain),a
        ld hl,lives
        dec (hl)
        ld a,1
        ld (newhud),a
        ld hl,x_die
        call play_a
        ld hl,x_die2
        call play_c
        ld a,(sx)
        ld e,a
        ld a,(sy)
        ld d,a
        call bang
        ld a,e
        sub 6
        ld e,a
        ld a,d
        sub 6
        ld d,a
        call bang
        ld a,e
        add a,12
        ld e,a
        jp bang

; ---- the thread: [on][x][y][dx][place in SH] ----
shoot:  ld hl,reload
        ld a,(hl)
        or a
        jps z,.ready
        dec (hl)
        ret
.ready: ld a,(held)
        and 16
        ret z
        ld a,(dead)
        ld b,a
        ld a,(done)
        or b
        ret nz
        ld (hl),8
        ld a,(rapid)
        or a
        jps z,.slow
        ld (hl),5
.slow:  ld hl,x_shot
        call play_b
        ld a,(sx)
        add a,7
        ld e,a
        ld a,(sy)
        sub 6
        ld d,a
        ld a,(weapon)
        or a
        jps z,.one
        dec a
        jps z,.two
        ld c,-2                 ; three, side by side and spreading
        call .new
        ld c,2
        call .new
.one:   ld c,0
        jps .new
.two:   ld a,e
        sub 5
        ld e,a
        ld c,0
        call .new
        ld a,e
        add a,10
        ld e,a
.new:   ld hl,thread
        ld b,NTHR
.f:     ld a,(hl)
        or a
        jps z,.free
        ld a,l
        add a,THRLEN
        ld l,a
        jps nc,.n
        inc h
.n:     djnz .f
        ret
.free:  ld (hl),1
        inc hl
        ld (hl),e
        inc hl
        ld (hl),d
        inc hl
        ld (hl),c
        ret

threads:
        ld iy,thread
        ld b,NTHR
.l:     push bc
        ld a,(iy+0)
        or a
        call nz,.one
        ld de,THRLEN
        add iy,de
        pop bc
        djnz .l
        ret
.one:   ld a,(iy+1)
        add a,(iy+3)
        ld (iy+1),a
        cp 254
        jps nc,.gone
        ld e,a
        ld a,(iy+2)
        sub 8
        ld (iy+2),a
        cp 16
        jps c,.gone
        ld d,a
        call hit_foes
        jps c,.gone
        call cell_of
        ld a,(hl)
        inc hl
        ld b,(hl)
        or b
        ret z
        dec hl
        ld a,(zoneh)            ; something of a machine?
        or a
        jps z,.wall
        add a,15
        cp (iy+2)
        jps nc,.big
.wall:  ld a,b
        or a
        ret nz
        ld a,(hl)
        sub S_BOBBIN*4          ; a bobbin asleep?
        cp 4
        ret nc
        call hit_rack
.gone:  ld (iy+0),0
        ret
.big:   ld (iy+0),0
        jp hit_boss

draw_threads:
        ld ix,thread
        ld b,NTHR
        ld de,THRLEN
.old:   ld a,(ix+5)             ; first they all go
        or a
        jps z,.n1
        ld h,a
        ld l,(ix+4)
        push bc
        call show
        pop bc
        ld (ix+5),0
.n1:    add ix,de
        djnz .old
        ld ix,thread
        ld b,NTHR
.new:   push bc
        ld a,(ix+0)
        or a
        jps z,.n2
        ld e,(ix+1)
        ld d,(ix+2)
        call cell_of
        srl a
        add a,T_THREAD0
        ld c,a
        ld b,0
        ld (ix+4),l
        ld (ix+5),h
        call poke
.n2:    ld de,THRLEN
        add ix,de
        pop bc
        djnz .new
        ret

; Does the thread at E, D hit an enemy? Carry: yes. Keeps DE, IY.
hit_foes:
        ld ix,foe
        ld b,NFOES
.l:     ld a,(ix+0)
        dec a
        cp F_SPOOL-1
        jps nc,.n
        ld a,e
        inc a
        sub (ix+2)
        cp 17
        jps nc,.n
        ld a,d
        add a,6
        sub (ix+4)
        cp 20
        jps nc,.n
        push de
        call hurt
        pop de
        scf
        ret
.n:     push de
        ld de,FOELEN
        add ix,de
        pop de
        djnz .l
        or a
        ret

; ===========================================================================
;  Steam: everything on the screen, once
; ===========================================================================
blast:  ld a,9
        out (KBD),a
        in a,(KBD)
        cpl
        and &60                 ; SHIFT or CTRL
        ld b,a
        ld a,14
        out (AYREG),a
        in a,(AYVAL)            ; or the second button
        cpl
        and &20
        or b
        ld hl,steamkey
        ld b,(hl)
        ld (hl),a
        ret z
        ld a,b
        or a
        ret nz
        ld a,(dead)
        ld b,a
        ld a,(done)
        or b
        ret nz
        ld hl,steam
        ld a,(hl)
        or a
        ret z
        dec (hl)
        ld a,17
        ld (flash),a
        ld a,1
        ld (newhud),a
        ld hl,x_steam
        call play_c
        ld hl,x_steam2
        call play_a
        ld hl,pin               ; what they shot is gone
        ld b,NPINS
.p:     ld (hl),0
        ld a,l
        add a,PINLEN
        ld l,a
        jps nc,.np
        inc h
.np:    djnz .p
        ld ix,foe
        ld b,NFOES
.f:     ld a,(ix+0)
        dec a
        cp F_SPOOL-1
        call c,kill
        ld de,FOELEN
        add ix,de
        djnz .f
        ld ix,rack              ; and the bobbins you can see
        ld b,NRACK
.r:     ld a,(ix+1)
        or a
        jps z,.nr
        call rack_y
        jps nc,.nr
        push bc
        call off_rack
        ld a,2
        call reward
        pop bc
.nr:    inc ix
        inc ix
        djnz .r
        ld a,(bossst)
        cp 3
        ret nz
        ld b,12
.h:     push bc
        call dent
        pop bc
        djnz .h
        ret

; ===========================================================================
;  Bobbins asleep on the wall: [row][column, 0 = gone]
; ===========================================================================
new_rack:                       ; pattern A: three rows of 14 bits
        ld b,a
        add a,a
        add a,b
        add a,a
        ld e,a
        ld d,0
        ld hl,patterns
        add hl,de
        ld a,(wall)             ; the six rows above the screen
        add a,16
        rrca
        rrca
        rrca
        sub 6
        and 31
        ld (qrow),a
        ld b,a
        ld a,6
        ld (qn),a
        ld ix,rack
        ld c,3
.rank:  push bc
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        push hl
        ld c,2
.col:   srl d
        rr e
        jps nc,.no
        ld a,b
        and 31
        ld (ix+0),a
        ld (ix+1),c
        push de
        ld a,S_BOBBIN
        call stamp
        pop de
        ld hl,racked
        inc (hl)
.no:    inc ix
        inc ix
        inc c
        inc c
        ld a,c
        cp 30
        jps nz,.col
        pop hl
        pop bc
        inc b
        inc b
        dec c
        jps nz,.rank
        ret

; D = the line of the bobbin at IX; carry: on the screen.
rack_y: ld a,(wall)
        ld d,a
        ld a,(ix+0)
        add a,a
        add a,a
        add a,a
        sub d
        ld d,a
        sub 16
        cp 168
        ret

; The bobbin at IX leaves the wall. Keeps B, IX.
off_rack:
        push bc
        ld hl,racked
        dec (hl)
        ld b,(ix+0)
        ld c,(ix+1)
        ld (ix+1),0
        call .two
        inc b
        call .two
        pop bc
        ret
.two:   call at
        call .one
.one:   push hl
        ld de,g_wall-SH
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        pop hl
        ld (hl),e
        inc hl
        ld (hl),d
        dec hl
        push bc
        call show
        pop bc
        inc hl
        inc hl
        ret

; The thread is in the tile HL of a bobbin.
hit_rack:
        add hl,hl               ; row and column again
        add hl,hl
        ld a,h
        and 31
        ld d,a
        ld a,l
        rrca
        rrca
        rrca
        and 31
        ld e,a
        ld ix,rack
        ld b,NRACK
.l:     ld a,(ix+1)
        or a
        jps z,.n
        ld a,e
        sub (ix+1)
        cp 2
        jps nc,.n
        ld a,d
        sub (ix+0)
        and 31
        cp 2
        jps c,.this
.n:     inc ix
        inc ix
        djnz .l
        ret
.this:  call rack_y
        ld a,(ix+1)
        add a,a
        add a,a
        add a,a
        ld e,a
        push de
        call off_rack
        pop de
        call bang
        ld hl,x_hit
        call play_a
        call kills
        ld a,2
        jp reward

racks:  ld a,(racked)
        or a
        ret z
        ld hl,rackn             ; every frame one is looked at: too low?
        ld a,(hl)
        inc a
        cp NRACK
        jps c,.ok
        xor a
.ok:    ld (hl),a
        call .get
        ld a,(ix+1)
        or a
        jps z,.any
        call rack_y
        jps nc,.any
        ld a,d
        cp 116
        jps nc,.wake
.any:   ld hl,waket             ; and now and then any of them
        ld a,(hl)
        or a
        jps z,.pick
        dec (hl)
        ret
.pick:  ld a,(level)
        add a,a
        neg
        add a,46
        ld (hl),a
        ld a,(alive)            ; not too many at once
        cp 9
        ret nc
        ld e,NRACK
        call dice
        call .get
        ld b,NRACK
.s:     ld a,(ix+1)
        or a
        jps z,.sn
        call rack_y
        jps c,.wake
.sn:    inc ix
        inc ix
        push ix
        pop hl
        ld de,rack+NRACK*2
        or a
        sbc hl,de
        jps c,.sm
        ld ix,rack
.sm:    djnz .s
        ret
.wake:  ld a,(ix+1)
        add a,a
        add a,a
        add a,a
        ld e,a
        push de
        call off_rack
        pop de
        ld a,F_BOB
        jp new_foe
.get:   add a,a
        ld e,a
        ld d,0
        ld ix,rack
        add ix,de
        ret

; ===========================================================================
;  Enemies: +0 kind +1 x +3 y +5 vx +7 vy (all 8.8) +9 age +10 hits +11 state
; ===========================================================================
; A new one of kind A at E, D. Carry: no room. IX = the new one. Keeps DE.
new_foe:
        ld c,a
        ld ix,foe
        ld b,NFOES
.f:     ld a,(ix+0)
        or a
        jps z,.free
        push de
        ld de,FOELEN
        add ix,de
        pop de
        djnz .f
        scf
        ret
.free:  push ix
        pop hl
        ld b,FOELEN
.z:     ld (hl),0
        inc hl
        djnz .z
        ld (ix+0),c
        ld (ix+2),e
        ld (ix+4),d
        ld (ix+10),1
        ld a,c
        cp F_BANG
        jps nc,.ok
        ld hl,alive
        inc (hl)
        cp F_SCIS
        jps nz,.nb
        ld (ix+10),2
.nb:    cp F_BUTT               ; a button starts to the left or the right
        jps nz,.ok
        call random
        ld (ix+6),1
        rrca
        jps c,.ok
        ld (ix+6),-1
.ok:    or a
        ret

bang:   push ix                 ; an explosion at E, D. Keeps DE, IX.
        ld a,F_BANG
        call new_foe
        pop ix
        ret

; The enemy at IX is hit once. Keeps IY.
hurt:   dec (ix+10)
        jps z,kill1
        ld hl,x_clink
        jp play_a
kill1:  ld a,(ix+0)             ; scissors break in two
        cp F_SCIS
        jps nz,kill
        push bc
        ld (ix+0),F_BLAD
        ld (ix+10),1
        ld (ix+5),&80
        ld (ix+6),-2
        ld e,(ix+2)
        ld d,(ix+4)
        ld a,F_BLAD
        push ix
        call new_foe
        jps c,.no
        ld (ix+5),&80
        ld (ix+6),1
.no:    pop ix
        ld a,&15
        call reward
        ld hl,x_snip
        call play_a
        pop bc
        ret
kill:   push bc
        ld a,(ix+0)
        ld e,a
        ld d,0
        ld hl,points-1
        add hl,de
        ld a,(hl)
        call reward
        ld (ix+0),F_BANG
        ld (ix+9),0
        ld hl,x_hit
        call play_a
        call kills
        pop bc
        ret
points: db &05,&08,&10,&06,&12,&15,&10

; Every fifteenth one had something in its pocket.
kills:  ld hl,killed
        inc (hl)
        ld a,(hl)
        cp 15
        ret c
        ld (hl),0
        ld a,(gifts)
        inc a
        and 7
        ld (gifts),a
        ld l,a
        ld h,0
        ld de,pockets
        add hl,de
        ld b,(hl)
        ld a,120
        push ix
        pop hl
        push ix
        ld e,a
        call random
        and 127
        add a,56
        ld e,a
        ld d,0
        push bc
        ld a,F_GIFT
        call new_foe
        pop bc
        jps c,.no
        ld (ix+11),b
.no:    pop ix
        ret
pockets: db S_G_U,S_G_T,S_G_S,S_G_R,S_G_T,S_G_S,S_G_R,S_G_S

foes:   ld hl,alive
        ld (hl),0
        ld ix,foe
        ld b,NFOES
.l:     push bc
        ld a,(ix+0)
        or a
        call nz,.one
        ld de,FOELEN
        add ix,de
        pop bc
        djnz .l
        ret
.one:   cp F_BANG
        jps z,.bang
        ld hl,alive
        inc (hl)
        inc (ix+9)
        call .think
        ld l,(ix+1)             ; and move
        ld h,(ix+2)
        ld e,(ix+5)
        ld d,(ix+6)
        add hl,de
        ld a,h
        cp 241
        jps c,.xok
        ld a,d                  ; the walls
        cpl
        ld h,a
        ld a,e
        cpl
        ld l,a
        ld (ix+5),l
        ld (ix+6),h
        bit 7,d
        ld hl,0
        jps nz,.xok
        ld hl,240*256
.xok:   ld (ix+1),l
        ld (ix+2),h
        ld l,(ix+3)
        ld h,(ix+4)
        ld e,(ix+7)
        ld d,(ix+8)
        add hl,de
        ld (ix+3),l
        ld (ix+4),h
        ld a,h
        cp 192
        jps nc,.low
        ld a,(dead)             ; you?
        or a
        ret nz
        ld a,(sx)
        sub (ix+2)
        add a,10
        cp 21
        ret nc
        ld a,(sy)
        sub (ix+4)
        add a,11
        cp 23
        ret nc
        ld a,(ix+0)
        cp F_SPOOL
        jp z,.reel
        jp nc,.gift
        ld a,(safe)
        or a
        ret nz
        push ix
        call die
        pop ix
        jp kill
.low:   bit 7,d                 ; it went out at the top? put it back
        ld (ix+4),0
        ret nz
        ld a,(ix+0)             ; and at the bottom: once more
        cp F_SPOOL
        jps nc,.lost
        ld (ix+3),0
        ld (ix+11),0
        ld (ix+7),0
        ld (ix+8),0
        ld (ix+9),0
        cp F_YARN
        ret z
        cp F_BUTT
        ret z
        ld (ix+5),0
        ld (ix+6),0
        cp F_BLAD
        ret nz
        ld (ix+6),1
        ret
.lost:  ld (ix+0),0
        ret
.bang:  inc (ix+9)
        ld a,(ix+9)
        cp 16
        ret c
        jps .lost

.reel:  ld (ix+0),0
        ld hl,caught
        inc (hl)
        ld a,&10
        call add_score
        ld hl,x_catch
        jp play_a

.gift:  ld (ix+0),0
        ld hl,x_gift
        call play_a
        ld a,&10
        call add_score
        ld a,(ix+11)
        cp S_G_U
        jp z,more_life
        cp S_G_S
        jps z,.steam
        sub S_G_T
        ld b,1
        jps z,.w
        inc b
.w:     ld hl,weapon            ; the same again: quicker
        ld a,(hl)
        ld (hl),b
        cp b
        ret nz
        ld a,1
        ld (rapid),a
        ret
.steam: ld hl,steam
        ld a,(hl)
        cp 4
        ret nc
        inc (hl)
        ld a,1
        ld (newhud),a
        ret

.think: ld a,(ix+0)
        add a,a
        ld e,a
        ld d,0
        ld hl,thinkers-2
        add hl,de
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        jp (hl)
thinkers: dw t_bobbin,t_moth,t_needle,t_yarn,t_button,t_sciss,t_blade,t_spool,t_gift

; A bobbin falls faster and faster and steers a little.
t_bobbin:
        ld l,(ix+7)
        ld h,(ix+8)
        ld a,h
        cp 2
        jps nc,.steer
        ld de,8
        add hl,de
        ld (ix+7),l
        ld (ix+8),h
.steer: ld a,(sx)
        cp (ix+2)
        ld de,7
        jps nc,.r
        ld de,-7
.r:     ld l,(ix+5)
        ld h,(ix+6)
        add hl,de
        ld a,h                  ; not faster than 1.5
        inc a
        cp 3
        jps c,.ok
        bit 7,d
        ret nz
        cp 128
        ret c
.ok:    ld (ix+5),l
        ld (ix+6),h
        ret

; vx = sin(A) x 4 / 256 pixels
swing:  call sine
        ld l,a
        rla
        sbc a,a
        ld h,a
        add hl,hl
        ld (ix+5),l
        ld (ix+6),h
        ret

t_moth: ld a,(ix+9)
        add a,a
        add a,a
        call swing
        add hl,hl               ; twice as wide
        ld (ix+5),l
        ld (ix+6),h
        ld a,(ix+9)
        add a,a
        call sine               ; it bobs
        ld l,a
        rla
        sbc a,a
        ld h,a
        ld de,&00A0
        add hl,de
        ld (ix+7),l
        ld (ix+8),h
        call random
        cp 2
        ret nc
        ld a,S_LINT
        jp drop

t_needle:
        ld a,(ix+11)
        or a
        ret nz                  ; it is on its way
        ld (ix+7),0
        ld a,(ix+4)
        cp 26
        jps nc,.there
        ld (ix+8),1
        ret
.there: ld (ix+8),0
        ld (ix+5),&A0
        ld (ix+6),1
        ld a,(sx)
        sub (ix+2)
        jps nc,.right
        ld (ix+5),&60
        ld (ix+6),-2
        neg
.right: cp 9
        jps c,.dive
        ld a,(ix+9)
        cp 170
        ret c
.dive:  ld a,(ix+9)             ; first it aims
        cp 50
        ret c
        ld (ix+11),1
        ld (ix+5),0
        ld (ix+6),0
        ld (ix+7),&40
        ld (ix+8),4
        ld hl,x_dive
        jp play_a

; All the balls of one yarn follow the same road.
t_yarn: ld a,(ix+9)
        add a,16
        call sine
        sra a
        ld l,a
        sra a
        add a,l
        add a,120
        ld (ix+2),a
        ld (ix+5),0
        ld (ix+6),0
        ld (ix+7),&E0
        ld (ix+8),0
        ret

t_button:
        ld l,(ix+7)
        ld h,(ix+8)
        ld de,10
        add hl,de
        bit 7,h
        jps nz,.up
        ld a,(ix+4)
        cp 174
        jps c,.up
        ld hl,x_bounce
        call play_c
        ld a,174
        ld (ix+4),a
        ld hl,-&0340
.up:    ld (ix+7),l
        ld (ix+8),h
        ret

t_sciss:
        ld a,(ix+9)
        add a,a
        call swing
        add hl,hl
        ld (ix+5),l
        ld (ix+6),h
        ld (ix+7),&B0
        ld (ix+8),0
        call random
        cp 2
        ret nc
        ld a,S_PIN
        jp drop

t_blade:
        ld (ix+7),&20
        ld (ix+8),1
        ret

t_spool:
        ld a,(ix+9)
        add a,a
        call swing
        ld (ix+7),&80
        ld (ix+8),1
        ret

t_gift: ld a,(ix+9)
        add a,a
        call swing
        ld (ix+7),&A0
        ld (ix+8),0
        ret

show_foes:
        ld ix,foe
        ld b,NFOES
.l:     push bc
        ld a,(ix+0)
        or a
        call nz,.one
        ld de,FOELEN
        add ix,de
        pop bc
        djnz .l
        ret
.one:   ld e,(ix+2)
        ld d,(ix+4)
        ld c,0
        ld b,(ix+9)
        dec a
        jps z,.bob
        dec a
        jps z,.moth
        dec a
        jps z,.need
        dec a
        jps z,.yarn
        dec a
        jps z,.butt
        dec a
        jps z,.scis
        dec a
        jps z,.blad
        dec a
        jps z,.spool
        dec a
        jps z,.gift
        ld a,b                  ; a bang
        rrca
        rrca
        and 3
        add a,S_BANG1
        jp spr_add
.bob:   ld h,S_BOBBIN
        jps .swing4
.butt:  ld h,S_BUTTON
        ld a,(ix+4)             ; flat on the floor
        cp 168
        ld a,S_BUTTON1
        jp nc,spr_add
.swing4: ld a,b                 ; 0 1 2 1
        rrca
        rrca
        rrca
        and 3
        cp 3
        jps nz,.s
        ld a,1
.s:     add a,h
        jp spr_add
.moth:  call moth_pic
        jp spr_add
.need:  ld a,(ix+11)
        or a
        ld a,S_NEEDLE
        jp nz,spr_add
        ld a,(ix+8)
        or a
        ld a,S_NEEDLE
        jp nz,spr_add
        ld a,S_NEEDLE1
        bit 7,(ix+6)
        jp z,spr_add
        ld c,2
        jp spr_add
.yarn:  ld a,(ix+12)
        or a
        ld a,S_YARNH
        jp nz,spr_add
        ld a,b
        rrca
        rrca
        rrca
        and 1
        add a,S_YARN
        jp spr_add
.scis:  ld a,b
        rrca
        rrca
        rrca
        and 1
        add a,S_SCISS
        jp spr_add
.blad:  ld a,b
        rrca
        rrca
        and 3
        add a,S_BLADE
        jp spr_add
.spool: ld a,b
        rrca
        rrca
        rrca
        and 1
        add a,S_SPOOL
        jp spr_add
.gift:  ld a,(ix+11)
        jp spr_add

; ===========================================================================
;  What they throw: [picture][x 8.8][y 8.8][vx][vy], in 32nds of a pixel
; ===========================================================================
; The enemy at IX drops picture A, straight down.
drop:   ld e,(ix+2)
        ld d,(ix+4)
        ld bc,&0030
new_pin:                        ; A from E, D with vx B, vy C. Keeps BC, DE.
        push af
        ld a,(done)
        or a
        jps nz,.no
        push de
        ld hl,pin
        ld de,PINLEN
        push bc
        ld b,NPINS
.f:     ld a,(hl)
        or a
        jps z,.free
        add hl,de
        djnz .f
        pop bc
        pop de
.no:    pop af
        ret
.free:  pop bc
        pop de
        pop af
        ld (hl),a
        inc hl
        ld (hl),0
        inc hl
        ld (hl),e
        inc hl
        ld (hl),0
        inc hl
        ld (hl),d
        inc hl
        ld (hl),b
        inc hl
        ld (hl),c
        ret

pins:   ld ix,pin
        ld b,NPINS
.l:     push bc
        ld a,(ix+0)
        or a
        call nz,.one
        ld de,PINLEN
        add ix,de
        pop bc
        djnz .l
        ret
.one:   ld a,(ix+5)
        call .v
        ld e,(ix+1)
        ld d,(ix+2)
        add hl,de
        ld a,h
        cp 241
        jps nc,.gone
        ld (ix+1),l
        ld (ix+2),h
        ld a,(ix+6)
        call .v
        ld e,(ix+3)
        ld d,(ix+4)
        add hl,de
        ld (ix+3),l
        ld (ix+4),h
        ld a,h
        cp 188
        jps nc,.gone
        ld a,(dead)
        or a
        ret nz
        ld a,(sx)
        sub (ix+2)
        add a,6
        cp 13
        ret nc
        ld a,(sy)
        sub (ix+4)
        add a,8
        cp 17
        ret nc
        ld a,(safe)
        or a
        ret nz
        call die
.gone:  ld (ix+0),0
        ret
.v:     ld l,a                  ; HL = A x 8
        rla
        sbc a,a
        ld h,a
        add hl,hl
        add hl,hl
        add hl,hl
        ret

show_pins:
        ld ix,pin
        ld b,NPINS
.l:     push bc
        ld a,(ix+0)
        or a
        jps z,.n
        ld e,(ix+2)
        ld d,(ix+4)
        ld c,0
        cp S_LINT
        jps nz,.p
        ld a,(clock)
        rrca
        rrca
        and 1
        add a,S_LINT
.p:     call spr_add
.n:     ld de,PINLEN
        add ix,de
        pop bc
        djnz .l
        ret

; ===========================================================================
;  The big machines
; ===========================================================================
boss:   ld a,(bossst)
        or a
        ret z
        dec a
        jps z,.come
        dec a
        jps z,.down
        dec a
        jp z,.fight
        dec a
        jp z,.fall
; ---- 5: what is left goes up
        ld hl,zoneh
        dec (hl)
        jps z,.gone
        dec (hl)
        ret nz
.gone:  xor a
        ld (bossst),a
        ld (hs),a
        ld a,24
        ld b,10
        jp wallrows
; ---- 1: the tiles, and the wall to line 0
.come:  ld a,(lb_left)
        ld b,a
        ld a,(qn)
        or b
        ld b,a
        ld a,(wall)
        or b
        ld b,a
        ld a,(msgt)
        or b
        ret nz
        ld bc,24*256            ; ten empty rows
        ld a,10
.e:     push af
        push bc
        call at
        ld b,64
.z:     ld (hl),0
        inc hl
        djnz .z
        pop bc
        inc b
        pop af
        dec a
        jps nz,.e
        ld a,(bossno)
        ld b,24
        call big_map
        ld a,24
        ld (qrow),a
        ld a,10
        ld (qn),a
        ld a,(bossno)
        ld e,a
        ld d,0
        ld hl,units
        add hl,de
        ld a,(lap)
        cp 3
        jps c,.l3
        ld a,3
.l3:    add a,(hl)
        ld (bossunit),a
        ld b,a                  ; twelve reels
        add a,a
        add a,b
        add a,a
        add a,a
        ld (bosshp),a
        ld a,2
        ld (bossst),a
        ld a,1
        ld (newhud),a
        xor a
        ld (bosst),a
        ld (hs),a
        ret
; ---- 2: down it comes
.down:  ld a,(qn)
        or a
        ret nz
        ld a,(clock)
        rrca
        ret c
        ld hl,zoneh
        inc (hl)
        ld a,(hl)
        cp 80
        ret c
        ld a,3
        ld (bossst),a
        ret
; ---- 3: it swings, and throws things
.fight: ld hl,bosst
        inc (hl)
        ld a,(hl)
        call sine
        sra a
        sra a
        ld (hs),a
        ld a,(done)
        ld b,a
        ld a,(dead)
        or b
        ret nz
        ld a,(bossno)
        or a
        jps z,.carding
        dec a
        jps z,.mule
; the Great Loom: pins, and everything it can find
        ld a,(bosst)
        and 63
        jps nz,.l1
        ld bc,&0A3A
        call .aimed
        ld b,&F6
        call .aim2
        ld b,0
        jp .aim2
.l1:    cp 32
        jps nz,.l2
        ld e,30
        ld a,S_LINT
        call .from
        ld e,142
        ld a,S_LINT
        jp .from
.l2:    ld a,(bosst)
        cp 100
        ld b,F_NEED
        jps z,.friend
        cp 220
        ret nz
        ld b,F_SCIS
.friend: ld a,(alive)
        cp 4
        ret nc
        ld e,220
        call dice
        ld e,a
        ld d,60
        ld a,b
        push af
        call new_foe
        pop af
        ret
; the carding engine: three pins from its teeth, and buttons
.carding:
        ld a,(bosst)
        and 63
        cp 20
        jps nz,.c1
        ld bc,&0830
        call .aimed
        ld b,&F8
        call .aim2
        ld b,0
        jp .aim2
.c1:    ld a,(bosst)
        cp 200
        ret nz
        ld b,F_BUTT
        jps .friend
; the mule: lint from its four wheels, one after the other, and moths
.mule:  ld a,(bosst)
        and 15
        jps nz,.m1
        ld a,(bosst)
        rrca
        rrca
        rrca
        rrca
        and 3
        ld e,a
        ld d,0
        ld hl,wheels
        add hl,de
        ld e,(hl)
        ld a,S_LINT
        jp .from
.m1:    ld a,(bosst)
        cp 105
        ld b,F_MOTH
        jps z,.friend
        cp 230
        jps z,.friend
        ret
; A pin from the middle to where you are; .aim2: the same, B more to the side
.aimed: ld a,(hs)
        neg
        add a,40+80
        ld e,a
        ld d,88
        ld a,(sx)
        sub e
        jps c,.left
        srl a
        srl a
        jps .aim
.left:  neg
        srl a
        srl a
        neg
.aim:   ld (aimx),a
.aim2:  ld a,(aimx)
        add a,b
        ld b,a
        ld a,S_PIN
        jp new_pin
; A from pixel E of the machine, straight down and a little towards you
.from:  ld b,a
        ld a,(hs)
        neg
        add a,40
        add a,e
        ld e,a
        ld d,88
        ld a,(sx)
        cp e
        ld a,b
        ld bc,&0628
        jp nc,new_pin
        ld b,&FA
        jp new_pin
; ---- 4: it falls to pieces
.fall:  ld hl,bosst
        dec (hl)
        jps z,.up
        ld a,(hl)
        and 3
        ret nz
        ld b,3
.bits:  push bc                 ; three tiles of it are scrap
        ld e,10
        call dice
        add a,24
        ld b,a
        ld e,22
        call dice
        add a,5
        ld c,a
        call at
        ld a,(hl)
        inc hl
        or (hl)
        dec hl
        jps z,.none
        call random
        and 3
        ld a,0
        jps z,.s
        ld a,T_SCRAP
        jps c,.s
        inc a
.s:     ld (hl),a
        inc hl
        ld (hl),0
        dec hl
        call show
.none:  pop bc
        djnz .bits
        ld e,160
        call dice
        add a,40
        ld hl,hs
        sub (hl)
        ld e,a
        push de
        ld e,64
        call dice
        pop de
        add a,16
        ld d,a
        call bang
        ld a,(bosst)
        and 31
        ret nz
        ld hl,x_part
        call play_c
        ret
.up:    ld a,5
        ld (bossst),a
        ret

units:  db 5,7,9                ; hits in a reel
wheels: db 8,120,40,152

; A thread in the machine: only right under the eye does it hurt.
hit_boss:
        ld a,(bossst)
        cp 3
        jps nz,.clink
        ld a,(hs)
        add a,(iy+1)
        sub 40+66
        cp 44
        jps c,dent
.clink: ld hl,x_clink
        jp play_a
dent:   ld hl,bosshp
        ld a,(hl)
        or a
        ret z
        dec (hl)
        push af
        ld a,1
        ld (newhud),a
        call add_score
        ld a,3
        ld (ouch),a
        ld hl,x_hit
        call play_a
        pop af
        dec a
        ret nz
        ld a,4                  ; that was the last one
        ld (bossst),a
        ld (bosskill),a
        ld a,161
        ld (bosst),a
        ld a,&99                ; the first machine 5000, the next 10,000 ...
        ld hl,bossno
        ld b,(hl)
        inc b
.p5:    ld c,5
.p:     call add_score
        dec c
        jps nz,.p
        djnz .p5
        ld hl,x_part2
        call play_a
        ld hl,x_part
        call play_c
        ld hl,pin
        ld b,NPINS*PINLEN
.z:     ld (hl),0
        inc hl
        djnz .z
        push ix                 ; its friends go with it
        ld ix,foe
        ld b,NFOES
.f:     ld a,(ix+0)
        dec a
        cp F_SPOOL-1
        call c,kill
        ld de,FOELEN
        add ix,de
        djnz .f
        pop ix
        ret

; ===========================================================================
;  The night. First the speed of the wall, then what comes
; ===========================================================================
scripts: dw lv1,lv2,lv3,lv4,lv5,lv6,lv7,lv8,lv9,lv10,lv11,lv12,lv13,lv14,lv15
lv1:    db 110
        db E_RACK,0, F_BOB,2,40,60,120,250, E_WAIT
        db E_RACK,1, E_WAIT, E_END
lv2:    db 90
        db F_MOTH,5,44,255,0,120, F_MOTH,7,32,255,0,60, E_WAIT
        db F_MOTH,6,20,40,32,20, F_BOB,4,30,255,0,20, E_END
lv3:    db 140
        db F_SPOOL,32,28,255,0,1, E_END
lv4:    db 100
        db F_NEED,4,50,255,0,120, F_NEED,6,36,255,0,60, E_WAIT
        db E_RACK,2, F_NEED,5,60,255,0,20, E_END
lv5:    db 90
        db E_BOSS,0, E_END
lv6:    db 100
        db F_YARN,8,6,120,0,200, F_YARN,8,6,120,0,60, E_WAIT
        db F_YARN,12,6,120,0,120, F_BOB,6,30,255,0,20, E_END
lv7:    db 90
        db F_BUTT,3,60,40,80,200, F_BUTT,4,50,255,0,60, E_WAIT
        db F_BUTT,5,40,255,0,100, F_MOTH,5,30,255,0,20, E_END
lv8:    db 140
        db F_SPOOL,32,24,255,0,1, E_END
lv9:    db 100
        db F_SCIS,3,70,60,60,180, F_SCIS,4,60,255,0,60, E_WAIT
        db F_SCIS,4,50,40,50,60, F_BOB,6,24,255,0,20, E_END
lv10:   db 90
        db E_BOSS,1, E_END
lv11:   db 120
        db E_RACK,3, F_NEED,6,60,255,0,60, E_WAIT
        db E_RACK,4, F_NEED,8,44,255,0,20, E_END
lv12:   db 100
        db F_YARN,10,6,120,0,120, F_MOTH,6,30,255,0,120, F_YARN,10,6,120,0,60
        db E_WAIT, F_YARN,12,6,120,0,40, F_BUTT,3,40,255,0,20, E_END
lv13:   db 140
        db F_SPOOL,32,20,255,0,1, E_END
lv14:   db 130
        db E_RACK,1, F_SCIS,3,60,255,0,120, F_NEED,4,40,255,0,60, E_WAIT
        db F_YARN,10,6,120,0,90, F_BUTT,3,40,255,0,90, F_MOTH,5,24,255,0,60
        db E_WAIT, E_RACK,4, F_SCIS,4,50,255,0,20, E_END
lv15:   db 90
        db E_BOSS,2, E_END
patterns:
        dw %00111111111100,%00111111111100,0
        dw %11111111111111,%01111111111110,%00111100111100
        dw %11001100110011,%00110011001100,0
        dw %10101010101010,%01010101010101,%10101010101010
        dw %11111111111111,%11000011000011,%11111111111111

; ===========================================================================
times_of_day:
        db "10.30PM",0,"11.00PM",0,"11.30PM",0,"MIDNITE",0,"12.30AM",0
        db " 1.00AM",0," 1.30AM",0," 2.00AM",0," 2.30AM",0," 3.00AM",0
        db " 3.30AM",0," 4.00AM",0," 4.30AM",0," 5.00AM",0," 5.30AM",0
        db " 6.00AM",0
t_names:
        db "THE BOBBINS WAKE UP",0
        db "MOTHS IN THE WOOL",0
        db "CATCH THE REELS",0
        db "MIND THE NEEDLES",0
        db "THE CARDING ENGINE",0
        db "A LONG YARN",0
        db "BUTTONS EVERYWHERE",0
        db "CATCH THE REELS",0
        db "RUNNING WITH SCISSORS",0
        db "THE SPINNING MULE",0
        db "PINS AND NEEDLES",0
        db "ALL IN A TANGLE",0
        db "CATCH THE REELS",0
        db "EVERYTHING AT ONCE",0
        db "THE GREAT LOOM",0
t_title:
        db 14,2,S_BOBBIN,"50",0, 14,12,S_MOTH,"80",0, 14,22,S_NEEDLE,"100",0
        db 16,2,S_YARN,"60",0, 16,12,S_BUTTON,"120",0, 16,22,S_SCISS,"150",0
        db 18,3,0,"CURSORS OR JOYSTICK, SPACE",0
        db 19,3,0,"SHIFT LETS OFF THE STEAM  ",0
        db 23,3,0,"(C) 1985 LOOSE ENDS OLDHAM",0
        db 0
t_press: db " PRESS SPACE TO CLOCK IN ",0
t_blank: db "                         ",0
t_hi:    db "HI ",0
t_over:  db " YOU ARE RELIEVED OF DUTY ",0
t_over2: db " GAME OVER ",0
t_six:   db " SIX O'CLOCK ",0
t_six2:  db " GO HOME AND GET SOME SLEEP ",0
t_all:   db " ALL OF THEM! ",0
t_reels: db " REELS OUT OF 32",0
t_reels_end:

        include "gfx.inc"
        org (($+255)/256)*256
g_sine:
        include "sine.inc"

; ===========================================================================
;  Variables (not on the tape)
; ===========================================================================
sprlist equ &F000               ; 32 x 4, at the start of a page
V       equ &F100
oldsp     equ V+0
oldi      equ V+2
pad       equ V+3
clock     equ V+4
newframe  equ V+5
iphase    equ V+6
i_hs      equ V+7
i_vs      equ V+8
i_wall    equ V+9
i_line    equ V+10
best      equ V+11
seed      equ V+14
held      equ V+16
fresh     equ V+17
sprend    equ V+18
sprfirst  equ V+20
sprbase   equ V+21
turn      equ V+23
chan      equ V+24
voice     equ V+30
mixer     equ V+39
music     equ V+40
quiet     equ V+41
tune      equ V+42
tempo     equ V+44
macc      equ V+45
mtick     equ V+46
mstep     equ V+47
leadper   equ V+48
leadgoal  equ V+50
leadvol   equ V+52
leadage   equ V+53
bassper   equ V+54
bassvol   equ V+56
bassnew   equ V+57
drum      equ V+58
qrow      equ V+59
qn        equ V+60
lb_left   equ V+61
lb_src    equ V+62
lb_to     equ V+64
newhud    equ V+66
level     equ V+67
steamkey  equ V+68
score     equ V+69
lives     equ V+72
steam     equ V+73
nextlife  equ V+74
lap       equ V+75
weapon    equ V+76
rapid     equ V+77
killed    equ V+78
gifts     equ V+79
score_end equ V+80
field     equ V+80
wall      equ V+80
scroll    equ V+81
scrollacc equ V+82
zoneh     equ V+83
hs        equ V+84
msgt      equ V+85
msgrow    equ V+86
flash     equ V+87
ouch      equ V+88
sx        equ V+89
sy        equ V+90
leaning   equ V+91
safe      equ V+92
dead      equ V+93
done      equ V+94
reload    equ V+95
chain     equ V+96
chaint    equ V+97
script    equ V+98
evk       equ V+100
evn       equ V+101
evgap     equ V+102
evx       equ V+103
evdx      equ V+104
evwait    equ V+105
evt       equ V+106
ended     equ V+107
caught    equ V+108
alive     equ V+109
fast      equ V+110
fastacc   equ V+111
racked    equ V+112
rackn     equ V+113
waket     equ V+114
bossst    equ V+115
bossno    equ V+116
bosst     equ V+117
bosshp    equ V+118
bossunit  equ V+119
bosskill  equ V+120
aimx      equ V+121
reeltext  equ V+122
thread    equ V+146
rack      equ V+218
pin       equ V+302
foe       equ V+398
field_end equ V+654
FIELDLEN equ field_end-field
VLEN    equ field_end-V
