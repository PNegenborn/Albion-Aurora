; Pigeonhole, the card index of Back Office (Albion Micro, 1985).
; A box of cards with up to eight lines each. The cards lie in the memory in
; the order in which they were written; two rows of addresses say in which
; order you see them: IDX has all of them, sorted, and VIEW those that were
; asked for. Nothing on the screen looks at the cards in any other way.

VDATA   equ &10
VCTRL   equ &11
VREG    equ &12
VVAL    equ &13
PDATA   equ &50
FRAMES  equ &4000               ; what the ROM keeps
KEYBUF  equ &4003
KBHEAD  equ &4013
KBTAIL  equ &4014
SHIFTS  equ &4032
ESCFLAG equ &4036
PALBASE equ &4080

V       equ &6C00
STACK   equ &7000
MAXC    equ 800                 ; cards in a box
IDX     equ &7000
VIEW    equ &7640
HEAD    equ &7C80               ; "CARD", 1, lines on a card, sorted by, 0
NAMES   equ HEAD+8              ; 8 x 11: what the lines are called
CARDS   equ HEAD+96             ; length, 8 texts with a 0 behind them; then 0
DEND    equ &FF00
FMAX    equ 27                  ; letters on a line of a card
SLOT    equ 28
ROWS    equ 20                  ; of the list, from line 3

nf      equ HEAD+5
sortf   equ HEAD+6

req     equ V                   ; BASIC reads these:
done    equ V+1                 ; and says here that it worked
flen    equ V+2                 ; how much
fadr    equ V+4                 ; and where
name    equ V+16                ; 9
lname   equ V+26                ; 9: the letter, and what is made of it
changed equ V+36
said    equ V+37
ink     equ V+38
cell    equ V+39                ; 2
cch     equ V+41                ; 2
oldsp   equ V+43
oldix   equ V+45
oldiy   equ V+47
cend    equ V+49                ; the 0 behind the last card
total   equ V+51
vn      equ V+53                ; cards in VIEW
vc      equ V+55                ; the one we are at
vt      equ V+57                ; the first on the screen
curp    equ V+59                ; address of the card we are at
shift   equ V+61                ; how far the list has moved sideways
fld     equ V+62                ; the line of the card
dirty   equ V+63
isnew   equ V+64
item    equ V+65
sgap    equ V+66                ; sorting
si      equ V+68
sj      equ V+70
st      equ V+72
ffield  equ V+74                ; look only in this line; 255 = in all
ftext   equ V+75                ; for this
ebuf    equ V+77                ; the line editor
emax    equ V+79
ecell   equ V+80                ; 2
epos    equ V+82
elen    equ V+83
psp     equ V+84
small   equ V+86
pline   equ V+87
pi      equ V+88                ; 2
let     equ V+90                ; the letter
outp    equ V+92
outs    equ V+94
bol     equ V+96
mfirst  equ V+97
labk    equ V+98
want    equ V+99
keep    equ V+100               ; 2
FIND    equ V+104               ; 28
WID     equ V+144               ; 8: columns on paper
ANS     equ V+154               ; 12
LINE    equ V+168               ; 80
CARD    equ V+250               ; 8 x 28: the card on the screen
DIGS    equ V+480               ; 16: which lines on a label: "12,3,4"
LBUF    equ V+496               ; 42: a line of a label
VEND    equ V+540

C_BAR   equ &1F
C_NOTE  equ &17
C_BACK  equ &17
C_SAY   equ &0F
C_TEXT  equ &20
C_KEY   equ &23
C_HEAD  equ &24
C_ACT   equ &60
C_CUR   equ &02

        org &5000
        jp cold
        jp again

cold:   ld hl,V
        ld de,V+1
        ld bc,VEND-V-1
        ld (hl),0
        ldir
        call newbox
        ld hl,t_hello
        ld de,name
        ld bc,8
        ldir
        ld hl,t_digs
        ld de,DIGS
        ld bc,6
        ldir
again:  ld (oldix),ix
        ld (oldiy),iy
        ld (oldsp),sp
        ld sp,STACK
        call screen
        ld a,(req)
        ld b,a
        ld a,(done)
        ld c,a
        xor a
        ld (req),a
        ld (done),a
        push bc
        ld a,b
        cp 2                    ; another box: everything in sight
        jps nz,.op
        xor a
        ld (FIND),a
        ld (shift),a
        ld h,a
        ld l,a
        ld (curp),hl
        ld (changed),a
.op:    call openbox
        pop bc
        jps nc,.good
        call newbox
        call openbox
        ld de,m_notbox
        jps .show
.good:  ld a,b
        or a
        ld de,m_welcome
        jps z,.show
        ld a,c
        or a
        ld de,m_failed
        jps z,.show
        ld a,b
        cp 3
        jp z,merge
        ld de,m_letters
        cp 4
        jps z,.show
        ld de,m_loaded
        cp 2
        jps z,.show
        xor a
        ld (changed),a
        ld de,m_saved
.show:  push de
        call list
        pop de
        call say

; ---------------------------------------------------------------------------
;  The list
; ---------------------------------------------------------------------------
main:   ld sp,STACK
        call header
        ld a,255
        ld (cell+1),a
        call getkey
        push af
        call unsay
        pop af
        ld hl,main
        push hl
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
        ret
; a letter: to the first card that begins with it
.char:  ld a,c
        cp ' '+1
        ret c
        cp 127
        ret nc
        call lower
        ld c,a
        ld hl,(vn)
        ld a,h
        or l
        ret z
        ld b,h                  ; (B, E) = the cards to look at
        ld e,l
        ld hl,VIEW
.f:     push hl
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        ld a,(sortf)
        call getf
        ld a,(hl)
        call lower
        pop hl
        cp c
        jps nc,.at
        inc hl
        inc hl
        ld a,e
        dec e
        or a
        jps nz,.b
        dec b
.b:     ld a,e
        or b
        jps nz,.f
        dec hl
        dec hl
.at:    ld de,VIEW
        or a
        sbc hl,de
        srl h
        rr l
        ld (vc),hl
        jp list

t_keys: db 13
        dw k_open
        db 8
        dw k_del
        db 27
        dw k_all
        db &1C
        dw k_left
        db &1D
        dw k_right
        db &1E
        dw k_up
        db &1F
        dw k_down
        db &81
        dw k_help
        db &82
        dw k_new
        db &83
        dw k_find
        db &84
        dw k_files
        db &85
        dw k_box
        db 0,0,0

k_left: ld a,(shift)
        or a
        ret z
        dec a
        jps k_sh
k_right: ld a,(shift)
        inc a
        inc a
        ld b,a
        ld a,(nf)
        cp b
        ret z
        ret c
        ld a,b
        dec a
k_sh:   ld (shift),a
        jp list

ctrl:   ld a,(SHIFTS)
        and 2
        ret
k_up:   ld de,1
        call ctrl
        jps z,.go
        ld de,ROWS-1
.go:    ld hl,(vc)
        or a
        sbc hl,de
        jps nc,moved
        ld hl,0
; the card we are at is HL now: draw what changes
moved:  ld de,(vc)
        ld (vc),hl
        push de
        call top
        pop de
        jp c,list
        ld hl,(vt)
        ex de,hl
        or a
        sbc hl,de
        ld a,l
        call row
        ld hl,(vc)
        ld de,(vt)
        or a
        sbc hl,de
        ld a,l
        jp row
k_down: ld de,1
        call ctrl
        jps z,.go
        ld de,ROWS-1
.go:    ld hl,(vn)
        ld a,h
        or l
        ret z
        dec hl
        push hl
        ld hl,(vc)
        add hl,de
        pop de
        or a
        sbc hl,de
        add hl,de
        jps c,moved
        ex de,hl
        jps moved
; Put (vt) right for (vc). Carry: it had to move
top:    ld hl,(vc)
        ld de,(vt)
        or a
        sbc hl,de
        jps c,.up
        ld de,ROWS
        sbc hl,de
        ccf
        ret nc
        ld hl,(vc)
        ld de,ROWS-1
        or a
        sbc hl,de
        jps .set
.up:    ld hl,(vc)
.set:   ld (vt),hl
        scf
        ret

k_all:  ld a,(FIND)
        or a
        ret z
        xor a
        ld (FIND),a
        call remember
        call review
        jp list
; review looks for this card
remember: call current
        jps nc,.r
        ld hl,0
.r:     ld (curp),hl
        ret

k_find: ld a,(FIND)
        ld (want),a
        ld hl,FIND
        ld c,FMAX-1
        ld de,m_find
        call ask
        jps nc,.ok
        xor a                   ; ESC: all of them
        ld (FIND),a
        ld a,(want)
        or a
        ret z
.ok:    call review
        ld hl,0
        ld (vc),hl
        ld (vt),hl
        call list
        ld hl,(vn)
        ld a,h
        or l
        ret nz
        ld de,m_none
        jp say

k_del:  call current
        ret c
        ld de,m_del
        call query
        cp 'Y'
        ret nz
        call current
        call remove
        ld hl,0
        ld (curp),hl
        call review
        jp list

; HL = the card we are at. Carry: there is none
current: ld hl,(vn)
        ld a,h
        or l
        scf
        ret z
        ld hl,(vc)
        add hl,hl
        ld de,VIEW
        add hl,de
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        or a
        ret

; The whole list, with the names above it
list:   call top
        ld a,C_BACK
        call blank
        ld b,1
        call show
        ld a,C_BACK
        call blank
        call colnames
        ld b,2
        call show
        xor a
.l:     push af
        call row
        pop af
        inc a
        cp ROWS
        jps nz,.l
        ret

; Line A of the list
row:    ld c,a
        push bc
        ld l,a
        ld h,0
        ld de,(vt)
        add hl,de
        ld de,(vn)
        push hl
        or a
        sbc hl,de
        pop hl
        jps nc,.none
        push hl
        ld de,(vc)
        or a
        sbc hl,de
        ld a,C_TEXT
        jps nz,.c
        ld a,C_ACT
.c:     call blank
        pop hl
        add hl,hl
        ld de,VIEW
        add hl,de
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        call columns
        jps .out
.none:  ld a,C_BACK
        call blank
.out:   pop bc
        ld a,c
        add a,3
        ld b,a
        jp show

; Three columns of card HL in LINE: the first line of the card, and two more
columns: push hl
        xor a
        call getf
        ld de,LINE+2
        ld b,14
        call putcol
        pop hl
        ld a,(shift)
        inc a
        ld c,a
        ld a,(nf)
        cp c
        ret z
        ret c
        push hl
        ld a,c
        call getf
        ld de,LINE+32
        ld b,11
        call putcol
        pop hl
        inc c
        ld a,(nf)
        cp c
        ret z
        ret c
        ld a,c
        call getf
        ld de,LINE+56
        ld b,11
putcol: ld a,(hl)
        or a
        ret z
        ld (de),a
        inc hl
        inc de
        inc de
        djnz putcol
        ret
colnames: ld hl,NAMES
        ld de,LINE+2
        ld b,14
        call putcol
        ld a,(shift)
        inc a
        ld de,LINE+32
        call .nm
        ret c
        ld a,(shift)
        inc a
        inc a
        ld de,LINE+56
.nm:    ld c,a
        ld a,(nf)
        dec a
        cp c
        ret c                   ; (no such line)
        ld a,c
        call fname
        ld b,11
        call putcol
        or a
        ret

; HL = the name of line A
fname:  push de
        ld l,a
        ld h,0
        ld d,h
        ld e,l
        add hl,hl
        add hl,hl
        add hl,de
        add hl,hl
        add hl,de               ; x 11
        ld de,NAMES
        add hl,de
        pop de
        ret
; HL = text A of card HL. A = 0 afterwards
getf:   inc hl
        or a
        ret z
        push bc
        ld b,a
        xor a
.s:     cp (hl)
        inc hl
        jps nz,.s
        djnz .s
        pop bc
        ret

; ===========================================================================
;  One card
; ===========================================================================
k_new:  ld hl,(total)
        ld de,MAXC
        or a
        sbc hl,de
        ld de,m_many
        jp nc,say
        call room
        ret c
        ld a,(FIND)             ; a new one among all the others
        or a
        jps z,.n
        xor a
        ld (FIND),a
        call review
.n:     ld hl,CARD
        ld de,CARD+1
        ld bc,8*SLOT-1
        ld (hl),0
        ldir
        ld a,1
        ld (isnew),a
        jps card
; Room for one more card? Carry: no, and it has been said
room:   ld hl,DEND
        ld de,(cend)
        or a
        sbc hl,de
        ld de,240
        sbc hl,de
        ret nc
        ld de,m_full
        call say
        scf
        ret

k_open: call current
        ret c
        xor a
        ld (isnew),a
        call take
card:   xor a
        ld (fld),a
        ld (dirty),a
.draw:  call header
        call drawcard
.f:     ld a,(fld)
        call slot
        ld a,(fld)
        add a,a
        add a,5
        ld b,a
        ld c,12
        ld a,FMAX
        call edline
        push af
        ld a,(fld)
        ld c,C_TEXT
        call drawfield
        pop af
        cp 27
        jps z,.out
        cp &1E
        jps z,.up
        cp &1F
        jps z,.down
        cp 13
        jps z,.next
        cp &82
        jps z,.new
        cp &81
        jps nz,.f
        call store
        ld hl,x_help
        call showpage
        call wait
        jps .again
.again: call current            ; (there may be nothing left)
        jp c,list
        call take
        xor a
        ld (isnew),a
        ld (dirty),a
        jps .draw
.up:    call ctrl
        jps nz,.prev
        ld a,(fld)
        or a
        jps z,.f
        dec a
.setf:  ld (fld),a
        jps .f
.down:  call ctrl
        jps nz,.nextc
        ld a,(nf)
        ld b,a
        ld a,(fld)
        inc a
        cp b
        jps z,.f
        jps .setf
.next:  ld a,(nf)               ; RETURN: the next line, or a new card
        ld b,a
        ld a,(fld)
        inc a
        cp b
        jps c,.setf
        ld a,(isnew)
        or a
        jps z,.out
.new:   call store
        call list
        jp k_new
.prev:  call store
        ld hl,(vc)
        ld a,h
        or l
        jps z,.first
        dec hl
        ld (vc),hl
.first: xor a
        ld (fld),a
        jps .again
.nextc: call store
        ld hl,(vc)
        inc hl
        ld de,(vn)
        or a
        sbc hl,de
        jps nc,.first
        add hl,de
        ld (vc),hl
        jps .first
.out:   call store
        jp list

; card HL to CARD
take:   ld (curp),hl
        inc hl
        ld de,CARD
        ld b,8
.l:     push de
.c:     ld a,(hl)
        ld (de),a
        inc hl
        inc de
        or a
        jps nz,.c
        pop de
        ex de,hl
        push bc
        ld bc,SLOT
        add hl,bc
        pop bc
        ex de,hl
        djnz .l
        ret
; HL = line A in CARD
slot:   ld hl,CARD
        or a
        ret z
        push de
        push bc
        ld b,a
        ld de,SLOT
.l:     add hl,de
        djnz .l
        pop bc
        pop de
        ret
; CARD back into the box, if something was typed
store:  ld a,(dirty)
        or a
        ret z
        xor a
        ld (dirty),a
        ld hl,CARD              ; anything at all?
        ld b,8*SLOT
.any:   ld a,(hl)
        inc hl
        or a
        jps nz,.yes
        djnz .any
        ld a,(isnew)
        or a
        ret nz                  ; (an old card may be empty)
.yes:   call room
        ret c
        ld a,(isnew)
        or a
        jps nz,.add
        ld hl,(curp)
        call remove
.add:   ld a,1
        ld (changed),a
        xor a
        ld (isnew),a
        ld hl,(cend)
        ld (curp),hl
        push hl
        inc hl
        ld de,CARD
        ld b,8
.l:     push de
.c:     ld a,(de)
        ld (hl),a
        inc hl
        inc de
        or a
        jps nz,.c
        pop de
        ex de,hl
        push bc
        ld bc,SLOT
        add hl,bc
        pop bc
        ex de,hl
        djnz .l
        ld (hl),0
        ld (cend),hl
        pop de
        or a
        sbc hl,de
        ex de,hl
        ld (hl),e               ; how long it is
        call insert
        jp review

; Take card HL out of the box and out of IDX
remove: ld (keep),hl
        ld a,1
        ld (changed),a
        ld e,(hl)
        ld d,0
        push de                 ; its length
        push hl
        add hl,de
        ex de,hl                ; DE = the next one
        ld hl,(cend)
        or a
        sbc hl,de
        inc hl
        ld b,h
        ld c,l
        ex de,hl
        pop de
        ldir
        dec de
        ld (cend),de
        pop bc                  ; BC = the length
        ld hl,(total)
        ld (si),hl
        dec hl
        ld (total),hl
        ld hl,IDX               ; from HL to DE
        ld d,h
        ld e,l
.l:     push hl
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        push de
        ld de,(keep)
        or a
        sbc hl,de
        add hl,de
        pop de
        jps z,.gone
        jps c,.same
        or a
        sbc hl,bc
.same:  ld a,l
        ld (de),a
        inc de
        ld a,h
        ld (de),a
        inc de
.gone:  pop hl
        inc hl
        inc hl
        push hl
        ld hl,(si)
        dec hl
        ld (si),hl
        ld a,h
        or l
        pop hl
        jps nz,.l
        ret

; Card HL to its place in IDX
insert: ld (st),hl
        ld hl,(total)
        ld (si),hl
        inc hl
        ld (total),hl
        ld hl,IDX
.f:     ld de,(si)
        ld a,d
        or e
        jps z,.here
        dec de
        ld (si),de
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        push hl
        ld hl,(st)
        call cards
        pop hl
        jps nc,.f
        dec hl
        dec hl
.here:  push hl                 ; the rest goes up one place
        ex de,hl
        ld hl,(total)
        add hl,hl
        ld bc,IDX
        add hl,bc               ; the end
        push hl
        or a
        sbc hl,de
        ld b,h
        ld c,l
        dec bc
        dec bc
        pop de
        dec de
        ld h,d
        ld l,e
        dec hl
        dec hl
        ld a,b
        or c
        jps z,.in
        lddr
.in:    pop hl
        ld de,(st)
        ld (hl),e
        inc hl
        ld (hl),d
        ret

; ---- the card on the screen ----
drawcard: ld b,1
.b:     push bc
        ld a,b
        cp 2
        ld a,C_BACK
        jps c,.bg
        ld a,b
        cp 21
        ld a,C_BACK
        jps nc,.bg
        ld a,C_TEXT
.bg:    call blank
        ld a,b
        pop bc
        push bc
        ld a,b
        cp 4                    ; the red line
        jps nz,.nr
        ld hl,LINE
        ld b,40
.r:     ld (hl),'-'
        inc hl
        ld (hl),C_KEY
        inc hl
        djnz .r
.nr:    pop bc
        push bc
        call show
        pop bc
        inc b
        ld a,b
        cp 23
        jps nz,.b
        ld a,C_HEAD
        ld (ink),a
        ld bc,&0201
        ld de,t_new
        ld a,(isnew)
        or a
        jps nz,.t
        ld bc,&0201
        call vat
        ld hl,(vc)
        inc hl
        xor a
        call number5
        ld de,t_of
        call print
        ld hl,(vn)
        xor a
        call number5
        jps .lines
.t:     call printat
.lines: xor a
.l:     push af
        ld c,C_TEXT
        call drawfield
        pop af
        inc a
        ld hl,nf
        cp (hl)
        jps nz,.l
        ld de,m_card
        jp bottomline
; Line A of the card, in colour C
drawfield: push af
        push bc
        add a,a
        add a,5
        ld b,a
        ld c,1
        call vat
        ld a,C_HEAD
        ld (ink),a
        pop bc
        pop af
        push af
        push bc
        call fname
        ex de,hl
        call print
        pop bc
        pop af
        push af
        ld a,c
        ld (ink),a
        pop af
        push af
        add a,a
        add a,5
        ld b,a
        ld c,12
        call vat
        pop af
        call slot
        ld b,FMAX
; the text HL, and spaces up to B places
padded: ld a,(hl)
        or a
        jps z,.sp
        inc hl
        call putc
        djnz padded
        ret
.sp:    ld a,' '
        call putc
        djnz .sp
        ret

; ===========================================================================
;  Typing on one line
; ===========================================================================
; HL = the text, A = how long it may be, B and C = where. Back with the key
; that ended it: RETURN, ESC, up, down or a function key
edline: ld (ebuf),hl
        ld (emax),a
        ld (ecell),bc
        call strlen
        ld (epos),a
.show:  ld bc,(ecell)
        call vat
        ld a,C_ACT
        ld (ink),a
        ld hl,(ebuf)
        ld a,(emax)
        ld b,a
        call padded
        ld bc,(ecell)
        ld a,(epos)
        add a,c
        ld c,a
        ld (cell),bc
        call getkey
        ld c,a
        ld hl,(ebuf)
        call strlen
        ld (elen),a
        ld hl,(ebuf)
        ld a,(epos)
        ld e,a
        ld d,0
        add hl,de               ; HL = at the cursor
        ld a,c
        cp &1C
        jps z,.left
        cp &1D
        jps z,.right
        cp 8
        jps z,.del
        cp 21                   ; CTRL+U: all of it
        jps z,.wipe
        cp 127
        jps nc,.end
        cp ' '
        jps c,.end
        cp '"'
        jps z,.quote
.in:    ld a,(elen)
        ld b,a
        ld a,(emax)
        cp b
        jps z,.show
        ld a,c                  ; everything from here one place on
.i:     ld b,(hl)
        ld (hl),a
        inc hl
        or a
        ld a,b
        jps nz,.i
        ld hl,epos
        inc (hl)
.typed: ld a,1
        ld (dirty),a
        jps .show
.quote: ld a,(ecell+1)          ; (BASIC would not like that in a name)
        cp 23
        jps z,.show
        jps .in
.left:  ld a,(epos)
        or a
        jps z,.show
        dec a
        jps .set
.right: ld a,(hl)
        or a
        jps z,.show
        ld a,(epos)
        inc a
.set:   ld (epos),a
        jps .show
.del:   ld a,(epos)
        or a
        jps z,.show
        dec a
        ld (epos),a
.d:     ld a,(hl)
        dec hl
        ld (hl),a
        inc hl
        inc hl
        or a
        jps nz,.d
        jps .typed
.wipe:  ld hl,(ebuf)
        ld (hl),0
        xor a
        ld (epos),a
        jps .typed
.end:   ld a,c
        cp 13
        ret z
        cp 27
        ret z
        cp &1E
        ret z
        cp &1F
        ret z
        cp &81
        ret nc
        jps .show

; A question on the bottom line: DE = the question, HL = the answer, C = how
; long it may be. Carry: ESC
ask:    push hl
        push bc
        call say
        pop bc
        ld b,0
.q:     ld a,(de)
        or a
        jps z,.at
        inc de
        inc b
        jps .q
.at:    ld a,c
        ld c,b
        ld b,23
        ld l,a                  ; not over the edge
        ld a,39
        sub c
        cp l
        jps c,.fit
        ld a,l
.fit:   pop hl
        push hl
        ld (emax),a
        ld a,(dirty)            ; (this is not about the card)
        push af
        ld a,(emax)
.more:  push hl
        push bc
        call edline
        pop bc
        pop hl
        cp 13
        jps z,.ok
        cp 27
        jps z,.esc
        ld a,(emax)
        jps .more
.ok:    pop af
        ld (dirty),a
        pop hl
        call unsay
        or a
        ret
.esc:   pop af
        ld (dirty),a
        pop hl
        call unsay
        scf
        ret

strlen: push bc
        ld b,0                  ; A = the length of the text HL
.l:     ld a,(hl)
        inc hl
        inc b
        or a
        jps nz,.l
        ld a,b
        dec a
        pop bc
        ret
lower:  cp 'A'
        ret c
        cp 'Z'+1
        ret nc
        or 32
        ret
upper:  cp 'a'
        ret c
        cp 'z'+1
        ret nc
        and &DF
        ret
; A = the answer to question DE, as a capital
query:  call say
        ld a,255
        ld (cell+1),a
        call getkey
        call upper
        push af
        call unsay
        pop af
        ret
wait:   ld a,255
        ld (cell+1),a
        call getkey
        push af
        call unsay
        pop af
        ret

; ===========================================================================
;  Order
; ===========================================================================
; Is card HL before card DE? Carry: yes. Two that are the same go by age
cards:  push hl
        push de
        ld a,(sortf)
        call getf
        ex de,hl
        ld a,(sortf)
        call getf
        ex de,hl
        call compare
        pop de
        pop hl
        ret nz
        or a
        sbc hl,de
        ret
; The texts HL and DE: carry = HL is first, Z = the same. Numbers go by what
; they are worth, so 9 is before 10
compare: ld b,0                 ; B = the letter before this one
.l:     ld a,(de)               ; the same letter in both: quickly on
        cp (hl)
        jps nz,.slow
        or a
        ret z
        cp '0'
        jps c,.same
        cp '9'+1
        jps c,.slow
.same:  ld b,a
        inc hl
        inc de
        jps .l
.slow:  ld a,b
        cp '.'                  ; (behind a point 5 is more than 45)
        jps z,.ch
        call isdig
        jps nc,.ch              ; (in the middle of digits after a point)
        ld a,(hl)
        call isdig
        jps c,.ch
        ld a,(de)
        call isdig
        jps c,.ch
.z1:    ld a,(hl)
        cp '0'
        jps nz,.z2
        inc hl
        jps .z1
.z2:    ld a,(de)
        cp '0'
        jps nz,.num
        inc de
        jps .z2
.num:   ld c,0                  ; C = what the first difference said
.r:     ld a,(hl)
        call isdig
        jps c,.hend
        ld a,(de)
        call isdig
        jps c,.more             ; HL has more digits
        cp (hl)
        jps z,.eq
        inc c
        dec c
        jps nz,.eq
        ld c,1                  ; HL is less
        jps nc,.eq
        inc c
.eq:    inc hl
        inc de
        jps .r
.more:  or 1                    ; NZ, no carry
        ret
.hend:  ld a,(de)
        call isdig
        jps c,.both
        or 1
        scf
        ret
.both:  dec c
        jps z,.less
        dec c
        jps z,.more
        ld b,' '                ; the same number: go on
        jps .l
.less:  or 1
        scf
        ret
.ch:    ld a,(de)
        call lower
        ld c,a
        ld a,(hl)
        ld b,a
        call lower
        cp c
        ret nz
        or a
        ret z
        inc hl
        inc de
        jps .l
; Carry: A is not a digit
isdig:  cp '0'
        ret c
        cp '9'+1
        ccf
        ret

; HL = the address of place HL in IDX
place:  add hl,hl
        ld de,IDX
        add hl,de
        ret
; Sort IDX (as D. L. Shell did it: far neighbours first)
sort:   ld hl,(total)
.gap:   srl h                   ; half of it, and always odd
        rr l
        ld a,h
        or l
        jps z,.g
        set 0,l
.g:     ld (sgap),hl
        ld a,h
        or l
        ret z
        ld (si),hl
.i:     ld hl,(si)
        ld de,(total)
        or a
        sbc hl,de
        jps nc,.nextgap
        add hl,de
        ld (sj),hl
        call place
        ld e,(hl)
        inc hl
        ld d,(hl)
        ld (st),de
.j:     ld hl,(sj)
        ld de,(sgap)
        or a
        sbc hl,de
        jps c,.set
        ld (keep),hl
        call place
        ld e,(hl)
        inc hl
        ld d,(hl)
        push de
        ld hl,(st)
        call cards
        pop bc
        jps nc,.set
        ld hl,(sj)
        call place
        ld (hl),c
        inc hl
        ld (hl),b
        ld hl,(keep)
        ld (sj),hl
        jps .j
.set:   ld hl,(sj)
        call place
        ld de,(st)
        ld (hl),e
        inc hl
        ld (hl),d
        ld hl,(si)
        inc hl
        ld (si),hl
        jps .i
.nextgap: ld hl,(sgap)
        jps .gap

; ===========================================================================
;  Which cards are in sight
; ===========================================================================
; VIEW from IDX, and (vc) at the card (curp) if it is there
review: call parse
        ld hl,(vc)
        ld (keep),hl
        ld hl,0
        ld (vn),hl
        ld hl,(total)
        ld (si),hl
        ld hl,IDX
        ld de,VIEW
.l:     push hl
        ld hl,(si)
        ld a,h
        or l
        dec hl
        ld (si),hl
        pop hl
        jps z,.end
        ld c,(hl)
        inc hl
        ld b,(hl)
        inc hl
        push hl
        push de
        push bc
        ld h,b
        ld l,c
        call match
        pop bc
        pop de
        jps c,.no
        ld hl,(curp)
        or a
        sbc hl,bc
        ld hl,(vn)
        jps nz,.other
        ld (keep),hl
.other: inc hl
        ld (vn),hl
        ld a,c
        ld (de),a
        inc de
        ld a,b
        ld (de),a
        inc de
.no:    pop hl
        jps .l
.end:   ld hl,(vn)              ; not further than the last
        ld a,h
        or l
        jps z,.set
        dec hl
        ld de,(keep)
        or a
        sbc hl,de
        add hl,de
        jps c,.set
        ex de,hl
.set:   ld (vc),hl
        ld hl,(vt)              ; and no empty screen
        ld de,(vn)
        or a
        sbc hl,de
        ret c
        ld hl,0
        ld (vt),hl
        ret

; FIND can be "fish" or "Town=Hyde"
parse:  ld a,255
        ld (ffield),a
        ld hl,FIND
        ld (ftext),hl
        ld c,0
.l:     ld a,(nf)
        cp c
        ret z
        ld a,c
        call fname
        ld de,FIND
.c:     ld a,(hl)
        or a
        jps z,.end
        call lower
        ld b,a
        ld a,(de)
        call lower
        cp b
        jps nz,.no
        inc hl
        inc de
        jps .c
.end:   ld a,(de)
        cp '='
        jps nz,.no
        inc de
        ld (ftext),de
        ld a,c
        ld (ffield),a
        ret
.no:    inc c
        jps .l

; Carry: card HL is not one of them
match:  ld de,(ftext)
        ld a,(de)
        or a
        ret z
        ld a,(ffield)
        inc a
        jps z,.all
        dec a
        call getf
        ld d,h                  ; from DE up to HL
        ld e,l
        xor a
.e:     cp (hl)
        inc hl
        jps nz,.e
        jps .go
.all:   ld e,(hl)
        ld d,0
        push hl
        add hl,de
        pop de
        inc de
.go:    ld b,h                  ; BC = the end
        ld c,l
.l:     ld a,e
        cp c
        jps nz,.try
        ld a,d
        cp b
        scf
        ret z
.try:   push de
        ld hl,(ftext)
.t:     ld a,(hl)
        or a
        jps z,.hit
        push bc
        call lower
        ld c,a
        ld a,(de)
        call lower
        cp c
        pop bc
        inc hl
        inc de
        jps z,.t
        pop de
        inc de
        jps .l
.hit:   pop de
        or a
        ret

; ===========================================================================
;  The box
; ===========================================================================
newbox: ld hl,t_magic
        ld de,HEAD
        ld bc,t_magend-t_magic
        ldir
        ld hl,0
        ld (curp),hl
        ld (vc),hl
        ld (vt),hl
        xor a
        ld (FIND),a
        ld (shift),a
        ret
; Look at the cards from CARDS on. Carry: this is not a box
openbox: ld hl,HEAD
        ld de,t_magic
        ld b,5
.m:     ld a,(de)
        cp (hl)
        inc hl
        inc de
        jps nz,.bad
        djnz .m
        ld a,(nf)
        dec a
        cp 8
        jps nc,.bad
        ld hl,0
        ld (total),hl
        ld hl,CARDS
        ld de,IDX
.l:     ld a,(hl)
        or a
        jps z,.end
        ex de,hl
        ld (hl),e
        inc hl
        ld (hl),d
        inc hl
        ex de,hl
        ld c,a
        ld b,0
        add hl,bc
        jps c,.bad
        push hl
        ld bc,DEND
        or a
        sbc hl,bc
        jps nc,.bad2
        ld hl,(total)
        inc hl
        ld (total),hl
        ld bc,MAXC+1
        sbc hl,bc
        jps z,.bad2
        pop hl
        jps .l
.end:   ld (cend),hl
        call sort
        call review
        or a
        ret
.bad2:  pop hl
.bad:   scf
        ret

k_box:  call remember
        ld hl,x_box
        call showpage
        xor a
.l:     push af
        add a,a
        add a,3
        ld b,a
        ld c,3
        call vat
        ld a,C_KEY
        ld (ink),a
        pop af
        push af
        add a,'1'
        call putc
        ld a,' '
        call putc
        ld a,' '
        call putc
        ld a,C_TEXT
        ld (ink),a
        pop af
        push af
        ld hl,nf
        cp (hl)
        jps nc,.none
        call fname
        ld b,12
        call padded
        pop af
        push af
        ld hl,sortf
        cp (hl)
        jps nz,.nx
        ld de,t_sorted
        call print
        jps .nx
.none:  ld a,'.'
        call putc
.nx:    pop af
        inc a
        cp 8
        jps nz,.l
        call wait
        call upper
        cp 27
        jp z,list
        cp &85
        jp z,list
        cp 'S'
        jps z,.sort
        sub '1'
        cp 8
        jps nc,k_box
        ld c,a
        ld a,(nf)               ; an old one, or the next new one
        cp c
        jps c,k_box
        ld a,c
        ld (item),a
        call fname
        ld de,ANS
        ld bc,11
        ldir
        ld a,(nf)
        ld hl,item
        cp (hl)
        jps nz,.old
        xor a
        ld (ANS),a
.old:   ld hl,ANS
        ld c,10
        ld de,m_line
        call ask
        jp c,k_box
        ld a,(ANS)
        or a
        jps z,.take
        ld a,(item)
        call fname
        ex de,hl
        ld hl,ANS
        ld bc,11
        ldir
        ld a,(nf)
        ld hl,item
        cp (hl)
        jps nz,.ch
        inc a
        ld (nf),a
.ch:    ld a,1
        ld (changed),a
        call review             ; (the question may be about its name)
        call header
        jp k_box
.take:  ld a,(nf)               ; no name: the last one can go
        dec a
        jp z,k_box
        ld hl,item
        cp (hl)
        ld de,m_last
        jps nz,.say
        ld (nf),a
        ld hl,sortf
        cp (hl)
        jps nz,.t2
        ld (hl),0
        call sort
.t2:    xor a
        ld (shift),a
        jps .ch
.say:   call say
        call wait
        jp k_box
.sort:  ld de,m_sort
        call query
        sub '1'
        ld hl,nf
        cp (hl)
        jp nc,k_box
        ld (sortf),a
        call sort
        jps .ch

; ===========================================================================
;  Files
; ===========================================================================
k_help: ld hl,x_help
        call showpage
        call wait
        jp list

k_files: call remember
        ld hl,x_files
        call showpage
        ld a,C_TEXT
        ld (ink),a
        ld bc,&0307
        ld de,name
        call printat
        ld bc,&0407
        call vat
        ld hl,DEND
        ld de,(cend)
        or a
        sbc hl,de
        xor a
        call number5
        ld de,t_free
        call print
.key:   ld a,255
        ld (cell+1),a
        call getkey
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
        jps z,.save
        cp 'L'
        jps z,.load
        cp 'N'
        jps z,.name
        cp 'P'
        jp z,plist
        cp 'A'
        jp z,labels
        cp 'W'
        jp z,letters
        cp 'X'
        jps z,.new
        cp 'Q'
        ret nz
        call sure
        ret nz
        xor a
        jps leave
.save:  ld a,(name)
        or a
        ld de,m_noname
        jp z,say
        ld hl,HEAD
        ld (fadr),hl
        ex de,hl
        ld hl,(cend)
        or a
        sbc hl,de
        inc hl
        ld (flen),hl
        ld a,1
        jps leave
.load:  call sure
        ret nz
        call askname
        ret c
        ld hl,HEAD
        ld (fadr),hl
        ld a,2
        jps leave
.name:  call askname
        pop hl
        jps k_files
.new:   call sure
        ret nz
        call newbox
        call openbox
        xor a
        ld (changed),a
        ld (name),a
.out:   pop hl
        jp list
leave:  ld (req),a              ; BASIC does it
        ld hl,PALBASE           ; the colours as BASIC knows them
        ld b,16
.p:     ld c,(hl)
        inc hl
        call vreg
        inc b
        bit 5,b
        jps z,.p
        ld ix,(oldix)
        ld iy,(oldiy)
        ld sp,(oldsp)
        ret
askname: ld hl,name
        ld c,8
        ld de,m_name
        jp ask
sure:   ld a,(changed)
        or a
        ret z
        ld de,m_sure
        call query
        cp 'Y'
        ret

; ===========================================================================
;  Letters to everybody in sight: a text of Copperplate with <Name> in it
; ===========================================================================
letters: ld hl,(vn)
        ld a,h
        or l
        ld de,m_nobody
        jp z,say
        call sure
        ret nz
        ld hl,lname
        ld c,8
        ld de,m_which
        call ask
        ret c
        ld a,(lname)
        or a
        ret z
        ld hl,(cend)
        inc hl
        ld (let),hl
        ld (fadr),hl
        ld a,3
        jp leave
; it is there: make them
merge:  call list
        ld hl,(let)
        ld de,t_copp
        ld b,5
.m:     ld a,(de)
        cp (hl)
        jps nz,.wrong
        inc hl
        inc de
        djnz .m
        ld de,11                ; to the end of it
        add hl,de
        push hl
        ex de,hl
        ld hl,DEND
        or a
        sbc hl,de
        ld b,h
        ld c,l
        pop hl
        ld de,m_big
        jps c,.say
        xor a
        cpir
        jps nz,.say
        ld (outs),hl
        ex de,hl
        ld hl,(let)             ; its page is ours
        ld bc,11
        ldir
        ld b,5
.z:     xor a
        ld (de),a
        inc de
        djnz .z
        ld (outp),de
        ld hl,0
        ld (pi),hl
.card:  ld hl,(pi)
        ld a,h
        or l
        ld a,12                 ; everybody a new page
        call nz,emit
        jps c,.big
        ld a,1
        ld (bol),a
        ld hl,(let)
        ld de,16
        add hl,de
.c:     ld a,(hl)
        or a
        jps z,.next
        inc hl
        cp '<'
        jps nz,.plain
        push hl
        call which
        jps c,.not
        pop de                  ; (not needed)
        push hl
        push af
        call pcard
        pop af
        call getf               ; HL = what is on the card
        ld a,(hl)
        or a
        jps nz,.some
        pop hl
        ld a,(bol)              ; a line with only this, and nothing in it
        or a
        jps z,.c
        ld a,(hl)
        cp 13
        jps nz,.c
        inc hl
        jps .c
.some:  ld a,(hl)
        or a
        jps z,.did
        inc hl
        call emit
        jps nc,.some
        pop hl
        jps .big
.did:   pop hl
        xor a
        ld (bol),a
        jps .c
.not:   pop hl
        ld a,'<'
.plain: call emit
        jps c,.big
        cp 13
        ld a,0
        jps nz,.b
        inc a
.b:     ld (bol),a
        jps .c
.next:  ld hl,(pi)
        inc hl
        ld (pi),hl
        ld de,(vn)
        or a
        sbc hl,de
        jps nz,.card
        xor a
        call emit
        jps c,.big
        ld hl,(outp)
        ld de,(outs)
        ld (fadr),de
        or a
        sbc hl,de
        ld (flen),hl
        ld hl,t_letters
        ld de,lname
        ld bc,9
        ldir
        call header
        ld hl,lname
        ld c,8
        ld de,m_callit
        call ask
        jp c,main
        ld a,(lname)
        or a
        jp z,main
        ld a,4
        jp leave
.wrong: ld de,m_notext
        jps .say
.big:   ld de,m_big
.say:   call say
        jp main
; A behind the letters. Carry: no more room. Keeps A, HL
emit:   push hl
        push de
        push af
        ld hl,(outp)
        ld de,DEND
        or a
        sbc hl,de
        jps nc,.no
        ld hl,(outp)            ; and Copperplate must have room for it
        ld de,(outs)
        or a
        sbc hl,de
        ld de,33000
        sbc hl,de
        jps nc,.no
        pop af
        ld hl,(outp)
        ld (hl),a
        inc hl
        ld (outp),hl
        pop de
        pop hl
        or a
        ret
.no:    pop af
        pop de
        pop hl
        scf
        ret
; HL = card (pi) of those in sight
pcard:  ld hl,(pi)
; HL = card HL of those in sight
vcard:  add hl,hl
        ld de,VIEW
        add hl,de
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        ret
; "Town>" at HL: A = 2, and HL behind it. Carry: no such line
which:  ld c,0
.l:     ld a,(nf)
        cp c
        scf
        ret z
        push hl
        ex de,hl
        ld a,c
        call fname
.c:     ld a,(hl)
        or a
        jps z,.end
        call lower
        ld b,a
        ld a,(de)
        call lower
        cp b
        jps nz,.no
        inc hl
        inc de
        jps .c
.end:   ld a,(de)
        cp '>'
        jps nz,.no
        inc de
        pop hl
        ex de,hl
        ld a,c
        or a
        ret
.no:    pop hl
        inc c
        jps .l

; ===========================================================================
;  Paper
; ===========================================================================
; Is there a printer? Carry: no. Otherwise ESC comes back to the menu
pbegin: in a,(PDATA)
        rrca
        ld de,m_noprint
        jps nc,.ok
        call say
        scf
        ret
.ok:    ld hl,(vn)
        ld a,h
        or l
        ld de,m_nobody
        jps nz,.go
        call say
        scf
        ret
.go:    ld de,m_print
        call say
        ld hl,2                 ; (the stack as it was for the caller)
        add hl,sp
        ld (psp),hl
        ld a,13
        call pout
        or a
        ret

; The cards in sight as a table
plist:  call pbegin
        ret c
        ld a,(nf)               ; how wide is every column?
        ld b,a
        ld c,0
        ld de,WID
.w:     ld a,c
        call fname
        call strlen
        ld (de),a
        inc de
        inc c
        djnz .w
        ld hl,0
.cw:    ld (pi),hl
        call pcard
        inc hl
        ld a,(nf)
        ld b,a
        ld de,WID
.f:     push hl
        call strlen
        pop hl
        ld c,a
        ld a,(de)
        cp c
        jps nc,.ok
        ld a,c
        ld (de),a
.ok:    inc de
        xor a
.e:     cp (hl)
        inc hl
        jps nz,.e
        djnz .f
        ld hl,(pi)
        inc hl
        ld de,(vn)
        or a
        sbc hl,de
        add hl,de
        jps nz,.cw
        ld a,(nf)               ; what fits in 132 small letters
        ld b,a
        ld hl,WID
        ld c,0
.sum:   ld a,(hl)
        add a,2
        add a,c
        jps c,.stop
        cp 135
        jps nc,.stop
        ld c,a
        inc hl
        djnz .sum
.stop:  ld a,(nf)
        sub b
        ld (item),a             ; that many columns
        ld a,c
        cp 83
        ld a,0
        jps c,.wide
        inc a
.wide:  ld (small),a
        ld hl,0
        ld (pi),hl
.page:  ld a,14                 ; the name of the box, wide
        call pout
        ld hl,name
        call pstr
        ld a,20
        call pout
        call pnl
        call pnl
        ld a,(small)
        or a
        ld a,15
        call nz,pout
        ld hl,t_bold
        call pstr
        ld c,0
.n:     ld a,c
        call fname
        call pcol
        ld a,(item)
        cp c
        jps nz,.n
        ld hl,t_nobold
        call pstr
        call pnl
        ld a,56
        ld (pline),a
.r:     call pcard
        inc hl
        ld c,0
.c:     push hl
        call pcol
        pop hl
        xor a
.e2:    cp (hl)
        inc hl
        jps nz,.e2
        ld a,(item)
        cp c
        jps nz,.c
        call pnl
        ld hl,(pi)
        inc hl
        ld (pi),hl
        ld de,(vn)
        or a
        sbc hl,de
        jps z,.done
        ld hl,pline
        dec (hl)
        jps nz,.r
        ld a,18
        call pout
        ld a,12
        call pout
        jps .page
.done:  ld a,18
        call pout
        ld a,12
        call pout
        jp unsay
; text HL in column C, and C one up
pcol:   push hl
        ld hl,WID
        ld b,0
        add hl,bc
        ld b,(hl)
        pop hl
        inc c
        ld a,(item)
        cp c
        jps z,pstr              ; (nothing behind the last one)
        inc b
        inc b
; text HL in B places
pfill:  ld a,(hl)
        or a
        jps z,.sp
        inc hl
        call pout
        djnz pfill
        ret
.sp:    ld a,' '
        call pout
        djnz .sp
        ret
pstr:   ld a,(hl)
        or a
        ret z
        inc hl
        call pout
        jps pstr

; Labels, two beside each other, six lines high: eleven on a page
labels: ld hl,DIGS
        ld c,15
        ld de,m_labels
        call ask
        ret c
        call pbegin
        ret c
        ld hl,0
        ld (pi),hl
.pair:  xor a
        ld (labk),a
.line:  ld hl,(pi)
        call labline
        ld b,40
        call pfill
        ld hl,(pi)
        inc hl
        ld de,(vn)
        or a
        sbc hl,de
        jps z,.one
        add hl,de
        call labline
        call pstr
.one:   call pnl
        ld a,(labk)
        inc a
        ld (labk),a
        cp 6
        jps nz,.line
        ld hl,(pi)
        inc hl
        inc hl
        ld (pi),hl
        ld de,(vn)
        or a
        sbc hl,de
        jps c,.pair
        ld a,12
        call pout
        jp unsay
; HL = what is on line (labk) of the label for card HL. Numbers without a comma
; between them go on one line; lines with nothing on them do not count
labline: call vcard
        ld (keep),hl
        xor a
        ld (LBUF),a
        ld a,(labk)
        cp 5
        jps nc,.this
        ld b,a
        ld hl,DIGS
.group: xor a
        ld (LBUF),a             ; begin a line
        ld de,LBUF
        ld c,39                 ; room on it, and one
.d:     ld a,(hl)
        or a
        jps z,.end
        inc hl
        cp ','
        jps z,.end
        sub '1'
        cp 8
        jps nc,.d
        push hl
        ld hl,(keep)
        call getf
        ld a,(hl)
        or a
        jps z,.no
        ld a,c                  ; a space between two
        cp 39
        ld a,' '
        call nz,.put
.copy:  ld a,(hl)
        inc hl
        or a
        jps z,.no
        call .put
        jps .copy
.no:    ld (de),a
        pop hl
        jps .d
.put:   dec c
        jps z,.full
        ld (de),a
        inc de
        ret
.full:  inc c
        ret
.end:   ld a,(LBUF)
        or a
        jps z,.more
        ld a,b
        or a
        jps z,.this
        dec b
.more:  ld a,(hl)
        or a
        jps nz,.group
        ld (LBUF),a
.this:  ld hl,LBUF
        ret

pnl:    ld a,13
        call pout
        ld a,10
pout:   push af
.w:     ld a,(ESCFLAG)
        or a
        jps nz,.esc
        in a,(PDATA)
        rrca
        jps c,.w
        pop af
        out (PDATA),a
        out (PDATA+1),a
        ret
.esc:   xor a
        ld (ESCFLAG),a
        ld sp,(psp)
        jp unsay

; ===========================================================================
;  The screen
; ===========================================================================
header: ld a,C_BAR
        ld (ink),a
        ld bc,0
        ld de,t_title
        call printat
        ld de,name
        call print
        ld a,(changed)
        or a
        ld a,' '
        jps z,.s
        ld a,'*'
.s:     call putc
        ld b,8
        ld de,name
.n:     ld a,(de)
        or a
        jps nz,.c
        ld a,' '
        call putc
        jps .m
.c:     inc de
.m:     djnz .n
        ld hl,(vn)
        ld a,4
        call number5
        ld de,t_of
        call print
        ld hl,(total)
        ld a,4
        call number5
        ld de,t_cards
        jp print
; LINE to line B of the screen
show:   ld c,0
        call vat
        ld hl,LINE
        ld bc,80*256+VDATA
        otir
        ret
; LINE full of spaces in colour A
blank:  push hl
        push bc
        ld hl,LINE
        ld b,40
.b:     ld (hl),' '
        inc hl
        ld (hl),a
        inc hl
        djnz .b
        pop bc
        pop hl
        ret
bottomline: ld a,1
        ld (said),a
        ld a,C_NOTE
        push de
        jp bottom
showpage: push hl
        ld a,C_TEXT
        call blank
        ld b,1
.r:     push bc
        call show
        pop bc
        inc b
        ld a,b
        cp 23
        jps nz,.r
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

; Wait for a key, with the cursor blinking at (cell). A = the key, 27 = ESC
getkey: ld a,(cell+1)
        inc a
        call nz,.look
.l:     ld a,(ESCFLAG)
        or a
        jps nz,.esc
        ld a,(KBTAIL)
        ld hl,KBHEAD
        cp (hl)
        jps nz,.got
        ld a,(FRAMES)
        and 16
        ld a,C_CUR
        jps z,.on
        ld a,(cch+1)
.on:    call .put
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
        ld a,(cch+1)
        call .put
        pop af
        ret
.put:   ld e,a                  ; the character there, in colour A
        ld bc,(cell)
        inc b
        ret z
        dec b
        call vat
        ld a,(cch)
        out (VDATA),a
        ld a,e
        out (VDATA),a
        ret
.look:  ld bc,(cell)
        call vat
        ld a,h
        and &3F
        ld h,a
        call vset
        in a,(VDATA)
        ld (cch),a
        in a,(VDATA)
        ld (cch+1),a
        ret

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
        ld bc,(23)*256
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
        ld bc,(23)*256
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
; Video RAM: HL = the address of row B, column C, and ready to write there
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

screen: ld hl,t_pal
        ld b,16
.p:     ld c,(hl)
        inc hl
        call vreg
        inc b
        bit 5,b
        jps z,.p
        ld bc,&0101             ; a border like the bars
        call vreg
        jp hints
t_pal:  db &00,&04,&3F,&30,&03,&2A,&3D,&1D, &00,&00,&00,&00,&00,&00,&00,&3E

; ===========================================================================
;  Texts
; ===========================================================================
t_magic: db "CARD",1,5,0,0
        db "Name",0,0,0,0,0,0,0
        db "Street",0,0,0,0,0
        db "Town",0,0,0,0,0,0,0
        db "Telephone",0,0
        db "Note",0,0,0,0,0,0,0
        ds 33
        db 0
t_magend:
t_copp: db "COPP",1
t_title: db " PIGEONHOLE  ",0
t_of:   db " of ",0
t_cards: db " cards",0
t_free: db " letters free",0
t_new:  db "A new card",0
t_sorted: db "sorted by this",0
t_hello: db "BOX",0,0,0,0,0
t_letters: db "LETTERS",0,0
t_digs: db "1,2,3",0
t_bold: db 27,"E",27,"-1",0
t_nobold: db 27,"F",27,"-0",0
m_hints: db "F1 help F2 new F3 find F4 files F5 box",0
m_card: db "ESC: back to the list",0
m_welcome: db "An empty box. F2 writes the first card",0
m_failed: db "That did not work. Try again?",0
m_notbox: db "That was not a box. Here is a new one",0
m_saved: db "The box is saved.",0
m_loaded: db "Here it is.",0
m_letters: db "Saved. Copperplate can print them",0
m_full: db "The memory is full",0
m_many: db "800 cards is all that fits in a box",0
m_none: db "Not a single one. ESC shows them all",0
m_del:  db "Throw this card away? Y or N",0
m_find: db "Find: ",0
m_name: db "Name: ",0
m_line: db "What goes here? ",0
m_last: db "Only the last one can go",0
m_sort: db "Sort by which number?",0
m_sure: db "Not saved yet! Go on? Y or N",0
m_noname: db "It needs a name first: N",0
m_nobody: db "There is nobody in sight",0
m_which: db "Which letter? ",0
m_callit: db "Save them as: ",0
m_notext: db "That is not a text of Copperplate",0
m_big:  db "Too much for the memory. Find fewer",0
m_print: db "Printing. ESC stops it",0
m_noprint: db "Is there a printer, and is it on?",0
m_labels: db "Lines, such as 12,3,4: ",0
x_box:  db 1,3,C_HEAD,"The lines on a card",0
        db 19,3,C_KEY,"1-8",0, 19,8,C_TEXT,"another name, or a new line",0
        db 20,3,C_KEY,"S",0, 20,8,C_TEXT,"Sort by another line",0
        db 22,3,C_HEAD,"ESC: back to the list",0
        db 255
x_files: db 3,1,C_HEAD,"Name:",0
        db 7,3,C_KEY,"S",0, 7,6,C_TEXT,"Save the box",0
        db 8,3,C_KEY,"L",0, 8,6,C_TEXT,"Load a box",0
        db 9,3,C_KEY,"N",0, 9,6,C_TEXT,"another Name",0
        db 11,1,C_HEAD,"With the cards in sight:",0
        db 12,3,C_KEY,"P",0, 12,6,C_TEXT,"Print a list",0
        db 13,3,C_KEY,"A",0, 13,6,C_TEXT,"print Address labels",0
        db 14,3,C_KEY,"W",0, 14,6,C_TEXT,"Write them all a letter",0
        db 16,3,C_KEY,"X",0, 16,6,C_TEXT,"throw it away and begin a new one",0
        db 17,3,C_KEY,"Q",0, 17,6,C_TEXT,"Quit, to BASIC",0
        db 19,3,C_HEAD,"To try: CLUB, REPAIRS, TAPES",0
        db 20,3,C_HEAD,"and the letter INVITE",0
        db 22,3,C_HEAD,"F4 or ESC: back to the list",0
        db 255
x_help: db 1,1,C_HEAD,"The list",0
        db 2,1,C_KEY,"Up, down",0, 2,15,C_TEXT,"another card",0
        db 3,1,C_KEY," with CTRL",0, 3,15,C_TEXT,"a whole screen",0
        db 4,1,C_KEY,"Left, right",0, 4,15,C_TEXT,"see other lines",0
        db 5,1,C_KEY,"A letter",0, 5,15,C_TEXT,"go to it",0
        db 6,1,C_KEY,"RETURN",0, 6,15,C_TEXT,"open the card",0
        db 7,1,C_KEY,"DEL",0, 7,15,C_TEXT,"throw it away",0
        db 8,1,C_KEY,"F2",0, 8,15,C_TEXT,"a new card",0
        db 9,1,C_KEY,"F3",0, 9,15,C_TEXT,"find: hyde, or Town=hyde",0
        db 10,1,C_KEY,"ESC",0, 10,15,C_TEXT,"all cards in sight",0
        db 11,1,C_KEY,"F4",0, 11,15,C_TEXT,"save, load, print, write",0
        db 12,1,C_KEY,"F5",0, 12,15,C_TEXT,"names of lines, sorting",0
        db 14,1,C_HEAD,"A card",0
        db 15,1,C_KEY,"Up, down",0, 15,15,C_TEXT,"another line",0
        db 16,1,C_KEY," with CTRL",0, 16,15,C_TEXT,"another card",0
        db 17,1,C_KEY,"RETURN",0, 17,15,C_TEXT,"the next line",0
        db 18,1,C_KEY,"CTRL+U",0, 18,15,C_TEXT,"empty the line",0
        db 19,1,C_KEY,"F2",0, 19,15,C_TEXT,"a new card",0
        db 20,1,C_KEY,"ESC",0, 20,15,C_TEXT,"back to the list",0
        db 255
codeend:
