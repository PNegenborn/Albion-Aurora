// IRIS, the video chip of the Albion Aurora (see IRIS.md and HARDWARE.md).
// Plain Verilog-2001. One clock of 14 MHz: 2 clocks = a pixel, 4 clocks = a slot,
// one access to the 8K x 16 static video RAM. Written to be small: a gate array of 1984.
//
// hc counts pixels: 0-255 picture, 256-309 right border, 310-320 front porch,
// 321-353 sync, 354-393 back porch, 394-447 left border of the next line.
// line goes up at hc 258: from there on everything is work for the next line.
//
//   slot 130-~200       the sprites of the coming line are searched and fetched
//   slot 216-223, 0-127 the picture is fetched, just ahead of the beam
//   every 4th slot (3rd in text mode) is kept free for the processor, always.
//
// How it stays small:
//   - fine scroll moves the moment of fetching; there is no delay line for it
//   - half a tile goes straight from the RAM into the shift register
//   - mirroring is done on the way in, once, for tiles and for sprites
//   - a sprite is fetched as soon as it is found, so there is no list of sprites
//   - whatever only has to be remembered sits in latches (iris_hold), not flip-flops
//   - the palette has one way out, used by turns by the picture and the processor
`default_nettype none

// Memory that is written now and then. In the gate array a row of latches, open in the
// second half of the clock; in an FPGA flip-flops. IRIS works with both.
module iris_hold #(parameter W = 8) (input wire clk, en, input wire [W-1:0] d, output reg [W-1:0] q);
`ifdef IRIS_LATCHES
  always @* if (en && !clk) q = d;
`else
  always @(posedge clk) if (en) q <= d;
`endif
endmodule

// One sprite of the line: 16 pixels of 4 bits, its X, and "early".
module iris_sprite (
  input  wire        clk, x_en, early_en, valid, mag,
  input  wire [3:0]  pat_en,
  input  wire [15:0] vd, w,
  input  wire [7:0]  x,            // where the beam is
  output wire [3:0]  c             // 0 = nothing here
);
  wire [7:0] sx; wire early;
  iris_hold #(8) h_x (clk, x_en, vd[15:8], sx);
  iris_hold #(1) h_early (clk, early_en, vd[15], early);
  wire [63:0] pat;
  iris_hold #(16) h_p0 (clk, pat_en[0], w, pat[63:48]);
  iris_hold #(16) h_p1 (clk, pat_en[1], w, pat[47:32]);
  iris_hold #(16) h_p2 (clk, pat_en[2], w, pat[31:16]);
  iris_hold #(16) h_p3 (clk, pat_en[3], w, pat[15:0]);
  wire [8:0] dx = {1'b0, x} - {1'b0, sx};
  // early = 32 to the left: the distance is then -32 to -1, and its low bits are the same
  wire on = valid && dx[8:5] == {4{early}} && (mag || !dx[4]);
  wire [3:0] p = mag ? dx[4:1] : dx[3:0];
  assign c = on ? pat[{~p, 2'b00} +: 4] : 4'd0;
endmodule

module iris #(parameter REVISION = 2) (
  input  wire        clk,          // 14 MHz
  input  wire        rst_n,        // low for at least 10 us: the registers are filled one by one
  // Z80
  input  wire [1:0]  a,
  input  wire        cs_n, rd_n, wr_n,
  input  wire [7:0]  d_in,
  output reg  [7:0]  d_out,
  output wire        d_oe,
  output wire        int_n,        // through an open-collector gate
  // video RAM: low byte = even address
  output reg  [12:0] va,
  input  wire [15:0] vd_in,
  output wire [15:0] vd_out,
  output reg         vd_oe,
  output reg  [1:0]  vwe_n,        // 0 = even, 1 = odd
  output reg         voe_n,
  // picture
  output reg  [5:0]  rgb,          // RRGGBB
  output reg         hsync_n, vsync_n, csync_n,
  output wire        pclk          // 7 MHz
);
  // What a slot is for. NAME: a word of the tile map or the text, or the second word of a
  // sprite. PAT0: half a tile, 8 pixels of a bitmap, or a row of a character.
  localparam OP_NONE = 0, OP_CPUW = 1, OP_CPUR = 2, OP_NAME = 3, OP_PAT0 = 4, OP_PAT1 = 5, OP_SPRY = 6, OP_SPRP = 7;
  localparam SS_IDLE = 0, SS_SEARCH = 1, SS_ATTR = 2, SS_PAT = 3;

  reg [1:0] rst_s;
  always @(posedge clk) rst_s <= {rst_s[0], rst_n};
  wire rst = ~rst_s[1];

  // ---------------------------------------------------------------- counters
  // They also run during a reset, and come right by themselves from any value.
  reg [1:0] ph = 0;                // clock within the slot
  reg [7:0] hs = 0;                // slot 0-223
  reg [8:0] line = 0;              // 0-311
  wire [8:0] hc = {hs, ph[1]};
  wire pix_end = ph[0], slot_end = (ph == 2'd3);
  wire [7:0] ns = (hs == 8'd223) ? 8'd0 : hs + 8'd1;
  assign pclk = ph[0];
  always @(posedge clk) begin
    ph <= ph + 2'd1;
    if (slot_end) begin
      hs <= ns;
      if (ns == 8'd129) line <= (line == 9'd311) ? 9'd0 : line + 9'd1;
    end
  end
  wire inlines = !line[8] && line[7:6] != 2'b11;             // 0-191

  // ---------------------------------------------------------------- the processor
  reg [2:0] ws, rs;                // its strobes: two flip-flops, then an edge
  always @(posedge clk)
    if (rst) begin ws <= 0; rs <= 0; end
    else begin ws <= {ws[1:0], ~cs_n & ~wr_n}; rs <= {rs[1:0], ~cs_n & ~rd_n}; end
  wire wr_go = ws[1] & ~ws[2], rd_go = rs[1] & ~rs[2], rd_done = ~rs[1] & rs[2];

  // the registers; during a reset the slot counter walks past them
  reg  [5:0] dflt;
  always @* case (hs[4:0])
    5'd17: dflt = 6'h02; 5'd18: dflt = 6'h20; 5'd19: dflt = 6'h22; 5'd20: dflt = 6'h08; 5'd21: dflt = 6'h0a;
    5'd22: dflt = 6'h24; 5'd23: dflt = 6'h2a; 5'd24: dflt = 6'h15; 5'd25: dflt = 6'h17; 5'd26: dflt = 6'h35;
    5'd27: dflt = 6'h37; 5'd28: dflt = 6'h1d; 5'd29: dflt = 6'h1f; 5'd30: dflt = 6'h3d; 5'd31: dflt = 6'h3f;
    default: dflt = 6'h00;
  endcase
  wire [4:0] regsel;
  wire [4:0] wsel = rst ? hs[4:0] : regsel;
  wire [7:0] wd = rst ? {2'b00, dflt} : d_in;
  wire       wreg = rst ? (ph == 2'd2) : (wr_go && a == 2'd3);
  wire [31:0] we = wreg ? (32'd1 << wsel) : 32'd0;
  iris_hold #(5) h_sel (clk, wr_go && a == 2'd2, d_in[4:0], regsel);
  wire [6:0] r0; wire [3:0] r1; wire [2:0] r2, r3; wire [6:0] r4; wire [7:0] r6, r7, r8; wire [1:0] r9;
  iris_hold #(7) h_r0 (clk, we[0], wd[6:0], r0);
  iris_hold #(4) h_r1 (clk, we[1], wd[3:0], r1);
  iris_hold #(3) h_r2 (clk, we[2], wd[5:3], r2);
  iris_hold #(3) h_r3 (clk, we[3], wd[5:3], r3);
  iris_hold #(7) h_r4 (clk, we[4], wd[6:0], r4);
  iris_hold #(8) h_r6 (clk, we[6], wd, r6);
  iris_hold #(8) h_r7 (clk, we[7], wd, r7);
  iris_hold #(8) h_r8 (clk, we[8], wd, r8);
  iris_hold #(2) h_r9 (clk, we[9], wd[1:0], r9);
  wire [1:0] mode = r0[1:0];
  wire pic = r0[2], mag = r0[4];
  wire tiles = (mode == 2'd1), text = (mode == 2'd0);

  // the palette: the picture looks in clock 1 and 3, the processor in clock 0 and 2
  wire [95:0] pal;
  genvar g;
  generate for (g = 0; g < 16; g = g + 1) begin : pals
    iris_hold #(6) h (clk, we[16 + g], wd[5:0], pal[6 * g +: 6]);
  end endgenerate
  wire [3:0] ci;
  wire [3:0] pa = ph[0] ? ci : regsel[3:0];
  wire [5:0] pq = pal[6 * pa +: 6];

  // address and data
  reg         toggle, cpu_w, cpu_r;                          // cpu_w, cpu_r: waiting for a slot
  reg  [13:0] addr;
  wire [7:0]  latch, wbuf, readbuf;
  reg  [2:0]  op;
  wire        cpuw_done = slot_end && op == OP_CPUW, cpur_done = slot_end && op == OP_CPUR;
  wire        wr_addr = wr_go && a == 2'd1;
  iris_hold #(8) h_latch (clk, wr_addr && !toggle, d_in, latch);
  iris_hold #(8) h_wbuf (clk, wr_go && a == 2'd0, d_in, wbuf);
  iris_hold #(8) h_readbuf (clk, cpur_done, addr[0] ? vd_in[15:8] : vd_in[7:0], readbuf);
  assign vd_out = {wbuf, wbuf};
  always @(posedge clk)
    if (wr_addr && toggle) addr <= {d_in[5:0], latch};
    else if (cpuw_done || cpur_done) addr <= addr + 14'd1;

  // flags; what is read is held still while the Z80 looks at it
  reg        f_frame, f_line, f_over, f_hit;
  reg  [1:0] ra;
  wire [4:0] sprnum;
  wire [5:0] rdv;
  wire       palread = a == 2'd3 && regsel[4];
  iris_hold #(6) h_rdv (clk, palread ? (rs[1] && !ph[0]) : rd_go,
                        palread ? pq : a[1] ? {1'b0, sprnum} : {f_frame, f_line, f_over, f_hit, 2'b00}, rdv);
  assign int_n = ~((f_frame & r0[5]) | (f_line & r0[6]));
  assign d_oe = ~cs_n & ~rd_n;
  always @* case (a)
    2'd0: d_out = readbuf;
    2'd1: d_out = {rdv[5:2], 4'd0};
    2'd2: d_out = 8'hff;
    default:
      if (regsel[4]) d_out = {2'b00, rdv};
      else case (regsel[3:0])
        4'd0: d_out = {1'b0, r0};
        4'd1: d_out = {4'd0, r1};
        4'd2: d_out = {2'b00, r2, 3'd0};
        4'd3: d_out = {2'b00, r3, 3'd0};
        4'd4: d_out = {1'b0, r4};
        4'd6: d_out = r6;
        4'd7: d_out = r7;
        4'd8: d_out = r8;
        4'd9: d_out = {6'd0, r9};
        4'd10: d_out = {3'b000, rdv[4:0]};
        4'd15: d_out = REVISION;
        default: d_out = 8'h00;    // the free ones
      endcase
  endcase

  wire ev_frame = slot_end && ns == 8'd0 && line == 9'd192;
  wire ev_line = slot_end && ns == 8'd128 && inlines && line[7:0] == r8;
  wire ev_over, ev_hit;
  wire [5:0] cnt;                  // sprite number, or column of the text
  iris_hold #(5) h_num (clk, ev_over && !f_over, cnt[4:0], sprnum);
  wire rd_stat = rd_done && ra == 2'd1;
  always @(posedge clk)
    if (rst) begin
      toggle <= 0; cpu_w <= 0; cpu_r <= 0; f_frame <= 0; f_line <= 0; f_over <= 0; f_hit <= 0;
    end else begin
      if (rd_go) ra <= a;
      if (wr_addr) toggle <= !toggle; else if (rd_stat) toggle <= 0;
      if (wr_go && a == 2'd0) cpu_w <= 1; else if (cpuw_done) cpu_w <= 0;
      if ((wr_addr && toggle && !d_in[6]) || (rd_done && ra == 2'd0)) cpu_r <= 1; else if (cpur_done) cpu_r <= 0;
      // only the flags that were really shown are cleared: none gets lost
      if (ev_frame) f_frame <= 1; else if (rd_stat && rdv[5]) f_frame <= 0;
      if (ev_line)  f_line <= 1;  else if (rd_stat && rdv[4]) f_line <= 0;
      if (ev_over)  f_over <= 1;  else if (rd_stat && rdv[3]) f_over <= 0;
      if (ev_hit)   f_hit <= 1;   else if (rd_stat && rdv[2]) f_hit <= 0;
    end

  // ---------------------------------------------------------------- the slots
  wire [15:0] entry;               // the last NAME
  iris_hold #(16) h_entry (clk, slot_end && op == OP_NAME, vd_in, entry);
  wire [15:0] te = (op == OP_NAME) ? vd_in : entry;          // the next slot needs it at once

  // where in the map: the scroll is added to the place of the beam, and the three low
  // bits (of which the last is left out) say which slot of the tile it is
  wire [7:0] scroll = tiles ? r6 : 8'd0;
  wire [6:0] at = {ns[6], ns[5] | ns[7], ns[4:0]} + scroll[7:1] + {5'd0, 1'b1, scroll[0]};
  wire n_fetch = pic && inlines && (!ns[7] || (ns[6] && ns[4] && ns[3]));

  // one adder for two sums: line + scroll, and line - Y - 1
  wire [7:0] sum = line[7:0] + (op == OP_SPRY ? ~vd_in[7:0] : r7);
  wire s_on = sum[7:5] == 0 && (mag || !sum[4]) && vd_in[7:0] != 8'hd0;
  wire [4:0] srow;
  iris_hold #(5) h_row (clk, slot_end && op == OP_SPRY, sum[4:0], srow);
  wire [3:0] spy = mag ? srow[4:1] : srow[3:0];

  // the sprites: look at Y; if it is on the line fetch it, and look on
  reg [1:0] ss, ss_n;
  reg [5:0] cnt_r, cnt_n;          // sprite number, or column of the text
  reg [1:0] sub, sub_n;            // word of the sprite, or slot of the character
  reg [2:0] scnt;                  // sprites found on this line
  assign cnt = cnt_r;
  wire full = scnt[2];
  wire tcol_on = !(cnt_r[5] && cnt_r[3]);                    // column 40: the line is done
  wire spr_last = op == OP_SPRP && sub == 2'd3;
  wire step = (op == OP_SPRY && !s_on) || spr_last;          // on to the next sprite
  assign ev_over = slot_end && op == OP_SPRY && s_on && full;
  always @* begin
    ss_n = ss; cnt_n = cnt_r; sub_n = sub;
    if (text) begin
      ss_n = SS_IDLE;
      if (ns == 8'd2) begin cnt_n = 0; sub_n = 0; end
      else if (tcol_on) begin
        if (sub[1]) begin sub_n = 0; cnt_n = cnt_r + 6'd1; end else sub_n = sub + 2'd1;
      end
    end else if (ns == 8'd130) begin
      ss_n = (pic && inlines) ? SS_SEARCH : SS_IDLE; cnt_n = 0; sub_n = 0;
    end else begin
      if (step) cnt_n = cnt_r + 6'd1;
      if (op == OP_SPRP) sub_n = sub + 2'd1;
      if (op == OP_SPRY) begin
        if (s_on) ss_n = full ? SS_IDLE : SS_ATTR;
        else if (vd_in[7:0] == 8'hd0) ss_n = SS_IDLE;
      end
      if (op == OP_NAME && ss == SS_ATTR) ss_n = SS_PAT;
      if (spr_last) ss_n = SS_SEARCH;
      if (step && cnt_r[4:0] == 5'd31) ss_n = SS_IDLE;
    end
  end

  // what the next slot does, and where
  wire t_on = pic && inlines && cnt_n[5:3] != 3'b101 && !ns[7] && ns[6:0] >= 7'd2;
  wire spr = ss_n != SS_IDLE;
  wire [8:0] tile = te[8:0] + {7'd0, spr && spy[3], spr && sub_n[1]};
  wire [2:0] ty = spr ? spy[2:0] : sum[2:0] ^ {3{te[10]}};
  reg [2:0]  op_n;
  reg [12:0] va_n;
  always @* begin
    op_n = OP_NONE; va_n = addr[13:1];
    if (text) begin
      if (t_on && !sub_n[1]) begin
        op_n = sub_n[0] ? OP_PAT0 : OP_NAME;
        va_n = sub_n[0] ? {r3, vd_in[7:0], line[2:1]} : {r2, {line[7:3], 5'd0} + {2'd0, line[7:3], 3'd0} + {4'd0, cnt_n}};
      end
    end else if (spr) begin
      if (ns[1:0] != 2'd3) begin
        op_n = ss_n == SS_SEARCH ? OP_SPRY : ss_n == SS_ATTR ? OP_NAME : OP_SPRP;
        va_n = ss_n == SS_PAT ? {tile, ty, sub_n[0]} : {r4, cnt_n[4:0], ss_n[1]};
      end
    end else if (n_fetch) begin
      if (mode[1]) begin
        if (at[1:0] == 2'd1) begin op_n = OP_PAT0; va_n = {line[7:0], at[6:2]}; end
      end else case (at[1:0])
        2'd0: begin op_n = OP_NAME; va_n = {r2, sum[7:3], at[6:2]}; end
        2'd1: begin op_n = OP_PAT0; va_n = {tile, ty, te[9]}; end       // mirrored: the right half first
        2'd2: begin op_n = OP_PAT1; va_n = {tile, ty, ~te[9]}; end
        default: ;
      endcase
    end
    if (op_n == OP_NONE) begin
      if (cpu_w && op != OP_CPUW) op_n = OP_CPUW;
      else if (cpu_r && op != OP_CPUR && op != OP_CPUW) op_n = OP_CPUR;
    end
  end

  always @(posedge clk) begin
    // a write: the RAM lets go in clock 0, /WE is low in clocks 1 and 2, clock 3 holds
    if (ph == 2'd0 && op == OP_CPUW) begin vd_oe <= 1; vwe_n <= addr[0] ? 2'b01 : 2'b10; end
    if (ph == 2'd2) vwe_n <= 2'b11;
    if (slot_end) begin
      op <= op_n; va <= va_n; voe_n <= (op_n == OP_CPUW); vd_oe <= 0;
      ss <= ss_n; cnt_r <= cnt_n; sub <= sub_n;
      if (ns == 8'd130) scnt <= 0; else if (spr_last) scnt <= scnt + 3'd1;
    end
    if (rst) begin op <= OP_NONE; vwe_n <= 2'b11; vd_oe <= 0; voe_n <= 1; ss <= SS_IDLE; end
  end

  // ---------------------------------------------------------------- the pixels
  // A word is four pixels, the first one on top; mirrored tiles and sprites the other way.
  wire is_bmp = mode[1] && op == OP_PAT0;
  wire [15:0] w = (entry[9] && !is_bmp) ? {vd_in[11:8], vd_in[15:12], vd_in[3:0], vd_in[7:4]}
                                        : {vd_in[7:0], vd_in[15:8]};
  wire [7:0] glyph = line[0] ? vd_in[15:8] : vd_in[7:0];
  reg [3:0]  n0, n1, n2, n3, n4, n5;                         // n0 is on the screen
  reg [1:0]  pc;                                             // pixels since the last PAT0
  reg        pri;
  wire [7:0] tc;                                             // colours of the character
  iris_hold #(8) h_tc (clk, ph == 2'd0 && sub[1], entry[15:8], tc);
  wire load0 = slot_end && op == OP_PAT0, load1 = slot_end && op == OP_PAT1;
  wire shift = pix_end && (tiles || (pc[0] && (mode[1] || pc[1])));
  always @(posedge clk) begin
    if (pix_end) pc <= load0 ? 2'd0 : pc + 2'd1;
    if (load0) begin
      {n0, n1} <= text ? glyph : w[15:8]; {n2, n3} <= w[7:0]; pri <= entry[11];
    end else if (shift) begin
      n0 <= n1; n1 <= n2; n2 <= load1 ? w[15:12] : n3; n3 <= load1 ? w[11:8] : n4; n4 <= load1 ? w[7:4] : n5;
    end
    if (load1) n5 <= w[3:0];
  end
  // an odd scroll: everything a pixel later
  reg [4:0] late;
  always @(posedge clk) if (pix_end) late <= {pri, n0};
  wire [4:0] now = (tiles && r6[0]) ? late : {pri, n0};
  wire [3:0] bg0 = text ? (n0[~pc] ? tc[3:0] : tc[7:4])
                 : (mode == 2'd2) ? {r9, pc[0] ? n0[1:0] : n0[3:2]} : now[3:0];

  wire inpic = pic && inlines && !hc[8];
  wire atend = (hc[7:3] == 5'd31);

  // revision 1: with a fine scroll of 7 the last eight pixels are those of the line before
  wire bug;
  wire [3:0] old;
  generate if (REVISION == 1) begin : rev1
    reg [31:0] tail;
    assign bug = tiles && r6[2:0] == 3'd7 && atend;
    assign old = tail[4 * hc[2:0] +: 4];
    always @(posedge clk) if (pix_end && inpic && tiles && atend && !bug) tail[4 * hc[2:0] +: 4] <= bg0;
  end else begin : rev2
    assign bug = 0; assign old = 0;
  end endgenerate
  wire [3:0] bg = bug ? old : bg0;
  wire front = tiles && now[4] && now[3:0] != 0 && !bug;

  // four sprites; the first one found wins
  wire spry = slot_end && op == OP_SPRY, sprp = slot_end && op == OP_SPRP, name = slot_end && op == OP_NAME;
  wire [1:0] word = sub ^ {2{entry[9]}};
  wire [15:0] sc4;
  generate for (g = 0; g < 4; g = g + 1) begin : sprites
    wire mine = (scnt == g);
    iris_sprite s (.clk(clk), .x_en(spry && mine), .early_en(name && mine), .valid(scnt > g), .mag(mag),
                   .pat_en({4{sprp && mine}} & (4'd1 << word)), .vd(vd_in), .w(w), .x(hc[7:0]), .c(sc4[4 * g +: 4]));
  end endgenerate
  wire [3:0] on = {|sc4[15:12], |sc4[11:8], |sc4[7:4], |sc4[3:0]};
  wire [3:0] sc = on[0] ? sc4[3:0] : on[1] ? sc4[7:4] : on[2] ? sc4[11:8] : sc4[15:12];
  assign ev_hit = pix_end && inpic && !text && ((on[0] && on[1]) || (on[2] && on[3]) || ((on[0] || on[1]) && (on[2] || on[3])));

  wire side = text ? (hc[7:3] == 0 || atend) : (r0[3] && hc[7:3] == 0);
  assign ci = (!inpic || side) ? r1 : (!text && on != 0 && !front) ? sc : bg;

  // ---------------------------------------------------------------- out
  reg hbl, vbl;
  wire h321 = hc == 9'd321, h354 = hc == 9'd354;
  wire broad = line[8:2] == 7'd62 && line[1:0] != 2'd3;      // lines 248-250
  always @(posedge clk)
    if (rst) begin rgb <= 0; hsync_n <= 1; vsync_n <= 1; csync_n <= 1; hbl <= 0; vbl <= 0; end
    else if (pix_end) begin
      if (hc == 9'd309) hbl <= 1; else if (hc == 9'd393) hbl <= 0;
      if (h321) begin vbl <= line >= 9'd248 && line <= 9'd272; vsync_n <= line[8:3] != 6'd31; end
      if (h321) hsync_n <= 0; else if (h354) hsync_n <= 1;
      if (h321) csync_n <= 0; else if ((h354 && !broad) || hc == 9'd288) csync_n <= 1;
      rgb <= (hbl || vbl) ? 6'd0 : pq;
    end
endmodule
`default_nettype wire
