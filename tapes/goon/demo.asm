; ===========================================================================
;  OH, GO ON THEN                                            Roarrr!!, 2025
;
;  A valley that is worked out while you fly through it. 64 columns, 18 steps
;  into the distance, 32 rows of four lines. A cell is half a tile, and all 256
;  pairs of colours are in the video RAM, so a picture is 1024 numbers.
;  The water has no colour: you see the sky through it, upside down.
; ===========================================================================
VDATA   equ &10
VCTRL   equ &11
VREG    equ &12
VVAL    equ &13
KBD     equ &20
AYREG   equ &30
AYVAL   equ &31
SPRTAB  equ &3F80
NAMEA   equ &2000
SKYTAB  equ &3000
MAP     equ &8000               ; 128 rows of 256: height * 8 + kind
BUF     equ &7800
PHOTO   equ &7000
VEC     equ &7DFD
STACK   equ &7DF0

        include "data.inc"
        org &5000
        jr start                ; CALL &5000: everything is in its place
; CALL &5002, from the loader. The disc drive uses the RAM behind the ROM up to
; &1DFF itself, so that part of the tables has waited in the video RAM
        di
        xor a
        out (VCTRL),a
        out (VCTRL),a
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
        out (0),a               ; RAM everywhere
        ld sp,STACK
        ld hl,&7C00             ; IM 2: 257 times &7D
        ld de,&7C01
        ld (hl),&7D
        ld bc,256
        ldir
        ld a,&C3
        ld (&7D7D),a
        ld hl,irq
        ld (&7D7E),hl
        ld a,&7C
        ld i,a
        im 2
        call video
        ld hl,0
        ld (camx),hl
        ld (camy),hl
        ld (pics),hl
        ld a,(riv)
        ld (camx+1),a
        xor a
        ld (back),a
        ld (lap),a
        ld (ready),a
        ld (aside),a
        ld (shown),a
        ld (sky_n),a
        dec a
        ld (bar_was),a
        ld a,34
        ld (pline),a
        xor a
        call silence
        ld a,INTRO
        ld (mbar),a
        call m_seek
        ei
        call intro
loop:   call events
        call fade
        call setsky
        call steer
        call paint
        call curtain
        call send
        call gull
        ld hl,(pics)
        inc hl
        ld (pics),hl
        ld a,1
        out (KBD),a
        in a,(KBD)
        bit 5,a                 ; ESC
        jp nz,loop
quit:   di
        ld a,&20                ; no picture until MODE 0, but BASIC needs its fifty
                                ; interrupts a second
        ld c,0
        call vreg
        in a,(VCTRL)
        call silence
        in a,(&80)              ; a drive that still hums may finish its note
        inc a
        jr z,.nodrv
.hums:  in a,(&80)
        rra
        jr c,.hums
.nodrv: ld a,(oldrom)
        out (0),a
        ld hl,&4080
        ld c,16
.pal:   ld a,(hl)
        inc hl
        call vreg
        inc c
        bit 5,c
        jr z,.pal
        ld a,255
        ld c,8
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

; ---- IRIS ------------------------------------------------------------------
vreg:   push af
        ld a,c
        out (VREG),a
        pop af
        out (VVAL),a
        ret
setw:   di
        ld a,l
        out (VCTRL),a
        ld a,h
        or &40
        out (VCTRL),a
        ei
        ret
setwq:  ld a,l                  ; while interrupts are off
        out (VCTRL),a
        ld a,h
        or &40
        out (VCTRL),a
        ret
video:  ld a,1                  ; mode 1, picture off
        ld c,0
        call vreg
        ld hl,0                 ; the 256 pairs: left four dots, right four dots.
        call setwq
        ld e,0                  ; Colour 0 is 0 and 15 on lines in turn
.pair:  ld b,4
.rows:  ld a,e
        call .two
        ld a,e
        call .zero
        call .two
        djnz .rows
        inc e
        jr nz,.pair
        ld hl,NAMEA             ; both pictures empty, and the sky above them
        call setwq
        ld bc,&0900
.clr:   ld a,&BB                ; black, the curtain
        out (VDATA),a
        ld a,0
        nop
        out (VDATA),a
        dec bc
        ld a,b
        or c
        jr nz,.clr
        ld hl,SPRTAB
        call setwq
        ld a,&D0
        out (VDATA),a
        ld hl,GULL*32           ; 384 bytes; the letters come behind them
        call setwq
        ld hl,gulls
        ld bc,VDATA
        otir
        ld b,128
        otir
        ld hl,font              ; the letters: colour 7, on 0 and 15 in turn
        ld de,768
.let:   ld c,(hl)
        inc hl
        ld b,4
.dots:  xor a
        bit 0,e                 ; E counts down from 0: even is the first line
        jr z,.even
        ld a,&FF
.even:  sla c
        jr nc,.d1
        and &0F
        or &70
.d1:    sla c
        jr nc,.d2
        and &F0
        or &07
.d2:    out (VDATA),a
        djnz .dots
        dec de
        ld a,d
        or e
        jr nz,.let
        ld hl,regs
.reg:   ld a,(hl)
        inc hl
        cp 255
        ret z
        ld c,a
        ld a,(hl)
        inc hl
        call vreg
        jr .reg
.two:   push af                 ; A = left nibble and right nibble
        and &F0
        ld d,a
        rrca
        rrca
        rrca
        rrca
        or d
        out (VDATA),a
        out (VDATA),a
        pop af
        and 15
        ld d,a
        rlca
        rlca
        rlca
        rlca
        or d
        out (VDATA),a
        out (VDATA),a
        ret
.zero:  ld d,a                  ; nibbles of 0 become 15
        and &F0
        ld a,d
        jr nz,.l
        or &F0
.l:     ld d,a
        and 15
        ld a,d
        ret nz
        or 15
        ret

; ---- the television --------------------------------------------------------
; Every four lines: the next row of the picture, and the two colours of the sky.
; They are changed while the beam goes back.
irq:    push af
        push bc
        push hl
        in a,(VCTRL)
        rla
        jr c,.frame
        ld hl,(evp)
        ld c,VVAL
        ld a,8
        out (VREG),a
        outi                    ; the line of the next one
        ld a,2
        out (VREG),a
        outi
        ld a,7
        out (VREG),a
        outi
        ld a,16
        out (VREG),a
        ld b,1                  ; wait for the end of the line
.w:     djnz .w
        nop
        nop
        outi
        ld a,31
        out (VREG),a
        outi
        ld (evp),hl
        pop hl
        pop bc
        pop af
        ei
        ret
.frame: push de
        push ix
        ld a,(ready)            ; is there a new picture?
        or a
        jr z,.same
        xor a
        ld (ready),a
        ld a,(back)             ; what was behind is now in front
        xor 8
        ld (back),a
        ld hl,ev+EVLAND+1
        ld de,5
        xor 8
        add a,NAMEA/256
        rrca
        rrca
        rrca
        rrca
        rrca
        rrca
        rrca
        rrca
        ld b,32
.names: ld (hl),a
        add hl,de
        djnz .names
.same:  ld hl,ev
        ld c,VVAL
        ld a,8
        out (VREG),a
        outi
        ld a,2
        out (VREG),a
        outi
        ld a,7
        out (VREG),a
        outi
        push hl
        ld hl,frames
        inc (hl)
        call band
        call sky
        pop hl
        ld c,VVAL
        ld a,16
        out (VREG),a
        outi
        ld a,31
        out (VREG),a
        outi
        ld (evp),hl
        pop ix
        pop de
        pop hl
        pop bc
        pop af
        ei
        ret

; Every frame the 48 pairs of the sky are copied. (sky_at) = which of the skies
sky:    ld hl,(sky_at)
        ld de,ev+3
        ld b,48
.band:  ld a,(hl)
        ld (de),a
        inc hl
        inc de
        ld a,(hl)
        ld (de),a
        inc hl
        inc de
        inc de
        inc de
        inc de
        djnz .band
        ret

; The gull: two sprites of twice the size, low over the water. It leans into
; the bend
gull:   ld hl,(pics)
        ld a,l
        and 3
        ld e,a
        ld d,0
        ld hl,flap
        add hl,de
        ld a,(hl)
        ld (gspr+2),a
        ld (gspr+6),a
        ld hl,(pics)
        ld a,l
        rrca
        and 7
        ld e,a
        ld hl,bob
        add hl,de
        ld a,(hl)
        add a,112
        ld b,a
        ld a,(lean)             ; one wing lower than the other
        ld c,a
        add a,b
        ld (gspr),a
        ld a,b
        sub c
        ld (gspr+4),a
        ld hl,SPRTAB
        call setw
        ld hl,gspr
        ld bc,9*256+VDATA
.o:     outi
        jr nz,.o
        ret
flap:   db GULL&255,(GULL+4)&255,(GULL+8)&255,(GULL+4)&255
bob:    db 0,1,2,3,3,2,1,0
gspr:   db 0,96,0,1, 0,128,0,3, &D0
lean:   db 0
sky_at: dw skies

; ---- the orchestra ---------------------------------------------------------
; The sound chip plays the tune. The FD-1 hums the bass: one SEEK and the
; controller steps the heads by itself, at one of its four speeds. The DP-1 is
; the drum: it prints what you saw when it came in, eight dots at a time
band:   call music
        ld a,(mtick)
        cp 6                    ; a new row has just begun
        jr nz,.no
        ld a,(mrow)
        and 7
        call z,hum
.no:    ld a,(mbar)
        cp PRINT1
        ret c
        cp CALM
        jr c,drum
        cp GREEN
        ret c
        jr drum

hum:    in a,(&80)
        inc a                   ; nobody there
        ret z
        ld a,(mbar)
        add a,a
        ld l,a
        ld a,(mrow)
        rrca
        rrca
        rrca
        and 1
        or l
        add a,a
        ld l,a
        ld h,0
        ld de,m_hum
        add hl,de
        ld b,(hl)               ; how fast
        inc hl
        ld c,(hl)               ; how many
        ld a,c
        or a
        ret z
        in a,(&80)              ; still busy? Then not
        rra
        ret c
        in a,(&81)              ; up if there is room, or else down
        ld e,a
        add a,c
        cp 80
        jr c,.go
        ld a,e
        sub c
        jr nc,.go
        xor a
.go:    out (&83),a
        ld a,&18                ; SEEK, the motor need not wait
        or b
        out (&80),a
        ret

; Every half bar is one line of forty cells in four strokes: long, short, short,
; long. A stroke is sent ahead, a few cells a frame; the CR at the right moment
; lets the needles go. The odd lines go from right to left. A stroke begins at a
; multiple of three cells, because that is four spaces
drum:   in a,(&50)
        rra
        ret c                   ; no printer
        ld a,(pline)
        cp 34
        ret nc                  ; it is finished
        ld a,(phase)
        or a
        jr z,.new
        dec a
        jp z,.cells
        ; everything has been sent: wait for the moment
        ld a,(mtick)
        cp 6
        ret nz
        ld a,(stroke)
        ld hl,when
        call .pick
        ld b,a
        ld a,(mrow)
        and 7
        cp b
        ret nz
        ld a,13
        call prt
        ld hl,stroke
        ld a,(hl)
        inc a
        and 3
        ld (hl),a
        jr nz,.again
        ld a,10                 ; the paper goes up one line
        call prt
        ld a,13
        call prt
        ld hl,pline
        inc (hl)
.again: xor a
        ld (phase),a
.new:   ld a,(pline)            ; where does this stroke begin?
        cp 31
        jp nc,sign
        rra
        ld hl,left_
        jr nc,.lr
        ld hl,right_
.lr:    ld a,(stroke)
        call .pick
        ld (cell),a
        ld c,a
        ld hl,longl
        ld a,(pline)
        rra
        jr nc,.len
        ld hl,longr
.len:   ld a,(stroke)
        call .pick
        ld (todo),a
        ld l,a                  ; cells of eight columns
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        ld a,c                  ; the margin, and 4/3 of the cells before it
        add a,a
        add a,a
        ld b,9
.third: inc b
        sub 3
        jr nc,.third
.sp:    ld a,32
        call prt
        djnz .sp
        ld a,27
        call prt
        ld a,75                 ; K
        call prt
        ld a,l
        call prt
        ld a,h
        call prt
        ld a,1
        ld (phase),a
        ret
.pick:  ld e,a
        ld d,0
        add hl,de
        ld a,(hl)
        ret
.cells: ld b,5
.one:   push bc
        ld a,(cell)             ; cell of the photograph, from column 12 on
        ld e,a
        inc a
        ld (cell),a
        ld a,e
        add a,12
        srl a
        push af
        ld e,a
        ld a,(pline)
        ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        ld d,PHOTO/256
        add hl,de
        pop af
        ld a,(hl)
        jr c,.right
        rrca
        rrca
        rrca
        rrca
.right: and 15
        jr nz,.solid
        ld a,(pline)            ; the sky: its own ink on every line
        add a,16
.solid: ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        ld de,inks
        add hl,de
        ld a,(todo)
        dec a
        ld (todo),a
        ld b,8
.b:     ld a,(hl)
        inc hl
        out (&50),a
        out (&51),a
        djnz .b
        pop bc
        ld a,(todo)
        or a
        jr z,.sent
        djnz .one
        ret
.sent:  ld a,2
        ld (phase),a
        ret
prt:    out (&50),a
        out (&51),a
        ret
sign:   ld hl,signed            ; and what is written below it
.c:     ld a,(hl)
        inc hl
        or a
        jr z,.e
        call prt
        jr .c
.e:     ld a,34
        ld (pline),a
        ret
shoot:  ld hl,BUF               ; the photograph
        ld de,PHOTO
        ld bc,1024
        ldir
        ld hl,gullcells         ; and yourself
.g:     ld a,(hl)
        inc hl
        ld e,a
        inc a
        jr z,.gx
        ld d,(hl)
        inc hl
        ld a,&66
        ld (de),a
        jr .g
.gx:    ld a,27
        call prt
        ld a,65                 ; A
        call prt
        ld a,8
        jp prt
when:   db 0,3,4,5
longl:  db 15,6,3,16
longr:  db 16,6,3,15
left_:  db 0,15,21,24
right_: db 24,18,15,0
signed: db 10,27,"A",12,"          OH, GO ON THEN     Roarrr!!, 2025",13,10,"          Your flight. For T.A.",13,10,12,0
pline:  db 34
phase:  db 0
stroke: db 0
todo:   db 0
cell:   db 0

m_seek: ld a,1                  ; the bar in (mbar) begins at the next frame
        ld (mtick),a
        ld a,15
        ld (mrow),a
        ld a,(mbar)
        dec a
        ld (mbar),a
        ret
music:  ld hl,mtick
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
        cp BARS                 ; after the show, and after the intro behind it
        jr z,.zero
        cp INTRO
        jr nz,.on
        ld a,(shown)            ; the first time the intro does come
        or a
        ld a,INTRO
        jr z,.on
.zero:  xor a
.on:    ld (mbar),a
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

mbar:   db 0
mtick:  db 0
mrow:   db 0
mpat:   ds 3
mptr:   ds 6

; What the bars bring. In the main loop, so a picture sooner or later
events: ld a,(mbar)
        ld hl,bar_was
        cp (hl)
        ret z
        ld (hl),a
        push af
        or a
        call z,opened
        pop af
        push af
        call words
        pop af
        cp PRINT1
        jr nz,.a
        call shoot              ; the printer comes in, and so does the third bit
        xor a
        ld (phase),a
        ld (stroke),a
        ld (pline),a
        ld a,1
        jr .sky
.a:     or a
        jr z,.sky
        ret
.sky:   ld (sky_n),a
        ret
; The words in the sky. A = the bar. Two lines, and what is there goes away. A
; bar with bit 7 is for who has no drive, with bit 6 for who has no printer
words:  ld c,a
        ld hl,texts
.find:  ld a,(hl)
        inc hl
        cp 255
        ret z
        ld b,a
        and &3F
        cp c
        jr nz,.skip
        ld a,b
        and &C0
        jr z,.this
        rla
        jr c,.nodrv
        in a,(&50)              ; no printer?
        rra
        jr c,.this
        jr .skip
.nodrv: in a,(&80)
        inc a
        jr z,.this
.skip:  ld b,2
.over:  ld a,(hl)
        inc hl
        or a
        jr nz,.over
        djnz .over
        jr .find
.this:  push hl
        ld hl,SKYTAB+64
        call wipe
        ld hl,SKYTAB+192
        call wipe
        pop hl
        ld de,SKYTAB+64
        call .line
        ld de,SKYTAB+192
        call .line
        jr .find
.line:  ld a,(hl)               ; how far from the left
        inc hl
        or a
        ret z
        add a,a
        add a,e
        ld e,a
        ex de,hl
        call setw
        ex de,hl
.c:     ld a,(hl)
        inc hl
        or a
        ret z
        add a,(LETTER-32)&255
        out (VDATA),a
        ld a,1                  ; all of them between 256 and 511
        nop
        out (VDATA),a
        jr .c
wipe:   call setw
        ld b,64
        xor a
.w:     out (VDATA),a
        djnz .w
        ret

; from the sunset to Tom's green, during the calm bars
fade:   ld a,(mbar)
        cp INTRO
        ret nc
        sub CALM
        ret c
        cp GREEN-CALM
        ld b,a
        ld a,17
        jr nc,.set
        ld a,b
        add a,a
        add a,a
        ld b,a
        ld a,(mrow)
        rrca
        rrca
        and 3
        add a,b
        inc a
.set:   ld (sky_n),a
        ret
setsky: ld a,(sky_n)            ; 96 bytes each
        ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        ld d,h
        ld e,l
        add hl,hl
        add hl,de
        ld de,skies
        add hl,de
        ld (sky_at),hl
        ret
bar_was: db 255
sky_n:  db 0
shown:  db 0

; ---- the intro ---------------------------------------------------------------
; Four bars. Everything is black, and the letters are holes in it: the sunset
; runs past behind them. Each one jumps up and lands on a beat
intro:  ld a,1
        out (KBD),a
        in a,(KBD)
        bit 5,a                 ; ESC
        jp z,.esc
        ld a,(frames)           ; the sunset: a row further every frame
        add a,a
.mod:   sub 96
        jr nc,.mod
        add a,96
        ld l,a
        ld h,0
        ld de,ribbon
        add hl,de
        ld (sky_at),hl
        ld a,(mbar)
        sub INTRO+3
        ret nc                  ; the last bar is for the curtain
        add a,3
        add a,a
        add a,a
        ld b,a                  ; B = the beat, C = how far in it, 0 to 23
        di
        ld a,(mrow)
        ld c,a
        ld a,(mtick)
        ld e,a
        ei
        ld a,c
        rrca
        rrca
        and 3
        add a,b
        ld b,a
        ld a,c
        and 3
        ld c,a
        add a,a
        add a,c
        add a,a
        add a,6
        sub e
        ld c,a
        push bc
        ld (savesp),sp          ; black
        ld sp,BUF+1024
        ld hl,&BBBB
        ld b,64
.blk:   push hl
        push hl
        push hl
        push hl
        push hl
        push hl
        push hl
        push hl
        djnz .blk
        ld sp,(savesp)
        pop bc
        ld a,b
        cp 8
        jr nc,.all
        ld e,0                  ; those that have landed
.there: ld a,e
        cp b
        jr z,.jump
        ld a,3
        call letter
        inc e
        jr .there
.jump:  ld a,c                  ; and the one that is on its way
        cp 10
        jr c,.show
        ld a,24
        sub c
        add a,a
        add a,3
        call letter
        jr .show
.all:   ld e,0                  ; the roar: a wave goes through them
.w:     ld a,c
        rrca
        rrca
        and 7
        add a,e
        and 7
        ld l,a
        ld h,0
        push de
        ld de,wave
        add hl,de
        pop de
        ld a,(hl)
        call letter
        inc e
        ld a,e
        cp 8
        jr nz,.w
.show:  call send
        jp intro
.esc:   pop hl
        jp quit
wave:   db 3,4,5,4,3,2,1,2
name:   db 0,12,24,0,0,0,36,36

; Letter E with its top at row A. A set bit is a hole
letter: push bc
        push de
        ld b,a
        add a,a                 ; row * 32 + letter * 4
        add a,a
        add a,a
        ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        ld a,e
        add a,a
        add a,a
        add a,l
        ld l,a
        ld a,h
        add a,BUF/256
        ld h,a
        push hl
        ld hl,name
        ld d,0
        add hl,de
        ld e,(hl)
        ld hl,shapes
        add hl,de
        ex de,hl
        pop hl
        ld c,12
.row:   ld a,b
        cp 32                   ; under the edge
        jr nc,.end
        push bc
        ld a,(de)
        inc de
        ld c,a
        ld b,4
.pair:  xor a
        rl c
        jr c,.a
        ld a,&B0
.a:     rl c
        jr c,.b
        or &0B
.b:     ld (hl),a
        inc hl
        djnz .pair
        ld bc,28
        add hl,bc
        pop bc
        inc b
        dec c
        jr nz,.row
.end:   pop de
        pop bc
        ret

; The last bar: it opens from the horizon, two rows up and two rows down for
; every step of the music
curtain:
        ld a,(mbar)
        cp INTRO
        ret c
        ld a,(mrow)
        ld c,a
        add a,a
        ld b,a
        ld a,13                 ; so many rows at the top are still black
        sub b
        jr c,.low
        ld hl,BUF
        push bc
        call black
        pop bc
.low:   ld a,b
        add a,14
        ld b,a                  ; from this row on
        ld a,32
        sub b
        jr c,.sky
        push af
        ld l,b
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        ld de,BUF
        add hl,de
        pop af
        push bc
        call black
        pop bc
.sky:   ld a,c                  ; and eight rows of whole tiles above
        sub 7
        ret c
        ret z
        ld b,a
        ld a,8
        sub b
        jr open
black:  or a                    ; A rows at HL
        ret z
.r:     ld b,32
.x:     ld (hl),&BB
        inc hl
        djnz .x
        dec a
        jr nz,.r
        ret
opened: inc a                   ; A was 0: the whole of the sky is free
        ld (shown),a
        xor a
open:   ld l,0                  ; from row A on
        rra
        rr l
        rra
        rr l
        add a,SKYTAB/256
        ld h,a
.r:     push hl
        call wipe
        pop hl
        ld de,64
        add hl,de
        ld a,h
        cp SKYTAB/256+2
        jr c,.r
        ret

; ---- where are we? ---------------------------------------------------------
; She follows the river by herself. The cursor keys take her aside; let go, and
; she comes back
steer:  ld a,9
        out (KBD),a
        in a,(KBD)
        ld c,a
        ld a,(aside)
        bit 3,c
        jr z,.left
        bit 4,c
        jr z,.right
        or a
        jr z,.set
        jp m,.right
.left:  cp -20
        jr z,.set
        dec a
        jr .set
.right: cp 20
        jr z,.set
        inc a
.set:   ld (aside),a
        ld hl,(camy)            ; on
        ld de,SPEED
        add hl,de
        ld a,h
        bit 7,a
        jr z,.lap
        res 7,h
        ld a,(lap)
        add a,64                ; the valley ends in the next one
        ld (lap),a
.lap:   ld (camy),hl
        ld a,h                  ; look for the river a little further on
        add a,3
        ld l,a
        ld h,riv/256
        res 7,l
        ld b,(hl)
        bit 7,a
        ld a,(lap)
        jr z,.here
        add a,64
.here:  add a,b
        ld b,a
        ld a,(aside)
        add a,b
        ld hl,(camx)
        sub h                   ; how far to the side
        ld e,a
        rlca
        sbc a,a
        ld d,a                  ; DE = distance, a quarter of it
        ex de,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,de
        ld (camx),hl
        ld a,d
        add a,a                 ; how hard we turn
        cp 5
        jr c,.sg
        cp -4
        jr nc,.sg
        rla
        ld a,4
        jr nc,.sg
        ld a,-4
.sg:    ld (lean),a
        ret

; ---- the valley ------------------------------------------------------------
paint:  ld (savesp),sp          ; an empty picture: sky. An interrupt may come
        ld sp,BUF+1024          ; in between, there is room below
        ld hl,0
        ld b,32
.clr:   push hl
        push hl
        push hl
        push hl
        push hl
        push hl
        push hl
        push hl
        push hl
        push hl
        push hl
        push hl
        push hl
        push hl
        push hl
        push hl
        djnz .clr
        ld sp,(savesp)
        ld a,32
        call bottoms            ; no column has anything yet
        ld ix,depths
.depth: ld a,(ix+0)             ; z
        or a
        ret z
        ld hl,(camy)
        add a,h
        or &80
        ld d,a                  ; D = row of the map
        ld a,(ix+1)
        ld (zone_l),a
        inc a
        ld (zone_r),a
        ld a,(ix+2)             ; C = the row of height 0
        ld (s_base),a
        ld c,a
        ld a,(ix+3)             ; H = page with the heights at this distance
        ld (s_page),a
        ld h,a
        exx
        ld e,(ix+4)
        ld d,(ix+5)
        ld l,(ix+6)             ; 32 columns to the left
        ld h,(ix+7)
        ld bc,(camx)
        add hl,bc
        exx
        call columns
        ld bc,8
        add ix,bc
        jr .depth

; A column has something to show. A = its top row, HL = where its code keeps the
; row above which it is free, IYL = place in the row, DE = the map. The colour
; goes in the left or the right half. Most of the time goes here
seen_l: ld b,a
        ld a,(hl)
        sub b                   ; so many rows
        ld (hl),b
        add a,a
        add a,a
        cpl
        ld (jump_l+1),a
        ld a,(de)
        ld l,a
        db &26
zone_l: db 0
        ld a,(hl)
        or a
        jr z,water_l             ; leave the sky
        ld e,a
        ld h,rowlo/256
        ld l,b
        ld a,(hl)
        inc h
        ld h,(hl)
        add a,iyl
        ld l,a
        ld bc,32
jump_l:  jp ladder
water_l: ld hl,(s_page)          ; page in L, base in the third byte
        ld h,l
        ld a,(s_base)
        ld c,a
        ret
seen_r: ld b,a
        ld a,(hl)
        sub b                   ; so many rows
        ld (hl),b
        add a,a
        add a,a
        cpl
        ld (jump_r+1),a
        ld a,(de)
        ld l,a
        db &26
zone_r: db 0
        ld a,(hl)
        or a
        jr z,water_r             ; leave the sky
        ld e,a
        ld h,rowlo/256
        ld l,b
        ld a,(hl)
        inc h
        ld h,(hl)
        add a,iyl
        ld l,a
        ld bc,32
jump_r:  jp ladder
water_r: ld hl,(s_page)          ; page in L, base in the third byte
        ld h,l
        ld a,(s_base)
        ld c,a
        ret
        ds (127-$&255)&255
ladder: REPT_LADDER
        db &26                  ; ld h: the page of the heights again
s_page: db 0
        db &0E                  ; ld c: and the row of height 0
s_base: db 0
        ret                     ; on with the next column

; ---- to the video RAM ------------------------------------------------------
send:   ld a,(ready)            ; the last one has not been shown yet
        or a
        jr nz,send
        ld a,(back)
        add a,NAMEA/256
        ld h,a
        ld l,0
        call setw
        ld hl,BUF
        ld c,VDATA
        ld d,0
        ld a,32
.row:   REPT_SEND
        dec a
        jp nz,.row
        inc a
        ld (ready),a
        ret

back:   db 0
ready:  db 0
lap:    db 0
aside:  db 0
frames: db 0
pics:   dw 0
camx:   dw 0
camy:   dw 0
evp:    dw 0
oldsp:  dw 0
oldi:   db 0
oldrom: db 0
savesp: dw 0
        include "columns.inc"
        include "top.inc"
        include "texts.inc"

