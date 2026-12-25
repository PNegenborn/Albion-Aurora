// The main board of the Albion Aurora, for simulation: every chip with its delays, wired as
// in HARDWARE.md. Chips with memory in them check their own timing and shout when it is wrong.
// SLOW = 1: every chip as slow as it may be; 0: four times as fast (that finds hold faults).
`timescale 1ns / 1ps
`define NOW ($realtime * 1000.0)   // picoseconds
`default_nettype none

`define BAD(text) begin aurora_board.errors = aurora_board.errors + 1; if (aurora_board.errors < 20) $display("%0t ns  %s", $time, text); end

// ---- eight 4164-15 side by side: they share every pin but data ----
module dram_4164x8 #(parameter SLOW = 1) (input wire [7:0] a, input wire ras_n, cas_n, we_n, input wire [7:0] din, output reg [7:0] dout);
  localparam tRAC = 150, tCAC = 100, tOFF = SLOW ? 40 : 5, tRP = 100, tRAS = 150, tASR = 0, tRAH = 20, tASC = 0, tCAH = 45,
             tCAS = 100, tDH = 45, tWP = 45, tRWL = 60, tCRP = 0,
             tCSH = 150, tRSH = 100, tAR = 95, tDHR = 120, tCPN = 35;   // the worst of Fujitsu MB8265-15 (1982) and OKI MSM3764A-15 (1983)
  reg [7:0] m [0:65535];
  reg [7:0] row, col, dw; reg wrote = 0, open = 0;
  time t_ras = 0, t_rasup = 0, t_cas = 0, t_casup = 0, t_a = 0, t_we = 0, t_d = 0, t_store = 0;
  time fresh [0:127]; integer i;
  time out_at;
  initial begin dout = 8'hzz; for (i = 0; i < 128; i = i + 1) fresh[i] = 0; end
  // every one of the 128 rows must come by within 2 ms
  task look(input [6:0] r); if (`NOW > 0 && `NOW - fresh[r] > 64'd2000000000) `BAD("DRAM: a row went more than 2 ms without refresh") endtask
  always @(a) begin
    if (open && `NOW - t_ras < tRAH * 1000 && t_ras > 0) `BAD("DRAM: row address held too short (tRAH)")
    if (!cas_n && open && `NOW - t_cas < tCAH * 1000) `BAD("DRAM: column address held too short (tCAH)")
    if (!cas_n && open && t_ras > 0 && `NOW - t_ras < tAR * 1000) `BAD("DRAM: column address held too short after /RAS (tAR)")
    t_a = `NOW;
  end
  always @(din) begin
    if (wrote && `NOW - t_ras < tDHR * 1000) `BAD("DRAM: write data held too short after /RAS (tDHR)")
    if (wrote && `NOW - t_store < tDH * 1000) `BAD("DRAM: write data held too short (tDH)")
    t_d = `NOW;
  end
  always @(negedge ras_n) begin
    if (t_rasup > 0 && `NOW - t_rasup < tRP * 1000) `BAD("DRAM: precharge too short (tRP)")
    if (!cas_n && `NOW > 0) `BAD("DRAM: /CAS still low when /RAS falls (tCRP)")
    if (^a === 1'bx && `NOW > 0) `BAD("DRAM: row address unknown")
    row = a; t_ras = `NOW; open = 1; wrote = 0;
    look(a[6:0]); fresh[a[6:0]] = `NOW;
  end
  always @(posedge ras_n) begin
    if (t_ras > 0 && `NOW - t_ras < tRAS * 1000) `BAD("DRAM: /RAS low too short (tRAS)")
    if (wrote && `NOW - t_we < tRWL * 1000) `BAD("DRAM: write ends too soon (tRWL)")
    if (t_ras > 0 && t_cas > t_ras && `NOW - t_cas < tRSH * 1000) `BAD("DRAM: /RAS ends too soon after /CAS (tRSH)")
    t_rasup = `NOW; open = 0;
  end
  always @(negedge cas_n) if (open) begin
    col = a; t_cas = `NOW;
    if (t_casup > 0 && `NOW - t_casup < tCPN * 1000) `BAD("DRAM: /CAS high too short (tCPN)")
    if (`NOW - t_a < tASC * 1000 + 1) `BAD("DRAM: column address not there yet (tASC)")
    out_at = (t_ras + tRAC * 1000 > `NOW + tCAC * 1000) ? t_ras + tRAC * 1000 : `NOW + tCAC * 1000;
    dout = 8'hxx; dout <= #((out_at - `NOW) / 1000.0) m[{col, row}];
    if (!we_n) store;
  end
  always @(posedge cas_n) begin
    if (t_cas > t_casup && `NOW - t_cas < tCAS * 1000) `BAD("DRAM: /CAS low too short (tCAS)")
    if (t_cas > t_ras && t_ras > 0 && `NOW - t_ras < tCSH * 1000) `BAD("DRAM: /CAS ends too soon after /RAS (tCSH)")
    t_casup = `NOW; dout <= #tOFF 8'hzz;
  end
  task store; begin
    if (^din === 1'bx) `BAD("DRAM: writes unknown data (tDS)")
    m[{col, row}] = din; wrote = 1; t_store = `NOW;
  end endtask
  always @(negedge we_n) begin t_we = `NOW; if (!cas_n && open) store; end
  always @(posedge we_n) if (wrote && open && `NOW - t_we < tWP * 1000) `BAD("DRAM: write pulse too short (tWP)")
endmodule

// ---- 27128-25; /CE is grounded, /OE does the work ----
module eprom_27128 #(parameter SLOW = 1) (input wire [13:0] a, input wire oe_n, output wire [7:0] d);
  reg [7:0] m [0:16383]; reg [7:0] q;
  time t_a = 0;
  always @(a) begin t_a = `NOW; if (SLOW) q = 8'hxx; end
  always @(a) q <= #(SLOW ? 280 : 60) m[a];             // 250, and 30 for the load of the bus
  wire on; assign #(SLOW ? 130 : 20, SLOW ? 85 : 5) on = ~oe_n;
  assign d = on ? ((SLOW && `NOW - t_a < 279000) ? 8'hxx : q) : 8'hzz;
endmodule

// ---- 6264-15 ----
module sram_6264 #(parameter SLOW = 1) (input wire [12:0] a, input wire we_n, oe_n, input wire [7:0] din, output reg [7:0] dout);
  reg [7:0] m [0:8191]; time t_we = 0, t_d = 0; reg [12:0] aw;
  localparam ACC = SLOW ? 150 : 40;
  always @(a or oe_n or we_n) begin dout = 8'hxx; dout <= #ACC (!oe_n && we_n) ? m[a] : 8'hxx; end
  always @(din) t_d = `NOW;
  always @(a) if (!we_n) `BAD("VRAM: address changes during a write")
  always @(negedge we_n) t_we = `NOW;
  always @(posedge we_n) if (t_we > 0) begin
    if (`NOW - t_we < 90000) `BAD("VRAM: write pulse too short")
    if (`NOW - t_d < 60000) `BAD("VRAM: write data too late")
    m[a] = din;
  end
endmodule

// ---- AY-3-8910, only its bus; BC2 is high ----
module ay_bus #(parameter SLOW = 1) (input wire reset_n, bdir, bc1, input wire [7:0] din, output wire [7:0] dout, output wire oe);
  reg [7:0] r [0:15]; reg [3:0] sel; reg [7:0] take; integer i;
  time t_on = 0, t_off = 0, t_d = 0; reg armed = 0;
  function [7:0] mask(input [3:0] n); case (n) 1, 3, 5, 13: mask = 8'h0f; 6, 8, 9, 10: mask = 8'h1f; default: mask = 8'hff; endcase endfunction
  always @(din) begin
    if (armed && `NOW - t_off < 100000) `BAD("AY: data held less than 100 ns (tDH, tAH)")
    t_d = `NOW; armed = 0;
  end
  reg was_bc1;
  always @(posedge bdir) begin
    t_on = `NOW; armed = 0;
    #20 was_bc1 = bc1;
    if (t_on - t_d < 50000 || ^din === 1'bx) `BAD("AY: data less than 50 ns before the write (tDS)")
  end
  // BC1 and BDIR may change up to 50 ns apart (tBD)
  time t_bc1 = 0;
  always @(bc1) begin t_bc1 = `NOW; #50 if (bdir && t_bc1 > t_on + 50000) `BAD("AY: BC1 changes during a write") end
  always @(negedge bdir) if (reset_n && t_on > 0) begin
    if (`NOW - t_on < 500000) `BAD("AY: write shorter than 500 ns (tDW)")
    if (was_bc1 && `NOW - t_d < 400000) `BAD("AY: address there less than 400 ns before the end (tAS)")
    if (was_bc1) sel = din[3:0]; else r[sel] = din & mask(sel);
    t_off = `NOW; armed = 1;
  end
  always @(negedge reset_n) for (i = 0; i < 16; i = i + 1) r[i] = 0;
  wire read = bc1 && !bdir; reg q;
  initial q = 0;
  always @(read) begin q = 0; if (read) q <= #(SLOW ? 530 : 100) 1; end
  assign oe = read;
  assign dout = q && read ? (sel >= 14 ? 8'hff : r[sel]) : 8'hxx;    // ports A and B: nothing pressed
endmodule

`ifndef NETLIST
module aurora_board #(parameter SLOW = 1, SKEW = 0) (
  input  wire        clk14, reset_n,
  output wire        zclk,
  input  wire [15:0] a, inout wire [7:0] db,
  input  wire        m1_n, mreq_n, iorq_n, rd_n, wr_n, rfsh_n,
  output wire        int_n,
  output wire [9:0]  kb_row_n, input wire [7:0] kb_col, input wire ear, resetbtn_n, present_n,
  output wire [5:0]  rgb, output wire hsync_n, vsync_n, csync_n, pclk
);
  integer errors = 0;
  // Worst case of a part, or a quarter of it. The 74LS157 is 27 ns from its select, and 5 for eight
  // DRAMs. SKEW = 1: the address slow and /CAS quick, the worst mixture of chips there can be.
  localparam LS = SLOW ? 15 : 4, LS244 = SLOW ? 18 : 5, LSEN = SLOW ? 30 : 6, LS157 = SLOW ? 32 : 5, PAL = SLOW ? 25 : 6, LOAD = SLOW ? 30 : 0, LSFF = SLOW ? 30 : 6,
             LVC = SLOW ? 8 : 2, FO = SLOW ? 14 : 4, FI = SLOW ? 18 : 2, OC = SLOW ? 30 : 8, TOL = SLOW ? 5 : -5;

  // ---- clock: 74HC counter and driver ----
  reg [1:0] div = 0; always @(posedge clk14) div <= #(SLOW ? 25 : 8) div + 2'd1;
  assign zclk = ~div[1];

  // ---- PAL 1: memory ----
  reg rom_on, exp_on;
  wire low = a[15:14] == 2'b00, high = a[15:14] == 2'b11;
  wire romcs_n, exprom_n, ramoe_n, casen;
  assign #PAL romcs_n  = ~(!mreq_n && !rd_n && low && rom_on);
  assign #PAL exprom_n = ~(!mreq_n && !rd_n && high && exp_on && !present_n);
  assign #PAL ramoe_n  = ~(!mreq_n && !rd_n && !(low && rom_on) && !(high && exp_on && !present_n));
  assign #PAL casen    = !mreq_n && rfsh_n;

  // ---- RAM: /RAS follows /MREQ, a delay line does the rest ----
  wire ras_n, cas_n; wire [7:0] ma, rq;
  assign #LS ras_n = mreq_n;
  reg t40 = 1, t80 = 1;
  always @(ras_n) begin t40 <= #(40 + TOL) ras_n; t80 <= #(80 + (SKEW ? -5 : TOL)) ras_n; end
  assign #LS157 ma = t40 ? a[7:0] : a[15:8];
  assign #(SKEW ? 4 : LS) cas_n = ~(!t80 && casen);
  dram_4164x8 #(SLOW) ram (.a(ma), .ras_n(ras_n), .cas_n(cas_n), .we_n(wr_n), .din(db), .dout(rq));
  wire ram_en; assign #(LSEN) ram_en = ~ramoe_n;
  wire [7:0] rqd; assign #(LS244 + LOAD) rqd = rq;
  assign db = ram_en ? rqd : 8'hzz;
  eprom_27128 #(SLOW) rom (.a(a[13:0]), .oe_n(romcs_n), .d(db));

  // ---- PAL 2: ports ----
  wire io = !iorq_n && m1_n;
  wire s_sys, s_iris, s_kbd, s_ay, s_cas, s_prd, s_pst;
  assign #PAL s_iris = io && a[7:2] == 6'b000100;
  assign #PAL s_sys  = io && a[7:0] == 8'h00;
  assign #PAL s_kbd  = io && a[7:0] == 8'h20;
  assign #PAL s_ay   = io && a[7:1] == 7'b0011000;
  assign #PAL s_cas  = io && a[7:0] == 8'h40;
  assign #PAL s_prd  = io && a[7:0] == 8'h50;
  assign #PAL s_pst  = io && a[7:0] == 8'h51;
  wire rd, wr; assign #LS rd = ~rd_n; assign #LS wr = ~wr_n;
  wire w_sys, w_kbd, w_cas, w_prd, r_sys, r_kbd, r_cas, r_prd;
  assign #LS w_sys = s_sys & wr; assign #LS w_kbd = s_kbd & wr; assign #LS w_cas = s_cas & wr; assign #LS w_prd = s_prd & wr;
  assign #LS r_sys = s_sys & rd; assign #LS r_kbd = s_kbd & rd; assign #LS r_cas = s_cas & rd; assign #LS r_prd = s_prd & rd;

  // The latches hang behind a 74LS244 of their own, so that the Z80 and the AY need not sink four of
  // them. They take their data at the end of the write: 74LS want 5 ns hold.
  wire [7:0] lb; assign #LS244 lb = db;
  reg caps; reg [3:0] kbrow; reg [1:0] cas; reg [7:0] prd;
  time t_db = 0, t_lat = 0; reg lat = 0;
  always @(lb) begin if (lat && `NOW - t_lat < 5000) `BAD("a 74LS latch loses its data (hold)") t_db = `NOW; lat = 0; end
  task held; begin t_lat = `NOW; lat = 1; if (`NOW - t_db < 20000 || ^lb === 1'bx) `BAD("a 74LS latch gets its data too late") end endtask
  always @(negedge w_sys or negedge reset_n)
    if (!reset_n) begin rom_on <= #LSFF 1; exp_on <= #LSFF 0; caps <= #LSFF 0; end
    else begin held; {caps, exp_on, rom_on} <= #LSFF lb[2:0]; end
  always @(negedge w_kbd) if (reset_n) begin held; kbrow <= #LSFF lb[3:0]; end
  always @(negedge w_cas or negedge reset_n) if (!reset_n) cas <= #LSFF 0; else begin held; cas <= #LSFF lb[1:0]; end
  always @(negedge w_prd) if (reset_n) begin held; prd <= #LSFF lb; end

  // reading: 74LS244s
  wire e_sys, e_kbd, e_cas, e_prd;
  assign #LSEN e_sys = r_sys; assign #LSEN e_kbd = r_kbd; assign #LSEN e_cas = r_cas; assign #LSEN e_prd = r_prd;
  assign db = e_sys ? {resetbtn_n, present_n, 4'hf, exp_on, rom_on} : 8'hzz;
  assign db = e_kbd ? kb_col : 8'hzz;
  assign db = e_cas ? {ear, 7'h7f} : 8'hzz;
  assign db = e_prd ? 8'hff : 8'hzz;                         // BUSY has a pull-up
  assign #(SLOW ? 50 : 12) kb_row_n = ~(10'd1 << kbrow);     // 74LS145, open collector

  // ---- sound ----
  wire bdir, bc1, ay_oe; wire [7:0] ay_q;
`include "ay_glue.vh"
  ay_bus #(SLOW) ay (.reset_n(reset_n), .bdir(bdir), .bc1(bc1), .din(ay_d), .dout(ay_q), .oe(ay_oe));
  wire ay_en; assign #(SLOW ? 40 : 10, SLOW ? 200 : 30) ay_en = ay_oe;    // tTS: slow to let go
  assign db = ay_en ? ay_q : 8'hzz;

  // ---- IRIS: the FPGA with its own delays, behind 74LVC245s ----
  wire [7:0] f_d, f_q; wire f_oe, f_oeo, f_int; wire [1:0] f_a; wire f_cs, f_rd, f_wr, f_clk, f_rst;
  assign #(LVC + FI) f_d = db; assign #(LVC + FI) f_a = a[1:0];
  assign #(LVC + FI) f_cs = ~s_iris; assign #(LVC + FI) f_rd = rd_n; assign #(LVC + FI) f_wr = wr_n;
  assign #LVC f_clk = clk14; assign #LVC f_rst = reset_n;
  wire [12:0] f_va, va; wire [15:0] f_vq, vq, vdi; wire f_voe, vdir, f_oen, oen; wire [1:0] f_we, we;
  wire [5:0] f_rgb; wire f_hs, f_vs, f_cs2, f_pc;
  iris #(.REVISION(2)) chip (.clk(f_clk), .rst_n(f_rst), .a(f_a), .cs_n(f_cs), .rd_n(f_rd), .wr_n(f_wr), .d_in(f_d), .d_out(f_q), .d_oe(f_oe),
    .int_n(f_int), .va(f_va), .vd_in(vdi), .vd_out(f_vq), .vd_oe(f_voe), .vwe_n(f_we), .voe_n(f_oen),
    .rgb(f_rgb), .hsync_n(f_hs), .vsync_n(f_vs), .csync_n(f_cs2), .pclk(f_pc));
  wire [7:0] iq; assign #(FO + LVC + LOAD) iq = f_q; assign #(FO + LVC) f_oeo = f_oe;
  assign db = f_oeo ? iq : 8'hzz;
  assign #FO va = f_va; assign #FO we = f_we; assign #FO oen = f_oen; assign #(FO + LVC) vq = f_vq; assign #(FO + LVC) vdir = f_voe;
  assign #FO {rgb, hsync_n, vsync_n, csync_n, pclk} = {f_rgb, f_hs, f_vs, f_cs2, f_pc};
  wire [15:0] sq; wire [15:0] vbus = vdir ? vq : 16'hxxxx;
  sram_6264 #(SLOW) even (.a(va), .we_n(we[0]), .oe_n(oen), .din(vbus[7:0]), .dout(sq[7:0]));
  sram_6264 #(SLOW) odd  (.a(va), .we_n(we[1]), .oe_n(oen), .din(vbus[15:8]), .dout(sq[15:8]));
  assign #(LVC + FI) vdi = sq;
  // open collector, and a pull-up that takes its time
  assign #(SLOW ? 150 : 20, OC) int_n = f_int;

  // ---- the data bus: 4.7 kohm on 150 pF; and two at once is one too many ----
  wire z_drv = !wr_n;
  wire rom_en; assign #(SLOW ? 100 : 20, SLOW ? 85 : 5) rom_en = ~romcs_n;
  wire [3:0] drivers = z_drv + rom_en + ram_en + e_sys + e_kbd + e_cas + e_prd + ay_en + f_oeo;
  wire pu; assign #(360, 0) pu = drivers == 0;
  assign (weak1, weak0) db = pu ? 8'hff : 8'hxx;
  time t_two = 0;
  always @(drivers) begin
    if (t_two > 0 && `NOW - t_two > 25000) `BAD("two chips drive the data bus at once for more than 25 ns")
    t_two = drivers > 1 ? `NOW : 0;
  end
endmodule
`endif
`default_nettype wire
