  // 74S: BDIR = write; BC1 = (write and A0 = 0) or (read and A0 = 1). 74S because reading the AY is tight
  localparam S2 = SLOW ? 10 : 3;
  wire [7:0] ay_d = db;
  assign #S2 bdir = s_ay & wr;
  assign #S2 bc1  = s_ay & ((wr & ~a[0]) | (rd & a[0]));
