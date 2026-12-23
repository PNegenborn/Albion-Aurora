; ===========================================================================
;  LEDGER: a spreadsheet for the Albion Aurora.
;  Mark Doyle, Albion Micro, 1985
;
;  &5000 start  ·  &5003 come back after BASIC has done something
;  &7800 says what BASIC has to do: 0 nothing, 1 save the sheet, 2 load one
;
;  26 columns, 99 rows. The sheet is at &9400: "LEDG", a version, the cursor,
;  26 widths, and then a record for every cell with something in it, one
;  behind the other, with a 0 at the end. The index at &7F00 says for every
;  cell where its record is. Sums are done by float.inc, a copy of the maths
;  library of BASIC: the ROM promises nobody that its routines stay in place.
; ===========================================================================
        org &5000
VDATA   equ &10
VCTRL   equ &11
VREG    equ &12
VVAL    equ &13
PDATA   equ &50                 ; the printer
FRAMES  equ &4000               ; what the ROM keeps
KEYBUF  equ &4003
KBHEAD  equ &4013
KBTAIL  equ &4014
SHIFTS  equ &4032
ESCFLAG equ &4036
PALBASE equ &4080

V       equ &7A00
STACK   equ &7F00
IDX     equ &7F00               ; 26 x 99 addresses
SHEET   equ &9400
WIDTHS  equ SHEET+7
RECS    equ SHEET+40
LIMIT   equ &FF00
NCOLS   equ 26
NROWS   equ 99
ROWS    equ 20                  ; on the screen, from line 3
ROOM    equ 37                  ; places behind the row numbers
LONG    equ 100                 ; characters you can type in a cell

; a record: length, column, row, and:
R_TYPE  equ 3                   ; 0 nothing, 1 text, 2 number, 3 formula
R_FORM  equ 4                   ; bits 0-2 decimals + 1 (0: as it comes),
                                ; 3 percent, 4 pound, 5-6 left, right or middle, 7 commas
R_STATE equ 5                   ; 0 good, 1-6 a mistake, 255 not worked out yet
R_VAL   equ 6
R_TEXT  equ 11                  ; ends with 0

E_WRONG equ 1
E_DIV   equ 2
E_BIG   equ 3
E_VAL   equ 4
E_LOOP  equ 5
E_REF   equ 6
E_WAIT  equ 255

req     equ V                   ; BASIC reads these:
done    equ V+1                 ; and says here that it worked
tlen    equ V+2
name    equ V+16                ; 9
hend    equ V+26                ; the 0 behind the last record
crow    equ V+28                ; the cursor
ccol    equ V+29
arow    equ V+30                ; the other corner of what is chosen
acol    equ V+31
selon   equ V+32
top     equ V+33                ; first row and column on the screen
left    equ V+34
r1      equ V+35                ; what is chosen, in order
c1      equ V+36
r2      equ V+37
c2      equ V+38
clip    equ V+39                ; 4: r1 c1 r2 c2 of what was copied
clipon  equ V+43
changed equ V+44
said    equ V+45
ink     equ V+46
cell    equ V+47                ; 2: where the cursor blinks; row 255: nowhere
cch     equ V+49                ; 2
oldsp   equ V+51
oldix   equ V+53
oldiy   equ V+55
askbuf  equ V+57
asklen  equ V+59
epos    equ V+60                ; the line you are typing
eoff    equ V+61
emode   equ V+62                ; 1: the arrows move in the text
oldrow  equ V+63
oldtop  equ V+64
oldleft equ V+65
; the evaluator
evsp    equ V+66
depth   equ V+68
dry     equ V+69                ; 1: only read, do not calculate
absf    equ V+70
TMP     equ V+71                ; 5
PB      equ V+76                ; 5
ACC     equ V+81                ; 5, and behind it:
amode   equ ACC+5
acnt    equ ACC+6
q1      equ V+90                ; the corners of a range
q2      equ V+92
; changing the sheet
NT      equ V+94                ; type and format for setcell
NF      equ V+95
newl    equ V+96
prog    equ V+97
pend    equ V+98
delta   equ V+99                ; reloc: 2: rows, columns
rmode   equ V+101               ; reloc: 0 copy, 1 rows, 2 columns
at      equ V+102
inch    equ V+103               ; 1 or -1
drow    equ V+104               ; paste
dcol    equ V+105
srow    equ V+106
scol    equ V+107
nrow    equ V+108
ncol    equ V+109
ir      equ V+110
ic      equ V+111
; drawing
xpos      equ V+112
lw      equ V+113
lc      equ V+114
lr      equ V+115
bg      equ V+116
spill   equ V+117               ; 2
spcol   equ V+119
fw      equ V+120
ff      equ V+121
neg  equ V+122
FA      equ V+124               ; 7
FB      equ V+131               ; 7
FX      equ V+138
FT      equ V+143
FU      equ V+148
VTYPE   equ V+153
STRLEN  equ V+154
STRPTR  equ V+155
DEXP    equ V+157
fd      equ V+158
key     equ V+159
MQ      equ V+242             ; 5, for the maths
prev    equ V+165
touch   equ V+166
stripe  equ V+167
todo    equ V+254
wmax    equ V+247               ; where a line ends, + 1: 41, or 81 on paper
band    equ V+248               ; print: the first column on this sheet
lastr   equ V+249
lastc   equ V+250
lines   equ V+251
psp     equ V+252               ; 2
val     equ V+160               ; 5
STRBUF  equ V+168               ; 48
DIG     equ V+216               ; 12: ten digits
OUT     equ V+228               ; 24: a number as it will be shown
LINE    equ V+256               ; 160: a line of the screen, or of the paper
TX      equ V+416               ; 144: the text of a cell

C_BAR   equ &4F
C_HEAD  equ &4C
C_HERE  equ &CF
C_SAY   equ &0E
C_NOTE  equ &05
C_TEXT  equ &0F
C_KEY   equ &0C
C_CUR   equ &F0
I_LABEL equ 14
I_NUM   equ 15
I_FORM  equ 13
I_NEG   equ 10
I_ERR   equ 11

        jp cold
        jp again

cold:   ld hl,V
        ld de,V+1
        ld bc,STACK-V-257
        ld (hl),0
        ldir
        call newsheet
        ld hl,t_hello
        ld de,name
        ld bc,8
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
        ld a,b
        or a
        ld de,m_welcome
        jps z,.fresh
        dec a
        jps z,.saved
        ld a,c                  ; loading
        or a
        ld de,m_failed
        jps z,.check
        ld de,m_loaded
.fresh:
.check: push de
        call findend
        pop de
        jps nc,.ok
        push de
        call newsheet
        pop de
        ld de,m_nosheet
.ok:    push de
        xor a
        ld (changed),a
        ld (selon),a
        ld (clipon),a
        ld a,(SHEET+5)
        ld (crow),a
        ld a,(SHEET+6)
        ld (ccol),a
        call recalc
        jps .show
.saved: ld a,c
        or a
        ld de,m_failed
        jps z,.s2
        xor a
        ld (changed),a
        ld de,m_saved
.s2:    push de
.show:  call fit
        call drawall
        pop de
        call say

; ---------------------------------------------------------------------------
main:   ld sp,STACK
        call header
        call showtext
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
.char:  ld a,c
        cp ' '
        ret c
        cp 127
        ret nc
        ld (TX),a               ; begin a new cell with this
        xor a
        ld (TX+1),a
        ld (emode),a
        inc a
        ld (epos),a
        jp edit

t_keys: db 13
        dw k_down1
        db 9
        dw k_right1
        db 8
        dw k_del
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
        db 22
        dw k_paste
        db 7
        dw k_goto
        db &81
        dw k_help
        db &82
        dw k_edit
        db &83
        dw k_format
        db &84
        dw k_files
        db &85
        dw k_sheet
        db 0,0,0

; ===========================================================================
;  Walking about
; ===========================================================================
k_down1: ld de,&0100
        jps plain
k_right1: ld de,&0001
plain:  xor a
        jps move
k_left: ld de,&00FF
        jps shifted
k_right: ld de,&0001
        jps shifted
k_up:   ld de,&FF00
        jps shifted
k_down: ld de,&0100
shifted: ld a,(SHIFTS)
        bit 1,a                 ; CTRL: a page
        jps z,.s
        ld c,a
        ld a,d
        add a,a
        add a,a
        add a,a
        add a,a
        ld d,a
        ld a,e
        add a,a
        add a,a
        ld e,a
        ld a,c
.s:     and 1
; D rows down, E columns to the right; A = 1: stretch what is chosen
move:   ld hl,selon
        ld b,(hl)
        ld (hl),a
        ld c,0                  ; C = 1: draw everything
        or a
        jps nz,.stretch
        or b
        jps z,.go
        inc c
        jps .go
.stretch: ld a,b
        or a
        jps nz,.st2
        ld hl,(crow)            ; (row and column)
        ld (arow),hl
.st2:   ld a,e                  ; one row: only two rows change
        or a
        jps nz,.all
        ld a,d
        dec a
        jps z,.go
        add a,2
        jps z,.go
.all:   inc c
.go:    ld a,(crow)
        ld (oldrow),a
        add a,d
        bit 7,d
        jps z,.r1
        bit 7,a
        jps z,.r2
        xor a
.r1:    cp NROWS
        jps c,.r2
        ld a,NROWS-1
.r2:    ld (crow),a
        ld a,(ccol)
        add a,e
        bit 7,e
        jps z,.c1
        bit 7,a
        jps z,.c2
        xor a
.c1:    cp NCOLS
        jps c,.c2
        ld a,NCOLS-1
.c2:    ld (ccol),a
        ld hl,(top)
        ld (oldtop),hl
        push bc
        call fit
        pop bc
        ld a,c
        or a
        jp nz,drawall
        ld hl,left
        ld a,(oldleft)
        cp (hl)
        jp nz,drawall
        ld hl,oldtop
        ld a,(top)
        sub (hl)
        jps z,.rows
        inc a
        jps z,.up
        cp 2
        jp nz,drawall
        call rollup
        jps .rows
.up:    call rolldown
.rows:  call letters
        ld a,(oldrow)
        call drawrow
        ld a,(crow)
        jp drawrow

; Make sure that the cursor is on the screen
fit:    ld a,(crow)
        ld hl,top
        cp (hl)
        jps nc,.low
        ld (hl),a
.low:   sub ROWS-1
        jps c,.cols
        cp (hl)
        jps c,.cols
        ld (hl),a
.cols:  ld a,(ccol)
        ld hl,left
        cp (hl)
        jps nc,.r
        ld (hl),a
.r:     ld a,(left)             ; the widths from there to here
        ld c,a
        ld b,0
.w:     push bc
        ld b,0
        ld hl,WIDTHS
        add hl,bc
        pop bc
        ld a,(hl)
        add a,b
        ld b,a
        ld a,(ccol)
        cp c
        jps z,.sum
        inc c
        jps .w
.sum:   ld a,b
        cp ROOM+1
        ret c
        ld hl,left
        inc (hl)
        jps .r

k_goto: ld de,m_goto
        ld hl,TX
        ld (hl),0
        ld c,3
        call ask
        ret c
        ld a,(TX)
        or a
        ret z
        call capitals
        ld ix,TX
        call getref
        ld de,m_nocell
        jp c,say
        ld a,(ix+0)
        or a
        jp nz,say
        ld a,b
        ld (crow),a
        ld a,c
        ld (ccol),a
        xor a
        ld (selon),a
        call fit
        jp drawall

; What is chosen, in order: r1 c1 r2 c2
chosen: ld hl,(crow)
        ld d,h
        ld e,l
        ld a,(selon)
        or a
        jps z,.one
        ld de,(arow)
.one:   ld a,l                  ; L, E rows; H, D columns
        cp e
        jps c,.r
        ld l,e
        ld e,a
.r:     ld a,h
        cp d
        jps c,.c
        ld h,d
        ld d,a
.c:     ld (r1),hl
        ld (r2),de
        ret

; ===========================================================================
;  Typing in a cell
; ===========================================================================
k_edit: xor a
        ld (TX),a
        call here
        call nz,fetch
        ld a,1
        ld (emode),a
        ld hl,TX
        call strlen
        ld (epos),a
edit:   call showedit
        call getkey
        ld (key),a
        push af
        call unsay
        pop af
        ld hl,edit
        push hl
        cp 27
        jps z,.esc
        cp 13
        ld de,&0100
        jp z,enter
        cp 9
        ld de,&0001
        jp z,enter
        cp &1E
        ld de,&FF00
        jp z,enter
        cp &1F
        ld de,&0100
        jp z,enter
        cp 8
        jps z,.del
        cp &1C
        jps z,.left
        cp &1D
        jps z,.right
        cp ' '
        ret c
        cp 127
        ret nc
        ld hl,TX                ; put it in
        call strlen
        cp LONG
        ld de,m_long
        jp nc,say
        ld hl,(epos)
        ld h,0
        ld de,TX
        add hl,de
        ld a,(key)
.ins:   ld c,(hl)
        ld (hl),a
        inc hl
        or a
        ld a,c
        jps nz,.ins
        ld hl,epos
        inc (hl)
        ret
.esc:   pop hl
        ret
.del:   ld a,(epos)
        or a
        ret z
        dec a
        ld (epos),a
        ld e,a
        ld d,0
        ld hl,TX
        add hl,de
        ld d,h
        ld e,l
        inc hl
.d:     ld a,(hl)
        ld (de),a
        inc hl
        inc de
        or a
        jps nz,.d
        ret
.left:  ld a,(emode)
        or a
        ld de,&00FF
        jps z,enter
        ld a,(epos)
        or a
        ret z
        dec a
        ld (epos),a
        ret
.right: ld a,(emode)
        or a
        ld de,&0001
        jps z,enter
        ld hl,TX
        call strlen
        ld hl,epos
        cp (hl)
        ret z
        inc (hl)
        ret

; Put the text in the cell, and go DE further. Something wrong: stay.
enter:  push de
        call classify
        jps nc,.good
        pop de
        ld de,m_big
        ld a,b
        cp E_BIG
        jps z,.tell
        push ix                 ; the cursor to the mistake
        pop hl
        ld de,TX
        or a
        sbc hl,de
        ld a,l
        ld (epos),a
        ld a,1
        ld (emode),a
        ld de,m_wrong
.tell:  jp say
.good:  ld bc,(crow)            ; C = row, B = column
        ld a,b
        ld b,c
        ld c,a
        call setcell
        ld de,m_full
        jps c,.full
        ld a,1
        ld (changed),a
        call recalc
        call drawall
        pop de
        pop hl                  ; not back to edit
        xor a
        jp move
.full:  pop hl
        jp say

; What is in TX? NT and NF for setcell; NF is the old format if there was
; one. Carry: a mistake at IX, B says which.
classify:
        call here
        ld a,0
        jps z,.f
        ld de,R_FORM
        add hl,de
        ld a,(hl)
.f:     ld (NF),a
        ld a,(TX)
        or a
        jps z,.type
        cp '='
        jps z,.form
        call numparse
        ld a,2
        jps nc,.num
        ld a,1
.type:  ld (NT),a
        or a
        ret
.num:   ld (NT),a
        ld a,(NF)               ; 17.5% and £3 say themselves how they look
        and &9F
        ret nz
        ld a,(TX)
        cp '-'
        ld a,(TX+1)
        jps z,.p
        ld a,(TX)
.p:     cp '`'
        ld a,&13
        jps z,.set
        ld a,(ix-1)
        cp '%'
        jps z,.pc
        or a
        ret
.pc:    ld hl,TX
        ld b,9                  ; no decimals, or as many as there are
        ld c,0
.look:  ld a,(hl)
        inc hl
        cp '%'
        jps z,.pset
        cp '.'
        jps nz,.nd
        ld c,1
        jps .look
.nd:    ld a,b
        add a,c
        ld b,a
        jps .look
.pset:  ld a,b
        cp 14
        jps c,.set
        ld a,13
.set:   ld hl,NF
        or (hl)
        ld (hl),a
        or a
        ret
.form:  call capitals
        ld a,1
        ld (dry),a
        ld ix,TX+1
        call eval
        ld b,a
        ld a,3
        ld (NT),a
        ld a,b
        or a
        ret z
        scf
        ret

capitals: ld hl,TX
.l:     ld a,(hl)
        or a
        ret z
        call upper
        ld (hl),a
        inc hl
        jps .l
upper:  cp 'a'
        ret c
        cp 'z'+1
        ret nc
        sub 32
        ret

; Is TX a number? Then FA is it, and IX is behind it. Carry: no
numparse:
        ld ix,TX
        ld a,(ix+0)
        ld c,a
        cp '-'
        jps z,.s
        cp '+'
        jps nz,.n
.s:     inc ix
.n:     ld a,(ix+0)
        cp '`'
        jps nz,.d
        inc ix
        ld a,(ix+0)
.d:     cp '.'
        jps nz,.d2
        ld a,(ix+1)
.d2:    sub '0'
        cp 10
        ccf
        ret c
        push bc
        call .read
        pop bc
        or a
        scf
        ret nz
        ld a,c
        cp '-'
        call z,fa_neg
        ld a,(ix+0)
        cp '%'
        jps nz,.end
        inc ix
        ld a,-2
        call fa_pow10
.end:   ld a,(ix+0)
        or a
        ret z
        scf
        ret
.read:  ld (evsp),sp            ; (too big: A is not 0)
        call number
        xor a
        ret

; ===========================================================================
;  The sheet
; ===========================================================================
newsheet:
        ld hl,t_magic
        ld de,SHEET
        ld bc,7
        ldir
        ld b,NCOLS
        ld a,9
.w:     ld (de),a
        inc de
        djnz .w
        ld b,RECS-WIDTHS-NCOLS+1
        xor a
.z:     ld (de),a
        inc de
        djnz .z
        ld (clipon),a
        ld (selon),a
        ld hl,0
        ld (crow),hl
        ld (top),hl
        ; and find the end of it
; Read the records from the start: the end, and the index. Carry: no sheet
findend: push bc
        call .do
        pop bc
        ret
.do:    ld hl,SHEET
        ld de,t_magic
        ld b,5
.m:     ld a,(de)
        cp (hl)
        scf
        ret nz
        inc hl
        inc de
        djnz .m
        ld a,(hl)               ; the cursor
        cp NROWS
        ccf
        ret c
        inc hl
        ld a,(hl)
        cp NCOLS
        ccf
        ret c
        inc hl
        ld b,NCOLS
.wid:   ld a,(hl)
        inc hl
        cp 3
        ret c
        cp ROOM
        ccf
        ret c
        djnz .wid
        ld hl,RECS
.r:     ld a,(hl)
        or a
        jps z,.end
        cp R_TEXT+1
        ret c
        inc hl
        ld a,(hl)
        cp NCOLS
        ccf
        ret c
        inc hl
        ld a,(hl)
        cp NROWS
        ccf
        ret c
        dec hl
        dec hl
        ld e,(hl)
        ld d,0
        add hl,de
        ret c
        dec hl
        ld a,(hl)
        or a
        scf
        ret nz
        inc hl
        ld a,h
        cp LIMIT/256
        ccf
        ret c
        jps .r
.end:   ld (hend),hl
reindex: ld hl,IDX
        ld de,IDX+1
        ld bc,NCOLS*NROWS*2-1
        ld (hl),0
        ldir
        ld hl,RECS
; Write in the index where the records from HL on are
fixtail: ld a,(hl)
        or a
        ret z
        push hl
        inc hl
        ld c,(hl)
        inc hl
        ld b,(hl)
        call index
        pop de
        ld (hl),e
        inc hl
        ld (hl),d
        ex de,hl
        ld e,(hl)
        ld d,0
        add hl,de
        jps fixtail

; HL = the place in the index of row B, column C
index:  ld l,b
        ld h,0
        add hl,hl
        add hl,hl
        ld d,h
        ld e,l                  ; 4 x
        add hl,hl
        add hl,hl               ; 16 x
        ex de,hl
        add hl,de
        ex de,hl                ; 20 x
        add hl,hl
        add hl,de               ; 52 x
        ld e,c
        ld d,0
        add hl,de
        add hl,de
        ld de,IDX
        add hl,de
        ret
; HL = the record of row B, column C. Z: there is none
here:   ld a,(crow)
        ld b,a
        ld a,(ccol)
        ld c,a
find:   call index
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        or h
        ret

; The text of record HL to TX
fetch:  push bc
        ld de,R_TEXT
        add hl,de
        ld de,TX
.l:     ld a,(hl)
        ld (de),a
        inc hl
        inc de
        or a
        jps nz,.l
        pop bc
        ret
strlen: push hl
        ld b,255
.l:     ld a,(hl)
        inc hl
        inc b
        or a
        jps nz,.l
        ld a,b
        pop hl
        ret

; Row B, column C becomes TX, type NT, format NF. Carry: no room
setcell: ld a,(NT)
        or a
        jps nz,.some
        ld (TX),a               ; nothing in it, but perhaps a format
        ld a,(NF)
        or a
        jps z,.len
.some:  push bc
        ld hl,TX
        call strlen
        pop bc
        add a,R_TEXT+1
.len:   ld (newl),a
        call find
        jps nz,.have
        ld a,(newl)
        or a
        ret z
        ld hl,(hend)
.have:  push bc
        push hl
        ld a,(newl)
        call resize
        pop hl
        pop bc
        ret c
        ld a,(newl)
        or a
        jps nz,.fill
        push hl                 ; it is gone
        call index
        ld (hl),0
        inc hl
        ld (hl),0
        pop hl
        call fixtail
        or a
        ret
.fill:  push hl
        ld (hl),a
        inc hl
        ld (hl),c
        inc hl
        ld (hl),b
        inc hl
        ld a,(NT)
        ld (hl),a
        inc hl
        ld a,(NF)
        ld (hl),a
        inc hl
        ld (hl),0
        inc hl
        push hl
        ld de,R_TEXT-R_VAL
        add hl,de
        ld de,TX
.t:     ld a,(de)
        ld (hl),a
        inc hl
        inc de
        or a
        jps nz,.t
        pop hl
        ld a,(NT)
        cp 2
        jps nz,.done
        push hl
        call numparse
        pop hl
        call fa_store
.done:  pop hl
        call fixtail
        or a
        ret

; Record HL gets length A (0: it goes). What follows moves. Carry: no room
resize: ld e,(hl)
        ld d,0
        cp e
        ret z
        jps c,.less
        push hl
        sub e
        ld c,a
        ld b,0
        add hl,de               ; the tail
        ex de,hl
        ld hl,(hend)
        push hl
        add hl,bc
        jps c,.full
        ld a,h
        cp LIMIT/256
        jps nc,.full
        ld (hend),hl
        ex (sp),hl              ; HL = old end, on the stack the new one
        push hl
        or a
        sbc hl,de
        inc hl
        ld b,h
        ld c,l
        pop hl
        pop de
        lddr
        pop hl
        or a
        ret
.full:  pop hl
        pop hl
        scf
        ret
.less:  push hl
        ld c,a
        ld b,0
        push hl
        add hl,bc
        ex (sp),hl              ; on the stack: to
        add hl,de               ; from
        ex de,hl
        ld hl,(hend)
        or a
        sbc hl,de
        inc hl
        ld b,h
        ld c,l
        ex de,hl
        pop de
        ldir
        dec de
        ld (hend),de
        pop hl
        or a
        ret

; Work out every formula. A formula that needs one that is not ready yet
; waits for the next round. If a round brings nothing, they wait for each other.
recalc: ld hl,RECS
.mark:  ld a,(hl)
        or a
        jps z,.round
        push hl
        inc hl
        inc hl
        inc hl
        ld a,(hl)
        cp 3
        jps nz,.no
        inc hl
        inc hl
        ld (hl),E_WAIT
.no:    pop hl
        call nextrec
        jps .mark
.round: xor a
        ld (prog),a
        ld (pend),a
        ld hl,RECS
.rec:   ld a,(hl)
        or a
        jps z,.over
        push hl
        ld de,R_STATE
        add hl,de
        ld a,(hl)
        inc a
        jps nz,.next
        push hl
        ld de,R_TEXT-R_STATE+1
        add hl,de
        push hl
        pop ix
        xor a
        ld (dry),a
        call eval
        pop hl
        cp E_WAIT
        jps z,.wait
        ld (hl),a
        inc hl
        or a
        call z,fa_store
        ld a,1
        ld (prog),a
        jps .next
.wait:  ld a,1
        ld (pend),a
.next:  pop hl
        call nextrec
        jps .rec
.over:  ld a,(pend)
        or a
        ret z
        ld a,(prog)
        or a
        jps nz,.round
        ld hl,RECS
.loop:  ld a,(hl)
        or a
        ret z
        push hl
        ld de,R_STATE
        add hl,de
        ld a,(hl)
        inc a
        jps nz,.fine
        ld (hl),E_LOOP
.fine:  pop hl
        call nextrec
        jps .loop
nextrec: ld e,(hl)
        ld d,0
        add hl,de
        ret

; ===========================================================================
;  Formulas
; ===========================================================================
; FA = the formula at IX. A = 0, or what is wrong with it (then IX is there)
eval:   ld (evsp),sp
        xor a
        ld (depth),a
        call expr
        call skip
        jps nz,wrong
        ret
wrong:  ld a,E_WRONG
fail:   ld sp,(evsp)
        or a
        ret
err_divzero: ld a,E_DIV
        jps fail
err_toobig: ld a,E_BIG
        jps fail
err_badvalue: ld a,E_VAL
        jps fail

skip:   ld a,(ix+0)
        cp ' '
        jps nz,.x
        inc ix
        jps skip
.x:     or a
        ret

; FA on the stack, and back
pushfa: ld hl,TMP
        call fa_store
        pop hl
        ld de,(TMP)
        push de
        ld de,(TMP+2)
        push de
        ld a,(TMP+4)
        push af
        jp (hl)
popfa:  pop hl
        pop af
        ld (TMP+4),a
        pop de
        ld (TMP+2),de
        pop de
        ld (TMP),de
        push hl
        ld hl,TMP
        jp fa_load
; Do HL, unless we only read
op:     ld a,(dry)
        or a
        ret nz
        jp (hl)

expr:   ld hl,depth
        inc (hl)
        ld a,(hl)
        cp 13
        jps nc,wrong
        call sum
        call skip
        ld b,0                  ; 1 less, 2 equal, 4 more
.op:    ld a,(ix+0)
        cp '<'
        jps nz,.o1
        set 0,b
        jps .o
.o1:    cp '='
        jps nz,.o2
        set 1,b
        jps .o
.o2:    cp '>'
        jps nz,.got
        set 2,b
.o:     inc ix
        jps .op
.got:   ld a,b
        or a
        jps z,.ret
        push bc
        call pushfa
        call sum
        call fb_from_fa
        call popfa
        call fcmp
        pop bc
        and b
        ld hl,0
        jps z,.no
        inc hl
.no:    call fa_from_int
.ret:   ld hl,depth
        dec (hl)
        ret

sum:    call term
.l:     call skip
        ld hl,fadd
        cp '+'
        jps z,.do
        ld hl,fsub
        cp '-'
        ret nz
.do:    inc ix
        push hl
        call pushfa
        call term
        call fb_from_fa
        call popfa
        pop hl
        call op
        jps .l
term:   call unary
.l:     call skip
        ld hl,fmul
        cp '*'
        jps z,.do
        ld hl,fdiv
        cp '/'
        ret nz
.do:    inc ix
        push hl
        call pushfa
        call unary
        call fb_from_fa
        call popfa
        pop hl
        call op
        jps .l
unary:  call skip
        cp '-'
        jps nz,.p
        inc ix
        call unary
        jp fa_neg
.p:     cp '+'
        jps nz,power
        inc ix
        jps unary
power:  call atom
.pc:    call skip
        cp '%'
        jps nz,.pow
        inc ix
        ld hl,.hundred
        call op
        jps .pc
.hundred: ld a,-2
        jp fa_pow10
.pow:   cp '^'
        ret nz
        inc ix
        call pushfa
        call unary
        call fb_from_fa
        call popfa
        ld hl,fpow
        jps op

; FA = FA ^ FB. A whole power below 32768 by multiplying: that is exact.
fpow:   ld hl,PB
        call fa_store           ; the number
        call fa_from_fb
        ld a,(FA+5)
        cp 144
        jps nc,.log
        call push2
        call fa_frac
        ld a,(FA+5)
        or a
        call pop2
        jps nz,.log
        ld a,(FA+6)
        push af
        xor a
        ld (FA+6),a
        call fa_to_int
        push hl
        ld hl,1
        call fa_from_int
        pop hl
        ld b,16
.bit:   push bc
        push hl
        call fb_from_fa
        call fmul
        pop hl
        add hl,hl
        push hl
        jps nc,.z
        ld hl,PB
        call fb_load
        call fmul
.z:     pop hl
        pop bc
        djnz .bit
        pop af
        or a
        ret z
        call fb_from_fa         ; a power below 0
        ld hl,fp_one
        call fa_load
        jp fdiv
.log:   call push2
        ld hl,PB
        call fa_load
        call fa_log
        call fb_from_fa
        call pop2
        call fmul
        jp fa_exp
push2:  ld hl,val
        jp fa_store
pop2:   push af
        ld hl,val
        call fa_load
        pop af
        ret

atom:   call skip
        cp '('
        jps nz,a_lost
        inc ix
        call expr
close:  call skip
        cp ')'
        jp nz,wrong
        inc ix
        ret
a_lost: cp '#'                 ; a cell that is no longer there
        jps nz,a_more
        inc ix
        ld a,(dry)
        or a
        ret nz
lost:   ld a,E_REF
        jp fail
a_more: cp '.'
        jps z,number
        cp '0'
        jp c,.ref               ; ($)
        cp '9'+1
        jps c,number
        ld a,(ix+1)
        cp 'A'
        jps c,.ref
        cp 'Z'+1
        jps c,func
.ref:   call getref
        jp c,wrong
        ld a,(dry)
        or a
        ret nz
        call find               ; what is in that cell?
        jp z,fa_zero
        push hl
        ld de,R_TYPE
        add hl,de
        ld a,(hl)
        inc hl
        inc hl
        ld b,(hl)
        inc hl
        pop de
        cp 2
        jp c,fa_zero
        ld a,b
        or a
        jp nz,fail
        jp fa_load
number: call read_number
        ld a,(VTYPE)
        or a
        ret nz
        jp fa_from_int

; IX is at a cell like B7 or $B$7: row B, column C. Carry: it is not.
; absf: bit 0 $ for the column, bit 1 $ for the row
getref: xor a
        ld (absf),a
        ld a,(ix+0)
        cp '$'
        jps nz,.c
        inc ix
        ld hl,absf
        set 0,(hl)
        ld a,(ix+0)
.c:     sub 'A'
        cp 26
        ccf
        ret c
        ld c,a
        inc ix
        ld a,(ix+0)
        cp '$'
        jps nz,.r
        inc ix
        ld hl,absf
        set 1,(hl)
        ld a,(ix+0)
.r:     sub '0'
        cp 10
        ccf
        ret c
        ld b,a
        inc ix
        ld a,(ix+0)
        sub '0'
        cp 10
        jps nc,.one
        inc ix
        ld d,a
        ld a,b
        add a,a
        add a,a
        add a,b
        add a,a
        add a,d
        ld b,a
.one:   dec b
        ld a,b
        inc a
        scf
        ret z
        or a
        ret

func:   ld hl,t_func
.f:     ld a,(hl)
        or a
        jp z,wrong
        push ix
.c:     ld a,(hl)
        inc hl
        or a
        jps z,.yes
        cp (ix+0)
        inc ix
        jps z,.c
.skip:  ld a,(hl)
        inc hl
        or a
        jps nz,.skip
        inc hl
        inc hl
        pop ix
        jps .f
.yes:   pop de
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        jp (hl)
t_func: db "SUM(",0
        dw f_sum
        db "AVERAGE(",0
        dw f_avg
        db "MIN(",0
        dw f_min
        db "MAX(",0
        dw f_max
        db "COUNT(",0
        dw f_count
        db "IF(",0
        dw f_if
        db "ROUND(",0
        dw f_round
        db "INT(",0
        dw f_int
        db "ABS(",0
        dw f_abs
        db "SQR(",0
        dw f_sqr
        db 0

f_int:  ld hl,fa_floor
        jps one
f_sqr:  ld hl,fa_sqr
        jps one
f_abs:  ld hl,abs_fa
one:    push hl
        call expr
        call close
        pop hl
        jp op
abs_fa: xor a
        ld (FA+6),a
        ret
comma:  call skip
        cp ','
        jp nz,wrong
        inc ix
        ret
f_round: call expr
        call comma
        call pushfa
        call expr
        call close
        ld a,(dry)
        or a
        jp nz,popfa
        call fa_to_int
        ld a,l
        ld (fd),a
        call popfa
        ld a,(FA+6)
        push af
        xor a
        ld (FA+6),a
        ld a,(fd)
        call fa_pow10
        ld hl,fp_half
        call fb_load
        call fadd
        call fa_floor
        ld a,(fd)
        neg
        call fa_pow10
        pop af
        or a
        ret z
        jp fa_neg
f_if:   call expr
        call comma
        ld a,(dry)
        push af
        ld a,(FA+5)
        or a
        ld a,1
        jps z,.else
        call expr
        call comma
        call pushfa
        ld a,1                  ; the other one we only read
        ld (dry),a
        call expr
        call popfa
        jps .end
.else:  ld (dry),a
        call expr
        call comma
        pop af
        push af
        ld (dry),a
        call expr
.end:   pop af
        ld (dry),a
        jp close

f_sum:  xor a
        jps agg
f_avg:  ld a,1
        jps agg
f_min:  ld a,2
        jps agg
f_max:  ld a,3
        jps agg
f_count: ld a,4
agg:    ld (amode),a
        ld hl,0
        ld (acnt),hl
        ld (ACC),hl
        ld (ACC+2),hl
        xor a
        ld (ACC+4),a
.arg:   call skip
        push ix
        call getref
        jps c,.expr
        call skip
        cp ':'
        jps nz,.expr
        pop hl
        inc ix
        push bc
        call skip
        cp '#'
        jp z,lost
        call getref
        pop de
        jp c,wrong
        call range
        jps .next
.expr:  pop ix
        ld hl,(ACC)
        push hl
        ld hl,(ACC+2)
        push hl
        ld hl,(ACC+4)
        push hl
        ld hl,(ACC+6)
        push hl
        call expr
        pop hl
        ld (ACC+6),hl
        pop hl
        ld (ACC+4),hl
        pop hl
        ld (ACC+2),hl
        pop hl
        ld (ACC),hl
        ld hl,take
        call op
.next:  call skip
        inc ix
        cp ','
        jps z,.arg
        dec ix
        call close
        ld hl,.end
        jp op
.end:   ld a,(amode)
        cp 4
        jps z,.count
        cp 1
        jps z,.avg
        ld hl,ACC
        jp fa_load
.count: ld hl,(acnt)
        jp fa_from_int
.avg:   ld hl,(acnt)
        call fa_from_int
        call fb_from_fa
        ld hl,ACC
        call fa_load
        jp fdiv
; Take every number from cell DE to cell BC
range:  ld a,(dry)
        or a
        ret nz
        ld a,b
        cp d
        jps nc,.r
        ld b,d
        ld d,a
.r:     ld a,c
        cp e
        jps nc,.c
        ld c,e
        ld e,a
.c:     ld (q1),de              ; column, row
        ld (q2),bc
        ld b,d
.row:   ld a,(q1)
        ld c,a
.col:   push bc
        call find
        jps z,.no
        ld de,R_TYPE
        add hl,de
        ld a,(hl)
        cp 2
        jps c,.no
        inc hl
        inc hl
        ld a,(hl)
        or a
        jp nz,fail
        inc hl
        call fa_load
        call take
.no:    pop bc
        ld a,(q2)
        cp c
        jps z,.eol
        inc c
        jps .col
.eol:   ld a,(q2+1)
        cp b
        ret z
        inc b
        jps .row
take:   ld hl,(acnt)
        ld a,h
        or l
        inc hl
        ld (acnt),hl
        ld c,a
        ld a,(amode)
        cp 4
        ret z
        cp 2
        jps nc,.minmax
        ld hl,ACC
        call fb_load
        call fadd
.keep:  ld hl,ACC
        jp fa_store
.minmax: ld b,a
        ld a,c
        or a
        jps z,.keep
        push bc
        ld hl,ACC
        call fb_load
        call fcmp
        pop bc
        ld c,a
        ld a,b
        cp 2
        ld a,1
        jps z,.t
        ld a,4
.t:     cp c
        jps z,.keep
        ret

; ===========================================================================
;  Formulas that move
; ===========================================================================
; Change the cells in the formula at HL and put it in TX. rmode 0: it goes
; delta rows and columns further. 1 or 2: a row or column (at) comes (inch 1)
; or goes (inch -1). A cell that falls off becomes #.
reloc:  push hl
        pop ix
        ld de,TX
.l:     ld a,(ix+0)
        cp '$'
        jps z,.ref
        cp '0'
        jps c,.copy
        cp '9'+1
        jps c,.num
        cp 'A'
        jps c,.copy
        cp 'Z'+1
        jps nc,.copy
.ref:   push ix
        push de
        call getref
        pop de
        jps c,.word
        pop hl
        push de
        dec de
        ld a,(de)
        ld (prev),a
        call shift
        pop de
        jps c,.gone
        call putref
        jps .l
.gone:  ld a,'#'
        ld (de),a
        inc de
        jps .l
.word:  pop ix                  ; the name of a function
.w:     ld a,(ix+0)
        ld (de),a
        inc de
        inc ix
        ld a,(ix+0)
        cp 'A'
        jps c,.l
        cp 'Z'+1
        jps c,.w
        jps .l
.num:   ld (de),a               ; 1E5 has no cell in it
        inc de
        inc ix
        ld a,(ix+0)
        cp '.'
        jps z,.num
        cp 'E'
        jps z,.num
        cp '0'
        jps c,.l
        cp '9'+1
        jps c,.num
        jps .l
.copy:  ld (de),a
        inc de
        inc ix
        or a
        jps nz,.l
        ret

; Row B, column C to their new place. Carry: there is none
shift:  ld a,(rmode)
        or a
        jps nz,.line
        ld a,(absf)
        ld e,a
        ld hl,delta
        bit 1,e
        jps nz,.r
        ld a,b
        add a,(hl)
        ld b,a
        cp NROWS
        ccf
        ret c
.r:     inc hl
        bit 0,e
        jps nz,.c
        ld a,c
        add a,(hl)
        ld c,a
        cp NCOLS
        ccf
        ret c
.c:     or a
        ret
.line:  dec a
        jps nz,.col
        ld a,b
        ld h,NROWS
        call .one
        ld b,a
        ret
.col:   ld a,c
        ld h,NCOLS
        call .one
        ld c,a
        ret
.one:   ld l,a
        ld a,(at)
        ld e,a
        ld a,(inch)
        dec a
        ld a,l
        jps nz,.del
        cp e
        ccf
        ret nc                  ; before it: nothing happens
        inc a
        cp h
        ccf
        ret
.del:   cp e
        ccf
        ret nc
        jps z,.hit
        dec a
        or a
        ret
.hit:   ld a,(ix+0)             ; the very one that goes
        cp ':'
        jps z,.from
        ld a,(prev)
        cp ':'
        ld a,l
        scf
        ret nz
        dec a                   ; the end of a range: one less
        or a
        ret
.from:  push ix                 ; the beginning: is the end there too?
        push bc
        ld a,(absf)
        push af
        push hl
        inc ix
        call getref
        pop hl
        ld a,(rmode)
        dec a
        ld a,b
        jps z,.cmp
        ld a,c
.cmp:   cp l
        jps z,.both
        pop af
        ld (absf),a
        pop bc
        pop ix
        ld a,l
        or a
        ret
.both:  pop af
        pop bc
        pop hl                  ; IX stays behind the end
        ld a,l
        scf
        ret

; Write row B, column C with the $ from absf at DE
putref: ld a,(absf)
        rrca
        push af
        call c,.dollar
        ld a,c
        add a,'A'
        ld (de),a
        inc de
        pop af
        rrca
        call c,.dollar
        ld a,b
        inc a
        call two
        ret
.dollar: ex af,af'
        ld a,'$'
        ld (de),a
        inc de
        ex af,af'
        ret
; A (1-99) at DE, without a 0 in front
two:    ld l,'0'-1
.t:     inc l
        sub 10
        jps nc,.t
        add a,10+'0'
        ld h,a
        ld a,l
        cp '0'
        jps z,.u
        ld (de),a
        inc de
.u:     ld a,h
        ld (de),a
        inc de
        ret

; ===========================================================================
;  Copying, wiping, looks, rows and columns
; ===========================================================================
k_copy: call chosen
        ld hl,r1
        ld de,clip
        ld bc,4
        ldir
        ld a,1
        ld (clipon),a
        ld de,m_copied
        jp say

k_paste: ld a,(clipon)
        or a
        ld de,m_nothing
        jp z,say
        call chosen
        xor a
        ld (rmode),a
        ld hl,(clip)            ; L = row, H = column
        ld (srow),hl
        ld de,(r1)
        ld (drow),de
        ld a,e
        sub l
        ld (delta),a
        ld a,d
        sub h
        ld (delta+1),a
        ld a,(clip+2)           ; how many rows? One row fills all that is chosen
        sub l
        jps nz,.nr
        ld a,(r2)
        sub e
.nr:    inc a
        ld (nrow),a
        ld a,(clip+3)
        sub h
        jps nz,.nc
        ld a,(c2)
        sub d
.nc:    inc a
        ld (ncol),a
        ld a,(nrow)
        ld b,a
        ld c,0                  ; downwards, or upwards if they overlap
        ld a,(delta)
        call .order
.rows:  push bc
        push de
        ld a,c
        ld (ir),a
        ld a,(ncol)
        ld b,a
        ld a,(delta+1)
        call .order
.cols:  push bc
        push de
        ld a,c
        ld (ic),a
        call .one
        pop de
        pop bc
        jps c,.full
        ld a,c
        add a,e
        ld c,a
        djnz .cols
        pop de
        pop bc
        ld a,c
        add a,e
        ld c,a
        djnz .rows
        jp altered
.full:  pop de
        pop bc
        call altered
        ld de,m_full
        jp say
; B things: C = the first, E = the step
.order: ld c,0
        ld e,1
        dec a
        rla                     ; 0 or below: forwards
        ret c
        ld c,b
        dec c
        ld e,-1
        ret
.one:   ld hl,(drow)
        ld a,(ir)
        add a,l
        ld b,a
        cp NROWS
        ccf
        jps c,.off
        ld a,(ic)
        add a,h
        ld c,a
        cp NCOLS
        jps c,.on
.off:   or a
        ret
.on:    push bc
        ld a,(clip)             ; a single row or column stays where it is
        ld l,a
        ld a,(clip+2)
        sub l
        ld b,l
        ld a,(clip+2)
        jps z,.sr
        ld a,(ir)
        add a,l
        ld b,a
.sr:    ld a,(clip+1)
        ld l,a
        ld c,l
        ld a,(clip+3)
        sub l
        jps z,.sc
        ld a,(ic)
        add a,l
        ld c,a
.sc:    pop hl                  ; from B, C to H, L
        push hl
        ld a,h
        sub b
        ld (delta),a
        ld a,l
        sub c
        ld (delta+1),a
        call take1
        pop bc
        jp setcell
; Cell B, C to TX, NT and NF; a formula moves by delta
take1:  call find
        ld a,0
        ld (NT),a
        ld (NF),a
        ld (TX),a
        ret z
        push hl
        ld de,R_TYPE
        add hl,de
        ld a,(hl)
        ld (NT),a
        inc hl
        ld b,(hl)
        cp 3
        ld a,b
        ld (NF),a
        pop hl
        jp nz,fetch
        ld de,R_TEXT
        add hl,de
        jp reloc

; Do (todo) for every cell that is chosen: it finds the cell in TX, NT, NF
; and may change them. Then the sheet is worked out and drawn.
every:  ld (todo),hl
        call chosen
        ld hl,0
        ld (delta),hl
        xor a
        ld (rmode),a
        ld a,(r1)
        ld (ir),a
.row:   ld a,(c1)
        ld (ic),a
.col:   call .bc
        call take1
        ld hl,.back
        push hl
        ld hl,(todo)
        jp (hl)
.back:  call .bc
        call setcell
        jps c,.full
        ld hl,ic
        ld a,(c2)
        cp (hl)
        inc (hl)
        jps z,.eol
        cp (hl)
        jps nc,.col
.eol:   ld hl,ir
        ld a,(r2)
        cp (hl)
        jps z,altered
        inc (hl)
        jps .row
.bc:    ld a,(ir)
        ld b,a
        ld a,(ic)
        ld c,a
        ret
.full:  call altered
        ld de,m_full
        jp say
altered: ld a,1
        ld (changed),a
        call recalc
        jp drawall

k_del:  ld hl,.wipe
        jps every
.wipe:  ld a,(NT)               ; the look goes with the second DEL
        or a
        jps nz,.t
        ld (NF),a
.t:     xor a
        ld (NT),a
        ret

k_format: ld de,m_format
        call say
        call getkey
        push af
        call unsay
        pop af
        call upper
        ld (key),a
        ld hl,t_looks
.f:     ld a,(hl)
        or a
        ret z
        ld b,a
        ld a,(key)
        cp b
        inc hl
        jps z,.yes
        inc hl
        inc hl
        jps .f
.yes:
        ld a,(hl)               ; keep these bits
        ld (fw),a
        inc hl
        ld a,(hl)               ; add these
        ld (ff),a
        ld hl,.look
        jp every
.look:  ld a,(key)
        cp ','
        ld a,(NF)
        jps z,.comma
        ld hl,fw
        and (hl)
        inc hl
        or (hl)
        ld (NF),a
        ret
.comma: xor &80
        ld b,a
        and 7
        ld a,b
        jps nz,.c
        inc a
.c:     ld (NF),a
        ret
t_looks: db 'G',&60,0, '0',&F8,1, '1',&F8,2, '2',&F8,3, '3',&F8,4, '4',&F8,5
        db 'P',&E0,&09, '%',&E0,&09, 'M',&E0,&13, '`',&E0,&13, ',',0,0
        db 'L',&9F,&20, 'R',&9F,&40, 'C',&9F,&60, 0

k_sheet: ld de,m_sheet
        call query
        cp 'W'
        jps z,width
        ld b,1
        cp 'I'
        jps z,.which
        ld b,-1
        cp 'D'
        ret nz
.which: ld a,b
        ld (inch),a
        ld de,m_which
        call query
        ld b,1
        cp 'R'
        ld a,(crow)
        jps z,.line
        ld a,(key)
        inc b
        cp 'C'
        ret nz
        ld a,(ccol)
.line:  ld (at),a
        ld a,b
        ld (rmode),a
        call insdel
        ret c
        xor a
        ld (clipon),a
        ld (selon),a
        call reindex
        call fit
        jp altered
query:  call say
        call getkey
        call upper
        ld (key),a
        push af
        call unsay
        pop af
        ret

width:  ld de,m_width
        call say
.l:     call getkey
        ld b,1
        cp &1D
        jps z,.go
        ld b,-1
        cp &1C
        jps z,.go
        jp unsay
.go:    push bc
        ld a,(ccol)
        ld e,a
        ld d,0
        ld hl,WIDTHS
        add hl,de
        pop bc
        ld a,(hl)
        add a,b
        cp 3
        jps c,.l
        cp ROOM
        jps nc,.l
        ld (hl),a
        ld a,1
        ld (changed),a
        call fit
        call drawall
        jps .l

; A row or column (rmode) comes or goes (inch) at (at). Carry: it cannot
insdel: ld a,(inch)
        dec a
        jps nz,.walk
        ld a,(hend+1)           ; the formulas may get longer
        cp LIMIT/256-4
        ld de,m_full
        ccf
        jps c,.no
        ld hl,RECS
.look:  ld a,(hl)
        or a
        jps z,.walk
        call .which
        ld b,NROWS-1
        ld a,(rmode)
        dec a
        jps z,.last
        ld b,NCOLS-1
.last:  ld a,c
        cp b
        ld de,m_last
        scf
        jps z,.no
        call nextrec
        jps .look
.no:    call say
        scf
        ret
.walk:  ld hl,RECS
.r:     ld a,(hl)
        or a
        jps z,.over
        call .which             ; DE = where it says so, C = which
        ld a,(at)
        ld b,a
        ld a,(inch)
        dec a
        ld a,c
        jps z,.ins
        cp b
        jps nz,.d
        xor a
        call resize
        jps .r
.d:     jps c,.text
        dec a
        ld (de),a
        jps .text
.ins:   cp b
        jps c,.text
        inc a
        ld (de),a
.text:  push hl
        ld de,R_TYPE
        add hl,de
        ld a,(hl)
        pop hl
        cp 3
        jps nz,.next
        push hl
        ld de,R_TEXT
        add hl,de
        call reloc
        ld hl,TX
        call strlen
        add a,R_TEXT+1
        ld (newl),a
        pop hl
        push hl
        call resize
        pop hl
        jps c,.next
        push hl
        ld a,(newl)
        ld (hl),a
        ld de,R_TEXT
        add hl,de
        ld de,TX
.t:     ld a,(de)
        ld (hl),a
        inc de
        inc hl
        or a
        jps nz,.t
        pop hl
.next:  call nextrec
        jps .r
.over:  ld a,(rmode)
        dec a
        ret z
        ld a,(at)               ; the widths go along
        ld e,a
        ld d,0
        ld hl,WIDTHS
        add hl,de
        ld a,NCOLS-1
        sub e
        ret z
        ld c,a
        ld b,0
        ld a,(inch)
        dec a
        jps z,.wins
        ld d,h
        ld e,l
        inc hl
        ldir
        ld a,9
        ld (de),a
        or a
        ret
.wins:  ld hl,WIDTHS+NCOLS-2
        ld de,WIDTHS+NCOLS-1
        lddr
        or a
        ret
.which: push hl
        inc hl
        ld a,(rmode)
        dec a
        jps nz,.w
        inc hl
.w:     ld c,(hl)
        ex de,hl
        pop hl
        ret

; ===========================================================================
;  Drawing the sheet
; ===========================================================================
drawall: call letters
        ld a,(top)
        ld b,ROWS
.r:     push bc
        push af
        call drawrow
        pop af
        inc a
        pop bc
        djnz .r
        ret

; LINE full of spaces in colour A
blank:  ld hl,LINE
        ld b,80
.b:     ld (hl),' '
        inc hl
        ld (hl),a
        inc hl
        djnz .b
        ret
; LINE to row B of the screen
show:   ld c,0
        call vat
        ld hl,LINE
        ld bc,80*256+VDATA
        otir
        ret
; HL = place A in LINE. DE stays
spot:   push de
        ld l,a
        ld h,0
        add hl,hl
        ld de,LINE
        add hl,de
        pop de
        ret
; the width of column (lc) to (lw). Carry: it does not fit any more
wide:   ld a,(lc)
        cp NCOLS
        ccf
        ret c
        ld e,a
        ld d,0
        ld hl,WIDTHS
        add hl,de
        ld a,(hl)
        ld (lw),a
        ld b,a
        ld a,(xpos)
        add a,b
        ld b,a
        ld a,(wmax)
        dec a
        cp b
        ret

letters: ld a,C_HEAD
        call blank
        ld a,3
        ld (xpos),a
        ld a,(left)
        ld (lc),a
.c:     call wide
        jps c,.out
        ld a,(lc)
        ld hl,ccol
        cp (hl)
        ld c,C_HEAD
        jps nz,.n
        ld c,C_HERE
.n:     ld a,(xpos)
        call spot
        push hl
        ld a,(lw)
        ld b,a
.f:     inc hl
        ld (hl),c
        inc hl
        djnz .f
        pop hl
        ld a,(lw)
        dec a
        and &FE
        ld e,a
        ld d,0
        add hl,de
        ld a,(lc)
        add a,'A'
        ld (hl),a
        call nextcol
        jps .c
.out:   ld b,2
        jps show
nextcol: ld a,(lw)
        ld hl,xpos
        add a,(hl)
        ld (hl),a
        ld hl,lc
        inc (hl)
        ret

drawrow: ld (lr),a
        ld hl,top
        sub (hl)
        ret c
        cp ROWS
        ret nc
        call chosen
        ld a,(lr)
        and 1
        jps z,.s
        ld a,&40                ; every other row in green, like the paper
.s:     push af
        or I_NUM
        call blank
        ld a,(lr)
        ld hl,crow
        cp (hl)
        ld c,C_HEAD
        jps nz,.n
        ld c,C_HERE
.n:     ld hl,LINE+1
        ld (hl),c
        ld hl,LINE+3
        ld (hl),c
        ld hl,LINE+5
        ld (hl),c
        inc a
        ld l,0
.t:     inc l
        sub 10
        jps nc,.t
        add a,10+'0'
        ld (LINE+2),a
        ld a,l
        dec a
        jps z,.u
        add a,'0'
        ld (LINE),a
.u:     ld a,3
        ld (xpos),a
        ld a,(left)
        ld (lc),a
        ld hl,0
        ld (spill),hl
        pop af
        ld (stripe),a
.c:     call wide
        jps c,.out
        call drawcell
        call nextcol
        jps .c
.out:   ld a,(lr)
        ld hl,top
        sub (hl)
        add a,3
        ld b,a
        jp show

drawcell: ld a,(lr)             ; the background: cursor, chosen, or paper
        ld b,a
        ld a,(lc)
        ld c,a
        ld hl,(crow)
        ld a,l
        cp b
        jps nz,.nc
        ld a,h
        cp c
        ld a,&50
        jps z,.bg
.nc:    ld a,(selon)
        or a
        jps z,.paper
        ld hl,(r1)
        ld a,b
        cp l
        jps c,.paper
        ld a,c
        cp h
        jps c,.paper
        ld hl,(r2)
        ld a,l
        cp b
        jps c,.paper
        ld a,h
        cp c
        ld a,&10
        jps nc,.bg
.paper: ld a,(stripe)
.bg:    ld (bg),a
        or I_NUM
        ld c,a
        ld a,(xpos)
        call spot
        ld a,(lw)
        ld b,a
.f:     inc hl
        ld (hl),c
        inc hl
        djnz .f
        ld a,(lr)
        ld b,a
        ld a,(lc)
        ld c,a
        call find
        jps z,.empty
        push hl
        ld de,R_TYPE
        add hl,de
        ld a,(hl)
        pop hl
        or a
        jps z,.empty
        ld de,(spill)
        ld c,a
        ld a,d
        or e
        ld (touch),a
        ld de,0
        ld (spill),de
        ld a,c
        dec a
        jps z,.label
        call number1
.touch: ld a,(touch)            ; keep a text and what is behind it apart
        or a
        ret z
        ld a,(xpos)
        call spot
        ld a,(hl)
        cp ' '
        ret z
        dec hl
        dec hl
        ld (hl),' '
        ret
.empty: ld hl,(spill)           ; the text on the left goes on here
        ld a,h
        or l
        ret z
        ld a,(spcol)
        ld e,a
        xor a
        call puttext
        jps .keep
.label: ld de,R_FORM
        add hl,de
        ld a,(hl)
        ld (ff),a
        ld de,R_TEXT-R_FORM
        add hl,de
        ld a,(hl)
        cp 39
        jps nz,.q
        inc hl
.q:     call strlen
        ld c,a
        ld a,(ff)
        and &60
        cp &40
        jps c,.left
        ld b,0
        jps z,.right
        ld a,(lw)               ; in the middle
        sub c
        jps c,.left
        srl a
        jps .put
.right: ld a,(lw)
        dec a
        sub c
        jps nc,.put
.left:  xor a
.put:   ld e,I_LABEL
        push af
        ld a,e
        ld (spcol),a
        pop af
        call puttext
.keep:  ld (spill),hl           ; what did not fit
        ld a,b
        or a
        jps z,.t2
        ld hl,0
        ld (spill),hl
.t2:    jps .touch

; Text HL at place A of this cell, in colour E. HL = where it stopped,
; B = the places that were left
puttext: ld c,a
        ld a,(lw)
        sub c
        ld b,a
        push hl
        ld a,(xpos)
        add a,c
        call spot
        ld a,(bg)
        or e
        ld c,a
        pop de
.l:     ld a,(de)
        or a
        jps z,.e
        ld (hl),a
        inc hl
        ld (hl),c
        inc hl
        inc de
        djnz .l
.e:     ex de,hl
        ret

number1: ld a,(lw)
        dec a
        ld (fw),a
        call numtext
        ld hl,OUT
        push de
        call strlen
        pop de
        ld c,a
        ld a,(ff)
        and &60
        cp &20
        jps z,.left
        cp &60
        ld a,(fw)
        jps nz,.r
        sub c
        jps c,.left
        srl a
        jps .p
.r:     sub c
        jps nc,.p
.left:  xor a
.p:     ld hl,OUT
        jps puttext

; Record HL as text in OUT, at most (fw) long. E = its colour
numtext: ld de,R_FORM
        add hl,de
        ld a,(hl)
        ld (ff),a
        inc hl
        ld a,(hl)
        or a
        jps z,.good
        add a,a                 ; a mistake
        add a,a
        add a,a
        ld e,a
        ld d,0
        ld hl,t_errors-8
        add hl,de
        ld de,OUT
        ld bc,8
        ldir
        ld a,(fw)
        cp 7
        jps nc,.e
        ld e,a
        ld d,0
        ld hl,OUT
        add hl,de
        ld (hl),0
.e:     ld e,I_ERR
        ret
.good:  dec hl
        dec hl
        ld a,(hl)               ; the type
        cp 3
        ld c,I_FORM
        jps z,.t
        ld c,I_NUM
.t:     inc hl
        inc hl
        inc hl
        ld de,val
        push bc
        ld bc,5
        ldir
        pop bc
        ld hl,(val+3)           ; L = sign, H = exponent
        ld a,h
        or a
        jps z,.col
        bit 7,l
        jps z,.col
        ld c,I_NEG
.col:   push bc
        call .do
        ld hl,OUT
        call strlen
        ld b,a
        ld a,(fw)
        cp b
        call c,.hash
        pop de
        ret
.hash:  ld b,a
        ld hl,OUT
.h:     ld (hl),'#'
        inc hl
        djnz .h
        ld (hl),0
        ret
.long:  ld hl,&2323             ; surely too long
        ld (OUT),hl
        ld a,'#'
        ld hl,OUT
        ld b,20
.lo:    ld (hl),a
        inc hl
        djnz .lo
        ld (hl),0
        ret
.do:    ld a,(ff)
        and 7
        jps z,.asis
        dec a
        jps .fix
.asis:  ld hl,val               ; as it comes: a whole number is easy
        call fa_load
        ld a,(FA+5)
        cp 159
        jps nc,.text
        xor a
        ld (FA+6),a
        ld hl,TMP
        call fa_store
        call fa_to_u32
        call fa_from_u32
        ld hl,TMP
        call fb_load
        call fcmp
        cp 2
        ld a,0
        jps z,.fix
.text:  ld hl,val
        call fa_load
        call fa_to_str
        ld hl,(STRPTR)
        ld a,(STRLEN)
        ld b,a
        ld de,OUT
        ld c,0                  ; C = the place of the point, L = E-
.c:     ld a,(hl)
        ld (de),a
        inc hl
        inc de
        djnz .c
        xor a
        ld (de),a
        ld a,(STRLEN)
        ld b,a
        ld a,(fw)
        cp b
        ret nc                  ; it fits
        ld hl,OUT
        ld c,0
.p:     ld a,(hl)
        inc hl
        cp 'E'
        jps z,.exp
        cp '.'
        jps nz,.p2
        ld e,c
.p2:    or a
        jps z,.point
        inc c
        jps .p
.exp:   ld a,(hl)
        cp '-'
        jps nz,.long
        ld e,1                  ; 0.000123
        ld a,(OUT)
        cp '-'
        jps nz,.point
        inc e
.point: ld a,(fw)
        dec a
        sub e
        jps nc,.dec
        xor a
.dec:   cp 9
        jps c,.d2
        ld a,8
.d2:    call .fix
        ld a,(fd)
        or a
        ret z
        ld hl,OUT               ; no 0s at the end
        call strlen
        ld e,a
        ld d,0
        add hl,de
.trim:  dec hl
        ld a,(hl)
        cp '0'
        jps nz,.dot
        ld (hl),0
        jps .trim
.dot:   cp '.'
        ret nz
        ld (hl),0
        ret
.fix:   ld (fd),a
        ld hl,val
        call fa_load
        call .safe
        or a
        jp nz,.long
        ret
.safe:  ld (evsp),sp
        ld a,(FA+6)
        ld (neg),a
        xor a
        ld (FA+6),a
        ld a,(ff)
        and 8
        rrca
        rrca                    ; 2 for a percentage
        ld hl,fd
        add a,(hl)
        call fa_pow10
        ld a,(FA+5)
        cp 161
        jp nc,err_toobig
        call fa_to_u32
        call digits
        ld hl,DIG               ; C = how many digits, at least fd + 1
        ld c,10
.z:     ld a,(hl)
        cp '0'
        jps nz,.nz
        inc hl
        dec c
        jps nz,.z
        xor a                   ; nothing but 0: no minus
        ld (neg),a
.nz:    ld a,(fd)
        inc a
        cp c
        jps c,.enough
        ld c,a
.enough: ld a,10
        sub c
        ld e,a
        ld d,0
        ld hl,DIG
        add hl,de
        ld de,OUT
        ld a,(neg)
        or a
        jps z,.pos
        ld a,'-'
        ld (de),a
        inc de
.pos:   ld a,(ff)
        ld b,a
        bit 4,b
        jps z,.dig
        ld a,'`'
        ld (de),a
        inc de
.dig:   ld a,(hl)
        ld (de),a
        inc hl
        inc de
        dec c
        jps z,.end
        ld a,(fd)
        cp c
        jps nz,.k
        ld a,'.'
        ld (de),a
        inc de
        jps .dig
.k:     jps nc,.dig
        bit 7,b
        jps z,.dig
        cpl                     ; C - fd: a multiple of three?
        inc a
        add a,c
.m:     sub 3
        jps z,.com
        jps nc,.m
        jps .dig
.com:   ld a,','
        ld (de),a
        inc de
        jps .dig
.end:   bit 3,b
        jps z,.z2
        ld a,'%'
        ld (de),a
        inc de
.z2:    xor a
        ld (de),a
        ret

; DE:HL as ten digits in DIG
digits: ld ix,t_pow
        ld iy,DIG
.d:     ld c,(ix+0)
        ld b,(ix+1)
        ld (.lo+1),bc
        ld (.lo2+1),bc
        ld c,(ix+2)
        ld b,(ix+3)
        ld (.hi+1),bc
        ld (.hi2+1),bc
        ld a,'0'-1
.s:     inc a
        or a
.lo:    ld bc,0
        sbc hl,bc
        ex de,hl
.hi:    ld bc,0
        sbc hl,bc
        ex de,hl
        jps nc,.s
.lo2:   ld bc,0
        add hl,bc
        ex de,hl
.hi2:   ld bc,0
        adc hl,bc
        ex de,hl
        ld (iy+0),a
        inc iy
        ld bc,4
        add ix,bc
        ld a,iyl
        cp (DIG+10)&255
        jps nz,.d
        ret
t_pow:  dw &CA00,&3B9A, &E100,&05F5, &9680,&0098, &4240,&000F, &86A0,&0001
        dw 10000,0, 1000,0, 100,0, 10,0, 1,0

; One line up or down: what is on the screen moves, that is quicker
rollup: ld b,4
.r:     push bc
        call fetchrow
        pop bc
        push bc
        dec b
        call show
        pop bc
        inc b
        ld a,b
        cp ROWS+3
        jps nz,.r
        ret
rolldown: ld b,ROWS+1
.r:     push bc
        call fetchrow
        pop bc
        push bc
        inc b
        call show
        pop bc
        dec b
        ld a,b
        cp 2
        jps nz,.r
        ret
fetchrow: ld c,0
        call vat
        ld a,h
        and &3F
        ld h,a
        call vset
        ld hl,LINE
        ld bc,80*256+VDATA
.l:     ini
        jps nz,.l
        ret

; ===========================================================================
;  The lines around it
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
        ld de,(hend)
        ld hl,LIMIT
        or a
        sbc hl,de
        ld a,15
        call number5
        ld de,t_free
        jp print

; the name of the cell and what is in it, on line 1
where:  ld a,C_KEY
        ld (ink),a
        ld de,OUT
        ld a,(ccol)
        add a,'A'
        ld (de),a
        inc de
        ld a,(crow)
        inc a
        call two
        ld a,' '
        ld (de),a
        inc de
        ld (de),a
        ld hl,OUT+4
        ld (hl),0
        ld bc,&0100
        ld de,OUT
        call printat
        ld a,C_TEXT
        ld (ink),a
        ret
showtext: call where
        call here
        ld de,t_nothing
        jps z,rest
        ld de,R_TEXT
        add hl,de
        ex de,hl
; 36 characters of the text DE, and spaces
rest:   ld b,36
.l:     ld a,(de)
        or a
        jps z,.sp
        inc de
        call putc
        djnz .l
        ret
.sp:    ld a,' '
        call putc
        djnz .sp
        ret
showedit: ld a,(epos)
        ld hl,eoff
        cp (hl)
        jps nc,.r
        ld (hl),a
.r:     sub 35
        jps c,.ok
        cp (hl)
        jps c,.ok
        ld (hl),a
.ok:    call where
        ld hl,(eoff)
        ld h,0
        ld de,TX
        add hl,de
        ex de,hl
        call rest
        ld a,(eoff)
        ld b,a
        ld a,(epos)
        sub b
        add a,4
        ld c,a
        ld b,1
        ld (cell),bc
        ret

; ===========================================================================
;  The other pages
; ===========================================================================
k_help: ld hl,x_help
        call showpage
        call getkey
        call unsay
        jp drawall

k_files:
.show:  ld hl,x_files
        call showpage
        ld a,C_TEXT
        ld (ink),a
        ld bc,&0307
        ld de,name
        call printat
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
        cp 'X'
        jps z,.new
        cp 'P'
        jp z,k_print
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
        ld a,1
        jps leave
.load:  call sure
        ret nz
        call askname
        ret c
        ld a,2
        jps leave
.name:  call askname
        pop hl
        jps .show
.new:   call sure
        ret nz
        call newsheet
        xor a
        ld (changed),a
        ld (name),a
.out:   pop hl
        jp drawall
leave:  ld (req),a              ; BASIC does it
        ld hl,(crow)
        ld (SHEET+5),hl
        ld hl,(hend)
        ld de,SHEET-1
        or a
        sbc hl,de
        ld (tlen),hl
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
; ---- on paper: 80 characters wide, and what does not fit on the next sheet
k_print: in a,(PDATA)           ; busy already: there is no printer
        rrca
        ld de,m_noprint
        jp c,say
        ld de,m_print
        call say
        ld hl,0
        ld (lastr),hl           ; (and lastc)
        ld hl,RECS
.find:  ld a,(hl)
        or a
        jps z,.found
        inc hl
        ld b,(hl)
        inc hl
        ld a,(lastr)
        cp (hl)
        jps nc,.r
        ld a,(hl)
        ld (lastr),a
.r:     ld a,(lastc)
        cp b
        jps nc,.c
        ld a,b
        ld (lastc),a
.c:     dec hl
        dec hl
        call nextrec
        jps .find
.found: ld a,81
        ld (wmax),a
        ld (psp),sp             ; ESC comes back from any depth
        xor a
        ld (band),a
.sheet: ld a,14                 ; the name in wide letters
        call pout
        ld hl,name
.name:  ld a,(hl)
        inc hl
        or a
        jps z,.named
        call pout
        jps .name
.named: ld a,20
        call pout
        call pline
        call pline
        xor a
        ld (lines),a
        ld (lr),a
.row:   ld a,C_TEXT
        call blank
        xor a
        ld (xpos),a
        ld (stripe),a
        ld h,a
        ld l,a
        ld (spill),hl
        ld a,(band)
        ld (lc),a
.cell:  call wide
        jps c,.done
        call drawcell
        call nextcol
        jps .cell
.done:  ld hl,LINE+158          ; no spaces at the end
        ld b,80
.trim:  ld a,(hl)
        cp ' '
        jps nz,.put
        dec hl
        dec hl
        djnz .trim
        jps .eol
.put:   ld hl,LINE
.ch:    ld a,(hl)
        inc hl
        inc hl
        call pout
        djnz .ch
.eol:   call pline
        ld a,(lr)
        ld hl,lastr
        cp (hl)
        jps z,.over
        inc a
        ld (lr),a
        ld hl,lines             ; not over the fold
        inc (hl)
        ld a,(hl)
        cp 60
        jps c,.row
        ld (hl),0
        ld a,12
        call pout
        jps .row
.over:  ld a,12
        call pout
        ld a,(lc)               ; more columns?
        ld (band),a
        ld b,a
        ld a,(lastc)
        cp b
        jps nc,.sheet
pstop:  ld a,41
        ld (wmax),a
        jp unsay
pline:  ld a,13
        call pout
        ld a,10
; A to the printer, when it has room. ESC stops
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
        jps pstop

askname: ld hl,name
        ld c,8
        ld de,m_name
        jps ask
; Z: the sheet is safe, or the user does not mind
sure:   ld a,(changed)
        or a
        ret z
        ld de,m_sure
        call query
        cp 'Y'
        ret

; [row][column][colour]"text",0 ... 255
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

; Ask for at most C characters: DE = the question, HL = the answer, which
; may be there already. Carry: ESC
ask:    ld (askbuf),hl
        ld a,c
        ld (asklen),a
        call say
        ld b,23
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
        jps z,.show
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
screen: ld a,41
        ld (wmax),a
        ld bc,&0100             ; a black border, and green paper
        call vreg
        ld bc,&1404
        call vreg
        ld bc,&150A
        call vreg
        jp hints

; ===========================================================================
;  Texts
; ===========================================================================
t_magic: db "LEDG",1,0,0
t_title: db " LEDGER  ",0
t_free: db " free   ",0
t_nothing: db 0
t_hello: db "SHEET",0,0,0
t_errors: db "ERROR",0,0,0,"DIV 0",0,0,0,"BIG",0,0,0,0,0,"VALUE",0,0,0,"LOOP",0,0,0,0,"LOST",0,0,0,0
m_hints: db "F1 help F2 edit F3 look F4 files F5 row",0
m_welcome: db "Type a word, a number, or =A1+A2",0
m_failed: db "That did not work. Try again?",0
m_nosheet: db "That was not a sheet. Here is a new one",0
m_saved: db "The sheet is saved.",0
m_loaded: db "Here it is.",0
m_long: db "That is long enough for one cell",0
m_big:  db "That number is too big",0
m_wrong: db "I do not understand this. ESC: leave it",0
m_full: db "The sheet is full",0
m_goto: db "To cell: ",0
m_nocell: db "There is no such cell. A1 to Z99",0
m_copied: db "Copied. CTRL+V puts it down",0
m_nothing: db "Nothing copied yet: CTRL+C",0
m_format: db "0-4 Percent Money , Left Right Centre G",0
m_sheet: db "Insert, Delete, or Width?",0
m_which: db "A Row or a Column?",0
m_width: db "Wider and narrower: cursor keys. RETURN",0
m_last: db "There is something in the last one",0
m_name: db "Name: ",0
m_sure: db "Not saved yet! Go on? Y or N",0
m_print: db "Printing. ESC stops it",0
m_noprint: db "Is there a printer, and is it on?",0
m_noname: db "It needs a name first: N",0
x_files: db 3,1,C_NOTE,"Name:",0
        db 6,3,C_KEY,"S",0, 6,6,C_TEXT,"Save the sheet",0
        db 7,3,C_KEY,"L",0, 7,6,C_TEXT,"Load a sheet",0
        db 8,3,C_KEY,"N",0, 8,6,C_TEXT,"another Name",0
        db 9,3,C_KEY,"P",0, 9,6,C_TEXT,"Print it",0
        db 11,3,C_KEY,"X",0, 11,6,C_TEXT,"throw it away and begin a new one",0
        db 12,3,C_KEY,"Q",0, 12,6,C_TEXT,"Quit, to BASIC",0
        db 14,3,C_NOTE,"To try: HOUSE, CHIPS, LOAN, TEA",0
        db 17,3,C_NOTE,"F4 or ESC: back to the sheet",0
        db 255
x_help: db 1,1,C_KEY,"12.50  -3  5%  `4",0, 1,20,C_TEXT,"a number",0
        db 2,1,C_KEY,"Coal",0, 2,20,C_TEXT,"a word",0
        db 3,1,C_KEY,"=B2*C2",0, 3,20,C_TEXT,"a formula",0
        db 5,1,C_KEY,"+ - * / ^ %  ( )",0, 5,20,C_TEXT,"sums",0
        db 6,1,C_KEY,"= < > <= >= <>",0, 6,20,C_TEXT,"1 if true, 0 if not",0
        db 7,1,C_KEY,"SUM(B2:B9)",0, 7,20,C_TEXT,"also AVERAGE MIN",0
        db 8,20,C_TEXT,"MAX COUNT",0
        db 9,1,C_KEY,"IF(A1>5,B1,0)",0, 9,20,C_TEXT,"if, then, else",0
        db 10,1,C_KEY,"ROUND(A1,2)",0, 10,20,C_TEXT,"also INT ABS SQR",0
        db 11,1,C_KEY,"$A$1",0, 11,20,C_TEXT,"stays when copied",0
        db 13,1,C_KEY,"Cursor keys",0, 13,20,C_TEXT,"walk; SHIFT: choose",0
        db 14,20,C_TEXT,"CTRL: a page",0
        db 15,1,C_KEY,"CTRL+C  CTRL+V",0, 15,20,C_TEXT,"copy, put down",0
        db 16,1,C_KEY,"CTRL+G",0, 16,20,C_TEXT,"go to a cell",0
        db 17,1,C_KEY,"DEL",0, 17,20,C_TEXT,"wipe",0
        db 18,1,C_KEY,"F2",0, 18,20,C_TEXT,"change what is there",0
        db 19,1,C_KEY,"F3",0, 19,20,C_TEXT,"how it looks",0
        db 20,1,C_KEY,"F4",0, 20,20,C_TEXT,"save, load, stop",0
        db 21,1,C_KEY,"F5",0, 21,20,C_TEXT,"rows, columns, width",0
        db 255

        include "float.inc"
codeend:
