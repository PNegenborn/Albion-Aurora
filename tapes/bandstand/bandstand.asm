; ===========================================================================
;  BANDSTAND, by Manchester Magic: a music program for the Albion Aurora.
;  The editor. The player is in player.asm and goes on tape with every song.
;
;  &8000 start  ·  &8003 come back after SAVE or LOAD  ·  the byte at &FD00
;  says what BASIC has to do: 0 nothing, 1 save, 2 load
; ===========================================================================
        include "const.inc"
VDATA   equ &10
VCTRL   equ &11
VREG    equ &12
VVAL    equ &13
KBD     equ &20
MAP     equ &3800
SPRTAB  equ &3F80

COLBUF  equ &B200               ; one column of the roll: 96 lines of 4 bytes
LEVELS  equ &B3A0               ; 32 levels for a little graph
HELD    equ &B400               ; 4 tracks x 32 steps: what sounds [note][chord, sound]
UNDO    equ &FB00               ; the pattern as it was
CLIP    equ &FC00               ; the pattern on the clipboard
STRIPES equ &F600               ; three empty columns: with a bar line, a beat, plain
MAXPAT  equ 50

V       equ &FD00
req     equ V
warm    equ V+1
clock   equ V+2
newframe equ V+3
page    equ V+4                 ; 1 help, 2 notes, 3 sounds, 4 song, 5 tape
trk     equ V+5
step    equ V+6
pitch   equ V+7
win     equ V+8                 ; the lowest octave in the roll
place   equ V+9
pat     equ V+10
rec     equ V+11
skip    equ V+12
sound   equ V+13                ; the one on the sound page
field   equ V+14
drawing equ V+15                ; 1: the cursor is in the curve
cursnd  equ V+16                ; 4
curchd  equ V+20                ; 4
keys    equ V+24                ; 10
prev    equ V+34                ; 10
rptkey  equ V+44
rptcnt  equ V+45
ink     equ V+46                ; 2
held    equ V+48                ; the piano key that sounds, + 1
msgcnt  equ V+49
oldsp   equ V+50                ; 2
oldi    equ V+52
undopat equ V+53                ; 255: nothing to undo
clipok  equ V+54
h_note  equ V+55
h_cell  equ V+56
h_left  equ V+57                ; 2
col     equ V+59
t_no    equ V+60
half    equ V+61
sel     equ V+62
shown   equ V+63                ; the sound in the little graph, + 1
levnow  equ V+64                ; 4 meters as they are on the screen
bestn   equ V+68
bestr   equ V+69
bestm   equ V+70
tryr    equ V+71
trym    equ V+72
style   equ V+73                ; 2
bar     equ V+75
chroot  equ V+76
chminor equ V+77
flash   equ V+78
hint    equ V+80                ; 2
SPRBUF  equ V+&80

        org &8000
        jp cold
        jp again
cold:   ld hl,V                 ; all variables 0
        ld de,V+1
        ld bc,&FE
        ld (hl),0
        ldir
        ld a,2
        ld (page),a
        ld a,5
        ld (win),a
        ld a,60+4
        ld (pitch),a
        ld a,1
        ld (skip),a
        ld a,255
        ld (undopat),a
        ld a,SND_LEAD
        ld (sound),a
        ld hl,firstsnd
        ld de,cursnd
        ld bc,8
        ldir
again:  di
        call stripes
        ld (oldsp),sp
        ld a,i
        ld (oldi),a
        xor a
        ld (req),a
        ld (rec),a
        ld (held),a
        call e_start
        call e_stop
        call goodsong
        call video_init
        ld hl,keys              ; keys that are still down do not count
        ld de,keys+1
        ld bc,19
        ld (hl),255
        ldir
        ld a,&FD
        ld i,a
        ld hl,interrupt
        ld (&FDFF),hl
        im 2
        ei
        call topage
        ld a,(page)
        cp 2
        ld a,(trk)
        call z,settrk
main:   ld hl,newframe
.w:     ld a,(hl)
        or a
        jr z,.w
        ld (hl),0
        call scan
        call dokeys
        call follow
        call meters
        call sprites
        call message
        ld a,(req)
        inc a
        jr z,quit0              ; 255: back to BASIC, for good
        dec a
        jr z,main
        jr quit
quit0:  xor a
        ld (req),a
quit:   di
        call e_stop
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
.key:   ld b,10                 ; wait until every key is up
.r:     ld a,b
        dec a
        out (KBD),a
        in a,(KBD)
        inc a
        jr nz,.key
        djnz .r
        ei
        ret

; The music runs on the interrupt, so nothing on the screen can hold it up.
interrupt:
        push af
        push bc
        push de
        push hl
        in a,(VCTRL)
        ld hl,clock
        inc (hl)
        ld a,1
        ld (newframe),a
        call e_frame
        pop hl
        pop de
        pop bc
        pop af
        ei
        reti

; Is there a song in memory? Otherwise an empty one.
goodsong:
        ld hl,SONG
        ld de,t_band
        ld b,4
.c:     ld a,(de)
        cp (hl)
        jr nz,newsong
        inc hl
        inc de
        djnz .c
        ld a,(S_LEN)
        ld b,a
        ld a,(place)
        cp b
        jr c,.ok
        xor a
        ld (place),a
.ok:    jp getpat
newsong:
        ld hl,t_band
        ld de,SONG
        ld bc,4
        ldir
        ld hl,newhead
        ld bc,28
        ldir
        ld hl,S_LIST
        ld de,S_LIST+1
        ld bc,95
        ld (hl),0
        ldir
        ld hl,S_PATS
        call wipepat
        xor a
        ld (place),a
        ld (pat),a
        ld (step),a
        ld a,255
        ld (undopat),a
        ret
t_band: db "BAND"
newhead: db 6,0,1,0,1,0,0,0,0,0,0,0,"NEW TUNE",0,0,0,0,0,0,0,0
wipepat:
        ld d,h
        ld e,l
        inc e
        ld bc,255
        ld (hl),0
        ldir
        ret

; the pattern of this place
getpat: ld a,(place)
        ld e,a
        ld d,0
        ld hl,S_LIST
        add hl,de
        ld a,(hl)
        ld (pat),a
        ret

; ===========================================================================
;  Keys
; ===========================================================================
scan:   ld hl,keys
        ld de,prev
        ld bc,10
        ldir
        ld hl,keys
        ld b,0
.r:     ld a,b
        out (KBD),a
        in a,(KBD)
        cpl
        ld (hl),a
        inc hl
        inc b
        ld a,b
        cp 10
        jr nz,.r
        ret
; Z if key A (row x 8 + bit) is up
isdown: ld e,a
        rrca
        rrca
        rrca
        and 15
        ld hl,keys
        add a,l
        ld l,a
        ld a,e
        and 7
        ld b,a
        inc b
        ld a,(hl)
.s:     rrca
        djnz .s
        sbc a,a                 ; (the carry is the key)
        ret
shifted: ld a,77
        jr isdown

dokeys: ld a,(rptkey)           ; does a key repeat?
        or a
        jr z,.new
        dec a
        push af
        call isdown
        pop bc
        jr nz,.down
        ld (rptkey),a
        jr .new
.down:  ld hl,rptcnt
        dec (hl)
        jr nz,.new
        ld (hl),3
        ld a,b
        call dokey
.new:   ld c,0                  ; every key that has just gone down
.row:   ld hl,prev
        ld b,0
        add hl,bc
        ld a,(hl)
        cpl
        ld hl,keys
        add hl,bc
        and (hl)
        jr z,.next
        ld b,8
.bit:   rrca
        jr nc,.no
        push af
        push bc
        ld a,c
        add a,a
        add a,a
        add a,a
        add a,8
        sub b
        call newkey
        pop bc
        pop af
.no:    djnz .bit
.next:  inc c
        ld a,c
        cp 10
        jr nz,.row
        ld a,(held)             ; a piano key that comes up
        or a
        ret z
        dec a
        call isdown
        ret nz
        xor a
        ld (held),a
        ld a,(e_play)
        or a
        ret nz
        call track
        ld (ix+T_ON),0
        ret
newkey: ld b,a
        cp 12                   ; DEL and the cursor keys repeat
        jr z,.rep
        cp 73
        jr c,dokey0
        cp 77
        ret nc
.rep:   inc a
        ld (rptkey),a
        ld a,14
        ld (rptcnt),a
dokey0: ld a,b
; Key A: what does it do on this page?
dokey:  ld c,a
        ld hl,k_all
        call .look
        ret c
        ld a,(page)
        add a,a
        ld e,a
        ld d,0
        ld hl,k_pages-2
        add hl,de
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        call .look
        ret c
        ld a,(page)             ; the piano
        cp 2
        jr z,.piano
        cp 3
        ret nz
.piano: ld hl,pianokeys
        ld b,17
.p:     ld a,(hl)
        cp c
        jr z,.play
        inc hl
        djnz .p
        ret
.play:  ld a,17
        sub b
        jp piano
.look:  ld a,(hl)
        cp 255
        ret z                   ; (no carry)
        inc hl
        ld e,(hl)
        inc hl
        ld d,(hl)
        inc hl
        cp c
        jr nz,.look
        ld hl,.done
        push hl
        push de
        ret
.done:  scf
        ret

pianokeys: db 41,29,42,30,43,44,32,45,33,46,34,47,48,36,49,37,50
k_all:  db 51
        dw go1
        db 52
        dw go2
        db 53
        dw go3
        db 54
        dw go4
        db 55
        dw go5
        db 72
        dw playsong
        db 13
        dw escape
        db 255
k_pages: dw k_none,k_notes,k_sound,k_song,k_tape
k_none: db 255
k_notes: db 73
        dw c_up
        db 74
        dw c_down
        db 75
        dw c_left
        db 76
        dw c_right
        db 0
        dw track1
        db 1
        dw track2
        db 2
        dw track3
        db 3
        dw track4
        db 16
        dw prevplace
        db 17
        dw nextplace
        db 18
        dw prevsnd
        db 19
        dw nextsnd
        db 20
        dw prevchd
        db 21
        dw nextchd
        db 22
        dw octdown
        db 23
        dw octup
        db 24
        dw record
        db 25
        dw playpat
        db 28
        dw mute
        db 35
        dw keep
        db 31
        dw fetch
        db 27
        dw enter
        db 12
        dw delete
        db 10
        dw rest
        db 11
        dw rest
        db 15
        dw skipless
        db 26
        dw skipmore
        db 4
        dw style5
        db 5
        dw style6
        db 6
        dw style7
        db 7
        dw style8
        db 8
        dw style9
        db 9
        dw undo
        db 255
k_sound: db 73
        dw s_up
        db 74
        dw s_down
        db 75
        dw s_left
        db 76
        dw s_right
        db 18
        dw s_prev
        db 19
        dw s_next
        db 27
        dw s_draw
        db 35
        dw s_keep
        db 31
        dw s_fetch
        db 28
        dw s_name
        db 22
        dw octdown
        db 23
        dw octup
        db 25
        dw playpat
        db 255
k_song: db 73
        dw g_up
        db 74
        dw g_down
        db 75
        dw prevplace
        db 76
        dw nextplace
        db 16
        dw prevplace
        db 17
        dw nextplace
        db 18
        dw g_less
        db 19
        dw g_more
        db 23
        dw g_insert
        db 12
        dw g_delete
        db 46
        dw g_new
        db 43
        dw g_copy
        db 20
        dw g_slower
        db 21
        dw g_faster
        db 32
        dw g_straight
        db 33
        dw g_swing
        db 36
        dw g_loop
        db 25
        dw playpat
        db 255
k_tape: db 29
        dw t_save
        db 36
        dw t_load
        db 46
        dw t_name
        db 42
        dw t_new
        db 45
        dw t_basic
        db 255

go1:    ld a,1
        jr go
go2:    ld a,2
        jr go
go3:                            ; the sound under the cursor, or in the hand
        ld a,(page)
        cp 3
        jr z,.same
        call mysound
        ld (sound),a
.same:  ld a,3
        jr go
go4:    ld a,4
        jr go
go5:    ld a,5
go:     ld (page),a
        xor a
        ld (drawing),a
        jp topage

; ===========================================================================
;  Playing
; ===========================================================================
playsong:
        ld a,(e_play)
        or a
        jr nz,stop
        ld (e_only),a
        ld a,(place)
startat: di
        call e_from
        ei
        ret
playpat: ld a,(e_play)
        or a
        jr nz,stop
        ld a,(pat)
        inc a
        ld (e_only),a
        jr startat
stop:   di
        call e_stop
        ei
        xor a
        ld (rec),a
        ld a,(page)
        cp 2
        ret nz
        jp info
escape: ld a,(e_play)
        or a
        jr nz,stop
        ld a,(page)
        cp 2
        ret z
        jp go2

; The screen follows the song.
follow: ld a,(e_play)
        or a
        ret z
        ld a,(e_only)
        or a
        ret nz
        ld a,(e_place)
        ld hl,place
        cp (hl)
        ret z
        ld (hl),a
        call getpat
        ld a,(page)
        cp 2
        jp z,drawall
        cp 4
        jp z,songlist
        ret

; IX = the track that is chosen
track:  ld a,(trk)
trackA: push de
        rrca
        rrca
        rrca
        ld e,a
        ld d,0
        ld ix,e_tracks
        add ix,de
        pop de
        ret

; HL = the cell under the cursor: [note][chord, sound]. A = the note.
cell:   ld a,(step)
        add a,a
        add a,a
        add a,a
        ld l,a
        ld a,(trk)
        add a,a
        add a,l
        ld l,a
        ld a,(pat)
        add a,S_PATS/256
        ld h,a
        ld a,(hl)
        ret
; HL = the sound (cursnd) or the chord (curchd) of this track
mine:   ld a,(trk)
        ld e,a
        ld d,0
        ld hl,cursnd
        add hl,de
        ret
mysound: call mine
        ld a,(hl)
        ret
; A = [chord][sound] for a new note
newcell: call mine
        ld e,(hl)
        inc hl
        inc hl
        inc hl
        inc hl
        ld a,(hl)
        add a,a
        add a,a
        add a,a
        add a,a
        or e
        ret

; Piano key A (0-16).
piano:  ld b,a
        ld a,c
        inc a
        ld (held),a
        ld a,(page)
        cp 3
        jr z,.try
        ld a,(trk)
        cp 3
        jr nz,.tune
        ld a,b                  ; the drums: every key another sound
        cp 16
        ret nc
        call mine
        ld (hl),b
        ld a,b
        call e_sound
        ld de,I_OWN
        add hl,de
        ld a,(hl)
        jr .note
.tune:  ld a,(win)
        call x12
        add a,b
        cp 96
        ret nc
        ld (pitch),a
.note:  push af
        call newcell
        ld c,a
        pop af
        call hit
        ld a,(rec)
        or a
        jp z,info
        ld a,(e_play)
        or a
        jr z,write
        ld a,(e_only)           ; while it plays: where the music is now
        or a
        jr nz,.here
        ld a,(e_place)
        ld (place),a
        call getpat
.here:  ld a,(e_now)
        ld (step),a
        jr write0
.try:   ld a,(win)
        call x12
        add a,b
        ld b,a
        ld a,(sound)
        ld c,a
        ld a,b
; Track (trk) plays note A with C at once.
hit:    push af
        push bc
        call track
        pop bc
        pop af
        di
        call e_note
        ei
        ret

x12:    ld e,a
        add a,a
        add a,e
        add a,a
        add a,a
        ret

; The note under (pitch) goes into the pattern, and the cursor on.
write:  call write0
        ld a,(skip)
        jp stepon
write0: call newcell
        ld c,a
        ld a,(trk)
        cp 3
        ld a,(pitch)
        jr nz,.tune
        push bc
        ld a,c
        call e_sound
        ld de,I_OWN
        add hl,de
        ld a,(hl)
        pop bc
.tune:  add a,2
        ld b,a
        call cell
        ld (hl),b
        inc hl
        ld (hl),c
        jp redraw
enter:  call newcell            ; RETURN: hear it and put it there
        ld c,a
        ld a,(trk)
        cp 3
        ld a,(pitch)
        jr nz,.t
        push bc
        ld a,c
        call e_sound
        ld de,I_OWN
        add hl,de
        ld a,(hl)
        pop bc
.t:     push af
        ld a,28
        ld (held),a
        pop af
        call hit
        jr write
delete: call shifted
        jr nz,.all
        call cell
        ld (hl),0
        ld a,(skip)
        call stepon
        jp redrawall
.all:   call saveundo           ; the whole track
        xor a
        ld (step),a
        call cell
        ld de,8
        ld b,32
.w:     ld (hl),0
        add hl,de
        djnz .w
        ld hl,m_wiped
        call say
        jp redrawall
rest:   call cell
        ld (hl),1
        ld a,(skip)
        call stepon
        jp redrawall

; ---- the cursor ----
c_left: ld b,-1
        jr sideways
c_right: ld b,1
sideways:
        push bc
        call shifted
        pop bc
        ld a,b
        jr z,stepon
        add a,a
        add a,a
stepon: ld b,a
        ld a,(step)
        add a,b
        and 31
        ld (step),a
pickup: call cell               ; a note there: take its sound and chord
        cp 2
        jp c,info
        inc hl
        ld b,(hl)
        call mine
        ld a,b
        and 15
        ld (hl),a
        inc hl
        inc hl
        inc hl
        inc hl
        ld a,b
        rrca
        rrca
        rrca
        rrca
        and 15
        ld (hl),a
        jp info
c_up:   ld b,1
        jr updown
c_down: ld b,-1
updown: ld a,(trk)
        cp 3
        jr z,.drum
        push bc
        call shifted
        pop bc
        ld a,b
        jr z,.one
        call x12
.one:   ld b,a
        ld a,(pitch)
        add a,b
        cp 96
        ret nc
        ld (pitch),a
        jr inwin
.drum:  ld a,b
        jp sndby
; Turn the window to the pitch.
inwin:  ld a,(win)
        ld c,a
        call x12
        ld b,a
        ld a,(pitch)
        sub b
        jr nc,.up
        dec c
        jr .set
.up:    cp 24
        jp c,info
        inc c
.set:   ld a,c
        cp 7
        jp nc,info
        ld (win),a
        call roll
        jr inwin
octdown: ld b,-1
        jr oct
octup:  ld b,1
oct:    ld a,(win)
        add a,b
        cp 7
        ret nc
        ld (win),a
        ld a,b
        call x12
        ld b,a
        ld a,(pitch)
        add a,b
        cp 96
        jr nc,.keep
        ld (pitch),a
.keep:  ld a,(page)
        cp 2
        ret nz
        call roll
        jp info

track1: xor a
        jr settrk
track2: ld a,1
        jr settrk
track3: ld a,2
        jr settrk
track4: ld a,3
settrk: ld (trk),a
        cp 3
        jr z,.draw
        ld e,a                  ; the window goes to its first note
        ld a,(pat)
        add a,S_PATS/256
        ld h,a
        ld a,e
        add a,a
        ld l,a
        ld de,8
        ld b,32
.f:     ld a,(hl)
        cp 2
        jr nc,.found
        add hl,de
        djnz .f
        jr .draw
.found: sub 2
        ld (pitch),a
        ld c,-1                 ; / 12
.d:     inc c
        sub 12
        jr nc,.d
        ld a,c
        cp 7
        jr c,.ok
        ld a,6
.ok:    ld (win),a
.draw:  call pickup
        call names
        jp roll

nextplace: ld a,(place)
        inc a
        ld hl,S_LEN
        cp (hl)
        ret nc
        jr setplace
prevplace: ld a,(place)
        sub 1
        ret c
setplace: ld (place),a
        ld b,a
        call getpat
        ld a,(e_play)
        or a
        jr z,.quiet
        ld a,(e_only)
        or a
        jr nz,.round
        ld a,b
        call startat
        jr .quiet
.round: ld a,(pat)
        inc a
        ld (e_only),a
.quiet: ld a,(page)
        cp 4
        jp z,songlist
        cp 2
        ret nz
        jp drawall

prevsnd: ld b,-1
        jr sndby
nextsnd: ld b,1
sndby:  call mine
        ld a,(hl)
        add a,b
        and 15
        ld (hl),a
        jr apply
prevchd: ld b,-1
        jr chdby
nextchd: ld b,1
chdby:  call mine
        inc hl
        inc hl
        inc hl
        inc hl
        ld a,(hl)
        add a,b
        and 15
        ld (hl),a
; a note under the cursor changes with it
apply:  call cell
        cp 2
        jp c,info
        push hl
        call newcell
        pop hl
        inc hl
        ld (hl),a
        ld a,(trk)
        cp 3
        jp nz,redraw
        push hl
        ld a,(hl)
        call e_sound
        ld de,I_OWN
        add hl,de
        ld a,(hl)
        add a,2
        pop hl
        dec hl
        ld (hl),a
        jp redraw

record: ld a,(rec)
        xor 1
        ld (rec),a
        ld hl,m_rec
        jr nz,.on
        ld hl,m_norec
.on:    call say
        jp info
skipless: ld b,-1
        jr skipby
skipmore: ld b,1
skipby: ld a,(skip)
        add a,b
        cp 9
        ret nc
        ld (skip),a
        jp info
mute:   call shifted
        jr nz,solo
        call track
        ld a,(ix+T_MUTE)
        xor 1
        ld (ix+T_MUTE),a
        jp names
solo:   ld ix,e_tracks          ; only this one, or everybody again
        ld de,T_SIZE
        ld a,(trk)
        ld c,a
        ld b,0                  ; are the others silent already?
        ld l,0
.c:     ld a,b
        cp c
        jr z,.me
        ld a,(ix+T_MUTE)
        add a,l
        ld l,a
.me:    add ix,de
        inc b
        ld a,b
        cp 4
        jr nz,.c
        ld a,l
        cp 3
        ld l,1
        jr nz,.set
        ld l,0
.set:   ld ix,e_tracks
        ld b,0
.s:     ld a,b
        cp c
        ld a,l
        jr nz,.o
        xor a
.o:     ld (ix+T_MUTE),a
        add ix,de
        inc b
        ld a,b
        cp 4
        jr nz,.s
        jp names

; ---- the clipboard, and one step back ----
patptr: ld a,(pat)
        add a,S_PATS/256
        ld h,a
        ld l,0
        ret
keep:   call patptr
        ld de,CLIP
        ld bc,256
        ldir
        ld a,1
        ld (clipok),a
        ld hl,m_kept
        jp say
fetch:  ld a,(clipok)
        or a
        ret z
        call saveundo
        call patptr
        ex de,hl
        ld hl,CLIP
        ld bc,256
        ldir
        ld hl,m_fetched
        call say
        jp redrawall
saveundo: call patptr
        ld de,UNDO
        ld bc,256
        ldir
        ld a,(pat)
        ld (undopat),a
        ret
undo:   ld a,(pat)
        ld hl,undopat
        cp (hl)
        ret nz
        call patptr
        ld de,UNDO              ; swap, so undo undoes undo
        ld b,0
.s:     ld a,(de)
        ld c,(hl)
        ld (hl),a
        ld a,c
        ld (de),a
        inc hl
        inc e
        djnz .s
        ld hl,m_undo
        call say
        jp redrawall

; ===========================================================================
;  Winifred: chords, bass and drums to go with a melody
; ===========================================================================
style5: ld hl,st_march
        jr winifred
style6: ld hl,st_slow
        jr winifred
style7: ld hl,st_fast
        jr winifred
style8: ld hl,st_boogie
        jr winifred
style9: ld hl,st_strut
winifred:
        ld (style),hl
        call saveundo
        call listen             ; what sounds in the pattern now
        xor a
.bar:   ld (bar),a
        call findchord
        ld b,0
.step:  push bc
        ld c,b                  ; the cell of the chord, in this step
        call .cell
        call .chord
        pop bc
        push bc
        ld c,b
        call .cell
        inc l
        inc l
        call .bass
        pop bc
        push bc
        ld c,b
        call .cell
        inc l
        inc l
        inc l
        inc l
        call .drum
        pop bc
        inc b
        ld a,b
        cp 8
        jr nz,.step
        ld a,(bar)
        inc a
        cp 4
        jr nz,.bar
        ld hl,m_winny
        call say
        jp redrawall
.cell:  ld a,(bar)              ; HL = the cell of the chords, step C of the bar
        rrca
        rrca
        ld l,a
        ld a,c
        add a,a
        add a,a
        add a,a
        add a,l
        add a,2
        ld l,a
        ld a,(pat)
        add a,S_PATS/256
        ld h,a
        ret
.get:   push hl                 ; A = byte C + A of the style
        add a,c
        ld e,a
        ld d,0
        ld hl,(style)
        add hl,de
        ld a,(hl)
        pop hl
        ret
.chord: ld a,0
        call .get
        ld (hl),a
        or a
        ret z
        dec a
        ret z                   ; (a rest)
        ld b,a                  ; 1 a plain chord, 2 a blue one
        ld a,(chroot)
        cp 8
        jr c,.low
        sub 12
.low:   add a,36+2
        ld (hl),a
        inc hl
        ld a,(chminor)
        dec b
        ld b,1
        jr z,.plain
        ld b,7
        or a
        jr z,.kind
        inc b
        jr .kind
.plain: or a
        jr z,.kind
        ld b,4
.kind:  ld a,b
        add a,a
        add a,a
        add a,a
        add a,a
        or SND_CHORD
        ld (hl),a
        ret
.bass:  ld a,8
        call .get
        ld (hl),0
        cp 255
        ret z
        cp 100                  ; the third of the chord
        jr nz,.n
        ld a,(chminor)
        ld b,a
        ld a,4
        sub b
.n:     ld b,a
        ld a,(chroot)
        cp 10
        jr nc,.deep
        add a,12
.deep:  add a,b
        add a,2
        ld (hl),a
        inc hl
        ld (hl),SND_BASS
        ret
.drum:  ld a,(bar)              ; the last half bar is for the drummer
        cp 3
        jr nz,.beat
        ld a,c
        cp 4
        jr c,.beat
        ld a,20
        call .get
        jr .put
.beat:  ld a,16
        call .get
.put:   ld (hl),0
        or a
        ret z
        dec a
        ld b,a
        push hl
        call e_sound
        ld de,I_OWN
        add hl,de
        ld a,(hl)
        pop hl
        add a,2
        ld (hl),a
        inc hl
        ld (hl),b
        ret

; The chord of this bar: the one that is there, or the one that fits best.
findchord:
        ld b,8
        ld c,0
.l:     push bc
        call winifred.cell
        pop bc
        ld a,(hl)
        cp 2
        jr c,.n
        ld d,a
        inc hl
        ld a,(hl)
        and &F0
        jr nz,.have
.n:     inc c
        djnz .l
        jr .guess
.have:  rrca                    ; [root - note][minor?][name]
        rrca
        push af
        ld e,a
        ld a,d
        sub 2
        ld c,a
        ld d,0
        ld hl,chordnames
        add hl,de
        ld a,(hl)
        add a,c
.m12:   sub 12
        jr nc,.m12
        add a,12
        ld (chroot),a
        inc hl
        ld a,(hl)
        ld (chminor),a
        pop af
        ret
.guess: xor a
        ld (bestn),a
        ld (chroot),a
        ld (chminor),a
        ld hl,six
        ld b,6
.try:   push bc
        ld a,(hl)
        ld (tryr),a
        inc hl
        ld a,(hl)
        ld (trym),a
        inc hl
        push hl
        ld a,(bar)              ; the melody in HELD
        add a,a
        add a,a
        add a,a
        add a,a
        ld l,a
        ld h,HELD/256
        ld bc,&0800             ; C = points
.s:     ld a,(hl)
        inc l
        inc l
        and 127
        cp 127
        jr z,.no
        ld e,a
        ld a,(tryr)
        ld d,a
        ld a,e
        add a,12
        sub d
.m:     sub 12
        jr nc,.m
        add a,12
        jr z,.two
        cp 7
        jr z,.one
        ld e,a
        ld a,(trym)
        add a,e
        cp 4
        jr nz,.no
        jr .one
.two:   inc c
.one:   inc c
.no:    djnz .s
        ld a,(bestn)
        cp c
        jr nc,.worse
        ld a,c
        ld (bestn),a
        ld a,(tryr)
        ld (chroot),a
        ld a,(trym)
        ld (chminor),a
.worse: pop hl
        pop bc
        djnz .try
        ret
six:    db 0,0, 5,0, 7,0, 9,1, 2,1, 4,1
; 8 steps of chords (1 rest, 2 plain, 3 blue), of bass (semitones above the
; root, 100 the third, 255 nothing) and of drums (sound + 1), and 4 of fill
; from step 4 on
st_march: db 0,0,2,0,0,0,2,0,       0,255,12,255,7,255,12,255, 1,0,3,0,2,0,3,3, 2,0,2,2
st_slow: db 2,0,0,0,2,0,0,0,        0,255,12,255,7,255,12,255, 1,0,0,3,2,0,3,0, 2,0,3,0
st_fast: db 2,0,2,0,2,0,2,0,        0,12,0,12,7,19,7,12,       1,3,2,3,1,3,2,3, 2,0,2,2
st_boogie: db 0,0,0,3,0,0,0,3,      0,100,7,9,10,9,7,100,      1,3,2,3,0,3,2,3, 2,0,2,2
st_strut: db 0,0,3,0,0,0,3,0,       0,255,7,255,10,255,7,100,  1,0,3,3,2,0,3,3, 2,0,2,2

; ===========================================================================
;  The page with the notes
; ===========================================================================
topage: call wipe
        ld a,(page)
        ld hl,bars              ; the name of the page in the bar
        call texts
        ld bc,&000B
        ld hl,T_WHITE
        ld (ink),hl
        ld de,S_NAME
        call print
        call frame
        ld a,(page)
        add a,a
        ld e,a
        ld d,0
        ld hl,.pages-2
        add hl,de
        ld a,(hl)
        inc hl
        ld h,(hl)
        ld l,a
        jp (hl)
.pages: dw p_help,p_notes,p_sound,p_song,p_tape

; What is on every page but the help: the four tracks and the piano.
frame:  xor a
        ld (shown),a
        dec a
        ld hl,levnow
        ld (hl),a
        inc hl
        ld (hl),a
        inc hl
        ld (hl),a
        inc hl
        ld (hl),a
        ld a,(page)
        cp 1
        ret z
        ld bc,&1501             ; the piano: 3 rows of 20
        ld hl,m_piano
.r:     push bc
        push hl
        call at
        pop hl
        ld b,20
.c:     ld a,(hl)
        inc hl
        out (VDATA),a
        ld a,(hl)
        inc hl
        out (VDATA),a
        djnz .c
        pop bc
        inc b
        ld a,b
        cp 24
        jr nz,.r
names:  ld b,0
.t:     push bc
        ld a,b
        ld hl,trk
        cp (hl)
        call inkz
        ld a,b
        add a,a
        add a,a
        add a,a
        ld e,a
        ld d,0
        ld hl,t_names
        add hl,de
        ex de,hl
        ld c,a
        ld b,19
        call print
        pop bc
        push bc
        ld a,b
        call trackA
        ld a,(ix+T_MUTE)
        or a
        jr z,.on
        ld a,b
        ld hl,levnow
        add a,l
        ld l,a
        ld (hl),254
        ld a,b
        add a,a
        add a,a
        add a,a
        ld c,a
        ld b,20
        ld hl,T_WHITE
        ld (ink),hl
        ld de,t_silent
        call print
        jr .next
.on:    ld a,b
        ld hl,levnow
        add a,l
        ld l,a
        ld (hl),255
.next:  pop bc
        inc b
        ld a,b
        cp 4
        jr nz,.t
        ret
t_names: db "1 LEAD ",0,"2 CHORD",0,"3 BASS ",0,"4 DRUMS",0
t_silent: db "SILENT",0

p_notes: ld b,2                 ; the keys on the left and the roll
.r:     push bc
        ld c,0
        call at
        pop bc
        ld a,b
        sub 2
        cp 6
        jr c,.o
        sub 6
.o:     ld e,a
        add a,a
        add a,e
        add a,a
        ld e,a
        ld d,0
        ld hl,m_left
        add hl,de
        push bc
        ld b,6
.l:     ld a,(hl)
        inc hl
        out (VDATA),a
        djnz .l
        pop bc
        call rollrow
        inc b
        ld a,b
        cp 14
        jr nz,.r
        ld bc,&0F03             ; the drums
        call at
        ld hl,T_DRUM
        ld b,16
.d:     call tile
        inc hl
        djnz .d
        ld b,4
        ld c,22
        call graphmap
        ld hl,x_notes
        call texts
        ld hl,h_notes
        ld (hint),hl
drawall: call info
        call strip
roll:   call listen
        call chords
        xor a
.c:     push af
        call rollcol
        call drumcol
        pop af
        inc a
        cp 16
        jr nz,.c
        ret
; Only from the cursor on.
redraw: call info
        ld a,(page)
        cp 2
        ret nz
        call listen
        call chords
        ld a,(step)
        srl a
        jr roll.c
redrawall: call info
        ld a,(page)
        cp 2
        ret nz
        jr roll

; 16 tiles of the roll in row B
rollrow: push bc
        ld a,b
        sub 2
        ld e,a
        ld d,0
        ld hl,T_ROLL
        add hl,de
        ld de,12
        ld b,16
.c:     call tile
        add hl,de
        djnz .c
        pop bc
        ret
; the little graph, 8 x 4 tiles, at row B, column C
graphmap: ld hl,T_GRAPH
        ld a,4
.r:     push af
        push bc
        push hl
        call at
        ld de,4
        ld b,8
.c:     call tile
        add hl,de
        djnz .c
        pop hl
        pop bc
        pop af
        inc hl
        inc b
        dec a
        jr nz,.r
        ret

; HELD = what sounds in every step of the pattern
listen: xor a
.t:     ld (t_no),a
        add a,a
        ld l,a
        ld a,(pat)
        add a,S_PATS/256
        ld h,a
        ld a,(t_no)
        rrca
        rrca
        ld e,a
        ld d,HELD/256
        ld a,127
        ld (h_note),a
        ld b,32
.s:     push bc
        ld a,(hl)
        inc hl
        ld c,(hl)
        inc hl
        inc hl
        inc hl
        inc hl
        inc hl
        inc hl
        inc hl
        cp 1
        jr c,.on
        jr nz,.new
        ld a,127
        ld (h_note),a
        jr .none
.new:   sub 2
        ld (h_note),a
        push af
        ld a,c
        ld (h_cell),a
        push hl
        push de
        call howlong
        pop de
        pop hl
        pop af
        or 128
        jr .put
.on:    ld a,(h_note)
        cp 127
        jr z,.none
        push hl
        ld hl,(h_left)
        ld a,h
        or l
        jr z,.over
        dec hl
        ld (h_left),hl
        pop hl
        ld a,(h_note)
        jr .put
.over:  pop hl
        ld a,127
        ld (h_note),a
.none:  ld a,127
.put:   ld (de),a
        inc e
        ld a,(h_cell)
        ld (de),a
        inc e
        pop bc
        djnz .s
        ld a,(t_no)
        inc a
        cp 4
        jr nz,.t
        ret
; how many steps more sound (h_cell) goes on
howlong: ld a,(h_cell)
        call e_sound
        push hl
        pop iy
        ld hl,&7FFF
        ld a,(iy+I_END)
        or a
        jr nz,.set
        ld a,(iy+I_SPEED)       ; frames in all
        ld b,(iy+I_LEN)
        ld e,a
        ld d,0
        ld l,d
        ld h,d
.m:     add hl,de
        djnz .m
        ld a,(S_TEMPO)
        ld e,a
        dec hl
        ld bc,-1
        or a
.d:     inc bc
        sbc hl,de
        jr nc,.d
        ld h,b
        ld l,c
.set:   ld (h_left),hl
        ret

; Column A (two steps) of the roll.
rollcol: ld (col),a
        ld hl,STRIPES           ; a fresh column
        and 3
        jr z,.have
        inc h
        ld l,&80
        and 1
        jr z,.have
        ld hl,STRIPES+768
.have:  ld de,COLBUF
        ld a,24
.copy:
        ldi
        ldi
        ldi
        ldi
        ldi
        ldi
        ldi
        ldi
        ldi
        ldi
        ldi
        ldi
        ldi
        ldi
        ldi
        ldi
        dec a
        jp nz,.copy
.notes: xor a
.half:  ld (half),a
        xor a                   ; the other tracks first
.t:     ld (t_no),a
        ld hl,trk
        cp (hl)
        jr z,.skip
        ld a,0
        ld (sel),a
        call .cell
.skip:  ld a,(t_no)
        inc a
        cp 3
        jr nz,.t
        ld a,(trk)
        cp 3
        jr z,.nosel
        ld (t_no),a
        ld a,1
        ld (sel),a
        call .cell
.nosel: ld a,(half)
        xor 1
        jr nz,.half
        ld a,(col)              ; up to the video RAM: 12 tiles
        ld h,a
        ld l,0
        srl h
        rr l                    ; x 128
        add a,h
        ld h,a                  ; + x 256
        ld de,T_ROLL*32
        add hl,de
        call setw
        ld hl,COLBUF
        ld d,24                 ; 24 x 16 bytes
        ld c,VDATA
.up:
        outi
        outi
        outi
        outi
        outi
        outi
        outi
        outi
        outi
        outi
        outi
        outi
        outi
        outi
        outi
        outi
        dec d
        jp nz,.up
        ld a,(col)
        ret
.cell:  ld a,(half)             ; track (t_no) in this half of the column
        ld e,a
        ld a,(col)
        add a,a
        add a,e
        add a,a
        ld e,a
        ld a,(t_no)
        rrca
        rrca
        add a,e
        ld l,a
        ld h,HELD/256
        ld a,(hl)
        inc l
        ld c,(hl)
        ld b,a
        and 127
        cp 127
        ret z
        ld e,a                  ; E = the note, B bit 7 = it starts here
        ld a,c
        rrca
        rrca
        rrca
        rrca
        and 15
        jr z,.one
        ld c,a
        add a,a
        add a,c
        ld c,a
        push de
        ld e,a
        ld d,0
        ld hl,e_chords
        add hl,de
        pop de
        ld d,3
.three: push de
        push hl
        ld a,(hl)
        add a,e
        ld e,a
        call .one
        pop hl
        pop de
        inc hl
        dec d
        jr nz,.three
        ret
.one:   ld a,(win)              ; note E on the roll
        ld d,a
        add a,a
        add a,d
        add a,a
        add a,a
        ld d,a
        ld a,e
        sub d
        ld d,a
        ld a,(sel)
        or a
        ld a,d
        jr z,.fold
        cp 24
        ret nc
        jr .in
.fold:  bit 7,a                 ; others: any octave will do
        jr z,.high
        add a,12
        jr .fold
.high:  cp 24
        jr c,.in
        sub 12
        jr .high
.in:    ld d,a
        ld a,23
        sub d
        ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        ld a,(half)
        add a,a
        add a,l
        ld l,a
        ld de,COLBUF
        add hl,de
        push bc
        push hl
        ld a,(t_no)
        add a,a
        ld e,a
        ld d,0
        ld hl,rollcolours
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        pop hl
        bit 7,b
        jr nz,.starts
        ld e,d
        jr .draw
.starts: ld a,e
        and &F0
        ld d,a
.draw:  ld b,3
.li:    ld (hl),e
        inc hl
        ld (hl),d
        inc hl
        inc hl
        inc hl
        djnz .li
        pop bc
        ret
; The empty columns: white keys blue, black keys black, and the lines.
stripes: ld hl,STRIPES
        ld c,3
.k:     push bc
        ld de,whites
        ld b,24
.n:     push bc
        ld a,(de)
        ld c,a
        inc de
        ld b,12
.b:     ld (hl),c
        inc hl
        djnz .b
        ld b,4
.z:     ld (hl),0
        inc hl
        djnz .z
        pop bc
        djnz .n
        pop bc
        dec c
        jr nz,.k
        ld hl,STRIPES
        ld de,4
        ld b,96
        call .line
        ld hl,STRIPES+384
        ld de,16
        ld b,24
.line:  ld a,(hl)
        and 15
        or &30
        ld (hl),a
        add hl,de
        djnz .line
        ret
whites: db &44,0,&44,0,&44,0,&44,&44,0,&44,0,&44
        db &44,0,&44,0,&44,0,&44,&44,0,&44,0,&44
rollcolours: db &77,&88,&CC,&DD,&AA,&FF

; Column (col) of the row with the drums.
drumcol: ld a,(col)
        ld l,a
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        ld de,T_DRUM*32
        add hl,de
        call setw
        ld a,(col)
        add a,a
        add a,a
        add a,192
        ld l,a
        ld h,HELD/256
        call .colour
        ld d,a
        inc l
        call .colour
        ld e,a
        xor a
        call .line
        ld b,6
.l:     ld a,d
        out (VDATA),a
        and &F0
        out (VDATA),a
        ld a,e
        nop
        out (VDATA),a
        and &F0
        out (VDATA),a
        djnz .l
        xor a
.line:  out (VDATA),a
        nop
        out (VDATA),a
        nop
        out (VDATA),a
        nop
        out (VDATA),a
        ret
.colour: ld a,(hl)
        inc l
        bit 7,a
        jr z,.empty
        push hl
        push de
        ld a,(hl)
        call e_sound
        ld de,I_COLOUR
        add hl,de
        ld a,(hl)
        pop de
        pop hl
        ret
.empty: ld a,&40
        ret

; The names of the chords under the roll: the first of every bar.
chords: ld hl,T_WHITE
        ld (ink),hl
        xor a
.bar:   ld (bar),a
        add a,a
        add a,a
        add a,3
        ld c,a
        ld b,14
        call at
        ld a,(bar)
        add a,a
        add a,a
        add a,a
        add a,a
        add a,64
        ld l,a
        ld h,HELD/256
        ld b,8
.s:     ld a,(hl)
        inc l
        ld c,(hl)
        inc l
        cp 127
        jr z,.n
        bit 7,a
        jr z,.n
        ld d,a
        ld a,c
        and &F0
        jr nz,.name
.n:     djnz .s
        ld b,4
.sp:    ld a,' '
        call putc
        djnz .sp
        jr .next
.name:  rrca
        rrca
        ld e,a
        ld a,d
        and 127
        call chordname
.next:  ld a,(bar)
        inc a
        cp 4
        jr nz,.bar
        ret
; Note A with chord E x 4: four characters.
chordname: ld c,a
        ld d,0
        ld hl,chordnames
        add hl,de
        ld a,(hl)
        add a,c
        inc hl
        inc hl
        push hl
        call notename           ; C or C#
        pop hl
        ld a,(hl)
        call putc
        inc hl
        ld a,(hl)
        call putc
        ret
; [root - lowest note][minor][2 letters]
chordnames: db 0,0,"  ", 0,0,"  ", 8,0,"  ", 5,0,"  ", 0,1,"m ", 9,1,"m ", 5,1,"m ", 0,0,"7 "
        db 0,1,"m7", 0,0,"4 ", 0,1,"o ", 0,0,"+ ", 0,0,"8 ", 0,0,"5 ", 0,0,"M7", 0,0,"2 "
; Note A (any octave) as 1 or 2 letters.
notename: call octave
        ld a,c
        add a,a
        ld e,a
        ld d,0
        ld hl,t_notes
        add hl,de
        ld a,(hl)
        call putc
        inc hl
        ld a,(hl)
        cp ' '
        call nz,putc
        ld b,a
        ret
; A = 12 x B + C
octave: ld b,-1
.o:     inc b
        sub 12
        jr nc,.o
        add a,12
        ld c,a
        ret
t_notes: db "C C#D D#E F F#G G#A A#B "

; The song under the roll: seven places.
strip:  ld bc,&1100
        ld hl,T_COLOUR
        ld (ink),hl
        ld de,t_song
        call print
        ld a,(place)            ; the place in the middle, if it can be
        sub 3
        jr nc,.from
        xor a
.from:  ld b,7
.p:     push bc
        ld c,a
        ld hl,place
        cp (hl)
        call inkz
        ld a,' '
        jr nz,.m
        ld a,'>'
.m:     call putc
        ld a,(S_LEN)
        ld b,a
        ld a,c
        cp b
        jr c,.there
        call .blank
        jr .n
.there: push bc
        ld e,c
        ld d,0
        ld hl,S_LIST
        add hl,de
        ld a,(hl)
        inc a
        call two
        pop bc
.n:     ld a,' '
        call putc
        ld a,c
        inc a
        pop bc
        djnz .p
        ret
.blank: ld a,' '
        call putc
        ld a,' '
        jp putc
t_song: db "SONG",0

; ---- the column on the right ----
info:   ld a,(page)
        cp 2
        ret nz
        call mysound
        push af
        ld bc,&021A             ; SOUND nn
        call at
        ld hl,T_COLOUR
        ld (ink),hl
        pop af
        push af
        call two
        pop af
        push af
        ld bc,&0314
        call sndname
        pop af
        inc a
        ld hl,shown
        cp (hl)
        jr z,.same
        ld (hl),a
        dec a
        call littlecurve
.same:
        ld bc,&091A             ; CHORD
        call atw
        call mine
        inc hl
        inc hl
        inc hl
        inc hl
        ld a,(hl)
        or a
        jr nz,.ch
        ld de,t_off
        call saytext
        jr .note
.ch:    add a,a
        add a,a
        ld e,a
        ld a,(pitch)
        call chordname
        ld a,' '
        call putc
.note:  ld bc,&0A1A             ; NOTE
        call atw
        ld a,(pitch)
        call pitchname
        ld bc,&0B1A             ; STEP
        call atw
        ld a,(step)
        inc a
        call two
        ld bc,&0C1A             ; SKIP
        call atw
        ld a,(skip)
        call two
        ld bc,&0D1A
        call atw
        ld a,(place)
        inc a
        call two
        ld bc,&0E1A
        call atw
        ld a,(pat)
        inc a
        call two
        ld bc,&0F1A
        call atw
        ld a,(rec)
        or a
        ld de,t_no_
        jr z,.r
        ld hl,T_COLOUR
        ld (ink),hl
        ld de,t_yes
.r:     jp saytext
t_off:  db "NONE",0
t_yes:  db "YES ",0
t_no_:  db "NO  ",0

atw:    ld hl,T_WHITE
        ld (ink),hl
        jp at
; Note A: C#4 and spaces up to four letters.
pitchname: push af
        call notename
        pop af
        push bc
        call octave
        ld a,b
        add a,'1'
        call putc
        pop bc
        ld a,b
        cp ' '
        ld a,' '
        call z,putc
        ld a,' '
        jp putc
; The name of sound A at row B, column C.
sndname: push bc
        call e_sound
        ld de,I_NAME
        add hl,de
        ex de,hl
        pop bc
        ld hl,T_WHITE
        ld (ink),hl
        call at
        ld b,8
.c:     ld a,(de)
        inc de
        or a
        jr nz,.p
        dec de
        ld a,' '
.p:     call putc
        djnz .c
        ret

; Sound A as a little graph.
littlecurve: call e_sound
        push hl
        pop iy
        ld de,LEVELS
        ld c,0
.l:     push bc
        push de
        ld a,c
        cp (iy+I_LEN)
        ld a,0
        jr nc,.p
        call e_level
.p:     pop de
        pop bc
        ld (de),a
        inc de
        inc c
        ld a,c
        cp 32
        jr nz,.l
; LEVELS as a graph of 8 x 4 tiles.
graph:  ld hl,T_GRAPH*32
        call setw
        ld hl,LEVELS
        ld b,8
.col:   push bc
        ld b,32                 ; from the top: levels 16 to 1, twice
.line:  ld a,b
        dec a
        srl a
        inc a
        ld c,a                  ; lit if the level is C or more
        ld de,graphcolours
        add a,e
        ld e,a
        jr nc,.nc
        inc d
.nc:    ld a,(de)
        ld e,a
        push hl
        ld d,4
.x:     ld a,(hl)
        inc hl
        cp c
        ld a,e
        jr nc,.lit
        ld a,b
        and 7
        ld a,&30
        jr z,.lit
        xor a
.lit:   out (VDATA),a
        dec d
        jr nz,.x
        pop hl
        djnz .line
        ld de,4
        add hl,de
        pop bc
        djnz .col
        ret
graphcolours: db 0,&88,&88,&88,&88,&88,&77,&77,&77,&77,&77,&77,&55,&55,&55,&BB,&BB

; ===========================================================================
;  The page with the sounds
; ===========================================================================
p_sound: ld b,2
.r:     push bc
        ld c,3
        call at
        pop bc
        call rollrow
        inc b
        ld a,b
        cp 14
        jr nz,.r
        ld bc,&0F0B
        call graphmap
        ld hl,x_sound
        call texts
        ld hl,h_sound
        ld (hint),hl
soundall: call thesound
        ld bc,&0F06
        call atw
        ld a,(sound)
        call two
        ld a,(sound)
        ld bc,&1000
        call sndname
        call fields
        call wavepic
        xor a
.c:     push af
        call curvecol
        pop af
        inc a
        cp 16
        jr nz,.c
        ret
; IY = the sound on this page
thesound: ld a,(sound)
        call e_sound
        push hl
        pop iy
        ret

fields: xor a
.f:     push af
        call showfield
        pop af
        inc a
        cp NFIELDS
        jr nz,.f
        ret
; Field A with its value.
showfield: ld c,a
        push bc
        ld hl,field
        cp (hl)
        jr nz,.plain
        ld a,(drawing)
        or a
.plain: call inkz
        ld a,c
        call fieldptr           ; HL = [offset][min][max][kind]
        ld a,c
        add a,2
        ld b,a
        ld c,20
        push hl
        call at
        pop hl
        ld c,(hl)
        inc hl
        inc hl
        inc hl
        ld b,(hl)
        inc hl
        ex de,hl
        push bc
        call saytext
        pop bc
        call thevalue
        ld a,b
        or a
        jr z,.num
        dec a
        jr z,.sign
        dec a
        jr z,.note
        ld de,wordlists         ; a word: list A, word (value)
        ld h,0
        dec a
        add a,a
        ld l,a
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ld a,(iy+0)             ; (thevalue made this the field)
.w:     or a
        jr z,.word
        push af
.e:     ld a,(de)
        inc de
        or a
        jr nz,.e
        pop af
        dec a
        jr .w
.word:  call saytext
        jr .end
.note:  ld a,(iy+0)
        call pitchname
        jr .end
.sign:  ld a,(iy+0)
        bit 7,a
        ld c,'+'
        jr z,.plus
        neg
        ld c,'-'
.plus:  push af
        ld a,c
        call putc
        pop af
        call two
        jr .end
.num:   ld a,(iy+0)
        call two
        ld a,' '
        call putc
.end:   pop bc
        jp thesound
; IY = the field at offset C
thevalue: call thesound
        ld e,c
        ld d,0
        add iy,de
        ret
fieldptr: ld hl,fieldlist
        or a
        ret z
        ld b,a
        ld de,13
.a:     add hl,de
        djnz .a
        ret

s_up:   ld a,(drawing)
        or a
        ld b,1
        jp nz,level
        ld b,-1
        jr fieldby
s_down: ld a,(drawing)
        or a
        ld b,-1
        jr nz,level
        ld b,1
fieldby: ld a,(field)
        add a,b
        cp NFIELDS
        ret nc
        ld c,a
        ld a,(field)
        ld b,a
        ld a,c
        ld (field),a
        ld a,b
        call showfield
        ld a,(field)
        jp showfield
s_left: ld b,-1
        jr sidefield
s_right: ld b,1
sidefield: ld a,(drawing)
        or a
        jr nz,.curve
        ld a,(field)
        push bc
        call fieldptr
        pop bc
        ld c,(hl)
        inc hl
        push hl
        push bc
        call thevalue
        pop bc
        pop hl
        ld a,(iy+0)             ; + 64, so signs do not matter
        add a,b
        add a,64
        ld c,a
        ld a,(hl)
        add a,64
        cp c
        jr z,.min
        jp nc,thesound
.min:   inc hl
        ld a,(hl)
        add a,65
        cp c
        jp c,thesound
        jp z,thesound
        ld a,c
        sub 64
        ld (iy+0),a
        call thesound
        ld a,(field)
        push af
        call showfield
        pop af
        cp 10
        jp z,wavepic
        cp 12
        ret nz
        jr curveall
.curve: ld a,(step)
        add a,b
        and 31
        ld (step),a
        ret
curveall: xor a
        jp soundall.c
; Draw: the volume in this step
level:  call thesound
        ld a,(step)
        ld c,a
        push bc
        call e_level            ; (HL = the byte)
        pop bc
        add a,b
        cp 16
        ret nc
        ld b,a
        bit 0,c
        ld a,(hl)
        jr nz,.odd
        and 15
        ld e,a
        ld a,b
        add a,a
        add a,a
        add a,a
        add a,a
        or e
        jr .put
.odd:   and &F0
        or b
.put:   ld (hl),a
        ld a,c
        cp (iy+I_LEN)           ; drawing past the end makes it longer
        jr c,.col
        inc a
        ld (iy+I_LEN),a
        call fields
        jr curveall
.col:   srl a
        jp curvecol
s_prev: ld b,-1
        jr sndturn
s_next: ld b,1
sndturn: ld a,(sound)
        add a,b
        and 15
        ld (sound),a
        jp soundall
s_draw: ld a,(drawing)
        xor 1
        ld (drawing),a
        ld a,(field)
        jp showfield
s_keep: call thesound
        push iy
        pop hl
        ld de,CLIP
        ld bc,I_SIZE
        ldir
        ld a,2
        ld (clipok),a
        ld hl,m_kept
        jp say
s_fetch: ld a,(clipok)
        cp 2
        ret nz
        call thesound
        push iy
        pop de
        ld hl,CLIP
        ld bc,I_SIZE
        ldir
        jp soundall
s_name: call thesound
        push iy
        pop hl
        ld de,I_NAME
        add hl,de
        ld bc,&1000
        ld a,8
        call input
        jp soundall

; Column A of the big curve: two steps, 96 lines, a level is 6 lines.
curvecol: ld (col),a
        push af
        ld h,a
        ld l,0
        srl h
        rr l
        add a,h
        ld h,a
        ld de,T_ROLL*32
        add hl,de
        call setw
        pop af
        add a,a
        ld c,a
        call .height
        ld d,a
        inc c
        call .height
        ld e,a
        ld b,96
.l:     ld a,d
        call .two
        ld a,e
        call .two
        djnz .l
        ret
.two:   cp b
        jr c,.dark
        ld a,b
        cp 73
        ld a,&77
        jr c,.lit
        ld a,b
        cp 85
        ld a,&55
        jr c,.lit
        ld a,&BB
.lit:   out (VDATA),a
        and &F0
        out (VDATA),a
        ret
.dark:  ld a,b
        cp 48
        jr z,.half
        ld a,(col)
        and 3
        ld a,&44
        jr nz,.d
        ld a,&44
.d:     bit 2,b
        jr z,.lit
        xor a
        jr .lit
.half:  ld a,&33
        jr .lit
.height: ld a,c
        cp (iy+I_LEN)
        ld a,0
        ret nc
        push de
        call e_level
        pop de
        ld h,a
        add a,a
        add a,h
        add a,a
        ret

; The chip's own shape as a picture.
wavepic: ld a,(iy+I_WAVE)
        or a
        ld hl,LEVELS
        jr nz,.shape
        ld b,32
.f:     ld (hl),0
        inc hl
        djnz .f
        jp graph
.shape: add a,7
        ld e,a                  ; bits: 0 hold, 1 turn, 2 up
        ld c,0
.x:     ld a,c
        and 7
        add a,a
        ld d,a
        ld a,c
        and 24
        jr z,.first
        bit 0,e
        jr z,.go
        ld a,e                  ; held: high or low?
        rrca
        ld d,a
        rrca
        xor d
        and 1
        ld d,0
        jr z,.put
        ld d,15
        jr .put
.go:    bit 1,e
        jr z,.first
        and 8
        jr z,.first
        bit 2,e                 ; every other time the other way
        jr z,.put
        jr .down
.first: bit 2,e
        jr nz,.put
.down:  ld a,15
        sub d
        ld d,a
.put:   ld (hl),d
        inc hl
        inc c
        ld a,c
        cp 32
        jr nz,.x
        jp graph

; ===========================================================================
;  The page with the song
; ===========================================================================
p_song: ld hl,x_song
        call texts
        ld hl,h_song
        ld (hint),hl
songlist: xor a
.p:     push af
        ld c,a
        and 7
        add a,a
        add a,a
        ld e,a
        ld a,c
        rrca
        rrca
        rrca
        and 15
        add a,2
        ld b,a
        ld a,c
        ld c,e
        push af
        call at
        pop af
        ld c,a
        ld hl,place
        cp (hl)
        call inkz
        ld a,' '
        jr nz,.m
        ld a,'>'
.m:     call putc
        ld a,(S_LEN)
        ld b,a
        ld a,c
        cp b
        jr c,.there
        call strip.blank
        jr .n
.there: ld e,c
        ld d,0
        ld hl,S_LIST
        add hl,de
        ld a,(hl)
        inc a
        push bc
        call two
        pop bc
.n:     ld a,(S_LOOP)           ; the song goes on here
        cp c
        ld a,'*'
        jr z,.l
        ld a,' '
.l:     call putc
        pop af
        inc a
        cp 96
        jr nz,.p
        ld bc,&0F07
        call atw
        ld a,(S_TEMPO)
        call two
        ld bc,&1007
        call atw
        ld a,(S_SWING)
        call two
        ld bc,&0F1B
        call atw
        ld a,(S_LEN)
        call two
        ld bc,&101B
        call atw
        ld a,(S_NPAT)
        call two
        ld bc,&111B
        call atw
        ld a,(S_NPAT)
        ld b,a
        ld a,MAXPAT
        sub b
        jp two

g_up:   ld b,-8
        jr g_by
g_down: ld b,8
g_by:   ld a,(place)
        add a,b
        ld hl,S_LEN
        cp (hl)
        ret nc
        jp setplace
listptr: ld a,(place)
        ld e,a
        ld d,0
        ld hl,S_LIST
        add hl,de
        ret
g_less: ld b,-1
        jr g_turn
g_more: ld b,1
g_turn: call listptr
        ld a,(hl)
        add a,b
        ld c,a
        ld a,(S_NPAT)
        dec a
        cp c
        ret c
        ld (hl),c
        ld a,c
        ld (pat),a
        jp songlist
g_insert: ld a,(S_LEN)          ; the same place twice
        cp 96
        ret nc
        ld b,a
        ld a,(place)
        ld c,a
        ld a,b
        sub c
        ld c,a
        ld b,0
        ld hl,S_LIST-1
        ld a,(S_LEN)
        ld e,a
        ld d,0
        add hl,de
        ld d,h
        ld e,l
        inc de
        lddr
        ld hl,S_LEN
        inc (hl)
        ld a,(S_LOOP)           ; the loop moves along
        cp 255
        jr z,.d
        ld b,a
        ld a,(place)
        cp b
        jr nc,.d
        ld hl,S_LOOP
        inc (hl)
.d:     ld hl,place
        inc (hl)
        call getpat
        jp songlist
g_delete: ld a,(S_LEN)
        cp 2
        ret c
        call listptr
        ld d,h
        ld e,l
        inc hl
        ld a,95
        ld bc,(place)
        sub c
        jr z,.last
        ld c,a
        ld b,0
        ldir
.last:  ld hl,S_LEN
        dec (hl)
        ld a,(S_LOOP)
        cp 255
        jr z,.e
        ld b,a
        ld a,(place)
        cp b
        jr nc,.in
        ld hl,S_LOOP
        dec (hl)
.in:    ld a,(S_LOOP)
        ld hl,S_LEN
        cp (hl)
        jr c,.e
        dec a
        ld (S_LOOP),a
.e:     ld a,(place)
        ld hl,S_LEN
        cp (hl)
        jr c,.ok
        dec a
        ld (place),a
.ok:    call getpat
        jp songlist
; an empty pattern, or a copy of this one, in this place
newpat: ld a,(S_NPAT)
        cp MAXPAT
        jr c,.room
        ld hl,m_full
        call say
        pop hl                  ; (and not back to who asked)
        ret
.room:  ld c,a
        inc a
        ld (S_NPAT),a
        ld a,c
        add a,S_PATS/256
        ld d,a
        ld e,0
        ret
g_new:  call newpat
        ex de,hl
        call wipepat
        jr g_put
g_copy: call newpat
        call patptr
        ld bc,256
        ldir
g_put:  call listptr
        ld a,(S_NPAT)
        dec a
        ld (hl),a
        ld (pat),a
        jp songlist
g_slower: ld a,(S_TEMPO)
        cp 31
        ret nc
        inc a
        jr g_tempo
g_faster: ld a,(S_TEMPO)
        ld hl,S_SWING
        dec a
        cp (hl)
        ret z
        ret c
g_tempo: ld (S_TEMPO),a
        jp songlist
g_straight: ld a,(S_SWING)
        sub 1
        ret c
        jr g_sw
g_swing: ld a,(S_SWING)
        inc a
        ld hl,S_TEMPO
        cp (hl)
        ret nc
g_sw:   ld (S_SWING),a
        jp songlist
g_loop: ld a,(place)
        ld hl,S_LOOP
        cp (hl)
        jr nz,.set
        ld a,255
.set:   ld (hl),a
        jp songlist

; ===========================================================================
;  The page with the tape, and the help
; ===========================================================================
p_tape: ld hl,x_tape
        call texts
        ld hl,h_tape
        ld (hint),hl
        ld bc,&0407
        ld hl,T_COLOUR
        ld (ink),hl
        ld de,S_NAME
        jp print
p_help: ld hl,x_help
        call texts
        ld hl,h_help
        ld (hint),hl
        ret
t_save: ld a,(S_NPAT)           ; bytes from the player to the last pattern
        add a,(S_PATS-ENGINE)/256
        ld h,a
        ld l,(S_PATS-ENGINE)&255
        ld (S_SIZE),hl
        ld a,1
        jr t_req
t_load: ld a,2
        jr t_req
t_basic: ld a,255
t_req:  ld (req),a
        ret
t_name: ld hl,S_NAME
        ld bc,&0407
        ld a,12
        call input
        jp topage
t_new:  call shifted
        jr nz,.yes
        ld hl,m_sure
        jp say
.yes:   call stop
        call newsong
        jp topage

; Type a name of at most A letters into HL, at row B, column C.
input:  ld (hint),hl            ; (a place to keep it)
        ld (col),a
        push bc
.show:  pop bc
        push bc
        ld hl,T_COLOUR
        ld (ink),hl
        call at
        ld hl,(hint)
        ld a,(col)
        ld b,a
        ld c,1                  ; 1: the cursor still has to come
.c:     ld a,(hl)
        or a
        jr nz,.ch
        ld a,'>'
        dec c
        jr z,.put
        ld a,' '
        ld c,0
        jr .put2
.ch:    inc hl
.put:   call putc
        djnz .c
        jr .wait
.put2:  call putc
        djnz .fill
        jr .wait
.fill:  ld a,' '
        jr .put2
.wait:  ld hl,newframe
.w:     ld a,(hl)
        or a
        jr z,.w
        ld (hl),0
        call scan
        ld b,0                  ; the first key that has gone down
.k:     push bc
        ld a,b
        rrca
        rrca
        rrca
        and 15
        ld e,a
        ld d,0
        ld hl,prev
        add hl,de
        ld a,(hl)
        cpl
        ld hl,keys
        add hl,de
        and (hl)
        ld c,a
        ld a,b
        and 7
        ld b,a
        inc b
        ld a,c
.s:     rrca
        djnz .s
        pop bc
        jr c,.got
        inc b
        ld a,b
        cp 73
        jr nz,.k
        jr .wait
.got:   ld a,b
        cp 27
        jr z,.done
        cp 13
        jr z,.done
        ld hl,(hint)            ; C = how long it is
        ld c,0
.len:   ld a,(hl)
        or a
        jr z,.end
        ld a,(col)
        cp c
        jr z,.end
        inc hl
        inc c
        jr .len
.end:   ld a,b
        cp 12
        jr z,.del
        ld a,(col)
        cp c
        jr z,.wait
        ld a,b
        cp 72
        ld a,' '
        jr z,.add
        ld e,b
        ld d,0
        push hl
        ld hl,letters
        add hl,de
        ld a,(hl)
        pop hl
        or a
        jr z,.wait
.add:   ld (hl),a
        inc c
        ld a,(col)
        cp c
        jr z,.again
        inc hl
        ld (hl),0
.again: jp .show
.del:   ld a,c
        or a
        jr z,.again
        dec hl
        ld (hl),0
        jr .again
.done:  pop bc
        ret
letters: db "1234567890-",0,0,0,0,0,"QWERTYUIOP",0,0,"ASDFGHJKL",0,"'",0,0,"ZXCVBNM,./",0,0,0,0,0
        db "01234567","89"
        ds 24

; ===========================================================================
;  Meters, sprites and the line with messages
; ===========================================================================
meters: ld a,(page)
        cp 1
        ret z
        ld b,0
.t:     push bc
        ld a,b
        call trackA
        ld hl,levnow
        ld a,l
        add a,b
        ld l,a
        ld a,(hl)
        cp 254
        jr z,.next
        ld a,(ix+T_VOL)         ; 0-15 becomes 0-12
        ld e,a
        add a,a
        add a,e
        add a,3
        srl a
        srl a
        cp (hl)
        jr z,.next
        ld (hl),a
        push af
        ld a,b
        add a,a
        add a,a
        add a,a
        ld c,a
        ld b,20
        call at
        pop af
        ld c,a
        ld b,6
        ld de,metertiles
.b:     ld hl,T_METER
        ld a,c
        sub 1
        jr c,.dark
        jr z,.half
        dec a
        ld c,a
        ld a,(de)
        inc a
        jr .add
.half:  ld c,0
        ld a,(de)
.add:   add a,l
        ld l,a
        jr nc,.dark2
        inc h
        jr .dark2
.dark:  ld c,0
.dark2: call tile
        inc de
        djnz .b
.next:  pop bc
        inc b
        ld a,b
        cp 4
        jr nz,.t
        ret
metertiles: db 1,1,1,1,3,5

; The sprites: cursor, the line that runs along, and lights on the keys.
sprites: ld iy,SPRBUF
        ld a,(page)
        cp 2
        jr z,.notes
        cp 3
        jp nz,.end
        ld a,(drawing)          ; in the curve
        or a
        jp z,.key
        call thesound0
        ld a,(step)
        ld c,a
        call e_level
        ld b,a
        add a,a
        add a,b
        add a,a
        ld b,a
        ld a,16+96-3
        sub b
        ld iy,SPRBUF
        ld b,a
        ld a,(step)
        call .cur
        jp .key
.notes: ld a,(trk)
        cp 3
        ld b,15*8+1
        jr z,.at
        ld a,(win)
        call x12
        ld b,a
        ld a,(pitch)
        sub b
        cp 24
        jr nc,.line
        add a,a
        add a,a
        ld b,a
        ld a,16+92-1
        sub b
        ld b,a
.at:    ld a,(step)
        call .cur
.line:  ld a,(e_play)
        or a
        jr z,.lights
        ld a,(e_now)
        add a,a
        add a,a
        add a,24
        ld c,a
        ld b,16
        ld a,7
.li:    push af
        ld de,T_LINE
        call .put
        ld a,b
        add a,16
        ld b,a
        pop af
        dec a
        jr nz,.li
.lights: ld ix,e_tracks         ; the notes that sound, on the left
        ld de,T_LIGHT
        ld b,3
.lt:    push bc
        push de
        ld a,(ix+T_VOL)
        or a
        jr z,.no
        ld a,(win)
        call x12
        ld b,a
        ld a,(ix+T_NOTE)
        sub b
.lo:    bit 7,a
        jr z,.hi
        add a,12
        jr .lo
.hi:    cp 24
        jr c,.in
        sub 12
        jr .hi
.in:    add a,a
        add a,a
        ld b,a
        ld a,16+92
        sub b
        ld b,a
        ld c,16
        pop de
        push de
        call .put
.no:    ld de,T_SIZE
        add ix,de
        pop de
        inc de
        inc de
        inc de
        inc de
        pop bc
        djnz .lt
.key:   ld a,(trk)              ; and on the piano
        cp 3
        jr z,.end
        call track
        ld a,(ix+T_VOL)
        or a
        jr z,.end
        ld a,(win)
        call x12
        ld b,a
        ld a,(ix+T_NOTE)
        sub b
        cp 17
        jr nc,.end
        ld e,a
        ld d,0
        ld hl,keyplaces
        add hl,de
        ld a,(hl)
        ld c,a
        res 0,c
        rrca
        ld b,173
        jr nc,.white
        ld b,166
.white: ld de,T_BALL
        call .put
.end:   ld (iy+0),&D0
        ld hl,SPRTAB
        call setw
        ld hl,SPRBUF
        ld bc,52*256+VDATA
        otir
        ret
.cur:   add a,a                 ; the cursor at step A, line B
        add a,a
        add a,23
        ld c,a
        ld de,T_CURSOR
.put:   ld (iy+0),b
        ld (iy+1),c
        ld (iy+2),e
        ld (iy+3),d
        inc iy
        inc iy
        inc iy
        inc iy
        ret
thesound0: jp thesound
; x of every key, + 1 for a black one
keyplaces: db 8,19,24,35,40,56,67,72,83,88,99,104,120,131,136,147,152

; A message for two seconds, then the hint again.
say:    push hl
        ld a,100
        ld (msgcnt),a
        pop hl
        ld de,T_COLOUR
        jr sayline
message: ld a,(msgcnt)
        cp 255
        ret z
        dec a
        ld (msgcnt),a
        ret nz
        dec a
        ld (msgcnt),a
        ld hl,(hint)
        ld de,T_WHITE
sayline: ld (ink),de
        push hl
        ld bc,&0100
        call at
        pop de
        ld b,32
.c:     ld a,(de)
        or a
        jr nz,.p
        ld a,' '
        jr .q
.p:     inc de
.q:     call putc
        djnz .c
        ret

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
setw0:  ld a,l
        out (VCTRL),a
        ld a,h
        or &40
        out (VCTRL),a
        ret
; Write to the map from row B, column C on.
at:     push hl
        ld l,b
        ld h,0
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        add hl,hl
        ld a,c
        add a,a
        add a,l
        ld l,a
        ld a,h
        adc a,MAP/256
        ld h,a
        call setw
        pop hl
        ret
tile:   ld a,l
        out (VDATA),a
        ld a,h
        nop
        out (VDATA),a
        ret
; Z: yellow, otherwise white. (The flags stay.)
inkz:   push hl
        ld hl,T_COLOUR
        jr z,.y
        ld hl,T_WHITE
.y:     ld (ink),hl
        pop hl
        ret
; The character A.
putc:   push hl
        push de
        push af
        sub 32
        ld e,a
        ld d,0
        ld hl,g_index
        add hl,de
        ld e,(hl)
        ld hl,0
        ld a,e
        or a
        jr z,.sp
        ld hl,(ink)
        dec e
        add hl,de
.sp:    call tile
        pop af
        pop de
        pop hl
        ret
; A as two digits (0-99)
two:    push bc
        ld b,'0'-1
.t:     inc b
        sub 10
        jr nc,.t
        add a,10+'0'
        ld c,a
        ld a,b
        cp '0'
        jr nz,.d
        ld a,' '
.d:     call putc
        ld a,c
        call putc
        pop bc
        ret
print:  call at
saytext: ld a,(de)
        or a
        ret z
        inc de
        call putc
        jr saytext
; [row][column, + 128: yellow]"text",0 ... 255
texts:  ld b,(hl)
        inc hl
        ld a,b
        cp 255
        ret z
        ld a,(hl)
        inc hl
        ld c,a
        res 7,c
        cpl
        and 128
        call inkz
        ex de,hl
        call print
        ex de,hl
        inc hl                  ; past the 0
        jr texts
wipe:   ld hl,MAP
        call setw
        ld a,(clock)
wipe1:  ld bc,32*24*2
.l:     xor a
        out (VDATA),a
        dec bc
        ld a,b
        or c
        jr nz,.l
        ld a,1
        ld (msgcnt),a           ; the hint has to come again
        ret

; IRIS register A = C
vreg:   out (VREG),a
        ld a,c
        out (VVAL),a
        ret
video_init: xor a
        ld c,0
        call vreg
        in a,(VCTRL)
        ld hl,vregs
.r:     ld a,(hl)
        inc hl
        cp 255
        jr z,.pal
        ld c,(hl)
        inc hl
        call vreg
        jr .r
.pal:   ld b,16
        ld hl,palette
.p:     ld a,32
        sub b
        ld c,(hl)
        inc hl
        call vreg
        djnz .p
        ld hl,0
        call setw0
        ld bc,448*32            ; all tiles empty, then the ones there are
.z:     xor a
        out (VDATA),a
        dec bc
        ld a,b
        or c
        jr nz,.z
        ld hl,T_MISC*32
        call setw0
        ld hl,g_misc
        ld bc,N_MISC*32
.t:     ld a,(hl)
        inc hl
        out (VDATA),a
        dec bc
        ld a,b
        or c
        jr nz,.t
        ld hl,T_WHITE*32
        call setw0
        ld c,&11
        call font
        ld c,&55
        call font
        ld hl,SPRTAB
        call setw0
        ld a,&D0
        out (VDATA),a
        xor a
        ld c,&25
        jr vreg
vregs:  db 1,0, 2,&38, 4,&7F, 6,0, 7,0, 8,255, 9,0
        db 255
font:   ld hl,g_font
        ld de,N_FONT*8
.byte:  ld b,(hl)
        inc hl
        push de
        ld e,4
.pair:  xor a
        rl b
        jr nc,.p1
        or &F0
.p1:    rl b
        jr nc,.p2
        or &0F
.p2:    and c
        out (VDATA),a
        dec e
        jr nz,.pair
        pop de
        dec de
        ld a,d
        or e
        jr nz,.byte
        ret

; ===========================================================================
;  Texts
; ===========================================================================
bars:   db 0,128,"BANDSTAND",0
        db 0,128+24,"F1: HELP",0,255
x_notes: db 14,0,"CH",0, 15,0,"DR",0
        db 2,128+20,"SOUND",0, 9,20,"CHORD",0, 10,20,"NOTE",0, 11,20,"STEP",0
        db 12,20,"SKIP",0, 13,20,"PLACE",0, 14,20,"PATT.",0, 15,20,"REC.",0
        db 21,22,"SPACE:SONG",0, 22,22,"P: PATTERN",0, 23,22,"F3: SOUNDS",0, 255
x_sound: db 2,128,"15",0, 13,128," 0",0, 15,128,"SOUND",0, 14,3,"THE VOLUME CURVE",0
        db 17,0,"A: NAME",0, 14,0," ",0
        db 21,22,"E R: SOUND",0, 22,22,"RET.: DRAW",0, 23,22,"F2: NOTES",0, 255
x_song: db 15,0,"TEMPO",0, 16,0,"SWING",0
        db 15,12,"PLACES IN SONG",0, 16,12,"PATTERNS",0, 17,12,"STILL FREE",0
        db 21,22,"* GOES ON",0, 22,22,"L: * HERE",0, 23,22,"F2: NOTES",0, 255
x_tape: db 2,128,"YOUR TUNE",0, 4,0,"NAME:",0
        db 6,0,"N: ANOTHER NAME",0, 7,0,"S: SAVE IT ON TAPE",0, 8,0,"L: LOAD A TUNE",0
        db 9,0,"SHIFT+X: START WITH NOTHING",0, 10,0,"B: BACK TO BASIC",0
        db 12,128,"IN YOUR OWN PROGRAM",0
        db 13,0,"10 HIMEM &B600",0, 14,0,"20 LOAD ",34,34," CODE",0
        db 15,0,"30 CALL &B609",0, 16,0,"CALL &B60C: SILENCE",0
        db 21,22,"SPACE:SONG",0, 23,22,"F2: NOTES",0, 255
x_help: db 2,128,"F2 NOTES",0
        db 3,0,"CURSOR KEYS + RETURN: A NOTE",0
        db 4,0,"Z S X D C V..: THE PIANO",0
        db 5,0,"O: WRITE WHAT YOU PLAY",0
        db 6,0,"1-4: TRACK   A: SILENT",0
        db 7,0,"E R: SOUND   T Y: CHORD",0
        db 8,0,"U I: OCTAVE  Q W: PLACE",0
        db 9,0,"DEL: AWAY    -: REST",0
        db 10,0,"K: KEEP  F: FETCH  0: UNDO",0
        db 11,0,"SHIFT: BIGGER. DEL: THE TRACK",0
        db 12,128,"5-9 WINIFRED PLAYS ALONG",0
        db 13,0,"5 MARCH  6 SLOW   7 FAST",0
        db 14,0,"8 BOOGIE 9 STRUT",0
        db 16,128,"F3 SOUNDS",0, 16,128+12,"F4 SONG",0, 16,128+22,"F5 TAPE",0
        db 20,0,"SPACE: THE SONG  P: THE PATTERN",0
        db 22,128+4,"MANCHESTER MAGIC 1985",0, 255
h_notes: db "RETURN: NOTE  O: RECORD  [ ]SKIP",0
h_sound: db "CURSOR KEYS: CHANGE  K F: COPY",0
h_song: db "ER PATT. I DEL N C  TY TEMPO GH",0
h_tape: db "ONE TRICK AT A TIME",0
h_help: db "F2 TO F5: A PAGE",0
m_rec:  db "O: WRITING WHAT YOU PLAY",0
m_norec: db "JUST PLAYING",0
m_kept: db "KEPT. F: FETCH IT",0
m_fetched: db "FETCHED. 0: UNDO",0
m_undo: db "AS IT WAS. 0: AND BACK",0
m_wiped: db "TRACK EMPTY. 0: UNDO",0
m_winny: db "WINIFRED PLAYS! 0: UNDO",0
m_full: db "NO ROOM FOR MORE PATTERNS",0
m_sure: db "ALL GONE? THEN SHIFT+X",0
firstsnd: db SND_LEAD,SND_CHORD,SND_BASS,0, 0,1,0,0

; [offset][lowest][highest][kind]"name    ",0: 13 bytes each
fieldlist:
        db I_TONE,0,1,3,"TONE    ",0
        db I_NOISE,0,2,4,"NOISE   ",0
        db I_NPITCH,0,31,0,"N.PITCH ",0
        db I_NSLIDE,-15,15,1,"N.SLIDE ",0
        db I_SLIDE,-10,10,1,"SLIDE   ",0
        db I_DEPTH,0,31,0,"TREMBLE ",0
        db I_TSPEED,1,15,0," SPEED  ",0
        db I_DELAY,0,60,0," AFTER  ",0
        db I_CRUSH,0,15,0,"CRUSH   ",0
        db I_ARP,1,15,0,"CHORD   ",0
        db I_WAVE,0,8,5,"CHIP    ",0
        db I_WSPEED,0,15,6," SPEED  ",0
        db I_LEN,1,32,0,"LENGTH  ",0
        db I_SPEED,1,15,0," SPEED  ",0
        db I_END,0,2,7,"THEN    ",0
        db I_LOOP,0,31,0," FROM   ",0
        db I_OWN,0,95,2,"DRUM    ",0
NFIELDS equ 17
wordlists: dw w_onoff,w_noise,w_chip,w_rate,w_end
w_onoff: db "OFF ",0,"ON  ",0
w_noise: db "OFF ",0,"ON  ",0,"TOP ",0
w_chip: db "OFF ",0,"SAW ",0,"DOWN",0,"TENT",0,"DIP ",0,"RISE",0,"UP  ",0,"HILL",0,"TICK",0
w_rate: db "BUZZ",0," 1  ",0," 2  ",0," 3  ",0," 4  ",0," 5  ",0," 6  ",0," 7  ",0
        db " 8  ",0," 9  ",0,"10  ",0,"11  ",0,"12  ",0,"13  ",0,"14  ",0,"15  ",0
w_end:  db "STOP",0,"HOLD",0,"LOOP",0

        include "gfx.inc"
codeend:
        org &B600
        include "player.asm"
