; BASICODE for the Albion Aurora: listens to a program from the radio, and
; makes Aurora BASIC of it. By Kevin Ostler, Albion Micro, 1984.
;
; CALL &F000. The lines from 1000 on are thrown away, the text comes in from
; the cassette, and every line is translated and handed to the ROM as if
; somebody had typed it. The lines below 1000 (loader.bas) are the standard
; subroutines of BASICODE; they stay, and so a translated program can be
; saved and loaded as any other.
;
; Only words in capitals mean something to Aurora BASIC. So all names become
; small letters, and IN$ or HO can never be taken for something else.
include "rom.inc"

TAPE    equ &40
VDATA   equ &10
VCTRL   equ &11
VREG    equ &12
VVAL    equ &13
PROGEND equ &4043
HIMEMV  equ &4049
OUT     equ &4100               ; the ROM's own line buffer
OUTEND  equ &41E4
TOP     equ &F000
ROOM    equ 400                 ; bytes to keep free behind the program
LONG1   equ 24                  ; a half wave from here on is a long one
LONG2   equ 48                  ; and two together
STRIPE  equ 8                   ; the border: palette registers 8 and 9

        org TOP
        jr main
        nop
        db 66                   ; line 990 looks for this
main:   ld sp,&4400
        ld hl,TOP
        ld (HIMEMV),hl
        ld hl,0                 ; an error is not in a line any more
        ld (&4040),hl
        ld hl,1000              ; away with the old program
        call find_line
        ld (hl),0
        inc hl
        ld (PROGEND),hl
        call basic_clear
        call cls
        ld hl,m_title
        call print_str
        ld hl,(PROGEND)
        ld de,ROOM
        add hl,de
        ld (textp),hl
        ld (text0),hl
        ld hl,3*80
        ld (scr),hl
        call tstart             ; the motor on, the interrupts off
        call clrow

; ---- from the tape into memory ----
wait:   call rdbyte
        jr c,.got
        call tesc
        jr wait
.got:   and &7F
        cp 2                    ; STX: here it begins
        jr nz,wait
        ld (sum),a
        xor a
        ld (quiet),a
next:   call rdbyte
        jr nc,.gap
        ld hl,sum
        ld b,a
        xor (hl)
        ld (hl),a
        xor a
        ld (quiet),a
        ld a,b
        and &7F
        cp 3                    ; ETX
        jr z,.end
        cp 13
        jr z,.keep
        cp ' '
        jr c,next
.keep:  ld hl,(textp)
        ld (hl),a
        inc hl
        ld (textp),hl
        ld b,a
        ld a,h
        cp TOP/256-1
        ld a,m_full&255
        jr nc,stop
        ld a,b
        call echo
        jr next
.gap:   call tesc
        ld hl,quiet
        inc (hl)
        ld a,m_lost&255
        jr z,stop
        jr next
.end:   call rdbyte             ; the checksum: only seven bits of it, for not
        ld hl,sum               ; everybody agreed about the eighth
        xor (hl)
        and &7F
        ld a,m_right&255
        jr z,stop
        ld a,m_wrong&255
stop:   push af
        call toff
        call cls
        ld hl,m_title
        call print_str
        pop af
        ld l,a
        ld h,msgs/256
        call print_str

; ---- the text to the top of memory, to make room for the program ----
        ld hl,(textp)
        ld (hl),13
        inc hl
        ld (hl),0
        ld de,(text0)
        push hl
        or a
        sbc hl,de
        inc hl
        ld b,h
        ld c,l
        pop hl
        ld de,TOP-1
        lddr
        inc de
        ex de,hl                ; HL = the text
        ld de,0
        ld (count),de

; ---- line by line ----
line:   ld a,(hl)
        or a
        jp z,ready
        call digit
        jr c,.num
        inc hl                  ; an empty line, or a spoilt one
        jr line
.num:   ld de,0
.dig:   ld a,(hl)
        call digit
        jr nc,.have
        inc hl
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
        jr .dig
.have:  ld (number),de
        bit 7,d
        jp nz,skip
        ld a,d                  ; below 1000 is not for programs
        cp 1000/256
        jp c,skip
        jr nz,.big
        ld a,e
        cp 1000&255
        jp c,skip
.big:   ld (HIMEMV),hl          ; BASIC must stay below what is still to do
        push hl
        ld de,(PROGEND)
        or a
        sbc hl,de
        ld de,ROOM-64
        or a
        sbc hl,de
        pop hl
        ld a,m_room&255
        jp c,give_up
        ld de,OUT
        xor a
        ld (over),a
        ld (pend),a
        call tokens
        call trim
        xor a
        ld (de),a
        ld a,(over)
        or a
        jr nz,.long
        ld a,(OUT)
        or a
        jr z,line
        push hl
        ld hl,OUT
        push hl
        pop ix
        call tokenise
        ld hl,(number)
        call enter_num
        ld hl,(count)
        inc hl
        ld (count),hl
        pop hl
        jp line
.long:  push hl
        ld hl,m_long
        call print_str
        ld hl,(number)
        call print_uint
        call newline
        pop hl
        jp line
skip:   ld a,(hl)
        or a
        jp z,line
        inc hl
        cp 13
        jr nz,skip
        jp line

give_up:
        ld l,a
        ld h,msgs/256
        call print_str
ready:  ld hl,TOP
        ld (HIMEMV),hl
        call basic_clear
        ld hl,(count)
        call print_uint
        ld hl,m_lines
        call print_str
        jp basic_ready

; Carry if A is a digit; then A = its value.
digit:  sub '0'
        cp 10
        ret c
        add a,'0'
        or a
        ret

; ===========================================================================
;  One line: from HL to DE, up to the end of the line
; ===========================================================================
tokens: ld a,(hl)
        or a
        ret z
        inc hl
        cp 13
        ret z
        cp ' '
        jr z,tokens
        cp '"'
        jr z,string
        cp '^'
        jp z,power
        cp '('
        jr z,open
        cp ')'
        jr z,close
        cp ':'
        call z,trim
        cp '.'
        jr z,num
        push af
        call digit
        jr c,.isnum
        pop af
        push af
        call letter
        jr c,.word
        pop af
.out:   call emit
        jr tokens
.isnum: pop af
        jr num
.word:  pop af
        dec hl
        jp word

string: call emit
.s:     ld a,(hl)
        or a
        jr z,.shut
        cp 13
        jr z,.shut
        inc hl
        call emit
        cp '"'
        jr nz,.s
        jr tokens
.shut:  ld a,'"'                ; somebody forgot the last quote
        call emit
        jp tokens

open:   call emit
        call top
        jp z,tokens
        inc (ix+0)
        jp tokens
close:  call trim
        call emit
        call top
        jp z,tokens
        ld a,(ix+0)
        or a
        jp z,tokens
        dec (ix+0)
        call complete
        jp tokens

num:    call emit
        ld a,(hl)
        cp '.'
        jr z,.more
        call digit
        jr nc,.exp
        ld a,(hl)
.more:  inc hl
        jr num
.exp:   ld a,(hl)               ; 1E5, 1E-5; but not the E of a word
        cp 'E'
        jr nz,.done
        inc hl
        ld a,(hl)
        cp '-'
        jr z,.sign
        cp '+'
        jr z,.sign
        call digit
        jr c,.e
        dec hl
        jr .done
.sign:  ld a,'E'
        call emit
        ld a,(hl)
        inc hl
        jr num
.e:     ld a,'E'
        jr num
.done:  call complete
        jp tokens

; ---- a word: one of BASIC, or a name ----
word:   call match              ; carry: BC = the entry, A = flags, HL behind it
        jr nc,name
        push af
        and 1
        call nz,space
        pop af
        push af
        push hl
        ld h,b
        ld l,c
.copy:  ld a,(hl)
        or a
        jr z,.done
        call emit
        inc hl
        jr .copy
.done:  pop hl
        pop af
        push af
        and 1
        ld a,' '
        call nz,emit
        pop af
        and 2
        jp z,tokens
        ld a,(hl)               ; REM and DATA: the rest as it is
        cp ' '
        jr nz,.raw
        inc hl
.raw:   ld a,(hl)
        or a
        jp z,tokens
        cp 13
        jp z,tokens
        inc hl
        call emit
        jr .raw

name:   ld a,(hl)
        inc hl
        or &20                  ; a small letter
        call emit
        ld a,(hl)
        call digit
        ld a,(hl)
        jr c,.more
        call letter
        jr nc,.end
        push hl                 ; a letter: unless a word of BASIC begins here
        call match
        pop hl
        jr nc,name
        jr .end
.more:  call emit
        inc hl
        jr name.next
.next:  ld a,(hl)
        call digit
        ld a,(hl)
        jr c,.more
        call letter
        jr nc,.end
        push hl
        call match
        pop hl
        jr nc,name
.end:   ld a,(hl)
        cp '$'
        jr nz,.nostr
        call emit
        inc hl
.nostr: call complete
        jp tokens

; Is there a word of BASIC at HL? Carry: BC = its text, A = its flags, HL is
; behind it. Otherwise HL is kept. DE is kept.
match:  push de
        ld de,words
.entry: ld a,(de)
        or a
        jr z,.none
        push hl
        ld b,d
        ld c,e
.char:  ld a,(de)
        inc de
        or a
        jr z,.yes
        cp (hl)
        inc hl
        jr z,.char
.miss:  ld a,(de)
        inc de
        or a
        jr nz,.miss
        inc de                  ; the flags
        pop hl
        jr .entry
.yes:   ld a,(de)
        pop de                  ; (the old HL)
        pop de
        scf
        ret
.none:  pop de
        or a
        ret

; Carry if A is a capital. (BASICODE has nothing else outside strings.)
letter: cp 'A'
        ccf
        ret nc
        cp 'Z'+1
        ret

; Put A at DE. A line that is too long only says so. A is kept.
emit:   ld (de),a
        inc de
        push af
        ld a,e
        cp OUTEND&255
        jr nz,.ok
        ld (over),a
        dec de
.ok:    pop af
        ret

; A space, where two words would run into each other without it.
space:  ld a,e
        or a                    ; (the buffer begins on a page)
        ret z
        dec de
        ld a,(de)
        inc de
        cp ')'                  ; after ) " $ and letters and digits
        jr z,.yes
        cp '"'
        jr z,.yes
        cp '$'
        jr z,.yes
        cp '0'
        ret c
        cp ':'
        jr c,.yes
        cp '?'
        ret c
.yes:   ld a,' '
        jr emit

; Take a space from the end. A is kept.
trim:   push af
        ld a,e
        or a
        jr z,.no
        dec de
        ld a,(de)
        cp ' '
        jr z,.no
        inc de
.no:    pop af
        ret

; ===========================================================================
;  a^b: Aurora BASIC has no such thing. It becomes FN power(a,b), and a^2
;  becomes FN square(a), which is quicker and exact. What stands before the
;  ^ has been written already: go back to where it began. What comes after it
;  is one number, one name or one pair of brackets; PEND counts the powers
;  that wait for the end of theirs, each with the brackets it has open.
; ===========================================================================
power:  call trim
        push hl
        push de
        ld h,d
        ld l,e
        dec hl
        ld a,(hl)
        cp ')'
        jr nz,.chars
        ld b,0
.back:  ld a,(hl)
        cp '"'
        jr nz,.noq
.q:     dec hl
        ld a,l
        or a
        jr z,.chars
        ld a,(hl)
        cp '"'
        jr nz,.q
.noq:   cp ')'
        jr nz,.nc
        inc b
.nc:    cp '('
        jr nz,.no
        dec b
.no:    ld a,l
        or a
        jr z,.begin             ; no beginning: take all of it
        dec hl
        inc b
        dec b
        jr nz,.back
.chars: ld a,(hl)
        cp '$'
        jr z,.on
        cp '.'
        jr z,.on
        push hl
        call digit
        pop hl
        jr c,.on
        and &DF
        call letter
        jr nc,.stop
.on:    ld a,l
        or a
        jr z,.begin
        dec hl
        jr .chars
.stop:  ld a,l                  ; FN f(x)^2: FN belongs to it
        cp 2
        jr c,.nofn
        ld a,(hl)
        cp ' '
        jr nz,.nofn
        dec hl
        ld a,(hl)
        cp 'N'
        jr nz,.nofn1
        dec hl
        ld a,(hl)
        cp 'F'
        jr z,.begin
        inc hl
.nofn1: inc hl
.nofn:  inc hl
.begin: pop de                  ; HL = the beginning, DE = the end
        ld b,h
        ld c,l
        pop hl
.sp:    ld a,(hl)
        cp ' '
        jr nz,.look
        inc hl
        jr .sp
.look:  cp '2'                  ; ^2, and nothing after the 2?
        jr nz,.any
        inc hl
        ld a,(hl)
        dec hl
        cp '.'
        jr z,.any
        cp 'E'
        jr z,.any
        call digit
        jr c,.any
        inc hl
        push hl
        ld hl,t_square
        call insert
        pop hl
        ld a,')'
        call emit
        jp tokens
.any:   push hl
        ld hl,t_power
        call insert
        pop hl
        ld a,','
        call emit
        ld a,(pend)
        cp 8
        jp nc,tokens
        inc a
        ld (pend),a
        call top
        ld (ix+0),0
        jp tokens

; Put the text at HL into the line at BC; DE = its end.
insert: ld a,(hl)
        inc hl
        push hl                 ; A = its length
        push bc
        push af
        ld h,d
        ld l,e
        or a
        sbc hl,bc
        ld b,h
        ld c,l                  ; BC = what must move
        pop af
        ld l,a
        ld h,0
        add hl,de               ; the new end
        push hl
        push de
        ld de,OUTEND-2
        or a
        sbc hl,de
        pop de
        pop hl
        jr nc,.full
        push hl
        ex de,hl                ; HL = the old end, DE = the new one
        ld a,b
        or c
        jr z,.none
        dec hl
        dec de
        lddr
.none:  pop hl                  ; the new end
        pop de                  ; the place
        ex (sp),hl              ; HL = the text
.put:   ld a,(hl)
        inc hl
        or a
        jr z,.done
        ld (de),a
        inc de
        jr .put
.done:  pop de
        ret
.full:  ld (over),a
        inc a
        ld (over),a
        pop bc
        pop hl
        ret

; IX = the brackets of the last power that waits. Z if there is none.
top:    push de
        ld a,(pend)
        ld e,a
        ld d,0
        ld ix,pends-1
        add ix,de
        pop de
        or a
        ret

; A number, a name or a pair of brackets is complete: is it what the last
; power waits for? Not if a bracket comes: SIN(x), a(3).
complete:
        call top
        ret z
        ld a,(ix+0)
        or a
        ret nz
        push hl
        dec de
        ld a,(de)
        inc de
        cp ')'
        jr z,.yes
.sp:    ld a,(hl)
        inc hl
        cp ' '
        jr z,.sp
        cp '('
        jr z,.no
.yes:   ld a,')'
        call emit
        ld a,(pend)
        dec a
        ld (pend),a
.no:    pop hl
        ret

; ===========================================================================
;  The sound. A 0 is one wave of 1200 Hz: two half waves of 1458 T-states. A 1
;  is two waves of 2400 Hz: four of 729. A letter is a 0 to begin with, eight
;  bits with the lowest first, and two times a 1 to breathe.
; ===========================================================================

; A = the next letter and carry, or no carry after 3 ms of silence.
rdbyte: ld a,1                  ; the border
        out (VREG),a
        in a,(TAPE)
        and &80
        ld c,a
.look:  ld b,0
        call half
        ret nc
        ld a,b
        cp LONG1
        jr c,.look
        ld b,1
        call half
        ret nc
        ld a,b
        cp LONG1-5
        jr c,.look
        ld d,8
.bit:   ld b,3
        call half
        ret nc
        call half
        ret nc
        ld a,b
        cp LONG2
        jr nc,.put              ; long: a 0
        ld b,0
        call half
        ret nc
        call half
        ret nc
.put:   rr e                    ; (carry from half, or none from cp)
        dec d
        jr nz,.bit
        ld a,e
        scf
        ret

; Until the signal turns: B counts on, every 43 T-states. Carry when it did.
half:   inc b
        ret z
        in a,(TAPE)
        and &80
        cp c
        jr z,half
        ld c,a
        rlca
        add a,STRIPE
        out (VVAL),a
        scf
        ret

; Show the letter A as it comes in. There is time for some 5,000 T-states.
echo:   cp 13
        jr z,.nl
        ld hl,(scr)
        call addr
        out (VDATA),a
        inc hl
        inc hl
        ld (scr),hl
        ret
.nl:    ld hl,(scr)             ; the next row begins at a multiple of 80
        ld de,80
        ld bc,3*80
.row:   push hl
        ld h,b
        ld l,c
        add hl,de
        ld b,h
        ld c,l
        pop hl
        ld a,l
        sub c
        ld a,h
        sbc a,b
        jr nc,.row
        ld h,b
        ld l,c
        ld a,h
        cp 24*80/256
        jr nz,.fits
        ld a,l
        cp 24*80&255
        jr c,.fits
        ld hl,3*80
.fits:  ld (scr),hl
clrow:  ld hl,(scr)
        call addr
        ld b,40
.c:     ld a,' '
        out (VDATA),a
        ld a,(&402D)            ; the colour
        nop
        out (VDATA),a
        djnz .c
        ret

; The video chip to letter HL of the text screen. A is kept.
addr:   push af
        ld a,l
        out (VCTRL),a
        ld a,h
        or &78                  ; &3800, and to write
        out (VCTRL),a
        pop af
        ret

; ===========================================================================
;  Words, with bit 0: a space on both sides; bit 1: the rest as it is
; ===========================================================================
words:  db "PRINT",0,1, "GOTO",0,1, "GOSUB",0,1, "RETURN",0,1, "THEN",0,1
        db "IF",0,1, "FOR",0,1, "TO",0,1, "STEP",0,1, "NEXT",0,1
        db "INPUT",0,1, "LET",0,1, "DIM",0,1, "READ",0,1, "RESTORE",0,1
        db "DATA",0,3, "REM",0,3, "RUN",0,1, "STOP",0,1, "END",0,1
        db "DEF",0,1, "FN",0,1, "AND",0,1, "NOT",0,1, "ON",0,1, "OR",0,1
        db "TAB",0,0, "ABS",0,0, "ASC",0,0, "ATN",0,0, "CHR$",0,0, "COS",0,0
        db "EXP",0,0, "INT",0,0, "LEFT$",0,0, "LEN",0,0, "LOG",0,0
        db "MID$",0,0, "RIGHT$",0,0, "SGN",0,0, "SIN",0,0, "SQR",0,0
        db "TAN",0,0, "VAL",0,0
        db 0
t_power:  db 9,"FN power(",0
t_square: db 10,"FN square(",0

        align 256
msgs:
m_right: db "The checksum is right.",13,0
m_wrong: db "The checksum is WRONG. Look for",13,"strange letters in the LIST.",13,0
m_lost:  db "The end is missing: the sound stopped.",13,0
m_full:  db "Too long for the Aurora. This is the",13,"first part.",13,0
m_room:  db "No more room: the rest is left out.",13,0
m_title: db "BASICODE",13,"Press PLAY. ESC stops.",13,13,0
m_long:  db "Too long, left out: line ",0
m_lines: db " lines. RUN starts it, SAVE keeps it.",13,0

textp:  dw 0                    ; where the next letter goes
text0:  dw 0
scr:    dw 0                    ; and on the screen
count:  dw 0
number: dw 0
sum:    db 0
quiet:  db 0
over:   db 0
pend:   db 0
pends:  ds 8
codeend:
