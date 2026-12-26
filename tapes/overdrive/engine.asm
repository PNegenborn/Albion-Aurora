; ===========================================================================
;  INVADER OVERDRIVE                                 for the Albion Aurora
;  The fast part. What marches or rains is made of TILES, drawn in between two
;  places by tiles that are ready-shifted: forty of them cost no sprites and
;  never flicker. What dives at you is a sprite. SH is the map as it should be;
;  bullets are poked over it and taken away again.
; ===========================================================================
VDATA   equ &10
VCTRL   equ &11
VREG    equ &12
VVAL    equ &13
KBD     equ &20
AYREG   equ &30
AYVAL   equ &31
MAP     equ &3800
UNPACK  equ &1000               ; in the RAM under the ROM
SYS     equ &00
SHIFTS  equ &4032
SPRTAB  equ &3F80
NFOE    equ 16
FLEN    equ 16
NBUL    equ 12
NSHOT   equ 16
NRAIN   equ 14
NROW    equ 6

        org &5000
start:  di
        ld (oldsp),sp
        ld a,i
        ld (oldi),a
        ld hl,V+4
        ld de,V+5
        ld bc,&0BF0
        ld (hl),0
        ldir
        ld hl,&1987
        ld (seed),hl
        ld hl,bits
        ld a,1
.bit:   ld (hl),a
        inc hl
        add a,a
        cp 64
        jps c,.bit
        call video_init
        ld a,&FD
        ld i,a
        ld hl,interrupt
        ld (&FDFF),hl
        im 2
        ei
        call f_main
        di
        call hush
        ld hl,&4080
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
        ld a,(&402E)
        out (VREG),a
        ld a,(oldi)
        ld i,a
        im 1
        ld sp,(oldsp)
        ei
        ret

; Two line interrupts, on lines that are black anyway: from line 15 to 79 the
; map has a scroll of its own, and that is how a boss glides.
interrupt:
        push af
        in a,(VCTRL)
        rlca
        jps c,.frame
        ld a,6
        out (VREG),a
        ld a,(phase)
        or a
        jps nz,.low
        inc a
        ld (phase),a
        ld a,(i_hs)
        out (VVAL),a
        ld a,8
        out (VREG),a
        ld a,79
        out (VVAL),a
        jps .out
.low:   xor a
        out (VVAL),a
        ld a,8
        out (VREG),a
        ld a,255
        out (VVAL),a
.out:   pop af
        ei
        reti
.frame: ld a,8
        out (VREG),a
        ld a,14
        out (VVAL),a
        xor a
        ld (phase),a
        inc a
        ld (newframe),a
        push hl
        ld hl,(clock)
        inc hl
        ld (clock),hl
        pop hl
        jps .out

; ---- video ----
setw:   ld a,l
        di
        out (VCTRL),a
        ld a,h
        or &40
        out (VCTRL),a
        ei
        ret
copy:   ld a,(hl)
        inc hl
        out (VDATA),a
        dec bc
        ld a,b
        or c
        jps nz,copy
        ret
video_init:
        in a,(VCTRL)
        ld hl,vregs
.r:     ld a,(hl)
        inc hl
        cp 255
        jps z,.pots
        out (VREG),a
        ld a,(hl)
        inc hl
        out (VVAL),a
        jps .r
.pots:  ld hl,pots
        ld c,16
.p:     ld a,c
        out (VREG),a
        ld a,(hl)
        out (VVAL),a
        inc hl
        inc c
        bit 5,c
        jps z,.p
        ld hl,g_tiles
        ld de,0
        call unpack
        call f_shifted
        ld hl,SPRTAB
        call setw
        ld a,&D0
        out (VDATA),a
        call f_wipe
        xor a
        out (VREG),a
        ld a,&65
        out (VVAL),a
        ret
vregs:  db 0,0, 1,0, 2,&38, 4,&7F, 6,0, 7,0, 8,14, 9,0, 255
f_colour:                       ; pot n = c
        ld a,(v_colour_n)
        add a,16
        di
        out (VREG),a
        ld a,(v_colour_c)
        out (VVAL),a
        ei
        ret

; The four kinds, ready-shifted: 2, 4 and 6 dots down (2 x 3 tiles) and to the
; right (3 x 2 tiles). Every other place has the other picture, so they walk.
f_shifted:
        ld hl,T_DOWN*32
        call setw
        ld ix,kindpic
        ld b,4
.k:     push bc
        ld c,0                  ; C = 0 2 4 6
.ph:    push bc
        call source
        ld b,2                  ; two columns of 24 lines
.col:   push bc
        push hl
        ld a,c
        or a
        call nz,blanks
        ld b,16
.ln:    push bc
        ld b,4
.by:    ld a,(hl)
        inc hl
        out (VDATA),a
        djnz .by
        pop bc
        djnz .ln
        ld a,8
        sub c
        call blanks
        pop hl
        ld de,64
        add hl,de
        pop bc
        djnz .col
        pop bc
        ld a,c
        add a,2
        ld c,a
        cp 8
        jps c,.ph
        inc ix
        inc ix
        pop bc
        djnz .k
        ld hl,T_SIDE*32
        call setw
        ld ix,kindpic
        ld b,4
.k2:    push bc
        ld c,0
.ph2:   push bc
        call source
        srl c                   ; bytes to the right
        ld b,2                  ; two rows
.row:   push bc
        push hl
        ld b,3
        ld a,0
        sub c
        ld e,a                  ; E = the first byte of this tile in the line
.tl:    push bc
        push hl
        ld b,8
.l2:    push bc
        push de
        ld b,4
.b2:    ld a,e
        cp 8
        ld a,0
        jps nc,.none
        push hl
        push de
        bit 2,e                 ; bytes 4-7 are in the next column
        ld d,0
        jps z,.left
        ld a,e
        add a,60
        ld e,a
.left:  add hl,de
        ld a,(hl)
        pop de
        pop hl
.none:  out (VDATA),a
        inc e
        djnz .b2
        pop de
        ld bc,4
        add hl,bc
        pop bc
        djnz .l2
        ld a,e
        add a,4
        ld e,a
        pop hl
        pop bc
        djnz .tl
        pop hl
        ld de,32
        add hl,de
        pop bc
        djnz .row
        pop bc
        ld a,c
        add a,2
        ld c,a
        cp 8
        jps c,.ph2
        inc ix
        inc ix
        pop bc
        djnz .k2
        ret
blanks: add a,a
        add a,a
        ld b,a
        xor a
.z:     out (VDATA),a
        djnz .z
        ret
source: ld l,(ix+0)             ; HL = the picture, column by column
        ld h,(ix+1)
        bit 1,c
        ret z
        ld de,128
        add hl,de
        ret
kindpic: dw p_kinds,p_kinds+256,p_kinds+512,p_kinds+768

; The sky and the city again, in SH and on the screen.
f_wipe: ld hl,g_back
        ld de,SH
        ld bc,1536
        ldir
f_showall:
        ld hl,MAP
        call setw
        ld hl,SH
        ld bc,1536
        jp copy

; The packed tiles at HL, to DE in the video memory. HL = what is behind them.
unpack: push de
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        push de                 ; the length
        xor a
        call rom_in
        ld de,UNPACK
.next:  ld a,(hl)
        inc hl
        or a
        jps z,.done
        bit 7,a
        jps nz,.back
        ld c,a
        ld b,0
        ldir
        jps .next
.back:  and 127
        add a,2
        ld c,(hl)
        inc hl
        ld b,(hl)
        inc hl
        push hl
        ld h,d
        ld l,e
        or a
        sbc hl,bc
        ld c,a
        ld b,0
        ldir
        pop hl
        jps .next
.done:  pop bc
        ex (sp),hl
        call setw
        ld hl,UNPACK
        call copy
        ld a,1
        call rom_in
        pop hl
        ret
rom_in: ld b,a
        ld a,(SHIFTS)
        and 8
        rrca
        or b
        out (SYS),a
        ret

; ---- places ----
; HL = the place in SH of the tile at E, D.
cell:   ld a,(hs)
        or a
        jps z,.pl
        ld a,d
        sub 16
        cp 64
        jps nc,.pl
        ld a,(hs)
        add a,e
        jps .x
.pl:    ld a,e
.x:     rrca
        rrca
        and &3E
        ld l,a
        ld a,d
        and &F8
        ld h,0
        rlca
        rl h
        rlca
        rl h
        rlca
        rl h
        and &C0
        or l
        ld l,a
        ld a,h
        and 7
        add a,SH/256
        ld h,a
        ret
; The tile at HL in SH: back on the screen as it should be, or BC instead.
show:   ld c,(hl)
        inc hl
        ld b,(hl)
        dec hl
poke:   ld a,l
        di
        out (VCTRL),a
        ld a,h
        sub SH/256-&78
        out (VCTRL),a
        ei
        ld a,c
        out (VDATA),a
        ld a,b
        nop
        out (VDATA),a
        ret

; ---- letters: text s at row, col. Colour is a set of letters ----
f_print:
        ld a,(v_print_row)
        ld d,a
        ld e,0
        srl d
        rr e
        srl d
        rr e
        ld a,(v_print_col)
        add a,a
        add a,e
        ld e,a
        ld hl,SH
        add hl,de
        ld de,(v_print_s)
.c:     ld a,(de)
        or a
        ret z
        inc de
        call letter
        jps .c
letter: add a,T_FONT-32
        ld (hl),a
        inc hl
        ld (hl),0
        jps nc,.lo
        inc (hl)
.lo:    dec hl
        push hl
        call show
        pop hl
        inc hl
        inc hl
        ret
; The sky back in a row, from col, n places.
f_clear:
        ld a,(v_clear_row)
        ld d,a
        ld e,0
        srl d
        rr e
        srl d
        rr e
        ld a,(v_clear_col)
        add a,a
        add a,e
        ld e,a
        ld a,(v_clear_n)
        ld b,a
.c:     push bc
        ld hl,g_back
        add hl,de
        ld c,(hl)
        inc hl
        ld b,(hl)
        ld hl,SH
        add hl,de
        ld (hl),c
        inc hl
        ld (hl),b
        dec hl
        call poke
        inc de
        inc de
        pop bc
        djnz .c
        ret
f_icon:                         ; one tile
        ld a,(v_icon_row)
        ld h,a
        ld l,0
        srl h
        rr l
        srl h
        rr l
        ld a,(v_icon_col)
        add a,a
        add a,l
        ld l,a
        ld de,SH
        add hl,de
        ld bc,(v_icon_t)
        ld (hl),c
        inc hl
        ld (hl),b
        dec hl
        jp poke
f_number:                       ; the 3 bytes BCD at a, and a 0
        ld a,(v_number_row)
        ld d,a
        ld e,0
        srl d
        rr e
        srl d
        rr e
        ld a,(v_number_col)
        add a,a
        add a,e
        ld e,a
        ld hl,SH
        add hl,de
        ld de,(v_number_a)
        inc de
        inc de
        ld b,3
.b:     ld a,(de)
        rrca
        rrca
        rrca
        rrca
        and 15
        add a,48
        call .l
        ld a,(de)
        and 15
        add a,48
        call .l
        dec de
        djnz .b
        ld a,48
.l:     push bc
        call letter
        pop bc
        ret

; ===========================================================================
;  One picture: wait for the bell, show, and work out the next
; ===========================================================================
f_frame:
        ld hl,newframe
.w:     ld a,(hl)
        or a
        jps z,.w
        ld (hl),0
        ld a,(hs)
        ld (i_hs),a
        call put_sprites
        call unshoot            ; bullets off the map
        call march
        call rain
        call redraw             ; and on again
        call sound
        ld a,(frozen)           ; a hit that stops time
        or a
        jps z,.go
        dec a
        ld (frozen),a
        jps controls
.go:    call controls
        call ship
        call bullets
        call shots
        ld hl,sprlist
        ld (sprend),hl
        call show_ship
        call foes
        call combo_down
        ret

put_sprites:
        ld hl,SPRTAB
        call setw
        ld a,(sprend)
        rrca
        rrca
        and 63
        jps z,.end
        ld b,a
        ld a,(sprfirst)
        ld c,a
        ld hl,sprlist
        or a
        jps z,.rest
.f:     call .one
        dec b
        dec c
        jps nz,.f
.rest:  ld a,b                  ; the others take turns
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
        ld e,b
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
; Picture A at E, D.
spr:    ld hl,(sprend)
        push af
        ld a,l
        cp (sprlist+124)&255
        jps nc,.full
        ld a,d
        dec a
        cp &D0
        jps z,.full
        ld (hl),a
        inc l
        ld (hl),e
        inc l
        pop af
        add a,a
        add a,a
        ld (hl),a
        inc l
        ld (hl),0
        inc l
        ld (sprend),hl
        ret
.full:  pop af
        ret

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
        ld a,(auto)
        or c
        ld c,a
        ld a,(held)
        cpl
        and c
        ld (fresh),a
        ld a,c
        ld (held),a
        ret
f_keys: ld a,(held)
        jps byte_hl
f_fresh: ld a,(fresh)
byte_hl: ld l,a
        ld h,0
        ret
f_key:                          ; is key bit b of row r down?
        ld a,(v_key_r)
        di
        out (KBD),a
        in a,(KBD)
        ei
        cpl
        ld c,a
        ld a,(v_key_b)
        and c
        jps byte_hl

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
f_rnd:  call random             ; 0 to n-1, n up to 256
        ld e,a
        ld d,0
        ld bc,(v_rnd_n)
        ld hl,0
        ld a,9
.m:     add hl,hl
        rl c
        rl b
        bit 1,b
        jps z,.n
        add hl,de
.n:     dec a
        jps nz,.m
        ld l,h
        ld h,0
        ret

; ===========================================================================
;  The ship and what it fires
; ===========================================================================
ship:   ld hl,safe
        ld a,(hl)
        or a
        jps z,.ns
        dec (hl)
.ns:    ld a,(dead)
        or a
        ret nz
        ld a,(held)
        ld c,a
        ld hl,sx
        bit 2,c
        jps z,.nl
        ld a,(hl)
        cp 6
        jps c,.nl
        sub 3
        ld (hl),a
.nl:    bit 3,c
        jps z,.nr
        ld a,(hl)
        cp 235
        jps nc,.nr
        add a,3
        ld (hl),a
.nr:    ld hl,sy
        bit 0,c
        jps z,.nu
        ld a,(hl)
        cp 104
        jps c,.nu
        dec (hl)
        dec (hl)
.nu:    bit 1,c
        jps z,.fire
        ld a,(hl)
        cp 150
        jps nc,.fire
        inc (hl)
        inc (hl)
.fire:  ld hl,charge
        ld a,(held)             ; keep it down, let go: the big shot
        and 16
        jps nz,.down
        ld a,(hl)
        ld (hl),0
        cp 36
        jps c,.cool
        ld a,(orb)
        or a
        jps nz,.cool
        inc a
        ld (orb),a
        ld a,(sx)
        ld (orbx),a
        ld a,(sy)
        sub 14
        ld (orby),a
        ld a,X_ORB
        call sfx_b
.cool:  ld hl,reload
        ld a,(hl)
        or a
        ret z
        dec (hl)
        ret
.down:  ld a,(hl)
        cp 36
        jps nc,.full
        inc (hl)
.full:  ld hl,reload
        ld a,(hl)
        or a
        jps z,.ready
        dec (hl)
        ret
.ready: ld a,(rapid)
        ld c,a
        add a,a
        neg
        add a,10
        ld (hl),a
        ld a,X_SHOT
        call sfx_b
        ld a,(sx)
        add a,7
        ld e,a
        ld a,(sy)
        sub 6
        ld d,a
        ld a,(missile)
        or a
        ld bc,&0200             ; B = 2: it looks for something
        call nz,.new
        ld a,(power)
        ld b,1
        cp 2
        jps c,.one
        jps z,.two
        ld c,-2
        call .new
        ld c,2
        call .new
        ld a,(power)
        cp 4
        jps c,.one
.two:   ld a,e
        sub 5
        ld e,a
        ld c,0
        call .new
        ld a,e
        add a,10
        ld e,a
.one:   ld c,0
.new:   push bc
        ld hl,bul
        ld b,NBUL
.f:     ld a,(hl)
        or a
        jps z,.free
        ld a,l
        add a,6
        ld l,a
        djnz .f
        pop bc
        ret
.free:  pop bc
        ld (hl),b
        inc l
        ld (hl),e
        inc l
        ld (hl),d
        inc l
        ld (hl),c
        ret

show_ship:
        ld hl,sprfirst
        ld (hl),0
        ld a,(dead)
        or a
        ret nz
        ld a,(safe)
        and 4
        ret nz
        ld a,(sx)
        ld e,a
        ld a,(sy)
        ld d,a
        ld a,(clock)
        rrca
        rrca
        and 1
        add a,S_SHIP
        call spr
        ld a,1
        ld (sprfirst),a
        ld a,(orb)
        or a
        ret z
        ld a,(orbx)
        ld e,a
        ld a,(orby)
        sub 5
        ld (orby),a
        ld d,a
        cp 12
        jps nc,.on
        xor a
        ld (orb),a
        ret
.on:    ld a,(clock)
        rrca
        and 1
        add a,S_ORB
        call spr
        ld a,2
        ld (sprfirst),a
        ld a,(orbx)             ; it breaks what marches
        add a,4
        ld e,a
        ld a,(orby)
        add a,4
        ld d,a
        call hit_grid
        ld a,(orbx)
        add a,12
        ld e,a
        call hit_grid
        ret

unshoot:                        ; what was poked over the map goes
        ld ix,bul+4
        ld de,6
        ld b,NBUL
        call .off
        ld ix,shot+8
        ld de,10
        ld b,NSHOT
.off:   ld a,(ix+1)
        or a
        jps z,.n
        ld h,a
        ld l,(ix+0)
        ld (ix+1),0
        push bc
        call show
        pop bc
.n:     add ix,de
        djnz .off
        ret
redraw: ld ix,bul
        ld b,NBUL
.b:     push bc
        ld a,(ix+0)
        or a
        jps z,.nb
        ld e,(ix+1)
        ld d,(ix+2)
        call cell
        ld (ix+4),l
        ld (ix+5),h
        ld a,e
        rrca
        and 3
        add a,T_BULLET
        ld c,a
        ld b,T_BULLET/256
        call poke
.nb:    ld de,6
        add ix,de
        pop bc
        djnz .b
        ld ix,shot
        ld b,NSHOT
.s:     push bc
        ld a,(ix+0)
        or a
        jps z,.ns
        ld e,(ix+2)
        ld d,(ix+6)
        call cell
        ld (ix+8),l
        ld (ix+9),h
        ld a,d
        and 6
        add a,a
        ld c,a
        ld a,e
        rrca
        and 3
        or c
        add a,T_SHOT
        ld c,a
        ld b,T_SHOT/256
        call poke
.ns:    ld de,10
        add ix,de
        pop bc
        djnz .s
        ret

; A bullet: [kind][x][y][dx][place]. It flies 8 lines at a time, and what it
; hits is 16 high: half of the checks each time are enough for sprites.
bullets:
        ld iy,bul
        ld b,NBUL
.l:     push bc
        ld a,(iy+0)
        or a
        call nz,.one
        ld de,6
        add iy,de
        pop bc
        djnz .l
        ret
.one:   dec a
        jps z,.str
        ld a,(aim)              ; towards the last one seen
        add a,8
        sub (iy+1)
        ld b,0
        jps z,.st
        ld b,3
        jps nc,.st
        ld b,-3
.st:    ld (iy+3),b
.str:   ld a,(iy+1)
        add a,(iy+3)
        ld (iy+1),a
        cp 253
        jps nc,.gone
        ld e,a
        ld a,(iy+2)
        sub 8
        ld (iy+2),a
        cp 8
        jps c,.gone
        ld d,a
        call hit_grid
        jps c,.gone
        call hit_boss
        jps c,.gone
        ld a,(clock)            ; one picture the rain, the next the sprites:
        rrca                    ; what falls is higher than two steps
        jps c,.foes
        call hit_rain
        ret nc
        jps .gone
.foes:  call hit_foes
        ret nc
.gone:  ld (iy+0),0
        ret

; Does something at E, D hit the ranks? Carry: yes. Keeps DE, IY.
hit_grid:
        ld a,(ranks)
        or a
        ret z
        ld a,d
        rrca
        rrca
        rrca
        and 31
        ld c,a                  ; the line of tiles
        ld hl,rowy
        ld b,0
.r:     ld a,c
        sub (hl)
        cp 2
        jps c,.row
.next:  inc l
        inc b
        ld a,b
        cp NROW
        jps c,.r
        or a
        ret
.row:   push hl
        ld a,l
        add a,NROW
        ld l,a
        ld a,(hl)               ; where that rank is
        add a,a
        ld c,a
        ld a,e
        sub c
        ld hl,grid
        push af
        ld a,b
        add a,a
        add a,a
        add a,a
        add a,l
        ld l,a
        pop af
        jps c,.no
        ld c,8
.c:     cp 24
        jps c,.col
        sub 24
        inc l
        dec c
        jps nz,.c
.no:    pop hl
        ld a,d
        rrca
        rrca
        rrca
        and 31
        ld c,a
        jps .next
.col:   cp 17
        jps nc,.no
        ld a,(hl)
        or a
        jps z,.no
        pop af
        call hurt_grid
        scf
        ret
; Invader HL of the ranks is hit, in rank B.
hurt_grid:
        push de
        ld a,l
        add a,gridhp-grid
        ld e,a
        ld d,h
        ld a,(de)
        dec a
        ld (de),a
        jps z,.dead
        pop de
        ld a,X_CLINK
        jp sfx_a
.dead:  ld c,(hl)
        ld (hl),0
        push hl
        ld hl,ranks
        dec (hl)
        ld hl,bits              ; this rank must be drawn again
        ld a,b
        add a,l
        ld l,a
        ld a,(hl)
        ld hl,dirty
        or (hl)
        ld (hl),a
        pop hl
        pop de
        jp killed

; ===========================================================================
;  The ranks. GRID is 6 x 8 kinds. A step to the side is 2 dots; the ranks do
;  it one after the other, two in every picture, from the lowest up.
; ===========================================================================
march:  ld a,(dirty)
        or a
        jps nz,.draw
        ld a,(marching)
        or a
        ret z
        ld hl,stept
        dec (hl)
        ret nz
        ld a,(stepn)
        ld (hl),a
        ld a,(marching)
        dec a
        jps nz,.flood
        ld a,(fdir)             ; to the side
        ld b,a
        ld a,(fx)
        add a,b
        cp 33
        jps c,.side
        ld a,b                  ; or down, and back
        neg
        ld (fdir),a
        ld hl,fy
        ld a,(hl)
        cp 9
        jps nc,.all
        inc (hl)
        jps .all
.side:  ld (fx),a
        jps .all
.flood: ld hl,fy                ; always down, shuffling a little
        inc (hl)
        ld a,(fdir)
        neg
        ld (fdir),a
        ld b,a
        ld a,(fx)
        add a,b
        ld (fx),a
.all:   ld a,63
        ld (dirty),a
.draw:  call .one
        ld a,(dirty)
        or a
        ret z
.one:   ld b,NROW               ; the lowest that waits
        ld a,(dirty)
        add a,a
        add a,a
.find:  dec b
        add a,a
        jps nc,.find
        ld hl,bits
        ld a,b
        add a,l
        ld l,a
        ld a,(hl)
        ld hl,dirty
        xor (hl)
        ld (hl),a
; Rank B: the sky back where it was, then all of it where it is now.
        ld a,b
        ld (rank),a
        add a,rowy&255
        ld l,a
        ld h,rowy/256
        ld c,(hl)               ; the old line
        ld a,b
        add a,a
        ld b,a
        ld a,(fy)
        add a,b
        ld (hl),a
        ld b,a                  ; the new one
        ld a,l
        add a,NROW
        ld l,a
        ld a,(fx)
        ld (hl),a
        ld a,c
        cp b
        call nz,.sky
        ld a,b
        cp 2
        ret c
        cp 20                   ; behind the roofs
        ret nc
        push bc
        call sky2               ; two lines of sky in SH
        pop bc
        call lineof
        ld a,(fx)
        ld c,a
        rrca
        and &7E
        and &FE
        add a,l
        ld l,a
        push hl
        ld a,c
        and 3
        ld e,a                  ; which of the four places
        add a,a
        add a,e
        add a,a                 ; six tiles each
        ld (sidep),a
        ld a,(rank)
        add a,a
        add a,a
        add a,a
        add a,grid&255
        ld e,a
        ld d,grid/256
        ld b,8
.i:     ld a,(de)
        inc e
        or a
        jps z,.skip
        push de
        dec a                   ; kind x 24 + place x 6
        add a,a
        add a,a
        add a,a
        ld e,a
        add a,a
        add a,e
        ld e,a
        ld a,(sidep)
        add a,e
        add a,T_SIDE&255
        ld c,a
        ld a,T_SIDE/256
        adc a,0
        ld de,60
        ld (hl),c
        inc hl
        ld (hl),a
        inc hl
        inc c
        ld (hl),c
        inc hl
        ld (hl),a
        inc hl
        inc c
        ld (hl),c
        inc hl
        ld (hl),a
        dec hl
        inc c
        add hl,de
        ld (hl),c
        inc hl
        ld (hl),a
        inc hl
        inc c
        ld (hl),c
        inc hl
        ld (hl),a
        inc hl
        inc c
        ld (hl),c
        inc hl
        ld (hl),a
        ld de,-63
        add hl,de
        pop de
        djnz .i
        jps .out
.skip:  ld a,l
        add a,6
        ld l,a
        jps nc,.nc
        inc h
.nc:    djnz .i
.out:   pop hl
        ld a,l
        and &C0
        ld l,a
        ld b,2
        jps out_lines
.sky:   push bc                 ; the two old lines
        ld b,c
        ld a,c
        cp 2
        jps c,.ns
        cp 20
        jps nc,.ns
        call sky2
        pop bc
        push bc
        ld b,c
        call lineof
        ld b,2
        call out_lines
.ns:    pop bc
        ret
lineof: ld h,b                  ; HL = line B of SH
        ld l,0
        srl h
        rr l
        srl h
        rr l
        ld a,h
        add a,SH/256
        ld h,a
        ret
sky2:   call lineof
        ex de,hl
        ld hl,g_back-SH
        add hl,de
        ld bc,128
        ldir
        ret
; B lines from HL (in SH) to the screen.
out_lines:
        push hl
        ld a,h
        sub SH/256-&38
        ld h,a
        call setw
        pop hl
        ld a,b
        ld c,VDATA
.l:     ld b,64
.o:     outi
        outi
        outi
        outi
        outi
        outi
        outi
        outi
        jps nz,.o
        dec a
        jps nz,.l
        ret

; ===========================================================================
;  Rain: [kind][column x 2][y][speed][hp][line it was drawn on][fraction]
; ===========================================================================
rain:   ld a,(raining)
        or a
        ret z
        ld ix,drop
        ld b,NRAIN
        ld c,0
.l:     push bc
        ld a,(ix+0)
        or a
        call nz,.one
        pop bc
        ld a,(ix+0)
        or a
        jps z,.n
        inc c
.n:     ld de,8
        add ix,de
        djnz .l
        ld a,c
        ld (raining),a
        ret
.one:   ld a,(ix+6)             ; speed: 1/16 of two lines
        add a,(ix+3)
        ld c,a
        and 15
        ld (ix+6),a
        ld a,c
        rrca
        rrca
        rrca
        and 30
        add a,(ix+2)
        ld (ix+2),a
        cp 144                  ; the roofs
        jps nc,.end
        ld d,a
        and &F8
        cp (ix+5)
        jps z,.same
        ld c,a
        ld a,(ix+5)
        ld (ix+5),c
        call .old
.same:  ld a,(ix+0)             ; kind x 24 + place x 6
        dec a
        add a,a
        add a,a
        add a,a
        ld e,a
        add a,a
        add a,e
        ld e,a
        ld a,d
        and 6
        ld c,a
        add a,a
        add a,c
        add a,e
        add a,T_DOWN&255
        ld c,a
        ld a,T_DOWN/256
        adc a,0
        ld b,a
        ld a,d
        call .place
        ld de,63
        ld a,3
.r:     push af
        ld (hl),c
        inc hl
        ld (hl),b
        dec hl
        call poke
        inc hl
        inc hl
        inc c                   ; the second column is three on
        inc c
        inc c
        ld (hl),c
        inc hl
        ld (hl),b
        ld a,c
        out (VDATA),a
        ld a,b
        nop
        out (VDATA),a
        dec c
        dec c
        ld de,61
        add hl,de
        pop af
        dec a
        jps nz,.r
        ret
.end:   ld e,(ix+1)             ; a bang on a roof
        sla e
        sla e
        ld d,152
        ld a,K_BANG
        call new_thing
        ld a,(ix+5)
        call .old
        ld a,(ix+5)
        add a,8
        call .old
        ld a,(ix+5)
        add a,16
        ld (ix+0),0
.old:   push de                 ; sky again on the line at A
        call .place
        call .sky
        call .sky
        pop de
        ret
.sky:   push hl
        ld de,g_back-SH
        add hl,de
        ld c,(hl)
        inc hl
        ld b,(hl)
        pop hl
        ld (hl),c
        inc hl
        ld (hl),b
        dec hl
        call poke
        inc hl
        inc hl
        ret
.place: and &F8                 ; HL = SH at height A, its own column
        ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        ld a,l
        add a,(ix+1)
        ld l,a
        ld a,h
        add a,SH/256
        ld h,a
        ret
raindead:                       ; drop IX goes: its three lines
        ld a,(ix+5)
        call rain.old
        ld a,(ix+5)
        add a,8
        call rain.old
        ld a,(ix+5)
        add a,16
        call rain.old
        ld (ix+0),0
        ret
f_drop:                         ; kind k in column c, speed s, h hits
        ld ix,drop
        ld b,NRAIN
        ld de,8
.f:     ld a,(ix+0)
        or a
        jps z,.free
        add ix,de
        djnz .f
        ret
.free:  ld a,(v_drop_k)
        ld (ix+0),a
        ld a,(v_drop_c)
        add a,a
        ld (ix+1),a
        ld (ix+2),8
        ld a,(v_drop_s)
        ld (ix+3),a
        ld a,(v_drop_h)
        ld (ix+4),a
        ld (ix+5),8
        ld (ix+6),0
        ld hl,raining
        inc (hl)
        ret
hit_rain:                       ; E, D against the rain. Keeps DE, IY
        ld a,(raining)
        or a
        ret z
        ld ix,drop
        ld b,NRAIN
.l:     ld a,(ix+0)
        or a
        jps z,.n
        ld a,(ix+1)             ; the column is x / 4
        add a,a
        add a,a
        cpl
        add a,2
        add a,e
        cp 18
        jps nc,.n
        ld a,d
        add a,9
        sub (ix+2)
        cp 26
        jps nc,.n
        dec (ix+4)
        jps nz,.clink
        ld c,(ix+0)
        push de
        push bc
        call raindead
        pop bc
        pop de
        call killed
        scf
        ret
.clink: ld a,X_CLINK
        call sfx_a
        scf
        ret
.n:     push de
        ld de,8
        add ix,de
        pop de
        djnz .l
        or a
        ret

; ===========================================================================
;  Sprites with a will: [kind][how][x lo][x][y lo][y][angle][turn][speed][time]
;  [hits][flash][place in the ranks][shoots after][how, then][waits]
;  Angle 0 is down, 64 right, 128 up. How: 0 straight on, 1 turning for a
;  while, 2 after you for a while, 3 home to its place in the ranks.
; ===========================================================================
foes:   xor a
        ld (hits),a
        ld ix,foe
        ld b,NFOE
.l:     push bc
        ld a,(ix+0)
        or a
        call nz,.one
        ld de,FLEN
        add ix,de
        pop bc
        djnz .l
        ret
.one:   ld a,(ix+15)
        or a
        jps z,.up
        dec (ix+15)
        ret
.up:    ld a,(ix+0)
        cp K_BANG
        jp z,.bang
        ld a,(ix+1)
        cp 3
        jp z,.home
        or a
        jps z,.fly
        ld c,(ix+7)
        dec a
        call nz,steer
        ld a,c
        add a,(ix+6)
        ld (ix+6),a
        dec (ix+9)
        jps nz,.fly
        ld a,(ix+14)
        ld (ix+1),a
        ld (ix+14),0
        ld (ix+9),40
.fly:   ld a,(ix+6)
        call .part
        ex de,hl
        ld l,(ix+4)
        ld h,(ix+5)
        ld a,(ix+6)
        push hl
        add a,64                ; cosine
        call .part
        pop de
        add hl,de
        ld (ix+4),l
        ld (ix+5),h
        ld a,(ix+6)
        call .part
        ld e,(ix+2)
        ld d,(ix+3)
        ld a,h
        add hl,de
        ld b,a                  ; the sign of the step
        ld a,h
        cp 241
        jps c,.xok
        ld a,(ix+0)             ; the saucer has seen enough
        cp K_SAUCER
        jps nz,.wall
        ld (ix+0),0
        ret
.wall:  ld a,(ix+6)             ; the wall: back
        neg
        ld (ix+6),a
        ld hl,0
        bit 7,b
        jps nz,.xok
        ld h,240
.xok:   ld (ix+2),l
        ld (ix+3),h
        ld a,(ix+5)             ; under the edge?
        cp 193
        jps c,.seen
        cp 224
        jps nc,.seen
        ld a,(ix+12)
        inc a
        jps nz,.again
        ld (ix+0),0
        ret
.again: ld (ix+5),232
        ld (ix+1),3
        ret
.home:  ld a,(ix+12)            ; its place now
        ld c,a
        and 7
        ld b,a
        add a,a
        add a,b
        add a,a
        add a,a
        add a,a
        ld b,a                  ; column x 24
        ld a,c
        rrca
        rrca
        rrca
        and 7
        add a,rowy&255
        ld l,a
        ld h,rowy/256
        ld d,(hl)
        ld a,l
        add a,NROW
        ld l,a
        ld a,(hl)
        add a,a
        add a,b
        ld e,a
        sla d
        sla d
        sla d
        ld a,(ix+3)
        ld bc,0
        call near4
        ld (ix+3),a
        ld e,d
        ld a,(ix+5)
        inc b                   ; only a height goes round
        call near4
        ld (ix+5),a
        ld a,c
        cp 2
        jps nz,.seen
        ld a,(ix+12)            ; there: a tile again
        ld c,a
        add a,gridhp&255
        ld l,a
        ld h,gridhp/256
        ld a,(ix+10)
        ld (hl),a
        ld a,c
        add a,grid&255
        ld l,a
        ld a,(ix+0)
        ld (hl),a
        ld a,c
        rrca
        rrca
        rrca
        and 7
        add a,bits&255
        ld l,a
        ld h,bits/256
        ld a,(hl)
        ld hl,dirty
        or (hl)
        ld (hl),a
        ld hl,ranks
        inc (hl)
        ld (ix+0),0
.seen:  ld a,(ix+0)
        cp K_SAUCER+1
        jps nc,.thing
        ld a,(ix+3)
        ld (aim),a
        ld a,(ix+13)            ; time to shoot?
        or a
        jps z,.thing
        dec (ix+13)
        jps nz,.thing
        ld a,(shoott)
        ld (ix+13),a
        call foe_shot
.thing: ld a,(ix+0)
        cp K_BOMB+1
        jps nc,.look
        ld hl,hits
        ld a,(hl)
        inc (hl)
        ld c,a
        add a,a
        add a,c
        inc a
        ld l,a
        ld a,(ix+5)
        ld (hl),a
        inc l
        ld a,(ix+3)
        ld (hl),a
        inc l
        ld a,ixl
        ld (hl),a
.look:  call .show
        ld a,(ix+0)
        or a
        ret z
        jp touch
.show:  ld a,(ix+11)            ; hit: it blinks
        or a
        jps z,.pic
        dec (ix+11)
        ret nz
.pic:   ld a,(ix+0)
        dec a
        cp 4
        jps nc,.single
        add a,a
        ld e,a
        ld a,(clock)
        rrca
        rrca
        rrca
        and 1
        add a,e
        inc a
        jps .out
.single: add a,S_SAUCER-4
.out:   ld e,(ix+3)
        ld d,(ix+5)
        jp spr
.bang:  ld a,(ix+9)
        inc (ix+9)
        cp 16
        jps nc,.off
        rrca
        rrca
        and 3
        add a,S_BANG
        jps .out
.off:   ld (ix+0),0
        ret
; HL = speed x sine of A, in 1/256 dots (a speed of 2 is a dot).
.part:  ld l,a
        ld h,g_sine/256
        ld a,(hl)
        ld e,a
        rla
        sbc a,a
        ld d,a
        ld hl,0
        ld b,(ix+8)
.m:     add hl,de
        djnz .m
        ret
near4:  sub e                   ; A closer to E by 4; C counts what is there
        jps z,.is
        jps nc,.above
        cp -4
        jps nc,.is
        add a,e
        add a,4
        ret
.above: cp 5
        jps c,.is
        add a,e
        bit 0,b
        jps z,.up
        cp 200                  ; still above the screen
        jps nc,.wrap
.up:    sub 4
        ret
.wrap:  add a,4
        ret
.is:    inc c
        ld a,e
        ret
steer:  call bearing            ; C = the turn that brings it to the ship
        sub (ix+6)
        ld c,0
        ret z
        ld b,(ix+7)
        ld c,b
        ret p
        ld a,b
        neg
        ld c,a
        ret
bearing: ld a,(sy)              ; A = the angle from sprite IX to the ship
        sub (ix+5)
        ld d,a
        jps nc,.dy
        ld d,1
        ld a,(ix+5)
        cp 224
        jps c,.dy
        ld d,160
.dy:    ld a,(sx)
        sub (ix+3)
        ld e,0
        jps nc,.dx
        neg
        inc e
.dx:    ld b,56                 ; the angle, roughly
        srl d
        cp d
        jps c,.s1
        ld b,40
        sla d
        cp d
        jps nc,.got
        ld b,26
        jps .got
.s1:    ld b,14
        srl d
        cp d
        jps nc,.got
        ld b,6
        srl d
        cp d
        jps nc,.got
        ld b,0
.got:   ld a,b
        bit 0,e
        jps z,.plus
        neg
.plus:  ret

; The orb and the ship against sprite IX.
touch:  ld a,(orb)
        or a
        jps z,.ship
        ld a,(ix+0)
        cp K_SAUCER+1
        jps nc,.ship
        ld a,(orbx)
        sub (ix+3)
        add a,14
        cp 29
        jps nc,.ship
        ld a,(orby)
        sub (ix+5)
        add a,14
        cp 29
        jps nc,.ship
        ld (ix+10),1
        jp hurt_foe
.ship:  ld a,(dead)
        or a
        ret nz
        ld a,(sx)
        sub (ix+3)
        add a,10
        cp 21
        ret nc
        ld a,(sy)
        sub (ix+5)
        add a,10
        cp 21
        ret nc
        ld a,(ix+0)
        cp K_GIFT
        jps nc,.gift
        ld a,(safe)
        or a
        ret nz
        ld (ix+10),1
        call hurt_foe
        jp f_hurt
.gift:  sub K_GIFT-1
        ld (got),a
        ld (ix+0),0
        ld a,X_GIFT
        jp sfx_a

hit_foes:                       ; E, D against the sprites. Keeps DE, IY
        ld hl,hits              ; a list of those in the picture: y, x, which
        ld a,(hl)
        or a                    ; nobody: and no carry, or every bullet is a hit
        ret z
        ld b,a
        inc l
.l:     ld a,d
        add a,9
        sub (hl)
        inc l
        cp 26
        jps nc,.n
        ld a,e
        inc a
        sub (hl)
        cp 18
        jps c,.hit
.n:     inc l
        inc l
        djnz .l
        or a
        ret
.hit:   push hl
        inc l
        ld c,(hl)
        pop hl
        ld ix,foe
        ld ixl,c
        ld a,(ix+0)             ; another bullet may have been first
        dec a
        cp K_BOMB
        jps nc,.n
        push de
        call hurt_foe
        pop de
        scf
        ret
hurt_foe:
        dec (ix+10)
        jps z,.dead
        ld (ix+11),2
        ld a,X_CLINK
        jp sfx_a
.dead:  ld e,(ix+3)
        ld d,(ix+5)
        ld c,(ix+0)
        ld (ix+0),K_BANG
        ld (ix+9),0
        ld (ix+15),0
        jps killed.score

; One of kind C is gone at E, D: a bang, points, the chain.
killed: push de
        push bc
        ld a,e
        sub 7
        jps nc,.x
        xor a
.x:     ld e,a
        ld a,d
        sub 4
        ld d,a
        ld a,K_BANG
        call new_thing
        pop bc
        pop de
.score: push de
        push hl
        ld a,c
        cp K_BOMB
        jps z,.quiet
        ld hl,kills
        inc (hl)
        ld (lastx),de
        ld hl,combo
        inc (hl)
        jps nz,.nc
        dec (hl)
.nc:    ld a,(hl)
        ld hl,combot
        ld (hl),60
        ld b,0                  ; six in a chain: one more time the points
.m:     inc b
        sub 6
        jps c,.mult
        bit 3,b
        jps z,.m
.mult:  ld a,b
        ld (mult),a
        ld hl,worth-1
        ld a,c
        add a,l
        ld l,a
        jps nc,.nh
        inc h
.nh:    ld e,(hl)
        ld d,0
.p:     call points
        djnz .p
.quiet: ld a,X_BOOM
        call sfx_a
        pop hl
        pop de
        ret
worth:  db &05,&10,&15,&25,&99,0
points: ld hl,score             ; + DE, tens, in BCD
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
        ld a,1
        ld (newhud),a
        ret
f_points: ld de,(v_points_n)
        jps points
combo_down:
        ld hl,combot
        ld a,(hl)
        or a
        ret z
        dec (hl)
        ret nz
        xor a
        ld (combo),a
        inc a
        ld (mult),a
        ld (newhud),a
        ret

; A thing of kind A at E, D. IX = where, carry: there is room.
new_thing:
        ld c,a
        push ix
        ld ix,foe
        ld b,NFOE
.f:     ld a,(ix+0)
        or a
        jps z,.free
        push de
        ld de,FLEN
        add ix,de
        pop de
        djnz .f
        pop ix
        ret
.free:  ld (ix+0),c
        ld (ix+1),0
        ld (ix+3),e
        ld (ix+5),d
        ld (ix+6),0
        ld (ix+8),2
        ld (ix+9),0
        ld (ix+10),1
        ld (ix+11),0
        ld (ix+12),255
        ld (ix+13),0
        ld (ix+15),0
        ld a,c
        cp K_BOMB
        jps nz,.slow
        ld (ix+8),4
.slow:  pop ix
        ret
; foe(kind, x, y, how, angle, turn, speed, time, then, hp, slot, shoots, waits)
f_foe:  ld ix,foe
        ld b,NFOE
        ld de,FLEN
.f:     ld a,(ix+0)
        or a
        jps z,.free
        add ix,de
        djnz .f
        ld hl,0
        ret
.free:  ld a,(v_foe_x)
        ld (ix+3),a
        ld a,(v_foe_y)
        ld (ix+5),a
        ld a,(v_foe_how)
        ld (ix+1),a
        ld a,(v_foe_angle)
        ld (ix+6),a
        ld a,(v_foe_turn)
        ld (ix+7),a
        ld a,(v_foe_speed)
        ld (ix+8),a
        ld a,(v_foe_time)
        ld (ix+9),a
        ld a,(v_foe_then)
        ld (ix+14),a
        ld a,(v_foe_hp)
        ld (ix+10),a
        ld a,(v_foe_slot)
        ld (ix+12),a
        ld a,(v_foe_shoots)
        ld (ix+13),a
        ld a,(v_foe_waits)
        ld (ix+15),a
        ld (ix+11),0
        ld a,(v_foe_kind)
        ld (ix+0),a
        ld hl,1
        ret
; How many invaders are in the air?
f_flying:
        ld ix,foe
        ld de,FLEN
        ld b,NFOE
        ld hl,0
.l:     ld a,(ix+0)
        dec a
        cp K_SAUCER
        jps nc,.n
        inc hl
.n:     add ix,de
        djnz .l
        ret
; One of the ranks, at random from place s on, dives. 0: nobody there.
f_dive: ld a,(v_dive_s)
        ld b,48
.f:     cp 48
        jps c,.in
        xor a
.in:    ld c,a
        add a,grid&255
        ld l,a
        ld h,grid/256
        ld a,(hl)
        or a
        jps nz,.got
        ld a,c
        inc a
        djnz .f
.no:    ld hl,0
        ret
.got:   push hl
        push bc
        ld ix,foe               ; is there room?
        ld b,NFOE-3
        ld de,FLEN
.r:     ld a,(ix+0)
        or a
        jps z,.room
        add ix,de
        djnz .r
        pop bc
        pop hl
        jps .no
.room:  pop bc
        pop hl
        ld a,(hl)
        ld (ix+0),a
        ld (hl),0
        ld a,l
        add a,gridhp-grid
        ld l,a
        ld a,(hl)
        ld (ix+10),a
        ld (ix+12),c
        ld a,c
        and 7
        ld b,a
        add a,a
        add a,b
        add a,a
        add a,a
        add a,a
        ld e,a
        ld a,c
        rrca
        rrca
        rrca
        and 7
        ld b,a
        add a,rowy&255
        ld l,a
        ld h,rowy/256
        ld a,(hl)
        add a,a
        add a,a
        add a,a
        ld (ix+5),a
        ld a,l
        add a,NROW
        ld l,a
        ld a,(hl)
        add a,a
        add a,e
        ld (ix+3),a
        ld a,b
        add a,bits&255
        ld l,a
        ld h,bits/256
        ld a,(hl)
        ld hl,dirty
        or (hl)
        ld (hl),a
        ld hl,ranks
        dec (hl)
        ld (ix+1),2             ; up and over, and after you
        ld a,(v_dive_t)
        ld (ix+7),a
        ld a,(v_dive_v)
        ld (ix+8),a
        ld (ix+9),70
        ld (ix+14),0
        ld (ix+11),0
        ld (ix+13),24
        ld (ix+15),0
        ld (ix+6),112
        bit 7,(ix+3)
        jps z,.side
        ld (ix+6),144
.side:  ld a,X_DIVE
        call sfx_b
        ld hl,1
        ret

; ===========================================================================
;  What they fire: [on][x lo][x][dx][dx][y][-][dy][dy lo..] see below
;  0 on, 1 x lo, 2 x, 3-4 dx, 5 y lo, 6 y, 7 speed down x 32, 8-9 place
; ===========================================================================
; From x, y at angle a (0 = down), speed v (2 is a dot).
f_shot: ld hl,v_shot_x
        ld e,(hl)
        ld a,(v_shot_y)
        ld d,a
        ld a,(v_shot_v)
        ld b,a
        ld a,(v_shot_a)
        ld c,a
new_shot:                       ; E, D, angle C, speed B
        push iy
        ld iy,shot
        push bc
        ld b,NSHOT
.f:     ld a,(iy+0)
        or a
        jps z,.free
        push de
        ld de,10
        add iy,de
        pop de
        djnz .f
        pop bc
        pop iy
        ret
.free:  pop bc
        ld (iy+2),e
        ld (iy+6),d
        ld (iy+1),0
        ld (iy+5),0
        ld a,c
        call .part
        ld (iy+3),l
        ld (iy+4),h
        ld a,c
        add a,64
        call .part
        srl h                   ; downwards, 1/32 dots; up is not allowed
        rr l
        srl h
        rr l
        srl h
        rr l
        ld (iy+7),l
        ld (iy+0),1
        pop iy
        ret
.part:  push bc
        ld l,a
        ld h,g_sine/256
        ld a,(hl)
        ld e,a
        rla
        sbc a,a
        ld d,a
        ld hl,0
.m:     add hl,de
        djnz .m
        pop bc
        ret
foe_shot:                       ; the way each kind does it
        ld a,(dead)
        or a
        ret nz
        ld a,(ix+5)
        cp 140
        ret nc
        ld a,(ix+3)
        add a,7
        ld e,a
        ld a,(ix+5)
        add a,14
        ld d,a
        ld a,(shotv)
        ld b,a
        ld a,(ix+0)
        cp 2
        jps z,.bomb
        cp 4
        jps z,.fan
        push de                 ; aimed
        push bc
        call bearing
        pop bc
        pop de
        ld c,a
        add a,40                ; not from the side
        cp 81
        ret nc
        jp new_shot
.fan:   ld c,-20
.fa:    push de
        push bc
        call new_shot
        pop bc
        pop de
        ld a,c
        add a,20
        ld c,a
        cp 21
        jps c,.fa
        ret
.bomb:  ld a,K_BOMB
        ld a,e
        sub 7
        ld e,a
        ld a,K_BOMB
        jp new_thing

shots:  ld ix,shot
        ld b,NSHOT
.l:     push bc
        ld a,(ix+0)
        or a
        call nz,.one
        ld de,10
        add ix,de
        pop bc
        djnz .l
        ret
.one:   ld l,(ix+1)
        ld h,(ix+2)
        ld e,(ix+3)
        ld d,(ix+4)
        add hl,de
        ld (ix+1),l
        ld (ix+2),h
        ld a,h
        cp 253
        jps nc,.gone
        ld a,(ix+7)             ; down: 1/32 dots
        ld h,0
        ld l,a
        add hl,hl
        add hl,hl
        add hl,hl
        ld e,(ix+5)
        ld d,(ix+6)
        add hl,de
        ld (ix+5),l
        ld (ix+6),h
        ld a,h
        cp 184
        jps nc,.gone
        ld a,(dead)
        or a
        ret nz
        ld a,(sy)
        sub h
        add a,14                ; the ship is smaller than it looks
        cp 13
        jps nc,.graze
        ld a,(sx)
        sub (ix+2)
        add a,12
        cp 10
        jps nc,.graze
        ld (ix+0),0
        jp f_hurt
.graze: ld a,(sy)
        sub h
        add a,18
        cp 21
        ret nc
        ld a,(sx)
        sub (ix+2)
        add a,18
        cp 22
        ret nc
        bit 1,(ix+0)            ; close: once
        ret nz
        ld (ix+0),3
        ld de,&0005
        call points
        ld hl,grazes
        inc (hl)
        ld a,X_GRAZE
        jp sfx_a
.gone:  ld (ix+0),0
        ret

; You are hit.
f_hurt: ld a,(safe)
        ld b,a
        ld a,(dead)
        or b
        ret nz
        ld a,(shield)
        or a
        jps z,.ouch
        xor a
        ld (shield),a
        ld a,60
        ld (safe),a
        ld a,1
        ld (newhud),a
        ld a,X_CLINK
        jp sfx_b
.ouch:  ld a,1
        ld (dead),a
        ld a,X_DIE
        jp sfx_a

; Everything that can be hit, is. (The bomb.)
f_blast:
        ld ix,foe
        ld b,NFOE
.f:     push bc
        ld a,(ix+0)
        dec a
        cp K_BOMB
        jps nc,.n
        ld (ix+10),1
        ld (ix+15),0
        call hurt_foe
.n:     ld de,FLEN
        add ix,de
        pop bc
        djnz .f
        ld ix,drop
        ld b,NRAIN
.r:     push bc
        ld a,(ix+0)
        or a
        jps z,.nr
        ld c,a
        push bc
        call raindead
        pop bc
        call killed.score
.nr:    ld de,8
        add ix,de
        pop bc
        djnz .r
        ld hl,grid
        ld b,48
.g:     ld a,(hl)
        or a
        jps z,.ng
        push bc
        ld c,a
        ld (hl),0
        call killed.score
        pop bc
.ng:    inc l
        djnz .g
        xor a
        ld (ranks),a
        ld a,63
        ld (dirty),a
f_noshots:
        ld hl,shot
        ld de,10
        ld b,NSHOT
.s:     ld (hl),0
        add hl,de
        djnz .s
        ret
f_nofoes:
        ld hl,foe
        ld de,FLEN
        ld b,NFOE
.s:     ld (hl),0
        add hl,de
        djnz .s
        ret

; ===========================================================================
;  A boss: 12 x 7 tiles on lines 2 to 8, moved by the scroll of its strip
; ===========================================================================
f_picture:                      ; a big picture in place of the ranks and rain
        ld hl,(v_picture_n)
        add hl,hl
        ld de,bosses
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld de,T_BOSS*32
        call unpack
        ld e,(hl)               ; where, how wide, how high
        inc hl
        ld d,(hl)
        inc hl
        ld c,(hl)
        inc hl
        ld a,(hl)
        inc hl
        ld b,0
.r:     push bc
        push de
        ldir
        ex de,hl
        pop hl
        ld bc,64
        add hl,bc
        ex de,hl
        pop bc
        dec a
        jps nz,.r
        jp f_showall
hit_boss:
        ld a,(bosson)
        or a
        ret z
        ld a,d
        sub 24
        cp 50
        jps nc,.no
        ld a,(hs)
        add a,e
        sub 84
        cp 88
        jps nc,.no
        ld a,(bosshit)
        inc a
        ld (bosshit),a
        ld a,X_THUD
        call sfx_a
        scf
        ret
.no:    or a
        ret

f_crash:                        ; do the ranks touch the ship?
        ld a,(dead)
        ld b,a
        ld a,(safe)
        or b
        ret nz
        ld a,(sx)
        add a,7
        ld e,a
        ld a,(sy)
        add a,5
        ld d,a
        call hit_grid
        ret nc
        jp f_hurt
; small things for the rules
r_const: ex (sp),hl
        ldir
        ex (sp),hl
        jp (hl)
r_less: ld a,h
        xor d
        jp m,.sign
        or a
        sbc hl,de
        ret
.sign:  ld a,h
        rla
        ret
r_mul:  ld b,h
        ld c,l
        ld hl,0
        ld a,16
.l:     add hl,hl
        ex de,hl
        add hl,hl
        ex de,hl
        jps nc,.n
        add hl,bc
.n:     dec a
        jps nz,.l
        ret
r_mod:  call r_div
        ex de,hl
        ret
r_div:  ld b,h
        ld c,l
        ld hl,0
        ld a,16
.l:     sla c
        rl b
        adc hl,hl
        sbc hl,de
        jps c,.b
        inc c
        jps .n
.b:     add hl,de
.n:     dec a
        jps nz,.l
        ex de,hl
        ld h,b
        ld l,c
        ret
r_shl:  ld b,e
.l:     add hl,hl
        djnz .l
        ret
r_shr:  ld b,e
.l:     srl h
        rr l
        djnz .l
        ret
        include "sound.asm"

; ===========================================================================
SH      equ &E800
sprlist equ &F000
V       equ &F080
oldsp    equ V+0
oldi     equ V+2
clock    equ V+4
newframe equ V+6
phase    equ V+7
i_hs     equ V+8
seed     equ V+10
sprend   equ V+12
sprfirst equ V+14
sprbase  equ V+15
turn     equ V+17
rank     equ V+18
sidep    equ V+19
reload   equ V+20
held     equ V+36
fresh    equ V+37
lastx    equ V+22               ; word: x, y
bits     equ V+24               ; 6: made by the rules
rowy     equ V+30               ; 6 lines, then 6 places
bul      equ &F100              ; 12 x 6
grid     equ &F150              ; 48, and the hits behind it
gridhp   equ &F180
foe      equ &F200              ; 16 x 16
shot     equ &F300              ; 16 x 10
hits     equ &FD00              ; how many, and 3 bytes for each
drop     equ &F3A0              ; 14 x 8 = to &F410
SV       equ &F420              ; the sound
score    equ v_score
sx       equ v_sx
sy       equ v_sy
safe     equ v_safe
dead     equ v_dead
power    equ v_power
rapid    equ v_rapid
missile  equ v_missile
shield   equ v_shield
auto     equ v_auto
charge   equ v_charge
orb      equ v_orb
orbx     equ v_orbx
orby     equ v_orby
aim      equ v_aim
ranks    equ v_ranks
dirty    equ v_dirty
marching equ v_marching
stept    equ v_stept
stepn    equ v_stepn
fdir     equ v_fdir
fx       equ v_fx
fy       equ v_fy
raining  equ v_raining
shoott   equ v_shoott
shotv    equ v_shotv
got      equ v_got
kills    equ v_kills
combo    equ v_combo
combot   equ v_combot
mult     equ v_mult
newhud   equ v_newhud
grazes   equ v_grazes
frozen   equ v_frozen
hs       equ v_hs
bosson   equ v_bosson
bosshit  equ v_bosshit
        include "rules.inc"
        include "gfx.inc"
codeend:
