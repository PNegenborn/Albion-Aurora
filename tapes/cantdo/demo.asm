; ===========================================================================
;  IT CAN'T DO THAT                                          Roarrr!!, 2023
;
;  A demo for the Albion Aurora. Nothing has been added to the machine: a Z80
;  at 3.5 MHz, IRIS and its 16 KB, and a table or two worked out beforehand on
;  a computer that is far too fast (tools/cantdo.js).
;
;  A line is 224 T-states: 128 for the picture, 96 for the border and the way
;  back. "Beam" below is where the television is at that moment.
;
;  The ROM is switched off: the 16 KB of RAM behind it holds the music, the
;  tables of the solid and the buffer it is drawn in (the file TABLES).
; ===========================================================================
VDATA   equ &10
VCTRL   equ &11
VREG    equ &12
VVAL    equ &13
KBD     equ &20
AYREG   equ &30
AYVAL   equ &31
R_NAMES equ 2
R_SPR   equ 4
R_HS    equ 6
R_VS    equ 7
R_LINE  equ 8
SPRTAB  equ &3F80
VEC     equ &FDFF

        org &5000

        jr start                ; CALL &5000: everything is in its place
; CALL &5002, from the loader: the disc drive uses the RAM behind the ROM up to
; &1DFF, so that part of the tables has waited in the video RAM
        ld hl,0
        call setr
        di
        ld hl,0
        ld bc,VDATA
        ld d,&1E
.fetch: inir
        dec d
        jr nz,.fetch
start:  di
        ld (oldsp),sp
        ld a,i
        ld (oldi),a
        in a,(0)
        and 3
        ld (oldrom),a
        xor a
        out (0),a               ; RAM from &0000 to &FFFF
        ld a,&FD
        ld i,a
        im 2
        call silence
        xor a
        ld (which),a
        ld (mbar),a
        ld (mtick),a
        call m_seek
main:   ld a,(which)            ; is the music there as well?
        ld c,a
        ld a,(mbar)
        rrca
        rrca
        rrca
        rrca
        and 15
        cp c
        jr z,.there
        ld a,c
        add a,a
        add a,a
        add a,a
        add a,a
        ld (mbar),a
        di
        call m_seek
.there: ld hl,again
        push hl
        ld a,(which)
        or a
        jp z,plasma
        dec a
        jp z,towers
        dec a
        jp z,tunnel
        jp solid
again:  jr c,quit
        ld a,(which)
        inc a
        cp 4
        jr c,.ok
        xor a
.ok:    ld (which),a
        jr main

quit:   di
        call dark
        di
        in a,(VCTRL)
        call silence
        ld a,(oldrom)
        out (0),a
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
        ld c,R_LINE
        ld a,255
        call vreg
        ld a,(&402E)            ; the register the ROM had chosen
        out (VREG),a
        ld a,(oldi)
        ld i,a
        im 1
        ld sp,(oldsp)
.key:   ld a,1
        out (KBD),a
        in a,(KBD)
        bit 5,a
        jr z,.key
        ei
        ret

; Every wait is a HALT. The interrupt only says that it is over.
i_halt: in a,(VCTRL)
        ei
        ret

; ---------------------------------------------------------------------------
;  Odds and ends
; ---------------------------------------------------------------------------
vreg:   push af                 ; register C becomes A
        ld a,c
        out (VREG),a
        pop af
        out (VVAL),a
        ret
setw:   ld a,h                  ; write from HL on
        or &40
        jr setr.go
setr:   ld a,h                  ; read from HL on
.go:    di                      ; an interrupt would come between the halves
        push af
        ld a,l
        out (VCTRL),a
        pop af
        out (VCTRL),a
        ei
        ret
; Pictures are packed. HL = packed, DE = where in the video RAM. 0 is the end;
; 1 to 127: so many bytes follow; from 128 on: take 4 to 64 bytes that are in
; the video RAM already, at the address that follows
unz:    call .to
.next:  ld a,(hl)
        inc hl
        or a
        ret z
        ld b,a
        ld c,VDATA
        jp m,.back
        add a,e
        ld e,a
        jr nc,.lit
        inc d
.lit:   otir
        jr .next
.back:  and 127
        ld b,a
        ld c,(hl)
        inc hl
        ld a,(hl)
        inc hl
        push hl
        ld h,a
        ld l,c
        push bc
        call setr
        pop bc
        push bc
        ld c,VDATA
        ld hl,zbuf
        inir
        call .to
        pop bc
        ld a,b
        add a,e
        ld e,a
        jr nc,.same
        inc d
.same:  ld c,VDATA
        ld hl,zbuf
        otir
        pop hl
        jr .next
.to:    ex de,hl
        call setw
        ex de,hl
        ret
; the letters of the moving line, always at the same place
letters:
        call .some
        ld hl,z_lets2
        ld de,(LETS+PLETN)*32
        jp unz
.some:  ld hl,z_lets            ; those that the plasma needs
        ld de,LETS*32
        jp unz
silence:
        ld b,14
.l:     ld a,b
        dec a
        out (AYREG),a
        cp 7
        ld a,&3F
        jr z,.m
        xor a
.m:     out (AYVAL),a
        djnz .l
        ret
dark:   ld a,&60                ; picture off, everything black, no sprites
        ld c,0
        call vreg
        in a,(VCTRL)
        ld bc,&1010
.p:     xor a
        call vreg
        inc c
        djnz .p
        ld c,1
        call vreg
        ld c,R_HS
        call vreg
        inc c
        call vreg
        ld c,R_SPR
        ld a,&7F
        call vreg
        ld hl,SPRTAB
        call setw
        ld a,&D0
        out (VDATA),a
        ret
; CY = ESC, NZ = on to the next one: the music says when, or the space bar
keys:   ld a,1
        out (KBD),a
        in a,(KBD)
        bit 5,a
        scf
        ret z
        ld hl,(clock)
        inc hl
        ld (clock),hl
        ld a,(mbar)
        rrca
        rrca
        rrca
        rrca
        and 15
        ld hl,which
        cp (hl)
        jr nz,.next
        ld a,9
        out (KBD),a
        in a,(KBD)
        cpl
        and 1
        ld hl,held
        jr nz,.down
        ld (hl),a
        ret                     ; Z, NC
.down:  ld a,(hl)
        ld (hl),1
        xor 1
        ret                     ; NZ only when it has just gone down; NC
.next:  or 1
        ret
; Black, while the next pictures are unpacked. Only the music goes on
newpart:
        di
        ld hl,i_load
        ld (VEC),hl
        ld c,R_LINE
        ld a,255
        call vreg
        call dark
        ld hl,0
        ld (clock),hl
        ld (scroll),hl          ; and half
        dec l
        ld a,l
        ld (lastcol),a
        ld l,h                  ; the pictures begin at 0
        jp setw
i_load: push af
        push bc
        push de
        push hl
        in a,(VCTRL)
        call music
        pop hl
        pop de
        pop bc
        pop af
        ei
        ret

; ---------------------------------------------------------------------------
;  Music. All thinking has been done: a row is six frames, ready for the chip
; ---------------------------------------------------------------------------
m_seek: ld a,1                  ; the bar in (mbar) begins at the next frame
        ld (mtick),a
        ld a,15
        ld (mrow),a
        ld a,(mbar)
        dec a
        and 63
        ld (mbar),a
        ld a,47
        ld (beat),a
        ret
music:  ld hl,beat              ; 0 to 47: two beats
        inc (hl)
        ld a,(hl)
        cp 48
        jr c,.beat
        ld (hl),0
        inc hl
        inc (hl)                ; how many of them
.beat:  ld hl,mtick
        dec (hl)
        jr nz,.play
        ld (hl),6
        inc hl
        ld a,(hl)               ; the next row, and the next bar
        inc a
        and 15
        ld (hl),a
        jr nz,.row
        ld a,(mbar)
        inc a
        and 63
        ld (mbar),a
        ld e,a
        add a,a
        add a,e
        ld e,a
        ld d,0
        ld hl,m_song
        add hl,de
        ld de,mpat
        ldi
        ldi
        ldi
.row:   ld a,(mrow)
        ld c,a
        ld a,(mpat)
        call .which
        ld l,a                  ; voice A: 24 bytes to a row
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        ld d,h
        ld e,l
        add hl,hl
        add hl,de
        ld de,m_a
        add hl,de
        ld (mptr),hl
        ld a,(mpat+1)
        call .eighteen
        ld de,m_b
        add hl,de
        ld (mptr+2),hl
        ld a,(mpat+2)
        call .eighteen
        ld de,m_c
        add hl,de
        ld (mptr+4),hl
.play:  ld c,AYVAL
        ld hl,(mptr)
        xor a
        out (AYREG),a
        outi
        inc a
        out (AYREG),a
        ld d,(hl)
        outi
        ld e,(hl)
        inc hl
        ld a,6
        out (AYREG),a
        outi
        ld (mptr),hl
        ld a,8
        out (AYREG),a
        ld a,d
        rrca
        rrca
        rrca
        rrca
        and 15
        out (AYVAL),a
        ld hl,(mptr+2)
        ld a,2
        out (AYREG),a
        outi
        inc a
        out (AYREG),a
        ld d,(hl)
        outi
        ld a,(hl)
        or e
        ld e,a
        inc hl
        ld (mptr+2),hl
        ld a,9
        out (AYREG),a
        ld a,d
        rrca
        rrca
        rrca
        rrca
        and 15
        out (AYVAL),a
        ld hl,(mptr+4)
        ld a,4
        out (AYREG),a
        outi
        inc a
        out (AYREG),a
        ld d,(hl)
        outi
        ld a,(hl)
        or e
        ld e,a
        inc hl
        ld (mptr+4),hl
        ld a,10
        out (AYREG),a
        ld a,d
        rrca
        rrca
        rrca
        rrca
        and 15
        out (AYVAL),a
        ld a,7
        out (AYREG),a
        ld a,e
        out (AYVAL),a
        ret
.which: ld l,a                  ; row C of bar A
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        ld a,l
        or c
        ld l,a
        ld de,m_bars
        add hl,de
        ld a,(hl)
        ret
.eighteen:
        call .which
        ld l,a
        ld h,0
        add hl,hl
        ld d,h
        ld e,l
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,de
        ret

; ---------------------------------------------------------------------------
;  The moving line, two dots a frame: a new column of tiles behind the edge.
;  (textrow) says where in the map it is
; ---------------------------------------------------------------------------
t_begin: ld (textrow),de        ; HL = the text
        ld (textat),hl
        ld (textbeg),hl
        ret
t_scroll:
        ld a,(scroll)
        add a,2
        ld (scroll),a
t_column:
        ld a,(scroll)
        rrca
        rrca
        rrca
        and 31                  ; half of it is on the left as well, but there
        ld hl,lastcol           ; something covers eight dots
        cp (hl)
        ret z
        ld (hl),a
        add a,a
        ld (column),a
        ld hl,(textat)
        ld a,(hl)
        inc a
        jr nz,.some
        ld hl,(textbeg)
.some:  ld a,(hl)
        ld e,a
        ld a,(half)
        xor 1
        ld (half),a
        jr nz,.first
        inc hl
.first: ld (textat),hl
        ld l,e                  ; eight bytes to a letter
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        ld de,t_lets
        add hl,de
        ld a,(half)
        or a
        jr nz,.left
        inc hl
        inc hl
.left:  ex de,hl
        ld hl,(textrow)
        ld a,(column)
        or l
        ld l,a
        call .two
        ld hl,(textrow)
        ld a,(column)
        or l
        or 64
        ld l,a
        inc de
        inc de
.two:   call setw
        ld a,(de)
        inc de
        out (VDATA),a
        ld a,(de)
        inc de
        out (VDATA),a
        ret

; ===========================================================================
;  1. PLASMA. Nine palette registers are nine columns of light, and the tiles
;  mix the dots between them. Every four lines all nine get a new colour,
;  while the picture is being drawn: each OUT comes just after the beam has
;  left the old colour for the last time, and just before it meets the new one.
; ===========================================================================
plasma: call newpart
        ld hl,z_plas0           ; the letters lie in the middle of the others
        ld de,0
        call unz
        call letters.some
        ld hl,z_plas1
        ld de,(LETS+PLETN)*32
        call unz
        ld hl,z_pmap
        ld de,&3800
        call unz
        ld hl,z_cover           ; two black sprites at the ends of the line
        ld de,444*32
        call unz
        ld hl,p_spr
        ld de,SPRTAB
        call unz
        ld hl,x_plasma
        ld de,&3D80
        call t_begin
        ld c,R_NAMES
        ld a,&38
        call vreg
        di
        ld hl,i_halt
        ld (VEC),hl
        ld a,&65                ; tiles, picture on, both interrupts
        ld c,0
        call vreg
        ei
.frame: ld a,255                ; to the end of the picture
        ld c,R_LINE
        call vreg
        halt
        ld c,R_HS
        xor a
        call vreg
        call music
        call keys
        ret c
        ret nz
        call t_scroll
        call p_letters
        call p_waves            ; where each of the 48 rows begins
        call p_first            ; the first is there before the picture
        ld (spkeep),sp
        ld sp,rows+2            ; the stack is the table; what an interrupt
        ld d,road/256           ; leaves in it has been read already
        ld a,2
        ex af,af'
; A row: every column looks nine steps further along the same wave. The colours
; go into the instructions below.
.row:   pop hl
        ld b,h
        ld h,waves/256
        ld a,(hl)
        add a,b
        ld e,a
        ld a,(de)
        ld (.c0+1),a
        inc h
        ld a,(hl)
        add a,b
        ld e,a
        ld a,(de)
        ld (.c1+1),a
        inc h
        ld a,(hl)
        add a,b
        ld e,a
        ld a,(de)
        ld (.c2+1),a
        inc h
        ld a,(hl)
        add a,b
        ld e,a
        ld a,(de)
        ld (.c3+1),a
        inc h
        ld a,(hl)
        add a,b
        ld e,a
        ld a,(de)
        ld (.c4+1),a
        inc h
        ld a,(hl)
        add a,b
        ld e,a
        ld a,(de)
        ld (.c5+1),a
        inc h
        ld a,(hl)
        add a,b
        ld e,a
        ld a,(de)
        ld (.c6+1),a
        inc h
        ld a,(hl)
        add a,b
        ld e,a
        ld a,(de)
        ld (.c7+1),a
        inc h
        ld a,(hl)
        add a,b
        ld e,a
        ld a,(de)
        ld (.c8+1),a
        ld a,R_LINE
        out (VREG),a
        ex af,af'
        out (VVAL),a
        add a,4
        ex af,af'
        halt                    ; the end of the last line but one
        nop                     ; 40 T-states: the beam is still in the way
        nop
        nop
        ld a,(hl)
        ld a,(hl)
        ld a,(hl)
        ld a,(hl)
        ld a,17
        out (VREG),a
.c0:    ld a,0
        out (VVAL),a
        ld a,18
        out (VREG),a
.c1:    ld a,0
        out (VVAL),a
        ld a,19
        out (VREG),a
.c2:    ld a,0
        out (VVAL),a
        ld a,20
        out (VREG),a
.c3:    ld a,0
        out (VVAL),a
        ld a,21
        out (VREG),a
.c4:    ld a,0
        out (VVAL),a
        ld a,22
        out (VREG),a
.c5:    ld a,0
        out (VVAL),a
        ld a,23
        out (VREG),a
.c6:    ld a,0
        out (VVAL),a
        ld a,24
        out (VREG),a
.c7:    ld a,0
        out (VVAL),a
        ld a,25
        out (VREG),a
.c8:    ld a,0
        out (VVAL),a
        ex af,af'
        cp 174
        jp z,.done
        ex af,af'
        jp .row
.done:  ld sp,(spkeep)          ; below it the moving line
        ld a,R_LINE
        out (VREG),a
        ld a,175
        out (VVAL),a
        ld a,R_HS
        out (VREG),a
        halt
        ld a,(scroll)
        out (VVAL),a
        ld a,17                 ; black, for its shadow and the covers
        out (VREG),a
        xor a
        out (VVAL),a
        jp .frame
p_spr:  db 9,175,0,444 - 256,1,175,240,444 - 256,1,&D0,0

p_first:
        ld hl,(rows)
        ld b,h
        ld h,waves/256
        ld d,road/256
        ld c,17
.l:     ld a,(hl)
        add a,b
        ld e,a
        ld a,(de)
        call vreg
        inc h
        inc c
        ld a,c
        cp 26
        jr nz,.l
        ret

p_waves:
        ld a,(t1)
        inc a
        ld (t1),a
        ld a,(t2)
        sub 2
        ld (t2),a
        ld a,(t3)
        add a,3
        ld (t3),a
        ld ix,rows
        ld h,sine/256
        ld a,(t1)
        ld c,a
        ld a,(t2)
        ld e,a
        ld a,(t3)
        ld d,a
        ld b,44
.l:     ld l,c                  ; the row begins here in the wave ...
        ld a,(hl)
        sra a
        add a,d
        ld (ix+0),a
        ld l,e                  ; ... and this much further on the road
        ld a,(hl)
        sra a
        add a,d
        ld (ix+1),a
        inc ix
        inc ix
        ld a,c
        add a,3
        ld c,a
        ld a,e
        add a,5
        ld e,a
        djnz .l
        ret
; A shine goes over the chrome
p_letters:
        ld a,(clock)
        rrca
        rrca
        and 63
        ld hl,p_shine
        ld e,a
        ld d,0
        add hl,de
        ld bc,&051A
.l:     ld a,c
        out (VREG),a
        ld a,(hl)
        inc hl
        out (VVAL),a
        inc c
        djnz .l
        ld a,31
        out (VREG),a
        ld a,&3F
        out (VVAL),a
        ret
p_shine: db &3F,&2F,&1B,&16,&01, &3F,&3F,&2F,&1B,&16,&01
        ds 0
p_rest: db &15,&2A,&3F,&2A,&15,&01,&16,&1B,&2F,&3F,&2F,&1B,&16,&01,&15,&2A,&3F,&2A,&15,&01,&16,&1B,&2F,&3F,&2F,&1B,&16,&01
        db &15,&2A,&3F,&2A,&15,&01,&16,&1B,&2F,&3F,&2F,&1B,&16,&01,&15,&2A,&3F,&2A,&15,&01,&16,&1B,&2F,&3F,&2F,&1B,&16,&01,&15,&2A,&3F

; ===========================================================================
;  2. TOWERS. The map holds one tower in 256 positions, one to a line. IRIS
;  adds the scroll to the line it is on; give it a new scroll on every line and
;  every line shows another position. Three registers in the 96 T-states
;  between two lines, with nothing left over.
; ===========================================================================
LB      equ &F100               ; for every line: sideways, downwards
towers: call newpart
        ld hl,z_towers
        ld de,0
        call unz
        call letters
        ld hl,z_tmap
        ld de,&3000
        call unz
        ld hl,&3800
        call setw
        ld b,0                  ; the second map: empty
.e:     ld a,T_BLANK
        out (VDATA),a
        xor a
        out (VDATA),a
        djnz .e
        ld c,R_NAMES
        ld a,&30
        call vreg
        ld hl,t_pots
        ld bc,&0F11
.p:     ld a,(hl)
        inc hl
        call vreg
        inc c
        djnz .p
        ld hl,x_towers
        ld de,&3800
        call t_begin
        call t_lines
        di
        ld hl,i_halt
        ld (VEC),hl
        ld a,&6D                ; tiles, and the left column in the border colour
        ld c,0
        call vreg
        ei
.frame: xor a
        ld c,R_LINE             ; line 0 sets the clock for all the others
        call vreg
        halt                    ; the end of the picture
        call music
        call keys
        ret c
        ret nz
        call t_scroll
        call t_lines
        ld a,R_NAMES
        out (VREG),a
        ld a,&30
        out (VVAL),a
        ld hl,LB
        ld c,VVAL
        ld a,R_HS
        out (VREG),a
        outi
        ld a,R_VS
        out (VREG),a
        outi
        inc hl                  ; line 1 is the same as line 0
        inc hl
        ld a,(clock)
        ld e,a
        ld d,sky/256
        ld a,16
        out (VREG),a            ; black until line 2, or the border above
        inc e                   ; would flash along
        inc e
        ld a,(de)
        ld iyl,170
        halt                    ; the end of line 0
        di
        ld b,T_WAIT
.sync:  djnz .sync
        ds T_NOPS,0
; from here on every instruction has its place: 224 T-states a line
.line:  out (VVAL),a            ; the sky, when the border on the right is over
        ld a,R_HS
        out (VREG),a
        outi
        ld a,R_VS
        out (VREG),a
        outi                    ; 79: just in time for the next line
        ld a,16
        out (VREG),a
        ld b,6
.w:     djnz .w                 ; 80
        ld a,0
        ld a,0
        nop
        inc e
        ld a,(de)
        dec iyl
        jp nz,.line
; the bottom: another map, for the letters
        ld a,R_NAMES
        out (VREG),a
        ld a,&38
        out (VVAL),a
        ld a,R_VS
        out (VREG),a
        ld a,84                 ; line 172 is row 0
        out (VVAL),a            ; 72
        ld a,16
        out (VREG),a
        ld de,t_floor
        ld b,9
.v:     djnz .v                 ; the first line of a letter is empty
        ld a,(de)
        inc de
        out (VVAL),a
        ld a,R_HS
        out (VREG),a
        ld a,(scroll)
        out (VVAL),a
        ld a,16
        out (VREG),a
        ld b,11
.u:     djnz .u
        ld c,17                 ; stop before line 192: a HALT must be waiting there
.f:     ld a,(de)
        inc de
        out (VVAL),a
        ld b,13
.g:     djnz .g
        ld a,(hl)
        nop
        nop
        dec c
        jp nz,.f
        in a,(VCTRL)            ; line 191: line 0 has rung long ago, forget it
        ei
        jp .frame

; What every line will show. Two waves, so that it winds up and lets go.
t_lines:
        ld a,(t1)
        add a,2
        ld (t1),a
        ld c,a
        ld a,(t2)
        dec a
        ld (t2),a
        ld b,a
        ld de,LB
        ld a,(clock)
        neg
        ld ixh,a                ; IRIS adds the line itself: take it off again
        ld iyl,172
.l:     ld l,c
        ld h,t_sway/256
        ld a,(hl)
        ld (de),a               ; sideways
        inc de
        dec h                   ; the sine is the page before
        ld a,(hl)
        ld l,b
        add a,(hl)
        sub ixh
        ld (de),a               ; which position of the tower
        inc de
        inc ixh
        inc c
        inc b
        dec iyl
        jp nz,.l
        ret

t_pots: db &00,&01,&06,&1B,&2F, &10,&20,&30,&35,&39, &3F, &3F,&3D,&38,&3F
t_floor: db &15,&10,&10,&01,&01,&01,&02,&01,&02,&02,&02,&02,&02,&01,&02,&01,&01,&00

; ===========================================================================
;  3. TUNNEL. The map is the picture: a tile is a pair of blocks, and there is
;  one for every pair of colours. A tile is eight lines high, but the scroll
;  goes four further every four lines, so a row of the map takes four lines.
;  Two maps, one to look at and one to work on.
; ===========================================================================
tunnel: call newpart
        ld b,0                  ; every pair of colours
.pair:  ld a,b
        cpl
        inc a
        ld c,a
        and &F0
        ld d,a
        rrca
        rrca
        rrca
        rrca
        or d
        ld d,a
        ld a,c
        and 15
        ld e,a
        add a,a
        add a,a
        add a,a
        add a,a
        or e
        ld e,a
        ld c,8
.eight: ld a,d
        out (VDATA),a
        out (VDATA),a
        ld a,e
        out (VDATA),a
        out (VDATA),a
        dec c
        jr nz,.eight
        djnz .pair
        ld bc,&1800             ; three maps, empty (tile 0 is black)
.clear: xor a
        out (VDATA),a
        dec bc
        ld a,b
        or c
        jr nz,.clear
        ld hl,z_font0
        ld de,&3800
        call unz
        ld hl,z_font1
        ld de,476*32
        call unz
        ld hl,z_ctext           ; the writing above, row 17 of map 2
        ld de,&3440
        call unz
        ld hl,z_hole            ; the end of the tunnel, a sprite of double size
        ld de,472*32
        call unz
        ld hl,c_spr
        ld de,SPRTAB
        call unz
        ld hl,x_tunnel
        ld (textat),hl
        ld (textbeg),hl
        ld hl,c_pots
        ld bc,&0F11
.p:     ld a,(hl)
        inc hl
        call vreg
        inc c
        djnz .p
        di
        ld hl,i_rows
        ld (VEC),hl
        xor a
        ld (shown),a
        ld (ready),a
        ld (i_when+1),a
        dec a
        ld c,R_LINE
        call vreg
        ld a,&75                ; big sprites as well
        ld c,0
        call vreg
        ei
.frame: call c_draw
        ld a,1
        ld (ready),a
.wait:  ld a,(ready)            ; the interrupt shows it at the end of a picture
        or a
        jr nz,.wait
        call c_column
        call keys
        ret c
        jr z,.frame
        ret
c_spr:  db 5,200,0,472 - 256,1,&D0,0
; The small writing below goes one dot a frame
c_column:
        ld a,(scroll)
        rrca
        rrca
        rrca
        and 31
        ld hl,lastcol
        cp (hl)
        ret z
        ld (hl),a
        add a,a
        add a,&40               ; row 21 of map 2
        ld e,a
        ld hl,(textat)
        ld a,(hl)
        inc a
        jr nz,.some
        ld hl,(textbeg)
.some:  ld d,(hl)
        inc hl
        ld (textat),hl
        ld h,&35
        ld l,e
        call setw
        ld a,d
        add a,&C0               ; tile 448 and on
        out (VDATA),a
        ld a,1
        out (VDATA),a
        ret
c_pots: db &01,&10,&20,&24,&34,&39,&3E,&3F,&01,&02,&06,&0B,&0F,&2F,&3F

;  The interrupt every four lines has to be short: there are eighty of them to
;  a picture. The scroll is always the line and a fixed number, and register 8
;  stays chosen in between.
i_rows: push af
        in a,(VCTRL)
        rlca
        jr c,i_end
i_at:   ld a,0                  ; the line it was set for
        add a,4
        ld (i_at+1),a
        out (VVAL),a            ; the next one
i_when: cp 0
        jr z,i_event
        ld a,R_VS
        out (VREG),a
        ld a,(i_at+1)
i_off:  add a,0
        out (VVAL),a
        ld a,R_LINE
        out (VREG),a
        pop af
        ei
        ret
; the other map, or the end of the picture
i_event: push hl
        ld hl,(evptr)
        ld a,R_NAMES
        out (VREG),a
        ld a,(hl)
        out (VVAL),a
        inc hl
        ld a,(hl)
        ld (i_when+1),a
        inc hl
        ld a,R_VS
        out (VREG),a
        ld a,(i_at+1)
        add a,(hl)
        out (VVAL),a
        inc hl
        ld (evptr),hl
        cp 244                  ; the writing below: nothing more to come
        ld a,R_LINE
        out (VREG),a
        jr nz,.on
        ld a,255
        out (VVAL),a
        ld a,R_HS               ; the line of writing moves
        out (VREG),a
        ld a,(scroll)
        out (VVAL),a
        xor a                   ; and eight dots on the left are covered
        out (VREG),a
        ld a,&7D
        out (VVAL),a
        ld a,R_LINE
        out (VREG),a
.on:    pop hl
        pop af
        ei
        ret
i_end:  push hl
        push bc
        push de
        call music
        ld hl,scroll
        inc (hl)
        ld c,0
        ld a,&75
        call vreg
        ld c,R_HS
        xor a
        call vreg
        ld a,(ready)
        or a
        jr z,.same
        xor a
        ld (ready),a
        ld a,(shown)
        xor 1
        ld (shown),a
        ld hl,SPRTAB            ; the dark at the end goes along with the bend
        call setw
        ld a,(holey)
        out (VDATA),a
        ld a,(holex)
        out (VDATA),a
.same:  ld hl,c_show0
        ld a,(shown)
        or a
        jr nz,.this
        ld hl,c_show1
.this:  ld a,(hl)
        inc hl
        ld (i_when+1),a
        ld a,(hl)
        inc hl
        ld (i_off+1),a
        ld (evptr),hl
        ld c,R_VS               ; line 0 to 15: the writing
        ld a,132
        call vreg
        ld c,R_NAMES
        ld a,&30
        call vreg
        ld a,14                 ; and from line 16 on the tunnel
        ld (i_at+1),a
        ld c,R_LINE
        call vreg
        pop de
        pop bc
        pop hl
        pop af
        ei
        ret

; Work out a picture on the map that is not to be seen
c_draw: ld a,(t1)
        add a,2
        ld (t1),a
        ld l,a
        ld h,sine/256
        ld a,(hl)               ; the bend: we look at a part of the table
        sra a
        sra a
        sra a
        sra a
        add a,8                 ; 0 to 15 blocks to the right
        ld e,a
        neg
        add a,CW/2
        add a,a
        add a,a
        sub 16
        ld (holex),a
        ld a,(t2)
        add a,3
        ld (t2),a
        ld l,a
        ld a,(hl)
        sra a
        sra a
        sra a
        sra a
        sra a
        add a,5                 ; 1 to 8 blocks down
        ld b,a
        neg
        add a,CH/2+4
        add a,a
        add a,a
        sub 17
        ld (holey),a
        ld d,0
        ld hl,far
        add hl,de
.down:  ld a,l
        add a,CW
        call c_next
        djnz .down
        ld a,(t3)
        add a,33                ; two steps on, one round
        ld (t3),a
        ld c,a
        push hl
        ld hl,&2000             ; map 0 from row 0, or map 1 from row 8
        ld a,(shown)
        or a
        jr z,.zero
        ld hl,&2A00
.zero:  call setw
        pop hl
        ld b,TROWS
.row:   push bc
        ld d,wall_l/256
        call c_pairs
        ld a,l
        add a,CW-64
        cp 240
        jr c,.same
        sub 240
        inc h
.same:  ld l,a
        pop bc
        djnz .row
        ret
c_next: cp 240                  ; three rows of the table to a page, so that
        jr c,.same              ; INC L will do within a row
        sub 240
        inc h
.same:  ld l,a
        ret
c_pairs:
INCLUDE "pairs.inc"
        ret

INCLUDE "solid.asm"
INCLUDE "data.inc"
INCLUDE "show.inc"

; ---------------------------------------------------------------------------
rows    equ &F000               ; 48 x 2: where a row of plasma begins
V       equ &F080
oldsp   equ V
oldi    equ V+2
which   equ V+3
clock   equ V+4
held    equ V+6
atline  equ V+7
t1      equ V+8
t2      equ V+9
t3      equ V+10
textat  equ V+11
scroll  equ V+13
half    equ V+14
column  equ V+15
shown   equ V+16
ready   equ V+17
evptr   equ V+18
holex   equ V+22
holey   equ V+23
spkeep  equ V+20
oldrom  equ V+24
lastcol equ V+25
textrow equ V+26
textbeg equ V+28
beat    equ V+30                ; and how many
beats   equ V+31
mtick   equ V+32
mrow    equ V+33
mbar    equ V+34
mpat    equ V+35
mptr    equ V+38
fcount  equ V+44
mat     equ &F0C0               ; x, y, z and light of the three axes
vtx     equ &F0D0               ; twelve corners
turn    equ V+45
swaying equ V+47
zbuf    equ &F260
evlist  equ &F300
sprites equ &F400
T_WAIT  equ 13
T_NOPS  equ 3
