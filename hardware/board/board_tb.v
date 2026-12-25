// A Z80A by its pins on the main board. What it does comes from bus.txt, written by
// tools/test-board.js from the emulator: the bus cycles of the real ROM. Every byte the
// board gives must be the byte the emulator read, and /INT must come when it did.
// As the Z80 is then given exactly the same, a real one would have done exactly the same.
`timescale 1ns / 1ps
`default_nettype none
`ifdef NETLIST                                             // the board as KiCad has it: board-net.v
`define CHIP b.fpga.chip
`define EVEN b.U48.c
`define ODD b.U49.c
`define RAM(u, n) b.U``u.c.m[i] = {8{mem[i][n]}};
`define BIT(u) b.U``u.c.m[i][0]
`else
`define CHIP b.chip
`define EVEN b.even
`define ODD b.odd
`endif
module board_tb;
  parameter SLOW = 1, COLD = 0, PHASE = 0, SKEW = 0;
  reg clk14 = 0, reset_n = 0; always #35.714 clk14 = ~clk14;
  wire zclk, int_n;
  reg [15:0] a = 16'hffff; reg [7:0] dq; reg den = 0;
  reg m1_n = 1, mreq_n = 1, iorq_n = 1, rd_n = 1, wr_n = 1, rfsh_n = 1;
  tri [7:0] db; assign db = den ? dq : 8'hzz;
  wire [9:0] row_n; reg [7:0] kb_col; reg [7:0] keys [0:9]; reg ear = 0;
  wire [5:0] rgb; wire hs_n, vs_n, cs_n, pclk;
  aurora_board #(SLOW, SKEW) b (.clk14(clk14), .reset_n(reset_n), .zclk(zclk), .a(a), .db(db), .m1_n(m1_n), .mreq_n(mreq_n), .iorq_n(iorq_n), .rd_n(rd_n),
    .wr_n(wr_n), .rfsh_n(rfsh_n), .int_n(int_n), .kb_row_n(row_n), .kb_col(kb_col), .ear(ear), .resetbtn_n(1'b1), .present_n(1'b1),
    .rgb(rgb), .hsync_n(hs_n), .vsync_n(vs_n), .csync_n(cs_n), .pclk(pclk));
  // switches between rows and columns, 1 = down. No diodes: a low column pulls other rows low through
  // their switches, and those their columns (ghosting)
  integer k, again; reg [7:0] pull;
  always @(row_n) begin
    pull = 0; for (k = 0; k < 10; k = k + 1) if (!row_n[k]) pull = pull | keys[k];
    for (again = 0; again < 8; again = again + 1) for (k = 0; k < 10; k = k + 1) if (|(keys[k] & pull)) pull = pull | keys[k];
    kb_col = ~pull;
  end

  // ---- Z80A, worst delays of the data sheet at SLOW, a tenth of them otherwise ----
  localparam real F = SLOW ? 1.0 : 0.1;
  localparam real tAD = 110 * F, tM1 = 100 * F, tRFL = 130 * F, tMR = 85 * F, tRD = 95 * F, tWR = 80 * F, tIO = 75 * F, tIORD = 85 * F, tIOWR = 65 * F, tDO = 150 * F, tUP = 85 * F, tFLOAT = 90 * F;
  integer fb, n, kind, extra, flag, bad = 0, seen = 0, late = 0, ints = 0, w, cyc = 0; reg [15:0] ad, rf; reg [7:0] want;
  reg [7:0] early8; reg isamp = 1; reg running = 0;
  task check; begin                                          // at the sampling edge: still the same as at the setup time
    seen = seen + 1;
    if (db !== want || early8 !== want) begin
      bad = bad + 1;
      if (bad < 12) $display("%0t ns  cycle %0d kind %0d address %h: read %h (%h at setup), must be %h", $time, cyc, kind, ad, db, early8, want);
    end
  end endtask
  task idle(input integer t); integer q; for (q = 0; q < t; q = q + 1) @(posedge zclk); endtask
  // the last clock of an instruction: here /INT is looked at
  task finish; begin
    if (extra > 1) idle(extra - 1);
    if (extra > 0) begin @(posedge zclk); isamp = int_n; end
    if (flag[1]) begin ints = ints + 1; if (isamp !== 0) begin bad = bad + 1; $display("%0t ns  cycle %0d: the interrupt is not there", $time, cyc); end end
    if (flag[0] && isamp !== 1) late = late + 1;
  end endtask

  // tasks begin just after the rising edge that starts T1
  task fetch(input inta); begin
    a <= #tAD ad; m1_n <= #tM1 0; den <= #tFLOAT 0;
    if (!inta) begin
      @(negedge zclk) mreq_n <= #tMR 0; rd_n <= #tRD 0;
      @(posedge zclk); #250.7 early8 = db;                   // 35 ns before T3
      @(posedge zclk); check;
      mreq_n <= #tUP 1; rd_n <= #tUP 1;
    end else begin
      @(posedge zclk); @(posedge zclk); @(negedge zclk) iorq_n <= #tMR 0;
      @(posedge zclk); #250.7 early8 = db; @(posedge zclk); check;
      iorq_n <= #tUP 1;
    end
    m1_n <= #tM1 1; a <= #tAD rf; rfsh_n <= #tRFL 0;
    @(negedge zclk) mreq_n <= #tMR 0;
    @(posedge zclk) isamp = int_n;
    @(negedge zclk) mreq_n <= #tUP 1;
    @(posedge zclk) rfsh_n <= #(tRFL - 10 * F) 1;
    if (inta) @(posedge zclk);                               // an acknowledge has one clock more: 7 in all
  end endtask
  task memrd; begin
    a <= #tAD ad; den <= #tFLOAT 0;
    @(negedge zclk) mreq_n <= #tMR 0; rd_n <= #tRD 0;
    @(posedge zclk); @(posedge zclk) isamp = int_n;
    #92.8 early8 = db;                                       // 50 ns before the middle of T3
    @(negedge zclk) check; mreq_n <= #tUP 1; rd_n <= #tUP 1;
    @(posedge zclk);
  end endtask
  task memwr; begin
    a <= #tAD ad; den <= #tFLOAT 0;
    @(negedge zclk) mreq_n <= #tMR 0; dq <= #tDO want; den <= #tDO 1;
    @(posedge zclk); @(negedge zclk) wr_n <= #tWR 0;
    @(posedge zclk) isamp = int_n;
    @(negedge zclk) wr_n <= #tWR 1; mreq_n <= #tUP 1;
    @(posedge zclk);
  end endtask
  task io(input wr); begin
    a <= #tAD ad; den <= #tFLOAT 0;
    if (wr) @(negedge zclk) begin dq <= #tDO want; den <= #tDO 1; end
    @(posedge zclk) iorq_n <= #tIO 0; if (wr) wr_n <= #tIOWR 0; else rd_n <= #tIORD 0;
    @(posedge zclk); @(posedge zclk) isamp = int_n;
    #92.8 early8 = db;
    @(negedge zclk) if (!wr) check;
    iorq_n <= #tUP 1; if (wr) wr_n <= #tWR 1; else rd_n <= #tUP 1;
    @(posedge zclk);
  end endtask

  reg [7:0] mem [0:65535]; reg [15:0] st [0:63]; reg [7:0] v0 [0:16383]; integer i, fpx; event poke; genvar g;
  generate for (g = 0; g < 16; g = g + 1) begin : pk always @(poke) `CHIP.pals[g].h.q = st[16 + g][5:0]; end endgenerate
  initial begin
    $readmemh("ram.hex", mem);
`ifdef NETLIST
    $readmemh("rom.hex", b.U25.c.m);
    for (i = 0; i < 65536; i = i + 1) begin `RAM(16, 0) `RAM(17, 1) `RAM(18, 2) `RAM(19, 3) `RAM(20, 4) `RAM(21, 5) `RAM(22, 6) `RAM(23, 7) end
`else
    $readmemh("rom.hex", b.rom.m); for (i = 0; i < 65536; i = i + 1) b.ram.m[i] = mem[i];
`endif
    $readmemh("vram.hex", v0); $readmemh("state.hex", st); $readmemh("keys.hex", keys);
    for (i = 0; i < 8192; i = i + 1) begin `EVEN.m[i] = v0[2 * i]; `ODD.m[i] = v0[2 * i + 1]; end
    fb = $fopen("bus.txt", "r"); fpx = $fopen("pixels.txt", "w");
    repeat (220) @(posedge clk14);
    @(posedge zclk) #40 reset_n = 1;
    repeat (4) @(posedge zclk);
    #60;
    if (!COLD) begin
      `CHIP.h_r0.q = st[0]; `CHIP.h_r1.q = st[1]; `CHIP.h_r2.q = st[2][5:3]; `CHIP.h_r3.q = st[3][5:3]; `CHIP.h_r4.q = st[4];
      `CHIP.h_r6.q = st[6]; `CHIP.h_r7.q = st[7]; `CHIP.h_r8.q = st[8]; `CHIP.h_r9.q = st[9]; -> poke;
      `CHIP.addr = st[32][13:0]; `CHIP.h_latch.q = st[33][7:0]; `CHIP.toggle = st[34][0]; `CHIP.h_readbuf.q = st[35][7:0]; `CHIP.h_sel.q = st[36][4:0];
      {`CHIP.f_frame, `CHIP.f_line, `CHIP.f_over, `CHIP.f_hit} = st[37][7:4]; `CHIP.h_num.q = st[38][4:0];
`ifdef NETLIST
`include "state.vh"
`else
      b.rom_on = st[48][0]; b.exp_on = st[48][1]; b.caps = st[48][2]; b.kbrow = st[49][3:0]; b.ay.sel = st[50][3:0]; ear = st[51][0];
      b.cas = st[52][1:0];
`endif
    end
    // the beam: at the same place as in the emulator. Which clock of the Z80's four a slot of IRIS
    // starts on is chance at power-on: PHASE gives all four.
    repeat (PHASE) @(posedge clk14);
    `CHIP.line = 0; `CHIP.hs = 0; `CHIP.ph = 0;
    running = 1;
    @(posedge zclk); idle(st[53]);                           // the instruction the last frame ended in
    n = $fscanf(fb, "%d %h %h %h %d %d", kind, ad, want, rf, extra, flag);
    while (n == 6) begin
      cyc = cyc + 1;
      case (kind) 0: fetch(0); 1: memrd; 2: memwr; 3: io(0); 4: io(1); default: fetch(1); endcase
      finish;
      n = $fscanf(fb, "%d %h %h %h %d %d", kind, ad, want, rf, extra, flag);
    end
    #2000;
    for (i = 0; i < 8192; i = i + 1) begin v0[2 * i] = `EVEN.m[i]; v0[2 * i + 1] = `ODD.m[i]; end
`ifdef NETLIST
    for (i = 0; i < 128; i = i + 1) b.U16.c.look(i);
    for (i = 0; i < 65536; i = i + 1) mem[i] = {`BIT(23), `BIT(22), `BIT(21), `BIT(20), `BIT(19), `BIT(18), `BIT(17), `BIT(16)};
`else
    for (i = 0; i < 128; i = i + 1) b.ram.look(i);
    for (i = 0; i < 65536; i = i + 1) mem[i] = b.ram.m[i];
`endif
    $writememh("ram.out", mem); $writememh("vram.out", v0);
    $display("done cycles=%0d reads=%0d bad=%0d chips=%0d ints=%0d late=%0d", cyc, seen, bad, b.errors, ints, late);
    $fclose(fpx); $finish;
  end

  // ---- the monitor ----
  integer col = 0, bl = -1, y; reg hs_p = 1, vs_p = 1; reg [6*320-1:0] rowbuf;
  always @(posedge pclk) if (running) begin
    hs_p <= hs_n;
    if (hs_p && !hs_n) begin
      if (bl >= 0) begin y = (248 + bl + 24) % 312; if (y < 240) $fwrite(fpx, "%0d %h\n", y, rowbuf); end
      vs_p <= vs_n; if (vs_p && !vs_n) bl <= 0; else if (bl >= 0) bl <= bl + 1;
      col <= 0;
    end else begin col <= col + 1; if (col + 1 >= 95 && col + 1 < 415) rowbuf[6 * (319 - (col + 1 - 95)) +: 6] <= rgb; end
  end
endmodule
`default_nettype wire
