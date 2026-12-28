; ===========================================================================
;  The compiler of Formby. It reads the text once and writes Z80 code straight
;  away, behind the text. Every variable has a place of its own: nothing in
;  FORTRAN calls itself, so there is no need for a stack of them. The places
;  go down from GTOP. So do the names, which are gone when the program runs.
;
;  A name:   +0 the one before it  +2 what it is  +3 its type  +4 its length
;            (CHARACTER)  +5 where it is, or its value  +7 marks  +8 its
;            dimensions, or its arguments  +10 a line  +12 length and letters
;  Dimensions: how many; of each: 0 known, 1 a variable, 2 a star; from; how many
; ===========================================================================
S_KIND  equ 2
S_TYPE  equ 3
S_CLEN  equ 4
S_VAL   equ 5
S_FLAG  equ 7
S_DIM   equ 8
S_LINE  equ 10
S_LEN   equ 12

N_NEW   equ 0
N_VAR   equ 1
N_CONST equ 2
N_UNIT  equ 3
N_COM   equ 4
N_LABEL equ 5
N_SUB   equ 6
N_FUN   equ 7

FL_TYPED equ 0                  ; bits
FL_DUMMY equ 1
FL_COM  equ 2
FL_PLACED equ 3
FL_RES  equ 4
FL_EXT  equ 5
FL_DEF  equ 6
FL_FMT  equ 7                   ; of a label: it is a FORMAT
FL_FUNC equ 7                   ; of a unit: it is a FUNCTION
FL_JUMP equ 0                   ; of a label: somebody goes there
FL_FUSE equ 1                   ; of a label: somebody writes with it

Y_INT   equ 0
Y_REAL  equ 1
Y_LOG   equ 2
Y_CHAR  equ 3

T_ID    equ 1
T_NUM   equ 2
T_REAL  equ 3
T_STR   equ 4
T_EOL   equ 5
T_POW   equ 6
T_LT    equ 10
T_LE    equ 11
T_EQ    equ 12
T_NE    equ 13
T_GE    equ 14
T_GT    equ 15
T_AND   equ 16
T_OR    equ 17
T_NOT   equ 18
T_EQV   equ 19
T_NEQV  equ 20
T_TRUE  equ 21
T_FALSE equ 22

; Carry: a mistake. (msgp) says what, (aln) and (acol) where
compile: ld hl,0
        ld (stopat),hl
comp1:  ld (asmsp),sp
        ld hl,TXT
        ld (srcp),hl
        ld hl,-1
        ld (cline),hl
        inc hl
        ld (tline),hl
        ld (stline),hl
        ld (chain),hl
        ld (dhead),hl
        ld (nblk),hl
        ld (mainat),hl
        xor a
        ld (tcol),a
        ld (pending),a
        ld (phase),a
        ld (pre),a
        ld (wok),a
        ld hl,GTOP
        ld (symp),hl
        ld (gaddr),hl
        ld hl,t_std
        ld (gchain),hl
        ld hl,(tend)
        inc hl
        ld (cp0),hl
        ld (codelo),hl
        call ecall
        dw rt_start
        ld hl,0
        call eword              ; the stack, the end of the code, the DATA
        call eword
        call eword
        ld a,&C3
        call emit
        call eword              ; and the main program
.next:  call nstmt
        ld a,(tok)
        or a
        jps z,.done
        call stmt
        jps .next
.done:  ld a,(phase)
        or a
        jps z,.whole
        call cerr
        db "The last line should be END",0
.whole: ld hl,(mainat)
        ld a,h
        or l
        jps nz,.main
        call cerr
        db "There is no main program",0
.main:  ex de,hl
        ld hl,(codelo)
        ld bc,10
        add hl,bc
        ld (hl),e
        inc hl
        ld (hl),d
        ld ix,(gchain)          ; is everything there that is called?
.u:     ld a,(ix+S_KIND)
        cp N_UNIT
        jps nz,.uok
        bit FL_DEF,(ix+S_FLAG)
        jps nz,.uok
        ld l,(ix+S_LINE)
        ld h,(ix+S_LINE+1)
        ld (tline),hl
        ld hl,m_nounit
        jp cnamed
.uok:   call prevsym
        jps nz,.u
        ld hl,(gaddr)           ; an even stack, and room for it
        res 0,l
        ex de,hl
        ld hl,(codelo)
        inc hl
        inc hl
        inc hl
        ld (hl),e
        inc hl
        ld (hl),d
        inc hl
        ld bc,(cp0)
        ld (hl),c
        inc hl
        ld (hl),b
        inc hl
        ld bc,(dhead)
        ld (hl),c
        inc hl
        ld (hl),b
        ld hl,(cp0)
        inc h                   ; at least this much
        or a
        sbc hl,de
        jps nc,cfull
        ld hl,(cp0)
        ld de,(codelo)
        ld (entry),de
        or a
        sbc hl,de
        ld (codelen),hl
        or a
        ret
; IX = the name before it. Z: there is none
prevsym: ld e,(ix+0)
        ld d,(ix+1)
        push de
        pop ix
        ld a,d
        or e
        ret

; ---- mistakes ----
cerr:   pop hl
        ld (msgp),hl
cabort: ld hl,(tline)
        ld (aln),hl
        ld a,(tcol)
        ld (acol),a
        ld sp,(asmsp)
        scf
        ret
cfail:  ld a,b                  ; from the maths
        call r_mess
        ld (msgp),hl
        jps cabort
cfull:  call cerr
        db "The memory is full",0
cmatch: call cerr
        db "These types do not go together",0
; message HL, and the name of IX
cnamed: ld de,MBUF
        call copyz
        ld a,(ix+S_LEN)
        ld b,a
        push ix
        pop hl
        ld a,S_LEN+1
        add a,l
        ld l,a
        jps nc,.w
        inc h
.w:     ld a,(hl)
        ld (de),a
        inc hl
        inc de
        djnz .w
        xor a
        ld (de),a
cmbuf:  ld hl,MBUF
        ld (msgp),hl
        jps cabort
; The next one has to be the byte behind the CALL; then go on
want:   ex (sp),hl
        ld a,(hl)
        inc hl
        ex (sp),hl
wanta:  ld c,a
        ld a,(tok)
        cp c
        jp z,token
        ld de,MBUF
        ld hl,m_here
        call copyz
        ld a,c
        cp ' '
        jps nc,.sign
        ld hl,m_name2
        cp T_ID
        jps z,.t
        ld hl,m_num
        cp T_NUM
        jps z,.t
        ld hl,m_eol
.t:     call copyz
        jps cmbuf
.sign:  ld (de),a
        inc de
        xor a
        ld (de),a
        jps cmbuf
wanteol: ld a,(tok)
        cp T_EOL
        ret z
        call cerr
        db "This does not belong here",0
; Z, and on: the next one is the byte behind the CALL
acc:    ex (sp),hl
        ld c,(hl)
        inc hl
        ex (sp),hl
        ld a,(tok)
        cp c
        ret nz
        call token
        xor a
        ret
isid:   ld a,(tok)
        cp T_ID
        ret z
        ld a,T_ID
        jps wanta

; ---- lines ----
; The next line that is no note, in SLINE. Z: there is none. (iscont) = 1: it
; goes on with the statement before it
nextline: ld hl,(srcp)
        ld a,(hl)
        or a
        ret z
        ld de,SLINE
        call expand
        ld (srcp),hl
        ld hl,(cline)
        inc hl
        ld (cline),hl
        ld hl,SLINE
        ld a,(hl)
        call isnote
        jps z,nextline
.b:     ld a,(hl)               ; nothing on it?
        inc hl
        cp ' '
        jps z,.b
        or a
        jps z,nextline
        cp '!'
        jps z,nextline
        ld hl,SLINE
        ld b,5
.c:     ld a,(hl)
        inc hl
        cp ' '
        jps nz,.no
        djnz .c
        ld a,(hl)
        cp ' '
        jps z,.no
        cp '0'
        jps z,.no
        ld a,1
        jps .set
.no:    xor a
.set:   ld (iscont),a
        or 1
        ret
isnote: cp '*'                  ; Z: a line that starts with A is a note
        ret z
        cp '!'
        ret z
        call upper
        cp 'C'
        ret
; The next statement: (lab) = the number in front of it, and its first word
nstmt:  ld a,(pending)
        or a
        jps nz,.have
        call nextline
        jps nz,.have
.end:   xor a
        ld (tok),a
        ret
.have:  cp 2
        jps z,.end
        xor a
        ld (pending),a
        ld hl,(cline)
        ld (stline),hl
        ld (tline),hl
        xor a
        ld (tcol),a
        ld a,(iscont)
        or a
        jps z,.ok
        ld a,5
        ld (tcol),a
        call cerr
        db "A statement starts in column 7",0
.ok:    ld de,SLINE
        ld hl,0
        ld b,5
.l:     ld a,(de)
        or a
        jps z,.set
        inc de
        cp ' '
        jps z,.n
        call digit
        jps c,.d
        call cerr
        db "Columns 1 to 5 are for a number",0
.d:     push bc
        call addig
        pop bc
.n:     djnz .l
        inc de
.set:   ld (lab),hl
        ex de,hl
        ld a,(hl)
        ld (lp),hl
        or a
        jp nz,token
        call cerr
        db "There is no statement here",0
; HL = HL * 10 + digit A
addig:  sub '0'
        ld c,a
        ld a,h
        cp 13
        jps nc,.big
        push de
        ld d,h
        ld e,l
        add hl,hl
        add hl,hl
        add hl,de
        add hl,hl
        ld b,0
        add hl,bc
        pop de
        bit 7,h
        ret z
.big:   call cerr
        db "Number too big",0
; At the end of a line. NZ: the statement goes on, at HL
goeson: ld a,(pending)
        or a
        jps nz,.no
        call nextline
        ld a,2
        jps z,.p
        ld a,(iscont)
        or a
        ld hl,SLINE+6
        ret nz
        inc a
.p:     ld (pending),a
.no:    xor a
        ret
; A = the next letter of the statement, whatever it is; 0 at the end
rawch:  push hl
        ld hl,(lp)
.g:     ld a,(hl)
        or a
        jps nz,.y
        call goeson
        jps nz,.g
        ld hl,(lp)
        pop hl
        ret
.y:     inc hl
        ld (lp),hl
        pop hl
        or a
        ret
; A = the next sign after the word we are at, but not a space. HL = there
peek:   ld hl,(lp)
.s:     ld a,(hl)
        cp ' '
        ret nz
        inc hl
        jps .s

; ---- the next word, number or sign ----
token:  ld hl,(lp)
.sp:    ld a,(hl)
        or a
        jps z,.line
        cp '!'
        jps z,.line
        cp ' '
        jps nz,.go
        inc hl
        jps .sp
.line:  call goeson
        jps nz,.sp
        ld hl,m_zero
        ld (lp),hl
        ld a,T_EOL
        ld (tok),a
        ret
.go:    ex de,hl
        ld hl,(cline)
        ld (tline),hl
        ld hl,65536-SLINE
        add hl,de
        ld a,l
        ld (tcol),a
        ex de,hl
        ld a,(hl)
        call letter
        jps c,.word
        call digit
        jp c,.num
        cp 39
        jp z,.str
        cp '.'
        jps z,.dot
        inc hl
        cp '*'
        jps nz,.set
        ld a,(hl)
        cp '*'
        ld a,'*'
        jps nz,.set
        inc hl
        ld a,T_POW
.set:   ld (lp),hl
        ld (tok),a
        ret
.word:  ld de,WORD
        call collect
        ld a,b
        ld (wlen),a
        ld a,T_ID
        jps .set
.dot:   inc hl
        ld a,(hl)
        call digit
        jps nc,.op
        dec hl
        jp .real
.op:    push hl
        ld de,WORD
        call collect
        pop hl
        ld a,b
        or a
        jps z,.odd
        ld de,t_dot
.o:     ld a,(de)
        or a
        jps z,.odd
        inc de
        ld c,a
        ld a,(de)
        inc de
        cp b
        jps nz,.on
        push hl
        ld hl,WORD
        call same
        pop hl
        jps z,.oy
.on:    dec de
        ld a,(de)
        inc de
        add a,e
        ld e,a
        jps nc,.o
        inc d
        jps .o
.oy:    ld e,b
        ld d,0
        add hl,de
        ld a,(hl)
        cp '.'
        inc hl
        ld a,c
        jps z,.set
.odd:   call cerr
        db "That is no FORTRAN",0
.num:   push hl                 ; is there a point or an E in it?
.d:     inc hl
        ld a,(hl)
        call digit
        jps c,.d
        cp '.'
        jps nz,.e
        inc hl
        ld a,(hl)
        call letter
        jps nc,.isreal          ; 1. or 1.5
        push hl                 ; 1.EQ.2, or 1.E5?
        call .exp
        pop hl
        jps c,.isreal
.whole: pop de
        ld hl,0
.w:     ld a,(de)
        call digit
        jps nc,.int
        inc de
        call addig
        jps .w
.int:   ld (numv),hl
        ex de,hl
        ld a,T_NUM
        jps .set
.e:     call .exp
        jps nc,.whole
.isreal: pop hl
.real:  push ix
        push hl
        pop ix
        call read_number
        ld a,(VTYPE)
        or a
        call z,fa_from_int
        ld hl,numr
        call fa_store
        push ix
        pop hl
        pop ix
        ld a,T_REAL
        jps .set
.exp:   and &DF                 ; carry: E and a number at HL
        cp 'E'
        jps nz,.noe
        inc hl
        ld a,(hl)
        cp '+'
        jps z,.sg
        cp '-'
        jps nz,.sg1
.sg:    inc hl
.sg1:   ld a,(hl)
        jp digit
.noe:   or a
        ret
.str:   ld de,STRB+1
        ld b,0
.s:     inc hl
        ld a,(hl)
        or a
        jps z,.open
        cp 39
        jps nz,.sc
        inc hl
        ld a,(hl)
        cp 39
        jps nz,.close
.sc:    ld (de),a
        inc de
        inc b
        jps .s
.open:  call cerr
        db "This text has no end",0
.close: ld a,b
        ld (STRB),a
        ld a,T_STR
        jp .set

; ---- names ----
; IX = the name in WORD, of this unit. Z: not there
find:   ld ix,(chain)
        jps find1
findg:  ld ix,(gchain)          ; of all of them
find1:  ld a,(wlen)
        ld b,a
.l:     ld a,ixh
        or ixl
        ret z
        ld a,(ix+S_LEN)
        cp b
        jps nz,.no
        push ix
        pop hl
        ld de,S_LEN+1
        add hl,de
        ld de,WORD
        call same
        jps nz,.no
        or 1
        ret
.no:    call prevsym
        jps .l
; IX = a new name, from WORD, in this unit or (newg) for all
newg:   ld hl,gchain
        jps new1
new:    ld hl,chain
new1:   push hl
        ld a,(wlen)
        ld c,a
        ld b,0
        push bc
        ld hl,S_LEN+1
        add hl,bc
        ld b,h
        ld c,l
        call alloc
        push hl
        pop ix
        pop bc
        push hl
        ld de,S_LEN
        add hl,de
        ld (hl),c
        inc hl
        ex de,hl
        ld hl,WORD
        ldir
        pop de
        push de
        inc de
        inc de
        ld b,S_LEN-2
        xor a
.z:     ld (de),a
        inc de
        djnz .z
        pop de
        pop hl                  ; the chain
        ld a,(hl)
        ld (ix+0),a
        ld (hl),e
        inc hl
        ld a,(hl)
        ld (ix+1),a
        ld (hl),d
        ld hl,(tline)
        ld (ix+S_LINE),l
        ld (ix+S_LINE+1),h
; the type that its first letter gives it
implied: ld a,(ix+S_LEN+1)
        call imptype
        ld (ix+S_TYPE),a
        ret
imptype: sub 'A'
        cp 26
        ld e,Y_REAL
        jps nc,.r
        ld e,a
        ld d,0
        ld hl,ITAB
        add hl,de
        ld e,(hl)
.r:     ld a,e
        ret
; the name of this unit that we are at, new if need be; and go behind it
local:  call isid
        call find
        call z,new
        jp token
; IX = line number HL
label:  ld de,(WORD)            ; (an assignment still needs its first word)
        push de
        ld de,(WORD+2)
        push de
        ld a,(wlen)
        push af
        call .f
        pop af
        ld (wlen),a
        pop hl
        ld (WORD+2),hl
        pop hl
        ld (WORD),hl
        ret
.f:     ld a,'#'
        ld (WORD),a
        ld (WORD+1),hl
        ld a,3
        ld (wlen),a
        call find
        ret nz
        call new
        ld (ix+S_KIND),N_LABEL
        ret
; the line number that we are at, and go behind it
getlab: ld a,(tok)
        cp T_NUM
        ld a,T_NUM
        jp nz,wanta
        ld hl,(numv)
        call label
        jp token
ind:    ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        ret
; HL = HL * DE, or the memory is full
cmul:   ld b,h
        ld c,l
        ld hl,0
        ld a,16
.l:     add hl,hl
        jp c,cfull
        ex de,hl
        add hl,hl
        ex de,hl
        jps nc,.n
        add hl,bc
        jp c,cfull
.n:     dec a
        jps nz,.l
        ret
esize:  ld c,(ix+S_CLEN)
        ld a,(ix+S_TYPE)
        jps tsize
; HL = how many there are in IX (1 if it is no array). Carry: nobody knows
count:  ld l,(ix+S_DIM)
        ld h,(ix+S_DIM+1)
        ld de,1
        ld a,h
        or l
        ex de,hl
        ret z
        ld a,(de)
        inc de
.l:     push af
        ld a,(de)
        inc de
        inc de
        inc de
        or a
        jps nz,.un
        push de
        ex de,hl
        ld c,(hl)
        inc hl
        ld b,(hl)
        ld h,b
        ld l,c
        call cmul
        pop de
        inc de
        inc de
        pop af
        dec a
        jps nz,.l
        or a
        ret
.un:    pop af
        scf
        ret
; HL = BC bytes for a variable
galloc: ld hl,(gaddr)
        or a
        sbc hl,bc
        jp c,cfull
        ld (gaddr),hl
        push hl
        ld de,(cp0)
        inc d
        or a
        sbc hl,de
        pop hl
        ret nc
        jp cfull
; IX gets its place
place:  set FL_PLACED,(ix+S_FLAG)
        call bytes
        ld b,h
        ld c,l
        call galloc
        ld (ix+S_VAL),l
        ld (ix+S_VAL+1),h
        ret
bytes:  call count              ; HL = all of it
        jps nc,.ok
        ld hl,m_argdim
        jp cnamed
.ok:    push hl
        call esize
        pop de
        jps cmul

; ---- writing code ----
emit:   push hl
        push de
        ld hl,(cp0)
        ld (hl),a
        inc hl
        ld (cp0),hl
        ld a,(symp+1)
        dec a
        cp h
        jp c,cfull
        ld de,(stopat)
        or a
        sbc hl,de
        pop de
        pop hl
        ret nz
        ld hl,(stline)          ; this is where the program stopped
        ld (tline),hl
        ld a,6
        ld (tcol),a
        call cerr
        db 0
        include "shared.inc"
; code: HL = HL * the number HL
emulk:  ld a,h
        or a
        jps nz,.far
        ld a,l
        cp 2
        ret c
        ld c,l
        ld b,8
.top:   dec b
        rlca
        jps nc,.top             ; B = bits that come after the first one
        push af
        ld a,c                  ; more than that one? Then it takes a copy
        dec a
        and c
        jps z,.one
        push bc
        call emits
        db 2,&54,&5D
        pop bc
.one:   pop af
.l:     push af
        ld a,&29
        call emit
        pop af
        rlca
        jps nc,.n
        push af
        ld a,&19
        call emit
        pop af
.n:     djnz .l
        ret
.far:   call e11
        call ecall
        dw rt_mul
        ret

; ---- constants ----
; A = the type of one constant; it is in (cval), (numr) or STRB
constv: ld a,(tok)
        cp '-'
        jps z,.neg
        cp '+'
        jps nz,.any
        call token
.any:   ld a,(tok)
        ld hl,(numv)
        cp T_NUM
        ld b,Y_INT
        jps z,.set
        ld b,Y_REAL
        cp T_REAL
        jps z,.got
        ld b,Y_CHAR
        cp T_STR
        jps z,.got
        ld b,Y_LOG
        ld hl,1
        cp T_TRUE
        jps z,.set
        dec hl
        cp T_FALSE
        jps z,.set
        cp T_ID
        jps nz,.no
        call find
        jps z,.no
        ld a,(ix+S_KIND)
        cp N_CONST
        jps nz,.no
        ld b,(ix+S_TYPE)
        ld l,(ix+S_VAL)
        ld h,(ix+S_VAL+1)
        ld a,b
        cp Y_REAL
        jps z,.r
        cp Y_CHAR
        jps nz,.set
        ld c,(hl)
        inc c
        ld de,STRB
.cp:    ld b,0
        ldir
        ld b,a
        jps .got
.r:     ld de,numr
        ld c,5
        jps .cp
.set:   ld (cval),hl
.got:   push bc
        call token
        pop af
        ret
.no:    call cerr
        db "That has to be a constant",0
.neg:   call token
        call .any
        or a
        jps z,.ni
        cp Y_REAL
        jp nz,cmatch
        ld hl,numr
        call fa_load
        call fa_neg
        ld hl,numr
        call fa_store
        ld a,Y_REAL
        ret
.ni:    ld hl,(cval)
        call neg_hl
        ld (cval),hl
        xor a
        ret
; the same, but whole numbers can be worked out
constx: call .term
.a:     or a
        ret nz
        ld a,(tok)
        cp '+'
        jps z,.op
        cp '-'
        ld a,0
        ret nz
.op:    call .left
        call .term
        call .both
        add hl,de
        jps .st
.st:    ld (cval),hl
        xor a
        jps .a
.left:  pop de                  ; the left one and the sign on the stack
        ld hl,(cval)
        push hl
        ld a,(tok)
        push af
        push de
        jp token
.both:  or a                    ; HL = left, DE = right (minus it for -)
        jp nz,cmatch
        pop bc
        pop af
        pop hl
        push bc
        push hl
        ld hl,(cval)
        cp '-'
        call z,neg_hl
        ex de,hl
        pop hl
        ret
.term:  call .fac
.t:     or a
        ret nz
        ld a,(tok)
        cp '*'
        jps z,.top
        cp '/'
        ld a,0
        ret nz
.top:   call .left
        call .fac
        or a
        jp nz,cmatch
        pop af
        pop hl
        ld de,(cval)
        cp '*'
        jps nz,.div
        call rt_mul
        jps .t2
.div:   call rt_div
.t2:    ld (cval),hl
        xor a
        jps .t
.fac:   call acc
        db '('
        jp nz,constv
        call constx
        push af
        call want
        db ')'
        pop af
        ret
iconst: call constx             ; HL = a whole one
        or a
        jp nz,cmatch
        ld hl,(cval)
        ret
; the constant of type A has to be one of type C
toct:   cp c
        ret z
        or a
        jps nz,.r
        dec c
        jp nz,cmatch
        ld hl,(cval)
        call fa_from_int
        ld hl,numr
        jp fa_store
.r:     dec a
        jp nz,cmatch
        or c
        jp nz,cmatch
        ld hl,numr
        call fa_load
        call fa_to_int
        ld (cval),hl
        ret

; ---- variables ----
; Name IX is a variable, and we are behind it. (vmode) 0: it is at (voff),
; 1: (voff) holds where it is, 2: HL of the program does. (ety) = its type,
; (elen) = its length. With (wok) a whole array will do: then (wflag) = 1
usevar: ld a,(ix+S_KIND)
        cp N_VAR
        jps z,.var
        or a
        jps nz,.no
        bit FL_EXT,(ix+S_FLAG)
        jps nz,.no
        ld a,(none)
        or a
        jps z,.free
        bit FL_TYPED,(ix+S_FLAG)
        ld hl,m_what
        jp z,cnamed
.free:  ld (ix+S_KIND),N_VAR
.var:   ld a,(ix+S_FLAG)
        and 2+4+8               ; it has a place, or it is an argument
        ret nz
        jp place
.no:    ld hl,m_novar
        jp cnamed
desig:  call usevar
        ld hl,wok
        ld c,(hl)
        xor a
        ld (hl),a
        ld (wflag),a
        ld l,(ix+S_VAL)
        ld h,(ix+S_VAL+1)
        ld (voff),hl
        ld b,0
        bit FL_DUMMY,(ix+S_FLAG)
        jps z,.st
        inc b
.st:    ld a,(ix+S_DIM)
        or (ix+S_DIM+1)
        jps z,.ready
        ld a,(tok)
        cp '('
        jps z,.index
        ld a,1
        ld (wflag),a
        dec c
        jps z,.ready
        ld hl,m_needsub
        jp cnamed
.ready: ld a,b
        ld (vmode),a
settype: ld a,(ix+S_TYPE)
        ld (ety),a
        ld a,(ix+S_CLEN)
        ld (elen),a
        ret
desig.index:
        push ix
        call token
        ld c,1
.k:     push bc
        dec c
        ld a,&E5
        call nz,emit
        call iexpr
        pop bc
        pop ix
        push ix
        ld l,(ix+S_DIM)
        ld h,(ix+S_DIM+1)
        ld a,(hl)
        cp c
        jps c,.many
        push bc
        push hl
        call dimk
        call eidx
        pop hl
        pop bc
        ld a,c
        dec a
        jps z,.first
        push bc
        call eprev
        call emits
        db 2,&D1,&19
        pop bc
.first: push bc
        call acc
        db ','
        pop bc
        jps nz,.last
        inc c
        jps .k
.last:  ld l,(ix+S_DIM)
        ld h,(ix+S_DIM+1)
        ld a,(hl)
        cp c
        jps nz,.many
        call want
        db ')'
        pop ix
        call esize
        call emulk
        ld l,(ix+S_VAL)
        ld h,(ix+S_VAL+1)
        bit FL_DUMMY,(ix+S_FLAG)
        jps nz,.arg
        call e11
        jps .add
.arg:   call eldde
.add:   ld a,&19
        call emit
        ld b,2
        jp desig.ready
.many:  ld hl,m_many
        jp cnamed
eldde:  call emits              ; LD DE,(HL)
        db 2,&ED,&5B
        jp eword
; HL = dimension C of the ones at HL
dimk:   inc hl
        ld de,5
.l:     dec c
        ret z
        add hl,de
        jps .l
; code: is HL in dimension HL, and how far
eidx:   ld a,(hl)
        inc hl
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        push de
        push af
        call ind
        pop af
        cp 1
        jps c,.known
        jps z,.var
        pop hl
        call e11
        call emits
        db 3,&B7,&ED,&52
        ret
.var:   call evarde
        call emits
        db 2,&42,&4B
        jps .low
.known: call e01
.low:   pop hl
        call e11
        call ecall
        dw rt_idx
        ret
; code: DE = whole variable HL. Keeps HL of the program
evarde: push ix
        push hl
        pop ix
        call usevar
        ld a,(ix+S_TYPE)
        or a
        jp nz,cmatch
        ld l,(ix+S_VAL)
        ld h,(ix+S_VAL+1)
        bit FL_DUMMY,(ix+S_FLAG)
        pop ix
        jps z,eldde
        call emits
        db 2,&E5,&2A
        call eword
        call emits
        db 4,&5E,&23,&56,&E1
        ret
; code: HL times all the dimensions at HL before dimension C
eprev:  inc hl
        ld de,1
        ld (kprod),de
.l:     dec c
        jps z,.end
        push bc
        ld a,(hl)
        inc hl
        inc hl
        inc hl
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        push hl
        or a
        jps nz,.var
        ld hl,(kprod)
        call cmul
        ld (kprod),hl
        jps .n
.var:   ex de,hl
        call evarde
        call ecall
        dw rt_mul
.n:     pop hl
        pop bc
        jps .l
.end:   ld hl,(kprod)
        jp emulk
; code: HL = where the variable is
toaddr: ld a,(vmode)
        cp 2
        ret z
        ld hl,(voff)
        or a
        ld a,2
        ld (vmode),a
        jp z,e21
        ld a,&2A
        call emit
        jp eword
; fetch it: to HL or FA (a text: where it is)
load:   ld a,(ety)
        cp Y_CHAR
        jps z,toaddr
        cp Y_REAL
        jps z,.real
        ld a,(vmode)
        or a
        jps nz,.ptr
        ld a,&2A
        call emit
        ld hl,(voff)
        jp eword
.ptr:   call toaddr
        call emits
        db 4,&7E,&23,&66,&6F
        ret
.real:  call toaddr
        call ecall
        dw fa_load
        ret
; put HL or FA in it. In mode 2 where it is waits on the stack
store:  ld a,(ety)
        cp Y_REAL
        ld a,(vmode)
        ld hl,(voff)
        jps z,.real
        or a
        jps z,.g
        dec a
        jps z,.ptr
        ld a,&D1
        call emit
        jps .de
.g:     ld a,&22
        call emit
        jp eword
.ptr:   call eldde
.de:    call emits
        db 4,&EB,&73,&23,&72
        ret
.real:  cp 2
        jps z,.rp
        call toaddr
        jps .rs
.rp:    ld a,&E1
        call emit
.rs:    call ecall
        dw fa_store
        ret

; ---- expressions ----
; the type of what comes in (ety)
iexpr:  call expr               ; it has to be whole
isint:  ld a,(ety)
        or a
        ret z
        jp cmatch
; a whole one, but a real one is rounded
nexpr:  call expr
        ld a,(ety)
        or a
        ret z
        dec a
        jp nz,cmatch
        ld (ety),a
        call ecall
        dw rt_round
        ret
expr:   ld hl,65536-STACK+500   ; too many brackets?
        add hl,sp
        jps c,.ok
        call cerr
        db "That is too deep for me",0
.ok:    call e_or
.l:     ld a,(tok)
        ld hl,rt_eq
        cp T_EQV
        jps z,.op
        ld hl,rt_ne
        cp T_NEQV
        ret nz
.op:    push hl
        call islog
        call lside
        push de
        push hl
        call e_or
        call islog
        pop hl
        pop de
        call join
        pop hl
        ld a,&CD
        call emit
        call eword
        call isbool
        jps .l
e_or:   call e_and
.l:     ld a,(tok)
        cp T_OR
        ret nz
        call islog
        call lside
        push de
        push hl
        call e_and
        call islog
        pop hl
        pop de
        call join
        call emits
        db 3,&7D,&B3,&6F
        call isbool
        jps .l
e_and:  call e_not
.l:     ld a,(tok)
        cp T_AND
        ret nz
        call islog
        call lside
        push de
        push hl
        call e_not
        call islog
        pop hl
        pop de
        call join
        call emits
        db 3,&7D,&A3,&6F
        call isbool
        jps .l
e_not:  call acc
        db T_NOT
        jps nz,e_rel
        call e_not
        call islog
        call emits
        db 4,&7D,&EE,1,&6F
isbool: ld hl,(cp0)             ; and the flags are right too
        ld (flags),hl
        ld a,Y_LOG
        ld (ety),a
        ret
islog:  ld a,(ety)
        cp Y_LOG
        ret z
        jp cmatch
e_rel:  call simple
        ld a,(tok)
        sub T_LT
        cp 6
        ret nc
        ld c,a
        add a,a
        add a,c
        ld e,a
        ld d,0
        ld hl,t_rel
        add hl,de
        push hl
        ld a,(ety)
        cp Y_CHAR
        jps z,.text
        cp Y_LOG
        jp z,cmatch
        call lside
        push de
        push hl
        call simple
        ld a,(ety)
        cp Y_LOG
        jp nc,cmatch
        pop hl
        pop de
        call join
        pop hl
        jps nc,.int
        ld a,&0E
        call emit
        ld a,(hl)
        call emit
        call ecall
        dw rt_rcmp
        jps isbool
.int:   inc hl
        call ind
        ld a,&CD
        call emit
        call eword
        jps isbool
.text:  ld a,&E5
        call emit
        ld a,(elen)
        push af
        call token
        call simple
        ld a,(ety)
        cp Y_CHAR
        jp nz,cmatch
        pop hl                  ; H = the left length
        ld a,(elen)
        ld l,a
        call e01
        ld a,&D1
        call emit
        call ecall
        dw rt_scmp
        pop hl
        ld a,&E6
        call emit
        ld a,(hl)
        call emit
        call ecall
        dw rt_nz
        jp isbool
; before the right one: put the left one away. DE = its type, HL = where
lside:  call token
lside1: ld a,(ety)
        cp Y_CHAR
        jp z,cmatch
        ld e,a
        push de
        cp Y_REAL
        ld hl,(cp0)
        push hl
        jps z,.r
        ld a,&E5
        call emit
        jps .e
.r:     call ecall
        dw rt_pushr
.e:     pop hl
        pop de
        ret
; After the right one. Carry: they are real now, in FA and FB. Else they are
; in HL and DE, and of the same type
join:   ld a,(ety)
        ld d,a
        cp Y_CHAR
        jp z,cmatch
        cp Y_REAL
        jps z,.rr
        ld a,e
        cp Y_REAL
        jps z,.ri
        cp d
        jp nz,cmatch
        call getde
        or a
        ret
.ri:    ld a,d
        or a
        jp nz,cmatch
        call ecall
        dw fa_from_int
        jps .pop
.rr:    ld a,e
        cp Y_REAL
        jps z,.pop
        or a
        jp nz,cmatch
        call ecall
        dw rt_popi
        jps .r
.pop:   call ecall
        dw rt_popl
.r:     ld a,Y_REAL
        ld (ety),a
        scf
        ret
isnum:  ld a,(ety)
        cp Y_LOG
        ret c
        jp cmatch

simple: ld a,(pre)
        or a
        jps nz,.pos
        ld a,(tok)
        cp '-'
        jps z,.neg
        cp '+'
        jps nz,.pos
        call token
.pos:   call term
        jps .more
.neg:   call token
        ld hl,(cp0)
        push hl
        call term
        call isnum
        pop de
        or a
        jps nz,.nr
        ld a,(de)
        cp &21
        jps nz,.ni
        ld hl,(cp0)
        dec hl
        dec hl
        dec hl
        or a
        sbc hl,de
        jps nz,.ni
        ex de,hl
        inc hl
        push hl
        call ind
        call neg_hl
        ex de,hl
        pop hl
        ld (hl),e
        inc hl
        ld (hl),d
        jps .more
.ni:    call ecall
        dw neg_hl
        jps .more
.nr:    call ecall
        dw fa_neg
.more:  ld a,(tok)
        cp '+'
        jps z,.op
        cp '-'
        ret nz
.op:    push af
        call isnum
        call lside
        push de
        push hl
        call term
        call isnum
        pop hl
        pop de
        call join
        jps c,.real
        pop af
        cp '+'
        jps nz,.sub
        ld a,&19
        call emit
        jps .more
.sub:   call emits
        db 3,&B7,&ED,&52
        jps .more
.real:  pop af
        cp '+'
        jps nz,.rs
        call ecall
        dw fadd
        jps .more
.rs:    call ecall
        dw fsub
        jps .more

term:   call power
.more:  ld a,(tok)
        cp '*'
        jps z,.op
        cp '/'
        ret nz
.op:    push af
        call isnum
        call lside
        push de
        push hl
        call power
        call isnum
        pop hl
        pop de
        call join
        jps c,.real
        pop af
        ld hl,rt_mul
        cp '*'
        jps z,.c
        ld hl,rt_div
.c:     ld a,&CD
        call emit
        call eword
        jps .more
.real:  pop af
        ld hl,fmul
        cp '*'
        jps z,.c
        ld hl,fdiv
        jps .c

power:  call factor
        ld a,(tok)
        cp T_POW
        ret nz
        call isnum
        call peek               ; something ** 2 is so common
        cp '2'
        jps nz,.any
        inc hl
        ld a,(hl)
        call digit
        jps c,.any
        cp '.'
        jps z,.any
        ld (tmp),hl
        call peek1
        cp '*'
        jps nz,.two
        inc hl
        ld a,(hl)
        cp '*'
        jps z,.any
.two:   ld hl,(tmp)
        ld (lp),hl
        ld a,(ety)
        or a
        ld hl,rt_isqr
        jps z,.sq
        ld hl,rt_rsqr
.sq:    ld a,&CD
        call emit
        call eword
        jp token
.any:   call lside
        push de
        push hl
        call power
        call isnum
        pop hl
        pop de
        ld a,(ety)
        or a
        jps nz,.join
        or e
        jps nz,.rpi
        call getde
        call ecall
        dw rt_ipow
        ret
.rpi:   ld (ety),a
        call ecall
        dw rt_rpowi
        ret
.join:  call join
        call ecall
        dw rt_rpow
        ret
peek1:  ld a,(hl)
        cp ' '
        ret nz
        inc hl
        jps peek1

factor: ld hl,pre               ; a variable that has been read already
        ld a,(hl)
        or a
        ld (hl),0
        jp nz,load
        ld a,(tok)
        ld b,Y_INT
        ld hl,(numv)
        cp T_NUM
        jps z,.int
        ld b,Y_LOG
        ld hl,1
        cp T_TRUE
        jps z,.int
        dec hl
        cp T_FALSE
        jps z,.int
        cp T_REAL
        ld hl,numr
        jps z,.real
        cp T_STR
        ld hl,STRB
        jps z,.str
        cp T_ID
        jps z,.id
        call acc
        db '('
        jps z,.par
        call cerr
        db "Here a value should come",0
.int:   ld a,b
        ld (ety),a
        call e21
        jp token
.real:  ld a,Y_REAL
        ld (ety),a
        call ecall
        dw rt_rlit
        ld b,5
        jps .copy
.str:   ld a,Y_CHAR
        ld (ety),a
        ld a,(hl)
        or a
        jps nz,.s1
        inc a                   ; '' is one space
        ld (hl),a
        inc hl
        ld (hl),' '
        dec hl
.s1:    ld (elen),a
        call ecall
        dw rt_lit
        ld b,(hl)
        inc b
.copy:  ld a,(hl)
        inc hl
        call emit
        djnz .copy
        jp token
.par:   call expr
        call want
        db ')'
        ret
.id:    call find
        jps z,.unk
        ld a,(ix+S_KIND)
        cp N_CONST
        jps z,.const
        ld a,(ix+S_DIM)
        or (ix+S_DIM+1)
        jps nz,.var
        call peek
        cp '('
        jps z,.func
.var:   call token
        call desig
        jp load
.const: ld b,(ix+S_TYPE)
        ld l,(ix+S_VAL)
        ld h,(ix+S_VAL+1)
        ld a,b
        cp Y_REAL
        jps z,.real
        cp Y_CHAR
        jps z,.str
        jps .int
.unk:   call peek
        cp '('
        jps z,.fnew
        call new
        jps .var
.func:  bit FL_RES,(ix+S_FLAG)
        jps z,.f1
        call cerr
        db "A function cannot call itself",0
.f1:    bit FL_DUMMY,(ix+S_FLAG)
        jps nz,.arg
        ld a,(ix+S_TYPE)
        ld (ftype),a
        ld a,(ix+S_FLAG)
        and 1
        jps .glob
.fnew:  ld a,(WORD)
        call imptype
        ld (ftype),a
        xor a
.glob:  push af
        call findg
        jps z,.make
        pop af
        ld a,(ix+S_KIND)
        cp N_FUN
        jp z,stdfun
        cp N_UNIT
        jps z,.unit
.nofun: ld hl,m_nofun
        jp cnamed
.make:  call newg
        ld (ix+S_KIND),N_UNIT
        set FL_FUNC,(ix+S_FLAG)
        ld a,(ftype)
        ld (ix+S_TYPE),a
        pop bc
        ld a,(none)
        or a
        jps z,.unit
        ld a,b
        or a
        ld hl,m_what
        jp z,cnamed
.unit:  bit FL_FUNC,(ix+S_FLAG)
        jps z,.nofun
        ld a,(ftype)
        cp (ix+S_TYPE)
        ld hl,m_ftype
        jp nz,cnamed
        call callu
        jp settype
.arg:   bit FL_EXT,(ix+S_FLAG)  ; an argument that is a function
        ld hl,m_sayext
        jp z,cnamed
        call callu
        jp settype

; ---- calling ----
; Code that calls unit IX (or argument IX), and we are at its name
callu:  push ix
        call token
        call args
        pop ix
        push hl
        bit FL_DUMMY,(ix+S_FLAG)
        jps nz,.ptr
        call sigfit
        pop hl
        ld a,&CD
; code: op A with the address of unit IX
eunit:  ld l,(ix+S_VAL)
        ld h,(ix+S_VAL+1)
        bit FL_DEF,(ix+S_FLAG)
        jps nz,.def
        call elink
        ld (ix+S_VAL),l
        ld (ix+S_VAL+1),h
        ret
.def:   call emit
        jp eword
.ptr:
callu.ptr: pop hl
        ld a,&2A
        call emit
        ld l,(ix+S_VAL)
        ld h,(ix+S_VAL+1)
        call eword
        call ecall
        dw r_jphl
        ret
; Do arguments HL fit unit IX?
sigfit: ld e,(ix+S_DIM)
        ld d,(ix+S_DIM+1)
        ld a,d
        or e
        jps nz,.cmp
        ld (ix+S_DIM),l
        ld (ix+S_DIM+1),h
        ret
.cmp:   ld a,(de)
        cp (hl)
        jps z,.n
        ld hl,m_sigcnt
        jp cnamed
.n:     or a
        ret z
        ld b,a
.l:     inc hl
        inc de
        ld a,(de)
        xor (hl)
        and &2F
        jps nz,.bad
        djnz .l
        ret
.bad:   ld hl,m_sigtyp
        jp cnamed
; Code that puts the places of all arguments on the stack. HL = [how many][of
; each its type, +16 a whole array, +32 a function]
args:   ld b,0
        ld a,(tok)
        cp '('
        jps nz,.end
        push bc
        call token
        pop bc
        ld a,(tok)
        cp ')'
        jps z,.close
.a:     push bc
        call argaddr
        pop bc
        push af
        inc b
        push bc
        ld a,&E5
        call emit
        call acc
        db ','
        pop bc
        jps z,.a
.close: push bc
        call want
        db ')'
        pop bc
.end:   ld a,b
        ld c,b
        ld b,0
        inc bc
        call alloc
        ld (hl),a
        or a
        ret z
        ld b,a
        ld e,a
        ld d,0
        ex de,hl
        add hl,de
.p:     pop af
        ld (hl),a
        dec hl
        djnz .p
        ret
; code: HL = where the next argument is. A = what it is
argaddr: ld a,(tok)
        cp T_ID
        jps nz,.val
        call find
        jps z,.unk
        ld a,(ix+S_KIND)
        cp N_CONST
        jps z,.val
        bit FL_EXT,(ix+S_FLAG)
        jps nz,.ext
        ld a,(ix+S_DIM)
        or (ix+S_DIM+1)
        jps nz,.var
        call peek
        cp '('
        jps z,.val
.var:   call token
        ld a,1
        ld (wok),a
        call desig
        ld a,(tok)
        cp ','
        jps z,.adr
        cp ')'
        jps z,.adr
        ld a,(wflag)
        or a
        ld hl,m_needsub
        jp nz,cnamed
        inc a
        ld (pre),a
        jps .val
.adr:   call toaddr
        ld a,(wflag)
        or a
        ld a,(ety)
        ret z
        or 16
        ret
.unk:   call peek
        cp '('
        jps z,.val
        call new
        jps .var
.ext:   call peek
        cp '('
        jps z,.val
        bit FL_DUMMY,(ix+S_FLAG)
        jps z,.name
        ld a,&2A
        call emit
        ld l,(ix+S_VAL)
        ld h,(ix+S_VAL+1)
        call eword
        jps .fn
.name:  push ix
        call findg
        jps nz,.there
        call newg
        ld (ix+S_KIND),N_UNIT
        pop hl
        push hl
        ld de,S_TYPE
        add hl,de
        ld a,(hl)
        ld (ix+S_TYPE),a
        set FL_FUNC,(ix+S_FLAG)
.there: ld a,(ix+S_KIND)
        cp N_UNIT
        ld hl,m_noown
        jp nz,cnamed
        ld a,&21
        call eunit
        pop ix
.fn:    push ix
        call token
        pop ix
        ld a,(ix+S_TYPE)
        or 32
        ret
.val:   call expr
        ld a,(ety)
        cp Y_CHAR
        ret z
        ld c,0
        call tsize
        ld b,h
        ld c,l
        call galloc
        ld (voff),hl
        push hl
        xor a
        ld (vmode),a
        call store
        pop hl
        call e21
        ld a,(ety)
        ret

; ---- the functions that the language has ----
; [type] of what comes out, [length] how it goes, [value] the code for real
; numbers, [dimensions] the code for whole ones
stdfun: push ix
        call token
        call want
        db '('
        pop ix
        ld a,(ix+S_CLEN)
        push ix
        dec a
        jps z,.real
        dec a
        jps z,.conv
        dec a
        jps z,.same
        dec a
        jps z,.pair
        dec a
        jps z,.many
        dec a
        jps z,.whole
        dec a
        jps z,.fin1
        dec a
        jps z,.pairr
        dec a
        jps z,.char
        call expr               ; ICHAR
        ld a,(ety)
        cp Y_CHAR
        jp nz,cmatch
        call emits
        db 3,&6E,&26,0
        jps .fin0
.char:  call iexpr
        call ecall
        dw rt_chr
        ld a,1
        ld (elen),a
        jps .fin0
.real:  call expr               ; one real number
        call isnum
        or a
        jps nz,.fin1
        call ecall
        dw fa_from_int
        jps .fin1
.whole: call nexpr
.fin1:  call want
        db ')'
        pop ix
        ld l,(ix+S_VAL)
        ld h,(ix+S_VAL+1)
.code:  call .do
.type:  ld a,(ix+S_TYPE)
        ld (ety),a
        ret
.fin0:  call want
        db ')'
        pop ix
        jps .type
.do:    ld a,h
        or l
        ret z
        ld a,&CD
        call emit
        jp eword
.conv:  call expr
        call isnum
        push af
        call want
        db ')'
        pop af
        pop ix
        call .which
        jps .code
.same:  call expr
        call isnum
        push af
        call want
        db ')'
        pop af
        pop ix
        call .which
        jps .do
.which: or a                    ; HL = the code for type A
        jps z,.wh
        ld l,(ix+S_VAL)
        ld h,(ix+S_VAL+1)
        ret
.wh:    ld l,(ix+S_DIM)
        ld h,(ix+S_DIM+1)
        ret
.pair:  call expr
        call .two
        call want
        db ')'
        pop ix
        ret
.many:  call expr
.m:     call .two
        ld a,(tok)
        cp ','
        jps z,.m
        call want
        db ')'
        pop ix
        ret
.two:   ld a,(tok)              ; and one more, and the code for the two
        cp ','
        ld a,','
        jp nz,wanta
        call isnum
        call lside
        push de
        push hl
        call expr
        call isnum
        pop hl
        pop de
        call join
        pop de
        pop ix
        push ix
        push de
        ld a,(ety)
        call .which
        jps .do
.pairr: call expr
        call isnum
        or a
        jps nz,.pr
        call ecall
        dw fa_from_int
        ld a,Y_REAL
        ld (ety),a
.pr:    call .two
        jps .fin0

; ---- statements ----
; NZ: the word of B letters at HL is one of the language; HL = behind its name
; in the table, DE = what makes the code, A = what kind of statement it is
keyword: ex de,hl
        ld hl,t_kw
.l:     ld a,(hl)
        or a
        ret z
        inc hl
        push hl
        inc hl
        inc hl
        inc hl
        cp b
        jps nz,.no
        push af
        call same
        jps z,.yes
        pop af
.no:    pop de
        ld de,WORD
        add a,l
        ld l,a
        jps nc,.l
        inc h
        jps .l
.yes:   pop af
        pop hl
        ld a,(hl)
        inc hl
        ld e,(hl)
        inc hl
        ld d,(hl)
        or a
        ret
; What is this statement? A = its kind, DE = what makes the code
kind:   ld a,(tok)
        cp T_ID
        jps z,.w
.odd:   call cerr
        db "I do not know this statement",0
.w:     call peek
        cp '='
        jps z,.ass
        cp '('
        jps nz,.key
        inc hl
        call skipar             ; A(..) = is no statement of its own either
        jps nz,.key
        call peek1
        cp '='
        jps z,.ass
.key:   ld hl,WORD
        ld a,(wlen)
        ld b,a
        call keyword
        ret nz
        jps .odd
.ass:   ld a,3
        ld de,s_assign
        ret
; HL = behind the bracket that closes this one. NZ: there is none. Carry: there
; is an = on the way, not in brackets
skipar: ld bc,0
.l:     ld a,(hl)
        or a
        jps z,.no
        inc hl
        cp 39
        jps z,.str
        cp '('
        jps z,.in
        cp ')'
        jps z,.out
        cp '='
        jps nz,.l
        ld a,b
        or a
        jps nz,.l
        ld c,1
        jps .l
.str:   ld a,(hl)
        or a
        jps z,.no
        inc hl
        cp 39
        jps nz,.str
        jps .l
.in:    inc b
        jps .l
.out:   ld a,b
        dec b
        or a
        jps nz,.l
        rrc c                   ; carry = there was one
        ld a,0
        inc a
        dec a                   ; Z, and the carry stays
        ret
.no:    or 1
        ret

; One statement, with the end of the loops that stop at its number.
; Kinds: 1 starts a unit, 2 before the first deed, 3 a deed, 4 a deed that
; cannot come after IF (..), 5 anywhere, 6 a type
stmt:   call kind
        ld (skind),a
        ld (shand),de
        ld c,a
        dec a
        jps z,.go
        ld a,(phase)
        or a
        jps nz,.in
        ld a,c
        cp 6                    ; (it can still be REAL FUNCTION)
        jps z,.go
        push bc
        call mainunit
        pop bc
.in:    ld a,c
        cp 5
        jps z,.go
        cp 2
        jps z,.spec
        cp 6
        jps z,.spec
        ld a,(phase)
        cp 2
        call nz,begin
        ld hl,(lab)
        ld a,h
        or l
        call nz,deflab
        jps .do
.spec:  ld a,(phase)
        cp 2
        jps nz,.go
        call cerr
        db "This has to come before the first deed",0
.go:    ld a,(skind)
        cp 5
        jps z,.do
        ld hl,(lab)
        ld a,h
        or l
        jps z,.do
        call cerr
        db "This needs no number",0
.do:    call dostmt
        call wanteol
        ld hl,(lab)
        ld a,h
        or l
        jp nz,closedo
        ret
; the statement itself; an assignment needs its first word, the others do not
dostmt: ld hl,(shand)
        ld de,s_assign
        or a
        sbc hl,de
        ld hl,(shand)
        push hl
        jp nz,token
        ret

; IX = the label of this line, and it is here
deflab: call label
deflab0:
        bit FL_DEF,(ix+S_FLAG)
        jps z,.ok
        call cerr
        db "There is a line with that number",0
.ok:    set FL_DEF,(ix+S_FLAG)
        ld l,(ix+S_VAL)
        ld h,(ix+S_VAL+1)
        call heres
        ld hl,(cp0)
        ld (ix+S_VAL),l
        ld (ix+S_VAL+1),h
        ret
; Code: op A with the place of label IX. For the jumps C = 0, for FORMAT 1
elabel: push af
        ld a,c
        or a
        jps nz,.f
        set FL_JUMP,(ix+S_FLAG)
        jps .c
.f:     set FL_FUSE,(ix+S_FLAG)
.c:     call labok
        pop af
        jp eunit
; is label IX what it is used for?
labok:  ld a,(ix+S_FLAG)
        bit FL_DEF,a
        ret z
        bit FL_FMT,a
        jps z,.jump
        rrca
        ret nc
        call cerr
        db "The line with that number is a FORMAT",0
.jump:  bit FL_FUSE,a
        ret z
        call cerr
        db "The line with that number is no FORMAT",0

; ---- units ----
mainunit: ld hl,(mainat)
        ld a,h
        or l
        jps z,.ok
        call cerr
        db "There is a main program already",0
.ok:    ld hl,(cp0)
        ld (mainat),hl
        ld hl,0
        ld (curunit),hl
unit0:  ld a,1
        ld (phase),a
        xor a
        ld (none),a
        ld hl,0
        ld (chain),hl
        ld (comfirst),hl
        ld (comlast),hl
        ld hl,ITAB              ; I to N are whole
        ld b,26
.i:     ld a,b
        cp 19
        ld c,Y_REAL
        jps nc,.r
        cp 13
        jps c,.r
        ld c,Y_INT
.r:     ld (hl),c
        inc hl
        djnz .i
        ret
s_program: ld a,(phase)
        or a
        jp nz,noend
        call mainunit
        call isid
        jp token
noend:  call cerr
        db "First END what comes before this",0
s_block: call cerr
        db "Put DATA in the main program",0
s_double: call cerr
        db "There is only REAL here, of 9 digits",0

s_sub:  xor a
        ld (isfunc),a
        jps unit1
s_func: ld a,1
        ld (isfunc),a
        ld a,255
        ld (ftype),a
unit1:  ld a,(phase)
        or a
        jps nz,noend
        call isid
        call unit0
        call findg
        jps z,.new
        ld a,(ix+S_KIND)
        cp N_UNIT
        ld hl,m_own
        jp nz,cnamed
        bit FL_DEF,(ix+S_FLAG)
        ld hl,m_twice
        jp nz,cnamed
        jps .have
.new:   call newg
        ld (ix+S_KIND),N_UNIT
        ld a,(isfunc)
        or a
        jps z,.have
        set FL_FUNC,(ix+S_FLAG)
        ld (ix+S_TYPE),255      ; (nobody has called it yet)
.have:  ld a,(isfunc)
        rrca
        xor (ix+S_FLAG)
        and 128
        ld hl,m_otherkind
        jp nz,cnamed
        ld (curunit),ix
        ld l,(ix+S_VAL)         ; the calls that were waiting for it
        ld h,(ix+S_VAL+1)
        push ix
        call heres
        pop ix
        ld hl,(cp0)
        ld (ix+S_VAL),l
        ld (ix+S_VAL+1),h
        set FL_DEF,(ix+S_FLAG)
        ld a,(isfunc)
        or a
        jps z,.args
        call new                ; the variable for the result
        set FL_RES,(ix+S_FLAG)
        ld a,(ftype)
        cp 255
        jps z,.args
        ld (ix+S_TYPE),a
        set FL_TYPED,(ix+S_FLAG)
.args:  call token
        ld a,(tok)
        cp '('
        ret nz
        call token
        ld a,(tok)
        cp ')'
        jp z,token
        ld a,&E1
        call emit
        ld b,0
.a:     push bc
        call isid
        call find
        ld hl,m_twice
        jp nz,cnamed
        call new
        call token
        set FL_DUMMY,(ix+S_FLAG)
        ld bc,2
        call galloc
        ld (ix+S_VAL),l
        ld (ix+S_VAL+1),h
        pop bc
        inc b
        push bc
        call acc
        db ','
        pop bc
        jps z,.a
        ld hl,(gaddr)           ; the last one is on top
.p:     push bc
        push hl
        call emits
        db 3,&D1,&ED,&53
        pop hl
        push hl
        call eword
        pop hl
        inc hl
        inc hl
        pop bc
        djnz .p
        ld a,&E5
        call emit
        call want
        db ')'
        ret

; Before the first deed: the types are known now
begin:  ld a,2
        ld (phase),a
        ld bc,0                 ; C = arguments
        ld ix,(chain)
.l:     ld a,ixh
        or ixl
        jps z,.done
        ld a,(ix+S_KIND)
        cp N_CONST
        jps nc,.n
        bit FL_TYPED,(ix+S_FLAG)
        push bc
        call z,implied
        pop bc
        bit FL_DUMMY,(ix+S_FLAG)
        jps z,.n
        inc c
.n:     call prevsym
        jps .l
.done:  call commons
        ld hl,(curunit)
        ld a,h
        or l
        ret z
        ld ix,(chain)           ; what do the arguments have to be?
        ld b,0
        ld a,c
        ld (nargs),a
        inc bc
        call alloc
        ld a,(nargs)
        ld (hl),a
        push hl
        ld e,a
        ld d,0
        add hl,de
.s:     ld a,ixh
        or ixl
        jps z,.sig
        bit FL_DUMMY,(ix+S_FLAG)
        jps z,.sn
        ld a,(ix+S_KIND)
        cp N_LABEL
        jps z,.sn
        ld a,(ix+S_TYPE)
        bit FL_EXT,(ix+S_FLAG)
        jps z,.sx
        or 32
.sx:    ld (hl),a
        dec hl
.sn:    call prevsym
        jps .s
.sig:   pop hl
        ld ix,(curunit)
        call sigfit
        bit FL_FUNC,(ix+S_FLAG)
        ret z
        call begin.result       ; and the function itself?
        ld a,(ix+S_TYPE)
        ld ix,(curunit)
        ld c,(ix+S_TYPE)
        ld (ix+S_TYPE),a
        cp Y_CHAR
        ld hl,m_fchar
        jp z,cnamed
        inc c
        ret z
        dec c
        cp c
        ret z
        ld hl,m_ftype
        jp cnamed
begin.result: ld ix,(chain)
.f:     bit FL_RES,(ix+S_FLAG)
        ret nz
        call prevsym
        jps .f

; COMMON: first how long every block is, then the places. A record of the
; list: the next one, its block, its name. Of a block DIM = how long it is in
; this unit, LINE = how long in the first one
commons: push bc
        ld iy,(comfirst)
.z:     call .blk
        jps z,.sum
        ld (ix+S_DIM),0
        ld (ix+S_DIM+1),0
        call .nx
        jps .z
.sum:   ld iy,(comfirst)
.s:     call .blk
        jps z,.put
        push ix
        call .item
        call bytes
        pop de                  ; (the block)
        push ix
        push de
        pop ix
        ld c,(ix+S_DIM)
        ld b,(ix+S_DIM+1)
        add hl,bc
        ld (ix+S_DIM),l
        ld (ix+S_DIM+1),h
        pop ix
        ld (ix+S_VAL),c
        ld (ix+S_VAL+1),b
        call .nx
        jps .s
.put:   ld iy,(comfirst)
.p:     call .blk
        jps z,.end
        ld c,(ix+S_DIM)
        ld b,(ix+S_DIM+1)
        ld a,(ix+S_VAL)
        or (ix+S_VAL+1)
        jps nz,.old
        ld (ix+S_LINE),c
        ld (ix+S_LINE+1),b
        call galloc
        ld (ix+S_VAL),l
        ld (ix+S_VAL+1),h
.old:   ld l,(ix+S_LINE)
        ld h,(ix+S_LINE+1)
        or a
        sbc hl,bc
        ld hl,m_comlong
        jp c,cnamed
        ld c,(ix+S_VAL)
        ld b,(ix+S_VAL+1)
        call .item
        ld l,(ix+S_VAL)
        ld h,(ix+S_VAL+1)
        add hl,bc
        ld (ix+S_VAL),l
        ld (ix+S_VAL+1),h
        call .nx
        jps .p
.end:   pop bc
        ret
.nx:    ld e,(iy+0)
        ld d,(iy+1)
        push de
        pop iy
        ret
.blk:   ld a,iyh
        or iyl
        ret z
        ld e,(iy+2)
        ld d,(iy+3)
        jps .ix
.item:  ld e,(iy+4)
        ld d,(iy+5)
.ix:    push de
        pop ix
        ret

s_end:  ld a,(tok)
        cp T_EOL
        jps z,.unit
        call isword
        db 2,"IF"
        jp z,s_endif
        call isword
        db 2,"DO"
        jp z,s_enddo
        jp wanteol
.unit:  ld a,(nblk)
        or a
        jps z,.closed
        call blktop
        ld l,(iy+3)
        ld h,(iy+4)
        ld (tline),hl
        ld a,(iy+0)
        dec a
        jps z,.if
        call cerr
        db "This DO has no end",0
.if:    call cerr
        db "This IF has no END IF",0
.closed: call e_return
        ld ix,(chain)
.l:     ld a,ixh
        or ixl
        jps z,.ok
        ld a,(ix+S_KIND)
        cp N_LABEL
        call z,.chk
        call prevsym
        jps .l
.ok:    xor a
        ld (phase),a
        ld (lab),a
        ld (lab+1),a
        ret
.chk:   bit FL_DEF,(ix+S_FLAG)
        ld l,(ix+S_LINE)
        ld h,(ix+S_LINE+1)
        ld (tline),hl
        jp nz,labok
        call cerr
        db "There is no line with that number",0
; Z, and on: the word we are at is the one behind the CALL
isword: ex (sp),hl
        ld b,(hl)
        inc hl
        ex de,hl
        push de
        ld a,(tok)
        cp T_ID
        jps nz,.no
        ld a,(wlen)
        cp b
        jps nz,.no
        ld hl,WORD
        call same
        jps nz,.no
        push bc
        call token
        pop bc
        xor a
.no:    pop hl
        push af
        ld e,b
        ld d,0
        add hl,de
        pop af
        ex (sp),hl
        ret
s_return: ld hl,(curunit)
        ld a,h
        or l
        jps nz,e_return
        call cerr
        db "The main program ends with STOP",0
e_return: ld hl,(curunit)
        ld a,h
        or l
        jps z,e_end
        push hl
        pop ix
        bit FL_FUNC,(ix+S_FLAG)
        jps z,.ret
        call begin.result       ; what it has worked out
        call usevar
        xor a
        ld (vmode),a
        ld l,(ix+S_VAL)
        ld h,(ix+S_VAL+1)
        ld (voff),hl
        call settype
        call load
.ret:   ld a,&C9
        jp emit
e_end:  ld a,&C3
        call emit
        ld hl,rt_end
        jp eword
s_stop: ld a,(tok)
        cp T_EOL
        jps z,e_end
        cp T_STR
        jps z,.s
        call iexpr
        call ecall
        dw rt_stopn
        ret
.s:     call factor
        ld a,&06
        call emit
        ld a,(elen)
        call emit
        call ecall
        dw rt_stops
        ret

; ---- before the first deed ----
s_integer: ld c,Y_INT
        jps typed
s_real: ld c,Y_REAL
        jps typed
s_logical: ld c,Y_LOG
        jps typed
s_char: ld c,Y_CHAR
typed:  ld a,c
        ld (dtype),a
        call star
        ld (dlen),a
        ld a,(phase)
        or a
        jps nz,.list
        call isword
        db 8,"FUNCTION"
        jps nz,.main
        ld a,1
        ld (isfunc),a
        ld a,(dtype)
        ld (ftype),a
        jp unit1
.main:  call mainunit
.list:  call local
        bit FL_TYPED,(ix+S_FLAG)
        jps nz,.tw
        ld a,(ix+S_KIND)
        cp N_CONST
        jps nz,.new
.tw:    ld hl,m_twice
        jp cnamed
.new:   ld a,(dtype)
        ld (ix+S_TYPE),a
        set FL_TYPED,(ix+S_FLAG)
        ld a,(dlen)
        ld (ix+S_CLEN),a
        call dims
        ld a,(tok)
        cp '*'
        jps nz,.n
        call star
        ld (ix+S_CLEN),a
.n:     call acc
        db ','
        jps z,.list
        ret
; *8: A = 8, or 1. Keeps IX
star:   call acc
        db '*'
        ld a,1
        ret nz
        push ix
        call acc
        db '('
        push af
        call constx
        or a
        jp nz,cmatch
        pop af
        jps nz,.v
        call want
        db ')'
.v:     pop ix
        ld hl,(cval)
        ld a,h
        or a
        jps nz,.bad
        or l
        ret nz
.bad:   call cerr
        db "The length has to be 1 to 255",0
; the dimensions of IX, if they come here
dims:   ld a,(tok)
        cp '('
        ret nz
        ld a,(ix+S_DIM)
        or (ix+S_DIM+1)
        ld hl,m_twice
        jp nz,cnamed
        push ix
        call token
        ld hl,DBUF+1
        ld (dptr),hl
        xor a
        ld (DBUF),a
.d:     ld hl,1
        ld (dfrom),hl
        call .one
        or a
        jps nz,.put
        ld a,(tok)
        cp ':'
        ld a,0
        jps nz,.put
        ld (dfrom),hl
        call token
        call .one
.put:   ld de,(dfrom)           ; A = kind, HL = to where (or a name)
        or a
        jps nz,.name
        sbc hl,de
        inc hl
        ld a,h
        or a
        jp m,.few
        or l
        ld a,0
        jps nz,.w
.few:   call cerr
        db "That is less than nothing",0
.name:  dec a
        jps nz,.star
        dec de
        ld a,d
        or e
        inc de
        ld a,1
        jps z,.w
        call cerr
        db "This has to start at 1",0
.star:  ld a,2
.w:     push hl
        ld hl,(dptr)
        ld (hl),a
        inc hl
        ld (hl),e
        inc hl
        ld (hl),d
        inc hl
        pop de
        ld (hl),e
        inc hl
        ld (hl),d
        inc hl
        ld (dptr),hl
        ld b,a
        ld hl,DBUF
        inc (hl)
        ld a,(hl)
        cp 8
        jps c,.ok
        call cerr
        db "7 dimensions is enough",0
.ok:    ld a,b
        cp 2
        jps z,.last             ; a star comes last
        call acc
        db ','
        jps z,.d
.last:  call want
        db ')'
        ld hl,(dptr)
        ld de,DBUF
        or a
        sbc hl,de
        ld b,h
        ld c,l
        call alloc
        pop ix
        ld (ix+S_DIM),l
        ld (ix+S_DIM+1),h
        ex de,hl
        ldir
        ret
.one:   call acc                ; A = 0: HL = a number, 1: a name, 2: a star
        db '*'
        ld a,2
        ret z
        ld a,(tok)
        cp T_ID
        jps nz,.c
        call find
        call z,new
        ld a,(ix+S_KIND)
        cp N_CONST
        jps z,.c
        call token
        push ix
        pop hl
        ld a,1
        ret
.c:     call iconst
        xor a
        ret
s_dim:  call local
        ld a,(tok)
        cp '('
        ld a,'('
        jp nz,wanta
        call dims
        call acc
        db ','
        jps z,s_dim
        ret
s_param: call want
        db '('
.p:     call local
        ld a,(ix+S_KIND)
        or (ix+S_DIM)
        or (ix+S_DIM+1)
        ld hl,m_twice
        jp nz,cnamed
        call want
        db '='
        push ix
        call constx
        pop ix
        ld c,(ix+S_TYPE)
        call toct
        ld (ix+S_KIND),N_CONST
        ld a,(ix+S_TYPE)
        ld hl,numr
        ld bc,5
        cp Y_REAL
        jps z,.keep
        ld hl,(cval)
        cp Y_CHAR
        jps nz,.set
        ld hl,STRB
        ld c,(hl)
        inc c
.keep:  push hl
        call alloc
        pop de
        push hl
        ex de,hl
        ldir
        pop hl
.set:   ld (ix+S_VAL),l
        ld (ix+S_VAL+1),h
        call acc
        db ','
        jps z,.p
        call want
        db ')'
        ret
s_common: call acc
        db '/'
        jps nz,.blk
        call acc                ; (or this one: //)
        db '/'
        jps z,.blk
        call isid
        ld hl,WORD+80           ; its name with a / in front of it
        ld de,WORD+81
        ld bc,81
        lddr
        ld a,'/'
        ld (WORD),a
        ld hl,wlen
        inc (hl)
        call .find
        call token
        call want
        db '/'
        jps .item
.blk:   ld a,(wlen)             ; the one without a name is called /
        ld h,a
        ld a,(WORD)
        ld l,a
        push hl
        ld a,'/'
        ld (WORD),a
        ld a,1
        ld (wlen),a
        call .find
        pop hl
        ld a,l
        ld (WORD),a
        ld a,h
        ld (wlen),a
.item:  push ix
        call local
        ld a,(ix+S_FLAG)
        and 2+4+8+16
        or (ix+S_KIND)
        ld hl,m_twice
        jp nz,cnamed
        ld (ix+S_KIND),N_VAR
        set FL_COM,(ix+S_FLAG)
        call dims
        ld bc,6
        call alloc
        pop de
        push de
        push hl
        ld (hl),0
        inc hl
        ld (hl),0
        inc hl
        ld (hl),e
        inc hl
        ld (hl),d
        inc hl
        push ix
        pop bc
        ld (hl),c
        inc hl
        ld (hl),b
        pop de                  ; the record, behind the last one
        ld hl,(comlast)
        ld (comlast),de
        ld a,h
        or l
        jps nz,.link
        ld hl,comfirst
.link:  ld (hl),e
        inc hl
        ld (hl),d
        pop ix
        call acc
        db ','
        jps z,.item
        ld a,(tok)
        cp '/'
        jps z,s_common
        ret
.find:  call findg
        ld a,(ix+S_KIND)
        jps nz,.is
        call newg
        ld a,N_COM
        ld (ix+S_KIND),a
.is:    cp N_COM
        ret z
        ld hl,m_twice
        jp cnamed
s_implicit: call isword
        db 4,"NONE"
        jps nz,.i
        ld a,1
        ld (none),a
        ret
.i:     call isid
        ld hl,WORD
        ld a,(wlen)
        ld b,a
        call keyword
        ld b,Y_INT
        ld hl,s_integer
        call .is
        jps z,.ok
        ld hl,s_real
        call .is
        jps z,.ok
        ld hl,s_logical
        call .is
        jps z,.ok
        call cerr
        db "INTEGER, REAL or LOGICAL, or NONE",0
.is:    or a
        sbc hl,de
        ret z
        inc b
        ret
.ok:    ld a,b
        ld (dtype),a
        call token
        call want
        db '('
.r:     call .let
        ld b,c
        ld a,(tok)
        cp '-'
        jps nz,.one
        push bc
        call token
        call .let
        pop af
        ld b,a
.one:   ld a,(dtype)            ; from B to C
        ld e,a
.f:     ld a,c
        sub b
        jps c,.done
        push de
        ld hl,ITAB
        ld e,b
        ld d,0
        add hl,de
        pop de
        ld (hl),e
        inc b
        jps .f
.done:  call acc
        db ','
        jps z,.r
        call want
        db ')'
        call acc
        db ','
        jps z,.i
        ret
.let:   call isid
        ld a,(WORD)
        sub 'A'
        ld c,a
        push bc
        call token
        pop bc
        ret
s_external: call local
        ld a,(ix+S_KIND)
        or (ix+S_DIM)
        or (ix+S_DIM+1)
        ld hl,m_twice
        jp nz,cnamed
        set FL_EXT,(ix+S_FLAG)
        call acc
        db ','
        jps z,s_external
        ret
s_save: ld a,(tok)              ; everything here is kept anyway
        cp T_EOL
        ret z
        call token
        jps s_save

; DATA: a piece of [the one before it][where][how much][what], with a jump
; around it. rt_start puts it in its place
s_data: ld a,&C3
        ld hl,0
        call elink
        push hl
.group: ld hl,0
        ld (dt1),hl
        ld (dtn),hl
.t:     call target
        call acc
        db ','
        jps z,.t
        call want
        db '/'
.v:     call constv
        ld hl,1
        ld (drep),hl
        or a
        jps nz,.one
        ld a,(tok)
        cp '*'
        ld a,0
        jps nz,.one
        ld hl,(cval)
        ld a,h
        or l
        jps z,.rep0
        bit 7,h
        jps z,.rep
.rep0:  call cerr
        db "How many times is that?",0
.rep:   push hl
        call token
        call constv
        pop hl
        ld (drep),hl
.one:   ld (dtype),a
.r:     call .value
        ld hl,(drep)
        dec hl
        ld (drep),hl
        ld a,h
        or l
        jps nz,.r
        call acc
        db ','
        jps z,.v
        call want
        db '/'
        ld hl,(dt1)             ; has everything had something?
        ld a,h
        or l
        jps z,.full
        call cerr
        db "There are not enough values",0
.full:  call acc
        db ','
        jps z,.group
        ld a,(tok)
        cp T_ID
        jps z,.group
        pop hl
        jp heres
.value: ld ix,(dt1)             ; the first one that still wants something
        ld a,ixh
        or ixl
        jps nz,.some
        call cerr
        db "There are too many values",0
.some:  ld a,(ix+8)
        or a
        jps nz,.on
        inc (ix+8)
        ld hl,(dhead)
        ld de,(cp0)
        ld (dhead),de
        call eword
        ld l,(ix+2)
        ld h,(ix+3)
        call eword
        ld l,(ix+4)
        ld h,(ix+5)
        push hl
        ld a,(ix+6)
        ld c,(ix+7)
        call tsize
        pop de
        call cmul
        call eword
.on:    ld a,(dtype)
        ld c,(ix+6)
        push bc
        push ix
        call toct
        pop ix
        pop bc
        ld a,c
        ld (dtype),a
        cp Y_CHAR
        jps z,.text
        cp Y_REAL
        ld b,5
        ld hl,numr
        jps z,.put
        ld b,2
        ld hl,cval
.put:   ld a,(hl)
        inc hl
        call emit
        djnz .put
.done:  ld l,(ix+4)
        ld h,(ix+5)
        dec hl
        ld (ix+4),l
        ld (ix+5),h
        ld a,h
        or l
        ret nz
        ld l,(ix+0)
        ld h,(ix+1)
        ld (dt1),hl
        ret
.text:  ld b,(ix+7)
        ld hl,STRB
        ld c,(hl)
        inc hl
.c:     ld a,c
        or a
        ld a,' '
        jps z,.sp
        dec c
        ld a,(hl)
        inc hl
.sp:    call emit
        djnz .c
        jps .done
; what the next value of DATA is for: [next][where][how many][type][length][0]
target: call local
        bit FL_DUMMY,(ix+S_FLAG)
        jp nz,usevar.no
        call usevar
        call count
        ld (dcnt),hl
        ld l,(ix+S_VAL)
        ld h,(ix+S_VAL+1)
        ld (voff),hl
        ld a,(tok)
        cp '('
        jps nz,.rec
        ld a,(ix+S_DIM)
        or (ix+S_DIM+1)
        ld hl,m_novar
        jp z,cnamed
        ld hl,1
        ld (dcnt),hl
        ld (kprod),hl
        call token
        ld l,(ix+S_DIM)
        ld h,(ix+S_DIM+1)
        ld b,(hl)
        inc hl
.i:     push bc
        inc hl
        push hl
        push ix
        call iconst
        pop ix
        ex de,hl
        pop hl                  ; from
        ld c,(hl)
        inc hl
        ld b,(hl)
        inc hl
        ex de,hl
        or a
        sbc hl,bc
        ex de,hl
        ld c,(hl)
        inc hl
        ld b,(hl)
        inc hl
        push hl
        ld h,d
        ld l,e
        or a
        sbc hl,bc
        jps c,.in
        call cerr
        db "That is outside the array",0
.in:    push bc
        ld hl,(kprod)
        call cmul
        push hl
        call esize
        pop de
        call cmul
        ld de,(voff)
        add hl,de
        ld (voff),hl
        pop de
        ld hl,(kprod)
        call cmul
        ld (kprod),hl
        pop hl
        pop bc
        dec b
        jps z,.close
        push hl
        push bc
        call want
        db ','
        pop bc
        pop hl
        jps .i
.close: call want
        db ')'
.rec:   ld bc,9
        call alloc
        push hl
        pop iy
        ld (iy+0),0
        ld (iy+1),0
        ld hl,(voff)
        ld (iy+2),l
        ld (iy+3),h
        ld hl,(dcnt)
        ld (iy+4),l
        ld (iy+5),h
        ld a,(ix+S_TYPE)
        ld (iy+6),a
        ld a,(ix+S_CLEN)
        ld (iy+7),a
        ld (iy+8),0
        push iy
        pop de
        ld hl,(dtn)
        ld (dtn),de
        ld a,h
        or l
        jps nz,.l
        ld hl,dt1
.l:     ld (hl),e
        inc hl
        ld (hl),d
        ret

; FORMAT: the text itself, for rt_wbeg to read. H counts its letters
s_format: ld hl,(lab)
        ld a,h
        or l
        jps nz,.ok
        call cerr
        db "A FORMAT needs a number",0
.ok:    ld a,(tok)
        cp '('
        ld a,'('
        jp nz,wanta
        ld a,&C3
        ld hl,0
        call elink
        push hl
        ld hl,(lab)
        call label
        set FL_FMT,(ix+S_FLAG)
        call deflab0
        ld a,'('
        call emit
        ld bc,0                 ; B = brackets, C = the number before an H
.c:     call .raw
        cp 39
        jps z,.str
        call upper
        cp 'H'
        jps z,.hol
        cp ' '
        jps z,.c
        call digit
        jps c,.dig
        ld c,0
        cp '('
        jps z,.in
        cp ')'
        jps nz,.c
        ld a,b
        dec b
        or a
        jps nz,.c
        pop hl
        call heres
        jp token
.in:    inc b
        jps .c
.dig:   sub '0'
        ld e,a
        ld a,c
        add a,a
        add a,a
        add a,c
        add a,a
        add a,e
        ld c,a
        jps .c
.str:   call .raw
        cp 39
        jps nz,.str
        jps .c
.hol:   ld a,c
        or a
        jps z,.c
.h:     call .raw
        dec c
        jps nz,.h
        jps .c
.raw:   call rawch
        jps z,.open
        push af
        call emit
        pop af
        ret
.open:  call cerr
        db "This FORMAT has no end",0

; ---- deeds ----
s_continue: ret
s_assign: call local
        call usevar
        call desig
        ld a,(ety)
        cp Y_CHAR
        jps z,.text
        ld a,(vmode)
        cp 2
        ld a,&E5
        call z,emit
        ld hl,(voff)
        push hl
        ld hl,(vmode)
        ld a,(ety)
        ld h,a
        push hl
        call want
        db '='
        call expr
        pop hl
        ld a,l
        ld (vmode),a
        ld a,h
        pop hl
        ld (voff),hl
        call conv
        jp store
.text:  call toaddr
        ld a,&E5
        call emit
        ld a,(elen)
        push af
        call want
        db '='
        call expr
        ld a,(ety)
        cp Y_CHAR
        jp nz,cmatch
        pop af                  ; B = how long it is, C = how long it gets
        ld l,a
        ld a,(elen)
        ld h,a
        call e01
        ld a,&D1
        call emit
        call ecall
        dw rt_sasg
        ret
; code: what we have becomes type A
conv:   ld hl,ety
        cp (hl)
        ret z
        ld b,(hl)
        ld (hl),a
        cp Y_REAL
        jps z,.r
        or a
        jp nz,cmatch
        dec b
        jp nz,cmatch
        call ecall
        dw fa_to_int
        ret
.r:     ld a,b
        or a
        jp nz,cmatch
        call ecall
        dw fa_from_int
        ret
; the end of IF (: code that sets Z when it is not so
cond:   call want
        db '('
        call expr
        call want
        db ')'
        call islog
        ld hl,(flags)
        ld de,(cp0)
        or a
        sbc hl,de
        ret z
        call emits
        db 2,&7D,&B7
        ret
s_go:   call isword
        db 2,"TO"
        jps z,s_goto
        ld a,(tok)
        jp wanteol
s_goto: call acc
        db '('
        jps z,.many
        call getlab
; code: go to label IX
jumpto: ld c,0
        bit FL_DEF,(ix+S_FLAG)
        jps z,.go
        call ecall              ; (back: that can go on for ever)
        dw rt_esc
.go:    ld a,&C3
        jp elabel
s_goto.many: ld a,&C3
        call ejump
        push hl
        ld hl,(cp0)
        push hl
        ld b,0
.l:     push bc
        call getlab
        ld c,0
        ld a,&C3
        call elabel
        pop bc
        inc b
        push bc
        call acc
        db ','
        pop bc
        jps z,.l
        pop hl
        pop de
        push hl
        push bc
        push de
        call want
        db ')'
        call acc
        db ','
        pop hl
        call here
        call nexpr
        pop hl
        ld l,h
        ld h,0
        call e01
        pop hl
        call e11
        call ecall
        dw rt_esc
        call ecall
        dw rt_cgoto
        ret
s_if:   ld hl,(lp)              ; .THEN., a statement or three numbers?
        call skipar
        jps nz,.cond
        call peek1
        call digit
        jps c,.arith
.cond:  call cond
        ld a,(tok)
        cp T_ID
        jps nz,.st
        call isword
        db 4,"THEN"
        jps z,.then
        ld hl,WORD              ; IF (..) GOTO 10 needs one jump only
        ld b,4
        ld a,(wlen)
        cp b
        jps nz,.st
        ld de,t_goto
        call same
        jps nz,.st
        call peek
        call digit
        jps nc,.st
        call token
        call getlab
        bit FL_DEF,(ix+S_FLAG)
        jps nz,.back
        ld c,0
        ld a,&C2
        jp elabel
.back:  ld a,&CA
        call ejump
        push hl
        call jumpto
        pop hl
        jp here
.st:    ld a,&CA
        call ejump
        push hl
        call kind
        cp 3
        jps z,.ok
        call cerr
        db "This cannot come after IF (...)",0
.ok:    ld (shand),de
        call dostmt
        pop hl
        jp here
.then:  ld a,1
        call newblk
        ld a,&CA
        call ejump
        ld (iy+1),l
        ld (iy+2),h
        ret
.arith: call want
        db '('
        call expr
        call want
        db ')'
        call isnum
        or a
        jps z,.i
        call ecall
        dw rt_sgn
.i:     call getlab
        push ix
        call want
        db ','
        call getlab
        push ix
        call want
        db ','
        call getlab
        ld c,0
        pop hl
        pop de
        push ix
        push hl
        push de
        pop ix
        call ecall              ; (it can go back)
        dw rt_esc
        call emits
        db 2,&CB,&7C
        ld a,&C2
        call elabel
        pop ix
        call emits
        db 2,&7C,&B5
        ld a,&CA
        call elabel
        pop ix
        ld a,&C3
        jp elabel
; A new IF (1), DO (2) or DO WHILE (3), at IY:
; +1 the jump to where it is over  +3 its line  +5 all jumps to END IF, or
; where DO starts  +7 the number it stops at  +9 vmode, voff  +12 the step: 0
; it is at +13, 1 it is kept there  +15 where the count is
newblk: push hl
        push de
        push af
        ld hl,nblk
        ld a,(hl)
        cp 15
        jps c,.ok
        call cerr
        db "Too many IF and DO in one another",0
.ok:    inc (hl)
        call blktop
        pop af
        ld (iy+0),a
        xor a
        ld (iy+5),a
        ld (iy+6),a
        ld (iy+7),a
        ld (iy+8),a
        ld hl,(stline)
        ld (iy+3),l
        ld (iy+4),h
        pop de
        pop hl
        ret
blktop: ld a,(nblk)             ; Z: there is none
        ld l,a
        ld h,0
        ld d,h
        ld e,l
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,de
        ld de,BLOCKS-17
        add hl,de
        push hl
        pop iy
        or a
        ret
topif:  call blktop
        jps z,.no
        ld a,(iy+0)
        dec a
        ret z
.no:    call cerr
        db "There is no IF (...) THEN before this",0
; what comes now is only for when it was not so
elseis: call topif
        ld a,(iy+1)
        or (iy+2)
        jps nz,.ok
        call cerr
        db "There has been an ELSE",0
.ok:    ld a,&C3
        ld l,(iy+5)
        ld h,(iy+6)
        call elink
        ld (iy+5),l
        ld (iy+6),h
        ld l,(iy+1)
        ld h,(iy+2)
        call here
        xor a
        ld (iy+1),a
        ld (iy+2),a
        ret
s_else: call isword
        db 2,"IF"
        jps z,s_elseif
        jps elseis
s_elseif: call elseis
        call cond
        call isword
        db 4,"THEN"
        jps z,.ok
        call cerr
        db "THEN should come here",0
.ok:    ld a,&CA
        call ejump
        push hl
        call blktop
        pop hl
        ld (iy+1),l
        ld (iy+2),h
        ret
s_endif: call topif
        ld l,(iy+5)
        ld h,(iy+6)
        call heres
        ld l,(iy+1)
        ld h,(iy+2)
        ld a,h
        or l
        call nz,here
        ld hl,nblk
        dec (hl)
        ret

s_do:   ld hl,0
        ld a,(tok)
        cp T_NUM
        jps nz,.n
        ld hl,(numv)
        push hl
        call token
        call acc
        db ','
        pop hl
.n:     push hl
        ld a,(tok)
        cp T_ID
        jps nz,.do
        call peek
        cp '('
        jps nz,.do
        call isword
        db 5,"WHILE"
        jps z,.while
.do:    ld a,2
        call newblk
        pop hl
        ld (iy+7),l
        ld (iy+8),h
        jps dohead
.while: ld a,3
        call newblk
        pop hl
        ld (iy+7),l
        ld (iy+8),h
        ld hl,(cp0)
        ld (iy+5),l
        ld (iy+6),h
        call ecall
        dw rt_esc
        call cond
        ld a,&CA
        call ejump
        push hl
        call blktop
        pop hl
        ld (iy+1),l
        ld (iy+2),h
        ret
; I = from, to, step: for the block that is on top
dohead: call local
        call usevar
        call desig
        ld a,(ety)
        or a
        ld hl,m_dovar
        jp nz,cnamed
        ld a,(vmode)
        cp 2
        jp z,cnamed
        call blktop
        ld a,(vmode)
        ld (iy+9),a
        ld hl,(voff)
        ld (iy+10),l
        ld (iy+11),h
        call want
        db '='
        call nexpr
        call dovar
        call store
        call want
        db ','
        call nexpr
        ld a,&E5
        call emit
        ld hl,1
        xor a
        push hl
        push af
        call acc
        db ','
        jps nz,.st
        pop af
        pop hl
        ld hl,(cp0)
        push hl
        call nexpr
        pop de
        ld hl,(cp0)             ; is it one number?
        dec hl
        dec hl
        dec hl
        or a
        sbc hl,de
        jps nz,.var
        ld a,(de)
        cp &21
        jps nz,.var
        ld (cp0),de
        ex de,hl
        inc hl
        call ind
        xor a
        jps .st1
.var:   ld bc,2
        call galloc
        push hl
        ld a,&22
        call emit
        call eword
        pop hl
        ld a,1
.st1:   push hl
        push af
.st:    call blktop
        pop af
        pop hl
        ld (iy+12),a
        ld (iy+13),l
        ld (iy+14),h
        push hl
        push af
        call dovar
        call load
        ld a,&D1
        call emit
        pop af
        pop hl
        or a
        jps z,.c
        ld a,&ED
        call emit
        ld a,&4B
        call emit
        call eword
        jps .t
.c:     call e01
.t:     call ecall
        dw rt_trip
        ld bc,2
        call galloc
        ld (iy+15),l
        ld (iy+16),h
        push hl
        ld a,&22
        call emit
        call eword
        ld hl,(cp0)             ; here it comes back
        ld (iy+5),l
        ld (iy+6),h
        call ecall
        dw rt_esc
        pop hl
        push hl
        ld a,&2A
        call emit
        call eword
        call emits
        db 2,&7C,&B5
        ld a,&CA
        call ejump
        ld (iy+1),l
        ld (iy+2),h
        call emits
        db 2,&2B,&22
        pop hl
        jp eword
dovar:  call blktop             ; its variable
        ld a,(iy+9)
        ld (vmode),a
        ld l,(iy+10)
        ld h,(iy+11)
        ld (voff),hl
        xor a
        ld (ety),a
        ret
; the end of the DO on top
doend:  call blktop
        ld a,(iy+0)
        cp 3
        jps z,.back
        call dovar
        call load
        ld l,(iy+13)
        ld h,(iy+14)
        ld a,(iy+12)
        or a
        jps nz,.var
        dec hl
        ld a,h
        or l
        inc hl
        jps nz,.k
        ld a,&23
        call emit
        jps .st
.k:     call e11
        jps .add
.var:   call eldde
.add:   ld a,&19
        call emit
.st:    call store
.back:  ld a,&C3
        call emit
        ld l,(iy+5)
        ld h,(iy+6)
        call eword
        ld l,(iy+1)
        ld h,(iy+2)
        call here
        ld hl,nblk
        dec (hl)
        ret
s_enddo: call blktop
        jps z,.no
        ld a,(iy+0)
        dec a
        jps z,.no
        ld l,(iy+7)
        ld h,(iy+8)
        ld a,h
        or l
        jps z,doend
        ld de,(lab)             ; (then closedo does it)
        or a
        sbc hl,de
        ret z
.no:    call cerr
        db "There is no DO before this",0
; every DO that stops at the number of this line
closedo: call blktop
        ret z
        ld a,(iy+0)
        dec a
        jps z,.in
        ld l,(iy+7)
        ld h,(iy+8)
        ld de,(lab)
        or a
        sbc hl,de
        jps nz,.in
        call doend
        jps closedo
.in:    ld b,a                  ; none of the others may stop here
.l:     ld a,(iy+0)
        dec a
        jps z,.n
        ld l,(iy+7)
        ld h,(iy+8)
        ld de,(lab)
        or a
        sbc hl,de
        jps nz,.n
        call cerr
        db "Something in this DO has no end yet",0
.n:     ld de,-17
        add iy,de
        push iy
        pop hl
        ld de,BLOCKS
        or a
        sbc hl,de
        jps nc,.l
        ret

s_call: call isid
        call find
        jps z,.glob
        bit FL_DUMMY,(ix+S_FLAG)
        jps z,.glob
        bit FL_EXT,(ix+S_FLAG)
        ld hl,m_sayext
        jp z,cnamed
        jp callu
.glob:  call findg
        jps nz,.is
        call newg
        ld (ix+S_KIND),N_UNIT
.is:    ld a,(ix+S_KIND)
        cp N_SUB
        jps z,.std
        cp N_UNIT
        ld hl,m_nosub
        jp nz,cnamed
        bit FL_FUNC,(ix+S_FLAG)
        jp nz,cnamed
        jp callu
.std:   push ix                 ; whole numbers in IY, BC, DE and HL
        call token
        pop ix
        ld b,(ix+S_CLEN)
        ld a,b
        or a
        jps z,.none
        push ix
        push bc
        call want
        db '('
        pop bc
.a:     push bc
        call nexpr
        pop bc
        dec b
        jps z,.last
        push bc
        ld a,&E5
        call emit
        call want
        db ','
        pop bc
        jps .a
.last:  call want
        db ')'
        pop ix
        ld a,(ix+S_CLEN)
        ld b,a
        dec b
        jps z,.do
        ld a,&D1
        call emit
        djnz .bc
        jps .do
.bc:    ld a,&C1
        call emit
        djnz .iy
        jps .do
.iy:    call emits
        db 2,&FD,&E1
.do:    ld a,&CD
        call emit
        ld l,(ix+S_VAL)
        ld h,(ix+S_VAL+1)
        jp eword
.none:  call acc
        db '('
        jps nz,.do
        push ix
        call want
        db ')'
        pop ix
        jps .do

; ---- reading and writing ----
s_write: call want
        db '('
        xor a
        call .unit
        call want
        db ','
        call isword
        db 3,"FMT"
        jps nz,.f
        call want
        db '='
.f:     call format
        call want
        db ')'
        call wbeg
        ld a,(tok)
        cp T_EOL
        jps z,wend
        jps wlist
.unit:  ld (iomode),a           ; * or 6 the screen, 7 the printer; 5 the keys
        ld b,a
        xor a
        ld (iounit),a
        call acc
        db '*'
        ret z
        push bc
        call iconst
        pop bc
        ld a,h
        or a
        jps nz,.no
        ld a,l
        inc b
        dec b
        jps nz,.r
        cp 6
        ret z
        cp 7
        jps nz,.no
        ld (iounit),a
        ret
.r:     cp 5
        ret z
.no:    call cerr
        db "5 is the keys, 6 the screen, 7 paper",0
s_print: xor a
        ld (iomode),a
        ld (iounit),a
        call format
        call wbeg
        call acc
        db ','
        jps nz,wend
wlist:  call items
wend:   call ecall
        dw rt_wend
        ret
wbeg:   ld a,&3E
        call emit
        ld a,(iounit)
        call emit
        call ecall
        dw rt_wbeg
        ret
; code: HL = the FORMAT, 0 for *
format: call acc
        db '*'
        ld hl,0
        jp z,e21
        ld a,(tok)
        cp T_STR
        jps nz,.lab
        call factor
        xor a
        jp emit                 ; (it is a NOP too)
.lab:   call getlab
        ld a,&21
        ld c,1
        jp elabel
s_read: ld a,1
        ld (iomode),a
        call acc
        db '('
        jps nz,.short
        ld a,1
        call s_write.unit
        call want
        db ','
        call isword
        db 3,"FMT"
        jps nz,.f
        call want
        db '='
.f:     call .star
        call want
        db ')'
        ld a,(tok)
        cp T_EOL
        jps z,.end
        jps .list
.short: call .star
        call acc
        db ','
        jps nz,.end
.list:  call items
.end:   call ecall
        dw rt_rend
        ret
.star:  call acc
        db '*'
        ret z
        call cerr
        db "READ can only have a * here",0

items:  call item
        call acc
        db ','
        ret nz
        ld a,(tok)              ; the end of (A(I), I = 1, 5)?
        cp T_ID
        jps nz,items
        call peek
        cp '='
        jps nz,items
        ret
item:   ld a,(tok)
        cp '('
        jps nz,.one
        ld hl,(lp)
        call skipar
        jps nz,.one
        jps c,.many
.one:   ld a,(tok)
        cp T_ID
        jps nz,.val
        call find
        jps z,.unk
        ld a,(ix+S_DIM)
        or (ix+S_DIM+1)
        jps z,.unk
        call peek
        cp '('
        jps z,.unk
        call token              ; a whole array
        ld a,1
        ld (wok),a
        call desig
        call toaddr
        call count
        ld a,h
        jps c,.adj
        call e01
        ld a,(ety)
        ld l,(ix+S_CLEN)
        ld h,a
        call e11
        ld hl,rt_wa
        ld a,(iomode)
        or a
        jps z,.do
        ld hl,rt_ra
        jps .do
.adj:   ld hl,m_argdim
        jp cnamed
.unk:   ld a,(iomode)
        or a
        jps z,.val
        call local
        call desig
        call toaddr
        ld hl,t_read
        jps .type
.val:   ld a,(iomode)
        or a
        jps z,.wr
        call isid               ; (that says what is wrong)
.wr:    call expr
        ld hl,t_write
.type:  ld a,(ety)
        ld e,a
        ld d,0
        add hl,de
        add hl,de
        call ind
        ld a,(ety)
        cp Y_CHAR
        jps nz,.do
        ld a,&06
        call emit
        ld a,(elen)
        call emit
.do:    ld a,&CD
        call emit
        jp eword
; (items, I = 1, 5): first round it goes to where I gets its value
.many:  call token
        ld a,&C3
        call ejump
        push hl
        ld hl,(cp0)
        push hl
        call items
        ld a,&C3
        call ejump
        pop de
        ex (sp),hl
        push de
        call here
        ld a,2
        call newblk
        call dohead
        ld a,&C3
        call emit
        pop hl
        call eword
        pop hl
        call here
        call doend
        call want
        db ')'
        ret

; ---- tables and texts ----
t_goto: db "GOTO"
t_read: dw rt_ri,rt_rr,rt_rl,rt_rs
t_write: dw rt_wi,rt_wr,rt_wl,rt_ws
t_rel:  db 1                    ; what to look for, and for whole numbers
        dw rt_lt
        db 3
        dw rt_le
        db 2
        dw rt_eq
        db 5
        dw rt_ne
        db 6
        dw rt_ge
        db 4
        dw rt_gt
t_dot:  db T_LT,2,"LT",T_LE,2,"LE",T_EQ,2,"EQ",T_NE,2,"NE",T_GE,2,"GE",T_GT,2,"GT"
        db T_AND,3,"AND",T_OR,2,"OR",T_NOT,3,"NOT",T_EQV,3,"EQV",T_NEQV,4,"NEQV"
        db T_TRUE,4,"TRUE",T_FALSE,5,"FALSE"
m_zero: db 0
m_here: db "Here should be ",0
m_name2: db "a name",0
m_num:  db "a whole number",0
m_eol:  db "the end of the line",0
m_what: db "IMPLICIT NONE, so what is ",0
m_novar: db "This is no variable: ",0
m_needsub: db "Which one of ",0
m_many: db "Not that many dimensions: ",0
m_argdim: db "How large is ",0
m_nofun: db "This is no function: ",0
m_nosub: db "This is no SUBROUTINE: ",0
m_sayext: db "This needs EXTERNAL: ",0
m_noown: db "I can only pass on your own: ",0
m_sigcnt: db "Not the right number for ",0
m_sigtyp: db "Not the right types for ",0
m_nounit: db "I cannot find ",0
m_own:  db "Another name please, I have ",0
m_twice: db "There already is ",0
m_otherkind: db "It was called in another way: ",0
m_ftype: db "Another type than before: ",0
m_fchar: db "A function gives no text: ",0
m_comlong: db "This was shorter before: COMMON ",0
m_dovar: db "DO counts with an INTEGER, not ",0
s_odd:  call cerr
        db "This word cannot come first",0
