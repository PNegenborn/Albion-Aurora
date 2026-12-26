; ===========================================================================
;  ALBION SC-1 SERVICE CARTRIDGE, issue 2
;  (C) 1985 Albion Micro Ltd, Manchester
;
;  Plugs into the expansion slot. The ROM finds "AU", type 1, and jumps to
;  &C004 with the cartridge switched in and interrupts off (SYSTEM.md, 5).
;  First the test card, as in issue 1; T goes to the tests of the machine.
;  bench.asm is the same thing for the socket of the BASIC ROM.
;  Build with: node tools/build.js
; ===========================================================================
MYSYS   equ 2               ; port &00 in the tests: cartridge in, BASIC ROM out
CARDSYS equ 7               ; and in the test card: both in, the light on
RAMLO   equ &00             ; the 48K of RAM that can be seen from here:
RAMHI   equ &C0             ; its first page, and the first after it
HIDLO   equ &C0             ; the 16K behind this ROM
HIDHI   equ &00
SUMSYS  equ MYSYS+1         ; what to add up: the BASIC ROM
SUMLEN  equ &4000

        org &C000
        db "AU"             ; signature
        db 1                ; type 1: autostart
        db 2                ; issue 2
        include "card.asm"
        include "service.asm"
ROMSUM: dw 0                ; (filled in by tools/build.js)
