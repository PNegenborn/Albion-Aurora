// IRIS on an Olimex iCE40HX8K-EVB: the 60 wires to the main board.
// The pins are in iris_olimex.pcf. Everything here is 3.3 V; the 74LVC245s are on the main board.
`default_nettype none
module iris_olimex (
  input  wire        clk14,            // 14 MHz from the main board, on a global clock pin
  input  wire        rst_n,
  input  wire [1:0]  a,
  input  wire        cs_n, rd_n, wr_n,
  inout  wire [7:0]  d,
  output wire        d_dir,            // 1 = IRIS drives the processor bus
  output wire        int_n,
  output wire [12:0] va,
  inout  wire [15:0] vd,
  output wire        vd_dir,           // 1 = IRIS drives the video RAM
  output wire [1:0]  vwe_n,
  output wire        voe_n,
  output wire [5:0]  rgb,
  output wire        hsync_n, vsync_n, csync_n, pclk
);
  wire clk;
  SB_GB_IO #(.PIN_TYPE(6'b000001)) clock (.PACKAGE_PIN(clk14), .GLOBAL_BUFFER_OUTPUT(clk));
  wire [7:0] d_out; wire [15:0] vd_out;
  assign d  = d_dir  ? d_out  : 8'bz;
  assign vd = vd_dir ? vd_out : 16'bz;
  iris #(.REVISION(2)) chip (
    .clk(clk), .rst_n(rst_n), .a(a), .cs_n(cs_n), .rd_n(rd_n), .wr_n(wr_n),
    .d_in(d), .d_out(d_out), .d_oe(d_dir), .int_n(int_n),
    .va(va), .vd_in(vd), .vd_out(vd_out), .vd_oe(vd_dir), .vwe_n(vwe_n), .voe_n(voe_n),
    .rgb(rgb), .hsync_n(hsync_n), .vsync_n(vsync_n), .csync_n(csync_n), .pclk(pclk));
endmodule
`default_nettype wire
