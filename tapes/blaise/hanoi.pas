program hanoi;
{ Move the pile to the right. One disc at a
  time, and never a large one on a small one }
const
  discs = 6;
  floor = 18;
type
  place = 1..3;
var
  pile: array[place, 1..discs] of integer;
  high: array[place] of integer;
  moves, i: integer;

procedure show(p: place; row, disc: integer);
var x: integer;
begin
  x := p * 13 - 7;
  if disc = 0 then
  begin
    colour(8, 0);
    at(x - discs, row);
    write('|':discs + 1, ' ':discs)
  end
  else
  begin
    colour(15, disc + 1);
    at(x - disc, row);
    write(' ':disc * 2 + 1)
  end
end;

procedure move(from, dest: place);
var disc: integer;
begin
  disc := pile[from, high[from]];
  show(from, floor - high[from], 0);
  high[from] := high[from] - 1;
  high[dest] := high[dest] + 1;
  pile[dest, high[dest]] := disc;
  show(dest, floor - high[dest], disc);
  moves := moves + 1;
  colour(14, 0);
  at(1, 21);
  write('Moves: ', moves);
  sound(0, 500 - disc * 40, 12, 4);
  pause(8)
end;

{ the whole secret is in here }
procedure tower(n: integer; a, b, c: place);
begin
  if n > 0 then
  begin
    tower(n - 1, a, c, b);
    move(a, b);
    tower(n - 1, c, b, a)
  end
end;

begin
  cls;
  for i := 1 to discs do
  begin
    pile[1, i] := discs + 1 - i;
    show(1, floor - i, pile[1, i]);
    show(2, floor - i, 0);
    show(3, floor - i, 0)
  end;
  high[1] := discs;
  tower(discs, 1, 3, 2);
  colour(15, 0);
  at(1, 22);
  write('That is as few as it can be.')
end.
