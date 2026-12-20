; ===========================================================================
;  ALBION SC-1 SERVICE CARTRIDGE - the Albion test card
;  (C) 1985 Albion Micro Ltd, Manchester
;
;  Plugs into the expansion slot. The ROM finds "AU", type 1, and jumps to
;  &C004 with the cartridge switched in and interrupts off (SYSTEM.md, 5).
;  Shows the test card in tile mode, a clock that counts from power-on,
;  and plays a 1 kHz tone on channel A while SPACE is toggled on.
;  The tiles and the map are made by tools/testcard.js.
;  Build with: node tools/build.js
; ===========================================================================

SYS     equ &00
VDATA   equ &10
VCTRL   equ &11
VREG    equ &12
VVAL    equ &13
KBD     equ &20
AYREG   equ &30
AYDAT   equ &31

MAP_V   equ &3800           ; tile map: 32 x 32 entries
SPR_V   equ &3E00           ; sprite table, in the unseen rows of the map

; working storage in RAM (the cartridge owns the machine)
FRAMES  equ &4000           ; 0-49
SECS    equ &4001           ; BCD
MINS    equ &4002           ; BCD
HOURS   equ &4003           ; BCD
TONE    equ &4004           ; 0 = off, 1 = on
LASTKEY equ &4005           ; the space bar last frame (0 = down)
CLOCKBUF equ &4008          ; 8 characters: tile pairs

        org &C000
        db "AU"             ; signature
        db 1                ; type 1: autostart
        db 1                ; version 1

start:  di
        ld sp,&4400
        ld a,7              ; BASIC ROM and cartridge in, Caps Lock light on:
        out (SYS),a         ; a sign to the engineer that the cartridge runs
        ; picture off while VRAM is filled
        xor a
        ld c,0
        call reg
        ; the tiles, from tile 0 at &0000
        ld hl,0
        call vaddr
        ld hl,tiles
        ld de,TC_TILES*32
        call copy
        ; the map
        ld hl,MAP_V
        call vaddr
        ld hl,map
        ld de,32*24*2
        call copy
        ; no sprites: end the list straight away
        ld hl,SPR_V
        call vaddr
        ld a,&D0
        out (VDATA),a
        ; registers
        ld hl,regs
.regs:  ld a,(hl)
        cp &FF
        jr z,.pal
        inc hl
        ld c,(hl)
        inc hl
        call reg
        jr .regs
.pal:   ld hl,tc_palette
        ld b,16
        ld a,16
.pl:    ld c,(hl)
        call reg
        inc hl
        inc a
        djnz .pl
        ; the sound: channel A at 1 kHz (1,750,000 / 16 / 109), silent for now
        ld hl,ay_init
.ay:    ld a,(hl)
        cp &FF
        jr z,.go
        out (AYREG),a
        inc hl
        ld a,(hl)
        out (AYDAT),a
        inc hl
        jr .ay
.go:    ld hl,FRAMES
        ld b,8
.zero:  ld (hl),0
        inc hl
        djnz .zero
        ld a,&FF
        ld (LASTKEY),a
        ld a,0              ; MODE: tiles, picture on, no interrupts
        ld c,&05
        call reg
        in a,(VCTRL)        ; clear the status

; ---- the main loop: one pass per frame ----
loop:   in a,(VCTRL)        ; wait for the frame flag (bit 7)
        rla
        jr nc,loop
        call keys
        ld hl,FRAMES
        inc (hl)
        ld a,(hl)
        cp 50
        jr c,loop
        ld (hl),0
        call tick
        call show
        jr loop

; SPACE switches the tone on and off.
keys:   ld a,9
        out (KBD),a
        in a,(KBD)
        and 1               ; bit 0 = space bar, 0 = pressed
        ld hl,LASTKEY
        ld b,(hl)
        ld (hl),a
        ret nz              ; not pressed now
        ld a,b
        and 1
        ret z               ; was already pressed
        ld hl,TONE
        ld a,(hl)
        xor 1
        ld (hl),a
        ld c,0
        jr z,.vol
        ld c,12
.vol:   ld a,8              ; volume of channel A
        out (AYREG),a
        ld a,c
        out (AYDAT),a
        ret

; One second more on the clock (BCD).
tick:   ld hl,SECS
        call .bump
        ret nz
        call .bump          ; MINS
        ret nz
        ld a,(hl)           ; HOURS: 00-99
        add a,1
        daa
        ld (hl),a
        ret
.bump:  ld a,(hl)           ; Z set when it wrapped from 59 to 00
        add a,1
        daa
        cp &60
        jr c,.keep
        xor a
.keep:  ld (hl),a
        inc hl
        or a
        ret

; Write hh:mm:ss into the map: each character is a top and a bottom tile.
show:   ld de,CLOCKBUF
        ld a,(HOURS)
        call .two
        ld a,10
        ld (de),a
        inc de
        ld a,(MINS)
        call .two
        ld a,10
        ld (de),a
        inc de
        ld a,(SECS)
        call .two
        ; row 19, columns 12-19: the top halves
        ld hl,MAP_V+(19*32+12)*2
        ld b,0
        call .row
        ld hl,MAP_V+(20*32+12)*2
        ld b,1
.row:   push hl
        call vaddr
        pop hl
        ld hl,CLOCKBUF
        ld c,8
.ch:    ld a,(hl)
        add a,a
        add a,b             ; tile = glyph * 2 + half
        out (VDATA),a
        xor a
        out (VDATA),a       ; high byte of the map entry: no flags
        inc hl
        dec c
        jr nz,.ch
        ret
.two:   push af
        rrca
        rrca
        rrca
        rrca
        and 15
        ld (de),a
        inc de
        pop af
        and 15
        ld (de),a
        inc de
        ret

; ---- IRIS helpers ----
reg:    out (VREG),a        ; register A = C
        push af
        ld a,c
        out (VVAL),a
        pop af
        ret
vaddr:  ld a,l              ; VRAM address HL, for writing
        out (VCTRL),a
        ld a,h
        and &3F
        or &40
        out (VCTRL),a
        ret
copy:   ld a,(hl)           ; DE bytes from HL to VRAM
        out (VDATA),a
        inc hl
        dec de
        ld a,d
        or e
        jr nz,copy
        ret

regs:   db 1,0              ; border: black
        db 2,MAP_V>>8       ; tile map
        db 4,SPR_V>>7       ; sprite table
        db 6,0, 7,0, 8,255, 9,0
        db &FF

ay_init:
        db 0,109, 1,0       ; channel A: period 109 = 1003 Hz
        db 7,&3E            ; tone A only, no noise, joystick ports as inputs
        db 8,0, 9,0, 10,0   ; all silent
        db &FF

        include "testcard.inc"
tiles:  incbin "testcard-tiles.bin"
map:    incbin "testcard-map.bin"
