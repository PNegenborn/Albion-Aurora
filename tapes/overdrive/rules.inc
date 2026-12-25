; Made by tools/penny.js from overdrive.pen. Do not edit.
v_print_row equ 62544
v_print_col equ 62546
v_print_s equ 62548
v_clear_row equ 62550
v_clear_col equ 62552
v_clear_n equ 62554
v_icon_row equ 62556
v_icon_col equ 62558
v_icon_t equ 62560
v_number_row equ 62562
v_number_col equ 62564
v_number_a equ 62566
v_colour_n equ 62568
v_colour_c equ 62570
v_picture_n equ 62572
v_key_r equ 62574
v_key_b equ 62576
v_rnd_n equ 62578
v_points_n equ 62580
v_drop_k equ 62582
v_drop_c equ 62584
v_drop_s equ 62586
v_drop_h equ 62588
v_foe_kind equ 62590
v_foe_x equ 62592
v_foe_y equ 62594
v_foe_how equ 62596
v_foe_angle equ 62598
v_foe_turn equ 62600
v_foe_speed equ 62602
v_foe_time equ 62604
v_foe_then equ 62606
v_foe_hp equ 62608
v_foe_slot equ 62610
v_foe_shoots equ 62612
v_foe_waits equ 62614
v_dive_s equ 62616
v_dive_t equ 62618
v_dive_v equ 62620
v_shot_x equ 62622
v_shot_y equ 62624
v_shot_a equ 62626
v_shot_v equ 62628
v_sfx_n equ 62630
v_music_n equ 62632
v_heat_h equ 62634
v_say_a equ 62636
v_say_b equ 62638
v_middle_s equ 62640
v_digits_row equ 62642
v_digits_col equ 62644
v_digits_n equ 62646
v_gift_x equ 62648
v_gift_y equ 62650
v_take_k equ 62652
v_bang_x equ 62654
v_bang_y equ 62656
v_bang_w equ 62658
v_wait_n equ 62660
v_kind_r equ 62662
v_kind_n equ 62664
v_hits_k equ 62666
v_train_r equ 62668
v_train_k equ 62670
v_vacant_r equ 62672
v_start_a equ 62674
v_start_b equ 62676
v_start_s equ 62678
v_angry_n equ 62680
v_angry_t equ 62682
v_bar_n equ 62684
v_sx equ 62686
v_sy equ 62688
v_safe equ 62690
v_dead equ 62692
v_power equ 62694
v_rapid equ 62696
v_missile equ 62698
v_shield equ 62700
v_auto equ 62702
v_charge equ 62704
v_orb equ 62706
v_orbx equ 62708
v_orby equ 62710
v_aim equ 62712
v_ranks equ 62714
v_dirty equ 62716
v_marching equ 62718
v_stept equ 62720
v_stepn equ 62722
v_fdir equ 62724
v_fx equ 62726
v_fy equ 62728
v_raining equ 62730
v_shoott equ 62732
v_shotv equ 62734
v_got equ 62736
v_kills equ 62738
v_combo equ 62740
v_combot equ 62742
v_mult equ 62744
v_newhud equ 62746
v_grazes equ 62748
v_frozen equ 62750
v_hs equ 62752
v_bosson equ 62754
v_bosshit equ 62756
v_score equ 62758
v_best equ 62762
v_wave equ 62766
v_lives equ 62768
v_bombs equ 62770
v_pt equ 62772
v_rt equ 62774
v_mt equ 62776
v_ot equ 62778
v_msgt equ 62780
v_over equ 62782
v_final equ 62784
v_seconds equ 62786
v_tick equ 62788
v_stress equ 62790
v_mercy equ 62792
v_perfect equ 62794
v_lastfinal equ 62796
v_nextgift equ 62798
v_said equ 62800
v_quiet equ 62802
v_middle_n equ 62804
v_hud_i equ 62806
v_feel_t equ 62808
v_gift_r equ 62810
v_gift_k equ 62812
v_waskey equ 62814
v_step_k equ 62816
v_field_i equ 62818
v_kind_k equ 62820
v_train_i equ 62822
v_train_p equ 62824
v_train_m equ 62826
v_train_h equ 62828
v_rankfire_i equ 62830
v_rankfire_p equ 62832
v_rankfire_k equ 62834
v_vacant_i equ 62836
v_more equ 62838
v_normal_r equ 62840
v_normal_n equ 62842
v_normal_t equ 62844
v_normal_f equ 62846
v_normal_s equ 62848
v_normal_d equ 62850
v_how_long_s equ 62852
v_swarm_t equ 62854
v_swarm_i equ 62856
v_swarm_x equ 62858
v_swarm_a equ 62860
v_swarm_q equ 62862
v_storm_t equ 62864
v_storm_q equ 62866
v_storm_k equ 62868
v_raid_t equ 62870
v_raid_i equ 62872
v_raid_x equ 62874
v_raid_a equ 62876
v_raid_q equ 62878
v_raid_n equ 62880
v_kami_t equ 62882
v_kami_i equ 62884
v_kami_n equ 62886
v_flood_b equ 62888
v_flood_i equ 62890
v_flood_n equ 62892
v_flood_r equ 62894
v_finale_f equ 62896
v_bosswave_n equ 62898
v_bosswave_hp equ 62900
v_bosswave_max equ 62902
v_bosswave_t equ 62904
v_bosswave_s equ 62906
v_bosswave_x equ 62908
v_bosswave_d equ 62910
v_bosswave_a equ 62912
v_bosswave_at equ 62914
v_bosswave_st equ 62916
v_bosswave_i equ 62918
v_bosswave_y equ 62920
v_bar_i equ 62922
v_higher_i equ 62924
v_coins equ 62926
v_another_n equ 62928
v_another_t equ 62930
v_play_i equ 62932
v_play_r equ 62934
v_main_t equ 62936
v_nowall_i equ 62938
f_say:
        call c_clear
        dw 15,0,32
        call c_clear
        dw 17,0,32
        ld hl,15
        push hl
        ld hl,(v_say_a)
        ld (v_middle_s),hl
        call f_middle
        push hl
        ld hl,(v_say_a)
        push hl
        pop hl
        ld (v_print_s),hl
        pop hl
        ld (v_print_col),hl
        pop hl
        ld (v_print_row),hl
        call f_print
        ld hl,17
        push hl
        ld hl,(v_say_b)
        ld (v_middle_s),hl
        call f_middle
        push hl
        ld hl,(v_say_b)
        push hl
        pop hl
        ld (v_print_s),hl
        pop hl
        ld (v_print_col),hl
        pop hl
        ld (v_print_row),hl
        call f_print
        ld hl,110
        ld (v_msgt),hl
        ret
f_middle:
        ld hl,0
        ld (v_middle_n),hl
L1:
        ld hl,(v_middle_s)
        ld de,(v_middle_n)
        add hl,de
        ld l,(hl)
        ld h,0
        ld a,h
        or l
        jp z,L2
        ld hl,(v_middle_n)
        inc hl
        ld (v_middle_n),hl
        jp L1
L2:
        ld hl,32
        ld de,(v_middle_n)
        or a
        sbc hl,de
        ld de,2
        call r_div
        ret
f_digits:
        ld hl,(v_digits_row)
        ld (v_icon_row),hl
        ld hl,(v_digits_col)
        ld (v_icon_col),hl
        ld hl,120
        push hl
        ld hl,(v_digits_n)
        ld de,10
        call r_div
        ld de,10
        call r_mod
        ex de,hl
        pop hl
        add hl,de
        ld (v_icon_t),hl
        call f_icon
        ld hl,(v_digits_row)
        ld (v_icon_row),hl
        ld hl,(v_digits_col)
        inc hl
        ld (v_icon_col),hl
        ld hl,120
        push hl
        ld hl,(v_digits_n)
        ld de,10
        call r_mod
        ex de,hl
        pop hl
        add hl,de
        ld (v_icon_t),hl
        call f_icon
        ret
f_hud:
        ld hl,0
        ld (v_newhud),hl
        call c_number
        dw 0,0,v_score
        call c_number
        dw 0,25,v_best
        call c_print
        dw 0,9,s34
        ld hl,0
        ld (v_digits_row),hl
        ld hl,14
        ld (v_digits_col),hl
        ld hl,(v_wave)
        ld (v_digits_n),hl
        call f_digits
        call c_print
        dw 0,18,s35
        ld hl,0
        ld (v_icon_row),hl
        ld hl,19
        ld (v_icon_col),hl
        ld hl,120
        ld de,(v_mult)
        add hl,de
        ld (v_icon_t),hl
        call f_icon
        ld hl,0
        ld (v_hud_i),hl
L3:
        ld hl,(v_hud_i)
        ld de,5
        call r_less
        jp nc,L4
        ld hl,(v_hud_i)
        inc hl
        ld de,(v_lives)
        call r_less
        jp nc,L5
        ld hl,23
        ld (v_icon_row),hl
        ld hl,(v_hud_i)
        ld (v_icon_col),hl
        ld hl,168
        ld (v_icon_t),hl
        call f_icon
        jp L6
L5:
        ld hl,23
        ld (v_icon_row),hl
        ld hl,(v_hud_i)
        ld (v_icon_col),hl
        ld hl,0
        ld (v_icon_t),hl
        call f_icon
L6:
        ld hl,(v_hud_i)
        ld de,(v_bombs)
        call r_less
        jp nc,L7
        ld hl,23
        ld (v_icon_row),hl
        ld hl,7
        ld de,(v_hud_i)
        add hl,de
        ld (v_icon_col),hl
        ld hl,169
        ld (v_icon_t),hl
        call f_icon
        jp L8
L7:
        ld hl,23
        ld (v_icon_row),hl
        ld hl,7
        ld de,(v_hud_i)
        add hl,de
        ld (v_icon_col),hl
        ld hl,0
        ld (v_icon_t),hl
        call f_icon
L8:
        ld hl,(v_hud_i)
        inc hl
        ld (v_hud_i),hl
        jp L3
L4:
        ld hl,0
        ld (v_hud_i),hl
L9:
        ld hl,(v_hud_i)
        ld de,3
        call r_less
        jp nc,L10
        ld hl,(v_hud_i)
        inc hl
        ld de,(v_power)
        call r_less
        jp nc,L11
        ld hl,23
        ld (v_icon_row),hl
        ld hl,14
        ld de,(v_hud_i)
        add hl,de
        ld (v_icon_col),hl
        ld hl,170
        ld (v_icon_t),hl
        call f_icon
        jp L12
L11:
        ld hl,23
        ld (v_icon_row),hl
        ld hl,14
        ld de,(v_hud_i)
        add hl,de
        ld (v_icon_col),hl
        ld hl,0
        ld (v_icon_t),hl
        call f_icon
L12:
        ld hl,(v_hud_i)
        ld de,(v_rapid)
        call r_less
        jp nc,L13
        ld hl,23
        ld (v_icon_row),hl
        ld hl,18
        ld de,(v_hud_i)
        add hl,de
        ld (v_icon_col),hl
        ld hl,171
        ld (v_icon_t),hl
        call f_icon
        jp L14
L13:
        ld hl,23
        ld (v_icon_row),hl
        ld hl,18
        ld de,(v_hud_i)
        add hl,de
        ld (v_icon_col),hl
        ld hl,0
        ld (v_icon_t),hl
        call f_icon
L14:
        ld hl,(v_hud_i)
        inc hl
        ld (v_hud_i),hl
        jp L9
L10:
        ld hl,(v_missile)
        ld a,h
        or l
        jp z,L15
        call c_icon
        dw 23,22,172
        jp L16
L15:
        call c_icon
        dw 23,22,0
L16:
        ld hl,(v_shield)
        ld a,h
        or l
        jp z,L17
        call c_icon
        dw 23,23,173
        jp L18
L17:
        call c_icon
        dw 23,23,0
L18:
        ld hl,(v_final)
        ld a,h
        or l
        jp z,L19
        call c_print
        dw 23,26,s36
        ld hl,23
        ld (v_digits_row),hl
        ld hl,30
        ld (v_digits_col),hl
        ld hl,(v_seconds)
        ld (v_digits_n),hl
        call f_digits
        jp L20
L19:
        call c_clear
        dw 23,26,6
L20:
        ret
f_feel:
        ld hl,(v_final)
        ld a,h
        or l
        jp z,L21
        ld hl,4
        push hl
        ld hl,(v_seconds)
        ld de,6
        call r_less
        jp nc,L22
        ld hl,1
        jr L23
L22:
        ld hl,0
L23:
        ex de,hl
        pop hl
        add hl,de
        ld (v_feel_t),hl
        jp L24
L21:
        ld hl,(v_bosson)
        ld a,h
        or l
        jp z,L25
        ld hl,4
        ld (v_feel_t),hl
        jp L26
L25:
        ld hl,(v_wave)
        ld de,4
        call r_div
        ld (v_feel_t),hl
        ld de,2
        ex de,hl
        call r_less
        jp nc,L27
        ld hl,2
        ld (v_feel_t),hl
L27:
        ld hl,(v_marching)
        ld a,h
        or l
        jp z,L28
        ld hl,(v_feel_t)
        inc hl
        push hl
        ld hl,(v_ranks)
        ld de,14
        call r_less
        jp nc,L29
        ld hl,1
        jr L30
L29:
        ld hl,0
L30:
        ex de,hl
        pop hl
        add hl,de
        push hl
        ld hl,(v_ranks)
        ld de,5
        call r_less
        jp nc,L31
        ld hl,1
        jr L32
L31:
        ld hl,0
L32:
        ex de,hl
        pop hl
        add hl,de
        ld (v_feel_t),hl
L28:
        ld hl,(v_combo)
        ld de,11
        ex de,hl
        call r_less
        jp nc,L33
        ld hl,(v_feel_t)
        inc hl
        ld (v_feel_t),hl
L33:
L26:
L24:
        ld hl,(v_mercy)
        ld a,h
        or l
        jp z,L34
        ld hl,(v_feel_t)
        ld de,2
        call r_div
        ld (v_feel_t),hl
L34:
        ld hl,(v_feel_t)
        ld de,5
        ex de,hl
        call r_less
        jp nc,L35
        ld hl,5
        ld (v_feel_t),hl
L35:
        ld hl,(v_feel_t)
        ld de,(v_stress)
        ex de,hl
        call r_less
        jp nc,L36
        ld hl,(v_stress)
        inc hl
        ld (v_stress),hl
L36:
        ld hl,(v_feel_t)
        ld de,(v_stress)
        call r_less
        jp nc,L37
        ld hl,(v_stress)
        dec hl
        ld (v_stress),hl
L37:
        ld hl,(v_stress)
        ld (v_heat_h),hl
        call f_heat
        ret
f_gift:
        call c_rnd
        dw 100
        ld (v_gift_r),hl
        ld hl,0
        ld (v_gift_k),hl
        ld hl,(v_gift_r)
        ld de,27
        ex de,hl
        call r_less
        jp nc,L38
        ld hl,1
        ld (v_gift_k),hl
L38:
        ld hl,(v_gift_r)
        ld de,48
        ex de,hl
        call r_less
        jp nc,L39
        ld hl,2
        ld (v_gift_k),hl
L39:
        ld hl,(v_gift_r)
        ld de,62
        ex de,hl
        call r_less
        jp nc,L40
        ld hl,3
        ld (v_gift_k),hl
L40:
        ld hl,(v_gift_r)
        ld de,76
        ex de,hl
        call r_less
        jp nc,L41
        ld hl,4
        ld (v_gift_k),hl
L41:
        ld hl,(v_gift_r)
        ld de,87
        ex de,hl
        call r_less
        jp nc,L42
        ld hl,5
        ld (v_gift_k),hl
L42:
        ld hl,(v_gift_r)
        ld de,97
        ex de,hl
        call r_less
        jp nc,L43
        ld hl,6
        ld (v_gift_k),hl
L43:
        ld hl,(v_gift_k)
        ld a,h
        or l
        jp nz,L44
        ld hl,(v_power)
        ld de,2
        ex de,hl
        call r_less
        jp nc,L44
        ld hl,(v_rapid)
        ld a,h
        or l
        jp nz,L44
        ld hl,1
        ld (v_gift_k),hl
L44:
        ld hl,7
        ld de,(v_gift_k)
        add hl,de
        ld (v_foe_kind),hl
        ld hl,(v_gift_x)
        ld (v_foe_x),hl
        ld hl,(v_gift_y)
        ld (v_foe_y),hl
        ld hl,0
        ld (v_foe_how),hl
        ld hl,0
        ld (v_foe_angle),hl
        ld hl,0
        ld (v_foe_turn),hl
        ld hl,2
        ld (v_foe_speed),hl
        ld hl,0
        ld (v_foe_time),hl
        ld hl,0
        ld (v_foe_then),hl
        ld hl,1
        ld (v_foe_hp),hl
        ld hl,255
        ld (v_foe_slot),hl
        ld hl,0
        ld (v_foe_shoots),hl
        ld hl,0
        ld (v_foe_waits),hl
        call f_foe
        ret
f_take:
        ld hl,(v_take_k)
        ld de,1
        or a
        sbc hl,de
        jp nz,L45
        ld hl,(v_power)
        ld de,3
        call r_less
        jp nc,L46
        ld hl,(v_power)
        inc hl
        ld (v_power),hl
L46:
        ld hl,1100
        ld (v_pt),hl
        call c_say
        dw s37,s3
L45:
        ld hl,(v_take_k)
        ld de,2
        or a
        sbc hl,de
        jp nz,L47
        ld hl,(v_rapid)
        ld de,3
        call r_less
        jp nc,L48
        ld hl,(v_rapid)
        inc hl
        ld (v_rapid),hl
L48:
        ld hl,900
        ld (v_rt),hl
        call c_say
        dw s38,s3
L47:
        ld hl,(v_take_k)
        ld de,3
        or a
        sbc hl,de
        jp nz,L49
        ld hl,1
        ld (v_missile),hl
        ld hl,1000
        ld (v_mt),hl
        call c_say
        dw s39,s3
L49:
        ld hl,(v_take_k)
        ld de,4
        or a
        sbc hl,de
        jp nz,L50
        ld hl,(v_bombs)
        ld de,5
        call r_less
        jp nc,L51
        ld hl,(v_bombs)
        inc hl
        ld (v_bombs),hl
L51:
        call c_say
        dw s40,s41
L50:
        ld hl,(v_take_k)
        ld de,5
        or a
        sbc hl,de
        jp nz,L52
        ld hl,1
        ld (v_shield),hl
        call c_say
        dw s42,s3
L52:
        ld hl,(v_take_k)
        ld de,6
        or a
        sbc hl,de
        jp nz,L53
        ld hl,4
        ld (v_power),hl
        ld hl,4
        ld (v_rapid),hl
        ld hl,500
        ld (v_ot),hl
        ld hl,500
        ld (v_pt),hl
        ld hl,500
        ld (v_rt),hl
        call c_say
        dw s43,s44
        call c_sfx
        dw 10
L53:
        ld hl,(v_take_k)
        ld de,7
        or a
        sbc hl,de
        jp nz,L54
        ld hl,(v_lives)
        ld de,6
        call r_less
        jp nc,L55
        ld hl,(v_lives)
        inc hl
        ld (v_lives),hl
L55:
        call c_say
        dw s45,s46
L54:
        call c_points
        dw 16
        ld hl,1
        ld (v_newhud),hl
        ret
f_weapons:
        ld hl,(v_pt)
        ld a,h
        or l
        jp z,L56
        ld hl,(v_pt)
        dec hl
        ld (v_pt),hl
        ld a,h
        or l
        jp z,L58
        jp L57
L58:
        ld hl,(v_power)
        dec hl
        ld (v_power),hl
        ld de,2
        ex de,hl
        call r_less
        jp nc,L59
        ld hl,2
        ld (v_power),hl
L59:
        ld hl,(v_power)
        ld de,1
        call r_less
        jp nc,L60
        ld hl,1
        ld (v_power),hl
L60:
        ld hl,(v_power)
        ld de,1
        ex de,hl
        call r_less
        jp nc,L61
        ld hl,500
        ld (v_pt),hl
L61:
        ld hl,1
        ld (v_newhud),hl
L57:
L56:
        ld hl,(v_rt)
        ld a,h
        or l
        jp z,L62
        ld hl,(v_rt)
        dec hl
        ld (v_rt),hl
        ld a,h
        or l
        jp z,L64
        jp L63
L64:
        ld hl,(v_rapid)
        ld a,h
        or l
        jp z,L65
        ld hl,(v_rapid)
        dec hl
        ld (v_rapid),hl
L65:
        ld hl,(v_rapid)
        ld de,2
        ex de,hl
        call r_less
        jp nc,L66
        ld hl,1
        ld (v_rapid),hl
L66:
        ld hl,(v_rapid)
        ld a,h
        or l
        jp z,L67
        ld hl,400
        ld (v_rt),hl
L67:
        ld hl,1
        ld (v_newhud),hl
L63:
L62:
        ld hl,(v_mt)
        ld a,h
        or l
        jp z,L68
        ld hl,(v_mt)
        dec hl
        ld (v_mt),hl
        ld a,h
        or l
        jp z,L70
        jp L69
L70:
        ld hl,0
        ld (v_missile),hl
        ld hl,1
        ld (v_newhud),hl
L69:
L68:
        ld hl,(v_ot)
        ld a,h
        or l
        jp z,L71
        ld hl,(v_ot)
        dec hl
        ld (v_ot),hl
        ld de,7
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld a,h
        or l
        jp z,L72
        call c_colour
        dw 14,1
        jp L73
L72:
        call c_colour
        dw 14,51
L73:
        ld hl,(v_ot)
        ld a,h
        or l
        jp z,L75
        jp L74
L75:
        call c_colour
        dw 14,1
L74:
L71:
        ret
f_bang:
        ld hl,14
        ld (v_foe_kind),hl
        ld hl,(v_bang_x)
        ld (v_foe_x),hl
        ld hl,(v_bang_y)
        ld (v_foe_y),hl
        ld hl,0
        ld (v_foe_how),hl
        ld hl,0
        ld (v_foe_angle),hl
        ld hl,0
        ld (v_foe_turn),hl
        ld hl,1
        ld (v_foe_speed),hl
        ld hl,0
        ld (v_foe_time),hl
        ld hl,0
        ld (v_foe_then),hl
        ld hl,1
        ld (v_foe_hp),hl
        ld hl,255
        ld (v_foe_slot),hl
        ld hl,0
        ld (v_foe_shoots),hl
        ld hl,(v_bang_w)
        ld (v_foe_waits),hl
        call f_foe
        ret
f_dying:
        ld hl,(v_dead)
        ld de,1
        or a
        sbc hl,de
        jp nz,L76
        ld hl,(v_lives)
        dec hl
        ld (v_lives),hl
        ld hl,0
        ld (v_perfect),hl
        ld hl,0
        ld (v_combo),hl
        ld hl,1
        ld (v_mult),hl
        ld hl,500
        ld (v_mercy),hl
        call f_noshots
        ld hl,0
        ld (v_orb),hl
        ld hl,0
        ld (v_charge),hl
        ld hl,(v_power)
        ld de,1
        ex de,hl
        call r_less
        jp nc,L77
        ld hl,(v_power)
        dec hl
        ld (v_power),hl
L77:
        ld hl,(v_rapid)
        ld a,h
        or l
        jp z,L78
        ld hl,(v_rapid)
        dec hl
        ld (v_rapid),hl
L78:
        ld hl,0
        ld (v_missile),hl
        ld hl,0
        ld (v_ot),hl
        call c_colour
        dw 14,1
        ld hl,(v_sx)
        ld (v_bang_x),hl
        ld hl,(v_sy)
        ld (v_bang_y),hl
        ld hl,0
        ld (v_bang_w),hl
        call f_bang
        ld hl,(v_sx)
        ld de,8
        or a
        sbc hl,de
        ld (v_bang_x),hl
        ld hl,(v_sy)
        ld de,6
        or a
        sbc hl,de
        ld (v_bang_y),hl
        ld hl,4
        ld (v_bang_w),hl
        call f_bang
        ld hl,(v_sx)
        ld de,8
        add hl,de
        ld (v_bang_x),hl
        ld hl,(v_sy)
        ld de,4
        add hl,de
        ld (v_bang_y),hl
        ld hl,7
        ld (v_bang_w),hl
        call f_bang
        ld hl,(v_sx)
        ld (v_bang_x),hl
        ld hl,(v_sy)
        ld de,8
        or a
        sbc hl,de
        ld (v_bang_y),hl
        ld hl,11
        ld (v_bang_w),hl
        call f_bang
        ld hl,8
        ld (v_frozen),hl
        ld hl,(v_lives)
        ld a,h
        or l
        jp z,L79
        call c_rnd
        dw 5
        add hl,hl
        ld de,v_OUCH
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld (v_say_a),hl
        ld hl,s3
        ld (v_say_b),hl
        call f_say
        jp L80
L79:
        call c_say
        dw s47,s3
L80:
        ld hl,1
        ld (v_newhud),hl
L76:
        ld hl,(v_dead)
        inc hl
        ld (v_dead),hl
        ld de,75
        ex de,hl
        call r_less
        jp nc,L81
        ld hl,(v_lives)
        ld a,h
        or l
        jp z,L82
        ld hl,0
        ld (v_dead),hl
        ld hl,130
        ld (v_safe),hl
        ld hl,120
        ld (v_sx),hl
        ld hl,146
        ld (v_sy),hl
        ld hl,(v_bosson)
        ld a,h
        or l
        jp z,L83
        call c_gift
        dw 80,100
        call c_gift
        dw 150,100
L83:
        jp L84
L82:
        ld hl,1
        ld (v_over),hl
L84:
L81:
        ret
f_step:
        call f_frame
        ld hl,(v_tick)
        inc hl
        ld (v_tick),hl
        ld hl,(v_msgt)
        ld a,h
        or l
        jp z,L85
        ld hl,(v_msgt)
        dec hl
        ld (v_msgt),hl
        ld a,h
        or l
        jp z,L87
        jp L86
L87:
        call c_clear
        dw 15,0,32
        call c_clear
        dw 17,0,32
L86:
L85:
        call f_weapons
        ld hl,(v_mercy)
        ld a,h
        or l
        jp z,L88
        ld hl,(v_mercy)
        dec hl
        ld (v_mercy),hl
L88:
        ld hl,(v_tick)
        ld de,31
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld a,h
        or l
        jp nz,L89
        call f_feel
L89:
        ld hl,(v_newhud)
        ld a,h
        or l
        jp z,L90
        call f_hud
L90:
        ld hl,(v_got)
        ld a,h
        or l
        jp z,L91
        ld hl,(v_got)
        ld (v_step_k),hl
        ld hl,0
        ld (v_got),hl
        ld hl,(v_step_k)
        ld (v_take_k),hl
        call f_take
L91:
        ld hl,(v_kills)
        ld de,(v_nextgift)
        ex de,hl
        call r_less
        jp nc,L92
        ld hl,0
        ld (v_kills),hl
        ld hl,11
        push hl
        call c_rnd
        dw 7
        ex de,hl
        pop hl
        add hl,de
        ld (v_nextgift),hl
        ld hl,61590
        ld l,(hl)
        ld h,0
        ld (v_gift_x),hl
        ld hl,61591
        ld l,(hl)
        ld h,0
        ld (v_gift_y),hl
        call f_gift
L92:
        ld hl,(v_combo)
        ld de,15
        or a
        sbc hl,de
        jp nz,L98
        jp L99
L98:
        ld hl,(v_combo)
        ld de,30
        or a
        sbc hl,de
        jp nz,L96
L99:
        jp L97
L96:
        ld hl,(v_combo)
        ld de,60
        or a
        sbc hl,de
        jp nz,L94
L97:
        jp L95
L94:
        ld hl,(v_combo)
        ld de,100
        or a
        sbc hl,de
        jp nz,L93
L95:
        ld hl,(v_said)
        ld de,(v_combo)
        or a
        sbc hl,de
        jp z,L100
        ld hl,(v_combo)
        ld (v_said),hl
        ld hl,(v_combo)
        ld de,15
        or a
        sbc hl,de
        jp nz,L101
        call c_say
        dw s48,s3
L101:
        ld hl,(v_combo)
        ld de,30
        or a
        sbc hl,de
        jp nz,L102
        call c_say
        dw s49,s3
L102:
        ld hl,(v_combo)
        ld de,60
        or a
        sbc hl,de
        jp nz,L103
        call c_say
        dw s50,s3
L103:
        ld hl,(v_combo)
        ld de,100
        or a
        sbc hl,de
        jp nz,L104
        call c_say
        dw s51,s3
L104:
L100:
L93:
        ld hl,(v_combo)
        ld a,h
        or l
        jp nz,L105
        ld hl,0
        ld (v_said),hl
L105:
        ld hl,(v_dead)
        ld a,h
        or l
        jp z,L106
        call f_dying
L106:
        call c_key
        dw 5,4
        ld (v_step_k),hl
        ld a,h
        or l
        jp z,L107
        ld hl,(v_waskey)
        ld a,h
        or l
        jp z,L108
        jp L107
L108:
        ld hl,(v_bombs)
        ld a,h
        or l
        jp z,L107
        ld hl,(v_dead)
        ld a,h
        or l
        jp z,L109
        jp L107
L109:
        ld hl,(v_bombs)
        dec hl
        ld (v_bombs),hl
        call f_blast
        ld hl,(v_bosshit)
        ld de,12
        add hl,de
        ld (v_bosshit),hl
        ld hl,40
        ld (v_safe),hl
        ld hl,6
        ld (v_frozen),hl
        call c_colour
        dw 0,63
        call f_frame
        call f_frame
        call c_colour
        dw 0,21
        call f_frame
        call f_frame
        call c_colour
        dw 0,0
        call c_sfx
        dw 11
        ld hl,1
        ld (v_newhud),hl
L107:
        ld hl,(v_step_k)
        ld (v_waskey),hl
        call c_key
        dw 5,128
        ld a,h
        or l
        jp z,L110
        ld hl,(v_quiet)
        ld a,h
        or l
        jp z,L113
        jp L111
L113:
        ld hl,1
        jr L112
L111:
        ld hl,0
L112:
        ld (v_quiet),hl
        ld a,h
        or l
        jp z,L114
        call c_music
        dw 0
        jp L115
L114:
        ld hl,1
        ld de,(v_bosson)
        add hl,de
        ld (v_music_n),hl
        call f_music
L115:
L116:
        call c_key
        dw 5,128
        ld a,h
        or l
        jp z,L117
        call f_frame0
        jp L116
L117:
L110:
        call c_key
        dw 3,2
        ld a,h
        or l
        jp z,L118
        call c_say
        dw s52,s3
        call c_music
        dw 0
L119:
        call c_key
        dw 3,2
        ld a,h
        or l
        jp z,L120
        call f_frame0
        jp L119
L120:
L121:
        call c_key
        dw 3,2
        ld a,h
        or l
        jp z,L123
        jp L122
L123:
        call f_frame0
        jp L121
L122:
L124:
        call c_key
        dw 3,2
        ld a,h
        or l
        jp z,L125
        call f_frame0
        jp L124
L125:
        ld hl,(v_quiet)
        ld a,h
        or l
        jp z,L127
        jp L126
L127:
        ld hl,1
        ld de,(v_bosson)
        add hl,de
        ld (v_music_n),hl
        call f_music
L126:
L118:
        call c_key
        dw 1,32
        ld a,h
        or l
        jp z,L128
        ld hl,2
        ld (v_over),hl
L128:
        ret
f_frame0:
        ld hl,2
        ld (v_frozen),hl
        call f_frame
        ret
f_wait:
L129:
        ld hl,(v_wait_n)
        ld a,h
        or l
        jp z,L130
        ld hl,(v_over)
        ld a,h
        or l
        jp z,L131
        jp L130
L131:
        call f_step
        ld hl,(v_wait_n)
        dec hl
        ld (v_wait_n),hl
        jp L129
L130:
        ret
f_field:
        ld hl,0
        ld (v_ranks),hl
        ld hl,0
        ld (v_marching),hl
        ld hl,0
        ld (v_dirty),hl
        ld hl,0
        ld (v_raining),hl
        ld hl,0
        ld (v_hs),hl
        ld hl,16
        ld (v_fx),hl
        ld hl,3
        ld (v_fy),hl
        ld hl,1
        ld (v_fdir),hl
        ld hl,1
        ld (v_stept),hl
        ld hl,0
        ld (v_field_i),hl
L132:
        ld hl,(v_field_i)
        ld de,48
        call r_less
        jp nc,L133
        ld hl,61776
        ld de,(v_field_i)
        add hl,de
        push hl
        ld hl,0
        ld a,l
        pop hl
        ld (hl),a
        ld hl,(v_field_i)
        inc hl
        ld (v_field_i),hl
        jp L132
L133:
        ld hl,0
        ld (v_field_i),hl
L134:
        ld hl,(v_field_i)
        ld de,6
        call r_less
        jp nc,L135
        ld hl,61598
        ld de,(v_field_i)
        add hl,de
        push hl
        ld hl,3
        push hl
        ld hl,(v_field_i)
        add hl,hl
        ex de,hl
        pop hl
        add hl,de
        ld a,l
        pop hl
        ld (hl),a
        ld hl,61604
        ld de,(v_field_i)
        add hl,de
        push hl
        ld hl,16
        ld a,l
        pop hl
        ld (hl),a
        ld hl,(v_field_i)
        inc hl
        ld (v_field_i),hl
        jp L134
L135:
        ld hl,0
        ld (v_field_i),hl
L136:
        ld hl,(v_field_i)
        ld de,14
        call r_less
        jp nc,L137
        ld hl,62368
        push hl
        ld hl,(v_field_i)
        add hl,hl
        add hl,hl
        add hl,hl
        ex de,hl
        pop hl
        add hl,de
        push hl
        ld hl,0
        ld a,l
        pop hl
        ld (hl),a
        ld hl,(v_field_i)
        inc hl
        ld (v_field_i),hl
        jp L136
L137:
        call f_nofoes
        call f_noshots
        ret
f_kind:
        ld hl,(v_kind_n)
        ld de,(v_kind_r)
        or a
        sbc hl,de
        push hl
        ld hl,(v_wave)
        ld de,2
        call r_div
        ex de,hl
        pop hl
        add hl,de
        ld (v_kind_k),hl
        ld de,2
        call r_less
        jp nc,L138
        ld hl,1
        ret
L138:
        ld hl,(v_kind_k)
        ld de,4
        call r_less
        jp nc,L139
        ld hl,2
        ret
L139:
        ld hl,(v_kind_k)
        ld de,6
        call r_less
        jp nc,L140
        ld hl,3
        ret
L140:
        ld hl,4
        ret
f_hits:
        ld hl,(v_hits_k)
        ld de,4
        or a
        sbc hl,de
        jp nz,L141
        ld hl,3
        ret
L141:
        ld hl,(v_hits_k)
        ld de,3
        or a
        sbc hl,de
        jp nz,L142
        ld hl,2
        ret
L142:
        ld hl,(v_wave)
        ld de,9
        ex de,hl
        call r_less
        jp nc,L143
        ld hl,2
        ret
L143:
        ld hl,1
        ret
f_train:
        call c_rnd
        dw 6
        ld (v_train_p),hl
        call c_rnd
        dw 2
        ld (v_train_m),hl
        ld hl,(v_train_k)
        ld (v_hits_k),hl
        call f_hits
        ld (v_train_h),hl
        call c_sfx
        dw 7
        ld hl,0
        ld (v_train_i),hl
L144:
        ld hl,(v_train_i)
        ld de,8
        call r_less
        jp nc,L145
        ld hl,(v_train_m)
        ld a,h
        or l
        jp z,L146
        ld hl,(v_train_i)
        ld de,1
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld a,h
        or l
        jp z,L146
        ld hl,(v_train_k)
        ld (v_foe_kind),hl
        ld hl,240
        push hl
        ld hl,(v_train_p)
        ld de,v_INX
        add hl,de
        ld l,(hl)
        ld h,0
        ex de,hl
        pop hl
        or a
        sbc hl,de
        ld (v_foe_x),hl
        ld hl,232
        ld (v_foe_y),hl
        ld hl,1
        ld (v_foe_how),hl
        ld hl,256
        push hl
        ld hl,(v_train_p)
        ld de,v_INA
        add hl,de
        ld l,(hl)
        ld h,0
        ex de,hl
        pop hl
        or a
        sbc hl,de
        ld (v_foe_angle),hl
        ld hl,256
        push hl
        ld hl,(v_train_p)
        ld de,v_INT
        add hl,de
        ld l,(hl)
        ld h,0
        ex de,hl
        pop hl
        or a
        sbc hl,de
        ld (v_foe_turn),hl
        ld hl,6
        ld (v_foe_speed),hl
        ld hl,64
        ld (v_foe_time),hl
        ld hl,3
        ld (v_foe_then),hl
        ld hl,(v_train_h)
        ld (v_foe_hp),hl
        ld hl,(v_train_r)
        add hl,hl
        add hl,hl
        add hl,hl
        ld de,7
        add hl,de
        push hl
        ld hl,(v_train_i)
        ld de,2
        call r_div
        ex de,hl
        pop hl
        or a
        sbc hl,de
        ld (v_foe_slot),hl
        ld hl,0
        ld (v_foe_shoots),hl
        ld hl,(v_train_i)
        ld de,5
        call r_mul
        ld (v_foe_waits),hl
        call f_foe
        jp L147
L146:
        ld hl,(v_train_m)
        ld a,h
        or l
        jp z,L148
        ld hl,(v_train_k)
        ld (v_foe_kind),hl
        ld hl,(v_train_p)
        ld de,v_INX
        add hl,de
        ld l,(hl)
        ld h,0
        ld (v_foe_x),hl
        ld hl,232
        ld (v_foe_y),hl
        ld hl,1
        ld (v_foe_how),hl
        ld hl,(v_train_p)
        ld de,v_INA
        add hl,de
        ld l,(hl)
        ld h,0
        ld (v_foe_angle),hl
        ld hl,(v_train_p)
        ld de,v_INT
        add hl,de
        ld l,(hl)
        ld h,0
        ld (v_foe_turn),hl
        ld hl,6
        ld (v_foe_speed),hl
        ld hl,64
        ld (v_foe_time),hl
        ld hl,3
        ld (v_foe_then),hl
        ld hl,(v_train_h)
        ld (v_foe_hp),hl
        ld hl,(v_train_r)
        add hl,hl
        add hl,hl
        add hl,hl
        push hl
        ld hl,(v_train_i)
        ld de,2
        call r_div
        ex de,hl
        pop hl
        add hl,de
        ld (v_foe_slot),hl
        ld hl,0
        ld (v_foe_shoots),hl
        ld hl,(v_train_i)
        ld de,5
        call r_mul
        ld (v_foe_waits),hl
        call f_foe
        jp L149
L148:
        ld hl,(v_train_k)
        ld (v_foe_kind),hl
        ld hl,(v_train_p)
        ld de,v_INX
        add hl,de
        ld l,(hl)
        ld h,0
        ld (v_foe_x),hl
        ld hl,232
        ld (v_foe_y),hl
        ld hl,1
        ld (v_foe_how),hl
        ld hl,(v_train_p)
        ld de,v_INA
        add hl,de
        ld l,(hl)
        ld h,0
        ld (v_foe_angle),hl
        ld hl,(v_train_p)
        ld de,v_INT
        add hl,de
        ld l,(hl)
        ld h,0
        ld (v_foe_turn),hl
        ld hl,6
        ld (v_foe_speed),hl
        ld hl,64
        ld (v_foe_time),hl
        ld hl,3
        ld (v_foe_then),hl
        ld hl,(v_train_h)
        ld (v_foe_hp),hl
        ld hl,(v_train_r)
        add hl,hl
        add hl,hl
        add hl,hl
        ld de,(v_train_i)
        add hl,de
        ld (v_foe_slot),hl
        ld hl,0
        ld (v_foe_shoots),hl
        ld hl,(v_train_i)
        ld de,6
        call r_mul
        ld (v_foe_waits),hl
        call f_foe
L149:
L147:
        ld hl,(v_train_i)
        inc hl
        ld (v_train_i),hl
        jp L144
L145:
        ret
f_rankfire:
        call c_rnd
        dw 48
        ld (v_rankfire_p),hl
        ld hl,0
        ld (v_rankfire_i),hl
L150:
        ld hl,(v_rankfire_i)
        ld de,12
        call r_less
        jp nc,L151
        ld hl,61776
        ld de,(v_rankfire_p)
        add hl,de
        ld l,(hl)
        ld h,0
        ld (v_rankfire_k),hl
        ld a,h
        or l
        jp z,L152
        ld hl,(v_fx)
        add hl,hl
        push hl
        ld hl,(v_rankfire_p)
        ld de,8
        call r_mod
        ld de,24
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        ld de,7
        add hl,de
        ld (v_shot_x),hl
        ld hl,(v_fy)
        push hl
        ld hl,(v_rankfire_p)
        ld de,8
        call r_div
        add hl,hl
        ex de,hl
        pop hl
        add hl,de
        add hl,hl
        add hl,hl
        add hl,hl
        ld de,14
        add hl,de
        ld (v_shot_y),hl
        ld hl,0
        ld (v_shot_a),hl
        ld hl,(v_shotv)
        ld (v_shot_v),hl
        call f_shot
        ret
L152:
        ld hl,(v_rankfire_p)
        ld de,5
        add hl,de
        ld (v_rankfire_p),hl
        ld de,47
        ex de,hl
        call r_less
        jp nc,L153
        ld hl,(v_rankfire_p)
        ld de,48
        or a
        sbc hl,de
        ld (v_rankfire_p),hl
L153:
        ld hl,(v_rankfire_i)
        inc hl
        ld (v_rankfire_i),hl
        jp L150
L151:
        ret
f_vacant:
        ld hl,0
        ld (v_vacant_i),hl
L154:
        ld hl,(v_vacant_i)
        ld de,8
        call r_less
        jp nc,L155
        ld hl,61776
        push hl
        ld hl,(v_vacant_r)
        add hl,hl
        add hl,hl
        add hl,hl
        ex de,hl
        pop hl
        add hl,de
        ld de,(v_vacant_i)
        add hl,de
        ld l,(hl)
        ld h,0
        ld a,h
        or l
        jp z,L156
        ld hl,0
        ret
L156:
        ld hl,(v_vacant_i)
        inc hl
        ld (v_vacant_i),hl
        jp L154
L155:
        ld hl,0
        ld (v_vacant_i),hl
L157:
        ld hl,(v_vacant_i)
        ld de,16
        call r_less
        jp nc,L158
        ld hl,61952
        push hl
        ld hl,(v_vacant_i)
        ld de,16
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        ld l,(hl)
        ld h,0
        ld a,h
        or l
        jp z,L159
        ld hl,61952
        push hl
        ld hl,(v_vacant_i)
        ld de,16
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        ld de,12
        add hl,de
        ld l,(hl)
        ld h,0
        ld de,8
        call r_div
        ld de,(v_vacant_r)
        or a
        sbc hl,de
        jp nz,L159
        ld hl,0
        ret
L159:
        ld hl,(v_vacant_i)
        inc hl
        ld (v_vacant_i),hl
        jp L157
L158:
        ld hl,1
        ret
f_normal:
        call f_field
        ld hl,(v_wave)
        ld (v_normal_f),hl
        ld de,9
        ex de,hl
        call r_less
        jp nc,L160
        ld hl,9
        ld (v_normal_f),hl
L160:
        ld hl,2
        push hl
        ld hl,(v_wave)
        ld de,2
        call r_div
        ex de,hl
        pop hl
        add hl,de
        ld (v_normal_n),hl
        ld de,5
        ex de,hl
        call r_less
        jp nc,L161
        ld hl,5
        ld (v_normal_n),hl
L161:
        ld hl,3
        push hl
        ld hl,(v_normal_f)
        ld de,3
        call r_div
        ex de,hl
        pop hl
        add hl,de
        ld (v_shotv),hl
        ld hl,60
        push hl
        ld hl,(v_normal_f)
        ld de,3
        call r_mul
        ex de,hl
        pop hl
        or a
        sbc hl,de
        ld (v_shoott),hl
        ld hl,1
        ld (v_perfect),hl
        call c_wait
        dw 50
        ld hl,0
        ld (v_normal_r),hl
L162:
        ld hl,(v_normal_r)
        ld de,(v_normal_n)
        call r_less
        jp nc,L163
        ld hl,(v_over)
        ld a,h
        or l
        jp z,L164
        jp L163
L164:
        ld hl,(v_normal_r)
        push hl
        ld hl,(v_normal_r)
        ld (v_kind_r),hl
        ld hl,(v_normal_n)
        ld (v_kind_n),hl
        call f_kind
        push hl
        pop hl
        ld (v_train_k),hl
        pop hl
        ld (v_train_r),hl
        call f_train
        ld hl,(v_normal_r)
        inc hl
        ld (v_normal_r),hl
        ld de,(v_normal_n)
        call r_less
        jp nc,L165
        ld hl,(v_normal_r)
        push hl
        ld hl,(v_normal_r)
        ld (v_kind_r),hl
        ld hl,(v_normal_n)
        ld (v_kind_n),hl
        call f_kind
        push hl
        pop hl
        ld (v_train_k),hl
        pop hl
        ld (v_train_r),hl
        call f_train
        ld hl,(v_normal_r)
        inc hl
        ld (v_normal_r),hl
L165:
L166:
        call f_flying
        ld a,h
        or l
        jp z,L167
        ld hl,(v_over)
        ld a,h
        or l
        jp z,L168
        jp L167
L168:
        call f_step
        jp L166
L167:
        jp L162
L163:
        ld hl,(v_over)
        ld a,h
        or l
        jp z,L169
        ret
L169:
        ld hl,1
        ld (v_marching),hl
        ld hl,6
        ld (v_stepn),hl
        ld hl,60
        ld (v_normal_t),hl
        ld hl,40
        ld (v_normal_s),hl
        ld hl,1
        ld (v_more),hl
        call c_say
        dw s53,s3
L170:
        ld hl,(v_ranks)
        ld a,h
        or l
        jp z,L172
        jp L173
L172:
        call f_flying
        ld a,h
        or l
        jp z,L171
L173:
        ld hl,(v_over)
        ld a,h
        or l
        jp z,L174
        jp L171
L174:
        call f_step
        ld hl,(v_dead)
        ld a,h
        or l
        jp z,L175
        ld hl,40
        ld (v_normal_t),hl
L175:
        ld hl,(v_more)
        ld a,h
        or l
        jp z,L176
        ld hl,(v_dead)
        ld a,h
        or l
        jp z,L177
        jp L176
L177:
        ld hl,(v_ranks)
        ld de,7
        call r_less
        jp nc,L176
        call f_flying
        ld de,4
        call r_less
        jp nc,L176
        ld hl,0
        ld (v_more),hl
        ld hl,0
        ld (v_normal_r),hl
L178:
        ld hl,(v_normal_r)
        ld de,5
        call r_less
        jp nc,L179
        ld hl,(v_normal_r)
        ld (v_vacant_r),hl
        call f_vacant
        ld a,h
        or l
        jp z,L180
        jp L179
L180:
        ld hl,(v_normal_r)
        inc hl
        ld (v_normal_r),hl
        jp L178
L179:
        ld hl,(v_normal_r)
        ld (v_vacant_r),hl
        call f_vacant
        ld a,h
        or l
        jp z,L181
        call c_say
        dw s54,s55
        call c_sfx
        dw 9
        ld hl,(v_normal_r)
        push hl
        call c_rnd
        dw 2
        ld (v_kind_r),hl
        ld hl,(v_normal_n)
        ld (v_kind_n),hl
        call f_kind
        push hl
        pop hl
        ld (v_train_k),hl
        pop hl
        ld (v_train_r),hl
        call f_train
        ld hl,(v_normal_r)
        ld de,5
        call r_less
        jp nc,L182
        ld hl,(v_wave)
        ld de,3
        ex de,hl
        call r_less
        jp nc,L182
        ld hl,(v_normal_r)
        inc hl
        ld (v_vacant_r),hl
        call f_vacant
        ld a,h
        or l
        jp z,L182
        call c_wait
        dw 45
        ld hl,(v_normal_r)
        inc hl
        ld (v_train_r),hl
        ld hl,1
        push hl
        call c_rnd
        dw 3
        ex de,hl
        pop hl
        add hl,de
        ld (v_train_k),hl
        call f_train
L182:
L181:
L176:
        ld hl,1
        push hl
        ld hl,(v_ranks)
        ld de,9
        call r_div
        ex de,hl
        pop hl
        add hl,de
        ld (v_stepn),hl
        ld hl,8
        push hl
        ld hl,(v_normal_f)
        add hl,hl
        ex de,hl
        pop hl
        add hl,de
        ld (v_normal_d),hl
        ld hl,(v_mercy)
        ld a,h
        or l
        jp z,L183
        ld hl,(v_normal_d)
        ld de,2
        call r_div
        ld (v_normal_d),hl
L183:
        ld hl,(v_normal_t)
        dec hl
        ld (v_normal_t),hl
        ld a,h
        or l
        jp nz,L184
        ld hl,92
        push hl
        ld hl,(v_normal_f)
        ld de,6
        call r_mul
        ex de,hl
        pop hl
        or a
        sbc hl,de
        push hl
        ld hl,(v_stress)
        ld de,3
        call r_shl
        ex de,hl
        pop hl
        or a
        sbc hl,de
        ld (v_normal_t),hl
        ld de,20
        call r_less
        jp nc,L185
        ld hl,20
        ld (v_normal_t),hl
L185:
        ld hl,(v_normal_t)
        ld de,200
        ex de,hl
        call r_less
        jp nc,L186
        ld hl,20
        ld (v_normal_t),hl
L186:
        call f_flying
        push hl
        ld hl,3
        push hl
        ld hl,(v_normal_f)
        ld de,2
        call r_div
        ex de,hl
        pop hl
        add hl,de
        ex de,hl
        pop hl
        call r_less
        jp nc,L187
        call c_rnd
        dw 48
        ld (v_dive_s),hl
        ld hl,2
        push hl
        ld hl,(v_normal_f)
        ld de,4
        ex de,hl
        call r_less
        jp nc,L188
        ld hl,1
        jr L189
L188:
        ld hl,0
L189:
        ex de,hl
        pop hl
        add hl,de
        ld (v_dive_t),hl
        ld hl,4
        push hl
        ld hl,(v_normal_f)
        ld de,4
        call r_div
        ex de,hl
        pop hl
        add hl,de
        ld (v_dive_v),hl
        call f_dive
L187:
        call c_rnd
        dw 100
        push hl
        ld hl,10
        push hl
        ld hl,(v_normal_f)
        ld de,5
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        ex de,hl
        pop hl
        call r_less
        jp nc,L190
        call f_flying
        push hl
        ld hl,5
        push hl
        ld hl,(v_normal_f)
        ld de,3
        call r_div
        ex de,hl
        pop hl
        add hl,de
        ex de,hl
        pop hl
        call r_less
        jp nc,L190
        call c_rnd
        dw 48
        ld (v_dive_s),hl
        ld hl,3
        ld (v_dive_t),hl
        ld hl,4
        push hl
        ld hl,(v_normal_f)
        ld de,4
        call r_div
        ex de,hl
        pop hl
        add hl,de
        ld (v_dive_v),hl
        call f_dive
L190:
L184:
        ld hl,(v_normal_s)
        dec hl
        ld (v_normal_s),hl
        ld a,h
        or l
        jp nz,L191
        ld hl,60
        push hl
        ld hl,(v_normal_f)
        add hl,hl
        add hl,hl
        ex de,hl
        pop hl
        or a
        sbc hl,de
        push hl
        ld hl,(v_stress)
        ld de,3
        call r_mul
        ex de,hl
        pop hl
        or a
        sbc hl,de
        ld (v_normal_s),hl
        ld de,12
        call r_less
        jp nc,L192
        ld hl,12
        ld (v_normal_s),hl
L192:
        ld hl,(v_dead)
        ld a,h
        or l
        jp z,L194
        jp L193
L194:
        call f_rankfire
L193:
L191:
        call c_rnd
        dw 256
        ld a,h
        or l
        jp nz,L195
        call c_rnd
        dw 4
        ld a,h
        or l
        jp nz,L195
        call c_foe
        dw 5,0,14,0,64,0,3,0,0,1,255,50,0
        call c_sfx
        dw 12
L195:
        jp L170
L171:
        ld hl,0
        ld (v_marching),hl
        ret
f_start:
        ld hl,(v_start_a)
        ld (v_say_a),hl
        ld hl,(v_start_b)
        ld (v_say_b),hl
        call f_say
        call c_sfx
        dw 9
        ld hl,1
        ld (v_final),hl
        ld hl,(v_start_s)
        ld (v_seconds),hl
        ld hl,0
        ld (v_tick),hl
        ld hl,1
        ld (v_newhud),hl
        ld hl,(v_power)
        ld de,2
        call r_less
        jp nc,L196
        ld hl,(v_rapid)
        ld a,h
        or l
        jp nz,L196
        call c_gift
        dw 100,20
        call c_gift
        dw 140,12
L196:
        call c_wait
        dw 70
        ret
f_passed:
        ld hl,(v_tick)
        ld de,50
        call r_less
        jp c,L197
        ld hl,0
        ld (v_tick),hl
        ld hl,(v_seconds)
        ld a,h
        or l
        jp z,L198
        ld hl,(v_seconds)
        dec hl
        ld (v_seconds),hl
L198:
        ld hl,1
        ld (v_newhud),hl
        ld hl,(v_seconds)
        ld de,4
        call r_less
        jp nc,L199
        call c_sfx
        dw 13
L199:
L197:
        ld hl,(v_seconds)
        ld a,h
        or l
        jp nz,L200
        ld hl,1
        jr L201
L200:
        ld hl,0
L201:
        ret
f_finish:
        ld hl,0
        ld (v_final),hl
L202:
        call f_flying
        ld a,h
        or l
        jp z,L204
        jp L205
L204:
        ld hl,(v_raining)
        ld a,h
        or l
        jp z,L203
L205:
        ld hl,(v_over)
        ld a,h
        or l
        jp z,L206
        jp L203
L206:
        call f_step
        jp L202
L203:
        ld hl,1
        ld (v_newhud),hl
        ret
f_how_long:
        ld hl,9
        ld de,(v_wave)
        add hl,de
        ld (v_how_long_s),hl
        ld de,25
        ex de,hl
        call r_less
        jp nc,L207
        ld hl,25
        ld (v_how_long_s),hl
L207:
        ld hl,(v_how_long_s)
        ret
f_swarm:
        ld hl,s56
        push hl
        ld hl,s57
        push hl
        call f_how_long
        push hl
        pop hl
        ld (v_start_s),hl
        pop hl
        ld (v_start_b),hl
        pop hl
        ld (v_start_a),hl
        call f_start
        ld hl,1
        ld (v_swarm_t),hl
L208:
        call f_passed
        ld a,h
        or l
        jp z,L210
        jp L209
L210:
        ld hl,(v_over)
        ld a,h
        or l
        jp z,L211
        jp L209
L211:
        call f_step
        ld hl,(v_swarm_t)
        dec hl
        ld (v_swarm_t),hl
        ld a,h
        or l
        jp nz,L212
        ld hl,62
        push hl
        ld hl,(v_wave)
        add hl,hl
        ex de,hl
        pop hl
        or a
        sbc hl,de
        ld (v_swarm_t),hl
        ld de,34
        call r_less
        jp nc,L214
        jp L215
L214:
        ld hl,(v_swarm_t)
        ld de,90
        ex de,hl
        call r_less
        jp nc,L213
L215:
        ld hl,34
        ld (v_swarm_t),hl
L213:
        call f_flying
        ld de,10
        call r_less
        jp nc,L216
        ld hl,30
        push hl
        call c_rnd
        dw 180
        ex de,hl
        pop hl
        add hl,de
        ld (v_swarm_x),hl
        ld hl,1
        ld (v_swarm_a),hl
        call c_rnd
        dw 2
        ld a,h
        or l
        jp z,L217
        ld hl,255
        ld (v_swarm_a),hl
L217:
        ld hl,1
        push hl
        ld hl,(v_wave)
        ld de,2
        ex de,hl
        call r_less
        jp nc,L218
        call c_rnd
        dw 3
        ld a,h
        or l
        jp nz,L218
        ld hl,1
        jr L219
L218:
        ld hl,0
L219:
        ex de,hl
        pop hl
        add hl,de
        ld (v_swarm_q),hl
        ld hl,0
        ld (v_swarm_i),hl
L220:
        ld hl,(v_swarm_i)
        push hl
        ld hl,3
        push hl
        ld hl,(v_wave)
        ld de,3
        ex de,hl
        call r_less
        jp nc,L222
        ld hl,1
        jr L223
L222:
        ld hl,0
L223:
        ex de,hl
        pop hl
        add hl,de
        push hl
        ld hl,(v_wave)
        ld de,7
        ex de,hl
        call r_less
        jp nc,L224
        ld hl,1
        jr L225
L224:
        ld hl,0
L225:
        ex de,hl
        pop hl
        add hl,de
        ex de,hl
        pop hl
        call r_less
        jp nc,L221
        ld hl,(v_swarm_q)
        ld (v_foe_kind),hl
        ld hl,(v_swarm_x)
        ld (v_foe_x),hl
        ld hl,232
        ld (v_foe_y),hl
        ld hl,1
        ld (v_foe_how),hl
        ld hl,256
        push hl
        ld hl,(v_swarm_a)
        ld de,24
        call r_mul
        ex de,hl
        pop hl
        or a
        sbc hl,de
        ld (v_foe_angle),hl
        ld hl,(v_swarm_a)
        ld (v_foe_turn),hl
        ld hl,5
        ld (v_foe_speed),hl
        ld hl,38
        ld (v_foe_time),hl
        ld hl,2
        ld (v_foe_then),hl
        ld hl,1
        ld (v_foe_hp),hl
        ld hl,255
        ld (v_foe_slot),hl
        ld hl,30
        push hl
        ld hl,(v_swarm_i)
        ld de,9
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        ld (v_foe_shoots),hl
        ld hl,(v_swarm_i)
        ld de,7
        call r_mul
        ld (v_foe_waits),hl
        call f_foe
        ld hl,(v_swarm_i)
        inc hl
        ld (v_swarm_i),hl
        jp L220
L221:
        call c_sfx
        dw 7
L216:
L212:
        jp L208
L209:
        call f_finish
        ret
f_storm:
        ld hl,s58
        push hl
        ld hl,s59
        push hl
        call f_how_long
        push hl
        pop hl
        ld (v_start_s),hl
        pop hl
        ld (v_start_b),hl
        pop hl
        ld (v_start_a),hl
        call f_start
        ld hl,1
        ld (v_storm_t),hl
        ld hl,1
        ld (v_raining),hl
L226:
        call f_passed
        ld a,h
        or l
        jp z,L228
        jp L227
L228:
        ld hl,(v_over)
        ld a,h
        or l
        jp z,L229
        jp L227
L229:
        call f_step
        call f_how_long
        ld de,(v_seconds)
        or a
        sbc hl,de
        ld (v_storm_q),hl
        ld hl,(v_storm_t)
        dec hl
        ld (v_storm_t),hl
        ld a,h
        or l
        jp nz,L230
        ld hl,16
        push hl
        ld hl,(v_storm_q)
        ld de,2
        call r_div
        ex de,hl
        pop hl
        or a
        sbc hl,de
        push hl
        ld hl,(v_wave)
        ld de,3
        call r_div
        ex de,hl
        pop hl
        or a
        sbc hl,de
        ld (v_storm_t),hl
        ld de,5
        call r_less
        jp nc,L232
        jp L233
L232:
        ld hl,(v_storm_t)
        ld de,20
        ex de,hl
        call r_less
        jp nc,L231
L233:
        ld hl,5
        ld (v_storm_t),hl
L231:
        ld hl,1
        ld (v_storm_k),hl
        call c_rnd
        dw 100
        push hl
        ld hl,14
        push hl
        ld hl,(v_storm_q)
        add hl,hl
        ex de,hl
        pop hl
        add hl,de
        ex de,hl
        pop hl
        call r_less
        jp nc,L234
        ld hl,2
        push hl
        call c_rnd
        dw 2
        ex de,hl
        pop hl
        add hl,de
        ld (v_storm_k),hl
L234:
        call c_rnd
        dw 100
        ld de,(v_storm_q)
        call r_less
        jp nc,L235
        ld hl,4
        ld (v_storm_k),hl
L235:
        ld hl,(v_storm_k)
        ld (v_drop_k),hl
        ld hl,1
        push hl
        call c_rnd
        dw 29
        ex de,hl
        pop hl
        add hl,de
        ld (v_drop_c),hl
        ld hl,13
        push hl
        call c_rnd
        dw 9
        ex de,hl
        pop hl
        add hl,de
        ld de,(v_storm_q)
        add hl,de
        ld de,(v_wave)
        add hl,de
        ld (v_drop_s),hl
        ld hl,1
        push hl
        ld hl,(v_storm_k)
        ld de,4
        or a
        sbc hl,de
        jp nz,L236
        ld hl,1
        jr L237
L236:
        ld hl,0
L237:
        ex de,hl
        pop hl
        add hl,de
        ld (v_drop_h),hl
        call f_drop
        ld hl,(v_raining)
        inc hl
        ld (v_raining),hl
L230:
        jp L226
L227:
        call f_finish
        ret
f_raid:
        ld hl,(v_wave)
        ld de,6
        ex de,hl
        call r_less
        jp nc,L238
        call c_rnd
        dw 3
        ld a,h
        or l
        jp nz,L238
        ld hl,s60
        push hl
        ld hl,s61
        push hl
        call f_how_long
        push hl
        pop hl
        ld (v_start_s),hl
        pop hl
        ld (v_start_b),hl
        pop hl
        ld (v_start_a),hl
        call f_start
        jp L239
L238:
        ld hl,s62
        push hl
        ld hl,s63
        push hl
        call f_how_long
        push hl
        pop hl
        ld (v_start_s),hl
        pop hl
        ld (v_start_b),hl
        pop hl
        ld (v_start_a),hl
        call f_start
L239:
        ld hl,1
        ld (v_raid_t),hl
L240:
        call f_passed
        ld a,h
        or l
        jp z,L242
        jp L241
L242:
        ld hl,(v_over)
        ld a,h
        or l
        jp z,L243
        jp L241
L243:
        call f_step
        ld hl,(v_raid_t)
        dec hl
        ld (v_raid_t),hl
        ld a,h
        or l
        jp nz,L244
        ld hl,50
        ld de,(v_wave)
        or a
        sbc hl,de
        ld (v_raid_t),hl
        ld de,30
        call r_less
        jp nc,L245
        ld hl,30
        ld (v_raid_t),hl
L245:
        call f_flying
        ld de,11
        call r_less
        jp nc,L246
        ld hl,3
        push hl
        ld hl,(v_wave)
        ld de,5
        ex de,hl
        call r_less
        jp nc,L247
        ld hl,1
        jr L248
L247:
        ld hl,0
L248:
        ex de,hl
        pop hl
        add hl,de
        ld (v_raid_n),hl
        call c_rnd
        dw 3
        ld (v_raid_q),hl
        ld hl,0
        ld (v_raid_i),hl
L249:
        ld hl,(v_raid_i)
        ld de,(v_raid_n)
        call r_less
        jp nc,L250
        ld hl,(v_raid_q)
        ld a,h
        or l
        jp nz,L251
        ld hl,1
        push hl
        call c_rnd
        dw 2
        ex de,hl
        pop hl
        add hl,de
        ld (v_foe_kind),hl
        ld hl,40
        push hl
        ld hl,(v_raid_i)
        ld de,46
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        ld (v_foe_x),hl
        ld hl,232
        push hl
        ld hl,(v_raid_i)
        ld de,3
        call r_mul
        ex de,hl
        pop hl
        or a
        sbc hl,de
        ld (v_foe_y),hl
        ld hl,0
        ld (v_foe_how),hl
        ld hl,0
        ld (v_foe_angle),hl
        ld hl,0
        ld (v_foe_turn),hl
        ld hl,4
        ld (v_foe_speed),hl
        ld hl,0
        ld (v_foe_time),hl
        ld hl,0
        ld (v_foe_then),hl
        ld hl,1
        ld (v_foe_hp),hl
        ld hl,255
        ld (v_foe_slot),hl
        ld hl,40
        push hl
        call c_rnd
        dw 30
        ex de,hl
        pop hl
        add hl,de
        ld (v_foe_shoots),hl
        ld hl,(v_raid_i)
        add hl,hl
        add hl,hl
        ld (v_foe_waits),hl
        call f_foe
L251:
        ld hl,(v_raid_q)
        ld de,1
        or a
        sbc hl,de
        jp nz,L252
        ld hl,1
        push hl
        ld hl,(v_raid_i)
        ld de,1
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ex de,hl
        pop hl
        add hl,de
        ld (v_foe_kind),hl
        ld hl,0
        ld (v_foe_x),hl
        ld hl,20
        push hl
        ld hl,(v_raid_i)
        add hl,hl
        add hl,hl
        add hl,hl
        ex de,hl
        pop hl
        add hl,de
        ld (v_foe_y),hl
        ld hl,1
        ld (v_foe_how),hl
        ld hl,70
        ld (v_foe_angle),hl
        ld hl,255
        ld (v_foe_turn),hl
        ld hl,5
        ld (v_foe_speed),hl
        ld hl,90
        ld (v_foe_time),hl
        ld hl,0
        ld (v_foe_then),hl
        ld hl,1
        ld (v_foe_hp),hl
        ld hl,255
        ld (v_foe_slot),hl
        ld hl,36
        ld (v_foe_shoots),hl
        ld hl,(v_raid_i)
        add hl,hl
        add hl,hl
        add hl,hl
        ld (v_foe_waits),hl
        call f_foe
L252:
        ld hl,(v_raid_q)
        ld de,2
        or a
        sbc hl,de
        jp nz,L253
        ld hl,1
        push hl
        call c_rnd
        dw 3
        ex de,hl
        pop hl
        add hl,de
        ld (v_foe_kind),hl
        ld hl,240
        ld (v_foe_x),hl
        ld hl,30
        push hl
        ld hl,(v_raid_i)
        add hl,hl
        add hl,hl
        add hl,hl
        ex de,hl
        pop hl
        add hl,de
        ld (v_foe_y),hl
        ld hl,1
        ld (v_foe_how),hl
        ld hl,186
        ld (v_foe_angle),hl
        ld hl,1
        ld (v_foe_turn),hl
        ld hl,5
        ld (v_foe_speed),hl
        ld hl,90
        ld (v_foe_time),hl
        ld hl,0
        ld (v_foe_then),hl
        ld hl,1
        ld (v_foe_hp),hl
        ld hl,255
        ld (v_foe_slot),hl
        ld hl,36
        ld (v_foe_shoots),hl
        ld hl,(v_raid_i)
        add hl,hl
        add hl,hl
        add hl,hl
        ld (v_foe_waits),hl
        call f_foe
L253:
        ld hl,(v_raid_i)
        inc hl
        ld (v_raid_i),hl
        jp L249
L250:
        call c_sfx
        dw 7
L246:
L244:
        jp L240
L241:
        call f_finish
        ret
f_kami:
        ld hl,s64
        push hl
        ld hl,s65
        push hl
        call f_how_long
        push hl
        pop hl
        ld (v_start_s),hl
        pop hl
        ld (v_start_b),hl
        pop hl
        ld (v_start_a),hl
        call f_start
        ld hl,1
        ld (v_kami_t),hl
L254:
        call f_passed
        ld a,h
        or l
        jp z,L256
        jp L255
L256:
        ld hl,(v_over)
        ld a,h
        or l
        jp z,L257
        jp L255
L257:
        call f_step
        ld hl,(v_kami_t)
        dec hl
        ld (v_kami_t),hl
        ld a,h
        or l
        jp nz,L258
        ld hl,48
        ld de,(v_wave)
        or a
        sbc hl,de
        ld (v_kami_t),hl
        ld de,26
        call r_less
        jp nc,L260
        jp L261
L260:
        ld hl,(v_kami_t)
        ld de,60
        ex de,hl
        call r_less
        jp nc,L259
L261:
        ld hl,26
        ld (v_kami_t),hl
L259:
        call f_flying
        push hl
        ld hl,4
        push hl
        ld hl,(v_wave)
        ld de,2
        call r_div
        ex de,hl
        pop hl
        add hl,de
        ex de,hl
        pop hl
        call r_less
        jp nc,L262
        call f_flying
        ld de,11
        call r_less
        jp nc,L262
        ld hl,1
        push hl
        ld hl,2
        push hl
        ld hl,(v_wave)
        ld de,6
        ex de,hl
        call r_less
        jp nc,L263
        ld hl,1
        jr L264
L263:
        ld hl,0
L264:
        ex de,hl
        pop hl
        add hl,de
        ld (v_rnd_n),hl
        call f_rnd
        ex de,hl
        pop hl
        add hl,de
        ld (v_kami_n),hl
        ld hl,0
        ld (v_kami_i),hl
L265:
        ld hl,(v_kami_i)
        ld de,(v_kami_n)
        call r_less
        jp nc,L266
        ld hl,1
        push hl
        call c_rnd
        dw 5
        ld a,h
        or l
        jp nz,L267
        ld hl,1
        jr L268
L267:
        ld hl,0
L268:
        ld de,3
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        ld (v_foe_kind),hl
        ld hl,20
        push hl
        call c_rnd
        dw 200
        ex de,hl
        pop hl
        add hl,de
        ld (v_foe_x),hl
        ld hl,232
        ld (v_foe_y),hl
        ld hl,2
        ld (v_foe_how),hl
        ld hl,0
        ld (v_foe_angle),hl
        ld hl,1
        push hl
        ld hl,(v_wave)
        ld de,4
        ex de,hl
        call r_less
        jp nc,L269
        ld hl,1
        jr L270
L269:
        ld hl,0
L270:
        ex de,hl
        pop hl
        add hl,de
        ld (v_foe_turn),hl
        ld hl,5
        push hl
        ld hl,(v_wave)
        ld de,3
        ex de,hl
        call r_less
        jp nc,L271
        ld hl,1
        jr L272
L271:
        ld hl,0
L272:
        ex de,hl
        pop hl
        add hl,de
        push hl
        ld hl,(v_wave)
        ld de,8
        ex de,hl
        call r_less
        jp nc,L273
        ld hl,1
        jr L274
L273:
        ld hl,0
L274:
        ex de,hl
        pop hl
        add hl,de
        ld (v_foe_speed),hl
        ld hl,60
        ld (v_foe_time),hl
        ld hl,0
        ld (v_foe_then),hl
        ld hl,1
        push hl
        ld hl,(v_wave)
        ld de,8
        ex de,hl
        call r_less
        jp nc,L275
        ld hl,1
        jr L276
L275:
        ld hl,0
L276:
        ex de,hl
        pop hl
        add hl,de
        ld (v_foe_hp),hl
        ld hl,255
        ld (v_foe_slot),hl
        ld hl,0
        ld (v_foe_shoots),hl
        ld hl,(v_kami_i)
        ld de,12
        call r_mul
        ld (v_foe_waits),hl
        call f_foe
        ld hl,(v_kami_i)
        inc hl
        ld (v_kami_i),hl
        jp L265
L266:
        call c_sfx
        dw 14
L262:
L258:
        jp L254
L255:
        call f_finish
        ret
f_flood:
        ld hl,1
        push hl
        ld hl,(v_wave)
        ld de,6
        call r_div
        ex de,hl
        pop hl
        add hl,de
        ld (v_flood_n),hl
        ld de,3
        ex de,hl
        call r_less
        jp nc,L277
        ld hl,3
        ld (v_flood_n),hl
L277:
        ld hl,s66
        ld (v_start_a),hl
        ld hl,s67
        ld (v_start_b),hl
        ld hl,(v_flood_n)
        ld (v_start_s),hl
        call f_start
        ld hl,0
        ld (v_flood_b),hl
L278:
        ld hl,(v_flood_b)
        ld de,(v_flood_n)
        call r_less
        jp nc,L279
        ld hl,(v_over)
        ld a,h
        or l
        jp z,L280
        jp L279
L280:
        call f_field
        ld hl,4
        push hl
        ld hl,(v_wave)
        ld de,6
        call r_div
        ex de,hl
        pop hl
        add hl,de
        ld (v_flood_r),hl
        ld de,6
        ex de,hl
        call r_less
        jp nc,L281
        ld hl,6
        ld (v_flood_r),hl
L281:
        ld hl,0
        ld (v_flood_i),hl
L282:
        ld hl,(v_flood_i)
        push hl
        ld hl,(v_flood_r)
        add hl,hl
        add hl,hl
        add hl,hl
        ex de,hl
        pop hl
        call r_less
        jp nc,L283
        ld hl,61776
        ld de,(v_flood_i)
        add hl,de
        push hl
        ld hl,1
        push hl
        ld hl,(v_flood_i)
        ld de,8
        call r_less
        jp nc,L284
        ld hl,1
        jr L285
L284:
        ld hl,0
L285:
        ex de,hl
        pop hl
        add hl,de
        push hl
        ld hl,(v_flood_i)
        ld de,7
        call r_mod
        ld de,3
        or a
        sbc hl,de
        jp nz,L286
        ld hl,1
        jr L287
L286:
        ld hl,0
L287:
        push hl
        ld hl,(v_wave)
        ld de,5
        call r_div
        ex de,hl
        pop hl
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        ld a,l
        pop hl
        ld (hl),a
        ld hl,61824
        ld de,(v_flood_i)
        add hl,de
        push hl
        ld hl,61776
        ld de,(v_flood_i)
        add hl,de
        ld l,(hl)
        ld h,0
        ld (v_hits_k),hl
        call f_hits
        ld a,l
        pop hl
        ld (hl),a
        ld hl,(v_flood_i)
        inc hl
        ld (v_flood_i),hl
        jp L282
L283:
        ld hl,(v_flood_r)
        add hl,hl
        add hl,hl
        add hl,hl
        ld (v_ranks),hl
        ld hl,14
        push hl
        call c_rnd
        dw 5
        ex de,hl
        pop hl
        add hl,de
        ld (v_fx),hl
        ld hl,256
        push hl
        ld hl,(v_flood_r)
        add hl,hl
        ex de,hl
        pop hl
        or a
        sbc hl,de
        inc hl
        inc hl
        ld (v_fy),hl
        ld hl,0
        ld (v_flood_i),hl
L288:
        ld hl,(v_flood_i)
        ld de,6
        call r_less
        jp nc,L289
        ld hl,61598
        ld de,(v_flood_i)
        add hl,de
        push hl
        ld hl,250
        ld a,l
        pop hl
        ld (hl),a
        ld hl,(v_flood_i)
        inc hl
        ld (v_flood_i),hl
        jp L288
L289:
        ld hl,2
        ld (v_marching),hl
        ld hl,24
        ld de,(v_wave)
        or a
        sbc hl,de
        ld (v_stepn),hl
        ld de,14
        call r_less
        jp nc,L291
        jp L292
L291:
        ld hl,(v_stepn)
        ld de,24
        ex de,hl
        call r_less
        jp nc,L290
L292:
        ld hl,14
        ld (v_stepn),hl
L290:
        ld hl,(v_flood_n)
        ld de,(v_flood_b)
        or a
        sbc hl,de
        ld (v_seconds),hl
        ld hl,1
        ld (v_newhud),hl
L293:
        ld hl,(v_ranks)
        ld a,h
        or l
        jp z,L294
        ld hl,(v_fy)
        ld de,21
        call r_less
        jp nc,L295
        jp L296
L295:
        ld hl,(v_fy)
        ld de,200
        ex de,hl
        call r_less
        jp nc,L294
L296:
        ld hl,(v_over)
        ld a,h
        or l
        jp z,L297
        jp L294
L297:
        call f_step
        call f_crash
        ld hl,(v_tick)
        ld de,63
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld a,h
        or l
        jp nz,L298
        ld hl,(v_dead)
        ld a,h
        or l
        jp z,L299
        jp L298
L299:
        call f_rankfire
L298:
        jp L293
L294:
        ld hl,(v_ranks)
        ld a,h
        or l
        jp nz,L300
        call c_points
        dw 256
        call c_say
        dw s68,s3
L300:
        ld hl,0
        ld (v_marching),hl
        ld hl,0
        ld (v_ranks),hl
        ld hl,0
        ld (v_flood_i),hl
        call c_wait
        dw 3
        ld hl,(v_flood_b)
        inc hl
        ld (v_flood_b),hl
        jp L278
L279:
        ld hl,0
        ld (v_final),hl
        call f_field
        ld hl,1
        ld (v_newhud),hl
        ret
f_finale:
        ld hl,0
        ld (v_finale_f),hl
        ld hl,(v_wave)
        ld de,1
        or a
        sbc hl,de
        jp nz,L301
        ld hl,1
        ld (v_finale_f),hl
L301:
        ld hl,(v_wave)
        ld de,2
        or a
        sbc hl,de
        jp nz,L302
        ld hl,2
        ld (v_finale_f),hl
L302:
        ld hl,(v_wave)
        ld de,3
        or a
        sbc hl,de
        jp nz,L303
        ld hl,3
        ld (v_finale_f),hl
L303:
        ld hl,(v_wave)
        ld de,4
        or a
        sbc hl,de
        jp nz,L304
        ld hl,4
        ld (v_finale_f),hl
L304:
        ld hl,(v_wave)
        ld de,6
        or a
        sbc hl,de
        jp nz,L305
        ld hl,5
        ld (v_finale_f),hl
L305:
L306:
        ld hl,(v_finale_f)
        ld a,h
        or l
        jp nz,L307
        ld hl,1
        push hl
        call c_rnd
        dw 5
        ex de,hl
        pop hl
        add hl,de
        ld (v_finale_f),hl
        ld de,(v_lastfinal)
        or a
        sbc hl,de
        jp nz,L308
        ld hl,0
        ld (v_finale_f),hl
L308:
        jp L306
L307:
        ld hl,(v_finale_f)
        ld (v_lastfinal),hl
        ld hl,(v_finale_f)
        ld de,1
        or a
        sbc hl,de
        jp nz,L309
        call f_swarm
L309:
        ld hl,(v_finale_f)
        ld de,2
        or a
        sbc hl,de
        jp nz,L310
        call f_storm
L310:
        ld hl,(v_finale_f)
        ld de,3
        or a
        sbc hl,de
        jp nz,L311
        call f_raid
L311:
        ld hl,(v_finale_f)
        ld de,4
        or a
        sbc hl,de
        jp nz,L312
        call f_kami
L312:
        ld hl,(v_finale_f)
        ld de,5
        or a
        sbc hl,de
        jp nz,L313
        call f_flood
L313:
        ret
f_bosswave:
        ld hl,(v_wave)
        ld de,5
        call r_div
        ld (v_bosswave_n),hl
        ld hl,44
        push hl
        ld hl,(v_bosswave_n)
        ld de,18
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        ld (v_bosswave_max),hl
        ld hl,(v_bosswave_n)
        ld de,6
        ex de,hl
        call r_less
        jp nc,L314
        ld hl,160
        ld (v_bosswave_max),hl
L314:
        ld hl,(v_bosswave_n)
        dec hl
        ld de,5
        call r_mod
        ld (v_bosswave_n),hl
        ld hl,(v_bosswave_max)
        ld (v_bosswave_hp),hl
        call f_field
        ld hl,4
        push hl
        ld hl,(v_wave)
        ld de,9
        ex de,hl
        call r_less
        jp nc,L315
        ld hl,1
        jr L316
L315:
        ld hl,0
L316:
        ex de,hl
        pop hl
        add hl,de
        ld (v_shotv),hl
        ld hl,40
        ld (v_shoott),hl
        ld hl,1
        ld (v_perfect),hl
        ld hl,s69
        ld (v_say_a),hl
        ld hl,(v_bosswave_n)
        add hl,hl
        ld de,v_NAMES
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld (v_say_b),hl
        call f_say
        call c_sfx
        dw 9
        call c_wait
        dw 60
        ld hl,(v_over)
        ld a,h
        or l
        jp z,L317
        ret
L317:
        ld hl,(v_bosswave_n)
        add hl,hl
        ld de,v_NAMES
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld (v_say_a),hl
        ld hl,(v_bosswave_n)
        add hl,hl
        ld de,v_TAUNT
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld (v_say_b),hl
        call f_say
        ld hl,(v_bosswave_n)
        ld (v_picture_n),hl
        call f_picture
        call f_hud
        ld hl,1
        ld (v_bosson),hl
        ld hl,0
        ld (v_bosshit),hl
        ld hl,(v_quiet)
        ld a,h
        or l
        jp z,L319
        jp L318
L319:
        call c_music
        dw 2
L318:
        ld hl,80
        ld (v_bosswave_x),hl
        ld hl,1
        ld (v_bosswave_d),hl
        ld hl,60
        ld (v_bosswave_t),hl
        ld hl,0
        ld (v_bosswave_s),hl
        ld hl,0
        ld (v_bosswave_a),hl
        ld hl,0
        ld (v_bosswave_at),hl
        ld hl,1
        ld (v_bosswave_st),hl
        ld hl,0
        ld (v_bosswave_i),hl
        ld hl,0
        ld (v_bosswave_y),hl
        call c_bar
        dw 12
L320:
        ld hl,(v_bosswave_hp)
        ld a,h
        or l
        jp z,L321
        ld hl,(v_over)
        ld a,h
        or l
        jp z,L322
        jp L321
L322:
        call f_step
        ld hl,(v_bosswave_i)
        inc hl
        ld (v_bosswave_i),hl
        ld hl,(v_bosswave_n)
        ld de,4
        or a
        sbc hl,de
        jp nz,L323
        ld hl,(v_bosswave_x)
        push hl
        ld hl,(v_bosswave_d)
        push hl
        ld hl,2
        push hl
        ld hl,(v_bosswave_st)
        ld de,1
        ex de,hl
        call r_less
        jp nc,L324
        ld hl,1
        jr L325
L324:
        ld hl,0
L325:
        ex de,hl
        pop hl
        add hl,de
        ex de,hl
        pop hl
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        ld (v_bosswave_x),hl
        jp L326
L323:
        ld hl,(v_bosswave_n)
        ld de,1
        or a
        sbc hl,de
        jp nz,L330
        jp L331
L330:
        ld hl,(v_bosswave_st)
        ld de,1
        ex de,hl
        call r_less
        jp nc,L328
L331:
        jp L329
L328:
        ld hl,(v_bosswave_i)
        ld de,1
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld a,h
        or l
        jp z,L327
L329:
        ld hl,(v_bosswave_x)
        ld de,(v_bosswave_d)
        add hl,de
        ld (v_bosswave_x),hl
L327:
L326:
        ld hl,(v_bosswave_x)
        ld de,158
        ex de,hl
        call r_less
        jp nc,L332
        ld hl,65535
        ld (v_bosswave_d),hl
L332:
        ld hl,(v_bosswave_x)
        ld de,3
        call r_less
        jp nc,L333
        ld hl,1
        ld (v_bosswave_d),hl
L333:
        ld hl,80
        ld de,(v_bosswave_x)
        or a
        sbc hl,de
        ld de,255
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld (v_hs),hl
        ld hl,(v_bosswave_n)
        ld de,4
        or a
        sbc hl,de
        jp nz,L334
        call c_rnd
        dw 70
        ld a,h
        or l
        jp nz,L334
        ld hl,0
        ld de,(v_bosswave_d)
        or a
        sbc hl,de
        ld (v_bosswave_d),hl
L334:
        ld hl,(v_bosshit)
        ld a,h
        or l
        jp z,L335
        ld hl,(v_bosshit)
        ld (v_bosswave_y),hl
        ld hl,0
        ld (v_bosshit),hl
        ld hl,(v_bosswave_y)
        ld de,(v_bosswave_hp)
        ex de,hl
        call r_less
        jp nc,L336
        ld hl,(v_bosswave_hp)
        ld (v_bosswave_y),hl
L336:
        ld hl,(v_bosswave_hp)
        ld de,(v_bosswave_y)
        or a
        sbc hl,de
        ld (v_bosswave_hp),hl
        call c_points
        dw 1
        ld hl,(v_bosswave_hp)
        ld de,12
        call r_mul
        ld de,(v_bosswave_max)
        add hl,de
        dec hl
        ld de,(v_bosswave_max)
        call r_div
        ld (v_bar_n),hl
        call f_bar
        call c_colour
        dw 7,63
        ld hl,3
        ld (v_bosswave_s),hl
L335:
        ld hl,(v_bosswave_s)
        ld a,h
        or l
        jp z,L337
        ld hl,(v_bosswave_s)
        dec hl
        ld (v_bosswave_s),hl
        ld a,h
        or l
        jp z,L339
        jp L338
L339:
        call c_colour
        dw 7,48
L338:
L337:
        ld hl,(v_bosswave_st)
        ld de,1
        or a
        sbc hl,de
        jp nz,L340
        ld hl,(v_bosswave_hp)
        ld de,3
        call r_mul
        push hl
        ld hl,(v_bosswave_max)
        add hl,hl
        ex de,hl
        pop hl
        call r_less
        jp nc,L340
        ld hl,2
        ld (v_bosswave_st),hl
        ld hl,(v_bosswave_n)
        ld (v_angry_n),hl
        ld hl,s70
        ld (v_angry_t),hl
        call f_angry
L340:
        ld hl,(v_bosswave_st)
        ld de,2
        or a
        sbc hl,de
        jp nz,L341
        ld hl,(v_bosswave_hp)
        ld de,3
        call r_mul
        ld de,(v_bosswave_max)
        call r_less
        jp nc,L341
        ld hl,3
        ld (v_bosswave_st),hl
        ld hl,(v_bosswave_n)
        ld (v_angry_n),hl
        ld hl,s71
        ld (v_angry_t),hl
        call f_angry
L341:
        ld hl,(v_dead)
        ld a,h
        or l
        jp z,L342
        ld hl,40
        ld (v_bosswave_t),hl
        ld hl,0
        ld (v_bosswave_at),hl
        jp L343
L342:
        ld hl,(v_bosswave_t)
        dec hl
        ld (v_bosswave_t),hl
        ld a,h
        or l
        jp nz,L344
        ld hl,(v_bosswave_at)
        ld a,h
        or l
        jp nz,L345
        ld hl,1
        push hl
        call c_rnd
        dw 4
        ex de,hl
        pop hl
        add hl,de
        ld (v_bosswave_at),hl
        ld hl,0
        ld (v_bosswave_a),hl
        ld hl,(v_bosswave_st)
        ld de,3
        or a
        sbc hl,de
        jp nz,L346
        call c_rnd
        dw 3
        ld a,h
        or l
        jp nz,L346
        ld hl,5
        ld (v_bosswave_at),hl
L346:
L345:
        ld hl,(v_bosswave_at)
        ld de,1
        or a
        sbc hl,de
        jp nz,L347
        ld hl,(v_bosswave_x)
        ld de,44
        add hl,de
        ld (v_shot_x),hl
        ld hl,80
        ld (v_shot_y),hl
        ld hl,(v_bosswave_a)
        ld de,6
        call r_mul
        ld de,46
        or a
        sbc hl,de
        ld (v_shot_a),hl
        ld hl,(v_shotv)
        ld (v_shot_v),hl
        call f_shot
        ld hl,(v_bosswave_a)
        inc hl
        ld (v_bosswave_a),hl
        ld hl,7
        ld de,(v_bosswave_st)
        or a
        sbc hl,de
        ld (v_bosswave_t),hl
        ld hl,(v_bosswave_a)
        push hl
        ld hl,9
        push hl
        ld hl,(v_bosswave_st)
        add hl,hl
        ex de,hl
        pop hl
        add hl,de
        ex de,hl
        pop hl
        ex de,hl
        call r_less
        jp nc,L348
        ld hl,0
        ld (v_bosswave_at),hl
        ld hl,45
        push hl
        ld hl,(v_bosswave_st)
        ld de,9
        call r_mul
        ex de,hl
        pop hl
        or a
        sbc hl,de
        ld (v_bosswave_t),hl
L348:
        jp L349
L347:
        ld hl,(v_bosswave_at)
        ld de,2
        or a
        sbc hl,de
        jp nz,L350
        ld hl,0
        ld (v_bosswave_y),hl
L351:
        ld hl,(v_bosswave_y)
        push hl
        ld hl,4
        ld de,(v_bosswave_st)
        add hl,de
        ex de,hl
        pop hl
        call r_less
        jp nc,L352
        ld hl,(v_bosswave_x)
        ld de,44
        add hl,de
        ld (v_shot_x),hl
        ld hl,80
        ld (v_shot_y),hl
        ld hl,(v_bosswave_y)
        ld de,14
        call r_mul
        push hl
        ld hl,14
        push hl
        ld hl,3
        ld de,(v_bosswave_st)
        add hl,de
        ex de,hl
        pop hl
        call r_mul
        ld de,2
        call r_div
        ex de,hl
        pop hl
        or a
        sbc hl,de
        ld (v_shot_a),hl
        ld hl,(v_shotv)
        dec hl
        ld (v_shot_v),hl
        call f_shot
        ld hl,(v_bosswave_y)
        inc hl
        ld (v_bosswave_y),hl
        jp L351
L352:
        ld hl,(v_bosswave_a)
        inc hl
        ld (v_bosswave_a),hl
        ld hl,34
        push hl
        ld hl,(v_bosswave_st)
        add hl,hl
        add hl,hl
        ex de,hl
        pop hl
        or a
        sbc hl,de
        ld (v_bosswave_t),hl
        ld hl,(v_bosswave_a)
        ld de,3
        or a
        sbc hl,de
        jp nz,L353
        ld hl,0
        ld (v_bosswave_at),hl
        ld hl,40
        ld (v_bosswave_t),hl
L353:
        jp L354
L350:
        ld hl,(v_bosswave_at)
        ld de,3
        or a
        sbc hl,de
        jp nz,L355
        call f_flying
        ld de,6
        call r_less
        jp nc,L356
        ld hl,1
        push hl
        call c_rnd
        dw 2
        ex de,hl
        pop hl
        add hl,de
        ld (v_foe_kind),hl
        ld hl,(v_bosswave_x)
        ld de,10
        add hl,de
        push hl
        call c_rnd
        dw 60
        ex de,hl
        pop hl
        add hl,de
        ld (v_foe_x),hl
        ld hl,70
        ld (v_foe_y),hl
        ld hl,2
        ld (v_foe_how),hl
        call c_rnd
        dw 30
        ld (v_foe_angle),hl
        ld hl,2
        ld (v_foe_turn),hl
        ld hl,4
        push hl
        ld hl,(v_bosswave_st)
        ld de,2
        ex de,hl
        call r_less
        jp nc,L357
        ld hl,1
        jr L358
L357:
        ld hl,0
L358:
        ex de,hl
        pop hl
        add hl,de
        ld (v_foe_speed),hl
        ld hl,60
        ld (v_foe_time),hl
        ld hl,0
        ld (v_foe_then),hl
        ld hl,1
        ld (v_foe_hp),hl
        ld hl,255
        ld (v_foe_slot),hl
        ld hl,40
        ld (v_foe_shoots),hl
        ld hl,0
        ld (v_foe_waits),hl
        call f_foe
L356:
        ld hl,(v_bosswave_a)
        inc hl
        ld (v_bosswave_a),hl
        ld hl,18
        ld (v_bosswave_t),hl
        ld hl,(v_bosswave_a)
        push hl
        ld hl,2
        ld de,(v_bosswave_st)
        add hl,de
        ex de,hl
        pop hl
        or a
        sbc hl,de
        jp nz,L359
        ld hl,0
        ld (v_bosswave_at),hl
        ld hl,60
        push hl
        ld hl,(v_bosswave_st)
        ld de,10
        call r_mul
        ex de,hl
        pop hl
        or a
        sbc hl,de
        ld (v_bosswave_t),hl
L359:
        jp L360
L355:
        ld hl,(v_bosswave_at)
        ld de,4
        or a
        sbc hl,de
        jp nz,L361
        ld hl,6
        ld (v_foe_kind),hl
        ld hl,(v_bosswave_x)
        push hl
        ld hl,(v_bosswave_a)
        ld de,20
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        ld (v_foe_x),hl
        ld hl,74
        ld (v_foe_y),hl
        ld hl,0
        ld (v_foe_how),hl
        ld hl,0
        ld (v_foe_angle),hl
        ld hl,0
        ld (v_foe_turn),hl
        ld hl,3
        push hl
        ld hl,(v_bosswave_st)
        ld de,1
        ex de,hl
        call r_less
        jp nc,L362
        ld hl,1
        jr L363
L362:
        ld hl,0
L363:
        ex de,hl
        pop hl
        add hl,de
        ld (v_foe_speed),hl
        ld hl,0
        ld (v_foe_time),hl
        ld hl,0
        ld (v_foe_then),hl
        ld hl,1
        ld (v_foe_hp),hl
        ld hl,255
        ld (v_foe_slot),hl
        ld hl,0
        ld (v_foe_shoots),hl
        ld hl,0
        ld (v_foe_waits),hl
        call f_foe
        ld hl,(v_bosswave_a)
        inc hl
        ld (v_bosswave_a),hl
        ld hl,9
        ld (v_bosswave_t),hl
        ld hl,(v_bosswave_a)
        ld de,5
        or a
        sbc hl,de
        jp nz,L364
        ld hl,0
        ld (v_bosswave_at),hl
        ld hl,50
        push hl
        ld hl,(v_bosswave_st)
        add hl,hl
        add hl,hl
        add hl,hl
        ex de,hl
        pop hl
        or a
        sbc hl,de
        ld (v_bosswave_t),hl
L364:
        jp L365
L361:
        ld hl,4
        push hl
        call c_rnd
        dw 248
        ex de,hl
        pop hl
        add hl,de
        ld (v_shot_x),hl
        ld hl,84
        ld (v_shot_y),hl
        ld hl,0
        ld (v_shot_a),hl
        ld hl,(v_shotv)
        inc hl
        ld (v_shot_v),hl
        call f_shot
        ld hl,(v_bosswave_a)
        inc hl
        ld (v_bosswave_a),hl
        ld hl,4
        ld (v_bosswave_t),hl
        ld hl,(v_bosswave_a)
        ld de,26
        or a
        sbc hl,de
        jp nz,L366
        ld hl,0
        ld (v_bosswave_at),hl
        ld hl,60
        ld (v_bosswave_t),hl
L366:
L365:
L360:
L354:
L349:
L344:
L343:
        jp L320
L321:
        call c_colour
        dw 7,48
        ld hl,(v_over)
        ld a,h
        or l
        jp z,L368
        jp L367
L368:
        call f_noshots
        call c_points
        dw 4096
        ld hl,(v_bosswave_n)
        add hl,hl
        ld de,v_NAMES
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld (v_say_a),hl
        ld hl,s72
        ld (v_say_b),hl
        call f_say
        call c_sfx
        dw 11
        ld hl,0
        ld (v_bosswave_i),hl
L369:
        ld hl,(v_bosswave_i)
        ld de,60
        call r_less
        jp nc,L370
        ld hl,(v_over)
        ld a,h
        or l
        jp z,L371
        jp L370
L371:
        ld hl,(v_bosswave_i)
        ld de,5
        call r_mod
        ld a,h
        or l
        jp nz,L372
        ld hl,(v_bosswave_x)
        push hl
        call c_rnd
        dw 80
        ex de,hl
        pop hl
        add hl,de
        ld (v_bang_x),hl
        ld hl,20
        push hl
        call c_rnd
        dw 50
        ex de,hl
        pop hl
        add hl,de
        ld (v_bang_y),hl
        ld hl,0
        ld (v_bang_w),hl
        call f_bang
        call c_sfx
        dw 4
L372:
        call f_step
        ld hl,(v_bosswave_i)
        inc hl
        ld (v_bosswave_i),hl
        jp L369
L370:
        ld hl,(v_bosswave_x)
        ld de,40
        add hl,de
        ld (v_bang_x),hl
        ld hl,40
        ld (v_bang_y),hl
        ld hl,0
        ld (v_bang_w),hl
        call f_bang
L367:
        ld hl,0
        ld (v_bosson),hl
        ld hl,0
        ld (v_hs),hl
        call f_frame
        call f_wipe
        call f_shifted
        call f_hud
        ld hl,(v_quiet)
        ld a,h
        or l
        jp z,L374
        jp L373
L374:
        call c_music
        dw 1
L373:
        ld hl,(v_over)
        ld a,h
        or l
        jp z,L376
        jp L375
L376:
        call c_gift
        dw 100,60
        call c_gift
        dw 130,60
L375:
        ret
f_angry:
        ld hl,(v_angry_n)
        add hl,hl
        ld de,v_NAMES
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld (v_say_a),hl
        ld hl,(v_angry_t)
        ld (v_say_b),hl
        call f_say
        call c_sfx
        dw 15
        ld hl,10
        ld (v_frozen),hl
        call f_noshots
        ret
f_bar:
        ld hl,0
        ld (v_bar_i),hl
L377:
        ld hl,(v_bar_i)
        ld de,12
        call r_less
        jp nc,L378
        ld hl,(v_bar_i)
        ld de,(v_bar_n)
        call r_less
        jp nc,L379
        ld hl,1
        ld (v_icon_row),hl
        ld hl,10
        ld de,(v_bar_i)
        add hl,de
        ld (v_icon_col),hl
        ld hl,174
        ld (v_icon_t),hl
        call f_icon
        jp L380
L379:
        ld hl,1
        ld (v_icon_row),hl
        ld hl,10
        ld de,(v_bar_i)
        add hl,de
        ld (v_icon_col),hl
        ld hl,0
        ld (v_icon_t),hl
        call f_icon
L380:
        ld hl,(v_bar_i)
        inc hl
        ld (v_bar_i),hl
        jp L377
L378:
        ret
f_higher:
        ld hl,2
        ld (v_higher_i),hl
L381:
        ld hl,(v_higher_i)
        ld de,3
        call r_less
        jp nc,L382
        ld hl,(v_higher_i)
        ld de,v_score
        add hl,de
        ld l,(hl)
        ld h,0
        push hl
        ld hl,(v_higher_i)
        ld de,v_best
        add hl,de
        ld l,(hl)
        ld h,0
        ex de,hl
        pop hl
        ex de,hl
        call r_less
        jp nc,L383
        ld hl,1
        ret
L383:
        ld hl,(v_higher_i)
        ld de,v_score
        add hl,de
        ld l,(hl)
        ld h,0
        push hl
        ld hl,(v_higher_i)
        ld de,v_best
        add hl,de
        ld l,(hl)
        ld h,0
        ex de,hl
        pop hl
        call r_less
        jp nc,L384
        ld hl,0
        ret
L384:
        ld hl,(v_higher_i)
        ld a,h
        or l
        jp nz,L385
        ld hl,0
        ret
L385:
        ld hl,(v_higher_i)
        dec hl
        ld (v_higher_i),hl
        jp L381
L382:
        ld hl,0
        ret
f_another:
        ld hl,(v_coins)
        ld a,h
        or l
        jp z,L387
        jp L386
L387:
        ld hl,0
        ret
L386:
        call c_music
        dw 0
        call f_field
        ld hl,9
        ld (v_another_n),hl
L388:
        ld hl,(v_another_n)
        ld de,10
        call r_less
        jp nc,L389
        call c_clear
        dw 12,0,32
        call c_print
        dw 9,8,s73
        ld hl,9
        ld (v_digits_row),hl
        ld hl,22
        ld (v_digits_col),hl
        ld hl,(v_another_n)
        ld (v_digits_n),hl
        call f_digits
        ld hl,12
        push hl
        call c_middle
        dw s74
        push hl
        ld hl,s74
        push hl
        pop hl
        ld (v_print_s),hl
        pop hl
        ld (v_print_col),hl
        pop hl
        ld (v_print_row),hl
        call f_print
        call c_sfx
        dw 13
        ld hl,0
        ld (v_another_t),hl
L390:
        ld hl,(v_another_t)
        ld de,45
        call r_less
        jp nc,L391
        call f_frame
        call f_fresh
        ld de,16
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld a,h
        or l
        jp z,L392
        ld hl,(v_another_t)
        push hl
        ld hl,(v_another_n)
        ld de,45
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        ld de,380
        call r_less
        jp nc,L392
        ld hl,(v_coins)
        dec hl
        ld (v_coins),hl
        call c_clear
        dw 9,0,32
        call c_clear
        dw 12,0,32
        ld hl,1
        ret
L392:
        call c_key
        dw 1,32
        ld a,h
        or l
        jp z,L393
        ld hl,0
        ret
L393:
        ld hl,(v_another_t)
        inc hl
        ld (v_another_t),hl
        jp L390
L391:
        ld hl,(v_another_n)
        ld a,h
        or l
        jp nz,L394
        ld hl,0
        ret
L394:
        ld hl,(v_another_n)
        dec hl
        ld (v_another_n),hl
        jp L388
L389:
        ld hl,0
        ret
f_play:
        ld hl,3
        ld (v_coins),hl
        call f_wipe
        call f_shifted
        call f_field
        ld hl,0
        ld (v_play_i),hl
L395:
        ld hl,(v_play_i)
        ld de,4
        call r_less
        jp nc,L396
        ld hl,(v_play_i)
        ld de,v_score
        add hl,de
        ld de,0
        ld (hl),e
        ld hl,(v_play_i)
        inc hl
        ld (v_play_i),hl
        jp L395
L396:
        ld hl,3
        ld (v_lives),hl
        ld hl,2
        ld (v_bombs),hl
        ld hl,1
        ld (v_power),hl
        ld hl,0
        ld (v_rapid),hl
        ld hl,0
        ld (v_missile),hl
        ld hl,0
        ld (v_shield),hl
        ld hl,0
        ld (v_pt),hl
        ld hl,0
        ld (v_rt),hl
        ld hl,0
        ld (v_mt),hl
        ld hl,0
        ld (v_ot),hl
        ld hl,0
        ld (v_wave),hl
        ld hl,0
        ld (v_over),hl
        ld hl,0
        ld (v_final),hl
        ld hl,0
        ld (v_dead),hl
        ld hl,100
        ld (v_safe),hl
        ld hl,120
        ld (v_sx),hl
        ld hl,146
        ld (v_sy),hl
        ld hl,0
        ld (v_orb),hl
        ld hl,0
        ld (v_combo),hl
        ld hl,0
        ld (v_combot),hl
        ld hl,1
        ld (v_mult),hl
        ld hl,0
        ld (v_kills),hl
        ld hl,10
        ld (v_nextgift),hl
        ld hl,0
        ld (v_stress),hl
        ld hl,0
        ld (v_mercy),hl
        ld hl,0
        ld (v_frozen),hl
        ld hl,0
        ld (v_msgt),hl
        ld hl,0
        ld (v_got),hl
        ld hl,0
        ld (v_bosson),hl
        ld hl,0
        ld (v_bosshit),hl
        ld hl,0
        ld (v_lastfinal),hl
        ld hl,0
        ld (v_auto),hl
        call c_heat
        dw 0
        ld hl,(v_quiet)
        ld a,h
        or l
        jp z,L398
        jp L397
L398:
        call c_music
        dw 1
L397:
        call f_hud
L399:
        ld hl,(v_over)
        ld a,h
        or l
        jp z,L401
        jp L400
L401:
        ld hl,(v_wave)
        inc hl
        ld (v_wave),hl
        ld hl,(v_stress)
        ld de,2
        call r_div
        ld (v_stress),hl
        call f_hud
        ld hl,(v_wave)
        ld de,5
        call r_mod
        ld a,h
        or l
        jp nz,L402
        call f_bosswave
        jp L403
L402:
        ld hl,s34
        ld (v_say_a),hl
        ld hl,(v_wave)
        dec hl
        ld de,12
        call r_mod
        add hl,hl
        ld de,v_QUIPS
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld (v_say_b),hl
        call f_say
        ld hl,15
        ld (v_digits_row),hl
        ld hl,19
        ld (v_digits_col),hl
        ld hl,(v_wave)
        ld (v_digits_n),hl
        call f_digits
        call f_normal
        ld hl,(v_over)
        ld a,h
        or l
        jp z,L405
        jp L404
L405:
        call f_finale
L404:
L403:
        ld hl,(v_over)
        ld a,h
        or l
        jp z,L407
        jp L406
L407:
        ld hl,(v_perfect)
        ld a,h
        or l
        jp z,L408
        call c_say
        dw s75,s76
        call c_points
        dw 1280
        jp L409
L408:
        call c_rnd
        dw 4
        add hl,hl
        ld de,v_GONE
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld (v_say_a),hl
        ld hl,s3
        ld (v_say_b),hl
        call f_say
L409:
        call c_sfx
        dw 16
        call c_wait
        dw 100
L406:
        ld hl,(v_over)
        ld de,1
        or a
        sbc hl,de
        jp nz,L410
        ld hl,0
        ld (v_bosson),hl
        ld hl,0
        ld (v_hs),hl
        call f_frame
        call f_wipe
        call f_shifted
        ld hl,0
        ld (v_final),hl
        ld hl,0
        ld (v_msgt),hl
        ld hl,99
        ld (v_dead),hl
        call f_another
        ld a,h
        or l
        jp z,L411
        ld hl,(v_wave)
        dec hl
        ld (v_wave),hl
        ld hl,0
        ld (v_over),hl
        ld hl,3
        ld (v_lives),hl
        ld hl,2
        ld (v_bombs),hl
        ld hl,2
        ld (v_power),hl
        ld hl,900
        ld (v_pt),hl
        ld hl,0
        ld (v_rapid),hl
        ld hl,0
        ld (v_missile),hl
        ld hl,0
        ld (v_ot),hl
        ld hl,0
        ld (v_dead),hl
        ld hl,150
        ld (v_safe),hl
        ld hl,120
        ld (v_sx),hl
        ld hl,146
        ld (v_sy),hl
        ld hl,700
        ld (v_mercy),hl
        ld hl,0
        ld (v_stress),hl
        call c_heat
        dw 0
        ld hl,(v_quiet)
        ld a,h
        or l
        jp z,L413
        jp L412
L413:
        call c_music
        dw 1
L412:
L411:
L410:
        jp L399
L400:
        call c_music
        dw 0
        ld hl,(v_over)
        ld de,1
        or a
        sbc hl,de
        jp nz,L414
        ld hl,0
        ld (v_bosson),hl
        ld hl,0
        ld (v_hs),hl
        call f_frame
        call f_wipe
        call f_hud
        ld hl,0
        ld (v_final),hl
        call f_field
        ld hl,99
        ld (v_dead),hl
        ld hl,0
        ld (v_msgt),hl
        call c_sfx
        dw 17
        call c_print
        dw 8,11,s77
        call c_rnd
        dw 4
        add hl,hl
        ld de,v_OVER
        add hl,de
        ld e,(hl)
        inc hl
        ld d,(hl)
        ex de,hl
        ld (v_play_r),hl
        ld hl,11
        push hl
        ld hl,(v_play_r)
        ld (v_middle_s),hl
        call f_middle
        push hl
        ld hl,(v_play_r)
        push hl
        pop hl
        ld (v_print_s),hl
        pop hl
        ld (v_print_col),hl
        pop hl
        ld (v_print_row),hl
        call f_print
        call c_print
        dw 14,8,s78
        ld hl,14
        ld (v_digits_row),hl
        ld hl,25
        ld (v_digits_col),hl
        ld hl,(v_wave)
        ld (v_digits_n),hl
        call f_digits
        call f_higher
        ld a,h
        or l
        jp z,L415
        call c_print
        dw 17,8,s79
        ld hl,0
        ld (v_play_i),hl
L416:
        ld hl,(v_play_i)
        ld de,4
        call r_less
        jp nc,L417
        ld hl,(v_play_i)
        ld de,v_score
        add hl,de
        ld l,(hl)
        ld h,0
        push hl
        ld hl,(v_play_i)
        ld de,v_best
        add hl,de
        pop de
        ld (hl),e
        ld hl,(v_play_i)
        inc hl
        ld (v_play_i),hl
        jp L416
L417:
        call f_hud
L415:
        ld hl,0
        ld (v_play_i),hl
L418:
        ld hl,(v_play_i)
        ld de,60
        call r_less
        jp nc,L419
        call f_frame
        ld hl,(v_play_i)
        inc hl
        ld (v_play_i),hl
        jp L418
L419:
L420:
        call f_fresh
        ld de,16
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld a,h
        or l
        jp z,L422
        jp L421
L422:
        call c_key
        dw 1,32
        ld a,h
        or l
        jp z,L423
        jp L421
L423:
        call f_frame
        jp L420
L421:
L414:
        ret
f_main:
        ld hl,2
        ld de,v_best
        add hl,de
        ld de,1
        ld (hl),e
        ld hl,1
        ld de,v_best
        add hl,de
        ld de,0
        ld (hl),e
        ld hl,0
        ld de,v_best
        add hl,de
        ld de,0
        ld (hl),e
        ld hl,0
        ld (v_quiet),hl
L424:
        call f_field
        ld hl,99
        ld (v_dead),hl
        ld hl,0
        ld (v_hs),hl
        ld hl,0
        ld (v_bosson),hl
        ld hl,0
        ld (v_msgt),hl
        ld hl,0
        ld (v_frozen),hl
        ld hl,0
        ld (v_over),hl
        call f_wipe
        call c_picture
        dw 5
        call c_print
        dw 13,2,s80
        call c_print
        dw 16,5,s81
        call c_print
        dw 17,5,s82
        call c_print
        dw 19,2,s83
        call c_print
        dw 21,11,s74
        call c_number
        dw 0,25,v_best
        call c_heat
        dw 5
        ld hl,(v_quiet)
        ld a,h
        or l
        jp z,L427
        jp L426
L427:
        call c_music
        dw 1
L426:
        ld hl,0
        ld (v_main_t),hl
        ld hl,0
        ld (v_main_t),hl
L428:
        ld hl,(v_main_t)
        ld de,20
        call r_less
        jp nc,L429
        call f_frame
        ld hl,(v_main_t)
        inc hl
        ld (v_main_t),hl
        jp L428
L429:
L430:
        call f_fresh
        ld de,16
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld a,h
        or l
        jp z,L432
        jp L431
L432:
        call c_key
        dw 1,32
        ld a,h
        or l
        jp z,L433
        jp L431
L433:
        call f_frame
        ld hl,(v_main_t)
        inc hl
        ld (v_main_t),hl
        ld de,40
        call r_mod
        ld a,h
        or l
        jp nz,L434
        call c_rnd
        dw 2
        ld a,h
        or l
        jp z,L435
        ld hl,1
        push hl
        call c_rnd
        dw 4
        ex de,hl
        pop hl
        add hl,de
        ld (v_foe_kind),hl
        ld hl,0
        ld (v_foe_x),hl
        ld hl,90
        ld (v_foe_y),hl
        ld hl,0
        ld (v_foe_how),hl
        ld hl,64
        ld (v_foe_angle),hl
        ld hl,0
        ld (v_foe_turn),hl
        ld hl,3
        ld (v_foe_speed),hl
        ld hl,0
        ld (v_foe_time),hl
        ld hl,0
        ld (v_foe_then),hl
        ld hl,1
        ld (v_foe_hp),hl
        ld hl,255
        ld (v_foe_slot),hl
        ld hl,0
        ld (v_foe_shoots),hl
        ld hl,0
        ld (v_foe_waits),hl
        call f_foe
L435:
L434:
        ld hl,(v_main_t)
        ld de,32
        ld a,l
        and e
        ld l,a
        ld a,h
        and d
        ld h,a
        ld a,h
        or l
        jp z,L436
        call c_colour
        dw 5,63
        jp L437
L436:
        call c_colour
        dw 5,60
L437:
        call f_nowall
        jp L430
L431:
        call c_colour
        dw 5,60
        call c_key
        dw 1,32
        ld a,h
        or l
        jp z,L438
        call c_music
        dw 0
L439:
        call c_key
        dw 1,32
        ld a,h
        or l
        jp z,L440
        call f_frame
        jp L439
L440:
        ret
L438:
        call f_play
L441:
        call c_key
        dw 1,32
        ld a,h
        or l
        jp z,L442
        call f_frame
        jp L441
L442:
        jp L424
L425:
        ret
f_nowall:
        ld hl,0
        ld (v_nowall_i),hl
L443:
        ld hl,(v_nowall_i)
        ld de,16
        call r_less
        jp nc,L444
        ld hl,61952
        push hl
        ld hl,(v_nowall_i)
        ld de,16
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        ld l,(hl)
        ld h,0
        ld a,h
        or l
        jp z,L445
        ld hl,61952
        push hl
        ld hl,(v_nowall_i)
        ld de,16
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        inc hl
        inc hl
        inc hl
        ld l,(hl)
        ld h,0
        ld de,236
        ex de,hl
        call r_less
        jp nc,L445
        ld hl,61952
        push hl
        ld hl,(v_nowall_i)
        ld de,16
        call r_mul
        ex de,hl
        pop hl
        add hl,de
        push hl
        ld hl,0
        ld a,l
        pop hl
        ld (hl),a
L445:
        ld hl,(v_nowall_i)
        inc hl
        ld (v_nowall_i),hl
        jp L443
L444:
        ret
c_print: ld hl,f_print
        ld de,v_print_row
        ld bc,6
        jp r_const
c_clear: ld hl,f_clear
        ld de,v_clear_row
        ld bc,6
        jp r_const
c_icon: ld hl,f_icon
        ld de,v_icon_row
        ld bc,6
        jp r_const
c_number: ld hl,f_number
        ld de,v_number_row
        ld bc,6
        jp r_const
c_colour: ld hl,f_colour
        ld de,v_colour_n
        ld bc,4
        jp r_const
c_picture: ld hl,f_picture
        ld de,v_picture_n
        ld bc,2
        jp r_const
c_key: ld hl,f_key
        ld de,v_key_r
        ld bc,4
        jp r_const
c_rnd: ld hl,f_rnd
        ld de,v_rnd_n
        ld bc,2
        jp r_const
c_points: ld hl,f_points
        ld de,v_points_n
        ld bc,2
        jp r_const
c_foe: ld hl,f_foe
        ld de,v_foe_kind
        ld bc,26
        jp r_const
c_sfx: ld hl,f_sfx
        ld de,v_sfx_n
        ld bc,2
        jp r_const
c_music: ld hl,f_music
        ld de,v_music_n
        ld bc,2
        jp r_const
c_heat: ld hl,f_heat
        ld de,v_heat_h
        ld bc,2
        jp r_const
c_say: ld hl,f_say
        ld de,v_say_a
        ld bc,4
        jp r_const
c_middle: ld hl,f_middle
        ld de,v_middle_s
        ld bc,2
        jp r_const
c_gift: ld hl,f_gift
        ld de,v_gift_x
        ld bc,4
        jp r_const
c_wait: ld hl,f_wait
        ld de,v_wait_n
        ld bc,2
        jp r_const
c_bar: ld hl,f_bar
        ld de,v_bar_n
        ld bc,2
        jp r_const
v_QUIPS:
        dw s0,s1,s2,s3,s4,s5,s6,s3,s7,s8,s9,s10
v_GONE:
        dw s11,s12,s13,s14
v_OUCH:
        dw s15,s16,s17,s18,s19
v_OVER:
        dw s20,s21,s22,s23
v_NAMES:
        dw s24,s25,s26,s27,s28
v_TAUNT:
        dw s29,s30,s31,s32,s33
v_INX:
        db 24,216,120,24,216,72
v_INA:
        db 20,236,0,40,216,0
v_INT:
        db 253,3,4,254,2,251
s0: db 84,72,69,89,32,67,79,77,69,32,73,78,32,80,69,65,67,69,46,32,40,84,72,69,89,32,68,79,78,39,84,41,0
s1: db 84,72,69,32,80,85,82,80,76,69,32,79,78,69,83,32,72,65,86,69,32,82,65,89,83,0
s2: db 84,72,69,89,32,65,82,69,32,65,78,71,82,89,32,78,79,87,0
s3: db 0
s4: db 84,72,69,32,66,76,85,69,32,79,78,69,83,32,65,82,69,32,67,72,85,78,75,89,0
s5: db 78,79,66,79,68,89,32,83,65,73,68,32,84,72,73,83,32,87,65,83,32,70,65,73,82,0
s6: db 84,72,69,89,32,72,65,86,69,32,85,78,73,79,78,73,90,69,68,0
s7: db 87,69,32,82,65,78,32,79,85,84,32,79,70,32,87,65,86,69,32,78,65,77,69,83,0
s8: db 83,84,73,76,76,32,72,69,82,69,63,32,73,77,80,82,69,83,83,73,86,69,46,0
s9: db 84,72,73,83,32,79,78,69,32,73,83,32,74,85,83,84,32,82,85,68,69,0
s10: db 84,72,69,89,32,67,65,76,76,69,68,32,84,72,69,73,82,32,77,85,77,83,0
s11: db 84,72,69,89,32,72,65,68,32,73,84,32,67,79,77,73,78,71,0
s12: db 69,65,82,84,72,32,49,44,32,73,78,86,65,68,69,82,83,32,48,0
s13: db 78,79,84,32,66,65,68,32,70,79,82,32,65,32,72,85,77,65,78,0
s14: db 84,72,69,89,32,87,73,76,76,32,82,69,77,69,77,66,69,82,32,84,72,73,83,0
s15: db 79,85,67,72,46,0
s16: db 84,72,65,84,32,76,79,79,75,69,68,32,69,88,80,69,78,83,73,86,69,0
s17: db 89,79,85,32,72,65,68,32,79,78,69,32,74,79,66,0
s18: db 87,65,76,75,69,68,32,82,73,71,72,84,32,73,78,84,79,32,84,72,65,84,0
s19: db 84,72,65,84,32,87,65,83,32,89,79,85,82,32,71,79,79,68,32,83,73,68,69,0
s20: db 84,72,69,32,69,65,82,84,72,32,73,83,32,78,79,87,32,65,32,67,65,82,32,80,65,82,75,0
s21: db 89,79,85,82,32,77,79,84,72,69,82,32,73,83,32,68,73,83,65,80,80,79,73,78,84,69,68,0
s22: db 84,72,69,32,73,78,86,65,68,69,82,83,32,84,72,65,78,75,32,89,79,85,0
s23: db 71,69,82,65,76,68,32,83,69,78,68,83,32,72,73,83,32,82,69,71,65,82,68,83,0
s24: db 71,69,82,65,76,68,0
s25: db 66,65,82,66,65,82,65,0
s26: db 75,69,86,73,78,32,84,72,69,32,85,78,80,76,69,65,83,65,78,84,0
s27: db 77,79,84,72,69,82,32,40,65,67,84,85,65,76,32,77,79,84,72,69,82,41,0
s28: db 68,65,86,69,0
s29: db 84,72,69,32,79,82,73,71,73,78,65,76,46,32,83,84,73,76,76,32,71,82,85,77,80,89,46,0
s30: db 83,72,69,32,66,82,79,85,71,72,84,32,72,69,82,32,67,76,65,87,83,0
s31: db 78,79,66,79,68,89,32,76,73,75,69,83,32,75,69,86,73,78,0
s32: db 83,72,69,32,73,83,32,86,69,82,89,32,68,73,83,65,80,80,79,73,78,84,69,68,32,73,78,32,89,79,85,0
s33: db 68,65,86,69,32,73,83,46,46,46,32,70,65,83,84,63,0
s34: db 87,65,86,69,0
s35: db 88,0
s36: db 72,79,76,68,0
s37: db 83,80,82,69,65,68,32,85,80,0
s38: db 82,65,80,73,68,32,70,73,82,69,0
s39: db 72,79,77,73,78,71,32,77,73,83,83,73,76,69,83,0
s40: db 83,77,65,82,84,32,66,79,77,66,0
s41: db 80,82,69,83,83,32,88,0
s42: db 83,72,73,69,76,68,0
s43: db 79,32,86,32,69,32,82,32,68,32,82,32,73,32,86,32,69,32,33,0
s44: db 84,69,78,32,83,69,67,79,78,68,83,46,32,71,79,32,77,65,68,46,0
s45: db 49,85,80,0
s46: db 68,79,78,39,84,32,87,65,83,84,69,32,73,84,0
s47: db 85,72,32,79,72,46,0
s48: db 67,79,77,66,79,32,49,53,33,32,78,73,67,69,0
s49: db 67,79,77,66,79,32,51,48,33,32,85,78,83,84,79,80,80,65,66,76,69,0
s50: db 67,79,77,66,79,32,54,48,33,32,65,82,69,32,89,79,85,32,65,32,82,79,66,79,84,63,0
s51: db 67,79,77,66,79,32,49,48,48,33,32,71,79,32,84,79,85,67,72,32,71,82,65,83,83,0
s52: db 84,72,69,32,73,78,86,65,68,69,82,83,32,87,65,73,84,32,80,79,76,73,84,69,76,89,0
s53: db 76,69,84,39,83,32,68,65,78,67,69,33,0
s54: db 82,69,73,78,70,79,82,67,69,77,69,78,84,83,33,0
s55: db 84,72,69,89,32,66,82,79,85,71,72,84,32,70,82,73,69,78,68,83,0
s56: db 33,33,32,68,65,78,71,69,82,32,33,33,0
s57: db 73,78,67,79,77,73,78,71,32,83,87,65,82,77,46,32,83,85,82,86,73,86,69,46,0
s58: db 82,65,73,78,32,77,79,68,69,0
s59: db 73,84,39,83,32,82,65,73,78,73,78,71,32,73,78,86,65,68,69,82,83,0
s60: db 33,33,33,32,77,65,89,72,69,77,32,33,33,33,0
s61: db 73,84,32,71,69,84,83,32,85,71,76,89,46,32,83,85,82,86,73,86,69,46,0
s62: db 82,65,73,68,32,73,78,67,79,77,73,78,71,0
s63: db 84,72,69,89,32,87,79,78,39,84,32,69,86,69,78,32,76,73,78,69,32,85,80,0
s64: db 75,65,77,73,75,65,90,69,33,0
s65: db 84,72,69,89,32,87,65,78,84,32,65,32,72,85,71,46,32,65,32,70,65,83,84,32,79,78,69,46,0
s66: db 70,76,79,79,68,32,87,65,82,78,73,78,71,0
s67: db 83,72,79,79,84,32,65,32,72,79,76,69,32,73,78,32,73,84,33,0
s68: db 66,76,79,67,75,32,67,76,69,65,82,69,68,0
s69: db 87,65,82,78,73,78,71,33,33,0
s70: db 73,83,32,65,78,71,82,89,33,0
s71: db 73,83,32,70,85,82,73,79,85,83,33,0
s72: db 72,65,83,32,76,69,70,84,32,84,72,69,32,66,85,73,76,68,73,78,71,0
s73: db 65,78,79,84,72,69,82,32,67,79,73,78,63,32,0
s74: db 80,82,69,83,83,32,83,80,65,67,69,0
s75: db 78,79,66,79,68,89,32,84,79,85,67,72,69,68,32,89,79,85,33,0
s76: db 66,79,78,85,83,32,53,48,48,48,0
s77: db 71,65,77,69,32,79,86,69,82,0
s78: db 89,79,85,32,82,69,65,67,72,69,68,32,87,65,86,69,0
s79: db 78,69,87,32,72,73,71,72,32,83,67,79,82,69,33,0
s80: db 84,72,69,32,73,78,86,65,83,73,79,78,32,87,73,76,76,32,66,69,32,84,69,76,69,86,73,83,69,68,0
s81: db 65,82,82,79,87,83,32,77,79,86,69,32,32,32,83,80,65,67,69,32,70,73,82,69,0
s82: db 88,32,66,79,77,66,32,32,80,32,80,65,85,83,69,32,32,77,32,77,85,83,73,67,0
s83: db 72,79,76,68,32,70,73,82,69,44,32,76,69,84,32,71,79,58,32,65,32,66,73,71,32,83,72,79,84,0
