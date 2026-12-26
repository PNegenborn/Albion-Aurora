; ===========================================================================
;  IT STILL CAN'T                                            Roarrr!!, 2024
;
;  A film with music, straight from a floppy disc of 1985. There is no buffer:
;  a byte passes the head every 112 T-states, and is in IRIS or in the sound
;  chip before the next one comes. The computer that made the disc knew where
;  every byte would be at every moment, so the music lies between the pictures.
;
;  In a sector:  1-127      so many words for the video RAM: address (low,
;                           high + &40), and then the words
;                0          the rest of this sector is empty
;                129 n      n pairs for the sound chip: register, value
;                130 m      show the picture with its map at m, at the next frame
;                131        sixteen colours
;                132        the end: back to the beginning
;                133        a tile of two colours: address, table (high, low),
;                           and eight times a row of dots and a "rider"
;
;  To unpack a row of eight dots takes 138 T-states, and a byte comes every 112.
;  So every second byte is a rider: it only goes to a buffer. In the gap before
;  the next sector the riders are put in the map: that is what they are.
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
INCLUDE "film.inc"              ; CYL0, CYLS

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
film:   call silence
        call dark
        ld a,&08                ; the head to track 0, and from there to the film
        call fdc
        ld a,CYL0
        out (FDAT),a
        ld a,&18
        call fdc
        call settle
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
        call settle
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
        jr film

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
.pal:   BYTE
        out (c),e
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
settle: ld bc,2050              ; 15 ms for the head to stop trembling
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
