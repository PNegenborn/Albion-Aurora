; ===========================================================================
;  The tests of the SC-1 and of the bench ROM.
;
;  Everything up to "b_stack" works WITHOUT RAM: no stack, no CALL, only the
;  registers of the Z80. A board that has just been soldered may have nothing
;  else. What goes wrong there is told by the CAPS light and by beeps:
;     1  IRIS does not answer        2  video RAM, the chip of the even bytes
;     3  video RAM, the odd bytes    4  RAM       5  the RAM behind this ROM
; ===========================================================================
; the screen: text mode, names at &0000, characters at &0800
WHITE   equ &17
GREEN   equ &12
GREY    equ &18
YELLOW  equ &14
HEADING equ &71
BADCOL  equ &37
DOWNCOL equ &40
SOAK    equ &1000           ; in video RAM, where no RAM test comes: 1 = over
                            ; and over, and the number of rounds (BCD, 2 bytes)
; RAM. Low bytes below &80 where it matters: rows that every 4164 refreshes
B_ST    equ &8000           ; interrupts: frames, lines
B_SEEN  equ &8010           ; 10: keys that have been down
B_NOW   equ &8020           ; 10: keys that are down
B_HOLD  equ &8030           ; how long ESC has been down
B_NEXT  equ &8031           ; the page that the fire button takes
B_LEFT  equ &8032
B_CAS   equ &8033           ; port &40 as it is now
B_TONE  equ &8034
B_JOYS  equ &8035           ; 2: directions that have been used
B_RES   equ &8037           ; RESET has been pressed
B_SP    equ &8180
B_VEC   equ &8200           ; 257 bytes &83: whatever the bus says, &8383
B_INT   equ &8383
B_COPY  equ &8400
WAIT4S  equ 4200            ; x 3341 T-states

bench:  di
        ld a,MYSYS+4
        out (SYS),a
        ld hl,b_quiet           ; no sound
        ld b,(b_quiet_e-b_quiet)/2
.q:     ld a,(hl)
        out (AYREG),a
        inc hl
        ld a,(hl)
        out (AYDAT),a
        inc hl
        djnz .q
        in a,(VCTRL)            ; IRIS: the toggle of its address port
; ---- 1: does IRIS answer? A register that can be read back ----
        ld a,16
        out (VREG),a
        ld a,&2A
        out (VVAL),a
        in a,(VVAL)
        ld e,1
        cp &2A
        jp nz,b_alarm
        ld a,&15
        out (VVAL),a
        in a,(VVAL)
        cp &15
        jp nz,b_alarm
        ld hl,b_regs
        ld b,(b_regs_e-b_regs)/2
.r:     ld a,(hl)
        out (VREG),a
        inc hl
        ld a,(hl)
        out (VVAL),a
        inc hl
        djnz .r
; ---- 2: video RAM, twice, the second time upside down ----
; The bytes are a row that repeats after 255: so it never fits on 256, and an
; address line that is loose shows up as well.
        ld ixh,0
        ld e,0                  ; wrong bits in the even bytes
        ld c,0                  ; and in the odd ones
.vp:    xor a
        out (VCTRL),a
        ld a,&40
        out (VCTRL),a
        ld hl,&4000
        ld d,1
.vw:    ld a,d
        xor ixh
        out (VDATA),a
        ld a,d
        add a,a
        jr nc,.vn
        xor &1D
.vn:    ld d,a
        dec hl
        ld a,h
        or l
        jr nz,.vw
        out (VCTRL),a           ; read from 0
        out (VCTRL),a
        ld h,&40
        ld d,1
.vr:    in a,(VDATA)
        xor d
        xor ixh
        jr z,.vok
        bit 0,l                 ; HL counts down: an even number, an even byte
        jr nz,.vodd
        or e
        ld e,a
        jr .vok
.vodd:  or c
        ld c,a
.vok:   ld a,d
        add a,a
        jr nc,.vm
        xor &1D
.vm:    ld d,a
        dec hl
        ld a,h
        or l
        jr nz,.vr
        dec ixh
        ld a,ixh
        inc a
        jr z,.vp
        ld a,e
        ld e,2
        or a
        jp nz,b_alarm
        inc e
        ld a,c
        or a
        jp nz,b_alarm
; ---- the screen ----
        out (VCTRL),a           ; clear
        ld a,&40
        out (VCTRL),a
        ld hl,&0900
.cl:    ld a,l
        and 1
        jr z,.cs
        ld a,WHITE-' '
.cs:    add a,' '
        out (VDATA),a
        dec hl
        ld a,h
        or l
        jr nz,.cl
        ld hl,b_font            ; the characters, at &0900
        ld de,768
.fo:    ld a,(hl)
        out (VDATA),a
        inc hl
        dec de
        ld a,d
        or e
        jr nz,.fo
        xor a                   ; one round, unless somebody asks for more
        out (VCTRL),a
        ld a,&50
        out (VCTRL),a
        xor a
        out (VDATA),a
        ld b,2
.so:    out (VDATA),a
        djnz .so
        out (VREG),a            ; picture on
        ld a,4
        out (VVAL),a
        ld hl,b_t_head
        ld iy,.t1
        jp b_nsay
.t1:    ld hl,b_t_video
        ld iy,b_ram
        jp b_nsay
; ---- 3: the RAM that can be seen ----
b_ram:  ld hl,b_t_ram
        ld iy,.t2
        jp b_nsay
.t2:    ld iyh,RAMLO
        ld iyl,RAMHI
        exx
        ld hl,.done
        ld de,WAIT4S
        exx
        jp rt
.done:  exx
        ld a,e
        or a
        jp z,b_stack
        ld d,4
        jp b_rambad

; ---------------------------------------------------------------------------
;  RAM test, from page IYH up to page IYL, with registers only.
;  DE' = how long to wait before the last look, 0 = do not; HL' = where to go
;  after it, with the other registers in (EXX).
;  E = the bits that were wrong, C = AND of the low bytes of all wrong
;  addresses, IXL = the bits that were wrong before the wait.
;  Only relative jumps: it also runs as a copy in RAM, to test page 0 or 3
;  behind this ROM. That starts at rt_go.
; ---------------------------------------------------------------------------
rt_go:  ld a,4
        out (SYS),a
rt:     ld ixh,0
        ld ixl,0
        ld e,0
        ld c,&FF
.pass:  ld a,iyh
        ld h,a
        ld l,0
        ld d,1
.w:     ld a,d
        xor ixh
        ld (hl),a
        ld a,d
        add a,a
        jr nc,.n
        xor &1D
.n:     ld d,a
        inc hl
        ld a,h
        cp iyl
        jr nz,.w
.verify: ld a,iyh
        ld h,a
        ld l,0
        ld d,1
.v:     ld a,d
        xor ixh
        xor (hl)
        jr z,.ok
        or e
        ld e,a
        ld a,l
        and c
        ld c,a
.ok:    ld a,d
        add a,a
        jr nc,.m
        xor &1D
.m:     ld d,a
        inc hl
        ld a,h
        cp iyl
        jr nz,.v
        ld a,ixh
        or a
        jr nz,.second
        dec ixh                 ; and once more, upside down
        jr .pass
.second: exx
        ld a,d
        or e
        jr z,.end
        exx
        ld a,e
        ld ixl,a
        exx
        xor a                   ; the Z80 refreshes rows 0 to 127 only: bit 7
        ld r,a                  ; of R stays as it is. A chip with 256 rows
.wait:  ld b,0                  ; now forgets the other half
.d:     djnz .d
        dec de
        ld a,d
        or e
        jr nz,.wait
        exx
        jr .verify
.end:   jp (hl)
rt_back: ld a,MYSYS+4
        out (SYS),a
        exx
        ret
rt_end:

; ---------------------------------------------------------------------------
;  RAM is wrong: which bits. D = the number for the light.
; ---------------------------------------------------------------------------
b_rambad:
        ld a,(5*80)&255         ; wipe the rest of the screen
        out (VCTRL),a
        ld a,(5*80)/256+&40
        out (VCTRL),a
        ld hl,19*40
.wipe:  ld a,' '
        out (VDATA),a
        ld a,WHITE
        out (VDATA),a
        dec hl
        ld a,h
        or l
        jr nz,.wipe
        ld hl,b_t_rambad
        ld iy,.b1
        jp b_nsay
.b1:                            ; how many rounds went well?
        ld hl,b_t_rounds
        ld iy,.b2
        jp b_nsay
.b2:    ld a,1
        out (VCTRL),a
        ld a,&10
        out (VCTRL),a
        in a,(VDATA)
        ld h,a
        in a,(VDATA)
        ld l,a
        ld a,(10*80+30*2)&255
        out (VCTRL),a
        ld a,(10*80+30*2)/256+&40
        out (VCTRL),a
        ld b,4
.dg:    ld a,h                  ; four digits of HL
        rrca
        rrca
        rrca
        rrca
        and 15
        add a,'0'
        out (VDATA),a
        ld a,WHITE
        out (VDATA),a
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        djnz .dg
        ld a,(7*80+12*2)&255    ; bits 0 to 7
        out (VCTRL),a
        ld a,(7*80+12*2)/256+&40
        out (VCTRL),a
        ld b,8
        ld h,e
.bit:   ld a,'8'
        sub b
        out (VDATA),a
        ld a,GREEN
        rrc h
        jr nc,.good
        ld a,BADCOL
.good:  out (VDATA),a
        ld a,' '
        out (VDATA),a
        ld a,WHITE
        out (VDATA),a
        djnz .bit
        ld hl,b_t_red
        ld iy,.b4
        jp b_nsay
.b4:    ld hl,b_t_chip
        ld iy,.b5
        jp b_nsay
.b5:    ld hl,b_t_red           ; what does it look like?
        ld a,ixl
        or a
        jr z,.forgot
        ld a,e
        inc a
        jr nz,.say
        ld hl,b_t_all
        jr .say
.forgot: ld a,d
        cp 5                    ; (there was no wait there)
        jr z,.say
        ld hl,b_t_forgot
        bit 7,c
        jr z,.say
        ld hl,b_t_rows
.say:   ld iy,.b3
        jp b_nsay
.b3:    ld e,d
; ---------------------------------------------------------------------------
;  The CAPS light and beeps, E times, for ever
; ---------------------------------------------------------------------------
b_alarm: ld a,1                 ; the border red, if there is a border
        out (VREG),a
        ld a,3
        out (VVAL),a
        ld a,19
        out (VREG),a
        ld a,&30
        out (VVAL),a
        ld hl,b_beep
        ld b,4
.s:     ld a,(hl)
        out (AYREG),a
        inc hl
        ld a,(hl)
        out (AYDAT),a
        inc hl
        djnz .s
.round: ld d,e
.one:   ld a,MYSYS+4
        out (SYS),a
        ld a,8
        out (AYREG),a
        ld a,13
        out (AYDAT),a
        ld bc,27000             ; a fifth of a second
.on:    dec bc
        ld a,b
        or c
        jr nz,.on
        ld a,MYSYS
        out (SYS),a
        xor a
        out (AYDAT),a
        ld bc,40000
.off:   dec bc
        ld a,b
        or c
        jr nz,.off
        dec d
        jr nz,.one
        ld bc,0
.gap:   dec bc
        ld a,b
        or c
        jr nz,.gap
.gap2:  dec bc
        ld a,b
        or c
        jr nz,.gap2
        jr .round

; Text at HL to the screen, without RAM: address, colour, characters, 0.
; Goes on at IY.
b_nsay: ld a,(hl)
        inc hl
        out (VCTRL),a
        ld a,(hl)
        inc hl
        or &40
        out (VCTRL),a
        ld a,(hl)
        inc hl
        ex af,af'
.c:     ld a,(hl)
        inc hl
        or a
        jr z,.end
        out (VDATA),a
        ex af,af'
        out (VDATA),a
        ex af,af'
        jr .c
.end:   jp (iy)

; ===========================================================================
;  From here on there is RAM, and life is easy
; ===========================================================================
b_stack: ld sp,B_SP
        ld hl,b_t_ramok
        call b_say
        ld hl,rt_go             ; the 16K behind this ROM
        ld de,B_COPY
        ld bc,rt_end-rt_go
        ldir
        ld iyh,HIDLO
        ld iyl,HIDHI
        exx
        ld hl,B_COPY+rt_back-rt_go
        ld de,0
        exx
        call B_COPY
        ld a,e
        or a
        ld d,5
        jp nz,b_rambad
        ld hl,&45ED             ; the RESET button: RETN
        ld (&0066),hl           ; (in the bench ROM it has its own)
        ld hl,b_t_hidok
        call b_say
        ld hl,B_ST              ; variables
        ld b,64
.z:     ld (hl),0
        inc hl
        djnz .z
        ld hl,SOAK              ; over and over?
        call b_vread
        in a,(VDATA)
        or a
        jp nz,b_again

; ---- the ROM ----
        ld a,SUMSYS+4
        out (SYS),a
        ld hl,0                 ; the sum: HL = HL * 2 (around) + byte
        ld de,0
.rom:   add hl,hl
        jr nc,.r0
        inc hl
.r0:    ld a,(de)
        ld c,a
        ld b,0
        add hl,bc
        inc de
        ld a,d
        cp SUMLEN/256
        jr c,.rom
        jr nz,.r1
        ld a,e
        cp SUMLEN&255
        jr nz,.rom
.r1:    ld a,MYSYS+4
        out (SYS),a
        ld de,(ROMSUM)
        or a
        sbc hl,de
        ld a,h
        or l
        ld de,b_t_rom
        call b_result

; ---- the frame: 8 pictures against the clock of the Z80 ----
        ld de,0
        ld b,8
        call b_frame            ; (the first may be an old one)
        call b_frame
.fr:    ld hl,0
.f1:    inc hl                  ; 48 T-states a turn
        bit 7,h
        jr nz,.f2
        in a,(VCTRL)
        rla
        jr nc,.f1
.f2:    add hl,de
        ex de,hl
        djnz .fr
        ld hl,-11530            ; 8 x 69888 / 48 = 11648, and 1 per cent
        add hl,de
        jr nc,.f3
        ld de,-236
        add hl,de
        ccf
.f3:    ld a,0                  ; carry = good
        adc a,a
        dec a
        ld de,b_t_frame
        call b_result

; ---- interrupts: ten pictures, one of each kind in every picture ----
        ld hl,B_VEC
        ld de,B_VEC+1
        ld bc,256
        ld (hl),B_INT/256
        ldir
        ld hl,b_int
        ld de,B_INT
        ld bc,b_int_e-b_int
        ldir
        ld a,B_VEC/256
        ld i,a
        im 2
        ld a,8
        ld c,100
        call b_reg
        call b_frame
        xor a
        ld c,&64
        call b_reg
        ei
        ld bc,26880
.i1:    dec bc
        ld a,b
        or c
        jr nz,.i1
        di
        xor a
        ld c,4
        call b_reg
        in a,(VCTRL)
        ld a,(B_ST)
        ld de,b_t_int
        call .ten
        ld a,(B_ST+1)
        ld de,b_t_line
        call .ten
        jr b_sound
.ten:   sub 9                   ; 9, 10 or 11
        cp 3
        sbc a,a
        inc a
        jp b_result

b_int:  push af                 ; (runs at B_INT)
        push hl
        in a,(VCTRL)
        ld hl,B_ST
        rla
        jr nc,.nf
        inc (hl)
.nf:    inc hl
        rla
        jr nc,.nl
        inc (hl)
.nl:    inc hl                  ; stuck? Then not for ever
        inc (hl)
        bit 6,(hl)
        pop hl
        jr nz,.stop
        pop af
        ei
        ret
.stop:  pop af
        ret
b_int_e:

; ---- the registers of the sound chip ----
b_sound: ld hl,b_masks
        ld bc,&0E00             ; 14 registers, and C = what is wrong
        ld d,0
.a1:    ld e,&AA
        call .try
        ld e,&55
        call .try
        inc hl
        inc d
        djnz .a1
        call b_silence
        ld a,c
        ld de,b_t_ay
        call b_result
        jr b_menu
.try:   ld a,d
        out (AYREG),a
        ld a,e
        and (hl)
        ld e,a
        out (AYDAT),a
        in a,(AYDAT)
        xor e
        or c
        ld c,a
        ret

; ===========================================================================
;  The menu
; ===========================================================================
b_menu: ld hl,b_t_menu
        call b_lines
        xor a
        ld (B_NEXT),a
.first: ld d,100                ; first everything up; but a key that is stuck
.up:    call b_frame            ; must not stop the rest
        push de
        call b_scan
        pop de
        jr z,.wait
        dec d
        jr nz,.up
.wait:  call b_frame
        call b_scan
        ld a,(B_NOW)
        ld b,6
        ld c,0
.k:     rrca
        jp c,.go
        inc c
        djnz .k
        ld a,14                 ; the fire button takes them one by one
        out (AYREG),a
        in a,(AYDAT)
        and 16
        jr nz,.wait
        ld a,(B_NEXT)
        ld c,a
        inc a
        cp 6
        jr c,.nx
        xor a
.nx:    ld (B_NEXT),a
.go:    ld a,c
        add a,a
        ld e,a
        ld d,0
        ld hl,b_pages
        add hl,de
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        ld de,b_back
        push de
        jp (hl)
b_pages: dw p_keys,p_sound,p_colour,start,p_socket,p_soak

; Back from a page: the menu alone.
b_back: call b_silence
        ld hl,b_regs
        ld b,(b_regs_e-b_regs)/2
.r:     ld a,(hl)
        inc hl
        ld c,(hl)
        inc hl
        call b_reg
        djnz .r
        call b_page
        xor a
        ld c,4
        call b_reg
        ld a,(B_NEXT)
        push af
        ld hl,b_t_menu
        call b_lines
        pop af
        ld (B_NEXT),a
        jp b_menu.first

; ===========================================================================
;  1: keys, joysticks and RESET. ESC, for a second and a half, goes back.
; ===========================================================================
p_keys: call b_page
        ld hl,b_t_keys
        call b_lines
        ld hl,B_SEEN
        ld b,B_RES+1-B_SEEN
.z:     ld (hl),0
        inc hl
        djnz .z
.loop:  call b_frame
        call b_scan
        ld hl,B_NOW
        ld de,B_SEEN
        ld b,10
.or:    ld a,(de)
        or (hl)
        ld (de),a
        inc de
        inc hl
        djnz .or
        ld a,80
        ld (B_LEFT),a
        ld ix,b_names
        ld iy,B_SEEN
        ld hl,4*80+4*2
        ld b,10
.row:   push bc
        push hl
        call b_vwrite
        pop hl
        ld c,(iy+0)
        ld d,(iy+B_NOW-B_SEEN)
        inc iy
        ld b,8
.cell:  ld e,GREY
        rrc c
        jr nc,.un
        ld a,(B_LEFT)
        dec a
        ld (B_LEFT),a
        ld e,GREEN
.un:    rrc d
        jr nc,.up
        ld e,DOWNCOL
.up:    push bc
        ld b,3
.ch:    ld a,(ix+0)
        inc ix
        out (VDATA),a
        ld a,e
        out (VDATA),a
        djnz .ch
        ld a,' '
        out (VDATA),a
        ld a,WHITE
        out (VDATA),a
        pop bc
        djnz .cell
        ld de,80
        add hl,de
        pop bc
        djnz .row
        ld hl,15*80+4*2         ; how many to go
        call b_vwrite
        ld a,(B_LEFT)
        ld l,a
        ld h,0
        call b_number
        ld hl,17*80+12*2        ; the joysticks
        ld de,&0E00+(B_JOYS&255)
        call .joy
        ld hl,18*80+12*2
        ld de,&0F00+((B_JOYS+1)&255)
        call .joy
        ld hl,19*80+12*2        ; RESET
        call b_vwrite
        in a,(SYS)
        rla
        ld a,(B_RES)
        ld e,DOWNCOL
        jr c,.rup
        ld a,1
        ld (B_RES),a
        jr .rs
.rup:   ld e,GREY
        or a
        jr z,.rs
        ld e,GREEN
.rs:    ld hl,b_t_button
        ld b,6
        call .word
        ld a,(B_NOW+1)          ; ESC
        ld hl,B_HOLD
        and 32
        jr nz,.esc
        ld (hl),a
        jp .loop
.esc:   inc (hl)
        ld a,(hl)
        cp 75
        jp c,.loop
        ret
; Joystick register D at HL on the screen; E = where it is remembered.
.joy:   push de
        call b_vwrite
        pop de
        ld a,d
        out (AYREG),a
        in a,(AYDAT)
        cpl
        and 63
        ld c,a                  ; now
        ld d,B_JOYS/256
        ld a,(de)
        or c
        ld (de),a
        ld d,a                  ; ever
        ld hl,b_t_joy
        ld ixl,6
.jw:    ld e,GREY
        rrc d
        jr nc,.j1
        ld e,GREEN
.j1:    rrc c
        jr nc,.j2
        ld e,DOWNCOL
.j2:    ld b,3
        call .word
        ld a,' '
        out (VDATA),a
        ld a,WHITE
        out (VDATA),a
        dec ixl
        jr nz,.jw
        ret
.word:  ld a,(hl)
        inc hl
        out (VDATA),a
        ld a,e
        out (VDATA),a
        djnz .word
        ret

; ===========================================================================
;  2: sound. Every voice in turn.
; ===========================================================================
p_sound: call b_page
        ld hl,b_t_sound
        call b_lines
.again: ld ix,b_voices
        ld b,6
        ld hl,5*80+2*2
.one:   push bc
        push hl
        ld a,DOWNCOL
        call .mark
.set:   ld a,(ix+0)             ; its registers
        inc ix
        cp &FF
        jr z,.play
        out (AYREG),a
        ld a,(ix+0)
        inc ix
        out (AYDAT),a
        jr .set
.play:  ld b,55
.w:     push bc
        call b_frame
        call b_scan
        pop bc
        ld a,(B_NOW+1)
        and 32
        jr nz,.stop
        djnz .w
        call b_silence
        pop hl
        push hl
        ld a,WHITE
        call .mark
        ld b,12
.g:     call b_frame
        djnz .g
        pop hl
        ld de,160
        add hl,de
        pop bc
        djnz .one
        jr .again
.stop:  pop hl
        pop bc
        ret
; Colour A for the 24 characters at HL.
.mark:  ld c,a
        ld b,24
        inc hl
.m:     push hl
        call b_vwrite
        pop hl
        ld a,c
        out (VDATA),a
        inc hl
        inc hl
        djnz .m
        ret

; ===========================================================================
;  3: the colours: every step of every resistor ladder
; ===========================================================================
p_colour: xor a
        ld c,0
        call b_reg
        ld hl,b_ladder
        ld b,13
        ld a,16
.p:     ld c,(hl)
        inc hl
        call b_reg
        inc a
        djnz .p
        ld a,1                  ; border black
        ld c,0
        call b_reg
        ld hl,0
        call b_vwrite
        ld c,24                 ; rows
.row:   ld a,24
        sub c
        ld e,0
        cp 20
        jr nc,.set              ; the last lines are for the words
        rrca
        rrca
        and 7                   ; 5 lines a colour would not divide: 4 of 4
        cp 4
        jr nc,.set
        ld e,a
        add a,a
        add a,e
        ld e,a                  ; the first pot of this colour - 1
        ld d,1
        jr .cells
.set:   ld d,0
.cells: ld b,40
.cell:  ld a,' '
        out (VDATA),a
        ld a,d
        or a
        jr z,.black
        ld a,40
        sub b
        cp 10
        ld a,0
        jr c,.black             ; step 0 is black in every colour
        ld a,30
        sub b
        ld l,1
.st:    sub 10
        jr c,.have
        inc l
        jr .st
.have:  ld a,l
        add a,e
        add a,a
        add a,a
        add a,a
        add a,a
.black: or 12
        out (VDATA),a
        djnz .cell
        dec c
        jr nz,.row
        ld hl,b_t_colour
        call b_lines
        xor a
        ld c,4
        call b_reg
; until ESC
b_esc:  call b_frame
        call b_scan
        ld a,(B_NOW+1)
        and 32
        jr z,b_esc
        ret

; ===========================================================================
;  5: the cassette and the printer
; ===========================================================================
p_socket: call b_page
        ld hl,b_t_socket
        call b_lines
        xor a
        ld (B_CAS),a
        ld (B_TONE),a
.loop:  ld hl,0                 ; edges on EAR in a quarter of a second
        ld de,10000             ; turns of 87 T-states or so
        ld a,(B_CAS)
        ld c,a
        in a,(&40)
        and 128
        ld b,a
.t:     in a,(&40)
        and 128
        cp b
        jr z,.same
        ld b,a
        inc hl
.same:  ld a,(B_TONE)           ; and 1 kHz on MIC: a change every 16 turns
        or a
        jr z,.quiet
        ld a,e
        and 15
        jr nz,.quiet
        ld a,c
        xor 1
        ld c,a
        out (&40),a
.quiet: dec de
        ld a,d
        or e
        jr nz,.t
        ld a,c
        ld (B_CAS),a
        push hl
        ld hl,5*80+20*2
        call b_vwrite
        pop hl
        add hl,hl
        add hl,hl
        call b_number
        ld hl,14*80+20*2        ; the printer: ready or busy
        call b_vwrite
        in a,(&50)
        rra
        ld hl,b_t_ready
        jr nc,.pr
        ld hl,b_t_busy
.pr:    ld b,18
        ld e,WHITE
        call p_keys.word
        call b_scan
        ld a,(B_NOW+1)
        and 32
        jr nz,.stop
        ld a,(B_NOW+5)          ; M: the motor
        rla
        ld a,(B_CAS)
        res 1,a
        jr nc,.mo
        set 1,a
.mo:    ld (B_CAS),a
        out (&40),a
        ld a,(B_NOW+2)          ; T: the tone, as long as it is down
        and 16
        ld (B_TONE),a
        ld a,(B_NOW+3)          ; P: print a line
        and 2
        call nz,.print
        jp .loop
.stop:  xor a
        out (&40),a
        ret
.print: ld hl,b_t_line2
.c:     ld a,(hl)
        inc hl
        or a
        ret z
        ld c,a
        ld de,0                 ; a second or so for every character
.busy:  in a,(&50)
        rra
        jr nc,.send
        dec de
        ld a,d
        or e
        jr nz,.busy
        ret
.send:  ld a,c
        out (&50),a
        out (&51),a
        jr .c

; ===========================================================================
;  6: the RAM, over and over. The count is in video RAM: the RAM test
;  leaves nothing alone.
; ===========================================================================
p_soak: call b_page
        ld hl,b_t_soak
        call b_lines
        ld hl,SOAK
        call b_vwrite
        ld a,1
        out (VDATA),a
        dec a
        out (VDATA),a
        out (VDATA),a
        jp b_ram
b_again: ld hl,SOAK+1
        call b_vread
        in a,(VDATA)
        ld h,a
        in a,(VDATA)
        add a,1
        daa
        ld l,a
        ld a,h
        adc a,0
        daa
        ld h,a
        push hl
        ld hl,SOAK+1
        call b_vwrite
        pop hl
        ld a,h
        out (VDATA),a
        ld a,l
        out (VDATA),a
        push hl
        ld hl,10*80+30*2
        call b_vwrite
        pop hl
        ld a,h
        call .two
        ld a,l
        call .two
        call b_scan
        ld a,(B_NOW+1)
        and 32
        jp z,b_ram
        ld hl,SOAK
        call b_vwrite
        xor a
        out (VDATA),a
        jp b_back
.two:   push af
        rrca
        rrca
        rrca
        rrca
        call .dig
        pop af
.dig:   and 15
        add a,'0'
        out (VDATA),a
        ld a,WHITE
        out (VDATA),a
        ret

; ===========================================================================
;  Small things
; ===========================================================================
b_reg:  out (VREG),a            ; register A = C
        push af
        ld a,c
        out (VVAL),a
        pop af
        ret
b_vwrite: ld a,l
        out (VCTRL),a
        ld a,h
        or &40
        out (VCTRL),a
        ret
b_vread: ld a,l
        out (VCTRL),a
        ld a,h
        out (VCTRL),a
        ret
b_frame: in a,(VCTRL)           ; wait for the next picture
        rla
        jr nc,b_frame
        ret
b_silence: push hl
        push bc
        ld hl,b_quiet
        ld b,(b_quiet_e-b_quiet)/2
.q:     ld a,(hl)
        out (AYREG),a
        inc hl
        ld a,(hl)
        out (AYDAT),a
        inc hl
        djnz .q
        pop bc
        pop hl
        ret
b_say:  ld iy,.r
        jp b_nsay
.r:     ret
; Several texts, until an address of &FFFF
b_lines: ld a,(hl)
        inc a
        ret z
        call b_say
        jr b_lines
; The text at DE; behind it ok (A = 0) or BAD.
b_result: push af
        ex de,hl
        call b_say
        pop af
        or a
        ld b,3
        ld hl,b_t_ok
        ld e,GREEN
        jr z,.p
        ld hl,b_t_bad
        ld e,BADCOL
.p:     jp p_keys.word
; The keyboard to B_NOW, 1 = down. NZ = something is down.
b_scan: ld hl,B_NOW
        ld bc,&0A00
        ld e,0
.r:     ld a,c
        out (KBD),a
        inc c
        in a,(KBD)
        cpl
        ld (hl),a
        inc hl
        or e
        ld e,a
        djnz .r
        ld a,e
        or a
        ret
; An empty page with its heading
b_page: ld hl,0
        call b_vwrite
        ld hl,40*24
.c:     ld a,' '
        out (VDATA),a
        ld a,WHITE
        out (VDATA),a
        dec hl
        ld a,h
        or l
        jr nz,.c
        ld hl,b_t_head
        jp b_say
; HL in five places
b_number: ld ix,b_tens
        ld b,5
        ld c,' '                ; no noughts in front
.d:     ld e,(ix+0)
        ld d,(ix+1)
        inc ix
        inc ix
        ld a,'0'-1
.s:     inc a
        or a
        sbc hl,de
        jr nc,.s
        add hl,de
        cp '0'
        jr nz,.show
        dec b
        inc b
        ld a,b
        cp 1
        ld a,'0'
        jr z,.show
        ld a,c
        jr .out
.show:  ld c,'0'
.out:   out (VDATA),a
        ld a,WHITE
        out (VDATA),a
        djnz .d
        ret
b_tens: dw 10000,1000,100,10,1

b_regs: db 0,0, 1,1, 2,0, 3,8, 4,&7C, 6,0, 7,0, 8,255, 9,0
        db 16,&00, 17,&01, 18,&1D, 19,&30, 20,&3C, 21,&1F, 22,&2A, 23,&3F
        db 24,&2A, 25,&3F, 26,&3F, 27,&3F, 28,&3F
b_regs_e:
b_ladder: db &00, &10,&20,&30, &04,&08,&0C, &01,&02,&03, &15,&2A,&3F
b_quiet: db 7,&3F, 8,0, 9,0, 10,0
b_quiet_e:
b_beep: db 0,109, 1,0, 7,&3E, 8,0
b_masks: db &FF,&0F,&FF,&0F,&FF,&0F,&1F,&3F,&1F,&1F,&1F,&FF,&FF,&0F
b_voices: db 0,248, 1,0, 7,&3E, 8,13, &FF
        db 2,197, 3,0, 7,&3D, 9,13, &FF
        db 4,165, 5,0, 7,&3B, 10,13, &FF
        db 7,&38, 8,12, 9,12, 10,12, &FF
        db 6,12, 7,&37, 8,12, &FF
        db 7,&3E, 8,16, 11,0, 12,8, 13,12, &FF

; Screen texts: address, colour, characters, 0
b_t_head: dw 0
        db HEADING," ALBION AURORA          SERVICE TESTS   ",0
b_t_video: dw 2*80+2
        db WHITE,"IRIS and 16K of video RAM   ok ",0
b_t_ram: dw 3*80+2
        db WHITE,"RAM, 48K                    ... ",0
b_t_ramok: dw 3*80+2
        db WHITE,"RAM, 48K                    ok ",0
b_t_hidok: dw 4*80+2
        db WHITE,"RAM behind the ROM, 16K     ok ",0
b_t_rom: dw 5*80+2
        db WHITE,"ROM                         ",0
b_t_frame: dw 6*80+2
        db WHITE,"50 pictures a second        ",0
b_t_int: dw 7*80+2
        db WHITE,"Interrupts: the picture     ",0
b_t_line: dw 8*80+2
        db WHITE,"Interrupts: a line          ",0
b_t_ay: dw 9*80+2
        db WHITE,"Sound chip, its registers   ",0
b_t_ok: db "ok "
b_t_bad: db "BAD"
b_t_rambad: dw 5*80+2
        db BADCOL," RAM IS WRONG ",0
b_t_rounds: dw 10*80+2
        db WHITE,"Rounds without a mistake:",0
b_t_chip: dw 7*80+2
        db WHITE,"Data bit:",0
b_t_red: dw 8*80+2
        db GREY,"A red number is a chip that is wrong.",0
b_t_all: dw 12*80+2
        db YELLOW,"All eight: not a chip. Look at /RAS,   "
        db " /CAS, /WE and the address switches.    ",0
b_t_forgot: dw 12*80+2
        db YELLOW,"Good at first, forgotten in 4 seconds: "
        db " the refresh. Look at /RFSH and /RAS.   ",0
b_t_rows: dw 12*80+2
        db YELLOW,"Rows 128 to 255 are forgotten. This    "
        db " type of 4164 wants 256 rows, and the   "
        db " Z80 refreshes 128. Fit another make.   ",0
b_t_menu: dw 12*80+2
        db YELLOW,"1  Keyboard, joysticks, RESET",0
        dw 13*80+2
        db YELLOW,"2  Sound",0
        dw 14*80+2
        db YELLOW,"3  Colours",0
        dw 15*80+2
        db YELLOW,"4  Test card  (T comes back here)",0
        dw 16*80+2
        db YELLOW,"5  Cassette and printer",0
        dw 17*80+2
        db YELLOW,"6  RAM, over and over",0
        dw 20*80+2
        db GREY,"No keyboard? The fire button of",0
        dw 21*80+2
        db GREY,"joystick 1 takes them one by one.",0
        dw &FFFF
b_t_keys: dw 2*80+2
        db WHITE,"Press every key once.",0
        dw 15*80+10*2
        db WHITE,"keys to go",0
        dw 17*80+2
        db WHITE,"STICK 1",0
        dw 18*80+2
        db WHITE,"STICK 2",0
        dw 19*80+2
        db WHITE,"BUTTON",0
        dw 21*80+2
        db GREY,"A whole line or column dead? Then it",0
        dw 22*80+2
        db GREY,"is a track or the cable, not the keys.",0
        dw 23*80+2
        db YELLOW,"Hold ESC to go back",0
        dw &FFFF
b_t_joy: db "UP DWNLFTRGTFR1FR2"
b_t_button: db "RESET "
; the matrix of KEYBOARD.md, three characters a key
b_names: db " 1  2  3  4  5  6  7  8 "
        db " 9  0  -  = DELESCTAB [ "
        db " Q  W  E  R  T  Y  U  I "
        db " O  P  ] RET A  S  D  F "
        db " G  H  J  K  L  ;  '  # "
        db " ",92,"  Z  X  C  V  B  N  M "
        db " ,  .  / F1 F2 F3 F4 F5 "
        db "KP0KP1KP2KP3KP4KP5KP6KP7"
        db "KP8KP9KP.KPEKP+KP-CAPTR "
        db "SPCUP DWNLFTRGTSHFCTLAUR"
b_t_sound: dw 2*80+2
        db WHITE,"Do you hear all of them?",0
        dw 5*80+3*2
        db WHITE,"Channel A, low",0
        dw 7*80+3*2
        db WHITE,"Channel B, higher",0
        dw 9*80+3*2
        db WHITE,"Channel C, highest",0
        dw 11*80+3*2
        db WHITE,"All three: a chord",0
        dw 13*80+3*2
        db WHITE,"Noise",0
        dw 15*80+3*2
        db WHITE,"Envelope: it swells",0
        dw 23*80+2
        db YELLOW,"Hold ESC to go back",0
        dw &FFFF
b_t_colour: dw 17*80+2
        db &0C,"Red, green, blue, grey. Four steps of",0
        dw 18*80+2
        db &0C,"each, every one brighter than the last.",0
        dw 20*80+2
        db &0C,"Two alike? A resistor. A step darker?",0
        dw 21*80+2
        db &0C,"Two resistors the wrong way round.",0
        dw 23*80+2
        db &0C,"Hold ESC to go back",0
        dw &FFFF
b_t_socket: dw 2*80+2
        db HEADING," CASSETTE ",0
        dw 4*80+2
        db WHITE,"Changes a second",0
        dw 5*80+2
        db WHITE,"on EAR:",0
        dw 7*80+2
        db YELLOW,"M  the motor, as long as it is down",0
        dw 8*80+2
        db YELLOW,"T  a tone on MIC, the same",0
        dw 9*80+2
        db GREY,"MIC joined to EAR: T gives about 2500",0
        dw 12*80+2
        db HEADING," PRINTER ",0
        dw 14*80+2
        db WHITE,"It says:",0
        dw 16*80+2
        db YELLOW,"P  print a line",0
        dw 23*80+2
        db YELLOW,"Hold ESC to go back",0
        dw &FFFF
b_t_ready: db "ready             "
b_t_busy: db "busy, or not there"
b_t_line2: db "Albion Aurora service test 0123456789",13,10,0
b_t_soak: dw 6*80+2
        db WHITE,"The RAM, over and over. It stops at",0
        dw 7*80+2
        db WHITE,"the first mistake. Leave it on for a",0
        dw 8*80+2
        db WHITE,"night: a warm chip tells the truth.",0
        dw 10*80+2
        db WHITE,"Rounds without a mistake:",0
        dw 23*80+2
        db YELLOW,"Hold ESC to go back",0
        dw &FFFF
b_font: incbin "../font.bin"
