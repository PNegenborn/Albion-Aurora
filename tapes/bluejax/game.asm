; ===========================================================================
;  BLUE JAX
;  (C) 1985 Albion Micro Ltd
;
;  All machine code; BASIC only loads it (loader.bas).
;
;  Jax flies up and to the right over a strip of Lancashire. The land is a
;  tile map that IRIS scrolls both ways at once: for every pixel to the right
;  half a pixel up. So only one new column and now and then one new row of
;  tiles are ever written.
;
;  Places in the air: p = ahead of Jax, Q = across (60 is the middle of the
;  runway), z = height. On the screen:
;     x = 2(p + Q) - 24     y = 44 + Q - p - z
;  Jax is always at p = 0; it is the world that comes nearer.
; ===========================================================================

VDATA   equ &10
VCTRL   equ &11
VREG    equ &12
VVAL    equ &13
KBD     equ &20
AYREG   equ &30
AYVAL   equ &31
BARMAP  equ &3000               ; in video RAM: the score bar, 2 rows
MAP     equ &3800               ; the land, 32 x 32
SPRTAB  equ &3100               ; sprite table
R_SCROLL equ 6
R_LINE  equ 8
ZTOP    equ 44                  ; how high Jax can go
QMIN    equ 34
QMAX    equ 94
HULL    equ 4                   ; hits a plane can take
PAINT   equ 31                  ; bombs on board
TANK    equ 127

O_BOMB  equ 1                   ; what can be in the air
O_SHOT  equ 2
O_HEAD  equ 3
O_TAIL  equ 4
O_BALL  equ 5
O_GOOSE equ 6
O_TOM   equ 7
O_FX    equ 8

        org &6C00

start:  di
        ld (oldsp),sp
        ld a,i
        ld (oldi),a
        call no_sound
        ld hl,V+8               ; all variables 0
        ld de,V+9
        ld bc,&3F0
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
        ld a,1
        ld (tune),a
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
;  Interrupt: at the end of the score bar, and once a frame
; ===========================================================================
interrupt:
        push af
        push hl
        in a,(VCTRL)
        rlca
        jr c,.frame
        push bc
        ld a,R_SCROLL           ; one line early. Line 15 is empty: the scroll
        out (VREG),a            ; to the side can go now,
        ld a,(hs)
        out (VVAL),a
        ld a,(vs)
        ld b,a
        ld a,R_LINE             ; and the rest when that line is over
        out (VREG),a
        ld a,15
        out (VVAL),a
        ld a,2
        out (VREG),a
.wait:  in a,(VCTRL)
        and &40
        jr z,.wait
        ld a,&38                ; the land
        out (VVAL),a
        ld a,7
        out (VREG),a
        ld a,b
        out (VVAL),a
        ld a,R_LINE
        out (VREG),a
        ld a,14
        out (VVAL),a
        pop bc
        jr .out
.frame: ld a,(bar)
        or a
        jr z,.nobar             ; a page: one map, no bar
        ld a,2
        out (VREG),a
        ld a,&30
        out (VVAL),a
        ld a,R_SCROLL
        out (VREG),a
        xor a
        out (VVAL),a
        ld a,7
        out (VREG),a
        xor a
        out (VVAL),a
.nobar: ld hl,(clock)
        inc hl
        ld (clock),hl
        ld a,1
        ld (newframe),a
.out:   pop hl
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
setw:   ld a,l                  ; write from HL on
        di
        out (VCTRL),a
        ld a,h
        or &40
        out (VCTRL),a
        ei
        ret
copy:   ld a,(hl)               ; BC bytes from HL to where setw points
        inc hl
        out (VDATA),a
        dec bc
        ld a,b
        or c
        jr nz,copy
        ret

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
.tiles: ld a,15                 ; which IRIS is this?
        out (VREG),a
        in a,(VVAL)
        ld (rev),a
        ld hl,T_LETTER*32
        call setw0
        ld hl,g_misc
        ld bc,N_MISC*32
        call copy
        ld hl,g_spr
        ld de,g_sprtile
        ld b,N_PICS             ; the sprites go around the score bar
.s:     push bc
        ld a,(de)
        ld c,a
        inc de
        ld a,(de)
        ld b,a
        inc de
        push hl
        ld h,b
        ld l,c
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        call setw0
        pop hl
        ld bc,128
        call copy
        pop bc
        djnz .s
        ld hl,SPRTAB
        call setw0
        ld a,&D0
        out (VDATA),a
        xor a
        ld c,&6D                ; tiles, picture, blank left, both interrupts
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
vregs:  db 1,0, 2,&38, 4,&62, 6,0, 7,0, 8,14, 9,0
        db 16,1, 17,&3F, 18,&18, 19,4, 20,6, 21,&1B, 22,&30, 23,&20
        db 24,3, 25,&17, 26,&3C, 27,&24, 28,&2A, 29,&15, 30,&39, 31,0
        db 255

; The light over route A (0-4): grass, dark, water, ripples, sky.
light:  ld e,a
        add a,a
        add a,a
        add a,e
        ld e,a
        ld d,0
        ld hl,lights
        add hl,de
        ld de,lightregs
        ld b,5
.l:     ld a,(de)
        inc de
        ld c,a
        ld a,(hl)
        inc hl
        call setreg
        djnz .l
        ret
lightregs: db 18,19,20,21,16
lights: db &18,&04,&06,&1B,&01  ; a fine morning
        db &1C,&08,&07,&1F,&02  ; noon
        db &28,&14,&06,&1A,&10  ; a dry afternoon
        db &24,&10,&11,&26,&11  ; the evening
        db &08,&04,&01,&06,&00  ; and Blackpool by night

; Load the tiles of the land, or those of the title page, at tile 0.
land_tiles:
        ld hl,0
        call setw
        ld hl,g_land
        ld bc,N_LAND*32
        jp copy
title_tiles:
        ld hl,0
        call setw
        ld hl,g_title
        ld bc,N_TITLE*32
        jp copy

; A page without a bar: an empty map that stands still.
page:   xor a
        ld (bar),a
        ld (hs),a
        ld (vs),a
        call no_sprites
        call frame
        ld c,2
        ld a,&38
        call setreg
        ld hl,MAP
        ld (themap),hl
        call setw
        ld bc,32*32*2
.l:     xor a
        out (VDATA),a
        dec bc
        ld a,b
        or c
        jr nz,.l
        jr noscroll
noscroll:
        xor a
        ld c,6
        call setreg
        ld c,7
        jp setreg

; HL = the place in the map of row B, column C.
place:  push de
        ld l,b
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl               ; x 64
        ld a,c
        add a,a
        ld e,a
        ld d,0
        add hl,de
        ld de,(themap)
        add hl,de
        pop de
        ret

; Print the text at DE, up to a 0, in row B, column C.
print:  call place
        call setw
.c:     ld a,(de)
        inc de
        or a
        ret z
        call putc
        jr .c
putc:   cp ' '
        jr z,space
        push hl
        push bc
        ld hl,g_letters
        ld b,T_LETTER & 255
        ld c,a
.f:     ld a,(hl)
        inc hl
        cp c
        jr z,.got
        inc b
        or a
        jr nz,.f
.got:   ld a,b
        pop bc
        pop hl
putt:   out (VDATA),a           ; tile 256 + A
        ld a,1
        nop
        out (VDATA),a
        ret
space:  xor a
        out (VDATA),a
        nop
        nop
        out (VDATA),a
        ret
; The two figures of BCD byte A.
bcd:    push af
        rrca
        rrca
        rrca
        rrca
        call .d
        pop af
.d:     and 15
        add a,T_LETTER & 255
        jr putt
; The score at HL: 3 bytes BCD in tens, and a 0. Row B, column C.
number: push hl
        call place
        call setw
        pop hl
        inc hl
        inc hl
        ld a,(hl)
        and 15
        call bcd.d
        dec hl
        ld a,(hl)
        call bcd
        dec hl
        ld a,(hl)
        call bcd
        xor a
        jr bcd.d

; ===========================================================================
;  Once a frame
; ===========================================================================
frame:  ld hl,newframe
.w:     ld a,(hl)
        or a
        jr z,.w
        ld (hl),0
        ld a,(bar)
        or a
        jr z,.still
        ld hl,(pos)             ; where the land is now
        ld a,l
        ld c,a
        ld a,(rev)              ; the first IRIS cannot scroll by 7
        cp 1
        ld a,c
        jr nz,.ok
        and 7
        cp 7
        ld a,c
        jr nz,.ok
        dec a
.ok:    ld (hs),a
        srl h
        rr l
        xor a
        sub l
        ld (vs),a
.still: call put_sprites
        ld a,(bar)
        or a
        call nz,newland
        jp sound

put_sprites:
        ld hl,SPRTAB
        call setw
        ld hl,(sprend)
        ld de,sprites
        or a
        sbc hl,de
        ld b,l
        ex de,hl
        jr z,.end
.b:     ld a,(hl)
        inc hl
        out (VDATA),a
        djnz .b
.end:   ld a,&D0
        out (VDATA),a
        ret
no_sprites:
        ld hl,sprites
        ld (sprend),hl
        ret

; Picture B with its top left at x = HL, y = A. Off the screen: nothing.
spr:    cp 16
        ret c
        cp 192
        ret nc
        dec a
        ld c,a
        ld a,h
        or a
        ld d,0
        jr z,.x
        inc a
        ret nz
        ld a,l
        cp &F1
        ret c
        add a,32
        ld l,a
        ld d,&80                ; 32 pixels to the left
.x:     ld a,(sprend)           ; 31 is the most
        cp (sprites+31*4) & 255
        ret nc
        ld a,l
        ld hl,(sprend)
        ld (hl),c
        inc hl
        ld (hl),a
        inc hl
        push hl
        ld l,b
        ld h,0
        add hl,hl
        ld bc,g_sprtile
        add hl,bc
        ld c,(hl)
        inc hl
        ld a,(hl)
        or d
        pop hl
        ld (hl),c
        inc hl
        ld (hl),a
        inc hl
        ld (sprend),hl
        ret

; Picture B at p = D, Q = E, z = C (the middle of it).
air:    ld a,d                  ; HL = p
        ld l,a
        rlca
        sbc a,a
        ld h,a
        push hl
        ld a,l                  ; x = 2(p + Q) - 32
        add a,e
        ld l,a
        ld a,h
        adc a,0
        ld h,a
        add hl,hl
        push de
        ld de,-32
        add hl,de
        pop de
        ex (sp),hl              ; HL = p, and x on the stack
        push bc
        ld a,e                  ; y = 36 + Q - p - z
        add a,36
        ld e,a
        ld d,0
        ex de,hl
        or a
        sbc hl,de
        ld b,0
        or a
        sbc hl,bc
        pop bc
        ld a,h
        or a
        ld a,l
        pop hl
        ret nz
        jp spr

; ===========================================================================
;  The land
; ===========================================================================
; A = the number of the chunk at place HL of the route. Past the end the
; runway goes on for ever.
chunk_no:
        ld a,h
        or a
        jr nz,.last
        ld a,(listlen)
        dec a
        cp l
        jr nc,.ok
.last:  ld a,(listlen)
        dec a
        ld l,a
.ok:    ld h,0
        push de
        ld de,(list)
        add hl,de
        pop de
        ld a,(hl)
        ret
; HL = the two addresses of chunk A.
chunk_ptr:
        ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        push de
        ld de,chunks
        add hl,de
        pop de
        ret

; A = the tile in column HL of the land, row C. Keeps the rest.
tile_at:
        ld a,c
        cp 40
        jr nc,.grass
        push hl
        push de
        push bc
        ld a,l
        and 15
        ld b,a
        ld de,(lastcol)         ; the same chunk as before?
        ld a,l
        and &F0
        ld l,a
        or a
        sbc hl,de
        jr z,.same
        add hl,de
        ld (lastcol),hl
        ld a,4
.sh:    srl h
        rr l
        dec a
        jr nz,.sh
        call chunk_no
        call chunk_ptr
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        ld (lastmap),hl
.same:  ld a,b                  ; + column x 40 + row
        add a,a
        add a,a
        add a,b
        add a,a                 ; x 10
        ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        ld b,0
        add hl,bc
        ld de,(lastmap)
        add hl,de
        ld a,(hl)
        pop bc
        pop de
        pop hl
        ret
.grass: ld a,GRASS
        ret

; Write tile A at column E, row D of the map (both count on, modulo 32).
put_tile:
        push af
        ld a,d
        and 31
        rrca
        rrca
        ld h,a
        and &C0
        ld l,a
        ld a,h
        and 7
        or MAP/256
        ld h,a
        ld a,e
        and 31
        add a,a
        or l
        ld l,a
        di
        out (VCTRL),a
        ld a,h
        or &40
        out (VCTRL),a
        ei
        pop af
        out (VDATA),a
        xor a
        nop
        nop
        out (VDATA),a
        ret

; Has the land moved on to a new row or column? Then draw it. COL = the
; column at the left of the screen, ROW = the first row under the bar.
where:  ld hl,(pos)
        srl h
        rr l
        srl h
        rr l
        srl h
        rr l
        ld (nowcol),hl
        ld hl,(pos)
        srl h
        rr l
        ex de,hl
        ld hl,16
        or a
        sbc hl,de
        sra h
        rr l
        sra h
        rr l
        sra h
        rr l
        ld a,l
        ld (nowrow),a
        ret
newland:
        call where
        ld a,(nowcol)
        ld hl,oldcol
        cp (hl)
        jr z,.row
        ld (hl),a
        ld hl,(nowcol)
        ld de,32
        add hl,de
        call draw_col
        ld a,l
        and 15
        call z,load_things
.row:   ld a,(nowrow)
        ld hl,oldrow
        cp (hl)
        ret z
        ld (hl),a
        dec a                   ; the row above it, 32 tiles
        ld d,a
        ld hl,(nowcol)
        inc hl
        ld b,32
.c:     push hl                 ; the row of the land there
        srl h
        rr l
        ld a,l
        pop hl
        add a,d
        ld c,a
        call tile_at
        ld e,l
        push hl
        call put_tile
        pop hl
        inc hl
        djnz .c
        ret

; A whole column of the land: HL = which. Keeps HL.
draw_col:
        push hl
        ld a,(nowrow)
        dec a
        ld d,a
        ld e,l
        ld b,h
        ld c,l
        srl b
        rr c
        ld a,c
        add a,d
        ld c,a
        ld b,26
.r:     call tile_at
        push hl
        call put_tile
        pop hl
        inc c
        inc d
        djnz .r
        pop hl
        ret

; ===========================================================================
;  What stands on the land
; ===========================================================================
; A thing: 10 bytes, [kind, 0 = none][u][u][Q][height][tiles][tiles]
; [column of its chunk][column][has fired]. u - pos - 104 is twice p.
; Load the things of the chunk that starts at column HL.
load_things:
        ld (tcol),hl
        ld d,h
        ld e,l
        srl h
        rr l
        srl h
        rr l
        srl h
        rr l
        srl h
        rr l
        call chunk_no
        call chunk_ptr
        inc hl
        inc hl
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        ld a,(hl)
        inc hl
        or a
        ret z
        ld b,a
.t:     push bc
        ld ix,things            ; a free place
        ld de,10
        ld b,NTHING
.f:     ld a,(ix+0)
        or a
        jr z,.free
        add ix,de
        djnz .f
        pop bc
        ret
.free:  ld a,(hl)
        inc hl
        ld (ix+0),a
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        push hl
        ld hl,(tcol)
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,de
        ld (ix+1),l
        ld (ix+2),h
        pop hl
        ld a,(hl)
        inc hl
        ld (ix+3),a
        ld a,(hl)
        inc hl
        ld (ix+4),a
        ld a,(hl)
        inc hl
        ld (ix+5),a
        ld a,(hl)
        inc hl
        ld (ix+6),a
        ld a,(tcol)
        ld (ix+7),a
        ld a,(tcol+1)
        ld (ix+8),a
        ld (ix+9),0
        pop bc
        djnz .t
        ret

; A = p of thing IX, carry set if it is too far away.
thing_p:
        ld l,(ix+1)
        ld h,(ix+2)
        ld de,(pos)
        or a
        sbc hl,de
        ld de,104
        or a
        sbc hl,de
        sra h
        rr l
        ld a,h
        or a
        jr z,.ahead
        inc a
        scf
        ret nz
        ld a,l
        cp &80                  ; -128 to -1
        ret
.ahead: ld a,l
        cp &80
        ccf
        ret

; All things: do they fall behind, do they hit Jax, do they throw?
do_things:
        ld ix,things
        ld b,NTHING
.t:     push bc
        ld a,(ix+0)
        or a
        call nz,.one
        ld de,10
        add ix,de
        pop bc
        djnz .t
        ret
.one:   call thing_p
        ret c
        cp &C4                  ; behind us
        jr nc,.near
        cp &80
        jr c,.near
        ld (ix+0),0
        ret
.near:  ld c,a
        ld a,(ix+0)
        cp 2
        jr nz,.solid
        ld a,(ix+9)             ; a tomato gun
        or a
        ret nz
        ld a,(mode)
        or a
        ret nz
        ld a,(jz)               ; so that it is up here when we are there
        srl a
        add a,7
        cp c
        ret c
        ld a,c
        cp &80
        ret nc
        ld (ix+9),1
        call new_ob
        ret nz
        ld (iy+0),O_TOM
        ld (iy+2),c
        ld a,(ix+3)
        ld (iy+3),a
        ld (iy+4),12
        ld (iy+5),0
        ld a,(jq)
        ld (iy+6),a             ; that is where it goes
        ld hl,x_throw
        jp play_b
.solid: ld a,(mode)
        or a
        ret nz
        ld a,c                  ; p from -2 to 2?
        add a,2
        cp 5
        ret nc
        ld a,(ix+3)
        ld hl,jq
        sub (hl)
        jr nc,.q
        neg
.q:     ld e,7
        bit 1,(ix+0)            ; a chimney is thin
        jr z,.w
        ld e,5
.w:     cp e
        ret nc
        ld a,(jz)
        cp (ix+4)
        ret nc
        call hurt
        ret

; ===========================================================================
;  What is in the air
; ===========================================================================
; 8 bytes: [kind][p, 1/256][p][Q][z][time][a][b]
new_ob: ld iy,obs               ; IY = a free place (Z), or NZ
        ld b,NOB
.f:     ld a,(iy+0)
        or a
        jr z,.got
        ld de,8
        add iy,de
        djnz .f
        inc a
        ret nz
        inc a
        ret
.got:   ld (iy+1),0
        ld (iy+5),0
        ld (iy+7),0
        xor a
        ret

; IX: p moves on by DE; it is gone when it is far away.
move_p: ld l,(ix+1)
        ld h,(ix+2)
        add hl,de
        ld (ix+1),l
        ld (ix+2),h
        ld a,h
        cp 112
        ret c
        cp &BC
        ret nc
        ld (ix+0),0
        ret

; Turn object IX into a splash (HL = P_SPLASH) or a puff.
to_fx:  ld (ix+0),O_FX
        ld (ix+5),0
        ld (ix+6),a
        ret

do_obs: ld ix,obs
        ld b,NOB
.o:     push bc
        ld a,(ix+0)
        or a
        call nz,.one
        ld de,8
        add ix,de
        pop bc
        djnz .o
        ret
.one:   inc (ix+5)
        dec a
        add a,a
        ld l,a
        ld h,0
        ld de,obtab
        add hl,de
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        jp (hl)
obtab:  dw o_bomb,o_shot,o_head,o_tail,o_ball,o_goose,o_tom,o_fx

o_bomb: ld a,(ix+5)             ; faster and faster
        srl a
        srl a
        srl a
        inc a
        ld c,a
        ld a,(ix+4)
        sub c
        jr nc,.z
        xor a
.z:     ld (ix+4),a
        push ix                 ; is there anything under it?
        pop iy
        ld ix,things
        ld b,NTHING
.t:     ld a,(ix+0)
        or a
        jr z,.n
        cp 3
        jr z,.n
        push bc
        call thing_p
        pop bc
        jr c,.n
        add a,7
        cp 16
        jr nc,.n
        ld a,(ix+3)
        sub (iy+3)
        add a,8
        cp 17
        jr nc,.n
        ld a,(ix+4)
        cp (iy+4)
        jr c,.n
        call painted
        push iy
        pop ix
        ld a,P_SPLASH
        jp to_fx
.n:     ld de,10
        add ix,de
        djnz .t
        push iy
        pop ix
        ld a,(ix+4)
        or a
        ret nz
        call splat
        ld hl,x_splat
        call play_b
        ld a,P_SPLASH
        jp to_fx

o_shot: ld de,&0300
        call move_p
        ld a,(ix+0)
        or a
        ret z
        push ix
        pop iy
        push ix
        ld ix,obs
        ld b,NOB
.t:     ld a,(ix+0)
        cp O_HEAD
        jr c,.n
        cp O_TOM
        jr nc,.n
        ld a,(ix+2)
        sub (iy+2)
        add a,5
        cp 11
        jr nc,.n
        ld a,(ix+3)
        sub (iy+3)
        add a,6
        cp 13
        jr nc,.n
        ld a,(ix+4)
        sub (iy+4)
        add a,8
        cp 17
        jr c,.hit
.n:     ld de,8
        add ix,de
        djnz .t
        pop ix
        ret
.hit:   ld a,(ix+0)             ; points: 200, 200, 150, 50
        ld de,&0020
        cp O_BALL
        jr c,.p
        ld de,&0015
        jr z,.p
        ld de,&0005
.p:     call add_score
        ld a,P_PUFF
        call to_fx
        pop ix
        ld (ix+0),0
        ld hl,x_pop
        jp play_a

o_head: ld de,-&0180
        call home
        jp touch
o_tail: ld de,&0070
        call home
        jp touch
home:   call move_p             ; slowly to where Jax is
        ld a,(ix+5)
        and 7
        ret nz
        ld a,(jq)
        cp (ix+3)
        jr z,.z
        jr c,.l
        inc (ix+3)
        inc (ix+3)
.l:     dec (ix+3)
.z:     ld a,(ix+5)
        and 15
        ret nz
        ld a,(jz)
        cp (ix+4)
        ret z
        jr c,.d
        inc (ix+4)
        ret
.d:     dec (ix+4)
        ret
o_ball: call drift
        jr touch
o_goose: ld de,-&0110
        call move_p
        ld a,(ix+5)
        and 3
        jr nz,touch
        bit 4,(ix+5)
        jr z,.d
        inc (ix+4)
        jr touch
.d:     dec (ix+4)
        jr touch
o_tom:  call drift
        ld a,(ix+5)
        rrca
        jr c,.q
        ld a,(ix+6)
        cp (ix+3)
        jr z,.q
        jr c,.l
        inc (ix+3)
        jr .q
.l:     dec (ix+3)
.q:     inc (ix+4)
        ld a,(ix+4)
        cp 56
        jr c,touch
        ld (ix+0),0
        ret
o_fx:   call drift
        ld a,(ix+5)
        cp 15
        ret c
        ld (ix+0),0
        ret
drift:  ld de,(gdp)             ; as fast as the land
        jp move_p

; Does it touch Jax?
touch:  ld a,(ix+0)
        or a
        ret z
        ld a,(mode)
        or a
        ret nz
        ld a,(ix+2)
        add a,4
        cp 9
        ret nc
        ld a,(jq)
        sub (ix+3)
        add a,6
        cp 13
        ret nc
        ld a,(jz)
        sub (ix+4)
        add a,6
        cp 13
        ret nc
        ld a,(safe)
        or a
        ret nz
        ld a,P_PUFF
        call to_fx
        jp hurt

; Something for Jax to worry about, by the clock.
spawn:  ld a,(mode)
        or a
        ret nz
        call on_land            ; not over a runway
        ret z
        ld hl,spawnT
        dec (hl)
        ret nz
        ld a,(every)
        ld (hl),a
        call new_ob
        ret nz
        ld a,(route)            ; what, depends on the route
        add a,a
        add a,a
        add a,a
        ld c,a
        call random
        and 7
        add a,c
        ld c,a
        ld b,0
        ld hl,who
        add hl,bc
        ld a,(hl)
        ld (iy+0),a
        ld (iy+2),95
        cp O_TAIL
        jr nz,.a
        ld (iy+2),-60
.a:     call random
        and 63
        add a,30
        ld (iy+3),a
        call random
        and 15
        add a,18
        ld (iy+4),a
        ld a,(iy+0)
        cp O_BALL
        ret z
        ld a,(jz)
        cp 10
        jr nc,.z
        ld a,10
.z:     ld (iy+4),a
        ld a,(iy+0)
        cp O_GOOSE
        ret nz
        ld hl,x_honk
        jp play_b
who:    db 6,6,5,6,5,5,3,6, 6,5,3,5,3,6,5,3, 3,5,3,4,6,5,3,4
        db 3,4,3,5,3,4,6,5, 3,4,3,4,5,3,4,3

; Every object on the screen.
show_obs:
        ld ix,obs
        ld de,8
        ld a,(clock)            ; by turns from the front and from the back,
        rrca                    ; because IRIS shows four on a line
        jr c,.go
        ld ix,obs+(NOB-1)*8
        ld de,-8
.go:    ld b,NOB
.o:     push bc
        push de
        ld a,(ix+0)
        or a
        call nz,.one
        pop de
        add ix,de
        pop bc
        djnz .o
        ret
.one:   ld l,a
        ld h,0
        ld de,obpics-1
        add hl,de
        ld b,(hl)
        cp O_FX
        jr nz,.nofx
        ld a,(ix+5)             ; three pictures
        ld b,(ix+6)
        cp 5
        jr c,.put
        inc b
        cp 10
        jr c,.put
        inc b
        jr .put
.nofx:  cp O_GOOSE
        jr nz,.nog
        bit 3,(ix+5)
        jr z,.put
        inc b
.nog:   cp O_BALL
        jr nz,.put
        push bc                 ; the basket
        inc b
        ld a,(ix+4)
        sub 16
        jr c,.nob
        ld c,a
        ld d,(ix+2)
        ld e,(ix+3)
        call air
.nob:   pop bc
.put:   ld d,(ix+2)
        ld e,(ix+3)
        ld c,(ix+4)
        jp air
obpics: db P_BOMB,P_SHOT,P_RIVAL,P_RIVAL+1,P_BALLOON,P_GOOSE,P_TOMATO,P_SPLASH

; Thing IX has been hit by a bomb: paint it.
painted:
        ld a,(ix+0)
        cp 1
        jr nz,.gun
        ld a,(done)
        add a,1
        daa
        ld (done),a
        ld de,&0025
        jr .s
.gun:   ld de,&0010
.s:     ld (ix+0),0
        call add_score
        ld l,(ix+5)
        ld h,(ix+6)
        ld b,(hl)
        inc hl
.c:     push bc
        ld a,(ix+7)             ; [column][row][tile]
        add a,(hl)
        ld e,a
        inc hl
        ld a,(ix+8)
        rrca                    ; the column / 2
        ld a,e
        rra
        neg
        add a,(hl)
        ld d,a
        inc hl
        ld a,(hl)
        inc hl
        push hl
        call put_tile
        pop hl
        pop bc
        djnz .c
        call show_done
        ld hl,x_paint
        jp play_b

; Blue on the grass under bomb IX.
splat:  ld a,(ix+3)             ; x of the screen = 2Q - 24
        add a,a
        sub 28
        ld e,a
        ld d,0
        ld hl,(pos)
        add hl,de
        push hl
        srl h                   ; row = (152 + 2(Q - 60) - x / 2) / 8
        rr l
        ex de,hl
        ld a,(ix+3)
        add a,a
        ld l,a
        ld h,0
        ld bc,32
        add hl,bc
        or a
        sbc hl,de
        sra h
        rr l
        sra h
        rr l
        sra h
        rr l
        ld d,l
        pop hl
        srl h
        rr l
        srl h
        rr l
        srl h
        rr l
        ld b,2
        ld a,SPLAT
.t:     push af
        push hl
        srl h
        rr l
        ld a,l
        add a,d
        ld c,a
        pop hl
        call tile_at
        cp GRASS
        jr nz,.n
        pop af
        push af
        ld e,l
        push hl
        call put_tile
        pop hl
.n:     inc hl
        pop af
        inc a
        djnz .t
        ret

; ===========================================================================
;  Jax
; ===========================================================================
; Z if there is a runway under us; A = the place in the route.
on_land:
        ld hl,(pos)
        ld de,96
        add hl,de
        add hl,hl
        ld l,h
        ld h,0
        rl h
        ld a,h
        or a
        ld a,l
        push af
        call chunk_no
        cp L_LAND1
        jr z,.yes
        cp L_LAND2
        jr z,.yes
        pop bc
        ld a,b
        ret
.yes:   pop bc
        ld a,b
        cp a
        ret

; A hit.
hurt:   ld a,(safe)
        or a
        ret nz
        ld a,50
        ld (safe),a
        ld hl,hits
        inc (hl)
        ld a,(hl)
        cp HULL
        jr nc,down
        call show_gauges
        ld hl,x_hurt
        jp play_a
down:   ld a,3
        ld (mode),a
        xor a
        ld (timer),a
        call show_gauges
        ld hl,x_fall
        jp play_a

jax:    ld hl,safe
        ld a,(hl)
        or a
        jr z,.s
        dec (hl)
.s:     ld a,(mode)
        or a
        jr z,fly
        dec a
        jp z,rolling
        dec a
        jp z,takeoff
        jp falling

fly:    ld hl,(topspeed)
        call to_speed
        ld a,(held)
        ld c,a
        ld de,&00B0
        xor a
        ld (bank),a
        bit 3,c
        jr z,.nl
        ld a,1
        ld (bank),a
        ld hl,(jq-1)
        or a
        sbc hl,de
        ld a,h
        cp QMIN
        jr c,.nl
        ld (jq-1),hl
.nl:    bit 4,c
        jr z,.nr
        ld a,2
        ld (bank),a
        ld hl,(jq-1)
        add hl,de
        ld a,h
        cp QMAX
        jr nc,.nr
        ld (jq-1),hl
.nr:    ld a,(fuel)             ; no petrol: down we go
        or a
        jr nz,.petrol
        res 1,c
        ld a,(clock)
        and 1
        jr nz,.petrol
        set 2,c
.petrol:
        bit 1,c
        jr z,.nu
        ld hl,(jz-1)
        add hl,de
        ld a,h
        cp ZTOP
        jr nc,.nu
        ld (jz-1),hl
.nu:    bit 2,c
        jr z,.nd
        ld hl,(jz-1)
        or a
        sbc hl,de
        jr c,.land
        ld a,h
        cp 6
        jr nc,.ok
        push hl
        call on_land            ; under 6: only over the runway
        pop hl
        jr nz,.low
        ld a,(jq)
        sub 60-9
        cp 19
        jr nc,.low
        ld a,h
        or a
        jr nz,.ok
.land:  ld hl,0                 ; down!
        ld (jz-1),hl
        ld a,1
        ld (mode),a
        ld a,S_LAND
        call tune_on
        ld hl,x_screech
        call play_a
        jr .nd
.low:   ld a,(fuel)
        or a
        jp z,down
        jr .nd
.ok:    ld (jz-1),hl
.nd:    ld a,(jz)               ; climb away when the runway ends
        cp 6
        jr nc,.guns
        ld a,(mode)
        or a
        ret nz
        call on_land
        jr z,.guns
        ld hl,(jz-1)
        ld de,&0100
        add hl,de
        ld (jz-1),hl

; ---- the gun and the bombs ----
.guns:  ld hl,gunT
        ld a,(hl)
        or a
        jr z,.g
        dec (hl)
        jr .bomb
.g:     ld a,(held)
        rrca
        jr nc,.bomb
        ld (hl),9
        call new_ob
        jr nz,.bomb
        ld (iy+0),O_SHOT
        ld (iy+2),6
        ld hl,(jq)
        ld (iy+3),l
        ld a,(jz)
        ld (iy+4),a
        ld hl,x_shot
        call play_b
.bomb:  ld a,(fired)
        and &20
        ret z
        ld a,(paint)
        or a
        ld hl,x_warn
        jp z,play_b
        call new_ob
        ret nz
        ld (iy+0),O_BOMB
        ld (iy+2),0
        ld a,(jq)
        ld (iy+3),a
        ld a,(jz)
        ld (iy+4),a
        ld hl,paint
        dec (hl)
        call show_gauges
        ld hl,x_drop
        jp play_b

; Change the speed a little towards HL.
to_speed:
        ld de,(speed)
        or a
        sbc hl,de
        ret z
        ld bc,3
        jr nc,.up
        ld bc,-4
.up:    ex de,hl
        add hl,bc
        ld (speed),hl
        ex de,hl                ; past it? then exactly it
        ld a,h
        ret

; ---- on the ground ----
rolling:
        xor a
        ld (bank),a
        ld hl,(speed)
        ld a,h
        or l
        jr z,.still
        ld de,-6
        add hl,de
        jr c,.v
        ld hl,0
.v:     ld (speed),hl
        ret
.still: call on_last            ; the end of the route?
        jr c,.no
        ld a,(started)
        or a
        jr z,.no
        ld a,1
        ld (arrived),a
        ret
.no:    ld a,(clock)            ; petrol, paint, and a few patches
        and 3
        jr nz,.go
        ld c,0
        ld hl,fuel
        ld a,(hl)
        cp TANK-2
        jr nc,.f
        add a,3
        ld (hl),a
        inc c
.f:     ld hl,paint
        ld a,(hl)
        cp PAINT
        jr nc,.p
        inc (hl)
        inc c
.p:     ld a,(clock)
        and 31
        jr nz,.h
        ld hl,hits
        ld a,(hl)
        or a
        jr z,.h
        dec (hl)
        inc c
.h:     ld a,c
        or a
        jr z,.go
        call show_gauges
        ld hl,x_fill
        call play_a
.go:    ld a,(clock)
        and 31
        ld de,t_ready
        call z,message
        ld a,(clock)
        and 31
        cp 20
        ld de,t_blank
        call z,message
        ld a,(fired)            ; up, or fire: off we go
        and 3
        ret z
        ld a,2
        ld (mode),a
        ld a,1
        ld (started),a
        ld a,S_FLY
        call tune_on
        jp show_done

takeoff:
        ld hl,(topspeed)
        call to_speed
        ld hl,(speed)
        ld de,&00D0
        or a
        sbc hl,de
        ret c
        ld hl,(jz-1)
        ld de,&0060
        add hl,de
        ld (jz-1),hl
        ld a,h
        cp 14
        ret c
        xor a
        ld (mode),a
        ret

; ---- out of the sky ----
falling:
        ld hl,timer
        inc (hl)
        ld a,(clock)            ; it spins
        rrca
        rrca
        and 3
        cp 3
        jr c,.b
        xor a
.b:     ld (bank),a
        ld a,(jz)
        or a
        jr z,.ground
        dec a
        ld (jz),a
        ret nz
        ld (timer),a
        ld hl,x_crash
        jp play_a
.ground:
        ld hl,0
        ld (speed),hl
        ld a,(timer)
        cp 80
        ret c
        ld hl,lives
        dec (hl)
        call show_lives
        ld a,(lives)
        or a
        ret z
        xor a                   ; another plane, from out of the clouds
        ld (mode),a
        ld (hits),a
        ld a,120
        ld (safe),a
        ld a,30
        ld (jz),a
        ld a,(fuel)
        cp 70
        jr nc,.f
        ld a,70
        ld (fuel),a
.f:     jp show_gauges

; Carry if we are not over the last runway yet.
on_last:
        call on_land
        ld b,a
        ld a,(listlen)
        sub 4
        ld c,a
        ld a,b
        cp c
        ret

; Jax and the shadow. The middle: x = 2Q - 24, y = 44 + Q - z.
show_jax:
        ld a,(mode)
        cp 3
        jr nz,.on
        ld a,(jz)               ; on the ground there is only smoke
        or a
        jr nz,.on
        ld a,(timer)
        rrca
        rrca
        and 1
        add a,P_PUFF
        ld b,a
        ld a,(jq)
        ld e,a
        ld d,0
        ld c,4
        jp air
.on:    ld a,(safe)             ; not to be hit: it flickers
        and 4
        ret nz
        ld a,(bank)
        add a,a
        add a,a
        ld b,a
        ld a,(jq)
        ld c,a
        ld a,(jz)
        neg
        add a,c
        add a,44-17
        ld d,a
        ld a,c
        add a,a
        sub 40
        ld e,a
        call .part
        ld a,e
        add a,16
        ld e,a
        call .part
        ld a,e
        sub 16
        ld e,a
        ld a,d
        add a,16
        ld d,a
        call .part
        ld a,e
        add a,16
        ld e,a
.part:  push de
        push bc
        ld l,e
        ld h,0
        ld a,d
        call spr
        pop bc
        pop de
        inc b
        ret
show_shadow:
        ld a,(jz)
        ld b,P_SHADOW
        cp 22
        jr c,.p
        inc b
.p:     ld a,(jq)
        ld e,a
        ld d,0
        ld c,d
        jp air

; ===========================================================================
;  The score bar
; ===========================================================================
bar_map: ld hl,BARMAP
        ld (themap),hl
        ret
draw_bar:
        call bar_map
        ld hl,BARMAP
        call setw
        ld b,128
.z:     xor a
        out (VDATA),a
        djnz .z
        ld de,t_bar
        ld bc,&0001
        call print
        ld de,t_bar2
        ld bc,&0101
        call print
        ld bc,&0013
        ld hl,best
        call number
        call show_score
        call show_lives
        call show_gauges
show_done:
        call bar_map
        ld de,t_signs
        ld bc,&0112
        call print
        ld a,(done)
        call bcd
        ld a,'/'
        call putc
        ld a,(need)
        jp bcd
message:                        ; 11 characters, where the signs are counted
        push de
        call bar_map
        pop de
        ld bc,&0112
        jp print
show_score:
        call bar_map
        ld hl,score
        ld bc,&0007
        jp number
show_lives:
        call bar_map
        ld bc,&001C
        call place
        call setw
        ld a,(lives)
        ld c,a
        ld b,4
.l:     ld a,c
        or a
        jr z,.no
        dec c
        ld a,T_HEART & 255
        call putt
        jr .n
.no:    call space
.n:     djnz .l
        ret
show_gauges:
        push bc
        push de
        call bar_map
        ld bc,&0102
        call place
        call setw
        ld a,(fuel)             ; 0-127: four tiles of four steps
        srl a
        srl a
        srl a
        ld c,T_BAR & 255
        call .bar
        ld bc,&0108
        call place
        call setw
        ld a,(paint)
        srl a
        ld c,(T_BAR+5) & 255
        call .bar
        ld bc,&010E
        call place
        call setw
        ld a,(hits)
        add a,a
        add a,a
        ld c,a
        ld a,16
        sub c
        jr nc,.h
        xor a
.h:     cp 16
        jr c,.h2
        dec a
.h2:    ld c,T_BAR & 255
        call .bar2
        pop de
        pop bc
        ret
.bar:   ld b,4
        jr .t
.bar2:  srl a
        ld b,2
.t:     cp 4
        jr nc,.full
        or a
        jr z,.o                 ; (a last little bit is still something)
.o:     add a,c
        call putt
        xor a
        jr .n
.full:  push af
        ld a,c
        add a,4
        call putt
        pop af
        sub 4
.n:     djnz .t
        ret

; DE tens of points, in BCD. A new plane at 5000.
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
        jp nz,show_score
        ld a,(score+1)
        cp 5
        jp c,show_score
        ld a,1
        ld (extra),a
        ld hl,lives
        inc (hl)
        call show_lives
        jp show_score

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
.route: call card
        ret c
.again: call new_route
.loop:  call frame
        call controls
        call escape
        jp z,.stop
        call pause
        call step_land
        call do_things
        call jax
        call do_obs
        call spawn
        call petrol
        call show
        ld a,(arrived)
        or a
        jr nz,.there
        ld a,(lives)
        or a
        jr nz,.loop
        ld a,S_OVER
        call song
        ld de,t_over
        jr .end
.stop:  call no_sound
        call hiscore
        ret
.there: ld a,(done)
        ld hl,need
        cp (hl)
        jr nc,.won
        ld hl,lives             ; not enough: the same again
        dec (hl)
        ld de,t_over
        jr z,.over
        call no_sound
        call page
        ld de,t_poor
        ld bc,&0803
        call print
        ld de,t_poor2
        ld bc,&0A05
        call print
        ld b,200
        call wait
        jr .route
.over:  ld a,S_OVER
        call song
.end:   push de
        call hiscore
        call page
        pop de
        ld bc,&0A0B
        call print
        ld bc,&0D08
        ld de,t_score
        call print
        ld bc,&0D0E
        ld hl,score
        call number
        ld b,250
        call wait
        jp no_sound
.won:   call medal
        ld hl,route
        inc (hl)
        ld a,(hl)
        cp N_ROUTE
        jp c,.route
        ld (hl),0               ; round again, and busier
        ld hl,round
        inc (hl)
        jp .route

wait:   push bc                 ; B frames, or until fire
        call frame
        call controls
        pop bc
        ld a,(fired)
        rrca
        ret c
        djnz wait
        ret

hiscore:
        ld hl,(score+1)
        ld de,(best+1)
        or a
        sbc hl,de
        ret c
        jr nz,.new
        ld a,(score)
        ld hl,best
        cp (hl)
        ret c
.new:   ld hl,score
        ld de,best
        ld bc,3
        ldir
        ret

; The page before a route. Carry: ESC.
card:   call page
        call no_sound
        call find_route
        ld a,(route)
        call light
        ld de,t_route
        ld bc,&060C
        call print
        ld a,(route)
        add a,'1'
        call putc
        ld hl,(routeptr)
        ex de,hl
        ld bc,&080C
        call print
        ld de,t_paint
        ld bc,&0B07
        call print
        ld a,(need)
        call bcd
        ld a,' '
        call putc
        ld de,t_of
        call print.c
        ld a,(signs)
        call bcd
        ld de,t_signs2
        call print.c
        ld de,t_press
        ld bc,&1007
        call print
        ld a,S_WON
        call song
.up:    call frame              ; let go of the key first
        call controls
        ld a,(held)
        rrca
        jr c,.up
.l:     call frame
        call controls
        call escape
        scf
        ret z
        ld a,(fired)
        rrca
        jr nc,.l
        call no_sound
        or a
        ret
find_route:
        ld a,(route)
        add a,a
        ld l,a
        ld h,0
        ld de,routes
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ld (routeptr),de
        ld hl,10
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        ld a,(round)            ; every round is a little faster
        cp 4
        jr c,.r
        ld a,4
.r:     add a,a
        add a,a
        add a,a
        add a,e
        ld e,a
        jr nc,.nc
        inc d
.nc:    ld (topspeed),de
        ld a,(hl)
        inc hl
        ld (every),a
        ld a,(hl)
        inc hl
        ld (signs),a
        ld a,(hl)
        inc hl
        ld (need),a
        ld (list),hl
        ld b,0
.c:     ld a,(hl)
        inc hl
        inc b
        inc a
        jr nz,.c
        ld a,b
        dec a
        ld (listlen),a
        ret

new_route:
        ld hl,things            ; nothing in the air or on the land
        ld b,NTHING*10
        call zero
        ld hl,obs
        ld b,NOB*8
        call zero
        ld hl,jaxvars
        ld b,jaxvars_end-jaxvars
        call zero
        ld a,60
        ld (jq),a
        ld a,1
        ld (mode),a
        ld a,TANK
        ld (fuel),a
        ld a,PAINT
        ld (paint),a
        ld a,150
        ld (spawnT),a
        ld hl,&FFFF
        ld (lastcol),hl
        call no_sprites
        call frame
        call land_tiles
        call where
        ld a,(nowcol)
        ld (oldcol),a
        ld a,(nowrow)
        ld (oldrow),a
        ld hl,1
.c:     call draw_col
        inc hl
        ld a,l
        cp 33
        jr c,.c
        ld hl,16
        call load_things
        ld hl,32
        call load_things
        call draw_bar
        call show
        ld a,1
        ld (bar),a
        ret
zero:   ld (hl),0
        inc hl
        djnz zero
        ret

; The land comes nearer by the speed.
step_land:
        ld hl,(speed)
        ld a,(posf)
        add a,l
        ld (posf),a
        ld a,h
        adc a,0
        ld e,a
        ld d,0
        ld hl,(pos)
        add hl,de
        ld (pos),hl
        ld hl,(speed)           ; half of it, the other way
        srl h
        rr l
        ex de,hl
        ld hl,0
        or a
        sbc hl,de
        ld (gdp),hl
        ret

petrol: ld a,(mode)
        or a
        ret nz
        ld hl,petrolT
        inc (hl)
        ld a,(hl)
        cp 20
        ret c
        ld (hl),0
        ld hl,fuel
        ld a,(hl)
        or a
        ret z
        dec (hl)
        ld a,(hl)
        and 7
        call z,show_gauges
        ld a,(fuel)
        cp 24
        ret nc
        and 3
        ret nz
        ld hl,x_warn
        jp play_a

show:   call no_sprites
        call show_jax
        call show_obs
        jp show_shadow

; P stops the game until P is pressed again. M: the tune, or the engine.
pause:  ld a,5
        out (KBD),a
        in a,(KBD)
        rlca
        ld hl,mkey
        jr c,.nom
        ld a,(hl)
        or a
        jr nz,.p1
        inc (hl)
        ld a,(tune)
        xor 1
        ld (tune),a
        ld a,S_FLY
        jr nz,.on
        call no_sound
        jr .p1
.on:    call song
        jr .p1
.nom:   ld (hl),0
.p1:    call .p
        ret nz
.up:    call .hush
        call .p
        jr z,.up
.down:  call .hush
        call .p
        jr nz,.down
.up2:   call .hush
        call .p
        jr z,.up2
        ret
.hush:  ld hl,newframe
        ld (hl),0
.w:     ld a,(hl)
        or a
        jr z,.w
        ld e,8                  ; quiet, and the tune waits
.v:     ld a,e
        out (AYREG),a
        xor a
        out (AYVAL),a
        inc e
        ld a,e
        cp 11
        jr c,.v
        ret
.p:     ld a,3
        out (KBD),a
        in a,(KBD)
        bit 1,a
        ret

; Tune A, if there is to be one.
tune_on: ld c,a
        ld a,(tune)
        or a
        ret z
        ld a,c
        jp song

; ===========================================================================
;  The order of merit
; ===========================================================================
medal:  call page
        ld a,S_WON
        call song
        ld de,t_order
        ld bc,&0405
        call print
        ld de,t_order2
        ld bc,&0606
        call print
        ld a,(done)             ; every sign: the first class
        ld hl,signs
        cp (hl)
        ld de,t_first
        ld bc,&0250
        jr nc,.c
        ld de,t_second
        ld bc,&0100
.c:     push bc
        ld bc,&0F0B
        call print
        pop de
        ld hl,score             ; (without the bar)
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
        ld bc,&1208
        ld de,t_score
        call print
        ld bc,&120E
        ld hl,score
        call number
        ld hl,120               ; the medal itself
        ld a,72
        ld b,P_MEDAL
        call spr
        ld hl,120
        ld a,88
        ld b,P_MEDAL+1
        call spr
        ld b,60                 ; (not at once: the key may still be down)
.l:     push bc
        call frame
        pop bc
        djnz .l
        ld b,250
        call wait
        call no_sprites
        jp no_sound

; ===========================================================================
;  The title page. Carry set: ESC, back to BASIC.
; ===========================================================================
title:  call page
        xor a
        call light
        call title_tiles
        ld de,g_titlemap
        ld bc,&0202
.r:     push bc
        call place
        call setw
        ld b,TITLE_W
.t:     ld a,(de)
        inc de
        out (VDATA),a
        xor a
        nop
        nop
        out (VDATA),a
        djnz .t
        pop bc
        inc b
        ld a,b
        cp 2+TITLE_H
        jr c,.r
        ld hl,titletext
.text:  ld b,(hl)               ; [row][column][text]0 ... 255
        inc hl
        ld a,b
        inc a
        jr z,.best
        ld c,(hl)
        inc hl
        ex de,hl
        call print
        ex de,hl
        jr .text
.best:  ld bc,&1611
        ld hl,best
        call number
        ld a,S_TITLE
        call song
.up:    call frame
        call escape
        jr z,.up
.loop:  call frame
        call random
        call controls
        call no_sprites
        call .fly
        ld a,(clock)
        and 63
        ld de,t_press
        jr z,.put
        cp 44
        ld de,t_nopress
        jr nz,.key
.put:   ld bc,&1007
        call print
.key:   call escape
        jr z,.esc
        ld a,(fired)
        rrca
        jr nc,.loop
        call no_sound
        or a
        ret
.esc:   call no_sound
        scf
        ret
; Jax flies under the sign.
.fly:   ld a,(clock)            ; to and fro under the sign, always all of him
        ld l,a
        ld h,0
        ld de,t_flyx
        push hl
        add hl,de
        ld e,(hl)               ; x
        pop hl
        ld a,l
        and 63
        ld l,a
        ld bc,t_flyy
        add hl,bc
        ld d,(hl)               ; y
        ld a,(clock)            ; he leans the way he goes
        ld b,P_PLANE+8
        cp 40
        jr c,.s
        cp 216
        jr nc,.s
        ld b,P_PLANE
        cp 88
        jr c,.s
        cp 168
        jr nc,.s
        ld b,P_PLANE+4
.s:     call show_jax.part
        ld a,e
        add a,16
        ld e,a
        call show_jax.part
        ld a,e
        sub 16
        ld e,a
        ld a,d
        add a,16
        ld d,a
        call show_jax.part
        ld a,e
        add a,16
        ld e,a
        jp show_jax.part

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

; HELD: bit 0 the gun, 1 up, 2 down, 3 left, 4 right, 5 a bomb. FIRED: what
; has just gone down.
controls:
        ld a,9
        out (KBD),a
        in a,(KBD)
        cpl
        and 31
        ld b,a
        ld a,5                  ; Z or B: a bomb
        out (KBD),a
        in a,(KBD)
        cpl
        and &22
        jr z,.nob
        set 5,b
.nob:   ld a,14                 ; joystick 1
        out (AYREG),a
        in a,(AYVAL)
        cpl
        ld c,a                  ; bit 0 up, 1 down, 2 left, 3 right, 4-5 fire
        and 15
        add a,a
        or b
        ld b,a
        bit 4,c
        jr z,.no1
        set 0,b
.no1:   bit 5,c
        jr z,.no2
        set 5,b
.no2:   ld a,(held)
        cpl
        and b
        ld (fired),a
        ld a,b
        ld (held),a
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
        ld a,(playing)
        or a
        call z,engine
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
        ld a,c
        cp 9
        jr c,.lf
        ld a,(clock)
        and 4
        jr z,.lf
        inc hl
.lf:    ld (out_a),hl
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
leadenv:
        db 15,15,14,14,13,13,13,12,12,12,12,12,11,11,11,11,11,11,10,10,10,10,10,10
        db 10,9,9,9,9,9,9,9,8,8,8,8,8,8,8,7,7,7,7,7,7,6,6,6
chordenv: db 11,11,10,10,9,8,7,6,5,4,3,2
bassenv: db 13,13,13,13,12,12,12,12,11,11,11,10,10,10,9,9,9,8,8,8,7,7,7,6

; The engine, on the bass voice, when the tune is off.
engine: ld hl,(speed)
        ld a,h
        or l
        ret z
        ld a,(clock)            ; put, put, put
        and 3
        ld h,a
        ld a,(jz)
        add a,a
        cpl
        ld l,a
        ld a,h
        and 1
        add a,6
        ld h,a
        ld (out_a+6),hl
        ld a,8
        ld (out_a+8),a
        ret


t_bar:  db "SCORE        BEST",0
t_bar2: db "F     P     H",0
t_signs: db "SIGNS ",0
t_ready: db "UP TO FLY  ",0
t_blank: db "           ",0
t_route: db "ROUTE ",0
t_paint: db "PAINT ",0
t_of:   db "OF ",0
t_signs2: db " SIGNS",0
t_press:   db "PRESS FIRE TO FLY",0
t_nopress: db "                 ",0
t_over: db "GAME OVER",0
t_score: db "SCORE",0
t_poor: db "TOO MANY SIGNS ARE STILL RED",0
t_poor2: db "THAT COSTS YOU A PLANE",0
t_order: db "THE CZECH ORDER OF MERIT",0
t_order2: db "OF THE BORJSTKOKERS",0
t_first:  db "FIRST CLASS",0
t_second: db "SECOND CLASS",0
titletext:
        db 0,3,"ALBION MICRO LTD PRESENTS",0
        db 14,3,"PAINT THE RED SIGNS BLUE",0
        db 18,2,"CURSOR KEYS: FLY  SPACE: GUN",0
        db 19,2,"Z OR B: PAINT BOMB  P: PAUSE",0
        db 20,2,"M: MUSIC ON OR OFF",0
        db 22,12,"BEST",0
        db 23,3,"MUSIC: T. ARNE 1740",0
        db 255

        include "gfx.inc"

; ===========================================================================
;  Variables (not on the tape)
; ===========================================================================
V       equ &F800
oldsp   equ V
oldi    equ V+2
best    equ V+8                 ; 3 bytes, tens of points in BCD
clock   equ V+15                ; 2
newframe equ V+17
seed    equ V+18                ; 2
rev     equ V+20
held    equ V+21
fired   equ V+22
tune    equ V+23
mkey    equ V+24
bar     equ V+25                ; 1: the score bar and the scrolls
hs      equ V+26
vs      equ V+27
themap  equ V+28                ; 2
sprend  equ V+30                ; 2
nowcol  equ V+32                ; 2
nowrow  equ V+34
oldcol  equ V+35
oldrow  equ V+36
lastcol equ V+37                ; 2
lastmap equ V+39                ; 2
tcol    equ V+41                ; 2
obsp    equ V+43
routeptr equ V+45
topspeed equ V+47
every   equ V+49
signs   equ V+50                ; BCD
need    equ V+51                ; BCD
list    equ V+52
listlen equ V+54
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
lives   equ V+131
route   equ V+132
round   equ V+133
extra   equ V+134
score_end equ V+135
; one route
jaxvars equ V+140
pos     equ V+140               ; 2: how far
posf    equ V+142
speed   equ V+143               ; 2, 8.8 pixels
gdp     equ V+145               ; 2, 8.8: what the land does to p
jq      equ V+148               ; Q, with the fraction before it
jz      equ V+150               ; z, the same
mode    equ V+151               ; 0 flying, 1 on the ground, 2 off, 3 down
bank    equ V+152
safe    equ V+153
hits    equ V+154
fuel    equ V+155
paint   equ V+156
gunT    equ V+157
spawnT  equ V+158
petrolT equ V+159
timer   equ V+160
done    equ V+161               ; BCD
started equ V+162
arrived equ V+163
jaxvars_end equ V+164
NOB     equ 10
NTHING  equ 12
obs     equ V+&100              ; 10 x 8
things  equ V+&180              ; 12 x 10
sprites equ V+&200              ; 31 x 4
