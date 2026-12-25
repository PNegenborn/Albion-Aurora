; ===========================================================================
;  AURORA STUDIO                              (C) 1984 Albion Micro Ltd
;  The quick half: dots, spans, filling, the magnifying glass, the small
;  letters and the cross. What the program does is in studio.pen (Penny,
;  tools/penny.js); the tables come from tools/studio.js.
;
;  The picture is kept twice: in memory at CANV and on the screen. MODE 3:
;  128 x 192, two dots in a byte, the left one in the high half.
;  &0100 stamp, &1000 undo (both under the ROM, which is out all the time),
;  &8F80 the file: a little program that shows the picture, the palette, the
;  picture itself. &C000 what FILL has seen, &CC00 its list, &E000 letters.
; ===========================================================================
VDATA   equ &10
VCTRL   equ &11
VREG    equ &12
VVAL    equ &13
KBD     equ &20
AYREG   equ &30
AYVAL   equ &31
SYS     equ &00
SHIFTS  equ &4032
KEYBUF  equ &4003
KBHEAD  equ &4013
KBTAIL  equ &4014
ESCFLAG equ &4036
KEYMAP  equ &4015
STAMP   equ &0100
UNDO    equ &1000
FILE    equ &8F80
CANV    equ &9000
SEEN    equ &C000
LIST    equ &CC00
LISTEND equ &DFF0
LETTERS equ &E000
ANSWER  equ &E400
V       equ &F000
SPRTAB  equ &3F80

        org &5000
        jp cold
        jp warm
first:  db 0
oldsp:  dw 0
oldi:   db 0
cold:   ld a,1
        ld (first),a
        jr start
warm:   xor a
        ld (first),a
start:  di
        ld (oldsp),sp
        ld a,i
        ld (oldi),a
        ld hl,FONT              ; the ROM is still in: take its letters along
        ld de,LETTERS
        ld bc,768
        ldir
        ld hl,V
        ld de,V+1
        ld bc,&0CFF
        ld (hl),0
        ldir
        ld hl,&45ED             ; RESET while the ROM is out: RETN
        ld (&0066),hl
        ld a,r
        ld l,a
        ld h,&5A
        ld (seed),hl
        ld a,&FD
        ld i,a
        ld hl,interrupt
        ld (&FDFF),hl
        im 2
        ld a,(SHIFTS)
        and 8
        rrca
        out (SYS),a
        in a,(VCTRL)
        ld hl,vregs
.r:     ld a,(hl)
        inc hl
        cp 255
        jr z,.done
        out (VREG),a
        ld a,(hl)
        inc hl
        out (VVAL),a
        jr .r
.done:  ei
        ld hl,(first)
        ld h,0
        ld (v_first),hl
        call f_main
        di
        ld a,&D0
        ld hl,SPRTAB
        call vput
        di
        ld a,(SHIFTS)
        and 8
        rrca
        or 1
        out (SYS),a
        ld bc,&0008
        call ay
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
vregs:  db 1,0, 4,&7F, 6,0, 7,0, 8,255, 9,0, 0,&27, 255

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
        ld a,(v_glow)
        or a
        jr z,.stop
        ld a,l
        and 7
        jr nz,.colours
        ld a,(turn)
        inc a
        cp 6
        jr c,.t
        xor a
.t:     ld (turn),a
        jr .colours
.stop:  ld (turn),a
.colours:                       ; colours 9 to 14 go round, the others stay
        ld hl,PALV
        ld bc,&1010             ; B = 16 colours, C = the register
.c:     ld a,c
        out (VREG),a
        cp 25
        jr c,.same
        cp 31
        jr nc,.same
        push hl
        sub 25
        ld e,a
        ld a,(turn)
        add a,e
        cp 6
        jr c,.m
        sub 6
.m:     add a,PALV+9&255
        ld l,a
        ld h,PALV/256
        ld a,(hl)
        pop hl
        jr .set
.same:  ld a,(hl)
.set:   out (VVAL),a
        inc hl
        inc c
        djnz .c
        ld a,(beep)             ; the only sound: a click
        or a
        jr z,.quiet
        dec a
        ld (beep),a
        ld b,a
        ld c,8
        call ay
.quiet: ld a,(SHIFTS)
        and 8
        rrca
        push af
        or 1
        out (SYS),a
        call KB_SCAN
        pop af
        out (SYS),a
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

f_frame: ld hl,newframe
.w:     ld a,(hl)
        or a
        jr z,.w
        ld (hl),0
        ret
ay:     ld a,c
        out (AYREG),a
        ld a,b
        out (AYVAL),a
        ret
f_click: di
        ld bc,(v_click_n)
        ld b,c
        ld c,0
        call ay
        ld bc,&0001
        call ay
        ld bc,&3E07
        call ay
        ei
        ld a,10
        ld (beep),a
        ret

; ---- the pen and the keys that are down ----
f_pen:  ld a,(v_pen_n)
        add a,&88
        ld c,a
        in a,(c)
        ld l,a
        ld h,0
        ret
f_down: ld hl,(v_down_row)
        ld de,KEYMAP
        add hl,de
        ld l,(hl)
        ld h,0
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
vput:   push af
        call setw
        pop af
        out (VDATA),a
        ret
vget:   ld a,l
        di
        out (VCTRL),a
        ld a,h
        out (VCTRL),a
        ei
        nop
        in a,(VDATA)
        ret

; ---- one dot. B = x, C = y, E = colour; B and C are kept ----
addr:   ld h,c                  ; HL = y * 64 + x / 2
        ld l,0
        srl h
        rr l
        srl h
        rr l
        ld a,b
        srl a
        or l
        ld l,a
        ret
half:   bit 0,b                 ; colour E into byte A
        jr nz,.right
        and &0F
        ld d,a
        ld a,e
        rlca
        rlca
        rlca
        rlca
        or d
        ret
.right: and &F0
        or e
        ret
dot:    call addr               ; in the picture and on the screen
        push hl
        ld a,h
        add a,CANV/256
        ld h,a
        ld a,(hl)
        call half
        ld (hl),a
        pop hl
        ld d,a
        ld a,(v_zoom)
        or a
        jr nz,zdot
        ld a,d
        jr vput
cdot:   call addr               ; only in the picture
        ld a,h
        add a,CANV/256
        ld h,a
        ld a,(hl)
        call half
        ld (hl),a
        ret
rowout: ld a,(v_zoom)           ; line C, dots D to E: from the picture to the screen
        or a
        ret nz
        push bc
        ld b,d
        srl d
        srl e
        ld a,e
        sub d
        inc a
        ld d,a
        call addr
        call setw
        ld a,h
        add a,CANV/256
        ld h,a
        ld b,d
        ld c,VDATA
.o:     outi
        jr nz,.o
        pop bc
        ret
show:   ld a,(v_zoom)           ; only on the screen
        or a
        jr nz,zdot
        call addr
        call vget
        call half
        jp vput
zdot:   ld a,(v_zx)             ; four times as large: 2 bytes by 4 lines
        ld l,a
        ld a,b
        sub l
        cp 32
        ret nc
        add a,a
        ld l,a
        ld a,(v_zy)
        ld h,a
        ld a,c
        sub h
        cp 48
        ret nc
        ld h,a
        ld a,e
        rlca
        rlca
        rlca
        rlca
        or e
        ld e,a
        push bc
        ld bc,&0440
.l:     call setw
        ld a,e
        out (VDATA),a
        nop
        out (VDATA),a
        ld a,l
        add a,c
        ld l,a
        jr nc,.n
        inc h
.n:     djnz .l
        pop bc
        ld a,e
        and 15
        ld e,a
        ret
get:    call addr               ; A = the colour in the picture
        ld a,h
        add a,CANV/256
        ld h,a
        ld a,(hl)
        bit 0,b
        jr nz,.r
        rrca
        rrca
        rrca
        rrca
.r:     and 15
        ret

; ---- which colour does this dot get? E = ink, paper, or the rainbow ----
colour: ld a,(v_mix)
        or a
        ld a,(v_ink)
        ld e,a
        ret z
        ld a,(v_mix)
        cp 4
        jr z,.rainbow
        rlca                    ; a quarter, half or three quarters paper
        rlca
        ld d,a
        ld a,c
        and 3
        rlca
        rlca
        ld h,a
        ld a,b
        and 3
        or h
        add a,bayer&255
        ld l,a
        ld a,bayer/256
        adc a,0
        ld h,a
        ld a,(hl)
        cp d
        ret nc
        ld a,(v_paper)
        ld e,a
        ret
.rainbow: ld a,(v_bow)          ; while a brush moves: its own step
        cp 255
        jr nz,.six
        ld a,b                  ; and in a plane: slanting bands
        add a,b
        add a,c
        rra
        srl a
        srl a
.six:   sub 6
        jr nc,.six
        add a,15
        ld e,a
        ret
bayer:  db 0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5

; the same dot in every mirror
mdot:   call dot
        ld a,(v_mirror)
        or a
        ret z
        rra
        jr nc,.v
        push af
        push bc
        ld a,127
        sub b
        ld b,a
        call dot
        pop bc
        pop af
.v:     rra
        ret nc
        push bc
        ld a,191
        sub c
        ld c,a
        call dot
        ld a,(v_mirror)
        rra
        jr nc,.e
        ld a,127
        sub b
        ld b,a
        call dot
.e:     pop bc
        ret

; ---- for Penny ----
clip:   ld a,h                  ; HL = x, DE = y: carry, and B and C, if inside
        or d
        jr nz,.no
        ld b,l
        ld c,e
        ld a,l
        cp 128
        ret nc
        ld a,e
        cp 192
        ret
.no:    or a
        ret
f_pix:  ld hl,(v_pix_x)
        ld de,(v_pix_y)
        call clip
        ld hl,0
        ret nc
        call get
        ld l,a
        ld h,0
        ret
f_dot:  ld hl,(v_dot_x)
        ld de,(v_dot_y)
        call clip
        ret nc
        ld a,(v_dot_c)
        ld e,a
        jp mdot
f_ghost: ld hl,(v_ghost_x)      ; a dashed line that is not in the picture
        ld de,(v_ghost_y)
        call clip
        ret nc
        ld a,(v_ghost_on)
        or a
        jr z,.away
        ld a,b
        add a,b
        add a,c
        and 4
        ld a,(v_lite)
        jr z,.c
        ld a,(v_dark)
.c:     ld e,a
        jp show
.away:  call get
        ld e,a
        jp show
; from x0 to x1 on line y, in the colours of the moment
f_span: ld de,(v_span_y)
        ld a,d
        or a
        ret nz
        ld a,e
        cp 192
        ret nc
        ld c,a
        ld hl,(v_span_x1)
        ld a,h
        or a
        ret m
        jr nz,.wide
        ld a,l
        cp 128
        jr c,.ok1
.wide:  ld a,127
.ok1:   ld (last),a
        ld hl,(v_span_x0)
        ld a,h
        or a
        jr z,.ok0
        ret p
        ld l,0
.ok0:   ld a,l
        cp 128
        ret nc
        ld b,a
        ld a,(v_mirror)
        ld hl,v_zoom
        or (hl)
        jr nz,.l
        ld a,(last)
        cp b
        ret c
        ld d,b
        ld e,a
        push de
        ld a,(v_mix)
        or a
        jr nz,.mixed
        bit 0,b                 ; one colour: whole bytes as far as possible
        jr z,.pairs
        ld a,(v_ink)
        ld e,a
        call cdot
        inc b
.pairs: ld a,(last)
        inc a
        sub b
        jr c,.out
        srl a
        jr z,.end
        push bc
        push af
        call addr
        pop af
        ld b,a
        ld a,h
        add a,CANV/256
        ld h,a
        ld a,(v_ink)
        ld e,a
        rlca
        rlca
        rlca
        rlca
        or e
.f:     ld (hl),a
        inc hl
        djnz .f
        pop bc
.end:   ld a,(last)
        rrca
        jr c,.out               ; the last one was the right half of a byte
        rlca
        cp b
        jr c,.out
        ld b,a
        ld a,(v_ink)
        ld e,a
        call cdot
        jr .out
.mixed: call colour
        call cdot
        inc b
        ld a,(last)
        cp b
        jr nc,.mixed
.out:   pop de
        jp rowout
.l:     ld a,(last)
        cp b
        ret c
        call colour
        call mdot
        inc b
        jr .l

; lines y0 to y1 of the screen as the picture has them
f_fresh: ld a,(v_zoom)
        or a
        jp nz,zfresh
        ld a,(v_fresh_y0)
        ld c,a
        ld b,0
        call addr
        push hl
        call setw
        pop hl
        ld a,h
        add a,CANV/256
        ld h,a
        ld a,(v_fresh_y0)
        ld b,a
        ld a,(v_fresh_y1)
        sub b
        inc a
        ld d,a
.line:  ld bc,&4010
.b:     outi
        jr nz,.b
        dec d
        jr nz,.line
        ret
zfresh: ld hl,0
        call setw
        ld a,(v_zy)
        ld c,a
        ld a,48
.row:   push af
        ld a,(v_zx)
        ld b,a
        push bc
        ld hl,rowbuf
.dot:   push hl
        call get
        pop hl
        ld e,a
        rlca
        rlca
        rlca
        rlca
        or e
        ld (hl),a
        inc hl
        ld (hl),a
        inc hl
        inc b
        ld a,l
        cp rowbuf+64&255
        jr nz,.dot
        ld d,4
.four:  ld hl,rowbuf
        ld bc,&4010
.b:     outi
        jr nz,.b
        dec d
        jr nz,.four
        pop bc
        inc c
        pop af
        dec a
        jr nz,.row
        ret

f_keep: ld hl,CANV              ; for UNDO
        ld de,UNDO
        ld bc,12288
        ldir
        ret
f_swap: ld hl,CANV              ; UNDO, and UNDO again to get it back
        ld de,UNDO
        ld bc,12288
.l:     ld a,(de)
        ldi
        dec hl
        ld (hl),a
        inc hl
        jp pe,.l
        ret
f_wipe: ld hl,CANV
        ld de,CANV+1
        ld bc,12287
        ld a,(v_wipe_c)
        ld e,a
        rlca
        rlca
        rlca
        rlca
        or e
        ld e,CANV+1&255
        ld (hl),a
        ldir
        ret

; ---- FILL: every dot of one colour that hangs together ----
seen:   ld h,0                  ; HL = the byte, A = the bit
        ld l,c
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        ld a,b
        rrca
        rrca
        rrca
        and 15
        or l
        ld l,a
        ld a,h
        add a,SEEN/256
        ld h,a
        ld a,b
        and 7
        ld d,a
        ld a,128
        ret z
.s:     rrca
        dec d
        jr nz,.s
        ret
match:  call get                ; Z: this one still has to be done
        ld hl,target
        cp (hl)
        ret nz
        ld a,(quick)
        or a
        ret z
        call seen
        and (hl)
        ret
later:  ld hl,(listp)
        ld a,h
        cp LISTEND/256
        ret z                   ; full: rather a hole than a crash
        ld (hl),c
        inc hl
        ld (hl),b
        inc hl
        ld (listp),hl
        ret
f_flood: ld hl,(v_flood_x)
        ld de,(v_flood_y)
        call clip
        ret nc
        call get
        ld (target),a
        ld hl,(v_ink)
        cp l
        ld a,(v_mix)
        jr nz,.other
        or a
        ret z                   ; it has that colour already
.other: ld (quick),a            ; one new colour: what is done can be seen from that
        push bc
        ld hl,SEEN
        ld de,SEEN+1
        ld bc,3071
        ld (hl),0
        ldir
        pop bc
        ld hl,LIST
        ld (listp),hl
        call later
.pop:   ld hl,(listp)
        ld de,LIST
        or a
        sbc hl,de
        ret z
        add hl,de
        dec hl
        ld b,(hl)
        dec hl
        ld c,(hl)
        ld (listp),hl
        call match
        jr nz,.pop
.left:  ld a,b
        or a
        jp z,.go
        dec b
        call match
        jr z,.left
        inc b
.go:    xor a
        ld (above),a
        ld (below),a
        ld a,b
        ld (rowx),a
.right: ld a,(quick)
        or a
        jr z,.plain
        call seen
        or (hl)
        ld (hl),a
.plain: call colour
        call cdot
        ld a,(v_zoom)
        or a
        call nz,zdot
        ld a,c
        or a
        jp z,.top
        dec c
        call match
        ld hl,above
        call .edge
        inc c
.top:   ld a,c
        cp 191
        jp z,.bottom
        inc c
        call match
        ld hl,below
        call .edge
        dec c
.bottom: inc b
        bit 7,b
        jr nz,.row
        call match
        jr z,.right
.row:   ld a,(rowx)
        ld d,a
        ld e,b
        dec e
        call rowout
        jr .pop
.edge:  jr nz,.none             ; the first dot of a row goes on the list
        ld a,(hl)
        ld (hl),1
        or a
        call z,later
        ret
.none:  ld (hl),0
        ret

; ---- the panel: small letters, bars and little pictures, on the screen only ----
; column in steps of four dots (0-31), y = line
place:  ld h,c                  ; HL = the address of column B, line C
        ld l,0
        srl h
        rr l
        srl h
        rr l
        ld a,b
        add a,a
        or l
        ld l,a
        ret
two:    ld a,(v_fg)             ; carry twice from D: two dots, A = the byte
        ld l,a
        ld a,(v_bg)
        ld h,a
        sla d
        ld a,h
        jp nc,.a
        ld a,l
.a:     rlca
        rlca
        rlca
        rlca
        ld e,a
        sla d
        ld a,h
        jp nc,.b
        ld a,l
.b:     or e
        ret
f_tiny: ld a,(v_tiny_col)
        ld b,a
        ld a,(v_tiny_y)
        ld c,a
        ld ix,(v_tiny_text)
.next:  ld a,(ix+0)
        or a
        ret z
        inc ix
        push bc
        sub 32
        ld l,a
        ld h,0
        ld d,h
        ld e,l
        add hl,hl
        add hl,de
        add hl,hl               ; six lines for a letter
        ld de,tinyfont
        add hl,de
        push hl
        pop iy
        call place
        ld b,6
.row:   push hl
        call setw
        ld d,(iy+0)
        inc iy
        call two
        out (VDATA),a
        call two
        out (VDATA),a
        pop hl
        ld de,64
        add hl,de
        djnz .row
        pop bc
        inc b
        jr .next
f_bar:  ld a,(v_bar_col)
        ld b,a
        ld a,(v_bar_y)
        ld c,a
        call place
        ld a,(v_bar_c)
        ld e,a
        rlca
        rlca
        rlca
        rlca
        or e
        ld e,a
        ld a,(v_bar_h)
        ld c,a
.row:   push hl
        call setw
        ld a,(v_bar_w)
        add a,a
        ld b,a
.b:     ld a,e
        out (VDATA),a
        djnz .b
        pop hl
        ld a,l
        add a,64
        ld l,a
        jr nc,.n
        inc h
.n:     dec c
        jr nz,.row
        ret
f_icon: ld hl,(v_icon_n)        ; twelve dots wide, ten lines, two bytes a line
        ld h,0
        add hl,hl
        add hl,hl
        ld d,h
        ld e,l
        add hl,hl
        add hl,hl
        add hl,de
        ld de,icons
        add hl,de
        push hl
        pop iy
        ld a,(v_icon_col)
        ld b,a
        ld a,(v_icon_y)
        ld c,a
        call place
        ld c,10
.row:   push hl
        call setw
        ld d,(iy+0)
        ld b,4
.a:     call two
        out (VDATA),a
        djnz .a
        ld d,(iy+1)
        ld b,2
.b:     call two
        out (VDATA),a
        djnz .b
        inc iy
        inc iy
        pop hl
        ld de,64
        add hl,de
        dec c
        jr nz,.row
        ret

; ---- the cross: one sprite ----
f_cross: ld hl,&3000            ; its picture, in the lightest and darkest colour
        call setw
        ld hl,crossart
        ld b,128
.l:     ld a,(hl)
        inc hl
        push bc
        ld c,a
        rrca
        rrca
        rrca
        rrca
        call .ink
        rlca
        rlca
        rlca
        rlca
        ld e,a
        ld a,c
        call .ink
        or e
        out (VDATA),a
        pop bc
        djnz .l
        ret
.ink:   and 15
        ret z
        dec a
        ld a,(v_lite)
        jr z,.nz
        ld a,(v_dark)
.nz:    or a                    ; colour 0 of a sprite is glass
        ret nz
        ld a,(v_dark2)
        ret
f_at:   ld hl,SPRTAB
        ld a,(v_at_y)
        cp 255
        jr z,.off
        call setw
        ld a,(v_at_y)
        sub 9
        out (VDATA),a
        ld a,(v_at_x)
        ld c,&01
        sub 8
        jr nc,.x
        add a,32
        ld c,&81
.x:     out (VDATA),a
        nop
        ld a,&80
        out (VDATA),a
        nop
        ld a,c
        out (VDATA),a
        nop
        ld a,&D0
        out (VDATA),a
        ret
.off:   ld a,&D0
        jp vput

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


        include "rules.inc"
        include "gfx.inc"
codeend:

; ---- the file that SAVE writes: CALL it from BASIC in MODE 3 ----
        org FILE
        di
        in a,(VCTRL)
        ld hl,PALV
        ld de,&4080
        ld bc,&1010
.p:     ld a,c
        out (VREG),a
        ld a,(hl)
        out (VVAL),a
        ld (de),a
        inc hl
        inc de
        inc c
        djnz .p
        xor a
        out (VCTRL),a
        ld a,&40
        out (VCTRL),a
        ld hl,CANV
        ld d,192
.l:     ld bc,&4010
.b:     outi
        jr nz,.b
        dec d
        jr nz,.l
        ei
        ret
        org &8FE0
PALV:   PALETTE
GLOWV:  db 0
MAGIC:  db "AS"

tinyfont equ v_tinyfont
clock   equ V+2
turn    equ V+4
beep    equ V+5
newframe equ V+6
seed    equ V+8
last    equ V+10
target  equ V+11
listp   equ V+12
above   equ V+14
below   equ V+15
rowx    equ V+16
quick   equ V+17
rowbuf  equ V+&80
