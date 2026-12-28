; ===========================================================================
;  ALBION AURORA - system ROM
;  (C) 1984 Albion Micro Ltd, Manchester
;
;  Version 0.6 of the reconstruction: start-up, the Aurora effect, the text
;  screen, the keyboard, the line editor and Aurora BASIC (basic.asm).
;  Build with: node tools/build.js
; ===========================================================================

; ---- I/O ports (see SYSTEM.md) ----
SYS     equ &00         ; bit 0 ROM, bit 1 expansion ROM, bit 2 Caps Lock LED
VDATA   equ &10         ; IRIS: VRAM data
VCTRL   equ &11         ; IRIS: VRAM address (two writes) / status
VREG    equ &12         ; IRIS: register select
VVAL    equ &13         ; IRIS: register value
KBD     equ &20         ; keyboard: row select / columns
AYSEL   equ &30         ; AY register select
AYDAT   equ &31         ; AY data
TAPE    equ &40

; ---- RST numbers (see &0008) ----
RST_SKIPSP equ &08
RST_EXPECT equ &10
RST_EXPR equ &18
RST_ACCEPT equ &20
RST_EXPR_MAX equ &28
RST_FB_LOAD equ &30

; ---- IRIS registers ----
R_MODE  equ 0
R_BORDER equ 1
R_NAMES equ 2
R_FONT  equ 3
R_SPRITES equ 4
R_LINE  equ 8
R_PAL   equ 16

; ---- VRAM layout ----
FONT_V  equ &3000       ; text mode: the font
NAMES_V equ &3800       ; text mode: the names; tile mode: the tile map
SPRITES_V equ &3F80     ; text mode: (an unused) sprite table
SPRTAB_V equ &3780      ; modes 1-3: the sprite table
SPR_OFF equ &C0         ; a Y position below the picture

; ---- screen ----
COLS    equ 40
ROWS    equ 24
ATTR_DEFAULT equ &1F    ; background colour 1, foreground colour 15
BORDER_DEFAULT equ 1

; ---- key codes ----
K_DEL   equ 8
K_TAB   equ 9
K_RET   equ 13
K_ESC   equ 27
K_LEFT  equ &1C
K_RIGHT equ &1D
K_UP    equ &1E
K_DOWN  equ &1F

; ---- system variables (&4000-&43FF, see SYSTEM.md) ----
FRAMES  equ &4000       ; 3 bytes: TIME, counts at 50 Hz
KEYBUF  equ &4003       ; 16 bytes: keyboard buffer
KBHEAD  equ &4013       ; write index
KBTAIL  equ &4014       ; read index
KEYMAP  equ &4015       ; 10 bytes: debounced key state, 1 = down
KEYRAW  equ &401F       ; 10 bytes: previous raw scan
REPKEY  equ &4029       ; matrix position of the key that repeats (&FF none)
REPCNT  equ &402A
CURX    equ &402B
CURY    equ &402C
ATTR    equ &402D       ; current colours: background << 4 | foreground
REGSEL  equ &402E       ; copy of the IRIS register select (for the interrupt)
FXPHASE equ &402F
FXLINE  equ &4030
FXON    equ &4031
SHIFTS  equ &4032       ; bit 0 shift, bit 1 ctrl, bit 2 aurora, bit 3 caps lock
CURON   equ &4033       ; 1 = cursor currently drawn
ISTAT   equ &4034       ; IRIS status read by the interrupt
TMP     equ &4035
ESCFLAG equ &4036       ; 1 = ESC pressed (or the RESET button tapped)
MODEREG equ &4037       ; copy of IRIS register 0
BANDON  equ &4038       ; 1 = the BAND table is in use
BANDN   equ &4039       ; number of bands
BANDPTR equ &403A       ; 2 bytes: next band for the line interrupt
MIXER   equ &403C       ; copy of AY register 7
ENVSHAPE equ &403D      ; the shape set by ENVELOPE
RNDSEED equ &403E       ; 2 bytes
CURLINE equ &4040       ; 2 bytes: the program line being run (0 = direct)
JUMPED  equ &4042       ; set by statements that move the text pointer
PROGEND equ &4043       ; 2 bytes: first byte after the program
VAREND  equ &4045       ; 2 bytes: end of the variables
CSP     equ &4047       ; 2 bytes: BASIC control stack (grows down from HIMEM)
HIMEMV  equ &4049       ; 2 bytes: top of BASIC memory (0 = &10000)
DATAPTR equ &404B       ; 2 bytes: next DATA item (0 = look for a DATA line)
DATALINE equ &404D      ; 2 bytes: the line to look for DATA in (0 = first)
NAMELEN equ &404F
LNUM    equ &4050       ; 2 bytes: scratch for line numbers
FORVAR  equ &4052       ; 2 bytes: scratch for FOR and LIST
FORLIM  equ &4054       ; 2 bytes
FORSTEP equ &4056       ; 2 bytes
PRFLAG  equ &4058       ; PRINT: 1 = no new line at the end
RLMAX   equ &4059       ; longest line read_line will take
SNDDUR  equ &405A       ; 3 bytes: frames left of the note on each channel
SNDN    equ &405D       ; 3 bytes: notes queued on each channel (incl. playing)
NAMEBUF equ &4060       ; 32 bytes: variable name being looked up
MAXNAME equ 30
PALBASE equ &4080       ; 16 bytes: the palette as set by PALETTE
SCRBUF  equ &4090       ; 16 bytes: scrolling buffer
SNDQ    equ &40A0       ; 3 channels x 4 notes x 4 bytes
; floating point: FA and FB are unpacked, 7 bytes each:
; [guard][mantissa lo .. hi][exponent][sign in bit 7]
FA      equ &40D0
FB      equ &40D7
MQ      equ &40DE       ; 5 bytes: work space for multiply and divide
FX      equ &40E3       ; 5 bytes: packed, the x of a polynomial
FT      equ &40E8       ; 5 bytes: packed, scratch
FU      equ &40ED       ; 5 bytes: packed, scratch
VTYPE   equ &40F2       ; type of the value just worked out: 0 int, 1 float, 2 string
NTYPE   equ &40F3       ; type of the variable name just read
STRLEN  equ &40F4       ; the string value: its length
STRPTR  equ &40F5       ; 2 bytes: and where it is
DEXP    equ &40F7       ; the power of ten of a number being written
SMODE   equ &40F8       ; the screen mode, 0-3
TCOLS   equ &40F9       ; characters to a line in this mode
GCOL    equ &40FA       ; the drawing colour
GX      equ &40FB       ; 2 bytes: the graphics position
GY      equ &40FD       ; 2 bytes
; DRAW and CIRCLE borrow the float scratch FT and FU:
LX1     equ &40E8       ; 2 bytes: the end of the line (CIRCLE: the centre x)
LY1     equ &40EA       ; 2 bytes                      (CIRCLE: the centre y)
LDX     equ &40EC       ; 2 bytes                      (CIRCLE: x)
LDY     equ &40EE       ; 2 bytes                      (CIRCLE: y)
LERR    equ &40F0       ; 2 bytes: the error term (DRAW: &FF = along x)
EDP     equ &40FF       ; where in LINEBUF outc puts its characters (0: the screen)
LINEBUF equ &4100       ; the line being typed / the direct command (240 bytes)
FORLIM5 equ &41F0       ; 5 bytes: the limit of the FOR being set up
FORSTEP5 equ &41F5      ; 5 bytes: its step
FORTYPE equ &41FA       ; the type of its variable
LSX     equ &41FB       ; 2 bytes, DRAW: the y step, +1 or -1
TSPEED  equ &41FD       ; SPEED: 0 or 1
BORDERV equ &41FE       ; the border colour, put back after the tape
BANDTAB equ &4200       ; 64 bands of 3 bytes (line, register, colour) + &FF
MAXBANDS equ 64
HOOK    equ &42C1       ; 7 bytes: RET, or with a box like the FD-1 in the slot
                        ; LD A,3:OUT (SYS),A:JP &C007 (see SYSTEM.md, 5)
INBUF   equ &42C8       ; INPUT buffer, 56 bytes
STACKTOP equ &4400
STRBUF  equ &4400       ; 256 bytes: where new strings are made
; Events. EVON and EVPEND hold a bit for each: 1 AFTER, 2 EVERY, 4 LINE,
; 8 SPRITE; its handler (a program line) is at EVENTS + 2 x the bit.
EVENTS  equ &4500       ; (page-aligned: ev_find counts on it)
EVON    equ &4500       ; which are switched on
EVPEND  equ &4501       ; which have happened (bits 6 and 7: the timers of WAIT);
                        ; for LINE: which has not been handled in this frame
EVFRAME equ &4506       ; 2 bytes: the GOSUB frame of the handler running, or 0
EVLINE  equ &450A       ; ON LINE: its line, &FF = none
STMTIX  equ &450E       ; 2 bytes: where the statement being run starts
WAITON  equ &450C       ; 1 = a handler came in the middle of a WAIT
TIMERS  equ &4512       ; 4 of [frames left][start again from]: 2 + 2 bytes
TWAIT2  equ TIMERS      ; WAIT in a handler
TWAIT   equ TIMERS+4    ; WAIT
TAFTER  equ TIMERS+8
TEVERY  equ TIMERS+12
BASIC_START equ &4530

; ===========================================================================
        org &0000
reset:  di
        jp cold_start
expect_fail:                    ; (four bytes free here: a way out of RST &10)
        jp err_mistake

;  RST 08-30: the six routines Aurora BASIC calls most, one byte a call
;  instead of three (as the Spectrum ROM did with RST 18 and RST 20)
        org &0008
; RST &08: skip the spaces at IX. A = what comes after them. The other half is
; at &002B: together they just fit between the restarts.
skipsp: ld a,(ix+0)
        cp ' '
        ret nz
        jr skip_more
        org &0010
; RST &10: take the character or token A, or give "Mistake". Eight bytes,
; exactly the room there is.
expect: ld b,a
        rst RST_SKIPSP
        cp b
        jr nz,expect_fail
        inc ix
        ret
        org &0018
expr:   call eval               ; RST &18: an expression, as a whole number
        jp to_int
        org &0020
; RST &20: if the next thing is A, take it and set Z. C, DE and HL are kept.
accept: ld b,a
        rst RST_SKIPSP
        cp b
        ret nz
        inc ix
        ret
        org &0028
        jp expr_max            ; RST &28
skip_more:
        inc ix
        jr skipsp
        org &0030
        jp fb_load             ; RST &30

; ---------------------------------------------------------------------------
;  Interrupt (IM 1): IRIS frame and line interrupts
; ---------------------------------------------------------------------------
        org &0038
interrupt:
        push af
        push bc
        push de
        push hl
        in a,(VCTRL)            ; read status: acknowledges the interrupt
        ld (ISTAT),a
        bit 6,a
        call nz,line_irq
        ld a,(ISTAT)            ; the bands need every T-state of a line
        and &90                 ; interrupt, so nothing more happens there
        call nz,irq_rest
        ld a,(REGSEL)           ; give the main program its register back
        out (VREG),a
        pop hl
        pop de
        pop bc
        pop af
        ei
        reti

; HL = the A'th of the zero-terminated strings at HL (error messages, tape
; words). Eleven bytes, in the twelve left before the NMI.
tpick:  or a
        ret z
        ld b,a
.s:     ld a,(hl)
        inc hl
        or a
        jr nz,.s
        djnz .s
        ret

; ---------------------------------------------------------------------------
;  NMI: the RESET button on the side - a warm restart for now
; ---------------------------------------------------------------------------
        org &0066
nmi:    push af
        push bc
        ld a,1                  ; a tap: break the program (Escape)
        ld (ESCFLAG),a
        ld bc,39000             ; held for half a second: warm restart
.hold:  in a,(SYS)
        bit 7,a
        jr nz,.tap
        dec bc
        ld a,b
        or c
        jr nz,.hold
        pop bc
        pop af
        jr warm_start
.tap:   pop bc
        pop af
        retn

; ===========================================================================
;  Cold start
; ===========================================================================
cold_start:
        ld sp,STACKTOP
        im 1
        ; clear and test the RAM from &4000 (takes a third of a second)
        ld hl,&4000
        ld de,&4001
        ld bc,&BFFF
        ld (hl),0
        ldir
        ld a,&FF
        ld (REPKEY),a
        ld a,&C9                ; nothing in the slot wants to know
        ld (HOOK),a
        ld a,8                  ; Caps Lock on, as on all serious machines
        ld (SHIFTS),a
        call update_leds
        call sound_init
        call iris_init
        call basic_new          ; an empty program
        ei
        call aurora_effect
        call slot_check         ; an autostart cartridge does not come back
        ld hl,banner
        jr start_basic
; Look in the expansion slot (see SYSTEM.md, chapter 5). A cartridge with
; "AU" at &C000 is started at &C004, with the expansion ROM switched in and
; interrupts off. A game stays there; a box that adds commands to BASIC sets
; HOOK and comes back. An empty slot reads as the RAM below it: no "AU".
slot_check:
        ld a,(SHIFTS)
        and 8
        rrca
        or 3                    ; BASIC ROM and expansion ROM
        out (SYS),a
        ld hl,(&C000)
        ld de,&5541            ; "AU" (A = &41, U = &55)
        sbc hl,de               ; (no carry: from the OR)
        di
        call z,&C004
        ei
        jps update_leds          ; expansion ROM off again
warm_start:                     ; the RESET button held: the program stays
        di
        ld sp,STACKTOP
        im 1
        ld hl,warm
start_basic:
        push hl
        xor a
        ld (FXON),a
        ld (BANDON),a
        ld (ESCFLAG),a
        call band_reset
        call sound_init
        call iris_init
        call basic_clear
        ei
        pop hl
        call print_str
        jps basic_ready

banner: db "ALBION AURORA BASIC 1.0",K_RET
        db "(C) 1984 Albion Micro Ltd",K_RET
        db "47824 bytes free",K_RET,K_RET,0
warm:   db 0

; ===========================================================================
;  IRIS
; ===========================================================================

; Set IRIS register A to value C. Keeps the copy in REGSEL up to date.
mode_a: ld c,a                  ; IRIS register 0 = A
mode_c: xor a                   ; ... or C
set_reg:
        ld (REGSEL),a
        out (VREG),a
        or a
        jr nz,.out
        ld a,c
        ld (MODEREG),a
.out:   ld a,c
        out (VVAL),a
        ret

; Set the VRAM address to HL for writing (vaddr_w) or reading (vaddr_r).
; Interrupts are held off during the two writes; their state is kept.
vaddr_w:
        ld a,h
        and &3F
        or &40
        jr vaddr
vaddr_r:
        ld a,h
        and &3F
vaddr:  push bc
        ld b,a
        ld a,i                  ; P/V = interrupts enabled
        di
        ld a,l
        out (VCTRL),a
        ld a,b
        out (VCTRL),a
        pop bc
        ret po
        ei
        ret

; Initialise IRIS: registers, palette, empty VRAM, font, empty screen.
iris_init:
        ld c,0             ; picture off while we work
        call mode_c
        ld hl,iris_regs
.regs:  ld a,(hl)
        cp &FF
        jr z,.pal
        inc hl
        ld c,(hl)
        inc hl
        call set_reg
        jr .regs
.pal:   call palette_default
        ld a,ATTR_DEFAULT
        ld (ATTR),a
        ld a,BORDER_DEFAULT
        ld (BORDERV),a
        ld c,&20             ; picture still off, frame interrupt on
        call mode_c
        xor a                   ; text mode: font, empty screen, picture on
        jr set_mode

iris_regs:
        db R_BORDER,BORDER_DEFAULT
        db R_NAMES,NAMES_V>>8
        db R_FONT,FONT_V>>8
        db R_SPRITES,SPRITES_V>>7
        db 6,0, 7,0, 8,255, 9,0
        db &FF

palette_default:
        ld hl,palette
        ld de,PALBASE
        ld bc,16
        ldir
; Load the 16 palette registers from PALBASE.
palette_load:
        ld hl,PALBASE
        ld b,16
        ld a,R_PAL
.loop:  ld c,(hl)
        push af
        call set_reg
        pop af
        inc a
        inc hl
        djnz .loop
        ret

palette:
        db &00,&02,&20,&22,&08,&0A,&24,&2A
        db &15,&17,&35,&37,&1D,&1F,&3D,&3F

; ===========================================================================
;  Text screen
; ===========================================================================

; ---------------------------------------------------------------------------
;  Screen modes. Every mode has a text screen of 24 lines:
;    0  text: names at NAMES_V, a word per character (code, colours)
;    1  tiles: the font becomes tiles 32-127, the map at NAMES_V
;    2  bitmap 256 x 192, 4 colours: characters of 8 x 8 pixels drawn in
;    3  bitmap 128 x 192, 16 colours: characters of 6 x 8
; ---------------------------------------------------------------------------
; base, bytes from one text line to the next, characters to a line,
; bytes per character
modetab:
        dw NAMES_V, 80
        db 40, 2
        dw NAMES_V, 64
        db 32, 2
        dw 0, 512
        db 32, 2
        dw 0, 512
        db 21, 3

; HL = the entry of the current mode in modetab.
mtab:   ld a,(SMODE)
        ld l,a
        add a,a
        add a,l
        add a,a
        ld l,a
        ld h,0
        ld de,modetab
        add hl,de
        ret

; HL = HL + A.
add_hla:
        add a,l
        ld l,a
        ret nc
        inc h
        ret

; MODE A: clear the video RAM and set up the mode. All sprites go off.
set_mode:
        ld (SMODE),a
        ld a,(MODEREG)          ; picture off; the interrupts stay as they are
        and &60
        call mode_a
        ld hl,0                 ; all 16 KB of video RAM to 0
        call vaddr_w
        ld de,&4000
.clr:   xor a
        out (VDATA),a
        dec de
        ld a,d
        or e
        jr nz,.clr
        call sprtab
        ld a,h
        add hl,hl
        ld c,h                  ; the table address in steps of 128 bytes
        ld a,R_SPRITES
        call set_reg
        call sprites_off
        call mtab
        ld de,4
        add hl,de
        ld a,(hl)
        ld (TCOLS),a
        ld a,15
        ld (GCOL),a
        ld hl,0
        ld (GX),hl
        ld (GY),hl
        ld a,(SMODE)
        or a
        jr nz,.notext
        ld hl,FONT_V+32*8       ; text: the font into video RAM
        call vaddr_w
        push iy
        ld iy,font
        ld c,96
.char:  ld b,8
.font:  call font_row
        ld a,e
        out (VDATA),a
        djnz .font
        dec c
        jr nz,.char
        pop iy
        jr .on
.notext:
        dec a
        jr nz,.on
        ld a,32                 ; tiles: characters 32-127 become tiles
.tile:  push af
        ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        ld de,4
        call glyph
        pop af
        inc a
        cp 128
        jr c,.tile
.on:    ld a,(MODEREG)
        and &60
        or 4
        ld c,a
        ld a,(SMODE)
        or c
        call mode_a
        jr cls

; HL = the sprite table of this mode.
sprtab: ld hl,SPRITES_V
        ld a,(SMODE)
        or a
        ret z
        ld hl,SPRTAB_V
        ret

; Put every sprite below the picture.
sprites_off:
        call sprtab
        call vaddr_w
        ld b,128
        ld a,SPR_OFF
.loop:  out (VDATA),a
        djnz .loop
        ret

; Clear the screen with the current colours and home the cursor.
cls:    ld a,(SMODE)
        cp 2
        jr nc,.bitmap
        ld hl,NAMES_V
        call vaddr_w
        ld de,COLS*ROWS
        ld a,(ATTR)
        ld c,a
        ld a,(SMODE)
        or a
        jr z,.loop
        ld de,32*32             ; tiles: the whole map, the space tile
        ld c,0
.loop:  ld a,' '
        out (VDATA),a
        ld a,c
        out (VDATA),a
        dec de
        ld a,d
        or e
        jr nz,.loop
        jr .home
.bitmap:
        ld hl,0
        call vaddr_w
        call bg_byte
        ld c,a
        ld de,&3000
.fill:  ld a,c
        out (VDATA),a
        dec de
        ld a,d
        or e
        jr nz,.fill
.home:  xor a
        ld (CURX),a
        ld (CURY),a
        ld (CURON),a
        ret

; A = a byte of bitmap pixels all in the text background colour.
bg_byte:
        ld a,(ATTR)
        rrca
        rrca
        rrca
        rrca
        and 15
        ld c,a
        ld a,(SMODE)
        cp 3
        ld a,c
        jr z,.four
        and 3
        ld c,a
        add a,a
        add a,a
        or c
        ld c,a
.four:  rlca
        rlca
        rlca
        rlca
        or c
        ret

; HL = the video RAM address of the character at the cursor.
cell_addr:
        call mtab
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        ld c,(hl)
        inc hl
        ld b,(hl)               ; BC = bytes from line to line
        inc hl
        inc hl
        ld a,(hl)               ; bytes per character
        ex de,hl
        ld e,a
        ld d,0
        ld a,(CURY)
.y:     or a
        jr z,.x
        add hl,bc
        dec a
        jr .y
.x:     ld a,(CURX)
.xl:    or a
        ret z
        add hl,de
        dec a
        jr .xl

; Print the zero-terminated string at HL.
; Bytes 1 and 2 stand for the words in pieces (the error messages share
; them).
print_str:
        ld a,(hl)
        or a
        ret z
        push hl
        cp 3
        jr nc,.ch
        dec a
        ld hl,pieces
        call tpick
        call print_str
        jr .nx
.ch:    cp &80                  ; &80-&8F: a keyword (NEXT, FOR...);
        jr c,.chr               ; &90-&9F stay colour codes
        cp &90
        jr nc,.chr
        push bc
        call print_token
        pop bc
        jr .nx
.chr:   call print_char
.nx:    pop hl
        inc hl
        jr print_str
pieces: db " without ",0,"No such ",0

; Print the character in A. Handles RETURN, DEL and the colour codes
; &90-&9F (AURORA + 0-F: change the foreground colour).
print_char:
        push af
        call cursor_off
        pop af
        cp K_RET
        jps z,newline
        cp K_DEL
        jr z,.del
        cp &90
        jr c,.normal
        cp &A0
        jr nc,.normal
        and 15
        ld c,a
        ld a,(ATTR)
        and &F0
        or c
        ld (ATTR),a
        ret
.normal:
        call put_char
        ld a,(CURX)
        inc a
        ld (CURX),a
        ld hl,TCOLS
        cp (hl)
        ret c
        jps newline
.del:   ld a,(CURX)
        or a
        ret z
        dec a
        ld (CURX),a
        ld a,' '
; Put character A at the cursor; the cursor stays.
put_char:
        push af
        call cell_addr
        ld a,(SMODE)
        cp 2
        jr nc,.bitmap
        call vaddr_w
        pop af
        out (VDATA),a
        ld a,(SMODE)
        or a
        ld a,(ATTR)
        jr z,.attr
        xor a                   ; tiles: no flags
.attr:  out (VDATA),a
        ret
.bitmap:
        pop af
        ld de,64
; Draw character A at video RAM HL, its rows DE bytes apart, in the text
; colours: 8 pixels a row in modes 1 and 2, 6 in mode 3.
glyph:  push iy
        push de
        sub 32
        cp 96
        jr c,.inset
        xor a                   ; not in the font: a space
.inset: push hl
        ld l,a
        ld h,0
        ld e,l
        ld d,h
        add hl,hl
        add hl,hl
        add hl,hl
        sbc hl,de               ; 7 bytes a character
        ld de,font
        add hl,de
        push hl
        pop iy
        pop hl
        ld b,8
.row:   push bc
        push hl
        call vaddr_w
        call font_row
        ld a,(SMODE)
        cp 3
        ld b,8
        jr nz,.pix
        ld b,6
.pix:   sla e
        ld a,(ATTR)
        jr c,.fg
        rrca
        rrca
        rrca
        rrca
.fg:    and 15
        ld c,a
        ld a,(SMODE)
        cp 2
        jr z,.two
        ld a,d                  ; 4 bits a pixel: 2 to a byte
        add a,a
        add a,a
        add a,a
        add a,a
        or c
        ld d,a
        ld a,b
        dec a
        and 1
        jr .out
.two:   ld a,c                  ; 2 bits a pixel: 4 to a byte
        and 3
        ld c,a
        ld a,d
        add a,a
        add a,a
        or c
        ld d,a
        ld a,b
        dec a
        and 3
.out:   jr nz,.next             ; a byte is full after every 2nd or 4th pixel
        ld a,d
        out (VDATA),a
.next:  djnz .pix
        pop hl
        pop bc
        pop de
        push de
        add hl,de
        djnz .row
        pop de
        pop iy
        ret

; E = the next row of the character at IY, B = the rows left (8 to 1).
; Rows 0-6 are bits 7-2 of its 7 bytes; row 7 is in their bits 1-0.
font_row:
        ld a,b
        dec a
        jr z,.last
        ld a,(iy+0)
        inc iy
        and &FC
        ld e,a
        ret
.last:  ld a,(iy-7)             ; bits 1-0 become 7-6
        rrca
        rrca
        and &C0
        ld e,a
        ld a,(iy-6)             ; 5-4
        rlca
        rlca
        rlca
        rlca
        and &30
        or e
        ld e,a
        ld a,(iy-5)             ; 3-2
        rlca
        rlca
        and &0C
        or e
        ld e,a
        ret

newline:
        xor a
        ld (CURX),a
        ld a,(CURY)
        inc a
        cp ROWS
        jr nc,scroll
        ld (CURY),a
        ret

; Scroll the text screen up one line; the cursor goes to the last line.
scroll: call mtab
        ld e,(hl)
        inc hl
        ld d,(hl)               ; DE = the top line
        inc hl
        ld c,(hl)
        inc hl
        ld b,(hl)               ; BC = bytes from line to line
        ld hl,0
        ld a,ROWS-1
.size:  add hl,bc
        dec a
        jr nz,.size
        ld a,4                  ; in pieces of 16 bytes
.div:   srl h
        rr l
        dec a
        jr nz,.div
        push hl
        ex de,hl                ; HL = the destination
        add hl,bc               ; the source
        pop de                  ; DE = the pieces
.chunk: push de
        push bc
        push hl
        call vaddr_r
        ld hl,SCRBUF
        ld bc,16*256+VDATA
        inir
        pop hl
        pop bc
        push bc
        push hl
        or a
        sbc hl,bc
        call vaddr_w
        ld hl,SCRBUF
        ld bc,16*256+VDATA
        otir
        pop hl
        ld de,16
        add hl,de
        pop bc
        pop de
        dec de
        ld a,d
        or e
        jr nz,.chunk
        ld a,ROWS-1             ; clear the last line
        ld (CURY),a
        xor a
.clr:   ld (CURX),a
        ld a,' '
        call put_char
        ld a,(CURX)
        inc a
        ld hl,TCOLS
        cp (hl)
        jr c,.clr
        xor a
        ld (CURX),a
        ret

; The cursor: in text mode the colours of the character under it are
; swapped; in tile mode the character stands on its head. The bitmap modes
; have no cursor.
cursor_toggle:
        ld a,(SMODE)
        cp 2
        jr nc,.flip
        call cell_addr
        inc hl                  ; the colour byte
        push hl
        call vaddr_r
        in a,(VDATA)
        ld c,a
        ld a,(SMODE)
        or a
        ld a,c
        jr nz,.tile
        rrca
        rrca
        rrca
        rrca
        jr .put
.tile:  xor 4                   ; mirror vertically
.put:   pop hl
        push af
        call vaddr_w
        pop af
        out (VDATA),a
.flip:  ld a,(CURON)
        xor 1
        ld (CURON),a
        ret

cursor_off:
        ld a,(CURON)
        or a
        ret z
        jr cursor_toggle

; ===========================================================================
;  Keyboard
; ===========================================================================

; Wait for a key; the cursor blinks meanwhile. Returns the code in A
; (K_ESC if ESC was pressed).
get_key:
        ld a,(ESCFLAG)
        or a
        jr nz,.esc
        call pop_key
        jr c,.got
        ld a,(FRAMES)           ; blink: on for 16 frames, off for 16
        and 16
        rrca
        rrca
        rrca
        rrca
        ld hl,CURON
        cp (hl)
        call nz,cursor_toggle
        halt
        jr get_key
.got:   push af
        call cursor_off
        pop af
        ret
.esc:   call cursor_off
        ld a,K_ESC
        ret

; Take a key from the buffer: carry set and A = its code, or no carry.
pop_key:
        ld a,(KBTAIL)
        ld hl,KBHEAD
        cp (hl)
        ret z                   ; empty (carry clear)
        ld e,a
        ld d,0
        ld hl,KEYBUF
        add hl,de
        inc a
        and 15
        ld (KBTAIL),a
        ld a,(hl)
        scf
        ret

; Read a line into the buffer at HL, at most RLMAX characters. Returns
; its length in B; the line ends with 0. ESC gives an empty line.
read_line:
        ld (hl),0
; The same with a text in the buffer already.
read_more:
        ld bc,0                 ; B = its length, C = characters before the cursor
        call .rest
.key:   push hl
        push bc
        call get_key
        pop bc
        pop hl
        cp K_ESC
        jr z,.esc
        cp K_RET
        jr z,.done
        cp K_DEL
        jr z,.del
        cp K_LEFT
        jr z,.left
        cp K_RIGHT
        jr z,.right
        cp ' '
        jr c,.key
        cp &80
        jr c,.store
        cp &90                  ; colour codes are kept and shown
        jr c,.key
        cp &A0
        jr nc,.key
.store: ld e,a
        ld a,(RLMAX)
        dec a
        cp b
        jr c,.key               ; the line is full
        inc b
        push hl
.ins:   ld a,(hl)
        ld (hl),e
        ld e,a
        inc hl
        or a
        jr nz,.ins
        ld (hl),a
        pop hl
        call .step
        ld a,(hl)
        or a
        jr z,.key
.tail:  push bc                 ; the rest again, a space, and back
        ld e,l
        call .rest
        call outsp
        call .back
.b:     ld a,l
        cp e
        jr z,.tdone
        dec hl
        call .over
        jr .b
.tdone: pop bc
        jr .key
.right: ld a,(hl)
        or a
        call nz,.step
        jr .key
.left:  call .prev
        jr .key
.del:   call .prev
        jr z,.key
        dec b
        push hl
.sh:    inc hl
        ld a,(hl)
        dec hl
        ld (hl),a
        inc hl
        or a
        jr nz,.sh
        pop hl
        jr .tail
.esc:   ld b,0                  ; forget the line
        or a
        sbc hl,bc
        ld (hl),b
.done:  push bc
        call .rest
        ld a,K_RET
        call print_char
        pop bc
        ret

; Print from the cursor to the end of the text; count along in B and C.
.rest:  ld a,(hl)
        or a
        ret z
        inc b
        call .step
        jr .rest
.step:  ld a,(hl)
        inc hl
        inc c
        jps outc
; One back in the text; Z if there is nothing before the cursor.
.prev:  ld a,c
        or a
        ret z
        dec c
        dec hl
        call .over
        or 1
        ret
.over:  ld a,(hl)               ; back over (HL): a colour code has no width
        and &F0
        cp &90
        ret z
.back:  push hl
        ld hl,CURX
        ld a,(hl)
        dec (hl)
        or a
        jr nz,.o
        ld a,(TCOLS)
        dec a
        ld (hl),a
        inc hl
        dec (hl)
.o:     pop hl
        ret

; Scan the keyboard (called 50 times a second from the frame interrupt).
; A key counts once it reads the same in two scans running.
kb_scan:
        ; modifiers first: row 9, bits 5-7
        ld a,9
        out (KBD),a
        in a,(KBD)
        cpl
        rlca
        rlca
        rlca
        and 7                   ; bit 0 shift, 1 ctrl, 2 aurora
        ld c,a
        ld a,(SHIFTS)
        and 8
        or c
        ld (SHIFTS),a
        ld c,0                  ; row
.row:   ld a,c
        out (KBD),a
        in a,(KBD)
        cpl
        ld b,a                  ; B = raw state, 1 = down
        ld hl,KEYRAW
        ld e,c
        ld d,0
        add hl,de
        ld a,(hl)
        ld (hl),b
        cp b
        jr nz,.next             ; still bouncing
        ld hl,KEYMAP
        add hl,de
        ld a,(hl)
        cpl
        and b                   ; newly pressed
        ld (hl),b
        jr z,.next
        ld e,a                  ; E = new keys of this row
        ld d,0                  ; D = column
.bit:   srl e
        jr nc,.nobit
        push bc
        push de
        ld a,c
        add a,a
        add a,a
        add a,a
        add a,d                 ; matrix position
        ld (REPKEY),a
        ld b,a
        ld a,30                 ; repeat after 0.6 s
        ld (REPCNT),a
        ld a,b
        call key_event
        pop de
        pop bc
.nobit: inc d
        ld a,e
        or a
        jr nz,.bit
.next:  inc c
        ld a,c
        cp 10
        jr c,.row
        ; auto-repeat
        ld a,(REPKEY)
        cp &FF
        ret z
        ld b,a
        srl a
        srl a
        srl a                   ; row
        ld e,a
        ld d,0
        ld hl,KEYMAP
        add hl,de
        ld a,b
        and 7
        ld c,a                  ; column
        ld a,(hl)
.shift: dec c
        jp m,.test
        rrca
        jr .shift
.test:  and 1
        jr z,.stop
        ld hl,REPCNT
        dec (hl)
        ret nz
        ld (hl),4               ; then 12 times a second
        ld a,b
        jr key_event
.stop:  ld a,&FF
        ld (REPKEY),a
        ret

; A key at matrix position A was pressed: translate it and buffer it.
key_event:
        cp 8*8+6                ; Caps Lock
        jr nz,.notcaps
        ld a,&FF                ; Caps Lock does not repeat
        ld (REPKEY),a
        ld a,(SHIFTS)
        xor 8
        ld (SHIFTS),a
        jr update_leds
.notcaps:
        ld e,a
        ld d,0
        ld hl,keytab
        add hl,de
        ld c,(hl)               ; unshifted code
        ld a,c
        or a
        ret z                   ; modifier or no code
        ld a,(SHIFTS)
        ld b,a
        ; AURORA + 0-9 / A-F: colour codes &90-&9F
        bit 2,b
        jr z,.notaur
        ld a,c
        sub '0'
        cp 10
        jr c,.colour
        ld a,c
        sub 'a'
        cp 6
        ret nc
        add a,10
.colour:
        or &90
        jr .put
.notaur:
        ; letters: upper case if Caps Lock XOR Shift
        ld a,c
        cp 'a'
        jr c,.other
        cp 'z'+1
        jr nc,.other
        bit 1,b                 ; CTRL + letter
        jr z,.noctrl
        and 31
        jr .put
.noctrl:
        ld a,b
        rrca
        rrca
        rrca                    ; caps lock to bit 0
        xor b                   ; XOR shift
        and 1
        ld a,c
        jr z,.put
        sub 32
        jr .put
.other: ld a,e
        cp 51
        ld a,c
        jr nc,.put
        bit 0,b
        jr z,.put
        ld hl,keytab_shift
        add hl,de
        ld a,(hl)
.put:   cp K_ESC                ; ESC breaks; it is not buffered
        jr nz,.buf
        ld a,1
        ld (ESCFLAG),a
        ld a,(KBHEAD)
        ld (KBTAIL),a
        ret
.buf:   ld c,a
        ld a,(KBHEAD)
        ld e,a
        inc a
        and 15
        ld hl,KBTAIL
        cp (hl)
        ret z                   ; buffer full: the key is lost
        ld (KBHEAD),a
        ld d,0
        ld hl,KEYBUF
        add hl,de
        ld (hl),c
        ret

update_leds:
        ld a,(SHIFTS)
        and 8
        rrca                    ; bit 3 -> bit 2
        or 1                    ; keep the BASIC ROM switched in
        out (SYS),a
        ret

; Key codes per matrix position (see KEYBOARD.md). 0 = no code.
keytab:
        db "12345678"
        db "90-=",K_DEL,K_ESC,K_TAB,"["
        db "qwertyui"
        db "op]",K_RET,"asdf"
        db "ghjkl;'#"
        db "\\zxcvbnm"
        db ",./",&81,&82,&83,&84,&85
        db "01234567"
        db "89.",K_RET,"+-",0,&86
        db " ",K_UP,K_DOWN,K_LEFT,K_RIGHT,0,0,0
keytab_shift:
        db "!\"",&60,"$%^&*"
        db "()_+",K_DEL,K_ESC,K_TAB,"{"
ready_msg: db "Ready",K_RET,0,0       ; (letters never look here)
        db 0,0,"}",K_RET
mix_bits: db 1,2,4,0
fp_one: db 0,0,0,0,&81          ; 1
        db ":@~|"
fp_half: db 0,0,0,0,&80         ; 0.5
        db 0,0,"<>?"

; ===========================================================================
;  Interrupt routines
; ===========================================================================
frame_irq:
        ld hl,(FRAMES)
        inc hl
        ld (FRAMES),hl
        ld a,h
        or l
        jr nz,.fx
        ld hl,FRAMES+2
        inc (hl)
        ; The palette first: the bands of the last frame are still in it, and
        ; the bottom border shows palette register 1 until it is back. The
        ; sound takes longer when a note starts, so after it the border
        ; would get a stripe of the last band every new note.
.fx:    ld a,(BANDON)
        or a
        call nz,band_frame
        call sound_tick
        ld a,(FXON)
        or a
        jr z,.keys
        ld hl,FXPHASE
        inc (hl)
        ld a,(hl)
        rrca
        rrca
        and 31                  ; band 0 colour
        call fx_colour
        ld a,1                  ; next change just after line 3: ask two
        ld (FXLINE),a           ; lines earlier, see line_irq
        ld a,R_LINE
        out (VREG),a
        ld a,1
        out (VVAL),a
.keys:  jp kb_scan

; A = the IRIS status: the frame, and what the events need.
irq_rest:
        ld hl,EVPEND
        bit 4,a                 ; two sprites touched
        jr z,.frame
        set 3,(hl)
.frame: rlca
        ret nc
        call frame_irq
        ld hl,TIMERS
        ld c,&40                ; its bit in EVPEND: &40, &80, 1, 2
.timer: ld e,(hl)
        inc hl
        ld d,(hl)
        ld a,d
        or e
        jr z,.next              ; not running
        dec de
        ld a,d
        or e
        jr nz,.put
        ld a,(EVPEND)
        or c
        ld (EVPEND),a
        inc hl                  ; start again (EVERY), or stay at 0
        ld e,(hl)
        inc hl
        ld d,(hl)
        dec hl
        dec hl
.put:   ld (hl),d
        dec hl
        ld (hl),e
        inc hl
.next:  inc hl
        inc hl
        inc hl
        rlc c
        bit 2,c
        jr z,.timer
        ret

; The Aurora effect: every 4 lines a new background colour.
line_irq:
        ld a,(BANDON)
        or a
        jp nz,band_line
        ld a,(FXON)
        or a
        ret z
        ld b,13                 ; the work takes longer than one line: wait
.over:  djnz .over              ; past the picture of the next, or it shows
        ld a,(FXLINE)
        add a,4
        ld (FXLINE),a
        rrca
        rrca
        ld c,a                  ; band number, in the low 5 bits
        ld a,(FXPHASE)
        rrca
        rrca
        add a,c
        and 31
        call fx_colour
        ld a,R_LINE
        out (VREG),a
        ld a,(FXLINE)
        cp 192
        jr c,.set
        ld a,255                ; no more this frame
.set:   out (VVAL),a
        ret

; Palette register 1 (the background) = colour A of the aurora table.
fx_colour:
        ld e,a
        ld d,0
        ld hl,fx_table
        add hl,de
        ld a,R_PAL+1
        out (VREG),a
        ld a,(hl)
        out (VVAL),a
        ret

fx_table:
        db &01,&05,&04,&08,&09,&0D,&0E,&0A,&0B,&07,&17,&13,&23,&22,&12,&11
        db &11,&12,&22,&23,&13,&17,&07,&0B,&0A,&0E,&0D,&09,&08,&04,&05,&01

; Show the Aurora logo over the moving colours for 3 seconds (a key skips it).
aurora_effect:
        ld a,12
        ld (CURY),a
        ld a,7
        ld (CURX),a
        ld hl,logo
        call print_str
        ld a,14
        ld (CURY),a
        ld a,10
        ld (CURX),a
        ld hl,logo2
        call print_str
        call chime
        ld a,R_BORDER           ; a black frame around the colours
        ld c,0
        call set_reg
        ld a,1
        ld (FXON),a
        ld c,&64             ; line interrupts on as well
        call mode_c
        ld b,150                ; frames (the line interrupts also end a HALT)
.wait:  ld a,(FRAMES)
        ld c,a
.frame: halt
        ld a,(FRAMES)
        cp c
        jr z,.frame
        ld a,(KBTAIL)
        ld hl,KBHEAD
        cp (hl)
        jr nz,.skip
        djnz .wait
.done:  xor a
        ld (FXON),a
        ld c,&24
        jps mode_c
.skip:  ld a,(KBHEAD)           ; swallow the key
        ld (KBTAIL),a
        jr .done

logo:   db &9F,"A L B I O N    A U R O R A",0
logo2:  db "colour without compromise",0

; ===========================================================================
;  Sound
; ===========================================================================
sound_init:
        ld a,&3F
        ld (MIXER),a
        xor a
        ld (SNDDUR),a
        ld (SNDDUR+1),a
        ld (SNDDUR+2),a
        ld (SNDN),a
        ld (SNDN+1),a
        ld (SNDN+2),a
        ld hl,ay_silent
        jr ay_table
chime:  ld hl,ay_chime
; Write AY registers from a table of register,value pairs ending with &FF.
ay_table:
        ld a,(hl)
        cp &FF
        ret z
        out (AYSEL),a
        inc hl
        ld a,(hl)
        out (AYDAT),a
        inc hl
        jr ay_table

ay_silent:
        db 7,&3F, 8,0, 9,0, 10,0, 13,0, &FF
ay_chime:                       ; C, E and G, dying away on the envelope
        db 0,209&255, 1,0
        db 2,166, 3,0
        db 4,139, 5,0
        db 11,&00, 12,&10
        db 8,&10, 9,&10, 10,&10
        db 7,&38
        db 13,0
        db &FF

        include "basic.asm"

; ===========================================================================
font:   incbin "font7.bin"

        assert $ <= &4000, "ROM is full"
