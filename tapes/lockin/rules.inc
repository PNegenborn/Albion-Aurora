; Made by tools/penny.js from lockin.pen. Do not edit.
v_tiles_set equ 61568
v_pal_n equ 61570
v_pal_c equ 61572
v_put_row equ 61574
v_put_col equ 61576
v_put_tile equ 61578
v_pic_row equ 61580
v_pic_col equ 61582
v_pic_id equ 61584
v_print_row equ 61586
v_print_col equ 61588
v_print_text equ 61590
v_fill_row equ 61592
v_fill_col equ 61594
v_fill_w equ 61596
v_fill_h equ 61598
v_fill_tile equ 61600
v_rnd_n equ 61602
v_sfx_n equ 61604
v_tune_n equ 61606
v_light_mask equ 61608
v_rest_r equ 61610
v_rest_pos equ 61612
v_fine_r equ 61614
v_fine_pos equ 61616
v_wait_n equ 61618
v_waitkey_w equ 61620
v_say_text equ 61622
v_help_text equ 61624
v_digit_row equ 61626
v_digit_col equ 61628
v_digit_n equ 61630
v_cash_row equ 61632
v_cash_col equ 61634
v_cash_p equ 61636
v_pay_p equ 61638
v_step_n equ 61640
v_step_on equ 61642
v_ladder_n equ 61644
v_square_i equ 61646
v_square_on equ 61648
v_squares_on equ 61650
v_home_r equ 61652
v_still_r equ 61654
v_nudge_r equ 61656
v_on_r equ 61658
v_offer_blink equ 61660
v_bulbs_row equ 61662
v_bulbs_col equ 61664
v_bulbs_n equ 61666
v_bulbs_down equ 61668
v_paper_c equ 61670
v_flash_n equ 61672
v_flash_two equ 61674
v_climb_n equ 61676
v_page_text equ 61678
v_ink equ 61680
v_tuneon equ 61682
v_bank equ 61684
v_slate equ 61686
v_won equ 61688
v_nudges equ 61690
v_wt equ 61692
v_level equ 61694
v_keys equ 61696
v_pints equ 61698
v_bells equ 61700
v_held_last equ 61702
v_plays equ 61704
v_spr equ 61706
v_held equ 61722
v_stop equ 61725
v_moved equ 61728
v_ph equ 61731
v_tm equ 61734
v_rp equ 61737
v_waitkey_k equ 61743
v_cash_u equ 61745
v_ladder_i equ 61747
v_square_row equ 61749
v_square_col equ 61751
v_squares_i equ 61753
v_letters_i equ 61755
v_letters_c equ 61757
v_marks_i equ 61759
v_spin_r equ 61761
v_spin_busy equ 61763
v_spin_turn equ 61765
v_spin_t equ 61767
v_spin_n equ 61769
v_nudge_i equ 61771
v_nudge_p equ 61773
v_eval_a equ 61775
v_eval_b equ 61777
v_holds_r equ 61779
v_offer_r equ 61781
v_bulbs_i equ 61783
v_flash_i equ 61785
v_flash_r equ 61787
v_climb_k equ 61789
v_climb_i equ 61791
v_climb_up equ 61793
v_jackpot_i equ 61795
v_darts_p equ 61797
v_darts_d equ 61799
v_darts_i equ 61801
v_darts_k equ 61803
v_bv equ 61805
v_barrels_i equ 61808
v_barrels_j equ 61810
v_barrels_k equ 61812
v_lockin_at equ 61814
v_lockin_pot equ 61816
v_lockin_k equ 61818
v_lockin_n equ 61820
v_lockin_i equ 61822
v_collect_r equ 61824
v_collect_s equ 61826
v_settle_w equ 61828
v_nudging_k equ 61830
v_nudging_w equ 61832
v_play_w equ 61834
v_play_r equ 61836
v_play_used equ 61838
v_play_k equ 61840
v_play_t equ 61842
v_play_pair equ 61844
v_cabinet_i equ 61846
v_title_k equ 61848
v_main_k equ 61850
v_main_i equ 61852
v_main_can equ 61854
f_wait:
L1:
        ld hl,(v_wait_n)
        ld de,0
        ex de,hl
        call r_less
        jp nc,L2
        call f_frame
        ld hl,(v_wait_n)
        dec hl
        ld (v_wait_n),hl
        jp L1
L2:
        ret
f_waitkey:
        ld hl,0
        ld (v_waitkey_k),hl
        ld hl,(v_waitkey_w)
        ld (v_wt),hl
L3:
        ld hl,(v_waitkey_k)
        ld a,h
        or l
        jp z,L5
        jp L4
L5:
        call f_frame
        call f_key
        ld (v_waitkey_k),hl
        jp L3
L4:
        ld hl,0
        ld (v_wt),hl
        ld hl,(v_waitkey_k)
        ld de,96
        ex de,hl
        call r_less
        jp nc,L6
        ld hl,(v_waitkey_k)
        ld de,32
        or a
        sbc hl,de
        ld (v_waitkey_k),hl
L6:
        ld hl,(v_waitkey_k)
        ret
f_say:
        call c_fill
        dw 20,0,24,1,0
        ld hl,0
        ld (v_ink),hl
        ld hl,20
        ld (v_print_row),hl
        ld hl,1
        ld (v_print_col),hl
        ld hl,(v_say_text)
        ld (v_print_text),hl
        call f_print
        ret
f_help:
        call c_fill
        dw 22,0,24,1,0
        ld hl,0
        ld (v_ink),hl
        ld hl,22
        ld (v_print_row),hl
        ld hl,1
        ld (v_print_col),hl
        ld hl,(v_help_text)
        ld (v_print_text),hl
        call f_print
        ret
f_digit:
        ld hl,(v_digit_row)
        ld (v_put_row),hl
        ld hl,(v_digit_col)
        ld (v_put_col),hl
        ld hl,17
        ld de,(v_digit_n)
        add hl,de
        ld (v_put_tile),hl
        call f_put
        ret
f_cash:
        ld hl,(v_cash_p)
        ld de,100
        call r_div
        ld (v_cash_u),hl
        ld hl,(v_cash_p)
        ld de,100
        call r_mod
        ld (v_cash_p),hl
        ld hl,(v_cash_row)
        ld (v_put_row),hl
        ld hl,(v_cash_col)
        ld (v_put_col),hl
        ld hl,4
        ld (v_put_tile),hl
        call f_put
        ld hl,(v_cash_u)
        ld de,9
        ex de,hl
        call r_less
        jp nc,L7
        ld hl,(v_cash_row)
        ld (v_digit_row),hl
        ld hl,(v_cash_col)
        inc hl
        ld (v_digit_col),hl
        ld hl,(v_cash_u)
        ld de,10
        call r_div
        ld (v_digit_n),hl
        call f_digit
        jp L8
L7:
        ld hl,(v_cash_row)
        ld (v_put_row),hl
        ld hl,(v_cash_col)
        inc hl
        ld (v_put_col),hl
        ld hl,0
        ld (v_put_tile),hl
        call f_put
L8:
        ld hl,(v_cash_row)
        ld (v_digit_row),hl
        ld hl,(v_cash_col)
        inc hl
        inc hl
        ld (v_digit_col),hl
        ld hl,(v_cash_u)
        ld de,10
        call r_mod
        ld (v_digit_n),hl
        call f_digit
        ld hl,(v_cash_row)
        ld (v_put_row),hl
        ld hl,(v_cash_col)
        inc hl
        inc hl
        inc hl
        ld (v_put_col),hl
        ld hl,15
        ld (v_put_tile),hl
        call f_put
        ld hl,(v_cash_row)
        ld (v_digit_row),hl
        ld hl,(v_cash_col)
        ld de,4
        add hl,de
        ld (v_digit_col),hl
        ld hl,(v_cash_p)
        ld de,10
        call r_div
        ld (v_digit_n),hl
        call f_digit
        ld hl,(v_cash_row)
        ld (v_digit_row),hl
        ld hl,(v_cash_col)
        ld de,5
        add hl,de
        ld (v_digit_col),hl
        ld hl,(v_cash_p)
        ld de,10
        call r_mod
        ld (v_digit_n),hl
        call f_digit
        ret
f_purse:
        ld hl,0
        ld (v_ink),hl
        call c_print
        dw 21,1,s0
        ld hl,21
        ld (v_cash_row),hl
        ld hl,6
        ld (v_cash_col),hl
        ld hl,(v_bank)
        ld (v_cash_p),hl
        call f_cash
        call c_print
        dw 21,14,s1
        ld hl,(v_slate)
        ld de,9
        ex de,hl
        call r_less
        jp nc,L9
        ld hl,21
        ld (v_digit_row),hl
        ld hl,20
        ld (v_digit_col),hl
        ld hl,(v_slate)
        ld de,10
        call r_div
        ld de,10
        call r_mod
        ld (v_digit_n),hl
        call f_digit
L9:
        ld hl,21
        ld (v_digit_row),hl
        ld hl,21
        ld (v_digit_col),hl
        ld hl,(v_slate)
        ld de,10
        call r_mod
        ld (v_digit_n),hl
        call f_digit
        ret
f_pay:
L10:
        ld hl,(v_pay_p)
        ld de,0
        ex de,hl
        call r_less
        jp nc,L11
        ld hl,(v_bank)
        ld de,20
        add hl,de
        ld (v_bank),hl
        ld hl,(v_pay_p)
        ld de,20
        or a
        sbc hl,de
        ld (v_pay_p),hl
        call f_purse
        call c_sfx
        dw 7
        call c_wait
        dw 3
        jp L10
L11:
        ld hl,(v_bank)
        ld de,30000
        ex de,hl
        call r_less
        jp nc,L12
        ld hl,30000
        ld (v_bank),hl
L12:
        ret
f_step:
        ld hl,1
        ld de,(v_step_on)
        add hl,de
        ld (v_ink),hl
        ld hl,18
        push hl
        ld hl,(v_step_n)
        add hl,hl
        ex de,hl
        pop hl
        or a
        sbc hl,de
        ld (v_print_row),hl
        ld hl,25
        ld (v_print_col),hl
        ld hl,(v_step_n)
        add hl,hl
        ld de,v_steps
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld (v_print_text),hl
        call f_print
        ld hl,19
        push hl
        ld hl,(v_step_n)
        add hl,hl
        ex de,hl
        pop hl
        or a
        sbc hl,de
        ld (v_fill_row),hl
        ld hl,25
        ld (v_fill_col),hl
        ld hl,7
        ld (v_fill_w),hl
        ld hl,1
        ld (v_fill_h),hl
        ld hl,230
        ld de,(v_step_on)
        add hl,de
        ld (v_fill_tile),hl
        call f_fill
        ld hl,0
        ld (v_ink),hl
        ret
f_ladder:
        ld hl,0
        ld (v_ladder_i),hl
L13:
        ld hl,(v_ladder_i)
        ld de,9
        call r_less
        jp nc,L14
        ld hl,(v_ladder_i)
        ld (v_step_n),hl
        ld hl,(v_ladder_i)
        ld de,(v_ladder_n)
        or a
        sbc hl,de
        jp nz,L15
        ld hl,1
        jr L16
L15:
        ld hl,0
L16:
        ld (v_step_on),hl
        call f_step
        ld hl,(v_ladder_i)
        inc hl
        ld (v_ladder_i),hl
        jp L13
L14:
        ret
f_square:
        ld hl,0
        ld (v_square_row),hl
        ld hl,(v_square_i)
        ld de,8
        call r_less
        jp nc,L17
        ld hl,(v_square_i)
        ld de,3
        call r_mul
        ld (v_square_col),hl
        jp L18
L17:
        ld hl,(v_square_i)
        ld de,8
        or a
        sbc hl,de
        jp nz,L19
        ld hl,3
        ld (v_square_row),hl
        ld hl,21
        ld (v_square_col),hl
        jp L20
L19:
        ld hl,(v_square_i)
        ld de,17
        call r_less
        jp nc,L21
        ld hl,6
        ld (v_square_row),hl
        ld hl,16
        ld de,(v_square_i)
        or a
        sbc hl,de
        ld de,3
        call r_mul
        ld (v_square_col),hl
        jp L22
L21:
        ld hl,3
        ld (v_square_row),hl
        ld hl,0
        ld (v_square_col),hl
L22:
L20:
L18:
        ld hl,1
        ld de,(v_square_on)
        add hl,de
        ld (v_ink),hl
        ld hl,(v_square_on)
        ld a,h
        or l
        jp z,L24
        jp L23
L24:
        ld hl,(v_square_i)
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
        ld hl,3
        ld (v_ink),hl
L23:
        ld hl,(v_square_i)
        add hl,hl
        ld de,v_worth
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld de,1
        or a
        sbc hl,de
        jp nz,L25
        ld hl,(v_square_row)
        ld (v_fill_row),hl
        ld hl,(v_square_col)
        ld (v_fill_col),hl
        ld hl,3
        ld (v_fill_w),hl
        ld hl,1
        ld (v_fill_h),hl
        ld hl,229
        ld (v_fill_tile),hl
        call f_fill
        jp L26
L25:
        ld hl,(v_square_row)
        ld (v_fill_row),hl
        ld hl,(v_square_col)
        ld (v_fill_col),hl
        ld hl,3
        ld (v_fill_w),hl
        ld hl,1
        ld (v_fill_h),hl
        ld hl,230
        ld de,(v_square_on)
        add hl,de
        ld (v_fill_tile),hl
        call f_fill
L26:
        ld hl,(v_square_row)
        inc hl
        ld (v_print_row),hl
        ld hl,(v_square_col)
        ld (v_print_col),hl
        ld hl,(v_square_i)
        add hl,hl
        ld de,v_names
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld (v_print_text),hl
        call f_print
        ld hl,0
        ld (v_ink),hl
        ret
f_squares:
        ld hl,0
        ld (v_squares_i),hl
L27:
        ld hl,(v_squares_i)
        ld de,18
        call r_less
        jp nc,L28
        ld hl,(v_squares_i)
        ld (v_square_i),hl
        ld hl,(v_squares_on)
        ld (v_square_on),hl
        call f_square
        ld hl,(v_squares_i)
        inc hl
        ld (v_squares_i),hl
        jp L27
L28:
        ret
f_letters:
        ld hl,0
        ld (v_letters_i),hl
L29:
        ld hl,(v_letters_i)
        ld de,6
        call r_less
        jp nc,L30
        ld hl,4
        push hl
        ld hl,(v_letters_i)
        add hl,hl
        ex de,hl
        pop hl
        add hl,de
        ld (v_letters_c),hl
        ld hl,(v_letters_i)
        ld de,3
        ex de,hl
        call r_less
        jp nc,L31
        ld hl,(v_letters_c)
        inc hl
        inc hl
        ld (v_letters_c),hl
L31:
        ld hl,2
        ld (v_pic_row),hl
        ld hl,(v_letters_c)
        ld (v_pic_col),hl
        ld hl,8
        push hl
        ld hl,(v_letters_i)
        add hl,hl
        ex de,hl
        pop hl
        add hl,de
        push hl
        ld hl,(v_letters_i)
        ld de,(v_keys)
        call r_less
        jp nc,L32
        ld hl,1
        jr L33
L32:
        ld hl,0
L33:
        ex de,hl
        pop hl
        add hl,de
        ld (v_pic_id),hl
        call f_pic
        ld hl,(v_letters_i)
        inc hl
        ld (v_letters_i),hl
        jp L29
L30:
        call c_put
        dw 2,13,0
        ld hl,3
        ld (v_fill_row),hl
        ld hl,12
        ld (v_fill_col),hl
        ld hl,2
        ld (v_fill_w),hl
        ld hl,1
        ld (v_fill_h),hl
        ld hl,230
        push hl
        ld hl,(v_keys)
        ld de,6
        or a
        sbc hl,de
        jp nz,L34
        ld hl,1
        jr L35
L34:
        ld hl,0
L35:
        ex de,hl
        pop hl
        add hl,de
        ld (v_fill_tile),hl
        call f_fill
        ret
f_top:
        call c_fill
        dw 2,3,18,4,0
        call f_letters
        call c_print
        dw 5,5,s19
        ret
f_marks:
        ld hl,0
        ld (v_marks_i),hl
L36:
        ld hl,(v_marks_i)
        ld de,4
        call r_less
        jp nc,L37
        ld hl,10
        ld (v_put_row),hl
        ld hl,20
        ld de,(v_marks_i)
        add hl,de
        ld (v_put_col),hl
        ld hl,230
        push hl
        ld hl,(v_marks_i)
        ld de,(v_pints)
        call r_less
        jp nc,L38
        ld hl,1
        jr L39
L38:
        ld hl,0
L39:
        ex de,hl
        pop hl
        add hl,de
        ld (v_put_tile),hl
        call f_put
        ld hl,13
        ld (v_put_row),hl
        ld hl,20
        ld de,(v_marks_i)
        add hl,de
        ld (v_put_col),hl
        ld hl,230
        push hl
        ld hl,(v_marks_i)
        ld de,(v_bells)
        call r_less
        jp nc,L40
        ld hl,1
        jr L41
L40:
        ld hl,0
L41:
        ex de,hl
        pop hl
        add hl,de
        ld (v_put_tile),hl
        call f_put
        ld hl,(v_marks_i)
        inc hl
        ld (v_marks_i),hl
        jp L36
L37:
        ret
f_home:
        ld hl,(v_home_r)
        ld de,v_stop
        add hl,de
        ld l,(hl)
        ld h,0
        ld de,32
        call r_mul
        ld de,16
        or a
        sbc hl,de
        ld de,511
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ret
f_still:
        ld hl,(v_still_r)
        push hl
        ld hl,(v_still_r)
        ld (v_home_r),hl
        call f_home
        push hl
        pop hl
        ld (v_rest_pos),hl
        pop hl
        ld (v_rest_r),hl
        call f_rest
        ret
f_spin:
        ld hl,1
        ld (v_spin_busy),hl
        ld hl,0
        ld (v_spin_turn),hl
        ld hl,0
        ld (v_spin_t),hl
        ld hl,0
        ld (v_spin_n),hl
        ld hl,0
        ld (v_spin_r),hl
L42:
        ld hl,(v_spin_r)
        ld de,3
        call r_less
        jp nc,L43
        ld hl,(v_spin_r)
        ld de,v_held
        add hl,de
        ld l,(hl)
        ld h,0
        ld a,h
        or l
        jp z,L46
        jp L44
L46:
        ld hl,1
        jr L45
L44:
        ld hl,0
L45:
        push hl
        ld hl,(v_spin_r)
        ld de,v_moved
        add hl,de
        pop de
        ld (hl),e
        ld hl,(v_spin_r)
        ld de,v_held
        add hl,de
        ld l,(hl)
        ld h,0
        ld a,h
        or l
        jp z,L47
        ld hl,(v_spin_r)
        ld de,v_ph
        add hl,de
        ld de,0
        ld (hl),e
        jp L48
L47:
        ld hl,(v_spin_r)
        ld de,v_ph
        add hl,de
        ld de,1
        ld (hl),e
        ld hl,(v_spin_n)
        ld de,6
        call r_mul
        push hl
        ld hl,(v_spin_r)
        ld de,v_tm
        add hl,de
        pop de
        ld (hl),e
        ld hl,(v_spin_n)
        inc hl
        ld (v_spin_n),hl
        ld hl,(v_spin_r)
        ld (v_home_r),hl
        call f_home
        push hl
        ld hl,(v_spin_r)
        add hl,hl
        ld de,v_rp
        add hl,de
        pop de
        ld (hl),e
        inc hl
        ld (hl),d
L48:
        ld hl,(v_spin_r)
        inc hl
        ld (v_spin_r),hl
        jp L42
L43:
L49:
        ld hl,(v_spin_busy)
        ld a,h
        or l
        jp z,L50
        call f_frame
        ld hl,0
        ld (v_spin_busy),hl
        ld hl,(v_spin_t)
        inc hl
        ld (v_spin_t),hl
L51:
        ld hl,(v_spin_turn)
        ld de,3
        call r_less
        jp nc,L52
        ld hl,(v_spin_turn)
        ld de,v_held
        add hl,de
        ld l,(hl)
        ld h,0
        ld a,h
        or l
        jp z,L52
        ld hl,(v_spin_turn)
        inc hl
        ld (v_spin_turn),hl
        jp L51
L52:
        ld hl,0
        ld (v_spin_r),hl
L53:
        ld hl,(v_spin_r)
        ld de,3
        call r_less
        jp nc,L54
        ld hl,(v_spin_r)
        ld de,v_ph
        add hl,de
        ld l,(hl)
        ld h,0
        ld a,h
        or l
        jp z,L55
        ld hl,1
        ld (v_spin_busy),hl
        ld hl,(v_spin_r)
        ld de,v_ph
        add hl,de
        ld l,(hl)
        ld h,0
        ld (v_spin_n),hl
        ld de,1
        or a
        sbc hl,de
        jp nz,L56
        ld hl,(v_spin_r)
        ld de,v_tm
        add hl,de
        ld l,(hl)
        ld h,0
        ld a,h
        or l
        jp z,L57
        ld hl,(v_spin_r)
        ld de,v_tm
        add hl,de
        ld l,(hl)
        ld h,0
        dec hl
        push hl
        ld hl,(v_spin_r)
        ld de,v_tm
        add hl,de
        pop de
        ld (hl),e
        jp L58
L57:
        ld hl,(v_spin_r)
        ld de,v_ph
        add hl,de
        ld de,2
        ld (hl),e
L58:
L56:
        ld hl,(v_spin_n)
        ld de,2
        or a
        sbc hl,de
        jp nz,L59
        ld hl,(v_spin_r)
        ld (v_fine_r),hl
        ld hl,(v_spin_r)
        add hl,hl
        ld de,v_rp
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        push hl
        ld hl,(v_spin_r)
        ld de,v_tm
        add hl,de
        ld l,(hl)
        ld h,0
        ld de,v_lift
        add hl,de
        ld l,(hl)
        ld h,0
        ex de,hl
        pop hl
        add hl,de
        ld de,511
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld (v_fine_pos),hl
        call f_fine
        ld hl,(v_spin_r)
        ld de,v_tm
        add hl,de
        ld l,(hl)
        ld h,0
        inc hl
        push hl
        ld hl,(v_spin_r)
        ld de,v_tm
        add hl,de
        pop de
        ld (hl),e
        ld hl,(v_spin_r)
        ld de,v_tm
        add hl,de
        ld l,(hl)
        ld h,0
        ld de,6
        or a
        sbc hl,de
        jp nz,L60
        ld hl,(v_spin_r)
        ld de,v_ph
        add hl,de
        ld de,3
        ld (hl),e
L60:
L59:
        ld hl,(v_spin_n)
        ld de,3
        or a
        sbc hl,de
        jp nz,L61
        ld hl,(v_spin_turn)
        ld de,(v_spin_r)
        or a
        sbc hl,de
        jp nz,L62
        ld hl,(v_spin_t)
        ld de,34
        ex de,hl
        call r_less
        jp nc,L62
        call c_rnd
        dw 16
        push hl
        ld hl,(v_spin_r)
        ld de,v_stop
        add hl,de
        pop de
        ld (hl),e
        ld hl,(v_spin_r)
        ld (v_home_r),hl
        call f_home
        ld de,80
        add hl,de
        ld de,511
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        push hl
        ld hl,(v_spin_r)
        add hl,hl
        ld de,v_rp
        add hl,de
        pop de
        ld (hl),e
        inc hl
        ld (hl),d
        ld hl,(v_spin_r)
        ld de,v_tm
        add hl,de
        ld de,10
        ld (hl),e
        ld hl,(v_spin_r)
        ld de,v_ph
        add hl,de
        ld de,4
        ld (hl),e
L62:
        ld hl,(v_spin_r)
        add hl,hl
        ld de,v_rp
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld de,8
        or a
        sbc hl,de
        ld de,511
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        push hl
        ld hl,(v_spin_r)
        add hl,hl
        ld de,v_rp
        add hl,de
        pop de
        ld (hl),e
        inc hl
        ld (hl),d
        ld hl,(v_spin_r)
        ld de,v_ph
        add hl,de
        ld l,(hl)
        ld h,0
        ld de,4
        or a
        sbc hl,de
        jp nz,L63
        ld hl,(v_spin_r)
        ld de,v_tm
        add hl,de
        ld l,(hl)
        ld h,0
        dec hl
        push hl
        ld hl,(v_spin_r)
        ld de,v_tm
        add hl,de
        pop de
        ld (hl),e
L63:
        ld hl,(v_spin_r)
        ld (v_rest_r),hl
        ld hl,(v_spin_r)
        add hl,hl
        ld de,v_rp
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld (v_rest_pos),hl
        call f_rest
L61:
        ld hl,(v_spin_n)
        ld de,4
        or a
        sbc hl,de
        jp nz,L64
        ld hl,(v_spin_r)
        add hl,hl
        ld de,v_rp
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld de,8
        or a
        sbc hl,de
        ld de,511
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        push hl
        ld hl,(v_spin_r)
        add hl,hl
        ld de,v_rp
        add hl,de
        pop de
        ld (hl),e
        inc hl
        ld (hl),d
        ld hl,(v_spin_r)
        ld (v_rest_r),hl
        ld hl,(v_spin_r)
        add hl,hl
        ld de,v_rp
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld (v_rest_pos),hl
        call f_rest
        ld hl,(v_spin_r)
        ld de,v_tm
        add hl,de
        ld l,(hl)
        ld h,0
        dec hl
        push hl
        ld hl,(v_spin_r)
        ld de,v_tm
        add hl,de
        pop de
        ld (hl),e
        ld hl,(v_spin_r)
        ld de,v_tm
        add hl,de
        ld l,(hl)
        ld h,0
        ld a,h
        or l
        jp z,L66
        jp L65
L66:
        ld hl,(v_spin_r)
        ld de,v_ph
        add hl,de
        ld de,5
        ld (hl),e
        call c_sfx
        dw 1
L65:
L64:
        ld hl,(v_spin_n)
        ld de,5
        or a
        sbc hl,de
        jp nz,L67
        ld hl,(v_spin_r)
        ld (v_fine_r),hl
        ld hl,(v_spin_r)
        add hl,hl
        ld de,v_rp
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld de,16
        add hl,de
        push hl
        ld hl,(v_spin_r)
        ld de,v_tm
        add hl,de
        ld l,(hl)
        ld h,0
        ld de,v_shake
        add hl,de
        ld l,(hl)
        ld h,0
        ex de,hl
        pop hl
        or a
        sbc hl,de
        ld de,511
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld (v_fine_pos),hl
        call f_fine
        ld hl,(v_spin_r)
        ld de,v_tm
        add hl,de
        ld l,(hl)
        ld h,0
        inc hl
        push hl
        ld hl,(v_spin_r)
        ld de,v_tm
        add hl,de
        pop de
        ld (hl),e
        ld hl,(v_spin_r)
        ld de,v_tm
        add hl,de
        ld l,(hl)
        ld h,0
        ld de,18
        or a
        sbc hl,de
        jp nz,L68
        ld hl,(v_spin_r)
        ld (v_still_r),hl
        call f_still
        ld hl,(v_spin_r)
        ld de,v_ph
        add hl,de
        ld de,0
        ld (hl),e
        ld hl,(v_spin_turn)
        inc hl
        ld (v_spin_turn),hl
L68:
L67:
L55:
        ld hl,(v_spin_r)
        inc hl
        ld (v_spin_r),hl
        jp L53
L54:
        ld hl,(v_spin_t)
        ld de,6
        call r_mod
        ld a,h
        or l
        jp nz,L69
        ld hl,2
        ld de,v_ph
        add hl,de
        ld l,(hl)
        ld h,0
        ld de,3
        or a
        sbc hl,de
        jp nz,L69
        call c_sfx
        dw 0
L69:
        jp L49
L50:
        ret
f_nudge:
        ld hl,(v_nudge_r)
        ld (v_home_r),hl
        call f_home
        ld (v_nudge_p),hl
        call c_sfx
        dw 3
        ld hl,1
        ld (v_nudge_i),hl
L70:
        ld hl,(v_nudge_i)
        ld de,9
        call r_less
        jp nc,L71
        call f_frame
        ld hl,(v_nudge_r)
        ld (v_fine_r),hl
        ld hl,(v_nudge_p)
        push hl
        ld hl,(v_nudge_i)
        add hl,hl
        add hl,hl
        ex de,hl
        pop hl
        or a
        sbc hl,de
        ld de,511
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld (v_fine_pos),hl
        call f_fine
        ld hl,(v_nudge_i)
        inc hl
        ld (v_nudge_i),hl
        jp L70
L71:
        ld hl,(v_nudge_r)
        ld de,v_stop
        add hl,de
        ld l,(hl)
        ld h,0
        dec hl
        ld de,15
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        push hl
        ld hl,(v_nudge_r)
        ld de,v_stop
        add hl,de
        pop de
        ld (hl),e
        ld hl,(v_nudge_r)
        ld (v_home_r),hl
        call f_home
        ld (v_nudge_p),hl
        call c_sfx
        dw 1
        ld hl,2
        ld (v_nudge_i),hl
L72:
        ld hl,(v_nudge_i)
        ld de,18
        call r_less
        jp nc,L73
        call f_frame
        ld hl,(v_nudge_r)
        ld (v_fine_r),hl
        ld hl,(v_nudge_p)
        push hl
        ld hl,16
        push hl
        ld hl,(v_nudge_i)
        ld de,v_shake
        add hl,de
        ld l,(hl)
        ld h,0
        ex de,hl
        pop hl
        or a
        sbc hl,de
        ld de,2
        call r_div
        ex de,hl
        pop hl
        add hl,de
        ld de,511
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld (v_fine_pos),hl
        call f_fine
        ld hl,(v_nudge_i)
        inc hl
        inc hl
        ld (v_nudge_i),hl
        jp L72
L73:
        call f_frame
        ld hl,(v_nudge_r)
        ld (v_still_r),hl
        call f_still
        ld hl,(v_nudge_r)
        ld de,v_moved
        add hl,de
        ld de,1
        ld (hl),e
        ret
f_on:
        ld hl,(v_on_r)
        ld de,16
        call r_mul
        push hl
        ld hl,(v_on_r)
        ld de,v_stop
        add hl,de
        ld l,(hl)
        ld h,0
        ex de,hl
        pop hl
        add hl,de
        ld de,v_strip
        add hl,de
        ld l,(hl)
        ld h,0
        ret
f_eval:
        call c_on
        dw 0
        ld (v_eval_a),hl
        call c_on
        dw 1
        ld (v_eval_b),hl
        ld hl,(v_eval_a)
        ld de,(v_eval_b)
        or a
        sbc hl,de
        jp z,L74
        ld hl,9
        ret
L74:
        ld hl,(v_eval_b)
        push hl
        call c_on
        dw 2
        ex de,hl
        pop hl
        or a
        sbc hl,de
        jp nz,L75
        ld hl,(v_eval_a)
        ld de,v_pays
        add hl,de
        ld l,(hl)
        ld h,0
        ret
L75:
        ld hl,(v_eval_a)
        ld a,h
        or l
        jp nz,L76
        ld hl,0
        ret
L76:
        ld hl,9
        ret
f_holds:
        ld hl,0
        ld (v_holds_r),hl
L77:
        ld hl,(v_holds_r)
        ld de,3
        call r_less
        jp nc,L78
        ld hl,1
        push hl
        ld hl,(v_holds_r)
        ld de,v_held
        add hl,de
        ld l,(hl)
        ld h,0
        ex de,hl
        pop hl
        add hl,de
        ld (v_ink),hl
        ld hl,18
        ld (v_print_row),hl
        ld hl,2
        push hl
        ld hl,(v_holds_r)
        ld de,6
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        ld (v_print_col),hl
        ld hl,s20
        ld (v_print_text),hl
        call f_print
        ld hl,19
        ld (v_fill_row),hl
        ld hl,2
        push hl
        ld hl,(v_holds_r)
        ld de,6
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        ld (v_fill_col),hl
        ld hl,4
        ld (v_fill_w),hl
        ld hl,1
        ld (v_fill_h),hl
        ld hl,230
        push hl
        ld hl,(v_holds_r)
        ld de,v_held
        add hl,de
        ld l,(hl)
        ld h,0
        ex de,hl
        pop hl
        add hl,de
        ld (v_fill_tile),hl
        call f_fill
        ld hl,(v_holds_r)
        inc hl
        ld (v_holds_r),hl
        jp L77
L78:
        ld hl,0
        ld (v_ink),hl
        ret
f_offer:
        ld hl,0
        ld (v_offer_r),hl
L79:
        ld hl,(v_offer_r)
        ld de,3
        call r_less
        jp nc,L80
        ld hl,(v_offer_r)
        ld de,v_held
        add hl,de
        ld l,(hl)
        ld h,0
        ld a,h
        or l
        jp z,L82
        jp L81
L82:
        ld hl,19
        ld (v_fill_row),hl
        ld hl,2
        push hl
        ld hl,(v_offer_r)
        ld de,6
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        ld (v_fill_col),hl
        ld hl,4
        ld (v_fill_w),hl
        ld hl,1
        ld (v_fill_h),hl
        ld hl,230
        ld de,(v_offer_blink)
        add hl,de
        ld (v_fill_tile),hl
        call f_fill
L81:
        ld hl,(v_offer_r)
        inc hl
        ld (v_offer_r),hl
        jp L79
L80:
        ret
f_bulbs:
        ld hl,0
        ld (v_bulbs_i),hl
L83:
        ld hl,(v_bulbs_i)
        ld de,(v_bulbs_n)
        call r_less
        jp nc,L84
        ld hl,(v_bulbs_down)
        ld a,h
        or l
        jp z,L85
        ld hl,(v_bulbs_row)
        ld de,(v_bulbs_i)
        add hl,de
        ld (v_put_row),hl
        ld hl,(v_bulbs_col)
        ld (v_put_col),hl
        ld hl,65
        push hl
        ld hl,(v_bulbs_i)
        ld de,3
        call r_mod
        ex de,hl
        pop hl
        add hl,de
        ld (v_put_tile),hl
        call f_put
        jp L86
L85:
        ld hl,(v_bulbs_row)
        ld (v_put_row),hl
        ld hl,(v_bulbs_col)
        ld de,(v_bulbs_i)
        add hl,de
        ld (v_put_col),hl
        ld hl,65
        push hl
        ld hl,(v_bulbs_i)
        ld de,3
        call r_mod
        ex de,hl
        pop hl
        add hl,de
        ld (v_put_tile),hl
        call f_put
L86:
        ld hl,(v_bulbs_i)
        inc hl
        ld (v_bulbs_i),hl
        jp L83
L84:
        ret
f_paper:
        ld hl,7
        ld (v_pal_n),hl
        ld hl,(v_paper_c)
        ld (v_pal_c),hl
        call f_pal
        ret
f_flash:
        call c_light
        dw 1
        ld hl,0
        ld (v_flash_i),hl
L87:
        ld hl,(v_flash_i)
        push hl
        ld hl,(v_flash_n)
        add hl,hl
        ex de,hl
        pop hl
        call r_less
        jp nc,L88
        ld hl,(v_flash_i)
        ld de,3
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld de,v_party
        add hl,de
        ld l,(hl)
        ld h,0
        ld (v_paper_c),hl
        call f_paper
        ld hl,0
        ld (v_flash_r),hl
L89:
        ld hl,(v_flash_r)
        push hl
        ld hl,3
        ld de,(v_flash_two)
        or a
        sbc hl,de
        ex de,hl
        pop hl
        call r_less
        jp nc,L90
        ld hl,(v_flash_i)
        ld de,1
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld a,h
        or l
        jp z,L91
        ld hl,(v_flash_r)
        ld (v_still_r),hl
        call f_still
        jp L92
L91:
        ld hl,11
        ld (v_fill_row),hl
        ld hl,2
        push hl
        ld hl,(v_flash_r)
        ld de,6
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        ld (v_fill_col),hl
        ld hl,4
        ld (v_fill_w),hl
        ld hl,4
        ld (v_fill_h),hl
        ld hl,237
        ld (v_fill_tile),hl
        call f_fill
L92:
        ld hl,(v_flash_r)
        inc hl
        ld (v_flash_r),hl
        jp L89
L90:
        call c_wait
        dw 7
        ld hl,(v_flash_i)
        inc hl
        ld (v_flash_i),hl
        jp L87
L88:
        call c_paper
        dw 62
        ld hl,0
        ld (v_flash_r),hl
L93:
        ld hl,(v_flash_r)
        ld de,3
        call r_less
        jp nc,L94
        ld hl,(v_flash_r)
        ld (v_still_r),hl
        call f_still
        ld hl,(v_flash_r)
        inc hl
        ld (v_flash_r),hl
        jp L93
L94:
        call c_light
        dw 7
        ret
f_climb:
        ld hl,(v_climb_n)
        ld (v_level),hl
        ld hl,0
        ld (v_climb_i),hl
L95:
        ld hl,(v_climb_i)
        ld de,(v_climb_n)
        ex de,hl
        call r_less
        jp c,L96
        ld hl,(v_climb_i)
        ld (v_ladder_n),hl
        call f_ladder
        call c_sfx
        dw 6
        call c_wait
        dw 5
        ld hl,(v_climb_i)
        inc hl
        ld (v_climb_i),hl
        jp L95
L96:
L97:
        ld hl,(v_level)
        ld de,8
        call r_less
        jp nc,L98
        ld hl,(v_level)
        ld de,99
        or a
        sbc hl,de
        jp z,L98
        call c_say
        dw s21
        call c_help
        dw s22
        call c_waitkey
        dw 3
        ld (v_climb_k),hl
        ld de,67
        or a
        sbc hl,de
        jp nz,L102
        jp L103
L102:
        ld hl,(v_climb_k)
        ld de,32
        or a
        sbc hl,de
        jp nz,L100
L103:
        jp L101
L100:
        ld hl,(v_climb_k)
        ld de,13
        or a
        sbc hl,de
        jp nz,L99
L101:
        ld hl,(v_level)
        ld (v_ladder_n),hl
        call f_ladder
        call c_help
        dw s23
        call c_say
        dw s24
        ld hl,(v_level)
        add hl,hl
        ld de,v_money
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld (v_pay_p),hl
        call f_pay
        call c_ladder
        dw 9
        ret
L99:
        ld hl,(v_climb_k)
        ld de,71
        or a
        sbc hl,de
        jp nz,L104
        ld hl,(v_level)
        inc hl
        add hl,hl
        ld de,v_money
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld de,20
        call r_div
        ld (v_rnd_n),hl
        call f_rnd
        push hl
        ld hl,(v_level)
        add hl,hl
        ld de,v_money
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld de,20
        call r_div
        ex de,hl
        pop hl
        call r_less
        jp nc,L105
        ld hl,1
        jr L106
L105:
        ld hl,0
L106:
        ld (v_climb_up),hl
        call c_help
        dw s23
        call c_say
        dw s25
        call c_light
        dw 1
        ld hl,0
        ld (v_climb_i),hl
L107:
        ld hl,(v_climb_i)
        push hl
        ld hl,7
        ld de,(v_climb_up)
        add hl,de
        ex de,hl
        pop hl
        call r_less
        jp nc,L108
        ld hl,(v_level)
        inc hl
        ld (v_step_n),hl
        ld hl,(v_climb_i)
        ld de,1
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld (v_step_on),hl
        call f_step
        ld hl,(v_level)
        ld (v_step_n),hl
        ld hl,(v_climb_i)
        ld de,1
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld a,h
        or l
        jp z,L111
        jp L109
L111:
        ld hl,1
        jr L110
L109:
        ld hl,0
L110:
        ld (v_step_on),hl
        call f_step
        call c_sfx
        dw 2
        ld hl,4
        push hl
        ld hl,(v_climb_i)
        add hl,hl
        ex de,hl
        pop hl
        add hl,de
        ld (v_wait_n),hl
        call f_wait
        ld hl,(v_climb_i)
        inc hl
        ld (v_climb_i),hl
        jp L107
L108:
        call c_light
        dw 7
        ld hl,(v_climb_up)
        ld a,h
        or l
        jp z,L112
        ld hl,(v_level)
        inc hl
        ld (v_level),hl
        ld (v_ladder_n),hl
        call f_ladder
        call c_sfx
        dw 4
        call c_say
        dw s26
        call c_wait
        dw 25
        jp L113
L112:
        call c_ladder
        dw 9
        ld hl,99
        ld (v_level),hl
        call c_sfx
        dw 5
        call c_say
        dw s27
        call c_wait
        dw 40
L113:
L104:
        jp L97
L98:
        ld hl,(v_level)
        ld de,8
        or a
        sbc hl,de
        jp nz,L114
        call f_jackpot
L114:
        ret
f_jackpot:
        call c_tune
        dw 2
        call c_light
        dw 1
        call c_say
        dw s28
        call c_help
        dw s23
        ld hl,0
        ld (v_jackpot_i),hl
L115:
        ld hl,(v_jackpot_i)
        ld de,27
        call r_less
        jp nc,L116
        ld hl,(v_jackpot_i)
        ld de,9
        call r_mod
        ld (v_ladder_n),hl
        call f_ladder
        ld hl,(v_jackpot_i)
        ld de,1
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld (v_squares_on),hl
        call f_squares
        ld hl,(v_jackpot_i)
        ld de,3
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld de,v_party
        add hl,de
        ld l,(hl)
        ld h,0
        ld (v_paper_c),hl
        call f_paper
        call c_wait
        dw 5
        ld hl,(v_jackpot_i)
        inc hl
        ld (v_jackpot_i),hl
        jp L115
L116:
        call c_paper
        dw 62
        call c_ladder
        dw 8
        call c_squares
        dw 0
        call c_pay
        dw 1000
        call c_ladder
        dw 9
        call c_light
        dw 7
        call c_tune
        dw 0
        ret
f_darts:
        ld hl,0
        ld (v_darts_p),hl
        ld hl,1
        ld (v_darts_d),hl
        ld hl,0
        ld (v_darts_k),hl
        call c_fill
        dw 2,3,18,4,0
        call c_pic
        dw 2,4,3
        call c_say
        dw s29
        call c_help
        dw s30
        call c_print
        dw 2,10,s31
        call c_light
        dw 3
        ld hl,5
        ld (v_wt),hl
L117:
        ld hl,(v_darts_k)
        ld a,h
        or l
        jp z,L119
        jp L118
L119:
        ld hl,0
        ld (v_darts_i),hl
L120:
        ld hl,(v_darts_i)
        ld de,11
        call r_less
        jp nc,L121
        ld hl,3
        ld (v_put_row),hl
        ld hl,9
        ld de,(v_darts_i)
        add hl,de
        ld (v_put_col),hl
        ld hl,230
        push hl
        ld hl,(v_darts_i)
        ld de,(v_darts_p)
        or a
        sbc hl,de
        jp nz,L122
        ld hl,1
        jr L123
L122:
        ld hl,0
L123:
        ex de,hl
        pop hl
        add hl,de
        ld (v_put_tile),hl
        call f_put
        ld hl,(v_darts_i)
        inc hl
        ld (v_darts_i),hl
        jp L120
L121:
        ld hl,5
        ld (v_cash_row),hl
        ld hl,11
        ld (v_cash_col),hl
        ld hl,(v_darts_p)
        add hl,hl
        ld de,v_dv
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld (v_cash_p),hl
        call f_cash
        call c_sfx
        dw 2
        ld hl,0
        ld (v_darts_i),hl
L124:
        ld hl,(v_darts_i)
        ld de,3
        call r_less
        jp nc,L125
        call f_frame
        ld hl,(v_darts_k)
        ld a,h
        or l
        jp z,L127
        jp L126
L127:
        call f_key
        ld (v_darts_k),hl
L126:
        ld hl,(v_darts_i)
        inc hl
        ld (v_darts_i),hl
        jp L124
L125:
        ld hl,(v_darts_k)
        ld a,h
        or l
        jp z,L129
        jp L128
L129:
        ld hl,(v_darts_p)
        ld de,(v_darts_d)
        add hl,de
        ld (v_darts_p),hl
        ld a,h
        or l
        jp nz,L131
        jp L132
L131:
        ld hl,(v_darts_p)
        ld de,10
        or a
        sbc hl,de
        jp nz,L130
L132:
        ld hl,0
        ld de,(v_darts_d)
        or a
        sbc hl,de
        ld (v_darts_d),hl
L130:
L128:
        jp L117
L118:
        ld hl,0
        ld (v_wt),hl
        call c_sfx
        dw 1
        call c_wait
        dw 20
        ld hl,(v_darts_p)
        add hl,hl
        ld de,v_dv
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld de,120
        or a
        sbc hl,de
        jp nz,L133
        call c_say
        dw s32
        jp L134
L133:
        call c_say
        dw s33
L134:
        call c_sfx
        dw 4
        call c_wait
        dw 20
        ld hl,(v_darts_p)
        add hl,hl
        ld de,v_dv
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld (v_pay_p),hl
        call f_pay
        ld hl,0
        ld (v_pints),hl
        call c_light
        dw 7
        call f_marks
        call f_top
        ret
f_barrels:
        ld hl,0
        ld (v_barrels_k),hl
        ld hl,0
        ld de,v_bv
        add hl,de
        ld de,1
        ld (hl),e
        ld hl,1
        ld de,v_bv
        add hl,de
        ld de,2
        ld (hl),e
        ld hl,2
        ld de,v_bv
        add hl,de
        ld de,4
        ld (hl),e
        ld hl,2
        ld (v_barrels_i),hl
L135:
        ld hl,(v_barrels_i)
        ld de,0
        ex de,hl
        call r_less
        jp nc,L136
        ld hl,(v_barrels_i)
        inc hl
        ld (v_rnd_n),hl
        call f_rnd
        ld (v_barrels_j),hl
        ld hl,(v_barrels_i)
        ld de,v_bv
        add hl,de
        ld l,(hl)
        ld h,0
        ld (v_barrels_k),hl
        ld hl,(v_barrels_j)
        ld de,v_bv
        add hl,de
        ld l,(hl)
        ld h,0
        push hl
        ld hl,(v_barrels_i)
        ld de,v_bv
        add hl,de
        pop de
        ld (hl),e
        ld hl,(v_barrels_j)
        ld de,v_bv
        add hl,de
        ld de,(v_barrels_k)
        ld (hl),e
        ld hl,(v_barrels_i)
        dec hl
        ld (v_barrels_i),hl
        jp L135
L136:
        call c_fill
        dw 2,3,18,4,0
        ld hl,0
        ld (v_barrels_i),hl
L137:
        ld hl,(v_barrels_i)
        ld de,3
        call r_less
        jp nc,L138
        ld hl,2
        ld (v_pic_row),hl
        ld hl,4
        push hl
        ld hl,(v_barrels_i)
        ld de,6
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        ld (v_pic_col),hl
        ld hl,26
        ld (v_pic_id),hl
        call f_pic
        ld hl,5
        ld (v_digit_row),hl
        ld hl,5
        push hl
        ld hl,(v_barrels_i)
        ld de,6
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        ld (v_digit_col),hl
        ld hl,(v_barrels_i)
        inc hl
        ld (v_digit_n),hl
        call f_digit
        ld hl,(v_barrels_i)
        inc hl
        ld (v_barrels_i),hl
        jp L137
L138:
        call c_sfx
        dw 9
        call c_say
        dw s34
        call c_help
        dw s35
        call c_light
        dw 3
        ld hl,0
        ld (v_barrels_k),hl
L139:
        ld hl,(v_barrels_k)
        ld de,49
        call r_less
        jp nc,L141
        jp L142
L141:
        ld hl,(v_barrels_k)
        ld de,51
        ex de,hl
        call r_less
        jp nc,L140
L142:
        call c_waitkey
        dw 6
        ld (v_barrels_k),hl
        jp L139
L140:
        ld hl,(v_barrels_k)
        ld de,49
        or a
        sbc hl,de
        ld (v_barrels_k),hl
        call c_sfx
        dw 1
        ld hl,2
        ld (v_fill_row),hl
        ld hl,4
        push hl
        ld hl,(v_barrels_k)
        ld de,6
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        ld (v_fill_col),hl
        ld hl,4
        ld (v_fill_w),hl
        ld hl,3
        ld (v_fill_h),hl
        ld hl,0
        ld (v_fill_tile),hl
        call f_fill
        ld hl,3
        ld (v_cash_row),hl
        ld hl,3
        push hl
        ld hl,(v_barrels_k)
        ld de,6
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        ld (v_cash_col),hl
        ld hl,(v_barrels_k)
        ld de,v_bv
        add hl,de
        ld l,(hl)
        ld h,0
        ld de,20
        call r_mul
        ld (v_cash_p),hl
        call f_cash
        call c_wait
        dw 35
        ld hl,0
        ld (v_barrels_i),hl
L143:
        ld hl,(v_barrels_i)
        ld de,3
        call r_less
        jp nc,L144
        ld hl,(v_barrels_i)
        ld de,(v_barrels_k)
        or a
        sbc hl,de
        jp z,L145
        ld hl,2
        ld (v_fill_row),hl
        ld hl,4
        push hl
        ld hl,(v_barrels_i)
        ld de,6
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        ld (v_fill_col),hl
        ld hl,4
        ld (v_fill_w),hl
        ld hl,3
        ld (v_fill_h),hl
        ld hl,0
        ld (v_fill_tile),hl
        call f_fill
        ld hl,3
        ld (v_cash_row),hl
        ld hl,3
        push hl
        ld hl,(v_barrels_i)
        ld de,6
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        ld (v_cash_col),hl
        ld hl,(v_barrels_i)
        ld de,v_bv
        add hl,de
        ld l,(hl)
        ld h,0
        ld de,20
        call r_mul
        ld (v_cash_p),hl
        call f_cash
L145:
        ld hl,(v_barrels_i)
        inc hl
        ld (v_barrels_i),hl
        jp L143
L144:
        ld hl,(v_barrels_k)
        ld de,v_bv
        add hl,de
        ld l,(hl)
        ld h,0
        ld de,4
        or a
        sbc hl,de
        jp nz,L146
        call c_say
        dw s36
        jp L147
L146:
        call c_say
        dw s37
L147:
        call c_sfx
        dw 4
        call c_wait
        dw 25
        ld hl,(v_barrels_k)
        ld de,v_bv
        add hl,de
        ld l,(hl)
        ld h,0
        ld de,20
        call r_mul
        ld (v_pay_p),hl
        call f_pay
        ld hl,0
        ld (v_bells),hl
        call c_light
        dw 7
        call f_marks
        call f_top
        ret
f_lockin:
        ld hl,0
        ld (v_lockin_at),hl
        ld hl,40
        ld (v_lockin_pot),hl
        call c_tune
        dw 2
        call c_light
        dw 3
        ld hl,0
        ld (v_lockin_i),hl
L148:
        ld hl,(v_lockin_i)
        ld de,12
        call r_less
        jp nc,L149
        ld hl,(v_lockin_i)
        ld de,1
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld (v_squares_on),hl
        call f_squares
        ld hl,(v_lockin_i)
        ld de,1
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld a,h
        or l
        jp z,L150
        ld hl,0
        ld (v_keys),hl
        jp L151
L150:
        ld hl,6
        ld (v_keys),hl
L151:
        call f_letters
        call c_wait
        dw 6
        ld hl,(v_lockin_i)
        inc hl
        ld (v_lockin_i),hl
        jp L148
L149:
        call c_squares
        dw 0
        call c_fill
        dw 2,3,18,4,0
        call c_print
        dw 2,5,s38
        call c_square
        dw 0,1
        ld hl,0
        ld (v_lockin_n),hl
        ld hl,0
        ld (v_lockin_k),hl
L152:
        ld hl,(v_lockin_pot)
        ld a,h
        or l
        jp z,L153
        ld hl,(v_lockin_k)
        ld a,h
        or l
        jp z,L154
        jp L153
L154:
        call c_print
        dw 5,4,s39
        ld hl,5
        ld (v_cash_row),hl
        ld hl,8
        ld (v_cash_col),hl
        ld hl,(v_lockin_pot)
        ld (v_cash_p),hl
        call f_cash
        call c_say
        dw s40
        call c_help
        dw s41
        ld hl,0
        ld (v_lockin_k),hl
L155:
        ld hl,(v_lockin_k)
        ld de,32
        or a
        sbc hl,de
        jp z,L156
        ld hl,(v_lockin_k)
        ld de,67
        or a
        sbc hl,de
        jp z,L156
        ld hl,(v_lockin_k)
        ld de,13
        or a
        sbc hl,de
        jp z,L156
        call c_waitkey
        dw 4
        ld (v_lockin_k),hl
        jp L155
L156:
        ld hl,(v_lockin_k)
        ld de,67
        or a
        sbc hl,de
        jp z,L157
        ld hl,0
        ld (v_lockin_i),hl
L158:
        ld hl,(v_lockin_i)
        ld de,9
        call r_less
        jp nc,L159
        call c_rnd
        dw 6
        ld (v_lockin_n),hl
        ld hl,3
        ld (v_pic_row),hl
        ld hl,16
        ld (v_pic_col),hl
        ld hl,20
        ld de,(v_lockin_n)
        add hl,de
        ld (v_pic_id),hl
        call f_pic
        call c_sfx
        dw 2
        call c_wait
        dw 3
        ld hl,(v_lockin_i)
        inc hl
        ld (v_lockin_i),hl
        jp L158
L159:
        call c_help
        dw s23
        ld hl,0
        ld (v_lockin_i),hl
L160:
        ld hl,(v_lockin_i)
        ld de,(v_lockin_n)
        ex de,hl
        call r_less
        jp c,L161
        ld hl,(v_lockin_at)
        ld (v_square_i),hl
        ld hl,0
        ld (v_square_on),hl
        call f_square
        ld hl,(v_lockin_at)
        inc hl
        ld (v_lockin_at),hl
        ld de,18
        or a
        sbc hl,de
        jp nz,L162
        ld hl,0
        ld (v_lockin_at),hl
L162:
        ld hl,(v_lockin_at)
        ld (v_square_i),hl
        ld hl,1
        ld (v_square_on),hl
        call f_square
        call c_sfx
        dw 6
        call c_wait
        dw 9
        ld hl,(v_lockin_i)
        inc hl
        ld (v_lockin_i),hl
        jp L160
L161:
        ld hl,(v_lockin_at)
        add hl,hl
        ld de,v_worth
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld (v_lockin_n),hl
        ld hl,0
        ld (v_lockin_k),hl
        ld hl,(v_lockin_n)
        ld de,1
        or a
        sbc hl,de
        jp nz,L163
        call c_sfx
        dw 5
        call c_say
        dw s42
        ld hl,0
        ld (v_lockin_pot),hl
        ld hl,0
        ld (v_lockin_i),hl
L164:
        ld hl,(v_lockin_i)
        ld de,8
        call r_less
        jp nc,L165
        ld hl,(v_lockin_at)
        ld (v_square_i),hl
        ld hl,(v_lockin_i)
        ld de,1
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld (v_square_on),hl
        call f_square
        call c_wait
        dw 8
        ld hl,(v_lockin_i)
        inc hl
        ld (v_lockin_i),hl
        jp L164
L165:
        jp L166
L163:
        ld hl,(v_lockin_n)
        ld de,2
        or a
        sbc hl,de
        jp nz,L167
        ld hl,(v_lockin_pot)
        add hl,hl
        ld (v_lockin_pot),hl
        ld de,4000
        ex de,hl
        call r_less
        jp nc,L168
        ld hl,4000
        ld (v_lockin_pot),hl
L168:
        call c_sfx
        dw 4
        call c_say
        dw s43
        call c_wait
        dw 25
        jp L169
L167:
        ld hl,(v_lockin_pot)
        ld de,(v_lockin_n)
        add hl,de
        ld (v_lockin_pot),hl
        call c_sfx
        dw 4
        ld hl,(v_lockin_n)
        ld de,1000
        or a
        sbc hl,de
        jp nz,L170
        call c_say
        dw s44
        call c_flash
        dw 5,0
        call c_light
        dw 3
        jp L171
L170:
        call c_say
        dw s45
        call c_wait
        dw 20
L171:
L169:
L166:
L157:
        jp L152
L153:
        ld hl,(v_lockin_pot)
        ld a,h
        or l
        jp z,L172
        call c_say
        dw s46
        ld hl,(v_lockin_pot)
        ld (v_pay_p),hl
        call f_pay
L172:
        call c_tune
        dw 0
        call c_light
        dw 7
        call c_squares
        dw 0
        ld hl,0
        ld (v_keys),hl
        call f_top
        ret
f_collect:
        ld hl,0
        ld (v_collect_r),hl
L173:
        ld hl,(v_collect_r)
        ld de,3
        call r_less
        jp nc,L174
        ld hl,(v_collect_r)
        ld de,v_moved
        add hl,de
        ld l,(hl)
        ld h,0
        ld a,h
        or l
        jp z,L175
        ld hl,(v_collect_r)
        ld (v_on_r),hl
        call f_on
        ld (v_collect_s),hl
        ld de,7
        or a
        sbc hl,de
        jp nz,L176
        ld hl,(v_keys)
        ld de,6
        call r_less
        jp nc,L176
        ld hl,(v_keys)
        inc hl
        ld (v_keys),hl
        call f_letters
        call c_sfx
        dw 9
        call c_wait
        dw 10
L176:
        ld hl,(v_collect_s)
        ld de,4
        or a
        sbc hl,de
        jp nz,L177
        ld hl,(v_pints)
        ld de,4
        call r_less
        jp nc,L177
        ld hl,(v_pints)
        inc hl
        ld (v_pints),hl
        call f_marks
        call c_sfx
        dw 2
        call c_wait
        dw 6
L177:
        ld hl,(v_collect_s)
        ld de,5
        or a
        sbc hl,de
        jp nz,L178
        ld hl,(v_bells)
        ld de,4
        call r_less
        jp nc,L178
        ld hl,(v_bells)
        inc hl
        ld (v_bells),hl
        call f_marks
        call c_sfx
        dw 9
        call c_wait
        dw 8
L178:
        ld hl,(v_collect_r)
        ld de,v_moved
        add hl,de
        ld de,0
        ld (hl),e
L175:
        ld hl,(v_collect_r)
        inc hl
        ld (v_collect_r),hl
        jp L173
L174:
        ret
f_settle:
        call f_eval
        ld (v_settle_w),hl
        call f_collect
        ld hl,(v_settle_w)
        ld de,9
        or a
        sbc hl,de
        jp nz,L179
        ld hl,0
        ret
L179:
        call c_sfx
        dw 4
        ld hl,(v_settle_w)
        ld de,4
        ex de,hl
        call r_less
        jp nc,L180
        call c_sfx
        dw 8
L180:
        ld hl,(v_settle_w)
        ld de,8
        or a
        sbc hl,de
        jp nz,L181
        call c_tune
        dw 2
        call c_say
        dw s47
        jp L182
L181:
        ld hl,(v_settle_w)
        ld a,h
        or l
        jp z,L183
        call c_say
        dw s48
        jp L184
L183:
        call c_say
        dw s49
L184:
L182:
        ld hl,(v_settle_w)
        ld a,h
        or l
        jp z,L185
        ld hl,3
        ld de,(v_settle_w)
        add hl,de
        ld (v_flash_n),hl
        ld hl,0
        ld (v_flash_two),hl
        call f_flash
        jp L186
L185:
        call c_flash
        dw 3,1
L186:
        ld hl,(v_settle_w)
        ld (v_climb_n),hl
        call f_climb
        call c_tune
        dw 0
        ld hl,1
        ret
f_nudging:
        ld hl,0
        ld (v_nudging_w),hl
        ld hl,1
        push hl
        call c_rnd
        dw 3
        ex de,hl
        pop hl
        add hl,de
        ld (v_nudges),hl
        call c_say
        dw s50
        call c_light
        dw 3
L187:
        ld hl,(v_nudges)
        ld a,h
        or l
        jp z,L188
        ld hl,(v_nudging_w)
        ld a,h
        or l
        jp z,L189
        jp L188
L189:
        ld hl,20
        ld (v_digit_row),hl
        ld hl,9
        ld (v_digit_col),hl
        ld hl,(v_nudges)
        ld (v_digit_n),hl
        call f_digit
        call c_help
        dw s51
        call c_waitkey
        dw 2
        ld (v_nudging_k),hl
        ld de,67
        or a
        sbc hl,de
        jp nz,L191
        jp L192
L191:
        ld hl,(v_nudging_k)
        ld de,32
        or a
        sbc hl,de
        jp nz,L190
L192:
        ld hl,0
        ld (v_nudges),hl
L190:
        ld hl,(v_nudging_k)
        ld de,48
        ex de,hl
        call r_less
        jp nc,L193
        ld hl,(v_nudging_k)
        ld de,52
        call r_less
        jp nc,L193
        ld hl,(v_nudges)
        dec hl
        ld (v_nudges),hl
        ld hl,20
        ld (v_digit_row),hl
        ld hl,9
        ld (v_digit_col),hl
        ld hl,(v_nudges)
        ld (v_digit_n),hl
        call f_digit
        ld hl,(v_nudging_k)
        ld de,49
        or a
        sbc hl,de
        ld (v_nudge_r),hl
        call f_nudge
        call f_settle
        ld (v_nudging_w),hl
L193:
        jp L187
L188:
        ld hl,0
        ld (v_nudges),hl
        call c_light
        dw 7
        ld hl,(v_nudging_w)
        ret
f_features:
        ld hl,(v_pints)
        ld de,4
        or a
        sbc hl,de
        jp nz,L194
        call f_darts
L194:
        ld hl,(v_bells)
        ld de,4
        or a
        sbc hl,de
        jp nz,L195
        call f_barrels
L195:
        ld hl,(v_keys)
        ld de,6
        or a
        sbc hl,de
        jp nz,L196
        call f_lockin
L196:
        ret
f_play:
        ld hl,0
        ld (v_play_used),hl
        ld hl,0
        ld (v_play_r),hl
L197:
        ld hl,(v_play_r)
        ld de,3
        call r_less
        jp nc,L198
        ld hl,(v_play_r)
        ld de,v_held
        add hl,de
        ld l,(hl)
        ld h,0
        ld a,h
        or l
        jp z,L199
        ld hl,1
        ld (v_play_used),hl
L199:
        ld hl,(v_play_r)
        inc hl
        ld (v_play_r),hl
        jp L197
L198:
        ld hl,(v_bank)
        ld de,20
        or a
        sbc hl,de
        ld (v_bank),hl
        ld hl,(v_plays)
        inc hl
        ld (v_plays),hl
        call f_purse
        call c_help
        dw s23
        call c_say
        dw s52
        call f_spin
        ld hl,0
        ld (v_play_r),hl
L200:
        ld hl,(v_play_r)
        ld de,3
        call r_less
        jp nc,L201
        ld hl,(v_play_r)
        ld de,v_held
        add hl,de
        ld de,0
        ld (hl),e
        ld hl,(v_play_r)
        inc hl
        ld (v_play_r),hl
        jp L200
L201:
        call f_holds
        call f_settle
        ld (v_play_w),hl
        ld a,h
        or l
        jp z,L203
        jp L202
L203:
        call c_rnd
        dw 8
        ld a,h
        or l
        jp nz,L204
        call f_nudging
        ld (v_play_w),hl
L204:
L202:
        call f_features
        ld hl,(v_play_w)
        ld a,h
        or l
        jp z,L206
        jp L207
L206:
        ld hl,(v_play_used)
        ld a,h
        or l
        jp z,L205
L207:
        ld hl,0
        ret
L205:
        call c_on
        dw 0
        push hl
        call c_on
        dw 1
        ex de,hl
        pop hl
        or a
        sbc hl,de
        jp nz,L212
        jp L213
L212:
        call c_on
        dw 1
        push hl
        call c_on
        dw 2
        ex de,hl
        pop hl
        or a
        sbc hl,de
        jp nz,L210
L213:
        jp L211
L210:
        call c_on
        dw 0
        push hl
        call c_on
        dw 2
        ex de,hl
        pop hl
        or a
        sbc hl,de
        jp nz,L208
L211:
        ld hl,1
        jr L209
L208:
        ld hl,0
L209:
        ld (v_play_pair),hl
        ld a,h
        or l
        jp z,L214
        call c_rnd
        dw 2
        ld a,h
        or l
        jp nz,L215
        ld hl,1
        jr L216
L215:
        ld hl,0
L216:
        ld (v_play_k),hl
        jp L217
L214:
        call c_rnd
        dw 6
        ld a,h
        or l
        jp nz,L218
        ld hl,1
        jr L219
L218:
        ld hl,0
L219:
        ld (v_play_k),hl
L217:
        ld hl,(v_play_k)
        ld a,h
        or l
        jp z,L220
        ld hl,(v_bank)
        ld de,20
        call r_less
        jp c,L220
        ld hl,1
        jr L221
L220:
        ld hl,0
L221:
        ret
f_cabinet:
        call c_pal
        dw 0,16
        call c_fill
        dw 0,0,32,24,0
        call c_bulbs
        dw 8,0,24,0
        call c_bulbs
        dw 17,0,24,0
        call c_bulbs
        dw 23,0,32,0
        call c_bulbs
        dw 0,24,23,1
        call c_fill
        dw 9,0,20,8,232
        call c_put
        dw 12,1,233
        call c_put
        dw 13,1,234
        call c_put
        dw 12,18,235
        call c_put
        dw 13,18,236
        ld hl,0
        ld (v_ink),hl
        call c_print
        dw 0,25,s53
        call c_bulbs
        dw 1,25,7,0
        call c_ladder
        dw 9
        call c_squares
        dw 0
        call f_top
        call c_fill
        dw 9,20,4,8,0
        call c_print
        dw 9,20,s54
        call c_print
        dw 12,20,s55
        call c_print
        dw 15,20,s11
        call c_print
        dw 16,20,s56
        call f_marks
        ld hl,0
        ld (v_cabinet_i),hl
L222:
        ld hl,(v_cabinet_i)
        ld de,3
        call r_less
        jp nc,L223
        ld hl,(v_cabinet_i)
        ld (v_still_r),hl
        call f_still
        ld hl,(v_cabinet_i)
        inc hl
        ld (v_cabinet_i),hl
        jp L222
L223:
        call f_holds
        call f_purse
        ret
f_page:
        call c_fill
        dw 0,0,32,24,0
        call c_bulbs
        dw 0,0,32,0
        call c_bulbs
        dw 23,0,32,0
        ld hl,0
        ld (v_ink),hl
        ld hl,4
        ld (v_print_row),hl
        ld hl,2
        ld (v_print_col),hl
        ld hl,(v_page_text)
        ld (v_print_text),hl
        call f_print
        ret
f_fiver:
        call c_page
        dw s57
        call c_print
        dw 6,2,s58
        call c_print
        dw 8,2,s59
        call c_print
        dw 9,2,s60
        call c_print
        dw 12,2,s61
        call c_print
        dw 13,2,s62
        call c_print
        dw 20,2,s63
        ld hl,(v_slate)
        inc hl
        ld (v_slate),hl
        ld hl,(v_bank)
        ld de,500
        add hl,de
        ld (v_bank),hl
        call c_waitkey
        dw 7
        ret
f_empty:
        call c_tune
        dw 1
        call c_light
        dw 1
        call c_page
        dw s64
        call c_print
        dw 6,2,s65
        call c_print
        dw 8,2,s66
        call c_print
        dw 9,2,s67
        call c_print
        dw 10,2,s68
        call c_print
        dw 13,2,s69
        call c_print
        dw 14,2,s70
        call c_print
        dw 17,2,s71
        ld hl,17
        ld (v_digit_row),hl
        ld hl,23
        ld (v_digit_col),hl
        ld hl,(v_slate)
        ld de,10
        call r_div
        ld de,10
        call r_mod
        ld (v_digit_n),hl
        call f_digit
        ld hl,17
        ld (v_digit_row),hl
        ld hl,24
        ld (v_digit_col),hl
        ld hl,(v_slate)
        ld de,10
        call r_mod
        ld (v_digit_n),hl
        call f_digit
        call c_print
        dw 20,2,s63
        ld hl,1
        ld (v_won),hl
        call c_wait
        dw 60
        call c_waitkey
        dw 7
        call c_tune
        dw 0
        call c_light
        dw 7
        ret
f_title:
        ld hl,0
        ld (v_title_k),hl
        call c_tune
        dw 0
        call c_fill
        dw 0,0,32,24,0
        call c_tiles
        dw 2
        call c_pal
        dw 0,1
        call c_light
        dw 7
        call c_pic
        dw 0,0,27
        call c_print
        dw 20,5,s72
        call c_print
        dw 21,5,s73
        call c_print
        dw 23,3,s74
        call c_tune
        dw 1
L224:
        ld hl,(v_title_k)
        ld de,32
        or a
        sbc hl,de
        jp z,L225
        ld hl,(v_title_k)
        ld de,13
        or a
        sbc hl,de
        jp z,L225
        ld hl,(v_title_k)
        ld de,27
        or a
        sbc hl,de
        jp z,L225
        call c_waitkey
        dw 8
        ld (v_title_k),hl
        jp L224
L225:
        call c_tune
        dw 0
        call c_fill
        dw 0,0,32,24,0
        ld hl,(v_title_k)
        ret
f_main:
L226:
        call f_title
        ld de,27
        or a
        sbc hl,de
        jp z,L227
        call c_tiles
        dw 1
        ld hl,500
        ld (v_bank),hl
        ld hl,0
        ld (v_slate),hl
        ld hl,0
        ld (v_won),hl
        ld hl,0
        ld (v_keys),hl
        ld hl,0
        ld (v_pints),hl
        ld hl,0
        ld (v_bells),hl
        ld hl,0
        ld (v_plays),hl
        ld hl,0
        ld (v_main_can),hl
        ld hl,0
        ld (v_main_i),hl
L228:
        ld hl,(v_main_i)
        ld de,3
        call r_less
        jp nc,L229
        ld hl,(v_main_i)
        ld de,v_held
        add hl,de
        ld de,0
        ld (hl),e
        call c_rnd
        dw 16
        push hl
        ld hl,(v_main_i)
        ld de,v_stop
        add hl,de
        pop de
        ld (hl),e
        ld hl,(v_main_i)
        inc hl
        ld (v_main_i),hl
        jp L228
L229:
        call f_cabinet
        call c_say
        dw s75
        ld hl,0
        ld (v_main_k),hl
L230:
        ld hl,(v_main_k)
        ld de,27
        or a
        sbc hl,de
        jp z,L231
        ld hl,(v_main_can)
        ld a,h
        or l
        jp z,L232
        call c_say
        dw s76
        call c_help
        dw s77
        call c_offer
        dw 1
        jp L233
L232:
        call c_help
        dw s78
L233:
        ld hl,1
        push hl
        ld hl,(v_main_can)
        add hl,hl
        add hl,hl
        add hl,hl
        ex de,hl
        pop hl
        add hl,de
        ld (v_waitkey_w),hl
        call f_waitkey
        ld (v_main_k),hl
        ld hl,(v_main_can)
        ld a,h
        or l
        jp z,L234
        ld hl,(v_main_k)
        ld de,48
        ex de,hl
        call r_less
        jp nc,L234
        ld hl,(v_main_k)
        ld de,52
        call r_less
        jp nc,L234
        ld hl,(v_main_k)
        ld de,49
        or a
        sbc hl,de
        ld de,v_held
        add hl,de
        ld l,(hl)
        ld h,0
        ld a,h
        or l
        jp z,L237
        jp L235
L237:
        ld hl,1
        jr L236
L235:
        ld hl,0
L236:
        push hl
        ld hl,(v_main_k)
        ld de,49
        or a
        sbc hl,de
        ld de,v_held
        add hl,de
        pop de
        ld (hl),e
        call c_sfx
        dw 2
        call f_holds
        call c_offer
        dw 1
L234:
        ld hl,(v_main_k)
        ld de,32
        or a
        sbc hl,de
        jp nz,L239
        jp L240
L239:
        ld hl,(v_main_k)
        ld de,13
        or a
        sbc hl,de
        jp nz,L238
L240:
        ld hl,0
        ld de,v_held
        add hl,de
        ld l,(hl)
        ld h,0
        ld a,h
        or l
        jp z,L242
        ld hl,1
        ld de,v_held
        add hl,de
        ld l,(hl)
        ld h,0
        ld a,h
        or l
        jp z,L242
        ld hl,2
        ld de,v_held
        add hl,de
        ld l,(hl)
        ld h,0
        ld a,h
        or l
        jp z,L242
        jp L241
L242:
        call f_play
        ld (v_main_can),hl
        ld hl,(v_bank)
        ld de,20
        call r_less
        jp nc,L243
        call f_fiver
        call f_cabinet
        call c_say
        dw s79
        ld hl,0
        ld (v_main_can),hl
L243:
        ld hl,(v_bank)
        ld de,5000
        call r_less
        jp c,L244
        ld hl,(v_won)
        ld a,h
        or l
        jp z,L245
        jp L244
L245:
        call f_empty
        call f_cabinet
        call c_say
        dw s80
L244:
L241:
L238:
        jp L230
L231:
        jp L226
L227:
        ret
c_tiles: ld hl,f_tiles
        ld de,v_tiles_set
        ld bc,2
        jp r_const
c_pal: ld hl,f_pal
        ld de,v_pal_n
        ld bc,4
        jp r_const
c_put: ld hl,f_put
        ld de,v_put_row
        ld bc,6
        jp r_const
c_pic: ld hl,f_pic
        ld de,v_pic_row
        ld bc,6
        jp r_const
c_print: ld hl,f_print
        ld de,v_print_row
        ld bc,6
        jp r_const
c_fill: ld hl,f_fill
        ld de,v_fill_row
        ld bc,10
        jp r_const
c_rnd: ld hl,f_rnd
        ld de,v_rnd_n
        ld bc,2
        jp r_const
c_sfx: ld hl,f_sfx
        ld de,v_sfx_n
        ld bc,2
        jp r_const
c_tune: ld hl,f_tune
        ld de,v_tune_n
        ld bc,2
        jp r_const
c_light: ld hl,f_light
        ld de,v_light_mask
        ld bc,2
        jp r_const
c_wait: ld hl,f_wait
        ld de,v_wait_n
        ld bc,2
        jp r_const
c_waitkey: ld hl,f_waitkey
        ld de,v_waitkey_w
        ld bc,2
        jp r_const
c_say: ld hl,f_say
        ld de,v_say_text
        ld bc,2
        jp r_const
c_help: ld hl,f_help
        ld de,v_help_text
        ld bc,2
        jp r_const
c_pay: ld hl,f_pay
        ld de,v_pay_p
        ld bc,2
        jp r_const
c_ladder: ld hl,f_ladder
        ld de,v_ladder_n
        ld bc,2
        jp r_const
c_square: ld hl,f_square
        ld de,v_square_i
        ld bc,4
        jp r_const
c_squares: ld hl,f_squares
        ld de,v_squares_on
        ld bc,2
        jp r_const
c_on: ld hl,f_on
        ld de,v_on_r
        ld bc,2
        jp r_const
c_offer: ld hl,f_offer
        ld de,v_offer_blink
        ld bc,2
        jp r_const
c_bulbs: ld hl,f_bulbs
        ld de,v_bulbs_row
        ld bc,8
        jp r_const
c_paper: ld hl,f_paper
        ld de,v_paper_c
        ld bc,2
        jp r_const
c_flash: ld hl,f_flash
        ld de,v_flash_n
        ld bc,4
        jp r_const
c_page: ld hl,f_page
        ld de,v_page_text
        ld bc,2
        jp r_const
v_strip:
        db 0,4,1,5,2,0,3,1,7,0,2,4
        db 1,5,3,6,1,0,3,5,2,1,4,0
        db 6,2,1,5,0,3,4,7,2,1,0,4
        db 5,3,0,1,6,4,2,0,5,1,7,3
v_money:
        dw 20,40,60,100,160,240,400,600,1000
v_pays:
        db 1,2,3,4,5,6,7,8
v_steps:
        dw s2,s3,s4,s5,s6,s7,s8,s9,s10
v_names:
        dw s11,s12,s13,s14,s15,s11,s16,s14,s17,s13,s14,s11
        dw s15,s12,s13,s18,s11,s14
v_worth:
        dw 20,60,1,40,2,20,100,40,1000,1,40,20
        dw 2,60,1,200,20,40
v_lift:
        db 2,5,7,7,5,2
v_shake:
        db 21,25,27,26,23,19,15,12,11,12,15,18
        db 19,18,16,15,15,16
v_party:
        db 60,51,15,62
v_dv:
        dw 20,20,20,20,40,120,40,20,20,20,20
s0: db 66,65,78,75,0
s1: db 83,76,65,84,69,0
s2: db 32,32,50,48,80,32,32,0
s3: db 32,32,52,48,80,32,32,0
s4: db 32,32,54,48,80,32,32,0
s5: db 32,32,35,49,32,32,32,0
s6: db 32,35,49,46,54,48,32,0
s7: db 32,35,50,46,52,48,32,0
s8: db 32,32,35,52,32,32,32,0
s9: db 32,32,35,54,32,32,32,0
s10: db 32,32,35,49,48,32,32,0
s11: db 50,48,80,0
s12: db 54,48,80,0
s13: db 79,85,84,0
s14: db 52,48,80,0
s15: db 88,50,32,0
s16: db 35,49,32,0
s17: db 35,49,48,0
s18: db 35,50,32,0
s19: db 83,73,88,32,75,69,89,83,32,79,80,69,78,32,73,84,0
s20: db 72,79,76,68,0
s21: db 67,79,76,76,69,67,84,44,32,79,82,32,85,80,32,65,32,83,84,69,80,63,0
s22: db 67,32,67,79,76,76,69,67,84,32,32,32,71,32,71,65,77,66,76,69,0
s23: db 0
s24: db 73,78,32,84,72,69,32,66,65,78,75,46,0
s25: db 85,80,46,46,46,32,79,82,32,79,85,84,63,0
s26: db 85,80,32,83,72,69,32,71,79,69,83,33,0
s27: db 65,78,68,32,73,84,32,73,83,32,71,79,78,69,46,0
s28: db 84,69,78,32,80,79,85,78,68,83,33,32,74,65,67,75,80,79,84,33,0
s29: db 70,79,85,82,32,80,73,78,84,83,58,32,79,78,69,32,68,65,82,84,0
s30: db 83,80,65,67,69,32,84,72,82,79,87,83,0
s31: db 84,72,69,32,68,65,82,84,83,0
s32: db 68,79,85,66,76,69,32,84,79,80,33,32,76,79,86,69,76,89,46,0
s33: db 84,72,65,84,32,87,73,76,76,32,68,79,46,0
s34: db 70,79,85,82,32,66,69,76,76,83,58,32,87,72,73,67,72,32,79,78,69,63,0
s35: db 49,32,32,50,32,32,51,0
s36: db 84,72,69,32,70,85,76,76,32,66,65,82,82,69,76,33,0
s37: db 84,72,69,82,69,32,87,65,83,32,83,79,77,69,32,76,69,70,84,46,0
s38: db 84,72,69,32,76,79,67,75,45,73,78,0
s39: db 80,79,84,0
s40: db 82,79,76,76,32,79,78,44,32,79,82,32,71,79,32,72,79,77,69,63,0
s41: db 83,80,65,67,69,32,82,79,76,76,32,32,67,32,67,79,76,76,69,67,84,0
s42: db 84,73,77,69,33,32,79,85,84,32,89,79,85,32,71,79,46,0
s43: db 68,79,85,66,76,69,83,32,65,76,76,32,82,79,85,78,68,33,0
s44: db 66,69,72,73,78,68,32,84,72,69,32,66,65,82,58,32,35,49,48,33,0
s45: db 79,78,69,32,77,79,82,69,32,70,79,82,32,84,72,69,32,82,79,65,68,46,0
s46: db 71,79,79,68,32,78,73,71,72,84,44,32,65,76,76,46,0
s47: db 84,72,82,69,69,32,75,69,89,83,33,33,33,0
s48: db 84,72,82,69,69,32,79,70,32,84,72,69,77,33,0
s49: db 84,87,79,32,66,65,71,83,32,79,70,32,67,82,73,83,80,83,46,0
s50: db 78,85,68,71,69,83,58,0
s51: db 49,32,50,32,51,32,78,85,68,71,69,32,32,32,67,32,83,84,79,80,0
s52: db 82,79,85,78,68,32,84,72,69,89,32,71,79,46,46,46,0
s53: db 76,65,68,68,69,82,0
s54: db 68,65,82,84,0
s55: db 66,69,76,76,0
s56: db 65,32,71,79,0
s57: db 84,72,69,32,76,65,78,68,76,79,82,68,32,76,79,79,75,83,32,65,84,32,89,79,85,46,0
s58: db 72,69,32,76,79,79,75,83,32,65,84,32,84,72,69,32,77,65,67,72,73,78,69,46,0
s59: db 84,72,69,78,32,72,69,32,84,65,75,69,83,32,65,32,70,73,86,69,82,32,79,85,84,32,79,70,0
s60: db 84,72,69,32,84,73,76,76,44,32,65,78,68,32,87,82,73,84,69,83,32,73,84,32,68,79,87,78,46,0
s61: db 78,79,32,72,85,82,82,89,46,32,78,79,66,79,68,89,39,83,32,71,79,73,78,71,0
s62: db 65,78,89,87,72,69,82,69,46,32,84,72,69,32,68,79,79,82,32,73,83,32,76,79,67,75,69,68,46,0
s63: db 80,82,69,83,83,32,65,32,75,69,89,0
s64: db 84,72,69,32,77,65,67,72,73,78,69,32,73,83,32,69,77,80,84,89,46,0
s65: db 73,84,32,71,73,86,69,83,32,65,32,76,73,84,84,76,69,32,83,73,71,72,46,0
s66: db 78,79,82,77,65,78,32,67,79,77,69,83,32,79,78,32,72,73,83,32,66,73,67,89,67,76,69,44,0
s67: db 87,73,84,72,32,65,32,83,67,82,69,87,68,82,73,86,69,82,32,65,78,68,32,65,32,66,65,71,0
s68: db 79,70,32,67,79,73,78,83,46,32,72,69,32,83,72,65,75,69,83,32,89,79,85,82,32,72,65,78,68,46,0
s69: db 78,73,78,69,84,69,69,78,32,89,69,65,82,83,44,32,72,69,32,83,65,89,83,46,0
s70: db 78,69,86,69,82,32,83,69,69,78,32,73,84,32,68,79,78,69,46,0
s71: db 70,73,86,69,82,83,32,79,78,32,84,72,69,32,83,76,65,84,69,58,0
s72: db 83,80,65,67,69,32,32,79,78,69,32,77,79,82,69,32,71,79,0
s73: db 69,83,67,32,32,32,32,66,65,67,75,32,84,79,32,66,65,83,73,67,0
s74: db 84,87,79,32,80,73,78,84,32,83,79,70,84,87,65,82,69,32,32,87,73,71,65,78,0
s75: db 84,87,69,78,84,89,32,80,69,78,67,69,32,65,32,71,79,46,0
s76: db 72,79,76,68,32,87,72,65,84,32,89,79,85,32,76,73,75,69,46,0
s77: db 49,32,50,32,51,32,72,79,76,68,32,32,83,80,65,67,69,32,80,76,65,89,0
s78: db 83,80,65,67,69,32,80,76,65,89,32,32,32,69,83,67,32,72,79,77,69,0
s79: db 65,32,70,73,86,69,82,44,32,79,78,32,84,72,69,32,83,76,65,84,69,46,0
s80: db 79,78,69,32,77,79,82,69,44,32,84,72,69,78,63,0
