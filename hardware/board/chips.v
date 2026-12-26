// The chips of the schematic by their pins, for the simulation of the netlist that KiCad makes
// (tools/netlist-board.js). The memories, the AY and IRIS are those of board.v and iris.v.
// Delays: the worst of the data books, or a fast chip with SLOW = 0. LOAD: 30 ns for the data bus.
`timescale 1ns / 1ps
`default_nettype none
`define P parameter SLOW = 1, LOAD = 0
`define D(n) (SLOW ? (n) : (n) / 4.0)

module n7400 #(`P, T = 15) (input wire p1, p2, p4, p5, p9, p10, p12, p13, p7, p14, output wire p3, p6, p8, p11);
  assign #(`D(T)) p3 = ~(p1 & p2); assign #(`D(T)) p6 = ~(p4 & p5); assign #(`D(T)) p8 = ~(p9 & p10); assign #(`D(T)) p11 = ~(p12 & p13);
endmodule
module n7402 #(`P, T = 15) (input wire p2, p3, p5, p6, p8, p9, p11, p12, p7, p14, output wire p1, p4, p10, p13);
  assign #(`D(T)) p1 = ~(p2 | p3); assign #(`D(T)) p4 = ~(p5 | p6); assign #(`D(T)) p10 = ~(p8 | p9); assign #(`D(T)) p13 = ~(p11 | p12);
endmodule
module n7404 #(`P, T = 15) (input wire p1, p3, p5, p9, p11, p13, p7, p14, output wire p2, p4, p6, p8, p10, p12);
  assign #(`D(T)) p2 = ~p1; assign #(`D(T)) p4 = ~p3; assign #(`D(T)) p6 = ~p5; assign #(`D(T)) p8 = ~p9; assign #(`D(T)) p10 = ~p11; assign #(`D(T)) p12 = ~p13;
endmodule
module n7407 #(`P, T = 30) (input wire p1, p3, p5, p9, p11, p13, p7, p14, output wire p2, p4, p6, p8, p10, p12);   // open collector
  assign (strong0, highz1) #(`D(T)) p2 = p1; assign (strong0, highz1) #(`D(T)) p4 = p3; assign (strong0, highz1) #(`D(T)) p6 = p5;
  assign (strong0, highz1) #(`D(T)) p8 = p9; assign (strong0, highz1) #(`D(T)) p10 = p11; assign (strong0, highz1) #(`D(T)) p12 = p13;
endmodule
module n7432 #(`P, T = 22) (input wire p1, p2, p4, p5, p9, p10, p12, p13, p7, p14, output wire p3, p6, p8, p11);
  assign #(`D(T)) p3 = p1 | p2; assign #(`D(T)) p6 = p4 | p5; assign #(`D(T)) p8 = p9 | p10; assign #(`D(T)) p11 = p12 | p13;
endmodule

// a flip-flop that wants its data 20 ns before and 5 ns after the clock
module dff #(parameter SLOW = 1, T = 30) (input wire c, d, r_n, s_n, output wire q, qn);
  reg s; time t_d = 0, t_c = 0; reg on = 0, low = 0;                // low: the clock has been low, so this is a real edge
  always @(negedge c) low = c === 1'b0; assign #(`D(T)) q = s; assign #(`D(T)) qn = ~s;
  always @(d) begin if (on && `NOW - t_c < 5000) `BAD("a flip-flop loses its data (hold)") t_d = `NOW; on = 0; end
  always @(posedge c or negedge r_n or negedge s_n)
    if (r_n === 1'b0) s <= 0; else if (s_n === 1'b0) s <= 1;
    else if (r_n === 1'b1 && c === 1'b1) begin s <= low ? d : 1'bx; if (low) begin low = 0; t_c = `NOW; on = 1; if (`NOW - t_d < 20000 || d === 1'bx || d === 1'bz) `BAD("a flip-flop gets its data too late") end end
endmodule
module n7474 #(`P) (input wire p1, p2, p3, p4, p10, p11, p12, p13, p7, p14, output wire p5, p6, p8, p9);
  dff #(SLOW) a (p3, p2, p1, p4, p5, p6); dff #(SLOW) b (p11, p12, p13, p10, p9, p8);
endmodule
module n74175 #(`P) (input wire p1, p4, p5, p9, p12, p13, p8, p16, output wire p2, p3, p6, p7, p10, p11, p14, p15);
  dff #(SLOW) f0 (p9, p4, p1, 1'b1, p2, p3); dff #(SLOW) f1 (p9, p5, p1, 1'b1, p7, p6); dff #(SLOW) f2 (p9, p12, p1, 1'b1, p10, p11); dff #(SLOW) f3 (p9, p13, p1, 1'b1, p15, p14);
endmodule
module n74374 #(`P) (input wire p1, p3, p4, p7, p8, p13, p14, p17, p18, p11, p10, p20, output wire p2, p5, p6, p9, p12, p15, p16, p19);
  wire [7:0] q, n; wire [7:0] d = {p18, p17, p14, p13, p8, p7, p4, p3}; assign {p19, p16, p15, p12, p9, p6, p5, p2} = p1 ? 8'hzz : q;
  genvar i; generate for (i = 0; i < 8; i = i + 1) begin : b dff #(SLOW) f (p11, d[i], 1'b1, 1'b1, q[i], n[i]); end endgenerate
endmodule
module n74163 #(`P) (input wire p1, p2, p3, p4, p5, p6, p7, p9, p10, p8, p16, output wire p11, p12, p13, p14, p15);
  reg [3:0] q = 0; always @(posedge p2) q <= !p1 ? 4'd0 : !p9 ? {p6, p5, p4, p3} : p7 && p10 ? q + 4'd1 : q;
  assign #(SLOW ? 25 : 8) {p11, p12, p13, p14} = q; assign p15 = &q & p10;
endmodule
module n74123 #(`P) (input wire p1, p2, p3, p9, p10, p11, p8, p16, inout wire p6, p7, p14, p15, output wire p4, p5, p12, p13);
  reg q = 0; integer n = 0; always @(posedge p2) if (!p1 && p3) begin q = 1; n = n + 1; q <= #2100 0; end
  assign p13 = q; assign p4 = ~q; assign p5 = 1'b0; assign p12 = 1'b1;
endmodule
module n74125 #(`P) (input wire p1, p2, p4, p5, p9, p10, p12, p13, p7, p14, output wire p3, p6, p8, p11);
  bufif0 #(`D(25 + LOAD)) (p3, p2, p1), (p6, p5, p4), (p8, p9, p10), (p11, p12, p13);
endmodule
module n74145 #(`P) (input wire p12, p13, p14, p15, p8, p16, output wire p1, p2, p3, p4, p5, p6, p7, p9, p10, p11);
  wire [3:0] n = {p12, p13, p14, p15}; assign (strong0, highz1) #(`D(50)) {p11, p10, p9, p7, p6, p5, p4, p3, p2, p1} = ~(10'd1 << n);
endmodule
module n74157 #(`P) (input wire p1, p2, p3, p5, p6, p10, p11, p13, p14, p15, p8, p16, output wire p4, p7, p9, p12);
  assign #(SLOW ? 32 : 5) {p12, p9, p7, p4} = p15 ? 4'd0 : p1 ? {p13, p10, p6, p3} : {p14, p11, p5, p2};
endmodule
// one bit of a bus driver: data through in TD, on in TE, off in 25 at most
module drv #(parameter TD = 18, TE = 30, TZ = 25) (input wire i, on, output wire o);
  wire d, e; assign #TD d = i; assign #(TE, TZ) e = on; assign o = e === 1'b1 ? d : e === 1'b0 ? 1'bz : 1'bx;
endmodule
module n74244 #(`P) (input wire p1, p2, p4, p6, p8, p11, p13, p15, p17, p19, p10, p20, output wire p3, p5, p7, p9, p12, p14, p16, p18);
  localparam TD = SLOW ? 18 + LOAD : 5, TE = SLOW ? 30 : 6, TZ = SLOW ? 25 : 5;
  drv #(TD, TE, TZ) a0 (p2, ~p1, p18), a1 (p4, ~p1, p16), a2 (p6, ~p1, p14), a3 (p8, ~p1, p12), b0 (p11, ~p19, p9), b1 (p13, ~p19, p7), b2 (p15, ~p19, p5), b3 (p17, ~p19, p3);
endmodule
module lvc245 #(`P) (input wire p1, p19, p10, p20, inout wire p2, p3, p4, p5, p6, p7, p8, p9, p11, p12, p13, p14, p15, p16, p17, p18);
  localparam TD = SLOW ? 8 + LOAD : 2, TE = SLOW ? 10 : 2; wire ab = p1 & ~p19, ba = ~p1 & ~p19;
  drv #(TD, TE, TE) a0 (p2, ab, p18), a1 (p3, ab, p17), a2 (p4, ab, p16), a3 (p5, ab, p15), a4 (p6, ab, p14), a5 (p7, ab, p13), a6 (p8, ab, p12), a7 (p9, ab, p11);
  drv #(TD, TE, TE) b0 (p18, ba, p2), b1 (p17, ba, p3), b2 (p16, ba, p4), b3 (p15, ba, p5), b4 (p14, ba, p6), b5 (p13, ba, p7), b6 (p12, ba, p8), b7 (p11, ba, p9);
endmodule

// the PALs: the equations are in pal1.pld and pal2.pld
module pal_memory #(`P) (input wire p1, p2, p3, p4, p5, p6, p7, p8, p9, p11, p10, p20, output wire p12, p13, p14, p15, p16, p17, p18, p19);
  wire a14 = p1, a15 = p2, mreq_n = p3, rd_n = p4, rfsh_n = p5, rom = p6, exp = p7, present_n = p8;
  `include "pal1.vh"
endmodule
module pal_ports #(`P) (input wire p1, p2, p3, p4, p5, p6, p7, p8, p9, p11, p10, p20, output wire p12, p13, p14, p15, p16, p17, p18, p19);
  wire a0 = p1, a1 = p2, a2 = p3, a3 = p4, a4 = p5, a5 = p6, a6 = p7, a7 = p8, iorq_n = p9, m1_n = p11;
  `include "pal2.vh"
endmodule
module delay_100 #(`P, SKEW = 0) (input wire p1, p7, p14, output reg p12, p4, p10, p6, p8);
  localparam TOL = SLOW ? 5 : -5;
  always @(p1) begin p12 <= #(20 + TOL) p1; p4 <= #(40 + TOL) p1; p10 <= #(60 + TOL) p1; p6 <= #(80 + (SKEW ? -5 : TOL)) p1; p8 <= #(100 + TOL) p1; end
endmodule
module tl7705 #(`P) (input wire go, p2, p4, p7, p8, inout wire p1, p3, output wire p5, p6);
  assign (strong0, highz1) p5 = go; assign p6 = 1'bz;
endmodule
module d4164 #(`P) (input wire p1, p2, p3, p4, p5, p6, p7, p9, p10, p11, p12, p13, p15, p8, p16, output wire p14);
  wire [7:0] q; always @(p1) if ($time > 0 && p1 !== 1'b1) `BAD("DRAM: pin 1 (/RFSH) is not high")
  dram_4164x8 #(SLOW) c (.a({p9, p13, p10, p11, p12, p6, p7, p5}), .ras_n(p4), .cas_n(p15), .we_n(p3), .din({8{p2}}), .dout(q)); assign p14 = q[0];
endmodule
module e27128 #(`P) (input wire p1, p2, p3, p4, p5, p6, p7, p8, p9, p10, p20, p21, p22, p23, p24, p25, p26, p27, p14, p28, output wire p11, p12, p13, p15, p16, p17, p18, p19);
  eprom_27128 #(SLOW) c (.a({p26, p2, p23, p21, p24, p25, p3, p4, p5, p6, p7, p8, p9, p10}), .oe_n(p22 | p20), .d({p19, p18, p17, p16, p15, p13, p12, p11}));
endmodule
module s6264 #(`P) (input wire p2, p3, p4, p5, p6, p7, p8, p9, p10, p20, p21, p22, p23, p24, p25, p26, p27, p14, p28, inout wire p11, p12, p13, p15, p16, p17, p18, p19);
  wire [7:0] q; wire on; assign #(SLOW ? 50 : 5) on = !p22 && p27 && !p20 && p26;
  sram_6264 #(SLOW) c (.a({p2, p23, p21, p24, p25, p3, p4, p5, p6, p7, p8, p9, p10}), .we_n(p27), .oe_n(p22), .din({p19, p18, p17, p16, p15, p13, p12, p11}), .dout(q));
  assign {p19, p18, p17, p16, p15, p13, p12, p11} = on && !p22 && p27 ? q : 8'hzz;
endmodule
module ay8910 #(`P) (input wire p22, p23, p24, p25, p27, p28, p29, p1, p40, inout wire p30, p31, p32, p33, p34, p35, p36, p37, inout wire p6, p7, p8, p9, p10, p11, p12, p13, p14, p15, p16, p17, p18, p19, p20, p21, output wire p3, p4, p38);
  wire [7:0] q; wire oe, en; wire sel = p25 && !p24 && p28; assign #(SLOW ? 40 : 10, SLOW ? 200 : 30) en = oe;
  ay_bus #(SLOW) c (.reset_n(p23), .bdir(p27 & sel), .bc1(p29 & sel), .din({p30, p31, p32, p33, p34, p35, p36, p37}), .dout(q), .oe(oe));
  assign {p30, p31, p32, p33, p34, p35, p36, p37} = en ? q : 8'hzz;
endmodule

// A resistor to a supply, on a wire with some capacitance: after T ns alone the wire is high (or low).
module pull #(parameter T = 100, UP = 1) (inout wire n);
  reg there = 0; integer k = 0, go = -1; assign (weak0, weak1) n = there ? (UP ? 1'b1 : 1'b0) : 1'bx;
  initial go <= #T 0;
  always @(n) begin k = k + 1; if (n === (UP ? 1'b0 : 1'b1)) there = 0; else if (n === 1'bx && !there) go <= #T k; end
  always @(go) if (n === 1'bx) begin if (go == k || k < 2) there = 1; end
endmodule

// IRIS in its FPGA, with the delays of the fit
module iris_fpga #(`P) (input wire clk14, rst_n, input wire [1:0] a, input wire cs_n, rd_n, wr_n, inout wire [7:0] d, output wire d_dir, int_n, output wire [12:0] va, inout wire [15:0] vd,
  output wire vd_dir, output wire [1:0] vwe_n, output wire voe_n, output wire [5:0] rgb, output wire hsync_n, vsync_n, csync_n, pclk);
  localparam FO = SLOW ? 14 : 4, FI = SLOW ? 18 : 2;
  wire [7:0] di, q; wire [15:0] vi, vq; wire oe, voe, i, o; wire [1:0] ai, we; wire c, r, w; wire [12:0] ad; wire [5:0] p; wire h, v, s, k;
  assign #FI di = d; assign #FI vi = vd; assign #FI ai = a; assign #FI {c, r, w} = {cs_n, rd_n, wr_n};
  iris #(.REVISION(2)) chip (.clk(clk14), .rst_n(rst_n), .a(ai), .cs_n(c), .rd_n(r), .wr_n(w), .d_in(di), .d_out(q), .d_oe(oe), .int_n(i), .va(ad), .vd_in(vi), .vd_out(vq), .vd_oe(voe), .vwe_n(we), .voe_n(o),
    .rgb(p), .hsync_n(h), .vsync_n(v), .csync_n(s), .pclk(k));
  wire [7:0] qo; wire [15:0] vqo; assign #FO qo = q; assign #FO vqo = vq; assign #FO {d_dir, vd_dir, int_n, vwe_n, voe_n} = {oe, voe, i, we, o}; assign #FO va = ad;
  assign d = d_dir ? qo : 8'hzz; assign vd = vd_dir ? vqo : 16'hzzzz; assign #FO {rgb, hsync_n, vsync_n, csync_n, pclk} = {p, h, v, s, k};
endmodule
`default_nettype wire
