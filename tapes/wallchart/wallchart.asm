; ===========================================================================
;  WALLCHART: charts from the sheets of Ledger, for the Albion Aurora.
;  Jude Ansell and Mark Doyle, Albion Micro, 1985
;
;  &4C00 start  -  &4C03 come back after BASIC has done something
;  &7A00 says what BASIC has to do: 0 nothing, 1 save the sheet, 2 load one
;
;  The sheet is the one of Ledger, at &9400, and so is the way to walk about in
;  it. The chart is a page of tiles in which every tile of the picture is used
;  once: 176 x 120 dots in sixteen colours, more than either picture mode has.
;  What was chosen is kept in seven spare bytes in front of the sheet, so a
;  sheet remembers its chart, and Ledger does not mind.
; ===========================================================================
        org &4C00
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


; the chart. Kept with the sheet:
CKIND   equ 33                  ; kind, r1, c1, r2, c2, turned
BARS    equ 1
HEAPS   equ 2
LINES   equ 3
PIE     equ 4
MAXC    equ 22                  ; things
MAXS    equ 4                   ; numbers for each
NONE    equ 255
NOPE    equ &80
PW      equ 176
PH      equ 120
PTITLE  equ 1                   ; the rows of the page
PROW    equ 3
PLAB    equ 18
PLEG    equ 20
PINF    equ 22
PCX     equ 58
PCY     equ 60
RAD     equ 56
NOSPR   equ &3680
; on the index, while the chart is there:
FONTS   equ &7F00
PB      equ &8800               ; a line of the picture, 240
PP      equ PB+256              ; and the one above it
OUTB    equ &8A00               ; 480: a line for the printer
VALS    equ &8C00               ; 22 x 4 x 6: the numbers, and how they look
HGTS    equ VALS+528            ; 88: how high
PTRS    equ &9328               ; 88 x 2: where the cells are, behind the index

W       equ V+560
kind    equ W
turn    equ W+1
nc      equ W+2
ns      equ W+3
any     equ W+4
money   equ W+5
nbuf    equ W+6
titp    equ W+8
mi      equ W+10
kk      equ W+11
ups     equ W+12
downs   equ W+13
rps     equ W+14
zrow    equ W+15
zy      equ W+16
col     equ W+17
ldx     equ W+18
ldy     equ W+19
lsy     equ W+20
lsx     equ W+21
thick   equ W+22
tmode   equ W+23
pcol    equ W+24
sel     equ W+25
x0      equ W+26
xw      equ W+27
xm      equ W+28
bw      equ W+29
bs      equ W+30
prev0   equ W+31
have    equ W+32
lastp   equ W+33
np      equ W+35
up2     equ W+36
half    equ W+37
py      equ W+38
hw      equ W+39
quart   equ W+40
a0      equ W+41
a1      equ W+43
sline   equ W+45
acc     equ W+46
mask    equ W+47
fresh   equ W+48
inrow   equ W+49
ANG     equ W+50                ; 9 x 2
HI      equ W+68
LO      equ W+73
SUM     equ W+78
STEP    equ W+83
UNIT    equ W+88
REC     equ W+93                ; 11
CATP    equ W+104               ; 44: where the names are
SERP    equ W+148               ; 8
NAMB    equ W+156               ; 78: numbers of rows and letters of columns
WEND    equ W+234

C_BAR   equ &5F
C_HEAD  equ &5B
C_HERE  equ &CF
C_SAY   equ &0E
C_NOTE  equ &07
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
        ld bc,WEND-V-1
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
        xor a
        ld (tmode),a
        ld (selon),a
        call screen
        ld a,(req)
        ld b,a
        ld a,(done)
        ld c,a
        xor a
        ld (req),a
        ld (done),a
        push bc
        call findend
        pop bc
        jps nc,.ok
        push bc
        call newsheet
        pop bc
        ld de,m_nosheet
        jps .show
.ok:    ld a,(SHEET+5)
        ld (crow),a
        ld a,(SHEET+6)
        ld (ccol),a
        ld a,b
        or a
        ld de,m_welcome
        jps z,.show
        ld a,c
        or a
        ld de,m_failed
        jps z,.show
        xor a
        ld (changed),a
        dec b
        ld de,m_saved
        jps z,.show
        ld a,BARS
        ld (kind),a
        call sound              ; a sheet with a chart
        ld de,m_loaded
        jps c,.show
        call fit
        call drawall
        call k_chart
        jps main
.show:  push de
        call fit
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
        ret z
        cp c
        jps nz,.k
        push de
        ret
t_keys: db 13
        dw k_chart
        db &82
        dw k_chart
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
        db &84
        dw k_files
        db 0,0,0

; ===========================================================================
;  Walking about, as in Ledger
; ===========================================================================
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

strlen: push hl                 ; (B and C stay)
        push bc
        ld b,255
.l:     ld a,(hl)
        inc hl
        inc b
        or a
        jps nz,.l
        ld a,b
        pop bc
        pop hl
        ret

fail:   ld sp,(evsp)
        or a
        ret
err_divzero: ld a,E_DIV
        jps fail
err_toobig: ld a,E_BIG
        jps fail
err_badvalue: ld a,E_VAL
        jps fail

upper:  cp 'a'
        ret c
        cp 'z'+1
        ret nc
        sub 32
        ret

query:  call say
        call getkey
        call upper
        ld (key),a
        push af
        call unsay
        pop af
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
;  Which numbers?
; ===========================================================================
; HL = element A of the numbers: category B, line C
valat:  ld a,b                  ; 24 x B + 6 x C
        add a,a
        add a,b
        ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        ld a,c
        add a,a
        ld e,a
        add a,a
        add a,e
        ld e,a
        ld d,0
        add hl,de
        ld de,VALS
        add hl,de
        ret

; Take what r1 c1 r2 c2 say out of the sheet: nc things, ns numbers for each.
; Carry: it cannot be done, DE says why
gather: ld a,(r2)
        ld hl,r1
        sub (hl)
        inc a
        ld b,a
        ld a,(c2)
        ld hl,c1
        sub (hl)
        inc a
        ld c,a
        ld a,(turn)
        or a
        jps z,.way
        ld a,b
        ld b,c
        ld c,a
.way:   ld a,b
        ld (nc),a
        cp MAXC+1
        ld de,m_much
        ccf
        ret c
        ld a,c
        ld (ns),a
        cp MAXS+1
        ccf
        ret c
        xor a
        ld (any),a
        ld (money),a
        ld b,0
.i:     ld c,0
.j:     push bc
        call spotof
        call find
        jps z,.none
        ld de,R_TYPE
        add hl,de
        ld a,(hl)
        cp 2
        jps c,.none             ; a word
        inc hl
        inc hl
        ld a,(hl)
        or a
        jps nz,.none            ; a mistake
        pop bc
        push bc
        inc hl                  ; (at the number)
        ex de,hl
        call ptrat
        ld (hl),e
        inc hl
        ld (hl),d
        dec de
        dec de
        ld a,(de)               ; and how it looks
        ld b,a
        ld a,(any)
        or a
        jps nz,.not1
        ld a,b
        ld (money),a            ; the first one says what the scale is
        ld a,1
        ld (any),a
.not1:  pop bc
        jps .nx
.none:  pop bc
        push bc
        call ptrat
        xor a
        ld (hl),a
        inc hl
        ld (hl),a
        pop bc
.nx:    inc c
        ld a,(ns)
        cp c
        jps nz,.j
        inc b
        ld a,(nc)
        cp b
        jps nz,.i
        ld a,(any)
        or a
        ld de,m_nonum
        scf
        ret z
; the names: for a column the first word above it, for a row on its left
        ld hl,NAMB
        ld (nbuf),hl
        ld ix,CATP
        ld a,(nc)
        ld b,a
        ld c,0
.cn:    push bc
        ld a,(turn)
        call name1
        pop bc
        inc c
        djnz .cn
        ld ix,SERP
        ld a,(ns)
        ld b,a
        ld c,0
.sn:    push bc
        ld a,(turn)
        xor 1
        call name1
        pop bc
        inc c
        djnz .sn
; and the title: the first word in the sheet
        ld bc,0
.t:     push bc
        call word1
        pop bc
        jps nc,.title
        inc c
        ld a,c
        cp NCOLS
        jps nz,.t
        ld c,0
        inc b
        ld a,b
        cp NROWS
        jps nz,.t
        ld hl,t_nothing
.title: ld (titp),hl
; now the index can go: the numbers come in its place
        ld b,0
.v:     ld c,0
.w:     push bc
        call ptrat
        ld e,(hl)
        inc hl
        ld d,(hl)
        push de
        call valat
        pop de
        ex de,hl
        ld a,h
        or l
        jps z,.no
        ld bc,5
        ldir
        ld bc,-7
        add hl,bc
        ld a,(hl)
        jps .look
.no:    ld hl,5
        add hl,de
        ex de,hl
        ld a,NONE
.look:  ld (de),a
        pop bc
        inc c
        ld a,(ns)
        cp c
        jps nz,.w
        inc b
        ld a,(nc)
        cp b
        jps nz,.v
        or a
        ret
ptrat:  ld a,b                  ; 8 x B + 2 x C
        add a,a
        add a,a
        add a,c
        add a,a
        ld l,a
        ld h,0
        push bc
        ld bc,PTRS
        add hl,bc
        pop bc
        ret

; the cell of thing B, number C: row B, column C
spotof: ld a,(turn)
        or a
        jps z,.w
        ld a,b
        ld b,c
        ld c,a
.w:     ld a,(r1)
        add a,b
        ld b,a
        ld a,(c1)
        add a,c
        ld c,a
        ret
; HL = the word in row B, column C. Carry: there is none
word1:  call find
        scf
        ret z
        ld de,R_TYPE
        add hl,de
        ld a,(hl)
        dec a
        scf
        ret nz
        ld de,R_TEXT-R_TYPE
        add hl,de
        ld a,(hl)
        cp 39
        jps nz,.q
        inc hl
.q:     or a
        ret
; A = 0: the name of row r1+C, 1: of column c1+C; its address to (IX)
name1:  or a
        jps nz,.col
        ld a,(r1)
        add a,c
        ld b,a
        ld a,(c1)
        ld c,a
.l:     ld a,c
        or a
        jps z,.row
        dec c
        push bc
        call word1
        pop bc
        jps c,.l
        jps .put
.row:   ld de,(nbuf)            ; no word: the number of the row
        push de
        ld a,b
        inc a
        call two
        jps .own
.col:   ld a,(c1)
        add a,c
        ld c,a
        ld a,(r1)
        ld b,a
.u:     ld a,b
        or a
        jps z,.let
        dec b
        push bc
        call word1
        pop bc
        jps c,.u
        jps .put
.let:   ld de,(nbuf)
        push de
        ld a,c
        add a,'A'
        ld (de),a
        inc de
.own:   xor a
        ld (de),a
        inc de
        ld (nbuf),de
        pop hl
.put:   ld (ix+0),l
        ld (ix+1),h
        inc ix
        inc ix
        ret

; ===========================================================================
;  How high?
; ===========================================================================
; Heights in dots for everything in VALS, and the scale. Carry: DE = why not
scale:  ld hl,0
        ld (HI+3),hl
        ld (LO+3),hl
        ld b,0
.i:     ld c,0
        ld hl,0
        ld (SUM+3),hl
.j:     push bc
        call valat
        ld de,5
        add hl,de
        ld a,(hl)
        cp NONE
        jps z,.nx
        or a
        sbc hl,de
        call fa_load
        ld a,(kind)
        cp HEAPS
        jps nz,.cmp
        ld a,(FA+5)             ; heaps: of what is positive
        or a
        jps z,.cmp
        ld a,(FA+6)
        rla
        ld de,m_minus
        jps c,.bad
        ld hl,SUM
        call fb_load
        call fadd
        ld hl,SUM
        call fa_store
.cmp:   ld hl,HI
        call fb_load
        call fcmp
        cp 4
        ld hl,HI
        call z,fa_store
        ld hl,LO
        call fb_load
        call fcmp
        dec a
        ld hl,LO
        call z,fa_store
.nx:    pop bc
        inc c
        ld a,(ns)
        cp c
        jps nz,.j
        inc b
        ld a,(nc)
        cp b
        jps nz,.i
; steps of 1, 2 or 5 with some noughts, at most seven of them
        xor a
        ld (mi),a
        ld (kk),a
        ld a,(HI+4)
        ld hl,LO+4
        or (hl)
        jps nz,.up
        call steps
        ld a,1
        ld (ups),a
        jps .have
.bad:   pop bc
        ret
.up:    call steps
        cp 8
        jps c,.down
        call bigger
        jps .up
.down:  ld a,(kk)
        cp -8
        jps z,.far
        call smaller
        call steps
        cp 8
        jps c,.down
        call bigger
        call steps
.have:  ld a,(kk)
        add a,4                 ; from 0.0001 to 100 million
        cp 13
        jps c,.near
.far:   ld de,m_far
        scf
        ret
.near:  ld hl,ups
        ld a,(downs)
        add a,(hl)
        ld c,a
        ld hl,14
        call divide
        ld a,l
        ld (rps),a              ; rows for a step
        ld b,a
        ld a,(downs)
        ld c,a
        xor a
        inc c
.z:     dec c
        jps z,.z2
        add a,b
        jps .z
.z2:    ld b,a
        ld a,14
        sub b
        ld (zrow),a             ; the row of nought
        add a,a
        add a,a
        add a,a
        add a,4
        ld (zy),a
        ld a,(rps)              ; dots for 1: 8 x rows / step
        add a,a
        add a,a
        add a,a
        ld l,a
        ld h,0
        call fa_from_int
        ld hl,STEP
        call fb_load
        call fdiv
        ld hl,UNIT
        call fa_store
; every height
        ld b,0
.h:     ld c,0
        ld hl,0
        ld (SUM+3),hl
.hj:    push bc
        call valat
        push hl
        ld de,5
        add hl,de
        ld a,(hl)
        pop hl
        cp NONE
        ld de,NOPE
        jps z,.set
        call fa_load
        ld a,(kind)
        cp HEAPS
        jps nz,.one
        ld hl,SUM
        call fb_load
        call fadd
        ld hl,SUM
        call fa_store
.one:   ld hl,UNIT
        call fb_load
        call fmul
        ld a,(FA+6)
        push af
        xor a
        ld (FA+6),a
        call fa_to_u32
        ex de,hl
        pop af
        rla
        jps nc,.set
        xor a
        sub e
        ld e,a
.set:   pop bc                  ; (a height is one byte with a sign)
        push bc
        call hgtat
        ld (hl),e
        pop bc
        inc c
        ld a,(ns)
        cp c
        jps nz,.hj
        inc b
        ld a,(nc)
        cp b
        jps nz,.h
        or a
        ret
hgtat:  ld a,b
        add a,a
        add a,a
        add a,c
        ld l,a
        ld h,0
        ld bc,HGTS
        add hl,bc
        ret

; A = how many steps up and down with this step; 255: far too many
steps:  ld a,(mi)
        ld l,a
        ld h,0
        ld de,t_125
        add hl,de
        ld l,(hl)
        ld h,0
        call fa_from_int
        ld a,(kk)
        call fa_pow10
        ld hl,STEP
        call fa_store
        ld hl,HI
        call .many
        ld (ups),a
        ret c
        ld hl,LO
        call .many
        ld (downs),a
        ret c
        ld hl,ups
        add a,(hl)
        ret
.many:  call fa_load
        ld hl,STEP
        call fb_load
        call fdiv
        xor a
        ld (FA+6),a
        ld a,(FA+5)
        cp 128+7
        ccf
        ld a,255
        ret c
        ld hl,t_eps             ; 3.0000001 is 3
        call fb_load
        call fsub
        ld a,(FA+6)
        rla
        ld a,0
        ccf
        ret nc
        ld a,(FA+5)
        or a
        ret z
        call fa_to_int          ; and 3.1 is 4
        ld a,l
        inc a
        ret
bigger: ld a,(mi)
        inc a
        cp 3
        jps c,.m
        ld hl,kk
        inc (hl)
        xor a
.m:     ld (mi),a
        ret
smaller: ld a,(mi)
        or a
        jps nz,.m2
        ld hl,kk
        dec (hl)
        ld a,3
.m2:    dec a
        ld (mi),a
        ret

; HL = HL / C, A = the rest
divide: ld b,16
        xor a
.l:     add hl,hl
        rla
        jps c,.s
        cp c
        jps c,.n
.s:     sub c
        inc l
.n:     djnz .l
        ret

; A steps (signed) as text in OUT
tick:   ld de,OUT
        or a
        jps nz,.some
        ld a,'0'
        ld (de),a
        inc de
        jps .pct
.some:  jp p,.pos
        neg
        ld b,a
        ld a,'-'
        ld (de),a
        inc de
        ld a,b
.pos:   ld b,a
        ld a,(money)
        bit 4,a
        jps z,.nop
        ld a,'`'
        ld (de),a
        inc de
.nop:   ld a,(mi)
        ld l,a
        ld h,0
        push de
        ld de,t_125
        add hl,de
        pop de
        ld c,(hl)
        xor a
.mul:   add a,c
        djnz .mul
        ld hl,DIG               ; one or two digits
        push de
        ex de,hl
        call two
        xor a
        ld (de),a
        pop de
        ld a,(money)
        and 8
        rrca
        rrca
        ld b,a                  ; a percentage: two places
        ld a,(kk)
        add a,b
        jp m,.frac
        ld c,0
        cp 4
        jps c,.zeros
        sub 3
        ld c,'K'
        cp 4
        jps c,.zeros
        sub 3
        ld c,'M'
.zeros: ld b,a
        ld hl,DIG
.d:     ld a,(hl)
        or a
        jps z,.dz
        ld (de),a
        inc hl
        inc de
        jps .d
.dz:    inc b
.z:     dec b
        jps z,.suf
        ld a,'0'
        ld (de),a
        inc de
        jps .z
.suf:   ld a,c
        or a
        jps z,.pct
        ld (de),a
        inc de
        jps .pct
.frac:  neg                     ; so many behind the point
        ld c,a
        ld hl,DIG
        call strlen             ; A digits
        ld b,a
        ld a,c
        sub b                   ; noughts between the point and them
        jps c,.whole
        ld b,a
        ld a,'0'
        ld (de),a
        inc de
        ld a,'.'
        ld (de),a
        inc de
        inc b
.fz:    dec b
        jps z,.fd
        ld a,'0'
        ld (de),a
        inc de
        jps .fz
.fd:    ld a,(hl)
        or a
        jps z,.pct
        ld (de),a
        inc hl
        inc de
        jps .fd
.whole: ld a,(hl)               ; 2.5: (only one digit before it)
        ld (de),a
        inc hl
        inc de
        ld a,'.'
        ld (de),a
        inc de
        jps .fd
.pct:   ld a,(money)
        bit 3,a
        jps z,.end
        ld a,'%'
        ld (de),a
        inc de
.end:   xor a
        ld (de),a
        ret

; ===========================================================================
;  Dots. The chart is 22 x 15 tiles, each used once, so every dot can have
;  its own colour out of sixteen: 176 x 120
; ===========================================================================
; HL = where dot D, E is in the video RAM. B stays
paddr:  ld a,e
        and &F8
        rrca
        rrca
        ld l,a
        ld h,0
        push bc
        ld bc,t_rows
        add hl,bc
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        ld a,d
        and &F8
        ld c,a
        ld b,0
        sla c
        rl b
        sla c
        rl b
        add hl,bc
        ld a,e
        and 7
        add a,a
        add a,a
        ld c,a
        ld a,d
        rrca
        and 3
        or c
        ld c,a
        ld b,0
        add hl,bc
        pop bc
        ret
; Dot D, E in (col)
plot:   ld a,d
        cp PW
        ret nc
        ld a,e
        cp PH
        ret nc
        push hl
        push bc
        call paddr
        call vset
        in a,(VDATA)
        ld c,a
        ld a,(col)
        bit 0,d
        ld b,&F0
        jps nz,.r
        ld b,&0F
.r:     xor c                   ; keep what B says
        cpl
        or b
        cpl                     ; = (col xor old) and not B
        xor c
        ld c,a
        set 6,h
        call vset
        ld a,c
        out (VDATA),a
        pop bc
        pop hl
        ret
; B dots from D, E to the right. E stays
hline:  ld a,b
        or a
        ret z
        bit 0,d
        jps z,.even
        call plot
        inc d
        dec b
.even:  ld a,b
        cp 2
        jps c,.last
        call paddr
        set 6,h
        call vset
.pp:    ld a,(col)
        out (VDATA),a
        inc d
        inc d
        dec b
        dec b
        ld a,d
        and 7
        jps z,.even
        ld a,b
        cp 2
        jps nc,.pp
.last:  ld a,b
        or a
        ret z
        jp plot
; B wide, C high, from D, E
rect:   ld a,c
        or a
        ret z
.l:     push bc
        push de
        call hline
        pop de
        pop bc
        inc e
        dec c
        jps nz,.l
        ret
; colour A
colour: and 15
        ld b,a
        rlca
        rlca
        rlca
        rlca
        or b
        ld (col),a
        ret
; From D, E to H, L; (thick) 1: two dots
line:   ld bc,&0101
        ld a,h
        sub d
        jps nc,.x
        neg
        ld b,255
.x:     ld (ldx),a
        ld a,l
        sub e
        jps nc,.y
        neg
        ld c,255
.y:     ld (ldy),a
        ld (lsy),bc             ; and lsx
        ld a,(ldx)
        ld hl,ldy
        cp (hl)
        jps c,.steep
        ld b,a
        inc b
        srl a
        ld c,a
.f:     call .dot
        ld a,c
        ld hl,ldy
        sub (hl)
        jps nc,.g
        ld hl,ldx
        add a,(hl)
        ld hl,lsy
        push af
        ld a,(hl)
        add a,e
        ld e,a
        pop af
.g:     ld c,a
        ld a,(lsx)
        add a,d
        ld d,a
        djnz .f
        ret
.dot:   call plot
        ld a,(thick)
        or a
        ret z
        inc e
        call plot
        dec e
        ret
.steep: ld a,(hl)
        ld b,a
        inc b
        srl a
        ld c,a
.s:     call plot
        ld a,(thick)
        or a
        jps z,.t
        inc d
        call plot
        dec d
.t:     ld a,c
        ld hl,ldx
        sub (hl)
        jps nc,.h
        ld hl,ldy
        add a,(hl)
        push af
        ld a,(lsx)
        add a,d
        ld d,a
        pop af
.h:     ld c,a
        ld a,(lsy)
        add a,e
        ld e,a
        djnz .s
        ret
; Mark C (0-3) with its middle at D, E
mark:   ld b,0
        ld hl,t_marks
        sla c
        sla c
        sla c
        add hl,bc
        ld a,d
        sub 3
        ld d,a
        ld a,e
        sub 3
        ld e,a
        ld b,7
.r:     ld c,(hl)
        inc hl
        push de
.c:     sla c
        jps nc,.n
        call plot
.n:     inc d
        ld a,c
        or a
        jps nz,.c
        pop de
        inc e
        djnz .r
        ret

; ===========================================================================
;  Letters between the tiles
; ===========================================================================
tat:    ld l,b                  ; row B, column C
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        ld a,l
        or c
        ld l,a
        add hl,hl
        ld a,h
        or &78
        ld h,a
        jp vset
tputc:  sub 32
        cp 96
        jps c,tile
        xor a
tile:   out (VDATA),a
        xor a
        out (VDATA),a
        ret
; text HL, at most B letters. B = what is left
tprint: ld a,(hl)
        or a
        ret z
        inc hl
        call tputc
        djnz tprint
        ret
tclear: ld c,0                  ; row B empty
        push bc
        call tat
        ld b,32
.l:     xor a
        call tile
        djnz .l
        pop bc
        ret

; to the chart: the letters of the text screen become tiles
tiles:  ld a,(tmode)
        or a
        jps nz,.on
        inc a
        ld (tmode),a
        ld bc,&0021             ; the picture off
        call vreg
        ld hl,&3000
        call vset
        ld hl,FONTS             ; keep them
        ld bc,VDATA             ; 8 x 256
        ld e,8
.k:     inir
        dec e
        jps nz,.k
        ld hl,&4000
        call vset
        ld hl,FONTS+32*8
        ld bc,96*8
.f:     ld a,(hl)
        srl a
        ld d,a
        ld e,4
.p:     xor a
        sla d
        jps nc,.p1
        ld a,&F0
.p1:    sla d
        jps nc,.p2
        or &0F
.p2:    out (VDATA),a
        dec e
        jps nz,.p
        inc hl
        dec bc
        ld a,b
        or c
        jps nz,.f
        ld hl,&4000+NOSPR
        call vset
        ld a,&D0
        out (VDATA),a
        ld bc,&0400+NOSPR/128
        call vreg
        ld hl,t_colours
        ld b,16
.c:     ld c,(hl)
        inc hl
        call vreg
        inc b
        ld a,b
        cp 32
        jps nz,.c
        ld bc,&010A
        call vreg
.on:    ld bc,&0021
        call vreg
        ld hl,&4000+96*32       ; no dots at all
        call vset
        ld bc,338*32
.d:     xor a
        out (VDATA),a
        dec bc
        ld a,b
        or c
        jps nz,.d
        ld hl,&7800             ; and no letters
        call vset
        ld bc,2048
.m:     xor a
        out (VDATA),a
        dec bc
        ld a,b
        or c
        jps nz,.m
; the tiles of the chart from column (pcol) on
        ld de,104
        ld b,PROW
.r:     push bc
        ld a,(pcol)
        ld c,a
        call tat
        ld b,22
.t:     ld a,e
        out (VDATA),a
        ld a,d
        out (VDATA),a
        inc de
        djnz .t
        pop bc
        inc b
        ld a,b
        cp PROW+15
        jps nz,.r
; the eight patches for the legend
        ld c,0
.s:     push bc
        ld l,c
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        ld de,&4000+96*32
        add hl,de
        call vset
        ld a,c
        inc a
        call colour
        ld hl,t_patch
        ld a,(kind)
        cp LINES
        jps nz,.full
        ld b,0
        ld a,c
        and 3
        add a,a
        add a,a
        add a,a
        ld c,a
        ld hl,t_marks
        add hl,bc
.full:  ld b,8
.sr:    ld d,(hl)
        inc hl
        ld e,4
.sp:    ld c,0
        sla d
        jps nc,.s1
        ld c,&F0
.s1:    sla d
        jps nc,.s2
        ld a,c
        or &0F
        ld c,a
.s2:    ld a,(col)
        and c
        out (VDATA),a
        dec e
        jps nz,.sp
        djnz .sr
        pop bc
        inc c
        ld a,c
        cp 8
        jps nz,.s
        ret
; and back to letters
letter: xor a
        ld (tmode),a
        ld bc,&0020             ; (the letters are back already)
        call vreg
        call basecol
        call screen
        call drawall
        call header
        call showtext
        ld bc,&0024
        jp vreg

; ===========================================================================
;  The chart
; ===========================================================================
; the middle of thing B: from (x0), (xw) wide
thing:  push bc
        ld l,b
        call .at
        ld (x0),a
        pop bc
        push bc
        ld l,b
        inc l
        call .at
        ld hl,x0
        sub (hl)
        ld (xw),a
        srl a
        add a,(hl)
        ld (xm),a
        pop bc
        ret
.at:    ld h,0                  ; 176 x L / nc
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl               ; 16 x
        ld d,h
        ld e,l
        add hl,hl
        ld b,h
        ld c,l                  ; 32 x
        add hl,hl
        add hl,hl               ; 128 x
        add hl,bc
        add hl,de
        ld a,(nc)
        ld c,a
        call divide
        ld a,l
        ret

; Draw everything. Carry: DE = why not
draw:   ld a,(kind)
        cp PIE
        jps z,.pie0
        call scale
        ret c
        ld a,8
        jps .col
.pie0:  call slices
        ret c
        ld a,1
.col:   ld (pcol),a
        ld a,255
        ld (sel),a
        call tiles
        ld bc,PTITLE*256+1
        call tat
        ld hl,(titp)
        ld b,30
        call tprint
        ld a,(kind)
        cp PIE
        jps z,.sub
        ld a,(ns)
        dec a
        jps nz,.many
.sub:   ld bc,(PTITLE+1)*256+1  ; one line: it needs no legend
        call tat
        ld hl,(SERP)
        ld b,30
        call tprint
.many:  ld a,(kind)
        cp PIE
        jps nz,.axes
        call pie
        jp .ready
; the scale
.axes:  ld a,9
        call colour
        ld a,(downs)
        neg
.tk:    push af
        call tick
        pop af
        push af
        ld c,a                  ; its row: zrow - A x rps
        ld a,(rps)
        ld b,a
        ld a,(zrow)
.tm:    sub c
        djnz .tm
        push af
        add a,PROW
        ld b,a
        ld hl,OUT
        call strlen
        ld c,a
        ld a,8
        sub c
        ld c,a
        push hl
        call tat
        pop hl
        ld b,8
        call tprint
        pop af
        add a,a
        add a,a
        add a,a
        add a,4
        ld e,a
        ld d,0
        ld b,PW
        call hline
        pop af
        ld hl,ups
        cp (hl)
        jps z,.tdone
        inc a
        jps .tk
.tdone: ld b,0
.i:     push bc
        call thing
        call label
        ld a,(kind)
        cp LINES
        call nz,bars
        pop bc
        inc b
        ld a,(nc)
        cp b
        jps nz,.i
        ld a,15                 ; nought
        call colour
        ld a,(zy)
        ld e,a
        ld d,0
        ld b,PW
        call hline
        ld a,(kind)
        cp LINES
        call z,curves
; the legend
        ld a,(ns)
        dec a
        jps z,.ready
        ld c,0
.lg:    push bc
        ld a,c
        srl a
        add a,PLEG
        ld b,a
        ld a,c
        and 1
        jps z,.l1
        ld a,14
.l1:    add a,3
        push bc
        ld c,a
        call tat
        pop bc
        ld a,c
        add a,96
        call tile
        xor a
        call tile
        ld hl,SERP
        call pointer
        ld b,11
        call tprint
        pop bc
        inc c
        ld a,(ns)
        cp c
        jps nz,.lg
.ready: ld bc,23*256
        call tat
        ld hl,m_chart
        ld b,32
        call tprint
        ld bc,&0025
        call vreg
        or a
        ret
; HL = word C of table HL
pointer: ld b,0
        add hl,bc
        add hl,bc
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        ret

; the name of thing B under it, as much as fits
label:  push bc
        ld c,b
        ld hl,CATP
        call pointer
        push hl
        call strlen
        ld e,a
        ld a,(nc)
        ld c,a
        ld hl,22
        push de
        call divide
        pop de
        ld a,l
        dec a
        jps nz,.w
        inc a
.w:     cp e
        jps c,.cut
        ld a,e
.cut:   ld e,a                  ; E letters
        or a
        jps z,.no
        add a,a
        add a,a
        ld c,a
        ld a,(xm)
        add a,68
        sub c
        srl a
        srl a
        srl a
        ld c,a
        ld b,PLAB
        call tat
        pop hl
        ld b,e
        call tprint
        pop bc
        ret
.no:    pop hl
        pop bc
        ret

; the bars of thing B
bars:   ld a,(kind)
        cp HEAPS
        ld a,1
        jps z,.n
        ld a,(ns)
.n:     ld c,a                  ; C bars beside each other
        ld a,(xw)
        ld l,a
        srl a
        srl a
        jps nz,.g
        inc a
.g:     ld h,a
        ld a,l
        sub h                   ; A quarter stays empty
        ld l,a
        ld e,0
        cp 40                   ; room between the bars?
        jps c,.s1
        inc e
.s1:    inc e
        push hl
        ld h,0
        push bc
        push de
        call divide
        pop de
        pop bc
        ld a,l
        pop hl
        sub e
        jps z,.tight
        jps nc,.bw
.tight: ld e,0
        ld h,0
        push bc
        push de
        call divide
        pop de
        pop bc
        ld a,l
        or a
        jps nz,.bw
        inc a
.bw:    cp 25                   ; and no wall
        jps c,.b2
        ld a,24
.b2:    ld (bw),a
        ld d,a
        ld a,e
        ld (bs),a
        add a,d
        ld d,a
        xor a                   ; together
        push bc
        ld b,c
.sum:   add a,d
        djnz .sum
        pop bc
        sub e
        srl a
        ld e,a
        ld a,(xm)
        sub e
        ld d,a                  ; D = the left of the first
        ld c,0
        xor a
        ld (prev0),a
.j:     push bc
        push de
        ld a,c
        inc a
        push bc
        call colour
        pop bc
        push bc
        call hgtat
        ld a,(hl)
        pop bc
        pop de
        push de
        cp NOPE
        jps z,.next
        ld b,a
        ld a,(kind)
        cp HEAPS
        jps z,.heap
        ld a,(zy)
        bit 7,b
        jps nz,.under
        sub b
        ld e,a
        ld c,b
        jps .box
.under: inc a
        ld e,a
        xor a
        sub b
        ld c,a
.box:   ld a,(bw)
        ld b,a
        call rect
        jps .next
.heap:  ld a,(prev0)            ; from the last one up to this one
        ld c,a
        ld a,b
        ld (prev0),a
        sub c
        ld c,a                  ; C high
        ld a,(zy)
        sub b
        ld e,a
        ld a,c
        cp 3                    ; a line of paper between two
        jps c,.box
        ld a,(zy)
        sub e
        sub c
        jps z,.box
        dec c
        jps .box
.next:  pop de
        pop bc
        ld a,(kind)
        cp HEAPS
        jps z,.same
        ld a,(bw)
        add a,d
        ld d,a
        ld a,(bs)
        add a,d
        ld d,a
.same:  inc c
        ld a,(ns)
        cp c
        jps nz,.j
        ret

; lines, and then the marks on them
curves: ld a,1
        ld (thick),a
        ld c,0
.j:     push bc
        ld a,c
        inc a
        call colour
        pop bc
        ld b,0
        xor a
        ld (have),a
.i:     push bc
        call point
        jps c,.gap
        ld hl,have
        ld a,(hl)
        ld (hl),1
        or a
        ld hl,(lastp)
        ld (lastp),de
        jps z,.nx
        ex de,hl
        call line
        jps .nx
.gap:   xor a
        ld (have),a
.nx:    pop bc
        inc b
        ld a,(nc)
        cp b
        jps nz,.i
        ld b,0
.m:     push bc
        call point
        pop bc
        push bc
        call nc,mark
        pop bc
        inc b
        ld a,(nc)
        cp b
        jps nz,.m
        inc c
        ld a,(ns)
        cp c
        jps nz,.j
        ret
; D, E = the point of thing B, line C. Carry: there is none
point:  push bc
        call thing
        call hgtat
        pop bc
        ld a,(hl)
        cp NOPE
        scf
        ret z
        ld e,a
        ld a,(zy)
        sub e
        ld e,a
        ld a,(xm)
        ld d,a
        or a
        ret

; ---- a pie ----
; ANG: where every slice ends, in 1/1024 of a round. Carry: DE = why not
slices: ld hl,0
        ld (SUM+3),hl
        ld b,0
.t:     push bc
        ld c,0
        call valat
        ld de,5
        add hl,de
        ld a,(hl)
        cp NONE
        jps z,.tn
        or a
        sbc hl,de
        call fa_load
        ld a,(FA+5)
        or a
        jps z,.tn
        ld a,(FA+6)
        rla
        ld de,m_minus
        jps c,.bad
        ld hl,SUM
        call fb_load
        call fadd
        ld hl,SUM
        call fa_store
.tn:    pop bc
        inc b
        ld a,(nc)
        cp b
        jps nz,.t
        ld a,(SUM+4)
        or a
        ld de,m_empty
        scf
        ret z
        ld a,(nc)               ; more than eight: the rest together
        cp 9
        jps c,.np
        ld a,8
.np:    ld (np),a
        ld hl,0
        ld (LO+3),hl            ; how far we are
        ld (ANG),hl
        ld b,0
.a:     push bc
        ld c,0
        call valat
        push hl
        ld de,5
        add hl,de
        ld a,(hl)
        pop hl
        cp NONE
        jps z,.an
        call fa_load
        ld hl,LO
        call fb_load
        call fadd
        ld hl,LO
        call fa_store
.an:    ld hl,LO
        call fa_load
        pop bc
        push bc
        ld a,(np)
        dec a
        cp b
        jps nz,.div             ; the last one goes all the way
        ld hl,1024
        jps .put
.div:   ld hl,SUM
        call fb_load
        call fdiv
        ld a,(FA+5)
        or a
        ld hl,0
        jps z,.put
        add a,10                ; x 1024
        ld (FA+5),a
        call fa_to_u32
.put:   pop bc
        ex de,hl
        ld l,b
        inc l
        ld h,0
        add hl,hl
        push bc
        ld bc,ANG
        add hl,bc
        pop bc
        ld (hl),e
        inc hl
        ld (hl),d
        inc b
        ld a,(np)
        cp b
        jps nz,.a
        or a
        ret
.bad:   pop bc
        ret

; A = part C of a hundred: slice C
percent: push bc
        ld b,0
        ld hl,ANG
        add hl,bc
        add hl,bc
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        or a
        sbc hl,de               ; x 100 / 1024 = x 25 / 256
        ld d,h
        ld e,l
        add hl,hl
        add hl,de               ; 3 x
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,de               ; 25 x
        ld de,128
        add hl,de
        ld a,h
        pop bc
        ret

pie:    ld b,-RAD               ; line by line, from the top
.y:     push bc
        ld a,b
        add a,PCY
        ld e,a
        ld a,b
        add a,a
        inc a                   ; twice, and never nought
        ld c,0                  ; quarters 3 and 0
        jps nc,.sg
.sg:    bit 7,a
        jps z,.low
        neg
        jps .h
.low:   ld c,2                  ; quarters 2 and 1
.h:     ld (up2),a
        ld a,c
        ld (half),a
        ld a,e
        ld (py),a
        ld a,(up2)
        srl a
        ld l,a
        ld h,0
        ld de,t_round
        add hl,de
        ld a,(hl)
        ld (hw),a
        ld c,0
.s:     push bc
        ld a,c
        inc a
        push bc
        call colour
        pop bc
        ld b,0
        ld hl,ANG
        add hl,bc
        add hl,bc
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        ld (a0),de
        ld (a1),hl
        ld a,(half)
        or a
        ld a,3
        jps z,.q
        ld a,2
.q:     call wedge
        ld a,(half)
        or a
        ld a,0
        jps z,.q2
        ld a,1
.q2:    call wedge
        pop bc
        inc c
        ld a,(np)
        cp c
        jps nz,.s
        pop bc
        inc b
        ld a,b
        cp RAD
        jps nz,.y
; paper between the slices
        ld a,(np)
        ld b,a
        ld c,0
        xor a
        ld (thick),a
        ld a,(a0+1)             ; (one slice that is everything: none)
        ld hl,ANG
.c1:    push bc
        push hl
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        or a
        sbc hl,de
        jps z,.c2               ; (nothing in it)
        ld a,h
        cp 4
        jps z,.c2
        push de
        xor a
        call colour
        pop de
        call edge
        ex de,hl
        ld de,PCX*256+PCY
        call line
.c2:    pop hl
        inc hl
        inc hl
        pop bc
        djnz .c1
; and what they are
        ld c,0
.l:     push bc
        ld a,(np)
        cp 8
        ld a,c
        jps z,.one
        add a,a
        inc a
        jps .row
.one:   add a,a
.row:   add a,PROW-1
        ld b,a
        push bc
        ld c,16
        call tat
        pop bc
        ld a,c
        add a,96
        call tile
        xor a
        call tile
        push bc
        ld hl,CATP
        call pointer
        pop bc
        ld a,(nc)
        cp 9
        jps c,.nm
        ld a,c
        cp 7
        jps nz,.nm
        ld hl,t_others
.nm:    push bc
        ld b,9
        call tprint
        pop bc
        push bc
        ld c,27
        call tat
        pop bc
        call percent
        call pct
        ld hl,OUT
        ld b,4
        call tprint
        pop bc
        inc c
        ld a,(np)
        cp c
        jps nz,.l
        ret
; A as " 29%" in OUT
pct:    ld hl,OUT
        ld b,' '
        cp 100
        jps c,.t
        sub 100
        ld b,'1'
.t:     ld (hl),b
        inc hl
        ld c,'0'-1
.d:     inc c
        sub 10
        jps nc,.d
        add a,10+'0'
        ld e,a
        ld a,c
        cp '0'
        jps nz,.p
        ld a,b
        cp '1'
        ld a,'0'
        jps z,.p
        ld a,' '
.p:     ld (hl),a
        inc hl
        ld (hl),e
        inc hl
        ld (hl),'%'
        inc hl
        ld (hl),0
        ret

; The part of (a0)-(a1) in quarter A, on this line
wedge:  ld (quart),a
        ld h,a
        ld l,0                  ; from HL
        ld de,(a0)
        push hl
        or a
        sbc hl,de
        pop hl
        jps nc,.f
        ex de,hl
.f:     push hl
        ld a,(quart)
        inc a
        ld h,a
        ld l,0                  ; to HL
        ld de,(a1)
        push hl
        or a
        sbc hl,de
        pop hl
        jps c,.t
        ex de,hl
.t:     pop de
        push hl
        or a
        sbc hl,de
        pop hl
        ret z
        ret c
        push de
        call cross
        pop hl
        push af
        call cross
        pop bc                  ; A and B: from the middle
        cp b
        jps c,.o
        ld c,a
        ld a,b
        ld b,c
.o:     ld c,a                  ; C the smaller, B the bigger
        ld a,b
        sub c
        ret z
        ld b,a
        ld a,(quart)
        cp 2
        ld a,PCX
        jps nc,.left
        add a,c
        jps .go
.left:  sub c
        sub b
.go:    ld d,a
        ld a,(py)
        ld e,a
        jp hline
; A = how far from the middle this line meets corner HL, in quarter (quart)
cross:  ld a,(quart)
        ld d,a
        ld e,0
        or a
        sbc hl,de               ; 0 to 256
        ld a,(quart)
        and 1
        jps z,.even
        ex de,hl                ; quarters 1 and 3 from the other end
        ld hl,256
        or a
        sbc hl,de
.even:  push hl
        ld de,t_sine
        add hl,de
        ld b,(hl)               ; the sine
        pop de
        ld hl,256
        or a
        sbc hl,de
        ld de,t_sine
        add hl,de
        ld c,(hl)               ; the cosine
        ld a,(quart)
        cp 2
        jps nc,.sw
        jps .ok
.sw:
.ok:    ld a,c
        or a
        ld a,(hw)
        ret z
        ld a,b
        or a
        ret z
        ld e,a                  ; HL = sine x up2
        ld d,0
        ld hl,0
        ld a,(up2)
        ld b,8
.m:     add hl,hl
        rlca
        jps nc,.m2
        add hl,de
.m2:    djnz .m
        call divide
        srl h
        rr l
        jps nc,.r
        inc hl
.r:     ld a,h
        or a
        ld a,(hw)
        ret nz
        cp l
        ret c
        ld a,l
        ret
; D, E = the end of corner DE
edge:   ld a,d
        and 3
        ld (quart),a
        ld l,e
        ld h,0
        ld a,d
        rra
        jps nc,.e
        ex de,hl
        ld d,0
        ld hl,256
        sbc hl,de
        jps .g
.e:     nop
.g:     push hl
        ld de,t_sine
        add hl,de
        ld a,(hl)
        call .r
        ld c,a                  ; to the side
        pop de
        ld hl,256
        or a
        sbc hl,de
        ld de,t_sine
        add hl,de
        ld a,(hl)
        call .r
        ld b,a                  ; up or down
        ld a,(quart)
        cp 2
        ld a,PCX
        jps nc,.l
        add a,c
        jps .x
.l:     sub c
.x:     ld d,a
        ld a,(quart)
        dec a
        cp 2
        ld a,PCY
        jps nc,.u
        add a,b
        jps .y
.u:     sub b
.y:     ld e,a
        ret
.r:     ld e,a                  ; (RAD + 1) x A / 256
        ld d,0
        ld hl,128
        ld b,RAD+1
.rr:    add hl,de
        djnz .rr
        ld a,h
        ret

; ===========================================================================
;  Looking at it
; ===========================================================================
; the chart of r1 c1 r2 c2. Carry: DE = why not
chart:  call gather
        ret c
        call draw
        ret

k_chart: ld a,(selon)
        or a
        jps nz,.new
        ld a,(SHEET+CKIND)      ; nothing chosen: the last one again
        or a
        ld de,m_choose
        jp z,say
        call recall
        jps .go
.new:   call chosen
        ld a,(kind)
        or a
        jps nz,.go
        inc a
        ld (kind),a
.go:    call chart
        jps nc,.fine
        push de
        ld a,(tmode)
        or a
        call nz,leavech
        pop de
        jp say
.fine:  call keep
.key:   ld a,255
        ld (cell+1),a
        call getkey
        cp 27
        jps z,leavech
        cp 13
        jps z,leavech
        cp &84
        jps z,.print
        cp &1C
        jps z,.left
        cp &1D
        jps z,.right
        call upper
        ld hl,t_kinds
        ld b,4
.k:     cp (hl)
        jps z,.kind
        inc hl
        djnz .k
        cp 'T'
        jps nz,.key
        ld a,(turn)
        xor 1
        ld (turn),a
        call again2             ; the sheet has to be looked at again
        jps nc,.fine
        ld a,(turn)
        xor 1
        ld (turn),a
        jps .sorry
.kind:  ld a,5
        sub b
        ld hl,kind
        ld b,(hl)
        ld (hl),a
        push bc
        call draw
        pop bc
        jps nc,.fine
        ld a,b
        ld (kind),a
.sorry: push de                 ; the old one stays
        call again2
        pop hl
        call inform
        jps .key
.left:  ld a,(sel)
        or a
        jps z,.key
        cp 255
        jps nz,.dec
        call things
.dec:   dec a
        jps .sel
.right: call things
        ld b,a
        ld a,(sel)
        inc a
        cp b
        jps nc,.key
.sel:   call choose
        jps .key
.print: call paper
        jps .key

; gather needs the index, and the chart has been drawn over it
again2: call reindex2
        call gather
        ret c
        jp draw
reindex2: call savefont
        call reindex
        ret
leavech: call reindex2
        jp letter
; the letters are in FONTS, on the index: put them back first
savefont: ld a,(tmode)
        or a
        ret z
        ld bc,&0021
        call vreg
        ld hl,&7000
        call vset
        ld hl,FONTS
        ld bc,VDATA
        ld e,8
.k:     otir
        dec e
        jps nz,.k
        xor a
        ld (tmode),a
        ret

things: ld a,(kind)             ; A = how many you can walk past
        cp PIE
        ld a,(nc)
        ret nz
        ld a,(np)
        ret

keep:   ld hl,SHEET+CKIND       ; the sheet remembers its chart
        ld a,(kind)
        call .b
        ld a,(r1)
        call .b
        ld a,(c1)
        call .b
        ld a,(r2)
        call .b
        ld a,(c2)
        call .b
        ld a,(turn)
.b:     cp (hl)
        ld (hl),a
        inc hl
        ret z
        ld a,1
        ld (changed),a
        ret
recall: ld hl,SHEET+CKIND
        ld a,(hl)
        ld (kind),a
        inc hl
        ld de,r1
        ld bc,4
        ldir
        ld a,(hl)
        ld (turn),a
        ret
; Carry: what the sheet says about a chart is nonsense, or nothing
sound:  ld hl,SHEET+CKIND
        ld a,(hl)
        dec a
        cp 4
        ccf
        ret c
        inc hl
        ld d,(hl)               ; r1
        inc hl
        ld e,(hl)               ; c1
        inc hl
        ld a,(hl)
        cp NROWS
        ccf
        ret c
        cp d
        ret c
        inc hl
        ld a,(hl)
        cp NCOLS
        ccf
        ret c
        cp e
        ret c
        inc hl
        ld a,(hl)
        cp 2
        ccf
        ret

; HL = a message, on the line above the keys
inform: push hl
        ld b,PINF
        call tclear
        call tat
        pop hl
        ld b,32
        jp tprint
; Thing A: a mark under it, and its numbers
choose: push af
        ld b,PLAB+1
        call tclear
        ld b,PINF
        call tclear
        pop af
        ld (sel),a
        ld b,a
        ld a,(kind)
        cp PIE
        jps z,.text
        call thing
        ld a,(xm)
        srl a
        srl a
        srl a
        add a,8
        ld c,a
        push bc
        ld b,PLAB+1
        call tat
        pop bc
        ld a,'^'
        call tputc
.text:  ld a,(sel)
        ld c,a
        ld b,PINF
        push bc
        ld c,1
        call tat
        pop bc
        ld a,(kind)
        cp PIE
        jps nz,.name
        ld a,c
        cp 7
        jps nz,.name
        ld a,(nc)
        cp 9
        jps c,.name
        ld hl,t_others
        ld b,31
        call tprint
        jps .pc
.name:  ld hl,CATP
        push bc
        call pointer
        ld b,31
        call tprint             ; B places left
        pop de
        ld c,0
.v:     ld a,b
        cp 3
        ret c
        xor a
        call tputc
        xor a
        call tputc
        dec b
        dec b
        push bc
        ld a,(sel)
        ld b,a
        call valat
        push hl
        ld de,5
        add hl,de
        ld a,(hl)
        pop hl
        cp NONE
        jps nz,.num
        ld hl,&002D             ; "-"
        ld (OUT),hl
        jps .shown
.num:   ld (REC+R_FORM),a       ; as Ledger would show it
        ld de,REC+R_VAL
        ld bc,5
        ldir
        ld a,2
        ld (REC+R_TYPE),a
        xor a
        ld (REC+R_STATE),a
        ld a,11
        ld (fw),a
        ld hl,REC
        call numtext
.shown: pop bc
        ld hl,OUT
        call strlen
        cp b
        jps c,.fits
        ret nz
.fits:  call tprint
        ld a,(kind)
        cp PIE
        jps z,.pc
        inc c
        ld a,(ns)
        cp c
        jps nz,.v
        ret
.pc:    ld a,b
        cp 6
        ret c
        push bc
        ld a,' '
        call tputc
        ld a,(sel)
        ld c,a
        call percent
        call pct
        ld hl,OUT
        ld b,4
        call tprint
        pop bc
        ret

; ===========================================================================
;  On paper: the screen, two dots wide and twelve for five lines high, with
;  a pattern for every colour
; ===========================================================================
paper:  in a,(PDATA)
        rrca
        ld hl,m_noprint
        jp c,inform
        ld b,PLAB+1             ; not the mark
        call tclear
        ld hl,m_print
        call inform
        ld hl,PB
        ld de,PB+1
        ld bc,511
        ld (hl),0
        ldir
        ld a,255
        ld (sel),a
        ld (sline),a
        ld a,7                  ; so the first dot begins line 0
        ld (acc),a
        ld hl,t_eight
        call send
        ld b,51
.band:  push bc
        ld hl,OUTB
        ld de,OUTB+1
        ld bc,479
        ld (hl),0
        ldir
        ld a,128
.bit:   ld (mask),a
        ld hl,fresh
        ld (hl),0
        ld a,(acc)
        add a,5
        cp 12
        jps c,.a
        sub 12
        ld (acc),a
        ld (hl),1
        ld hl,sline
        inc (hl)
        call pfetch
        jps .r
.a:     ld (acc),a
.r:     call prow
        ld a,(mask)
        rrca
        jps nc,.bit
        ld hl,OUTB+479          ; nothing at the end
        ld bc,480
.trim:  ld a,(hl)
        or a
        jps nz,.some
        dec hl
        dec bc
        ld a,b
        or c
        jps nz,.trim
        jps .eol
.some:  ld a,27
        call pout
        ld a,'K'
        call pout
        ld a,c
        call pout
        ld a,b
        call pout
        ld hl,OUTB
.o:     ld a,(hl)
        inc hl
        call pout
        dec bc
        ld a,b
        or c
        jps nz,.o
.eol:   ld a,13
        call pout
        ld a,10
        call pout
        pop bc
        ld a,(ESCFLAG)
        or a
        jps nz,.end
        dec b
        jp nz,.band
.end:   xor a
        ld (ESCFLAG),a
        ld hl,t_twelve
        call send
        ld b,PINF
        jp tclear
send:   ld a,(hl)
        inc hl
        cp 255
        ret z
        call pout
        jps send
; A to the printer. It must have all of a picture, so ESC waits; but not for a
; printer that is not there any more
pout:   push hl
        push af
        ld hl,0
.w:     in a,(PDATA)
        rrca
        jps nc,.go
        ld a,(ESCFLAG)
        or a
        jps z,.w
        dec hl
        ld a,h
        or l
        jps nz,.w
.go:    pop af
        out (PDATA),a
        out (PDATA+1),a
        pop hl
        ret

; line (sline) of the picture to PB, and the one before it to PP
pfetch: ld hl,PB
        ld de,PP
        ld bc,240
        ldir
        ld a,(sline)
        cp 168                  ; under the last row: nothing
        jps c,.in
        ld hl,PB
        ld de,PB+1
        ld bc,239
        ld (hl),0
        ldir
        ret
.in:    ld e,a
        srl a
        srl a
        srl a
        add a,PTITLE
        ld b,a                  ; the row
        ld c,1
        ld a,e
        and 7
        add a,a
        add a,a
        ld (inrow),a
        ld de,PB
.t:     push bc
        call tat                ; (to write, but we read)
        res 6,h
        call vset
        in a,(VDATA)
        ld l,a
        in a,(VDATA)
        and 1
        ld h,a
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        ld a,(inrow)
        or l
        ld l,a
        call vset
        ld b,4
.b:     in a,(VDATA)
        ld c,a
        rrca
        rrca
        rrca
        rrca
        call .dot
        ld a,c
        call .dot
        djnz .b
        pop bc
        inc c
        ld a,c
        cp 31
        jps nz,.t
        ret
.dot:   and 15
        jps z,.p
        cp 9
        jps nc,.p
        ld l,a
        ld a,(kind)             ; lines are black: they have their marks
        cp LINES
        ld a,l
        jps nz,.p
        ld a,15
.p:     ld (de),a
        inc de
        ret

; PB with mask (mask) into OUTB
prow:   ld hl,PB
        ld de,OUTB
        ld bc,240*256           ; C = the colour on the left
.x:     push bc
        ld a,(hl)
        cp c
        jps z,.noleft
        call .fill              ; an edge if one of them is a colour
        jps c,.noleft
        ld a,(mask)
        ex de,hl
        or (hl)
        ld (hl),a
        ex de,hl
.noleft: ld a,(fresh)
        or a
        jps z,.pat
        inc h                   ; PP is a page further
        ld c,(hl)
        dec h
        ld a,(hl)
        cp c
        jps z,.pat
        call .fill
        jps c,.pat
        ld a,(mask)
        ex de,hl
        or (hl)
        ld (hl),a
        inc hl
        ld a,(mask)
        or (hl)
        ld (hl),a
        dec hl
        ex de,hl
.pat:   ld a,(hl)
        or a
        jps z,.white
        push hl
        add a,a
        add a,a
        add a,a
        ld c,a
        ld b,0
        ld hl,t_pats
        add hl,bc
        ld a,e
        and 7
        ld c,a
        add hl,bc
        ld a,(mask)
        ld b,a
        and (hl)
        ld c,a
        ld a,(de)
        or c
        ld (de),a
        inc hl
        inc de
        ld a,b
        and (hl)
        ld c,a
        ld a,(de)
        or c
        ld (de),a
        inc de
        pop hl
        jps .n
.white: inc de
        inc de
.n:     pop bc
        ld c,(hl)
        inc l
        djnz .x
        ret
; Carry: neither A nor C is one of the eight colours
.fill:  dec a
        cp 8
        ccf
        ret nc
        ld a,c
        dec a
        cp 8
        ccf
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
        ld a,14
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
        call basecol
        ld ix,(oldix)
        ld iy,(oldiy)
        ld sp,(oldsp)
        ret
basecol: ld hl,PALBASE           ; the colours as BASIC knows them
        ld b,16
.p:     ld c,(hl)
        inc hl
        call vreg
        inc b
        bit 5,b
        jps z,.p
        ret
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
        ld hl,t_look
.l:     ld b,(hl)
        inc hl
        ld a,b
        inc a
        jps z,hints
        ld c,(hl)
        inc hl
        call vreg
        jps .l
t_look: db 1,0, 20,&01, 21,&12, 17,&24, 255

; ===========================================================================
;  Tables and texts
; ===========================================================================
t_125:  db 1,2,5
t_eps:  db 89,23,183,81,115
t_kinds: db "BHLP"
t_colours: db &3F,&06,&20,&2B,&34,&0A,&23,&28,&37,&2A,&05,0,0,0,0,0
t_rows:
        dw 3328
        dw 4032
        dw 4736
        dw 5440
        dw 6144
        dw 6848
        dw 7552
        dw 8256
        dw 8960
        dw 9664
        dw 10368
        dw 11072
        dw 11776
        dw 12480
        dw 13184
t_sine: ; a quarter of a round, 255 is 1
        db 0,2,3,5,6,8,9,11,13,14,16,17,19,20,22,23
        db 25,27,28,30,31,33,34,36,37,39,41,42,44,45,47,48
        db 50,51,53,54,56,57,59,60,62,63,65,67,68,70,71,73
        db 74,76,77,79,80,81,83,84,86,87,89,90,92,93,95,96
        db 98,99,100,102,103,105,106,108,109,110,112,113,115,116,117,119
        db 120,122,123,124,126,127,128,130,131,132,134,135,136,138,139,140
        db 142,143,144,146,147,148,149,151,152,153,154,156,157,158,159,161
        db 162,163,164,165,167,168,169,170,171,172,174,175,176,177,178,179
        db 180,181,183,184,185,186,187,188,189,190,191,192,193,194,195,196
        db 197,198,199,200,201,202,203,204,205,206,207,208,208,209,210,211
        db 212,213,214,215,215,216,217,218,219,220,220,221,222,223,223,224
        db 225,226,226,227,228,228,229,230,231,231,232,232,233,234,234,235
        db 236,236,237,237,238,238,239,240,240,241,241,242,242,243,243,244
        db 244,244,245,245,246,246,247,247,247,248,248,248,249,249,249,250
        db 250,250,251,251,251,252,252,252,252,252,253,253,253,253,253,254
        db 254,254,254,254,254,254,255,255,255,255,255,255,255,255,255,255
        db 255
t_round: ; how wide the pie is, from the middle
        db 56,56,56,56,56,56,56,55,55,55,55,55,55,54,54,54
        db 54,53,53,52,52,52,51,51,50,50,49,49,48,48,47,46
        db 46,45,44,43,42,42,41,40,39,38,36,35,34,33,31,30
        db 28,26,24,22,19,17,13,7
t_marks:
        db 0,124,124,124,124,124,0,0
        db 16,56,124,254,124,56,16,0
        db 198,238,124,56,124,238,198,0
        db 16,16,56,56,124,124,254,0
t_patch: db &FE,&FE,&FE,&FE,&FE,&FE,&FE,0
t_pats: ; eight columns of dots for every colour
        db 0,0,0,0,0,0,0,0
        db 255,255,255,255,255,255,255,255
        db 136,17,34,68,136,17,34,68
        db 17,0,68,0,17,0,68,0
        db 170,85,170,85,170,85,170,85
        db 255,0,0,0,255,0,0,0
        db 136,136,136,136,136,136,136,136
        db 255,136,136,136,255,136,136,136
        db 0,0,0,0,0,0,0,0
        db 170,0,0,0,170,0,0,0
        db 255,255,255,255,255,255,255,255
        db 255,255,255,255,255,255,255,255
        db 255,255,255,255,255,255,255,255
        db 255,255,255,255,255,255,255,255
        db 255,255,255,255,255,255,255,255
        db 255,255,255,255,255,255,255,255
t_eight: db 13,27,"A",8,255
t_twelve: db 27,"A",12,12,255
t_others: db "Others",0
t_magic: db "LEDG",1,0,0
t_title: db " WALLCHART ",0
t_free: db " free   ",0
t_nothing: db 0
t_hello: db 0,0,0,0,0,0,0,0
t_errors: db "ERROR",0,0,0,"DIV 0",0,0,0,"BIG",0,0,0,0,0,"VALUE",0,0,0,"LOOP",0,0,0,0,"LOST",0,0,0,0
m_hints: db "F1 help  F2 chart  F4 files",0
m_welcome: db "F4 and L: load a sheet of Ledger",0
m_failed: db "That did not work. Try again?",0
m_nosheet: db "That was not a sheet of Ledger",0
m_saved: db "Saved, with its chart.",0
m_loaded: db "Choose numbers: SHIFT and cursor keys",0
m_choose: db "Choose numbers: SHIFT and cursor keys",0
m_much: db "At most 22 rows and 4 columns",0
m_nonum: db "There are no numbers in there",0
m_minus: db "Not with less than nothing",0
m_empty: db "Nothing at all makes no pie",0
m_far:  db "Those numbers are too big or small",0
m_chart: db " B H L P  T turn  F4 print  ESC",0
m_name: db "Name: ",0
m_sure: db "Not saved yet! Go on? Y or N",0
m_print: db "Printing. ESC stops it",0
m_noprint: db "No printer, or it is not on",0
m_noname: db "It needs a name first: N",0
x_files: db 3,1,C_NOTE,"Name:",0
        db 6,3,C_KEY,"S",0, 6,6,C_TEXT,"Save the sheet with its chart",0
        db 7,3,C_KEY,"L",0, 7,6,C_TEXT,"Load a sheet of Ledger",0
        db 8,3,C_KEY,"N",0, 8,6,C_TEXT,"another Name",0
        db 10,3,C_KEY,"Q",0, 10,6,C_TEXT,"Quit, to BASIC",0
        db 13,3,C_NOTE,"To try: CHIPS, HOUSE, TEA",0
        db 16,3,C_NOTE,"F4 or ESC: back to the sheet",0
        db 255
x_help: db 1,1,C_NOTE,"The sheet",0
        db 2,1,C_KEY,"Cursor keys",0, 2,15,C_TEXT,"walk; with CTRL a page",0
        db 3,1,C_KEY," with SHIFT",0, 3,15,C_TEXT,"choose the numbers",0
        db 4,1,C_KEY,"F2, RETURN",0, 4,15,C_TEXT,"make a chart of them",0
        db 5,1,C_KEY,"F4",0, 5,15,C_TEXT,"save, load, stop",0
        db 7,1,C_TEXT,"The names come from the words above",0
        db 8,1,C_TEXT,"the numbers and on their left, and the",0
        db 9,1,C_TEXT,"title is the first word in the sheet.",0
        db 11,1,C_NOTE,"The chart",0
        db 12,1,C_KEY,"B",0, 12,15,C_TEXT,"bars beside each other",0
        db 13,1,C_KEY,"H",0, 13,15,C_TEXT,"bars in heaps",0
        db 14,1,C_KEY,"L",0, 14,15,C_TEXT,"lines",0
        db 15,1,C_KEY,"P",0, 15,15,C_TEXT,"a pie, of the first",0
        db 16,1,C_KEY,"T",0, 16,15,C_TEXT,"turn: rows for columns",0
        db 17,1,C_KEY,"Left, right",0, 17,15,C_TEXT,"see the numbers",0
        db 18,1,C_KEY,"F4",0, 18,15,C_TEXT,"print it",0
        db 19,1,C_KEY,"ESC",0, 19,15,C_TEXT,"back to the sheet",0
        db 21,1,C_TEXT,"Change the numbers with Ledger.",0
        db 255

        include "float.inc"
codeend:
