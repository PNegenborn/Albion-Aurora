; ===========================================================================
;  What every program of Formby needs while it runs. It is one piece, from
;  &5000 to the end of the maths, so that it can go along without the editor.
;  Whole numbers and .TRUE. are in HL, real numbers in FA; of two, the left
;  one is in HL (or FA) and the right one in DE (or FB). A text is a place in
;  HL and a length. Much of this comes from Blaise.
; ===========================================================================
GTOP    equ &FF00               ; the variables lie below this

r_osp:  dw 0
r_run:  db 0
r_err:  db 0
r_pc:   dw 0                    ; where it went wrong
r_lo:   dw 0                    ; the program is from here
r_lim:  dw 0                    ; to here
r_t:    dw 0
r_p:    dw 0
r_lp:   dw 0
r_have: db 0                    ; 0 no line, 1 a line
f_unit: db 0                    ; 0 the screen, 7 the printer
f_fmt:  dw 0                    ; the FORMAT, 0 for *
f_p:    dw 0                    ; where we are in it
f_rev:  dw 0                    ; and where it goes on after the end
f_revn: db 0
f_lvl:  db 0                    ; brackets
f_rep:  db 0                    ; so many more of the same
f_let:  db 0                    ; what: I F E G L A, so wide, so many decimals
f_wid:  db 0
f_dec:  db 0
f_any:  db 0                    ; the FORMAT has a place for a value
f_fin:  db 0                    ; no more values
f_nonl: db 0                    ; $: stay on this line
f_col:  db 0
f_prev: db 0                    ; with *: 0 nothing yet, 1 a number, 2 a text
f_st:   ds 24                   ; [where][how often] of each bracket
r_line: ds 80
STRBUF: ds 48
r_num:  ds 14
r_nend:
r_ebuf: ds 20
TMP5:   ds 5

rt_start:                       ; behind the CALL: stack, end, DATA, a jump
        pop hl
        ld (r_osp),sp
        ld (r_lo),hl
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        ld c,(hl)
        inc hl
        ld b,(hl)
        inc hl
        ld (r_lim),bc
        ld c,(hl)
        inc hl
        ld b,(hl)
        inc hl
        ex de,hl
        ld sp,hl
        push de
.z:     ld a,h
        cp GTOP/256
        jps nc,.data
        ld (hl),0
        inc hl
        jps .z
.data:  ld h,b                  ; [next][where][how much][what]
        ld l,c
        ld a,b
        or c
        jps z,.set
        ld c,(hl)
        inc hl
        ld b,(hl)
        inc hl
        push bc
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        ld c,(hl)
        inc hl
        ld b,(hl)
        inc hl
        ldir
        pop bc
        jps .data
.set:   xor a
        ld (r_err),a
        ld (r_have),a
        ld (ESCFLAG),a
        ld (f_unit),a
        inc a
        ld (r_run),a
        ld hl,(FRAMES)
        set 0,l
        ld (RNDSEED),hl
        ret
rt_end: ld sp,(r_osp)
        xor a
        ld (r_run),a
        ret

err_divzero: ld a,1
        jps rt_err
err_toobig: ld a,2
        jps rt_err
err_badvalue: ld a,3
rt_err: ld b,a
        ld a,(r_run)
        or a
        jp z,cfail
        ld hl,0                 ; the first address on the stack that is in
        add hl,sp               ; the program is where we came from
.f:     ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        push hl
        ld hl,(r_lo)
        or a
        sbc hl,de
        jps nc,.n
        ld hl,(r_lim)
        or a
        sbc hl,de
        jps nc,.y
.n:     pop hl
        ld a,h
        cp GTOP/256
        jps c,.f
        push hl
.y:     pop hl
        ld a,b
        ld (r_err),a
        xor a
        ld (f_unit),a
        ld (r_pc),de
        ld a,(r_err)
        ld sp,(r_osp)
        push af
        ld a,(CURX)
        or a
        call nz,rt_nl
        pop af
        call r_mess
.p:     ld a,(hl)
        or a
        jps z,.end
        inc hl
        call r_putc
        jps .p
.end:   call rt_nl
        jps rt_end
; HL = message A
r_mess: ld hl,r_texts
        ld b,a
.l:     dec b
        ret z
.s:     ld a,(hl)
        inc hl
        or a
        jps nz,.s
        jps .l
r_texts: db "Division by 0",0,"Number too big",0,"Bad value",0,"Outside the array",0,"Out of memory",0,"Stopped",0
        db "Something is wrong in the FORMAT",0,"That does not fit the FORMAT",0

rt_esc: ld a,(ESCFLAG)
        or a
        ret z
r_stop: xor a
        ld (ESCFLAG),a
        ld a,6
        jps rt_err

rt_stopn: push hl
        call .s
        pop hl
        call n_int
        call r_puts
.e:     call rt_nl
        jp rt_end
.s:     xor a
        ld (f_unit),a
        ld hl,r_stp
        ld b,5
        jp r_puts
rt_stops: push hl
        push bc
        call rt_stopn.s
        pop bc
        pop hl
        call r_puts
        jps rt_stopn.e
r_stp:  db "STOP "
r_jphl: jp (hl)
rt_cgoto: ld a,h                ; jump HL of the B jumps at DE, or none of them
        or a
        ret nz
        ld a,l
        dec a
        cp c
        ret nc
        ld l,a
        ld b,h
        ld c,l
        add hl,hl
        add hl,bc
        add hl,de
        pop de
        jp (hl)
rt_trip:                        ; how often from HL to DE in steps of BC
        ld a,b
        or c
        jp z,err_badvalue
        bit 7,b
        jps z,.up
        ex de,hl
        push hl
        ld h,b
        ld l,c
        call neg_hl
        ld b,h
        ld c,l
        pop hl
.up:    ex de,hl                ; from DE up to HL
        push hl
        call scmp
        pop hl
        jp c,r_zero             ; it is past it: never
        or a
        sbc hl,de
        ld a,b
        or a
        jps nz,.div
        ld a,c
        dec a
        jps z,.inc
.div:   ex de,hl                ; DE / BC, without signs
        ld hl,0
        ld a,16
.l:     sla e
        rl d
        adc hl,hl
        or a
        sbc hl,bc
        jps nc,.s
        add hl,bc
        jps .n
.s:     inc e
.n:     dec a
        jps nz,.l
        ex de,hl
.inc:   inc hl
        ret

; ---- whole numbers ----
rt_mul: ld b,h
        ld c,l
        ld hl,0
        ld a,16
.l:     add hl,hl
        ex de,hl
        add hl,hl
        ex de,hl
        jps nc,.n
        add hl,bc
.n:     dec a
        jps nz,.l
        ret
rt_div: call r_divmod
        ex de,hl
        ret
rt_mod:
r_divmod:                       ; DE = HL / DE, HL = the rest, with its sign
        ld a,d
        or e
        jps z,err_divzero
        ld a,h
        or a
        push af
        xor d
        push af
        call abs_hl
        ex de,hl
        call abs_hl
        ex de,hl
        ld b,h
        ld c,l
        ld hl,0
        ld a,16
.l:     sla c
        rl b
        adc hl,hl
        or a
        sbc hl,de
        jps nc,.s
        add hl,de
        jps .n
.s:     inc c
.n:     dec a
        jps nz,.l
        ld d,b
        ld e,c
        pop af
        jp p,.q
        ex de,hl
        call neg_hl
        ex de,hl
.q:     pop af
        ret p
        jp neg_hl

rt_lt:  call scmp
        jps c,r_true
r_false: ld hl,0
        xor a
        ret
rt_gt:  ex de,hl
        jps rt_lt
rt_le:  ex de,hl
rt_ge:  call scmp
        jps c,r_false
r_true: ld hl,1
        ld a,l
        or a
        ret
rt_eq:  or a
        sbc hl,de
        jps z,r_true
        jps r_false
rt_ne:  or a
        sbc hl,de
        jps z,r_false
        jps r_true
scmp:   ld a,h                  ; carry: HL is less than DE
        xor d
        jp m,.d
        sbc hl,de
        ret
.d:     ld a,h
        rla
        ret
rt_idx: or a                    ; and how many places from the first
        sbc hl,de
        push hl
        or a
        sbc hl,bc
        pop hl
        ret c
        ld a,4
        jp rt_err
rt_max: push hl
        call scmp
        pop hl
        ret nc
        ex de,hl
        ret
rt_min: push hl
        call scmp
        pop hl
        ret c
        ex de,hl
        ret
rt_ipow: ld a,d                 ; HL ** DE
        or a
        jps z,.pos
        ld a,h                  ; 1 / something: only 1 and -1 leave anything
        or l
        jp z,err_divzero
        ld b,h
        ld c,l
        dec bc
        ld a,b
        or c
        ret z
        inc hl
        ld a,h
        or l
        jps nz,r_zero
        bit 0,e
        jps z,r_one
        dec hl
        ret
.pos:   ld b,e
        ex de,hl
        ld hl,1
        inc b
.l:     dec b
        ret z
        push bc
        push de
        call rt_mul
        pop de
        pop bc
        jps .l
r_zero: ld hl,0
        ret
r_one:  ld hl,1
        ret

; ---- real numbers ----
rt_pushr: pop hl
        ld (r_t),hl
        ld hl,-6
        add hl,sp
        ld sp,hl
        call fa_store
        ld hl,(r_t)
        jp (hl)
rt_popl: call fb_from_fa        ; the left one comes back, the right one to FB
rt_popr: ld hl,2
        add hl,sp
        call fa_load
        pop hl
        pop de
        pop de
        pop de
        jp (hl)
rt_popi: call fu_store          ; the left one was a whole number
        pop hl
        ex (sp),hl
r_ab:   call fa_from_int
        ld hl,FU
        jp fb_load
rt_rcmp: push bc                ; C: 1 less, 2 equal, 4 more
        call fcmp
        pop bc
        and c
        jps z,r_false
        jps r_true
rt_rlit: pop hl                 ; the number is behind the CALL
        push hl
        call fa_load
        pop hl
        ld de,5
        add hl,de
        jp (hl)
rt_round: call fb_from_fa
        ld hl,fp_half
        call fa_load
        ld a,(FB+6)
        ld (FA+6),a
        call fadd
        jp fa_to_int
rt_rsqr: call fb_from_fa
        jp fmul
rt_isqr: ld d,h
        ld e,l
        jp rt_mul
rt_rabs: xor a
        ld (FA+6),a
        ret
rt_sgn: ld a,(FA+5)             ; HL = -1, 0 or 1
        or a
        jps z,r_zero
        ld a,(FA+6)
        rla
        jps nc,r_one
        ld hl,-1
        ret
rt_rmax: call fcmp
        dec a
        ret nz
        jp fa_from_fb
rt_rmin: call fcmp
        cp 4
        ret nz
        jp fa_from_fb
rt_rmod: call .keep             ; FA - INT(FA / FB) * FB
        call fdiv
        ld a,(FA+6)
        push af
        xor a
        ld (FA+6),a
        call fa_floor
        pop af
        ld b,a
        ld a,(FA+5)
        or a
        jps z,.z
        ld a,b
        ld (FA+6),a
.z:     ld hl,r_ebuf
        call fb_load
        call fmul
        call fa_neg
        ld hl,r_ebuf+5
        call fb_load
        jp fadd
.keep:  ld hl,r_ebuf+5
        call fa_store
        call fa_swap
        ld hl,r_ebuf
        call fa_store
        ld hl,r_ebuf+5
        call fa_load
        ld hl,r_ebuf
        jp fb_load
rt_atan2: ld a,(FB+5)           ; y in FA, x in FB
        or a
        jps z,.up
        ld a,(FA+6)
        push af
        ld a,(FB+6)
        push af
        call fdiv
        call fa_atn
        pop bc
        pop af
        bit 7,b
        ret z
        push af
        ld hl,fp_pi
        call fb_load
        pop af
        ld (FB+6),a
        jp fadd
.up:    ld a,(FA+5)
        or a
        ret z
        ld a,(FA+6)
        push af
        ld hl,fp_pi2
        call fa_load
        pop af
        ld (FA+6),a
        ret
rt_log10: call fa_log
        ld hl,r_ln10
        call fb_load
        jp fdiv
r_ln10: db &DE,&8D,&5D,&13,&82
rt_rpowi: ld a,h                ; what was put away ** HL
        push af
        call abs_hl
        ld (r_t2),hl
        pop af
        ld (r_p),a
        pop hl
        ld (r_p2),hl
        call rt_popr
        ld a,(r_p)
        rla
        jps nc,.pos
        call fb_from_fa
        ld hl,1
        call fa_from_int
        call fdiv
.pos:   ld hl,r_ebuf
        call fa_store
        ld hl,1
        call fa_from_int
        ld bc,(r_t2)
.l:     ld a,b
        or c
        jps z,.end
        srl b
        rr c
        push bc
        jps nc,.sq
        ld hl,r_ebuf
        call fb_load
        call fmul
.sq:    pop bc
        ld a,b
        or c
        jps z,.end
        push bc
        ld hl,r_ebuf+5
        call fa_store
        ld hl,r_ebuf
        call fa_load
        call rt_rsqr
        ld hl,r_ebuf
        call fa_store
        ld hl,r_ebuf+5
        call fa_load
        pop bc
        jps .l
.end:   ld hl,(r_p2)
        jp (hl)
r_t2:   dw 0
r_p2:   dw 0
rt_rpow: ld a,(FA+5)            ; FA ** FB
        or a
        jps z,.zero
        ld a,(FA+6)
        rla
        jp c,err_badvalue
        ld hl,r_ebuf+10
        push hl
        call fa_swap
        pop hl
        call fa_store
        call fa_swap
        call fa_log
        ld hl,r_ebuf+10
        call fb_load
        call fmul
        jp fa_exp
.zero:  ld a,(FB+5)
        or a
        ret nz
        ld hl,1
        jp fa_from_int
pushfa: ld hl,TMP5
        call fa_store
        pop hl
        ld de,(TMP5)
        push de
        ld de,(TMP5+2)
        push de
        ld a,(TMP5+4)
        push af
        jp (hl)
popfa:  pop hl
        pop af
        ld (TMP5+4),a
        pop de
        ld (TMP5+2),de
        pop de
        ld (TMP5),de
        push hl
        ld hl,TMP5
        jp fa_load

; ---- texts ----
rt_lit: pop hl                  ; HL = the text behind the CALL
        ld e,(hl)
        ld d,0
        push hl
        add hl,de
        inc hl
        ex (sp),hl
        inc hl
        ret
; text HL of B letters into the C letters at DE
rt_sasg: ld a,b
        or a
        ld a,' '
        jps z,.p
        dec b
        ld a,(hl)
        inc hl
.p:     ld (de),a
        inc de
        dec c
        jps nz,rt_sasg
        ret
; A = 1 when the B letters at DE come before the C letters at HL, 2 when they
; are the same, 4 after. The short one has spaces behind it
rt_scmp: ld a,b
        or c
        ld a,2
        ret z
        push bc
        ld a,c
        or a
        ld a,' '
        jps z,.r
        ld a,(hl)
        inc hl
.r:     ld c,a
        ld a,b
        or a
        ld a,' '
        jps z,.l
        ld a,(de)
        inc de
.l:     cp c
        pop bc
        jps c,.less
        jps nz,.more
        inc b                   ; one less, but not less than none
        dec b
        jps z,.b
        dec b
.b:     inc c
        dec c
        jps z,rt_scmp
        dec c
        jps rt_scmp
.less:  ld a,1
        ret
.more:  ld a,4
        ret
rt_nz:  jp z,r_false
        jp r_true
rt_chr: ld a,l
        ld hl,r_chr
        ld (hl),a
        ret
r_chr:  db 0

; ---- writing ----
r_putc: push hl
        push de
        push bc
        push ix
        ld e,a
        ld a,(f_unit)
        or a
        ld a,e
        jps nz,.lp
        call R_PRINT
        jps .ok
.lp:    in a,(PDATA)            ; the printer, when it has room
        rrca
        jps nc,.out
        ld a,(ESCFLAG)
        or a
        jps z,.lp
        call r_stop
.out:   ld a,e
        out (PDATA),a
        out (PDATA+1),a
.ok:    pop ix
        pop bc
        pop de
        pop hl
        ret
rt_nl:  xor a
        ld (f_col),a
        ld a,13
        call r_putc
        ld a,(f_unit)
        or a
        ret z
        ld a,10
        jp r_putc
f_putc: call r_putc
        push hl
        ld hl,f_col
        inc (hl)
        pop hl
        ret
r_puts: ld a,b                  ; B letters at HL
        or a
        ret z
.l:     ld a,(hl)
        inc hl
        call f_putc
        djnz .l
        ret
; B letters at HL, in the width of the FORMAT
f_out:  ld a,(f_wid)
        or a
        jps z,r_puts
        sub b
        jps c,.stars
        call f_sp
        jps r_puts
.stars: ld a,(f_wid)
        ld b,a
.st:    ld a,'*'
        call f_putc
        djnz .st
        ret
f_sp:   or a                    ; A spaces
        ret z
        push bc
        ld b,a
.s:     ld a,' '
        call f_putc
        djnz .s
        pop bc
        ret

; HL as text: B letters at HL
n_int:  ld a,h
        push af
        call abs_hl
        ld de,0
        ld c,e
        pop af
; DE:HL with C decimals, and a - when bit 7 of A is there
n_long: push af
        push hl
        ld hl,r_nend
        ld (r_p),hl
        pop hl
.l:     push bc
        call div10
        pop bc
        add a,'0'
        call .put
        ld a,c                  ; still behind the point?
        or a
        jps z,.t
        dec c
        jps nz,.l
        ld a,'.'
        call .put
        jps .l
.t:     ld a,h
        or l
        or d
        or e
        jps nz,.l
        pop af
        rla
        ld a,'-'
        call c,.put
        ld hl,(r_p)
        ex de,hl
        ld hl,r_nend
        or a
        sbc hl,de
        ld b,l
        ex de,hl
        ret
.put:   push hl
        ld hl,(r_p)
        dec hl
        ld (hl),a
        ld (r_p),hl
        pop hl
        ret

; WRITE begins: A = where to, HL = the FORMAT
rt_wbeg: ld (f_unit),a
        ld (f_fmt),hl
        xor a
        ld (f_prev),a
        ld (f_lvl),a
        ld (f_rep),a
        ld (f_any),a
        ld (f_fin),a
        ld (f_nonl),a
        ld (f_col),a
        ld a,h
        or l
        ret z
.s:     call f_ch
        cp '('
        jps nz,f_wrong
        ld (f_p),hl
        ld (f_rev),hl
        ret
rt_wend: ld hl,(f_fmt)
        ld a,h
        or l
        jps z,.nl
        ld a,1
        ld (f_fin),a
        call f_next
        ld a,(f_nonl)
        or a
        jps nz,.off
.nl:    call rt_nl
.off:   xor a
        ld (f_unit),a
        ret
f_wrong: ld a,7
        jp rt_err
f_ch:   ld a,(hl)               ; the next sign at HL
        or a
        jps z,f_wrong
        inc hl
        cp ' '
        jps z,f_ch
        cp 'a'
        ret c
        cp 'z'+1
        ret nc
        sub 32
        ret
f_num:  ld c,0                  ; C = the number that comes now. Carry: there is one
        ld b,0
.l:     call f_ch
        sub '0'
        cp 10
        jps nc,.e
        ld b,1
        push bc
        ld b,a
        ld a,c
        add a,a
        add a,a
        add a,c
        add a,a
        add a,b
        pop bc
        ld c,a
        jps .l
.e:     dec hl
        ld a,b
        rrca
        ret
; On through the FORMAT to where the next value goes, and do what is on the way
f_next: ld a,(f_rep)
        or a
        jps z,.go
        dec a
        ld (f_rep),a
        ret
.go:    ld hl,(f_p)
.l:     call f_num
        jps c,.n
        ld c,1
.n:     call f_ch
        cp ','
        jps z,.l
        cp 'X'
        jps z,.x
        cp 'H'
        jps z,.h
        cp '/'
        jps z,.nl
        cp 39
        jps z,.str
        cp '('
        jps z,.in
        cp ')'
        jps z,.out
        cp 'T'
        jps z,.t
        cp '$'
        jps z,.stay
        cp ':'
        jps nz,.val
        ld a,(f_fin)
        or a
        jps z,.l
        ret
.x:     ld a,c
        call f_sp
        jps .l
.h:     ld a,(hl)
        or a
        jps z,f_wrong
        inc hl
        call f_putc
        dec c
        jps nz,.h
        jps .l
.nl:    call rt_nl
        dec c
        jps nz,.nl
        jps .l
.str:   ld a,(hl)
        or a
        jps z,f_wrong
        inc hl
        cp 39
        jps nz,.sc
        ld a,(hl)
        cp 39
        jps nz,.l
        inc hl
.sc:    call f_putc
        jps .str
.t:     call f_num
        ld a,(f_col)
        ld b,a
        ld a,c
        dec a
        sub b
        call nc,f_sp
        jps .l
.stay:  ld a,1
        ld (f_nonl),a
        jps .l
.in:    ld a,(f_lvl)
        cp 7
        jp nc,f_wrong
        or a
        jps nz,.push
        ld (f_rev),hl
        ld a,c
        ld (f_revn),a
        xor a
.push:  call .slot
        inc a
        ld (f_lvl),a
        ex de,hl
        ld (hl),e
        inc hl
        ld (hl),d
        inc hl
        ld (hl),c
        ex de,hl
        jps .l
.slot:  push af                 ; DE = place A
        ld e,a
        add a,a
        add a,e
        ld e,a
        ld d,0
        push hl
        ld hl,f_st
        add hl,de
        ex de,hl
        pop hl
        pop af
        ret
.out:   ld a,(f_lvl)
        or a
        jps z,.end
        dec a
        call .slot
        inc de
        inc de
        ex de,hl
        dec (hl)
        jps z,.done
        dec hl
        ld d,(hl)
        dec hl
        ld e,(hl)
        ex de,hl
        jps .l
.done:  ex de,hl
        ld (f_lvl),a
        jps .l
.end:   ld a,(f_fin)            ; the last bracket: again, on a new line
        or a
        ret nz
        ld hl,f_any
        ld a,(hl)
        ld (hl),0
        or a
        ld a,8
        jp z,rt_err
        call rt_nl
        ld hl,(f_rev)
        ld a,(f_revn)
        or a
        jps z,.l
        ld c,a
        xor a
        jps .push
.val:   ld b,a
        ld a,(f_fin)
        or a
        ret nz
        ld a,b
        cp 'D'
        jps nz,.v
        ld a,'E'
.v:     ld (f_let),a
        ld b,5
        push hl
        ld hl,f_lets
.f:     cp (hl)
        inc hl
        jps z,.y
        djnz .f
        cp (hl)
.y:     pop hl
        jp nz,f_wrong
        ld a,c
        dec a
        ld (f_rep),a
        ld (f_any),a
        inc a
        jp z,f_wrong
        ld (f_any),a
        call f_num
        ld a,c
        ld (f_wid),a
        ld c,0
        ld a,(hl)
        cp '.'
        jps nz,.d
        inc hl
        call f_num
.d:     ld a,c
        cp 10
        jps c,.dd
        ld a,9
.dd:    ld (f_dec),a
        ld (f_p),hl
        ret
f_lets: db "IFEGLA"
; Where does a value go that wants letter A? Z: with *, and a space has been
; written when it needs one. NZ: B = the letter there
f_place: ld hl,(f_fmt)
        ld b,a
        ld a,h
        or l
        jps z,.free
        push bc
        call f_next
        pop bc
        ld a,(f_let)
        cp b
        jps z,.ok
        ld c,a
        ld a,b
        cp 'F'
        jps nz,.bad
        ld a,c
        cp 'E'
        jps z,.ok
        cp 'G'
        jps z,.ok
.bad:   ld a,8
        jp rt_err
.ok:    ld b,a
        or a
        ret
.free:  ld (f_wid),a
        ld hl,f_prev
        ld c,(hl)
        ld a,b
        cp 'A'
        ld a,2
        jps z,.txt
        dec a
        ld (hl),a
.one:   call f_sp1
        xor a
        ret
.txt:   ld (hl),a
        dec c                   ; behind a number a space, else none
        jps z,.one
        xor a
        ret
f_sp1:  ld a,1
        jp f_sp

rt_wi:  push hl
        ld a,'I'
        call f_place
        pop hl
        call n_int
        jp f_out
rt_wl:  push hl
        ld a,'L'
        call f_place
        pop hl
        ld a,l
        or a
        ld a,'T'
        jps nz,.t
        ld a,'F'
.t:     ld hl,r_chr
        ld (hl),a
        ld b,1
        jp f_out
rt_ws:  push hl
        push bc
        ld a,'A'
        call f_place
        pop bc
        pop hl
        ld a,(f_wid)
        or a
        jp z,r_puts
        cp b
        jp nc,f_out
        ld b,a
        jp r_puts
rt_wr:  ld hl,r_ebuf            ; (f_place needs the registers only)
        ld a,'F'
        call f_place
        jps z,.free
        ld a,b
        cp 'F'
        jps z,n_fix
        cp 'E'
        jp z,n_exp
        call fa_to_str
        ld hl,(STRPTR)
        ld a,(STRLEN)
        ld b,a
        jp f_out
.free:  call fa_to_str
        ld hl,(STRPTR)
        ld a,(STRLEN)
        ld b,a
        ld c,0
.l:     ld a,(hl)
        inc hl
        cp '.'
        jps z,.pt
        cp 'E'
        jps nz,.n
.pt:    inc c
.n:     push bc
        call f_putc
        pop bc
        djnz .l
        ld a,c
        or a
        ret nz
        ld a,'.'
        jp f_putc
; F: a point and so many decimals
n_fix:  ld a,(FA+6)
        push af
        call rt_rabs
        ld a,(f_dec)
        call fa_pow10
        ld a,(FA+5)
        cp 161
        jps nc,.big
        call fa_to_u32
        pop af
        ld b,a
        ld a,(f_dec)
        ld c,a
        ld a,h                  ; no -0.00
        or l
        or d
        or e
        ld a,b
        jps nz,.nz
        xor a
.nz:    push bc
        call n_long
        pop de
        ld a,e
        or a
        jps nz,.fit
        ld a,'.'                ; F5.0 is 12.
        ld (r_nend),a
        inc b
.fit:   ld a,(f_wid)            ; 0.5 can also be .5
        or a
        jp z,r_puts
        inc a
        cp b
        jp nz,f_out
        inc hl
        ld a,(hl)               ; the sign stays in front
        dec hl
        cp '.'
        ld a,(hl)
        jps nz,.neg
        cp '0'
        jp nz,f_out
        jps .drop
.neg:   cp '-'
        jp nz,f_out
        inc hl
        ld a,(hl)
        cp '0'
        jps nz,.no
        inc hl
        ld a,(hl)
        dec hl
        cp '.'
        jps nz,.no
        ld (hl),'-'
        dec b
        jp f_out
.drop:  inc hl
        dec b
        jp f_out
.no:    dec hl
        jp f_out
.big:   pop af
n_stars: ld a,(f_wid)
        ld b,a
        inc b
        jp f_out
; E: 0.1234E+05
n_exp:  ld a,(FA+6)
        ld (r_sg),a
        call rt_rabs
        ld hl,r_ebuf
        call fa_store
        ld hl,f_dec
        ld a,(hl)
        or a
        jps nz,.d
        inc (hl)
.d:     ld a,(FA+5)
        or a
        ld c,a
        jps z,.set              ; 0 has 0.000E+00
        sub 129                 ; 77 / 256 is nearly the logarithm of 2
        ld l,a
        rla
        sbc a,a
        ld h,a
        ld de,77
        call rt_mul
        ld c,h
        inc c
.set:   ld a,c
        ld (r_ex),a
.try:   ld hl,r_ebuf
        call fa_load
        ld a,(r_ex)
        ld c,a
        ld a,(f_dec)
        sub c
        call fa_pow10
        call fa_to_u32
        xor a
        ld c,a
        call n_long             ; are these as many as we want?
        ld a,(FA+5)
        or a
        jps z,.zero
        ld a,(f_dec)
        cp b
        jps z,.ok
        ld hl,r_ex
        jps c,.more
        dec (hl)
        jps .try
.more:  inc (hl)
        jps .try
.zero:  ld a,(f_dec)
        ld b,a
        ld hl,r_num
.z:     ld (hl),'0'
        inc hl
        djnz .z
        ld b,a
        ld hl,r_num
.ok:    ld de,r_ebuf+5
        ld a,(r_sg)
        rla
        ld a,'-'
        call c,.put
        ld a,'0'
        call .put
        ld a,'.'
        call .put
.c:     ld a,(hl)
        inc hl
        call .put
        djnz .c
        ld a,'E'
        call .put
        ld a,(r_ex)
        ld b,a
        rla
        ld a,'+'
        jps nc,.pos
        ld a,b
        neg
        ld b,a
        ld a,'-'
.pos:   call .put
        ld a,b
        ld c,'0'-1
.t:     inc c
        sub 10
        jps nc,.t
        add a,10+'0'
        ld b,a
        ld a,c
        call .put
        ld a,b
        call .put
        ld hl,-r_ebuf-5
        add hl,de
        ld b,l
        ld hl,r_ebuf+5
        jp f_out
.put:   ld (de),a
        inc de
        ret
r_sg:   db 0
r_ex:   db 0

; an array: BC pieces at HL, D = the type, E = its length
rt_wa:  ld ix,.w
        jps r_all
.w:     ld a,d
        dec a
        jps z,.r
        cp Y_CHAR-1
        jps z,.s
        push af
        call .ind
        pop af
        inc a
        jp z,rt_wi
        jp rt_wl
.ind:   ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        ret
.r:     call fa_load
        jp rt_wr
.s:     ld b,e
        jp rt_ws
rt_ra:  ld ix,.w
        jps r_all
.w:     ld a,d
        dec a
        jp z,rt_rr
        cp Y_CHAR-1
        ld b,e
        jp z,rt_rs
        inc a
        jp z,rt_ri
        jp rt_rl
r_all:  push bc
        push de
        push hl
        push ix
        call .do
        call rt_esc
        pop ix
        pop hl
        pop de
        ld a,d
        ld c,e
        push de
        push hl
        call tsize
        pop de
        add hl,de
        pop de
        pop bc
        dec bc
        ld a,b
        or c
        jps nz,r_all
        ret
.do:    jp (ix)
; HL = how many bytes one of type A is, a text of C letters
tsize:  ld hl,2
        or a
        ret z
        cp Y_LOG
        ret z
        ld l,5
        ret c
        ld l,c
        ret

; ---- reading ----
r_ask:  ld hl,r_line
        ld b,0
.k:     push hl
        push bc
        push ix
        call R_GETKEY
        pop ix
        pop bc
        pop hl
        cp 27
        jp z,r_stop
        cp 13
        jps z,.end
        cp 8
        jps z,.del
        cp 32
        jps c,.k
        cp 127
        jps nc,.k
        ld c,a
        ld a,b
        cp 78
        jps nc,.k
        ld (hl),c
        inc hl
        inc b
        ld a,c
        call r_putc
        jps .k
.del:   ld a,b
        or a
        jps z,.k
        dec b
        dec hl
        ld a,8
        call r_putc
        jps .k
.end:   ld (hl),0
        call rt_nl
        ld hl,r_line
        ld (r_lp),hl
        ld a,1
        ld (r_have),a
        ret
r_ens:  ld a,(r_have)           ; HL = in the line that was typed
        dec a
        call nz,r_ask
        ld hl,(r_lp)
        ret
r_word: call r_ens              ; HL = at the next word, on a new line if need be
.s:     ld a,(hl)
        or a
        jps z,.new
        cp ','                  ; (one and a space, or one of them)
        jps z,.c
        cp ' '
        ret nz
.c:     inc hl
        jps .s
.new:   ld (r_have),a
        jps r_word
rt_rend: xor a                  ; the rest of the line is not wanted
        ld (r_have),a
        ret
rt_ri:  call r_val
        ld a,(VTYPE)
        or a
        jps nz,.no
        ld a,c
        rla
        call c,neg_hl
        ex de,hl
        pop hl
        ld (hl),e
        inc hl
        ld (hl),d
        ret
.no:    pop hl
        call r_again
        jps rt_ri
rt_rr:  call r_val
        push bc
        ld a,(VTYPE)
        or a
        call z,fa_from_int
        pop bc
        ld a,(FA+5)
        or a
        jps z,.z
        ld a,c
        ld (FA+6),a
.z:     pop hl
        jp fa_store
; the number that comes next in HL or FA, C = its sign, and HL under it all
r_val:  ex (sp),hl
        push hl
.a:     call r_word
        push ix
        push hl
        pop ix
        ld c,0
        ld a,(hl)
        cp '-'
        jps nz,.p
        ld c,&80
        inc ix
        jps .d
.p:     cp '+'
        jps nz,.d
        inc ix
.d:     ld a,(ix+0)
        cp '.'
        jps z,.ok
        sub '0'
        cp 10
        jps nc,.bad
.ok:    push bc
        call read_number
        pop bc
        ld (r_lp),ix
        pop ix
        ret
.bad:   pop ix
        call r_again
        jps .a
r_again: push hl
        ld hl,r_q
        xor a
        ld (r_have),a
        ld b,8
        call r_puts
        pop hl
        ret
r_q:    db "Number? "
rt_rs:  push hl                 ; a text: to the comma, or in quotes
        push bc
        call r_word
        pop bc
        pop de
        ld c,','
        ld a,(hl)
        cp 39
        jps nz,.l
        ld c,a
        inc hl
.l:     ld a,(hl)
        or a
        jps z,.sp
        cp c
        jps z,.sp
        inc hl
        jps .p
.sp:    ld a,' '
.p:     ld (de),a
        inc de
        djnz .l
.skip:  ld a,(hl)
        or a
        jps z,.end
        cp c
        inc hl
        jps nz,.skip
.end:   ld (r_lp),hl
        ret
rt_rl:  push hl                 ; T, F, .TRUE. ...
        call r_word
        ld a,(hl)
        cp '.'
        jps nz,.a
        inc hl
        ld a,(hl)
.a:     and &DF
        ld c,1
        cp 'T'
        jps z,.y
        dec c
        cp 'F'
        jps z,.y
        ld hl,r_tf
        xor a
        ld (r_have),a
        ld b,8
        call r_puts
        pop hl
        jps rt_rl
.y:     ld a,(hl)
        or a
        jps z,.set
        cp ','
        jps z,.set
        cp ' '
        jps z,.set
        inc hl
        jps .y
.set:   ld (r_lp),hl
        pop hl
        ld (hl),c
        inc hl
        ld (hl),0
        ret
r_tf:   db "T or F? "

; ---- the rest of what the language has ----
rt_time: ld hl,(FRAMES)
        ret
rt_peek: ld l,(hl)
        ld h,0
        ret
rt_inp: ld b,h
        ld c,l
        in l,(c)
        ld h,0
        ret
rt_key: call R_POPKEY
        ld hl,0
        ret nc
        ld l,a
        ret
rt_random: ld a,h
        or a
        jp m,err_badvalue
        or l
        jp z,err_badvalue
        push hl
        call R_RND
        res 7,h
        pop de
        jp rt_mod
rt_mode: ld a,l
        and 3
        push ix
        call R_MODE
        pop ix
        ret
rt_cls: push ix
        call R_CLS
        pop ix
        ret
rt_at:  ld a,h                  ; DE across, HL down
        or d
        jp nz,err_badvalue
        ld a,l
        cp 24
        jp nc,err_badvalue
        ld a,(TCOLS)
        dec a
        cp e
        jp c,err_badvalue
        ld a,e
        ld (CURX),a
        ld a,l
        ld (CURY),a
        ret
rt_colour: ld a,l
        rlca
        rlca
        rlca
        rlca
        and &F0
        ld l,a
        ld a,e
        and 15
        or l
        ld (ATTR),a
        ret
rt_ink: ld a,l
        and 15
        ld (GCOL),a
        ret
rt_border: ld c,l
        ld b,1
r_reg:  di
        ld a,b
        out (VREG),a
        ld a,c
        out (VVAL),a
        ei
        ret
rt_pal: ld a,e
        and 15
        ld e,a
        ld a,l
        ld hl,PALBASE
        ld d,0
        add hl,de
        ld (hl),a
        ld c,a
        ld a,e
        add a,16
        ld b,a
        jps r_reg
rt_plot: ld a,(SMODE)
        cp 2
        jp c,err_badvalue
        ex de,hl
        call R_GXY
        push ix
        call R_PSET
        pop ix
        ret
rt_draw: ld a,(SMODE)
        cp 2
        jp c,err_badvalue
        ex de,hl
        push ix
        call R_DRAW
        pop ix
        ret
rt_circle: ld a,(SMODE)
        cp 2
        jp c,err_badvalue
        bit 7,h
        jp nz,err_badvalue
        push ix
        call .go
        pop ix
        ret
.go:    push bc
        push de
        jp R_CIRCLE
rt_sound: push iy               ; IY channel, BC pitch, DE volume, HL frames
        ex (sp),hl
        ld a,l
        pop hl
        cp 3
        jp nc,err_badvalue
        ld d,e
        ld e,l
        push bc
        ld c,a
.w:     call rt_esc
        ld hl,SNDN
        ld b,0
        add hl,bc
        ld a,(hl)
        cp 4
        jps c,.room
        halt
        jps .w
.room:  pop hl
        ld a,c
        jp R_NOTE
rt_pause: ld a,h
        or l
        ret z
        halt
        dec hl
        call rt_esc
        jps rt_pause
rt_poke: ex de,hl
        ld (hl),e
        ret
rt_outp: ld b,d
        ld c,e
        out (c),l
        ret

rt_ran: call R_RND              ; 0 up to 1
        res 7,h
        call fa_from_int
        ld a,(FA+5)
        or a
        ret z
        sub 15
        ld (FA+5),a
        ret
        include "float.inc"
rt_last:
