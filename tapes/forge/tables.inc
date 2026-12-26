; Made by tools/forge.js. Do not edit.
t_mnem:
        dw c_0
        dw c_1
        dw c_2
        dw c_3
        dw c_4
        dw c_5
        dw c_6
        dw c_7
        dw c_8
        dw c_9
        dw c_10
        dw c_11
        dw c_12
        dw c_13
        dw c_14
        dw c_15
        dw c_16
        dw c_17
        dw c_18
        dw c_19
        dw c_20
        dw c_21
        dw c_22
        dw c_23
        dw c_24
        dw c_25
        dw c_26
        dw c_27
        dw c_28
        dw c_29
        dw c_30
        dw c_31
c_0:
        db "INC",0,0
        dw h_inc
        db 4
        db "IN",0,0,0
        dw h_in
        db 0
        db "INIR",0
        dw h_ed
        db 178
        db "INDR",0
        dw h_ed
        db 186
        db "INI",0,0
        dw h_ed
        db 162
        db "IND",0,0
        dw h_ed
        db 170
        db 0
c_1:
        db "NEG",0,0
        dw h_ed
        db 68
        db 0
c_2:
        db "EX",0,0,0
        dw h_ex
        db 0
        db "EXX",0,0
        dw h_one
        db 217
        db 0
c_3:
        db 0
c_4:
        db "JP",0,0,0
        dw h_jp
        db 195
        db 0
c_5:
        db 0
c_6:
        db "JR",0,0,0
        dw h_jr
        db 24
        db "ADD",0,0
        dw h_alu
        db 128
        db "ADC",0,0
        dw h_alu
        db 136
        db 0
c_7:
        db "CALL",0
        dw h_jp
        db 205
        db 0
c_8:
        db "SBC",0,0
        dw h_alu
        db 152
        db 0
c_9:
        db "RET",0,0
        dw h_ret
        db 192
        db "RES",0,0
        dw h_bit
        db 128
        db "SCF",0,0
        dw h_one
        db 55
        db "CCF",0,0
        dw h_one
        db 63
        db "DAA",0,0
        dw h_one
        db 39
        db "RETI",0
        dw h_ed
        db 77
        db "RETN",0
        dw h_ed
        db 69
        db 0
c_10:
        db "DB",0,0,0
        dw h_db
        db 0
        db 0
c_11:
        db "SET",0,0
        dw h_bit
        db 192
        db "NOP",0,0
        dw h_one
        db 0
        db 0
c_12:
        db 0
c_13:
        db "DEC",0,0
        dw h_inc
        db 5
        db "BIT",0,0
        dw h_bit
        db 64
        db "DEFB",0
        dw h_db
        db 0
        db "DEFM",0
        dw h_db
        db 0
        db "DEFW",0
        dw h_dw
        db 0
        db "DEFS",0
        dw h_ds
        db 0
        db 0
c_14:
        db "ALIGN"
        dw h_align
        db 0
        db 0
c_15:
        db "POP",0,0
        dw h_push
        db 193
        db 0
c_16:
        db "OR",0,0,0
        dw h_alu
        db 176
        db "AND",0,0
        dw h_alu
        db 160
        db "ORG",0,0
        dw h_org
        db 0
        db "RLC",0,0
        dw h_rot
        db 0
        db "RL",0,0,0
        dw h_rot
        db 16
        db "RLCA",0
        dw h_one
        db 7
        db "RLA",0,0
        dw h_one
        db 23
        db "RLD",0,0
        dw h_ed
        db 111
        db 0
c_17:
        db "HALT",0
        dw h_one
        db 118
        db "DI",0,0,0
        dw h_one
        db 243
        db 0
c_18:
        db "DJNZ",0
        dw h_jr
        db 16
        db "SLA",0,0
        dw h_rot
        db 32
        db "SLL",0,0
        dw h_rot
        db 48
        db "OTIR",0
        dw h_ed
        db 179
        db "OTDR",0
        dw h_ed
        db 187
        db "SL1",0,0
        dw h_rot
        db 48
        db 0
c_19:
        db "OUT",0,0
        dw h_out
        db 0
        db "EI",0,0,0
        dw h_one
        db 251
        db "OUTI",0
        dw h_ed
        db 163
        db "OUTD",0
        dw h_ed
        db 171
        db 0
c_20:
        db 0
c_21:
        db "PUSH",0
        dw h_push
        db 197
        db 0
c_22:
        db "CP",0,0,0
        dw h_alu
        db 184
        db "RRC",0,0
        dw h_rot
        db 8
        db "RR",0,0,0
        dw h_rot
        db 24
        db "RRCA",0
        dw h_one
        db 15
        db "RRA",0,0
        dw h_one
        db 31
        db "CPL",0,0
        dw h_one
        db 47
        db "CPIR",0
        dw h_ed
        db 177
        db "CPDR",0
        dw h_ed
        db 185
        db "CPI",0,0
        dw h_ed
        db 161
        db "CPD",0,0
        dw h_ed
        db 169
        db "RRD",0,0
        dw h_ed
        db 103
        db 0
c_23:
        db "RST",0,0
        dw h_rst
        db 0
        db 0
c_24:
        db "SRA",0,0
        dw h_rot
        db 40
        db "SRL",0,0
        dw h_rot
        db 56
        db 0
c_25:
        db 0
c_26:
        db 0
c_27:
        db "SUB",0,0
        dw h_alu
        db 144
        db "EQU",0,0
        dw h_equ
        db 0
        db "DS",0,0,0
        dw h_ds
        db 0
        db 0
c_28:
        db "LD",0,0,0
        dw h_ld
        db 0
        db "LDIR",0
        dw h_ed
        db 176
        db "LDDR",0
        dw h_ed
        db 184
        db "LDI",0,0
        dw h_ed
        db 160
        db "LDD",0,0
        dw h_ed
        db 168
        db 0
c_29:
        db 0
c_30:
        db 0
c_31:
        db "XOR",0,0
        dw h_alu
        db 168
        db "DW",0,0,0
        dw h_dw
        db 0
        db "IM",0,0,0
        dw h_im
        db 0
        db 0
t_res:
        db "B",0,0,1,0,0
        db "C",0,0,1,1,0
        db "D",0,0,1,2,0
        db "E",0,0,1,3,0
        db "H",0,0,1,4,0
        db "L",0,0,1,5,0
        db "A",0,0,1,7,0
        db "HL",0,2,2,0
        db "BC",0,2,0,0
        db "DE",0,2,1,0
        db "IX",0,2,2,221
        db "IY",0,2,2,253
        db "SP",0,2,3,0
        db "AF",0,3,0,0
        db "NZ",0,9,0,0
        db "Z",0,0,9,1,0
        db "NC",0,9,2,0
        db "PO",0,9,4,0
        db "PE",0,9,5,0
        db "P",0,0,9,6,0
        db "M",0,0,9,7,0
        db "IXH",1,4,221
        db "IXL",1,5,221
        db "IYH",1,4,253
        db "IYL",1,5,253
        db "I",0,0,8,0,0
        db "R",0,0,8,1,0
        db "F",0,0,10,0,0
        db 0
t_ops:
        db '|',1
        dw x_or
        db '^',2
        dw x_xor
        db '&',3
        dw x_and
        db '<',4
        dw x_shl
        db '>',4
        dw x_shr
        db '+',5
        dw x_add
        db '-',5
        dw x_sub
        db '*',6
        dw x_mul
        db '/',6
        dw x_div
        db '%',6
        dw x_mod
        db 0
TM_ALU equ 71
TM_LD equ 72
TM_CB equ 74
TM_BLOCK equ 78
t_tmp:
        db 110,111,240 ; nop
        db 101,120,32,97,102,44,97,102,167 ; ex af,af'
        db 100,106,110,122,32,197 ; djnz E
        db 106,114,32,197 ; jr E
        db 106,114,32,75,44,197 ; jr K,E
        db 108,100,32,80,44,206 ; ld P,N
        db 97,100,100,32,72,44,208 ; add H,P
        db 108,100,32,40,98,99,41,44,225 ; ld (bc),a
        db 108,100,32,97,44,40,98,99,169 ; ld a,(bc)
        db 108,100,32,40,100,101,41,44,225 ; ld (de),a
        db 108,100,32,97,44,40,100,101,169 ; ld a,(de)
        db 108,100,32,77,44,200 ; ld M,H
        db 108,100,32,72,44,205 ; ld H,M
        db 108,100,32,77,44,225 ; ld M,a
        db 108,100,32,97,44,205 ; ld a,M
        db 105,110,99,32,208 ; inc P
        db 100,101,99,32,208 ; dec P
        db 105,110,99,32,217 ; inc Y
        db 100,101,99,32,217 ; dec Y
        db 108,100,32,89,44,194 ; ld Y,B
        db 114,108,99,225 ; rlca
        db 114,114,99,225 ; rrca
        db 114,108,225 ; rla
        db 114,114,225 ; rra
        db 100,97,225 ; daa
        db 99,112,236 ; cpl
        db 115,99,230 ; scf
        db 99,99,230 ; ccf
        db 114,101,116,32,195 ; ret C
        db 112,111,112,32,209 ; pop Q
        db 114,101,244 ; ret
        db 101,120,248 ; exx
        db 106,112,32,40,72,169 ; jp (H)
        db 108,100,32,115,112,44,200 ; ld sp,H
        db 106,112,32,67,44,206 ; jp C,N
        db 106,112,32,206 ; jp N
        db 191 ; ?
        db 111,117,116,32,40,66,41,44,225 ; out (B),a
        db 105,110,32,97,44,40,66,169 ; in a,(B)
        db 101,120,32,40,115,112,41,44,200 ; ex (sp),H
        db 101,120,32,100,101,44,104,236 ; ex de,hl
        db 100,233 ; di
        db 101,233 ; ei
        db 99,97,108,108,32,67,44,206 ; call C,N
        db 112,117,115,104,32,209 ; push Q
        db 99,97,108,108,32,206 ; call N
        db 65,194 ; AB
        db 114,115,116,32,216 ; rst X
        db 105,110,32,89,44,40,99,169 ; in Y,(c)
        db 105,110,32,102,44,40,99,169 ; in f,(c)
        db 111,117,116,32,40,99,41,44,217 ; out (c),Y
        db 111,117,116,32,40,99,41,44,176 ; out (c),0
        db 115,98,99,32,104,108,44,208 ; sbc hl,P
        db 97,100,99,32,104,108,44,208 ; adc hl,P
        db 108,100,32,77,44,208 ; ld M,P
        db 108,100,32,80,44,205 ; ld P,M
        db 110,101,231 ; neg
        db 114,101,116,238 ; retn
        db 114,101,116,233 ; reti
        db 105,109,32,176 ; im 0
        db 105,109,32,176 ; im 0
        db 105,109,32,177 ; im 1
        db 105,109,32,178 ; im 2
        db 108,100,32,105,44,225 ; ld i,a
        db 108,100,32,114,44,225 ; ld r,a
        db 108,100,32,97,44,233 ; ld a,i
        db 108,100,32,97,44,242 ; ld a,r
        db 114,114,228 ; rrd
        db 114,108,228 ; rld
        db 110,111,240 ; nop
        db 110,111,240 ; nop
        db 65,218 ; AZ
        db 108,100,32,89,44,218 ; ld Y,Z
        db 104,97,108,244 ; halt
        db 82,218 ; RZ
        db 98,105,116,32,84,44,218 ; bit T,Z
        db 114,101,115,32,84,44,218 ; res T,Z
        db 115,101,116,32,84,44,218 ; set T,Z
        db 204 ; L
t_group:
        db 0,3
        db 5,1
        db 7,2
        db 15,1
        db 17,0
        db 18,0
        db 19,0
        db 20,2
        db 28,0
        db 29,4
        db 34,0
        db 35,2
        db 43,0
        db 44,4
        db 46,0
        db 47,0
        db 48,5
        db 50,5
        db 52,1
        db 54,1
        db 56,0
        db 57,6
        db 59,7
        db 63,2
t_code:
        dw c_alu
        dw c_byte
        dw c_cond
        dw 0
        dw c_rel
        dw 0
        dw 0
        dw c_hl
        dw 0
        dw 0
        dw c_cond4
        dw c_block
        dw c_mem
        dw c_word
        dw 0
        dw c_pair
        dw c_push
        dw c_rot
        dw 0
        dw c_digit
        dw 0
        dw 0
        dw 0
        dw c_rst
        dw c_y
        dw c_z
s_reg:
        db 226 ; b
        db 227 ; c
        db 228 ; d
        db 229 ; e
        db 232 ; h
        db 236 ; l
        db 191 ; ?
        db 225 ; a
s_pair:
        db 98,227 ; bc
        db 100,229 ; de
        db 191 ; ?
        db 115,240 ; sp
s_af:
        db 97,230 ; af
s_hl:
        db 104,236 ; hl
s_ix:
        db 105,248 ; ix
s_iy:
        db 105,249 ; iy
s_db:
        db 100,98,160 ; db 
s_cond:
        db 110,250 ; nz
        db 250 ; z
        db 110,227 ; nc
        db 227 ; c
        db 112,239 ; po
        db 112,229 ; pe
        db 240 ; p
        db 237 ; m
s_alu:
        db 97,100,100,32,97,172 ; add a,
        db 97,100,99,32,97,172 ; adc a,
        db 115,117,98,160 ; sub 
        db 115,98,99,32,97,172 ; sbc a,
        db 97,110,100,160 ; and 
        db 120,111,114,160 ; xor 
        db 111,114,160 ; or 
        db 99,112,160 ; cp 
s_rot:
        db 114,108,99,160 ; rlc 
        db 114,114,99,160 ; rrc 
        db 114,108,160 ; rl 
        db 114,114,160 ; rr 
        db 115,108,97,160 ; sla 
        db 115,114,97,160 ; sra 
        db 115,108,108,160 ; sll 
        db 115,114,108,160 ; srl 
s_block:
        db 108,100,233 ; ldi
        db 99,112,233 ; cpi
        db 105,110,233 ; ini
        db 111,117,116,233 ; outi
        db 108,100,228 ; ldd
        db 99,112,228 ; cpd
        db 105,110,228 ; ind
        db 111,117,116,228 ; outd
        db 108,100,105,242 ; ldir
        db 99,112,105,242 ; cpir
        db 105,110,105,242 ; inir
        db 111,116,105,242 ; otir
        db 108,100,100,242 ; lddr
        db 99,112,100,242 ; cpdr
        db 105,110,100,242 ; indr
        db 111,116,100,242 ; otdr
