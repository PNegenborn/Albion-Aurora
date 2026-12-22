; ===========================================================================
;  The stage of Manchester Magic: the title page of every game of ours.
;  Pictures and map come from tools/magic.js. The curtains, the boards and the
;  hat are over the sprites, so everybody can go off, or into the hat.
; ===========================================================================
draw_stage:
        ld hl,MAP
        call setw
        ld hl,g_stagemap
        ld bc,32*24
.l:     ld a,(hl)
        inc hl
        push hl
        ld hl,0
        cp 255
        jr z,.out
        cp STAGE_OVER
        ld de,T_STAGE
        jr c,.under
        ld de,T_STAGE+&800      ; over the sprites
.under: ld l,a
        add hl,de
.out:   ld a,l
        out (VDATA),a
        ld a,h
        nop
        out (VDATA),a
        pop hl
        dec bc
        ld a,b
        or c
        jr nz,.l
        ret

; The bulbs run round the sign: two tiles that change places, four times a
; second.
bulbs:  ld a,(clock)
        and 15
        ret nz
        ld hl,T_STAGE*32
        call setw
        ld a,(clock)
        and 16
        ld hl,g_stage
        jr z,.a
        ld hl,g_stage+32
.a:     push hl
        call .tile
        pop hl
        ld a,l                  ; and the other one
        cp g_stage&255
        ld hl,g_stage+32
        jr z,.tile
        ld hl,g_stage
.tile:  ld bc,32
        jp copy
