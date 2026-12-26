; ===========================================================================
;  The compiler. It reads the text once, from the first letter to the last,
;  and writes Z80 code straight away. The code comes behind the text. The
;  names grow down from GTOP, where the variables of the program will be: when
;  it runs, the names are not needed any more.
;
;  A name:   +0 the one before it  +2 what it is  +3 its type  +5 its value
;            +7 more  +8 more  +10 its length and its letters
;  A type:   +0 kind  +1 size  +3 first  +5 last (or, of an array, the types
;            of the index and of what is in it; of a record, its fields)
;            +7 the type it is a part of, or itself
; ===========================================================================
N_CONST equ 1
N_TYPE  equ 2
N_VAR   equ 3                   ; more: 0 global, 1 local, 2 a VAR parameter
N_PROC  equ 4                   ; value: the code; more: how many; and which
N_FUNC  equ 5
N_STD   equ 6                   ; value: what makes the code
N_STDF  equ 7
N_FIELD equ 8

Y_INT   equ 0
Y_CHAR  equ 1
Y_BOOL  equ 2
Y_ENUM  equ 3
Y_REAL  equ 4
Y_STR   equ 5
Y_ARRAY equ 6
Y_REC   equ 7

T_ID    equ 1
T_NUM   equ 2
T_REAL  equ 3
T_STR   equ 4
T_CHR   equ 5
T_ASG   equ 6
T_LE    equ 7
T_GE    equ 8
T_NE    equ 9
T_DD    equ 10

; Carry: a mistake. (msgp) says what, (aln) and (acol) where
compile: ld (asmsp),sp
        ld hl,0
        ld (stopat),hl
comp1:  ld (asmsp),sp
        ld hl,TXT
        ld (srcp),hl
        ld hl,SLINE
        ld (hl),0
        ld (lp),hl
        ld hl,-1
        ld (cline),hl
        inc hl
        ld (tline),hl
        ld (flags),hl
        ld (scope),hl
        xor a
        ld (tcol),a
        ld (infn),a
        ld hl,GTOP
        ld (symp),hl
        ld (gaddr),hl
        ld (scope),hl
        ld hl,t_std
        ld (chain),hl
        ld hl,(tend)
        inc hl
        ld (cp0),hl
        ld (codelo),hl
        call token
        call acc
        db K_PROGRAM
        jps nz,.noname
        call isid
        call token
        call acc
        db '('
        jps nz,.semi
.files: call isid
        call token
        call acc
        db ','
        jps z,.files
        call want
        db ')'
.semi:  call want
        db ';'
.noname: call ecall
        dw rt_start
        ld hl,0
        call eword
        call eword
        ld a,&C3
        call emit
        call eword
        call decls
        ld hl,(codelo)
        ld de,8
        add hl,de
        call here
        call wantb
        call block
        ld a,(tok)
        cp '.'
        jp nz,wantdot
        ld a,&C3
        call emit
        ld hl,rt_end
        call eword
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
        push hl
        ld hl,(cp0)
        ld bc,64
        add hl,bc
        ld b,h
        ld c,l
        inc b                   ; at least this much
        ex de,hl
        or a
        sbc hl,bc
        jp c,cfull
        dec b
        pop hl
        ld (hl),c
        inc hl
        ld (hl),b
        ld hl,(cp0)
        ld de,(codelo)
        ld (entry),de
        or a
        sbc hl,de
        ld (codelen),hl
        or a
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
wantdot: call want
        db '.'
; "What is NAME?"
cwhat:  ld de,MBUF
        ld hl,m_what
        call copyz
        ld hl,WORD
        ld a,(wlen)
        ld b,a
.w:     ld a,(hl)
        ld (de),a
        inc hl
        inc de
        djnz .w
        ld a,'?'
        ld (de),a
        inc de
        xor a
        ld (de),a
.m:     ld hl,MBUF
        ld (msgp),hl
        jps cabort
copyz:  ld a,(hl)
        ld (de),a
        inc hl
        or a
        ret z
        inc de
        jps copyz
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
        cp 128
        jps nc,.key
        cp T_ID
        ld hl,m_name2
        jps z,.t
        cp T_ASG
        ld hl,m_asg
        jps z,.t
        cp T_DD
        ld hl,m_dd
        jps z,.t
        ld (de),a
        inc de
        jps .end
.t:     call copyz
        jps cwhat.m
.key:   ld hl,t_kw
.k:     ld b,(hl)
        inc hl
        ld a,(hl)
        inc hl
        cp c
        jps z,.found
        ld a,b
        add a,l
        ld l,a
        jps nc,.k
        inc h
        jps .k
.found: ld a,(hl)
        ld (de),a
        inc hl
        inc de
        djnz .found
.end:   xor a
        ld (de),a
        jps cwhat.m
wantb:  call want
        db K_BEGIN
        ret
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

; ---- the next word, number or sign ----
token:  ld hl,(tline)
        ld (pline),hl
        ld hl,(lp)
.sp:    ld a,(hl)
        or a
        jps z,.line
        cp ' '
        jps nz,.go
        inc hl
        jps .sp
.line:  call sline
        jps nz,.sp
        xor a                   ; the end of the text
        ld (tok),a
        ret
.go:    ld (tstart),hl
        ex de,hl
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
        cp '{'
        jps z,.note
        cp '&'
        jp z,.hex
        ld c,a
        inc hl
        ld b,(hl)               ; two signs that are one?
        cp '('
        jps nz,.two
        ld a,b
        cp '*'
        jps z,.note2
.two:   push hl
        ld hl,t_two
.t:     ld a,(hl)
        inc hl
        or a
        jps z,.one
        cp c
        ld a,(hl)
        inc hl
        ld e,(hl)
        inc hl
        jps nz,.t
        cp b
        jps nz,.t
        pop hl
        inc hl
        ld a,e
        jps .set
.one:   pop hl
        ld a,c
        cp 128
        jps nc,.odd
        cp ' '
        jps nc,.set
.odd:   call cerr
        db "That is no Pascal",0
.set:   ld (lp),hl
        ld (tok),a
        ret
.note:  inc hl
        ld a,(hl)
        or a
        call z,.more
        cp '}'
        jps nz,.note
        inc hl
        jp .sp
.note2: inc hl
.n:     ld a,(hl)
        or a
        call z,.more
        inc hl
        cp '*'
        jps nz,.n
        ld a,(hl)
        cp ')'
        jps nz,.n
        inc hl
        jp .sp
.more:  call sline
        dec hl
        ld a,' '
        ret nz
        call cerr
        db "This note has no end",0
.word:  ld de,WORD
        call collect
        ld a,b
        ld (wlen),a
        ld (lp),hl
        ld hl,WORD
        call keyword
        jps nz,.kw
        ld a,T_ID
.kw:    ld (tok),a
        ret
.hex:   inc hl
        ex de,hl
        ld hl,0
        ld b,h
.h:     ld a,(de)
        call upper
        sub '0'
        cp 10
        jps c,.hd
        sub 7
        cp 10
        jps c,.hend
        cp 16
        jps nc,.hend
.hd:    ld c,a
        ld a,h
        cp 16
        jps nc,.big
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        ld a,l
        or c
        ld l,a
        inc b
        inc de
        jps .h
.hend:  ld a,b
        or a
        jps z,.odd
.int:   ld (numv),hl
        ex de,hl
        ld a,T_NUM
        jps .set
.big:   call cerr
        db "Number too big",0
.num:   push hl                 ; is there a point or an E in it?
.d:     inc hl
        ld a,(hl)
        call digit
        jps c,.d
        cp '.'
        jps nz,.e
        inc hl
        ld a,(hl)
        call digit
        jps c,.real
.whole: pop de
        ld hl,0
.w:     ld a,(de)
        call digit
        jps nc,.int
        inc de
        sub '0'
        push de
        ld d,h
        ld e,l
        push af
        ld a,h
        cp 13
        jps nc,.big
        pop af
        add hl,hl
        add hl,hl
        add hl,de
        add hl,hl
        ld e,a
        ld d,0
        add hl,de
        pop de
        bit 7,h
        jps nz,.big
        jps .w
.e:     and &DF
        cp 'E'
        jps nz,.whole
        inc hl
        ld a,(hl)
        cp '+'
        jps z,.sg
        cp '-'
        jps nz,.sg1
.sg:    inc hl
.sg1:   ld a,(hl)
        call digit
        jps nc,.whole
.real:  pop ix
        call read_number
        ld a,(VTYPE)
        or a
        call z,fa_from_int
        ld hl,numr
        call fa_store
        push ix
        pop hl
        ld a,T_REAL
        jp .set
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
        dec a
        ld a,T_STR
        jp nz,.set
        ld a,(STRB+1)
        ld (numv),a
        xor a
        ld (numv+1),a
        ld a,T_CHR
        jp .set
; the next line in SLINE. Z: there is none
sline:  ld hl,(srcp)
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
        or 1
        ret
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
; NZ: the word of B letters at HL is the reserved word A
keyword: ex de,hl
        ld hl,t_kw
.l:     ld a,(hl)
        or a
        ret z
        inc hl
        ld c,(hl)
        inc hl
        cp b
        jps nz,.no
        push af
        call same
        jps z,.yes
        pop af
.no:    add a,l
        ld l,a
        jps nc,.l
        inc h
        jps .l
.yes:   pop af
        ld a,c
        or a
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

; ---- names ----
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
; HL = the name in WORD, or it is a mistake
lookup: call find
        ret nz
        jp cwhat
find:   ld hl,(chain)
find1:  ld a,(wlen)
        ld b,a
        ld de,WORD
.l:     ld a,h                  ; Z: not there
        or l
        ret z
        push hl
        ld a,l
        add a,10
        ld l,a
        jps nc,.i
        inc h
.i:     ld a,(hl)
        cp b
        jps nz,.no
        inc hl
        call same
        jps nz,.no
        pop hl
        or 1
        ret
.no:    pop hl
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        jps .l
; A new name, from WORD, of kind A; HL = it, and it is the first of the chain
newname: push af
        call isid
        call find
        jps z,.new
        ld de,TXT               ; one of our own?
        or a
        sbc hl,de
        add hl,de
        jps c,.new
        ld de,(scope)
        or a
        sbc hl,de
        jps nc,.new
        call cerr
        db "There is one with that name already",0
.new:   ld a,(wlen)
        ld c,a
        ld b,0
        push bc
        ld hl,11
        add hl,bc
        ld b,h
        ld c,l
        call alloc
        push hl
        ld de,(chain)
        ld (hl),e
        inc hl
        ld (hl),d
        inc hl
        pop de
        ld (chain),de
        pop bc
        pop af
        ld (hl),a
        inc hl
        push de
        push bc
        ld b,7
.z:     ld (hl),0
        inc hl
        djnz .z
        pop bc
        ld (hl),c
        inc hl
        ex de,hl
        ld hl,WORD
        ldir
        pop hl
        ret
; names of kind A with commas between them: (idn) = how many
names:  ld b,0
.l:     push af
        push bc
        call newname
        call token
        pop bc
        inc b
        push bc
        call acc
        db ','
        pop bc
        jps nz,.end
        pop af
        jps .l
.end:   pop af
        ld a,b
        ld (idn),a
        ret
; what is in name or type HL at +7, +5, +3. Keeps BC and DE
at7:    inc hl
        inc hl
at5:    inc hl
        inc hl
at3:    inc hl
        inc hl
        inc hl
ind:    ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        ret
; A = the kind of type HL. Keeps HL
kindof: ld a,(hl)
        ret
size:   inc hl                  ; HL = its size
        jps ind
; HL = the type it is a part of
base:   jps at7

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
        ld hl,(pline)           ; this is where the program stopped
        ld (tline),hl
        xor a
        ld (tcol),a
        call cerr
        db 0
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
; LD or the like with IX: op A, and offset L
eix:    push af
        ld a,&DD
        call emit
        pop af
        call emit
        ld a,l
        jps emit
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

; ---- constants ----
; (cval), and HL = its type
const:  call acc
        db '-'
        jps z,.neg
        call acc
        db '+'
        jps z,.num
.any:   ld a,(tok)
        ld hl,(numv)
        cp T_NUM
        ld de,y_int
        jps z,.set
        cp T_CHR
        ld de,y_char
        jps z,.set
        cp T_REAL
        jps z,.real
        cp T_STR
        jps z,.str
        cp T_ID
        jps nz,.no
        call lookup
        inc hl
        inc hl
        ld a,(hl)
        cp N_CONST
        jps nz,.no
        inc hl
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        call ind
.set:   ld (cval),hl
        push de
        call token
        pop hl
        ret
.no:    call cerr
        db "That has to be a constant",0
.real:  ld bc,5
        call alloc
        push hl
        ex de,hl
        ld hl,numr
        ld bc,5
        ldir
        pop hl
        ld de,y_real
        jps .set
.str:   ld a,(STRB)
        inc a
        ld c,a
        ld b,0
        push bc
        call alloc
        pop bc
        push hl
        ex de,hl
        ld hl,STRB
        ldir
        pop hl
        ld de,y_str
        jps .set
.neg:   call .num
        ld a,(hl)
        or a
        jps nz,.nr
        push hl
        ld hl,(cval)
        call neg_hl
        ld (cval),hl
        pop hl
        ret
.nr:    push hl
        ld hl,(cval)
        call fa_load
        call fa_neg
        ld bc,5
        call alloc
        ld (cval),hl
        call fa_store
        pop hl
        ret
.num:   call .any
        ld a,(hl)
        cp Y_INT
        ret z
        cp Y_REAL
        ret z
        jp cmatch

; ---- types ----
; HL = a type
type:   call acc
        db K_ARRAY
        jp z,.array
        call acc
        db K_RECORD
        jp z,.record
        call acc
        db '('
        jp z,.enum
        ld a,(tok)
        cp T_ID
        jps nz,.part
        call lookup
        push hl
        inc hl
        inc hl
        ld a,(hl)
        pop hl
        cp N_TYPE
        jps nz,.part
        call at3
        push hl
        call token
        pop hl
        ret
.part:  call const              ; from .. to
        push hl
        ld hl,(cval)
        push hl
        call want
        db T_DD
        call const
        pop bc
        pop de
        push hl
        or a
        sbc hl,de
        jp nz,cmatch
        ld a,(de)
        cp Y_REAL
        jp nc,cmatch
        push bc
        ld hl,(cval)
        ld d,b
        ld e,c
        call scmp
        jps c,.wrong
        ld bc,9
        call alloc
        pop bc
        pop de
        push hl
        ld a,(de)
        ld (hl),a
        inc hl
        inc de
        ld a,(de)
        ld (hl),a               ; as big as the whole type
        inc hl
        ld (hl),0
        inc hl
        ld (hl),c
        inc hl
        ld (hl),b
        inc hl
        ld bc,(cval)
        ld (hl),c
        inc hl
        ld (hl),b
        inc hl
        dec de
        ld (hl),e
        inc hl
        ld (hl),d
        pop hl
        ret
.wrong: call cerr
        db "The first is more than the last",0
.enum:  ld bc,9
        call alloc
        push hl
        ld (hl),Y_ENUM
        inc hl
        ld (hl),1
        inc hl
        xor a
        ld b,3
.ez:    ld (hl),a
        inc hl
        djnz .ez
        inc hl
        ld (hl),a
        pop de
        push de
        inc hl
        ld (hl),e
        inc hl
        ld (hl),d
        ld bc,0
.el:    push bc
        ld a,N_CONST
        call newname
        pop bc
        pop de
        push de
        inc hl
        inc hl
        inc hl
        ld (hl),e
        inc hl
        ld (hl),d
        inc hl
        ld (hl),c
        ld hl,5                 ; the last one so far
        add hl,de
        ld (hl),c
        inc c
        jp z,cfull
        push bc
        call token
        call acc
        db ','
        pop bc
        jps z,.el
        call want
        db ')'
        pop hl
        ret
.array: call want
        db '['
.index: call type               ; one index, and what comes behind it
        ld a,(hl)
        cp Y_REAL
        jp nc,cmatch
        push hl
        call acc
        db ','
        jps nz,.last
        call .index
        jps .make
.last:  call acc
        db ']'
        jp nz,wantsq
        call want
        db K_OF
        call type
.make:  push hl                 ; index, what is in it
        ld bc,9
        call alloc
        pop de
        pop bc
        push hl
        ld (hl),Y_ARRAY
        inc hl
        inc hl
        inc hl
        ld (hl),c
        inc hl
        ld (hl),b
        inc hl
        ld (hl),e
        inc hl
        ld (hl),d
        pop hl
        push hl
        push de
        push bc
        ld bc,7
        ex de,hl
        ld h,d
        ld l,e
        add hl,bc
        ld (hl),e
        inc hl
        ld (hl),d
        pop hl
        call count              ; how many
        jp z,cfull
        ex (sp),hl
        call size
        pop de
        call big
        ex de,hl
        pop hl
        push hl
        inc hl
        ld (hl),e
        inc hl
        ld (hl),d
        pop hl
        ret
.record: ld hl,0
        push hl                 ; its fields
        push hl                 ; its size
.r:     ld a,(tok)
        cp K_END
        jps z,.rend
        ld hl,(chain)           ; the names of the fields are a chain of their own
        pop bc
        pop de
        push hl
        push bc
        ld (chain),de
        ld hl,(scope)
        push hl
        ld hl,GTOP
        ld (scope),hl
        ld a,N_FIELD
        call names
        pop hl
        ld (scope),hl
        pop bc
        pop de
        ld hl,(chain)
        ld (chain),de
        push hl
        push bc
        ld a,(idn)
        push af
        call want
        db ':'
        call type
        pop af
        pop de                  ; so far
        pop ix
        push ix
        push af
        push hl
        call size
        ex de,hl                ; DE = the size of one, HL = so far
        pop bc
        pop af
.f:     ld (ix+3),c
        ld (ix+4),b
        ld (ix+5),l
        ld (ix+6),h
        add hl,de
        push hl
        ld l,(ix+0)
        ld h,(ix+1)
        push hl
        pop ix
        pop hl
        dec a
        jps nz,.f
        push hl
        call acc
        db ';'
        jps z,.r
.rend:  call want
        db K_END
        ld bc,9
        call alloc
        pop de
        pop bc
        push hl
        ld (hl),Y_REC
        inc hl
        ld (hl),e
        inc hl
        ld (hl),d
        inc hl
        ld (hl),c
        inc hl
        ld (hl),b
        inc hl
        inc hl
        inc hl
        pop de
        ld (hl),e
        inc hl
        ld (hl),d
        ex de,hl
        ret
wantsq: call want
        db ']'
; HL = how many values type HL has. Z: far too many
count:  push hl
        call at5
        ex (sp),hl
        call at3
        ex de,hl
        pop hl
        or a
        sbc hl,de
        inc hl
        ld a,h
        or l
        ret
; HL = HL x DE, or it does not fit
big:    ld b,h
        ld c,l
        ld hl,0
.l:     add hl,de
        jp c,cfull
        dec bc
        ld a,b
        or c
        jps nz,.l
        ret

; ---- CONST, TYPE, VAR, PROCEDURE ----
decls:  call acc
        db K_CONST
        jps z,.const
        call acc
        db K_TYPE
        jps z,.type
        call acc
        db K_VAR
        jps z,.var
        ld a,(tok)
        cp K_PROCEDURE
        jps z,.proc
        cp K_FUNCTION
        ret nz
.proc:  call proc
        jps decls
.const: ld a,N_CONST
        call newname
        push hl
        call token
        call want
        db '='
        call const
        ex de,hl
        ld bc,(cval)
        jps .put
.type:  ld a,N_TYPE
        call newname
        push hl
        call token
        call want
        db '='
        call type
        ex de,hl
.put:   pop hl
        inc hl
        inc hl
        ld a,(hl)
        push af
        inc hl
        ld (hl),e
        inc hl
        ld (hl),d
        inc hl
        ld (hl),c
        inc hl
        ld (hl),b
        call want
        db ';'
        pop af
        ld b,a
        ld a,(tok)
        cp T_ID
        jps nz,decls
        ld a,b
        cp N_CONST
        jps z,.const
        jps .type
.var:   ld a,N_VAR
        call names
        ld hl,(chain)
        push hl
        ld a,(idn)
        push af
        call want
        db ':'
        call type
        pop af
        pop ix
        ld b,a
        push hl
        call size
        ex de,hl
        pop hl
.v:     push bc
        ld (ix+3),l
        ld (ix+4),h
        push hl
        ld a,(infn)
        or a
        jps nz,.loc
        ld hl,(gaddr)
        or a
        sbc hl,de
        jp c,cfull
        ld (gaddr),hl
        jps .at
.loc:   ld (ix+7),1
        ld hl,0                 ; (place) finds them room
.at:    ld (ix+5),l
        ld (ix+6),h
        ld l,(ix+0)
        ld h,(ix+1)
        push hl
        pop ix
        pop hl
        pop bc
        dec b
        jps nz,.v
        call want
        db ';'
        ld a,(tok)
        cp T_ID
        jps z,.var
        jp decls

proc:   ld a,(infn)
        or a
        jps z,.ok
        call cerr
        db "Not inside another one",0
.ok:    ld a,(tok)
        sub K_PROCEDURE
        ld a,N_PROC
        jps z,.p
        inc a
.p:     push af
        call token
        pop af
        push af
        call newname
        ld (curpf),hl
        ld de,5
        add hl,de
        ld de,(cp0)
        ld (hl),e
        inc hl
        ld (hl),d
        call token
        ld a,1
        ld (infn),a
        ld hl,(symp)
        ld (scope),hl
        ld hl,0
        ld (lofs),hl
        ld (args),hl
        xor a
        ld (nargs),a
        call acc
        db '('
        jps nz,.nopar
.g:     call acc                ; some parameters of one type
        db K_VAR
        ld a,2
        jps z,.gv
        dec a
.gv:    push af
        ld a,N_VAR
        call names
        ld hl,(chain)
        push hl
        ld a,(idn)
        push af
        call want
        db ':'
        call isid
        call type
        pop af
        pop ix
        pop bc                  ; B = 1 or 2
        ld c,a
.gl:    ld (ix+3),l
        ld (ix+4),h
        ld (ix+7),b
        ld a,b
        dec a
        jps nz,.gn
        ld a,(hl)
        cp Y_ARRAY
        jps c,.gn
        call cerr
        db "An array or record needs VAR here",0
.gn:    ld e,(ix+0)
        ld d,(ix+1)
        push de
        pop ix
        ld a,(nargs)
        inc a
        ld (nargs),a
        dec c
        jps nz,.gl
        call acc
        db ';'
        jps z,.g
        call want
        db ')'
; where they are in the frame, from the last one on, and a list of them
.nopar: ld a,(nargs)
        ld ix,(curpf)
        ld (ix+7),a
        or a
        jps z,.nolist
        ld l,a
        ld h,0
        add hl,hl
        ld b,h
        ld c,l
        push bc
        call alloc
        ld (ix+8),l
        ld (ix+9),h
        pop bc
        add hl,bc
        ld ix,(chain)
        ld de,4                 ; behind the old IX and the way back
        ld a,(nargs)
        ld b,a
.o:     dec hl
        ld (tmp),ix
        ld a,(tmp+1)
        ld (hl),a
        dec hl
        ld a,(tmp)
        ld (hl),a
        ld (ix+5),e
        ld (ix+6),d
        push hl
        ld l,(ix+3)
        ld h,(ix+4)
        ld a,(ix+7)
        cp 2
        ld a,2
        jps z,.o2
        ld a,(hl)
        cp Y_REAL
        ld a,2
        jps nz,.o2
        ld a,6
.o2:    add a,e
        ld e,a
        jps nc,.o3
        inc d
.o3:    ld l,(ix+0)
        ld h,(ix+1)
        push hl
        pop ix
        pop hl
        djnz .o
        ld hl,-4
        add hl,de
        ld (args),hl
.nolist:
        pop af
        cp N_FUNC
        jps nz,.head
        call want
        db ':'
        call isid
        call type
        ld a,(hl)
        cp Y_STR
        jp nc,cmatch
        ld ix,(curpf)
        ld (ix+3),l
        ld (ix+4),h
        call size
        ex de,hl
        ld hl,0
        or a
        sbc hl,de
        ld (lofs),hl
        ld (curres),hl
.head:  ld hl,(symp)            ; up to here it stays
        ld (kept),hl
        call want
        db ';'
        call decls
        call place
        call wantb
        ld hl,(lofs)
        res 0,l
        call e01
        call ecall
        dw rt_enter
        call block
        call want
        db ';'
        ld ix,(curpf)
        ld a,(ix+2)
        cp N_FUNC
        jps nz,.leave
        call resvar
        call load
.leave: ld hl,(args)
        call e01
        ld a,&C3
        call emit
        ld hl,rt_leave
        call eword
        ld hl,(curpf)
        ld (chain),hl
        ld hl,(kept)
        ld (symp),hl
        ld hl,GTOP
        ld (scope),hl
        xor a
        ld (infn),a
        ret
; The variables of a procedure get their room: the small ones first, so that
; they are near IX
place:  ld c,0
.pass:  ld hl,(chain)
.l:     ld de,(curpf)
        push hl
        or a
        sbc hl,de
        pop hl
        jps z,.end
        push hl
        pop ix
        ld a,(ix+2)
        cp N_VAR
        jps nz,.next
        ld a,(ix+5)
        or (ix+6)
        jps nz,.next             ; (a parameter, or it has its room)
        ld l,(ix+3)
        ld h,(ix+4)
        ld a,(hl)
        cp Y_ARRAY
        jps c,.small
        ld a,c
        or a
        jps z,.next
.small: call size
        ex de,hl
        ld hl,(lofs)
        or a
        sbc hl,de
        ld (lofs),hl
        jp p,cfull
        ld (ix+5),l
        ld (ix+6),h
.next:  ld l,(ix+0)
        ld h,(ix+1)
        jps .l
.end:   inc c
        bit 1,c
        jps z,.pass
        ret
; where the answer of the function is kept
resvar: ld ix,(curpf)
        ld l,(ix+3)
        ld h,(ix+4)
        ld (ety),hl
        ld hl,(curres)
        ld (voff),hl
        ld a,1
        ld (vmode),a
        ret

; ---- variables ----
; Name HL is a variable, and we are behind it. (vmode) 0: it is at (voff),
; 1: at IX + (voff), 2: HL of the program is where it is. (ety) = its type
desig:  push hl
        call at3
        ld (ety),hl
        pop hl
        push hl
        call at5
        ld (voff),hl
        pop hl
        ld de,7
        add hl,de
        ld a,(hl)
        ld (vmode),a
        cp 2
        jps nz,.more
        ld hl,(voff)            ; a VAR parameter
        call ldix
.more:  ld a,(tok)
        cp '['
        jps z,.index
        cp '.'
        ret nz
        ld hl,(ety)
        ld a,(hl)
        cp Y_REC
        jps nz,.nofield
        call token
        call isid
        ld hl,(ety)
        call at3
        call find1
        jps nz,.field
.nofield: call cerr
        db "There is no such field",0
.field: push hl
        call at3
        ld (ety),hl
        pop hl
        call at5
        push hl
        call token
        pop hl
        ld a,(vmode)
        cp 2
        jps z,.f2
        ld de,(voff)
        add hl,de
        ld (voff),hl
        jps .more
.f2:    ld a,h
        or l
        jps z,.more
        call e11
        ld a,&19
        call emit
        jps .more
.index: ld hl,(ety)
        ld a,(hl)
        cp Y_ARRAY
        jps z,.arr
        call cerr
        db "That is not an array",0
.arr:   push hl
        ld a,(vmode)
        cp 2
        ld a,&E5
        call z,emit
        ld hl,(voff)
        push hl
        ld a,(vmode)
        push af
        call token
        call expr
        pop af
        ld (vmode),a
        pop hl
        ld (voff),hl
        pop hl
        push hl
        call at3                ; the type of the index
        push hl
        ld de,(ety)
        call samet
        pop hl
        push hl
        call at3
        call e11
        pop hl
        call count
        call e01
        call ecall
        dw rt_idx
        pop hl
        call at5
        ld (ety),hl
        call size
        dec hl
        ld a,h
        or a
        jps nz,.mul
        ld a,l
        or a
        jps z,.one
        dec a
        jps nz,.mul
        ld a,&29
        call emit
        jps .one
.mul:   inc hl
        call e11
        call ecall
        dw rt_mul
.one:   ld a,(vmode)
        cp 2
        jps z,.base2
        ld hl,(voff)
        call e11
        ld a,&19
        call emit
        ld a,(vmode)
        or a
        jps z,.now
        call emits
        db 4,&DD,&E5,&D1,&19
        jps .now
.base2: call emits
        db 2,&D1,&19
.now:   ld a,2
        ld (vmode),a
        ld a,(tok)
        cp ','
        jps z,.index
        call want
        db ']'
        jp .more
; LD HL,(IX + HL)
ldix:   ld a,&6E
        push hl
        call eix
        pop hl
        inc l
        ld a,&66
        jps eix
; is it near enough to IX? If not, it is mode 2
near:   ld a,(vmode)
        dec a
        ret nz
        ld hl,(voff)
        ld de,128
        add hl,de
        ld a,h
        or a
        jps nz,toaddr
        ld a,l
        cp 250
        ret c
; HL of the program = where the variable is
toaddr: ld a,(vmode)
        cp 2
        ret z
        ld hl,(voff)
        or a
        jps nz,.ix
        call e21
        jps .ok
.ix:    call emits
        db 3,&DD,&E5,&E1
        call e11
        ld a,&19
        call emit
.ok:    ld a,2
        ld (vmode),a
        ret
; A = the size of what is in (ety), 0 for an array or a record
class:  ld hl,(ety)
        ld a,(hl)
        cp Y_STR
        ld a,0
        ret nc
        inc hl
        ld a,(hl)
        ret
; fetch it: to HL or FA
load:   call near
        call class
        or a
        jps z,toaddr
        cp 5
        jps z,.real
        ld c,a
        ld a,(vmode)
        ld hl,(voff)
        dec a
        jps z,.loc
        dec a
        jps z,.ptr
        ld a,&2A
        push bc
        call emit
        call eword
        pop bc
        dec c
        ret nz
.byte:  call emits
        db 2,&26,0
        ret
.loc:   dec c
        jps nz,ldix
        ld a,&6E
        call eix
        jps .byte
.ptr:   dec c
        jps z,.p1
        call emits
        db 4,&7E,&23,&66,&6F
        ret
.p1:    ld a,&6E
        call emit
        jps .byte
.real:  call toaddr
        call ecall
        dw fa_load
        ret

; ---- expressions ----
; the type of what comes in (ety)
expr:   ld hl,65536-STACK+600      ; too many brackets?
        add hl,sp
        jps c,.ok
        call cerr
        db "That is too deep for me",0
.ok:    call simple
        ld a,(tok)
        cp K_IN
        jp z,inset
        ld hl,t_rel
        ld b,6
.r:     cp (hl)
        jps z,.rel
        inc hl
        inc hl
        inc hl
        inc hl
        djnz .r
        ret
.rel:   inc hl
        push hl
        call lside
        push de
        push hl
        call simple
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
        ld e,(hl)
        inc hl
        ld d,(hl)
        ld a,&CD
        call emit
        ex de,hl
        call eword
isbool: ld hl,(cp0)             ; and the flags are right too
        ld (flags),hl
        ld hl,y_bool
        ld (ety),hl
        ret
; before the right one: put the left one away. DE = its type, HL = where
lside:  call token
        ld hl,(ety)
        ld a,(hl)
        cp Y_STR
        jp nc,cmatch
        push hl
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
join:   push hl
        ld hl,(ety)
        ld a,(hl)
        cp Y_REAL
        jps z,.rr
        ld a,(de)
        cp Y_REAL
        jps z,.ri
        push de
        call base
        ex (sp),hl
        call base
        ld (ety),hl
        pop de
        or a
        sbc hl,de
        jp nz,cmatch
        pop hl
        call getde
        or a
        ret
.ri:    ld a,(hl)
        or a
        jp nz,cmatch
        call ecall
        dw fa_from_int
        jps .pop
.rr:    ld a,(de)
        cp Y_REAL
        jps z,.pop
        or a
        jp nz,cmatch
        call ecall
        dw rt_popi
        jps .r
.pop:   call ecall
        dw rt_popl
.r:     ld hl,y_real
        ld (ety),hl
        pop hl
        scf
        ret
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
        jps nz,.n3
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
.n3:    cp 5
        jps nz,.n5
        ld a,(hl)
        cp &2A
        jps z,.byte
        cp &DD
        jps nz,.long
        inc hl
        inc hl
        inc hl
        ld a,(hl)
        cp &26
        jps nz,.long
        ld (hl),&16
        jps .ix
.byte:  inc hl
        inc hl
        inc hl
        ld a,(hl)
        cp &26
        jps nz,.long
        ld (hl),&16
        dec hl
        dec hl
        dec hl
        jps .mem
.n5:    cp 6
        jps nz,.long
        ld a,(hl)
        cp &DD
        jps nz,.long
        inc hl
        ld a,(hl)
        cp &6E
        jps nz,.long
        inc hl
        inc hl
        inc hl
        ld a,(hl)
        cp &66
        jps nz,.long
        ld (hl),&56
.ix:    pop hl
        push hl
        inc hl
        inc hl
        ld (hl),&5E
        dec hl
        ld c,&DD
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
; (ety) has to be whole
isint:  ld hl,(ety)
isint1: ld a,(hl)
        or a
        ret z
        jp cmatch
isb:    ld hl,(ety)
        ld a,(hl)
        cp Y_BOOL
        ret z
        jp cmatch

simple: ld a,(tok)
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
        pop de
        ld hl,(ety)
        ld a,(hl)
        cp Y_REAL
        jps z,.nr
        call isint1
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
        jps z,.op
        cp K_OR
        ret nz
.op:    push af
        call lside
        push de
        push hl
        call term
        pop hl
        pop de
        call join
        jps c,.real
        pop af
        cp K_OR
        jps z,.or
        push af
        call isint
        pop af
        cp '+'
        jps nz,.sub
        ld a,&19
        call emit
        jps .more
.sub:   call emits
        db 3,&B7,&ED,&52
        jps .more
.or:    call isb
        call emits
        db 3,&7D,&B3,&6F
        call isbool
        jps .more
.real:  pop af
        cp '+'
        jps nz,.rs
        call ecall
        dw fadd
        jps .more
.rs:    cp '-'
        jp nz,cmatch
        call ecall
        dw fsub
        jps .more

term:   call factor
.more:  ld a,(tok)
        cp '*'
        jps z,.op
        cp '/'
        jps z,.op
        cp K_DIV
        jps z,.op
        cp K_MOD
        jps z,.op
        cp K_AND
        ret nz
.op:    push af
        call lside
        push de
        push hl
        call factor
        pop hl
        pop de
        call join
        jps c,.real
        pop af
        cp K_AND
        jps z,.and
        push af
        call isint
        pop af
        ld hl,rt_mul
        cp '*'
        jps z,.c
        ld hl,rt_div
        cp K_DIV
        jps z,.c
        ld hl,rt_mod
        cp K_MOD
        jps z,.c
        call ecall
        dw rt_two
        ld hl,y_real
        ld (ety),hl
        ld hl,fdiv
.c:     ld a,&CD
        call emit
        call eword
        jps .more
.and:   call isb
        call emits
        db 3,&7D,&A3,&6F
        call isbool
        jps .more
.real:  pop af
        ld hl,fmul
        cp '*'
        jps z,.c
        ld hl,fdiv
        cp '/'
        jps z,.c
        jp cmatch

factor: ld a,(tok)
        ld de,y_int
        cp T_NUM
        jps z,.num
        ld de,y_char
        cp T_CHR
        jps z,.num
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
        call acc
        db K_NOT
        jps z,.not
        call cerr
        db "Here a value should come",0
.num:   ld hl,(numv)
.int:   ld (ety),de
        call e21
        jp token
.real:  ld de,y_real
        ld (ety),de
        call ecall
        dw rt_rlit
        ld b,5
        jps .copy
.str:   ld de,y_str
        ld (ety),de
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
.not:   call factor
        call isb
        call emits
        db 4,&7D,&EE,1,&6F
        jp isbool
.id:    call lookup
        push hl
        inc hl
        inc hl
        ld a,(hl)
        pop hl
        cp N_CONST
        jps z,.const
        cp N_VAR
        jps z,.var
        cp N_FUNC
        jp z,callit
        cp N_STDF
        jp z,stdf
        call cerr
        db "That has no value",0
.var:   push hl
        call token
        pop hl
        call desig
        jp load
.const: push hl
        call at3
        ex de,hl
        pop hl
        call at5
        ld a,(de)
        cp Y_REAL
        jps z,.real
        cp Y_STR
        jps z,.str
        jps .int

; x IN [1, 3..5]
inset:  call token
        call want
        db '['
        ld hl,(ety)
        ld a,(hl)
        cp Y_REAL
        jp nc,cmatch
        ld hl,0
.l:     push hl
        call case1
        pop hl
        ld a,&CA
        call elink
        push hl
        call acc
        db ','
        pop hl
        jps z,.l
        push hl
        call want
        db ']'
        call emits
        db 5,&21,0,0,&18,3
        pop hl
        call heres
        call emits
        db 5,&21,1,0,&7D,&B7
        jp isbool
; One constant, or from .. to: code that says Z if HL is that. Keeps HL
case1:  ld hl,(ety)
        push hl
        call const
        pop de
        push de
        call samet
        ld hl,(cval)
        push hl
        call acc
        db T_DD
        jps z,.range
        pop hl
        call e11
        call emits
        db 4,&B7,&ED,&52,&19
        pop hl
        ld (ety),hl
        ret
.range: call const
        pop bc
        pop de
        push de
        push bc
        call samet
        pop hl
        push hl
        call e11
        pop de
        ld hl,(cval)
        call scmp
        jp c,cmatch
        ld hl,(cval)
        or a
        sbc hl,de
        inc hl
        call e01
        call ecall
        dw rt_in
        pop hl
        ld (ety),hl
        ret

; The value of type (ety) has to go to something of type DE
fit:    ld hl,(ety)
        or a
        sbc hl,de
        ret z
        push de
        ld hl,(ety)
        call base
        ex de,hl
        pop hl
        push hl
        push de
        call base
        pop de
        or a
        sbc hl,de
        jps z,.same
        pop hl
        ld a,(hl)
        cp Y_REAL
        jp nz,cmatch
        ld a,(de)
        or a
        jp nz,cmatch
        call ecall
        dw fa_from_int
        ret
.same:  pop hl                  ; is it a part of its type? Then it must be in it
        ld a,(hl)
        cp Y_REAL
        ret nc
        push hl
        call base
        pop de
        or a
        sbc hl,de
        ret z
        push de
        ld h,d
        ld l,e
        call at3
        call e11
        pop hl
        call count
        call e01
        call ecall
        dw rt_rng
        ret

; ---- calling ----
; Procedure or function HL, and we are at its name
callit: push hl
        call token
        pop ix
        push ix
        ld b,(ix+7)
        ld l,(ix+8)
        ld h,(ix+9)
        ld a,b
        or a
        jps z,.go
        push bc
        push hl
        call want
        db '('
        pop hl
        pop bc
.a:     push bc
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        push hl
        call .arg
        pop hl
        pop bc
        dec b
        jps z,.last
        push bc
        push hl
        call want
        db ','
        pop hl
        pop bc
        jps .a
.last:  call want
        db ')'
.go:    pop hl
        push hl
        call at5
        ld a,&CD
        call emit
        call eword
        pop hl
        call at3
        ld (ety),hl
        ret
.arg:   push de                 ; the parameter
        ld hl,7
        add hl,de
        ld a,(hl)
        cp 2
        jps z,.var
        call expr
        pop hl
        call at3
        push hl
        ex de,hl
        call fit
        pop hl
        ld a,(hl)
        cp Y_REAL
        jps z,.r
        ld a,&E5
        jp emit
.r:     call ecall
        dw rt_pushr
        ret
.var:   call variable
        call toaddr
        ld a,&E5
        call emit
        pop hl
        call at3
        ld de,(ety)
; types HL and DE have to be the same, or parts of the same
samet:  push de
        call base
        ex (sp),hl
        call base
        pop de
        or a
        sbc hl,de
        ret z
        jp cmatch
; a variable has to come
variable: ld a,(tok)
        cp T_ID
        jps nz,.no
        call lookup
        push hl
        inc hl
        inc hl
        ld a,(hl)
        cp N_VAR
        jps nz,.no
        call token
        pop hl
        jp desig
.no:    call cerr
        db "Here a variable should come",0

; Functions of the language: +7 = 0 nothing in brackets, 1 a whole number,
; 2 a real one, 3 anything that can be counted, 4 a number of either kind (then
; +8 is for the whole one), 5 like 3, and the answer is of the same type
stdf:   push hl
        call token
        pop ix
        push ix
        ld a,(ix+7)
        or a
        jps z,.go
        push af
        call want
        db '('
        call expr
        call want
        db ')'
        pop af
        ld hl,(ety)
        dec a
        jps z,.int
        dec a
        jps z,.real
        dec a
        jps z,.ord
        dec a
        jps z,.num
.ord5:  ld a,(hl)
        cp Y_REAL
        jp nc,cmatch
        pop hl
        ld de,(ety)
        push de
        call .code
        pop hl
        call base
        ld (ety),hl
        ret
.int:   call isint1
        jps .go
.ord:   ld a,(hl)
        cp Y_REAL
        jp nc,cmatch
        jps .go
.real:  ld de,y_real
        call fit
        jps .go
.num:   ld a,(hl)
        cp Y_REAL
        jps z,.go
        call isint1
        pop hl
        ld de,3
        add hl,de
        call .code
        ld hl,y_int
        ld (ety),hl
        ret
.go:    pop hl
        push hl
        call .code
        pop hl
        call at3
        ld (ety),hl
        ret
.code:  call at5
        ld a,h
        or l
        ret z                   ; (ORD does nothing at all)
        ld a,&CD
        call emit
        jp eword

; ---- statements ----
block:  call statement          ; up to END, and that too
        call acc
        db ';'
        jps z,block
        call want
        db K_END
        ret

statement:
        ld hl,65536-STACK+600
        add hl,sp
        jp nc,expr
        ld a,(tok)
        cp T_ID
        jps z,.id
        ld hl,t_state
        ld b,6
.l:     cp (hl)
        inc hl
        jps z,.go
        inc hl
        inc hl
        djnz .l
        cp ';'
        ret z
        cp K_END
        ret z
        cp K_ELSE
        ret z
        cp K_UNTIL
        ret z
        call cerr
        db "I do not know what to do with this",0
.go:    call ind
        push hl
        call token
        ret
.id:    call lookup
        push hl
        inc hl
        inc hl
        ld a,(hl)
        pop hl
        cp N_PROC
        jp z,callit
        cp N_STD
        jps z,.std
        cp N_VAR
        jps z,.var
        cp N_FUNC
        jps z,.res
        call cerr
        db "That is not something to do",0
.std:   push hl
        call token
        pop hl
        push hl
        call at5
        pop ix
        jp (hl)
.res:   ld de,(curpf)
        or a
        sbc hl,de
        ld a,(infn)
        jps nz,.nores
        or a
        jps nz,.r1
.nores: call cerr
        db "Only inside the function itself",0
.r1:    call token
        call resvar
        jps assign
.var:   push hl
        call token
        pop hl
        call desig
assign: call near
        ld hl,(ety)
        ld a,(hl)
        cp Y_ARRAY
        jps nc,awhole
        ld a,(vmode)
        cp 2
        ld a,&E5
        call z,emit
        ld hl,(ety)
        push hl
        ld hl,(voff)
        push hl
        ld a,(vmode)
        push af
        call want
        db T_ASG
        call expr
        pop af
        pop hl
        pop de
        push de
        push hl
        push af
        call fit
        pop af
        pop hl
        pop de
        ld (vmode),a
        ld (voff),hl
        ld (ety),de
; put HL or FA in it
store:  call class
        cp 5
        jps z,.real
        ld c,a
        ld a,(vmode)
        ld hl,(voff)
        dec a
        jps z,.loc
        dec a
        jps z,.ptr
        dec c
        ld a,&22
        jps nz,.g
        ld a,&7D
        call emit
        ld a,&32
.g:     call emit
        jp eword
.loc:   push bc
        ld a,&75
        push hl
        call eix
        pop hl
        pop bc
        dec c
        ret z
        inc l
        ld a,&74
        jp eix
.ptr:   dec c
        jps z,.p1
        call emits
        db 5,&D1,&EB,&73,&23,&72
        ret
.p1:    call emits
        db 3,&D1,&EB,&73
        ret
.real:  ld a,(vmode)
        cp 2
        jps z,.rp
        call toaddr
        jps .rs
.rp:    ld a,&E1
        call emit
.rs:    call ecall
        dw fa_store
        ret
awhole:
        call toaddr             ; an array or a record at once
        ld a,&E5
        call emit
        ld hl,(ety)
        push hl
        call want
        db T_ASG
        ld a,(tok)              ; one letter is a text here
        cp T_CHR
        jps nz,.t
        ld a,1
        ld (STRB),a
        ld a,T_STR
        ld (tok),a
.t:     call expr
        pop hl
        ld de,(ety)
        ld a,(de)
        cp Y_STR
        jps z,.text
        push hl
        or a
        sbc hl,de
        jp nz,cmatch
        pop hl
        ld a,&D1
        call emit
        call size
        call e01
        call emits
        db 2,&ED,&B0
        ret
.text:  call letters
        push hl
        ld a,&D1
        call emit
        pop hl
        call e01
        call ecall
        dw rt_sasg
        ret
; Type HL is an array of letters: HL = how many
letters: ld a,(hl)
        cp Y_ARRAY
        jp nz,cmatch
        push hl
        call at5
        ld a,(hl)
        cp Y_CHAR
        jp nz,cmatch
        pop hl
        call size
        ld a,h
        or a
        ret z
        jp cmatch

; a condition, and a jump if it is not so: HL = the hole
cond:   call expr
cond1:  call isb
        ld hl,(flags)
        ld de,(cp0)
        or a
        sbc hl,de
        jps z,.f
        call emits
        db 2,&7D,&B7
.f:     ld a,&CA
        jp ejump

s_if:   call cond
        push hl
        call want
        db K_THEN
        call statement
        call acc
        db K_ELSE
        jps nz,.end
        ld a,&C3
        call ejump
        ex (sp),hl
        call here
        call statement
.end:   pop hl
        jp here

s_while: ld hl,(cp0)
        push hl
        call cond
        push hl
        call want
        db K_DO
        call statement
        pop de
        pop hl
        push de
        call eback
        pop hl
        jp here
; a jump back to HL, and a look at ESC
eback:  call ecall
        dw rt_esc
        ld a,&C3
        call emit
        jp eword

s_repeat: ld hl,(cp0)
        push hl
.l:     call statement
        call acc
        db ';'
        jps z,.l
        call want
        db K_UNTIL
        call ecall
        dw rt_esc
        call cond
        pop de
        ld (hl),e
        inc hl
        ld (hl),d
        ret

s_for:  call isid
        call lookup
        push hl
        inc hl
        inc hl
        ld a,(hl)
        cp N_VAR
        jps nz,.no
        ld de,5
        add hl,de
        ld a,(hl)
        cp 2
        jps nz,.yes
.no:    call cerr
        db "FOR needs a variable of its own",0
.yes:   call token
        pop bc
        push bc
        call .setv
        ld hl,(ety)
        ld a,(hl)
        cp Y_REAL
        jps nc,.no
        ld a,(vmode)
        cp 2
        jps z,.no
        call want
        db T_ASG
        call .val
        ld a,(tok)
        cp K_DOWNTO
        jps z,.down
        call want
        db K_TO
        ld hl,rt_for
        ld a,&23
        jps .dir
.down:  call token
        ld hl,rt_ford
        ld a,&2B
.dir:   pop de
        push af
        push hl
        push de
        ld hl,(cp0)
        push hl
        ld a,&E5
        call emit
        pop hl
        pop de
        push de
        push hl
        call .val1
        pop hl
        call getde
        ld a,&D5
        call emit
        call want
        db K_DO
        pop bc                  ; the variable
        pop de                  ; what looks if it is done
        ld hl,(cp0)
        push hl                 ; back to here
        push bc
        ld a,&CD
        call emit
        ex de,hl
        call eword
        ld a,&DA
        call ejump
        pop bc
        push hl
        push bc
        call .setv
        call store
        call statement
        pop bc
        push bc
        call .setv
        call load
        pop bc
        pop de
        pop hl
        pop af
        push de
        call emit
        call eback
        pop hl
        call here
        ld a,&D1
        jp emit
.val:   pop hl                  ; a value for the variable
        pop de
        push de
        push hl
.val1:  push de
        call expr
        pop hl
        call at3
        ex de,hl
        jp fit
.setv:  ld h,b
        ld l,c
        push hl
        call at3
        ld (ety),hl
        pop hl
        push hl
        call at5
        ld (voff),hl
        pop hl
        ld de,7
        add hl,de
        ld a,(hl)
        ld (vmode),a
        jp near

s_case: call expr
        ld hl,(ety)
        ld a,(hl)
        cp Y_REAL
        jp nc,cmatch
        push hl
        call want
        db K_OF
        pop de
        ld hl,0                 ; all that are ready
.one:   push hl
        push de
        ld (ety),de
        ld hl,0
.lab:   push hl
        call case1
        call acc
        db ','
        pop hl
        jps nz,.body
        ld a,&CA
        call elink
        jps .lab
.body:  push hl
        ld a,&C2
        call ejump
        ex (sp),hl
        call heres
        call want
        db ':'
        call statement
        pop bc
        pop de
        pop hl
        push bc
        push de
        ld a,&C3
        call elink
        pop de
        ex (sp),hl
        push de
        call here
        call acc
        db ';'
        pop de
        pop hl
        ld a,(tok)
        cp K_END
        jps z,.end
        cp K_ELSE
        jps nz,.one
        push hl
        call token
        call block
        pop hl
        jp heres
.end:   push hl
        call token
        pop hl
        jp heres

; ---- WRITE and READ ----
h_writeln: call h_write
        call ecall
        dw rt_nl
        ret
h_write: call acc
        db '('
        ret nz
.l:     call expr
        ld hl,(ety)
        ld a,(tok)
        cp ':'
        jps nz,.now
        push hl
        call push1
        call token
        call .n
        ld hl,r_w
        call .put
        call acc
        db ':'
        jps nz,.pop
        call .n
        ld hl,r_d
        call .put
.pop:   pop hl
        ld (ety),hl
        ld a,(hl)
        cp Y_REAL
        ld a,&E1
        jps nz,.e
        call ecall
        dw rt_popr
        jps .now
.e:     call emit
.now:   ld hl,(ety)
        ld a,(hl)
        cp Y_ARRAY
        jps nc,.arr
        add a,a
        ld e,a
        ld d,0
        ld hl,t_write
        add hl,de
        call ind
        ld a,&CD
        call emit
        call eword
        jps .next
.arr:   call letters
        call e01
        call ecall
        dw rt_wa
.next:  call acc
        db ','
        jps z,.l
        call want
        db ')'
        ret
.n:     call expr
        jp isint
.put:   ld a,&22
        call emit
        jp eword
push1:  ld a,(hl)
        cp Y_REAL
        ld a,&E5
        jp nz,emit
        call ecall
        dw rt_pushr
        ret

h_readln: call h_read
        call ecall
        dw rt_rln
        ret
h_read: call acc
        db '('
        ret nz
.l:     call variable
        call toaddr
        ld hl,(ety)
        ld a,(hl)
        cp Y_ARRAY
        jps nc,.arr
        or a
        ld de,rt_ri
        jps z,.c
        dec a
        ld de,rt_rc
        jps z,.c
        cp Y_REAL-1
        ld de,rt_rr
        jp nz,cmatch
.c:     ex de,hl
        ld a,&CD
        call emit
        call eword
        jps .next
.arr:   call letters
        call e01
        call ecall
        dw rt_ra
.next:  call acc
        db ','
        jps z,.l
        call want
        db ')'
        ret

; the procedures with whole numbers: +7 = how many, +8 = the code. They come
; in IY, BC, DE, HL, the last one in HL
h_ints: push ix
        ld a,(ix+7)
        or a
        jps z,.go
        push af
        call want
        db '('
        pop af
        ld b,a
.a:     push bc
        call expr
        call isint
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
.go:    pop ix
        ld a,(ix+7)
        cp 2
        jps c,.c
        push af
        ld a,&D1
        call emit
        pop af
        cp 3
        jps c,.c
        push af
        ld a,&C1
        call emit
        pop af
        cp 4
        jps c,.c
        call emits
        db 2,&FD,&E1
.c:     ld l,(ix+8)
        ld h,(ix+9)
        ld a,&CD
        call emit
        jp eword

; ---- tables ----
t_two:  db ":=",T_ASG,"<=",T_LE,">=",T_GE,"<>",T_NE,"..",T_DD,0
t_rel:  db '=',2
        dw rt_eq
        db T_NE,5
        dw rt_ne
        db '<',1
        dw rt_lt
        db T_LE,3
        dw rt_le
        db '>',4
        dw rt_gt
        db T_GE,6
        dw rt_ge
t_state: db K_BEGIN
        dw block
        db K_IF
        dw s_if
        db K_WHILE
        dw s_while
        db K_REPEAT
        dw s_repeat
        db K_FOR
        dw s_for
        db K_CASE
        dw s_case
t_write: dw rt_wi,rt_wc,rt_wb,rt_wi,rt_wr,rt_ws
y_int:  db Y_INT,2,0
        dw -32768,32767,y_int
y_char: db Y_CHAR,1,0
        dw 0,255,y_char
y_bool: db Y_BOOL,1,0
        dw 0,1,y_bool
y_real: db Y_REAL,5,0
        dw 0,0,y_real
y_str:  db Y_STR,2,0
        dw 0,0,y_str
m_what: db "What is ",0
m_here: db "Here should come ",0
m_name2: db "a name",0
m_asg:  db ":=",0
m_dd:   db "..",0
