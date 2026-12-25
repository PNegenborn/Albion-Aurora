; Made by tools/penny.js from studio.pen. Do not edit.
v_down_row equ 61696
v_pen_n equ 61698
v_rnd_n equ 61700
v_click_n equ 61702
v_pix_x equ 61704
v_pix_y equ 61706
v_dot_x equ 61708
v_dot_y equ 61710
v_dot_c equ 61712
v_ghost_x equ 61714
v_ghost_y equ 61716
v_ghost_on equ 61718
v_span_x0 equ 61720
v_span_x1 equ 61722
v_span_y equ 61724
v_flood_x equ 61726
v_flood_y equ 61728
v_fresh_y0 equ 61730
v_fresh_y1 equ 61732
v_wipe_c equ 61734
v_tiny_col equ 61736
v_tiny_y equ 61738
v_tiny_text equ 61740
v_bar_col equ 61742
v_bar_y equ 61744
v_bar_w equ 61746
v_bar_h equ 61748
v_bar_c equ 61750
v_icon_col equ 61752
v_icon_y equ 61754
v_icon_n equ 61756
v_at_x equ 61758
v_at_y equ 61760
v_abs_n equ 61762
v_within_n equ 61764
v_within_top equ 61766
v_shift_dx equ 61768
v_shift_dy equ 61770
v_brush_x equ 61772
v_brush_y equ 61774
v_point_x equ 61776
v_point_y equ 61778
v_line_x0 equ 61780
v_line_y0 equ 61782
v_line_x1 equ 61784
v_line_y1 equ 61786
v_box_x0 equ 61788
v_box_y0 equ 61790
v_box_x1 equ 61792
v_box_y1 equ 61794
v_part_r equ 61796
v_part_s equ 61798
v_oval_x0 equ 61800
v_oval_y0 equ 61802
v_oval_x1 equ 61804
v_oval_y1 equ 61806
v_plane_x0 equ 61808
v_plane_y0 equ 61810
v_plane_x1 equ 61812
v_plane_y1 equ 61814
v_plane_curved equ 61816
v_shape_x0 equ 61818
v_shape_y0 equ 61820
v_shape_x1 equ 61822
v_shape_y1 equ 61824
v_letter_x equ 61826
v_letter_y equ 61828
v_letter_c equ 61830
v_inverse_on equ 61832
v_number_col equ 61834
v_number_y equ 61836
v_number_n equ 61838
v_swatches_y equ 61840
v_ask_text equ 61842
v_sure_text equ 61844
v_level_n equ 61846
v_set_n equ 61848
v_set_v equ 61850
v_command_c equ 61852
v_button_c equ 61854
v_button_low equ 61856
v_ink equ 61858
v_paper equ 61860
v_mix equ 61862
v_mirror equ 61864
v_glow equ 61866
v_zoom equ 61868
v_zx equ 61870
v_zy equ 61872
v_bow equ 61874
v_lite equ 61876
v_dark equ 61878
v_dark2 equ 61880
v_fg equ 61882
v_bg equ 61884
v_first equ 61886
v_tool equ 61888
v_size equ 61890
v_cx equ 61892
v_cy equ 61894
v_ux equ 61896
v_uy equ 61898
v_panel equ 61900
v_tip equ 61902
v_was equ 61904
v_side equ 61906
v_sideup equ 61908
v_k equ 61910
v_penx equ 61912
v_peny equ 61914
v_going equ 61916
v_how equ 61918
v_trail equ 61920
v_have equ 61922
v_sw equ 61924
v_sh equ 61926
v_leave equ 61928
v_pick equ 61930
v_n_ equ 61932
v_one equ 61934
v_shades_i equ 61936
v_shades_v equ 61938
v_shades_s equ 61940
v_shades_most equ 61942
v_shades_least equ 61944
v_shades_least2 equ 61946
v_look_a equ 61948
v_look_b equ 61950
v_sense_a equ 61952
v_sense_s equ 61954
v_sense_x equ 61956
v_sense_y equ 61958
v_brush_i equ 61960
v_brush_r equ 61962
v_brush_t equ 61964
v_brush_w equ 61966
v_line_dx equ 61968
v_line_dy equ 61970
v_line_sx equ 61972
v_line_sy equ 61974
v_line_e equ 61976
v_line_f equ 61978
v_line_gap equ 61980
v_line_n equ 61982
v_oval_i equ 61984
v_oval_ox equ 61986
v_oval_oy equ 61988
v_oval_rx equ 61990
v_oval_ry equ 61992
v_oval_px equ 61994
v_oval_py equ 61996
v_oval_x equ 61998
v_oval_y equ 62000
v_plane_y equ 62002
v_plane_w equ 62004
v_plane_ox equ 62006
v_plane_r equ 62008
v_plane_d equ 62010
v_plane_t equ 62012
v_stroke_x equ 62014
v_stroke_y equ 62016
v_spray_i equ 62018
v_spray_r equ 62020
v_spray_a equ 62022
v_spray_b equ 62024
v_spray_x equ 62026
v_spray_y equ 62028
v_ax equ 62030
v_ay equ 62032
v_ex equ 62034
v_ey equ 62036
v_drag_on equ 62038
v_drag_held equ 62040
v_letter_i equ 62042
v_letter_j equ 62044
v_letter_v equ 62046
v_letter_a equ 62048
v_letter_h equ 62050
v_letter_t equ 62052
v_letter_rows equ 62054
v_letter_cols equ 62056
v_words_x equ 62058
v_words_y equ 62060
v_words_left equ 62062
v_words_on equ 62064
v_cut_i equ 62066
v_cut_j equ 62068
v_cut_a equ 62070
v_cut_t equ 62072
v_cut_c equ 62074
v_swatches_i equ 62076
v_draw_i equ 62078
v_ask_n equ 62080
v_ask_x equ 62082
v_pots__i equ 62084
v_pots__j equ 62086
v_colours_on equ 62088
v_colours_i equ 62090
v_colours_j equ 62092
v_help_i equ 62094
v_help_z equ 62096
v_open_c equ 62098
v_open_z equ 62100
v_main_i equ 62102
f_abs:
        ld hl,(v_abs_n)
        ld de,0
        call r_less
        jp nc,L1
        ld hl,0
        ld de,(v_abs_n)
        or a
        sbc hl,de
        ret
L1:
        ld hl,(v_abs_n)
        ret
f_within:
        ld hl,(v_within_n)
        ld de,0
        call r_less
        jp nc,L2
        ld hl,0
        ret
L2:
        ld hl,(v_within_n)
        ld de,(v_within_top)
        ex de,hl
        call r_less
        jp nc,L3
        ld hl,(v_within_top)
        ret
L3:
        ld hl,(v_within_n)
        ret
f_shades:
        ld hl,0
        ld (v_shades_most),hl
        ld hl,99
        ld (v_shades_least),hl
        ld hl,99
        ld (v_shades_least2),hl
        ld hl,0
        ld (v_shades_i),hl
L4:
        ld hl,(v_shades_i)
        ld de,16
        call r_less
        jp nc,L5
        ld hl,36832
        ld de,(v_shades_i)
        add hl,de
        ld l,(hl)
        ld h,0
        ld (v_shades_v),hl
        ld de,16
        call r_div
        ld de,3
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld de,3
        call r_mul
        push hl
        ld hl,(v_shades_v)
        ld de,4
        call r_div
        ld de,3
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld de,5
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        push hl
        ld hl,(v_shades_v)
        ld de,3
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ex de,hl
        pop hl
        add hl,de
        inc hl
        ld (v_shades_s),hl
        ld de,(v_shades_most)
        ex de,hl
        call r_less
        jp nc,L6
        ld hl,(v_shades_s)
        ld (v_shades_most),hl
        ld hl,(v_shades_i)
        ld (v_lite),hl
L6:
        ld hl,(v_shades_s)
        ld de,(v_shades_least)
        call r_less
        jp nc,L7
        ld hl,(v_shades_s)
        ld (v_shades_least),hl
        ld hl,(v_shades_i)
        ld (v_dark),hl
L7:
        ld hl,(v_shades_i)
        ld a,h
        or l
        jp z,L8
        ld hl,(v_shades_s)
        ld de,(v_shades_least2)
        call r_less
        jp nc,L8
        ld hl,(v_shades_s)
        ld (v_shades_least2),hl
        ld hl,(v_shades_i)
        ld (v_dark2),hl
L8:
        ld hl,(v_shades_i)
        inc hl
        ld (v_shades_i),hl
        jp L4
L5:
        ld hl,(v_lite)
        ld (v_fg),hl
        ld hl,(v_dark)
        ld (v_bg),hl
        call f_cross
        ret
f_pointer:
        ld hl,(v_panel)
        ld a,h
        or l
        jp z,L9
        ld hl,(v_ux)
        add hl,hl
        inc hl
        ld (v_at_x),hl
        ld hl,(v_uy)
        ld (v_at_y),hl
        call f_at
        jp L10
L9:
        ld hl,(v_zoom)
        ld a,h
        or l
        jp z,L11
        ld hl,(v_cx)
        ld de,(v_zx)
        or a
        sbc hl,de
        add hl,hl
        add hl,hl
        add hl,hl
        ld de,4
        add hl,de
        ld (v_at_x),hl
        ld hl,(v_cy)
        ld de,(v_zy)
        or a
        sbc hl,de
        add hl,hl
        add hl,hl
        inc hl
        inc hl
        ld (v_at_y),hl
        call f_at
        jp L12
L11:
        ld hl,(v_cx)
        add hl,hl
        inc hl
        ld (v_at_x),hl
        ld hl,(v_cy)
        ld (v_at_y),hl
        call f_at
L12:
L10:
        ret
f_look:
        ld hl,(v_zx)
        ld (v_look_a),hl
        ld hl,(v_zy)
        ld (v_look_b),hl
        ld hl,(v_cx)
        ld de,(v_zx)
        call r_less
        jp nc,L13
        ld hl,(v_cx)
        ld de,8
        or a
        sbc hl,de
        ld (v_within_n),hl
        ld hl,96
        ld (v_within_top),hl
        call f_within
        ld (v_zx),hl
L13:
        ld hl,(v_cx)
        push hl
        ld hl,(v_zx)
        ld de,31
        add hl,de
        ex de,hl
        pop hl
        ex de,hl
        call r_less
        jp nc,L14
        ld hl,(v_cx)
        ld de,23
        or a
        sbc hl,de
        ld (v_within_n),hl
        ld hl,96
        ld (v_within_top),hl
        call f_within
        ld (v_zx),hl
L14:
        ld hl,(v_cy)
        ld de,(v_zy)
        call r_less
        jp nc,L15
        ld hl,(v_cy)
        ld de,12
        or a
        sbc hl,de
        ld (v_within_n),hl
        ld hl,144
        ld (v_within_top),hl
        call f_within
        ld (v_zy),hl
L15:
        ld hl,(v_cy)
        push hl
        ld hl,(v_zy)
        ld de,47
        add hl,de
        ex de,hl
        pop hl
        ex de,hl
        call r_less
        jp nc,L16
        ld hl,(v_cy)
        ld de,35
        or a
        sbc hl,de
        ld (v_within_n),hl
        ld hl,144
        ld (v_within_top),hl
        call f_within
        ld (v_zy),hl
L16:
        ld hl,(v_look_a)
        ld de,(v_zx)
        or a
        sbc hl,de
        jp z,L18
        jp L19
L18:
        ld hl,(v_look_b)
        ld de,(v_zy)
        or a
        sbc hl,de
        jp z,L17
L19:
        call c_fresh
        dw 0,191
L17:
        ret
f_shift:
        ld hl,(v_panel)
        ld a,h
        or l
        jp z,L20
        ld hl,(v_ux)
        ld de,(v_shift_dx)
        add hl,de
        ld (v_within_n),hl
        ld hl,127
        ld (v_within_top),hl
        call f_within
        ld (v_ux),hl
        ld hl,(v_uy)
        ld de,(v_shift_dy)
        add hl,de
        ld (v_within_n),hl
        ld hl,191
        ld (v_within_top),hl
        call f_within
        ld (v_uy),hl
        jp L21
L20:
        ld hl,(v_cx)
        ld de,(v_shift_dx)
        add hl,de
        ld (v_within_n),hl
        ld hl,127
        ld (v_within_top),hl
        call f_within
        ld (v_cx),hl
        ld hl,(v_cy)
        ld de,(v_shift_dy)
        add hl,de
        ld (v_within_n),hl
        ld hl,191
        ld (v_within_top),hl
        call f_within
        ld (v_cy),hl
        ld hl,(v_zoom)
        ld a,h
        or l
        jp z,L22
        call f_look
L22:
L21:
        ret
f_sense:
        call f_frame
        ld hl,(v_tip)
        ld (v_was),hl
        ld hl,0
        ld (v_tip),hl
        ld hl,(v_side)
        ld (v_sense_a),hl
        ld hl,0
        ld (v_side),hl
        call f_key
        ld (v_k),hl
        call c_down
        dw 9
        ld (v_sense_s),hl
        ld de,1
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld a,h
        or l
        jp z,L23
        ld hl,1
        ld (v_tip),hl
L23:
        ld hl,(v_sense_s)
        ld de,30
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld (v_sense_s),hl
        ld a,h
        or l
        jp z,L24
        ld hl,(v_going)
        inc hl
        ld (v_going),hl
        ld de,1
        or a
        sbc hl,de
        jp nz,L26
        jp L27
L26:
        ld hl,(v_going)
        ld de,8
        ex de,hl
        call r_less
        jp nc,L25
L27:
        ld hl,1
        ld (v_sense_x),hl
        ld hl,(v_going)
        ld de,30
        ex de,hl
        call r_less
        jp nc,L28
        ld hl,2
        ld (v_sense_x),hl
L28:
        ld hl,(v_going)
        ld de,55
        ex de,hl
        call r_less
        jp nc,L29
        ld hl,3
        ld (v_sense_x),hl
L29:
        ld hl,(v_sense_x)
        ld (v_sense_y),hl
        ld hl,(v_zoom)
        ld a,h
        or l
        jp z,L31
        jp L30
L31:
        ld hl,(v_going)
        ld de,8
        ex de,hl
        call r_less
        jp nc,L30
        ld hl,(v_sense_x)
        add hl,hl
        ld (v_sense_y),hl
L30:
        ld hl,(v_sense_s)
        ld de,8
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld a,h
        or l
        jp z,L32
        ld hl,0
        ld de,(v_sense_x)
        or a
        sbc hl,de
        ld (v_shift_dx),hl
        ld hl,0
        ld (v_shift_dy),hl
        call f_shift
L32:
        ld hl,(v_sense_s)
        ld de,16
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld a,h
        or l
        jp z,L33
        ld hl,(v_sense_x)
        ld (v_shift_dx),hl
        ld hl,0
        ld (v_shift_dy),hl
        call f_shift
L33:
        ld hl,(v_sense_s)
        ld de,2
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld a,h
        or l
        jp z,L34
        ld hl,0
        ld (v_shift_dx),hl
        ld hl,0
        ld de,(v_sense_y)
        or a
        sbc hl,de
        ld (v_shift_dy),hl
        call f_shift
L34:
        ld hl,(v_sense_s)
        ld de,4
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld a,h
        or l
        jp z,L35
        ld hl,0
        ld (v_shift_dx),hl
        ld hl,(v_sense_y)
        ld (v_shift_dy),hl
        call f_shift
L35:
L25:
        jp L36
L24:
        ld hl,0
        ld (v_going),hl
L36:
        call c_pen
        dw 3
        ld de,76
        or a
        sbc hl,de
        jp nz,L37
        call c_pen
        dw 2
        ld (v_sense_s),hl
        ld de,1
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld a,h
        or l
        jp z,L38
        ld hl,1
        ld (v_tip),hl
L38:
        ld hl,(v_sense_s)
        ld de,2
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld a,h
        or l
        jp z,L39
        ld hl,1
        ld (v_side),hl
L39:
        ld hl,(v_sense_s)
        ld de,128
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld a,h
        or l
        jp z,L40
        call c_pen
        dw 0
        ld (v_sense_x),hl
        call c_pen
        dw 1
        ld (v_sense_y),hl
        ld hl,(v_sense_x)
        ld de,(v_penx)
        or a
        sbc hl,de
        jp z,L44
        jp L45
L44:
        ld hl,(v_sense_y)
        ld de,(v_peny)
        or a
        sbc hl,de
        jp z,L42
L45:
        jp L43
L42:
        ld hl,(v_sense_s)
        ld de,3
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld a,h
        or l
        jp z,L41
        ld hl,(v_was)
        ld a,h
        or l
        jp z,L46
        jp L41
L46:
L43:
        ld hl,(v_sense_x)
        ld (v_penx),hl
        ld hl,(v_sense_y)
        ld (v_peny),hl
        ld hl,(v_panel)
        ld a,h
        or l
        jp z,L47
        ld hl,(v_sense_x)
        ld de,2
        call r_div
        ld (v_ux),hl
        ld hl,(v_sense_y)
        ld (v_uy),hl
        jp L48
L47:
        ld hl,(v_zoom)
        ld a,h
        or l
        jp z,L49
        ld hl,(v_zx)
        push hl
        ld hl,(v_sense_x)
        ld de,8
        call r_div
        ex de,hl
        pop hl
        add hl,de
        ld (v_cx),hl
        ld hl,(v_zy)
        push hl
        ld hl,(v_sense_y)
        ld de,4
        call r_div
        ex de,hl
        pop hl
        add hl,de
        ld (v_cy),hl
        jp L50
L49:
        ld hl,(v_sense_x)
        ld de,2
        call r_div
        ld (v_cx),hl
        ld hl,(v_sense_y)
        ld (v_cy),hl
L50:
L48:
L41:
L40:
L37:
        ld hl,(v_side)
        ld a,h
        or l
        jp z,L51
        ld hl,(v_sense_a)
        ld a,h
        or l
        jp z,L53
        jp L51
L53:
        ld hl,1
        jr L52
L51:
        ld hl,0
L52:
        ld (v_sideup),hl
        call f_pointer
        ret
f_brush:
        ld hl,(v_size)
        ld de,2
        call r_less
        jp nc,L54
        ld hl,(v_brush_x)
        ld (v_span_x0),hl
        ld hl,(v_brush_x)
        ld (v_span_x1),hl
        ld hl,(v_brush_y)
        ld (v_span_y),hl
        call f_span
        ld hl,(v_size)
        ld a,h
        or l
        jp z,L55
        ld hl,(v_brush_x)
        ld (v_span_x0),hl
        ld hl,(v_brush_x)
        ld (v_span_x1),hl
        ld hl,(v_brush_y)
        inc hl
        ld (v_span_y),hl
        call f_span
L55:
        ret
L54:
        ld hl,(v_size)
        ld de,2
        or a
        sbc hl,de
        jp nz,L56
        ld hl,2
        ld (v_brush_r),hl
        ld hl,0
        ld (v_brush_t),hl
L56:
        ld hl,(v_size)
        ld de,3
        or a
        sbc hl,de
        jp nz,L57
        ld hl,4
        ld (v_brush_r),hl
        ld hl,5
        ld (v_brush_t),hl
L57:
        ld hl,(v_size)
        ld de,4
        or a
        sbc hl,de
        jp nz,L58
        ld hl,7
        ld (v_brush_r),hl
        ld hl,14
        ld (v_brush_t),hl
L58:
        ld hl,0
        ld (v_brush_i),hl
L59:
        ld hl,(v_brush_i)
        push hl
        ld hl,(v_brush_r)
        add hl,hl
        ex de,hl
        pop hl
        ex de,hl
        call r_less
        jp c,L60
        ld hl,(v_brush_t)
        ld de,(v_brush_i)
        add hl,de
        ld de,v_round
        add hl,de
        ld l,(hl)
        ld h,0
        ld (v_brush_w),hl
        ld hl,(v_brush_x)
        ld de,(v_brush_w)
        or a
        sbc hl,de
        ld (v_span_x0),hl
        ld hl,(v_brush_x)
        ld de,(v_brush_w)
        add hl,de
        ld (v_span_x1),hl
        ld hl,(v_brush_y)
        ld de,(v_brush_i)
        add hl,de
        ld de,(v_brush_r)
        or a
        sbc hl,de
        ld (v_span_y),hl
        call f_span
        ld hl,(v_brush_i)
        inc hl
        ld (v_brush_i),hl
        jp L59
L60:
        ret
f_point:
        ld hl,(v_how)
        ld a,h
        or l
        jp z,L61
        ld hl,(v_point_x)
        ld (v_ghost_x),hl
        ld hl,(v_point_y)
        ld (v_ghost_y),hl
        ld hl,(v_how)
        ld de,1
        or a
        sbc hl,de
        jp nz,L62
        ld hl,1
        jr L63
L62:
        ld hl,0
L63:
        ld (v_ghost_on),hl
        call f_ghost
        jp L64
L61:
        ld hl,(v_point_x)
        ld (v_brush_x),hl
        ld hl,(v_point_y)
        ld (v_brush_y),hl
        call f_brush
L64:
        ret
f_line:
        ld hl,1
        ld (v_line_sx),hl
        ld hl,1
        ld (v_line_sy),hl
        ld hl,1
        ld (v_line_gap),hl
        ld hl,0
        ld (v_line_n),hl
        ld hl,(v_line_x1)
        ld de,(v_line_x0)
        or a
        sbc hl,de
        ld (v_abs_n),hl
        call f_abs
        ld (v_line_dx),hl
        ld hl,0
        push hl
        ld hl,(v_line_y1)
        ld de,(v_line_y0)
        or a
        sbc hl,de
        ld (v_abs_n),hl
        call f_abs
        ex de,hl
        pop hl
        or a
        sbc hl,de
        ld (v_line_dy),hl
        ld hl,(v_line_x0)
        ld de,(v_line_x1)
        ex de,hl
        call r_less
        jp nc,L65
        ld hl,65535
        ld (v_line_sx),hl
L65:
        ld hl,(v_line_y0)
        ld de,(v_line_y1)
        ex de,hl
        call r_less
        jp nc,L66
        ld hl,65535
        ld (v_line_sy),hl
L66:
        ld hl,(v_how)
        ld a,h
        or l
        jp z,L68
        jp L67
L68:
        ld hl,(v_size)
        ld de,2
        ex de,hl
        call r_less
        jp nc,L67
        ld hl,(v_size)
        dec hl
        ld (v_line_gap),hl
L67:
        ld hl,(v_line_dx)
        ld de,(v_line_dy)
        add hl,de
        ld (v_line_e),hl
L69:
        ld hl,(v_how)
        ld a,h
        or l
        jp z,L72
        jp L71
L72:
        ld hl,(v_trail)
        inc hl
        ld (v_trail),hl
        ld de,47
        ex de,hl
        call r_less
        jp nc,L73
        ld hl,0
        ld (v_trail),hl
L73:
        ld hl,(v_trail)
        ld de,8
        call r_div
        ld (v_bow),hl
L71:
        ld hl,(v_line_n)
        ld de,(v_line_gap)
        call r_mod
        ld a,h
        or l
        jp nz,L75
        jp L76
L75:
        ld hl,(v_line_x0)
        ld de,(v_line_x1)
        or a
        sbc hl,de
        jp nz,L74
        ld hl,(v_line_y0)
        ld de,(v_line_y1)
        or a
        sbc hl,de
        jp nz,L74
L76:
        ld hl,(v_line_x0)
        ld (v_point_x),hl
        ld hl,(v_line_y0)
        ld (v_point_y),hl
        call f_point
L74:
        ld hl,(v_line_n)
        inc hl
        ld (v_line_n),hl
        ld hl,(v_line_x0)
        ld de,(v_line_x1)
        or a
        sbc hl,de
        jp nz,L77
        ld hl,(v_line_y0)
        ld de,(v_line_y1)
        or a
        sbc hl,de
        jp nz,L77
        ret
L77:
        ld hl,(v_line_e)
        ld de,(v_line_e)
        add hl,de
        ld (v_line_f),hl
        ld de,(v_line_dy)
        call r_less
        jp c,L78
        ld hl,(v_line_e)
        ld de,(v_line_dy)
        add hl,de
        ld (v_line_e),hl
        ld hl,(v_line_x0)
        ld de,(v_line_sx)
        add hl,de
        ld (v_line_x0),hl
L78:
        ld hl,(v_line_f)
        ld de,(v_line_dx)
        ex de,hl
        call r_less
        jp c,L79
        ld hl,(v_line_e)
        ld de,(v_line_dx)
        add hl,de
        ld (v_line_e),hl
        ld hl,(v_line_y0)
        ld de,(v_line_sy)
        add hl,de
        ld (v_line_y0),hl
L79:
        jp L69
L70:
        ret
f_box:
        ld hl,(v_box_x0)
        ld (v_line_x0),hl
        ld hl,(v_box_y0)
        ld (v_line_y0),hl
        ld hl,(v_box_x1)
        ld (v_line_x1),hl
        ld hl,(v_box_y0)
        ld (v_line_y1),hl
        call f_line
        ld hl,(v_box_x1)
        ld (v_line_x0),hl
        ld hl,(v_box_y0)
        ld (v_line_y0),hl
        ld hl,(v_box_x1)
        ld (v_line_x1),hl
        ld hl,(v_box_y1)
        ld (v_line_y1),hl
        call f_line
        ld hl,(v_box_x1)
        ld (v_line_x0),hl
        ld hl,(v_box_y1)
        ld (v_line_y0),hl
        ld hl,(v_box_x0)
        ld (v_line_x1),hl
        ld hl,(v_box_y1)
        ld (v_line_y1),hl
        call f_line
        ld hl,(v_box_x0)
        ld (v_line_x0),hl
        ld hl,(v_box_y1)
        ld (v_line_y0),hl
        ld hl,(v_box_x0)
        ld (v_line_x1),hl
        ld hl,(v_box_y0)
        ld (v_line_y1),hl
        call f_line
        ret
f_part:
        ld hl,(v_part_s)
        ld de,0
        call r_less
        jp nc,L80
        ld hl,0
        push hl
        ld hl,(v_part_r)
        push hl
        ld hl,0
        ld de,(v_part_s)
        or a
        sbc hl,de
        ex de,hl
        pop hl
        call r_mul
        ld de,64
        add hl,de
        ld de,128
        call r_div
        ex de,hl
        pop hl
        or a
        sbc hl,de
        ret
L80:
        ld hl,(v_part_r)
        ld de,(v_part_s)
        call r_mul
        ld de,64
        add hl,de
        ld de,128
        call r_div
        ret
f_oval:
        ld hl,(v_oval_x0)
        ld de,(v_oval_x1)
        add hl,de
        ld de,2
        call r_div
        ld (v_oval_ox),hl
        ld hl,(v_oval_y0)
        ld de,(v_oval_y1)
        add hl,de
        ld de,2
        call r_div
        ld (v_oval_oy),hl
        ld hl,(v_oval_x1)
        ld de,(v_oval_x0)
        or a
        sbc hl,de
        ld (v_abs_n),hl
        call f_abs
        inc hl
        ld (v_oval_rx),hl
        ld hl,(v_oval_y1)
        ld de,(v_oval_y0)
        or a
        sbc hl,de
        ld (v_abs_n),hl
        call f_abs
        inc hl
        ld (v_oval_ry),hl
        ld hl,(v_oval_ox)
        push hl
        ld hl,(v_oval_rx)
        ld (v_part_r),hl
        ld hl,8
        add hl,hl
        ld de,v_sines
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld (v_part_s),hl
        call f_part
        ex de,hl
        pop hl
        add hl,de
        ld (v_oval_px),hl
        ld hl,(v_oval_oy)
        ld (v_oval_py),hl
        ld hl,1
        ld (v_oval_i),hl
L81:
        ld hl,(v_oval_i)
        ld de,32
        ex de,hl
        call r_less
        jp c,L82
        ld hl,(v_oval_ox)
        push hl
        ld hl,(v_oval_rx)
        ld (v_part_r),hl
        ld hl,(v_oval_i)
        ld de,8
        add hl,de
        ld de,31
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        add hl,hl
        ld de,v_sines
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld (v_part_s),hl
        call f_part
        ex de,hl
        pop hl
        add hl,de
        ld (v_oval_x),hl
        ld hl,(v_oval_oy)
        push hl
        ld hl,(v_oval_ry)
        ld (v_part_r),hl
        ld hl,(v_oval_i)
        ld de,31
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        add hl,hl
        ld de,v_sines
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld (v_part_s),hl
        call f_part
        ex de,hl
        pop hl
        add hl,de
        ld (v_oval_y),hl
        ld hl,(v_oval_px)
        ld (v_line_x0),hl
        ld hl,(v_oval_py)
        ld (v_line_y0),hl
        ld hl,(v_oval_x)
        ld (v_line_x1),hl
        ld hl,(v_oval_y)
        ld (v_line_y1),hl
        call f_line
        ld hl,(v_oval_x)
        ld (v_oval_px),hl
        ld hl,(v_oval_y)
        ld (v_oval_py),hl
        ld hl,(v_oval_i)
        inc hl
        ld (v_oval_i),hl
        jp L81
L82:
        ret
f_plane:
        ld hl,255
        ld (v_bow),hl
        ld hl,(v_plane_x0)
        ld de,(v_plane_x1)
        ex de,hl
        call r_less
        jp nc,L83
        ld hl,(v_plane_x0)
        ld (v_plane_t),hl
        ld hl,(v_plane_x1)
        ld (v_plane_x0),hl
        ld hl,(v_plane_t)
        ld (v_plane_x1),hl
L83:
        ld hl,(v_plane_y0)
        ld de,(v_plane_y1)
        ex de,hl
        call r_less
        jp nc,L84
        ld hl,(v_plane_y0)
        ld (v_plane_t),hl
        ld hl,(v_plane_y1)
        ld (v_plane_y0),hl
        ld hl,(v_plane_t)
        ld (v_plane_y1),hl
L84:
        ld hl,(v_plane_x0)
        ld de,(v_plane_x1)
        add hl,de
        ld (v_plane_ox),hl
        ld hl,(v_plane_y1)
        ld de,(v_plane_y0)
        or a
        sbc hl,de
        inc hl
        ld (v_plane_r),hl
        ld hl,(v_plane_y0)
        ld (v_plane_y),hl
L85:
        ld hl,(v_plane_y)
        ld de,(v_plane_y1)
        ex de,hl
        call r_less
        jp c,L86
        ld hl,(v_plane_curved)
        ld a,h
        or l
        jp z,L87
        ld hl,(v_plane_y)
        ld de,(v_plane_y)
        add hl,de
        ld de,(v_plane_y0)
        or a
        sbc hl,de
        ld de,(v_plane_y1)
        or a
        sbc hl,de
        ld (v_abs_n),hl
        call f_abs
        ld de,64
        call r_mul
        ld de,(v_plane_r)
        call r_div
        ld (v_plane_d),hl
        ld hl,(v_plane_x1)
        ld de,(v_plane_x0)
        or a
        sbc hl,de
        inc hl
        push hl
        ld hl,(v_plane_d)
        ld de,v_roots
        add hl,de
        ld l,(hl)
        ld h,0
        ex de,hl
        pop hl
        call r_mul
        ld de,32
        add hl,de
        ld de,64
        call r_div
        ld (v_plane_w),hl
        ld hl,(v_plane_ox)
        ld de,(v_plane_w)
        or a
        sbc hl,de
        inc hl
        inc hl
        ld de,2
        call r_div
        ld (v_span_x0),hl
        ld hl,(v_plane_ox)
        ld de,(v_plane_w)
        add hl,de
        ld de,2
        call r_div
        ld (v_span_x1),hl
        ld hl,(v_plane_y)
        ld (v_span_y),hl
        call f_span
        jp L88
L87:
        ld hl,(v_plane_x0)
        ld (v_span_x0),hl
        ld hl,(v_plane_x1)
        ld (v_span_x1),hl
        ld hl,(v_plane_y)
        ld (v_span_y),hl
        call f_span
L88:
        ld hl,(v_plane_y)
        inc hl
        ld (v_plane_y),hl
        jp L85
L86:
        ret
f_shape:
        ld hl,(v_how)
        ld a,h
        or l
        jp z,L90
        jp L89
L90:
        ld hl,(v_tool)
        ld de,4
        or a
        sbc hl,de
        jp nz,L89
        ld hl,(v_shape_x0)
        ld (v_plane_x0),hl
        ld hl,(v_shape_y0)
        ld (v_plane_y0),hl
        ld hl,(v_shape_x1)
        ld (v_plane_x1),hl
        ld hl,(v_shape_y1)
        ld (v_plane_y1),hl
        ld hl,0
        ld (v_plane_curved),hl
        call f_plane
        jp L91
L89:
        ld hl,(v_how)
        ld a,h
        or l
        jp z,L93
        jp L92
L93:
        ld hl,(v_tool)
        ld de,6
        or a
        sbc hl,de
        jp nz,L92
        ld hl,(v_shape_x0)
        ld (v_plane_x0),hl
        ld hl,(v_shape_y0)
        ld (v_plane_y0),hl
        ld hl,(v_shape_x1)
        ld (v_plane_x1),hl
        ld hl,(v_shape_y1)
        ld (v_plane_y1),hl
        ld hl,1
        ld (v_plane_curved),hl
        call f_plane
        jp L94
L92:
        ld hl,(v_tool)
        ld de,2
        or a
        sbc hl,de
        jp nz,L95
        ld hl,(v_shape_x0)
        ld (v_line_x0),hl
        ld hl,(v_shape_y0)
        ld (v_line_y0),hl
        ld hl,(v_shape_x1)
        ld (v_line_x1),hl
        ld hl,(v_shape_y1)
        ld (v_line_y1),hl
        call f_line
        jp L96
L95:
        ld hl,(v_tool)
        ld de,5
        or a
        sbc hl,de
        jp nz,L98
        jp L99
L98:
        ld hl,(v_tool)
        ld de,6
        or a
        sbc hl,de
        jp nz,L97
L99:
        ld hl,(v_shape_x0)
        ld (v_oval_x0),hl
        ld hl,(v_shape_y0)
        ld (v_oval_y0),hl
        ld hl,(v_shape_x1)
        ld (v_oval_x1),hl
        ld hl,(v_shape_y1)
        ld (v_oval_y1),hl
        call f_oval
        jp L100
L97:
        ld hl,(v_shape_x0)
        ld (v_box_x0),hl
        ld hl,(v_shape_y0)
        ld (v_box_y0),hl
        ld hl,(v_shape_x1)
        ld (v_box_x1),hl
        ld hl,(v_shape_y1)
        ld (v_box_y1),hl
        call f_box
L100:
L96:
L94:
L91:
        ret
f_stroke:
        call f_keep
        ld hl,0
        ld (v_how),hl
        ld hl,(v_cx)
        ld (v_stroke_x),hl
        ld hl,(v_cy)
        ld (v_stroke_y),hl
L101:
        ld hl,(v_tip)
        ld a,h
        or l
        jp z,L102
        ld hl,(v_stroke_x)
        ld (v_line_x0),hl
        ld hl,(v_stroke_y)
        ld (v_line_y0),hl
        ld hl,(v_cx)
        ld (v_line_x1),hl
        ld hl,(v_cy)
        ld (v_line_y1),hl
        call f_line
        ld hl,(v_cx)
        ld (v_stroke_x),hl
        ld hl,(v_cy)
        ld (v_stroke_y),hl
        call f_sense
        jp L101
L102:
        ld hl,(v_stroke_x)
        ld de,(v_cx)
        or a
        sbc hl,de
        jp z,L104
        jp L105
L104:
        ld hl,(v_stroke_y)
        ld de,(v_cy)
        or a
        sbc hl,de
        jp z,L103
L105:
        ld hl,(v_stroke_x)
        ld (v_line_x0),hl
        ld hl,(v_stroke_y)
        ld (v_line_y0),hl
        ld hl,(v_cx)
        ld (v_line_x1),hl
        ld hl,(v_cy)
        ld (v_line_y1),hl
        call f_line
L103:
        ret
f_spray:
        call f_keep
        ld hl,4
        push hl
        ld hl,(v_size)
        add hl,hl
        add hl,hl
        ex de,hl
        pop hl
        add hl,de
        ld (v_spray_r),hl
L106:
        ld hl,(v_tip)
        ld a,h
        or l
        jp z,L107
        ld hl,0
        ld (v_spray_i),hl
L108:
        ld hl,(v_spray_i)
        push hl
        ld hl,4
        push hl
        ld hl,(v_size)
        add hl,hl
        add hl,hl
        ex de,hl
        pop hl
        add hl,de
        ex de,hl
        pop hl
        call r_less
        jp nc,L109
        ld hl,(v_spray_r)
        inc hl
        ld (v_rnd_n),hl
        call f_rnd
        ld (v_spray_a),hl
        ld hl,(v_spray_r)
        add hl,hl
        inc hl
        ld (v_rnd_n),hl
        call f_rnd
        ld (v_spray_b),hl
        ld hl,(v_spray_a)
        add hl,hl
        ld de,(v_spray_r)
        or a
        sbc hl,de
        ld (v_spray_x),hl
        ld hl,(v_spray_b)
        ld de,(v_spray_r)
        or a
        sbc hl,de
        ld (v_spray_y),hl
        call c_rnd
        dw 6
        ld (v_bow),hl
        ld hl,(v_spray_x)
        ld de,(v_spray_x)
        call r_mul
        push hl
        ld hl,(v_spray_y)
        ld de,(v_spray_y)
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        push hl
        ld hl,(v_spray_r)
        ld de,(v_spray_r)
        call r_mul
        ex de,hl
        pop hl
        ex de,hl
        call r_less
        jp c,L110
        ld hl,(v_cx)
        ld de,(v_spray_a)
        add hl,de
        push hl
        ld hl,(v_spray_r)
        ld de,2
        call r_div
        ex de,hl
        pop hl
        or a
        sbc hl,de
        ld (v_span_x0),hl
        ld hl,(v_cx)
        ld de,(v_spray_a)
        add hl,de
        push hl
        ld hl,(v_spray_r)
        ld de,2
        call r_div
        ex de,hl
        pop hl
        or a
        sbc hl,de
        ld (v_span_x1),hl
        ld hl,(v_cy)
        ld de,(v_spray_y)
        add hl,de
        ld (v_span_y),hl
        call f_span
L110:
        ld hl,(v_spray_i)
        inc hl
        ld (v_spray_i),hl
        jp L108
L109:
        call f_sense
        jp L106
L107:
        ret
f_drag:
        ld hl,1
        ld (v_drag_on),hl
        ld hl,1
        ld (v_drag_held),hl
        ld hl,(v_cx)
        ld (v_ax),hl
        ld hl,(v_cy)
        ld (v_ay),hl
        ld hl,(v_cx)
        ld (v_ex),hl
        ld hl,(v_cy)
        ld (v_ey),hl
        ld hl,1
        ld (v_how),hl
        ld hl,(v_ax)
        ld (v_shape_x0),hl
        ld hl,(v_ay)
        ld (v_shape_y0),hl
        ld hl,(v_ex)
        ld (v_shape_x1),hl
        ld hl,(v_ey)
        ld (v_shape_y1),hl
        call f_shape
L111:
        ld hl,(v_drag_on)
        ld a,h
        or l
        jp z,L112
        call f_sense
        ld hl,(v_cx)
        ld de,(v_ex)
        or a
        sbc hl,de
        jp z,L114
        jp L115
L114:
        ld hl,(v_cy)
        ld de,(v_ey)
        or a
        sbc hl,de
        jp z,L113
L115:
        ld hl,2
        ld (v_how),hl
        ld hl,(v_ax)
        ld (v_shape_x0),hl
        ld hl,(v_ay)
        ld (v_shape_y0),hl
        ld hl,(v_ex)
        ld (v_shape_x1),hl
        ld hl,(v_ey)
        ld (v_shape_y1),hl
        call f_shape
        ld hl,(v_cx)
        ld (v_ex),hl
        ld hl,(v_cy)
        ld (v_ey),hl
        ld hl,1
        ld (v_how),hl
        ld hl,(v_ax)
        ld (v_shape_x0),hl
        ld hl,(v_ay)
        ld (v_shape_y0),hl
        ld hl,(v_ex)
        ld (v_shape_x1),hl
        ld hl,(v_ey)
        ld (v_shape_y1),hl
        call f_shape
L113:
        ld hl,(v_drag_held)
        ld a,h
        or l
        jp z,L116
        ld hl,(v_tip)
        ld a,h
        or l
        jp z,L117
        jp L116
L117:
        ld hl,0
        ld (v_drag_held),hl
        ld hl,(v_ex)
        ld de,(v_ax)
        or a
        sbc hl,de
        ld (v_abs_n),hl
        call f_abs
        push hl
        ld hl,(v_ey)
        ld de,(v_ay)
        or a
        sbc hl,de
        ld (v_abs_n),hl
        call f_abs
        ex de,hl
        pop hl
        add hl,de
        ld de,2
        ex de,hl
        call r_less
        jp nc,L118
        ld hl,0
        ld (v_drag_on),hl
L118:
        jp L119
L116:
        ld hl,(v_drag_held)
        ld a,h
        or l
        jp z,L121
        jp L120
L121:
        ld hl,(v_tip)
        ld a,h
        or l
        jp z,L120
        ld hl,0
        ld (v_drag_on),hl
L122:
        ld hl,(v_tip)
        ld a,h
        or l
        jp z,L123
        call f_sense
        jp L122
L123:
L120:
L119:
        ld hl,(v_k)
        ld de,27
        or a
        sbc hl,de
        jp nz,L125
        jp L126
L125:
        ld hl,(v_sideup)
        ld a,h
        or l
        jp z,L124
L126:
        ld hl,2
        ld (v_how),hl
        ld hl,(v_ax)
        ld (v_shape_x0),hl
        ld hl,(v_ay)
        ld (v_shape_y0),hl
        ld hl,(v_ex)
        ld (v_shape_x1),hl
        ld hl,(v_ey)
        ld (v_shape_y1),hl
        call f_shape
L127:
        ld hl,(v_side)
        ld a,h
        or l
        jp z,L128
        call f_sense
        jp L127
L128:
        ld hl,0
        ld (v_sideup),hl
        ld hl,0
        ret
L124:
        jp L111
L112:
        ld hl,2
        ld (v_how),hl
        ld hl,(v_ax)
        ld (v_shape_x0),hl
        ld hl,(v_ay)
        ld (v_shape_y0),hl
        ld hl,(v_ex)
        ld (v_shape_x1),hl
        ld hl,(v_ey)
        ld (v_shape_y1),hl
        call f_shape
        ld hl,0
        ld (v_how),hl
        ld hl,1
        ret
f_letter:
        ld hl,1
        ld (v_letter_h),hl
        ld hl,1
        ld (v_letter_t),hl
        ld hl,8
        ld (v_letter_rows),hl
        ld hl,8
        ld (v_letter_cols),hl
        ld hl,255
        ld (v_bow),hl
        ld hl,(v_size)
        ld a,h
        or l
        jp z,L130
        jp L129
L130:
        ld hl,6
        ld (v_letter_rows),hl
        ld hl,4
        ld (v_letter_cols),hl
        ld hl,(v_letter_c)
        ld de,96
        ex de,hl
        call r_less
        jp nc,L131
        ld hl,(v_letter_c)
        ld de,123
        call r_less
        jp nc,L131
        ld hl,(v_letter_c)
        ld de,32
        or a
        sbc hl,de
        ld (v_letter_c),hl
L131:
        ld hl,v_tinyfont
        push hl
        ld hl,(v_letter_c)
        ld de,32
        or a
        sbc hl,de
        ld de,6
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        ld (v_letter_a),hl
        jp L132
L129:
        ld hl,57344
        push hl
        ld hl,(v_letter_c)
        ld de,32
        or a
        sbc hl,de
        add hl,hl
        add hl,hl
        add hl,hl
        ex de,hl
        pop hl
        add hl,de
        ld (v_letter_a),hl
        ld hl,(v_size)
        ld de,1
        ex de,hl
        call r_less
        jp nc,L133
        ld hl,2
        ld (v_letter_t),hl
L133:
        ld hl,(v_size)
        ld de,2
        ex de,hl
        call r_less
        jp nc,L134
        ld hl,2
        ld (v_letter_h),hl
        ld hl,4
        ld (v_letter_t),hl
L134:
        ld hl,(v_size)
        ld de,3
        ex de,hl
        call r_less
        jp nc,L135
        ld hl,3
        ld (v_letter_h),hl
        ld hl,6
        ld (v_letter_t),hl
L135:
L132:
        ld hl,0
        ld (v_letter_j),hl
L136:
        ld hl,(v_letter_j)
        ld de,(v_letter_rows)
        call r_less
        jp nc,L137
        ld hl,(v_letter_a)
        ld de,(v_letter_j)
        add hl,de
        ld l,(hl)
        ld h,0
        ld (v_letter_v),hl
        ld hl,0
        ld (v_letter_i),hl
L138:
        ld hl,(v_letter_i)
        ld de,(v_letter_cols)
        call r_less
        jp nc,L139
        ld hl,(v_letter_v)
        ld de,128
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld a,h
        or l
        jp z,L140
        ld hl,(v_letter_t)
        ld (v_letter_t),hl
L141:
        ld hl,(v_letter_t)
        ld a,h
        or l
        jp z,L142
        ld hl,(v_letter_x)
        push hl
        ld hl,(v_letter_i)
        ld de,(v_letter_h)
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        push hl
        ld hl,(v_letter_x)
        push hl
        ld hl,(v_letter_i)
        ld de,(v_letter_h)
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        ld de,(v_letter_h)
        add hl,de
        dec hl
        push hl
        ld hl,(v_letter_y)
        push hl
        ld hl,(v_letter_j)
        push hl
        call f_tall
        ex de,hl
        pop hl
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        ld de,(v_letter_t)
        add hl,de
        dec hl
        push hl
        pop hl
        ld (v_span_y),hl
        pop hl
        ld (v_span_x1),hl
        pop hl
        ld (v_span_x0),hl
        call f_span
        ld hl,(v_letter_t)
        dec hl
        ld (v_letter_t),hl
        jp L141
L142:
L140:
        call f_tall
        ld (v_letter_t),hl
        ld hl,(v_letter_v)
        ld de,(v_letter_v)
        add hl,de
        ld de,255
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld (v_letter_v),hl
        ld hl,(v_letter_i)
        inc hl
        ld (v_letter_i),hl
        jp L138
L139:
        ld hl,(v_letter_j)
        inc hl
        ld (v_letter_j),hl
        jp L136
L137:
        ld hl,(v_letter_cols)
        ld de,(v_letter_h)
        call r_mul
        ret
f_tall:
        ld hl,(v_size)
        ld de,2
        call r_less
        jp nc,L143
        ld hl,1
        ret
L143:
        ld hl,(v_size)
        dec hl
        add hl,hl
        ret
f_words:
        ld hl,1
        ld (v_words_on),hl
        ld hl,(v_cx)
        ld (v_words_x),hl
        ld hl,(v_cy)
        ld (v_words_y),hl
        ld hl,(v_words_x)
        ld (v_words_left),hl
        call f_keep
L144:
        ld hl,(v_tip)
        ld a,h
        or l
        jp z,L145
        call f_sense
        jp L144
L145:
        call f_key
        ld (v_k),hl
L146:
        ld hl,(v_k)
        ld a,h
        or l
        jp z,L147
        call f_key
        ld (v_k),hl
        jp L146
L147:
L148:
        ld hl,(v_words_on)
        ld a,h
        or l
        jp z,L149
        ld hl,(v_zoom)
        ld a,h
        or l
        jp z,L150
        ld hl,(v_words_x)
        ld (v_within_n),hl
        ld hl,127
        ld (v_within_top),hl
        call f_within
        ld (v_cx),hl
        ld hl,(v_words_y)
        ld (v_within_n),hl
        ld hl,191
        ld (v_within_top),hl
        call f_within
        ld (v_cy),hl
        call f_look
        ld hl,(v_cx)
        ld de,(v_zx)
        or a
        sbc hl,de
        add hl,hl
        add hl,hl
        add hl,hl
        ld de,4
        add hl,de
        ld (v_at_x),hl
        ld hl,(v_cy)
        ld de,(v_zy)
        or a
        sbc hl,de
        add hl,hl
        add hl,hl
        inc hl
        inc hl
        ld (v_at_y),hl
        call f_at
        jp L151
L150:
        ld hl,(v_words_x)
        ld (v_within_n),hl
        ld hl,127
        ld (v_within_top),hl
        call f_within
        add hl,hl
        inc hl
        push hl
        ld hl,(v_words_y)
        ld (v_within_n),hl
        ld hl,191
        ld (v_within_top),hl
        call f_within
        push hl
        pop hl
        ld (v_at_y),hl
        pop hl
        ld (v_at_x),hl
        call f_at
L151:
        call f_frame
        call f_key
        ld (v_k),hl
        ld de,27
        or a
        sbc hl,de
        jp nz,L152
        ld hl,0
        ld (v_words_on),hl
L152:
        ld hl,(v_k)
        ld de,13
        or a
        sbc hl,de
        jp nz,L153
        ld hl,(v_words_left)
        ld (v_words_x),hl
        ld hl,(v_words_y)
        inc hl
        push hl
        ld hl,8
        push hl
        call f_tall
        ex de,hl
        pop hl
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        ld (v_words_y),hl
        ld de,190
        ex de,hl
        call r_less
        jp nc,L154
        ld hl,0
        ld (v_words_on),hl
L154:
L153:
        ld hl,(v_k)
        ld de,31
        ex de,hl
        call r_less
        jp nc,L155
        ld hl,(v_k)
        ld de,127
        call r_less
        jp nc,L155
        ld hl,(v_words_x)
        push hl
        ld hl,(v_words_x)
        ld (v_letter_x),hl
        ld hl,(v_words_y)
        ld (v_letter_y),hl
        ld hl,(v_k)
        ld (v_letter_c),hl
        call f_letter
        ex de,hl
        pop hl
        add hl,de
        ld (v_words_x),hl
L155:
        ld hl,(v_words_x)
        ld de,127
        ex de,hl
        call r_less
        jp nc,L156
        ld hl,0
        ld (v_words_on),hl
L156:
        jp L148
L149:
        ld hl,0
        ld (v_k),hl
        ld hl,1
        ld (v_tip),hl
        ret
f_cut:
        ld hl,(v_have)
        ld a,h
        or l
        jp z,L158
        jp L157
L158:
        call f_drag
        ld a,h
        or l
        jp z,L160
        jp L159
L160:
        ret
L159:
        ld hl,(v_ax)
        ld de,(v_ex)
        ex de,hl
        call r_less
        jp nc,L161
        ld hl,(v_ax)
        ld (v_cut_t),hl
        ld hl,(v_ex)
        ld (v_ax),hl
        ld hl,(v_cut_t)
        ld (v_ex),hl
L161:
        ld hl,(v_ay)
        ld de,(v_ey)
        ex de,hl
        call r_less
        jp nc,L162
        ld hl,(v_ay)
        ld (v_cut_t),hl
        ld hl,(v_ey)
        ld (v_ay),hl
        ld hl,(v_cut_t)
        ld (v_ey),hl
L162:
        ld hl,(v_ex)
        ld de,(v_ax)
        or a
        sbc hl,de
        inc hl
        ld (v_within_n),hl
        ld hl,64
        ld (v_within_top),hl
        call f_within
        ld (v_sw),hl
        ld hl,(v_ey)
        ld de,(v_ay)
        or a
        sbc hl,de
        inc hl
        ld (v_within_n),hl
        ld hl,60
        ld (v_within_top),hl
        call f_within
        ld (v_sh),hl
        ld hl,256
        ld (v_cut_a),hl
        ld hl,0
        ld (v_cut_j),hl
L163:
        ld hl,(v_cut_j)
        ld de,(v_sh)
        call r_less
        jp nc,L164
        ld hl,0
        ld (v_cut_i),hl
L165:
        ld hl,(v_cut_i)
        ld de,(v_sw)
        call r_less
        jp nc,L166
        ld hl,(v_cut_a)
        push hl
        ld hl,(v_ax)
        ld de,(v_cut_i)
        add hl,de
        ld (v_pix_x),hl
        ld hl,(v_ay)
        ld de,(v_cut_j)
        add hl,de
        ld (v_pix_y),hl
        call f_pix
        ld a,l
        pop hl
        ld (hl),a
        ld hl,(v_cut_a)
        inc hl
        ld (v_cut_a),hl
        ld hl,(v_cut_i)
        inc hl
        ld (v_cut_i),hl
        jp L165
L166:
        ld hl,(v_cut_j)
        inc hl
        ld (v_cut_j),hl
        jp L163
L164:
        ld hl,1
        ld (v_have),hl
        call c_click
        dw 60
        ret
L157:
        call f_keep
        ld hl,256
        ld (v_cut_a),hl
        ld hl,(v_cy)
        push hl
        ld hl,(v_sh)
        ld de,2
        call r_div
        ex de,hl
        pop hl
        or a
        sbc hl,de
        ld (v_cut_t),hl
        ld hl,0
        ld (v_cut_j),hl
L167:
        ld hl,(v_cut_j)
        ld de,(v_sh)
        call r_less
        jp nc,L168
        ld hl,0
        ld (v_cut_i),hl
L169:
        ld hl,(v_cut_i)
        ld de,(v_sw)
        call r_less
        jp nc,L170
        ld hl,(v_cut_a)
        ld l,(hl)
        ld h,0
        ld (v_cut_c),hl
        ld hl,(v_cut_a)
        inc hl
        ld (v_cut_a),hl
        ld hl,(v_cut_c)
        ld de,(v_paper)
        or a
        sbc hl,de
        jp z,L171
        ld hl,(v_cx)
        push hl
        ld hl,(v_sw)
        ld de,2
        call r_div
        ex de,hl
        pop hl
        or a
        sbc hl,de
        ld de,(v_cut_i)
        add hl,de
        ld (v_dot_x),hl
        ld hl,(v_cut_t)
        ld (v_dot_y),hl
        ld hl,(v_cut_c)
        ld (v_dot_c),hl
        call f_dot
L171:
        ld hl,(v_cut_i)
        inc hl
        ld (v_cut_i),hl
        jp L169
L170:
        ld hl,(v_cut_t)
        inc hl
        ld (v_cut_t),hl
        ld hl,(v_cut_j)
        inc hl
        ld (v_cut_j),hl
        jp L167
L168:
L172:
        ld hl,(v_tip)
        ld a,h
        or l
        jp z,L173
        call f_sense
        jp L172
L173:
        ret
f_undo:
        call f_swap
        call c_fresh
        dw 0,191
        ret
f_glass:
        ld hl,(v_zoom)
        ld a,h
        or l
        jp z,L176
        jp L174
L176:
        ld hl,1
        jr L175
L174:
        ld hl,0
L175:
        ld (v_zoom),hl
        ld a,h
        or l
        jp z,L177
        ld hl,(v_cx)
        ld de,16
        or a
        sbc hl,de
        ld (v_within_n),hl
        ld hl,96
        ld (v_within_top),hl
        call f_within
        ld (v_zx),hl
        ld hl,(v_cy)
        ld de,24
        or a
        sbc hl,de
        ld (v_within_n),hl
        ld hl,144
        ld (v_within_top),hl
        call f_within
        ld (v_zy),hl
L177:
        call c_fresh
        dw 0,191
        ret
f_plain:
        ld hl,(v_lite)
        ld (v_fg),hl
        ld hl,(v_dark)
        ld (v_bg),hl
        ret
f_inverse:
        ld hl,(v_inverse_on)
        ld a,h
        or l
        jp z,L178
        ld hl,(v_dark)
        ld (v_fg),hl
        ld hl,(v_lite)
        ld (v_bg),hl
        jp L179
L178:
        call f_plain
L179:
        ret
f_number:
        ld hl,(v_number_n)
        ld de,9
        ex de,hl
        call r_less
        jp nc,L180
        ld hl,0
        ld de,v_one
        add hl,de
        ld de,49
        ld (hl),e
        ld hl,(v_number_col)
        ld (v_tiny_col),hl
        ld hl,(v_number_y)
        ld (v_tiny_y),hl
        ld hl,v_one
        ld (v_tiny_text),hl
        call f_tiny
        ld hl,(v_number_n)
        ld de,10
        or a
        sbc hl,de
        ld (v_number_n),hl
L180:
        ld hl,48
        ld de,(v_number_n)
        add hl,de
        push hl
        ld hl,0
        ld de,v_one
        add hl,de
        pop de
        ld (hl),e
        ld hl,(v_number_col)
        inc hl
        ld (v_tiny_col),hl
        ld hl,(v_number_y)
        ld (v_tiny_y),hl
        ld hl,v_one
        ld (v_tiny_text),hl
        call f_tiny
        ret
f_swatches:
        ld hl,0
        ld (v_swatches_i),hl
L181:
        ld hl,(v_swatches_i)
        ld de,16
        call r_less
        jp nc,L182
        ld hl,(v_swatches_i)
        add hl,hl
        ld (v_bar_col),hl
        ld hl,(v_swatches_y)
        ld (v_bar_y),hl
        ld hl,2
        ld (v_bar_w),hl
        ld hl,11
        ld (v_bar_h),hl
        ld hl,(v_swatches_i)
        ld (v_bar_c),hl
        call f_bar
        ld hl,(v_swatches_i)
        ld (v_bg),hl
        ld hl,(v_lite)
        ld (v_fg),hl
        ld hl,(v_swatches_i)
        ld de,(v_lite)
        or a
        sbc hl,de
        jp nz,L184
        jp L185
L184:
        ld hl,36832
        ld de,(v_swatches_i)
        add hl,de
        ld l,(hl)
        ld h,0
        ld de,42
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld a,h
        or l
        jp z,L183
L185:
        ld hl,(v_dark)
        ld (v_fg),hl
L183:
        ld hl,(v_swatches_i)
        ld de,(v_ink)
        or a
        sbc hl,de
        jp nz,L186
        ld hl,(v_swatches_i)
        add hl,hl
        ld (v_tiny_col),hl
        ld hl,(v_swatches_y)
        inc hl
        inc hl
        inc hl
        ld (v_tiny_y),hl
        ld hl,s23
        ld (v_tiny_text),hl
        call f_tiny
L186:
        ld hl,(v_swatches_i)
        ld de,(v_paper)
        or a
        sbc hl,de
        jp nz,L187
        ld hl,(v_swatches_i)
        add hl,hl
        inc hl
        ld (v_tiny_col),hl
        ld hl,(v_swatches_y)
        inc hl
        inc hl
        inc hl
        ld (v_tiny_y),hl
        ld hl,s24
        ld (v_tiny_text),hl
        call f_tiny
L187:
        ld hl,(v_swatches_i)
        inc hl
        ld (v_swatches_i),hl
        jp L181
L182:
        call f_plain
        ret
f_draw:
        call f_plain
        ld hl,0
        ld (v_bar_col),hl
        ld hl,128
        ld (v_bar_y),hl
        ld hl,32
        ld (v_bar_w),hl
        ld hl,64
        ld (v_bar_h),hl
        ld hl,(v_bg)
        ld (v_bar_c),hl
        call f_bar
        ld hl,0
        ld (v_bar_col),hl
        ld hl,128
        ld (v_bar_y),hl
        ld hl,32
        ld (v_bar_w),hl
        ld hl,1
        ld (v_bar_h),hl
        ld hl,(v_fg)
        ld (v_bar_c),hl
        call f_bar
        ld hl,0
        ld (v_tiny_col),hl
        ld hl,131
        ld (v_tiny_y),hl
        ld hl,(v_tool)
        add hl,hl
        ld de,v_names
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld (v_tiny_text),hl
        call f_tiny
        call c_tiny
        dw 9,131,s25
        ld hl,13
        ld (v_number_col),hl
        ld hl,131
        ld (v_number_y),hl
        ld hl,(v_size)
        inc hl
        ld (v_number_n),hl
        call f_number
        call c_tiny
        dw 17,131,s26
        ld hl,21
        ld (v_tiny_col),hl
        ld hl,131
        ld (v_tiny_y),hl
        ld hl,(v_mix)
        add hl,hl
        ld de,v_mixes
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld (v_tiny_text),hl
        call f_tiny
        ld hl,0
        ld (v_draw_i),hl
L188:
        ld hl,(v_draw_i)
        ld de,10
        call r_less
        jp nc,L189
        ld hl,(v_draw_i)
        ld de,(v_tool)
        or a
        sbc hl,de
        jp nz,L190
        ld hl,1
        jr L191
L190:
        ld hl,0
L191:
        ld (v_inverse_on),hl
        call f_inverse
        ld hl,(v_draw_i)
        ld de,3
        call r_mul
        ld (v_icon_col),hl
        ld hl,140
        ld (v_icon_y),hl
        ld hl,(v_draw_i)
        ld (v_icon_n),hl
        call f_icon
        ld hl,(v_draw_i)
        inc hl
        ld (v_draw_i),hl
        jp L188
L189:
        call f_plain
        ld hl,(v_mirror)
        ld de,1
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld a,h
        or l
        jp z,L192
        call c_tiny
        dw 30,140,s27
L192:
        ld hl,(v_mirror)
        ld de,2
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld a,h
        or l
        jp z,L193
        call c_tiny
        dw 30,146,s28
L193:
        call c_swatches
        dw 153
        call c_tiny
        dw 0,167,s25
        call c_tiny
        dw 5,167,s26
        ld hl,(v_mirror)
        ld (v_inverse_on),hl
        call f_inverse
        call c_tiny
        dw 9,167,s29
        ld hl,(v_glow)
        ld (v_inverse_on),hl
        call f_inverse
        call c_tiny
        dw 16,167,s30
        ld hl,(v_zoom)
        ld (v_inverse_on),hl
        call f_inverse
        call c_tiny
        dw 21,167,s31
        call f_plain
        call c_tiny
        dw 26,167,s32
        call c_tiny
        dw 0,176,s33
        call c_tiny
        dw 8,176,s34
        call c_tiny
        dw 13,176,s35
        call c_tiny
        dw 18,176,s36
        call c_tiny
        dw 22,176,s37
        call c_tiny
        dw 28,176,s38
        ld hl,0
        ld (v_tiny_col),hl
        ld hl,185
        ld (v_tiny_y),hl
        ld hl,(v_tool)
        add hl,hl
        ld de,v_hints
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld (v_tiny_text),hl
        call f_tiny
        ret
f_ask:
        ld hl,0
        ld (v_ask_n),hl
        call f_plain
        ld hl,0
        ld (v_bar_col),hl
        ld hl,184
        ld (v_bar_y),hl
        ld hl,32
        ld (v_bar_w),hl
        ld hl,8
        ld (v_bar_h),hl
        ld hl,(v_bg)
        ld (v_bar_c),hl
        call f_bar
        ld hl,0
        ld (v_tiny_col),hl
        ld hl,185
        ld (v_tiny_y),hl
        ld hl,(v_ask_text)
        ld (v_tiny_text),hl
        call f_tiny
        ld hl,0
        ld (v_ask_x),hl
L194:
        ld hl,(v_ask_text)
        ld l,(hl)
        ld h,0
        ld a,h
        or l
        jp z,L195
        ld hl,(v_ask_text)
        inc hl
        ld (v_ask_text),hl
        ld hl,(v_ask_x)
        inc hl
        ld (v_ask_x),hl
        jp L194
L195:
L196:
        ld hl,0
        ld de,v_one
        add hl,de
        ld de,95
        ld (hl),e
        ld hl,(v_ask_x)
        ld de,(v_ask_n)
        add hl,de
        ld (v_tiny_col),hl
        ld hl,185
        ld (v_tiny_y),hl
        ld hl,v_one
        ld (v_tiny_text),hl
        call f_tiny
        call f_frame
        call f_key
        ld (v_k),hl
        ld de,27
        or a
        sbc hl,de
        jp nz,L198
        ld hl,0
        ld (v_k),hl
        ld hl,0
        ret
L198:
        ld hl,(v_k)
        ld de,13
        or a
        sbc hl,de
        jp nz,L199
        ld hl,58369
        ld de,(v_ask_n)
        add hl,de
        push hl
        ld hl,0
        ld a,l
        pop hl
        ld (hl),a
        ld hl,0
        ld (v_k),hl
        ld hl,(v_ask_n)
        inc hl
        ret
L199:
        ld hl,(v_k)
        ld de,8
        or a
        sbc hl,de
        jp nz,L201
        jp L202
L201:
        ld hl,(v_k)
        ld de,127
        or a
        sbc hl,de
        jp nz,L200
L202:
        ld hl,(v_ask_n)
        ld a,h
        or l
        jp z,L200
        ld hl,0
        ld de,v_one
        add hl,de
        ld de,32
        ld (hl),e
        ld hl,(v_ask_x)
        ld de,(v_ask_n)
        add hl,de
        ld (v_tiny_col),hl
        ld hl,185
        ld (v_tiny_y),hl
        ld hl,v_one
        ld (v_tiny_text),hl
        call f_tiny
        ld hl,(v_ask_n)
        dec hl
        ld (v_ask_n),hl
L200:
        ld hl,(v_k)
        ld de,32
        ex de,hl
        call r_less
        jp nc,L203
        ld hl,(v_k)
        ld de,127
        call r_less
        jp nc,L203
        ld hl,(v_k)
        ld de,34
        or a
        sbc hl,de
        jp z,L203
        ld hl,(v_ask_n)
        ld de,12
        call r_less
        jp nc,L203
        ld hl,(v_k)
        ld de,96
        ex de,hl
        call r_less
        jp nc,L204
        ld hl,(v_k)
        ld de,32
        or a
        sbc hl,de
        ld (v_k),hl
L204:
        ld hl,58369
        ld de,(v_ask_n)
        add hl,de
        push hl
        ld hl,(v_k)
        ld a,l
        pop hl
        ld (hl),a
        ld hl,0
        ld de,v_one
        add hl,de
        ld de,(v_k)
        ld (hl),e
        ld hl,(v_ask_x)
        ld de,(v_ask_n)
        add hl,de
        ld (v_tiny_col),hl
        ld hl,185
        ld (v_tiny_y),hl
        ld hl,v_one
        ld (v_tiny_text),hl
        call f_tiny
        ld hl,(v_ask_n)
        inc hl
        ld (v_ask_n),hl
L203:
        jp L196
L197:
        ret
f_sure:
        call f_plain
        ld hl,0
        ld (v_bar_col),hl
        ld hl,184
        ld (v_bar_y),hl
        ld hl,32
        ld (v_bar_w),hl
        ld hl,8
        ld (v_bar_h),hl
        ld hl,(v_bg)
        ld (v_bar_c),hl
        call f_bar
        ld hl,0
        ld (v_tiny_col),hl
        ld hl,185
        ld (v_tiny_y),hl
        ld hl,(v_sure_text)
        ld (v_tiny_text),hl
        call f_tiny
        ld hl,0
        ld (v_k),hl
L205:
        ld hl,(v_k)
        ld a,h
        or l
        jp z,L207
        jp L206
L207:
        call f_frame
        call f_key
        ld (v_k),hl
        jp L205
L206:
        ld hl,(v_k)
        ld de,96
        ex de,hl
        call r_less
        jp nc,L208
        ld hl,(v_k)
        ld de,32
        or a
        sbc hl,de
        ld (v_k),hl
L208:
        ld hl,(v_k)
        ld de,89
        or a
        sbc hl,de
        jp nz,L209
        ld hl,1
        jr L210
L209:
        ld hl,0
L210:
        ld (v_n_),hl
        ld hl,0
        ld (v_k),hl
        ld hl,(v_n_)
        ret
f_save:
        call c_ask
        dw s39
        ld de,1
        ex de,hl
        call r_less
        jp nc,L211
        ld hl,58368
        push hl
        ld hl,1
        ld a,l
        pop hl
        ld (hl),a
        ld hl,1
        ld (v_leave),hl
L211:
        ret
f_load:
        call c_ask
        dw s40
        ld a,h
        or l
        jp z,L212
        ld hl,58368
        push hl
        ld hl,2
        ld a,l
        pop hl
        ld (hl),a
        ld hl,1
        ld (v_leave),hl
L212:
        ret
f_quit:
        call c_sure
        dw s41
        ld a,h
        or l
        jp z,L213
        ld hl,58368
        push hl
        ld hl,0
        ld a,l
        pop hl
        ld (hl),a
        ld hl,1
        ld (v_leave),hl
L213:
        ret
f_level:
        ld hl,36832
        ld de,(v_ink)
        add hl,de
        ld l,(hl)
        ld h,0
        push hl
        ld hl,(v_level_n)
        ld de,v_weigh
        add hl,de
        ld l,(hl)
        ld h,0
        ex de,hl
        pop hl
        call r_div
        ld de,3
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ret
f_set:
        ld hl,36832
        ld de,(v_ink)
        add hl,de
        push hl
        ld hl,36832
        ld de,(v_ink)
        add hl,de
        ld l,(hl)
        ld h,0
        push hl
        ld hl,(v_set_v)
        push hl
        ld hl,(v_set_n)
        ld (v_level_n),hl
        call f_level
        ex de,hl
        pop hl
        or a
        sbc hl,de
        push hl
        ld hl,(v_set_n)
        ld de,v_weigh
        add hl,de
        ld l,(hl)
        ld h,0
        ex de,hl
        pop hl
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        ld a,l
        pop hl
        ld (hl),a
        call f_shades
        ret
f_pots_:
        call f_plain
        ld hl,0
        ld (v_bar_col),hl
        ld hl,128
        ld (v_bar_y),hl
        ld hl,32
        ld (v_bar_w),hl
        ld hl,64
        ld (v_bar_h),hl
        ld hl,(v_bg)
        ld (v_bar_c),hl
        call f_bar
        ld hl,0
        ld (v_bar_col),hl
        ld hl,128
        ld (v_bar_y),hl
        ld hl,32
        ld (v_bar_w),hl
        ld hl,1
        ld (v_bar_h),hl
        ld hl,(v_fg)
        ld (v_bar_c),hl
        call f_bar
        call c_tiny
        dw 0,131,s45
        ld hl,7
        ld (v_number_col),hl
        ld hl,131
        ld (v_number_y),hl
        ld hl,(v_ink)
        ld (v_number_n),hl
        call f_number
        call c_swatches
        dw 139
        ld hl,0
        ld (v_pots__i),hl
L214:
        ld hl,(v_pots__i)
        ld de,3
        call r_less
        jp nc,L215
        ld hl,0
        ld (v_tiny_col),hl
        ld hl,153
        push hl
        ld hl,(v_pots__i)
        add hl,hl
        add hl,hl
        add hl,hl
        ex de,hl
        pop hl
        add hl,de
        ld (v_tiny_y),hl
        ld hl,(v_pots__i)
        add hl,hl
        ld de,v_pots
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld (v_tiny_text),hl
        call f_tiny
        ld hl,0
        ld (v_pots__j),hl
L216:
        ld hl,(v_pots__j)
        ld de,4
        call r_less
        jp nc,L217
        ld hl,(v_pots__i)
        ld (v_level_n),hl
        call f_level
        ld de,(v_pots__j)
        or a
        sbc hl,de
        jp nz,L218
        ld hl,1
        jr L219
L218:
        ld hl,0
L219:
        ld (v_inverse_on),hl
        call f_inverse
        ld hl,8
        push hl
        ld hl,(v_pots__j)
        ld de,5
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        ld (v_bar_col),hl
        ld hl,152
        push hl
        ld hl,(v_pots__i)
        add hl,hl
        add hl,hl
        add hl,hl
        ex de,hl
        pop hl
        add hl,de
        ld (v_bar_y),hl
        ld hl,4
        ld (v_bar_w),hl
        ld hl,7
        ld (v_bar_h),hl
        ld hl,(v_bg)
        ld (v_bar_c),hl
        call f_bar
        ld hl,48
        ld de,(v_pots__j)
        add hl,de
        push hl
        ld hl,0
        ld de,v_one
        add hl,de
        pop de
        ld (hl),e
        ld hl,9
        push hl
        ld hl,(v_pots__j)
        ld de,5
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        ld (v_tiny_col),hl
        ld hl,153
        push hl
        ld hl,(v_pots__i)
        add hl,hl
        add hl,hl
        add hl,hl
        ex de,hl
        pop hl
        add hl,de
        ld (v_tiny_y),hl
        ld hl,v_one
        ld (v_tiny_text),hl
        call f_tiny
        ld hl,(v_pots__j)
        inc hl
        ld (v_pots__j),hl
        jp L216
L217:
        call f_plain
        ld hl,(v_pots__i)
        inc hl
        ld (v_pots__i),hl
        jp L214
L215:
        call c_tiny
        dw 0,178,s46
        call c_tiny
        dw 9,178,s47
        call c_tiny
        dw 0,185,s48
        ret
f_colours:
        ld hl,1
        ld (v_colours_on),hl
        call f_pots_
L220:
        ld hl,(v_colours_on)
        ld a,h
        or l
        jp z,L221
        call f_sense
        ld hl,65535
        ld (v_colours_i),hl
        ld hl,(v_k)
        ld de,96
        ex de,hl
        call r_less
        jp nc,L222
        ld hl,(v_k)
        ld de,32
        or a
        sbc hl,de
        ld (v_k),hl
L222:
        ld hl,(v_k)
        ld de,82
        or a
        sbc hl,de
        jp nz,L223
        ld hl,0
        ld (v_colours_i),hl
L223:
        ld hl,(v_k)
        ld de,71
        or a
        sbc hl,de
        jp nz,L224
        ld hl,1
        ld (v_colours_i),hl
L224:
        ld hl,(v_k)
        ld de,66
        or a
        sbc hl,de
        jp nz,L225
        ld hl,2
        ld (v_colours_i),hl
L225:
        ld hl,(v_colours_i)
        ld de,0
        call r_less
        jp c,L226
        ld hl,(v_colours_i)
        push hl
        ld hl,(v_colours_i)
        ld (v_level_n),hl
        call f_level
        inc hl
        ld de,3
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        push hl
        pop hl
        ld (v_set_v),hl
        pop hl
        ld (v_set_n),hl
        call f_set
        call f_pots_
L226:
        ld hl,(v_k)
        ld de,44
        or a
        sbc hl,de
        jp nz,L227
        ld hl,(v_ink)
        dec hl
        ld de,15
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld (v_ink),hl
        call f_pots_
L227:
        ld hl,(v_k)
        ld de,46
        or a
        sbc hl,de
        jp nz,L228
        ld hl,(v_ink)
        inc hl
        ld de,15
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld (v_ink),hl
        call f_pots_
L228:
        ld hl,(v_k)
        ld de,27
        or a
        sbc hl,de
        jp nz,L232
        jp L233
L232:
        ld hl,(v_k)
        ld de,13
        or a
        sbc hl,de
        jp nz,L230
L233:
        jp L231
L230:
        ld hl,(v_sideup)
        ld a,h
        or l
        jp z,L229
L231:
        ld hl,0
        ld (v_colours_on),hl
L229:
        ld hl,(v_tip)
        ld a,h
        or l
        jp z,L234
        ld hl,(v_was)
        ld a,h
        or l
        jp z,L235
        jp L234
L235:
        ld hl,(v_uy)
        ld de,138
        ex de,hl
        call r_less
        jp nc,L236
        ld hl,(v_uy)
        ld de,151
        call r_less
        jp nc,L236
        ld hl,(v_ux)
        ld de,8
        call r_div
        ld (v_ink),hl
        call f_pots_
        jp L237
L236:
        ld hl,(v_uy)
        ld de,151
        ex de,hl
        call r_less
        jp nc,L238
        ld hl,(v_uy)
        ld de,176
        call r_less
        jp nc,L238
        ld hl,(v_ux)
        ld de,4
        call r_div
        ld (v_colours_j),hl
        ld de,7
        ex de,hl
        call r_less
        jp nc,L239
        ld hl,(v_colours_j)
        ld de,28
        call r_less
        jp nc,L239
        ld hl,(v_uy)
        ld de,152
        or a
        sbc hl,de
        ld de,8
        call r_div
        ld (v_set_n),hl
        ld hl,(v_colours_j)
        ld de,8
        or a
        sbc hl,de
        ld de,5
        call r_div
        ld (v_set_v),hl
        call f_set
        call f_pots_
L239:
        jp L240
L238:
        ld hl,(v_uy)
        ld de,176
        ex de,hl
        call r_less
        jp nc,L241
        ld hl,(v_uy)
        ld de,185
        call r_less
        jp nc,L241
        ld hl,(v_ux)
        ld de,28
        call r_less
        jp nc,L242
        ld hl,0
        ld (v_colours_i),hl
L243:
        ld hl,(v_colours_i)
        ld de,16
        call r_less
        jp nc,L244
        ld hl,36832
        ld de,(v_colours_i)
        add hl,de
        push hl
        ld hl,v_PALV0
        ld de,(v_colours_i)
        add hl,de
        ld l,(hl)
        ld h,0
        ld a,l
        pop hl
        ld (hl),a
        ld hl,(v_colours_i)
        inc hl
        ld (v_colours_i),hl
        jp L243
L244:
        call f_shades
        call f_pots_
        jp L245
L242:
        ld hl,(v_ux)
        ld de,56
        call r_less
        jp nc,L246
        ld hl,0
        ld (v_colours_on),hl
L246:
L245:
        jp L247
L241:
        ld hl,(v_uy)
        ld de,128
        call r_less
        jp nc,L248
        ld hl,0
        ld (v_colours_on),hl
L248:
L247:
L240:
L237:
L234:
        jp L220
L221:
        ld hl,0
        ld (v_k),hl
        ld hl,0
        ld (v_sideup),hl
        ret
f_help:
        ld hl,(v_zoom)
        ld (v_help_z),hl
        ld hl,0
        ld (v_zoom),hl
        call f_plain
        call c_at
        dw 0,255
        ld hl,0
        ld (v_bar_col),hl
        ld hl,0
        ld (v_bar_y),hl
        ld hl,32
        ld (v_bar_w),hl
        ld hl,192
        ld (v_bar_h),hl
        ld hl,(v_bg)
        ld (v_bar_c),hl
        call f_bar
        ld hl,0
        ld (v_help_i),hl
L249:
        ld hl,(v_help_i)
        ld de,28
        call r_less
        jp nc,L250
        ld hl,0
        ld (v_tiny_col),hl
        ld hl,5
        push hl
        ld hl,(v_help_i)
        ld de,6
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        push hl
        ld hl,(v_help_i)
        ld de,2
        call r_div
        ex de,hl
        pop hl
        add hl,de
        ld (v_tiny_y),hl
        ld hl,(v_help_i)
        add hl,hl
        ld de,v_lines
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld (v_tiny_text),hl
        call f_tiny
        ld hl,(v_help_i)
        inc hl
        ld (v_help_i),hl
        jp L249
L250:
        ld hl,0
        ld (v_k),hl
L251:
        ld hl,(v_k)
        ld a,h
        or l
        jp z,L253
        jp L252
L253:
        ld hl,(v_tip)
        ld a,h
        or l
        jp z,L254
        jp L252
L254:
        call f_frame
        call f_key
        ld (v_k),hl
        call c_pen
        dw 3
        ld de,76
        or a
        sbc hl,de
        jp nz,L255
        call c_pen
        dw 2
        ld de,3
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld (v_tip),hl
L255:
        jp L251
L252:
L256:
        ld hl,(v_tip)
        ld a,h
        or l
        jp z,L257
        call f_sense
        jp L256
L257:
        ld hl,0
        ld (v_k),hl
        ld hl,(v_help_z)
        ld (v_zoom),hl
        call c_fresh
        dw 0,191
        ret
f_command:
        ld hl,(v_command_c)
        ld de,96
        ex de,hl
        call r_less
        jp nc,L258
        ld hl,(v_command_c)
        ld de,123
        call r_less
        jp nc,L258
        ld hl,(v_command_c)
        ld de,32
        or a
        sbc hl,de
        ld (v_command_c),hl
L258:
        ld hl,(v_command_c)
        ld de,49
        call r_less
        jp c,L259
        ld hl,(v_command_c)
        ld de,53
        ex de,hl
        call r_less
        jp c,L259
        ld hl,(v_command_c)
        ld de,49
        or a
        sbc hl,de
        ld (v_size),hl
        ld hl,1
        ret
L259:
        ld hl,(v_command_c)
        ld de,44
        or a
        sbc hl,de
        jp nz,L260
        ld hl,(v_ink)
        dec hl
        ld de,15
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld (v_ink),hl
        ld hl,1
        ret
L260:
        ld hl,(v_command_c)
        ld de,46
        or a
        sbc hl,de
        jp nz,L261
        ld hl,(v_ink)
        inc hl
        ld de,15
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld (v_ink),hl
        ld hl,1
        ret
L261:
        ld hl,(v_command_c)
        ld de,80
        or a
        sbc hl,de
        jp nz,L262
        ld hl,(v_ink)
        ld (v_command_c),hl
        ld hl,(v_paper)
        ld (v_ink),hl
        ld hl,(v_command_c)
        ld (v_paper),hl
        ld hl,1
        ret
L262:
        ld hl,(v_command_c)
        ld de,88
        or a
        sbc hl,de
        jp nz,L263
        ld hl,(v_mix)
        inc hl
        ld (v_mix),hl
        ld de,4
        ex de,hl
        call r_less
        jp nc,L264
        ld hl,0
        ld (v_mix),hl
L264:
        ld hl,1
        ret
L263:
        ld hl,(v_command_c)
        ld de,77
        or a
        sbc hl,de
        jp nz,L265
        ld hl,(v_mirror)
        inc hl
        ld de,3
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld (v_mirror),hl
        ld hl,1
        ret
L265:
        ld hl,(v_command_c)
        ld de,71
        or a
        sbc hl,de
        jp nz,L266
        ld hl,(v_glow)
        ld a,h
        or l
        jp z,L269
        jp L267
L269:
        ld hl,1
        jr L268
L267:
        ld hl,0
L268:
        ld (v_glow),hl
        ld hl,1
        ret
L266:
        ld hl,(v_command_c)
        ld de,68
        or a
        sbc hl,de
        jp nz,L270
        ld hl,0
        ld (v_tool),hl
        ld hl,1
        ret
L270:
        ld hl,(v_command_c)
        ld de,83
        or a
        sbc hl,de
        jp nz,L271
        ld hl,1
        ld (v_tool),hl
        ld hl,1
        ret
L271:
        ld hl,(v_command_c)
        ld de,76
        or a
        sbc hl,de
        jp nz,L272
        ld hl,2
        ld (v_tool),hl
        ld hl,1
        ret
L272:
        ld hl,(v_command_c)
        ld de,66
        or a
        sbc hl,de
        jp nz,L273
        ld hl,3
        ld (v_tool),hl
        ld hl,1
        ret
L273:
        ld hl,(v_command_c)
        ld de,75
        or a
        sbc hl,de
        jp nz,L274
        ld hl,4
        ld (v_tool),hl
        ld hl,1
        ret
L274:
        ld hl,(v_command_c)
        ld de,79
        or a
        sbc hl,de
        jp nz,L275
        ld hl,5
        ld (v_tool),hl
        ld hl,1
        ret
L275:
        ld hl,(v_command_c)
        ld de,74
        or a
        sbc hl,de
        jp nz,L276
        ld hl,6
        ld (v_tool),hl
        ld hl,1
        ret
L276:
        ld hl,(v_command_c)
        ld de,70
        or a
        sbc hl,de
        jp nz,L277
        ld hl,7
        ld (v_tool),hl
        ld hl,1
        ret
L277:
        ld hl,(v_command_c)
        ld de,84
        or a
        sbc hl,de
        jp nz,L278
        ld hl,8
        ld (v_tool),hl
        ld hl,1
        ret
L278:
        ld hl,(v_command_c)
        ld de,67
        or a
        sbc hl,de
        jp nz,L279
        ld hl,9
        ld (v_tool),hl
        ld hl,0
        ld (v_have),hl
        ld hl,1
        ret
L279:
        ld hl,(v_command_c)
        ld de,90
        or a
        sbc hl,de
        jp nz,L280
        call f_glass
        ld hl,1
        ret
L280:
        ld hl,(v_command_c)
        ld de,85
        or a
        sbc hl,de
        jp nz,L281
        call f_undo
        ld hl,1
        ret
L281:
        ld hl,(v_command_c)
        ld de,78
        or a
        sbc hl,de
        jp nz,L282
        call f_keep
        ld hl,(v_paper)
        ld (v_wipe_c),hl
        call f_wipe
        call c_fresh
        dw 0,191
        ld hl,1
        ret
L282:
        ld hl,(v_command_c)
        ld de,72
        or a
        sbc hl,de
        jp nz,L283
        call f_help
        ld hl,1
        ret
L283:
        ld hl,0
        ret
f_button:
        ld hl,(v_button_low)
        ld a,h
        or l
        jp z,L285
        jp L284
L285:
        ld hl,(v_button_c)
        ld de,5
        call r_less
        jp nc,L286
        ld hl,(v_size)
        inc hl
        ld (v_size),hl
        ld de,4
        ex de,hl
        call r_less
        jp nc,L287
        ld hl,0
        ld (v_size),hl
L287:
        jp L288
L286:
        ld hl,(v_button_c)
        ld de,9
        call r_less
        jp nc,L289
        call c_command
        dw 88
        jp L290
L289:
        ld hl,(v_button_c)
        ld de,16
        call r_less
        jp nc,L291
        call c_command
        dw 77
        jp L292
L291:
        ld hl,(v_button_c)
        ld de,21
        call r_less
        jp nc,L293
        call c_command
        dw 71
        jp L294
L293:
        ld hl,(v_button_c)
        ld de,26
        call r_less
        jp nc,L295
        call c_command
        dw 90
        jp L296
L295:
        call c_command
        dw 85
L296:
L294:
L292:
L290:
L288:
        jp L297
L284:
        ld hl,(v_button_c)
        ld de,8
        call r_less
        jp nc,L298
        call f_colours
        jp L299
L298:
        ld hl,(v_button_c)
        ld de,13
        call r_less
        jp nc,L300
        call f_save
        jp L301
L300:
        ld hl,(v_button_c)
        ld de,18
        call r_less
        jp nc,L302
        call f_load
        jp L303
L302:
        ld hl,(v_button_c)
        ld de,22
        call r_less
        jp nc,L304
        call c_command
        dw 78
        jp L305
L304:
        ld hl,(v_button_c)
        ld de,27
        call r_less
        jp nc,L306
        call f_help
        jp L307
L306:
        call f_quit
L307:
L305:
L303:
L301:
L299:
L297:
        ret
f_open:
        ld hl,(v_zoom)
        ld (v_open_z),hl
        ld hl,1
        ld (v_panel),hl
        call f_draw
L308:
        ld hl,(v_tip)
        ld a,h
        or l
        jp z,L309
        call f_sense
        jp L308
L309:
        ld hl,0
        ld (v_sideup),hl
L310:
        ld hl,(v_panel)
        ld a,h
        or l
        jp z,L311
        ld hl,(v_leave)
        ld a,h
        or l
        jp z,L312
        jp L311
L312:
        call f_sense
        ld hl,(v_k)
        ld de,9
        or a
        sbc hl,de
        jp nz,L316
        jp L317
L316:
        ld hl,(v_k)
        ld de,13
        or a
        sbc hl,de
        jp nz,L314
L317:
        jp L315
L314:
        ld hl,(v_k)
        ld de,27
        or a
        sbc hl,de
        jp nz,L313
L315:
        ld hl,0
        ld (v_panel),hl
        jp L318
L313:
        ld hl,(v_k)
        ld a,h
        or l
        jp z,L319
        ld hl,(v_k)
        ld (v_command_c),hl
        call f_command
        ld a,h
        or l
        jp z,L320
        call f_draw
L320:
L319:
L318:
        ld hl,(v_sideup)
        ld a,h
        or l
        jp z,L321
        ld hl,(v_uy)
        ld de,151
        ex de,hl
        call r_less
        jp nc,L322
        ld hl,(v_uy)
        ld de,165
        call r_less
        jp nc,L322
        ld hl,(v_ux)
        ld de,8
        call r_div
        ld (v_paper),hl
        call f_draw
        jp L323
L322:
        ld hl,0
        ld (v_panel),hl
L323:
L321:
        ld hl,(v_tip)
        ld a,h
        or l
        jp z,L324
        ld hl,(v_was)
        ld a,h
        or l
        jp z,L325
        jp L324
L325:
        ld hl,(v_uy)
        ld de,128
        call r_less
        jp nc,L326
        ld hl,0
        ld (v_panel),hl
        jp L327
L326:
        ld hl,90
        ld de,(v_uy)
        add hl,de
        ld (v_click_n),hl
        call f_click
        ld hl,(v_uy)
        ld de,137
        ex de,hl
        call r_less
        jp nc,L328
        ld hl,(v_uy)
        ld de,152
        call r_less
        jp nc,L328
        ld hl,(v_ux)
        ld de,12
        call r_div
        ld (v_open_c),hl
        ld de,10
        call r_less
        jp nc,L329
        ld hl,(v_open_c)
        ld de,9
        or a
        sbc hl,de
        jp nz,L330
        ld hl,0
        ld (v_have),hl
L330:
        ld hl,(v_open_c)
        ld (v_tool),hl
        jp L331
L329:
        call c_command
        dw 77
L331:
        jp L332
L328:
        ld hl,(v_uy)
        ld de,165
        call r_less
        jp nc,L333
        ld hl,(v_uy)
        ld de,151
        ex de,hl
        call r_less
        jp nc,L333
        ld hl,(v_ux)
        ld de,8
        call r_div
        ld (v_ink),hl
        jp L334
L333:
        ld hl,(v_uy)
        ld de,165
        ex de,hl
        call r_less
        jp nc,L335
        ld hl,(v_uy)
        ld de,175
        call r_less
        jp nc,L335
        ld hl,(v_ux)
        ld de,4
        call r_div
        ld (v_button_c),hl
        ld hl,0
        ld (v_button_low),hl
        call f_button
        jp L336
L335:
        ld hl,(v_uy)
        ld de,174
        ex de,hl
        call r_less
        jp nc,L337
        ld hl,(v_uy)
        ld de,184
        call r_less
        jp nc,L337
        ld hl,(v_ux)
        ld de,4
        call r_div
        ld (v_button_c),hl
        ld hl,1
        ld (v_button_low),hl
        call f_button
L337:
L336:
L334:
L332:
        ld hl,(v_leave)
        ld a,h
        or l
        jp z,L339
        jp L338
L339:
        call f_draw
L338:
L327:
L324:
        jp L310
L311:
        ld hl,0
        ld (v_panel),hl
        call c_fresh
        dw 0,191
L340:
        ld hl,(v_tip)
        ld a,h
        or l
        jp z,L342
        jp L343
L342:
        ld hl,(v_side)
        ld a,h
        or l
        jp z,L341
L343:
        call f_sense
        jp L340
L341:
        ld hl,0
        ld (v_k),hl
        ld hl,0
        ld (v_sideup),hl
        ret
f_main:
        ld hl,0
        ld (v_ink),hl
        ld hl,15
        ld (v_paper),hl
        ld hl,1
        ld (v_size),hl
        ld hl,64
        ld (v_cx),hl
        ld hl,96
        ld (v_cy),hl
        ld hl,40
        ld (v_ux),hl
        ld hl,158
        ld (v_uy),hl
        ld hl,255
        ld (v_bow),hl
        ld hl,999
        ld (v_penx),hl
        ld hl,(v_first)
        ld a,h
        or l
        jp z,L344
        ld hl,0
        ld (v_main_i),hl
L345:
        ld hl,(v_main_i)
        ld de,16
        call r_less
        jp nc,L346
        ld hl,36832
        ld de,(v_main_i)
        add hl,de
        push hl
        ld hl,v_PALV0
        ld de,(v_main_i)
        add hl,de
        ld l,(hl)
        ld h,0
        ld a,l
        pop hl
        ld (hl),a
        ld hl,(v_main_i)
        inc hl
        ld (v_main_i),hl
        jp L345
L346:
        ld hl,36848
        push hl
        ld hl,0
        ld a,l
        pop hl
        ld (hl),a
        call c_wipe
        dw 15
L344:
        ld hl,36848
        ld l,(hl)
        ld h,0
        ld de,1
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld (v_glow),hl
        call f_shades
        call c_fresh
        dw 0,191
        call f_keep
        call f_pointer
        ld hl,(v_first)
        ld a,h
        or l
        jp z,L347
        call f_open
L347:
L348:
        ld hl,(v_leave)
        ld a,h
        or l
        jp z,L350
        jp L349
L350:
        call f_sense
        ld hl,(v_k)
        ld de,9
        or a
        sbc hl,de
        jp nz,L354
        jp L355
L354:
        ld hl,(v_k)
        ld de,13
        or a
        sbc hl,de
        jp nz,L352
L355:
        jp L353
L352:
        ld hl,(v_sideup)
        ld a,h
        or l
        jp z,L351
L353:
        call f_open
        jp L356
L351:
        ld hl,(v_k)
        ld a,h
        or l
        jp z,L357
        ld hl,(v_k)
        ld de,32
        or a
        sbc hl,de
        jp z,L357
        ld hl,(v_k)
        ld (v_command_c),hl
        call f_command
        ld a,h
        or l
        jp z,L358
        ld hl,0
        ld (v_k),hl
L358:
L357:
L356:
        ld hl,(v_tip)
        ld a,h
        or l
        jp z,L359
        ld hl,(v_was)
        ld a,h
        or l
        jp z,L360
        jp L359
L360:
        ld hl,(v_leave)
        ld a,h
        or l
        jp z,L361
        jp L359
L361:
        ld hl,255
        ld (v_bow),hl
        ld hl,(v_tool)
        ld a,h
        or l
        jp nz,L362
        call f_stroke
        jp L363
L362:
        ld hl,(v_tool)
        ld de,1
        or a
        sbc hl,de
        jp nz,L364
        call f_spray
        jp L365
L364:
        ld hl,(v_tool)
        ld de,8
        or a
        sbc hl,de
        jp nz,L366
        call f_words
        jp L367
L366:
        ld hl,(v_tool)
        ld de,9
        or a
        sbc hl,de
        jp nz,L368
        call f_cut
        jp L369
L368:
        ld hl,(v_tool)
        ld de,7
        or a
        sbc hl,de
        jp nz,L370
        call f_keep
        ld hl,(v_cx)
        ld (v_flood_x),hl
        ld hl,(v_cy)
        ld (v_flood_y),hl
        call f_flood
L371:
        ld hl,(v_tip)
        ld a,h
        or l
        jp z,L372
        call f_sense
        jp L371
L372:
        jp L373
L370:
        call f_drag
        ld a,h
        or l
        jp z,L374
        ld hl,(v_ink)
        ld (v_main_i),hl
        call f_keep
        ld hl,(v_ax)
        ld (v_shape_x0),hl
        ld hl,(v_ay)
        ld (v_shape_y0),hl
        ld hl,(v_ex)
        ld (v_shape_x1),hl
        ld hl,(v_ey)
        ld (v_shape_y1),hl
        call f_shape
L374:
L373:
L369:
L367:
L365:
L363:
L359:
        jp L348
L349:
        ld hl,36848
        push hl
        ld hl,(v_glow)
        ld a,l
        pop hl
        ld (hl),a
        ret
c_down: ld hl,f_down
        ld de,v_down_row
        ld bc,2
        jp r_const
c_pen: ld hl,f_pen
        ld de,v_pen_n
        ld bc,2
        jp r_const
c_rnd: ld hl,f_rnd
        ld de,v_rnd_n
        ld bc,2
        jp r_const
c_click: ld hl,f_click
        ld de,v_click_n
        ld bc,2
        jp r_const
c_fresh: ld hl,f_fresh
        ld de,v_fresh_y0
        ld bc,4
        jp r_const
c_wipe: ld hl,f_wipe
        ld de,v_wipe_c
        ld bc,2
        jp r_const
c_tiny: ld hl,f_tiny
        ld de,v_tiny_col
        ld bc,6
        jp r_const
c_at: ld hl,f_at
        ld de,v_at_x
        ld bc,4
        jp r_const
c_swatches: ld hl,f_swatches
        ld de,v_swatches_y
        ld bc,2
        jp r_const
c_ask: ld hl,f_ask
        ld de,v_ask_text
        ld bc,2
        jp r_const
c_sure: ld hl,f_sure
        ld de,v_sure_text
        ld bc,2
        jp r_const
c_command: ld hl,f_command
        ld de,v_command_c
        ld bc,2
        jp r_const
v_tinyfont:
        db 0,0,0,0,0,0,64,64,64,0,64,0
        db 160,160,0,0,0,0,160,224,160,224,160,0
        db 96,192,96,192,64,0,160,32,64,128,160,0
        db 64,160,64,160,96,0,64,64,0,0,0,0
        db 32,64,64,64,32,0,128,64,64,64,128,0
        db 0,160,64,160,0,0,0,64,224,64,0,0
        db 0,0,0,64,128,0,0,0,224,0,0,0
        db 0,0,0,0,64,0,32,32,64,128,128,0
        db 224,160,160,160,224,0,64,192,64,64,224,0
        db 224,32,224,128,224,0,224,32,96,32,224,0
        db 160,160,224,32,32,0,224,128,224,32,224,0
        db 224,128,224,160,224,0,224,32,32,64,64,0
        db 224,160,224,160,224,0,224,160,224,32,224,0
        db 0,64,0,64,0,0,0,64,0,64,128,0
        db 32,64,128,64,32,0,0,224,0,224,0,0
        db 128,64,32,64,128,0,224,32,96,0,64,0
        db 224,160,160,128,224,0,64,160,224,160,160,0
        db 192,160,192,160,192,0,96,128,128,128,96,0
        db 192,160,160,160,192,0,224,128,192,128,224,0
        db 224,128,192,128,128,0,96,128,160,160,96,0
        db 160,160,224,160,160,0,224,64,64,64,224,0
        db 32,32,32,160,64,0,160,160,192,160,160,0
        db 128,128,128,128,224,0,160,224,224,160,160,0
        db 192,160,160,160,160,0,64,160,160,160,64,0
        db 192,160,192,128,128,0,64,160,160,192,96,0
        db 192,160,192,160,160,0,96,128,64,32,192,0
        db 224,64,64,64,64,0,160,160,160,160,224,0
        db 160,160,160,160,64,0,160,160,224,224,160,0
        db 160,160,64,160,160,0,160,160,64,64,64,0
        db 224,32,64,128,224,0,96,64,64,64,96,0
        db 128,128,64,32,32,0,192,64,64,64,192,0
        db 64,160,0,0,0,0,0,0,0,0,224,0
v_PALV0:
        db 0,21,42,2,8,27,36,58,32,48,56,60
        db 12,15,35,63
v_sines:
        dw 0,12,24,36,45,53,59,63,64,63,59,53
        dw 45,36,24,12,0,65524,65512,65500,65491,65483,65477,65473
        dw 65472,65473,65477,65483,65491,65500,65512,65524
v_roots:
        db 64,64,64,64,64,64,64,64,63,63,63,63
        db 63,63,62,62,62,62,61,61,61,60,60,60
        db 59,59,58,58,58,57,57,56,55,55,54,54
        db 53,52,51,51,50,49,48,47,46,46,44,43
        db 42,41,40,39,37,36,34,33,31,29,27,25
        db 22,19,16,11
v_round:
        db 0,1,1,1,0,0,1,2,2,2,2,2
        db 1,0,1,2,3,3,3,4,4,4,4,4
        db 3,3,3,2,1
v_names:
        dw s0,s1,s2,s3,s4,s5,s6,s7,s8,s9
v_hints:
        dw s10,s11,s12,s13,s14,s13,s14,s15,s16,s17
v_mixes:
        dw s18,s19,s20,s21,s22
v_pots:
        dw s42,s43,s44
v_weigh:
        db 16,4,1
v_lines:
        dw s49,s50,s51,s52,s53,s50,s54,s55,s56,s57,s58,s59
        dw s60,s61,s62,s63,s64,s65,s66,s67,s50,s68,s69,s70
        dw s71,s50,s72,s73
s0: db 80,69,78,0
s1: db 83,80,82,65,89,0
s2: db 76,73,78,69,0
s3: db 66,79,88,0
s4: db 66,76,79,67,75,0
s5: db 79,86,65,76,0
s6: db 68,73,83,67,0
s7: db 70,73,76,76,0
s8: db 76,69,84,84,69,82,83,0
s9: db 67,85,84,0
s10: db 72,79,76,68,32,84,72,69,32,66,85,84,84,79,78,32,65,78,68,32,68,82,65,87,0
s11: db 72,79,76,68,32,73,84,44,32,65,78,68,32,83,84,65,89,32,65,87,72,73,76,69,0
s12: db 72,79,76,68,44,32,77,79,86,69,44,32,76,69,84,32,71,79,0
s13: db 70,82,79,77,32,67,79,82,78,69,82,32,84,79,32,67,79,82,78,69,82,0
s14: db 70,82,79,77,32,67,79,82,78,69,82,32,84,79,32,67,79,82,78,69,82,44,32,70,73,76,76,69,68,0
s15: db 76,69,65,75,83,32,84,72,82,79,85,71,72,32,69,86,69,82,89,32,72,79,76,69,0
s16: db 80,79,73,78,84,44,32,84,89,80,69,44,32,69,83,67,0
s17: db 67,85,84,32,79,78,69,32,79,85,84,44,32,84,72,69,78,32,83,84,65,77,80,32,73,84,0
s18: db 73,78,75,0
s19: db 51,43,49,0
s20: db 50,43,50,0
s21: db 49,43,51,0
s22: db 82,65,73,78,66,79,87,0
s23: db 73,0
s24: db 80,0
s25: db 83,73,90,69,0
s26: db 77,73,88,0
s27: db 60,62,0
s28: db 94,86,0
s29: db 77,73,82,82,79,82,0
s30: db 71,76,79,87,0
s31: db 90,79,79,77,0
s32: db 85,78,68,79,0
s33: db 67,79,76,79,85,82,83,0
s34: db 83,65,86,69,0
s35: db 76,79,65,68,0
s36: db 78,69,87,0
s37: db 72,69,76,80,0
s38: db 81,85,73,84,0
s39: db 83,65,86,69,46,32,78,65,77,69,58,32,0
s40: db 76,79,65,68,46,32,78,65,77,69,58,32,0
s41: db 76,69,65,86,69,32,84,72,69,32,83,84,85,68,73,79,63,32,89,32,78,0
s42: db 82,69,68,0
s43: db 71,82,69,69,78,0
s44: db 66,76,85,69,0
s45: db 67,79,76,79,85,82,0
s46: db 65,83,32,78,69,87,0
s47: db 68,79,78,69,0
s48: db 57,32,84,79,32,49,52,32,71,79,32,82,79,85,78,68,32,87,73,84,72,32,71,76,79,87,0
s49: db 65,85,82,79,82,65,32,83,84,85,68,73,79,0
s50: db 0
s51: db 67,85,82,83,79,82,32,75,69,89,83,32,32,77,79,86,69,32,84,72,69,32,67,82,79,83,83,0
s52: db 83,80,65,67,69,32,32,32,32,32,32,32,32,68,82,65,87,0
s53: db 84,65,66,32,32,32,32,32,32,32,32,32,32,84,72,69,32,80,65,78,69,76,0
s54: db 68,32,83,32,76,32,32,32,32,32,32,32,32,80,69,78,32,83,80,82,65,89,32,76,73,78,69,0
s55: db 66,32,75,32,32,32,32,32,32,32,32,32,32,66,79,88,44,32,70,73,76,76,69,68,32,66,76,79,67,75,0
s56: db 79,32,74,32,32,32,32,32,32,32,32,32,32,79,86,65,76,44,32,70,73,76,76,69,68,32,68,73,83,67,0
s57: db 70,32,84,32,67,32,32,32,32,32,32,32,32,70,73,76,76,32,76,69,84,84,69,82,83,32,67,85,84,0
s58: db 49,32,84,79,32,53,32,32,32,32,32,32,32,83,73,90,69,0
s59: db 44,32,46,32,32,32,32,32,32,32,32,32,32,79,84,72,69,82,32,73,78,75,0
s60: db 80,32,32,32,32,32,32,32,32,32,32,32,32,83,87,65,80,32,73,78,75,32,65,78,68,32,80,65,80,69,82,0
s61: db 88,32,32,32,32,32,32,32,32,32,32,32,32,77,73,88,58,32,51,43,49,32,50,43,50,32,49,43,51,0
s62: db 77,32,32,32,32,32,32,32,32,32,32,32,32,77,73,82,82,79,82,0
s63: db 90,32,32,32,32,32,32,32,32,32,32,32,32,77,65,71,78,73,70,89,73,78,71,32,71,76,65,83,83,0
s64: db 71,32,32,32,32,32,32,32,32,32,32,32,32,71,76,79,87,0
s65: db 85,32,32,32,32,32,32,32,32,32,32,32,32,85,78,68,79,44,32,65,78,68,32,66,65,67,75,0
s66: db 78,32,32,32,32,32,32,32,32,32,32,32,32,78,69,87,32,83,72,69,69,84,0
s67: db 69,83,67,32,32,32,32,32,32,32,32,32,32,83,84,79,80,32,84,72,73,83,0
s68: db 87,73,84,72,32,84,72,69,32,76,73,71,72,84,32,80,69,78,58,32,80,82,69,83,83,32,84,79,0
s69: db 68,82,65,87,46,32,84,72,69,32,66,85,84,84,79,78,32,79,78,32,84,72,69,32,83,73,68,69,0
s70: db 73,83,32,84,72,69,32,80,65,78,69,76,44,32,65,78,68,32,73,78,32,84,72,69,32,80,65,78,69,76,0
s71: db 73,84,32,80,73,67,75,83,32,84,72,69,32,80,65,80,69,82,46,0
s72: db 65,32,80,73,67,84,85,82,69,32,83,72,79,87,83,32,73,84,83,69,76,70,46,32,77,79,68,69,32,51,58,0
s73: db 76,79,65,68,32,60,78,65,77,69,62,32,67,79,68,69,58,67,65,76,76,32,38,56,70,56,48,0
