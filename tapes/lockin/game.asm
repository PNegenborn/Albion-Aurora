; ===========================================================================
;  LOCK-IN                                (C) 1986 Two Pint Software, Wigan
;  The iron underneath: IRIS, the keys, the sound, and three reels that move
;  by the line. What the machine does is in lockin.pen (Penny); the pictures
;  and the music come from tools/lockin.js.
; ===========================================================================
VDATA   equ &10
VCTRL   equ &11
VREG    equ &12
VVAL    equ &13
AYREG   equ &30
AYVAL   equ &31
SYS     equ &00
SHIFTS  equ &4032
KEYBUF  equ &4003
KBHEAD  equ &4013
KBTAIL  equ &4014
ESCFLAG equ &4036
MAP     equ &3800
SPRTAB  equ &3F80
UNPACK  equ &1000               ; in the RAM under the ROM
V       equ &F000

        org &5000
start:  di
        ld (oldsp),sp
        ld a,i
        ld (oldi),a
        ld hl,V+8
        ld de,V+9
        ld bc,&0CF0
        ld (hl),0
        ldir
        ld hl,&45ED             ; RESET while the ROM is out: RETN
        ld (&0066),hl
        ld a,1
        ld (romin),a
        ld a,r
        ld l,a
        ld h,&5A
        ld (seed),hl
        ld a,7
        ld (lmask),a
        call video_init
        ld a,&FD
        ld i,a
        ld hl,interrupt
        ld (&FDFF),hl
        im 2
        ei
        call f_main
        di
        ld hl,0
        ld (v_tune_n),hl
        call f_tune
        ld bc,&0008
        call ay
        di
        xor a
        ld (ESCFLAG),a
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
        ld a,(&402E)
        out (VREG),a
        ld a,(oldi)
        ld i,a
        im 1
        ld sp,(oldsp)
        ei
        ret

interrupt:
        push af
        push bc
        push de
        push hl
        push ix
        push iy
        in a,(VCTRL)
        ld hl,(clock)
        inc hl
        ld (clock),hl
        ld a,(lmask)            ; the light bulbs take turns
        and l
        jr nz,.nol
        ld a,(turn3)
        inc a
        cp 3
        jr c,.m3
        xor a
.m3:    ld (turn3),a
        ld e,a
        ld d,0
        ld hl,bulbs
        add hl,de
        ld c,29
        ld b,3
.b:     ld a,c
        out (VREG),a
        ld a,(hl)
        out (VVAL),a
        inc hl
        inc c
        djnz .b
.nol:   call sound
        ld a,1
        call rom_as
        call KB_SCAN
        ld a,(romin)
        call rom_as
        ld a,1
        ld (newframe),a
        pop iy
        pop ix
        pop hl
        pop de
        pop bc
        pop af
        ei
        reti
bulbs:  db &3F,&34,&10,&3F,&34
rom_in: ld (romin),a
rom_as: ld b,a
        ld a,(SHIFTS)
        and 8
        rrca
        or b
        out (SYS),a
        ret

; ---- video ----
setw:   ld a,l
        di
        out (VCTRL),a
        ld a,h
        or &40
        out (VCTRL),a
        ei
        ret
vreg:   di
        ld a,c
        out (VREG),a
        ld a,b
        out (VVAL),a
        ei
        ret
video_init:
        ld bc,0
        call vreg
        di
        in a,(VCTRL)
        ld hl,vregs
.r:     ld c,(hl)
        inc hl
        ld a,c
        inc a
        jr z,.t
        ld b,(hl)
        inc hl
        call vreg
        di
        jr .r
.t:     call setmap0
        ld hl,0
        ld (v_tiles_set),hl
        call f_tiles
        di
        ld bc,&2500
        jp vreg
setmap0: ld hl,MAP
        call setw
        di
        ld bc,1536
.z:     xor a
        out (VDATA),a
        dec bc
        ld a,b
        or c
        jr nz,.z
        ld hl,SPRTAB
        call setw
        ld a,&D0
        out (VDATA),a
        ret
vregs:  db 1,0, 2,&38, 4,&7F, 6,0, 7,0, 8,255, 9,0
        PALETTE
        db 255

; Tile set n: where it goes, how many bytes, and the bytes, packed.
f_tiles: ld hl,(v_tiles_set)
        add hl,hl
        ld de,sets
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        push de                 ; the address in video RAM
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
        jr z,.done
        bit 7,a
        jr nz,.back
        ld c,a
        ld b,0
        ldir
        jr .next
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
        jr .next
.done:  pop bc
        pop hl
        push bc
        call setw
        pop bc
        ld hl,UNPACK
.o:     ld a,(hl)
        out (VDATA),a
        inc hl
        dec bc
        ld a,b
        or c
        jr nz,.o
        inc a
        jp rom_in
f_pal:  ld a,(v_pal_n)
        add a,16
        ld c,a
        ld a,(v_pal_c)
        ld b,a
        jp vreg
; HL = the place in the map of row A, column C
at:     ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        ld b,0
        add hl,bc
        add hl,hl
        ld bc,MAP
        add hl,bc
        ret
f_put:  ld a,(v_put_col)
        ld c,a
        ld a,(v_put_row)
        call at
        call setw
        ld hl,(v_put_tile)
word:   ld a,l
        out (VDATA),a
        ld a,h
        nop
        out (VDATA),a
        ret
f_fill: ld a,(v_fill_col)
        ld c,a
        ld a,(v_fill_row)
        call at
        ld a,(v_fill_h)
        ld b,a
.r:     push bc
        push hl
        call setw
        ld a,(v_fill_w)
        ld b,a
        ld hl,(v_fill_tile)
.c:     call word
        djnz .c
        pop hl
        ld de,64
        add hl,de
        pop bc
        djnz .r
        ret
; A picture: width, height, words. &FFFF leaves what is there.
f_pic:  ld hl,(v_pic_id)
        add hl,hl
        ld de,pictures
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)               ; DE = the picture
        ld a,(v_pic_col)
        ld c,a
        ld a,(v_pic_row)
        call at
        ld a,(de)
        ld c,a
        inc de
        ld a,(de)
        ld b,a
        inc de
.r:     push bc
        push hl
        ld b,c
.c:     push hl
        call setw
        ld a,(de)
        ld l,a
        inc de
        ld a,(de)
        ld h,a
        inc de
        cp 255
        call nz,word
        pop hl
        inc hl
        inc hl
        djnz .c
        pop hl
        ld bc,64
        add hl,bc
        pop bc
        djnz .r
        ret
f_print: ld a,(v_print_col)
        ld c,a
        ld a,32
        sub c
        push af
        ld a,(v_print_row)
        call at
        call setw
        pop bc                  ; B = room to the edge
        ld de,(v_print_text)
.c:     ld a,(de)
        or a
        ret z
        inc de
        ld c,a
        ld a,(v_ink)
        or a
        ld hl,T_FONT-32
        jr z,.go
        dec a                   ; 1 a lamp that is off, 2 one that is on
        ld hl,T_DIM-48
        jr z,.few
        dec a
        ld hl,T_LIT-48
        jr z,.few
        ld hl,T_ODD-48          ; 3 off as well, for the neighbour
.few:   ld a,c                  ; these have capitals, figures and a few more
        cp 48
        jr nc,.go
        ld c,';'
        cp ' '
        jr z,.go
        inc c
        cp '#'
        jr z,.go
        inc c
.go:    ld a,b
        ld b,0
        add hl,bc
        ld b,a
        call word
        djnz .c
        ret
; Wait for the frame and send the four sprites: y, x, tile.
f_frame: ld hl,newframe
.w:     ld a,(hl)
        or a
        jr z,.w
        ld (hl),0
        ld hl,SPRTAB
        call setw
        ld hl,v_spr
        ld b,4
.s:     ld a,(hl)
        or a
        jr z,.no
        ld c,b
        dec a
        out (VDATA),a
        inc hl
        ld a,(hl)
        inc hl
        out (VDATA),a
        ld a,(hl)
        inc hl
        nop
        out (VDATA),a
        ld a,(hl)
        inc hl
        nop
        out (VDATA),a
        djnz .s
        jr .e
.no:    ld de,4
        add hl,de
        djnz .s
.e:     ld a,&D0
        out (VDATA),a
        ret
f_light: ld a,(v_light_mask)
        ld (lmask),a
        ret

; ---- the reels ----
; A reel is a strip of 16 stops, 32 lines each. The window shows 64 lines, from
; line pos. When pos divides by 8 the map can do it, with tiles that are there
; already: that is spinning, and standing still.
reelat: ld a,(hl)               ; C = the column of reel (HL)
        ld c,a
        add a,a
        add a,c
        add a,a
        add a,2
        ld c,a
        ld a,9
        jp at
f_rest: ld hl,v_rest_r
        call reelat
        push hl                 ; where in the map
        ld hl,v_rest_r
        call stripof            ; DE = its sixteen symbols
        ld hl,(v_rest_pos)
        srl h
        rr l
        srl h
        rr l
        srl h
        rr l                    ; L = the row of tiles on the strip, 0-63
        ld c,l
        pop hl
        ld b,8
.row:   push bc
        push hl
        call setw
        ld a,c                  ; which symbol
        rrca
        rrca
        and 15
        ld l,a
        ld h,0
        add hl,de
        ld l,(hl)
        ld h,0
        add hl,hl
        add hl,hl
        ld a,c
        and 3
        add a,l
        ld l,a                  ; rows of four words
        add hl,hl
        add hl,hl
        add hl,hl
        ld bc,symmap
        add hl,bc
        ld bc,&0800+VDATA
.o:     outi
        jr nz,.o
        pop hl
        ld bc,64
        add hl,bc
        pop bc
        inc c
        djnz .row
        ret
stripof: ld a,(hl)
        add a,a
        add a,a
        add a,a
        add a,a
        ld e,a
        ld d,0
        ld hl,v_strip
        add hl,de
        ex de,hl
        ret
; Otherwise the 32 tiles of the window are drawn again, column after column:
; 1024 bytes. That fits in the time before the beam gets to the glass.
f_fine: ld hl,v_fine_r
        call stripof
        ld (fstrip),de
        ld hl,T_LAND*32
        call setw
        ld hl,symbols
        ld (fcol),hl
        ld b,4
.col:   push bc
        ld hl,(v_fine_pos)
        ld a,l
        and 31
        ld c,a                  ; C = the line in the symbol
        add hl,hl
        add hl,hl
        add hl,hl
        ld b,h                  ; B = the stop
        ld a,64                 ; so many lines to go
.part:  push af
        push bc
        ld a,b
        and 15
        ld e,a
        ld d,0
        ld hl,(fstrip)
        add hl,de
        ld a,(hl)               ; the symbol: 512 bytes each
        add a,a
        ld h,a
        ld l,0
        ld de,(fcol)
        add hl,de
        ld a,c                  ; four bytes a line
        add a,a
        add a,a
        ld e,a
        ld d,0
        add hl,de
        ld a,32
        sub c
        ld e,a
        pop bc
        pop af
        cp e
        jr nc,.all
        ld e,a
.all:   sub e
        ld d,a                  ; what is left after this
        push bc
        ld a,e
        add a,a
        add a,a
        ld b,a
        ld c,VDATA
        otir
        pop bc
        inc b
        ld c,0
        ld a,d
        or a
        jr nz,.part
        ld hl,(fcol)
        ld de,128
        add hl,de
        ld (fcol),hl
        pop bc
        djnz .col
        ld hl,v_fine_r          ; and the map shows them
        call reelat
        ld de,T_LAND
        ld b,8
.m:     push bc
        push hl
        call setw
        push de
        ld b,4
.t:     ld a,e
        out (VDATA),a
        ld a,d
        nop
        out (VDATA),a
        ld hl,8
        add hl,de
        ex de,hl
        djnz .t
        pop de
        inc de
        pop hl
        ld bc,64
        add hl,bc
        pop bc
        djnz .m
        ret

; ---- keys and chance ----
f_key:  call stir
        ld hl,0
        ld a,(ESCFLAG)
        or a
        jr nz,.esc
        ld a,(KBTAIL)
        ld b,a
        ld a,(KBHEAD)
        cp b
        ret z
        ld a,b
        ld e,a
        ld d,0
        ld hl,KEYBUF
        add hl,de
        inc a
        and 15
        ld (KBTAIL),a
        ld l,(hl)
        ld h,0
        ld a,r                  ; when you press is part of the chance
        ld e,a
        ld a,(seed)
        xor e
        ld (seed),a
        ret
.esc:   xor a
        ld (ESCFLAG),a
        ld l,27
        ret
stir:   ld hl,(seed)            ; 16 bits, by shifting and exclusive or
        ld a,h
        or l
        jr nz,.ok
        inc l
.ok:    ld a,h
        rra
        ld a,l
        rra
        xor h
        ld h,a
        ld a,l
        rra
        ld a,h
        rra
        xor l
        ld l,a
        xor h
        ld h,a
        ld (seed),hl
        ret
; Below n: what is left when it does not divide evenly is thrown again.
f_rnd:  call stir
        ld de,(v_rnd_n)
        ld a,d
        or e
        ret z
        dec hl
        call r_udiv             ; HL = the number / n, DE = the rest
        ex de,hl
        ret

; A call with fixed values: HL = the function, DE = where its values go,
; BC = how many bytes. They stand behind the CALL.
r_const: ex (sp),hl
        ldir
        ex (sp),hl
        jp (hl)

; ---- arithmetic: HL and DE, the answer in HL ----
r_less: ld a,h                  ; carry: HL < DE, with signs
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
        jr nc,.n
        add hl,bc
.n:     dec a
        jr nz,.l
        ret
r_div:  jr r_udiv
r_mod:  call r_udiv
        ex de,hl
        ret
r_udiv: ld b,h                  ; BC / DE
        ld c,l
        ld hl,0
        ld a,16
.l:     sla c
        rl b
        adc hl,hl
        sbc hl,de
        jr c,.b
        inc c
        jr .n
.b:     add hl,de
.n:     dec a
        jr nz,.l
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

; ---- sound: a tune in three voices with brushes, and one noise over it ----
ay:     ld a,c
        out (AYREG),a
        ld a,b
        out (AYVAL),a
        ret
f_sfx:  ld hl,(v_sfx_n)
        add hl,hl
        ld de,noises
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ld (sfx),de
        ret
; Tune n; 0 is silence.
f_tune: di
        ld a,(v_tune_n)
        or a
        jr nz,.play
        ld (tuneon),a
        ld bc,8
        call ay
        ld bc,9
        call ay
        ld bc,10
        call ay
        ei
        ret
.play:  dec a
        ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        ld de,tunes
        add hl,de
        ld a,(hl)
        ld (tempo),a
        inc hl
        inc hl
        ld a,1
        ld (drumt),a
        ld a,11
        ld (drumn),a
        ld de,voices
        ld b,3
.v:     ld a,(hl)
        inc hl
        ld (de),a
        inc de
        ld a,(hl)
        inc hl
        ld (de),a
        inc de
        ex de,hl
        ld (hl),1
        inc hl
        ld (hl),0
        inc hl
        ld (hl),0
        inc hl
        ex de,hl
        djnz .v
        ld a,1
        ld (tuneon),a
        ei
        ret
sound:  ld a,(tuneon)
        or a
        jr z,.notune
        ld ix,voices
        ld iy,shapes
        ld b,3
.v:     push bc
        call voice
        ld de,5
        add ix,de
        ld de,3
        add iy,de
        pop bc
        djnz .v
        ld hl,drumt             ; which part of the bar?
        dec (hl)
        jr nz,.beat
        ld a,(tempo)
        ld (hl),a
        ld hl,drumn
        inc (hl)
        ld a,(hl)
        cp 12
        jr c,.beat
        ld (hl),0
.beat:  ld a,(drumn)
        ld e,a
        ld d,0
        ld hl,brushes
        add hl,de
        ld b,(hl)
        inc b
        dec b
        ld a,&38
        jr z,.nob
        ld a,(tempo)            ; only the first three frames
        ld hl,drumt
        sub (hl)
        cp 3
        ld a,&38
        jr nc,.nob
        ld c,6
        call ay
        ld a,&18
.nob:   ld (mix),a
        ld b,a
        ld c,7
        call ay
        jr .fx
        ; the brushes: a hiss on top of the bass
.notune: ld bc,&3F07
        call ay
        jr .fx
.fx:    ld hl,(sfx)
        ld a,h
        or l
        ret z
        ld a,(hl)               ; 255 ends it
        inc a
        jr nz,.on
        ld h,a
        ld l,a
        ld (sfx),hl
        ld bc,8
        jp ay
.on:    push hl
        ld bc,&3807
        call ay
        pop hl
        ld a,(hl)               ; the pitch, twice; how loud; 0 tone, or hiss
        ld c,1
        ld b,a
        call ay
        inc hl
        ld b,(hl)
        ld c,0
        call ay
        inc hl
        ld b,(hl)
        ld c,8
        call ay
        inc hl
        ld a,(hl)
        inc hl
        ld (sfx),hl
        or a
        ret z
        ld b,a
        ld c,6
        call ay
        ld bc,&3107             ; a hiss on A
        jp ay

; One voice: IX = where, frames left, age, sounding; IY = loud, fades, floor
voice:  dec (ix+2)
        jr nz,.hold
        ld l,(ix+0)
        ld h,(ix+1)
.get:   ld a,(hl)
        or a
        jr nz,.note
        inc hl                  ; the end: from the start again
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        or h
        jr nz,.get
        ld (ix+2),255           ; or silence
        ld (ix+4),0
        jr .loud
.note:  ld (ix+2),a
        inc hl
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        ld (ix+0),l
        ld (ix+1),h
        ld (ix+3),0
        ld a,d
        or e
        ld (ix+4),a
        jr z,.loud
        ld a,3                  ; which registers: 3, 2, 1 to go
        pop hl                  ; (the way back)
        pop bc
        push bc
        push hl
        sub b
        add a,a
        ld c,a
        ld b,e
        call ay
        inc c
        ld b,d
        call ay
.hold:  inc (ix+3)
        jr nz,.loud
        dec (ix+3)
.loud:  pop hl
        pop bc
        push bc
        push hl
        ld a,11
        sub b
        ld c,a                  ; register 8, 9 or 10
        ld b,0
        ld a,(ix+4)
        or a
        jp z,ay
        ld a,(ix+3)             ; a soft start, and then fading
        cp 3
        jr nc,.fade
        add a,a
        add a,4
        ld b,a
        jp ay
.fade:  ld e,(iy+1)
.f:     rrca
        and 127
        dec e
        jr nz,.f
        ld e,a
        ld a,(iy+0)
        sub e
        jr c,.floor
        cp (iy+2)
        jr nc,.set
.floor: ld a,(iy+2)
.set:   ld b,a
        jp ay

shapes: db 12,3,3, 9,1,0, 12,2,0
brushes: db 9,0,0, 2,0,2, 9,0,0, 2,0,2

oldsp   equ V+0
oldi    equ V+2
romin   equ V+3
clock   equ V+8
newframe equ V+10
seed    equ V+12
tuneon  equ V+14
sfx     equ V+16
nextr   equ V+18
tempo   equ V+20
drumt   equ V+21
drumn   equ V+22
mix     equ V+23
voices  equ V+24
lmask   equ V+40
turn3   equ V+41
fstrip  equ V+42
fcol    equ V+44
        include "rules.inc"
        include "gfx.inc"
codeend:
