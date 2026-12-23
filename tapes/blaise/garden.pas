program garden;
{ Flowers from one table of cosines, because
  working them out takes time. ESC stops it. }
const
  around = 60;  { steps in a circle }
var
  c: array[0..around] of real;
  n: integer;

{ in MODE 3 a dot is twice as wide as high }
procedure flower(cx, cy, size, leaves,
                 paint: integer);
var
  r: real;
  x, y, i: integer;
begin
  ink(paint);
  for i := 0 to around do
  begin
    r := size *
      (0.6 + 0.4 * c[leaves * i mod around]);
    x := cx + round(r * c[i] / 2);
    y := cy + round(r * c[(i + 45) mod around]);
    if i = 0 then plot(x, y)
    else draw(x, y)
  end;
  circle(cx, cy, size div 6)
end;

begin
  for n := 0 to around do
    c[n] := cos(n * pi * 2 / around);
  mode(3);
  for n := 0 to 11 do
    flower(16 + n mod 4 * 32,
      32 + n div 4 * 62,
      20 + random(9), 3 + random(6),
      2 + random(13))
end.
