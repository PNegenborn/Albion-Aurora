; ===========================================================================
;  A KITE: the smallest complete program for the Aurora.
;  One sprite on an empty sky. Cursor keys or joystick 1 move it, space ends.
;  Build it: node tools/program.js examples/kite.asm "KITE"
; ===========================================================================
VDATA   equ &10                 ; a byte to or from video RAM
VCTRL   equ &11                 ; its address, or the status
VREG    equ &12                 ; which IRIS register
VVAL    equ &13                 ; and its value
MAP     equ &3800               ; the tile map in video RAM
SPRITES equ &3F80               ; the sprite list in video RAM

        org &8000

start:  di                      ; no bell while we talk to IRIS
        ld hl,&0000             ; tiles 0 to 4 are at the bottom
        call place
        ld hl,tiles
        ld bc,5*32
.tile:  ld a,(hl)
        out (VDATA),a
        inc hl
        dec bc
        ld a,b
        or c
        jr nz,.tile
        ld hl,MAP               ; the map: tile 0 everywhere
        call place
        ld bc,32*32*2
.map:   xor a
        out (VDATA),a
        dec bc
        ld a,b
        or c
        jr nz,.map
        call show               ; first the sprite list, then the picture
        ld hl,setup
        call regs

main:   ei
        halt                    ; fifty times a second
        di
        call show               ; now, while nobody is looking
        ld a,9                  ; row 9: space, up, down, left, right
        out (&20),a
        in a,(&20)
        cpl                     ; 1 = down
        and %11111
        ld e,a
        ld a,14                 ; joystick 1: up, down, left, right, fire
        out (&30),a
        in a,(&31)
        cpl
        and %1111
        add a,a                 ; to the same places as row 9
        or e
        ld e,a
        bit 0,e
        jr nz,quit
        ld hl,y
        bit 1,e
        call nz,less
        bit 2,e
        ld b,174
        call nz,more
        ld hl,x
        bit 3,e
        call nz,less
        bit 4,e
        ld b,240
        call nz,more
        jr main
quit:   ld hl,back              ; the colours as we found them
        call regs
        ei
        ret                     ; to BASIC, which does MODE 0

regs:   ld a,(hl)               ; pairs: register, value; 255 ends it
        inc hl
        cp 255
        ret z
        out (VREG),a
        ld a,(hl)
        inc hl
        out (VVAL),a
        jr regs

less:   ld a,(hl)               ; two dots less, but not below 0
        or a
        ret z
        sub 2
        ld (hl),a
        ret
more:   ld a,(hl)               ; two dots more, up to B
        cp b
        ret nc
        add a,2
        ld (hl),a
        ret

show:   ld hl,SPRITES           ; the sprite list: Y, X, tile, flags
        call place
        ld a,(y)
        out (VDATA),a
        ld a,(x)
        out (VDATA),a
        ld a,1
        out (VDATA),a
        xor a
        out (VDATA),a
        ld a,&D0                ; the end of the list
        out (VDATA),a
        ret

place:  in a,(VCTRL)            ; begin at the low byte
        ld a,l
        out (VCTRL),a
        ld a,h
        or &40                  ; to write
        out (VCTRL),a
        ret

y:      db 80
x:      db 120
setup:  db 1,13, 2,MAP/256, 4,SPRITES/128, 6,0, 7,0, 16,&1F, 0,&25, 255
back:   db 16,0, 1,0, 255

; Two dots in a byte. The sprite is four tiles: top left, top right,
; bottom left, bottom right. Colour 0 is the sky, and see-through.
tiles:  ds 32
        db 0,0,0,&0A, 0,0,0,&AA, 0,0,&0A,&AA, 0,0,&AA,&AA
        db 0,&0A,&AA,&AA, 0,&AA,&AA,&AA, &0A,&AA,&AA,&AA, &AA,&AA,&AA,&AA
        db &E0,0,0,0, &EE,0,0,0, &EE,&E0,0,0, &EE,&EE,0,0
        db &EE,&EE,&E0,0, &EE,&EE,&EE,0, &EE,&EE,&EE,&E0, &EE,&EE,&EE,&EE
        db &EE,&EE,&EE,&EE, &0E,&EE,&EE,&EE, 0,&EE,&EE,&EE, 0,&0E,&EE,&EE
        db 0,0,&EE,&EE, 0,0,&0E,&EE, 0,0,0,&EE, 0,0,0,&0F
        db &AA,&AA,&AA,&AA, &AA,&AA,&AA,&A0, &AA,&AA,&AA,0, &AA,&AA,&A0,0
        db &AA,&AA,0,0, &AA,&A0,0,0, &AA,0,0,0, &F0,0,0,0
