; ===========================================================================
;  ALBION BENCH ROM: the tests of the SC-1, for the socket of the BASIC ROM
;  (C) 1985 Albion Micro Ltd, Manchester
;
;  A cartridge is only started by a BASIC ROM that works, in a machine with
;  RAM that works. This one needs a processor, a clock and itself.
;  Build with: node tools/build.js
; ===========================================================================
MYSYS   equ 1               ; port &00: this ROM in
CARDSYS equ 5
RAMLO   equ &40             ; the RAM that can be seen from here
RAMHI   equ &00
HIDLO   equ &00             ; the 16K behind this ROM
HIDHI   equ &40
SUMSYS  equ MYSYS           ; adds up itself, without the sum at the end
SUMLEN  equ &3FFE

        org &0000
        di
        jp bench
        org &0038
        ei
        ret
        org &0066           ; the RESET button
        retn
        org &0080
        include "card.asm"
        include "service.asm"
        org &3FFE
ROMSUM: dw 0                ; (filled in by tools/build.js)
