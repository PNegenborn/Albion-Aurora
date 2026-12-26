; ===========================================================================
;  FORGE: the monitor. Look at a program from the inside.
;
;  One step: the instruction is copied to SBUF with a jump back behind it, all
;  registers are loaded, and it is run there. Jumps, calls and returns would
;  not come back, so those are done by hand; for a condition the Z80 itself is
;  asked, with a JP on that condition.
;  While stepping, the ports of IRIS, the keyboard and the system (below &30)
;  are not touched: the instruction gets port &60 instead, where nothing is
;  and which always reads &FF. So the monitor stays on the screen, and a
;  program that waits for a line or a frame goes on at once.
; ===========================================================================

; ---------------------------------------------------------------------------
;  Machine code to text: the instruction at HL to TBUF. HL = the next one.
;  B = the middle three bits (y), C = the last three (z), IY = where to write.
; ---------------------------------------------------------------------------
dis:    ld iy,TBUF
        xor a
        ld (pfx),a
        ld (plain),a
        ld (cbf),a
.next:  ld a,(hl)
        inc hl
        cp &DD
        jr z,.px
        cp &FD
        jr z,.px
        cp &CB
        jr z,.cb
        cp &ED
        jr z,.ed
        call split
        or a
        jr z,.x0
        dec a
        jr z,.x1
        dec a
        ld a,TM_ALU
        jp z,show
        ld a,c                  ; the last quarter
        add a,8
        jr .group
.x0:    ld a,c
.group: add a,a                 ; which template to start with, and what to add
        ld e,a
        ld d,0
        push hl
        ld hl,t_group
        add hl,de
        ld e,(hl)
        inc hl
        ld a,(hl)
        pop hl
        call offset
        add a,e
        jr show
.x1:    ld a,b
        cp 6
        jr z,.mem
        ld a,c
        cp 6
        ld a,TM_LD
        jr nz,show
.mem:   ld a,1                  ; LD H,(IX+1): that H is a real one
        ld (plain),a
        ld a,b
        cp c
        ld a,TM_LD
        jr nz,show
        inc a                   ; HALT
        jr show
.px:    ld c,a
        ld a,(hl)
        cp &DD
        jr z,.lone
        cp &FD
        jr z,.lone
        cp &ED
        jr z,.lone
        ld a,c
        ld (pfx),a
        jr .next
.lone:  ld a,c
        call dbyte
        jr finish
.cb:    ld a,(pfx)
        or a
        jr z,.cbop
        ld a,(hl)
        inc hl
        ld (dsp),a
        ld a,1
        ld (cbf),a
.cbop:  ld a,(hl)
        inc hl
        call split
        add a,TM_CB
        jr show
.ed:    ld a,(hl)
        inc hl
        ld e,a
        call split
        dec a
        jr nz,.block
        ld a,c
        add a,16
        jr .group
.block: dec a
        jr nz,.odd
        ld a,c
        cp 4
        jr nc,.odd
        ld a,b
        cp 4
        ld a,TM_BLOCK
        jr nc,show
.odd:   push de
        ld a,&ED
        call dbyte
        ld a,','
        call putb
        pop de
        ld a,e
        call hexb
        jr finish

; template A
show:   ld de,t_tmp
        call nth
.l:     ld a,(de)
        inc de
        push af
        and 127
        cp 'A'
        jr c,.lit
        cp 'Z'+1
        jr nc,.lit
        push de
        call code
        pop de
        jr .n
.lit:   call putb
.n:     pop af
        rla
        jr nc,.l
finish: ld (iy+0),0
        ret
code:   push hl                 ; a capital: something to fill in
        sub 'A'
        add a,a
        ld e,a
        ld d,0
        ld hl,t_code
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        pop hl
        push de
        ret

; the three parts of A: A = the first two bits, B and C
split:  ld d,a
        and 7
        ld c,a
        ld a,d
        rrca
        rrca
        rrca
        and 7
        ld b,a
        ld a,d
        rlca
        rlca
        and 3
        ret
; 0: 0   1: q   2: y   3: y, at most 4   4: 0, or 1+p with q
; 5: y=6   6: y=1   7: y and 3
offset: or a
        ret z
        dec a
        jr z,.q
        dec a
        jr z,.y
        dec a
        jr z,.four
        dec a
        jr z,.qp
        dec a
        jr z,.six
        dec a
        ld a,b
        jr z,.one
        and 3
        ret
.six:   ld a,b
        sub 5
.one:   dec a
        jr z,.yes
        xor a
        ret
.yes:   inc a
        ret
.q:     ld a,b
        and 1
        ret
.four:  ld a,b
        cp 4
        ret c
        ld a,4
        ret
.qp:    ld a,b
        rra
        inc a
        ret c
        xor a
        ret
.y:     ld a,b
        ret

; string A of the list at DE; the last letter of each has bit 7 set
nth:    or a
        ret z
        push bc
        ld b,a
.c:     ld a,(de)
        inc de
        rla
        jr nc,.c
        djnz .c
        pop bc
        ret
pick:   call nth
puts:   ld a,(de)
        inc de
        push af
        and 127
        call putb
        pop af
        rla
        jr nc,puts
        ret
putb:   ld (iy+0),a
        inc iy
        ret
dbyte:  ld de,s_db
        push af
        call puts
        pop af
hexb:   push af
        ld a,'&'
        call putb
        pop af
hexbn:  push af
        rrca
        rrca
        rrca
        rrca
        call .n
        pop af
.n:     and 15
        add a,'0'
        cp '9'+1
        jr c,putb
        add a,7
        jr putb

c_alu:  ld a,b
        ld de,s_alu
        jr pick
c_rot:  ld a,b
        ld de,s_rot
        jr pick
c_cond4: ld a,b
        and 3
        jr c_cond.a
c_cond: ld a,b
.a:     ld de,s_cond
        jr pick
c_block: ld a,b
        sub 4
        add a,a
        add a,a
        add a,c
        ld de,s_block
        jr pick
c_digit: ld a,b
        add a,'0'
        jr putb
c_rst:  ld a,b
        add a,a
        add a,a
        add a,a
        jr hexb
c_byte: ld a,(hl)
        inc hl
        jr hexb
c_push: ld a,b
        rrca
        and 3
        cp 3
        ld de,s_af
        jr z,puts
        jr c_pair.a
c_pair: ld a,b
        rrca
        and 3
.a:     ld de,s_pair
        cp 2
        jp nz,pick
c_hl:   ld a,(pfx)
        cp &DD
        ld de,s_hl
        jp c,puts
        ld de,s_ix
        jp z,puts
        ld de,s_iy
        jp puts
c_y:    ld a,b
        jr regname
c_z:    ld a,c
regname: cp 6
        jr z,.mem
        ld e,a
        cp 4
        jr c,.real
        cp 7
        jr z,.real
        ld a,(plain)
        or a
        jr nz,.real
        ld a,(pfx)
        or a
        jr z,.real
        push de                 ; half of IX
        call c_hl
        pop de
.real:  ld a,e
        ld de,s_reg
        jp pick
.mem:   ld a,'('
        call putb
        call c_hl
        ld a,(pfx)
        or a
        jr z,.close
        ld a,(cbf)
        or a
        ld a,(dsp)
        jr nz,.have
        ld a,(hl)
        inc hl
.have:  ld e,a
        rla
        ld a,'+'
        jr nc,.sign
        xor a
        sub e
        ld e,a
        ld a,'-'
.sign:  call putb
        ld a,e
        call hexb
.close: ld a,')'
        jp putb
c_rel:  ld a,(hl)
        inc hl
        ld e,a
        rla
        sbc a,a
        ld d,a
        push hl
        add hl,de
        ex de,hl
        jr value
c_mem:  ld a,'('
        call putb
        call c_word
        ld a,')'
        jp putb
c_word: ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        push hl
; DE as the name of a label, or as a number; HL is on the stack
value:  ld a,d
        or a
        jr z,.num               ; (small ones could be anything)
        call byvalue
        jr nz,.num
        push bc
        ld b,a
        cp 17
        jr c,.c
        ld b,16
.c:     ld a,(hl)
        inc hl
        call putb
        djnz .c
        pop bc
        pop hl
        ret
.num:   ld a,d
        call hexb
        ld a,e
        call hexbn
        pop hl
        ret

; Z: there is a label with the value DE; HL = its name, A = how long
byvalue: push bc
        ld b,64
        ld hl,HASH
.chain: push hl
.l:     ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        or h
        jr z,.next
        push hl
        inc hl
        inc hl
        ld a,(hl)
        inc hl
        cp e
        jr nz,.no
        ld a,(hl)
        cp d
        jr z,.yes
.no:    pop hl
        jr .l
.next:  pop hl
        inc hl
        inc hl
        djnz .chain
        pop bc
        or 1
        ret
.yes:   pop bc
        pop bc
        pop bc
        inc hl
        ld a,(hl)
        inc hl
        cp a
        ret

; ---------------------------------------------------------------------------
;  How long is the instruction at HL? A; HL stays.
; ---------------------------------------------------------------------------
ilen:   push hl
        call .go
        pop hl
        ret
.go:    ld a,(hl)
        cp &CB
        jr z,.two
        cp &ED
        jr z,.ed
        cp &DD
        jr z,.px
        cp &FD
        jr nz,.base
.px:    inc hl
        ld a,(hl)
        cp &DD
        jr z,.one
        cp &FD
        jr z,.one
        cp &ED
        jr z,.one
        cp &CB
        jr z,.four
        ld e,a
        call .base
        inc a
        ld d,a
        ld a,e                  ; is there an (IX+d) in it?
        cp &34
        jr c,.none
        cp &37
        jr c,.more
        cp &40
        jr c,.none
        cp &76
        jr z,.none
        cp &C0
        jr nc,.none
        and 7
        cp 6
        jr z,.more
        ld a,e
        and &F8
        cp &70
        jr nz,.none
.more:  inc d
.none:  ld a,d
        ret
.ed:    inc hl
        ld a,(hl)
        and &C7
        cp &43
        jr nz,.two
.four:  ld a,4
        ret
.base:  ld d,a
        and 7
        ld b,a
        ld a,d
        cp &C0
        jr nc,.x3
        cp &40
        jr nc,.one
        ld a,b
        or a
        jr z,.jr
        dec a
        jr z,.ld16
        dec a
        jr z,.abs
        cp 4
        jr z,.two
.one:   ld a,1
        ret
.two:   ld a,2
        ret
.three: ld a,3
        ret
.jr:    ld a,d
        cp &10
        jr c,.one
        jr .two
.ld16:  bit 3,d
        jr z,.three
        jr .one
.abs:   ld a,d
        cp &20
        jr c,.one
        jr .three
.x3:    cp &C3
        jr z,.three
        cp &CD
        jr z,.three
        and &F7
        cp &D3                  ; OUT and IN
        jr z,.two
        ld a,b
        cp 6
        jr z,.two
        cp 2
        jr z,.three
        cp 4
        jr z,.three
        jr .one

; ---------------------------------------------------------------------------
;  One step
; ---------------------------------------------------------------------------
step:   ld hl,0
        ld (tkn),hl
        ld hl,(UPC)
        call ilen
        ld c,a
        ld b,0
        ld de,SBUF
        ldir
        ld (nextpc),hl
        ld hl,(SBUF+1)
        ld (opw),hl
        ex de,hl
        ld de,stepped
        call putjp
        ld a,(SBUF)
        ld c,a
        cp &ED
        jp z,.ed
        cp &76                  ; HALT: that would take for ever
        jp z,.skip
        cp &E9
        ld hl,(UHL)
        jp z,.to
        cp &DD
        ld hl,(UIX)
        jp z,.ix
        cp &FD
        ld hl,(UIY)
        jp z,.ix
        ld b,1                  ; B = 1 JR, 2 JP, 3 CALL, 4 RET
        cp &18
        jr z,.take
        cp &10
        jp z,.djnz
        inc b
        cp &C3
        jr z,.take
        inc b
        cp &CD
        jr z,.take
        inc b
        cp &C9
        jr z,.take
        and &F7
        cp &F3                  ; DI and EI
        jp z,.skip
        cp &D3                  ; OUT (n),A and IN A,(n)
        jp z,.port
        and &E7
        cp &20                  ; JR on a condition
        ld b,1
        jp z,.cond
        ld a,c
        and &C7
        inc b
        cp &C2
        jp z,.cond
        inc b
        cp &C4
        jp z,.cond
        inc b
        cp &C0
        jp z,.cond
        cp &C7
        jr nz,.run
        ld a,c                  ; RST
        and &38
        ld l,a
        ld h,0
        ld (opw),hl
        dec b
.take:  ld a,b
        ld hl,(nextpc)
        dec a
        jr z,.rel
        dec a
        jr z,.abs
        dec a
        jr z,.call
        ld hl,(USP)             ; RET
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        ld (USP),hl
        ex de,hl
        jr .to
.call:  ex de,hl
        ld hl,(USP)
        dec hl
        ld (hl),d
        dec hl
        ld (hl),e
        ld (USP),hl
.abs:   ld hl,(opw)
        jr .to
.rel:   ld a,(opw)
        ld e,a
        rla
        sbc a,a
        ld d,a
        add hl,de
.to:    ld (UPC),hl
        ret
.ix:    ld a,(SBUF+1)
        cp &E9
        jr z,.to
        ld hl,t_ixops           ; does the prefix do anything there?
        ld b,5
.known: cp (hl)
        jr z,.run
        inc hl
        djnz .known
        cp &C0
        jr nc,.idle
        cp &40
        jr nc,.run
        and 7
        jr nz,.run
.idle:  ld hl,(UPC)             ; no: a step of its own (behind it may be a jump)
        inc hl
        jp .to
.run:   call native
.skip:  ld hl,(nextpc)
        jr .to
.port:  ld a,(SBUF+1)
        cp &30
        jr nc,.run
        ld a,&60
        ld (SBUF+1),a
        jr .run
.djnz:  ld hl,&0310             ; DJNZ over the first jump
        ld (SBUF),hl
        ld hl,SBUF+2
        ld de,stepped
        call putjp
        jr .second
.cond:  ld a,c                  ; JP on that condition
        and &38
        bit 6,c
        jr nz,.all
        and &18                 ; (JR has only four)
.all:   or &C2
        ld hl,SBUF
        ld (hl),a
        inc hl
        ld (hl),taken&255
        inc hl
        ld (hl),taken/256
        inc hl
        ld de,stepped
        call putjp
        jr .ask
.second: ld de,taken
        call putjp
.ask:   push bc
        call native
        pop bc
        ld hl,(tkn)
        ld a,h
        or l
        jp nz,.take
        jr .skip
.ed:    ld a,(SBUF+1)
        ld c,a
        and &C7
        ld b,4
        cp &45                  ; RETN, RETI
        jp z,.take
        cp &46                  ; IM: not here
        jr z,.skip
        and &FE
        cp &40                  ; IN r,(C) and OUT (C),r
        jr z,.viac
        ld a,c
        cp &A0
        jr c,.run
        and 6                   ; INI, OUTI and so on
        cp 2
        jr nz,.run
.viac:  ld a,(UBC)
        cp &30
        jp nc,.run
        push bc
        push af
        ld a,&60
        ld (UBC),a
        call native
        pop af
        pop bc
        ld b,a
        ld a,c
        cp &48                  ; IN C,(C) has a new C
        jp z,.skip
        ld a,b
        ld (UBC),a
        jp .skip
t_ixops: db &CB,&E1,&E3,&E5,&F9
putjp:  ld (hl),&C3
        inc hl
        ld (hl),e
        inc hl
        ld (hl),d
        inc hl
        ret

; Load everything, run SBUF, and keep everything.
native: ld (msp),sp
        di
        ld sp,UALT
        pop af
        pop bc
        pop de
        pop hl
        ex af,af'
        exx
        ld sp,U
        pop ix
        pop iy
        pop bc
        pop de
        pop hl
        pop af
        ld sp,(USP)
        jp SBUF
bphit:  di                      ; the breakpoint is a CALL to here
taken:  ld (tkn),sp
        jr stepped
mdone:  di                      ; the last RET of the program comes here
stepped: ld (USP),sp
        ld sp,U+12
        push af
        push hl
        push de
        push bc
        push iy
        push ix
        ex af,af'
        exx
        ld sp,UALT+8
        push hl
        push de
        push bc
        push af
        ld sp,(msp)
        ei
        ret

; At full speed, from UPC to the breakpoint or the end. (Called by RUNIT.)
gofast: ld hl,0
        ld (tkn),hl
        ld hl,SBUF
        ld (hl),&FB             ; EI, JP
        inc hl
        ld de,(UPC)
        call putjp
        call native
        ld de,mdone
        ld hl,(tkn)
        ld a,h
        or l
        jr z,.set
        ld hl,(USP)
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        ld (USP),hl
        dec de
        dec de
        dec de
.set:   ld (UPC),de
; take the breakpoint out again
unpatch: ld hl,patched
        ld a,(hl)
        or a
        ret z
        ld (hl),0
        ld hl,bpsave
        ld de,(bp)
        ld bc,3
        ldir
        ret

; ---------------------------------------------------------------------------
;  The page
; ---------------------------------------------------------------------------
k_mon:  call build
        ret c
        ld hl,U                 ; a clean start
        ld de,U+1
        ld bc,bp+1-U
        ld (hl),0
        ldir
        call freshsp
        ld hl,(entry)
        ld (UPC),hl
        ld (distop),hl
        ld hl,(codelo)
        ld (maddr),hl
        call remember
        ld de,m_mon
; also after a run at full speed; DE = what to say
monpage: push de
        ld hl,m_mhints
        ld (hintp),hl
        ld a,1
        ld (said),a
        call header
        ld hl,x_mon
        call showpage
        pop de
        ld a,d
        or a
        call nz,say
mloop:  call mdraw
        ld bc,&1627
        ld (cell),bc
        call getkey
        push af
        call unsay
        pop af
        ld hl,mloop
        push hl
        call upper
        ld hl,t_mkeys
        ld c,a
.k:     ld a,(hl)
        or a
        ret z
        inc hl
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        cp c
        jr nz,.k
        push de
        ret
t_mkeys: db ' '
        dw m_step
        db 13
        dw m_step
        db 'N'
        dw m_over
        db 'T'
        dw m_trace
        db 'G'
        dw m_go
        db 'B'
        dw m_break
        db 'M'
        dw m_memory
        db 'E'
        dw m_edit
        db 'R'
        dw m_reg
        db &1E
        dw m_up
        db &1F
        dw m_down
        db 27
        dw m_leave
        db 0

freshsp: ld hl,USTACK-2
        ld (USP),hl
        ld (hl),mdone&255
        inc hl
        ld (hl),mdone/256
        ret

m_leave: pop hl
        ld hl,m_hints
        ld (hintp),hl
        ld a,1
        ld (said),a
        call unsay
        jp drawall

; the registers as they were, to see what changes
remember: ld hl,U
        ld de,UOLD
        ld bc,24
        ldir
        ret
; Z: the program has come to its end
ended:  ld hl,(UPC)
        ld de,mdone
same16: or a
        sbc hl,de
        ret
; Z: at the breakpoint
atbreak: ld de,(bp)
        ld a,d
        or e
        jr z,.none
        ld hl,(UPC)
        jr same16
.none:  inc a
        ret
; Z: no reason to stop: not at the end, no breakpoint, no key
goon:   call ended
        jr z,.done
        call atbreak
        ld de,m_atbreak
        jr z,.say
        ld a,(ESCFLAG)
        ld hl,KBHEAD
        or a
        jr nz,.key
        ld a,(KBTAIL)
        cp (hl)
        ret z
.key:   ld a,(hl)
        ld (KBTAIL),a
        xor a
        ld (ESCFLAG),a
        ld de,m_stopped
.say:   call say
        or 1
        ret
.done:  ld de,m_ended
        jr .say

m_step: call ended
        jr z,goon.done
        call remember
        call step
        call ended
        ret nz
        jr goon.done

; Until the one behind this one: a whole CALL, or a whole loop.
m_over: ld hl,(UPC)
        ld a,(hl)
        cp &10
        jr z,.yes
        cp &CD
        jr z,.yes
        and &C7
        cp &C4
        jr z,.yes
        cp &C7
        jr nz,m_step
.yes:   call ended
        jr z,goon.done
        call remember
        ld hl,(UPC)
        call ilen
        ld e,a
        ld d,0
        add hl,de
        ld (target),hl
        ld hl,(USP)
        ld (tsp),hl
        ld de,m_busystep
        call say
.l:     call step
        ld hl,(UPC)
        ld de,(target)
        call same16
        jr nz,.on
        ld hl,(USP)
        ld de,(tsp)
        call same16
        jp z,unsay
.on:    call goon
        jr z,.l
        ret

m_trace: call ended
        jr z,goon.done
.l:     call remember
        call step
        call mdraw
        call goon
        ret nz
        ld b,4
.w:     halt
        djnz .w
        jr .l

m_go:   call ended
        jp z,goon.done
        call unsaved            ; it may take the text with it
        ret nz
        call remember
        ld de,(bp)
        ld a,d
        or e
        jr z,.go
.off:   ld hl,(UPC)             ; not from under the breakpoint itself
        ld de,(bp)
        call same16
        ld a,h
        or a
        jr nz,.patch
        ld a,l
        cp 3
        jr nc,.patch
        call step
        call ended
        jp z,goon.done
        jr .off
.patch: ld hl,(bp)
        ld de,bpsave
        ld bc,3
        ldir
        ld hl,(bp)
        ld (hl),&CD
        inc hl
        ld (hl),bphit&255
        inc hl
        ld (hl),bphit/256
        ld a,1
        ld (patched),a
.go:    ld a,1
        ld (mgo),a
        ld a,4
        jp leave

m_up:   ld de,-8
        jr m_down.add
m_down: ld de,8
.add:   ld a,(SHIFTS)
        rrca
        ld hl,(maddr)
        jr nc,.one
        add hl,de
        add hl,de
        add hl,de
        add hl,de
.one:   add hl,de
        ld (maddr),hl
        ret

; Ask for something: DE = the question. Carry: ESC; Z: nothing was typed
question: ld hl,PBUF
        ld (hl),0
        ld c,26
        call ask
        ret c
        ld hl,PBUF
        ld a,(hl)
        or a
        ret
; The value of the text at HL in DE. Carry: a mistake, and it has been said
worth:  call sums
        call expr
        call atend
        pop bc                  ; WRONG
        or a
        ret
sums:   pop bc                  ; a mistake goes to the caller of the caller
        ld de,wrong
        push de
        ld (asmsp),sp           ; (it stays there: see WORTH)
        ld a,2
        ld (pass),a
        xor a
        ld (depth),a
        ld (undef),a
        ld de,(UPC)
        ld (lpc),de
        push bc
        ret
wrong:  ld de,(msgp)
        call say
        scf
        ret

m_break: ld de,m_askbreak
        call question
        ret c
        ld de,0
        call nz,worth
        ret c
        ld (bp),de
        ret
m_memory: ld de,m_askmem
        call question
        ret c
        ret z
        call worth
        ret c
        ld (maddr),de
        ret
m_edit: ld de,m_askbytes
        call question
        ret c
        ret z
        call sums
        ld de,(maddr)
        ld (pc),de
        call h_db
        pop bc                  ; WRONG
        ret
m_reg:  ld de,m_askreg
        call question
        ret c
        ret z
        ld de,x_names
        ld b,8
.l:     ld a,(hl)
        call upper
        ld c,a
        ld a,(de)
        inc de
        cp c
        jr nz,.no
        inc hl
        ld a,(hl)
        call upper
        dec hl
        ld c,a
        ld a,(de)
        cp c
        jr z,.yes
.no:    inc de
        inc de
        djnz .l
.bad:   ld de,m_noreg
        jp say
.yes:   inc de
        ld a,(de)
        push af
        inc hl
        inc hl
        call skip
        cp '='
        jr nz,.what
        inc hl
        call worth
        pop bc
        ret c
        push de                 ; after the end: the last RET must work again
        call ended
        call z,freshsp
        pop de
        ld l,b
        ld h,U/256
        ld (hl),e
        inc hl
        ld (hl),d
        ret
.what:  pop af
        jr .bad

; --- everything that changes ---
mdraw:  ld hl,t_regs            ; the registers, yellow when they are new
.r:     ld b,(hl)
        inc hl
        ld a,b
        or a
        jr z,.flags
        ld c,(hl)
        inc hl
        ld a,(hl)
        inc hl
        push hl
        push af
        call vat
        pop af
        ld l,a
        ld h,U/256
        ld e,(hl)
        inc hl
        ld d,(hl)
        push de
        ld de,23
        add hl,de
        pop de
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        call same16
        ld a,C_TEXT
        jr z,.ink
        ld a,C_LABEL
.ink:   ld (ink),a
        ex de,hl
        call hex4n
        pop hl
        jr .r
.flags: ld a,C_TEXT
        ld (ink),a
        ld bc,&0407
        call vat
        ld a,(UAF)
        ld c,a
        ld hl,t_flags
        ld b,8
.f:     ld a,(hl)
        inc hl
        rl c
        jr c,.on
        ld a,'-'
.on:    call putc
        djnz .f
        ld bc,&0416
        call vat
        ld hl,(USP)
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        call hex4n
        ld bc,&0421
        call vat
        ld de,(bp)
        ld a,d
        or e
        ex de,hl
        ld de,t_nobreak
        push af
        call z,print
        pop af
        call nz,hex4n
; ten instructions; the page only moves when it has to
        ld hl,(distop)
        ld b,8
.find:  ld de,(UPC)
        push hl
        call same16
        pop hl
        jr z,.found
        push bc
        call ilen
        pop bc
        ld e,a
        ld d,0
        add hl,de
        djnz .find
        ld hl,(UPC)
        ld (distop),hl
.found: ld hl,(distop)
        ld b,6
.d:     push bc
        call disline
        pop bc
        inc b
        ld a,b
        cp 16
        jr nz,.d
; and forty bytes
        ld hl,(maddr)
        inc b
.m:     push bc
        ld c,1
        call vatkeep
        ld a,C_NOTE
        ld (ink),a
        call hex4n
        ld a,C_TEXT
        ld (ink),a
        push hl
        ld b,8
.b:     ld a,' '
        call putc
        ld a,(hl)
        inc hl
        call hex2
        djnz .b
        ld a,' '
        call putc
        pop hl
        ld a,C_STR
        ld (ink),a
        ld b,8
.c:     ld a,(hl)
        inc hl
        cp ' '
        jr c,.dot
        cp 127
        jr c,.char
.dot:   ld a,'.'
.char:  call putc
        djnz .c
        pop bc
        inc b
        ld a,b
        cp 22
        jr nz,.m
        ret

; Row B: the instruction at HL. HL = the next one
disline: ld c,0
        call vatkeep
        push hl
        call dis                ; (the text is in TBUF)
        ex (sp),hl
        ld de,(UPC)
        push hl
        call same16
        pop hl
        ld a,C_NOTE
        ld bc,' '*256+0         ; C = 1: this is the one
        jr nz,.not
        ld a,C_BAR
        ld bc,'>'*256+1
.not:   ld (ink),a
        ld de,(bp)
        push hl
        call same16
        pop hl
        ld a,b
        jr nz,.mark
        ld a,'*'
.mark:  call putc
        call hex4n
        ld a,' '
        call putc
        ld d,h
        ld e,l
        call byvalue
        ld b,9
        jr nz,.bytes
        push bc
        ld b,a                  ; a local name from its dot
        ld c,a
        ld d,h
        ld e,l
.dot:   ld a,(hl)
        cp '.'
        jr z,.part
        inc hl
        djnz .dot
        ex de,hl
        ld b,c
.part:  ld e,b                  ; so long: old text may lie behind it
        pop bc
        ld a,C_LABEL
        call .tint
.n:     ld a,(hl)
        inc hl
        call putc
        dec e
        jr z,.end
        djnz .n
        jr .text
.end:   dec b
        jr z,.text
.pad:   ld a,' '
        call putc
        djnz .pad
        jr .text
.bytes: ex de,hl
        pop de
        push de
        ld b,4
.x:     push hl
        call same16
        pop hl
        jr nc,.blank
        ld a,(hl)
        inc hl
        call hex2
        jr .y
.blank: call putsp
        call putsp
.y:     djnz .x
        call putsp
.text:  ld a,C_TEXT
        call .tint
        ld de,TBUF
        ld b,25
.t:     ld a,(de)
        or a
        jr z,.fill
        inc de
        call putc
        djnz .t
        pop hl
        ret
.fill:  call putsp
        djnz .fill
        pop hl
        ret
.tint:  dec c                   ; the current line stays as it is
        inc c
        ret nz
        ld (ink),a
        ret
putsp:  ld a,' '
        jp putc

t_flags: db "SZ.H.PNC"
t_nobreak: db "none",0
x_names: db "IX",UIX&255,"IY",UIY&255,"BC",UBC&255,"DE",UDE&255
        db "HL",UHL&255,"AF",UAF&255,"SP",USP&255,"PC",UPC&255
t_regs: db 1,4,UAF&255, 1,13,UBC&255, 1,22,UDE&255, 1,31,UHL&255
        db 2,4,UPC&255, 2,13,USP&255, 2,22,UIX&255, 2,31,UIY&255
        db 3,4,UALT&255, 3,13,(UALT&255)+2, 3,22,(UALT&255)+4, 3,31,(UALT&255)+6
        db 0
x_mon:  db 1,1,C_NOTE,"AF",0, 1,10,C_NOTE,"BC",0, 1,19,C_NOTE,"DE",0, 1,28,C_NOTE,"HL",0
        db 2,1,C_NOTE,"PC",0, 2,10,C_NOTE,"SP",0, 2,19,C_NOTE,"IX",0, 2,28,C_NOTE,"IY",0
        db 3,1,C_NOTE,"AF'",0, 3,10,C_NOTE,"BC'",0, 3,19,C_NOTE,"DE'",0, 3,28,C_NOTE,"HL'",0
        db 4,1,C_NOTE,"flags",0, 4,17,C_NOTE,"(SP)",0, 4,28,C_NOTE,"stop",0
        db 22,1,C_OPER,"SPACE step  N over  T slow  G go",0
        db 255
m_mhints: db " B stop at  M memory  E bytes  R reg",0
m_mon:  db "SPACE does one step. ESC: the text",0
m_ended: db "That was the last RET. ESC: the text",0
m_atbreak: db "Here is where you wanted to stop.",0
m_stopped: db "Stopped.",0
m_busystep: db "Busy ... (any key stops it)",0
m_askbreak: db "Stop at: ",0
m_askmem: db "Look at: ",0
m_askbytes: db "Bytes: ",0
m_askreg: db "Register: ",0
m_noreg: db "Like this: HL=&1234",0
