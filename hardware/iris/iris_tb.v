// Test bench for IRIS, driven by tools/test-iris.js.
// The Z80 is a list of port accesses with their times; the video RAM is a
// 6264-15 behind level shifters that gives rubbish until its access time is
// over; the picture is caught from the outside, as a monitor does, with only
// HSYNC and VSYNC to go by.
`timescale 1ns / 1ps
`default_nettype none

module iris_tb;
  parameter REVISION = 2;
  reg clk = 0, rst_n = 0;
  always #35.714 clk = ~clk;

  reg [1:0] a = 0; reg cs_n = 1, rd_n = 1, wr_n = 1; reg [7:0] d = 0;
  wire [7:0] q; wire d_oe, int_n, vd_oe, voe_n, hs_n, vs_n, cs2_n, pclk;
  wire [12:0] va; wire [15:0] vdo; wire [1:0] vwe_n; wire [5:0] rgb;

  // ---- video RAM: 150 ns, and 2 x 10 ns for the level shifters
  localparam TACC = 170;
  reg [7:0] even [0:8191], odd [0:8191];
  reg [15:0] ramq = 16'hxxxx;
  integer errors = 0;
  time t_addr = 0, t_we = 0, t_data = 0;
  event look;
  always @(va or voe_n) begin ramq = 16'hxxxx; t_addr = $time; -> look; end
  always @(look) begin : access
    reg [12:0] at;
    at = va;
    #TACC if (t_addr + TACC <= $time && !voe_n) ramq = {odd[at], even[at]};
  end
  always @(look) if (vwe_n != 2'b11 && $time > 0) begin errors = errors + 1; $display("VRAM: address changes during a write at %0t", $time); end
  always @(vdo or vd_oe) t_data = $time;
  always @(negedge (&vwe_n)) t_we = $time;
  genvar g;
  generate for (g = 0; g < 2; g = g + 1) begin : wr
    always @(posedge vwe_n[g]) if (rst_n && t_we > 0) begin
      if ($time - t_we < 100) begin errors = errors + 1; $display("VRAM: write pulse of %0t", $time - t_we); end
      if ($time - t_data < 80 || !vd_oe) begin errors = errors + 1; $display("VRAM: write data too late"); end
      if (g) odd[va] = vdo[15:8]; else even[va] = vdo[7:0];
    end
  end endgenerate
  wire [15:0] vdi = (vd_oe || voe_n) ? 16'hxxxx : ramq;

  iris #(.REVISION(REVISION)) dut (
    .clk(clk), .rst_n(rst_n), .a(a), .cs_n(cs_n), .rd_n(rd_n), .wr_n(wr_n), .d_in(d), .d_out(q), .d_oe(d_oe),
    .int_n(int_n), .va(va), .vd_in(vdi), .vd_out(vdo), .vd_oe(vd_oe), .vwe_n(vwe_n), .voe_n(voe_n),
    .rgb(rgb), .hsync_n(hs_n), .vsync_n(vs_n), .csync_n(cs2_n), .pclk(pclk));

  // ---- the state to begin with, and the list of port accesses
  reg [7:0] v0 [0:16383];
  reg [15:0] st [0:63];
  integer fev, fpx, frd, n, i;
  integer clkno = 0, ev_t, ev_k, ev_p, ev_d, busy = 0, kind = 0;
  reg running = 0;

  event poke;
  generate for (g = 0; g < 16; g = g + 1) begin : pk always @(poke) dut.pals[g].h.q = st[16 + g][5:0]; end
    if (REVISION == 1) begin : pt integer j; always @(poke) for (j = 0; j < 8; j = j + 1) dut.rev1.tail[4 * j +: 4] = st[40 + j][3:0]; end endgenerate

  initial begin
    $readmemh("vram.hex", v0);
    $readmemh("state.hex", st);
    fev = $fopen("events.txt", "r");
    fpx = $fopen("pixels.txt", "w");
    frd = $fopen("reads.txt", "w");
    for (i = 0; i < 8192; i = i + 1) begin even[i] = v0[2 * i]; odd[i] = v0[2 * i + 1]; end
    repeat (200) @(posedge clk);   // the registers are filled during the reset
    #5 rst_n = 1;
    wait (dut.rst == 0);
    #1;
    if (dut.pal !== {6'h3f, 6'h3d, 6'h1f, 6'h1d, 6'h37, 6'h35, 6'h17, 6'h15, 6'h2a, 6'h24, 6'h0a, 6'h08, 6'h22, 6'h20, 6'h02, 6'h00} || dut.r0 !== 0 || dut.r6 !== 0 || dut.r9 !== 0) begin
      errors = errors + 1; $display("the palette after a reset is wrong");
    end
    dut.h_r0.q = st[0]; dut.h_r1.q = st[1]; dut.h_r2.q = st[2][5:3]; dut.h_r3.q = st[3][5:3]; dut.h_r4.q = st[4];
    dut.h_r6.q = st[6]; dut.h_r7.q = st[7]; dut.h_r8.q = st[8]; dut.h_r9.q = st[9];
    -> poke;
    dut.addr = st[32][13:0]; dut.h_latch.q = st[33][7:0]; dut.toggle = st[34][0]; dut.h_readbuf.q = st[35][7:0];
    dut.h_sel.q = st[36][4:0]; {dut.f_frame, dut.f_line, dut.f_over, dut.f_hit} = st[37][7:4]; dut.h_num.q = st[38][4:0];
    n = $fscanf(fev, "%d %d %d %d", ev_t, ev_k, ev_p, ev_d);
    dut.ph = 0; dut.hs = 0;
    dut.line = 240;                // JOIN in test-iris.js
    running = 1;
  end

  // an access takes 9 clocks, like the 2.5 T-states of the Z80
  always @(negedge clk) if (running) begin
    clkno <= clkno + 1;
    if (busy > 0) begin
      busy <= busy - 1;
      if (busy == 1) begin
        if (kind == 1) $fwrite(frd, "%0d %0d %h\n", clkno, a, q);
        cs_n <= 1; rd_n <= 1; wr_n <= 1;
      end
    end else if (clkno >= ev_t) begin
      if (ev_k == 2) begin
        for (i = 0; i < 8192; i = i + 1) begin v0[2 * i] = even[i]; v0[2 * i + 1] = odd[i]; end
        $writememh("vram.out", v0);
        $display("done errors=%0d", errors);
        $fclose(fpx); $fclose(frd);
        $finish;
      end
      a <= ev_p[1:0]; d <= ev_d[7:0]; cs_n <= 0; kind <= ev_k;
      if (ev_k == 0) wr_n <= 0; else rd_n <= 0;
      busy <= 9;
      n = $fscanf(fev, "%d %d %d %d", ev_t, ev_k, ev_p, ev_d);
    end
  end

  // ---- the monitor: 320 x 240 around the picture, a row at a time
  integer col = 0, bl = -1, y;
  reg hs_p = 1, vs_p = 1;
  reg [6*320-1:0] rowbuf;
  always @(posedge clk) if (running && !pclk) begin
    hs_p <= hs_n;
    if (hs_p && !hs_n) begin
      if (bl >= 0) begin
        y = (248 + bl + 24) % 312;
        if (y < 240) $fwrite(fpx, "%0d %h\n", y, rowbuf);
      end
      vs_p <= vs_n;
      if (vs_p && !vs_n) bl <= 0; else if (bl >= 0) bl <= bl + 1;
      if (vs_p && !vs_n && bl >= 0 && bl != 311) begin errors = errors + 1; $display("frame of %0d lines", bl + 1); end
      if (bl >= 0 && col != 447) begin errors = errors + 1; $display("line of %0d pixels", col + 1); end
      col <= 0;
    end else begin
      col <= col + 1;
      if (col + 1 >= 95 && col + 1 < 415) rowbuf[6 * (319 - (col + 1 - 95)) +: 6] <= rgb;
    end
  end
endmodule
`default_nettype wire
