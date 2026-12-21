; ===========================================================================
;  AURORA BASIC 1.0 - Maggie Doyle, Albion Micro Ltd, 1984
;
;  Reconstruction, phase 2: whole numbers (16 bits), numbers with a
;  point (float.asm) and strings. Procedures, graphics, sprites and the
;  cassette follow. See BASIC.md.
;
;  Conventions
;    IX   the text pointer: where the interpreter is reading
;    HL   the value of an expression
;    IY   not used (free for machine code)
;  A program line:  [length][number lo][number hi][text...][0]
;  The program ends with a length byte of 0.
;  A variable:      [name length][name...][data length lo][hi][data...]
;    the name ends in % (2 bytes), $ (4 bytes: [address][room][length])
;    or nothing (a number, 5 bytes); an array's name also has its (
;  An array's data: [dimensions][size 1 lo][hi]([size 2 lo][hi])[elements]
;  The text of a string lives in a block like a variable without a name:
;    [0][room lo][hi][text...]. A longer string gets a new block; the old
;    one stays until CLEAR (no garbage collection, so no pauses).
;  The control stack (GOSUB, FOR, REPEAT, WHILE) grows down from HIMEM;
;  every frame starts with [type][text lo][hi][line lo][hi].
; ===========================================================================

; ---- tokens: statements ----
T_PRINT equ &80
T_GOTO  equ &81
T_GOSUB equ &82
T_RETURN equ &83
T_IF    equ &84
T_THEN  equ &85
T_ELSE  equ &86
T_FOR   equ &87
T_TO    equ &88
T_STEP  equ &89
T_NEXT  equ &8A
T_REPEAT equ &8B
T_UNTIL equ &8C
T_WHILE equ &8D
T_WEND  equ &8E
T_LET   equ &8F
T_DIM   equ &90
T_REM   equ &91
T_END   equ &92
T_STOP  equ &93
T_NEW   equ &94
T_RUN   equ &95
T_LIST  equ &96
T_CLEAR equ &97
T_CONT  equ &98
T_AUTO  equ &99
T_DELETE equ &9A
T_DATA  equ &9B
T_READ  equ &9C
T_RESTORE equ &9D
T_INPUT equ &9E
T_ON    equ &9F
T_DEF   equ &A0
T_PROC  equ &A1
T_ENDPROC equ &A2
T_LOCAL equ &A3
T_OFF   equ &A4
T_CLS   equ &A5
T_MODE  equ &A6
T_COLOUR equ &A7
T_GCOLOUR equ &A8
T_BORDER equ &A9
T_PALETTE equ &AA
T_PLOT  equ &AB
T_DRAW  equ &AC
T_MOVE  equ &AD
T_CIRCLE equ &AE
T_DEFTILE equ &AF
T_TILE  equ &B0
T_SCROLL equ &B1
T_SPRITE equ &B2
T_SIZE  equ &B3
T_BAND  equ &B4
T_EVERY equ &B5
T_AFTER equ &B6
T_LINE  equ &B7
T_SOUND equ &B8
T_ENVELOPE equ &B9
T_NOISE equ &BA
T_BEEP  equ &BB
T_WAIT  equ &BC
T_POKE  equ &BD
T_DPOKE equ &BE
T_VPOKE equ &BF
T_OUT   equ &C0
T_CALL  equ &C1
T_SAVE  equ &C2
T_LOAD  equ &C3
T_VERIFY equ &C4
T_MERGE equ &C5
T_CAT   equ &C6
T_SPEED equ &C7
T_KEY   equ &C8
T_CODE  equ &C9
T_SCREEN equ &CA
T_HIMEM equ &CB
T_TIME  equ &CC
T_FN    equ &CD
T_LASTSTMT equ &CD
; ---- tokens: functions and operators ----
T_PEEK  equ &D0
T_DPEEK equ &D1
T_VPEEK equ &D2
T_IN    equ &D3
T_USR   equ &D4
T_RND   equ &D5
T_ABS   equ &D6
T_SGN   equ &D7
T_INT   equ &D8
T_SQR   equ &D9
T_SIN   equ &DA
T_COS   equ &DB
T_TAN   equ &DC
T_ATN   equ &DD
T_LOG   equ &DE
T_EXP   equ &DF
T_PI    equ &E0
T_LEN   equ &E1
T_ASC   equ &E2
T_VAL   equ &E3
T_CHRS  equ &E4
T_STRS  equ &E5
T_HEXS  equ &E6
T_LEFTS equ &E7
T_MIDS  equ &E8
T_RIGHTS equ &E9
T_STRINGS equ &EA
T_INSTR equ &EB
T_UPPERS equ &EC
T_INKEYS equ &ED
T_GET   equ &EE
T_STICK equ &EF
T_FIRE  equ &F0
T_HIT   equ &F1
T_POINT equ &F2
T_TAB   equ &F3
T_NOT   equ &F4
T_AND   equ &F5
T_OR    equ &F6
T_EOR   equ &F7
T_MOD   equ &F8
T_DIV   equ &F9
T_TRUE  equ &FA
T_FALSE equ &FB
T_FIRSTFN equ &D0

; ---- control stack frames ----
F_GOSUB equ 1
F_FOR   equ 2               ; + [variable][type][limit][step]: 18 bytes
F_REPEAT equ 3
F_WHILE equ 4               ; its text points at the WHILE itself
F_NUM   equ 5               ; [5][a number]: 6 bytes, kept in an expression
F_STR   equ 6               ; [6][length][text]: a string kept in one
F_PROC  equ 7               ; like GOSUB: where to carry on after ENDPROC
F_LOCAL equ 8               ; [8][variable][type][its old value]: 9 bytes

; ---- errors, in the order of err_msgs ----
E_MISTAKE equ 0
E_NOVAR equ 1
E_NOLINE equ 2
E_MEMORY equ 3
E_TOOBIG equ 4
E_DIVZERO equ 5
E_SUBSCRIPT equ 6
E_TYPE  equ 7
E_NOFOR equ 8
E_NOGOSUB equ 9
E_NOREPEAT equ 10
E_NOWHILE equ 11
E_BRACKET equ 12
E_ESCAPE equ 13
E_BANDS equ 14
E_BADVALUE equ 15
E_NOWEND equ 16
E_NODATA equ 17
E_STOPPED equ 18
E_BADDIM equ 19
E_STRLONG equ 20
E_COMPLEX equ 21
E_NOTYET equ 22
E_NOPROC equ 23
E_NODEF equ 24
E_ARGS  equ 25
E_VERIFY equ 26

INBUF_LEN equ 55            ; the longest answer to INPUT
STACKLOW equ &4340          ; below this the machine stack is too full

; ===========================================================================
;  The command loop
; ===========================================================================
basic_ready:
        ld sp,STACKTOP
        call cursor_newline
        ld hl,ready_msg
        call print_str
basic_loop:
        ld sp,STACKTOP
        xor a
        ld (ESCFLAG),a
        ld hl,0
        ld (CURLINE),hl
        ld a,239
        ld (RLMAX),a
        ld hl,LINEBUF
        call read_line
        ld a,b
        or a
        jr z,basic_loop
        ld hl,LINEBUF
        call tokenise
        ld ix,LINEBUF
        rst RST_SKIPSP
        call isdigit
        jr nc,.direct
        call enter_line
        jr basic_loop
.direct:
        call interp
        jr basic_ready

ready_msg: db "Ready",K_RET,0

; Make sure the cursor is at the start of a line.
cursor_newline:
        ld a,(CURX)
        or a
        ret z
        jp newline

; Print the character in A; keeps BC, DE and HL.
outc:   push bc
        push de
        push hl
        call print_char
        pop hl
        pop de
        pop bc
        ret

; ===========================================================================
;  Reading the text
; ===========================================================================

; Skip spaces. A = the character at IX (not taken).
skipsp: ld a,(ix+0)
        cp ' '
        ret nz
        inc ix
        jr skipsp

; Carry set if A is a digit. A is kept.
isdigit:
        cp '0'
        ccf
        ret nc
        cp '9'+1
        ret

; Carry set if A is a letter or '_'. A is kept.
isletter:
        cp '_'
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

; A = the value of hex digit A; carry if it is not one.
hexval: sub '0'
        ret c
        cp 10
        ccf
        ret nc                  ; 0-9
        and &DF                 ; a-f as A-F
        sub 'A'-'0'
        ret c
        cp 6
        ccf
        ret c
        add a,10
        ret

; Take ')' or give "Missing )". HL is kept.
close_bracket:
        rst RST_SKIPSP
        cp ')'
        jp nz,err_bracket
        inc ix
        ret

; Z if the statement is over: 0, ':' or ELSE.
at_end: call skipsp
        or a
        ret z
        cp ':'
        ret z
        cp T_ELSE
        ret

; Read decimal digits at IX into HL. Carry set if the number is too big.
read_dec:
        ld hl,0
.loop:  ld a,(ix+0)
        sub '0'
        cp 10
        jr nc,.done
        inc ix
        ld d,h
        ld e,l
        add hl,hl
        ret c
        add hl,hl
        ret c
        add hl,de
        ret c
        add hl,hl
        ret c
        ld e,a
        ld d,0
        add hl,de
        ret c
        jr .loop
.done:  or a
        ret

; Read hex digits at IX into HL. Carry set if the number is too big.
read_hex:
        ld hl,0
.loop:  ld a,(ix+0)
        call hexval
        jr c,.done
        inc ix
        ld e,a
        ld a,h
        and &F0
        scf
        ret nz
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        ld a,l
        or e
        ld l,a
        jr .loop
.done:  or a
        ret

;  A number for INPUT, READ and VAL at IX: a sign, then digits or &hex.
; Carry if there is none.
str_to_num:
        rst RST_SKIPSP
        ld c,0
        cp '+'
        jr z,.sign
        cp '-'
        jr nz,.nosign
        inc c
.sign:  inc ix
        rst RST_SKIPSP
.nosign:
        push bc
        cp '&'
        jr z,.hex
        cp '.'
        jr z,.num
        call isdigit
        jr nc,.none
.num:   call read_number
        jr .done
.hex:   inc ix
        ld a,(ix+0)
        call hexval
        jr c,.none
        call read_hex
        jr c,.none
        xor a
        ld (VTYPE),a
.done:  pop bc
        bit 0,c
        call nz,neg_val
        or a
        ret
.none:  pop bc
        scf
        ret

; ===========================================================================
;  Tokenising, in place: a token is never longer than its keyword.
;  Keywords are in capitals, so lower case names are always safe.
; ===========================================================================
tokenise:
        ld d,h
        ld e,l                  ; HL reads, DE writes
        ld c,0                  ; bit 0 string, 1 raw, 2 name, 3 hex number
.loop:  ld a,(hl)
        or a
        jp z,.done
        bit 1,c
        jp nz,.copy             ; after REM and DATA: everything as typed
        cp '"'
        jr nz,.notq
        ld a,c
        xor 1
        ld c,a
        ld a,'"'
        jr .copy
.notq:  bit 0,c
        jr nz,.copy             ; inside a string
        cp &80
        jr nc,.drop             ; colour codes only in strings
        bit 3,c
        jr z,.nothex
        call hexval
        ld a,(hl)
        jr nc,.copy
        res 3,c
.nothex:
        bit 2,c
        jr z,.notname
        call isletter
        jr c,.copy
        call isdigit
        jr c,.copy
        res 2,c
.notname:
        cp '&'
        jr nz,.notamp
        set 3,c
        jr .copy
.notamp:
        cp 39                   ; ' is short for REM
        jr nz,.notapo
        set 1,c
        jr .copy
.notapo:
        cp 'A'
        jr c,.copy
        cp 'Z'+1
        jr c,.upper
        call isletter
        jr nc,.copy
.name:  set 2,c
        ld a,(hl)
        jr .copy
.upper: push de
        push bc
        call match_keyword      ; carry: A = token, B = characters
        ld e,b
        pop bc
        ld b,e
        pop de
        jr nc,.name
        ld (de),a
        inc de
        push af
        ld a,l                  ; skip the keyword
        add a,b
        ld l,a
        jr nc,.nc
        inc h
.nc:    pop af
        cp T_REM
        jr z,.raw
        cp T_DATA
        jr z,.raw
        cp T_PROC
        jr z,.pname
        cp T_FN
        jp nz,.loop
.pname: set 2,c                 ; the name after PROC and FN stays as typed
        jp .loop
.raw:   set 1,c
        jp .loop
.drop:  inc hl
        jp .loop
.copy:  ld (de),a
        inc hl
        inc de
        jp .loop
.done:  ld (de),a
        ret

; Find the keyword at HL, or its short form with a dot (P. for PRINT).
; The longest match wins; of two as long, the first in the table.
; Returns carry, A = token and B = characters used; or no carry.
; HL is kept.
match_keyword:
        ld de,keywords
        ld bc,0                 ; B = best length, C = best token
.entry: ld a,(de)
        or a
        jr z,.end
        push hl
        xor a
        ld (TMP),a              ; characters matched
.char:  ld a,(de)
        and &7F
        cp (hl)
        jr nz,.miss
        ld a,(TMP)
        inc a
        ld (TMP),a
        inc hl
        ld a,(de)
        inc de
        bit 7,a
        jr z,.char
        jr .cand                ; all of it: DE points at the token
.miss:  ld a,(hl)
        cp '.'
        jr nz,.skip
        ld a,(TMP)
        or a
        jr z,.skip
        inc a                   ; the dot counts
        ld (TMP),a
.tok:   ld a,(de)
        inc de
        bit 7,a
        jr z,.tok
.cand:  ld a,(TMP)
        cp b
        jr z,.next
        jr c,.next
        ld b,a
        ld a,(de)
        ld c,a
.next:  inc de                  ; past the token
        pop hl
        jr .entry
.skip:  ld a,(de)
        inc de
        bit 7,a
        jr z,.skip
        jr .next
.end:   ld a,b
        or a
        ret z                   ; (carry clear)
        ld a,c
        scf
        ret

; Print the keyword of token A.
print_token:
        ld c,a
        ld hl,keywords
.entry: ld a,(hl)
        or a
        ret z
        push hl
.skip:  ld a,(hl)
        inc hl
        bit 7,a
        jr z,.skip
        ld a,(hl)
        inc hl
        cp c
        jr z,.found
        pop de
        jr .entry
.found: pop hl
.char:  ld a,(hl)
        push af
        and &7F
        call outc
        pop af
        inc hl
        bit 7,a
        jr z,.char
        ret

; ===========================================================================
;  Program lines
; ===========================================================================

; NEW: an empty program.
basic_new:
        ld hl,BASIC_START
        ld (hl),0
        inc hl
        ld (PROGEND),hl
        ld hl,0
        ld (HIMEMV),hl
; CLEAR: forget the variables, loops, GOSUBs and DATA.
basic_clear:
        ld hl,(PROGEND)
        ld (VAREND),hl
        ld hl,(HIMEMV)
        ld (CSP),hl
        ld hl,0
        ld (DATAPTR),hl
        ld (DATALINE),hl
        ret

; Read a line number (1-32767) at IX into HL.
get_linenum:
        rst RST_SKIPSP
        call isdigit
        jp nc,err_mistake
        call read_dec
        jp c,err_toobig
        ld a,h
        or l
        jp z,err_badvalue
        bit 7,h
        jp nz,err_toobig
        ret

; A line with a number was typed: store it, replace it or delete it.
enter_line:
        call get_linenum
        ld (LNUM),hl
        ld a,(ix+0)             ; one space after the number is not kept
        cp ' '
        jr nz,.text
        inc ix
.text:  push ix
        rst RST_SKIPSP
        ld (TMP),a              ; 0: nothing after the number, only delete
        pop de                  ; DE = the text
        push de
        ld hl,(LNUM)
        call find_line
        call z,delete_line
        pop de
        ld a,(TMP)
        or a
        jr z,basic_clear
        push hl                 ; where the line goes
        ld h,d
        ld l,e
        xor a
        ld bc,0
        cpir                    ; BC = -(text + 0)
        ld hl,3                 ; length byte and number
        or a
        sbc hl,bc
        ld b,h
        ld c,l                  ; BC = the length of the line
        push de
        ld hl,(PROGEND)
        add hl,bc
        call check_room
        pop de
        pop hl
        call open_gap
        ld (hl),c
        inc hl
        ld a,(LNUM)
        ld (hl),a
        inc hl
        ld a,(LNUM+1)
        ld (hl),a
        inc hl
        ex de,hl                ; HL = the text, DE = the line
        dec bc
        dec bc
        dec bc
        ldir
        jp basic_clear

; Remove the line at HL from the program. HL is kept.
delete_line:
        push hl
        ld e,(hl)
        ld d,0
        ex de,hl
        add hl,de               ; HL = the next line, DE = this one
        push hl
        push de
        ld de,(PROGEND)
        ex de,hl
        or a
        sbc hl,de               ; bytes from the next line to the end
        ld b,h
        ld c,l
        pop de
        pop hl
        ldir
        ld (PROGEND),de
        pop hl
        ret

; Make room for BC bytes at HL. BC, DE and HL are kept.
open_gap:
        push de
        push hl
        push bc
        ex de,hl
        ld hl,(PROGEND)
        or a
        sbc hl,de               ; bytes to move (at least the end mark)
        ld b,h
        ld c,l
        ld hl,(PROGEND)
        dec hl                  ; the last byte now
        pop de
        push de
        push hl
        add hl,de               ; where it goes
        ex de,hl
        pop hl
        lddr
        pop bc
        ld hl,(PROGEND)
        add hl,bc
        ld (PROGEND),hl
        pop hl
        pop de
        ret

; "Out of memory" unless HL plus a margin stays below the control stack.
; HL is kept.
check_room:
        push hl
        ld de,64
        add hl,de
        jp c,err_memory
        ex de,hl
        ld hl,(CSP)
        dec hl
        or a
        sbc hl,de
        jp c,err_memory
        pop hl
        ret

; Find line HL. Returns HL = that line and Z, or HL = the first line after
; it (perhaps the end of the program) and NZ.
find_line:
        ex de,hl
        ld hl,BASIC_START
.loop:  ld a,(hl)
        or a
        jr z,.after
        inc hl
        ld c,(hl)
        inc hl
        ld b,(hl)
        dec hl
        dec hl
        push hl
        ld h,b
        ld l,c
        or a
        sbc hl,de
        pop hl
        ret z
        jr nc,.after
        ld c,(hl)
        ld b,0
        add hl,bc
        jr .loop
.after: or 1
        ret

; Find line HL, or give "No such line".
need_line:
        call find_line
        ret z
        jp err_noline

; ===========================================================================
;  The interpreter
; ===========================================================================

; Run statements from IX until the program or the direct line ends.
interp:
.stmt:  ld a,(ESCFLAG)
        or a
        jp nz,err_escape
        rst RST_SKIPSP
        or a
        jr z,.eol
        cp ':'
        jr z,.colon
        xor a
        ld (JUMPED),a
        call statement
        ld a,(JUMPED)
        or a
        jr nz,.stmt
        rst RST_SKIPSP
        or a
        jr z,.eol
        cp ':'
        jr z,.colon
        cp T_ELSE
        jr z,.stmt
        jp err_mistake
.colon: inc ix
        jr .stmt
.eol:   ld hl,(CURLINE)
        ld a,h
        or l
        ret z                   ; the direct line is done
        ld e,(hl)
        ld d,0
        add hl,de
        ld a,(hl)
        or a
        ret z                   ; the end of the program
        call goto_line
        jr .stmt

; Carry on at the start of the line at HL.
goto_line:
        ld (CURLINE),hl
        inc hl
        inc hl
        inc hl
        push hl
        pop ix
jumped: ld a,1
        ld (JUMPED),a
        ret

; One statement at IX.
statement:
        ld a,(ix+0)
        cp &80
        jr c,.notok
        cp T_LASTSTMT+1
        jp nc,err_mistake
        inc ix
        sub &80
        add a,a
        ld l,a
        ld h,0
        ld de,stmt_table
        add hl,de
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        jp (hl)
.notok: cp 39
        jr z,.rem
        call isletter
        jp c,do_let
        jp err_mistake
.rem:   inc ix
        jp do_rem

stmt_table:
        dw do_print, do_goto, do_gosub, do_return       ; 80
        dw do_if, err_mistake, do_rem, do_for           ; 84 THEN ELSE
        dw err_mistake, err_mistake, do_next, do_repeat ; 88 TO STEP
        dw do_until, do_while, do_wend, do_let          ; 8C
        dw do_dim, do_rem, basic_ready, err_stopped     ; 90 ... END STOP
        dw do_new, do_run, do_list, basic_clear         ; 94 ... CLEAR
        dw not_yet, not_yet, do_delete, do_rem          ; 98 CONT AUTO
        dw do_read, do_restore, do_input, do_on         ; 9C
        dw do_rem, do_proc, do_endproc, do_local        ; A0
        dw err_mistake, cls, do_mode, do_colour         ; A4 OFF CLS
        dw do_gcolour, do_border, do_palette, do_plot   ; A8
        dw do_draw, do_move, do_circle, do_deftile      ; AC
        dw do_tile, do_scroll, do_sprite, err_mistake   ; B0 SIZE
        dw do_band, not_yet, not_yet, not_yet           ; B4 EVERY AFTER LINE
        dw do_sound, do_envelope, do_noise, do_beep     ; B8
        dw do_wait, do_poke, do_dpoke, do_vpoke         ; BC
        dw do_out, do_call, do_save, do_load            ; C0 OUT CALL SAVE LOAD
        dw do_verify, not_yet, do_cat, do_speed         ; C4 VERIFY MERGE CAT SPEED
        dw not_yet, err_mistake, err_mistake, not_yet   ; C8 KEY CODE SCREEN HIMEM
        dw do_time, err_mistake                         ; CC TIME FN

; ---- REM, DATA and ELSE: skip the rest of the line ----
do_rem: ld a,(ix+0)
        or a
        ret z
        inc ix
        jr do_rem

; ---- NEW ----
do_new: call basic_new
        jp basic_ready

; ---- RUN [line] ----
do_run: call at_end
        ld hl,BASIC_START
        jr z,.go
        rst RST_EXPR
        call need_line
.go:    push hl
        call basic_clear
        ld hl,(FRAMES)          ; a different game every time
        ld a,h
        or l
        jr nz,.seed
        inc hl
.seed:  ld (RNDSEED),hl
        pop hl
        ld a,(hl)
        or a
        jp z,basic_ready        ; no program
        jp goto_line

; ---- LIST [from][,to] ----
do_list:
        ld hl,1
        ld (FORVAR),hl
        ld hl,32767
        ld (FORLIM),hl
        call at_end
        jr z,.go
        cp ','
        jr z,.comma
        rst RST_EXPR
        ld (FORVAR),hl
        ld (FORLIM),hl
        call at_end
        jr z,.go
        ld a,','
        rst RST_EXPECT
        ld hl,32767
        ld (FORLIM),hl
        jr .to
.comma: inc ix
.to:    call at_end
        jr z,.go
        rst RST_EXPR
        ld (FORLIM),hl
.go:    call cursor_newline
        ld hl,(FORVAR)
        call find_line
.line:  ld a,(hl)
        or a
        ret z
        inc hl
        ld e,(hl)
        inc hl
        ld d,(hl)
        dec hl
        dec hl
        push hl
        ld hl,(FORLIM)
        or a
        sbc hl,de
        pop hl
        ret c                   ; past the last line asked for
        ld a,(ESCFLAG)
        or a
        jp nz,err_escape
        push hl
        call list_line
        pop hl
        ld e,(hl)
        ld d,0
        add hl,de
        jr .line

; Print the line at HL as it was typed.
list_line:
        ld a,(ATTR)
        push af
        inc hl
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        push hl
        ex de,hl
        call print_uint
        ld a,' '
        call outc
        pop hl
        ld c,0                  ; bit 0 in a string, bit 1 raw
.loop:  ld a,(hl)
        or a
        jr z,.end
        inc hl
        bit 1,c
        jr nz,.char
        cp '"'
        jr nz,.notq
        ld a,c
        xor 1
        ld c,a
        ld a,'"'
        jr .char
.notq:  bit 0,c
        jr nz,.char
        cp 39
        jr z,.raw
        cp &80
        jr c,.char
        push hl
        push bc
        push af
        call print_token
        pop af
        pop bc
        pop hl
        cp T_REM
        jr z,.setraw
        cp T_DATA
        jr nz,.loop
.setraw:
        set 1,c
        jr .loop
.raw:   set 1,c
.char:  call outc
        jr .loop
.end:   call cursor_newline
        pop af
        ld (ATTR),a             ; colour codes in strings end with the line
        ret

; ---- DELETE from,to ----
do_delete:
        call get_linenum
        ld (FORVAR),hl
        ld a,','
        rst RST_EXPECT
        call get_linenum
        ld (FORLIM),hl
.loop:  ld hl,(FORVAR)
        call find_line
        ld a,(hl)
        or a
        jp z,basic_clear
        inc hl
        ld e,(hl)
        inc hl
        ld d,(hl)
        dec hl
        dec hl
        push hl
        ld hl,(FORLIM)
        or a
        sbc hl,de
        pop hl
        jp c,basic_clear
        call delete_line
        jr .loop

; ---- LET, or an assignment without it ----
do_let: call var_for_write
        push hl
        ld a,(NTYPE)
        push af
        ld a,'='
        rst RST_EXPECT
        call eval
        pop af
        pop de
; Give the variable at DE of type A the value just worked out.
store_typed:
        cp 1
        jr z,.float
        jr nc,.str
        call to_int
        ex de,hl
        ld (hl),e
        inc hl
        ld (hl),d
        ret
.float: push de
        call to_float
        pop hl
        jp fa_store
.str:   ld a,(VTYPE)
        cp 2
        jp nz,err_type
        ex de,hl
        jp str_assign

; ---- TIME = n ----
do_time:
        ld a,'='
        rst RST_EXPECT
        rst RST_EXPR
        di
        ld (FRAMES),hl
        xor a
        ld (FRAMES+2),a
        ei
        ret

; ---- GOTO line ----
do_goto:
        rst RST_EXPR
        call need_line
        jp goto_line

; ---- GOSUB line ----
do_gosub:
        rst RST_EXPR
        call need_line
gosub_hl:
        push hl
        ld a,F_GOSUB
        call push_frame
        pop hl
        jp goto_line

; Push a 5 byte frame of type A: the text pointer IX and the current line.
push_frame:
        ld bc,5
; The same with BC bytes. HL = the frame.
push_frame_bc:
        push af
        call cs_alloc
        pop af
        push hl
        ld (hl),a
        inc hl
        push ix
        pop de
        ld (hl),e
        inc hl
        ld (hl),d
        inc hl
        ld de,(CURLINE)
        ld (hl),e
        inc hl
        ld (hl),d
        pop hl
        ret

; ---- RETURN ----
do_return:
        ld a,F_GOSUB
        call cs_find
        jp nz,err_nogosub
        call frame_resume
        jp cs_drop

; ---- IF cond [THEN] statements|line [ELSE statements|line] ----
do_if:  call cond
        ld a,h
        or l
        jr z,.false
        ld a,T_THEN
        rst RST_ACCEPT
.then:  call skipsp
        call isdigit
        jr c,do_goto
        jp jumped               ; on with the statements after THEN
.false: ld a,(ix+0)
        or a
        ret z                   ; no ELSE: the rest of the line is skipped
        inc ix
        cp '"'
        jr z,.str
        cp T_ELSE
        jr z,.then
        jr .false
.str:   ld a,(ix+0)
        or a
        ret z
        inc ix
        cp '"'
        jr nz,.str
        jr .false

; ---- ON n GOTO|GOSUB line, line, ... ----
do_on:  call expr
        push hl
        rst RST_SKIPSP
        cp T_GOTO
        jr z,.ok
        cp T_GOSUB
        jp nz,err_mistake
.ok:    inc ix
        ld (TMP),a
        pop bc                  ; BC = n
        ld a,b
        or a
        jr nz,.skip             ; n < 1 or > 255: on to the next statement
        ld a,c
        or a
        jr z,.skip
.item:  push bc
        rst RST_EXPR
        pop bc
        dec c
        jr z,.chosen
        ld a,','
        rst RST_ACCEPT
        jr z,.item
        ret                     ; n is past the end of the list
.chosen:
        push hl
        call .skip              ; to the end of the list
        pop hl
        call need_line
        ld a,(TMP)
        cp T_GOSUB
        jp z,gosub_hl
        jp goto_line
.skip:  call at_end
        ret z
        inc ix
        jr .skip

; ---- FOR var = start TO limit [STEP step] ----
do_for: call var_for_write
        ld (FORVAR),hl
        ld a,(NTYPE)
        cp 2
        jp z,err_type
        ld (FORTYPE),a
        ld a,'='
        rst RST_EXPECT
        call eval
        ld de,(FORVAR)
        ld a,(FORTYPE)
        call store_typed
        ld a,T_TO
        rst RST_EXPECT
        call eval
        ld de,FORLIM5
        ld a,(FORTYPE)
        call store_typed
        xor a
        ld (VTYPE),a
        ld hl,1
        ld a,T_STEP
        rst RST_ACCEPT
        call z,eval
        ld de,FORSTEP5
        ld a,(FORTYPE)
        call store_typed
        ld de,(FORVAR)          ; an old loop on the same variable ends
        call cs_find_for
        call z,cs_drop
        ld bc,18
        ld a,F_FOR
        call push_frame_bc
        ld de,5
        add hl,de
        ld de,(FORVAR)
        ld (hl),e
        inc hl
        ld (hl),d
        inc hl
        ld a,(FORTYPE)
        ld (hl),a
        inc hl
        ex de,hl
        ld hl,FORLIM5
        ld bc,10
        ldir
        ret

; ---- NEXT [var[,var...]] ----
; The frame: +5 the variable, +7 its type, +8 the limit, +13 the step.
do_next:
        call at_end
        ld de,0
        jr z,.find
.var:   call var_for_write
        ex de,hl
.find:  call cs_find_for
        jp nz,err_nofor
        push hl                 ; the frame
        ld de,7
        add hl,de
        ld a,(hl)
        or a
        jr nz,.float
        pop hl
        push hl
        ld de,5
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)               ; DE = the variable
        inc hl
        inc hl
        ld c,(hl)
        inc hl
        ld b,(hl)               ; BC = the limit
        inc hl
        inc hl
        inc hl
        inc hl
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a                  ; HL = the step
        push bc
        push hl
        ex de,hl                ; HL = the variable, DE = the step
        ld a,(hl)
        inc hl
        push hl
        ld h,(hl)
        ld l,a
        or a
        adc hl,de               ; P/V set: past 32767 or -32768
        ex de,hl                ; DE = the new value
        pop hl
        ld (hl),d
        dec hl
        ld (hl),e
        pop hl                  ; the step
        pop bc                  ; the limit
        jp pe,.done             ; it overflowed: the loop is certainly done
        bit 7,h
        ld h,b
        ld l,c                  ; HL = the limit
        jr nz,.down
        call cmp_signed         ; new > limit: done
        jr z,.again
        jr nc,.done
        jr .again
.down:  call cmp_signed         ; new < limit: done
        jr c,.done
.again: pop hl
        jp frame_resume
.float: pop hl
        push hl
        ld de,5
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        push de                 ; the variable
        ex de,hl
        call fa_load
        pop de
        pop hl
        push hl
        push de
        ld de,13
        add hl,de
        rst RST_FB_LOAD    ; the step
        call fadd
        pop hl
        call fa_store           ; the variable
        pop hl
        push hl
        ld de,8
        add hl,de
        rst RST_FB_LOAD    ; the limit
        call fcmp               ; 1 below it, 2 on it, 4 above it
        pop hl
        push hl
        ld de,16
        add hl,de
        bit 7,(hl)              ; the sign of the step
        jr z,.up
        cp 1
        jr z,.done
        jr .again
.up:    cp 4
        jr nz,.again
.done:  pop hl
        call cs_drop
        ld a,','
        rst RST_ACCEPT
        jp z,.var
        ret

; ---- REPEAT ----
do_repeat:
        ld a,F_REPEAT
        jp push_frame

; ---- UNTIL cond ----
do_until:
        call cond
        push hl
        ld a,F_REPEAT
        call cs_find
        jp nz,err_norepeat
        pop de
        ld a,d
        or e
        jp nz,cs_drop           ; done: on to what follows
        jp frame_resume

; ---- WHILE cond ----
do_while:
        push ix
        call cond
        ld a,h
        or l
        jr z,.skip
        pop hl
        dec hl                  ; WEND comes back to the WHILE itself
        push ix
        push hl
        pop ix
        ld a,F_WHILE
        call push_frame
        pop ix
        ret
.skip:  pop hl
        ld b,1                  ; find the WEND that belongs to it
.scan:  ld a,(ix+0)
        or a
        jr z,.eol
        inc ix
        cp '"'
        jr z,.str
        cp T_REM
        jr z,.rem
        cp T_DATA
        jr z,.rem
        cp 39
        jr z,.rem
        cp T_WHILE
        jr nz,.notw
        inc b
.notw:  cp T_WEND
        jr nz,.scan
        djnz .scan
        ret
.str:   ld a,(ix+0)
        or a
        jr z,.scan
        inc ix
        cp '"'
        jr nz,.str
        jr .scan
.rem:   ld a,(ix+0)
        or a
        jr z,.eol
        inc ix
        jr .rem
.eol:   ld hl,(CURLINE)
        ld a,h
        or l
        jp z,err_nowend
        ld e,(hl)
        ld d,0
        add hl,de
        ld a,(hl)
        or a
        jp z,err_nowend
        ld (CURLINE),hl
        inc hl
        inc hl
        inc hl
        push hl
        pop ix
        jr .scan

; ---- WEND ----
do_wend:
        ld a,F_WHILE
        call cs_find
        jp nz,err_nowhile
        call frame_resume
        jp cs_drop



; ===========================================================================
;  Tiles, sprites and drawing
; ===========================================================================

; ---- DEFTILE n,row$,row$,... (8 rows of 8 hex digits, a pixel each) ----
do_deftile:
        rst RST_EXPR
        ld a,h
        cp 2
        jp nc,err_badvalue      ; tiles 0-511
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl               ; x 32
        ld b,8
.row:   push bc
        push hl
        call comma_expr_any
        call need_str
        pop hl
        push hl
        call vaddr_w
        ld hl,(STRPTR)
        ld a,(STRLEN)
        ld c,a
        ld b,4
.byte:  call .nib
        rlca
        rlca
        rlca
        rlca
        ld d,a
        call .nib
        or d
        out (VDATA),a
        djnz .byte
        pop hl
        ld de,4
        add hl,de
        pop bc
        djnz .row
        ret
.nib:   ld a,c                  ; the next digit; 0 if there is none
        or a
        ret z
        dec c
        ld a,(hl)
        inc hl
        call hexval
        ret nc
        xor a
        ret

; An expression of any kind after a comma.
comma_expr_any:
        ld a,','
        rst RST_EXPECT
        jp eval

; HL = the tile map address of column C, row A.
tile_addr:
        ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        ld b,0
        add hl,bc
        add hl,hl
        ld bc,NAMES_V
        add hl,bc
        ret

; Column and row (0-31 each) after the keyword: C = column, A = row.
tile_xy:
        ld c,31
        rst RST_EXPR_MAX
        push af
        ld c,31
        call comma_max
        pop bc
        ld c,b
        ret

; ---- TILE x,y,n[,flags] ----
do_tile:
        call tile_xy
        push af
        push bc
        call comma_expr
        ld a,h
        cp 2
        jp nc,err_badvalue
        push hl
        ld a,','
        rst RST_ACCEPT
        ld a,0
        jr nz,.flags
        ld c,127
        rst RST_EXPR_MAX
.flags: add a,a                 ; flags 1, 2, 4 are bits 9, 10, 11
        pop de
        or d
        ld d,a                  ; DE = the map word
        pop bc
        pop af
        push de
        call tile_addr
        call vaddr_w
        pop de
        ld a,e
        out (VDATA),a
        ld a,d
        out (VDATA),a
        ret

; ---- TILE(x,y): the map word there ----
fn_tile:
        inc ix
        ld a,'('
        rst RST_EXPECT
        call tile_xy
        push af
        call close_bracket
        pop af
        call tile_addr
        call vaddr_r
        in a,(VDATA)
        ld l,a
        in a,(VDATA)
        ld h,a
        ret

; ---- SCROLL x,y ----
do_scroll:
        ld c,255
        rst RST_EXPR_MAX
        ld c,a
        ld a,6
        call set_reg
        ld c,255
        call comma_max
        ld c,a
        ld a,7
        jp set_reg

; HL = the entry of sprite A in the sprite table.
spr_addr:
        add a,a
        add a,a
        push af
        call sprtab
        pop af
        jp add_hla

; ---- SPRITE s,x,y[,n] · SPRITE s OFF · SPRITE OFF · SPRITE SIZE n ----
do_sprite:
        rst RST_SKIPSP
        cp T_OFF
        jr nz,.size
        inc ix
        jp sprites_off
.size:  cp T_SIZE
        jr nz,.one
        inc ix
        ld c,2
        rst RST_EXPR_MAX
        cp 2
        ld a,(MODEREG)
        res 4,a
        jr nz,.small
        set 4,a                 ; every sprite pixel 2 x 2
.small: ld c,a
        ld a,R_MODE
        jp set_reg
.one:   ld c,31
        rst RST_EXPR_MAX
        push af
        rst RST_SKIPSP
        cp T_OFF
        jr nz,.pos
        inc ix
        pop af
        call spr_addr
        call vaddr_w
        ld a,SPR_OFF
        out (VDATA),a
        ret
.pos:   call comma_expr
        push hl                 ; x
        call comma_expr
        push hl                 ; y
        ld hl,-1                ; no tile given
        ld a,','
        rst RST_ACCEPT
        call z,expr
        ld b,h
        ld c,l
        pop de
        pop hl
        pop af
        push bc
        push hl
        push de
        call spr_addr
        call vaddr_w
        pop de
        ld a,e                  ; IRIS wants the line above the top
        dec a
        out (VDATA),a
        pop hl
        ld a,l
        out (VDATA),a
        pop bc
        bit 7,b
        ret nz
        ld a,c
        out (VDATA),a
        ld a,b
        and 1
        out (VDATA),a
        ret

; ---- HIT(a,b): do the rectangles of sprites a and b overlap? ----
fn_hit: ld a,'('
        rst RST_EXPECT
        ld c,31
        rst RST_EXPR_MAX
        push af
        ld c,31
        call comma_max
        push af
        call close_bracket
        pop af
        call spr_yx
        ex de,hl                ; H, L = b's y and x
        pop af
        push hl
        call spr_yx             ; D, E = a's
        pop hl
        ld a,d
        call .off
        jr c,.no
        ld a,h
        call .off
        jr c,.no
        ld a,(MODEREG)
        and &10
        add a,16
        ld c,a                  ; the size: 16 or 32
        ld a,d
        sub h
        jr nc,.dy
        neg
.dy:    cp c
        jr nc,.no
        ld a,e
        sub l
        jr nc,.dx
        neg
.dx:    cp c
        jr nc,.no
        ld hl,-1
        ret
.no:    ld hl,0
        ret
.off:   cp &C0                  ; carry if the sprite is below the picture
        ccf
        ret nc
        cp &E0
        ret

; D = the Y and E = the X of sprite A.
spr_yx: call spr_addr
        call vaddr_r
        in a,(VDATA)
        ld d,a
        in a,(VDATA)
        ld e,a
        ret

; ---- GCOLOUR c ----
do_gcolour:
        ld c,15
        rst RST_EXPR_MAX
        ld (GCOL),a
        ret

; x,y after the keyword: HL = x, DE = y.
get_xy: call expr
        push hl
        call comma_expr
        ex de,hl
        pop hl
        ret

; ---- MOVE x,y ----
do_move:
        call get_xy
set_gxy:
        ld (GX),hl
        ld (GY),de
        ret

; ---- PLOT x,y ----
do_plot:
        call get_xy
        call set_gxy
        jr pset

; Where pixel HL,DE is: HL = its byte, C = the mask of a pixel (3 or 15)
; and B = how far it is shifted. Carry if it is off the picture, or this
; is not a bitmap mode.
paddr:  ld a,(SMODE)
        cp 2
        ret c
        ld a,d
        or h
        jr nz,.out
        ld a,e
        cp 192
        jr nc,.out
        ld a,(SMODE)
        cp 3
        jr nz,.in
        ld a,l
        cp 128
        jr nc,.out
.in:    push hl
        ld l,e
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl               ; y x 64
        pop de                  ; E = x
        ld a,(SMODE)
        cp 3
        ld a,e
        jr z,.m3
        rrca
        rrca
        and 63
        call add_hla
        ld a,e                  ; mode 2: 4 pixels a byte, the left one high
        cpl
        and 3
        add a,a
        ld b,a
        ld c,3
        or a
        ret
.m3:    rrca
        and 127
        call add_hla
        ld a,e                  ; mode 3: 2 pixels a byte, the left one high
        and 1
        xor 1
        add a,a
        add a,a
        ld b,a
        ld c,15
        or a
        ret
.out:   scf
        ret

; A = A shifted left B times.
shl_b:  inc b
.loop:  dec b
        ret z
        add a,a
        jr .loop

; Set pixel HL,DE to the drawing colour (nothing if it is off the picture).
pset:   call paddr
        ret c
        push hl
        push bc
        call vaddr_r
        in a,(VDATA)
        ld e,a
        pop bc
        push bc
        ld a,c
        call shl_b
        cpl
        and e
        ld e,a                  ; the old pixel gone
        pop bc
        ld a,(GCOL)
        and c
        call shl_b
        or e
        pop hl
        push af
        call vaddr_w
        pop af
        out (VDATA),a
        ret

; ---- POINT(x,y): the colour of a pixel, -1 off the picture ----
fn_point:
        ld a,'('
        rst RST_EXPECT
        call get_xy
        call close_bracket
        call paddr
        jr nc,.on
        ld hl,-1
        ret
.on:    push bc
        call vaddr_r
        in a,(VDATA)
        pop bc
        inc b
.shr:   dec b
        jr z,.got
        rrca
        jr .shr
.got:   and c
        ld l,a
        ld h,0
        ret

; ---- DRAW x,y: a line from the graphics position (Bresenham) ----
do_draw:
        call get_xy
        ld (LX1),hl
        ld (LY1),de
        ld bc,(GX)
        or a
        sbc hl,bc               ; x1 - x0
        ld a,1
        bit 7,h
        jr z,.dxp
        call neg_hl
        ld a,-1
.dxp:   ld (LDX),hl             ; |dx|
        ld (LSX),a
        ex de,hl
        ld bc,(GY)
        or a
        sbc hl,bc               ; y1 - y0
        ld a,-1
        bit 7,h
        jr nz,.dyn
        call neg_hl
        ld a,1
.dyn:   ld (LDY),hl             ; -|dy|
        ld (LSY),a
        ld de,(LDX)
        add hl,de
        ld (LERR),hl
.loop:  ld hl,(GX)
        ld de,(GY)
        call pset
        ld hl,(GX)
        ld de,(LX1)
        or a
        sbc hl,de
        jr nz,.step
        ld hl,(GY)
        ld de,(LY1)
        or a
        sbc hl,de
        ret z
.step:  ld hl,(LERR)
        add hl,hl               ; e2
        push hl
        ld de,(LDY)
        or a
        sbc hl,de
        bit 7,h
        jr nz,.noy              ; e2 < dy
        ld hl,(LERR)
        add hl,de
        ld (LERR),hl
        ld hl,(GX)
        ld a,(LSX)
        call .add
        ld (GX),hl
.noy:   pop de                  ; e2
        ld hl,(LDX)
        or a
        sbc hl,de
        bit 7,h
        jr nz,.loop             ; e2 > dx
        ld hl,(LERR)
        ld de,(LDX)
        add hl,de
        ld (LERR),hl
        ld hl,(GY)
        ld a,(LSY)
        call .add
        ld (GY),hl
        jr .loop
.add:   ld e,a                  ; HL = HL + A (-1 or 1)
        rla
        sbc a,a
        ld d,a
        add hl,de
        ret

; ---- CIRCLE x,y,r (in MODE 3 the pixels are twice as wide, so the
; sideways distances are halved to keep it round) ----
do_circle:
        call get_xy
        push hl
        push de
        call comma_expr
        bit 7,h
        jp nz,err_badvalue
        pop de
        ld (LY1),de
        pop de
        ld (LX1),de
        ld (LDX),hl             ; x = r
        ex de,hl
        ld hl,1
        or a
        sbc hl,de
        ld (LERR),hl            ; 1 - r
        ld hl,0
        ld (LDY),hl             ; y = 0
.loop:  ld hl,(LDX)
        ld de,(LDY)
        or a
        sbc hl,de
        bit 7,h
        ret nz                  ; until y > x
        ld hl,(LDX)
        ld de,(LDY)
        call .four
        ld hl,(LDY)
        ld de,(LDX)
        call .four
        ld hl,(LDY)
        inc hl
        ld (LDY),hl
        ld de,(LERR)
        bit 7,d
        jr z,.in
        add hl,hl               ; err += 2y + 1
        inc hl
        add hl,de
        ld (LERR),hl
        jr .loop
.in:    ld hl,(LDX)             ; x - 1; err += 2(y - x) + 1
        dec hl
        ld (LDX),hl
        ex de,hl
        ld hl,(LDY)
        or a
        sbc hl,de
        add hl,hl
        inc hl
        ld de,(LERR)
        add hl,de
        ld (LERR),hl
        jr .loop
; The four points at HL sideways and DE up or down from the centre.
.four:  ld a,(SMODE)
        cp 3
        jr nz,.full
        sra h
        rr l
.full:  ld b,4
.pt:    push bc
        push hl
        push de
        ld bc,(LX1)
        add hl,bc
        ex de,hl
        ld bc,(LY1)
        add hl,bc
        ex de,hl
        call pset
        pop de
        pop hl
        pop bc
        call neg_hl
        bit 0,b
        jr z,.same
        ex de,hl
        call neg_hl
        ex de,hl
.same:  djnz .pt
        ret

; ===========================================================================
;  The cassette (CASSETTE.md)
; ===========================================================================
; One bit out and one bit in, on port &40: bit 0 is the signal, bit 1 the
; motor relay, bit 7 what comes back from the recorder. While the tape runs
; the interrupts are off: every bit is timed by counting T-states, as Neil
; Barraclough wrote it. A record is a pilot tone, a sync, then the bytes,
; one full wave per bit; its last byte makes the XOR of all of them 0.

HDR     equ INBUF               ; 24 bytes: the header written or read
WANT    equ INBUF+24            ; 12 bytes: the name asked for
TXOR    equ INBUF+36            ; the checksum so far
TTHR    equ INBUF+37            ; reading: a bit of more steps than this is a 1
TSHORT  equ INBUF+38            ; writing: the delay count of a 0 half wave
TBLK    equ INBUF+39            ; the block to load or save next
TNUM    equ INBUF+40            ; the number of the block just read
TOP     equ INBUF+41            ; 0 LOAD, 1 VERIFY, 2 CAT
TDEST   equ INBUF+42            ; 2 bytes: where the next block goes or comes from
TLEFT   equ INBUF+44            ; 2 bytes: bytes still to go
TSP     equ INBUF+46            ; 2 bytes: the stack for a spoilt record
TTYPE   equ INBUF+48            ; the type asked for

; ---- SAVE "name" [CODE start,length | SCREEN] ----
do_save:
        call tname
        ld hl,(PROGEND)
        ld de,BASIC_START
        or a
        sbc hl,de               ; BASIC: from BASIC_START to the end
        ld a,(TTYPE)
        or a
        jr z,.go
        cp 3
        jr z,.scr
        rst RST_EXPR            ; CODE start,length
        push hl
        call comma_expr
        pop de
        jr .go
.scr:   ld de,0                 ; SCREEN: all of the video RAM
        ld hl,16384
.go:    ld (HDR+14),hl
        ld (TLEFT),hl
        ld (HDR+16),de
        ld (TDEST),de
        ld de,255
        add hl,de
        ld a,h
        ld (HDR+19),a           ; blocks of 256
        ld hl,0
        ld (HDR+20),hl
        ld (HDR+22),hl
        ld a,(TSPEED)
        ld (HDR+18),a
        ld a,&A5
        ld (HDR),a
        ld hl,msg_rec
        call print_str
        call get_key
        cp K_ESC
        jp z,err_escape
        call tstart
        ld a,63                 ; the header always at speed 0
        ld (TSHORT),a
        ld hl,10000             ; 4 seconds of pilot tone
        call pilot
        ld iy,HDR
        ld h,23
        call wbytes
        ld a,(TSPEED)
        or a
        ld a,63
        jr z,.sp
        ld a,29
.sp:    ld (TSHORT),a
        xor a
        ld (TBLK),a
.blk:   ld a,(TBLK)
        ld hl,HDR+19
        cp (hl)
        jp z,tend
        ld a,2
        call tprog              ; "Saving block 3 of 31"
        call tcount             ; (the last block ends in whatever was there)
        ex de,hl
        ld a,(TTYPE)
        cp 3
        jr z,.vram
        ld de,STRBUF
        ldir
        jr .write
.vram:  call vaddr_r
        ld hl,STRBUF
.vl:    in a,(VDATA)
        ld (hl),a
        cpi
        jp pe,.vl
.write: ld hl,625               ; a quarter of a second of pilot tone
        call pilot
        ld a,&5A
        call wbyte
        ld a,(TBLK)
        call wbyte
        ld iy,STRBUF
        ld h,0
        call wbytes
        ld hl,TBLK
        inc (hl)
        jr .blk

; ---- LOAD "name" [CODE [address] | SCREEN], VERIFY and CAT ----
do_verify:
        ld a,1
        db &FE                  ; CP n: skips the XOR A
do_load:
        xor a
        ld (TOP),a
        call tname
        ld hl,HDR+2
        ld de,WANT
        ld bc,12
        ldir
        ld hl,-1                ; no address of our own
        ld (TDEST),hl
        dec a                   ; (A is still the type)
        jr nz,tfind
        call at_end
        jr z,tfind
        rst RST_EXPR            ; LOAD "x" CODE address
        ld (TDEST),hl
        jr tfind
do_cat: ld a,2
        ld (TOP),a
tfind:  ld hl,msg_play
        call print_str
        call tstart
.find:  ld a,57                 ; (the steps of a bit: CASSETTE.md)
        ld (TTHR),a
        call rrec
        jr nc,.find
        cp &A5
        jr nz,.find             ; a block: we want a header
        ld a,(TOP)
        cp 2
        jr nz,.match
        call thdr               ; CAT: show it and go on
        jr .find
.match: ld a,(HDR+1)
        ld hl,TTYPE
        cp (hl)
        jr nz,.skip
        ld a,(WANT)
        cp ' '
        jr z,.found             ; LOAD "": the first one that comes
        ld hl,WANT
        ld de,HDR+2
        ld b,12
.cmp:   ld a,(de)
        cp (hl)
        jr nz,.skip
        inc hl
        inc de
        djnz .cmp
.found: ld hl,msg_found
        call print_str
        call thdr
        ld hl,(HDR+14)
        ld (TLEFT),hl
        ld a,(TTYPE)
        or a
        jr nz,.addr
        ld de,BASIC_START       ; BASIC: will it fit?
        ld (TDEST),de
        add hl,de
        jr c,.big
        inc h                   ; and 256 bytes to spare
        jr z,.big
        ld de,(HIMEMV)
        ld a,d
        or e
        jr z,.blocks
        sbc hl,de
        jr c,.blocks
.big:   call toff
        jp err_memory
.skip:  ld hl,msg_skip
        call print_str
        call thdr
        jr .find
.addr:  ld hl,(TDEST)
        inc hl
        ld a,h
        or l
        jr nz,.blocks
        ld hl,(HDR+16)          ; where it was saved from
        ld (TDEST),hl
.blocks:
        ld a,(HDR+18)
        or a
        ld a,57
        jr z,.thr
        ld a,26
.thr:   ld (TTHR),a
        xor a
        ld (TBLK),a
.next:  ld a,(TBLK)
        ld hl,HDR+19
        cp (hl)
        jr z,.done
        ld a,(TOP)
        call tprog              ; "Loading block 3 of 31"
.again: call rrec
        jr nc,.bad
        cp &5A
        jr nz,.again
        ld a,(TNUM)
        ld hl,TBLK
        cp (hl)
        jr nz,.again            ; one we have already, or after a spoilt one
        call tput
        ld hl,TBLK
        inc (hl)
        jr .next
.bad:   call newline
        ld hl,msg_block
        call print_str
        ld a,(TBLK)
        inc a
        call tnum
        ld hl,msg_failed
        call print_str
        jr .again               ; and wait for that block to come round
.done:  call tend
        ld a,(TOP)
        ld hl,TTYPE
        or (hl)
        ret nz                  ; VERIFY, CODE and SCREEN: the program goes on
        ld hl,(HDR+14)
        ld de,BASIC_START
        add hl,de
        ld (PROGEND),hl
        call basic_clear
        jp basic_ready

; ---- SPEED 0 / SPEED 1 ----
do_speed:
        ld c,1
        rst RST_EXPR_MAX
        ld (TSPEED),a
        ret

; Read "name" [CODE | SCREEN]: the name at HDR+2, padded with spaces; the
; type (0 BASIC, 1 CODE, 3 SCREEN) in A, HDR+1 and TTYPE.
tname:  ld hl,HDR+2
        ld b,12
.sp:    ld (hl),' '
        inc hl
        djnz .sp
        call eval
        call need_str
        ld a,(STRLEN)
        cp 13
        jr c,.len
        ld a,12
.len:   ld hl,(STRPTR)
        ld de,HDR+2
        or a
        jr z,.type
        ld c,a
        ld b,0
        ldir
.type:  ld c,0
        ld a,T_CODE
        rst RST_ACCEPT
        jr nz,.scr
        inc c
.scr:   ld a,T_SCREEN
        rst RST_ACCEPT
        jr nz,.set
        ld c,3
.set:   ld a,c
        ld (HDR+1),a
        ld (TTYPE),a
        ret

; Show a header: BASIC "NAME" (and for CAT the length), then a new line.
thdr:   ld a,(HDR+1)
        ld hl,ttypes
        call tpick
        call print_str
        ld a,'"'
        call print_char
        ld hl,HDR+13            ; the name without the spaces after it
        ld b,12
.end:   ld a,(hl)
        cp ' '
        jr nz,.name
        dec hl
        djnz .end
.name:  ld hl,HDR+2
        inc b
        jr .go
.c:     ld a,(hl)
        call outc
        inc hl
.go:    djnz .c
        ld a,'"'
        call print_char
        ld a,(TOP)
        cp 2
        jp nz,newline
        ld a,' '
        call print_char
        ld hl,(HDR+14)
        call print_uint
        jp newline

; "Loading 3 of 31", printed over itself at the start of the line: short
; enough for the 21 characters of MODE 3. Not for a SCREEN, which would
; get the words in its picture. A: 0 Loading, 1 Verifying, 2 Saving.
tprog:  ld hl,TTYPE
        bit 1,(hl)
        ret nz
        ld hl,twords
        call tpick
        xor a
        ld (CURX),a
        call print_str
        ld a,' '
        call outc
        ld a,(TBLK)
        inc a
        call tnum
        ld hl,msg_of
        call print_str
        ld a,(HDR+19)
tnum:   ld l,a
        ld h,0
        jp print_uint

; BC = the bytes of this block (256, or what is left), DE = where they go
; or come from. Moves TDEST and TLEFT on.
tcount: ld hl,(TLEFT)
        ld bc,256
        or a
        sbc hl,bc
        jr nc,.full
        add hl,bc
        ld b,h
        ld c,l
        ld hl,0
.full:  ld (TLEFT),hl
        ld de,(TDEST)
        ld hl,256
        add hl,de
        ld (TDEST),hl
        ret

; A block has come in at STRBUF: store it, or (VERIFY) compare it.
tput:   call tcount
        ld hl,STRBUF
        ld a,(TTYPE)
        cp 3
        jr z,.vram
        ld a,(TOP)
        or a
        jr nz,.cmp
        ldir
        ret
.cmp:   ld a,(de)
        cp (hl)
        jr nz,tdiff
        inc de
        cpi
        jp pe,.cmp
        ret
.vram:  ld a,(TOP)
        or a
        ret nz                  ; VERIFY of a SCREEN: the checksums only
        ex de,hl
        call vaddr_w
        ex de,hl
.vw:    ld a,(hl)
        out (VDATA),a
        cpi
        jp pe,.vw
        ret
tdiff:  call toff
        ld a,E_VERIFY
        jp error

; The motor on, the interrupts off.
tstart: di
        ld a,2
        out (TAPE),a
        ret

; The end: a new line, then toff.
tend:   call newline
; The motor off, the border as it was, the interrupts on again.
toff:   xor a
        out (TAPE),a
        ld a,(BORDERV)
        ld c,a
        ld a,R_BORDER
        call set_reg
        ei
        ret

; ESC (the key, or a tap on RESET) stops the tape. CAT ends that way.
tesc:   ld a,1
        out (KBD),a
        in a,(KBD)
        bit 5,a
        jr z,.stop
        ld a,(ESCFLAG)
        or a
        ret z
.stop:  call toff
        jp err_escape

; ---- writing ----
; Flip the signal and wait: 59 + 13 x B T-states in all. E is the value for
; port &40 (motor on); the border shows it.
half:   ld a,e
        xor 1
        ld e,a
        out (TAPE),a
        out (VVAL),a
.w:     djnz .w
        ret

; HL half waves of pilot tone (1440 T each), the sync, and the checksum
; started again.
pilot:  ld a,R_BORDER
        out (VREG),a
        ld e,&0A                ; border colours 10 and 11 while saving
        xor a
        ld (TXOR),a
.p:     ld b,104
        call half
        dec hl
        ld a,h
        or l
        jr nz,.p
        ld b,26                 ; sync: 400 T, then 600 T
        call half
        ld b,42
        jr half

; Write H bytes (0 = 256) from IY, then the checksum, then one more edge:
; without it the last half wave would last until whatever comes next.
wbytes: ld a,(iy+0)
        inc iy
        call wbyte
        dec h
        jr nz,wbytes
        ld a,(TXOR)
        call wbyte
        ld b,63
        jr half
; Write the byte A, highest bit first: a short full wave for 0, a long one
; for 1. Keeps the checksum.
wbyte:  ld d,a
        ld a,(TXOR)
        xor d
        ld (TXOR),a
        ld l,8
.bit:   ld a,(TSHORT)
        sla d
        jr nc,.z
        add a,a
.z:     ld c,a
        ld b,a
        call half
        ld b,c
        call half
        dec l
        jr nz,.bit
        ret

; ---- reading ----
; Wait for the signal to change: B counts on, a step every 45 T-states.
; Carry set when it changed (the border shows it), no carry when B ran out.
edge:   inc b
        ret z
        in a,(TAPE)
        and &80
        cp c
        jr z,edge
        ld c,a
        ld a,e
        xor d
        ld e,a
        out (VVAL),a
        scf
        ret

; Wait for a pilot tone (256 half waves of about 29 steps) and its sync.
; Silence: look again, and see whether ESC is down.
rsync:  ld a,R_BORDER
        out (VREG),a
        ld de,&0704             ; pilot: green and violet
        ld h,0
.p:     ld b,0
        call edge
        jr nc,.quiet
        ld a,b
        sub 22
        cp 18
        jr nc,rsync
        inc h
        jr nz,.p
.s:     ld b,0
        call edge               ; the sync: a half wave of about 8 steps
        jr nc,.quiet
        ld a,b
        cp 16
        jr nc,.s
        ld b,0
        call edge               ; and its second half
        ld de,&0405             ; the data: turquoise and blue
        ret
.quiet: call tesc
        jr rsync

; Read a record: a header into HDR (A = &A5), or a block into STRBUF
; (A = &5A, its number in TNUM). No carry if it was spoilt.
rrec:   ld (TSP),sp
        call rsync
        xor a
        ld (TXOR),a
        call rbyte
        ld iy,HDR+1
        ld l,23
        cp &A5
        jr z,.hdr
        cp &5A
        jr nz,tfail
        call rbyte
        ld (TNUM),a
        ld iy,STRBUF
        ld l,0
        call rbytes
        call rbyte              ; the checksum
        ld a,&5A
        jr .check
.hdr:   ld (HDR),a
        call rbytes
        ld a,&A5
.check: ld hl,TXOR
        inc (hl)
        dec (hl)
        jr nz,tfail
        scf
        ret

; Read L bytes (0 = 256) to IY.
rbytes: call rbyte
        ld (iy+0),a
        inc iy
        dec l
        jr nz,rbytes
        ret

; Read a byte into A, and keep the checksum.
rbyte:  ld h,1
.bit:   ld b,0
        call edge
        jr nc,tfail
        call edge
        jr nc,tfail
        ld a,(TTHR)
        cp b                    ; carry: a long wave, a 1
        rl h
        jr nc,.bit
        ld a,(TXOR)
        xor h
        ld (TXOR),a
        ld a,h
        ret
; A spoilt record: back to whoever called rrec, with no carry.
tfail:  ld sp,(TSP)
        or a
        ret

msg_rec:   db "Press REC and PLAY, then any key",K_RET,0
msg_play:  db "Press PLAY on tape",K_RET,0
msg_found: db "Found ",0
msg_skip:  db "Skipping ",0
msg_block: db "Block ",0
msg_failed: db " failed. Rewind and PLAY",K_RET,0
msg_of:    db " of ",0
twords:    db "Loading",0,"Verifying",0,"Saving",0
ttypes:    db "BASIC ",0,"CODE ",0,0,"SCREEN ",0

; ===========================================================================
;  Procedures and functions (phase 3)
;
;  A parameter or a LOCAL keeps the old value of its variable on the
;  control stack, in an F_LOCAL frame, and ENDPROC or the end of the FN puts
;  it back: the variables are global, but their values are lent out.
;  The first call of a PROC or FN goes through the program for its DEF and
;  keeps where it is among the variables, under the token and the name (a
;  name no variable can have). RUN, CLEAR and editing forget it again.
; ===========================================================================

; ---- PROC name[(arguments)] ----
do_proc:
        call get_name
        ld a,F_PROC
        call push_frame         ; where to come back: put right below
        push hl
        ld c,T_PROC
        push ix
        call find_def           ; HL = the DEF line, IX = after its name
        pop de
        push hl
        call bind               ; IX = the body, DE = after the arguments
        pop hl
        ex (sp),hl              ; HL = the frame, (SP) = the DEF line
        inc hl
        ld (hl),e
        inc hl
        ld (hl),d
        pop hl
        ld (CURLINE),hl
        jp jumped

; ---- ENDPROC ----
do_endproc:
        ld a,F_PROC
        call cs_find
        jp nz,err_noproc
        ex de,hl
        push de
        call restore_to         ; the parameters and LOCALs get their values back
        pop hl
        call frame_resume
        jp cs_drop

; ---- LOCAL name[,name...] ----
do_local:
        ld a,F_PROC
        call cs_find
        jp nz,err_noproc
.next:  call simple_var
        ld a,(NTYPE)
        push hl
        push af
        call make_local
        pop af
        pop hl
        call clear_var          ; a LOCAL starts at 0 or ""
        ld a,','
        rst RST_ACCEPT
        jr z,.next
        ret

; ---- FN name[(arguments)], in an expression ----
fn_call:
        inc ix
        call get_name
        ld hl,(CURLINE)
        push hl
        ld hl,(CSP)
        push hl                 ; the control stack as it was
        ld c,T_FN
        push ix
        call find_def
        pop de
        push hl
        call bind
        pop hl
        ld (CURLINE),hl         ; an error in the FN is in its DEF line
        push de
        ld a,'='
        rst RST_EXPECT
        call eval
        pop ix
        pop de
        push hl
        call restore_to
        pop hl
        pop de
        ld (CURLINE),de
        ret

; Find DEF PROC or DEF FN (token C) with the name in NAMEBUF.
; HL = its line and IX = just after the name.
find_def:
        call def_name
        push bc
        call find_var
        pop bc
        push hl
        call def_back
        pop hl
        jr nz,.scan
        ld e,(hl)               ; found before: [line][after the name]
        inc hl
        ld d,(hl)
        inc hl
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        push hl
        pop ix
        ex de,hl
        ret
.scan:  ld hl,BASIC_START
.line:  ld a,(hl)
        or a
        jp z,err_nodef
        push hl
        inc hl
        inc hl
        inc hl
        push hl
        pop ix
        rst RST_SKIPSP
        cp T_DEF
        jr nz,.next
        inc ix
        rst RST_SKIPSP
        cp c
        jr nz,.next
        inc ix
        rst RST_SKIPSP
        ld hl,NAMEBUF
        ld a,(NAMELEN)
        ld b,a
.cmp:   ld a,(ix+0)
        cp (hl)
        jr nz,.next
        inc ix
        inc hl
        djnz .cmp
        dec hl
        ld a,(hl)
        cp '('
        jr z,.found
        ld a,(ix+0)             ; the name must end here
        call isletter
        jr c,.next
        call isdigit
        jr c,.next
        cp '$'
        jr z,.next
        cp '%'
        jr z,.next
        cp '('
        jr z,.next
.found: pop hl
        push hl                 ; keep it among the variables
        push ix
        call def_name
        ld bc,4
        call new_var
        pop de
        pop bc
        ld (hl),c
        inc hl
        ld (hl),b
        inc hl
        ld (hl),e
        inc hl
        ld (hl),d
        push de
        push bc
        call def_back
        pop hl
        pop ix
        ret
.next:  pop hl
        ld e,(hl)
        ld d,0
        add hl,de
        jr .line

; Put the token C in front of the name in NAMEBUF, and take it off again.
def_name:
        push bc
        ld a,(NAMELEN)
        ld c,a
        ld b,0
        inc a
        ld (NAMELEN),a
        ld hl,NAMEBUF-1
        add hl,bc
        ld d,h
        ld e,l
        inc de
        lddr
        pop bc
        ld a,c
        ld (NAMEBUF),a
        ret
def_back:
        push af
        push bc
        ld a,(NAMELEN)
        dec a
        ld (NAMELEN),a
        ld c,a
        ld b,0
        ld hl,NAMEBUF+1
        ld de,NAMEBUF
        ldir
        pop bc
        pop af
        ret

; Give the parameters of a DEF their values. IX = the DEF just after the
; name, DE = the call just after the name (both past the '(' if there is
; one). Gives IX = the DEF after its ')' and DE = the call after its ')'.
; First every parameter lends out its value, then all the arguments are
; worked out (so PROC a(n-1) sees the old n), then they are given out.
bind:
        ld hl,NAMEBUF-1
        ld a,(NAMELEN)
        add a,l
        ld l,a
        jr nc,.nc
        inc h
.nc:    ld a,(hl)
        cp '('
        ret nz                  ; no arguments
        push de
        ld c,0                  ; C counts (accept uses B)
.lend:  push bc
        call simple_var
        ld a,(NTYPE)
        call make_local
        pop bc
        inc c
        ld a,','
        rst RST_ACCEPT
        jr z,.lend
        call close_bracket
        ex (sp),ix              ; IX = the call, (SP) = the body
        ld hl,(CSP)
        push hl                 ; the frame of the last parameter
        push bc
        jr .first
.arg:   ld a,','
        rst RST_ACCEPT
        jp nz,err_args
.first: push bc
        call eval
        ld a,(VTYPE)
        cp 2
        jr z,.str
        call to_float
        call push_fa
        jr .kept
.str:   call str_push
.kept:  pop bc
        dec c
        jr nz,.arg
        ld a,')'
        rst RST_ACCEPT
        jp nz,err_args
        pop bc
        pop hl
.give:  push bc
        push hl
        ld hl,(CSP)
        ld a,(hl)
        cp F_STR
        jr z,.pops
        call pop_fa
        ld a,1
        ld (VTYPE),a
        jr .popped
.pops:  call str_pop
.popped:
        pop hl
        push hl
        inc hl
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        ld a,(hl)               ; DE = the variable, A = its type
        push af
        push de
        ex de,hl
        call clear_var          ; a string must not grow into its old text
        pop de
        pop af
        call store_typed
        pop hl
        ld de,9                 ; the parameter before it
        add hl,de
        pop bc
        dec c
        jr nz,.give
        push ix
        pop de
        pop ix
        ret

; Lend out the variable at HL of type A: keep its value in an F_LOCAL frame.
make_local:
        push hl
        push af
        ld bc,9
        call cs_alloc
        pop af
        pop de
        ld (hl),F_LOCAL
        inc hl
        ld (hl),e
        inc hl
        ld (hl),d
        inc hl
        ld (hl),a
        inc hl
        ex de,hl
        ld bc,5
        ldir
        ret

; Clear the variable at HL of type A: 0, or an empty string.
clear_var:
        call tsize
.clr:   ld (hl),0
        inc hl
        djnz .clr
        ret

; B = the bytes a value of type A takes.
tsize:  ld b,2
        or a
        ret z
        ld b,4
        cp 2
        ret z
        ld b,5
        ret

; Give back the lent values in the frames from the top of the control stack
; down to the frame at DE, which stays. HL, FA and the strings are kept.
restore_to:
        push hl
        ld hl,(CSP)
.loop:  ld a,l
        cp e
        jr nz,.go
        ld a,h
        cp d
        jr z,.done
.go:    ld a,(hl)
        cp F_LOCAL
        jr nz,.skip
        push de
        push hl
        inc hl
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        ld a,(hl)
        inc hl
        call tsize
        ld c,b
        ld b,0
        ldir
        pop hl
        pop de
.skip:  push de
        call frame_size
        add hl,de
        pop de
        jr .loop
.done:  ld (CSP),hl
        pop hl
        ret

; ===========================================================================
;  The control stack
; ===========================================================================

; Room for a frame of BC bytes. HL = the frame.
cs_alloc:
        ld hl,(CSP)
        or a
        sbc hl,bc
        push hl
        ld de,(VAREND)
        or a
        sbc hl,de
        jp c,err_memory
        ld de,64
        sbc hl,de
        jp c,err_memory
        pop hl
        ld (CSP),hl
        ret

; Find the nearest frame of type A. Other frames are passed over (the
; loops inside a subroutine end at its RETURN), but a GOSUB frame ends the
; search unless that is the type wanted. HL = the frame and Z if found.
cs_find:
        ld c,a
        ld hl,(CSP)
.loop:  call cs_at_bottom
        jr z,.none
        ld a,(hl)
        cp c
        ret z
        call barrier
        jr z,.none
        call frame_size
        add hl,de
        jr .loop
.none:  or 1
        ret

; Find the FOR frame of variable DE (0: the nearest FOR). Z if found.
cs_find_for:
        ld hl,(CSP)
.loop:  call cs_at_bottom
        jr z,.none
        ld a,(hl)
        call barrier
        jr z,.none
        cp F_FOR
        jr nz,.next
        ld a,d
        or e
        ret z                   ; any FOR will do
        push hl
        ld bc,5
        add hl,bc
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        or a
        sbc hl,de
        pop hl
        ret z
.next:  push de
        call frame_size
        add hl,de
        pop de
        jr .loop
.none:  or 1
        ret

; Z if HL is the bottom of the control stack (HIMEM).
cs_at_bottom:
        push de
        ld de,(HIMEMV)
        ld a,l
        cp e
        jr nz,.no
        ld a,h
        cp d
.no:    pop de
        ret

; Z if a frame of type A ends a search: a GOSUB or a PROC.
barrier:
        cp F_GOSUB
        ret z
        cp F_PROC
        ret

; DE = the size of the frame at HL.
frame_size:
        ld a,(hl)
        ld de,18
        cp F_FOR
        ret z
        ld de,9
        cp F_LOCAL
        ret z
        ld de,6
        cp F_NUM
        ret z
        cp F_STR
        jr nz,.five
        inc hl
        ld e,(hl)
        dec hl
        ld d,0
        inc de
        inc de
        ret
.five:  ld de,5
        ret

; Drop the frame at HL and everything above it.
cs_drop:
        call frame_size
        add hl,de
        ld (CSP),hl
        ret

; Carry on where the frame at HL was made; the frames above it go.
; HL is kept.
frame_resume:
        ld (CSP),hl
        push hl
        inc hl
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        push de
        pop ix
        ld e,(hl)
        inc hl
        ld d,(hl)
        ld (CURLINE),de
        pop hl
        jp jumped

; ===========================================================================
;  Variables
; ===========================================================================

; Read a name at IX into NAMEBUF, with its % and ( if there.
; Carry set if it is an array (the '(' has been taken).
get_name:
        rst RST_SKIPSP
        call isletter
        jp nc,err_mistake
        ld hl,NAMEBUF
        ld b,0
.loop:  ld a,(ix+0)
        call isletter
        jr c,.take
        call isdigit
        jr nc,.end
.take:  ld (hl),a
        inc hl
        inc ix
        inc b
        ld a,b
        cp MAXNAME
        jp nc,err_mistake
        jr .loop
.end:   ld c,1                  ; a number
        cp '%'
        jr nz,.notpct
        ld c,0                  ; a whole number
        jr .mark
.notpct:
        cp '$'
        jr nz,.nomark
        ld c,2                  ; a string
.mark:  ld (hl),a
        inc hl
        inc ix
        inc b
        ld a,(ix+0)
.nomark:
        push af
        ld a,c
        ld (NTYPE),a
        pop af
        cp '('
        jr nz,.plain
        ld (hl),a
        inc ix
        inc b
        ld a,b
        ld (NAMELEN),a
        scf
        ret
.plain: ld a,b
        ld (NAMELEN),a
        or a
        ret

; Look up the name in NAMEBUF. HL = its data and Z, or NZ.
find_var:
        ld hl,(PROGEND)
.loop:  ld de,(VAREND)
        push hl
        or a
        sbc hl,de
        pop hl
        jr z,.none
        ld a,(NAMELEN)
        cp (hl)
        jr nz,.skip
        push hl
        inc hl
        ld de,NAMEBUF
        ld b,a
.cmp:   ld a,(de)
        cp (hl)
        jr nz,.diff
        inc hl
        inc de
        djnz .cmp
        pop de
        inc hl
        inc hl
        xor a                   ; Z
        ret
.diff:  pop hl
.skip:  ld c,(hl)
        ld b,0
        add hl,bc
        inc hl
        ld c,(hl)
        inc hl
        ld b,(hl)
        inc hl
        add hl,bc
        jr .loop
.none:  or 1
        ret

; Make the variable named in NAMEBUF with BC bytes of data, all 0.
; HL = the data.
new_var:
        push bc
        ld hl,(VAREND)
        ld a,(NAMELEN)
        ld e,a
        ld d,0
        add hl,de
        inc hl
        inc hl
        inc hl
        add hl,bc
        jp c,err_memory
        call check_room
        ld de,(VAREND)
        ld (VAREND),hl
        ex de,hl                ; HL = the new variable
        ld a,(NAMELEN)
        ld (hl),a
        inc hl
        ex de,hl
        ld hl,NAMEBUF
        ld c,a
        ld b,0
        ldir
        ex de,hl
        pop bc
        ld (hl),c
        inc hl
        ld (hl),b
        inc hl
        push hl
.zero:  ld a,b
        or c
        jr z,.done
        ld (hl),0
        inc hl
        dec bc
        jr .zero
.done:  pop hl
        ret

; The address of a variable to give a value; a new one is made.
var_for_write:
        call get_name
        jr c,array_elem
var_named:
        call find_var
        ret z
        call type_size
        ld c,a
        ld b,0
        jr new_var

; A variable that is not an array, to give a value. HL = its data.
simple_var:
        call get_name
        jp c,err_mistake
        jr var_named

; A = the bytes a value of type NTYPE takes: 2, 5 or 4.
type_size:
        ld a,(NTYPE)
        or a
        ld a,2
        ret z
        ld a,(NTYPE)
        dec a
        ld a,5
        ret z
        ld a,4
        ret

; The address of a variable to read.
var_for_read:
        call get_name
        jr c,array_elem
        call find_var
        ret z
        jp err_novar

; The address of an array element; the name and '(' have been read.
array_elem:
        ld a,(NTYPE)
        push af
        call find_var
        jp nz,err_novar
        push hl                 ; the array
        rst RST_EXPR
        pop de
        push de
        push hl                 ; first subscript
        ex de,hl
        inc hl
        ld c,(hl)
        inc hl
        ld b,(hl)               ; BC = first size
        ex de,hl
        or a
        sbc hl,bc
        jp nc,err_subscript
        pop hl
        pop de
        push de
        push hl
        ld a,(de)
        cp 2
        jr nz,.one
        ld a,','
        rst RST_EXPECT
        rst RST_EXPR
        ex de,hl                ; DE = second subscript
        pop hl
        ex (sp),hl              ; HL = the array, (SP) = first subscript
        push hl
        inc hl
        inc hl
        inc hl
        ld c,(hl)
        inc hl
        ld b,(hl)               ; BC = second size
        ld h,d
        ld l,e
        or a
        sbc hl,bc
        jp nc,err_subscript
        pop hl
        ex (sp),hl              ; HL = first subscript, (SP) = the array
        push de
        ld d,b
        ld e,c
        ld b,h
        ld c,l
        call mul16              ; HL = first * second size
        pop de
        add hl,de
        jr .addr
.one:   pop hl
.addr:  call close_bracket
        pop de                  ; the array
        pop af
        ld (NTYPE),a
        push de
        call type_size
        ld d,h
        ld e,l
        add hl,hl               ; x 2
        cp 2
        jr z,.sized
        add hl,hl               ; x 4
        cp 4
        jr z,.sized
        add hl,de               ; x 5
.sized: pop de
        ld a,(de)               ; past the sizes
        inc de
        add a,a
        add a,e
        ld e,a
        adc a,d
        sub e
        ld d,a
        add hl,de
        ret

; ---- DIM name(size[,size])[,...] ----
do_dim: call skipsp
        push ix                 ; where the name is
        call get_name
        jp nc,err_mistake
        call find_var
        jp z,err_baddim
        call dim_size
        push hl                 ; first size
        ld hl,1
        ld c,1
        ld a,','
        rst RST_ACCEPT
        jr nz,.one
        call dim_size
        ld c,2
.one:   push hl                 ; second size (1 if there is none)
        push bc                 ; C = dimensions
        call close_bracket
        ld hl,6
        add hl,sp
        ld e,(hl)
        inc hl
        ld d,(hl)               ; DE = where the name is
        push ix
        push de
        pop ix
        call get_name           ; again: the sizes may have used NAMEBUF
        pop ix
        ld hl,4
        add hl,sp
        ld c,(hl)
        inc hl
        ld b,(hl)               ; BC = first size
        ld hl,2
        add hl,sp
        ld e,(hl)
        inc hl
        ld d,(hl)               ; DE = second size
        call mul16              ; DE:HL = elements
        ld a,d
        or e
        jp nz,err_memory
        call type_size
        ld b,h
        ld c,l
        ld e,a
        ld d,0
        call mul16              ; DE:HL = bytes
        ld a,d
        or e
        jp nz,err_memory
        pop bc
        push bc
        ld a,c
        add a,a
        inc a                   ; dimensions and sizes
        ld e,a
        ld d,0
        add hl,de
        jp c,err_memory
        ld b,h
        ld c,l
        call new_var
        pop bc                  ; C = dimensions
        pop de                  ; second size
        ld (hl),c
        inc hl
        ex (sp),hl              ; HL = first size, (SP) = the array
        ex de,hl                ; DE = first, HL = second
        ex (sp),hl              ; HL = the array, (SP) = second
        ld (hl),e
        inc hl
        ld (hl),d
        inc hl
        pop de
        ld a,c
        cp 2
        jr nz,.next
        ld (hl),e
        inc hl
        ld (hl),d
.next:  pop hl                  ; where the name was
        ld a,','
        rst RST_ACCEPT
        jp z,do_dim
        ret

; A size for DIM: n + 1.
dim_size:
        rst RST_EXPR
        bit 7,h
        jp nz,err_baddim
        inc hl
        ret

; ===========================================================================
;  Expressions. What an expression gives is in VTYPE:
;    0  a whole number, in HL
;    1  a number with a point, in FA (see float.asm)
;    2  a string: STRLEN characters at STRPTR
;  Priority, lowest first: OR EOR / AND / = <> < > <= >= / + - /
;  * / DIV MOD / unary - + NOT
; ===========================================================================

; An expression that must be a whole number: HL. Numbers are cut to it.
expr:   call eval
to_int: ld a,(VTYPE)
        or a
        ret z
        dec a
        jp nz,err_type
        push de
        call fa_to_int
        pop de
        xor a
        ld (VTYPE),a
        ret

; Make the value a number in FA.
to_float:
        ld a,(VTYPE)
        dec a
        ret z
        jp p,err_type
        call fa_from_int
        ld a,1
        ld (VTYPE),a
        ret

need_str:
        ld a,(VTYPE)
        cp 2
        ret z
        jp err_type

need_num:
        ld a,(VTYPE)
        cp 2
        ret nz
        jp err_type

; A condition for IF, UNTIL and WHILE: HL is 0 for false.
cond:   call eval
        ld a,(VTYPE)
        or a
        ret z
        dec a
        jp nz,err_type
        ld hl,0
        ld a,(FA+5)
        or a
        ret z
        dec hl
        ret

; An expression of any kind.
eval:   ld hl,-STACKLOW
        add hl,sp
        jp nc,err_complex       ; too deep for the machine stack
        call expr_and
.loop:  call skipsp
        cp T_OR
        jr z,.or
        cp T_EOR
        ret nz
        inc ix
        call to_int
        push hl
        call expr_and
        call to_int
        pop de
        ld a,h
        xor d
        ld h,a
        ld a,l
        xor e
        ld l,a
        jr .loop
.or:    inc ix
        call to_int
        push hl
        call expr_and
        call to_int
        pop de
        ld a,h
        or d
        ld h,a
        ld a,l
        or e
        ld l,a
        jr .loop

expr_and:
        call expr_cmp
.loop:  call skipsp
        cp T_AND
        ret nz
        inc ix
        call to_int
        push hl
        call expr_cmp
        call to_int
        pop de
        ld a,h
        and d
        ld h,a
        ld a,l
        and e
        ld l,a
        jr .loop

; Keep the left side of an operator while the right side is worked out.
; A whole number stays in HL (the caller pushes it); a number or a string
; goes onto the control stack.
save_left:
        ld a,(VTYPE)
        or a
        ret z
        dec a
        jp nz,str_push
        jp push_fa

; Bring both sides together. A = the type of the left side, DE = its whole
; number. Gives A = 0: two whole numbers, DE left and HL right; A = 1: two
; numbers, FA left and FB right; A = 2: two strings, the left one on the
; control stack and the right one at STRPTR.
prep:   ld b,a
        ld a,(VTYPE)
        cp 2
        jr z,.rstr
        ld c,a
        ld a,b
        cp 2
        jp z,err_type
        or c
        ret z
        ld a,c
        or a
        jr nz,.rflt
        push bc
        push de
        call fa_from_int        ; the right side
        pop de
        pop bc
.rflt:  push bc
        push de
        call fb_from_fa
        pop hl
        pop bc
        ld a,b
        or a
        jr nz,.lflt
        call fa_from_int        ; the left side
        jr .both
.lflt:  call pop_fa
.both:  ld a,1
        ld (VTYPE),a
        ret
.rstr:  ld a,b
        cp 2
        jp nz,err_type
        ret

; FA = DE and FB = HL, from whole numbers.
ints_to_fa_fb:
        push de
        call fa_from_int
        call fb_from_fa
        pop hl
        call fa_from_int
        ld a,1
        ld (VTYPE),a
        ret

; Comparisons give TRUE (-1) or FALSE (0). C holds what makes it true:
; bit 0 less, bit 1 equal, bit 2 greater.
expr_cmp:
        call expr_add
.loop:  call skipsp
        ld c,2
        cp '='
        jr z,.op1
        ld c,1
        cp '<'
        jr z,.op
        ld c,4
        cp '>'
        ret nz
.op:    inc ix
        ld a,(ix+0)
        cp '='
        jr z,.eq
        cp '>'
        jr nz,.go
        ld a,c
        cp 1
        jr nz,.go
        ld c,5                  ; <>
        jr .op1
.eq:    ld a,c
        or 2
        ld c,a
.op1:   inc ix
.go:    push bc
        call save_left
        push hl
        ld a,(VTYPE)
        push af
        call expr_add
        pop af
        pop de
        call prep
        or a
        jr nz,.notint
        call cmp_signed         ; DE (left) with HL (right)
        ld a,2
        jr z,.got
        ld a,1
        jr c,.got
        ld a,4
        jr .got
.notint:
        dec a
        jr nz,.str
        call fcmp
        jr .got
.str:   call str_cmp
.got:   pop bc
        and c
        ld hl,0
        jr z,.res
        dec hl
.res:   xor a
        ld (VTYPE),a
        jr .loop

expr_add:
        call expr_mul
.loop:  call skipsp
        cp '+'
        jr z,.go
        cp '-'
        ret nz
.go:    inc ix
        push af                 ; the operator
        call save_left
        push hl
        ld a,(VTYPE)
        push af
        call expr_mul
        pop af
        pop de
        call prep
        pop bc                  ; B = the operator
        or a
        jr z,.int
        dec a
        jr z,.float
        ld a,b                  ; strings: only +
        cp '+'
        jp nz,err_type
        call str_concat
        jr .loop
.int:   push de
        push hl
        ld a,b
        cp '+'
        jr nz,.isub
        or a
        adc hl,de
        jr .ichk
.isub:  ex de,hl
        or a
        sbc hl,de
.ichk:  jp pe,.over
        pop de
        pop de
        jr .loop
.over:  pop hl                  ; too big for a whole number: again with
        pop de                  ; a point
        push bc
        call ints_to_fa_fb
        pop bc
.float: ld a,b
        cp '+'
        jr z,.fadd
        call fsub
        jr .loop
.fadd:  call fadd
        jr .loop

expr_mul:
        call expr_unary
.loop:  call skipsp
        cp '*'
        jr z,.go
        cp '/'
        jr z,.go
        cp T_DIV
        jr z,.idiv
        cp T_MOD
        ret nz
.idiv:  inc ix                  ; DIV and MOD: whole numbers
        push af
        call to_int
        push hl
        call expr_unary
        call to_int
        pop de
        call sdiv
        pop af
        cp T_MOD
        jr nz,.loop
        ex de,hl                ; the remainder
        jr .loop
.go:    inc ix
        push af
        call save_left
        push hl
        ld a,(VTYPE)
        push af
        call expr_unary
        pop af
        pop de
        call prep
        pop bc                  ; B = the operator
        cp 2
        jp z,err_type
        ld c,a
        ld a,b
        cp '/'
        jr z,.fdiv
        ld a,c
        or a
        jr nz,.fmul
        push de                 ; whole * whole: whole if it fits
        push hl
        ld a,d
        xor h
        push af                 ; the sign
        call abs_hl
        ex de,hl
        call abs_hl
        ld b,h
        ld c,l
        call mul16              ; DE:HL = |left| * |right|
        pop af
        ld b,a
        ld a,d
        or e
        jr nz,.ibig
        bit 7,b
        jr z,.ipos
        ld a,h                  ; below 0: up to 32768
        cp &80
        jr c,.ineg
        jr nz,.ibig
        ld a,l
        or a
        jr nz,.ibig
.ineg:  call neg_hl
        jr .idone
.ipos:  bit 7,h
        jr nz,.ibig
.idone: pop de
        pop de
        jp .loop
.ibig:  pop hl
        pop de
        call ints_to_fa_fb
.fmul:  call fmul
        jp .loop
.fdiv:  ld a,c
        or a
        call z,ints_to_fa_fb
        call fdiv
        jp .loop

expr_unary:
        rst RST_SKIPSP
        cp '-'
        jr z,.neg
        cp '+'
        jr z,.plus
        cp T_NOT
        jr nz,factor
        inc ix
        call expr_unary
        call to_int
        ld a,h
        cpl
        ld h,a
        ld a,l
        cpl
        ld l,a
        ret
.plus:  inc ix
        call expr_unary
        jp need_num
.neg:   inc ix
        call expr_unary
; The value the other way round.
neg_val:
        ld a,(VTYPE)
        or a
        jr nz,.f
        ld a,h
        cp &80
        jp nz,neg_hl
        ld a,l
        or a
        jp nz,neg_hl
        call fa_from_int        ; -32768 turned round is not whole
        ld a,1
        ld (VTYPE),a
        jp fa_neg
.f:     dec a
        jp nz,err_type
        jp fa_neg

factor: call skipsp
        call isdigit
        jp c,read_number
        cp '.'
        jp z,read_number
        cp '&'
        jr z,.hex
        cp '('
        jr z,.brack
        cp '"'
        jr z,.str
        ld b,a
        xor a
        ld (VTYPE),a
        ld a,b
        cp T_FIRSTFN
        jp nc,.fn
        cp T_TIME
        jr z,.time
        cp T_KEY
        jp z,fn_key
        cp T_FN
        jp z,fn_call
        cp T_TILE
        jp z,fn_tile
        call isletter
        jp nc,err_mistake
        call var_for_read
        ld a,(NTYPE)
        ld (VTYPE),a
        or a
        jr z,.int
        dec a
        jp z,fa_load
        ld e,(hl)               ; a string: [address][room][length]
        inc hl
        ld d,(hl)
        inc hl
        inc hl
        ld a,(hl)
        ld (STRLEN),a
        ld (STRPTR),de
        ret
.int:   ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        ret
.hex:   inc ix
        xor a
        ld (VTYPE),a
        ld a,(ix+0)
        call hexval
        jp c,err_mistake
        call read_hex
        jp c,err_toobig
        ret
.brack: inc ix
        call eval
        jp close_bracket
.str:   inc ix                  ; the text in the program is the string
        ld (STRPTR),ix
        ld c,0
.slen:  ld a,(ix+0)
        or a
        jr z,.send
        inc ix
        cp '"'
        jr z,.send
        inc c
        jr .slen
.send:  ld a,c
        ld (STRLEN),a
        ld a,2
        ld (VTYPE),a
        ret
.time:  inc ix
        di
        ld hl,(FRAMES)
        ei
        ret
.fn:    inc ix
        sub T_FIRSTFN
        add a,a
        ld l,a
        ld h,0
        ld de,fn_table
        add hl,de
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        jp (hl)

fn_table:
        dw fn_peek, fn_dpeek, fn_vpeek, fn_in           ; D0
        dw fn_usr, fn_rnd, fn_abs, fn_sgn               ; D4
        dw fn_int, fn_sqr, fn_sin, fn_cos               ; D8
        dw fn_tan, fn_atn, fn_log, fn_exp               ; DC
        dw fn_pi, fn_len, fn_asc, fn_val                ; E0
        dw fn_chrs, fn_strs, fn_hexs, fn_lefts          ; E4
        dw fn_mids, fn_rights, fn_strings, fn_instr     ; E8
        dw fn_uppers, fn_inkeys, fn_get, fn_stick       ; EC
        dw fn_fire, fn_hit, fn_point, err_mistake       ; F0 TAB
        dw err_mistake, err_mistake, err_mistake, err_mistake ; F4 NOT AND OR EOR
        dw err_mistake, err_mistake, fn_true, fn_false  ; F8 MOD DIV TRUE FALSE

; (a whole number)
paren:  ld a,'('
        rst RST_EXPECT
        rst RST_EXPR
        jp close_bracket
; (anything)
paren_val:
        ld a,'('
        rst RST_EXPECT
        call eval
        jp close_bracket
; (a number) in FA
paren_float:
        call paren_val
        jp to_float
; (a string)
paren_str:
        call paren_val
        jp need_str

fn_peek:
        call paren
        ld l,(hl)
        ld h,0
        ret
fn_dpeek:
        call paren
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        ret
fn_vpeek:
        call paren
        call vaddr_r
        in a,(VDATA)
        ld l,a
        ld h,0
        ret
fn_in:  call paren
        ld b,h
        ld c,l
        in l,(c)
        ld h,0
        ret
fn_usr: call paren
        push ix
        call .go
        pop ix
        xor a
        ld (VTYPE),a
        ret
.go:    jp (hl)                 ; machine code ends with RET, a value in HL

fn_abs: call paren_val
        call need_num
        ld a,(VTYPE)
        or a
        jr nz,.f
        bit 7,h
        ret z
        jp neg_val
.f:     xor a
        ld (FA+6),a
        ret
abs_hl: bit 7,h
        ret z
neg_hl: xor a
        sub l
        ld l,a
        sbc a,a
        sub h
        ld h,a
        ret

fn_sgn: call paren_val
        call need_num
        ld a,(VTYPE)
        or a
        jr z,.int
        ld hl,0
        ld a,(FA+5)
        or a
        jr z,.done
        ld a,(FA+6)
        or 1
        ld h,a
.int:   ld a,h
        or l
        jr z,.done
        bit 7,h
        ld hl,1
        jr z,.done
        ld hl,-1
.done:  xor a
        ld (VTYPE),a
        ret

fn_int: call paren_val
        call need_num
        ld a,(VTYPE)
        or a
        ret z
        jp fa_floor

fn_sqr: call paren_float
        jp fa_sqr
fn_sin: call paren_float
        jp fa_sin
fn_cos: call paren_float
        jp fa_cos
fn_tan: call paren_float
        jp fa_tan
fn_atn: call paren_float
        jp fa_atn
fn_log: call paren_float
        jp fa_log
fn_exp: call paren_float
        jp fa_exp
fn_pi:  ld a,1
        ld (VTYPE),a
        ld hl,fp_pi
        jp fa_load

fn_true:
        ld hl,-1
        ret
fn_false:
        ld hl,0
        ret

; RND(1): a number from 0 to 1. RND(n): a whole number from 1 to n.
fn_rnd: call paren
        ld a,h
        or a
        jr nz,.n
        ld a,l
        dec a
        jr nz,.n
        inc a
        ld (VTYPE),a
        jp fa_rnd
.n:     push hl
        call rnd16
        pop de                  ; n
        bit 7,d
        jr nz,.zero
        ld a,d
        or e
        jr z,.zero
        ld b,h
        ld c,l
        call mul16              ; DE = random * n / 65536
        ex de,hl
        inc hl
        ret
.zero:  ld hl,0
        ret

; HL = the next random number: a 16 bit xorshift.
rnd16:  ld hl,(RNDSEED)
        ld a,h
        or l
        jr nz,.go
        inc hl
.go:    ld a,h
        rra
        ld a,l
        rra
        xor h
        ld h,a
        ld a,l
        rra
        ld a,h
        rra
        xor l
        ld l,a
        xor h
        ld h,a
        ld (RNDSEED),hl
        ret

; GET: wait for a key, without a cursor, and give its code.
fn_get: ld a,(ESCFLAG)
        or a
        jp nz,err_escape
        call pop_key
        jr c,.got
        halt
        jr fn_get
.got:   ld l,a
        ld h,0
        ret

; KEY(n): TRUE while key n of the matrix (row * 8 + column) is down.
fn_key: inc ix
        call paren
        ld a,h
        or a
        jp nz,err_badvalue
        ld a,l
        cp 80
        jp nc,err_badvalue
        ld b,a
        and 7
        ld c,a
        ld a,b
        rrca
        rrca
        rrca
        and 15
        ld e,a
        ld d,0
        ld hl,KEYMAP
        add hl,de
        ld a,(hl)
        inc c
.bit:   dec c
        jr z,.test
        rrca
        jr .bit
.test:  rrca
        ld hl,0
        ret nc
        dec hl
        ret

; Joystick n (1 or 2) in A, 1 = pressed: bit 0 up, 1 down, 2 left,
; 3 right, 4 fire 1, 5 fire 2.
joystick:
        call paren
        ld a,h
        or a
        jp nz,err_badvalue
        ld a,l
        dec a
        cp 2
        jp nc,err_badvalue
        add a,14                ; AY register 14 or 15
        di
        out (AYSEL),a
        in a,(AYDAT)
        ei
        cpl
        ret
fn_stick:
        call joystick
        and 15
        ld l,a
        ld h,0
        ret
fn_fire:
        call joystick
        and 16
        ld hl,0
        ret z
        dec hl
        ret

; ---- string functions ----

fn_len: call paren_str
        ld a,(STRLEN)
        ld l,a
        ld h,0
        xor a
        ld (VTYPE),a
        ret

; ASC(a$): the code of the first character; 0 for "".
fn_asc: call paren_str
        ld hl,0
        ld a,(STRLEN)
        or a
        jr z,.done
        ld hl,(STRPTR)
        ld l,(hl)
        ld h,0
.done:  xor a
        ld (VTYPE),a
        ret

; VAL(a$): the number at the start of a$, or 0.
fn_val: call paren_str
        call str_to_buf
        ld a,(STRLEN)
        ld e,a
        ld d,0
        ld hl,STRBUF
        add hl,de
        ld (hl),0               ; (STRBUF has room for 256)
        push ix
        ld ix,STRBUF
        call str_to_num
        pop ix
        ret nc
        ld hl,0
        xor a
        ld (VTYPE),a
        ret

fn_chrs:
        call paren
        ld a,l
        ld (STRBUF),a
        ld a,1
; The string is the first A characters of STRBUF.
str_buf:
        ld (STRLEN),a
        ld hl,STRBUF
        ld (STRPTR),hl
        ld a,2
        ld (VTYPE),a
        ret

fn_strs:
        call paren_float
        call fa_to_str
        ld a,2
        ld (VTYPE),a
        ret

; HEX$(n): n in hexadecimal, without 0s in front.
fn_hexs:
        call paren
        ld de,STRBUF
        ld b,4
.dig:   xor a
        add hl,hl
        rla
        add hl,hl
        rla
        add hl,hl
        rla
        add hl,hl
        rla
        or a
        jr nz,.put
        ld a,e
        cp STRBUF & 255         ; nothing yet?
        jr nz,.put0
        ld a,b
        dec a
        jr nz,.skip             ; a 0 in front
.put0:  xor a
.put:   add a,'0'
        cp '9'+1
        jr c,.wr
        add a,7
.wr:    ld (de),a
        inc de
.skip:  djnz .dig
        ld a,e
        sub STRBUF & 255
        jr str_buf

; '(' a string ',' : the string is kept on the control stack.
str_first:
        ld a,'('
        rst RST_EXPECT
        call eval
        call need_str
        jp str_push

; A length after a comma: 0 to 255 (more counts as 255). A = it.
comma_len:
        call comma_expr
len_hl: bit 7,h
        jp nz,err_badvalue
        ld a,h
        or a
        ld a,l
        ret z
        ld a,255
        ret

; '(' a$ ',' n ')': a$ to STRBUF, A = n.
str_arg_n:
        call str_first
        call comma_len
        push af
        call close_bracket
        call str_pop
        pop af
        ret

fn_lefts:
        call str_arg_n
        ld hl,STRLEN
        cp (hl)
        ret nc
        ld (hl),a
        ret

fn_rights:
        call str_arg_n
        ld hl,STRLEN
        cp (hl)
        ret nc
        ld b,a
        ld a,(hl)
        sub b                   ; characters to pass over
        ld (hl),b
        ld e,a
        ld d,0
        ld hl,(STRPTR)
        add hl,de
        ld (STRPTR),hl
        ret

; MID$(a$,start[,n])
fn_mids:
        call str_first
        call comma_len
        or a
        jp z,err_badvalue
        push af                 ; start
        ld a,','
        rst RST_ACCEPT
        ld a,255
        jr nz,.nolen
        rst RST_EXPR
        call len_hl
.nolen: push af                 ; n
        call close_bracket
        call str_pop
        pop bc                  ; B = n
        pop af                  ; A = start
        ld hl,STRLEN
        dec a                   ; characters to pass over
        cp (hl)
        jr c,.in
        ld (hl),0               ; start is past the end: ""
        ret
.in:    ld c,a
        ld a,(hl)
        sub c
        cp b
        jr c,.len
        ld a,b
.len:   ld (hl),a
        ld e,c
        ld d,0
        ld hl,(STRPTR)
        add hl,de
        ld (STRPTR),hl
        ret

; STRING$(n,a$): a$ n times.
fn_strings:
        ld a,'('
        rst RST_EXPECT
        rst RST_EXPR
        call len_hl
        push af
        ld a,','
        rst RST_EXPECT
        call eval
        call need_str
        call close_bracket
        pop bc                  ; B = n
        ld a,(STRLEN)
        ld e,a
        ld d,0
        ld hl,0
        ld a,b
        or a
        jr z,.set
.mul:   add hl,de
        djnz .mul
        ld a,h
        or a
        jp nz,err_strlong
        push hl
        call str_to_buf
        pop hl                  ; L = the length in all
        ld a,(STRLEN)
        ld e,a
        ld d,0
        ld a,l
        sub e
        jr z,.set               ; once: done
        ld c,a
        ld b,0
        push hl
        ld hl,STRBUF
        add hl,de
        ex de,hl
        ld hl,STRBUF
        ldir                    ; the copy copies itself on
        pop hl
.set:   ld a,l
        jp str_buf

; INSTR(a$,b$): where b$ is in a$ (1 is the first character), or 0.
fn_instr:
        call str_first
        ld a,','
        rst RST_EXPECT
        call eval
        call need_str
        call close_bracket
        ld hl,(CSP)
        inc hl
        ld b,(hl)               ; the length of a$
        inc hl
        ld a,(STRLEN)
        ld c,a                  ; the length of b$
        ld de,1
        or a
        jr z,.found             ; "" is at the start
.try:   ld a,b
        cp c
        jr c,.none              ; less is left than b$ is long
        push bc
        push de
        push hl
        ld de,(STRPTR)
        ld b,c
.cmp:   ld a,(de)
        cp (hl)
        jr nz,.no
        inc hl
        inc de
        djnz .cmp
        pop hl
        pop de
        pop bc
        jr .found
.no:    pop hl
        pop de
        pop bc
        inc hl
        inc de
        dec b
        jr .try
.none:  ld de,0
.found: push de
        ld hl,(CSP)
        call cs_drop
        pop hl
        xor a
        ld (VTYPE),a
        ret

fn_uppers:
        call paren_str
        call str_to_buf
        ld a,(STRLEN)
        or a
        ret z
        ld b,a
        ld hl,STRBUF
.loop:  ld a,(hl)
        cp 'a'
        jr c,.next
        cp 'z'+1
        jr nc,.next
        sub 32
        ld (hl),a
.next:  inc hl
        djnz .loop
        ret

; INKEY$: the key pressed, or "" if there is none. It does not wait.
fn_inkeys:
        call pop_key
        ld b,0
        jr nc,.none
        ld (STRBUF),a
        inc b
.none:  ld a,b
        jp str_buf

; Compare DE (left) with HL (right), signed: Z if equal, carry if less.
cmp_signed:
        ld a,d
        xor &80
        ld d,a
        ld a,h
        xor &80
        ld h,a
        ex de,hl
        or a
        sbc hl,de
        ret

; DE:HL = BC * DE (unsigned)
mul16:  ld hl,0
        ld a,16
.loop:  add hl,hl
        rl e
        rl d
        jr nc,.next
        add hl,bc
        jr nc,.next
        inc de
.next:  dec a
        jr nz,.loop
        ret

; HL = DE / HL and DE = the remainder, signed. The remainder has the
; sign of DE, as on the BBC.
sdiv:   ld a,h
        or l
        jp z,err_divzero
        ld a,d
        xor h
        push af                 ; the sign of the quotient
        ld a,d
        push af                 ; the sign of the remainder
        call abs_hl
        ex de,hl
        call abs_hl             ; HL = |left|, DE = |right|
        call div16
        pop af
        bit 7,a
        jr z,.quot
        ex de,hl
        call neg_hl
        ex de,hl
.quot:  pop af
        bit 7,a
        ret z
        jp neg_hl

; HL = HL / DE and DE = the remainder (unsigned)
div16:  ld a,h
        ld c,l
        ld hl,0
        ld b,16
.loop:  sla c
        rla
        adc hl,hl
        jr c,.over
        or a
        sbc hl,de
        jr nc,.set
        add hl,de
        djnz .loop
        jr .done
.over:  or a
        sbc hl,de
.set:   inc c
        djnz .loop
.done:  ex de,hl
        ld h,a
        ld l,c
        ret

; Print HL as a signed number.
print_int:
        bit 7,h
        jr z,print_uint
        ld a,'-'
        call outc
        call neg_hl
; Print HL as an unsigned number.
print_uint:
        ld b,0                  ; 1 once a digit has been printed
        ld de,10000
        call .digit
        ld de,1000
        call .digit
        ld de,100
        call .digit
        ld de,10
        call .digit
        ld a,l
        add a,'0'
        jp outc
.digit: ld c,'0'
.sub:   or a
        sbc hl,de
        jr c,.got
        inc c
        jr .sub
.got:   add hl,de
        ld a,c
        cp '0'
        jr nz,.print
        bit 0,b
        ret z
.print: ld b,1
        jp outc

; An expression that must be 0 to C. A = L = its value.
expr_max:
        push bc
        rst RST_EXPR
        pop bc
        ld a,h
        or a
        jp nz,err_badvalue
        ld a,c
        cp l
        jp c,err_badvalue
        ld a,l
        ret

; The same after a comma.
comma_max:
        push bc
        ld a,','
        rst RST_EXPECT
        pop bc
        jr expr_max

; An expression after a comma.
comma_expr:
        ld a,','
        rst RST_EXPECT
        jp expr

; ===========================================================================
;  Input and output
; ===========================================================================

; ---- PRINT items, with ; , and TAB(n) ----
do_print:
        xor a
        ld (PRFLAG),a
.item:  call at_end
        jr z,.end
        cp ';'
        jr z,.semi
        cp ','
        jr z,.comma
        cp T_TAB
        jr z,.tab
        call eval
        call print_val
.done:  xor a
        ld (PRFLAG),a
        jr .item
.semi:  inc ix
.sep:   ld a,1
        ld (PRFLAG),a
        jr .item
.comma: inc ix                  ; on to the next column of 10
.zone:  ld a,' '
        call outc
        ld a,(CURX)
        or a
        jr z,.sep
        cp 10
        jr z,.sep
        cp 20
        jr z,.sep
        cp 30
        jr nz,.zone
        jr .sep
.tab:   inc ix
        call paren
        ld a,l
        ld hl,TCOLS
.mod:   cp (hl)
        jr c,.col
        sub (hl)
        jr .mod
.col:   ld c,a
        ld a,(CURX)
        cp c
        jr z,.done
        jr c,.sp
        push bc
        call newline
        pop bc
        ld a,c
        or a
        jr z,.done
.sp:    ld a,' '
        call outc
        ld a,(CURX)
        cp c
        jr nz,.sp
        jr .done
.end:   ld a,(PRFLAG)
        or a
        ret nz
        jp newline

; Print the value just worked out.
print_val:
        ld a,(VTYPE)
        or a
        jp z,print_int
        dec a
        call z,fa_to_str
; Print the string at STRPTR.
print_strval:
        ld a,(STRLEN)
        or a
        ret z
        ld b,a
        ld hl,(STRPTR)
.loop:  ld a,(hl)
        inc hl
        call outc
        djnz .loop
        ret

; Print a string up to its closing quote; IX goes past it.
print_text:
        ld a,(ix+0)
        or a
        ret z
        inc ix
        cp '"'
        ret z
        call outc
        jr print_text

; ---- INPUT ["prompt";|,] var[,var...] ----
do_input:
        ld c,1                  ; 1: ask with "? "
        rst RST_SKIPSP
        cp '"'
        jr nz,.var
        inc ix
        call print_text
        rst RST_SKIPSP
        cp ';'
        jr z,.sep
        cp ','
        jp nz,err_mistake
        ld c,0
.sep:   inc ix
.var:   push bc
        call var_for_write
        pop bc
        ld a,(NTYPE)
        ld b,a
.ask:   push hl                 ; the variable
        push bc                 ; B = its type, C = 1 to ask with "? "
        bit 0,c
        jr z,.read
        ld a,'?'
        call outc
        ld a,' '
        call outc
.read:  ld a,INBUF_LEN
        ld (RLMAX),a
        ld hl,INBUF
        call read_line
        ld a,(ESCFLAG)
        or a
        jp nz,err_escape
        pop bc
        push bc
        ld a,b
        cp 2
        jr nz,.num
        ld hl,INBUF             ; a string: all of the line
        ld (STRPTR),hl
        ld c,0
.len:   ld a,(hl)
        or a
        jr z,.lend
        inc hl
        inc c
        jr .len
.lend:  ld a,c
        ld (STRLEN),a
        ld a,2
        ld (VTYPE),a
        jr .store
.num:   push ix
        ld ix,INBUF
        call str_to_num
        jr c,.bad
        rst RST_SKIPSP
        or a
        jr nz,.bad
        pop ix
.store: pop bc
        pop de
        push bc
        ld a,b
        call store_typed
        pop bc
        ld a,','
        rst RST_ACCEPT
        jr z,.var
        ret
.bad:   pop ix
        ld hl,number_please
        call print_str
        pop bc
        pop hl
        ld c,1
        jr .ask

number_please: db "Number please",K_RET,0

; ---- READ var[,var...] ----
do_read:
        call var_for_write
        push hl                 ; the variable
        ld a,(NTYPE)
        push af                 ; its type
        ld hl,(DATAPTR)
        ld a,h
        or l
        call z,find_data
        pop af
        push af
        push ix                 ; the READ
        push hl
        pop ix                  ; the item
        cp 2
        jr z,.str
        call str_to_num
        jp c,err_mistake
        jr .next
.str:   call data_str
.next:  call skipsp
        or a
        jr z,.last
        cp ','
        jp nz,err_mistake
        inc ix
        ld (DATAPTR),ix
        jr .store
.last:  push hl                 ; this DATA line is used up
        ld hl,(DATALINE)
        ld e,(hl)
        ld d,0
        add hl,de
        ld (DATALINE),hl
        ld hl,0
        ld (DATAPTR),hl
        pop hl
.store: pop ix
        pop af
        pop de
        call store_typed
        ld a,','
        rst RST_ACCEPT
        jr z,do_read
        ret

; A string from DATA at IX: up to a comma, or in quotes.
data_str:
        rst RST_SKIPSP
        cp '"'
        jr z,.quoted
        ld (STRPTR),ix
        ld c,0
.raw:   ld a,(ix+0)
        or a
        jr z,.end
        cp ','
        jr z,.end
        inc ix
        inc c
        jr .raw
.quoted:
        inc ix
        ld (STRPTR),ix
        ld c,0
.q:     ld a,(ix+0)
        or a
        jr z,.end
        inc ix
        cp '"'
        jr z,.end
        inc c
        jr .q
.end:   ld a,c
        ld (STRLEN),a
        ld a,2
        ld (VTYPE),a
        ret

; HL = the text after the next DATA, from line DATALINE on.
find_data:
        ld hl,(DATALINE)
        ld a,h
        or l
        jr nz,.line
        ld hl,BASIC_START
.line:  ld a,(hl)
        or a
        jp z,err_nodata
        ld (DATALINE),hl
        push hl
        inc hl
        inc hl
        inc hl
.scan:  ld a,(hl)
        or a
        jr z,.notf
        inc hl
        cp T_DATA
        jr z,.found
        cp T_REM
        jr z,.notf
        cp 39
        jr z,.notf
        cp '"'
        jr nz,.scan
.str:   ld a,(hl)
        or a
        jr z,.notf
        inc hl
        cp '"'
        jr nz,.str
        jr .scan
.found: pop de
        ret
.notf:  pop hl
        ld e,(hl)
        ld d,0
        add hl,de
        jr .line

; ---- RESTORE [line] ----
do_restore:
        ld hl,0
        ld (DATAPTR),hl
        ld (DATALINE),hl
        call at_end
        ret z
        rst RST_EXPR
        call need_line
        ld (DATALINE),hl
        ret

; ---- WAIT frames ----
do_wait:
        rst RST_EXPR
.frame: ld a,h
        or l
        ret z
        ld a,(FRAMES)
        ld c,a
.halt:  ld a,(ESCFLAG)
        or a
        jp nz,err_escape
        halt
        ld a,(FRAMES)
        cp c
        jr z,.halt
        dec hl
        jr .frame

; ===========================================================================
;  Strings
; ===========================================================================

; Keep the string at STRPTR on the control stack: [F_STR][length][text].
str_push:
        ld a,(STRLEN)
        ld c,a
        ld b,0
        inc bc
        inc bc
        call cs_alloc
        ld (hl),F_STR
        inc hl
        ld a,(STRLEN)
        ld (hl),a
        inc hl
        ex de,hl
        ld hl,(STRPTR)
        ld c,a
        ld b,0
        or a
        ret z
        ldir
        ret

; Take the kept string back, into STRBUF.
str_pop:
        ld hl,(CSP)
        inc hl
        ld a,(hl)
        ld (STRLEN),a
        inc hl
        ld de,STRBUF
        ld (STRPTR),de
        ld c,a
        ld b,0
        or a
        jr z,.drop
        ldir
.drop:  ld a,2
        ld (VTYPE),a
        ld hl,(CSP)
        jp cs_drop

; Move the string at STRPTR to STRBUF.
str_to_buf:
        ld a,(STRLEN)
        ld c,a
        ld b,0
        ld hl,(STRPTR)
        ld de,STRBUF
        ld (STRPTR),de
        or a
        ret z
        ldir                    ; (it is never below STRBUF and in it)
        ret

; The kept string + the string at STRPTR, in STRBUF.
str_concat:
        ld hl,(CSP)
        inc hl
        ld b,(hl)               ; the length of the left one
        ld a,(STRLEN)
        add a,b
        jp c,err_strlong
        push af                 ; the length of both
        ld e,b
        ld d,0
        ld hl,STRBUF
        add hl,de
        ex de,hl                ; DE = where the right one goes
        ld hl,(STRPTR)
        ld a,(STRLEN)
        ld c,a
        ld b,0
        or a
        jr z,.left
        push hl
        or a
        sbc hl,de
        pop hl
        jr nc,.fwd              ; it moves down (or not at all): forwards
        add hl,bc               ; it moves up: from the end
        dec hl
        ex de,hl
        add hl,bc
        dec hl
        ex de,hl
        lddr
        jr .left
.fwd:   ldir
.left:  ld hl,(CSP)
        inc hl
        ld c,(hl)
        ld b,0
        inc hl
        ld de,STRBUF
        ld a,c
        or a
        jr z,.done
        ldir
.done:  pop af
        ld (STRLEN),a
        ld hl,STRBUF
        ld (STRPTR),hl
        ld hl,(CSP)
        jp cs_drop

; Compare the kept string with the string at STRPTR: A = 1 if the kept
; one is less, 2 if they are the same, 4 if it is greater.
str_cmp:
        ld hl,(CSP)
        inc hl
        ld b,(hl)
        inc hl
        ld a,(STRLEN)
        ld c,a
        ld de,(STRPTR)
.loop:  ld a,b
        or a
        jr z,.lend
        ld a,c
        or a
        jr z,.greater
        ld a,(de)
        cp (hl)
        jr nz,.diff
        inc hl
        inc de
        dec b
        dec c
        jr .loop
.lend:  ld a,c
        or a
        ld a,2
        jr z,.done
.less:  ld a,1
        jr .done
.diff:  jr nc,.less
.greater:
        ld a,4
.done:  push af
        ld hl,(CSP)
        call cs_drop
        pop af
        ret

; Give the string variable at HL ([address][room][length]) the string
; at STRPTR.
str_assign:
        ld a,(STRLEN)
        or a
        jr z,.set
        inc hl
        inc hl
        cp (hl)                 ; room enough?
        dec hl
        dec hl
        jr z,.fits
        jr c,.fits
        push hl
        ld a,(STRLEN)           ; the room to make: 8 more than now
        add a,8
        jr nc,.room
        ld a,255
.room:  ld c,a
        ld b,0
        ld e,(hl)
        inc hl
        ld d,(hl)               ; DE = the text now
        inc hl
        ld a,(hl)               ; its room
        or a
        jr z,.new
        push hl
        ld l,a
        ld h,0
        add hl,de               ; the end of its block
        push de
        ld de,(VAREND)
        or a
        sbc hl,de
        pop de
        pop hl
        jr nz,.new
        push bc                 ; the last block: it can just grow
        ex de,hl
        add hl,bc
        call check_room
        ld (VAREND),hl
        or a
        sbc hl,bc
        dec hl
        ld (hl),b
        dec hl
        ld (hl),c               ; the block's new length
        inc hl
        inc hl
        ex de,hl
        pop bc
        jr .made
.new:   push bc                 ; a new block at the end
        ld hl,(VAREND)
        push hl
        add hl,bc
        inc hl
        inc hl
        inc hl
        call check_room
        ld (VAREND),hl
        pop hl
        ld (hl),0
        inc hl
        ld (hl),c
        inc hl
        ld (hl),b
        inc hl
        ex de,hl                ; DE = the text
        pop bc
.made:  pop hl                  ; the variable
        ld (hl),e
        inc hl
        ld (hl),d
        inc hl
        ld (hl),c
        dec hl
        dec hl
.fits:  push hl
        ld e,(hl)
        inc hl
        ld d,(hl)
        ld a,(STRLEN)
        ld c,a
        ld b,0
        ld hl,(STRPTR)
        ldir
        pop hl
.set:   inc hl
        inc hl
        inc hl
        ld a,(STRLEN)
        ld (hl),a
        ret

; ===========================================================================
;  Memory and machine code
; ===========================================================================

; Two expressions: HL = the first, DE = the second.
two_args:
        rst RST_EXPR
        push hl
        call comma_expr
        ex de,hl
        pop hl
        ret

do_poke:
        call two_args
        ld (hl),e
        ret
do_dpoke:
        call two_args
        ld (hl),e
        inc hl
        ld (hl),d
        ret
do_vpoke:
        call two_args
        call vaddr_w
        ld a,e
        out (VDATA),a
        ret
do_out: call two_args
        ld b,h
        ld c,l
        out (c),e
        ret
do_call:
        rst RST_EXPR
        push ix
        call .go
        pop ix
        ret
.go:    jp (hl)

; ===========================================================================
;  Screen and colour
; ===========================================================================


; ---- MODE n ----
do_mode:
        ld c,3
        rst RST_EXPR_MAX
        jp set_mode

; ---- COLOUR fg[,bg] ----
do_colour:
        ld c,15
        rst RST_EXPR_MAX
        ld c,a
        ld a,(ATTR)
        and &F0
        or c
        ld (ATTR),a
        ld a,','
        rst RST_ACCEPT
        ret nz
        ld c,15
        rst RST_EXPR_MAX
        rlca
        rlca
        rlca
        rlca
        ld c,a
        ld a,(ATTR)
        and 15
        or c
        ld (ATTR),a
        ret

; ---- BORDER k ----
do_border:
        ld c,15
        rst RST_EXPR_MAX
        ld (BORDERV),a          ; kept for after the tape
        ld c,a
        ld a,R_BORDER
        jp set_reg

; ---- PALETTE r,k  or  PALETTE r,red,green,blue (0-3 each) ----
do_palette:
        ld c,15
        rst RST_EXPR_MAX
        push af                 ; the register
        ld c,63
        call comma_max
        ld a,','
        rst RST_ACCEPT
        jr nz,.set
        ld a,l                  ; red
        cp 4
        jp nc,err_badvalue
        rlca
        rlca
        push af
        ld c,3
        rst RST_EXPR_MAX     ; green
        pop bc
        or b
        rlca
        rlca
        push af
        ld c,3
        call comma_max          ; blue
        pop bc
        or b
        ld l,a
.set:   pop af
        ld e,a
        ld d,0
        ld a,l
        ld hl,PALBASE
        add hl,de
        ld (hl),a
        ld c,a
        ld a,e
        add a,R_PAL
        jp set_reg

; ===========================================================================
;  BAND: colour changes on lines of the picture, made by the interrupt
;
;  The table holds [line][register][colour] per band, sorted by line and
;  ended by &FF. The line interrupt comes at the end of a line, and by the
;  time the colour is set the next line is already on its way: so for a
;  band on line L the interrupt is asked for line L-2. Bands on lines 0
;  and 1 are set in the frame interrupt.
; ===========================================================================
BAND_EARLY equ 2
BAND_WAIT equ 5                 ; 16 T a turn: with the rest, one line

do_band:
        rst RST_SKIPSP
        cp T_CLEAR
        jr z,.clear
        cp T_ON
        jp z,.on
        cp T_OFF
        jp z,.off
        ld c,191
        rst RST_EXPR_MAX
        ld (LNUM),a
        ld c,15
        call comma_max
        ld (LNUM+1),a
        ld c,63
        call comma_max
        ld c,a                  ; C = colour
        ld a,(LNUM)
        ld d,a                  ; D = line
        ld a,(LNUM+1)
        ld e,a                  ; E = register
        ld hl,BANDTAB
        ld b,0                  ; bands on this line so far
.find:  ld a,(hl)
        cp d
        jr z,.same
        jr nc,.insert           ; a later line, or the end (&FF)
        inc hl
        inc hl
        inc hl
        jr .find
.same:  inc hl
        ld a,(hl)
        cp e
        jr z,.replace
        inc b
        inc hl
        inc hl
        jr .find
.replace:
        inc hl
        ld (hl),c
        ret
.insert:
        ld a,b
        cp 2
        jp nc,err_bands
        ld a,(BANDN)
        cp MAXBANDS
        jp nc,err_bands
        push de
        push bc
        push hl                 ; the place
        ld b,a
        add a,a
        add a,b
        ld e,a
        ld d,0
        ld hl,BANDTAB
        add hl,de               ; HL = the end mark
        pop de
        push de
        push hl
        or a
        sbc hl,de
        inc hl
        ld b,h
        ld c,l                  ; BC = bytes from the place to the end mark
        pop hl
        ld d,h
        ld e,l
        inc de
        inc de
        inc de
        di
        lddr                    ; the rest moves up one band
        pop hl
        pop bc
        pop de
        ld (hl),d
        inc hl
        ld (hl),e
        inc hl
        ld (hl),c
        ld hl,BANDN
        inc (hl)
        ei
        ret
.clear: inc ix
        di
        call band_reset
        ei
        jp palette_load
.on:    inc ix
        ld a,1
        ld (BANDON),a
        ld a,(MODEREG)
        or &40                  ; line interrupts on
        ld c,a
        ld a,R_MODE
        jp set_reg
.off:   inc ix
        di
        xor a
        ld (BANDON),a
        ld a,(MODEREG)
        and &BF
        ld c,a
        ld a,R_MODE
        call set_reg
        ei
        jp palette_load

; An empty band table.
band_reset:
        xor a
        ld (BANDN),a
        dec a
        ld (BANDTAB),a
        ret

; Frame interrupt: the palette as PALETTE left it, the bands of lines 0
; and 1, and the line interrupt for the first band after them.
band_frame:
        ld hl,PALBASE
        ld b,16
        ld c,R_PAL
.pal:   ld a,c
        out (VREG),a
        ld a,(hl)
        out (VVAL),a
        inc hl
        inc c
        djnz .pal
        ld hl,BANDTAB
.early: ld a,(hl)
        cp BAND_EARLY
        jr nc,band_next
        call band_apply
        jr .early

; Line interrupt: the bands of the line coming up.
band_line:
        ld hl,(BANDPTR)
        ld a,(hl)
        cp &FF
        ret z
        ld b,a
.same:  call band_apply
        ld a,(hl)
        cp b
        jr z,.same
        dec a                   ; the next band on the very next line?
        cp b
        jr nz,band_next
        inc b                   ; then there is no time to ask for it:
        ld a,BAND_WAIT          ; wait here one line (224 T) and set it
.wait:  dec a
        jr nz,.wait
        jr .same
; HL = the next band: ask for the line interrupt before it.
band_next:
        ld (BANDPTR),hl
        ld a,(hl)
        cp &FF
        jr z,.set
        sub BAND_EARLY
.set:   ld c,a
        ld a,R_LINE
        out (VREG),a
        ld a,c
        out (VVAL),a
        ret

; Set the register of the band at HL; HL = the next band.
band_apply:
        inc hl
        ld a,(hl)
        add a,R_PAL
        out (VREG),a
        inc hl
        ld a,(hl)
        out (VVAL),a
        inc hl
        ret

; ===========================================================================
;  Sound: a queue of 4 notes per channel, played by the frame interrupt.
;  A note: [period lo][period hi, bit 7 = noise][volume][frames]
; ===========================================================================

; ---- SOUND ch,period,volume,frames  /  SOUND OFF ----
do_sound:
        ld a,T_OFF
        rst RST_ACCEPT
        jr z,sound_off
        ld c,2
        rst RST_EXPR_MAX
        push af                 ; channel
        call comma_expr
        ld a,h
        cp 16
        jp nc,err_badvalue      ; the AY has 12 bits
        push hl
note_rest:
        ld c,16
        call comma_max
        push af                 ; volume (16: the envelope)
        ld c,255
        call comma_max
        ld e,a                  ; frames
        pop af
        ld d,a
        pop hl
        pop af
        jr queue_note

; ---- NOISE ch,pitch,volume,frames ----
do_noise:
        ld c,2
        rst RST_EXPR_MAX
        push af
        ld c,31
        call comma_max
        ld h,&80
        push hl
        jr note_rest

; ---- BEEP ----
do_beep:
        xor a
        ld hl,100
        ld de,&0F08             ; volume 15, 8 frames
; Queue a note on channel A: HL = period, D = volume, E = frames.
; Waits while the queue is full.
queue_note:
        ld c,a
        ld b,0
.wait:  ld a,(ESCFLAG)
        or a
        jp nz,err_escape
        push hl
        ld hl,SNDN
        add hl,bc
        ld a,(hl)
        pop hl
        cp 4
        jr c,.room
        halt
        jr .wait
.room:  ld b,a
        ld a,c
        add a,a
        add a,a
        add a,b                 ; channel * 4 + notes
        add a,a
        add a,a
        ex de,hl                ; DE = period, H = volume, L = frames
        push hl
        ld hl,SNDQ
        add a,l
        ld l,a
        ld a,h
        adc a,0
        ld h,a
        di
        ld (hl),e
        inc hl
        ld (hl),d
        inc hl
        pop de
        ld (hl),d
        inc hl
        ld (hl),e
        ld b,0
        ld hl,SNDN
        add hl,bc
        inc (hl)
        ei
        ret

sound_off:
        di
        call sound_init
        ei
        ret

; ---- ENVELOPE shape,speed ----
do_envelope:
        ld c,15
        rst RST_EXPR_MAX
        push af
        call comma_expr
        pop af
        di
        ld (ENVSHAPE),a
        ld a,11
        out (AYSEL),a
        ld a,l
        out (AYDAT),a
        ld a,12
        out (AYSEL),a
        ld a,h
        out (AYDAT),a
        ei
        ret

; Frame interrupt: count down the notes, start the next ones.
sound_tick:
        ld c,0
.ch:    ld b,0
        ld hl,SNDDUR
        add hl,bc
        ld a,(hl)
        or a
        jr z,.idle
        dec (hl)
        jr nz,.next
        call snd_pop            ; this note is over
        ld b,0
        ld hl,SNDN
        add hl,bc
        ld a,(hl)
        or a
        jr nz,.start
        call snd_quiet
        jr .next
.idle:  ld hl,SNDN
        add hl,bc
        ld a,(hl)
        or a
        jr z,.next
.start: call snd_start
.next:  inc c
        ld a,c
        cp 3
        jr c,.ch
        ret

; HL = the queue of channel C.
snd_queue:
        ld a,c
        add a,a
        add a,a
        add a,a
        add a,a
        ld l,a
        ld h,0
        push de
        ld de,SNDQ
        add hl,de
        pop de
        ret

; Drop the first note of channel C. BC is kept.
snd_pop:
        push bc
        ld b,0
        ld hl,SNDN
        add hl,bc
        dec (hl)
        call snd_queue
        ld d,h
        ld e,l
        inc hl
        inc hl
        inc hl
        inc hl
        ld bc,12
        ldir
        pop bc
        ret

; Start the first note of channel C. BC is kept.
snd_start:
        push bc
        call snd_queue
        ld e,(hl)
        inc hl
        ld d,(hl)               ; DE = period, bit 15 = noise
        inc hl
        push hl
        ld a,c
        add a,a                 ; the period registers
        out (AYSEL),a
        ld a,e
        out (AYDAT),a
        ld a,c
        add a,a
        inc a
        out (AYSEL),a
        ld a,d
        and 15
        out (AYDAT),a
        ld b,0
        ld hl,mix_bits
        add hl,bc
        ld b,(hl)               ; B = the tone bit
        ld a,b
        rlca
        rlca
        rlca
        ld c,a                  ; C = the noise bit
        bit 7,d
        jr nz,.noise
        ld a,b
        cpl
        ld b,a
        ld a,(MIXER)            ; tone on, noise off
        and b
        or c
        jr .mix
.noise: ld a,6
        out (AYSEL),a
        ld a,e
        and 31
        out (AYDAT),a
        ld a,c
        cpl
        ld c,a
        ld a,(MIXER)            ; noise on, tone off
        or b
        and c
.mix:   ld (MIXER),a
        ld b,a
        ld a,7
        out (AYSEL),a
        ld a,b
        out (AYDAT),a
        pop hl                  ; volume, frames
        pop bc
        push bc
        ld a,c
        add a,8
        out (AYSEL),a
        ld a,(hl)
        inc hl
        cp 16
        jr c,.vol
        ld a,&10                ; the envelope, started again
        out (AYDAT),a
        ld a,13
        out (AYSEL),a
        ld a,(ENVSHAPE)
.vol:   out (AYDAT),a
        ld a,(hl)
        or a
        jr nz,.dur
        inc a
.dur:   ld b,0
        ld hl,SNDDUR
        add hl,bc
        ld (hl),a
        pop bc
        ret

; Silence channel C. BC is kept.
snd_quiet:
        push bc
        ld a,c
        add a,8
        out (AYSEL),a
        xor a
        out (AYDAT),a
        ld b,0
        ld hl,mix_bits
        add hl,bc
        ld a,(hl)
        ld b,a
        rlca
        rlca
        rlca
        or b
        ld b,a
        ld a,(MIXER)
        or b
        ld (MIXER),a
        ld b,a
        ld a,7
        out (AYSEL),a
        ld a,b
        out (AYDAT),a
        pop bc
        ret

mix_bits: db 1,2,4

; ===========================================================================
;  Errors. Each entry loads A and skips the next (as the operand of a
;  LD BC,nn), so they all end up in error.
; ===========================================================================
err_mistake:    ld a,E_MISTAKE
                db &01
err_novar:      ld a,E_NOVAR
                db &01
err_noline:     ld a,E_NOLINE
                db &01
err_memory:     ld a,E_MEMORY
                db &01
err_toobig:     ld a,E_TOOBIG
                db &01
err_divzero:    ld a,E_DIVZERO
                db &01
err_subscript:  ld a,E_SUBSCRIPT
                db &01
err_type:       ld a,E_TYPE
                db &01
err_nofor:      ld a,E_NOFOR
                db &01
err_nogosub:    ld a,E_NOGOSUB
                db &01
err_norepeat:   ld a,E_NOREPEAT
                db &01
err_nowhile:    ld a,E_NOWHILE
                db &01
err_bracket:    ld a,E_BRACKET
                db &01
err_escape:     ld a,E_ESCAPE
                db &01
err_bands:      ld a,E_BANDS
                db &01
err_badvalue:   ld a,E_BADVALUE
                db &01
err_nowend:     ld a,E_NOWEND
                db &01
err_nodata:     ld a,E_NODATA
                db &01
err_stopped:    ld a,E_STOPPED
                db &01
err_baddim:     ld a,E_BADDIM
                db &01
err_strlong:    ld a,E_STRLONG
                db &01
err_complex:    ld a,E_COMPLEX
                db &01
not_yet:        ld a,E_NOTYET
                db &01
err_noproc:     ld a,E_NOPROC
                db &01
err_nodef:      ld a,E_NODEF
                db &01
err_args:       ld a,E_ARGS
error:  ld sp,STACKTOP
        push af
        call cursor_newline
        pop af
        push af
        ld hl,err_msgs
        call tpick
        call print_str
        pop af
        cp E_BANDS
        jr nz,.where
        ld a,(LNUM)             ; the line of the picture
        ld l,a
        ld h,0
        call print_uint
.where: ld hl,(CURLINE)
        ld a,h
        or l
        jr z,.nl
        push hl
        ld hl,in_line
        call print_str
        pop hl
        inc hl
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        call print_uint
.nl:    call newline
        ld hl,(HIMEMV)
        ld (CSP),hl
        xor a
        ld (ESCFLAG),a
        jp basic_ready

err_msgs:
        db "Mistake",0
        db "No such variable",0
        db "No such line",0
        db "Out of memory",0
        db "Number too big",0
        db "Division by zero",0
        db "Subscript out of range",0
        db "Type mismatch",0
        db "NEXT without FOR",0
        db "RETURN without GOSUB",0
        db "UNTIL without REPEAT",0
        db "WEND without WHILE",0
        db "Missing )",0
        db "Escape",0
        db "Too many bands on line ",0
        db "Bad value",0
        db "WHILE without WEND",0
        db "Out of DATA",0
        db "Stopped",0
        db "Bad DIM",0
        db "String too long",0
        db "Too complex",0
        db "Not in this ROM yet",0
        db "Not in a PROC",0
        db "No such PROC or FN",0
        db "Wrong arguments",0
        db "Verify failed",0
in_line: db " in line ",0

; ===========================================================================
;  The keywords: the text with bit 7 on its last letter, then the token.
;  For the short forms with a dot the order counts: P. is PRINT.
; ===========================================================================
keywords:
        strbit7 "PRINT"
        db T_PRINT
        strbit7 "PROC"
        db T_PROC
        strbit7 "PLOT"
        db T_PLOT
        strbit7 "PALETTE"
        db T_PALETTE
        strbit7 "PEEK"
        db T_PEEK
        strbit7 "POKE"
        db T_POKE
        strbit7 "POINT"
        db T_POINT
        strbit7 "PI"
        db T_PI
        strbit7 "GOTO"
        db T_GOTO
        strbit7 "GOSUB"
        db T_GOSUB
        strbit7 "GET"
        db T_GET
        strbit7 "GCOLOUR"
        db T_GCOLOUR
        strbit7 "RUN"
        db T_RUN
        strbit7 "RETURN"
        db T_RETURN
        strbit7 "REPEAT"
        db T_REPEAT
        strbit7 "RESTORE"
        db T_RESTORE
        strbit7 "READ"
        db T_READ
        strbit7 "REM"
        db T_REM
        strbit7 "RND"
        db T_RND
        strbit7 "RIGHT$"
        db T_RIGHTS
        strbit7 "LIST"
        db T_LIST
        strbit7 "LET"
        db T_LET
        strbit7 "LOAD"
        db T_LOAD
        strbit7 "LOCAL"
        db T_LOCAL
        strbit7 "LINE"
        db T_LINE
        strbit7 "LEN"
        db T_LEN
        strbit7 "LEFT$"
        db T_LEFTS
        strbit7 "LOG"
        db T_LOG
        strbit7 "INPUT"
        db T_INPUT
        strbit7 "IF"
        db T_IF
        strbit7 "INT"
        db T_INT
        strbit7 "INKEY$"
        db T_INKEYS
        strbit7 "INSTR"
        db T_INSTR
        strbit7 "IN"
        db T_IN
        strbit7 "THEN"
        db T_THEN
        strbit7 "TO"
        db T_TO
        strbit7 "TILE"
        db T_TILE
        strbit7 "TIME"
        db T_TIME
        strbit7 "TAB"
        db T_TAB
        strbit7 "TAN"
        db T_TAN
        strbit7 "TRUE"
        db T_TRUE
        strbit7 "ELSE"
        db T_ELSE
        strbit7 "END"
        db T_END
        strbit7 "ENDPROC"
        db T_ENDPROC
        strbit7 "ENVELOPE"
        db T_ENVELOPE
        strbit7 "EVERY"
        db T_EVERY
        strbit7 "EOR"
        db T_EOR
        strbit7 "EXP"
        db T_EXP
        strbit7 "FOR"
        db T_FOR
        strbit7 "FN"
        db T_FN
        strbit7 "FIRE"
        db T_FIRE
        strbit7 "FALSE"
        db T_FALSE
        strbit7 "STEP"
        db T_STEP
        strbit7 "STOP"
        db T_STOP
        strbit7 "SOUND"
        db T_SOUND
        strbit7 "SPRITE"
        db T_SPRITE
        strbit7 "SCROLL"
        db T_SCROLL
        strbit7 "SCREEN"
        db T_SCREEN
        strbit7 "SAVE"
        db T_SAVE
        strbit7 "SIZE"
        db T_SIZE
        strbit7 "SPEED"
        db T_SPEED
        strbit7 "STICK"
        db T_STICK
        strbit7 "SGN"
        db T_SGN
        strbit7 "SQR"
        db T_SQR
        strbit7 "SIN"
        db T_SIN
        strbit7 "STR$"
        db T_STRS
        strbit7 "STRING$"
        db T_STRINGS
        strbit7 "NEXT"
        db T_NEXT
        strbit7 "NEW"
        db T_NEW
        strbit7 "NOISE"
        db T_NOISE
        strbit7 "NOT"
        db T_NOT
        strbit7 "UNTIL"
        db T_UNTIL
        strbit7 "UPPER$"
        db T_UPPERS
        strbit7 "USR"
        db T_USR
        strbit7 "WHILE"
        db T_WHILE
        strbit7 "WEND"
        db T_WEND
        strbit7 "WAIT"
        db T_WAIT
        strbit7 "DIM"
        db T_DIM
        strbit7 "DATA"
        db T_DATA
        strbit7 "DEF"
        db T_DEF
        strbit7 "DELETE"
        db T_DELETE
        strbit7 "DRAW"
        db T_DRAW
        strbit7 "DEFTILE"
        db T_DEFTILE
        strbit7 "DPOKE"
        db T_DPOKE
        strbit7 "DPEEK"
        db T_DPEEK
        strbit7 "DIV"
        db T_DIV
        strbit7 "CLS"
        db T_CLS
        strbit7 "COLOUR"
        db T_COLOUR
        strbit7 "CLEAR"
        db T_CLEAR
        strbit7 "CONT"
        db T_CONT
        strbit7 "CIRCLE"
        db T_CIRCLE
        strbit7 "CALL"
        db T_CALL
        strbit7 "CAT"
        db T_CAT
        strbit7 "CODE"
        db T_CODE
        strbit7 "COS"
        db T_COS
        strbit7 "CHR$"
        db T_CHRS
        strbit7 "AUTO"
        db T_AUTO
        strbit7 "AFTER"
        db T_AFTER
        strbit7 "AND"
        db T_AND
        strbit7 "ABS"
        db T_ABS
        strbit7 "ASC"
        db T_ASC
        strbit7 "ATN"
        db T_ATN
        strbit7 "MODE"
        db T_MODE
        strbit7 "MOVE"
        db T_MOVE
        strbit7 "MERGE"
        db T_MERGE
        strbit7 "MID$"
        db T_MIDS
        strbit7 "MOD"
        db T_MOD
        strbit7 "BORDER"
        db T_BORDER
        strbit7 "BAND"
        db T_BAND
        strbit7 "BEEP"
        db T_BEEP
        strbit7 "ON"
        db T_ON
        strbit7 "OFF"
        db T_OFF
        strbit7 "OUT"
        db T_OUT
        strbit7 "OR"
        db T_OR
        strbit7 "VPOKE"
        db T_VPOKE
        strbit7 "VPEEK"
        db T_VPEEK
        strbit7 "VERIFY"
        db T_VERIFY
        strbit7 "VAL"
        db T_VAL
        strbit7 "KEY"
        db T_KEY
        strbit7 "HIMEM"
        db T_HIMEM
        strbit7 "HEX$"
        db T_HEXS
        strbit7 "HIT"
        db T_HIT
        db 0

include "float.asm"
