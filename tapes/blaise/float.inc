; Made by tools/blaise.js from rom/float.asm and rom/fpconst.asm. Do not edit.
; ===========================================================================
;  AURORA BASIC 1.0 - floating point
;
;  A number takes 5 bytes:  [m0][m1][m2][m3 + sign in bit 7][exponent]
;  The value is 0.1mmm... (binary) x 2^(exponent - 128): the leading 1 of
;  the mantissa is not stored, its place holds the sign. Exponent 0 is 0.
;  That is 32 bits of mantissa (9 decimal digits) and +-1.7E38.
;
;  The work is done in two unpacked registers in RAM, FA and FB:
;    +0 guard (8 more bits below the mantissa)  +1..+4 mantissa, low first
;    +5 exponent                                +6 sign (bit 7)
;  Every operation ends in fa_fin, which normalises and rounds: then the
;  guard is 0 again.
; ===========================================================================

; ---- moving numbers ----

; FA = FT or FU, or the number at HL. Uses AF, BC, DE, HL.
ft_load: ld hl,FT
        jr fa_load
fu_load: ld hl,FU
fa_load:
        ld de,FA
        jr fp_unpack
; FB = the number at HL.
fb_load:
        ld de,FB
fp_unpack:
        xor a
        ld (de),a               ; guard
        inc de
        ld bc,4
        ldir                    ; the mantissa
        ld a,(hl)
        ld (de),a               ; exponent
        inc de
        dec hl
        ld a,(hl)
        and &80
        ld (de),a               ; sign
        ex de,hl
        dec hl
        dec hl
        set 7,(hl)              ; the leading 1
        ret

; Store FA in FU or FT, or at HL.
fu_store: ld hl,FU
        jr fa_store
ft_store: ld hl,FT
fa_store:
        ex de,hl
        ld hl,FA+1
        ld bc,4
        ldir
        ld a,(hl)               ; exponent
        ld (de),a
        or a
        jr z,.zero
        inc hl
        ld b,(hl)               ; sign
        ex de,hl
        dec hl
        ld a,(hl)
        and &7F
        or b
        ld (hl),a
        ret
.zero:  ex de,hl
        ld b,4
.z:     dec hl
        ld (hl),a
        djnz .z
        ret

fb_from_fa:
        ld hl,FA
        ld de,FB
        ld bc,7
        ldir
        ret
fa_from_fb:
        ld hl,FB
        ld de,FA
        ld bc,7
        ldir
        ret

fa_swap:
        ld hl,FA
        ld de,FB
        ld b,7
.loop:  ld a,(de)
        ld c,(hl)
        ld (hl),a
        ld a,c
        ld (de),a
        inc hl
        inc de
        djnz .loop
        ret

fa_zero:
        ld hl,FA
        ld b,7
        xor a
.loop:  ld (hl),a
        inc hl
        djnz .loop
        ret

; FA = -FA
fa_neg: ld a,(FA+5)
        or a
        ret z
        ld a,(FA+6)
        xor &80
        ld (FA+6),a
        ret

; FA = the whole number HL (signed).
fa_from_int:
        ld a,h
        and &80
        push af
        call abs_hl
        call fa_from_uint
        pop af
        ld (FA+6),a
        ret
; FA = HL, unsigned (the sign is left as it is).
fa_from_uint:
        ld a,h
        or l
        jr z,fa_zero
        ld (FA+3),hl
        ld hl,0
        ld (FA+1),hl
        xor a
        ld (FA),a
        ld bc,128+16
        jr fa_fin

; FA = DE:HL, unsigned 32 bits, positive.
fa_from_u32:
        ld (FA+1),hl
        ld (FA+3),de
        xor a
        ld (FA),a
        ld (FA+6),a
        ld bc,128+32
; Normalise and round FA. BC = the exponent so far (signed, 16 bits).
fa_fin: ld hl,FA
        ld a,(hl)
        inc hl
        or (hl)
        inc hl
        or (hl)
        inc hl
        or (hl)
        inc hl
        or (hl)
        jr z,fa_zero
.bytes: ld a,(FA+4)
        or a
        jr nz,.bits
        push bc
        ld hl,FA+3
        ld de,FA+4
        ld bc,4
        lddr
        xor a
        ld (FA),a
        pop bc
        ld a,c
        sub 8
        ld c,a
        jr nc,.bytes
        dec b
        jr .bytes
.bits:  bit 7,a
        jr nz,.round
        ld hl,FA
        sla (hl)
        inc hl
        rl (hl)
        inc hl
        rl (hl)
        inc hl
        rl (hl)
        inc hl
        rl (hl)
        dec bc
        ld a,(hl)
        jr .bits
.round: ld a,(FA)
        add a,a                 ; carry: the guard is half or more
        jr nc,.done
        ld hl,FA+1
        inc (hl)
        jr nz,.done
        inc hl
        inc (hl)
        jr nz,.done
        inc hl
        inc (hl)
        jr nz,.done
        inc hl
        inc (hl)
        jr nz,.done
        ld (hl),&80             ; 0.1111... became 1.0000: 0.1 x 2
        inc bc
.done:  xor a
        ld (FA),a
        bit 7,b
        jps nz,fa_zero           ; too small: 0
        ld a,b
        or a
        jps nz,err_toobig
        ld a,c
        or a
        jps z,fa_zero
        ld (FA+5),a
        ret

; ---- adding ----

; FA = FA - FB
fsub:   ld a,(FB+6)
        xor &80
        ld (FB+6),a
; FA = FA + FB
fadd:   ld a,(FB+5)
        or a
        ret z
        ld a,(FA+5)
        or a
        jps z,fa_from_fb
        ld hl,FB+5
        sub (hl)                ; exponent A - exponent B
        jr nc,.ok
        call fa_swap            ; the bigger one in FA
        ld a,(FA+5)
        ld hl,FB+5
        sub (hl)
.ok:    cp 41
        ret nc                  ; FB is too small to count
        call fb_shr
        ld a,(FA+6)
        ld hl,FB+6
        xor (hl)
        jp m,.diff
        ld hl,FA
        ld de,FB
        ld b,5
        or a
.add:   ld a,(de)
        adc a,(hl)
        ld (hl),a
        inc hl
        inc de
        djnz .add
        ld a,(FA+5)
        ld c,a
        ld b,0
        jr nc,.fin
        ld hl,FA+4              ; the carry comes in at the top
        rr (hl)
        dec hl
        rr (hl)
        dec hl
        rr (hl)
        dec hl
        rr (hl)
        dec hl
        rr (hl)
        inc bc
.fin:   jps fa_fin
.diff:  ld hl,FB
        ld de,FA
        ld b,5
        or a
.sub:   ld a,(de)
        sbc a,(hl)
        ld (de),a
        inc hl
        inc de
        djnz .sub
        jr nc,.pos
        ld hl,FA                ; it went below 0: turn it round
        ld b,5
        or a
.neg:   ld a,0
        sbc a,(hl)
        ld (hl),a
        inc hl
        djnz .neg
        ld a,(FA+6)
        xor &80
        ld (FA+6),a
.pos:   ld a,(FA+5)
        ld c,a
        ld b,0
        jps fa_fin

; Shift the 40 bits of FB right by A (0-40).
fb_shr: cp 8
        jr c,.bits
        sub 8
        push af
        ld hl,FB+1
        ld de,FB
        ld bc,4
        ldir
        xor a
        ld (FB+4),a
        pop af
        jr fb_shr
.bits:  or a
        ret z
        ld b,a
.bit:   ld hl,FB+4
        srl (hl)
        dec hl
        rr (hl)
        dec hl
        rr (hl)
        dec hl
        rr (hl)
        dec hl
        rr (hl)
        djnz .bit
        ret

; ---- multiplying and dividing ----

; For * and /: the sign of FA becomes that of the answer;
; HL = the exponent of FA, DE = that of FB.
fsign:  ld hl,(FB+5)            ; L = exponent, H = sign
        ld e,l
        ld a,h
        ld hl,(FA+5)
        xor h
        ld (FA+6),a
        ld h,0
        ld d,h
        ret

; FA = (FA - 1) / (FU + the number at HL). Uses FT. For ATN and LOG.
fquot:  push hl
        ld hl,fp_one
        call fb_load
        call fsub
        call ft_store
        call fu_load
        pop hl
        call fb_load
        call fadd
        call fb_from_fa
        call ft_load
        jps fdiv

; FA = FA * FB
fmul:   ld a,(FA+5)
        or a
        ret z
        ld a,(FB+5)
        or a
        jps z,fa_zero
        call fsign
        add hl,de
        ld de,-128
        add hl,de
        push hl                 ; the exponent
        push ix
        ld ix,FA
        exx
        ld hl,FB+1
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        ld c,(hl)
        inc hl
        ld b,(hl)               ; B'C'D'E' = the multiplier
        exx
        ld hl,0                 ; the product: H L D E, then C
        ld d,h
        ld e,l
        ld c,l
        ld b,32
.loop:  exx
        srl b
        rr c
        rr d
        rr e
        exx
        jr nc,.shift            ; (carry clear: a 0 comes in)
        ld a,e
        add a,(ix+1)
        ld e,a
        ld a,d
        adc a,(ix+2)
        ld d,a
        ld a,l
        adc a,(ix+3)
        ld l,a
        ld a,h
        adc a,(ix+4)
        ld h,a
.shift: rr h
        rr l
        rr d
        rr e
        rr c
        djnz .loop
        ld (FA+3),hl
        ld (FA+1),de
        ld a,c
        ld (FA),a
        pop ix
        pop bc
        jps fa_fin

; FA = FA / FB
fdiv:   ld a,(FB+5)
        or a
        jps z,err_divzero
        ld a,(FA+5)
        or a
        ret z
        call fsign
        or a
        sbc hl,de
        ld de,129
        add hl,de
        push hl                 ; the exponent
        push ix
        ld ix,FB
        ld hl,(FA+3)
        ld de,(FA+1)            ; H L D E = what is left
        ld c,0                  ; its 33rd bit
        ld b,40
.loop:  ld a,e
        sub (ix+1)
        ld e,a
        ld a,d
        sbc a,(ix+2)
        ld d,a
        ld a,l
        sbc a,(ix+3)
        ld l,a
        ld a,h
        sbc a,(ix+4)
        ld h,a
        jr nc,.one
        ld a,c
        or a
        jr nz,.one              ; it was more than 32 bits: it did go
        ld a,e                  ; it did not go: put it back
        add a,(ix+1)
        ld e,a
        ld a,d
        adc a,(ix+2)
        ld d,a
        ld a,l
        adc a,(ix+3)
        ld l,a
        ld a,h
        adc a,(ix+4)
        ld h,a
        or a
        jr .bit
.one:   scf
.bit:   push hl
        ld hl,MQ
        rl (hl)
        inc hl
        rl (hl)
        inc hl
        rl (hl)
        inc hl
        rl (hl)
        inc hl
        rl (hl)
        pop hl
        sla e
        rl d
        rl l
        rl h
        ld a,0
        rla
        ld c,a
        djnz .loop
        ld hl,MQ
        ld de,FA
        ld bc,5
        ldir
        pop ix
        pop bc
        jps fa_fin

; ---- comparing ----

; Compare FA with FB: A = 1 if FA is less, 2 if equal, 4 if greater.
fcmp:   ld a,(FA+5)
        or a
        jr z,.az
        ld a,(FA+6)
.az:    ld c,a                  ; the sign of A (0 for 0)
        ld a,(FB+5)
        or a
        jr z,.bz
        ld a,(FB+6)
.bz:    xor c
        jp m,.signs
        ld a,(FB+5)
        ld hl,FA+5
        cp (hl)
        jr nz,.ne
        or a
        ld a,2
        ret z                   ; both 0
        ld hl,FA+4
        ld de,FB+4
        ld b,4
.mag:   ld a,(de)
        cp (hl)
        jr nz,.ne
        dec hl
        dec de
        djnz .mag
        ld a,2
        ret
.ne:    ld a,4                  ; carry: A is the bigger one
        jr c,.sign
        ld a,1
.sign:  bit 7,c
        ret z
        xor 5                   ; both below 0: the other way round
        ret
.signs: ld a,c
        rla
        ld a,4
        ret nc
        ld a,1
        ret

; ---- whole numbers ----

; HL = FA as a whole number, towards 0. "Number too big" outside 16 bits.
fa_to_int:
        ld a,(FA+5)
        sub 129
        jr c,.zero              ; below 1
        cp 16
        jps nc,err_toobig
        ld hl,(FA+3)
        ld b,a
        ld a,15
        sub b
        jr z,.sign
        ld b,a
.sh:    srl h
        rr l
        djnz .sh
.sign:  ld a,(FA+6)
        or a
        jp m,.neg
        bit 7,h
        ret z
        jps err_toobig
.neg:   call neg_hl
        ld a,h
        or l
        ret z
        bit 7,h
        ret nz
        jps err_toobig
.zero:  ld hl,0
        ret

; DE:HL = FA rounded to a whole number; FA is positive and below 2^32.
fa_to_u32:
        ld hl,(FA+1)
        ld de,(FA+3)
        ld a,(FA+5)
        ld b,a
        ld a,160
        sub b
        ret z
        ld b,a
.sh:    srl d
        rr e
        rr h
        rr l
        djnz .sh
        ret nc
        inc hl
        ld a,h
        or l
        ret nz
        inc de
        ret

; FA = INT(FA): the whole number at or below it.
fa_floor:
        ld a,(FA+5)
        cp 160
        ret nc                  ; no fraction
        sub 129
        jr c,.small
        inc a                   ; A = whole bits, 1-31
        ld b,a
        ld a,32
        sub b                   ; bits of fraction
        ld c,0                  ; what was cut off
        ld hl,FA+1
.byte:  cp 8
        jr c,.part
        ld d,a
        ld a,(hl)
        or c
        ld c,a
        ld (hl),0
        inc hl
        ld a,d
        sub 8
        jr .byte
.part:  or a
        jr z,.cut
        ld b,a
        ld a,&FF
.mask:  add a,a
        djnz .mask
        ld d,a                  ; the bits to keep
        cpl
        and (hl)
        or c
        ld c,a
        ld a,(hl)
        and d
        ld (hl),a
.cut:   ld a,(FA+6)
        or a
        ret p
        ld a,c
        or a
        ret z
        ld hl,fp_one            ; below 0 with a fraction: one less
        call fb_load
        jps fsub
.small: ld a,(FA+5)             ; between -1 and 1
        or a
        ret z
        ld a,(FA+6)
        or a
        jp p,fa_zero
        ld hl,-1
        jps fa_from_int

; FA = FA - INT(FA), from 0 to 1. Uses FT.
fa_frac:
        call ft_store
        call fa_floor
        call fb_from_fa
        call ft_load
        jps fsub

; ---- powers of ten ----

; FA = FA * 10^A (A signed).
fa_pow10:
        or a
        ret z
        ld b,a
        jp p,.pos
        neg
.pos:   cp 64
        jr c,.ok
        bit 7,b
        jps z,err_toobig
        jps fa_zero
.ok:    ld c,a
        ld hl,pow10_tab
.bit:   ld a,c
        or a
        ret z
        srl c
        jr nc,.next
        push bc
        push hl
        call fb_load
        pop hl
        pop bc
        push bc
        push hl
        ld a,b
        or a
        jp m,.div
        call fmul
        jr .done
.div:   call fdiv
.done:  pop hl
        pop bc
.next:  ld de,5
        add hl,de
        jr .bit

; ---- reading numbers ----

; Read a number at IX (a digit or '.' is there). A whole number below
; 32768 without '.' or E stays whole: HL and VTYPE 0. Anything else is
; FA and VTYPE 1.
read_number:
        ld hl,0
        ld d,h
        ld e,l                  ; DE:HL = the digits so far
        ld bc,0                 ; B = power of ten, C: bit 0 '.', bit 1 not whole
.digit: ld a,(ix+0)
        cp '.'
        jr z,.dot
        sub '0'
        cp 10
        jr nc,.end
        inc ix
        push de
        push hl
        call mul10_add
        jr c,.full
        inc sp
        inc sp
        inc sp
        inc sp
        bit 0,c
        jr z,.digit
        ld a,b                  ; after the point: a power of ten less
        cp -100
        jr z,.digit
        dec b
        jr .digit
.full:  pop hl                  ; no room for more digits
        pop de
        set 1,c
        bit 0,c
        jr nz,.digit
        ld a,b
        cp 100
        jr z,.digit
        inc b                   ; before the point: a power of ten more
        jr .digit
.dot:   bit 0,c
        jr nz,.end
        ld c,3
        inc ix
        jr .digit
.end:   ld a,(ix+0)
        and &DF
        cp 'E'
        jr nz,.make
        push ix
        inc ix
        ld a,(ix+0)
        push bc
        ld c,0                  ; 1: the power is below 0
        cp '+'
        jr z,.esign
        cp '-'
        jr nz,.edig
        inc c
.esign: inc ix
        ld a,(ix+0)
.edig:  sub '0'
        cp 10
        jr nc,.noexp
        push hl
        ld l,0
.eloop: ld a,(ix+0)
        sub '0'
        cp 10
        jr nc,.edone
        inc ix
        ld h,a
        ld a,l
        cp 10
        ld a,99
        jr nc,.ecap             ; two digits are plenty
        ld a,l
        add a,a
        add a,a
        add a,l
        add a,a
        add a,h
.ecap:  ld l,a
        jr .eloop
.edone: ld a,l
        pop hl
        bit 0,c
        jr z,.eplus
        neg
.eplus: pop bc
        add a,b                 ; and the power from the digits
        jp po,.esum
        ld a,100                ; it went round: keep the sign it should have
        jp m,.esum
        ld a,-100
.esum:  ld b,a
        set 1,c
        inc sp                  ; the IX kept for no exponent
        inc sp
        jr .make
.noexp: pop bc                  ; a name after the number, not a power
        pop ix
.make:  bit 1,c
        jr nz,.float
        ld a,b
        or d
        or e
        jr nz,.float
        bit 7,h
        jr nz,.float
        jps ret_int
.float: push bc
        call fa_from_u32
        pop bc
        call ret_num
        ld a,b
        jps fa_pow10

; DE:HL = DE:HL * 10 + A. Carry if that does not fit in 32 bits (and then
; DE:HL is lost).
mul10_add:
        push bc
        ld c,a
        push bc                 ; the digit
        add hl,hl
        ex de,hl
        adc hl,hl
        ex de,hl
        jr c,.out1
        push de
        push hl                 ; x 2
        add hl,hl
        ex de,hl
        adc hl,hl
        ex de,hl
        jr c,.out3
        add hl,hl
        ex de,hl
        adc hl,hl
        ex de,hl
        jr c,.out3              ; x 8
        pop bc
        add hl,bc
        ex de,hl
        pop bc
        adc hl,bc
        ex de,hl
        jr c,.out1              ; x 10
        pop bc
        ld b,0
        add hl,bc
        jr nc,.ok
        inc de
        ld a,d
        or e
        jr z,.out0
.ok:    pop bc
        or a
        ret
.out3:  pop bc
        pop bc
.out1:  pop bc
.out0:  pop bc
        scf
        ret

; ---- writing numbers ----

; Write FA as text at STRBUF: STRPTR and STRLEN. FA is lost.
; Up to 9 digits; from 1E9 up and below 0.01 with a power of ten.
fa_to_str:
        ld de,STRBUF
        ld a,(FA+5)
        or a
        jr nz,.nz
        ld a,'0'
        ld (de),a
        inc de
        jps .end
.nz:    ld a,(FA+6)
        or a
        jp p,.pos
        ld a,'-'
        ld (de),a
        inc de
        xor a
        ld (FA+6),a
.pos:   push de                 ; where the digits go
        ld a,(FA+5)             ; guess the power of ten:
        sub 129                 ; (exponent - 129) * 77 / 256
        ld l,a
        sbc a,a
        ld h,a
        ld d,h
        ld e,l
        add hl,hl
        add hl,hl
        push hl                 ; x 4
        add hl,hl
        push hl                 ; x 8
        add hl,hl
        add hl,hl
        add hl,hl               ; x 64
        pop bc
        add hl,bc
        pop bc
        add hl,bc
        add hl,de               ; x 77
        ld a,h
        ld (DEXP),a
        neg
        add a,8
        call fa_pow10           ; now it is about 1E8 to 1E9
.hi:    ld hl,fp_1e9
        call fb_load
        call fcmp
        cp 1
        jr z,.lo
        ld hl,fp_ten
        call fb_load
        call fdiv
        ld hl,DEXP
        inc (hl)
        jr .hi
.lo:    ld hl,fp_1e8
        call fb_load
        call fcmp
        cp 1
        jr nz,.round
        ld hl,fp_ten
        call fb_load
        call fmul
        ld hl,DEXP
        dec (hl)
        jr .lo
.round: call fa_to_u32
        ld a,d                  ; rounded up to 1000000000?
        cp &3B
        jr nz,.digits
        ld a,e
        cp &9A
        jr nz,.digits
        ld a,h
        cp &CA
        jr nz,.digits
        ld a,l
        or a
        jr nz,.digits
        ld de,&05F5
        ld hl,&E100             ; 100000000
        ld a,(DEXP)
        inc a
        ld (DEXP),a
.digits:
        ld c,9
.div:   push bc
        call div10
        pop bc
        push af
        dec c
        jr nz,.div
        ld hl,STRBUF+32         ; the 9 digits, the first first
        ld b,9
.pop:   pop af
        add a,'0'
        ld (hl),a
        inc hl
        djnz .pop
        ld b,9                  ; B = digits without the 0s at the end
.trim:  dec hl
        ld a,(hl)
        cp '0'
        jr nz,.trimmed
        dec b
        jr .trim
.trimmed:
        pop de                  ; where the text goes
        ld hl,STRBUF+32
        ld a,(DEXP)
        or a
        jp m,.small
        cp 9
        jr nc,.sci
        inc a
        ld c,a                  ; digits before the point
.whole: call .dig
        dec c
        jr nz,.whole
        ld a,b
        or a
        jr z,.end
        ld a,'.'
        ld (de),a
        inc de
.rest:  call .dig
        ld a,b
        or a
        jr nz,.rest
        jr .end
.small: cp -2
        jr c,.sci
        ld a,'0'
        ld (de),a
        inc de
        ld a,'.'
        ld (de),a
        inc de
        ld a,(DEXP)
        inc a
        jr z,.rest
        ld a,'0'
        ld (de),a
        inc de
        jr .rest
.sci:   call .dig
        ld a,b
        or a
        jr z,.e
        ld a,'.'
        ld (de),a
        inc de
.srest: call .dig
        ld a,b
        or a
        jr nz,.srest
.e:     ld a,'E'
        ld (de),a
        inc de
        ld a,(DEXP)
        or a
        jp p,.epos
        neg
        push af
        ld a,'-'
        ld (de),a
        inc de
        pop af
.epos:  ld c,'0'-1
.tens:  inc c
        sub 10
        jr nc,.tens
        add a,10+'0'
        ld b,a
        ld a,c
        cp '0'
        jr z,.units
        ld (de),a
        inc de
.units: ld a,b
        ld (de),a
        inc de
.end:   ld hl,STRBUF
        ld (STRPTR),hl
        ex de,hl
        or a
        ld de,STRBUF
        sbc hl,de
        ld a,l
        ld (STRLEN),a
        ret
; One digit from HL to DE, or a 0 once they have run out (B counts them).
.dig:   ld a,b
        or a
        ld a,'0'
        jr z,.put
        ld a,(hl)
        inc hl
        dec b
.put:   ld (de),a
        inc de
        ret

; DE:HL = DE:HL / 10, A = the remainder.
div10:  ld b,32
        xor a
.loop:  add hl,hl
        rl e
        rl d
        rla
        cp 10
        jr c,.next
        sub 10
        inc l
.next:  djnz .loop
        ret

; ---- functions ----

; Horner: FA = P(FA). HL = [n][c_n]...[c_0]. Uses FX.
poly:   push hl
        ld hl,FX
        call fa_store
        pop hl
        ld b,(hl)
        inc hl
        push bc
        push hl
        call fa_load
        pop hl
        pop bc
.loop:  ld de,5
        add hl,de
        push bc
        push hl
        ld hl,FX
        call fb_load
        call fmul
        pop hl
        push hl
        call fb_load
        call fadd
        pop hl
        pop bc
        djnz .loop
        ret

; FA = FA * P(FA^2). Uses FT and FX.
poly_odd:
        push hl
        call ft_store
        call fb_from_fa
        call fmul
        pop hl
        call poly
        ld hl,FT
        call fb_load
        jps fmul

; FA = SQR(FA)
fa_sqr: ld a,(FA+5)
        or a
        ret z
        ld a,(FA+6)
        or a
        jp m,err_badvalue
        call fu_store           ; x
        ld a,(FA+5)             ; a first guess: half the exponent
        sub 128
        sra a
        add a,128
        ld (FA+5),a
        ld b,5
.loop:  push bc
        call ft_store           ; y
        call fu_load
        ld hl,FT
        call fb_load
        call fdiv               ; x / y
        ld hl,FT
        call fb_load
        call fadd               ; + y
        ld hl,FA+5
        dec (hl)                ; / 2
        pop bc
        djnz .loop
        ret

; FA = SIN(FA), COS(FA), TAN(FA)
fa_cos: ld hl,fp_pi2
        call fb_load
        call fadd
fa_sin: ld a,(FA+6)             ; sin(-x) = -sin(x): that keeps all
        push af                 ; the digits of small numbers
        xor a
        ld (FA+6),a
        ld hl,fp_inv2pi         ; turns
        call fb_load
        call fmul
        call fa_frac            ; 0 to 1
        pop af
        ld c,a                  ; bit 7: the answer is below 0
        ld a,(FA+5)
        cp 128
        jr nz,.half             ; below a half
        push bc
        ld hl,fp_half
        call fb_load
        call fsub
        pop bc
        ld a,c
        xor &80
        ld c,a
.half:  ld a,(FA+5)
        cp 127
        jr nz,.quart            ; below a quarter
        push bc
        call fa_neg
        ld hl,fp_half
        call fb_load
        call fadd               ; a half - it
        pop bc
.quart: ld a,(FA+5)
        or a
        jr z,.zero
        add a,2                 ; x 4: from 0 to 1
        ld (FA+5),a
        push bc
        ld hl,sin_coef
        call poly_odd
        pop bc
        ld a,(FA+5)
        or a
        ret z
        ld a,(FA+6)
        xor c
        ld (FA+6),a
.zero:  ret

fa_tan: call pushfa
        call fa_cos
        call fu_store
        call popfa
        call fa_sin
        ld hl,FU
        call fb_load
        jps fdiv

; FA = ATN(FA)
fa_atn: ld a,(FA+6)
        push af                 ; the sign
        xor a
        ld (FA+6),a
        ld c,0                  ; bit 0: 1/x, bit 1: the 15 degree turn
        push bc
        ld hl,fp_one
        call fb_load
        call fcmp
        pop bc
        cp 4
        jr nz,.small
        set 0,c
        push bc
        call fb_from_fa
        ld hl,fp_one
        call fa_load
        call fdiv
        pop bc
.small: push bc
        ld hl,fp_tan15
        call fb_load
        call fcmp
        pop bc
        cp 4
        jr nz,.series
        set 1,c
        push bc
        call fu_store           ; t
        ld hl,fp_sqrt3
        call fb_load
        call fmul
        ld hl,fp_sqrt3
        call fquot              ; (t root3 - 1) / (t + root3)
        pop bc
.series:
        push bc
        ld hl,atn_coef
        call poly_odd
        pop bc
        bit 1,c
        jr z,.nturn
        push bc
        ld hl,fp_pi6
        call fb_load
        call fadd
        pop bc
.nturn: bit 0,c
        jr z,.sign
        call fa_neg
        ld hl,fp_pi2
        call fb_load
        call fadd
.sign:  pop af
        ld b,a
        ld a,(FA+6)
        xor b
        ld (FA+6),a
        ret

; FA = LOG(FA), the natural logarithm.
fa_log: ld a,(FA+5)
        or a
        jps z,err_badvalue
        ld a,(FA+6)
        or a
        jp m,err_badvalue
        ld a,(FA+5)
        sub 128
        ld c,a                  ; the power of two
        ld a,128
        ld (FA+5),a             ; m: a half to 1
        push bc
        ld hl,fp_rhalf
        call fb_load
        call fcmp
        pop bc
        cp 1
        jr nz,.big
        ld hl,FA+5
        inc (hl)                ; m x 2
        dec c
.big:   push bc
        call fu_store           ; m
        ld hl,fp_one
        call fquot              ; s = (m-1)/(m+1)
        ld hl,log_coef
        call poly_odd
        call fu_store           ; ln m
        pop bc
        ld l,c
        ld a,c
        rla
        sbc a,a
        ld h,a
        call fa_from_int
        ld hl,fp_ln2
        call fb_load
        call fmul
        ld hl,FU
        call fb_load
        jps fadd

; FA = EXP(FA)
fa_exp: ld hl,fp_log2e
        call fb_load
        call fmul               ; y: the power of two
        ld a,(FA+5)
        cp 136
        jr c,.ok                ; below 128
        ld a,(FA+6)
        or a
        jp p,err_toobig
        jps fa_zero
.ok:    ld hl,FU
        call fa_store
        ld hl,fp_half
        call fb_load
        call fadd
        call fa_floor
        call pushfa
        call fa_to_int          ; n
        push hl
        call popfa
        call fb_from_fa
        call fu_load
        call fsub               ; f = y - n
        ld hl,fp_ln2
        call fb_load
        call fmul
        ld hl,exp_coef
        call poly
        pop hl                  ; n
        ld a,(FA+5)
        ld e,a
        ld d,0
        add hl,de
        ld b,h
        ld c,l
        jps fa_fin


abs_hl: bit 7,h
        ret z
neg_hl: xor a
        sub l
        ld l,a
        sbc a,a
        sub h
        ld h,a
        ret
ret_int: xor a
        ld (VTYPE),a
        ret
ret_num: ld a,1
        ld (VTYPE),a
        ret
; ===========================================================================
;  Constants of the floating point routines. Made by tools/fpconst.js:
;  do not change by hand.
; ===========================================================================
fp_one:     db &00,&00,&00,&00,&81   ; 1
fp_half:    db &00,&00,&00,&00,&80   ; 0.5
fp_ten:     db &00,&00,&00,&20,&84   ; 10
fp_1e8:     db &00,&20,&BC,&3E,&9B   ; 100000000
fp_1e9:     db &00,&28,&6B,&6E,&9E   ; 1000000000
fp_pi:      db &A2,&DA,&0F,&49,&82   ; pi
fp_pi2:     db &A2,&DA,&0F,&49,&81   ; pi / 2
fp_pi6:     db &C1,&91,&0A,&06,&80   ; pi / 6
fp_inv2pi:  db &6E,&83,&F9,&22,&7E   ; 1 / (2 pi)
fp_ln2:     db &F8,&17,&72,&31,&80   ; ln 2
fp_log2e:   db &29,&3B,&AA,&38,&81   ; 1 / ln 2
fp_sqrt3:   db &43,&D7,&B3,&5D,&81   ; root 3
fp_tan15:   db &F5,&A2,&30,&09,&7F   ; tan 15 degrees
fp_rhalf:   db &34,&F3,&04,&35,&80   ; root 1/2
; 10^1, 10^2, 10^4, 10^8, 10^16, 10^32: one for each bit of a power
pow10_tab:
        db &00,&00,&00,&20,&84   ; 1E1
        db &00,&00,&00,&48,&87   ; 1E2
        db &00,&00,&40,&1C,&8E   ; 1E4
        db &00,&20,&BC,&3E,&9B   ; 1E8
        db &BF,&C9,&1B,&0E,&B6   ; 1E16
        db &A8,&AD,&C5,&1D,&EB   ; 1E32
; SIN: sin(u * pi/2) = u * P(u^2) for u in 0..1
sin_coef:
        db 7
        db &F9,&DC,&D6,&B7,&62   ; c7 = -6.688035109811464e-10
        db &68,&1A,&7A,&74,&68   ; c6 = 5.692172921967924e-8
        db &EF,&A7,&83,&F1,&6E   ; c5 = -0.000003598843235212084
        db &44,&1A,&3C,&28,&74   ; c4 = 0.00016044118478735975
        db &73,&66,&69,&99,&79   ; c3 = -0.004681754135318687
        db &3C,&E3,&35,&23,&7D   ; c2 = 0.07969262624616703
        db &31,&E7,&5D,&A5,&80   ; c1 = -0.6459640975062462
        db &A2,&DA,&0F,&49,&81   ; c0 = 1.5707963267948966
; ATN: atn t = t * P(t^2) for |t| <= tan 15 degrees
atn_coef:
        db 7
        db &89,&88,&88,&88,&7D   ; c7 = -0.06666666666666667
        db &9E,&D8,&89,&1D,&7D   ; c6 = 0.07692307692307693
        db &A3,&8B,&2E,&BA,&7D   ; c5 = -0.09090909090909091
        db &E4,&38,&8E,&63,&7D   ; c4 = 0.1111111111111111
        db &92,&24,&49,&92,&7E   ; c3 = -0.14285714285714285
        db &CD,&CC,&CC,&4C,&7E   ; c2 = 0.2
        db &AB,&AA,&AA,&AA,&7F   ; c1 = -0.3333333333333333
        db &00,&00,&00,&00,&81   ; c0 = 1
; LOG: ln m = s * P(s^2), s = (m-1)/(m+1), m in root 1/2 .. root 2
log_coef:
        db 5
        db &A3,&8B,&2E,&3A,&7E   ; c5 = 0.18181818181818182
        db &E4,&38,&8E,&63,&7E   ; c4 = 0.2222222222222222
        db &92,&24,&49,&12,&7F   ; c3 = 0.2857142857142857
        db &CD,&CC,&CC,&4C,&7F   ; c2 = 0.4
        db &AB,&AA,&AA,&2A,&80   ; c1 = 0.6666666666666666
        db &00,&00,&00,&00,&82   ; c0 = 2
; EXP: e^g = P(g) for |g| <= (ln 2) / 2
exp_coef:
        db 9
        db &2B,&1D,&EF,&38,&6E   ; c9 = 0.0000027557319223985893
        db &D0,&00,&0D,&50,&71   ; c8 = 0.0000248015873015873
        db &D0,&00,&0D,&50,&74   ; c7 = 0.0001984126984126984
        db &B6,&60,&0B,&36,&77   ; c6 = 0.001388888888888889
        db &89,&88,&88,&08,&7A   ; c5 = 0.008333333333333333
        db &AB,&AA,&AA,&2A,&7C   ; c4 = 0.041666666666666664
        db &AB,&AA,&AA,&2A,&7E   ; c3 = 0.16666666666666666
        db &00,&00,&00,&00,&80   ; c2 = 0.5
        db &00,&00,&00,&00,&81   ; c1 = 1
        db &00,&00,&00,&00,&81   ; c0 = 1
