; ===========================================================================
;  FORGE: the assembler. Two passes over the text, straight into memory.
;
;  A line is unpacked into TBUF, its comment is cut off, and it is taken apart
;  from left to right with HL. Operands end up in two little records:
;    +0 kind   1 register or (HL) (IX+d)   2 pair    3 AF    4 AF'
;              5 (BC) (DE) (SP) (C)        6 value   7 (value)
;              8 I R                       9 condition        10 F
;    +1 number   +2 prefix 0 / &DD / &FD   +3 1 = memory   +4 displacement
;    +5 value (2 bytes)   +7 1 = no displacement was written
;  Whatever goes wrong, FAIL throws away the stack and leaves with a message.
; ===========================================================================

; Carry: an error, the message is at (msgp) and the line number in (aln).
assemble:
        ld (asmsp),sp
        ld hl,HASH
        ld b,128
        xor a
.z:     ld (hl),a
        inc hl
        djnz .z
        ld (got),a
        ld hl,(tend)
        inc hl
        ld (symend),hl
        ld hl,&FFFF
        ld (lo),hl
        inc hl
        ld (hi),hl
        inc a
.pass:  ld (pass),a
        xor a
        ld (SCOPE),a
        ld hl,0
        ld (aln),hl
        ld hl,CODEAT
        ld (pc),hl
        ld hl,TXT
.line:  ld a,(hl)
        or a
        jr z,.end
        ld de,TBUF
        call expand
        push hl
        call asmline
        ld hl,(aln)
        inc hl
        ld (aln),hl
        pop hl
        jr .line
.end:   ld a,(pass)
        inc a
        cp 3
        jr nz,.pass
        ld hl,t_start           ; run from START, if there is one
        ld de,NAMEB
        ld bc,6
        ldir
        call find
        jr nz,.first
        ld e,(hl)
        inc hl
        ld d,(hl)
        ld (entry),de
.first: ld hl,(hi)
        ld de,(lo)
        ld (codelo),de
        or a
        sbc hl,de
        inc hl
        ld (codelen),hl
        or a
        ret
t_start: db "START",0

; The message follows the CALL.
fail:   pop hl
        ld (msgp),hl
        ld sp,(asmsp)
        scf
        ret
what:   call fail
        db "This I do not understand",0
bad:    call fail
        db "These do not go together",0

; ---------------------------------------------------------------------------
;  One line
; ---------------------------------------------------------------------------
asmline:
        ld hl,(pc)
        ld (lpc),hl
        xor a
        ld (undef),a
        ld (depth),a
        ld (labl),a
        call uncomment
        ld hl,TBUF
        ld a,(hl)
        sub ' '
        ld (col0),a
        call skip
        or a
        ret z
        call alpha
        jr nc,what
        call word
        ld a,(hl)
        cp ':'
        jr z,.colon
        push hl
        call mnem
        pop hl
        jr z,.run
        ld a,(col0)             ; without a colon only at the very beginning
        or a
        jr nz,.label
.none:  call fail
        db "There is no such instruction",0
.colon: inc hl
.label: push hl
        call fullname
        ld hl,WORD              ; (not a local one: a new home for those)
        ld a,(hl)
        cp '.'
        jr z,.local
        ld de,SCOPE
        ld bc,16
        ldir
.local: ld hl,NAMEB
        ld de,LABEL
        ld bc,32
        ldir
        ld a,1
        ld (labl),a
        pop hl
        call skip
        or a
        jr z,.here
        cp '='
        jr nz,.word
        inc hl
        jp h_equ
.word:  call alpha
        jp nc,what
        call word
        push hl
        call mnem
        pop hl
        jr nz,.none
.run:   push bc                 ; C = what is special about it, DE = the routine
        push de
        ld a,(labl)
        or a
        jr z,.go
        ld a,e
        cp h_equ&255
        jr nz,.def
        ld a,d
        cp h_equ/256
        jr z,.go
.def:   push hl
        ld de,(lpc)
        call define
        pop hl
.go:    pop de
        push de
        ld a,d                  ; the directives take the line as it is
        cp directives/256
        jr c,.ops
        jr nz,.jump
        ld a,e
        cp directives&255
        jr nc,.jump
.ops:   call operands
.jump:  pop de
        pop bc
        push de
        ld ix,O1
        ld iy,O2
        ld a,(nops)
        ret                     ; to the routine; it ends the line
.here:  ld de,(lpc)
        jp define

; Cut off the comment. (A ; in quotes is not one, and AF' is not a quote.)
uncomment:
        ld hl,TBUF
.l:     ld a,(hl)
        or a
        ret z
        cp ';'
        jr z,.cut
        cp '"'
        jr z,.str
        call tick
        inc hl
        jr .l
.str:   inc hl
        ld a,(hl)
        or a
        ret z
        cp '"'
        jr nz,.str
        inc hl
        jr .l
.cut:   ld (hl),0
        ret
; At a character between ticks: HL to the last tick.
tick:   cp 39
        ret nz
        inc hl
        ld a,(hl)
        or a
        jr z,.no
        inc hl
        ld a,(hl)
        cp 39
        ret z
        dec hl
.no:    dec hl
        ld a,(hl)
        ret

skip:   ld a,(hl)
        cp ' '
        ret nz
        inc hl
        jr skip

; Carry: A can begin a name
alpha:  cp '.'
        jr z,.yes
        cp '_'
        jr z,.yes
        push af
        and &DF
        cp 'A'
        jr c,.no
        cp 'Z'+1
        jr nc,.no
        pop af
.yes:    scf
        ret
.no:    pop af
        or a
        ret
; Carry: A can be in a name
inname: call alpha
        ret c
        cp '0'
        ccf
        ret nc
        cp '9'+1
        ret
; Carry: A was a digit, and is now its value (up to 15)
hexdigit:
        cp '0'
        jr c,.no
        cp '9'+1
        jr c,.dig
        and &DF
        cp 'A'
        jr c,.no
        cp 'G'
        jr nc,.no
        sub 7
.dig:   sub '0'
        scf
        ret
.no:    or a
        ret
upper:  cp 'a'
        ret c
        cp 'z'+1
        ret nc
        sub 32
        ret

; The name at HL to WORD, in capitals, with zeros behind it.
word:   ld de,WORD
        ld b,16
.l:     ld a,(hl)
        call inname
        jr nc,.fill
        call upper
        ld (de),a
        inc de
        inc hl
        djnz .l
        call fail
        db "A name has at most 15 characters",0
.fill:  xor a
        ld (de),a
        inc de
        djnz .fill
        ret

; WORD in the list of instructions: Z, DE = the routine, C = the extra byte
mnem:   ld a,(WORD+5)
        or a
        ret nz
        ld a,(WORD)             ; 32 chains
        ld c,a
        add a,a
        ld hl,WORD+1
        add a,(hl)
        and 31
        add a,a
        ld e,a
        ld d,0
        ld hl,t_mnem
        add hl,de
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        ld de,8
.l:     ld a,(hl)
        cp c
        jr z,.try
        or a
        jr z,.no
.next:  add hl,de
        jr .l
.no:    inc a
        ret
.try:   push hl
        ld de,WORD+1
        ld b,4
.c:     inc hl
        ld a,(de)
        cp (hl)
        jr nz,.not
        inc de
        djnz .c
        inc hl
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        ld c,(hl)
        pop hl
        xor a
        ret
.not:   pop hl
        ld de,8
        jr .next

; WORD in the list of registers and conditions: Z, DE at its kind
reserved:
        ld a,(WORD+3)
        or a
        ret nz
        push hl
        ld hl,t_res
.l:     ld de,WORD
        ld a,(de)
        cp (hl)
        jr nz,.next
        inc hl
        inc de
        ld a,(de)
        cp (hl)
        inc hl
        jr nz,.two
        inc de
        ld a,(de)
        cp (hl)
        jr z,.yes
.two:   dec hl
        dec hl
.next:  ld de,6
        add hl,de
        ld a,(hl)
        or a
        jr nz,.l
        inc a
        pop hl
        ret
.yes:   inc hl
        ex de,hl
        pop hl
        ret

; ---------------------------------------------------------------------------
;  Labels: 64 chains. [next][value][length]name
; ---------------------------------------------------------------------------
; WORD to NAMEB; a name with a dot in front gets the last real label before it
fullname:
        push hl
        ld de,NAMEB
        ld a,(WORD)
        cp '.'
        jr nz,.own
        ld hl,SCOPE
.s:     ld a,(hl)
        or a
        jr z,.own
        ld (de),a
        inc hl
        inc de
        jr .s
.own:   ld hl,WORD
        ld bc,16
        ldir
        pop hl
        ret

; NAMEB: Z and HL at the value, or NZ and (bucket) = the chain it belongs in
find:   ld hl,NAMEB
        xor a
        ld b,a
.h:     ld c,a
        ld a,(hl)
        or a
        jr z,.hashed
        add a,c
        rlca
        inc hl
        inc b
        jr .h
.hashed: ld a,c
        and 63
        add a,a
        ld l,a
        ld h,HASH/256
        ld (bucket),hl
.next:  ld e,(hl)
        inc hl
        ld d,(hl)
        ld a,d
        or e
        jr z,.no
        push de
        ex de,hl
        inc hl
        inc hl
        inc hl
        inc hl
        ld a,(hl)
        cp b
        jr nz,.not
        ld c,b
        ld de,NAMEB
.c:     inc hl
        ld a,(de)
        cp (hl)
        jr nz,.not
        inc de
        dec c
        jr nz,.c
        pop hl
        inc hl
        inc hl
        xor a
        ret
.not:   pop hl
        jr .next
.no:    inc a
        ret

; LABEL is DE. (In the second pass they are all there.)
define: ld a,(pass)
        dec a
        ret nz
        push de
        ld hl,LABEL
        ld de,NAMEB
        ld bc,32
        ldir
        call find
        jr nz,.new
        call fail
        db "That label is there already",0
.new:   ld a,(symend+1)
        inc a
        jr nz,.room
        call fail
        db "Too many labels",0
.room:  ld hl,(bucket)          ; in front of its chain
        ld e,(hl)
        inc hl
        ld d,(hl)
        push de
        ld de,(symend)
        ld (hl),d
        dec hl
        ld (hl),e
        pop hl
        ex de,hl
        ld (hl),e
        inc hl
        ld (hl),d
        inc hl
        pop de
        ld (hl),e
        inc hl
        ld (hl),d
        inc hl
        ld (hl),b
        inc hl
        ex de,hl
        ld hl,NAMEB
        ld c,b
        ld b,0
        ldir
        ld (symend),de
        ret

; ---------------------------------------------------------------------------
;  Sums: the value of what is at HL in DE. BC is lost.
; ---------------------------------------------------------------------------
expr:   ld b,0
; B = the weight of the sign in front of it: only heavier ones may go first
ev:     push bc
        call prim
        pop bc
.o:     call skip
        ld c,a
        push hl
        ld hl,t_ops
.f:     ld a,(hl)
        or a
        jr z,.none
        inc hl
        cp c
        jr z,.got
        inc hl
        inc hl
        inc hl
        jr .f
.none:  pop hl
        ret
.got:   ld c,(hl)
        ld a,b
        cp c
        jr nc,.none
        inc hl
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        ex (sp),hl
        ld a,(hl)
        inc hl
        cp '<'
        jr z,.dbl
        cp '>'
        jr nz,.sgl
.dbl:   cp (hl)
        jp nz,what
        inc hl
.sgl:   push de
        push bc
        ld b,c
        call ev
        pop bc
        ld (tp),hl
        pop hl
        ld (left0),hl
        pop hl
        push bc
        ld bc,.back
        push bc
        push hl
        ld hl,(left0)
        ret                     ; HL = HL sign DE
.back:  pop bc
        ex de,hl
        ld hl,(tp)
        jr .o

prim:   call skip
        cp '('
        jr nz,.sign
        inc hl
        ld a,(depth)
        inc a
        ld (depth),a
        cp 8
        jr c,.deep
        call fail
        db "Too many brackets",0
.deep:  ld b,0
        call ev
        ld a,(depth)
        dec a
        ld (depth),a
        call skip
        cp ')'
        jp z,.over
        jp nobracket
.sign:  cp '+'
        jr nz,.min
        inc hl
        jr prim
.min:   cp '-'
        jr nz,.not
        inc hl
        call prim
        dec de
        jr .cpl
.not:   cp '~'
        jr nz,.dollar
        inc hl
        call prim
.cpl:   ld a,d
        cpl
        ld d,a
        ld a,e
        cpl
        ld e,a
        ret
.dollar: cp '$'
        jr nz,.amp
        inc hl
        ld a,(hl)
        call hexdigit
        jr c,.hex
        ld de,(lpc)
        ret
.amp:   cp '&'
        jr nz,.bin
        inc hl
        ld a,(hl)
        call hexdigit
        jp nc,what
.hex:   ld de,0
.hexl:  ld a,(hl)
        call hexdigit
        ret nc
        ld c,a
        ld a,d
        cp 16
        jr nc,big
        ex de,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        ex de,hl
        ld a,e
        or c
        ld e,a
        inc hl
        jr .hexl
.bin:   cp '%'
        jr nz,.quote
        inc hl
        ld a,(hl)
        sub '0'
        cp 2
        jp nc,what
        ld de,0
.binl:  ld a,(hl)
        sub '0'
        cp 2
        ret nc
        rrca
        rl e
        rl d
        jr c,big
        inc hl
        jr .binl
.quote: cp '"'
        jr z,.q
        cp 39
        jr nz,number
.q:     ld c,a
        inc hl
        ld e,(hl)
        ld d,0
        inc hl
        ld a,(hl)
        cp c
        jp nz,what
.over:  inc hl
        ret
nobracket: call fail
        db "A ) is missing",0
big:    call fail
        db "That number is too big",0
number: call alpha
        jr c,symbol
        sub '0'
        cp 10
        jp nc,what
        push hl                 ; 0FFH, 0xFF or just a number?
.s:     ld a,(hl)
        call hexdigit
        inc hl
        jr c,.s
        dec hl
        ld a,(hl)
        and &DF
        cp 'H'
        pop de
        jr z,.dech
        cp 'X'
        ex de,hl
        jr nz,.dec
        ld a,(hl)
        cp '0'
        jr nz,.dec
        inc hl
        sbc hl,de
        add hl,de
        jr nz,.nox
        inc hl
        ld a,(hl)
        call hexdigit
        jp nc,what
        jp prim.hex
.nox:   dec hl
.dec:   ld de,0
.d:     ld a,(hl)
        sub '0'
        cp 10
        ret nc
        push hl
        ld h,d
        ld l,e
        add hl,hl
        jr c,big
        add hl,hl
        jr c,big
        add hl,de
        jr c,big
        add hl,hl
        jr c,big
        ld e,a
        ld d,0
        add hl,de
        jr c,big
        ex de,hl
        pop hl
        inc hl
        jr .d

.dech:  ex de,hl
        call prim.hex
        inc hl                  ; past the H
        ret

symbol: call word
        call fullname
        push hl
        call find
        jr nz,.no
        ld e,(hl)
        inc hl
        ld d,(hl)
        pop hl
        ret
.no:    ld a,(pass)
        ld (undef),a
        dec a
        ld de,0
        pop hl
        ret z
        call fail
        db "There is no such label",0

x_or:   ld a,h
        or d
        ld h,a
        ld a,l
        or e
        ld l,a
        ret
x_xor:  ld a,h
        xor d
        ld h,a
        ld a,l
        xor e
        ld l,a
        ret
x_and:  ld a,h
        and d
        ld h,a
        ld a,l
        and e
        ld l,a
        ret
x_add:  add hl,de
        ret
x_sub:  or a
        sbc hl,de
        ret
x_shl:  call shifts
.l:     add hl,hl
        djnz .l
        ret
x_shr:  call shifts
.l:     srl h
        rr l
        djnz .l
        ret
shifts: ld a,d
        or a
        jr nz,.all
        ld a,e
        or a
        jr z,.none
        ld b,a
        cp 16
        ret c
.all:   ld hl,0
.none:  pop bc                  ; nothing to shift
        ret
x_mul:  ld b,h
        ld c,l
        ld hl,0
        ld a,16
.l:     add hl,hl
        ex de,hl
        add hl,hl
        ex de,hl
        jr nc,.n
        add hl,bc
.n:     dec a
        jr nz,.l
        ret
x_mod:  call x_div
        ex de,hl
        ret
; HL / DE: HL, and DE is what is left
x_div:  ld a,d
        or e
        jr nz,.ok
        ld a,(pass)
        dec a
        ret z
        call fail
        db "Divided by 0",0
.ok:    ld b,h
        ld c,l
        ld hl,0
        ld a,16
.l:     sla c
        rl b
        adc hl,hl
        jr c,.fits
        sbc hl,de
        jr nc,.one
        add hl,de
        jr .n
.fits:  or a
        sbc hl,de
.one:   inc c
.n:     dec a
        jr nz,.l
        ex de,hl
        ld h,b
        ld l,c
        ret

; ---------------------------------------------------------------------------
;  Operands
; ---------------------------------------------------------------------------
operands:
        xor a
        ld (nops),a
        ld (O1),a
        ld (O2),a
        call skip
        or a
        ret z
        ld ix,O1
        call operand
        ld a,1
        ld (nops),a
        call skip
        or a
        ret z
        cp ','
        jp nz,what
        inc hl
        ld ix,O2
        call operand
        ld a,2
        ld (nops),a
atend:  call skip
        or a
        ret z
        jp what

operand:
        xor a
        ld (ix+2),a
        ld (ix+3),a
        ld (ix+7),a
        call skip
        cp '('
        jp nz,.plain
        call whole
        jp nz,.value            ; (a)+b
        inc hl
        call skip
        push hl
        call alpha
        jr nc,.memory
        call word
        call reserved
        jr nz,.memory
        ld a,(de)
        dec a
        jr z,.c
        dec a
        jr nz,.memory
        inc de
        ld a,(de)
        cp 2
        jr z,.hl
        jr c,.pair
        dec a                   ; SP: 2
.pair:  ld b,a
.ind:   call skip
        cp ')'
        jr nz,.memory
        inc hl
        pop de
        ld (ix+0),5
        ld (ix+1),b
        ret
.c:     inc de                  ; (C)
        ld a,(de)
        dec a
        ld b,3
        jr z,.ind
.memory: pop hl
        call expr
        ld (ix+0),7
        call .store
        call skip
        cp ')'
        jp nz,nobracket
        inc hl
        ret
.hl:    inc de
        ld a,(de)
        ld b,a
        call skip
        inc b
        dec b
        jr z,.nodisp
        cp '+'
        jr z,.disp
        cp '-'
        jr z,.disp
        ld (ix+7),1
.nodisp: cp ')'
        jr nz,.memory
        ld de,0
        jr .index
.disp:  push bc
        call expr
        pop bc
        ld a,e
        rla
        sbc a,a
        cp d
        call nz,.far
        call skip
        cp ')'
        jp nz,nobracket
.index: inc hl
        ld (ix+0),1
        ld (ix+1),6
        ld (ix+2),b
        ld (ix+3),1
        ld (ix+4),e
        pop de
        ret
.far:   ld a,(pass)
        dec a
        ret z
        call fail
        db "Too far from IX or IY",0
.plain: call alpha
        jr nc,.value
        push hl
        call word
        call reserved
        jr nz,.name
        call skip
        ld c,0
        or a
        jr z,.reg
        cp ','
        jr z,.reg
        cp 39
        jr nz,.name
        ld a,(de)
        cp 3
        jr nz,.name
        inc hl
        ld c,1
.reg:   ld a,(de)
        add a,c
        ld (ix+0),a
        inc de
        ld a,(de)
        ld (ix+1),a
        inc de
        ld a,(de)
        ld (ix+2),a
        pop de
        ret
.name:  pop hl
.value: call expr
        ld (ix+0),6
.store: ld (ix+5),e
        ld (ix+6),d
        ret

; HL at a (. Z: its ) is the last thing of this operand. HL stays.
whole:  push hl
        ld b,0
.l:     ld a,(hl)
        or a
        jr z,.no
        call tick
        cp '('
        jr nz,.close
        inc b
.close: cp ')'
        jr nz,.n
        dec b
        jr z,.last
.n:     inc hl
        jr .l
.last:  inc hl
        call skip
        or a
        jr z,.yes
        cp ','
.yes:   pop hl
        ret
.no:    inc a
        pop hl
        ret

; ---------------------------------------------------------------------------
;  Bytes
; ---------------------------------------------------------------------------
emit:   push hl
        push de
        push af
        ld hl,(pc)
        ld a,(pass)
        dec a
        jr z,.count
        ld de,(symend)
        or a
        sbc hl,de
        add hl,de
        jr nc,.room
        call fail
        db "No room there: that is the text",0
.room:  pop af
        push af
        ld (hl),a
        ld de,(lo)
        or a
        sbc hl,de
        add hl,de
        jr nc,.nlo
        ld (lo),hl
.nlo:   ld de,(hi)
        or a
        sbc hl,de
        add hl,de
        jr c,.nhi
        ld (hi),hl
.nhi:   ld a,(got)
        or a
        jr nz,.count
        inc a
        ld (got),a
        ld (entry),hl
.count: inc hl
        ld (pc),hl
        pop af
        pop de
        pop hl
        ret

second: push iy                 ; go on with the second operand
        pop ix
        ret
prefix: ld a,(ix+2)
        or a
        ret z
        jr emit
disp:   ld a,(ix+2)             ; (HL and the like have no prefix)
        or a
        ret z
        ld a,(ix+3)
        or a
        ret z
        ld a,(ix+4)
        jp emit
; the value of the operand at IX as one byte, or as two
byte:   ld e,(ix+5)
        ld d,(ix+6)
bytede: ld a,d
        or a
        jr z,.ok
        inc a
        jr nz,.no
        bit 7,e
        jr nz,.ok
.no:    ld a,(pass)
        dec a
        jr z,.ok
        call fail
        db "That does not fit in a byte",0
.ok:    ld a,e
        jp emit
words:  ld e,(ix+5)
        ld d,(ix+6)
wordde: ld a,e
        call emit
        ld a,d
        jp emit
; prefix, C with the register in it, displacement
withreg: call prefix
        ld a,(ix+1)
        or c
        call emit
        jr disp
; kind of the operand at IX must be A
must:   cp (ix+0)
        ret z
        jp bad
; it must be a value, with or without brackets
mustval: ld a,(ix+0)
        cp 7
        ret z
        ld a,6
        jr must
; C = C with the condition in it
cond:   ld a,(ix+0)
        cp 9
        jr z,.r
        dec a
        or (ix+2)
        jr nz,badj
        ld a,(ix+1)             ; C is a register too
        dec a
        jr nz,badj
        ld a,3
        jr .p
.r:     ld a,(ix+1)
.p:     add a,a
        add a,a
        add a,a
        or c
        ld c,a
        ret
badj:   jp bad
; Z: the operand at IX is A
isa:    ld a,(ix+0)
        dec a
        or (ix+2)
        ret nz
        ld a,(ix+1)
        cp 7
        ret

; ---------------------------------------------------------------------------
;  Instructions. IX and IY at the operands, A = how many, C = the extra byte
; ---------------------------------------------------------------------------
h_ed:   or a
        jr nz,badj
        ld a,&ED
        call emit
h_one2: ld a,c
        jp emit
h_one:  or a
        jr nz,badj
        jr h_one2

h_ld:   cp 2
        jr nz,badj
        ld a,(ix+0)
        dec a
        jp nz,.tonoreg
        ld a,(iy+0)
        cp 6
        jr z,.const
        dec a
        jp nz,.toa
        ld a,(ix+3)             ; register to register
        and (iy+3)
        jr nz,badj
        ld a,(ix+3)
        or a
        jr nz,.tomem
        ld a,(iy+3)
        or a
        jr nz,.frommem
        ld a,(ix+2)             ; LD H,IXL and LD IXH,IYL do not exist
        cp (iy+2)
        jr z,.same
        ld a,(ix+2)
        or a
        ld a,(iy+1)
        jr nz,.mix
        ld a,(ix+1)
.mix:   and 6
        cp 4
        jr z,badj
        ld a,(ix+2)
        and (iy+2)
        jr nz,badj
.same:  ld a,(ix+2)
        or (iy+2)
        call nz,emit
        jr .op
.tomem: ld a,(iy+2)             ; LD (IX+1),IXH neither
        or a
        jr nz,badj
        call prefix
        call .op
        jp disp
.frommem: ld a,(ix+2)
        or a
        jp nz,bad
        ld b,(ix+1)
        call second
        ld a,b
        jr .opb
.op:    ld b,(iy+1)
        ld a,(ix+1)
        add a,a
        add a,a
        add a,a
        or b
        or &40
        jp emit
.opb:   add a,a
        add a,a
        add a,a
        or &40
        ld c,a
        jp withreg
.const: call prefix
        ld a,(ix+1)
        add a,a
        add a,a
        add a,a
        or 6
        call emit
        call disp
        call second
        jp byte
.toa:   call isa
        jr nz,.bad
        call second
        ld a,(ix+0)
        cp 5
        jr z,.ind
        cp 7
        ld c,&3A
        jr z,.abs
        cp 8
        jr nz,.bad
        ld c,&57
.ir:    ld a,&ED
        call emit
        ld a,(ix+1)
        add a,a
        add a,a
        add a,a
        add a,c
        jp emit
.ind:   ld c,&0A
.ind2:  ld a,(ix+1)
        cp 2
        jr nc,.bad
        add a,a
        add a,a
        add a,a
        add a,a
        add a,c
        jp emit
.abs:   ld a,c
        call emit
        jp words
.bad:   jp bad
.tonoreg:
        dec a
        jr z,.topair
        cp 5-2
        jr z,.toind
        cp 7-2
        jr z,.tomem2
        cp 8-2
        jr nz,.bad
        ld c,&47                ; LD I,A
        call .froma
        jr .ir
.toind: ld c,&02
        call .froma
        jr .ind2
.froma: push ix
        call second
        call isa
        pop ix
        ret z
        jr .bad
.tomem2: ld a,(iy+0)
        cp 2
        jr z,.pairmem
        call .froma
        ld c,&32
        jr .abs
.pairmem: ld a,(iy+1)
        cp 2
        jr nz,.edpair
        ld a,(iy+2)
        or a
        call nz,emit
        ld c,&22
        jr .abs
.edpair: ld c,&43
.edp2:  add a,a
        add a,a
        add a,a
        add a,a
        add a,c
        ld c,a
        ld a,&ED
        call emit
        jr .abs
.topair: call prefix
        ld b,(ix+1)
        call second
        ld a,(ix+0)
        cp 6
        jr z,.imm
        cp 7
        jr z,.frmem
        cp 2
        jr nz,.bad
        ld a,b                  ; LD SP,HL
        cp 3
        jr nz,.bad
        ld a,(ix+1)
        cp 2
        jr nz,.bad
        call prefix
        ld a,&F9
        jp emit
.imm:   ld a,b
        add a,a
        add a,a
        add a,a
        add a,a
        inc a
        ld c,a
        jp .abs
.frmem: ld a,b
        cp 2
        ld c,&2A
        jp z,.abs
        ld c,&4B
        jr .edp2

h_alu:  cp 1
        jr z,.src
        cp 2
        jr nz,.bad
        ld a,(ix+0)
        cp 2
        jr z,.pairs
        call isa
        jr nz,.bad
        call second
.src:   ld a,(ix+0)
        dec a
        jp z,withreg
        ld a,6
        call must
        ld a,c
        add a,&46
        call emit
        jp byte
.bad:   jp bad
.pairs: ld a,(ix+1)
        cp 2
        jr nz,.bad
        cp (iy+0)
        jr nz,.bad
        ld a,c
        cp &80
        jr z,.add
        ld a,(ix+2)             ; no ADC IX and SBC IX
        or (iy+2)
        jr nz,.bad
        ld a,c
        ld c,&4A
        cp &88
        jr z,.ed
        ld c,&42
        cp &98
        jr nz,.bad
.ed:    ld a,&ED
        call emit
        jr .p
.add:   ld a,(iy+1)
        cp 2
        jr nz,.fine
        ld a,(ix+2)
        cp (iy+2)
        jr nz,.bad
.fine:  ld c,9
        call prefix
.p:     call second
pairop: ld a,(ix+1)
        add a,a
        add a,a
        add a,a
        add a,a
        add a,c
        jp emit

h_inc:  dec a
        jr nz,.bad
        ld a,(ix+0)
        dec a
        jr nz,.pair
        call prefix
        ld a,(ix+1)
        add a,a
        add a,a
        add a,a
        or c
        call emit
        jp disp
.pair:  dec a
        jr nz,.bad
        call prefix
        ld a,c                  ; 4 becomes 3, 5 becomes 11
        cp 4
        ld c,3
        jr z,pairop
        ld c,11
        jr pairop
.bad:   jp bad

h_push: dec a
        jr nz,.bad
        ld a,(ix+0)
        cp 3
        jr z,.af
        cp 2
        jr nz,.bad
        ld a,(ix+1)
        cp 3
        jr z,.bad
        call prefix
        jr pairop
.af:    ld a,c
        or &30
        jp emit
.bad:   jp bad

h_ex:   cp 2
        jr nz,h_push.bad
        ld a,(ix+0)
        cp 3
        jr z,.af
        cp 5
        jr z,.sp
        cp 2
        jr nz,h_push.bad
        ld a,(ix+1)             ; EX DE,HL
        dec a
        or (iy+2)
        jr nz,.bad
        call .hl
        ld a,&EB
        jp emit
.af:    ld a,(iy+0)
        cp 4
        jr nz,.bad
        ld a,&08
        jp emit
.sp:    ld a,(ix+1)
        cp 2
        jr nz,.bad
        call .hl
        call second
        call prefix
        ld a,&E3
        jp emit
.hl:    ld a,(iy+0)
        cp 2
        jr nz,.bad
        cp (iy+1)
        ret z
.bad:   jp bad

h_bit:  cp 2
        jr nz,h_ex.bad
        ld a,6
        call must
        ld a,(ix+6)
        or a
        jr nz,h_ex.bad
        ld a,(ix+5)
        cp 8
        jr nc,h_ex.bad
        add a,a
        add a,a
        add a,a
        or c
        ld c,a
        call second
        ld a,1
h_rot:  dec a
        jr nz,h_ex.bad
        inc a
        call must
        ld a,(ix+2)             ; IXH does not turn
        or a
        jr z,.ok
        ld a,(ix+3)
        or a
        jr z,h_ex.bad
.ok:    call prefix
        ld a,&CB
        call emit
        call disp
        ld a,(ix+1)
        or c
        jp emit

h_jp:   dec a                   ; and CALL
        jr z,.one
        dec a
        jr nz,.bad
        ld a,c
        ld c,&C2
        cp &C3
        jr z,.cc
        ld c,&C4
.cc:    call cond
        call second
        jr .to
.one:   ld a,c
        cp &C3
        jr nz,.to
        ld a,(ix+0)
        dec a
        jr nz,.to
        ld a,(ix+3)             ; JP (HL)
        or a
        jr z,.bad
        ld a,(ix+2)
        or a
        jr z,.hl
        ld a,(ix+7)
        or a
        jr z,.bad
.hl:    call prefix
        ld a,&E9
        jp emit
.to:    call mustval
        ld a,c
        call emit
        jp words
.bad:   jp bad

h_jr:   dec a                   ; and DJNZ
        jr z,.to
        dec a
        jr nz,.bad
        ld a,c
        cp &18
        jr nz,.bad
        ld a,(ix+0)             ; only NZ, Z, NC and C
        cp 9
        jr nz,.short
        ld a,(ix+1)
        cp 4
        jr nc,.bad
.short: ld c,&20
        call cond
        call second
.to:    call mustval
        ld a,c
        call emit
        ld l,(ix+5)
        ld h,(ix+6)
        ld de,(lpc)
        inc de
        inc de
        or a
        sbc hl,de
        ld a,l
        rla
        sbc a,a
        cp h
        ld a,l
        jp z,emit
        ld a,(pass)
        dec a
        jp z,emit
        call fail
        db "Too far for a relative jump",0
.bad:   jp bad

h_ret:  or a
        ld b,&C9
        jr z,.e
        dec a
        jr nz,h_jr.bad
        call cond
        ld b,c
.e:     ld a,b
        jp emit

h_rst:  dec a
        jr nz,h_jr.bad
        ld a,6
        call must
        ld a,(ix+5)
        and &C7
        or (ix+6)
        jr nz,h_jr.bad
        ld a,(ix+5)
        or &C7
        jp emit

h_im:   dec a
        jr nz,h_jr.bad
        ld a,6
        call must
        ld a,(ix+6)
        or a
        jr nz,h_jr.bad
        ld a,(ix+5)
        ld c,&46
        or a
        jr z,edc
        ld c,&56
        dec a
        jr z,edc
        ld c,&5E
        dec a
        jr nz,h_jr.bad
edc:    ld a,&ED
        call emit
        ld a,c
        jp emit

h_in:   dec a
        jr z,.f                 ; IN (C)
        dec a
        jr nz,.bad
        ld a,(iy+0)
        cp 7
        jr z,.port
        push ix
        call second
        call throughc
        pop ix
        ld a,(ix+0)
        cp 10
        jr z,.f2
        call plainreg
        ld c,&40
.r:     ld a,(ix+1)
        add a,a
        add a,a
        add a,a
        or c
        ld c,a
        jr edc
.f:     call throughc
.f2:    ld c,&70
        jr edc
.port:  call isa
        jr nz,.bad
        ld a,&DB
.p:     call emit
        call second
        jp byte
.bad:   jp bad

h_out:  cp 2
        jr nz,.bad
        ld a,(ix+0)
        cp 7
        jr z,.port
        call throughc
        call second
        ld a,(ix+0)
        cp 6
        jr z,.zero
        call plainreg
        ld c,&41
        jr h_in.r
.zero:  ld a,(ix+5)             ; OUT (C),0
        or (ix+6)
        jr nz,.bad
        ld c,&71
        jr edc
.port:  push ix
        call second
        call isa
        pop ix
        jr nz,.bad
        ld a,&D3
        call emit
        jp byte
.bad:   jp bad
throughc: ld a,5
        call must
        ld a,(ix+1)
        cp 3
        ret z
        jp bad
plainreg: ld a,1
        call must
        ld a,(ix+2)
        or (ix+3)
        ret z
        jp bad

; ---------------------------------------------------------------------------
;  Directives: HL at the rest of the line
; ---------------------------------------------------------------------------
directives:
known:  call expr               ; a value that cannot wait for later
        ld a,(undef)
        or a
        ret z
        call fail
        db "This has to be known by now",0

h_equ:  ld a,(labl)
        or a
        jr nz,.ok
        call fail
        db "EQU needs a name in front of it",0
.ok:    call known
        call atend
        jp define

h_org:  call known
        call atend
        ld (pc),de
        ret

h_db:   call skip
        cp '"'
        jr nz,.val
        ld b,a
        inc hl
.s:     ld a,(hl)
        or a
        jr nz,.in
        call fail
        db "The closing quote is missing",0
.in:    inc hl
        cp b
        jr z,.next
        call emit
        jr .s
.val:   call expr
        call bytede
.next:  call skip
        or a
        ret z
        cp ','
        inc hl
        jr z,h_db
        jp what

h_dw:   call expr
        call wordde
        call skip
        or a
        ret z
        cp ','
        inc hl
        jr z,h_dw
        jp what

h_ds:   call known
        push de
        ld de,0
        call skip
        or a
        jr z,.fill
        cp ','
        jp nz,what
        inc hl
        call expr
        call atend
.fill:  pop bc
fill:   ld a,b                  ; BC times E
        or c
        ret z
        ld a,e
        call emit
        dec bc
        jr fill

h_align: call known
        call atend
        ld a,d
        or e
        jp z,bad
        ld hl,(pc)
        push de
        call x_mod              ; DE of the ALIGN - rest, if there is one
        pop de
        ld a,h
        or l
        ret z
        ex de,hl
        or a
        sbc hl,de
        ld b,h
        ld c,l
        ld e,0
        jr fill
