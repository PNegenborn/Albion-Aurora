; Copperplate, the word processor of Back Office (Albion Micro, 1985).
; The text is one long row of characters with a gap in it, and the gap is
; where the cursor stands: typing puts a letter in the gap, walking carries
; letters from one side to the other. The screen has 40 letters on a line and
; the paper has as many as you like, so the lines are worked out twice, by the
; same routine.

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

V       equ &6E00
STACK   equ &7500
HEAD    equ &7500               ; "COPP", 1, the page, the cursor
TEXT    equ HEAD+16
TEND    equ &F7FF               ; always 0: the end of the text
CLIP    equ &F800               ; what was copied, up to 2000
CMAX    equ 2000
ROWS    equ 22                  ; from line 1
W1      equ 39                  ; cells on a line of the screen, and one for a space

p_wide  equ HEAD+5              ; letters on a line
p_left  equ HEAD+6
p_lines equ HEAD+7
p_space equ HEAD+8
p_just  equ HEAD+9
p_num   equ HEAD+10
h_cur   equ HEAD+11             ; 2

; in the text: 13 end of a paragraph, 12 new page, 9 tab, and
K_BOLD  equ 1                   ; on and off, until the end of the paragraph
K_LINE  equ 2
K_WIDE  equ 3
K_MID   equ 5                   ; at the beginning of a paragraph
K_RIGHT equ 6

req     equ V                   ; BASIC reads these:
done    equ V+1                 ; and says here that it worked
tlen    equ V+2
gs      equ V+4                 ; the gap: from here
ge      equ V+6                 ; to here
top     equ V+8                 ; first character on the screen, counted from 0
delta   equ V+10
anc     equ V+12                ; the other end of what is chosen
name    equ V+16                ; 9
selon   equ V+26
clipn   equ V+27                ; 2
changed equ V+29
said    equ V+30
ink     equ V+31
cell    equ V+32                ; 2
cch     equ V+34                ; 2
oldsp   equ V+36
oldix   equ V+38
oldiy   equ V+40
askbuf  equ V+42
asklen  equ V+44
currow  equ V+45
goal    equ V+46
key     equ V+47
s1      equ V+48                ; what is chosen, in order
s2      equ V+50
ri      equ V+52
match   equ V+53
dnext   equ V+54
psp     equ V+56
; one line
pm      equ V+58                ; 0 screen, 1 paper
state   equ V+59                ; looks: bit 0 bold, 1 line, 2 wide
col     equ V+60
used    equ V+61                ; up to the last letter
nsp     equ V+62
gaps    equ V+63
tabs    equ V+64
brk     equ V+65                ; where it can be broken: 1 = yes
bhl     equ V+66
bde     equ V+68
bst     equ V+70
bused   equ V+71
bgaps   equ V+72
align   equ V+73
; the paper
php     equ V+74
pde     equ V+76
bstate  equ V+78
pline   equ V+79
page    equ V+80
gapl    equ V+81
fin     equ V+82
force   equ V+83
kind    equ V+84
extra   equ V+85
acc     equ V+86
raw     equ V+87
last    equ V+88
item    equ V+89
shiftx  equ V+90
all     equ V+91
count   equ V+92                ; 2
flen    equ V+94
wlen    equ V+95
found   equ V+96                ; 2
lst     equ V+98
want    equ V+100
quiet   equ V+102
FIND    equ V+104               ; 25
WITH    equ V+130               ; 25
tab     equ V+160               ; 23 x 2: where the lines on the screen begin
looks   equ V+206               ; 23
NUM     equ V+230               ; 12
LINE    equ V+256               ; 80
PL      equ V+336               ; 160: a line of paper: letter, looks

C_BAR   equ &6F
C_NOTE  equ &6F
C_SAY   equ &0F
C_TEXT  equ &F0
C_KEY   equ &F1
C_HEAD  equ &F2
C_CUR   equ &0F
C_CODE  equ &5F

        org &5000
        jp cold
        jp again

cold:   ld hl,V
        ld de,V+1
        ld bc,&27F
        ld (hl),0
        ldir
        call newtext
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
        jps z,.show
        dec a
        jps z,.saved
        ld a,c
        or a
        ld de,m_failed
        jps z,.check
        ld de,m_loaded
.check: push de
        call open
        pop de
        jps nc,.show
        call newtext
        ld de,m_notext
        jps .show
.saved: push bc
        call open
        pop bc
        ld a,c
        or a
        ld de,m_failed
        jps z,.show
        xor a
        ld (changed),a
        ld de,m_saved
.show:  push de
        xor a
        ld (selon),a
        ld (match),a
        call full
        pop de
        call say

; ---------------------------------------------------------------------------
main:   ld sp,STACK
        call header
        call findcur
        ld (currow),a
        call curcol
        ld c,a
        ld a,(currow)
        inc a
        ld b,a
        ld (cell),bc
        call getkey
        ld (key),a
        push af
        call unsay
        pop af
        ld hl,main
        push hl
        ld c,a
        cp &1E                  ; up and down keep to a column
        jps z,.keep
        cp &1F
        jps z,.keep
        ld a,255
        ld (goal),a
.keep:  ld hl,t_keys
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
; type A
typed:  push af
        call nosel
        pop af
insert: ld c,a
        ld hl,(ge)              ; room?
        ld de,(gs)
        or a
        sbc hl,de
        ld de,4
        sbc hl,de
        ld de,m_full
        jp c,say
        ld hl,(gs)
        ld (hl),c
        inc hl
        ld (gs),hl
        ld hl,1
edited: ld (delta),hl
        ld a,1
        ld (changed),a
        ld a,(currow)
        or a
        jp z,full
        ld a,1                  ; only the lines that change
        ld (match),a
        ld a,(currow)
        dec a
        push af
        call relay
        xor a
        ld (match),a
        pop af
.d:     push af
        call drawrow
        pop af
        inc a
        ld hl,ri
        cp (hl)
        jps c,.d
        call findcur
        cp ROWS
        ret c
        jp seek

t_keys: db 13
        dw k_ret
        db 9
        dw k_tab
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
        db 2
        dw k_bold
        db 21
        dw k_under
        db 1
        dw k_all
        db 3
        dw k_copy
        db 24
        dw k_cut
        db 22
        dw k_paste
        db 6
        dw k_find
        db 12
        dw k_next
        db 18
        dw k_change
        db 7
        dw k_goto
        db &81
        dw k_help
        db &82
        dw k_page
        db &83
        dw k_look
        db &84
        dw k_files
        db &85
        dw k_see
        db 0,0,0

k_ret:  ld a,13
        jps typed
k_tab:  ld a,9
        jps typed
k_bold: ld a,K_BOLD
        jps pair
k_under: ld a,K_LINE
; Something chosen: a look at both ends. Otherwise only here
pair:   ld c,a
        ld a,(selon)
        or a
        ld a,c
        jps z,typed
        push af
        call range
        ld de,(s2)
        call setcur
        pop af
        push af
        call putin
        pop bc
        ret c
        push bc
        ld de,(s1)
        call setcur
        pop af
        call putin
        ld hl,(gs)              ; (it stands behind the first one)
        xor a
        ld (selon),a
        jp full
; A in the text, without drawing. Carry: full
putin:  ld c,a
        ld hl,(ge)
        ld de,(gs)
        or a
        sbc hl,de
        ld de,4
        sbc hl,de
        jps c,.full
        ld hl,(gs)
        ld (hl),c
        inc hl
        ld (gs),hl
        ld a,1
        ld (changed),a
        or a
        ret
.full:  call full
        ld de,m_full
        call say
        scf
        ret

k_del:  ld a,(selon)
        or a
        jps nz,wipe
        ld hl,(gs)
        ld de,TEXT
        or a
        sbc hl,de
        ret z
        ld hl,(gs)
        dec hl
        ld (gs),hl
        ld hl,-1
        jp edited
; what is chosen goes, and stays in the clipboard if it fits
wipe:   call toclip
        ld de,m_back
        jps nc,.go
        ld de,m_gone
        call query
        cp 'Y'
        ret nz
        ld de,0
.go:    push de
        call cutout
        call full
        pop de
        ld a,d
        or e
        ret z
        jp say
cutout: call range
        ld de,(s2)
        call setcur
        ld hl,(s1)
        ld de,TEXT
        add hl,de
        ld (gs),hl
        xor a
        ld (selon),a
        inc a
        ld (changed),a
        ret

nosel:  ld a,(selon)
        or a
        ret z
        xor a
        ld (selon),a
        jp drawall

; ===========================================================================
;  Walking about. Places in the text are counted from 0, without the gap
; ===========================================================================
; HL = place, now
cur:    ld hl,(gs)
        push de
        ld de,TEXT
        or a
        sbc hl,de
        pop de
        ret
; HL = the length of the text
length: push de
        ld hl,TEND
        ld de,(ge)
        or a
        sbc hl,de
        ex de,hl
        call cur
        add hl,de
        pop de
        ret
; HL = the address of place DE
phys:   ld hl,TEXT
        add hl,de
        push de
        ld de,(gs)
        or a
        sbc hl,de
        jps c,.low
        ld de,(ge)
.low:   add hl,de
        pop de
        ret
; A = the character at HL; HL jumps over the gap
gch:    ld a,(gs)
        cp l
        jps nz,.ok
        ld a,(gs+1)
        cp h
        jps nz,.ok
        ld hl,(ge)
.ok:    ld a,(hl)
        ret
; the cursor to place DE
setcur: call cur
        or a
        sbc hl,de
        ret z
        jps c,.on
        ld b,h                  ; back: BC letters go behind the gap
        ld c,l
        ld hl,(gs)
        dec hl
        ld de,(ge)
        dec de
        lddr
        inc hl
        ld (gs),hl
        inc de
        ld (ge),de
        ret
.on:    ex de,hl                ; HL = place, DE = minus how far
        ld hl,0
        or a
        sbc hl,de
        ld b,h
        ld c,l
        ld hl,(ge)
        ld de,(gs)
        ldir
        ld (ge),hl
        ld (gs),de
        ret

; Before a move: SHIFT chooses, without SHIFT nothing is chosen
hold:   ld a,(SHIFTS)
        rrca
        jps nc,nosel
        ld a,(selon)
        or a
        ret nz
        call cur
        ld (anc),hl
        ld a,1
        ld (selon),a
        ret
ctrl:   ld a,(SHIFTS)
        and 2
        ret

k_left: call hold
        call ctrl
        jps nz,wback
        call cur
        ld a,h
        or l
        ret z
        dec hl
goto:   ex de,hl
goto2:  call setcur
        jp seek
wback:  ld hl,(gs)              ; back over the spaces, then over a word
.sp:    call .prev
        jps z,.at
        cp '!'
        jps c,.sp
.wd:    call .prev
        jps z,.at
        cp '!'
        jps nc,.wd
        inc hl
.at:    ld de,TEXT
        or a
        sbc hl,de
        jps goto
.prev:  ld de,TEXT              ; Z: the beginning
        or a
        sbc hl,de
        add hl,de
        ret z
        dec hl
        ld a,(hl)
        or a
        ret
k_right: call hold
        call ctrl
        jps nz,.word
        ld hl,(ge)
        ld a,(hl)
        or a
        ret z
        call cur
        inc hl
        jps goto
.word:  call cur
        ex de,hl
        ld hl,(ge)
.w:     ld a,(hl)
        or a
        jps z,goto2
        inc hl
        inc de
        cp '!'
        jps nc,.w
.s:     ld a,(hl)
        or a
        jps z,goto2
        cp '!'
        jps nc,goto2
        inc hl
        inc de
        jps .s

k_up:   call hold
        call setgoal
        ld b,1
        call ctrl
        jps z,.go
        ld b,ROWS-2
        ld a,b
        ld (quiet),a            ; draw once, at the end
.go:    push bc
        call findcur
        ld (currow),a
        or a
        jps nz,.in
        ld hl,(top)
        ld a,h
        or l
        pop bc
        jp z,chose
        push bc
        dec hl
        ex de,hl
        call setcur
        call seek
        call findcur
        inc a
.in:    dec a
        call torow
        pop bc
        djnz .go
        jp chose
k_down: call hold
        call setgoal
        ld b,1
        call ctrl
        jps z,.go
        ld b,ROWS-2
        ld a,b
        ld (quiet),a            ; draw once, at the end
.go:    push bc
        call findcur
        inc a
        push af
        call tabde              ; is there a next line?
        pop bc
        ld a,d
        and e
        inc a
        jps z,.end
        ld a,b
        cp ROWS
        jps c,.in
        call setcur
        call seek
        call findcur
.in:    call torow
        pop bc
        djnz .go
        jp chose
.end:   pop bc
        jp chose
; the whole choice may look different now
chose:  ld a,(quiet)
        ld b,a
        xor a
        ld (quiet),a
        ld a,(selon)
        or b
        ret z
        jp drawall
; NZ: something is chosen, and it must be drawn now
showsel: ld a,(quiet)
        or a
        jps nz,.q
        ld a,(selon)
        or a
        ret
.q:     xor a
        ret
setgoal: ld a,(goal)
        inc a
        ret nz
        call findcur
        ld (currow),a
        call curcol
        ld (goal),a
        ret
; The cursor to line A, in column (goal) or before
torow:  push af
        call tabde
        pop af
        push af
        inc a
        push de
        call tabde
        ld (dnext),de
        pop de
        pop af
        call phys
        xor a
        ld (col),a
        ld (pm),a
.l:     call gch
        or a
        jps z,.at
        cp 14
        jps nc,.c
        cp 12
        jps nc,.at
.c:     ld c,a
        call cellw
        ld a,(col)
        add a,b
        ld (col),a
        ld b,a
        ld a,(goal)
        cp b
        jps c,.at
        inc hl
        inc de
        push hl
        ld hl,(dnext)           ; not on to the next line
        or a
        sbc hl,de
        pop hl
        jps nz,.l
        dec de
.at:    jp setcur

k_goto: ld de,m_goto
        call query
        cp 'T'
        ld de,0
        jps z,.go
        cp 'E'
        ret nz
        call length
        ex de,hl
.go:    push de
        call nosel
        pop de
        jp goto2
k_all:  call length
        ex de,hl
        call setcur
        ld hl,0
        ld (anc),hl
        ld a,1
        ld (selon),a
        jp full

; ===========================================================================
;  Lines
; ===========================================================================
; DE = the beginning of line A (&FFFF: there is none)
tabde:  ld l,a
        ld h,0
        add hl,hl
        ld de,tab
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ret
; HL = the looks at the beginning of line A
lookhl: ld l,a
        ld h,0
        push de
        ld de,looks
        add hl,de
        pop de
        ret
; A = the line with the cursor, 22 if it is below the screen
findcur: call cur
        ex de,hl
        ld hl,tab+45
        ld b,23
.l:     ld a,(hl)
        cp &FF
        jps z,.no
        cp d
        jps c,.yes
        jps nz,.no
        dec hl
        ld a,(hl)
        inc hl
        cp e
        jps c,.yes
        jps z,.yes
.no:    dec hl
        dec hl
        djnz .l
        inc b
.yes:   ld a,b
        dec a
        ret
; A = the column of the cursor in line (currow)
curcol: ld a,(currow)
        call tabde
        call phys
        xor a
        ld (col),a
        ld (pm),a
        push hl
        call cur
        ld b,h
        ld c,l
        pop hl
.l:     ld a,e
        cp c
        jps nz,.on
        ld a,d
        cp b
        ld a,(col)
        ret z
.on:    push bc
        call gch
        ld c,a
        call cellw
        ld a,(col)
        add a,b
        ld (col),a
        pop bc
        inc hl
        inc de
        jps .l

; B = the cells that character C takes
cellw:  ld b,1
        ld a,(pm)
        or a
        ld a,c
        jps nz,.paper
        cp 9
        ret nz
        ld a,(col)              ; a tab: to a multiple of 8, but not too far
        cpl
        and 7
        inc a
        ld b,a
        ld a,(col)
        add a,b
        cp W1+1
        ret c
        ld a,(col)
        sub W1
        neg
        ld b,a
        ret nz
        inc b
        ret
.paper: cp 9
        jps z,.tab
        jps nc,.let
        ld b,0
        ret
.tab:   ld a,(col)
        cpl
        and 7
        inc a
        ld b,a
        ret
.let:   ld a,(state)
        and 4
        ret z
        inc b
        ret

; One line from address HL, place DE, with the looks in state. Out: HL and DE
; at the beginning of the next, A = 0 the end of the text, 1 broken off,
; 12 or 13. used and gaps are for the paper
lay:    xor a
        ld (col),a
        ld (used),a
        ld (nsp),a
        ld (gaps),a
        ld (tabs),a
        ld (brk),a
.l:     call gch
        cp 14
        jps nc,.let
        or a
        ret z
        cp 12
        jps nc,.par
.let:   ld c,a
        call cellw
        ld a,(pm)
        or a
        ld a,W1
        jps z,.w
        ld a,(p_wide)
.w:     push hl
        ld hl,col
        sub b
        cp (hl)
        jps c,.over
        ld a,(hl)
        add a,b
        ld (hl),a
        pop hl
        inc hl
        inc de
        ld a,c
        cp ' '
        jps z,.space
        jps c,.code
        call .seen
        ld a,c
        cp '-'
        jps nz,.l
.mark:  ld (bhl),hl
        ld (bde),de
        ld a,(state)
        ld (bst),a
        ld a,(used)
        ld (bused),a
        ld a,(gaps)
        ld (bgaps),a
        ld a,1
        ld (brk),a
        jps .l
.seen:  ld a,(col)
        ld (used),a
        ld a,(nsp)
        ld (gaps),a
        ret
.space: ld a,(used)             ; spaces in front do not stretch
        or a
        jps z,.mark
        push hl
        ld hl,nsp
        inc (hl)
        pop hl
        jps .mark
.code:  cp 9
        jps z,.tab
        cp 4
        jps nc,.al
        call toggle
        jps .l
.al:    ld (align),a
        jps .l
.tab:   ld (tabs),a
        call .seen
        jps .mark
.par:   inc hl
        inc de
        ld c,a
        xor a
        ld (state),a
        ld a,c
        ret
.over:  pop hl
        ld a,c
        cp ' '
        jps nz,.no
        inc hl                  ; a space can hang over the edge
        inc de
        jps .cut
.no:    cp 9
        jps z,.cut
        ld a,(brk)
        or a
        jps z,.cut
        ld hl,(bhl)
        ld de,(bde)
        ld a,(bst)
        ld (state),a
        ld a,(bused)
        ld (used),a
        ld a,(bgaps)
        ld (gaps),a
.cut:   ld a,1
        ret
; look A (1-3) goes on or off
toggle: cp 3
        jps nz,.t
        inc a
.t:     push hl
        ld hl,state
        xor (hl)
        ld (hl),a
        pop hl
        ret

; Work out where the lines below line A begin. With (match) it stops when
; nothing changes any more; (ri) = the first line that need not be drawn
relay:  ld (ri),a
        call lookhl
        ld a,(hl)
        ld (state),a
        xor a
        ld (pm),a
        ld a,(ri)
        call tabde
        call phys
.l:     ld a,(ri)
        cp ROWS
        ret z
        inc a
        ld (ri),a
        call lay
        or a
        jps z,.fill
        push hl
        ld a,(ri)
        push de
        call tabde              ; (HL = its high byte, DE = the old one)
        ld b,d
        ld c,e
        pop de
        ld a,(match)
        or a
        jps z,.store
        push hl
        ld hl,currow
        ld a,(ri)
        cp (hl)
        pop hl
        jps z,.store
        jps c,.store
        ld a,b
        and c
        inc a
        jps z,.store
        push hl
        ld hl,(delta)
        add hl,bc
        or a
        sbc hl,de
        pop hl
        jps nz,.store
        push hl
        ld a,(ri)
        call lookhl
        ld a,(state)
        cp (hl)
        pop hl
        jps z,.same
.store: ld (hl),d
        dec hl
        ld (hl),e
        ld a,(ri)
        call lookhl
        ld a,(state)
        ld (hl),a
        pop hl
        jps .l
.same:  dec hl                  ; the rest only moves along
        ld a,(ri)
        ld b,a
        ld a,ROWS+1
        sub b
        ld b,a
.s:     ld e,(hl)
        inc hl
        ld d,(hl)
        ld a,d
        and e
        inc a
        jps z,.s2
        push hl
        ld hl,(delta)
        add hl,de
        ex de,hl
        pop hl
.s2:    ld (hl),d
        dec hl
        ld (hl),e
        inc hl
        inc hl
        djnz .s
        pop hl
        ret
.fill:  ld a,(ri)
        call tabde
        dec hl
        ld a,(ri)
        ld b,a
        ld a,ROWS+1
        sub b
        add a,a
        ld b,a
.f:     ld (hl),&FF
        inc hl
        djnz .f
        ld a,ROWS
        ld (ri),a
        ret

; The line with place DE in it (not behind the cursor): DE = its beginning,
; A and state = the looks there
findline: ld (want),de
        ld hl,TEXT
        add hl,de
        push de
.b:     ld de,TEXT              ; back to the beginning of the paragraph
        or a
        sbc hl,de
        add hl,de
        jps z,.p
        dec hl
        ld a,(hl)
        cp 13
        jps z,.p1
        cp 12
        jps nz,.b
.p1:    inc hl
.p:     pop bc
        push hl
        ld de,TEXT
        or a
        sbc hl,de
        ex de,hl
        pop hl
        xor a
        ld (state),a
        ld (pm),a
.l:     ld (lst),de
        ld a,(state)
        ld (last),a
        call lay
        or a
        jps z,.this
        push hl
        ld hl,(want)
        or a
        sbc hl,de
        pop hl
        jps nc,.l
.this:  ld de,(lst)
        ld a,(last)
        ld (state),a
        ret

; The cursor is somewhere: show it
seek:   call findcur
        cp ROWS
        jps z,.below
        ld b,a
        push bc
        call cur
        ld de,(tab)
        or a
        sbc hl,de
        pop bc
        jps c,.above
        call showsel
        ret z
        jp drawall
.above: call showsel
        jps nz,full
        ld de,(tab)             ; just one line up?
        ld a,d
        or e
        jps z,full
        dec de
        call findline
        call cur
        or a
        sbc hl,de
        jps c,full
        ld (top),de
        push de
        ld hl,tab+43
        ld de,tab+45
        ld bc,44
        lddr
        ld hl,looks+21
        ld de,looks+22
        ld bc,22
        lddr
        pop de
        ld (tab),de
        ld a,(state)
        ld (looks),a
        ld a,(quiet)
        or a
        ret nz
        ld b,ROWS-1
.dn:    push bc
        call fetchrow
        pop bc
        push bc
        inc b
        call show
        pop bc
        djnz .dn
        xor a
        jp drawrow
.below: call showsel
        jps nz,full
        ld a,(looks+22)         ; is it in the line just below?
        ld (state),a
        xor a
        ld (pm),a
        ld de,(tab+44)
        call phys
        call lay
        ld c,a
        push bc
        push de
        call cur
        pop de
        or a
        sbc hl,de
        pop bc
        jps c,.one
        ld a,c
        or a
        jps nz,full
.one:   ld hl,tab+2
        ld de,tab
        ld bc,44
        ldir
        ld hl,looks+1
        ld de,looks
        ld bc,22
        ldir
        ld hl,(tab)
        ld (top),hl
        ld a,(quiet)
        or a
        jps nz,.dark
        ld b,2
.up:    push bc
        call fetchrow
        pop bc
        push bc
        dec b
        call show
        pop bc
        inc b
        ld a,b
        cp ROWS+1
        jps nz,.up
.dark:  ld a,ROWS-1
        call relay
        ld a,ROWS-1
        jp drawrow

; Everything again, with the cursor in sight
full:   call cur
        ex de,hl
        call findline
        ld (found),de
        ld hl,(top)
        or a
        sbc hl,de
        jps nc,.top             ; it is above the screen, or on the first line
        ld de,(top)
        call findline           ; (the line may begin elsewhere now)
        call .lines
        call findcur
        cp ROWS
        jps c,drawall
        ld hl,(found)           ; it is below: begin 300 letters above it
        ld de,300
        or a
        sbc hl,de
        jps c,.climb
        ex de,hl
        call findline
        call .lines
        call findcur
        cp ROWS
        jps c,drawall
.climb: ld de,(found)           ; short lines: nine of them
        ld b,9
.up:    ld a,d
        or e
        jps z,.top2
        push bc
        dec de
        call findline
        pop bc
        djnz .up
.top2:  call findline
.top:   call .lines
        jps drawall
.lines: ld (top),de
        ld (tab),de
        ld a,(state)
        ld (looks),a
        xor a
        ld (match),a
        jp relay

drawall: ld a,(quiet)
        or a
        ret nz
.l:     push af
        call drawrow
        pop af
        inc a
        cp ROWS
        jps nz,.l
        ret

; s1 and s2 = what is chosen
range:  call cur
        ld de,(anc)
        or a
        sbc hl,de
        add hl,de
        jps nc,.ok
        ex de,hl
.ok:    ld (s1),de
        ld (s2),hl
        ret

; Line A of the text to the screen
drawrow: push af
        ld a,(quiet)
        or a
        jps z,.now
        pop af
        ret
.now:
        call range
        pop af
        ld c,a
        push bc
        inc a
        call tabde
        ld (dnext),de
        pop bc
        ld a,c
        push bc
        call lookhl
        ld a,(hl)
        ld (state),a
        pop bc
        push bc
        ld a,c
        call tabde
        pop bc
        push de
        ld b,c
        inc b
        ld c,0
        call vat
        pop de
        xor a
        ld (col),a
        ld (pm),a
        ld a,d
        and e
        inc a
        jps z,.pad
        call phys
.l:     ld a,(dnext)
        cp e
        jps nz,.on
        ld a,(dnext+1)
        cp d
        jps z,.pad
.on:    call gch
        or a
        jps z,.pad
        cp 13
        jps z,.ret
        cp 12
        jps z,.page
        ld c,a
        call cellw
        call attr
        push de
        ld e,a
        ld a,c
        cp ' '
        jps nc,.put
        cp 9
        jps z,.tab
        push hl                 ; a look: a letter in a box
        push bc
        ld hl,t_marks-1
        ld b,0
        add hl,bc
        ld d,(hl)
        pop bc
        pop hl
        cp 4
        call c,toggle
        ld a,d
        ld e,C_CODE
        jps .put
.tab:   ld a,' '
.put:   out (VDATA),a
        push af
        ld a,(col)
        inc a
        ld (col),a
        ld a,e
        out (VDATA),a
        pop af
        djnz .put
        pop de
        inc hl
        inc de
        jps .l
.ret:   ld a,(selon)            ; the end of a chosen paragraph shows
        or a
        jps z,.pad
        call attr
        ld e,a
        ld a,' '
        out (VDATA),a
        ld a,(col)
        inc a
        ld (col),a
        ld a,e
        out (VDATA),a
.pad:   ld a,(col)
        ld b,a
        ld a,40
        sub b
        ret z
        ret c
        ld b,a
.p:     ld a,' '
        out (VDATA),a
        nop
        ld a,C_TEXT
        out (VDATA),a
        djnz .p
        ret
.page:  ld a,(col)
        ld b,a
        ld a,40
        sub b
        ld b,a
        ld a,C_HEAD
        ld (ink),a
        ld de,t_newpage
.pg:    ld a,(de)
        or a
        jps z,.dash
        inc de
        jps .pp
.dash:  ld a,'-'
.pp:    call putc
        djnz .pg
        ret
; A = the colours of the letter at place DE. Keeps the rest
attr:   push hl
        push bc
        ld a,(state)
        ld c,a
        ld b,0
        ld hl,t_inks
        add hl,bc
        ld c,(hl)
        ld a,(selon)
        or a
        jps z,.no
        ld hl,(s1)
        ld a,e
        sub l
        ld a,d
        sbc a,h
        jps c,.no
        ld hl,(s2)
        ld a,e
        sub l
        ld a,d
        sbc a,h
        jps nc,.no
        ld a,&40
        jps .ok
.no:    ld a,&F0
.ok:    or c
        pop bc
        pop hl
        ret
t_inks: db 0,1,2,8,3,3,3,3
t_marks: db "BUW?CR??"

show:   ld c,0
        call vat
        ld hl,LINE
        ld bc,80*256+VDATA
        otir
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
; LINE full of spaces in colour A
blank:  ld hl,LINE
        ld b,40
.b:     ld (hl),' '
        inc hl
        ld (hl),a
        inc hl
        djnz .b
        ret

; ===========================================================================
;  Blocks, looks, finding
; ===========================================================================
; What is chosen to the clipboard. Carry: it does not fit
toclip: call range
        ld hl,(s2)
        ld de,(s1)
        or a
        sbc hl,de
        ld b,h
        ld c,l
        ld hl,CMAX
        or a
        sbc hl,bc
        ret c
        ld (clipn),bc
        ld a,b
        or c
        ret z
        call phys
        ld de,CLIP
.l:     call gch
        ld (de),a
        inc hl
        inc de
        dec bc
        ld a,b
        or c
        jps nz,.l
        ret
k_copy: ld a,(selon)
        or a
        ld de,m_choose
        jp z,say
        call toclip
        ld de,m_much
        jp c,say
        ld de,m_copied
        jp say
k_cut:  ld a,(selon)
        or a
        ld de,m_choose
        jp z,say
        jp wipe
k_paste: ld bc,(clipn)
        ld a,b
        or c
        ld de,m_nothing
        jp z,say
        call nosel
        ld hl,(ge)
        ld de,(gs)
        or a
        sbc hl,de
        ld bc,(clipn)
        sbc hl,bc
        ld de,m_full
        jp c,say
        ld de,8
        or a
        sbc hl,de
        ld de,m_full
        jp c,say
        ld hl,CLIP
        ld de,(gs)
        ldir
        ld (gs),de
        ld a,1
        ld (changed),a
        jp full

k_look: ld de,m_look
        call query
        ld hl,t_look
.f:     ld b,(hl)
        inc hl
        inc b
        dec b
        ret z
        ld c,(hl)
        inc hl
        cp b
        jps nz,.f
        ld a,c
        cp 4
        jp c,pair
        cp 12
        jp z,.page
        push af                 ; centre, right: at the beginning of the
        call cur                ; paragraph, in place of the old one
        push hl
        ld hl,(gs)
.b:     ld de,TEXT
        or a
        sbc hl,de
        add hl,de
        jps z,.at
        dec hl
        ld a,(hl)
        cp 13
        jps z,.at1
        cp 12
        jps nz,.b
.at1:   inc hl
.at:    ld de,TEXT
        or a
        sbc hl,de
        ex de,hl
        call setcur
        pop bc                  ; BC = where the cursor was
        ld hl,(ge)
        ld a,(hl)
        cp K_MID
        jps z,.old
        cp K_RIGHT
        jps nz,.new
.old:   inc hl
        ld (ge),hl
        ld e,a
        ld a,1
        ld (changed),a
        call cur                ; was it in front of the mark? Then stay
        or a
        sbc hl,bc
        jps nc,.o2
        dec bc
.o2:    pop af
        cp 7                    ; the usual way: no mark
        jps z,.back
        push af
.new:   pop af
        cp 7
        jps z,.back
        push bc
        call putin
        pop bc
        ret c
        inc bc
.back:  ld d,b
        ld e,c
        call setcur
        xor a
        ld (selon),a
        jp full
.page:  ld a,12
        jp typed
t_look: db 'B',K_BOLD,'U',K_LINE,'W',K_WIDE,'C',K_MID,'R',K_RIGHT,'L',7,'P',12,0

; Look for FIND from the cursor on. Carry: not there. Otherwise chosen
search: ld hl,FIND
        call strlen
        ld (flen),a
        or a
        scf
        ret z
        call cur
        ex de,hl
        ld hl,(ge)
.l:     ld a,(hl)
        or a
        scf
        ret z
        push hl
        ld bc,FIND
.c:     ld a,(bc)
        or a
        jps z,.hit
        push de
        call lower
        ld e,a
        ld a,(hl)
        call lower
        cp e
        pop de
        inc hl
        inc bc
        jps z,.c
        pop hl
        inc hl
        inc de
        jps .l
.hit:   pop hl
        ld (anc),de
        ld a,(flen)
        ld l,a
        ld h,0
        add hl,de
        ex de,hl
        call setcur
        ld a,1
        ld (selon),a
        or a
        ret
lower:  cp 'A'
        ret c
        cp 'Z'+1
        ret nc
        or 32
        ret
strlen: ld b,0                  ; A = the length of the text HL
.l:     ld a,(hl)
        inc hl
        inc b
        or a
        jps nz,.l
        ld a,b
        dec a
        ret
k_find: call askfind
        ret c
k_next: ld a,(FIND)
        or a
        jps z,k_find
        call search
        ld de,m_notthere
        jp c,say
        jp full
askfind: ld hl,FIND
        ld c,24
        ld de,m_find
        call ask
        ret c
        ld a,(FIND)
        or a
        ret nz
        scf
        ret
k_change: call askfind
        ret c
        ld hl,WITH
        ld c,24
        ld de,m_with
        call ask
        ret c
        call nosel
        ld hl,0
        ld (count),hl
        xor a
        ld (all),a
.next:  call search
        jps c,.end
        ld a,(all)
        or a
        jps nz,.do
        call full
        call header
        ld a,255
        ld (cell+1),a
        ld de,m_change
        call query
        cp 27
        jps z,.end
        cp 'N'
        jps z,.next
        cp 'A'
        jps nz,.y
        ld (all),a
        jps .do
.y:     cp 'Y'
        jps nz,.next2
.do:    call cutout
        ld hl,WITH
.p:     ld a,(hl)
        or a
        jps z,.in
        inc hl
        push hl
        call putin
        pop hl
        ret c
        jps .p
.in:    ld hl,(count)
        inc hl
        ld (count),hl
        jps .next
.next2: ld de,(anc)             ; another key: ask again
        call setcur
        jps .next
.end:   xor a
        ld (selon),a
        call full
        ld de,m_changed
        call say
        ld a,C_SAY
        ld (ink),a
        ld hl,(count)
        xor a
        jp number5

; A = the answer to question DE, as a capital
query:  call say
        call getkey
        call upper
        ld (key),a
        push af
        call unsay
        pop af
        ret
upper:  cp 'a'
        ret c
        cp 'z'+1
        ret nc
        and &DF
        ret

; ===========================================================================
;  Paper
; ===========================================================================
pstart: ld hl,TEXT
        ld (php),hl
        ld hl,0
        ld (pde),hl
        xor a
        ld (state),a
        ld (align),a
        ld (pline),a
        ld (gapl),a
        ld (fin),a
        ld (force),a
        inc a
        ld (page),a
        ret
; The next line of paper in PL. A = 0 all done, 1 a line, 2 the end of a page
; (then last = the lines it had)
pnext:  call pblank
        ld a,(pline)
        ld (last),a
        ld b,a
        ld a,(force)
        or a
        jps nz,.eop
        ld a,(p_lines)
        cp b
        jps z,.full
        ld a,(gapl)
        or a
        jps nz,.gap
        ld a,(fin)
        or a
        jps z,.go
        ld a,b
        or a
        ret z
        jps .eop
.full:  ld a,(fin)
        or a
        jps nz,.eop
.eop:   xor a
        ld (pline),a
        ld (force),a
        ld (gapl),a
        ld a,2
        ret
.gap:   xor a
        ld (gapl),a
        jps .one
.go:    ld a,1
        ld (pm),a
        ld a,(state)
        ld (bstate),a
        ld hl,(php)
        ld de,(pde)
        push hl
        call lay
        ld (kind),a
        ld (php),hl
        ld (pde),de
        pop hl
        ld a,(kind)
        or a
        jps nz,.k
        inc a
        ld (fin),a
        ld a,(used)
        or a
        jps z,pnext
.k:     cp 12
        jps nz,.b
        ld (force),a
        ld a,(used)
        or a
        jps z,pnext
.b:     ld a,(state)
        push af
        call pbuild
        pop af
        ld (state),a
        ld a,(kind)
        dec a
        jps z,.sp
        xor a
        ld (align),a
.sp:    ld a,(p_space)
        dec a
        ld (gapl),a
.one:   ld hl,pline
        inc (hl)
        ld a,1
        ret

pblank: ld hl,PL
        ld b,80
.b:     ld (hl),' '
        inc hl
        ld (hl),0
        inc hl
        djnz .b
        ret
; The letters from HL on to PL, in the right places
pbuild: ld a,(bstate)
        ld (state),a
        xor a
        ld (col),a
        ld (raw),a
        ld (extra),a
        ld (acc),a
        ld (brk),a
        push hl
        ld a,(used)
        ld b,a
        ld a,(p_wide)
        sub b                   ; what is left over
        ld b,a
        ld a,(align)
        cp K_RIGHT
        ld a,b
        jps z,.off
        ld a,(align)
        cp K_MID
        ld a,b
        jps z,.half
        ld a,(p_just)
        or a
        jps z,.none
        ld a,(kind)             ; straight, but not the last line
        dec a
        jps nz,.none
        ld a,(tabs)
        or a
        jps nz,.none
        ld a,(gaps)
        or a
        jps z,.none
        ld a,b
        ld (extra),a
.none:  xor a
.half:  srl a
.off:   ld b,a
        ld a,(p_left)
        add a,b
        ld l,a
        ld h,0
        add hl,hl
        ld de,PL
        add hl,de
        ex de,hl
        pop hl
.l:     ld a,(raw)
        ld b,a
        ld a,(used)
        cp b
        ret z
        ret c
        call gch
        inc hl
        ld c,a
        ld (col),a              ; (tabs count from the letters themselves)
        ld a,b
        ld (col),a
        ld a,c
        cp 9
        jps z,.tab
        jps nc,.let
        cp 4
        call c,toggle
        jps .l
.tab:   call cellw
        call .count
        jps .fill
.let:   call cellw
        call .count
        ld a,c
        ld (de),a
        inc de
        ld a,(state)
        ld (de),a
        inc de
        dec b
        jps z,.sp
        xor a                   ; the second half of a wide letter
        ld (de),a
        inc de
        inc de
.sp:    ld a,c
        cp ' '
        jps z,.sp2
        ld (brk),a              ; (from now on spaces count)
        jps .l
.sp2:   ld a,(brk)
        or a
        jps z,.l
        ld a,(extra)
        or a
        jps z,.l
        push hl                 ; a share of what was left over
        ld hl,acc
        ld a,(extra)
        add a,(hl)
        ld (hl),a
        ld b,0
.s:     ld a,(gaps)
        ld c,a
        ld a,(hl)
        cp c
        jps c,.s2
        sub c
        ld (hl),a
        inc b
        jps .s
.s2:    pop hl
        ld a,b
        or a
        jps z,.l
.fill:  ld a,' '
        ld (de),a
        inc de
        ld a,(state)
        and 3                   ; (these are never wide)
        ld (de),a
        inc de
        djnz .fill
        jps .l
.count: ld a,(raw)
        add a,b
        ld (raw),a
        ret

; ---- on the printer ----
k_print: in a,(PDATA)
        rrca
        ld de,m_noprint
        jp c,say
        ld de,m_print
        call say
        ld (psp),sp
        ld a,13
        call pout
        call pstart
.l:     call pnext
        or a
        jps z,pstop
        dec a
        jps nz,.page
        ld hl,PL                ; how much of it is not empty?
        ld de,PL+158
        ld b,80
.t:     ld a,(de)
        cp ' '
        jps nz,.some
        inc de
        ld a,(de)
        dec de
        and 2                   ; (a line under spaces counts)
        jps nz,.some
        dec de
        dec de
        djnz .t
        jps .nl
.some:  ld c,0                  ; C = the looks of the printer
.c:     ld a,(hl)
        inc hl
        ld d,(hl)
        inc hl
        or a
        jps z,.c2
        push af
        call plook
        pop af
        call pout
.c2:    djnz .c
        ld d,0
        call plook
.nl:    call pnl
        jps .l
.page:  ld a,(p_num)
        or a
        jps z,.ff
        ld a,(last)             ; down to the foot of the page
        ld b,a
        ld a,(p_lines)
        inc a
        sub b
        ld b,a
.f:     call pnl
        djnz .f
        ld a,(p_wide)
        sub 6
        srl a
        ld b,a
        ld a,(p_left)
        add a,b
        ld b,a
.s:     ld a,' '
        call pout
        djnz .s
        ld a,(page)
        call numtext
        ld hl,NUM
.n:     ld a,(hl)
        inc hl
        or a
        jps z,.ff
        call pout
        jps .n
.ff:    ld a,12
        call pout
        ld hl,page
        inc (hl)
        jps .l
pstop:  jp unsay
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
        jps pstop
; the looks of the printer from C to D
plook:  ld a,c
        xor d
        ret z
        ld e,a
        bit 0,e
        jps z,.u
        ld a,27
        call pout
        ld a,'E'
        bit 0,d
        jps nz,.b
        inc a
.b:     call pout
.u:     bit 1,e
        jps z,.w
        ld a,27
        call pout
        ld a,'-'
        call pout
        ld a,'0'
        bit 1,d
        jps z,.u2
        inc a
.u2:    call pout
.w:     bit 2,e
        jps z,.x
        ld a,14
        bit 2,d
        jps nz,.w2
        ld a,20
.w2:    call pout
.x:     ld c,d
        ret
; "- A -" in NUM
numtext: ld hl,NUM
        ld (hl),'-'
        inc hl
        ld (hl),' '
        inc hl
        ld c,'0'-1
.t:     inc c
        sub 10
        jps nc,.t
        add a,10+'0'
        ld b,a
        ld a,c
        cp '0'
        jps z,.u
        ld (hl),a
        inc hl
.u:     ld (hl),b
        inc hl
        ld (hl),' '
        inc hl
        ld (hl),'-'
        inc hl
        ld (hl),0
        ret

; ---- the paper on the screen: 22 lines at a time, half of the width ----
k_see:  call pstart
        xor a
        ld (shiftx),a
.more:  ld hl,(php)             ; keep where these 22 lines begin
        push hl
        ld hl,(pde)
        push hl
        ld hl,(state)
        ld h,0
        push hl
        ld hl,(align)
        ld h,0
        push hl
        ld hl,(pline)
        push hl                 ; and page
        ld hl,(gapl)
        push hl                 ; and fin
        ld hl,(force)
        ld h,0
        push hl
        ld b,1
        xor a
        ld (item),a
.r:     push bc
        ld a,(item)
        cp 3
        jps z,.no
        call pnext
        ld (item),a
        or a
        jps nz,.r1
        ld a,3
        ld (item),a
        ld de,t_end
        jps .bar
.r1:    dec a
        jps z,.txt
        ld a,(page)
        inc a
        ld (page),a
        dec a
        call numtext
        ld de,t_page
.bar:   ld a,C_TEXT
        pop bc
        push bc
        ld c,0
        ld a,C_HEAD
        ld (ink),a
        call printat
        ld a,(item)
        cp 3
        ld b,40-15
        jps z,.b2
        ld de,NUM+1
        call print
        ld b,40-9
        ld a,(NUM+4)            ; (one digit or two)
        cp '-'
        jps nz,.b2
        inc b
.b2:    ld a,'-'
.b3:    call putc
        djnz .b3
        jps .nx
.no:    call pblank
.txt:   ld a,(shiftx)
        add a,a
        ld e,a
        ld d,0
        ld hl,PL
        add hl,de
        ex de,hl
        ld hl,LINE
        ld b,40
.c:     ld a,(de)
        inc de
        or a
        jps nz,.c1
        ld a,' '
.c1:    ld (hl),a
        inc hl
        ld a,(de)
        inc de
        push hl
        ld c,a
        push bc
        ld b,0
        ld hl,t_inks
        add hl,bc
        ld a,(hl)
        pop bc
        pop hl
        or &F0
        ld (hl),a
        inc hl
        djnz .c
        pop bc
        push bc
        call show
.nx:    pop bc
        inc b
        ld a,b
        cp ROWS+1
        jp nz,.r
        ld de,m_see
        call say
        ld a,255
        ld (cell+1),a
.key:   call getkey
        ld c,a
        cp &1C
        jps z,.side
        cp &1D
        jps z,.side
        cp 27
        jps z,.stop
        cp &85
        jps z,.stop
        cp ' '
        jps z,.on
        cp &1F
        jps nz,.key
.on:    ld a,(item)
        cp 3
        jps z,.key
        call .drop
        jp .more
.side:  ld a,(shiftx)           ; the same 22 lines, the other half
        xor 40
        ld (shiftx),a
        pop hl
        ld a,l
        ld (force),a
        pop hl
        ld (gapl),hl
        pop hl
        ld (pline),hl
        pop hl
        ld a,l
        ld (align),a
        pop hl
        ld a,l
        ld (state),a
        pop hl
        ld (pde),hl
        pop hl
        ld (php),hl
        jp .more
.stop:  call .drop
        call unsay
        jp full
.drop:  pop hl
        ld de,14
        ex de,hl
        add hl,sp
        ld sp,hl
        ex de,hl
        jp (hl)

; ===========================================================================
;  The page, the files, help
; ===========================================================================
k_page: xor a
        ld (item),a
        ld hl,x_page
        call showpage
        ld de,m_page
        call say
.show:  ld b,0
.r:     push bc
        ld a,b
        call .field
        push hl
        ld a,b
        add a,a
        add a,5
        ld b,a
        ld c,29
        call vat
        ld a,(item)
        pop hl
        pop bc
        push bc
        cp b
        ld a,C_TEXT
        jps nz,.k
        ld a,C_CUR
.k:     ld (ink),a
        ld a,b
        cp 4
        ld a,(hl)
        jps nc,.yes
        ld l,a
        ld h,0
        ld a,4
        call number5
        ld a,' '
        call putc
        jps .nx
.yes:   or a
        ld de,t_no
        jps z,.y2
        ld de,t_yes
.y2:    call print
.nx:    pop bc
        inc b
        ld a,b
        cp 6
        jps nz,.r
        ld a,255
        ld (cell+1),a
        call getkey
        ld hl,item
        cp &1E
        jps z,.up
        cp &1F
        jps z,.dn
        ld b,1
        cp &1D
        jps z,.ch
        ld b,-1
        cp &1C
        jps z,.ch
        call unsay
        jp full
.up:    ld a,(hl)
        or a
        jps z,.show
        dec (hl)
        jps .show
.dn:    ld a,(hl)
        cp 5
        jps z,.show
        inc (hl)
        jps .show
.ch:    ld a,(item)
        call .field
        ld a,(hl)
        add a,b
        cp e
        jps c,.show
        cp d
        jps nc,.show
        ld b,(hl)
        ld (hl),a
        ld a,(p_wide)           ; it must stay on the paper
        ld c,a
        ld a,(p_left)
        add a,c
        cp 81
        jps c,.okay
        ld (hl),b
        jps .show
.okay:  ld a,1
        ld (changed),a
        jps .show
; field A: HL = where it is, E = the least, D = one more than the most
.field: push bc
        ld c,a
        ld b,0
        ld hl,p_wide
        add hl,bc
        push hl
        ld hl,t_limits
        add hl,bc
        add hl,bc
        ld e,(hl)
        inc hl
        ld d,(hl)
        pop hl
        pop bc
        ret
t_limits: db 20,81, 0,41, 20,61, 1,3, 0,2, 0,2

k_help: ld hl,x_help
        call showpage
        ld a,255
        ld (cell+1),a
        call getkey
        call unsay
        jp full

k_files:
.show:  ld hl,x_files
        call showpage
        ld a,C_TEXT
        ld (ink),a
        ld bc,&0307
        ld de,name
        call printat
        ld bc,&0503
        call vat
        call words
        xor a
        call number5
        ld de,t_words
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
        jp z,k_print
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
        call newtext
        xor a
        ld (changed),a
        ld (name),a
        ld (selon),a
.out:   pop hl
        jp full
leave:  ld (req),a              ; BASIC does it
        call cur
        ld (h_cur),hl
        call length             ; the gap goes to the end
        ex de,hl
        call setcur
        ld hl,(gs)
        ld (hl),0
        ld de,HEAD-1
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
; HL = how many words there are
words:  ld de,0
        call phys
        ld bc,0
.sp:    call gch
        inc hl
        or a
        jps z,.end
        cp '!'
        jps c,.sp
        inc bc
.wd:    call gch
        inc hl
        or a
        jps z,.end
        cp 9
        jps c,.wd
        cp '!'
        jps nc,.wd
        jps .sp
.end:   ld h,b
        ld l,c
        ret

newtext: ld hl,t_magic
        ld de,HEAD
        ld bc,16
        ldir
        ld hl,TEXT
        ld (gs),hl
        ld hl,TEND
        ld (hl),0
        ld (ge),hl
        ld hl,0
        ld (top),hl
        ret
; A text from HEAD to the first 0: put the gap at the cursor. Carry: it is
; not one of ours
open:   ld hl,HEAD
        ld de,t_magic
        ld b,5
.m:     ld a,(de)
        cp (hl)
        inc hl
        inc de
        jps nz,.bad
        djnz .m
        ld hl,TEXT
        ld bc,TEND-TEXT-8
        xor a
        cpir
        jps nz,.bad
        dec hl
        ld (gs),hl
        ld hl,TEND
        ld (hl),0
        ld (ge),hl
        xor a
        ld (changed),a
        ld h,a
        ld l,a
        ld (top),hl
        call cur
        ld de,(h_cur)
        or a
        sbc hl,de
        call nc,setcur
        or a
        ret
.bad:   scf
        ret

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
        ld hl,(ge)
        ld de,(gs)
        or a
        sbc hl,de
        ld a,11
        call number5
        ld de,t_free
        jp print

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

screen: ld hl,t_pal
        ld b,16
.p:     ld c,(hl)
        inc hl
        call vreg
        inc b
        bit 5,b
        jps z,.p
        ld bc,&0106             ; a border like the bars
        call vreg
        jp hints
t_pal:  db &00,&20,&03,&08,&2F,&15,&24,&00, &22,&00,&00,&00,&00,&00,&00,&3E

; ===========================================================================
;  Texts
; ===========================================================================
t_magic: db "COPP",1,64,8,56,1,0,0,0,0,0,0,0
t_title: db " COPPERPLATE  ",0
t_free: db " free ",0
t_words: db " words",0
t_newpage: db "---- new page ",0
t_page: db "page",0
t_end:  db "the end of it  ",0
t_yes:  db " yes ",0
t_no:   db "  no ",0
t_hello: db "LETTER",0,0,0
m_hints: db "F1 help F2 page F3 look F4 files F5 see",0
m_welcome: db "Just type. RETURN ends a paragraph",0
m_failed: db "That did not work. Try again?",0
m_notext: db "That was not a text. Here is a new one",0
m_saved: db "The text is saved.",0
m_loaded: db "Here it is.",0
m_full: db "The memory is full",0
m_goto: db "To the Top or the End?",0
m_choose: db "First choose: SHIFT and the cursor keys",0
m_copied: db "Copied. CTRL+V puts it down",0
m_back: db "Gone. CTRL+V brings it back",0
m_gone: db "Too much to bring back! Go on? Y or N",0
m_much: db "That is too much for one go",0
m_nothing: db "Nothing copied yet: CTRL+C",0
m_look: db "Bold Under Wide Centre Right Left Page",0
m_find: db "Find: ",0
m_with: db "Change into: ",0
m_change: db "Change it? Yes, No, or All",0
m_changed: db "Changed: ",0
m_notthere: db "Not from here to the end",0
m_page: db "Cursor keys. RETURN: back to the text",0
m_see:  db "SPACE: on.  < > the other half.  ESC",0
m_print: db "Printing. ESC stops it",0
m_noprint: db "Is there a printer, and is it on?",0
m_name: db "Name: ",0
m_sure: db "Not saved yet! Go on? Y or N",0
m_noname: db "It needs a name first: N",0
x_page: db 2,3,C_HEAD,"The page",0
        db 5,3,C_TEXT,"Letters on a line",0
        db 7,3,C_TEXT,"Margin on the left",0
        db 9,3,C_TEXT,"Lines on a page",0
        db 11,3,C_TEXT,"From line to line",0
        db 13,3,C_TEXT,"Straight on the right",0
        db 15,3,C_TEXT,"Page numbers",0
        db 18,3,C_HEAD,"The paper has room for 80 letters.",0
        db 19,3,C_HEAD,"F5 shows what it will be like.",0
        db 255
x_files: db 3,1,C_HEAD,"Name:",0
        db 8,3,C_KEY,"S",0, 8,6,C_TEXT,"Save the text",0
        db 9,3,C_KEY,"L",0, 9,6,C_TEXT,"Load a text",0
        db 10,3,C_KEY,"N",0, 10,6,C_TEXT,"another Name",0
        db 11,3,C_KEY,"P",0, 11,6,C_TEXT,"Print it",0
        db 13,3,C_KEY,"X",0, 13,6,C_TEXT,"throw it away and begin a new one",0
        db 14,3,C_KEY,"Q",0, 14,6,C_TEXT,"Quit, to BASIC",0
        db 16,3,C_HEAD,"To try: GUIDE, REPLY, MENU",0
        db 19,3,C_HEAD,"F4 or ESC: back to the text",0
        db 255
x_help: db 1,1,C_KEY,"RETURN",0, 1,15,C_TEXT,"a new paragraph",0
        db 2,1,C_KEY,"Cursor keys",0, 2,15,C_TEXT,"walk about",0
        db 3,1,C_KEY," with CTRL",0, 3,15,C_TEXT,"a word, a screen",0
        db 4,1,C_KEY," with SHIFT",0, 4,15,C_TEXT,"choose",0
        db 5,1,C_KEY,"CTRL+G",0, 5,15,C_TEXT,"go to the top or the end",0
        db 7,1,C_KEY,"CTRL+C",0, 7,15,C_TEXT,"copy what is chosen",0
        db 8,1,C_KEY,"CTRL+X, DEL",0, 8,15,C_TEXT,"take it away",0
        db 9,1,C_KEY,"CTRL+V",0, 9,15,C_TEXT,"put it down",0
        db 10,1,C_KEY,"CTRL+A",0, 10,15,C_TEXT,"choose everything",0
        db 12,1,C_KEY,"CTRL+F",0, 12,15,C_TEXT,"find a word",0
        db 13,1,C_KEY,"CTRL+L",0, 13,15,C_TEXT,"and once more",0
        db 14,1,C_KEY,"CTRL+R",0, 14,15,C_TEXT,"change it",0
        db 16,1,C_KEY,"CTRL+B",0, 16,15,C_TEXT,"bold, on and off",0
        db 17,1,C_KEY,"CTRL+U",0, 17,15,C_TEXT,"a line under it",0
        db 18,1,C_KEY,"F3",0, 18,15,C_TEXT,"all looks, and a new page",0
        db 19,1,C_KEY,"F2",0, 19,15,C_TEXT,"how the page is made up",0
        db 20,1,C_KEY,"F5",0, 20,15,C_TEXT,"see it as on paper",0
        db 21,1,C_KEY,"F4",0, 21,15,C_TEXT,"save, load, print, stop",0
        db 255
codeend:
