; Made by tools/blaise.js. Do not edit.
K_BEGIN equ 128
K_END equ 129
K_IF equ 130
K_THEN equ 131
K_ELSE equ 132
K_WHILE equ 133
K_DO equ 134
K_REPEAT equ 135
K_UNTIL equ 136
K_FOR equ 137
K_TO equ 138
K_DOWNTO equ 139
K_CASE equ 140
K_OF equ 141
K_VAR equ 142
K_CONST equ 143
K_TYPE equ 144
K_PROCEDURE equ 145
K_FUNCTION equ 146
K_ARRAY equ 147
K_RECORD equ 148
K_AND equ 149
K_OR equ 150
K_NOT equ 151
K_DIV equ 152
K_MOD equ 153
K_IN equ 154
K_PROGRAM equ 155
t_kw:
        db 5,K_BEGIN,"BEGIN"
        db 3,K_END,"END"
        db 2,K_IF,"IF"
        db 4,K_THEN,"THEN"
        db 4,K_ELSE,"ELSE"
        db 5,K_WHILE,"WHILE"
        db 2,K_DO,"DO"
        db 6,K_REPEAT,"REPEAT"
        db 5,K_UNTIL,"UNTIL"
        db 3,K_FOR,"FOR"
        db 2,K_TO,"TO"
        db 6,K_DOWNTO,"DOWNTO"
        db 4,K_CASE,"CASE"
        db 2,K_OF,"OF"
        db 3,K_VAR,"VAR"
        db 5,K_CONST,"CONST"
        db 4,K_TYPE,"TYPE"
        db 9,K_PROCEDURE,"PROCEDURE"
        db 8,K_FUNCTION,"FUNCTION"
        db 5,K_ARRAY,"ARRAY"
        db 6,K_RECORD,"RECORD"
        db 3,K_AND,"AND"
        db 2,K_OR,"OR"
        db 3,K_NOT,"NOT"
        db 3,K_DIV,"DIV"
        db 3,K_MOD,"MOD"
        db 2,K_IN,"IN"
        db 7,K_PROGRAM,"PROGRAM"
        db 0
t_std: dw q1
        db N_TYPE
        dw y_int,0
        db 0
        dw 0
        db 7,"INTEGER"
q1: dw q2
        db N_TYPE
        dw y_char,0
        db 0
        dw 0
        db 4,"CHAR"
q2: dw q3
        db N_TYPE
        dw y_bool,0
        db 0
        dw 0
        db 7,"BOOLEAN"
q3: dw q4
        db N_TYPE
        dw y_real,0
        db 0
        dw 0
        db 4,"REAL"
q4: dw q5
        db N_CONST
        dw y_bool,1
        db 0
        dw 0
        db 4,"TRUE"
q5: dw q6
        db N_CONST
        dw y_bool,0
        db 0
        dw 0
        db 5,"FALSE"
q6: dw q7
        db N_CONST
        dw y_int,32767
        db 0
        dw 0
        db 6,"MAXINT"
q7: dw q8
        db N_CONST
        dw y_real,fp_pi
        db 0
        dw 0
        db 2,"PI"
q8: dw q9
        db N_STDF
        dw y_real,rt_rabs
        db 4
        dw abs_hl
        db 3,"ABS"
q9: dw q10
        db N_STDF
        dw y_real,rt_rsqr
        db 4
        dw rt_isqr
        db 3,"SQR"
q10: dw q11
        db N_STDF
        dw y_real,fa_sqr
        db 2
        dw 0
        db 4,"SQRT"
q11: dw q12
        db N_STDF
        dw y_real,fa_sin
        db 2
        dw 0
        db 3,"SIN"
q12: dw q13
        db N_STDF
        dw y_real,fa_cos
        db 2
        dw 0
        db 3,"COS"
q13: dw q14
        db N_STDF
        dw y_real,fa_atn
        db 2
        dw 0
        db 6,"ARCTAN"
q14: dw q15
        db N_STDF
        dw y_real,fa_log
        db 2
        dw 0
        db 2,"LN"
q15: dw q16
        db N_STDF
        dw y_real,fa_exp
        db 2
        dw 0
        db 3,"EXP"
q16: dw q17
        db N_STDF
        dw y_int,fa_to_int
        db 2
        dw 0
        db 5,"TRUNC"
q17: dw q18
        db N_STDF
        dw y_int,rt_round
        db 2
        dw 0
        db 5,"ROUND"
q18: dw q19
        db N_STDF
        dw y_bool,rt_odd
        db 1
        dw 0
        db 3,"ODD"
q19: dw q20
        db N_STDF
        dw y_int,0
        db 3
        dw 0
        db 3,"ORD"
q20: dw q21
        db N_STDF
        dw y_char,rt_chr
        db 1
        dw 0
        db 3,"CHR"
q21: dw q22
        db N_STDF
        dw y_int,rt_succ
        db 5
        dw 0
        db 4,"SUCC"
q22: dw q23
        db N_STDF
        dw y_int,rt_pred
        db 5
        dw 0
        db 4,"PRED"
q23: dw q24
        db N_STDF
        dw y_int,rt_random
        db 1
        dw 0
        db 6,"RANDOM"
q24: dw q25
        db N_STDF
        dw y_int,rt_peek
        db 1
        dw 0
        db 4,"PEEK"
q25: dw q26
        db N_STDF
        dw y_int,rt_inp
        db 1
        dw 0
        db 3,"INP"
q26: dw q27
        db N_STDF
        dw y_char,rt_key
        db 0
        dw 0
        db 3,"KEY"
q27: dw q28
        db N_STDF
        dw y_int,rt_time
        db 0
        dw 0
        db 4,"TIME"
q28: dw q29
        db N_STD
        dw 0,h_write
        db 0
        dw 0
        db 5,"WRITE"
q29: dw q30
        db N_STD
        dw 0,h_writeln
        db 0
        dw 0
        db 7,"WRITELN"
q30: dw q31
        db N_STD
        dw 0,h_read
        db 0
        dw 0
        db 4,"READ"
q31: dw q32
        db N_STD
        dw 0,h_readln
        db 0
        dw 0
        db 6,"READLN"
q32: dw q33
        db N_STD
        dw 0,h_ints
        db 0
        dw rt_end
        db 4,"HALT"
q33: dw q34
        db N_STD
        dw 0,h_ints
        db 0
        dw rt_cls
        db 3,"CLS"
q34: dw q35
        db N_STD
        dw 0,h_ints
        db 1
        dw rt_mode
        db 4,"MODE"
q35: dw q36
        db N_STD
        dw 0,h_ints
        db 2
        dw rt_at
        db 2,"AT"
q36: dw q37
        db N_STD
        dw 0,h_ints
        db 2
        dw rt_colour
        db 6,"COLOUR"
q37: dw q38
        db N_STD
        dw 0,h_ints
        db 1
        dw rt_ink
        db 3,"INK"
q38: dw q39
        db N_STD
        dw 0,h_ints
        db 1
        dw rt_border
        db 6,"BORDER"
q39: dw q40
        db N_STD
        dw 0,h_ints
        db 2
        dw rt_pal
        db 7,"PALETTE"
q40: dw q41
        db N_STD
        dw 0,h_ints
        db 2
        dw rt_plot
        db 4,"PLOT"
q41: dw q42
        db N_STD
        dw 0,h_ints
        db 2
        dw rt_draw
        db 4,"DRAW"
q42: dw q43
        db N_STD
        dw 0,h_ints
        db 3
        dw rt_circle
        db 6,"CIRCLE"
q43: dw q44
        db N_STD
        dw 0,h_ints
        db 4
        dw rt_sound
        db 5,"SOUND"
q44: dw q45
        db N_STD
        dw 0,h_ints
        db 1
        dw rt_pause
        db 5,"PAUSE"
q45: dw q46
        db N_STD
        dw 0,h_ints
        db 2
        dw rt_poke
        db 4,"POKE"
q46: dw 0
        db N_STD
        dw 0,h_ints
        db 2
        dw rt_outp
        db 3,"OUT"
