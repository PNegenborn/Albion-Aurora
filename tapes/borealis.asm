; Borealis: the piece of machine code. Moves the four sprites one step;
; BASIC calls it 50 times a second (EVERY 1). It is in the DATA lines from
; 7000 of borealis.bas. BASIC sets the speeds, this does the rest.
; Uses AF, BC, DE, HL.

        org &FE00
VDATA   equ &10
VCTRL   equ &11
T       equ &FEC0       ; 4 x [x][y][x speed][y speed], 16 bits: pixels x 256
TILES   equ T+32        ; 4 x low byte of the tile (the high byte is 1)
LANDED  equ T+36        ; 3 x 1 when a star or ice is on the ground
FACING  equ T+39        ; 0 right, 8 left
STEPS   equ T+40
FLOOR   equ 153
GRAVITY equ 40

        ld hl,T
        ld b,4
move:   ld d,h                  ; x and y, each plus its speed
        ld e,l
        inc de
        inc de
        inc de
        inc de
        call plus
        call plus
        ex de,hl
        djnz move

        ld a,(T+1)              ; the fox stays on the screen
        cp 241
        jr c,inside
        cp 248
        ld a,240
        jr c,edge
        xor a
edge:   ld (T+1),a
inside:
        ld hl,(T+6)             ; the fox falls ...
        ld de,GRAVITY
        add hl,de
        ld a,(T+3)
        cp FLOOR
        jr c,air
        ld hl,FLOOR*256         ; ... until it stands on the snow
        ld (T+2),hl
        ld hl,0
air:    ld (T+6),hl

        ld hl,T+11              ; has something landed?
        ld de,LANDED
        ld b,3
land:   ld a,(hl)
        sub FLOOR
        cp 192-FLOOR            ; (above the picture y is 212 and up)
        jr nc,falling
        ld a,1
        ld (de),a
falling:
        inc de
        ld a,l
        add a,8
        ld l,a
        djnz land

        ld hl,FACING            ; which picture of the fox?
        ld a,(T+5)              ; its speed, high byte
        or a
        jr z,still
        ld (hl),0
        jp p,right
        ld (hl),8
right:  ld a,(STEPS)
        inc a
        ld (STEPS),a
        and 8
        rrca
still:  add a,(hl)
        add a,&80
        ld (TILES),a

        ld a,&80                ; the sprite table is at &3780
        di
        out (VCTRL),a
        ld a,&77
        out (VCTRL),a
        ei
        ld hl,T+1
        ld de,TILES
        ld b,4
show:   ld c,(hl)               ; x
        inc hl
        inc hl
        ld a,(hl)               ; y: IRIS wants the line above
        dec a
        out (VDATA),a
        ld a,c
        out (VDATA),a
        ld a,(de)
        out (VDATA),a
        inc de
        ld a,1
        out (VDATA),a
        ld a,l
        add a,6
        ld l,a
        djnz show
        ret

plus:   ld a,(de)
        add a,(hl)
        ld (hl),a
        inc hl
        inc de
        ld a,(de)
        adc a,(hl)
        ld (hl),a
        inc hl
        inc de
        ret
