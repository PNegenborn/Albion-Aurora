; ===========================================================================
;  What every program of Blaise needs while it runs. It is one piece, from
;  &5000 to the end of the maths, so that it can go along without the editor.
;  Whole numbers and letters are in HL, real numbers in FA; of two, the left
;  one is in HL (or FA) and the right one in DE (or FB).
; ===========================================================================
GTOP    equ &FF00               ; the variables lie below this

r_osp:  dw 0
r_run:  db 0
r_err:  db 0
r_pc:   dw 0                    ; where it went wrong
r_lo:   dw 0                    ; the program is from here
r_lim:  dw 0                    ; to here
r_w:    dw 0
r_d:    dw &FFFF
r_t:    dw 0
r_p:    dw 0
r_lp:   dw 0
r_have: db 0                    ; 0 no line, 1 a line, 2 read past its end
r_line: ds 80
STRBUF: ds 48
r_num:  ds 14
r_nend:
TMP5:   ds 5

rt_start:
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
        ex de,hl
        ld sp,hl
        push de
.z:     ld a,h
        cp GTOP/256
        jps nc,.set
        ld (hl),0
        inc hl
        jps .z
.set:   xor a
        ld (r_err),a
        ld (r_have),a
        ld (ESCFLAG),a
        inc a
        ld (r_run),a
        ld hl,(FRAMES)
        set 0,l
        ld (RNDSEED),hl
r_plain: ld hl,&FFFF
        ld (r_d),hl
        inc hl
        ld (r_w),hl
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
r_fatal: ld (r_err),a
        ld (r_pc),de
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
r_texts: db "Division by 0",0,"Number too big",0,"Bad value",0,"Outside its range",0,"Out of memory",0,"Stopped",0

rt_esc: ld a,(ESCFLAG)
        or a
        ret z
r_stop: xor a
        ld (ESCFLAG),a
        ld a,6
        jps rt_err

; ---- procedures ----
rt_enter:                       ; BC = minus the room for its variables
        pop de
        push ix
        ld ix,0
        add ix,sp
        ld h,b
        ld l,c
        add hl,sp
        push hl
        ld bc,(r_lim)
        or a
        sbc hl,bc
        pop hl
        ld a,5
        jps c,r_fatal
        ld sp,hl
        ex de,hl
        jp (hl)
rt_leave:                       ; BC = bytes of parameters. Keeps HL and FA
        ld sp,ix
        pop ix
        pop de
        ld (r_t),hl
        ld h,b
        ld l,c
        add hl,sp
        ld sp,hl
        ld hl,(r_t)
        push de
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
rt_rng: push hl                 ; is HL one of the BC values from DE on?
        call rt_idx
        pop hl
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
rt_in:  push hl                 ; Z if it is
        or a
        sbc hl,de
        or a
        sbc hl,bc
        pop hl
        sbc a,a
        inc a
        ret
rt_for: ld d,h                  ; HL = where FOR is, its end is on the stack:
        ld e,l                  ; carry if it is past that. Keeps HL
        pop bc
        pop hl
        push hl
        push bc
        call scmp
        ex de,hl
        ret
rt_ford: ld d,h
        ld e,l
        pop bc
        pop hl
        push hl
        push bc
        ex de,hl
        push hl
        call scmp
        pop hl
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
rt_two: push hl                 ; both are
        ex de,hl
        call fa_from_int
        call fu_store
        pop hl
        jps r_ab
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
        ret
rt_sasg: ld a,(hl)              ; text HL into the BC letters at DE
        inc hl
.l:     or a
        push af
        ld a,' '
        jps z,.p
        ld a,(hl)
        inc hl
.p:     ld (de),a
        inc de
        pop af
        jps z,.n
        dec a
.n:     dec bc
        push af
        ld a,b
        or c
        jps z,.e
        pop af
        jps .l
.e:     pop af
        ret

; ---- writing ----
r_putc: push hl
        push de
        push bc
        push ix
        call R_PRINT
        pop ix
        pop bc
        pop de
        pop hl
        ret
rt_nl:  ld a,13
        jps r_putc
rt_wc:  ld (STRBUF),hl
        ld hl,STRBUF
        ld b,1
        jps r_out
rt_wb:  ld a,l
        or a
        ld hl,r_yes
        jps nz,rt_ws
        ld hl,r_no
rt_ws:  ld b,(hl)
        inc hl
        jps r_out
r_yes:  db 4,"TRUE"
r_no:   db 5,"FALSE"
rt_wa:  ld b,c
r_out:  ld a,(r_w)              ; B letters at HL, in the width that was asked
        sub b
        jps c,.t
        jps z,.t
        ld c,a
.s:     ld a,' '
        call r_putc
        dec c
        jps nz,.s
.t:     ld a,b
        or a
        jps z,.e
.l:     ld a,(hl)
        inc hl
        call r_putc
        djnz .l
.e:     jp r_plain
rt_wi:  ld a,h
        push af
        call abs_hl
        ld de,0
        ld c,e
r_wn:   push hl
        ld hl,r_nend
        ld (r_p),hl
        pop hl
.l:     call div10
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
        jps r_out
.put:   push hl
        ld hl,(r_p)
        dec hl
        ld (hl),a
        ld (r_p),hl
        pop hl
        ret
rt_wr:  ld a,(r_d+1)
        or a
        jps nz,.free
        ld a,(FA+6)
        push af
        xor a
        ld (FA+6),a
        ld a,(r_d)
        cp 10
        jps c,.d
        ld a,9
.d:     push af
        call fa_pow10
        pop bc
        ld a,(FA+5)
        cp 161
        jps nc,.big
        ld c,b
        push bc
        call fa_to_u32
        pop bc
        jps r_wn
.big:   ld a,b
        neg
        call fa_pow10
        pop af
        ld (FA+6),a
.free:  call fa_to_str
        ld hl,(STRPTR)
        ld a,(STRLEN)
        ld b,a
        jps r_out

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
        cp ' '
        ret nz
        inc hl
        jps .s
.new:   ld (r_have),a
        jps r_word
rt_rln: ld a,(r_have)
        or a
        call z,r_ask
        xor a
        ld (r_have),a
        ret
rt_rc:  push hl
        call r_ens
        ld a,(hl)
        or a
        jps nz,.c
        ld a,2
        ld (r_have),a
        ld a,13
        dec hl
.c:     inc hl
        ld (r_lp),hl
        pop hl
        ld (hl),a
        ret
rt_ra:  push bc
        push hl
        call r_ens
        pop de
        pop bc
.l:     ld a,(hl)
        or a
        jps z,.sp
        inc hl
        jps .p
.sp:    ld a,' '
.p:     ld (de),a
        inc de
        dec bc
        ld a,b
        or c
        jps nz,.l
        ld (r_lp),hl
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
        call rt_ws
        pop hl
        ret
r_q:    db 8,"Number? "

; ---- the rest of what the language has ----
rt_odd: ld a,l
        and 1
        ld l,a
        ld h,0
        ret
rt_chr: ld h,0
        ret
rt_time: ld hl,(FRAMES)
        ret
rt_succ: inc hl
        ret
rt_pred: dec hl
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

        include "float.inc"
rt_last:
