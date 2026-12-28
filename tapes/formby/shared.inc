; Pieces of the compiler that Formby has from Blaise.
copyz:  ld a,(hl)
        ld (de),a
        inc hl
        or a
        ret z
        inc de
        jps copyz
; the word at HL to DE in capitals. B = its length, HL behind it
collect: ld b,0
.l:     ld a,(hl)
        call letter
        jps c,.y
        call digit
        ret nc
.y:     call upper
        ld (de),a
        inc hl
        inc de
        inc b
        jps .l
upper:  cp 'a'
        ret c
        cp 'z'+1
        ret nc
        sub 32
        ret
letter: cp '_'
        scf
        ret z
        cp 'A'
        ccf
        ret nc
        cp 'Z'+1
        ret c
        cp 'a'
        ccf
        ret nc
        cp 'z'+1
        ret
digit:  cp '0'
        ccf
        ret nc
        cp '9'+1
        ret
; Z: B letters at HL and DE are the same. Keeps all three
same:   push hl
        push de
        push bc
.c:     ld a,(de)
        cp (hl)
        jps nz,.n
        inc hl
        inc de
        djnz .c
.n:     pop bc
        pop de
        pop hl
        ret
; HL = BC bytes from the top
alloc:  ld hl,(symp)
        or a
        sbc hl,bc
        ld (symp),hl
        push hl
        push de
        ex de,hl
        ld hl,(cp0)
        inc h
        or a
        sbc hl,de
        jp nc,cfull
        pop de
        pop hl
        ret
eword:  ld a,l
        call emit
        ld a,h
        jps emit
ecall:  ex (sp),hl
        ld a,&CD
        call emit
        call .b
        call .b
        ex (sp),hl
        ret
.b:     ld a,(hl)
        inc hl
        jps emit
emits:  ex (sp),hl              ; how many, and they
        ld b,(hl)
        inc hl
.l:     call ecall.b
        djnz .l
        ex (sp),hl
        ret
e21:    ld a,&21
        call emit
        jps eword
e11:    ld a,&11
        call emit
        jps eword
e01:    ld a,&01
        call emit
        jps eword
; a jump A to be filled in later: HL = where
ejump:  call emit
        ld hl,(cp0)
        push hl
        ld hl,0
        call eword
        pop hl
        ret
; the jump at HL comes here
here:   ld de,(cp0)
        ld (hl),e
        inc hl
        ld (hl),d
        ret
; a jump A in chain HL: the hole holds the one before it
elink:  push hl
        call emit
        ld hl,(cp0)
        ex (sp),hl
        call eword
        pop hl
        ret
; all of chain HL come here
heres:  ld a,h
        or l
        ret z
        ld e,(hl)
        inc hl
        ld d,(hl)
        dec hl
        push de
        call here
        pop hl
        jps heres
; HL = where the left one was pushed, and behind that is the code of the right
; one. If that is short, it can go to DE, and the left one stays where it is
getde:  push hl
        ex de,hl
        ld hl,(cp0)
        scf
        sbc hl,de
        ld a,h
        or a
        jps nz,.long
        ld b,l                  ; so many bytes
        pop hl
        push hl
        inc hl
        ld a,b
        cp 3
        jps nz,.long
        ld a,(hl)
        cp &21
        ld c,&11
        jps z,.down
        cp &2A
        jps nz,.long
.mem:   ld (hl),&5B             ; LD DE,(..)
        dec hl
        ld (hl),&ED
        pop hl
        ret
.down:  ld (hl),c               ; all of it one place down
        pop de
        ld h,d
        ld l,e
        inc hl
        ld c,b
        ld b,0
        ldir
        ld (cp0),de
        ret
.long:  pop hl
        call emits
        db 2,&EB,&E1
        ret
