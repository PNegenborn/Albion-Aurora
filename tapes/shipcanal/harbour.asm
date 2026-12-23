; ===========================================================================
;  SHIP CANAL: SHORE LEAVE
;
;  After the first lock she lies in a harbour, and Nell, the ship's cook, goes
;  ashore for the cargo: a warehouse of five storeys with ladders, a goods
;  lift, a pallet on a crane, and doors that open with a key of the same sign.
;  The tide comes up through the floors. What she finds goes straight to the
;  ship: coal, planks for the hull, and time.
; ===========================================================================

HMAP    equ &FA80               ; the building: rows 1-21, 32 columns
HV      equ &FD20               ; variables, up to &FDFE
nx      equ HV                  ; Nell: left and top of her 16 x 16
ny      equ HV+1
nyf     equ HV+2                ; a fraction of a line
nvy     equ HV+3                ; 2, signed, x 256
ndir    equ HV+5                ; 0 looks right, 2 left
nclimb  equ HV+6
nfall   equ HV+7                ; lines she has fallen
non     equ HV+8                ; 0 a floor, 1 the lift, 2 the pallet
nair    equ HV+9
nkey    equ HV+10               ; the key she has, or 0
nhearts equ HV+11
nsafe   equ HV+12               ; nothing can happen to her
nstun   equ HV+13
ngot    equ HV+14
nwalk   equ HV+15
lifty   equ HV+16
liftd   equ HV+17
liftT   equ HV+18
palx    equ HV+19
pald    equ HV+20
palT    equ HV+21
tide    equ HV+22               ; the line where the water is
tideT   equ HV+23
hskip   equ HV+24               ; the key she has just put down
hdone   equ HV+25
hidx    equ HV+26
hitems  equ HV+32               ; 12 x [kind][column][row]
hfolk   equ HV+72               ; 6 x [kind][x][y][way][first x][last x][timer][-]
HT      equ T_WORLD+H0
LOWTIDE equ 186                ; still under the floor
HIGHTIDE equ 107

; Carry: ESC.
harbour:
        call flat
        ld hl,HT*32
        call setw
        ld hl,g_htiles
        ld bc,N_HT*32
        call copy
        ld hl,T_SPR*32
        call setw
        ld hl,g_hpics
        ld bc,N_HP*128
        call copy
        ld hl,HV
        ld de,HV+1
        ld bc,&DE
        ld (hl),0
        ldir
        ld hl,g_hmap            ; [how many][tile]
        ld de,HMAP
.unp:   ld b,(hl)
        inc b
        dec b
        jr z,.und
        inc hl
        ld a,(hl)
        inc hl
.un:    ld (de),a
        inc de
        djnz .un
        jr .unp
.und:   ld hl,g_hitems
        ld de,hitems
        ld bc,36
        ldir
        ld hl,g_hfolk
        ld de,hfolk
        ld bc,48
        ldir
        ld a,&17                ; a clear evening
        ld c,SKYREG
        call setreg
        ld b,1                  ; draw the building
.row:   ld c,0
.col:   call hcell
        inc c
        bit 5,c
        jr z,.col
        inc b
        ld a,b
        cp 22
        jr c,.row
        xor a
.it:    ld (hidx),a
        call hitem
        call hdraw
        ld a,(hidx)
        inc a
        cp 12
        jr c,.it
        ld hl,t_harb
        call texts
        call show_score
        ld a,3
        ld (nhearts),a
        call hhearts
        ld a,168
        ld (lifty),a
        ld a,80
        ld (palx),a
        ld a,1
        ld (liftd),a
        ld (pald),a
        ld a,LOWTIDE
        ld (tide),a
        ld a,255
        ld (hskip),a
        ld a,250                ; five seconds before the water comes in
        ld (tideT),a
        call hstart
        ld a,S_HARBOUR
        call song
.loop:  call frame
        call hbelts
        call controls
        call escape
        scf
        jr z,.leave
        call pause
        call hlift
        call hpallet
        call nell
        call hfolks
        call htake
        call htide
        call hshow
        ld a,(hdone)
        or a
        jr z,.loop
        ld bc,&1600
        ld de,t_aboard
        call print
        ld a,(ngot)
        ld bc,&1610
        call print2
        ld a,(ngot)             ; nothing left behind?
        cp 8
        jr nz,.some
        ld de,&0050
        call add_score
        ld hl,t_all
        call texts
.some:  ld a,S_WON
        call song
        ld b,160
.wait:  push bc
        call frame
        pop bc
        call escape
        scf
        jr z,.leave
        djnz .wait
        or a
.leave: push af                 ; the land and the ship again
        call no_sound
        call flat
        ld hl,T_WORLD*32
        call setw
        ld hl,g_world
        ld bc,N_WORLD*32
        call copy
        ld hl,T_SPR*32
        call setw
        ld hl,g_spr
        ld bc,N_SPR*32
        call copy
        pop af
        ret

hstart: ld hl,&5824             ; at the top of the gangway
        ld (nx),hl
        ld hl,0
        ld (nvy),hl
        xor a
        ld (nfall),a
        ld (nclimb),a
        ld (ndir),a
        ld (nstun),a
        ld a,100
        ld (nsafe),a
        ret

; ---- the map ----
; A = the tile of the building at x = E, y = D; HL = its place. Uses BC.
hat:    ld a,d
        and &F8
        sub 8
        ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        ld a,e
        rrca
        rrca
        rrca
        and 31
        or l
        ld l,a
        ld bc,HMAP
        add hl,bc
        ld a,(hl)
        ret
; Draw row B, column C as the building has it, if it is above the water. Keeps BC.
hcell:  push bc
        ld a,b
        add a,a
        add a,a
        add a,a
        ld d,a
        ld a,c
        add a,a
        add a,a
        add a,a
        ld e,a
        call hat
        pop bc
; Tile A of the harbour at row B, column C. Keeps BC.
hput:   ld e,a
        ld a,(tide)             ; (0 while the building is drawn)
        or a
        jr z,.dry
        rrca
        rrca
        rrca
        and 31
        dec a
        cp b
        ret c
.dry:   ld d,0
        ld hl,HT
        add hl,de
        ex de,hl
        call place
        call setw
        ld a,e
        out (VDATA),a
        ld a,d
        nop
        out (VDATA),a
        ret

; ---- things that lie about ----
; HL = item (hidx).
hitem:  ld a,(hidx)
        ld e,a
        add a,a
        add a,e
        ld e,a
        ld d,0
        ld hl,hitems
        add hl,de
        ret
; Draw item HL, or the building if it is gone.
hdraw:  ld a,(hl)
        inc hl
        ld c,(hl)
        inc hl
        ld b,(hl)
        or a
        jr z,.gone
        dec a
        add a,a
        add a,a
        ld e,a
        ld d,0
        ld hl,g_hquads
        add hl,de
        call .two
        inc b
.two:   call .one
        inc c
        call .one
        dec c
        ret
.one:   ld a,(hl)
        inc hl
        push hl
        call hput
        pop hl
        ret
.gone:  call hcell
        inc c
        call hcell
        inc b
        call hcell
        dec c
        jp hcell

; Does she touch something?
htake:  xor a
.i:     ld (hidx),a
        call hitem
        ld a,(hl)
        or a
        jp z,.next
        push hl
        inc hl
        ld a,(hl)
        add a,a
        add a,a
        add a,a
        ld b,a
        inc hl
        ld a,(hl)
        add a,a
        add a,a
        add a,a
        ld c,a
        pop hl
        ld a,(nx)
        sub b
        add a,9
        cp 19
        jr nc,.far
        ld a,(ny)
        sub c
        add a,9
        cp 19
        jr nc,.far
        ld a,(hl)
        cp 5
        jr nc,.chest
        ld b,a                  ; a key: she has one hand free
        ld a,(hidx)
        ld c,a
        ld a,(hskip)
        cp c
        jr z,.next
        ld a,(nkey)
        ld (hl),a               ; what she had stays here
        ld a,b
        ld (nkey),a
        ld a,c
        ld (hskip),a
        call hdraw
        call hkey
        ld hl,x_dry
        jr .play
.far:   ld a,(hidx)
        ld hl,hskip
        cp (hl)
        jr nz,.next
        ld (hl),255
        jr .next
.chest: ld (hl),0
        push af
        call hdraw
        pop af
        cp 6
        jr z,.plank
        jr nc,.clock
        ld a,(coal)
        add a,16
        cp 65
        jr c,.c
        ld a,64
.c:     ld (coal),a
        jr .got
.plank: ld a,(hull)
        cp 5
        jr nc,.got
        inc a
        ld (hull),a
        jr .got
.clock: ld a,(extra)
        add a,5
        ld (extra),a
.got:   ld hl,ngot
        inc (hl)
        ld de,&0010
        call add_score
        ld hl,x_catch
.play:  call play_b
.next:  ld a,(hidx)
        inc a
        cp 12
        jp c,.i
        ret

; Her key at the top of the screen, and her hearts.
hkey:   ld a,(nkey)
        or a
        jr z,.k                 ; tile 0: nothing
        add a,a
        add a,H_DOOR1-1
.k:     ld bc,&0014
        jp hput
hhearts: ld a,(nhearts)
        ld d,a
        ld bc,&001A
        call place
        call setw
        ld b,3
.h:     ld a,d
        or a
        ld a,0
        jr z,.n
        dec d
        ld a,T_HULL
.n:     out (VDATA),a
        xor a
        nop
        out (VDATA),a
        djnz .h
        ret

; ---- the belts go round: one tile each, four pictures ----
hbelts: ld a,(clock)
        and 7
        ret nz
        ld a,(clock)
        rrca
        rrca
        rrca
        and 3
        push af
        ld hl,(HT+H_BELTR)*32
        call .belt
        pop af
        cpl
        and 3
        ld hl,(HT+H_BELTL)*32
.belt:  push af
        call setw
        pop af
        rrca
        rrca
        rrca                    ; x 32
        ld e,a
        ld d,0
        ld hl,g_hbelt
        add hl,de
        ld bc,32
        jp copy

; ---- the lift and the pallet; whoever stands on them goes along ----
hlift:  ld hl,liftT
        ld a,(hl)
        or a
        jr z,.go
        dec (hl)
        ret
.go:    ld a,(liftd)
        ld b,a
        ld a,(lifty)
        sub b
        ld (lifty),a
        ld c,a
        ld a,(non)
        dec a
        jr nz,.no
        ld a,c
        sub 16
        ld (ny),a
.no:    ld a,c                  ; at a floor: 72, 104, 136, 168
        and 31
        cp 8
        ret nz
        ld (hl),70
        ld a,c
        cp 72
        jr z,.turn
        cp 168
        ret nz
.turn:  xor a
        sub b
        ld (liftd),a
        ret
hpallet: ld hl,palT
        ld a,(hl)
        or a
        jr z,.go
        dec (hl)
        ret
.go:    ld a,(pald)
        ld b,a
        ld a,(palx)
        add a,b
        ld (palx),a
        ld c,a
        ld a,(non)
        cp 2
        jr nz,.no
        ld a,(nx)
        add a,b
        ld (nx),a
.no:    ld a,c
        cp 80
        jr z,.turn
        cp 144
        ret nz
.turn:  ld (hl),60
        xor a
        sub b
        ld (pald),a
        ret

; ===========================================================================
;  Nell
; ===========================================================================
nell:   ld hl,nsafe
        ld a,(hl)
        or a
        jr z,.s
        dec (hl)
.s:     ld a,(nstun)
        or a
        jr z,.up
        dec a
        ld (nstun),a
        xor a                   ; no hands, no feet
        ld (dirs),a
        ld (fired),a
.up:    ld a,(nclimb)
        or a
        jp nz,climb
        call ground
        jp nc,.air
        xor a
        ld (nair),a
        ld h,a
        ld l,a
        ld (nvy),hl
        ld (nyf),a
        ld hl,nfall
        ld a,(hl)
        ld (hl),0
        cp 44
        jp nc,hurt              ; more than one storey
        ld a,(dirs)
        rrca
        ld b,15
        jr c,.ladder
        rrca
        ld b,16
        jr nc,.nol
.ladder: ld a,(ny)
        add a,b
        ld d,a
        ld a,(nx)
        add a,8
        ld e,a
        call hat
        sub H_LADDER
        cp 2
        jr nc,.nol
        rrca                    ; the left or the right half
        ld a,e
        jr nc,.lh
        sub 8
.lh:    and &F8
        ld (nx),a
        ld a,1
        ld (nclimb),a
        jp climb
.nol:   ld a,(fired)
        or a
        jr z,.belt
        ld hl,-400
        ld (nvy),hl
        ld a,1
        ld (nair),a
        ld hl,x_gear
        call play_c
        jr .fly
.belt:  ld a,(clock)            ; a belt under her feet?
        rrca
        jr c,.side
        ld a,(nx)
        add a,8
        ld e,a
        ld a,(ny)
        add a,16
        ld d,a
        call hat
        cp H_BELTR
        ld c,1
        jr z,.push
        cp H_BELTL
        ld c,-1
        jr nz,.side
.push:  call nstep
        jr .side
.air:   ld a,1
        ld (nair),a
        ld hl,(nvy)
        ld de,48
        add hl,de
        ld a,h
        cp 3
        jr nz,.v
        ld l,0
.v:     ld (nvy),hl
.fly:   ld hl,(nvy)
        ld a,(nyf)
        add a,l
        ld (nyf),a
        ld a,h
        adc a,0
        jr z,.side
        jp p,.fall
        ld hl,ny                ; up (never as far as the ceiling)
        add a,(hl)
        ld (hl),a
        jr .side
.fall:  ld b,a                  ; down, line by line
.f:     push bc
        ld hl,ny
        inc (hl)
        ld hl,nfall
        inc (hl)
        call ground
        pop bc
        jr c,.side
        djnz .f
.side:  ld a,(dirs)
        and 12
        jr z,.still
        cp 12
        jr z,.still
        ld c,1
        ld b,0
        cp 8
        jr z,.w
        ld c,-1
        ld b,2
.w:     ld a,b
        ld (ndir),a
        ld hl,nwalk
        inc (hl)
        push bc
        call nstep
        pop bc
        ld a,(clock)            ; three pixels in two frames
        rrca
        ret c
        jr nstep
.still: xor a
        ld (nwalk),a
        ret

; One pixel to the side: C = 1 or -1, unless something is in the way.
nstep:  ld a,(nx)
        add a,c
        cp 6
        jr c,.home
        ld b,a
        ld a,c
        rlca
        ld a,b
        jr c,.l
        add a,8
.l:     add a,3
        ld e,a                  ; the side that goes first
        push bc
        ld a,(ny)
        add a,14
        ld d,a
        call hat
        cp H_FLOOR
        jr nc,.stop
        ld a,(ny)
        add a,4
        ld d,a
        call hat
        cp H_FLOOR
        jr nc,.stop
        pop bc
        ld a,b
        ld (nx),a
        ret
.home:  ld a,1                  ; back over the gangway
        ld (hdone),a
        ret
.stop:  pop bc
        sub H_DOOR1             ; a door, and the key of the same sign?
        ret c
        srl a
        inc a
        ld hl,nkey
        cp (hl)
        ret nz
        ld (hl),0
        ld a,(ny)
        add a,4
        rrca
        rrca
        rrca
        and 31
        dec a
        ld b,a
        ld a,e
        rrca
        rrca
        rrca
        and 31
        ld c,a
        ld a,3
.open:  push af
        push bc
        ld a,b
        add a,a
        add a,a
        add a,a
        ld d,a
        call hat
        ld (hl),H_EMPTY
        pop bc
        push de
        call hcell
        pop de
        inc b
        pop af
        dec a
        jr nz,.open
        ld de,&0005
        call add_score
        ld hl,x_gate
        call play_b
        jp hkey

; Carry: she stands on something. NON says on what.
ground: ld a,(ny)
        add a,16
        ld d,a
        ld hl,lifty             ; the lift: at most one line too far
        sub (hl)
        cp 2
        jr nc,.nl
        ld a,(nx)
        sub 112-10
        cp 21
        jr nc,.nl
        ld a,(hl)
        sub 16
        ld (ny),a
        ld a,1
        jr .on
.nl:    ld a,d
        cp 40
        jr nz,.np
        ld hl,palx
        ld a,(nx)
        sub (hl)
        add a,10
        cp 21
        jr nc,.np
        ld a,2
.on:    ld (non),a
        scf
        ret
.np:    xor a
        ld (non),a
        ld a,d
        and 7
        ret nz                  ; (and no carry)
        ld a,(nx)
        add a,5
        ld e,a
        call .foot
        ret c
        ld a,e
        add a,5
        ld e,a
.foot:  call hat
        cp H_FLOOR
        ccf
        ret c
        cp H_LADDER
        ccf
        ret nc
        dec d                   ; a ladder carries at its top
        call hat
        inc d
        cp H_LADDER
        ret

climb:  xor a
        ld (nair),a
        ld (nfall),a
        ld a,(nx)
        add a,8
        ld e,a
        ld a,(dirs)
        rrca
        jr c,.up
        rrca
        jr c,.down
        and 3
        ret z
        call ground             ; off to the side, at a floor
        ret nc
        jr .off
.up:    ld a,(ny)
        add a,15
        ld d,a
        call hat
        sub H_LADDER
        cp 2
        jr nc,.off
        ld hl,ny
        dec (hl)
        ret
.down:  ld a,(ny)
        add a,16
        ld d,a
        call hat
        sub H_LADDER
        cp 2
        jr nc,.off
        ld hl,ny
        inc (hl)
        ret
.off:   xor a
        ld (nclimb),a
        ret

hurt:   ld a,(nsafe)
        or a
        ret nz
        ld hl,x_snap
        call play_b
        ld hl,nhearts
        dec (hl)
        jr nz,.on
        ld a,1
        ld (hdone),a
.on:    call hhearts
        jp hstart

; ===========================================================================
;  Rats, the watchman and the cat
; ===========================================================================
hfolks: ld ix,hfolk
        ld b,6
.f:     push bc
        ld a,(ix+0)
        or a
        call nz,.one
        pop bc
        ld de,8
        add ix,de
        djnz .f
        ret
.one:   ld a,(tide)             ; under water: gone
        sub 12
        cp (ix+2)
        jr nc,.dry
        ld (ix+0),0
        ld hl,x_splash
        jp play_c
.dry:   ld c,(ix+0)
        ld a,(clock)
        dec c
        jr z,.rat
        dec c
        jr z,.watch
        ld a,(ix+6)             ; the cat runs, and then she sits
        or a
        jr z,.run
        dec (ix+6)
        jr .touch
.run:   call .walk
        ld a,(ix+0)
        call .walk
        jr .touch
.watch: inc (ix+6)              ; 256 frames: 100 of them asleep
        ld a,(ix+6)
        cp 156
        ret nc
        rrca
        call c,.walk
        jr .touch
.rat:   and 3
        call nz,.walk
.touch: ld a,(nsafe)
        or a
        ret nz
        ld a,(nx)
        sub (ix+1)
        add a,7
        cp 15
        ret nc
        ld b,13                 ; how high above a floor is high enough
        ld a,(ix+0)
        cp 2
        jr nz,.low
        ld b,2
.low:   ld a,(ny)
        add a,16
        sub b
        sub (ix+2)
        ret c
        cp 28
        ret nc
        ld a,(ix+0)
        cp 3
        jp nz,hurt
        ld a,45                 ; the cat only bowls her over
        ld (nstun),a
        ld a,110
        ld (nsafe),a
        ld hl,x_honk
        jp play_b
.walk:  ld a,(ix+6)
        ld d,a
        ld a,(ix+1)
        add a,(ix+3)
        ld (ix+1),a
        cp (ix+4)
        jr z,.turn
        cp (ix+5)
        ret nz
.turn:  xor a
        sub (ix+3)
        ld (ix+3),a
        ld a,(ix+0)
        cp 3
        ret nz
        ld (ix+6),100
        ret

; ===========================================================================
;  The tide
; ===========================================================================
htide:  ld a,(ny)               ; up to her chest: out
        add a,8
        ld hl,tide
        cp (hl)
        call nc,hurt
        ld hl,tideT
        dec (hl)
        ret nz
        ld (hl),90
        ld hl,tide
        dec (hl)
        ld a,(hl)
        cp HIGHTIDE
        jr nc,.on
        ld a,1                  ; high water: the ship has to go
        ld (hdone),a
        ret
.on:    cp 134
        jr nz,.calm
        ld a,5                  ; and the band knows it
        ld (tempo),a
        ld hl,x_hurry
        call play_c
.calm:  ld a,(tide)
        ld c,a
        rrca
        rrca
        rrca
        and 31
        ld b,a                  ; the row of the surface
        cp 22
        ret nc
        ld a,c
        cpl
        and 7                   ; how full it is, less one
        add a,W_FILL
        push af
        push bc
        call .fill
        pop bc
        pop af
        cp W_FILL
        ret nz
        inc b                   ; a new row: the one below is full now
        ld a,b
        cp 22
        ret nc
        ld a,W_DEEP
.fill:  ld d,a
        ld c,0
        call place
        call setw
.c:     ld a,c                  ; the walls stand in it
        cp 3
        jr z,.wall
        cp 31
        jr z,.wall
        ld a,d
        add a,T_WORLD
        out (VDATA),a
        ld a,8                  ; in front of whoever is in it
        jr nc,.hi
        inc a
.hi:    out (VDATA),a
        jr .n
.wall:  ld a,(HT+H_WALL)&255
        out (VDATA),a
        ld a,(HT+H_WALL)/256
        nop
        out (VDATA),a
.n:     inc c
        bit 5,c
        jr z,.c
        ret

; ===========================================================================
;  The figures
; ===========================================================================
hshow:  call no_sprites
        ld iy,sprites
        ld a,(nsafe)            ; she blinks
        and 4
        jr nz,.nonell
        ld hl,(nx)
        ld e,l
        ld d,h
        ld a,(ndir)
        ld c,a
        ld a,(nclimb)
        or a
        jr z,.nocl
        ld a,d
        rrca
        rrca
        and 2
        ld c,a
        ld b,HP_NELL+3
        jr .nell
.nocl:  ld b,HP_NELL+1
        ld a,(nair)
        or a
        jr nz,.nell
        dec b
        ld a,(nwalk)
        or a
        jr z,.nell
        rrca
        rrca
        rrca
        and 1
        inc a
        add a,b
        ld b,a
.nell:  call spr
.nonell: ld c,0
        ld a,(lifty)
        ld d,a
        ld e,112
        ld b,HP_LIFT
        call spr
        ld a,(palx)
        ld e,a
        ld d,40
        ld b,HP_PALLET
        call spr
        ld d,24
        ld b,HP_ROPES
        call spr
        ld ix,hfolk
        ld b,6
.f:     push bc
        ld a,(ix+0)
        or a
        jr z,.next
        ld e,(ix+1)
        ld d,(ix+2)
        ld c,0
        bit 7,(ix+3)
        jr z,.r
        ld c,2
.r:     ld b,a
        ld a,(clock)
        rrca
        rrca
        rrca
        and 1
        dec b
        jr z,.rat
        dec b
        jr z,.watch
        ld b,a
        ld a,(ix+6)
        or a
        ld a,HP_CAT
        jr nz,.put
        add a,b
        jr .put
.rat:   add a,HP_RAT
        jr .put
.watch: ld b,a
        ld a,(ix+6)
        cp 156
        ld a,HP_WATCH+2
        jr nc,.put
        ld a,HP_WATCH
        add a,b
.put:   ld b,a
        call spr
.next:  pop bc
        ld de,8
        add ix,de
        djnz .f
        ret

t_harb: db 0,1,"SCORE",0, 0,15,"KEY",0, 22,1,"FIND THE CARGO BEFORE THE TIDE",0
        db 23,1,"FIRE: JUMP   LEFT DOOR: SHIP",0, 255
t_aboard: db " CARGO ABOARD:     OF 8        ",0
t_all:  db 23,1,"  EVERYTHING! WELL DONE, NELL ",0, 255
