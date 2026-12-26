// Chapter 8 of Volume 2: BASIC and machine code together.
'use strict';
const { assemble } = require('./asm.js');
const PAINT = `; every letter in one colour
start:  jr go
pot:    db 14           ; &E002
go:     di
        in a,(&11)
        ld hl,&7801     ; &3801, write
        ld bc,960
.more:  ld a,l
        out (&11),a
        ld a,h
        out (&11),a
        ld a,(pot)
        out (&10),a
        inc hl          ; past letter
        inc hl
        dec bc
        ld a,b
        or c
        jr nz,.more
        ei
        ret`;
const { image, written } = assemble('        org &E000\n' + PAINT + '\n'), bytes = []; for (let i = 0xe000; written[i]; i++) bytes.push(image[i]);
const DATA = []; for (let i = 0; i < bytes.length; i += 8) DATA.push(`${200 + DATA.length * 10} DATA ${bytes.slice(i, i + 8).join(',')}`);
const END = '&' + (0xe000 + bytes.length - 1).toString(16).toUpperCase();
module.exports = {
  PAINTED: { bytes, END, total: bytes.reduce((a, b) => a + b, 0) },
  listings: {
    seek: { text: `10 c=0
20 FOR i=0 TO &3FFF
30 IF PEEK(i)=201 THEN c=c+1
40 NEXT
50 PRINT c` },
    counter: { asm: true, text: `; how often is it in the ROM?
start:  jr go
what:   db 0            ; &E002
go:     ld a,(what)
        ld c,a
        ld de,0         ; where we look
        ld hl,0         ; how many
.more:  ld a,(de)
        cp c
        jr nz,.no
        inc hl
.no:    inc de
        ld a,d
        cp &40          ; ROM ends here
        jr nz,.more
        ret             ; HL to BASIC` },
    asking: { text: `10 HIMEM &E000
20 LOAD "COUNTER.BIN" CODE
30 INPUT "WHICH BYTE";b
40 POKE &E002,b
50 PRINT USR(&E000);" TIMES"` },
    paint: { asm: true, text: PAINT },
    maker: { text: `10 n=200
20 FOR a=&E000 TO ${END} STEP 8
30 PRINT n;" DATA ";PEEK(a);
40 FOR i=a+1 TO a+7
50 IF i<=${END} THEN PRINT ",";PEEK(i);
60 NEXT i
70 PRINT:n=n+10
80 NEXT a` },
    typein: { text: `10 HIMEM &E000
20 t=0
30 FOR a=&E000 TO ${END}
40 READ b:POKE a,b:t=t+b
50 NEXT
60 IF t<>${bytes.reduce((a, b) => a + b, 0)} THEN PRINT "LOOK AT THE DATA":END
70 CLS
80 FOR i=1 TO 20
90 PRINT TAB(i);"FRIDAY NIGHT"
100 NEXT
110 FOR c=9 TO 15
120 POKE &E002,c:CALL &E000
130 WAIT 10
140 NEXT
150 GOTO 110
${DATA.join('\n')}` },
    waltz: { asm: true, with: 'waltz2,music,music2,score,psg', text: `; a waltz underneath BASIC
start:  jp on           ; &E000
        jp off          ; &E003
on:     di
        ld hl,&FE00     ; 257 times &FD
        ld de,&FE01
        ld bc,256
        ld (hl),&FD
        ldir
        ld a,&C3        ; JP
        ld (&FDFD),a
        ld hl,bell
        ld (&FDFE),hl   ; to here
        ld a,&FE
        ld i,a
        im 2
        call sound
        ei
        ret
off:    di
        im 1            ; as it was
        call hush
        ei
        ret` },
    waltz2: { part: true, text: `; fifty times a second
bell:   push hl
        ld hl,.back
        push hl
        jp &0038        ; BASIC first
.back:  push af
        ld a,(&4000)    ; TIME
        ld hl,seen
        cp (hl)         ; new picture?
        jr z,.no
        ld (hl),a
        push bc
        push de
        push ix
        call music
        pop ix
        pop de
        pop bc
.no:    pop af
        pop hl
        ret
seen:   db 0` },
    waltzbas: { text: `10 HIMEM &E000
20 LOAD "WALTZ.BIN" CODE
30 CALL &E000
40 PRINT "MAY I HAVE THIS DANCE?"` },
  },
};
