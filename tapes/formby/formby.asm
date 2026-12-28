; ===========================================================================
;  FORMBY: FORTRAN for the Albion Aurora, an editor and a compiler.
;  Neil Barraclough and Mark Doyle, Albion Micro, 1985
;
;  &5000 start  ·  &5003 come back after BASIC has done something
;  &5006 run the program and wait for a key
;  (req) says what BASIC has to do: 0 nothing, 1 save the text, 2 load a text,
;        3 save the machine code, 4 run it
;
;  First comes what a program needs while it runs, then the editor (the one of
;  Forge and Blaise, but with the columns of a punched card), then the
;  compiler, then the text. Behind the text is the machine code, and from the
;  top down the names, or the variables when it runs.
; ===========================================================================
        org &5000
VDATA   equ &10
VCTRL   equ &11
VREG    equ &12
VVAL    equ &13
KBD     equ &20
PDATA   equ &50                 ; the printer
        include "rom.inc"

V       equ &AE00
TXT     equ &B600
TEXTTOP equ &E000               ; the text ends below this
ROWS    equ 22
MAXL    equ 80
STACK   equ TXT

req     equ V                   ; BASIC reads these:
done    equ V+1                 ; and say here that it worked
tlen    equ V+2                 ; length of the text
codelo  equ V+4                 ; the machine code: where, how long, where to start
codelen equ V+6
entry   equ V+8
name    equ V+16                ; 9
tend    equ V+26                ; at the 0 behind the text
curp    equ V+28                ; the line with the cursor
curln   equ V+30                ; its number, from 0
curx    equ V+32
wantx   equ V+33
cury    equ V+34
left    equ V+35                ; the first column on the screen
top     equ V+36                ; the first line on the screen
dirty   equ V+38                ; the line has changed
changed equ V+39                ; the text has changed since it was saved
warned  equ V+40
clipend equ V+41
lastcmd equ V+43
cmd     equ V+44
ink     equ V+45
cell    equ V+46                ; 2: where the cursor blinks
cch     equ V+48                ; 2: what is there
oldsp   equ V+50
oldix   equ V+52
oldiy   equ V+54
said    equ V+56
askbuf  equ V+58
asklen  equ V+60
indent  equ V+61
srch    equ V+62
good    equ V+64                ; 1: there is machine code
; the compiler
asmsp   equ V+66
msgp    equ V+68
aln     equ V+70
acol    equ V+72
tok     equ V+73
srcp    equ V+74
lp      equ V+76
cline   equ V+78
stline  equ V+80
tline   equ V+82
tcol    equ V+84
wlen    equ V+85
numv    equ V+86
numr    equ V+88
cp0     equ V+93
symp    equ V+95
gaddr   equ V+97
chain   equ V+99
gchain  equ V+101
tmp     equ V+103
cval    equ V+105
ety     equ V+107
elen    equ V+108
voff    equ V+109
vmode   equ V+111
stopat  equ V+113
flags   equ V+115
dhead   equ V+117
mainat  equ V+119
curunit equ V+121
pending equ V+123
phase   equ V+124
iscont  equ V+125
lab     equ V+126
pre     equ V+128
wok     equ V+129
wflag   equ V+130
none    equ V+131
kprod   equ V+132
ftype   equ V+134
isfunc  equ V+135
dtype   equ V+136
dlen    equ V+137
nargs   equ V+138
skind   equ V+139
shand   equ V+140
nblk    equ V+142
iomode  equ V+143
iounit  equ V+144
dptr    equ V+145
dfrom   equ V+147
dcnt    equ V+149
dt1     equ V+151
dtn     equ V+153
drep    equ V+155
comfirst equ V+157
comlast equ V+159
ITAB    equ V+161              ; 26: the types of A to Z
FIND    equ V+187               ; 24
LBUF    equ V+256               ; the line with the cursor
TBUF    equ LBUF+104            ; any other line
PBUF    equ TBUF+104            ; and one to be put away
SLINE   equ PBUF+104            ; the line the compiler is at
STRB    equ SLINE+82
WORD    equ STRB+82
MBUF    equ WORD+82
DBUF    equ MBUF+104            ; 40: dimensions
BLOCKS  equ DBUF+40             ; 255: the IFs and DOs we are in
CLIP    equ BLOCKS+256
CLIPTOP equ STACK-700

C_TEXT  equ &0F
C_LABEL equ &0E
C_KEY   equ &0E
C_NUM   equ &0A
C_OPER  equ &0D
C_STR   equ &0B
C_NOTE  equ &05
C_BAR   equ &D1
C_CUR   equ &D1
C_SAY   equ &0E

        jp cold
        jp again
        jp runit

        include "runtime.asm"

; ===========================================================================
;  The editor
; ===========================================================================
cold:   ld hl,V
        ld de,V+1
        ld bc,CLIPTOP-V-1
        ld (hl),0
        ldir
        ld hl,t_hello
        ld de,name
        ld bc,6
        ldir
again:  ld (oldix),ix
        ld (oldiy),iy
        ld (oldsp),sp
        ld sp,STACK
        call screen
        call findend
        ld a,(req)
        ld b,a
        ld hl,m_welcome
        or a
        jps z,.fresh
        ld a,(done)             ; BASIC did not get to the end of it
        or a
        jps nz,.did
        ld hl,m_failed
        ld a,b
        cp 2
        jps nz,.back
        jps .fresh
.did:   ld a,b
        ld hl,m_saved
        dec a
        jps z,.saved
        dec a
        jps z,.loaded
        ld hl,m_savedcode
        dec a
        jps z,.back
        ld a,(r_err)
        or a
        ld hl,m_ran
        jps z,.back
        jps .where
.saved: ld (changed),a
        ld (warned),a
        jps .back
.loaded: ld hl,m_loaded
.fresh: push hl
        call totop
        pop hl
        xor a
        ld (changed),a
        ld (warned),a
        ld (good),a
.back:  xor a
        ld (req),a
        ld (done),a
        push hl
        call drawall
        pop de
        call say
        jps main
; It went wrong on the way: compile it again, up to that spot
.where: xor a
        ld (req),a
        ld (done),a
        ld (dirty),a
        ld (good),a
        ld hl,(r_pc)
        ld (stopat),hl
        call comp1
        ld a,(r_err)
        call r_mess
        ld (msgp),hl
        call wrong

main:   call drawcur            ; (a line that is put away can get shorter)
        call header
        call edcell
        call getkey
        push af
        call unsay
        pop af
        ld hl,main              ; every routine comes back here
        push hl
        ld (cmd),a
        ld c,a
        ld hl,t_keys
.k:     ld a,(hl)
        inc hl
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        or a
        jps z,.char
        cp c
        jps nz,.k
        push de
        ld a,(lastcmd)
        ld b,a
        ld a,c
        ld (lastcmd),a
        ret                     ; A = the key, B = the one before it
.char:  ld a,c
        ld (lastcmd),a
        cp ' '
        ret c
        cp 127
        ret nc
        call typed1
        jp drawcur

t_keys: db 8
        dw k_del
        db 9
        dw k_tab
        db 13
        dw k_return
        db &1C
        dw k_left
        db &1D
        dw k_right
        db &1E
        dw k_up
        db &1F
        dw k_down
        db 3
        dw k_copy
        db 24
        dw k_cut
        db 22
        dw k_paste
        db 26
        dw k_undo
        db 6
        dw k_find
        db 7
        dw k_goto
        db &81
        dw k_help
        db &82
        dw k_asm
        db &83
        dw k_run
        db &84
        dw k_files
        db &85
        dw k_next
        db 0,0,0

; ===========================================================================
;  Keys
; ===========================================================================
; Wait for a key, with the cursor blinking at (cell). A = the key, 27 = ESC
getkey: ld bc,(cell)
        call vat
        ld a,h                  ; read what is there
        and &3F
        ld h,a
        call vset
        in a,(VDATA)
        ld (cch),a
        ld b,2
.wait:  djnz .wait
        in a,(VDATA)
        ld (cch+1),a
.l:     ld a,(ESCFLAG)
        or a
        jps nz,.esc
        ld a,(KBTAIL)
        ld hl,KBHEAD
        cp (hl)
        jps nz,.got
        ld bc,(cell)
        call vat
        ld a,(cch)
        out (VDATA),a
        ld a,(FRAMES)
        and 16
        ld a,C_CUR
        jps z,.on
        ld a,(cch+1)
.on:    out (VDATA),a
        halt
        jps .l
.got:   ld e,a
        ld d,0
        ld hl,KEYBUF
        add hl,de
        inc a
        and 15
        ld (KBTAIL),a
        ld a,(hl)
        jps .done
.esc:   xor a
        ld (ESCFLAG),a
        ld a,27
.done:  push af
        ld bc,(cell)
        call vat
        ld a,(cch)
        out (VDATA),a
        ld a,(cch+1)
        out (VDATA),a
        pop af
        ret

; the cell of the cursor in the text
edcell: ld a,(cury)
        inc a
        ld b,a
        ld a,(left)
        ld c,a
        ld a,(curx)
        sub c
        ld c,a
        ld (cell),bc
        ret

keepx:  ld a,(curx)
        ld (wantx),a
        ret

k_left: ld a,(SHIFTS)
        and 3
        jps nz,.home
        ld a,(curx)
        or a
        jps z,.up
        dec a
.set:   ld (curx),a
        jp drawcur
.home:  xor a
        jps .set
.up:    ld hl,(curln)           ; to the end of the line above
        ld a,h
        or l
        ret z
        ld a,255
        ld (wantx),a
        jps goup

k_right: call linelen
        ld a,(SHIFTS)
        and 3
        ld a,b
        jps nz,k_left.set
        ld hl,curx
        cp (hl)
        jps z,.down
        inc (hl)
        jp drawcur
.down:  xor a
        ld (wantx),a
        jps godown

k_up:   call keep
        ld a,(SHIFTS)
        bit 1,a
        jps nz,.top
        rrca
        jps nc,goup
        ld hl,(curln)           ; a page
        ld de,ROWS-1
        or a
        sbc hl,de
        jp nc,goto
.top:   ld hl,0
        jp goto
goup:   call commit
        ld hl,(curln)
        ld a,h
        or l
        ret z
        dec hl
        ld (curln),hl
        ld hl,(curp)
        call prev
        ld (curp),hl
        ld a,(cury)
        or a
        jps z,.roll
        dec a
        ld (cury),a
        jp loadline
.roll:  ld (top),hl
        call loadline
        jp drawall

k_down: call keep
        ld a,(SHIFTS)
        ld hl,&FFFF
        bit 1,a
        jp nz,goto
        rrca
        jps nc,godown
        ld hl,(curln)
        ld de,ROWS-1
        add hl,de
        jp goto
godown: call commit
        ld hl,(curp)
        call next
        ld a,(hl)
        or a
        ret z
        ld (curp),hl
        ld hl,(curln)
        inc hl
        ld (curln),hl
        ld a,(cury)
        cp ROWS-1
        jps z,.roll
        inc a
        ld (cury),a
        jp loadline
.roll:  ld hl,(top)
        call next
        ld (top),hl
        call loadline
        jp drawall

; Up and down go for the column where the last other key left the cursor.
keep:   ld a,b
        cp &1E
        ret z
        cp &1F
        ret z
        jp keepx

k_tab:  ld a,' '                ; to column 7, and from there by threes
        call typed1
        jps c,.end
        call tabbed
        jps nz,k_tab
.end:   jp drawcur
; Z: the cursor is at a place where TAB stops
tabbed: ld a,(curx)
        sub 6
        jps c,.no
.l:     ret z
        sub 3
        jps nc,.l
.no:    or 1
        ret
; the letter A comes where the cursor is. In the first six columns it takes
; the place of a space: what is in column 7 stays there
typed1: ld c,a
        ld a,(curx)
        cp 6
        jps nc,.in
        ld e,a
        ld d,0
        ld hl,LBUF
        add hl,de
        ld a,(hl)
        cp ' '
        jps nz,.in
        ld a,c
        cp ' '
        jps z,.go
        ld (hl),c
        ld a,1
        ld (dirty),a
.go:    ld hl,curx
        inc (hl)
        or a
        ret
.in:    ld a,c
        jp insert1

k_del:  ld a,(curx)
        or a
        jps z,.join
        ld hl,LBUF              ; only spaces in front of it: back to a tab
        ld b,a
.sp:    ld a,(hl)
        inc hl
        cp ' '
        jps nz,.one
        djnz .sp
.tab:   call delete1
        ld a,(curx)
        or a
        jps z,.t0
        call tabbed
        jps nz,.tab
.t0:
        jp drawcur
.one:   call delete1
        jp drawcur
.join:  ld hl,(curln)
        ld a,h
        or l
        ret z
        call commit
        call linelen
        push bc
        ld hl,(curp)
        call prev
        ld de,TBUF
        call expand             ; B = its length
        pop af
        add a,b
        cp MAXL
        ld de,m_long
        jp nc,say
        ld hl,LBUF              ; this line behind the one above
        push hl
        call linelen
        ex de,hl
        ld hl,TBUF
.end2:  ld a,(hl)
        inc hl
        or a
        jps nz,.end2
        dec hl
        ld a,l
        sub TBUF&255
        ld (wantx),a
        ex de,hl
        pop hl
        ld b,0
        call linelen
        inc b
        ld hl,LBUF
.cp:    ld a,(hl)
        ld (de),a
        inc hl
        inc de
        djnz .cp
        ld hl,(curp)            ; take this one out
        push hl
        call next
        pop de
        or a
        sbc hl,de
        ld b,h
        ld c,l
        ex de,hl
        push hl
        ld a,(hl)
        call remove
        pop hl
        call prev
        ld (curp),hl
        ld hl,(curln)
        dec hl
        ld (curln),hl
        ld a,(cury)
        or a
        jps z,.topped
        dec a
        ld (cury),a
        jps .put
.topped: ld hl,(curp)
        ld (top),hl
.put:   ld hl,TBUF
        ld de,LBUF
        ld bc,MAXL+1
        ldir
        ld a,1
        ld (dirty),a
        ld a,(wantx)
        ld (curx),a
        call commit
        jp drawall

; RETURN: what is behind the cursor goes to a new line, under the first word
k_return:
        ld hl,(tend)            ; room for this line and one more?
        ld de,TEXTTOP-MAXL-8
        or a
        sbc hl,de
        ld de,m_full
        jp nc,say
        ld a,(curx)
        or a
        jps z,.in
        call linelen            ; how far in is this line, behind its number?
        ld a,b
        cp 7
        ld b,6
        jps c,.some
        ld hl,LBUF
        ld a,(hl)
        call isnote
        jps z,.some
        ld hl,LBUF+6
.sp:    ld a,(hl)
        cp ' '
        jps nz,.some
        inc hl
        inc b
        jps .sp
.some:  ld a,b
.in:    ld c,a
        ld a,(curx)
        ld e,a
        ld d,0
        ld hl,LBUF
        add hl,de
        ld a,(hl)
        or a
        jps z,.set               ; (nothing behind the cursor)
        ld a,e
        cp c
        jps nc,.set
        ld c,0
.set:   ld a,c
        ld (indent),a
        push hl
        ld a,(hl)
        ld de,TBUF
        ld bc,MAXL+1
        ldir
        pop hl
        ld (hl),0
        ld a,1
        ld (dirty),a
        call commit
        ret c
        ld hl,(curp)
        call next
        push hl
        ld bc,1
        call insert
        pop hl
        ret c
        ld (hl),13
        ld hl,TBUF              ; (the screen needs TBUF)
        ld de,PBUF
        ld bc,MAXL+1
        ldir
        ld a,(indent)
        ld (wantx),a
        call godown
        ld hl,LBUF
        ld a,(indent)
        or a
        jps z,.tail
        ld b,a
.i:     ld (hl),' '
        inc hl
        djnz .i
.tail:  ld de,PBUF
        ld a,(indent)
        or a
        jps z,.cp
.trim:  ld a,(de)
        cp ' '
        jps nz,.cp
        inc de
        jps .trim
.cp:    ld a,(de)
        ld (hl),a
        inc hl
        inc de
        or a
        jps nz,.cp
        ld a,(indent)
        ld (curx),a
        ld a,1
        ld (dirty),a
        jp drawall

k_undo: xor a                   ; the line as it was
        ld (dirty),a
        call keepx
        jp loadline

; Copy and cut: a second time adds to the first.
k_copy: call toclip
        ret c
        ld de,m_copied
        call say
        call keepx
        jp godown
k_cut:  call toclip
        ret c
        ld hl,(curp)
        push hl
        call next
        pop de
        ld a,(hl)
        or a
        jps nz,.not
        or d                    ; the last line of all? Then it only empties
        ld hl,(curln)
        ld a,h
        or l
        jps nz,.not
        ld hl,LBUF
        ld (hl),0
        ld a,1
        ld (dirty),a
        call commit
        xor a
        ld (curx),a
        jp drawall
.not:   ld hl,(curp)
        push hl
        call next
        pop de
        or a
        sbc hl,de
        ld b,h
        ld c,l
        ex de,hl
        call remove
        ld a,1
        ld (changed),a
        xor a
        ld (wantx),a
        ld hl,(curp)
        ld a,(hl)
        or a
        jps nz,.same
        ld hl,(curln)           ; that was the last one
        dec hl
        jp goto
.same:  call loadline
        jp drawall
toclip: push bc
        call commit
        pop bc
        ld a,(cmd)
        cp b
        jps z,.more
        ld hl,CLIP
        ld (clipend),hl
.more:  ld hl,(curp)
        push hl
        call next
        pop de
        push de
        or a
        sbc hl,de
        ld b,h
        ld c,l
        ld hl,(clipend)
        push hl
        add hl,bc
        ld de,CLIPTOP
        or a
        sbc hl,de
        pop de
        pop hl
        jps c,.fits
        xor a
        ld (lastcmd),a
        ld de,m_clip
        call say
        scf
        ret
.fits:  ldir
        ld (clipend),de
        or a
        ret
k_paste: call commit
        ld hl,(clipend)
        ld a,h
        or a
        ret z
        ld de,CLIP
        or a
        sbc hl,de
        ret z
        ld b,h
        ld c,l
        ld hl,(curp)
        push bc
        call insert
        pop bc
        ret c
        ld de,(curp)
        ld hl,CLIP
        ldir
        ld a,1
        ld (changed),a
        xor a
        ld (wantx),a
        call loadline
        jp drawall

k_find: call commit
        ld hl,FIND
        ld c,20
        ld de,m_find
        call ask
        jp c,drawall
k_next: call commit
        ld a,(FIND)
        or a
        ret z
        ld hl,(curln)
        ld (srch),hl
        ld bc,(curln)
        ld hl,(curp)
.line:  call next
        inc bc
        ld a,(hl)
        or a
        jps nz,.try
        ld hl,TXT               ; round to the beginning
        ld bc,0
.try:   push bc
        push hl
        call match
        pop hl
        pop bc
        jps nc,.found
        ld de,(srch)
        ld a,e
        cp c
        jps nz,.line
        ld a,d
        cp b
        jps nz,.line
        ld de,m_notfound
        jp say
.found: ld (wantx),a
        ld h,b
        ld l,c
        jp goto
; FIND in the line at HL: no carry, A = the column
match:  ld de,TBUF
        call expand
        ld hl,TBUF
        ld c,0
.at:    push hl
        ld de,FIND
.c:     ld a,(de)
        or a
        jps z,.yes
        call upper
        ld b,a
        ld a,(hl)
        or a
        jps z,.no
        call upper
        inc hl
        inc de
        cp b
        jps z,.c
        pop hl
        inc hl
        inc c
        jps .at
.yes:   pop hl
        ld a,c
        ret
.no:    pop hl
        scf
        ret

k_goto: call commit
        ld hl,PBUF
        ld (hl),0
        ld c,5
        ld de,m_goto
        call ask
        jp c,drawall
        ld hl,PBUF
        ld de,0
.d:     ld a,(hl)
        inc hl
        sub '0'
        cp 10
        jps nc,.end
        push hl
        ld h,d
        ld l,e
        add hl,hl
        add hl,hl
        add hl,de
        add hl,hl
        ld e,a
        ld d,0
        add hl,de
        ex de,hl
        pop hl
        jps .d
.end:   ld a,d
        or e
        jp z,drawall
        dec de
        call keepx
        ex de,hl
        jp goto

; ===========================================================================
;  Compile and run
; ===========================================================================
; Carry: it went wrong
build:  call commit
        ld de,m_busy
        call say
        xor a
        ld (good),a
        call compile
        jps c,wrong
        ld a,1
        ld (good),a
        or a
        ret
wrong:  ld a,(acol)             ; there is the cursor, and this is why
        ld (wantx),a
        ld hl,(aln)
        call goto
        ld de,(msgp)
        call say
        scf
        ret

k_asm:  call build
        ret c
        ld de,m_good
        call say
        ld hl,(codelen)
        ld a,6
        call number5
        ld de,m_at
        jp print

; NZ: not saved, and that has been said now; the next time it is Z
unsaved: ld a,(changed)
        ld hl,dirty
        or (hl)
        ret z
        ld hl,warned
        ld a,(hl)
        xor 1
        ret z
        ld (hl),a
        ld de,m_warn
        call say
        or 1
        ret

k_run:  call unsaved            ; a mistake may take the text with it
        ret nz
        call build
        ret c
        ld a,4
leave:  ld (req),a              ; BASIC does it
        ld hl,(tend)
        ld de,TXT-1
        or a
        sbc hl,de
        ld (tlen),hl
        call palette
        ld ix,(oldix)
        ld iy,(oldiy)
        ld sp,(oldsp)
        ret

; BASIC calls this in a clean MODE 0. Whatever the program has done to the
; machine, afterwards there is a keyboard again.
runit:  ld (oldix),ix
        ld (oldiy),iy
        ld (oldsp),sp
        call keysup             ; F3 is not meant for the program
        ld hl,.back
        push hl
        ld hl,(entry)
        jp (hl)
.back:  di
        ld sp,(oldsp)
        ld ix,(oldix)
        ld iy,(oldiy)
        call keysup
.down:  call anykey
        jps z,.down
        call keysup
        ld a,(SHIFTS)
        and 8
        rrca
        or 1
        out (0),a
        ld bc,&0803             ; the sound off
.s:     ld a,b
        out (&30),a
        xor a
        out (&31),a
        inc b
        dec c
        jps nz,.s
        ld (ESCFLAG),a
        ld b,6
        ld c,a
        call vreg0
        ld b,7
        call vreg0
        ld a,(MODEREG)
        ld c,a
        ld b,0
        call vreg0
        ld a,(KBHEAD)
        ld (KBTAIL),a
        in a,(VCTRL)
        im 1
        call palette
        ei
        ret
keysup: call anykey
        jps nz,keysup
        ret
; NZ: a key is down
anykey: ld bc,&0A00
.r:     ld a,b
        dec a
        out (KBD),a
        in a,(KBD)
        cpl
        or c
        ld c,a
        djnz .r
        ld de,1000              ; (contacts bounce)
.w:     dec de
        ld a,d
        or e
        jps nz,.w
        ld a,c
        or a
        ret

; the colours as BASIC knows them
palette: ld hl,PALBASE
        ld b,16
.p:     ld c,(hl)
        inc hl
        call vreg
        inc b
        bit 5,b
        jps z,.p
        ret

; ===========================================================================
;  The other two pages
; ===========================================================================
k_help: ld hl,x_help
        call showpage
        call getkey
        jp drawall

k_files: call commit
.show:  ld hl,x_files
        call showpage
        ld a,C_TEXT
        ld (ink),a
        ld bc,&0307
        ld de,name
        call printat
        ld a,(good)
        or a
        jps z,.key
        ld bc,&1505
        call vat
        ld hl,(entry)
        call hex4
        ld b,30
.sp:    ld a,' '
        call putc
        djnz .sp
.key:   call getkey
        ld hl,.key
        push hl
        push af
        call unsay
        pop af
        call upper
        cp 27
        jps z,.out
        cp &84
        jps z,.out
        cp 'S'
        ld b,1
        jps z,.save
        cp 'L'
        jps z,.load
        cp 'M'
        jps z,.code
        cp 'N'
        jps z,.name
        cp 'X'
        jps z,.new
        cp 'Q'
        ret nz
        call sure
        ret nz
        xor a
        jp leave
.save:  ld a,(name)
        or a
        ld de,m_noname
        jp z,say
        ld a,b
        jp leave
.load:  call sure
        ret nz
        call askname
        ret c
        ld a,2
        jp leave
.code:  ld a,(good)
        or a
        ld b,3
        jps nz,.save
        ld de,m_first
        jp say
.name:  call askname
        pop hl
        jp .show
.new:   call sure
        ret nz
        ld hl,TXT
        ld (hl),13
        inc hl
        ld (hl),0
        ld (tend),hl
        call totop
        ld a,0
        ld (changed),a
        ld (good),a
        ld (name),a
.out:   pop hl
        jp drawall
askname: ld hl,name
        ld c,8
        ld de,m_name
        jp ask
; Z: the text is safe, or the user does not mind
sure:   push af
        call unsay
        pop af
        ld a,(changed)
        or a
        ret z
        ld de,m_sure
        call say
        call getkey
        call upper
        push af
        call unsay
        pop af
        cp 'Y'
        ret

; [row][column][colour]"text",0 ... 255
showpage: push hl
        ld b,1
.r:     push bc
        ld hl,t_nothing
        call drawline
        pop bc
        inc b
        ld a,b
        cp ROWS+1
        jps nz,.r
        ld bc,&1627             ; (the cursor waits in a corner)
        ld (cell),bc
        call unsay
        pop hl
.t:     ld b,(hl)
        inc hl
        ld a,b
        inc a
        ret z
        ld c,(hl)
        inc hl
        ld a,(hl)
        inc hl
        ld (ink),a
        ex de,hl
        call printat
        ex de,hl
        inc hl
        jps .t

; Ask for at most C characters: DE = the question, HL = the answer, which
; may be there already. Carry: ESC
ask:    ld (askbuf),hl
        ld a,c
        ld (asklen),a
        call say
        ld b,ROWS+1
        ld c,0
.q:     ld a,(de)
        inc c
        inc de
        or a
        jps nz,.q
        dec c
        ld (cell),bc
.show:  ld bc,(cell)
        push bc
        ld hl,(askbuf)
        ld a,(asklen)
        ld b,a
        ld c,0
.len:   ld a,(hl)
        or a
        jps z,.end
        inc hl
        inc c
        djnz .len
.end:   ld a,c
        pop bc
        push bc
        push af
        call vat
        ld de,(askbuf)
        call print
        ld a,' '
        call putc
        pop af
        pop bc
        push bc
        push af
        add a,c
        ld c,a
        ld (cell),bc
        call getkey
        ld e,a
        pop af
        pop bc
        ld (cell),bc
        ld c,a                  ; C = how many there are
        ld b,0
        ld hl,(askbuf)
        add hl,bc
        ld a,e
        cp 27
        jps z,.esc
        cp 13
        jps z,.ok
        cp 8
        jps z,.del
        cp ' '
        jps c,.show
        cp 127
        jps nc,.show
        cp '"'                  ; (BASIC would not like that in a name)
        jps nz,.fine
        ld a,(asklen)
        cp 26
        jps nz,.show
.fine:
        ld a,(asklen)
        cp c
        jps z,.show
        ld (hl),e
        inc hl
        ld (hl),0
        jps .show
.del:   ld a,c
        or a
        jps z,.show
        dec hl
        ld (hl),0
        jps .show
.ok:    call unsay
        or a
        ret
.esc:   call unsay
        scf
        ret

; ===========================================================================
;  The text
; ===========================================================================
findend: ld hl,TXT              ; the end, and is this a text at all?
        ld b,13
.l:     ld a,(hl)
        or a
        jps z,.end
        ld b,a
        cp 13
        jps z,.ok
        cp 9
        jps z,.ok
        cp ' '
        jps c,.bad
        cp 128
        jps nc,.bad
.ok:    inc hl
        ld a,h
        cp TEXTTOP/256
        jps nz,.l
.bad:   ld hl,TXT
        ld b,0
.end:   ld a,b                  ; the last line has its 13 too
        cp 13
        jps nz,.cr
        ld a,h
        cp TXT/256
        jps nz,.set
        ld a,l
        or a
        jps nz,.set
.cr:    ld (hl),13
        inc hl
        ld (hl),0
.set:   ld (tend),hl
        ret

totop:  ld hl,TXT
        ld (curp),hl
        ld (top),hl
        ld hl,0
        ld (curln),hl
        xor a
        ld (cury),a
        ld (curx),a
        ld (wantx),a
        ld (left),a
        jp loadline

; the line after HL, and the one before it
next:   ld a,(hl)
        or a
        ret z
        inc hl
        cp 13
        jps nz,next
        ret
prev:   ld a,l
        or a
        jps nz,.go
        ld a,h
        cp TXT/256
        ret z
.go:    dec hl
.l:     ld a,l
        or a
        jps nz,.m
        ld a,h
        cp TXT/256
        ret z
.m:     dec hl
        ld a,(hl)
        cp 13
        jps nz,.l
        inc hl
        ret

; Room for BC bytes at HL. Carry: there is none
insert: push hl
        ld hl,(tend)
        add hl,bc
        jps c,.full
        ld de,TEXTTOP
        or a
        sbc hl,de
        jps nc,.full
        ld hl,(tend)
        ld d,h
        ld e,l
        add hl,bc
        ex de,hl
        ld (tend),de
        pop bc
        push hl
        or a
        sbc hl,bc
        inc hl
        ld b,h
        ld c,l
        pop hl
        lddr
        or a
        ret
.full:  pop hl
        ld de,m_full
        call say
        scf
        ret
; BC bytes at HL go
remove: ld d,h
        ld e,l
        add hl,bc
        push hl
        ld b,h
        ld c,l
        ld hl,(tend)
        or a
        sbc hl,bc
        inc hl
        ld b,h
        ld c,l
        pop hl
        ldir
        dec de
        ld (tend),de
        ret

; The line at HL to DE with real spaces, and a 0 behind it. B = its length,
; HL = the next line
expand: ld b,0
.l:     ld a,(hl)
        inc hl
        cp 13
        jps z,.end
        cp 9
        jps z,.tab
        or a
        jps z,.last
        ld c,a
        ld a,b
        cp MAXL
        jps nc,.l
        ld a,c
        ld (de),a
        inc de
        inc b
        jps .l
.tab:   ld a,b
        cp MAXL
        jps nc,.l
        ld a,' '
        ld (de),a
        inc de
        inc b
        ld a,b
        and 7
        jps nz,.tab
        jps .l
.last:  dec hl
.end:   xor a
        ld (de),a
        ret

; LBUF to PBUF the way it goes into the text. BC = the length
pack:   call linelen
.trim:  ld a,b
        or a
        jps z,.go
        dec hl
        ld a,(hl)
        cp ' '
        jps nz,.go
        ld (hl),0
        dec b
        jps .trim
.go:    ld hl,LBUF
        ld de,PBUF
        ld c,0
.c:     ld a,(hl)
        or a
        jps z,.end
        cp ' '
        jps nz,.put
        push hl
        push bc
        ld b,0
.run:   ld a,(hl)
        cp ' '
        jps nz,.few
        inc hl
        inc b
        inc c
        ld a,c
        and 7
        jps nz,.run
        ld a,b
        cp 2
        jps c,.few
        pop af
        pop af
        ld a,9
        ld (de),a
        inc de
        jps .c
.few:   pop bc
        pop hl
        ld a,' '
.put:   ld (de),a
        inc de
        inc hl
        inc c
        jps .c
.end:   ld a,13
        ld (de),a
        inc de
        ex de,hl
        ld de,PBUF
        or a
        sbc hl,de
        ld b,h
        ld c,l
        ret

; The line with the cursor goes back into the text. Carry: no room
commit: ld a,(dirty)
        or a
        ret z
        xor a
        ld (dirty),a
        call pack
        push bc
        ld hl,(curp)
        call next
        ld de,(curp)
        or a
        sbc hl,de
        ex de,hl
        pop hl
        push hl
        or a
        sbc hl,de               ; the new length - the old one
        jps z,.same
        jps c,.less
        ld b,h
        ld c,l
        ld hl,(curp)
        call insert
        jps nc,.same
        pop bc
        call loadline
        scf
        ret
.less:  xor a
        sub l
        ld c,a
        sbc a,a
        sub h
        ld b,a
        ld hl,(curp)
        call remove
.same:  pop bc
        ld hl,PBUF
        ld de,(curp)
        ldir
        ld a,1
        ld (changed),a
        call clampx
        or a
        ret

loadline: ld a,(wantx)
        ld (curx),a
        ld hl,(curp)
        ld de,LBUF
        call expand
        xor a
        ld (dirty),a
        call clampx
        jp drawcur
clampx: call linelen
        ld a,(curx)
        cp b
        ret c
        ld a,b
        ld (curx),a
        ret
; B = the length of LBUF, HL = its end
linelen: ld hl,LBUF
        ld b,0
.l:     ld a,(hl)
        or a
        ret z
        inc hl
        inc b
        jps .l

; A in the line at the cursor. Carry: the line is full
insert1: ld e,a
        call linelen
        ld a,b
        cp MAXL-1
        ccf
        ret c
        ld a,(curx)
        ld c,a
        ld a,b
        sub c
        inc a
        ld c,a
        ld b,0
        ld a,e
        ld d,h
        ld e,l
        inc de
        lddr
        inc hl
        ld (hl),a
        ld hl,curx
        inc (hl)
        ld a,1
        ld (dirty),a
        or a
        ret
delete1: ld hl,curx
        dec (hl)
        ld e,(hl)
        ld d,0
        ld hl,LBUF
        add hl,de
        ld d,h
        ld e,l
        inc hl
.l:     ld a,(hl)
        ldi
        or a
        jps nz,.l
        inc a
        ld (dirty),a
        ret

; Go to line HL (from 0), or to the last one; the column is (wantx)
goto:   push hl
        call commit
        pop de
        ld hl,TXT
        ld bc,0
.l:     ld a,b
        cp d
        jps nz,.n
        ld a,c
        cp e
        jps z,.there
.n:     push hl
        call next
        ld a,(hl)
        or a
        jps z,.last
        pop af
        inc bc
        jps .l
.last:  pop hl
.there: ld (curp),hl
        ld (curln),bc
        ld b,ROWS/2             ; in the middle of the screen, if it can be
        ld c,0
.up:    ld a,l
        or a
        jps nz,.u
        ld a,h
        cp TXT/256
        jps z,.top
.u:     call prev
        inc c
        djnz .up
.top:   ld (top),hl
        ld a,c
        ld (cury),a
        call loadline
        ; falls through

; ===========================================================================
;  The screen
; ===========================================================================
drawall: ld hl,(top)
        ld b,1
.r:     push bc
        ld de,TBUF
        call expand
        pop bc
        push bc
        push hl
        ld a,(cury)
        inc a
        cp b
        ld hl,TBUF
        jps nz,.t
        ld hl,LBUF
.t:     call drawline
        pop hl
        pop bc
        inc b
        ld a,b
        cp ROWS+1
        jps nz,.r
        ret

; The line with the cursor. The page moves sideways when it has to.
drawcur: ld hl,left
        ld c,(hl)
.l:     ld a,(curx)
        cp (hl)
        jps nc,.r
        ld a,(hl)
        sub 8
        ld (hl),a
        jps .l
.r:     sub (hl)
        cp 40
        jps c,.ok
        ld a,(hl)
        add a,8
        ld (hl),a
        ld a,(curx)
        jps .r
.ok:    ld a,c
        cp (hl)
        jps nz,drawall
        ld a,(cury)
        inc a
        ld b,a
        ld hl,LBUF
        ; falls through

; The text at HL on row B, from column (left) on, in its colours.
drawline: ld c,0
        call vatkeep
        ld a,(left)
        ld c,a
        inc c
        ld b,40
        xor a
        ld (colst),a
.l:     ld a,(hl)
        or a
        jps z,.pad
        inc hl
        push bc
        call colour
        ld e,c
        pop bc
        dec c
        jps z,.show
        jps .l
.show:  inc c
        push af
        dec hl
        ld a,(hl)
        inc hl
        out (VDATA),a
        pop af
        out (VDATA),a
        djnz .l
        ret
.pad:   ld a,' '
        out (VDATA),a
        ld a,C_TEXT
        out (VDATA),a
        djnz .pad
        ret

; The colour of character A, and HL is behind it. D = where we are: 0 nowhere,
; 1 in a word of the language, 2 in another one, 3 a text, 4 a note, 5 behind
; a point. C = the column
colour: ld c,a
        push hl
        ld de,65536-TBUF-1      ; which column is this?
        add hl,de
        ld a,h
        or a
        jps z,.col
        ld de,TBUF-LBUF
        add hl,de
.col:   ld e,l
        pop hl
        ld a,(colst)
        ld d,a
        call .do
        push af
        ld a,d
        ld (colst),a
        pop af
        ret
.do:    ld a,e
        or a
        jps nz,.on
        ld d,a
        ld a,c
        call isnote
        jps z,.note
.on:    ld a,d
        cp 4
        jps z,.n
        cp 3
        jps z,.str
        ld a,e
        cp 5
        ld a,C_LABEL
        ret c
        ld a,C_OPER
        ret z
        ld a,c
        call letter
        jps c,.word
        call digit
        jps c,.dig
        ld d,0
        cp 39
        jps z,.quote
        cp '!'
        jps z,.note
        cp '.'
        ld a,C_OPER
        ret nz
        ld a,(hl)               ; .EQ. or .5?
        call letter
        ld a,C_OPER
        ret nc
        ld d,5
        ret
.note:  ld d,4
.n:     ld a,C_NOTE
        ret
.quote: ld d,3
        jps .s
.str:   ld a,c
        cp 39
        jps nz,.s
        ld d,0
.s:     ld a,C_STR
        ret
.dig:   ld a,d
        or a
        ld a,C_NUM
        ret z
.w:     ld a,d
        cp 5
        ld a,C_OPER
        ret z
        dec d
        ld a,C_KEY
        jps z,.key
        ld a,C_TEXT
.key:   inc d
        ret
.word:  ld a,d
        or a
        jps nz,.w
        push hl
        push bc
        dec hl
        ld de,WORD
        call collect
        ld hl,WORD
        call keyword
        ld d,1
        jps nz,.kw
        inc d
.kw:    pop bc
        pop hl
        jps .w
colst:  db 0

; the bar at the top
header: ld a,C_BAR
        ld (ink),a
        ld bc,0
        ld de,t_forge
        call printat
        ld de,name
        call print
        ld a,(changed)
        ld hl,dirty
        or (hl)
        ld a,' '
        jps z,.s
        ld a,'*'
.s:     call putc
        ld b,8                  ; (the name can be shorter)
        ld de,name
.n:     ld a,(de)
        or a
        jps nz,.c
        ld a,' '
        call putc
        jps .m
.c:     inc de
.m:     djnz .n
        ld de,t_line
        call print
        ld hl,(curln)
        inc hl
        ld a,5
        call number5
        ld a,':'
        call putc
        ld a,(curx)
        inc a
        ld l,a
        ld h,0
        ld a,2
        call number5
        ld hl,(tend)
        ex de,hl
        ld hl,TEXTTOP
        or a
        sbc hl,de
        ld a,7
        call number5
        ld de,t_free
        jps print

; A message on the bottom line, and the keys there again
say:    push de
        ld a,1
        ld (said),a
        ld a,C_SAY
        jps bottom
unsay:  ld a,(said)
        or a
        ret z
hints:  ld de,m_hints
        push de
        xor a
        ld (said),a
        ld a,C_NOTE
bottom: ld (ink),a
        ld bc,(ROWS+1)*256
        call vat
        pop de
        push de
        ld b,40
.c:     ld a,(de)
        or a
        jps z,.pad
        inc de
        call putc
        djnz .c
        jps .end
.pad:   ld a,' '
        call putc
        djnz .pad
.end:   pop de                  ; go on where the text ends
        push de
        ld bc,(ROWS+1)*256
.l:     ld a,(de)
        or a
        jps z,.set
        inc de
        inc c
        jps .l
.set:   call vat
        pop de
        ret

printat: call vat
print:  ld a,(de)
        or a
        ret z
        inc de
        call putc
        jps print
putc:   out (VDATA),a
        ld a,(ink)
        out (VDATA),a
        ret
; HL in A places, with spaces in front
number5: sub 5
        ld b,a
        jps c,.few
        jps z,.few
.sp:    ld a,' '
        call putc
        djnz .sp
.few:   ld c,b                  ; (0, or minus the places we do not want)
        ld b,0                  ; B = 1 when there has been a digit
        ld de,10000
        call .digit
        ld de,1000
        call .digit
        ld de,100
        call .digit
        ld de,10
        call .digit
        ld a,l
        jps .one
.digit: ld a,255
.s:     inc a
        or a
        sbc hl,de
        jps nc,.s
        add hl,de
        or a
        jps nz,.one
        or b
        jps nz,.zero
        inc c
        dec c
        jps z,.blank
        inc c
        ret
.blank: ld a,' '
        jps putc
.zero:  xor a
.one:   ld b,1
        add a,'0'
        jps putc
hex4:   ld a,'&'
        call putc
hex4n:  ld a,h
        call hex2
        ld a,l
hex2:   push af
        rrca
        rrca
        rrca
        rrca
        call .n
        pop af
.n:     and 15
        add a,'0'
        cp '9'+1
        jps c,putc
        add a,7
        jps putc

; Video RAM: HL = the address of row B, column C, and ready to write there
vatkeep: push hl
        call vat
        pop hl
        ret
vat:    push de
        ld l,b
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        ld d,h
        ld e,l
        add hl,hl
        add hl,hl
        add hl,de
        ld e,c
        ld d,0
        add hl,de
        add hl,de
        ld de,&7800
        add hl,de
        pop de
vset:   di
        ld a,l
        out (VCTRL),a
        ld a,h
        out (VCTRL),a
        ei
        ret
; IRIS register B = C
vreg:   di
        call vreg0
        ei
        ret
vreg0:  ld a,b
        out (VREG),a
        ld a,c
        out (VVAL),a
        ret
screen: ld bc,&0100             ; a black border, and the glow
        call vreg
                ld bc,0
        call vat
        ld b,40
        ld a,C_BAR
        ld (ink),a
.b:     ld a,' '
        call putc
        djnz .b
        jp hints

; ===========================================================================
;  Texts
; ===========================================================================
t_forge: db " FORMBY ",0
t_line: db " ",0
t_free: db " free ",0
t_nothing: db 0
t_hello: db "HELLO",0
m_hints: db "F1 help F2 compile F3 run F4 files",0
m_welcome: db "Column 7, and off we go. F1",0
m_failed: db "That did not work. Try again?",0
m_saved: db "The text is saved.",0
m_savedcode: db "The machine code is saved.",0
m_loaded: db "Here it is.",0
m_ran:  db "Back in one piece.",0
m_copied: db "Copied. CTRL+V puts it down.",0
m_clip: db "That is too much to copy in one go",0
m_long: db "That would be too long for one line",0
m_full: db "The memory for text is full",0
m_find: db "Find: ",0
m_goto: db "To line: ",0
m_name: db "Name: ",0
m_notfound: db "Not found",0
m_busy: db "One moment ...",0
m_good: db "No mistakes.",0
m_at:   db " bytes of machine code",0
m_warn: db "Not saved yet! Again: run it anyway",0
m_sure: db "Not saved yet! Go on? Y or N",0
m_noname: db "It needs a name first: N",0
m_first: db "Nothing compiled yet: F2",0
x_files: db 3,1,C_NOTE,"Name:",0
        db 5,1,C_LABEL,"N",0, 5,5,C_TEXT,"another name",0
        db 6,1,C_LABEL,"S",0, 6,5,C_TEXT,"save the text",0
        db 7,1,C_LABEL,"L",0, 7,5,C_TEXT,"load a text",0
        db 8,1,C_LABEL,"X",0, 8,5,C_TEXT,"start a new text",0
        db 10,1,C_LABEL,"M",0, 10,5,C_TEXT,"save machine code",0
        db 12,1,C_LABEL,"Q",0, 12,5,C_TEXT,"back to BASIC",0
        db 13,1,C_LABEL,"ESC",0, 13,5,C_TEXT,"back to the text",0
        db 16,1,C_NOTE,"The machine code needs no Formby, only",0
        db 17,1,C_NOTE,"the file RUNTIME. From BASIC, with your",0
        db 18,1,C_NOTE,"own name for NAME:",0
        db 19,0,C_STR,"HIMEM &5000:LOAD ",34,"RUNTIME",34," CODE",0
        db 20,0,C_STR,"LOAD ",34,"NAME.BIN",34," CODE",0
        db 21,0,C_STR,"CALL and the address of the program",0
        db 255
x_help: db 1,1,C_LABEL,"F2",0, 1,17,C_TEXT,"look for mistakes",0
        db 2,1,C_LABEL,"F3",0, 2,17,C_TEXT,"run; ESC stops it",0
        db 3,1,C_LABEL,"F4",0, 3,17,C_TEXT,"save, load, stop",0
        db 4,1,C_LABEL,"SHIFT + cursor",0, 4,17,C_TEXT,"begin, end, a page",0
        db 5,1,C_LABEL,"CTRL + up down",0, 5,17,C_TEXT,"first, last line",0
        db 6,1,C_LABEL,"CTRL+C X V",0, 6,17,C_TEXT,"copy, cut, put down",0
        db 7,1,C_LABEL,"CTRL+Z",0, 7,17,C_TEXT,"the line as it was",0
        db 8,1,C_LABEL,"CTRL+F, F5",0, 8,17,C_TEXT,"find, find the next",0
        db 9,1,C_LABEL,"CTRL+G",0, 9,17,C_TEXT,"go to a line",0
        db 11,1,C_KEY,"1-5 a number, 6 it goes on, 7 the rest",0
        db 12,1,C_KEY,"DO n I=a,b,c  IF (..) THEN  GOTO n",0
        db 13,1,C_TEXT,"WRITE(*,n) READ(*,*) PRINT *, 7=paper",0
        db 14,1,C_TEXT,"ABS SQRT SIN COS TAN ATAN EXP LOG INT",0
        db 15,1,C_TEXT,"NINT REAL MOD MIN MAX CHAR ICHAR LOG10",0
        db 16,1,C_NOTE,"Only on the Aurora, with CALL:",0
        db 17,1,C_OPER,"CLS MODE(m) AT(x,y) COLOUR(ink,paper)",0
        db 18,1,C_OPER,"PLOT(x,y) DRAW(x,y) CIRCLE(x,y,r) INK",0
        db 19,1,C_OPER,"SOUND(channel,pitch,volume,frames)",0
        db 20,1,C_OPER,"BORDER PALETTE PAUSE POKE OUT",0
        db 21,1,C_OPER,"KEY() TIME() RAN() RANDOM(n) PEEK INP",0
        db 22,1,C_NOTE,"Any key: back to the text",0
        db 255

        include "compiler.asm"
        include "tables.inc"
codeend:
        assert codeend<=V,"Formby is too long"
