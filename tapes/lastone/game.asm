; ===========================================================================
;  THE LAST ONE OUT: an adventure for the Albion Aurora
;  The top of the screen is a picture (MODE 3), the rest is text (MODE 0): a
;  line interrupt changes the mode of IRIS on the way down, every frame.
;  The story itself is data: see tools/lastone-story.js. This is the machine
;  that reads it: the words, the rules, the pictures and the music.
; ===========================================================================
VDATA   equ &10
VCTRL   equ &11
VREG    equ &12
VVAL    equ &13
KBD     equ &20
AYREG   equ &30
AYVAL   equ &31
FRAMES  equ &4000               ; the ROM keeps the keyboard for us
KEYBUF  equ &4003
KBHEAD  equ &4013
KBTAIL  equ &4014
ESCFLAG equ &4036
FONT_V  equ &3000
NAMES_V equ &3800
STATUS  equ NAMES_V+9*80        ; under the picture
TEXT_V  equ NAMES_V+10*80
ROWS    equ 14
WIDE    equ 38                  ; characters on a line
PICBUF  equ &1000               ; a picture is unpacked here: in the RAM under the ROM
SYS     equ &00
SHIFTS  equ &4032
V       equ &F000
K_DEL   equ 8
K_RET   equ 13
K_ESC   equ 27
K_UP    equ &1E
HELD    equ 255

        org &5000
start:  di
        ld (oldsp),sp
        ld a,i
        ld (oldi),a
        ld hl,V+8
        ld de,V+9
        ld bc,&0AF0
        ld (hl),0
        ldir
        ld hl,&45ED             ; RESET while the ROM is out: do nothing (RETN)
        ld (&0066),hl           ; (a write always goes to the RAM)
        ld a,1
        ld (romin),a
        call video_init
        ld a,&FD
        ld i,a
        ld hl,interrupt
        ld (&FDFF),hl
        im 2
        ei
main:   call title
        jr c,quit
        call game
        jr main

quit:   di
        call silence
        xor a
        ld (ESCFLAG),a
        ld hl,&4080             ; the palette as BASIC knows it
        ld c,16
.pal:   ld a,c
        out (VREG),a
        ld a,(hl)
        out (VVAL),a
        inc hl
        inc c
        bit 5,c
        jr z,.pal
        ld a,(&402E)
        out (VREG),a
        ld a,(oldi)
        ld i,a
        im 1
        ld sp,(oldsp)
        ei
        ret

; ===========================================================================
;  The interrupt. End of the frame: the picture mode and its palette, the
;  keyboard, the music. Line 69: the text mode and its palette.
; ===========================================================================
interrupt:
        push af
        push bc
        push de
        push hl
        in a,(VCTRL)
        rlca
        jr c,.frame
        xor a                   ; one dark line, while the colours change
        out (VREG),a
        ld a,&60
        out (VVAL),a
        ld hl,textpal
        ld bc,&0511
.t:     ld a,c
        out (VREG),a
        ld a,(hl)
        out (VVAL),a
        inc hl
        inc c
        djnz .t
        xor a
        out (VREG),a
        ld a,&64
        out (VVAL),a
        jr .out
.frame: xor a
        out (VREG),a
        ld a,&67
        out (VVAL),a
        ld a,8
        out (VREG),a
        ld a,69
        out (VVAL),a
        ld hl,(FRAMES)
        inc hl
        ld (FRAMES),hl
        ld a,l
        and 7
        call z,cycle
        ld hl,pal
        ld bc,&1010
.p:     ld a,c
        out (VREG),a
        ld a,(hl)
        out (VVAL),a
        inc hl
        inc c
        djnz .p
        call sound
        ld a,1                  ; the keyboard routine is in the ROM
        call rom_as
        call KB_SCAN
        ld a,(romin)
        call rom_as
.out:   pop hl
        pop de
        pop bc
        pop af
        ei
        reti

; The ROM in (1) or out (0). The lamp of CAPS LOCK is on the same port.
rom_in: ld (romin),a
rom_as: ld b,a
        ld a,(SHIFTS)
        and 8
        rrca
        or b
        out (SYS),a
        ret

; The colours on the screen of the Aurora go round, if there are any.
cycle:  ld a,(glow)
        or a
        ret z
        ld hl,phase
        inc (hl)
        ld a,(hl)
        and 31
        ld e,a
        ld d,0
        ld hl,ring
        add hl,de
        ld a,(glow)
        dec a
        jr nz,.one              ; 2: only the one window, seen from the yard
        ld de,pal+13
        ldi
        inc hl
        inc hl
        inc hl
        ldi
        inc hl
        inc hl
        inc hl
        ldi
        ret
.one:   ld a,(hl)
        ld (pal+15),a
        ret
ring:   db &01,&02,&06,&0A,&0B,&0F,&0E,&0D,&0C,&0C,&08,&09,&1D,&1E,&1B,&17
        db &13,&23,&22,&32,&33,&32,&22,&12,&13,&03,&02,&02,&06,&05,&01,&01
        db &01,&02,&06,&0A,&0B,&0F,&0E,&0D,&0C,&0C
textpal: db &3E,&3C,&2A,&2B,&39  ; 1 text, 2 what you type, 3 the bar, 4 speech, 5

; ===========================================================================
;  Video RAM
; ===========================================================================
setw:   ld a,l
        di
        out (VCTRL),a
        ld a,h
        or &40
        out (VCTRL),a
        ei
        ret
vreg:   ld a,c
        out (VREG),a
        ld a,b
        out (VVAL),a
        ret

video_init:                     ; interrupts are off
        ld bc,0
        call vreg
        in a,(VCTRL)
        ld bc,1                 ; border 0
        call vreg
        ld bc,&3802
        call vreg
        ld bc,&3003
        call vreg
        ld bc,6
        call vreg
        ld bc,7
        call vreg
        ld bc,9
        call vreg
        ld bc,&4508
        call vreg
        ld b,16                 ; everything black
        ld c,16
.b:     push bc
        ld b,0
        call vreg
        pop bc
        inc c
        djnz .b
        ld a,0
        out (VCTRL),a
        ld a,&40
        out (VCTRL),a
        ld bc,&4000             ; empty video RAM
.z:     xor a
        out (VDATA),a
        dec bc
        ld a,b
        or c
        jr nz,.z
        out (VCTRL),a           ; the letters of the ROM, 32 to 127
        ld a,&71
        out (VCTRL),a
        ld iy,FONT_R            ; (seven bytes a letter: the ROM unpacks them)
        ld c,96
.f:     ld b,8
.fr:    call FONT_ROW
        ld a,e
        out (VDATA),a
        djnz .fr
        dec c
        jr nz,.f
        ld a,&80                ; no sprites
        out (VCTRL),a
        ld a,&7F
        out (VCTRL),a
        ld a,&D0
        out (VDATA),a
        ld bc,&7F04
        call vreg
        ld bc,&6700             ; picture and both interrupts on
        jp vreg

; Unpack picture A (from 1) and put it on the screen, in the dark.
picture:
        ld hl,shown
        cp (hl)
        ret z
        ld (hl),a
        push af
        call blackout
        pop af
        dec a
        add a,a
        ld e,a
        ld d,0
        ld hl,pics
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        xor a
        call rom_in
        ld de,PICBUF
.next:  ld a,(hl)
        inc hl
        or a
        jr z,.done
        bit 7,a
        jr nz,.back
        ld c,a                  ; so many bytes as they are
        ld b,0
        ldir
        jr .next
.back:  and 127                 ; or so many from further back
        add a,2
        ld c,(hl)
        inc hl
        ld b,(hl)
        inc hl
        push hl
        ld h,d
        ld l,e
        or a
        sbc hl,bc
        ld c,a
        ld b,0
        ldir
        pop hl
        jr .next
.done:  ld hl,0
        call setw
        ld hl,PICBUF
        ld c,VDATA
        ld a,18                 ; 18 x 256 bytes
        ld b,0
.o:     otir
        dec a
        jr nz,.o
        inc a
        jp rom_in
blackout:
        xor a
        ld (glow),a
        ld hl,pal
        ld b,16
.b:     ld (hl),0
        inc hl
        djnz .b
        halt
        halt
        ret

; ===========================================================================
;  Letters. The text is a roll: a new line pushes everything up.
; ===========================================================================
; Print the text that HL points to; 128 and higher stands for two others.
print:  ld a,(hl)
        inc hl
        or a
        jp z,word_out
        push hl
        call decode
        pop hl
        jr print
decode: cp 128
        jr c,putc
        sub 128
        ld l,a
        ld h,0
        add hl,hl
        ld de,pairs
        add hl,de
        ld a,(hl)
        inc hl
        push hl
        call decode
        pop hl
        ld a,(hl)
        jr decode

; A letter goes into the word; a space or a new line puts the word down.
putc:   cp '*'
        jr z,.voice
        cp 10
        jr z,.line
        cp ' '
        jr z,.space
        ld hl,wlen
        ld e,(hl)
        inc (hl)
        ld d,0
        ld hl,wbuf
        add hl,de
        ld (hl),a
        ret
.voice: call word_out
        ld a,(attr)
        xor 5                   ; 1 or 4
        ld (attr),a
        ret
.line:  call word_out
        jr newline
.space: call word_out
        ld a,(col)
        or a
        ret z
        cp WIDE
        ret nc
        inc a
        ld (col),a
        ret

word_out:
        ld a,(wlen)
        or a
        ret z
        ld b,a
        ld a,(col)
        add a,b
        cp WIDE+1
        jr c,.fits
        push bc
        call newline
        pop bc
.fits:  ld a,(col)
        ld e,a
        add a,b
        ld (col),a
        ld d,0
        ld hl,roll+(ROWS-1)*80+2
        add hl,de
        add hl,de
        ld de,wbuf
        ld a,(attr)
        ld c,a
.l:     ld a,(de)
        ld (hl),a
        inc de
        inc hl
        ld (hl),c
        inc hl
        djnz .l
        xor a
        ld (wlen),a
        ret

newline:
        ld a,(lines)            ; a screen full: wait for the reader
        cp ROWS-2
        call nc,more
        ld hl,lines
        inc (hl)
        ld hl,roll+80
        ld de,roll
        ld bc,(ROWS-1)*80
        ldir
        ld h,d
        ld l,e
        inc de
        ld (hl),0
        ld bc,79
        ldir
        xor a
        ld (col),a
flush:  halt
        ld hl,TEXT_V
        call setw
        ld hl,roll
        ld c,VDATA
        ld b,0
        ld a,4
.o:     otir
        dec a
        jr nz,.o
        ld b,ROWS*80-1024
        otir
        ret

more:   push hl
        call flush
        ld hl,TEXT_V+(ROWS-1)*80+58
        call setw
        ld hl,t_more
        ld c,&30
        call raw
        call getkey
        xor a
        ld (lines),a
        pop hl
        ret
t_more: db " more...",0
; Letters from HL straight to video RAM, colours C.
raw:    ld a,(hl)
        or a
        ret z
        inc hl
        out (VDATA),a
        ld a,c
        nop
        out (VDATA),a
        jr raw
; A number, 0 to 199, into the words.
number: ld bc,&0064
        ld e,0
        call .d
        ld c,10
        call .d
        add a,'0'
        jp putc
.d:     ld b,0
.s:     sub c
        jr c,.r
        inc b
        jr .s
.r:     add a,c
        push af
        ld a,b
        or e
        jr z,.no
        ld e,1
        ld a,b
        add a,'0'
        push de
        call putc
        pop de
.no:    pop af
        ret

; ---- the bar: where you are, the time, the score ----
bar:    ld hl,STATUS
        call setw
        ld b,40
.b:     ld a,' '
        out (VDATA),a
        ld a,&30
        nop
        out (VDATA),a
        djnz .b
        ld hl,STATUS+2
        call setw
        ld a,(room)
        ld hl,titles
        call word_at
        ld c,&30
        ld a,c
        ld (rawc),a
        call bar_text
        ld hl,STATUS+50
        call setw
        ld a,(hour)
        call two
        ld a,':'
        call one
        ld a,(minute)
        call two
        ld hl,STATUS+66
        call setw
        ld a,(score)
        ld c,100
        call .digit
        ld c,10
        call .digit
        add a,'0'
        call one
        ld hl,t_of
        ld c,&30
        jp raw
.digit: ld b,'0'-1
.s:     inc b
        sub c
        jr nc,.s
        add a,c
        push af
        ld a,b
        call one
        pop af
        ret
t_of:   db "/100",0
two:    ld b,'0'-1
.s:     inc b
        sub 10
        jr nc,.s
        add a,10+'0'
        push af
        ld a,b
        call one
        pop af
one:    out (VDATA),a
        ld a,&30
        nop
        out (VDATA),a
        ret
; a packed text on the bar
bar_text:
        ld a,(hl)
        or a
        ret z
        inc hl
        push hl
        call .d
        pop hl
        jr bar_text
.d:     cp 128
        jr c,one
        sub 128
        ld l,a
        ld h,0
        add hl,hl
        ld de,pairs
        add hl,de
        ld a,(hl)
        inc hl
        push hl
        call .d
        pop hl
        ld a,(hl)
        jr .d

; HL = word A (from 1) of the list at HL.
word_at: dec a
        ld e,a
        ld d,0
        add hl,de
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ret
; Say the text at HL on a line of its own.
say:    ld a,(hl)
        or a
        ret z
        push hl
        call fresh
        pop hl
        jp print
fresh:  call word_out           ; begin at the left
        ld a,1
        ld (attr),a
        ld a,(col)
        or a
        ret z
        jp newline
space:  ld a,' '
        jp putc

; ===========================================================================
;  Keys
; ===========================================================================
; A = the next key. Waits; ESC is 27.
getkey: halt
        ld a,(ESCFLAG)
        or a
        jr nz,.esc
        ld a,(KBTAIL)
        ld hl,KBHEAD
        cp (hl)
        jr z,getkey
        ld e,a
        ld d,0
        ld hl,KEYBUF
        add hl,de
        inc a
        and 15
        ld (KBTAIL),a
        ld a,(hl)
        ret
.esc:   xor a
        ld (ESCFLAG),a
        ld a,K_ESC
        ret

; Read a line into `line`, at the bottom of the roll.
readline:
        call fresh
        xor a
        ld (lines),a
        ld (len),a
        ld (line),a
.show:  call show_line
.key:   call getkey
        ld hl,len
        ld c,(hl)
        cp K_RET
        jr z,.ret
        cp K_ESC
        jr z,.esc
        cp K_DEL
        jr z,.del
        cp K_UP
        jr z,.again
        cp 32
        jr c,.key
        cp 127
        jr nc,.key
        ld b,a
        ld a,c
        cp WIDE-3
        jr nc,.key
        inc (hl)
        ld e,c
        ld d,0
        ld hl,line
        add hl,de
        ld (hl),b
        inc hl
        ld (hl),0
        ld a,7
        call play_a
        jr .show
.del:   ld a,c
        or a
        jr z,.key
        dec a
        ld (hl),a
        ld e,a
        ld d,0
        ld hl,line
        add hl,de
        ld (hl),0
        jr .show
.again: ld hl,before            ; the last line once more
        ld de,line
        ld bc,40
        ldir
        ld hl,line
        ld c,0
.n:     ld a,(hl)
        or a
        jr z,.nd
        inc hl
        inc c
        jr .n
.nd:    ld a,c
        ld (len),a
        jr .show
.ret:   ld a,c
        or a
        jr z,.key
        ld hl,line
        ld de,before
        ld bc,40
        ldir
        ld a,1
        ld (nocur),a
        call show_line
        xor a
        ld (nocur),a
        ld a,WIDE               ; what comes next is on a new line
        ld (col),a
        ret
.esc:   ld hl,t_quit
        ld de,line
        ld bc,5
        ldir
        ld a,4
        ld (len),a
        ld a,1
        ld (nocur),a
        call show_line
        xor a
        ld (nocur),a
        ld a,WIDE
        ld (col),a
        ret
t_quit: db "QUIT",0
show_line:
        ld hl,roll+(ROWS-1)*80+2
        ld (hl),'>'
        inc hl
        ld (hl),2
        inc hl
        ld (hl),' '
        inc hl
        inc hl
        ld de,line
        ld b,WIDE-2
.l:     ld a,(de)
        or a
        jr z,.end
        ld (hl),a
        inc hl
        ld (hl),2
        inc hl
        inc de
        djnz .l
.end:   ld a,(nocur)
        or a
        ld c,&20                ; the cursor
        jr z,.c
        ld c,0
.c:     ld (hl),' '
        inc hl
        ld (hl),c
        inc hl
        dec b
        ld (hl),' '
        inc hl
        ld (hl),0
        jp flush

; ===========================================================================
;  The title
; ===========================================================================
title:  call clear
        ld a,N_PICS
        call picture
        ld hl,nightpal
        call setpal
        ld a,1
        ld (glow),a
        ld hl,t_title
        ld de,TEXT_V+2*80
        ld c,4
        call lines_out
        ld a,1
        call tune
        xor a
        ld (KBTAIL),a
        ld (KBHEAD),a
        ld (ESCFLAG),a
        call getkey
        push af
        call silence
        call blackout
        ld a,255
        ld (shown),a
        pop af
        cp K_ESC
        scf
        ret z
        or a
        ret
clear:  ld hl,roll
        ld de,roll+1
        ld bc,ROWS*80-1
        ld (hl),0
        ldir
        xor a
        ld (col),a
        ld (lines),a
        ld (wlen),a
        inc a
        ld (attr),a
        ld hl,STATUS
        call setw
        ld b,80
.b:     xor a
        out (VDATA),a
        djnz .b
        jp flush
; Lines at HL (column, colour, text, 0; 255 ends) from row DE on.
lines_out:
        ld a,(hl)
        cp 255
        ret z
        inc hl
        push hl
        ld l,a
        ld h,0
        add hl,hl
        add hl,de
        call setw
        pop hl
        ld c,(hl)
        inc hl
        call raw
        inc hl
        push hl
        ld hl,80
        add hl,de
        ex de,hl
        pop hl
        jr lines_out
t_title:
        db 0,1,"",0, 5,1,"An adventure in Albion Works",0, 12,1,"by Mark Doyle",0, 0,1,"",0
        db 4,3,"For everybody who was there",0, 0,1,"",0, 13,2,"Press a key",0, 0,1,"",0, 4,3,"ESC goes back to BASIC",0,255

; ===========================================================================
;  The game
; ===========================================================================
game:   call clear
        ld hl,first             ; everything where it belongs
        ld de,state
        ld bc,N_STATE
        ldir
        xor a
        ld (saved),a
        ld (undone),a
        ld (over),a
        ld (itnoun),a
        ld a,2
        ld (rain),a
        call scene
        call bar
        ld hl,m_intro
        call say
        call gap
        call describe
.turn:  ld a,(over)
        or a
        ret nz
        call bar
        call gap
        call readline
        ld hl,state             ; for OOPS
        ld de,spare
        ld bc,N_STATE
        ldir
        xor a
        ld (noundo),a
        ld hl,line
        ld (ip),hl
        ld a,255
        ld (lastverb),a
.part:  call parse
        jr c,.kept              ; nothing more on the line
        call obey
        ld a,(over)
        or a
        ret nz
        ld a,(stopit)
        or a
        jr z,.part
.kept:  ld a,(noundo)
        or a
        jr nz,.turn
        ld hl,spare
        ld de,undo
        ld bc,N_STATE
        ldir
        ld a,1
        ld (undone),a
        jr .turn
gap:    call fresh
        jp newline

; ---- take the line apart: one sentence. Carry: there was none ----
parse:  xor a
        ld (stopit),a
        ld (verb),a
        ld (n1),a
        ld (n2),a
        ld (dirv),a
        ld (onoff),a
        ld (words),a
        ld (all),a
.word:  call getword
        jr nc,.got
        ld a,(words)            ; the end of the line
        or a
        jp nz,.fit
        scf
        ret
.got:   ld a,(tok)
        cp ','
        jp z,.and
        call lookup
        jp c,.unknown
        ld a,(wnoun)
        cp T_AND
        jp z,.and
        cp T_SKIP
        jr z,.word
        ld hl,words
        inc (hl)
        ld a,(verb)
        or a
        jr nz,.later
        ld a,(n1)               ; no verb yet: is this one?
        or a
        jr nz,.later
        ld a,(wverb)
        or a
        jr z,.later
        ld (verb),a
        jr .word
.later: ld a,(wnoun)
        or a
        jr nz,.noun
        ld a,(wverb)            ; a direction behind GO
        cp 9
        jr nc,.word
        ld (dirv),a
        ld c,a
        cp 7                    ; GET IN, GET OUT
        jp c,.word
        ld a,(verb)
        cp V_TAKE
        jp nz,.word
        ld a,(n1)
        or a
        jp nz,.word
        ld a,c
        ld (verb),a
        jp .word
.noun:  cp T_ON
        jr z,.onoff
        cp T_OFF
        jr z,.onoff
        cp T_ALL
        jr nz,.it
        ld (all),a
        jr .word
.it:    cp T_IT
        jr nz,.put
        ld a,(itnoun)
        or a
        jr nz,.put
        ld hl,s_it
        jr .stop
.onoff: ld (onoff),a
        jp .word
.put:   ld c,a
        ld a,(n1)
        or a
        jr z,.n1
        cp c
        jp z,.word
        ld a,(n2)
        or a
        jp nz,.word
        ld a,c
        ld (n2),a
        jp .word
.n1:    ld a,c
        ld (n1),a
        jp .word
.and:   ld a,(words)
        or a
        jp z,.word              ; ", and"
        jr .fit
.unknown:
        ld hl,s_unknown
        call say
        call space
        ld a,'"'
        call putc
        ld hl,wtext
.u:     ld a,(hl)
        or a
        jr z,.uq
        push hl
        call putc
        pop hl
        inc hl
        jr .u
.uq:    ld a,'"'
        call putc
        ld a,'.'
        call putc
        call word_out
        ld a,1
        ld (stopit),a
        scf
        ret
.stop:  call say
        scf
        ret
; what the words come to
.fit:   ld a,(verb)
        or a
        jr nz,.has
        ld a,(onoff)            ; LIGHTS OFF
        or a
        ld a,V_TURN
        jr nz,.sv
        ld a,(lastverb)         ; TAKE TORCH, RADIO
        cp 255
        jr nz,.sv
        ld hl,s_noverb
        jr .stop
.sv:    ld (verb),a
.has:   ld a,(verb)             ; LIGHTS OFF: the first word is a verb as well
        cp V_ON
        jr nz,.nl
        ld a,(n1)
        or a
        jr nz,.nl
        ld a,O_LIGHTS
        ld (n1),a
        ld a,(onoff)
        cp T_OFF
        jr nz,.nl
        ld a,V_OFF
        ld (verb),a
.nl:    ld a,(onoff)
        or a
        jr z,.noon
        ld b,a
        ld a,(verb)
        cp V_TURN
        jr z,.sw
        cp V_PUT
        jr z,.pt
        cp V_PULL
        jr nz,.noon
.pt:    ld a,(n2)               ; PUT STAMP ON LETTER is something else
        or a
        jr nz,.noon
.sw:    ld a,b
        cp T_ON
        ld a,V_ON
        jr z,.sn
        ld a,V_OFF
.sn:    ld (verb),a
.noon:  ld a,(verb)
        cp V_GO                 ; GO NORTH, or ENTER with a direction
        jr nz,.nogo
        ld a,(n1)
        or a
        jr nz,.nogo
        ld a,(dirv)
        or a
        jr z,.nogo
        ld (verb),a
.nogo:  ld a,(verb)
        cp V_LOOK               ; LOOK AT something
        jr nz,.nolook
        ld a,(n1)
        or a
        jr z,.nolook
        ld a,V_EXAM
        ld (verb),a
.nolook: ld a,(verb)
        ld (lastverb),a
        ld a,(flags+F_TIED)     ; magnet and string are one thing now
        or a
        jr z,.done
        ld hl,n1
        call .one
        ld hl,n2
        call .one
.done:  ld a,(n1)
        or a
        ret z
        ld (itnoun),a
        or a
        ret
.one:   ld a,(hl)
        cp O_MAGNET
        jr z,.o
        cp O_STRING
        ret nz
.o:     ld (hl),O_LINE
        ret

; The next word of the line into tok (five letters) and wtext. Carry: end.
getword:
        ld hl,(ip)
.sp:    ld a,(hl)
        or a
        scf
        ret z
        cp ' '
        jr nz,.w
.skip:  inc hl
        jr .sp
.w:     cp '.'
        jr z,.comma
        cp ','
        jr z,.comma
        cp ';'
        jr z,.comma
        call letter
        jr c,.skip              ; signs and digits are nothing
        ld de,tok
        push hl
        ld b,5
        ld a,' '
.cl:    ld (de),a
        inc de
        djnz .cl
        pop hl
        ld de,wtext
        ld b,0
.l:     ld a,(hl)
        call letter
        jr c,.end
        ld (de),a
        inc de
        push hl
        push de
        ld c,a
        ld a,b
        cp 5
        jr nc,.long
        ld e,a
        ld d,0
        ld hl,tok
        add hl,de
        ld (hl),c
.long:  pop de
        pop hl
        inc hl
        inc b
        ld a,b
        cp 20
        jr c,.l
.end:   xor a
        ld (de),a
        ld (ip),hl
        or a
        ret
.comma: inc hl
        ld (ip),hl
        ld a,','
        ld (tok),a
        or a
        ret
; A as a capital; carry: it is not a letter
letter: cp 'a'
        jr c,.up
        cp 'z'+1
        ccf
        ret c
        sub 32
        or a
        ret
.up:    cp 'A'
        ret c
        cp 'Z'+1
        ccf
        ret

; wverb and wnoun of tok. Carry: never heard of it.
lookup: ld hl,wordlist
.w:     ld a,(hl)
        or a
        scf
        ret z
        ld de,tok
        push hl
        ld b,5
.c:     ld a,(de)
        cp (hl)
        jr nz,.no
        inc hl
        inc de
        djnz .c
        ld a,(hl)
        ld (wverb),a
        inc hl
        ld a,(hl)
        ld (wnoun),a
        pop hl
        or a
        ret
.no:    pop hl
        ld de,7
        add hl,de
        jr .w

; ===========================================================================
;  Do as you are told
; ===========================================================================
obey:   ld a,(verb)
        cp V_META               ; HELP to QUIET take no time
        jr c,.time
        cp V_META2+1
        jr c,.notime
.time:  ld hl,minute
        inc (hl)
        ld a,(hl)
        cp 60
        jr c,.notime
        ld (hl),0
        ld hl,hour
        inc (hl)
        ld a,(hl)
        cp 24
        jr c,.notime
        ld (hl),0
.notime:
        call cansee
        jr c,.light
        ld a,(verb)             ; some things you can do in the dark
        ld hl,indark
        ld bc,N_INDARK
        cpir
        jr z,.light
        ld a,(verb)             ; putting batteries in a torch is one of them
        cp V_PUT
        jr nz,.dark
        ld a,(n1)
        cp O_BATT
        jr z,.light
.dark:  ld hl,s_notdark
        jp fail
.light: ld a,(all)
        or a
        jp nz,do_all
        ld a,(verb)
        call do_rules
        ret c
        ld a,(verb)
        cp 7
        jp c,walk
        cp V_LOOK
        jp z,describe
        cp V_EXAM
        jp z,examine
        cp V_TAKE
        jp z,take
        cp V_DROP
        jp z,drop
        cp V_INV
        jp z,inventory
        cp V_SCORE
        jp z,tell_score
        cp V_SAVE
        jp z,save
        cp V_RESTORE
        jp z,restore
        cp V_OOPS
        jp z,oops
        cp V_QUIT
        jp z,leave
        cp V_QUIET
        jr nz,.other
        ld hl,rain              ; the rain, on and off
        ld a,(hl)
        xor 128
        ld (hl),a
.other: ld a,(n1)
        or a
        jr nz,.has
        ld a,(verb)
        cp V_OPEN               ; OPEN by itself
        jr c,.has
        cp V_CONNECT+1
        jr nc,.has
        ld hl,s_what
        jp say
.has:   ld a,(verb)
        ld hl,defaults
        call word_at
        ld a,(hl)
        or a
        jp nz,say
        ld hl,s_nothing
        jp say
fail:   ld a,1                  ; and forget the rest of the line
        ld (stopit),a
        jp say

; ---- can you see? Carry: yes ----
cansee: call roomdata
        inc hl                  ; the zone, and the window
        ld a,(hl)
        or a
        scf
        ret nz
        call lit
        ret c
; ---- is there a torch, lit and here? Carry: yes ----
torch:  ld a,(flags+F_TORCH)
        or a
        ret z
        ld a,(locs+O_TORCH-1)
        cp HELD
        scf
        ret z
        ld hl,room
        cp (hl)
        scf
        ret z
        or a
        ret
; ---- are the lamps on? Carry: yes ----
lit:    call roomdata
        ld a,(hl)
        or a
        ret z
        ld c,a
        ld a,(flags+F_POWER)
        or a
        ret z
        ld a,c
        dec a
        ld hl,flags+F_UP
        jr z,.sw
        dec a
        ld hl,flags+F_DOWN
        jr z,.sw
        dec a
        ret z                   ; 3: there is no lamp
        scf                     ; 4: the lift
        ret
.sw:    ld a,(hl)
        or a
        ret z
        scf
        ret
; HL = the eight bytes of this room
roomdata:
        ld a,(room)
        dec a
        add a,a
        add a,a
        add a,a
        ld e,a
        ld d,0
        ld hl,rooms
        add hl,de
        ret

; ---- the picture, and the light it is seen by ----
scene:  ld a,(room)
        call picture
light:  ld a,(room)
        cp R_YARD
        jr z,.yard
        cp R_ROOF
        ld hl,litpal
        jr z,.set
        call lit
        ld hl,litpal
        jr c,.set
        call torch
        ld hl,torchpal
        jr c,.set
        call roomdata
        inc hl
        ld a,(hl)
        or a
        ld hl,nightpal
        jr nz,.set
        ld hl,blackpal
.set:   call setpal
        ld a,(room)
        cp R_BENCHES
        ld a,0
        jr nz,.glow
        ld a,(flags+F_AURORA)
.glow:  ld (glow),a
        ld a,(room)             ; how loud the rain is
        cp R_YARD
        ld c,6
        jr z,.r
        cp R_ROOF
        ld c,4
        jr z,.r
        call roomdata
        inc hl
        ld a,(hl)
        add a,a
        ld c,a
.r:     ld a,(rain)
        and 128
        or c
        ld (rain),a
        ret
.yard:  ld hl,litpal
        call setpal
        ld a,(flags+F_POWER)    ; the windows upstairs, and downstairs
        or a
        jr z,.dark
        ld c,&3D
        ld a,(flags+F_UP)
        or a
        jr z,.d
        ld a,c
        ld (pal+13),a
        ld (pal+15),a
.d:     ld a,(flags+F_DOWN)
        or a
        jr z,.dark
        ld a,c
        ld (pal+14),a
.dark:  ld a,(flags+F_AURORA)
        add a,a
        jr .glow
setpal: ld de,pal
        ld bc,16
        halt
        ldir
        ret

; ---- where are we? ----
describe:
        call scene
        call bar
        call cansee
        jr c,.see
        ld hl,s_dark
        call say
        jr .ways
.see:   ld a,(room)
        ld e,a
        ld d,0
        ld hl,visited-1
        add hl,de
        ld a,(verb)             ; LOOK always tells everything
        cp V_LOOK
        jr z,.long
        ld a,(hl)
        or a
        jr nz,.short
.long:  ld (hl),1
        ld a,(room)
        ld hl,longs
        call word_at
        call say
.short: ld a,255                ; what else there is to say
        ld (runall),a
        ld a,V_DESC
        call do_rules
        xor a
        ld (runall),a
        ld a,(room)
        ld (where),a
        call list
        jr nc,.ways
        ld hl,s_see
        call tell_list
.ways:  call roomdata
        inc hl
        inc hl
        ld de,todo              ; the ways out, as a list
        ld b,6
        ld c,0
.w:     ld a,(hl)
        or a
        jr z,.nw
        push hl
        push bc
        ld a,7
        sub b
        ld hl,dirnames
        push de
        call word_at
        pop de
        ld a,l
        ld (de),a
        inc de
        ld a,h
        ld (de),a
        inc de
        pop bc
        pop hl
        inc c
.nw:    inc hl
        djnz .w
        ld a,c
        ld (count),a
        or a
        ret z
        ld hl,s_ways
        jr tell_list

; Everything that is in place (where), as a list in todo. Carry: there is some
list:   ld hl,locs
        ld de,todo
        ld b,N_OBJ
        ld c,0
.l:     ld a,(where)
        cp (hl)
        jr nz,.no
        push hl
        push bc
        ld a,N_OBJ+1
        sub b
        ld hl,names
        push de
        call word_at
        pop de
        ld a,l
        ld (de),a
        inc de
        ld a,h
        ld (de),a
        inc de
        pop bc
        pop hl
        inc c
.no:    inc hl
        djnz .l
        ld a,c
        ld (count),a
        or a
        ret z
        scf
        ret
; HL, and then the list: a, b and c.
tell_list:
        call say
        call space
        ld hl,todo
.l:     ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        push hl
        ex de,hl
        call print
        pop hl
        ld a,(count)
        dec a
        ld (count),a
        jr z,.end
        dec a
        jr z,.and
        push hl
        call comma
        pop hl
        jr .l
.and:   push hl
        call space
        ld hl,s_and
        call print
        call space
        pop hl
        jr .l
.end:   ld a,'.'
        call glue
        jp word_out
comma:  ld a,','
        call glue
        jp space
; A sign goes against the word before it, which has been put down already.
glue:   ld c,a
        ld a,(col)
        cp WIDE+1
        ret nc
        ld e,a
        inc a
        ld (col),a
        ld d,0
        ld hl,roll+(ROWS-1)*80+2
        add hl,de
        add hl,de
        ld (hl),c
        inc hl
        ld a,(attr)
        ld (hl),a
        ret

; ---- what you can do with a thing ----
; Carry: thing (n1) is here or in your hands. A = where it is.
present: ld a,(n1)
        or a
        ret z
        cp N_OBJ+1
        ret nc
        ld e,a
        ld d,0
        ld hl,locs-1
        add hl,de
        ld a,(hl)
        cp HELD
        scf
        ret z
        ld c,a
        ld a,(room)
        cp c
        ld a,c
        scf
        ret z
        or a
        ret
examine: ld a,(n1)
        or a
        jp z,describe_look
        cp N_OBJ+1
        ld hl,s_nothing
        jp nc,say
        call present
        ld hl,s_nothere
        jp nc,say
        ld a,(n1)
        ld hl,exams
        call word_at
        jp say
describe_look:
        ld a,V_LOOK
        ld (verb),a
        jp describe
take:   ld a,(n1)
        or a
        ld hl,s_what
        jp z,say
        cp N_OBJ+1
        ld hl,s_fixed
        jp nc,say
        call present
        ld hl,s_nothere
        jp nc,fail
        cp HELD
        ld hl,s_have
        jp z,say
        ld a,(n1)
        ld e,a
        ld d,0
        ld hl,canhold-1
        add hl,de
        ld a,(hl)
        or a
        ld hl,s_fixed
        jp z,say
        ld hl,locs-1
        add hl,de
        ld (hl),HELD
        ld hl,s_taken
        call say
        jp light
drop:   ld a,(n1)
        or a
        ld hl,s_what
        jp z,say
        call present
        jr nc,.no
        cp HELD
        jr nz,.no
        ld a,(n1)
        ld e,a
        ld d,0
        ld hl,locs-1
        add hl,de
        ld a,(room)
        ld (hl),a
        ld hl,s_dropped
        jp say
.no:    ld hl,s_nohave
        jp fail
; TAKE ALL and DROP ALL
do_all: xor a
        ld (all),a
        ld (any),a
        ld a,(verb)
        cp V_TAKE
        jr z,.ok
        cp V_DROP
        ld hl,s_what
        jp nz,fail
.ok:    ld b,N_OBJ
.l:     push bc
        ld a,N_OBJ+1
        sub b
        ld (n1),a
        call present
        jr nc,.next
        ld c,a
        ld a,(verb)
        cp V_DROP
        ld a,c
        jr z,.drop
        cp HELD
        jr z,.next
        ld a,(n1)
        ld e,a
        ld d,0
        ld hl,canhold-1
        add hl,de
        ld a,(hl)
        or a
        jr z,.next
        jr .do
.drop:  cp HELD
        jr nz,.next
.do:    ld a,1
        ld (any),a
        ld a,(n1)
        ld hl,names
        call word_at
        call say
        ld a,':'
        call glue
        call space
        ld a,(verb)
        call do_rules
        jr c,.next
        ld a,(n1)
        ld e,a
        ld d,0
        ld hl,locs-1
        add hl,de
        ld a,(verb)
        cp V_TAKE
        jr nz,.d
        ld (hl),HELD
        ld hl,s_taken
        jr .p
.d:     ld a,(room)
        ld (hl),a
        ld hl,s_dropped
.p:     call print
.next:  pop bc
        djnz .l
        call light
        ld a,(any)
        or a
        ret nz
        ld hl,s_noall
        jp say
inventory:
        ld a,HELD
        ld (where),a
        call list
        ld hl,s_empty
        jp nc,say
        ld hl,s_carry
        jp tell_list
walk:   ld e,a                  ; the way out in direction A
        ld d,0
        call roomdata_de
        ld a,(hl)
        or a
        ld hl,s_noway
        jp z,fail
        ld (room),a
        jp describe
roomdata_de:
        push de
        call roomdata
        pop de
        inc hl
        add hl,de
        ret

; ---- the keeping of places ----
save:   ld hl,state
        ld de,kept
        ld bc,N_STATE
        ldir
        ld a,1
        ld (saved),a
        ld hl,s_saved
        jp say
restore: ld a,(saved)
        or a
        ld hl,s_nosave
        jp z,fail
        ld hl,kept
        ld de,s_restored
        jr back
oops:   ld a,(undone)
        or a
        ld hl,s_nosave
        jp z,fail
        xor a
        ld (undone),a
        ld hl,undo
        ld de,s_oops
back:   push de
        ld de,state
        ld bc,N_STATE
        ldir
        pop hl
        call say
        xor a
        ld (verb),a
        ld a,1
        ld (stopit),a
        ld (noundo),a
        jp describe
tell_score:
        ld hl,s_scoreis
        call say
        call space
        ld a,(score)
        call number
        ld a,'.'
        call putc
        jp word_out
leave:  ld hl,s_sure
        call say
        call flush
.k:     call getkey
        and 223
        cp 'N'
        jr z,.no
        cp 'Y'
        jr nz,.k
        ld a,1
        ld (over),a
        call silence
.no:    ld a,1
        ld (stopit),a
        ret

; ===========================================================================
;  The rules: verb, two nouns, length, and then steps of an operation and
;  what it works on. If a condition is not met, it is the next rule's turn.
;  A = the verb. Carry: something has happened.
; ===========================================================================
do_rules:
        ld (rverb),a
        ld hl,rules
.rule:  ld a,(hl)
        or a
        ret z
        ld c,a
        inc hl
        ld d,(hl)               ; first noun
        inc hl
        ld e,(hl)               ; second noun
        inc hl
        ld a,(hl)
        inc hl
        push hl                 ; the steps
        ld b,0
        push bc
        ld c,a
        add hl,bc
        ld (nextrule),hl
        pop bc
        ld a,(rverb)
        cp c
        jr nz,.no
        ld a,d
        or a
        jr z,.fits
        ld hl,(n1)              ; L = first, H = second
        ld a,e
        or a
        jr nz,.two
        ld a,d
        cp l
        jr z,.fits
        cp h
        jr z,.fits
        jr .no
.two:   ld a,d
        cp l
        jr nz,.turned
        ld a,e
        cp h
        jr z,.fits
        jr .no
.turned: cp h
        jr nz,.no
        ld a,e
        cp l
        jr nz,.no
.fits:  pop hl
.step:  ld a,(hl)
        inc hl
        or a
        jr z,.done
        ld c,(hl)
        inc hl
        call op
        jr nc,.step
        jr .skip
.no:    pop hl
.skip:  ld hl,(nextrule)
        jr .rule
.done:  ld a,(runall)
        or a
        jr nz,.skip
        scf
        ret

; Operation A on C. HL is the next step, and moves on over what it needs.
; Carry: a condition that is not met.
op:     cp 16
        jr nc,.act
        push hl
        ld e,c
        ld d,0
        cp 4
        jr c,.thing
        jr z,.room
        ld hl,flags
        add hl,de
        cp 5
        ld a,(hl)
        jr z,.is
        or a
        jr z,.yes
.nope:  pop hl
        scf
        ret
.is:    or a
        jr z,.nope
.yes:   pop hl
        or a
        ret
.room:  ld a,(room)
        cp c
        jr z,.yes
        jr .nope
.thing: ld hl,locs-1
        add hl,de
        ld e,(hl)
        cp 3
        jr z,.held
        ld c,a
        ld a,e
        cp HELD
        jr z,.ishere
        ld a,(room)
        cp e
        jr z,.ishere
        dec c                   ; 1: here, 2: not here
        jr z,.nope
        jr .yes
.ishere: dec c
        jr z,.yes
        jr .nope
.held:  ld a,e
        cp HELD
        jr z,.yes
        jr .nope
.act:   sub 16
        jr z,.say
        dec a
        jr z,.set
        dec a
        jr z,.clear
        dec a
        jr z,.move
        dec a
        jr z,.points
        dec a
        jr z,.goto
        dec a
        jr z,.end
        dec a
        jr z,.noise
        dec a
        jr z,.show
        ld b,1                  ; 25: a text from 256 on
        jr .text
.say:   ld b,0
.text:  push hl
        ld hl,texts
        add hl,bc
        add hl,bc
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        call say
        pop hl
        or a
        ret
.set:   ld a,1
        jr .flag
.clear: xor a
.flag:  push hl
        ld hl,flags
        ld b,0
        add hl,bc
        ld (hl),a
        pop hl
        or a
        ret
.move:  ld a,(hl)
        inc hl
        push hl
        ld hl,locs-1
        ld b,0
        add hl,bc
        ld (hl),a
        pop hl
        or a
        ret
.points: ld a,(hl)              ; once only
        inc hl
        push hl
        ld hl,earned
        ld b,0
        add hl,bc
        inc (hl)
        dec (hl)
        jr nz,.had
        inc (hl)
        ld hl,score
        add a,(hl)
        ld (hl),a
        call bar
.had:   pop hl
        or a
        ret
.goto:  ld a,c
        ld (room),a
        push hl
        call describe
        pop hl
        or a
        ret
.noise: push hl
        ld a,c
        call play_a
        pop hl
        or a
        ret
.show:  push hl
        call light
        pop hl
        or a
        ret
.end:   push hl
        ld a,c
        call finish
        pop hl
        or a
        ret

; ---- the last page. A = 1: the Aurora is on ----
finish: ld (ending),a
        call gap
        ld a,(ending)
        dec a
        ld hl,s_end1
        jr z,.e
        ld hl,s_end2
.e:     push hl
        ld a,2
        call tune
        pop hl
        call say
        call gap
        ld a,(flags+F_BAG)
        or a
        ld hl,s_bag1
        jr nz,.b
        ld hl,s_bag2
.b:     call say
        call gap
        call tell_score
        ld a,(score)
        cp 100
        ld hl,s_rank2
        jr z,.r
        cp 70
        ld hl,s_rank1
        jr nc,.r
        ld hl,s_rank0
.r:     push hl
        call gap
        pop hl
        call say
        call bar
        call gap
        ld hl,s_again
        call say
        call flush
        call getkey
        ld a,1
        ld (over),a
        jp silence

; ===========================================================================
;  Sound: the tune (three voices), one noise on voice A, the rain on voice C
; ===========================================================================
ay:     ld a,c
        out (AYREG),a
        ld a,b
        out (AYVAL),a
        ret
silence: di
        xor a
        ld (tuneon),a
        ld (rain),a
        ld h,a
        ld l,a
        ld (sfx),hl
        ld bc,8
        call ay
        ld bc,9
        call ay
        ld bc,10
        call ay
        ei
        ret
; Tune A: 1 the title, 2 the way home.
tune:   dec a
        add a,a
        ld e,a
        add a,a
        add a,e                 ; x 6
        ld e,a
        ld d,0
        ld hl,tunes
        add hl,de
        di
        ld de,voices
        ld b,3
.v:     ld a,(hl)
        inc hl
        ld (de),a
        inc de
        ld a,(hl)
        inc hl
        ld (de),a
        inc de
        push hl
        ld h,d
        ld l,e
        ld (hl),1               ; frames left, and how old the note is
        inc hl
        ld (hl),0
        inc hl
        ld (hl),0               ; and whether it is one
        inc hl
        ex de,hl
        pop hl
        djnz .v
        ld a,1
        ld (tuneon),a
        ei
        ret
play_a: ld hl,noises
        call word_at
        di
        ld (sfx),hl
        ei
        ret

sound:  ld a,(tuneon)
        or a
        jr z,.notune
        ld ix,voices
        ld iy,shapes
        ld b,3
.v:     push bc
        call voice
        ld de,5
        add ix,de
        ld de,3
        add iy,de
        pop bc
        djnz .v
        ld bc,&3807             ; three tones
        call ay
        jr .fx
.notune: ld a,(rain)            ; the rain is a hiss that comes and goes
        ld d,0
        bit 7,a
        jr nz,.dry
        and 15
        jr z,.dry
        ld d,a
        ld hl,(FRAMES)
        ld a,l
        and &30
        cp &10
        jr nz,.dry
        dec d
.dry:   ld b,d
        ld c,10
        call ay
        ld bc,&0B06
        call ay
        ld bc,&1807             ; tone A and B, noise C
        call ay
.fx:    ld hl,(sfx)
        ld a,h
        or l
        ret z
        ld a,(hl)               ; 255 ends it
        inc a
        jr nz,.on
        ld h,a
        ld l,a
        ld (sfx),hl
        ld bc,8
        jp ay
.on:    ld a,(hl)               ; the pitch, twice; how loud; 0 tone, or hiss
        ld c,1
        ld b,a
        call ay
        inc hl
        ld b,(hl)
        ld c,0
        call ay
        inc hl
        ld b,(hl)
        ld c,8
        call ay
        inc hl
        ld a,(hl)
        inc hl
        ld (sfx),hl
        or a
        ret z
        ld b,a
        ld c,6
        call ay
        ld bc,&1107             ; noise on A and C, no tone on A
        jp ay

; One voice: IX = where, frames left, age, sounding; IY = loud, fades, floor
voice:  dec (ix+2)
        jr nz,.hold
        ld l,(ix+0)
        ld h,(ix+1)
.get:   ld a,(hl)
        or a
        jr nz,.note
        inc hl                  ; the end: from the start again
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        or h
        jr nz,.get
        ld (ix+2),255           ; or silence
        ld (ix+4),0
        jr .loud
.note:  ld (ix+2),a
        inc hl
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        ld (ix+0),l
        ld (ix+1),h
        ld (ix+3),0
        ld a,d
        or e
        ld (ix+4),a
        jr z,.loud
        ld a,3                  ; which registers: 3, 2, 1 to go
        pop hl                  ; (the way back)
        pop bc
        push bc
        push hl
        sub b
        add a,a
        ld c,a
        ld b,e
        call ay
        inc c
        ld b,d
        call ay
.hold:  inc (ix+3)
        jr nz,.loud
        dec (ix+3)
.loud:  pop hl
        pop bc
        push bc
        push hl
        ld a,11
        sub b
        ld c,a                  ; register 8, 9 or 10
        ld b,0
        ld a,(ix+4)
        or a
        jp z,ay
        ld a,(ix+3)             ; a soft start, and then fading
        cp 3
        jr nc,.fade
        add a,a
        add a,4
        ld b,a
        jp ay
.fade:  ld e,(iy+1)
.f:     rrca
        and 127
        dec e
        jr nz,.f
        ld e,a
        ld a,(iy+0)
        sub e
        jr c,.floor
        cp (iy+2)
        jr nc,.set
.floor: ld a,(iy+2)
.set:   ld b,a
        jp ay
shapes: db 12,4,6, 9,2,0, 12,3,3

        include "story.inc"
codeend:

; ===========================================================================
;  Variables
; ===========================================================================
oldsp   equ V+0
oldi    equ V+2
pal     equ V+8                 ; 16
glow    equ V+24
phase   equ V+25
shown   equ V+26
attr    equ V+27
col     equ V+28
lines   equ V+29
wlen    equ V+30
rawc    equ V+31
len     equ V+32
nocur   equ V+33
verb    equ V+34
n1      equ V+35                ; these two stay together
n2      equ V+36
dirv    equ V+37
onoff   equ V+38
words   equ V+39
all     equ V+40
any     equ V+41
wverb   equ V+42
wnoun   equ V+43
rverb   equ V+44
runall  equ V+45
stopit  equ V+46
lastverb equ V+47
itnoun  equ V+48
over    equ V+49
saved   equ V+50
undone  equ V+51
noundo  equ V+52
romin   equ V+4
where   equ V+53
count   equ V+54
ending  equ V+55
rain    equ V+56                ; how loud; bit 7: off
tuneon  equ V+57
ip      equ V+58
nextrule equ V+60
sfx     equ V+62
voices  equ V+64                ; 3 x 5
tok     equ V+80                ; 5
wtext   equ V+86                ; 22
line    equ V+110               ; 41
before  equ V+152               ; 41
wbuf    equ V+194               ; 40
todo    equ V+240               ; 40
state   equ V+&140              ; what SAVE saves
undo    equ V+&1C0
kept    equ V+&240
spare   equ V+&2C0
roll    equ V+&400              ; 14 x 80
