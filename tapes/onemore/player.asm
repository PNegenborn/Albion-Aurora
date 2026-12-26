; ===========================================================================
;  ONE MORE GO                                   Roarrr!!, Christmas 2024
;
;  The film player of It Still Can't, pressed out further. The disc is full of
;  pictures now: 702 KB, and not one byte of sound. The music is played from
;  memory, one turn between two sectors, and so are 22 sprites that dance over
;  the film without costing the disc anything. The same reel goes round three
;  times, each time with another medley and in other colours.
;
;  What the bytes in a sector mean: see tapes/stillcant/player.asm
; ===========================================================================
VDATA   equ &10
VCTRL   equ &11
VREG    equ &12
VVAL    equ &13
KBD     equ &20
AYREG   equ &30
AYVAL   equ &31
FCMD    equ &80
FTRK    equ &81
FSEC    equ &82
FDAT    equ &83
FCTL    equ &84                 ; bit 7 = the command is done, bit 6 = a byte
VEC     equ &FDFF               ; nobody puts a byte on the bus: &FF
PAIRS   equ &C000               ; 8 KB: four dots of any two colours
RIDE    equ &FC00               ; the riders
SPR     equ &E000               ; 22 sprites, to be sent
INKTAB  equ &E100
SWAYTAB equ &E200

        org &8000
start:  di
        ld (oldsp),sp
        ld a,i
        ld (oldi),a
        ld a,&FD
        ld i,a
        im 2
        ld hl,flip
        ld (VEC),hl
        ld hl,PAIRS             ; for every two colours, four dots in 16 ways
        ld c,0                  ; C = the colours: high for a 0, low for a 1
.pairs: ld b,0                  ; B = the four dots, in bits 7 to 4
.four:  ld e,b
        call two
        call two
        ld a,b
        add a,16
        ld b,a
        jr nz,.four
        inc c
        jr nz,.pairs
        exx
        ld hl,RIDE
        exx
        ld hl,INKS
        ld de,INKTAB
        ld bc,192
        ldir
        ld hl,SWAY
        ld de,SWAYTAB
        ld bc,32
        ldir
        xor a
        ld (round),a
film:   call silence
        call dark
        ld hl,&7E00             ; the tiles of the coins: 496 to 507
        ld a,l
        out (VCTRL),a
        ld a,h
        out (VCTRL),a
        ld hl,COINS
        ld c,VDATA
        ld b,0
        otir
        ld b,128
        otir
        call m_start
        ld a,&08                ; the head to track 0, and from there to the film
        call fdc
        ld a,CYL0
        out (FDAT),a
        ld a,&18
        call fdc
        ld bc,2050
        call wait
        ld a,1
        ld (first),a
        ld a,CYLS
        ld (cyls),a
        ld a,&25                ; tiles, picture on, an interrupt every frame
        ld c,0
        call vreg
        ld a,2                  ; from now on IRIS waits for the next map
        out (VREG),a

cyl:    xor a                   ; the upper side, and then the lower
side:   out (FCTL),a
        ld (which),a
        ld a,(first)            ; the next track begins one sector further, for
        ld c,a                  ; that one goes by while the head moves
        ld b,9
sector: ld a,c
        out (FSEC),a
        push bc
        in a,(FCMD)
        ld a,&88
        out (FCMD),a
        call play
        pop bc
        jr c,again
        ld a,1                  ; ESC?
        out (KBD),a
        in a,(KBD)
        bit 5,a
        jr z,quit
        inc c
        ld a,c
        cp 10
        jr c,.ok
        ld c,1
.ok:    djnz sector
        ld a,(which)
        xor 2
        jr nz,side
        ld a,&58                ; one step in
        call fdc
        call m_turn             ; there is no sector here, but the music goes on
        ld bc,1950
        call wait
        ld hl,first
        inc (hl)
        ld a,(hl)
        cp 10
        jr c,.f
        ld (hl),1
.f:     ld hl,cyls
        dec (hl)
        jr nz,cyl
again:  di
        ld hl,round             ; one more go
        inc (hl)
        ld a,(hl)
        cp 3
        jr c,.r
        ld (hl),0
.r:     jp film

quit:   di
        call silence
        call dark
        ld a,&D0
        out (FCMD),a
        ld hl,&4080             ; the colours as BASIC knows them
        ld c,16
.pal:   ld a,(hl)
        call vreg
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
.key:   ld a,1
        out (KBD),a
        in a,(KBD)
        bit 5,a
        jr z,.key
        ei
        ret

; The next frame has begun. Only once: there is no EI. And the status is not
; read, for that would disturb an address on its way to IRIS.
flip:   ex af,af'
        out (VVAL),a
        ex af,af'
        ret

; BYTE is short for this (tools/stillcant.js puts it in). It waits for a byte
; from the disc; when the sector is over first, it goes to "over":
;       in a,(FCTL) : add a,a : jp m,$+8 : jr nc,$-6 : jp over : in a,(FDAT)

; Two dots, from bits 7 and 6 of E, to (HL)
two:    call .dot
        add a,a
        add a,a
        add a,a
        add a,a
        ld d,a
        call .dot
        or d
        ld (hl),a
        inc hl
        ret
.dot:   ld a,c
        sla e
        jr c,.one
        rrca
        rrca
        rrca
        rrca
.one:   and 15
        ret

; One sector. Carry = the film is over.
play:   exx                     ; first the riders of the last one
        ld (hl),0
        ld hl,RIDE
.ride:  ld a,(hl)
        inc l
        or a
        jr z,.done
        ld b,a
        ld c,VCTRL
        outi
        outi
        dec c                   ; VDATA
.w:     outi
        jr nz,.w
        jr .ride
.done:  ld hl,RIDE
        exx
        call m_turn             ; 146 bytes of nothing go by between two sectors
        call dance
next:   BYTE
        or a
        jp m,special
        jp z,drain
        ld b,a
        BYTE
        out (VCTRL),a
        BYTE
        out (VCTRL),a
.run:   BYTE
        out (VDATA),a
        BYTE
        out (VDATA),a
        djnz .run
        jp next
special: sub 130
        jp z,show
        jp c,sound
        dec a
        jp z,colours
        dec a
        jp z,theend
        BYTE                    ; a tile of two colours
        out (VCTRL),a
        BYTE
        out (VCTRL),a
        BYTE
        ld d,a
        BYTE
        ld e,a
ROWS8
        jp next
colours: ld c,VREG
        ld de,&1010             ; sixteen, from register 16
        ld a,(round)            ; and each round has colours of its own
        rrca
        rrca
        ld b,a
        ld h,INKTAB/256
.pal:   BYTE
        out (c),e
        add a,b
        ld l,a
        ld a,(hl)
        out (VVAL),a
        inc e
        dec d
        jp nz,.pal
        ld a,2
        out (VREG),a
        jp next
sound:  BYTE
        ld b,a
.pair:  BYTE
        out (AYREG),a
        BYTE
        out (AYVAL),a
        djnz .pair
        jp next
show:   BYTE
        ex af,af'
        in a,(VCTRL)            ; forget the frames that have been
        ei
        jp next
theend: call sync
        scf
        ret
drain:                          ; the bytes that are left are not for us
over:   call sync
        or a
        ret

fdc:    out (FCMD),a
sync:   in a,(FCTL)             ; until the command is done
        add a,a
        jr nc,sync
        in a,(FCMD)
        ret
wait:                           ; BC = 2050: 15 ms for the head to stop trembling
.l:     dec bc
        ld a,b
        or c
        jr nz,.l
        ret

vreg:   push af                 ; register C = A
        ld a,c
        out (VREG),a
        pop af
        out (VVAL),a
        ret
silence: ld b,14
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
dark:   in a,(VCTRL)
        ld hl,regs              ; everything black and empty
        ld c,0
.r:     ld a,(hl)
        call vreg
        inc hl
        inc c
        ld a,c
        cp 32
        jr nz,.r
        xor a
        out (VCTRL),a
        ld a,&40
        out (VCTRL),a
        ld bc,&4000
.l:     xor a
        out (VDATA),a
        dec bc
        ld a,b
        or c
        jr nz,.l
        ld a,&80                ; no sprites
        out (VCTRL),a
        ld a,&7F
        out (VCTRL),a
        ld a,&D0
        out (VDATA),a
        ret
regs:   db 0,0,&30,0,&7F,0,0,0,255,0,0,0,0,0,0,0
        ds 16
first:  db 0
cyls:   db 0
which:  db 0
oldi:   db 0
oldsp:  dw 0
round:  db 0

; ---- the music: one turn between two sectors, 45 times a second -------------
; AF' is not ours: it holds the map that the next interrupt will show.
; A voice: +0 where in the pattern, +2 where in the instrument, +4 the note,
; +5 its register for the pitch, +6 for the loudness, +7 and +8 its bits for "no
; tone" and "no noise", +9 the beginning of the instrument
V0:     dw 0,0
        db 0,0,8,1,8
        dw i_off
V1:     dw 0,0
        db 0,2,9,2,16
        dw i_off
V2:     dw 0,0
        db 0,4,10,4,32
        dw i_off
up:     db 0
song:   dw 0
wait_r: db 0                    ; turns until the next row
mrow:   db 0
mbar:   db 0

m_start: ld a,(round)
        ld e,a
        add a,a
        add a,e
        ld e,a
        ld d,0
        ld hl,rounds
        add hl,de
        ld a,(hl)
        ld (up),a
        inc hl
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        ld (song),hl
        ld hl,i_off
        ld (V0+2),hl
        ld (V1+2),hl
        ld (V2+2),hl
        ld a,1
        ld (wait_r),a
        ld a,15
        ld (mrow),a
        ld a,255
        ld (mbar),a
        ld (sweep),a
        ret

m_turn: ld hl,wait_r
        dec (hl)
        jr nz,.play
        ld (hl),ROW
        inc hl
        ld a,(hl)
        inc a
        and 15
        ld (hl),a
        jr nz,.row
        inc hl
        inc (hl)
        ld hl,(song)            ; the next bar: three patterns
        ld de,V0
        ldi
        ldi
        ld de,V1
        ldi
        ldi
        ld de,V2
        ldi
        ldi
        ld (song),hl
.row:   ld ix,V0
        call note
        ld ix,V1
        call note
        ld ix,V2
        call note
        ld a,(mrow)             ; just before every cut the coins sweep past
        cp 7                    ; and they are gone when it comes
        jr nz,.play
        ld a,(mbar)
        rrca
        jr nc,.play
        xor a
        ld (sweep),a
.play:  ld d,0
        ld ix,V0
        call voice
        ld ix,V1
        call voice
        ld ix,V2
        call voice
        ld a,7
        out (AYREG),a
        ld a,d
        out (AYVAL),a
        ret

note:   ld l,(ix+0)
        ld h,(ix+1)
.next:  ld a,(hl)
        inc hl
        or a
        jr z,.done
        jp m,.ins
        ld c,a
        ld a,(up)
        add a,c
        ld (ix+4),a
        ld a,(ix+9)
        ld (ix+2),a
        ld a,(ix+10)
        ld (ix+3),a
.done:  ld (ix+0),l
        ld (ix+1),h
        ret
.ins:   and 127
        add a,a
        ld c,a
        ld b,0
        push hl
        ld hl,voices
        add hl,bc
        ld a,(hl)
        ld (ix+9),a
        inc hl
        ld a,(hl)
        ld (ix+10),a
        pop hl
        jr .next

voice:  ld l,(ix+2)
        ld h,(ix+3)
.get:   ld a,(hl)
        inc hl
        ld c,(hl)
        or a
        jp p,.ok
        ld b,&FF                ; round again
        add hl,bc
        jr .get
.ok:    inc hl
        ld (ix+2),l
        ld (ix+3),h
        ld b,a
        ld a,(ix+6)
        out (AYREG),a
        ld a,b
        and 15
        out (AYVAL),a
        bit 5,b
        jr nz,.hiss
        ld a,d
        or (ix+8)
        ld d,a
.hiss:  bit 4,b
        jr z,.tone
        ld a,d
        or (ix+7)
        ld d,a
        ld a,6
        out (AYREG),a
        ld a,c
        out (AYVAL),a
        ret
.tone:  ld a,(ix+4)
        add a,c
        add a,a
        ld c,a
        ld b,0
        ld hl,pitch
        add hl,bc
        ld a,(ix+5)
        out (AYREG),a
        ld e,a
        ld a,(hl)
        out (AYVAL),a
        inc hl
        ld a,e
        inc a
        out (AYREG),a
        ld a,(hl)
        out (AYVAL),a
        ret

; ---- the coins: four hop on the beat in the black above the film, and
; eighteen sweep across it. Never more than four on a line -------------------
clock:  db 0
sweep:  db 255
tile:   db 0
FACES:  db 240,244,248,244      ; tiles 496, 500 and 504: round, turned, thin

dance:  ld hl,clock
        inc (hl)
        ld a,(hl)
        rrca
        rrca
        and 3
        ld c,a
        ld b,0
        ld hl,FACES
        add hl,bc
        ld a,(hl)
        ld (tile),a
        ld a,(mrow)             ; how far in the beat, 0 to 19
        and 3
        ld c,a
        add a,a
        add a,a
        add a,c
        add a,ROW
        ld hl,wait_r
        sub (hl)
        ld c,a
        ld hl,HOP
        add hl,bc
        ld d,(hl)
        dec d
        add a,10                ; and the other two are half a beat behind
        cp 20
        jr c,.h
        sub 20
.h:     ld c,a
        ld hl,HOP
        add hl,bc
        ld e,(hl)
        dec e
        ld hl,SPR
        ld a,(tile)
        ld b,a
        ld c,24
        ld a,d
        call .one
        ld c,88
        ld a,e
        call .one
        ld c,152
        ld a,d
        call .one
        ld c,216
        ld a,e
        call .one
        ld (hl),&D0
        ld b,17
        ld a,(sweep)
        cp 44
        jr nc,.send
        inc a
        ld (sweep),a
        ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        ld de,-104
        add hl,de
        ex de,hl                ; DE = the left of the sweep
        ld ix,SPR+16
        ld a,(clock)
        ld c,a
        ld b,23                 ; B = the line
.rows:  ld a,c
        and 31
        ld l,a
        ld h,SWAYTAB/256
        ld l,(hl)
        ld h,0
        add hl,de
        call .put
        ld a,l
        add a,28
        ld l,a
        jr nc,.nc
        inc h
.nc:    call .put
        ld a,c
        add a,3
        ld c,a
        ld a,b
        add a,16
        ld b,a
        cp 23+144
        jr nz,.rows
        ld (ix+0),&D0
        ld b,89
.send:  ld a,&80                ; the sprite table lies at &3F80
        out (VCTRL),a
        ld a,&7F
        out (VCTRL),a
        ld hl,SPR
        ld c,VDATA
        otir
        ret
.one:   ld (hl),a
        inc hl
        ld (hl),c
        inc hl
        ld (hl),b
        inc hl
        ld (hl),1
        inc hl
        ret
.put:   ld a,h                  ; HL = where, -104 to 335; what is outside hides
        or a
        ld a,1
        jr z,.in
        ld a,h
        inc a
        jr nz,.out
        ld a,l
        cp 240
        jr c,.out
        add a,32
        ld (ix+1),a
        ld (ix+3),&81
        jr .y
.in:    ld (ix+3),a
        ld (ix+1),l
.y:     ld (ix+0),b
        ld a,(tile)
        ld (ix+2),a
.next:  push de
        ld de,4
        add ix,de
        pop de
        ret
.out:   ld (ix+0),200
        jr .next

INCLUDE "film.inc"              ; made by the tools: the songs, the coins, the colours
