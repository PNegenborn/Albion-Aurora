; ===========================================================================
;  FD-1: the disc ROM (16 KB at &C000, in the box)          Albion Micro 1985
;
;  Adds to Aurora BASIC: SAVE, LOAD, VERIFY and CAT on disc, and the new words
;  DISC, TAPE, ERASE, RENAME and FORMAT. See DISC.md for the disc itself.
;
;  The memory: while the DOS works, page 0 is the RAM under the BASIC ROM.
;  Nobody uses that 16 KB, so the FD-1 costs BASIC not one byte. To call the
;  BASIC ROM, or to read RAM above &C000, a few lines of code in the lowest
;  part of the stack page change the pages and come back (the stubs).
; ===========================================================================
        include "fd1.inc"               ; addresses in the BASIC ROM

SYS     equ &00
VDATA   equ &10
VCTRL   equ &11
FCMD    equ &80                         ; the WD1770
FTRK    equ &81
FSEC    equ &82
FDAT    equ &83
FCTL    equ &84                         ; bit 7 INTRQ, bit 6 DRQ / the side

; RAM under the BASIC ROM
LABEL   equ &0100                       ; sector 0
FAT     equ &0300                       ; sectors 1 and 2
DIR     equ &0700                       ; sectors 3 to 10
BUF     equ &1700                       ; one block: 3 sectors
TRKBUF  equ &1E00                       ; a whole track, for FORMAT
V       equ &1D00                       ; variables
TEXT    equ V                           ; 24 bytes: the start of the statement
NAME    equ V+24                        ; 12 bytes + the type + 1
NAME2   equ V+40                        ; 12 bytes
LEN     equ V+54                        ; what is left to do
ADDR    equ V+56
BLOCK   equ V+58                        ; the block now
LOGI    equ V+60                        ; the sector now, from 0 to 1439
FIRSTB  equ V+62
OLDENT  equ V+64                        ; the entry that will be replaced, or 0
ENTRY   equ V+66
MOVED   equ V+68                        ; 4 = the head has just been moved
TRIES   equ V+69
CYL     equ V+70
SIDE    equ V+71
SEC     equ V+72
COUNT   equ V+73                        ; 2 bytes
WHAT    equ V+75                        ; 0 LOAD, 1 VERIFY
HADDR   equ V+76                        ; the address and the length for the
HLEN    equ V+78                        ; directory
CHUNK   equ V+80
WORDP   equ V+82
TRACK   equ V+84                        ; for "Disc error on track"

STUBS   equ &4300
NFILES  equ 128
NBLOCKS equ 474                         ; numbered from 1
BLKSIZE equ 1536

        org &C000
        db "AU",2,1
        jp init                         ; &C004: when the Aurora is switched on
        jp entry                        ; &C007: from HOOK

init:   ld hl,.hook
        ld de,HOOK
        ld bc,7
        ldir
        ret
.hook:  ld a,3                          ; (bit 3 is not wired: 1 = TAPE)
        out (SYS),a
        jp &C007

; ---------------------------------------------------------------------------
;  The stubs, copied to STUBS every time. Only relative jumps in them.
; ---------------------------------------------------------------------------
stubs:
; Copy BC bytes from HL to DE with the pages as in A.
s_copy: out (SYS),a
        ldir
s_c2:   ld a,0                          ; (filled in: DOS pages)
        out (SYS),a
        ret
; Call the BASIC ROM at IY. All registers go in and come out.
s_call: push af
s_n1:   ld a,0                          ; (normal pages)
        out (SYS),a
        pop af
        ei
        call STUBS+s_iy-stubs
        di
        push af
s_c3:   ld a,0
        out (SYS),a
        pop af
        ret
s_iy:   jp (iy)
; Back to BASIC.
s_ret:
s_n2:   ld a,0
        out (SYS),a
        ld a,(TTYPE)
        ei
        ret
s_end:
COPY    equ STUBS+s_copy-stubs
ROM     equ STUBS+s_call-stubs
BACK    equ STUBS+s_ret-stubs
NORMAL  equ STUBS+s_n1-stubs+1

; ---------------------------------------------------------------------------
;  In from HOOK: from the end of reading "name" (SAVE, LOAD, VERIFY), from
;  CAT, or from the error Mistake.
; ---------------------------------------------------------------------------
entry:  di
        ld hl,stubs
        ld de,STUBS
        ld bc,s_end-stubs
        ldir
        ld hl,&45ED                     ; the RESET button does nothing now:
        ld (&0066),hl                   ; RETN, in the RAM
        ld a,(SHIFTS)
        and 8                           ; the Caps Lock light stays as it is
        rrca
        or 1
        ld (STUBS+s_n1-stubs+1),a
        ld (STUBS+s_n2-stubs+1),a
        xor 3
        ld (STUBS+s_c2-stubs+1),a
        ld (STUBS+s_c3-stubs+1),a
        out (SYS),a

        ld hl,(STMTIX)                  ; what statement is this?
        ld de,TEXT
        ld bc,24
        call from
        pop hl                          ; where HOOK was called
        push hl
        ld de,err_mistake+3
        or a
        sbc hl,de
        jr z,words
        ld a,(HOOK+1)
        and 8
        jr nz,.no                       ; TAPE: the ROM does it
        ld hl,TEXT
        call skip
        cp T_CAT
        jp z,cat
        cp T_SAVE
        jp z,save
        cp T_LOAD
        ld b,0
        jp z,load
        inc b
        cp T_VERIFY
        jp z,load
.no:    jp BACK

; A Mistake: is the statement one of our words?
words:  ld hl,wordtab
.next:  ld a,(hl)
        or a
        jr z,.none
        ld (WORDP),hl
        push hl
        ld hl,TEXT
        call skip
        pop de
        ex de,hl
.char:  ld a,(hl)
        inc hl
        cp 1
        jr z,.whole
        ld c,a
        ld a,(de)
        inc de
        cp c
        jr z,.char
        dec hl
.past:  ld a,(hl)
        inc hl
        cp 1
        jr nz,.past
.over:  inc hl
        inc hl
        jr .next
.none:  jp BACK
.whole: ld a,(de)                       ; no letter or digit behind it
        call alnum
        jr c,.over
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        push hl
        ex de,hl                        ; IX goes past the word
        ld de,TEXT
        or a
        sbc hl,de
        ex de,hl
        ld ix,(STMTIX)
        add ix,de
        ld (STMTIX),ix                  ; and a Mistake after it is a Mistake
        ret

wordtab: db "DISC",1
        dw w_disc
        db "DISK",1
        dw w_disc
        db "TAPE",1
        dw w_tape
        db "ERASE",1
        dw w_erase
        db "RENAME",1
        dw w_rename
        db T_FOR,"MAT",1                ; (BASIC sees FOR in it)
        dw w_format
        db 0

skip:   ld a,(hl)
        cp ' '
        ret nz
        inc hl
        jr skip
alnum:  cp '0'
        ccf
        ret nc
        cp '9'+1
        ret c
        and &DF
        cp 'A'
        ccf
        ret nc
        cp 'Z'+1
        ret

; ---- the ends ----
; A statement is done. The interpreter's own frame is always at the same
; place: carry on behind its CALL statement.
done:   ld sp,STACKTOP-4
        xor a
        ld (JUMPED),a
        ld (STMTIX),ix
        jp BACK
; An error of our own: HL = the text. Then as in the ROM: " in line 10".
error:  ld sp,STACKTOP
        push hl
        ld iy,cursor_newline
        call ROM
        pop hl
        call say
        ld hl,error_where
        push hl
        jp BACK

w_disc: xor a
        jr dev
w_tape: ld a,8
dev:    or 3
        ld (HOOK+1),a
        jr done

; ---------------------------------------------------------------------------
;  Small things
; ---------------------------------------------------------------------------
; Copy BC bytes from HL to DE, HL as BASIC sees it (ROM, and RAM to &FFFF).
from:   ld a,(NORMAL)
        jp COPY
; and with RAM everywhere
ram:    ld a,(NORMAL)
        and 4
        jp COPY

putc:   ld iy,outc
        jp ROM
; Print the text at HL (in this ROM or in page 0), to a 0.
say:    ld a,(hl)
        or a
        ret z
        inc hl
        call putc
        jr say
nl:     ld iy,newline
        jp ROM
number: ld iy,print_uint
        jp ROM
; Print the name at HL in quotes, without the spaces after it; C = its width.
quoted: push hl
        ld bc,12
        add hl,bc
        ld b,12
.end:   dec hl
        ld a,(hl)
        cp ' '
        jr nz,.len
        djnz .end
.len:   pop hl
        ld c,b
        ld a,'"'
        call putc
        inc b
        jr .go
.c:     ld a,(hl)
        inc hl
        call putc
.go:    djnz .c
        ld a,'"'
        jp putc
; A key in A.
key:    ld iy,get_key
        call ROM
        cp K_ESC
        ret nz
        ld hl,err_escape
        ld sp,STACKTOP
        push hl
        jp BACK
; Ask Y or N; Z = yes.
yes:    ld hl,t_yn
        call say
.k:     call key
        and &DF
        cp 'Y'
        jr z,.is
        cp 'N'
        jr nz,.k
        or a
.is:    push af
        call putc
        call nl
        pop af
        cp 'Y'
        ret

; Read a string expression into the 12 bytes at DE, with spaces behind it.
string: push de
        ld iy,eval_str
        call ROM
        pop de
        push de
        ld h,d
        ld l,e
        ld b,12
.sp:    ld (hl),' '
        inc hl
        djnz .sp
        ld a,(STRLEN)
        cp 13
        jr c,.fits
        ld a,12
.fits:  or a
        jr z,.empty
        ld c,a
        ld b,0
        ld hl,(STRPTR)
        call from
        pop de
        ret
.empty: pop de
        ret
; Must be a name at HL.
named:  ld a,(hl)
        cp ' '
        ret nz
        ld hl,e_name
        jp error

; ---------------------------------------------------------------------------
;  The controller
; ---------------------------------------------------------------------------
; Give command A and wait until it is done. A = the status.
fdc:    out (FCMD),a
.w:     in a,(FCTL)
        add a,a
        jr nc,.w
        in a,(FCMD)
        ret

; The motor on, the head to track 0 and a look whether there is a disc.
mount:  xor a
        out (FCTL),a
        call fdc                        ; RESTORE, 6 ms a step
        ld bc,18000                     ; a good turn: is there an index hole?
.hole:  in a,(FCMD)
        bit 1,a
        jr nz,.disc
        dec bc
        ld a,b
        or c
        jr nz,.hole
        ld hl,e_none
        jp error
.disc:  ld hl,0
        ld de,LABEL
        ld b,11                         ; label, FAT and directory in one go
.s:     push bc
        call rdsec
        pop bc
        jr nz,.not
        inc hl
        djnz .s
        ld hl,LABEL
        ld de,magic
        ld b,5
.m:     ld a,(de)
        cp (hl)
        jr nz,.not
        inc hl
        inc de
        djnz .m
        ret
.not:   ld hl,e_not
        jp error
magic:  db "AUFD",1

; Nothing moves: somebody has taken the disc out.
gone:   ld a,&D0
        out (FCMD),a
        ld hl,e_none
        jp error

; Work out where sector HL is, and take the head there. HL and DE are kept.
goto:   push hl
        push de
        ld de,18
        ld a,-1
        or a
.cyl:   inc a
        sbc hl,de
        jr nc,.cyl
        add hl,de
        ld b,a                          ; B = the track
        ld (TRACK),a
        ld a,l
        ld c,0
        cp 9
        jr c,.s0
        sub 9
        ld c,2
.s0:    inc a
        out (FSEC),a
        ld a,c
        out (FCTL),a
        xor a
        ld (MOVED),a
        in a,(FTRK)
        cp b
        jr nz,.seek
        in a,(FCMD)                     ; there already; does the disc turn?
        add a,a
        jr c,.there
        ld a,b
        out (FDAT),a
        ld a,&10                        ; a step of nothing: that waits for it
        call fdc
        jr .there
.seek:  ld a,b
        out (FDAT),a
        ld a,&10                        ; SEEK
        call fdc
        ld a,4
        ld (MOVED),a
.there: pop de
        pop hl
        ret

; Read sector HL to DE; DE moves on. NZ = it cannot be read. HL is kept.
rdsec:  ld a,3
        ld (TRIES),a
.again: call goto
        push hl
        push de
        ex de,hl
        ld c,FDAT
        ld a,(MOVED)
        or &80
        out (FCMD),a
        ld de,0                         ; the patience: 65536 x 58 T-states, a good
                                        ; second. The chip itself gives up sooner
.l:     in a,(FCTL)
        add a,a
        jr c,.end
        jp m,.byte
        dec de
        ld a,d
        or e
        jr nz,.l
        jp gone
.byte:
        ini
        jp .l
.end:   in a,(FCMD)
        and &1C
        jr nz,.bad
        ex de,hl
        pop hl
        pop hl
        ret
.bad:   call retry
        pop de
        pop hl
        jr nz,.again
        or 1
        ret
; The same into video RAM (its address is set).
rdvid:  ld a,3
        ld (TRIES),a
.again: call goto
        push de
        push hl
        call vaddr
        ld a,(MOVED)
        or &80
        out (FCMD),a
        ld de,0
.l:     in a,(FCTL)
        add a,a
        jr c,.end
        jp m,.byte
        dec de
        ld a,d
        or e
        jr nz,.l
        jp gone
.byte:
        in a,(FDAT)
        out (VDATA),a
        jp .l
.end:   in a,(FCMD)
        and &1C
        jr nz,.bad
        pop hl
        ex (sp),hl
        ld de,512
        add hl,de
        ex de,hl
        pop hl
        ret
.bad:   call retry
        pop hl
        pop de
        jr nz,.again
        or 1
        ret
; Another try, from track 0? Z = no, it was the last.
retry:  xor a
        call fdc
        ld hl,TRIES
        dec (hl)
        ret
; Write to VRAM address DE from here on.
vaddr:  ld a,e
        out (VCTRL),a
        ld a,d
        and &3F
        or &40
        out (VCTRL),a
        ret

; Write 512 bytes from HL to sector DE. Both move on.
wrsec:  ld a,3
        ld (TRIES),a
.again: ex de,hl
        call goto
        ex de,hl
        push hl
        push de
        ld c,FDAT
        ld a,(MOVED)
        or &A0
        out (FCMD),a
        ld de,0
.l:     in a,(FCTL)
        add a,a
        jr c,.end
        jp m,.byte
        dec de
        ld a,d
        or e
        jr nz,.l
        jp gone
.byte:
        outi
        jp .l
.end:   pop de
        in a,(FCMD)
        bit 6,a
        jr nz,.wp
        and &1C
        jr nz,.bad
        pop bc
        inc de
        ret
.bad:   push de
        call retry
        pop de
        pop hl
        jr nz,.again
        jp ebad
.wp:    ld hl,e_wp
        jp error
; Give up: "Disc error on track 12"
ebad:   ld sp,STACKTOP
        ld iy,cursor_newline
        call ROM
        ld hl,e_bad
        call say
        ld a,(TRACK)
        ld l,a
        ld h,0
        call number
        ld hl,error_where
        push hl
        jp BACK

; The FAT, then the directory: that order, so a disc is never worse than it was.
wrdir:  ld hl,LABEL
        ld de,0
        ld b,11
.s:     push bc
        call wrsec
        pop bc
        djnz .s
        ret

; ---------------------------------------------------------------------------
;  Blocks and files
; ---------------------------------------------------------------------------
; HL = the FAT entry of block BC.
fatat:  ld h,b
        ld l,c
        add hl,hl
        ld de,FAT
        add hl,de
        ret
; HL = the first sector of block BC: 15 + 3 x BC.
blksec: ld h,b
        ld l,c
        add hl,hl
        add hl,bc
        ld de,15
        add hl,de
        ret
; HL = how many blocks are free.
free:   ld hl,0
        ld (COUNT),hl
        ld bc,1
.b:     call fatat
        ld a,(hl)
        inc hl
        or (hl)
        jr nz,.used
        ld hl,(COUNT)
        inc hl
        ld (COUNT),hl
.used:  inc bc
        ld hl,NBLOCKS
        or a
        sbc hl,bc
        jr nc,.b
        ld hl,(COUNT)
        ret
; Print HL blocks as K: 1.5 K each.
kbytes: ld d,h
        ld e,l
        srl h
        rr l
        add hl,de
        jp number
; Give back the blocks of the entry at HL.
giveup: ld de,18
        add hl,de
        ld c,(hl)
        inc hl
        ld b,(hl)
.b:     ld a,b
        inc a
        ret z                           ; &FFFF: the end
        call fatat
        ld c,(hl)
        ld (hl),0
        inc hl
        ld b,(hl)
        ld (hl),0
        jr .b

; Look from entry HL on for the name at NAME. A = the type + 1, or 0 for any.
; Z = found, HL = its entry. Otherwise NZ.
find:   ld hl,DIR
findon: ld c,a
.e:     ld a,(hl)
        or a
        jr z,.no
        ld a,c
        or a
        jr z,.any
        cp (hl)
        jr nz,.no
.any:   push hl
        inc hl
        ld de,NAME
        ld b,12
.c:     ld a,(de)
        cp (hl)
        jr nz,.not
        inc de
        inc hl
        djnz .c
        pop hl
        ret
.not:   pop hl
.no:    call nextent
        jr nc,.e
        or 1
        ret
nextent: ld de,32
        add hl,de
        ld a,h
        cp (DIR+NFILES*32)/256
        ccf
        ret

; ---------------------------------------------------------------------------
;  SAVE
; ---------------------------------------------------------------------------
save:   call fromhdr
        ld a,(TTYPE)
        or a
        jr z,.basic
        cp 3
        jr z,.scr
        ld iy,expr                      ; CODE start,length
        call ROM
        push hl
        ld iy,comma_expr
        call ROM
        pop de
        jr .go
.scr:   ld de,0
        ld hl,16384
        jr .go
.basic: ld hl,(PROGEND)
        ld de,BASIC_START
        or a
        sbc hl,de
.go:    ld (LEN),hl
        ld (HLEN),hl
        ld (ADDR),de
        ld (HADDR),de
        ld hl,NAME
        call named
        call mount
        ld hl,0
        ld (OLDENT),hl
        ld a,(NAME+12)
        call find
        jr nz,.new
        ld (OLDENT),hl
        ld hl,t_repl                    ; there is one already
        call say
        ld hl,NAME
        call quoted
        call yes
        jp nz,done
        call mount                      ; (it may be another disc by now)
        ld hl,0
        ld (OLDENT),hl
        ld a,(NAME+12)
        call find
        jr nz,.new
        ld (OLDENT),hl
.new:   ld hl,(OLDENT)                  ; an entry: the old one, or the first free
        ld a,h
        or l
        jr nz,.have
        ld hl,DIR
.f:     ld a,(hl)
        or a
        jr z,.have
        call nextent
        jr nc,.f
        ld hl,e_dir
        jp error
.have:  ld (ENTRY),hl
        ; the new file first; the old one stays until it is there
        ld hl,(LEN)
        ld bc,0
        ld de,BLKSIZE
.cnt:   ld a,h
        or l
        jr z,.cok
        inc bc
        or a
        sbc hl,de
        jr c,.cok
        jr .cnt
.cok:   push bc
        call free
        pop de
        or a
        sbc hl,de
        jr nc,.room
        ld hl,e_full
        jp error
.room:  ld hl,&FFFF
        ld (FIRSTB),hl
        ld hl,FIRSTB
        ld (BLOCK),hl                   ; where the number of the next one goes
        ld bc,0
.blk:   ld hl,(LEN)
        ld a,h
        or l
        jr z,.written
.look:  inc bc                          ; a free block
        call fatat
        ld a,(hl)
        inc hl
        or (hl)
        jr nz,.look
        ld (hl),&FF                     ; the last, for now
        dec hl
        ld (hl),&FF
        push hl
        ld hl,(BLOCK)
        ld (hl),c
        inc hl
        ld (hl),b
        pop hl
        ld (BLOCK),hl
        push bc
        call fetch                      ; the bytes to BUF
        pop bc
        push bc
        call blksec
        ex de,hl
        ld hl,BUF
        ld a,(CHUNK)
.sec:   push af
        call wrsec
        pop af
        dec a
        jr nz,.sec
        pop bc
        jr .blk
.written:
        ld hl,(OLDENT)
        ld a,h
        or l
        call nz,giveup
        ld hl,(ENTRY)
        ld a,(NAME+12)
        ld (hl),a
        inc hl
        ex de,hl
        ld hl,NAME
        ld bc,12
        ldir
        xor a
        ld (de),a
        inc de
        ld hl,HLEN
        call .two
        ld hl,HADDR
        call .two
        ld hl,FIRSTB
        call .two
        call wrdir
        jp done
.two:   ldi
        ldi
        ret

; The next block of the file to BUF; CHUNK = how many sectors that is.
fetch:  ld hl,(LEN)
        ld de,BLKSIZE
        or a
        sbc hl,de
        jr nc,.full
        add hl,de                       ; the last one
        ex de,hl
        ld hl,0
.full:  ld (LEN),hl
        ld b,d
        ld c,e                          ; BC = the bytes in this block
        ld hl,511
        add hl,bc
        srl h
        ld a,h
        ld (CHUNK),a
        ld a,(TTYPE)
        cp 3
        jr z,.vid
        ld hl,(ADDR)
        ld de,BUF
        call from
        ld (ADDR),hl
        ret
.vid:   ld hl,(ADDR)
        ld a,l
        out (VCTRL),a
        ld a,h
        and &3F
        out (VCTRL),a
        add hl,bc
        ld (ADDR),hl
        ld hl,BUF
.v:     in a,(VDATA)
        ld (hl),a
        cpi
        jp pe,.v
        ret

; The name and the type that the ROM has read.
fromhdr: ld hl,HDR+2
        ld de,NAME
        ld bc,12
        ldir
        ld a,(TTYPE)
        inc a
        ld (de),a
        ret

; ---------------------------------------------------------------------------
;  LOAD and VERIFY (B = 1)
; ---------------------------------------------------------------------------
load:   ld a,b
        ld (WHAT),a
        call fromhdr
        ld hl,-1
        ld (HADDR),hl
        ld a,(TTYPE)
        dec a
        jr nz,.noad
        ld iy,at_end                    ; LOAD "x" CODE address
        call ROM
        jr z,.noad
        ld iy,expr
        call ROM
        ld (HADDR),hl
.noad:  call mount
        ld a,(NAME)
        cp ' '
        call z,choose                   ; LOAD "": which one?
        ld a,(NAME+12)
        call find
        jr z,.got
        ld hl,e_nofile
        jp error
.got:   ld de,14
        add hl,de
        ld de,LEN
        ldi
        ldi
        ld de,ADDR
        ldi
        ldi
        ld de,BLOCK
        ldi
        ldi
        ld hl,(LEN)
        ld (HLEN),hl
        ld hl,(HADDR)                   ; an address of our own?
        ld a,h
        and l
        inc a
        jr z,.fromfile
        ld (ADDR),hl
.fromfile:
        ld a,(TTYPE)
        or a
        jr nz,.code
        ld hl,BASIC_START               ; will it fit?
        ld (ADDR),hl
        ld de,(LEN)
        add hl,de
        jr c,.big
        inc h                           ; and 256 bytes to spare
        jr z,.big
        ld de,(HIMEMV)
        ld a,d
        or e
        jr z,.next
        sbc hl,de
        jr c,.next
.big:   ld hl,err_memory
        jr .rom
.code:  cp 3
        jr z,.next
        ld hl,(ADDR)                    ; not below &4000: that is ours
        ld a,h
        cp &40
        jr nc,.next
        ld hl,err_badvalue
.rom:   ld sp,STACKTOP-4
        push hl
        jp BACK

.next:  ld hl,(LEN)
        ld a,h
        or l
        jp z,.end
        ld bc,(BLOCK)
        push bc
        call blksec
        ld (LOGI),hl
        pop bc
        call fatat
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        ld (BLOCK),hl
        ld b,3
.sec:   push bc
        call onesec
        pop bc
        ld hl,(LEN)
        ld a,h
        or l
        jr z,.end
        djnz .sec
        jr .next
.end:   ld a,(TTYPE)
        ld hl,WHAT
        or (hl)
        jp nz,done
        ld hl,(HLEN)
        ld de,BASIC_START
        add hl,de
        ld (PROGEND),hl
        ld iy,basic_clear
        call ROM
        ld sp,STACKTOP
        ld hl,basic_ready
        push hl
        jp BACK

; One sector (LOGI) of the file to its place.
onesec: ld hl,(LEN)
        ld de,512
        or a
        sbc hl,de
        jr nc,.whole
        add hl,de                       ; the last few bytes
        ex de,hl
        ld hl,0
.whole: ld (LEN),hl
        push de                         ; the bytes in this one
        ld a,(WHAT)
        or a
        jr nz,.buf
        ld a,(TTYPE)
        cp 3
        jr z,.vid
        ld a,d
        cp 2
        jr nz,.buf
        ld de,(ADDR)                    ; straight to its place
        ld hl,(LOGI)
        call rdsec
        jr .on
.vid:   ld de,(ADDR)
        ld hl,(LOGI)
        call rdvid
.on:    jp nz,ebad
        ld (ADDR),de
        pop bc
        jr .step
.buf:   ld de,BUF
        ld hl,(LOGI)
        call rdsec
        jp nz,ebad
        pop bc
        ld hl,(ADDR)
        ld a,(WHAT)
        or a
        jr nz,.verify
        ex de,hl
        ld hl,BUF
        call ram
        ld (ADDR),de
.step:  ld hl,(LOGI)
        inc hl
        ld (LOGI),hl
        ret
.verify: push bc
        ld a,(TTYPE)
        cp 3
        jr z,.vv
        ld de,BUF+512
        call from
        jr .cmp
.vv:    ld a,l
        out (VCTRL),a
        ld a,h
        out (VCTRL),a
        add hl,bc
        ex de,hl
        ld hl,BUF+512
.vl:    in a,(VDATA)
        ld (hl),a
        cpi
        jp pe,.vl
        ex de,hl
.cmp:   ld (ADDR),hl
        pop bc
        ld hl,BUF
        ld de,BUF+512
.c:     ld a,(de)
        inc de
        cpi
        jr nz,.differs
        jp pe,.c
        jr .step
.differs: ld hl,e_verify
        jp error

; LOAD "": the files of this type with a number before them. The one chosen
; goes to NAME.
choose: ld b,0
        ld hl,DIR
.e:     ld a,(NAME+12)
        cp (hl)
        jr nz,.no
        inc b
        push bc
        push hl
        ld l,b
        ld h,0
        ld a,b
        cp 10
        ld a,' '
        call c,putc
        call number
        ld a,' '
        call putc
        pop hl
        push hl
        inc hl
        call quoted
        call nl
        pop hl
        pop bc
        ld a,b                          ; a screen full: wait for a key
        and 15
        jr nz,.no
        push bc
        push hl
        call more
        pop hl
        pop bc
.no:    call nextent
        jr nc,.e
        ld a,b
        or a
        jr nz,.some
        ld hl,e_nofile
        jp error
.some:  ld c,b                          ; C = how many
        ld b,0
        ld hl,t_which
        call say
.k:     push bc
        call key
        pop bc
        cp K_RET
        jr z,.ret
        cp K_DEL
        jr z,.del
        sub '0'
        cp 10
        jr nc,.k
        ld e,a
        ld a,b                          ; 10 x what there was + this one
        cp 13
        jr nc,.k
        add a,a
        ld d,a
        add a,a
        add a,a
        add a,d
        add a,e
        jr z,.k
        ld b,a
        ld a,e
        add a,'0'
.show:  call putc
        jr .k
.del:   ld a,b
        or a
        jr z,.k
        ld d,-1                         ; / 10
.d:     inc d
        sub 10
        jr nc,.d
        ld b,d
        ld a,K_DEL
        jr .show
.ret:   ld a,b
        or a
        jr z,.k
        ld a,c
        cp b
        jr c,.k                         ; there are not so many
        push bc
        call nl
        pop bc
        ld hl,DIR
.f:     ld a,(NAME+12)
        cp (hl)
        jr nz,.fn
        dec b
        jr z,.this
.fn:    call nextent
        jr .f
.this:  inc hl
        ld de,NAME
        ld bc,12
        ldir
        ret

more:   ld hl,t_more
        call say
        call key
        jp nl

; ---------------------------------------------------------------------------
;  CAT
; ---------------------------------------------------------------------------
cat:    call mount
        ld iy,cursor_newline
        call ROM
        ld hl,t_disc
        call say
        ld hl,LABEL+8
        call quoted
        call nl
        ld b,0
        ld hl,DIR
.e:     ld a,(hl)
        or a
        jr z,.no
        inc b
        push bc
        push hl
        push hl
        dec a
        ld hl,t_basic
        jr z,.t
        dec a
        ld hl,t_code
        jr z,.t
        ld hl,t_screen
.t:     call say
        pop hl
        inc hl
        push hl
        call quoted
        ld a,13                         ; to the next column
        sub c
        ld b,a
.pad:   ld a,' '
        call putc
        djnz .pad
        pop hl
        ld de,13
        add hl,de
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        call number
        call nl
        pop hl
        pop bc
        ld a,b
        and 15
        jr nz,.no
        push bc
        push hl
        call more
        pop hl
        pop bc
.no:    call nextent
        jr nc,.e
        ld l,b
        ld h,0
        push bc
        call number
        ld hl,t_file
        call say
        pop bc
        dec b
        ld a,'s'
        call nz,putc
        ld hl,t_comma
        call say
        call free
        call kbytes
        ld hl,t_free
        call say
        call nl
        jp done

; ---------------------------------------------------------------------------
;  ERASE "name" and RENAME "old","new": every type of that name
; ---------------------------------------------------------------------------
w_erase: ld de,NAME
        call string
        ld hl,NAME
        call named
        call mount
        xor a
        call find
        jr nz,nofile
.one:   push hl
        call giveup
        pop hl
        ld (hl),0
        xor a
        call findon
        jr z,.one
        jr store
nofile: ld hl,e_nofile
        jp error
store:  call wrdir
        jp done

w_rename:
        ld de,NAME2
        call string
        ld a,','
        ld iy,expect
        call ROM
        ld de,NAME
        call string
        ld hl,NAME
        call named
        call mount
        xor a
        call find
        jr nz,.free
        ld hl,e_taken
        jp error
.free:  ld hl,NAME                      ; now NAME is the old one
        ld de,NAME2
        ld b,12
.x:     ld a,(de)
        ld c,(hl)
        ld (hl),a
        ld a,c
        ld (de),a
        inc hl
        inc de
        djnz .x
        xor a
        call find
        jr nz,nofile
.one:   push hl
        inc hl
        ex de,hl
        ld hl,NAME2
        ld bc,12
        ldir
        pop hl
        xor a
        call findon
        jr z,.one
        jr store

; ---------------------------------------------------------------------------
;  FORMAT "name"
; ---------------------------------------------------------------------------
w_format:
        ld de,NAME
        call string
        ld hl,NAME
        call named
        ld hl,t_all
        call say
        call yes
        jp nz,done
        xor a
        out (FCTL),a
        call fdc                        ; to track 0
        ld bc,18000
.hole:  in a,(FCMD)
        bit 1,a
        jr nz,.in
        dec bc
        ld a,b
        or c
        jr nz,.hole
        ld hl,e_none
        jp error
.in:    ; a track in memory, once; then only its numbers change
        ld hl,TRKBUF
        ld a,&4E
        ld b,146
        call fill
        ld c,1
.s:     push bc
        ld de,idmark
        call pattern
        pop bc
        push bc
        ld a,c                          ; the number of the sector
        ld de,-(FSID+1)
        push hl
        add hl,de
        ld (hl),a
        pop hl
        ld bc,512
.e5:    ld (hl),&E5
        inc hl
        dec bc
        ld a,b
        or c
        jr nz,.e5
        ld (hl),&F7
        inc hl
        ld a,&4E
        ld b,84
        call fill
        pop bc
        inc c
        ld a,c
        cp 10
        jr nz,.s
        ld a,&4E
        ld b,0
        call fill
        call fill
        xor a
        ld (CYL),a
.track: ld iy,cursor_newline            ; "Track 12" over itself
        ld a,(CYL)
        or a
        call z,ROM
        xor a
        ld (CURX),a
        ld hl,t_track
        call say
        ld a,(CYL)
        ld l,a
        ld h,0
        call number
        xor a
        call side
        ld a,2
        call side
        ld a,(CYL)
        inc a
        ld (CYL),a
        cp 80
        jr z,.empty
        ld a,&50                        ; one step in
        call fdc
        jr .track
.empty: call nl
        ld hl,LABEL                     ; label, FAT and directory: nothing in them
        ld bc,11*512
.z:     ld (hl),0
        inc hl
        dec bc
        ld a,b
        or c
        jr nz,.z
        ld hl,magic
        ld de,LABEL
        ld bc,5
        ldir
        ld hl,NAME
        ld de,LABEL+8
        ld bc,12
        ldir
        ld hl,&FFFF                     ; there is no block 0
        ld (FAT),hl
        call wrdir
        call free
        call kbytes
        ld hl,t_free
        call say
        call nl
        jp done

; Write one side: A = 0 or 2.
side:   out (FCTL),a
        rrca
        ld c,a
        ld b,9                          ; the track and the side in the nine marks
        ld hl,TRKBUF+146+16
        ld a,(CYL)
        ld (TRACK),a
.p:     ld (hl),a
        inc hl
        ld (hl),c
        ld de,655
        add hl,de
        djnz .p
        ld a,3
        ld (TRIES),a
.again: ld hl,TRKBUF
        ld c,FDAT
        ld a,&F4                        ; WRITE TRACK
        out (FCMD),a
        ld de,0
.l:     in a,(FCTL)
        add a,a
        jr c,.end
        jp m,.byte
        dec de
        ld a,d
        or e
        jr nz,.l
        jp gone
.byte:
        outi
        jp .l
.end:   in a,(FCMD)
        bit 6,a
        jr nz,.wp
        and 4
        ret z
        ld hl,TRIES
        dec (hl)
        jr nz,.again
        jp ebad
.wp:    ld hl,e_wp
        jp error

; B (0 = 256) times A at HL.
fill:   ld (hl),a
        inc hl
        djnz fill
        ret
; Runs of bytes from DE to HL: count, byte, to a count of 0.
pattern: ld a,(de)
        or a
        ret z
        ld b,a
        inc de
        ld a,(de)
        inc de
        call fill
        jr pattern
; What stands before the data of every sector; the controller makes A1 of F5
; and two bytes of checksum of F7.
idmark: db 12,0, 3,&F5, 1,&FE, 1,0, 1,0, 1,0, 1,2, 1,&F7, 22,&4E
        db 12,0, 3,&F5, 1,&FB, 0
FSID    equ 1+3+12+22+1+1               ; back from the data to the sector number

t_yn:    db " (Y/N) ",0
t_repl:  db "Replace ",0
t_which: db "Which one? ",0
t_more:  db "Any key for more",0
t_disc:  db "Disc ",0
t_basic: db "BASIC  ",0
t_code:  db "CODE   ",0
t_screen: db "SCREEN ",0
t_file:  db " file",0
t_comma: db ", ",0
t_free:  db "K free",0
t_track: db "Track ",0
t_all:   db "This empties the disc. Sure?",0
e_none:  db "No disc in the drive",0
e_not:   db "Not an Aurora disc (FORMAT it?)",0
e_nofile: db "No such file",0
e_full:  db "Disc full",0
e_dir:   db "Too many files",0
e_wp:    db "The disc is write protected",0
e_bad:   db "Disc error on track ",0
e_name:  db "It needs a name",0
e_taken: db "That name is taken",0
e_verify: db "Verify failed",0
