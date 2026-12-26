; ===========================================================================
;  4. SOLID. A cuboctahedron: six squares and eight triangles. How it turns is
;  in a table. The corners, what can be seen, the light, the sides and every
;  line of every face are worked out here, 25 times a second, in RAM; then it
;  goes to IRIS as sixteen sprites of double size. So it is in front of
;  everything, and it can go anywhere.
;  The sky and the floor are one register at a time: colour 0 for the sky, and
;  for the floor the vertical scroll, that jumps between two floors with the
;  colours exchanged wherever a row of squares begins.
; ===========================================================================
solid:  call newpart
        ld hl,z_floor
        ld de,0
        call unz
        call letters
        ld hl,z_rest
        ld de,(LETS+LETN)*32
        call unz
        ld hl,z_stile
        ld de,SHADOW*32
        call unz
        ld hl,z_smap
        ld de,&3000
        call unz
        ld hl,OBJ*32            ; both sets of sprites empty
        call setw
        ld bc,&1000
.e:     xor a
        out (VDATA),a
        dec bc
        ld a,b
        or c
        jr nz,.e
        ld hl,x_solid
        ld de,&3080
        call t_begin
        ld c,R_NAMES
        ld a,&30
        call vreg
        ld hl,o_pots
        ld bc,&0F11
.p:     ld a,(hl)
        inc hl
        call vreg
        inc c
        djnz .p
        xor a
        ld (shown),a
        ld (fcount),a
        ld (swaying),a
        ld hl,o_turn
        ld (turn),hl
        ld hl,sprites           ; what never changes in the two tables
        ld c,OBJ - 256
.set:   ld de,o_tiles
        ld b,16
.one:   inc l
        inc l
        ld a,(de)
        inc de
        add a,c
        ld (hl),a
        inc l
        ld (hl),1
        inc l
        djnz .one
        ld l,0
        inc h
        ld a,c
        add a,64
        ld c,a
        cp OBJ - 256 + 128
        jr nz,.set
        call o_where
        di
        ld hl,o_sky             ; the sky is always the same
        ld de,evlist
        ld bc,O_SKY
        ldir
        ld hl,i_ev
        ld (VEC),hl
        call i_begin
        ld a,&75
        ld c,0
        call vreg
        ei
.frame: call o_draw
        call o_copy
        ld hl,fcount            ; wait for the end of a picture, at least two
.new:   ld b,(hl)               ; since the last time
.wait:  ld a,(hl)
        cp b
        jr z,.wait
        cp 2
        jr c,.new
        ld (hl),0
        call o_place
        call t_column
        ld a,(shown)
        xor 1
        ld (shown),a
        call o_where
        call keys
        ret c
        jr z,.frame
        ret

; ---- the interrupt: one register, just behind the picture; then look up what
; comes next. It leaves the right register chosen, so the first OUT is soon.
i_ev:   push af
i_val:  ld a,0
        out (VVAL),a
        in a,(VCTRL)
        rlca
        jr c,i_fr
        push hl
i_evp:  ld hl,evlist
        ld a,R_LINE
        out (VREG),a
        ld a,(hl)
        out (VVAL),a
        inc l
        ld a,(hl)
        out (VREG),a
        inc l
        ld a,(hl)
        ld (i_val+1),a
        inc l
        ld a,l
        ld (i_evp+1),a
        pop hl
        pop af
        ei
        ret
; the end of the picture
i_fr:   push bc
        push de
        push hl
        call music
        ld hl,fcount
        inc (hl)
        ld a,(scroll)
        add a,2
        ld (scroll),a
        call i_begin
        pop hl
        pop de
        pop bc
        pop af
        ei
        ret
i_begin:
        ld c,R_VS
        xor a
        call vreg
        ld a,(scroll)
        ld (evlist+O_HS),a
        ld a,(beat)             ; the floor: 48 steps to a square
        ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        ld de,o_floor
        add hl,de
        ld de,evlist+O_SKY
        ld a,(beats)
        rrca
        ld c,0
        jr nc,.even
        ld c,64
.even:  ld a,127
        ld (de),a
        inc e
        ld a,R_VS
        ld (de),a
        inc e
        ld a,c
        ld (de),a
        inc e
.l:     ld a,(hl)
        inc hl
        ld (de),a
        inc e
        inc a
        jr z,.end
        ld a,R_VS
        ld (de),a
        inc e
        ld a,c
        xor 64
        ld c,a
        ld (de),a
        inc e
        jr .l
.end:   ld a,16                 ; line 255 never comes: this is for the frame
        ld (de),a
        inc e
        xor a
        ld (de),a
        ld hl,evlist
        ld a,(hl)
        ld c,R_LINE
        call vreg
        inc l
        ld a,(hl)
        out (VREG),a
        inc l
        ld a,(hl)
        ld (i_val+1),a
        inc l
        ld a,l
        ld (i_evp+1),a
        ret

; ---- where it is: sixteen sprites and the shadow ----
o_place:
        ld a,(swaying)
        add a,3
        ld (swaying),a
        ld l,a
        ld h,sine/256
        ld a,(hl)
        sra a
        ld b,a
        sra a
        sra a
        neg
        add a,b                 ; three eighths
        add a,64
        ld c,a                  ; x, 17 to 111
        ld a,(beat)
        ld l,a
        ld h,o_bounce/256
        ld d,(hl)               ; y
        add a,64
        ld l,a
        ld e,(hl)               ; the size of the shadow
        push de
        ld a,(shown)            ; there are two tables, one for each set of
        xor 1                   ; tiles; the numbers of the tiles never change
        add a,sprites/256
        ld h,a
        ld l,0
        ld b,4
.row:   ld a,c
        ld e,4
.col:   ld (hl),d
        inc l
        ld (hl),a
        inc l
        inc l
        inc l
        add a,32
        dec e
        jr nz,.col
        ld a,d
        add a,32
        ld d,a
        djnz .row
        pop de
        ld b,0                  ; the shadow: four, the right half mirrored
        ld a,c
        call .half
        inc e
        inc e
        ld a,c
        add a,32
        call .half
        ld b,2
        ld a,c
        add a,64
        call .half
        dec e
        dec e
        ld a,c
        add a,96
        call .half
        ld (hl),&D0
        ex de,hl
        ld hl,SPRTAB
        call setw
        ex de,hl
        ld l,0
        ld bc,81*256+VDATA
        otir
        ret
.half:  ld (hl),175
        inc l
        ld (hl),a
        inc l
        ld (hl),e
        inc l
        ld a,1
        or b
        ld (hl),a
        inc l
        ret

; ---------------------------------------------------------------------------
;  Draw it in BUF: 64 lines of 32 bytes
; ---------------------------------------------------------------------------
o_draw: ld (spkeep),sp
        ld sp,BUF+60*32         ; empty. An interrupt puts its things below,
        ld hl,0                 ; where it has to be empty yet
        ld b,56
.wipe:  push hl
        push hl
        push hl
        push hl
        push hl
        push hl
        push hl
        push hl
        push hl
        push hl
        push hl
        push hl
        push hl
        push hl
        push hl
        push hl
        djnz .wipe
        ld sp,(spkeep)
        ld hl,(turn)
        ld de,mat
        ld bc,12
        ldir
        ld a,h
        cp o_turnend/256
        jr c,.on
        ld hl,o_turn
.on:    ld (turn),hl
; the corners: one axis plus or minus another, and back to front
        ld ix,vtx
        ld hl,mat
        call o_four             ; 0 and 1
        ld hl,mat
        call o_four2            ; 0 and 2
        ld hl,mat+1
        call o_four             ; 1 and 2
INCLUDE "faces.inc"
        ret

o_four: ld bc,0
        jr o_4
o_four2: ld bc,1
o_4:    ld a,1
        add a,c
        ld c,a
        ld (.o1+1),a
        ld (.o2+1),a
        ld (.o3+1),a
        ld a,(hl)               ; x
        ld b,a
        ld e,l
.o1:    ld a,0
        add a,l
        ld l,a
        ld a,(hl)
        ld c,a
        add a,b
        ld (sx),a
        ld a,b
        sub c
        ld (dx),a
        ld a,e
        add a,3
        ld l,a
        ld e,a
        ld b,(hl)               ; y
.o2:    ld a,0
        add a,l
        ld l,a
        ld a,(hl)
        ld c,a
        add a,b
        ld (sy),a
        ld a,b
        sub c
        ld (dy),a
        ld a,e
        add a,3
        ld l,a
        ld b,(hl)               ; z
.o3:    ld a,0
        add a,l
        ld l,a
        ld a,(hl)
        ld c,a
        add a,b
        ld (sz),a
        ld a,b
        sub c
        ld (dz),a
        ld a,(sx)
        ld d,a
        ld a,(sy)
        ld e,a
        ld a,(sz)
        call o_two
        ld a,(dx)
        ld d,a
        ld a,(dy)
        ld e,a
        ld a,(dz)
; D, E and A = x, y and z: this corner and the one opposite to it
o_two:  push af
        call o_project
        pop af
        neg
        ld b,a
        xor a
        sub d
        ld d,a
        xor a
        sub e
        ld e,a
        ld a,b
o_project:                      ; x times the size at that depth, with a table
        ld l,a                  ; of squares: xf = (x+f)^2/4 - (x-f)^2/4
        ld h,o_persp/256
        ld c,(hl)
        ld h,o_square/256
        ld a,d
        add a,c
        ld l,a
        ld b,(hl)
        ld a,d
        sub c
        ld l,a
        ld a,b
        sub (hl)
        ld l,a
        ld h,o_round/256
        ld a,(hl)
        ld (ix+0),a
        ld h,o_square/256
        ld a,e
        add a,c
        ld l,a
        ld b,(hl)
        ld a,e
        sub c
        ld l,a
        ld a,b
        sub (hl)
        ld l,a
        ld h,o_round/256
        ld a,(hl)
        ld (ix+1),a
        inc ix
        inc ix
        ret

; A side of a face, from HL to DE (y, x). Going down it is on the right, going
; up on the left. IXL and IXH: the first line and the last
o_edge: ld a,h
        cp ixl
        jr nc,.min
        ld ixl,a
.min:   cp ixh
        jr c,.max
        ld ixh,a
.max:   ld c,64
        cp d
        ret z
        jr c,.down
        ex de,hl
        ld c,0
.down:  ld a,h                  ; where in the table of sides
        add a,c
        ld c,a
        ld a,d
        sub h
        ld b,a                  ; so many lines
        add a,a
        add a,a
        neg
        add a,o_walk_end & 255
        ld (.go+1),a
        ld a,e
        sub l
        ld h,l                  ; begin in the middle of a dot
        ld l,128
        jr c,.left
        ld d,a                  ; so many dots to the right: look it up
        and 3
        rrca
        rrca
        or b
        ld iyl,a
        ld a,d
        rrca
        rrca
        and 63
        add a,o_slope/256
        ld iyh,a
        ld e,(iy+0)
        add a,SLOPES
        ld iyh,a
        ld d,(iy+0)
        jr .walk
.left:  neg
        ld d,a
        and 3
        rrca
        rrca
        or b
        ld iyl,a
        ld a,d
        rrca
        rrca
        and 63
        add a,o_slope/256
        ld iyh,a
        ld e,(iy+0)
        add a,SLOPES
        ld iyh,a
        ld d,(iy+0)
        xor a
        sub e
        ld e,a
        sbc a,a
        sub d
        ld d,a
.walk:  ld b,sides/256
.go:    jp o_walk
        align 256
o_walk:
INCLUDE "walk.inc"
o_walk_end:
        ret

; Fill a face. C = two dots, (.mix) = what to exchange on the next line.
; The row of LD (DE),A below is two bytes for every two dots. So the place to
; jump in is its end minus the right side plus the left side, and one further
; for every side that is on half a byte.
o_fill: ld a,ixh
        sub ixl
        ret z
        ld h,a
        ld a,ixl
        ld l,a
        ld a,h
        ld h,sides/256
        ld ixh,a
        bit 0,l
        jr z,.row
        ld a,c
.mix2:  xor 0
        ld c,a
.row:   ld b,(hl)               ; the left side
        set 6,l
        ld a,b
        sub (hl)                ; and the right side
        jr nc,.none
        add a,o_run_end & 255
        ld (.run+1),a
        ld a,(hl)
        set 7,l
        ld d,(hl)               ; where the line is in BUF
        res 6,l
        srl a
        jr c,.right
.left:  ld a,b
        srl a
        jr c,.half
        or (hl)
        ld e,a
.go:    ld a,c
.run:   jp o_run
.none:  res 6,l
        jr .next
.done:  res 7,l
.next:  inc l
        ld a,c
.mix:   xor 0
        ld c,a
        dec ixh
        jp nz,.row
        ret
.right: or (hl)                 ; half a byte on the right
        ld e,a
        ld a,(de)
        xor c
        and 15
        xor c
        ld (de),a
        ld a,(.run+1)
        inc a
        ld (.run+1),a
        jp .left
.half:  or (hl)                 ; and on the left
        ld e,a
        ld a,(de)
        xor c
        and &F0
        xor c
        ld (de),a
        inc e
        ld a,(.run+1)
        inc a
        ld (.run+1),a
        jp .go
        align 64
o_run:
INCLUDE "run.inc"
o_run_end:
        jp o_fill.done

; To IRIS, in one go. The address has been set when the last picture was shown
o_copy: ld c,VDATA
INCLUDE "copy.inc"
        ret
o_where: ld a,(shown)
        xor 1
        rrca
        rrca
        rrca
        rrca                    ; the set that is not to be seen, &800 further
        rrca
        and 8
        add a,OBJ/8
        ld h,a
        ld l,2*32
        jp setw
sx      equ V+48
sy      equ V+49
sz      equ V+50
dx      equ V+51
dy      equ V+52
dz      equ V+53
