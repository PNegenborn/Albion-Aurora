program maze;
{ A new maze every time. Find the way out with
  the cursor keys, and mind the clock. }
const
  wide = 37;  { both odd }
  tall = 21;
  wall = '#';
var
  m: array[0..tall, 0..wide] of char;
  x, y, start: integer;
  c: char;

procedure put(x, y: integer; c: char);
begin
  m[y, x] := c;
  if c = wall then colour(4, 4)
  else colour(14, 0);
  at(x, y);
  write(c)
end;

{ dig from here in every direction there is }
procedure dig(x, y: integer);
var d, k, dx, dy: integer;
begin
  put(x, y, ' ');
  d := random(4);
  for k := 1 to 4 do
  begin
    dx := 0;
    dy := 0;
    case d of
      0: dx := 1;
      1: dy := 1;
      2: dx := -1;
      3: dy := -1
    end;
    if (x + 2 * dx in [1..36])
      and (y + 2 * dy in [1..20]) then
      if m[y + 2 * dy, x + 2 * dx] = wall then
      begin
        put(x + dx, y + dy, ' ');
        dig(x + 2 * dx, y + 2 * dy)
      end;
    d := (d + 1) mod 4
  end
end;

procedure step(dx, dy: integer);
begin
  if m[y + dy, x + dx] <> wall then
  begin
    put(x, y, '.');
    x := x + dx;
    y := y + dy;
    put(x, y, '@')
  end
  else sound(0, 1200, 9, 2)
end;

begin
  cls;
  for y := 0 to tall - 1 do
    for x := 0 to wide - 1 do put(x, y, wall);
  dig(1, 1);
  put(wide - 2, tall - 1, 'O');
  x := 1;
  y := 1;
  put(1, 1, '@');
  start := time;
  repeat
    c := key;
    case ord(c) of
      28: step(-1, 0);
      29: step(1, 0);
      30: step(0, -1);
      31: step(0, 1)
    end
  until y = tall - 1;
  colour(15, 0);
  at(0, 22);
  write('Out in ', (time - start) div 50,
    ' seconds')
end.
