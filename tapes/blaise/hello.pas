program hello;
{ Welcome to Blaise. F3 runs this. }
const
  lines = 13;
type
  town = (ancoats, salford, stockport);
var
  i: integer;
  t: town;

procedure name(t: town);
begin
  case t of
    ancoats:   write('Ancoats');
    salford:   write('Salford');
    stockport: write('Stockport')
  end
end;

begin
  t := ancoats;
  for i := 1 to lines do
  begin
    colour(i + 1, 0);
    write('Hello from ':i + 10);
    name(t);
    writeln;
    if t = stockport then t := ancoats
    else t := succ(t)
  end;
  colour(15, 0);
  writeln;
  writeln('Pi is about ', pi:0:5)
end.
