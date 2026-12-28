; Made by tools/formby.js. Do not edit.
t_kw:
        db 7,1
        dw s_program
        db "PROGRAM"
        db 10,1
        dw s_sub
        db "SUBROUTINE"
        db 8,1
        dw s_func
        db "FUNCTION"
        db 5,1
        dw s_block
        db "BLOCK"
        db 7,6
        dw s_integer
        db "INTEGER"
        db 4,6
        dw s_real
        db "REAL"
        db 7,6
        dw s_logical
        db "LOGICAL"
        db 9,6
        dw s_char
        db "CHARACTER"
        db 6,6
        dw s_double
        db "DOUBLE"
        db 9,2
        dw s_dim
        db "DIMENSION"
        db 9,2
        dw s_param
        db "PARAMETER"
        db 6,2
        dw s_common
        db "COMMON"
        db 8,2
        dw s_implicit
        db "IMPLICIT"
        db 8,2
        dw s_external
        db "EXTERNAL"
        db 4,2
        dw s_save
        db "SAVE"
        db 4,4
        dw s_data
        db "DATA"
        db 6,5
        dw s_format
        db "FORMAT"
        db 2,4
        dw s_if
        db "IF"
        db 4,4
        dw s_odd
        db "THEN"
        db 4,4
        dw s_else
        db "ELSE"
        db 6,4
        dw s_elseif
        db "ELSEIF"
        db 5,4
        dw s_endif
        db "ENDIF"
        db 2,4
        dw s_do
        db "DO"
        db 5,4
        dw s_odd
        db "WHILE"
        db 5,4
        dw s_enddo
        db "ENDDO"
        db 3,4
        dw s_end
        db "END"
        db 8,3
        dw s_continue
        db "CONTINUE"
        db 4,3
        dw s_goto
        db "GOTO"
        db 2,3
        dw s_go
        db "GO"
        db 4,3
        dw s_call
        db "CALL"
        db 6,3
        dw s_return
        db "RETURN"
        db 4,3
        dw s_stop
        db "STOP"
        db 5,3
        dw s_write
        db "WRITE"
        db 5,3
        dw s_print
        db "PRINT"
        db 4,3
        dw s_read
        db "READ"
        db 0
t_std: dw q1
        db N_FUN,Y_REAL,3
        dw rt_rabs
        db 0
        dw abs_hl,0
        db 3,"ABS"
q1: dw q2
        db N_FUN,Y_INT,3
        dw rt_rabs
        db 0
        dw abs_hl,0
        db 4,"IABS"
q2: dw q3
        db N_FUN,Y_REAL,1
        dw fa_sqr
        db 0
        dw 0,0
        db 4,"SQRT"
q3: dw q4
        db N_FUN,Y_REAL,1
        dw fa_sin
        db 0
        dw 0,0
        db 3,"SIN"
q4: dw q5
        db N_FUN,Y_REAL,1
        dw fa_cos
        db 0
        dw 0,0
        db 3,"COS"
q5: dw q6
        db N_FUN,Y_REAL,1
        dw fa_tan
        db 0
        dw 0,0
        db 3,"TAN"
q6: dw q7
        db N_FUN,Y_REAL,1
        dw fa_atn
        db 0
        dw 0,0
        db 4,"ATAN"
q7: dw q8
        db N_FUN,Y_REAL,8
        dw rt_atan2
        db 0
        dw 0,0
        db 5,"ATAN2"
q8: dw q9
        db N_FUN,Y_REAL,1
        dw fa_exp
        db 0
        dw 0,0
        db 3,"EXP"
q9: dw q10
        db N_FUN,Y_REAL,1
        dw fa_log
        db 0
        dw 0,0
        db 3,"LOG"
q10: dw q11
        db N_FUN,Y_REAL,1
        dw fa_log
        db 0
        dw 0,0
        db 4,"ALOG"
q11: dw q12
        db N_FUN,Y_REAL,1
        dw rt_log10
        db 0
        dw 0,0
        db 5,"LOG10"
q12: dw q13
        db N_FUN,Y_REAL,1
        dw rt_log10
        db 0
        dw 0,0
        db 6,"ALOG10"
q13: dw q14
        db N_FUN,Y_INT,2
        dw fa_to_int
        db 0
        dw 0,0
        db 3,"INT"
q14: dw q15
        db N_FUN,Y_INT,2
        dw fa_to_int
        db 0
        dw 0,0
        db 4,"IFIX"
q15: dw q16
        db N_FUN,Y_INT,2
        dw rt_round
        db 0
        dw 0,0
        db 4,"NINT"
q16: dw q17
        db N_FUN,Y_REAL,2
        dw 0
        db 0
        dw fa_from_int,0
        db 4,"REAL"
q17: dw q18
        db N_FUN,Y_REAL,2
        dw 0
        db 0
        dw fa_from_int,0
        db 5,"FLOAT"
q18: dw q19
        db N_FUN,Y_INT,4
        dw rt_rmod
        db 0
        dw rt_mod,0
        db 3,"MOD"
q19: dw q20
        db N_FUN,Y_REAL,4
        dw rt_rmod
        db 0
        dw rt_mod,0
        db 4,"AMOD"
q20: dw q21
        db N_FUN,Y_INT,5
        dw rt_rmax
        db 0
        dw rt_max,0
        db 3,"MAX"
q21: dw q22
        db N_FUN,Y_INT,5
        dw rt_rmax
        db 0
        dw rt_max,0
        db 4,"MAX0"
q22: dw q23
        db N_FUN,Y_INT,5
        dw rt_rmax
        db 0
        dw rt_max,0
        db 5,"AMAX1"
q23: dw q24
        db N_FUN,Y_INT,5
        dw rt_rmin
        db 0
        dw rt_min,0
        db 3,"MIN"
q24: dw q25
        db N_FUN,Y_INT,5
        dw rt_rmin
        db 0
        dw rt_min,0
        db 4,"MIN0"
q25: dw q26
        db N_FUN,Y_INT,5
        dw rt_rmin
        db 0
        dw rt_min,0
        db 5,"AMIN1"
q26: dw q27
        db N_FUN,Y_CHAR,9
        dw 0
        db 0
        dw 0,0
        db 4,"CHAR"
q27: dw q28
        db N_FUN,Y_INT,10
        dw 0
        db 0
        dw 0,0
        db 5,"ICHAR"
q28: dw q29
        db N_FUN,Y_INT,7
        dw rt_key
        db 0
        dw 0,0
        db 3,"KEY"
q29: dw q30
        db N_FUN,Y_INT,7
        dw rt_time
        db 0
        dw 0,0
        db 4,"TIME"
q30: dw q31
        db N_FUN,Y_REAL,7
        dw rt_ran
        db 0
        dw 0,0
        db 3,"RAN"
q31: dw q32
        db N_FUN,Y_INT,6
        dw rt_random
        db 0
        dw 0,0
        db 6,"RANDOM"
q32: dw q33
        db N_FUN,Y_INT,6
        dw rt_peek
        db 0
        dw 0,0
        db 4,"PEEK"
q33: dw q34
        db N_FUN,Y_INT,6
        dw rt_inp
        db 0
        dw 0,0
        db 3,"INP"
q34: dw q35
        db N_SUB,0,0
        dw rt_cls
        db 0
        dw 0,0
        db 3,"CLS"
q35: dw q36
        db N_SUB,0,1
        dw rt_mode
        db 0
        dw 0,0
        db 4,"MODE"
q36: dw q37
        db N_SUB,0,2
        dw rt_at
        db 0
        dw 0,0
        db 2,"AT"
q37: dw q38
        db N_SUB,0,2
        dw rt_colour
        db 0
        dw 0,0
        db 6,"COLOUR"
q38: dw q39
        db N_SUB,0,1
        dw rt_ink
        db 0
        dw 0,0
        db 3,"INK"
q39: dw q40
        db N_SUB,0,1
        dw rt_border
        db 0
        dw 0,0
        db 6,"BORDER"
q40: dw q41
        db N_SUB,0,2
        dw rt_pal
        db 0
        dw 0,0
        db 7,"PALETTE"
q41: dw q42
        db N_SUB,0,2
        dw rt_plot
        db 0
        dw 0,0
        db 4,"PLOT"
q42: dw q43
        db N_SUB,0,2
        dw rt_draw
        db 0
        dw 0,0
        db 4,"DRAW"
q43: dw q44
        db N_SUB,0,3
        dw rt_circle
        db 0
        dw 0,0
        db 6,"CIRCLE"
q44: dw q45
        db N_SUB,0,4
        dw rt_sound
        db 0
        dw 0,0
        db 5,"SOUND"
q45: dw q46
        db N_SUB,0,1
        dw rt_pause
        db 0
        dw 0,0
        db 5,"PAUSE"
q46: dw q47
        db N_SUB,0,2
        dw rt_poke
        db 0
        dw 0,0
        db 4,"POKE"
q47: dw 0
        db N_SUB,0,2
        dw rt_outp
        db 0
        dw 0,0
        db 3,"OUT"
