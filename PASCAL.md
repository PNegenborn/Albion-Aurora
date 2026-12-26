# Blaise: Pascal for the Aurora

**Blaise** (Albion Micro, autumn 1985) is a text editor and a Pascal compiler in one program of 16.8 KB. It makes real Z80 machine code, in one pass, in memory: 400 lines take about two seconds.

- Disc: put the FD-1 in the slot, take **Blaise** from **Discs…**, `LOAD "BLAISE"`, `RUN`.
- Tape: **Tapes…**, *Blaise*, `LOAD ""`, `RUN`.
- Keys: **F1** help, **F2** look for mistakes, **F3** run, **F4** save and load. **ESC** stops a program.
- Examples (F4, L): `HELLO`, `HANOI`, `GARDEN`, `MAZE`.

A mistake puts the cursor where it is, with a sentence about it. So does a program that stops on the way, such as one that divides by 0.

## The language

```pascal
program name;
const  size = 10;  title = 'Tea';
type   day = (mon, tue, wed);  small = 1..9;
       cup = record sugar: integer; owner: array[1..8] of char end;
var    shelf: array[day, small] of cup;

procedure fill(var c: cup; n: integer);
begin
  c.sugar := n
end;

begin
  fill(shelf[tue, 3], 2);
  writeln(shelf[tue, 3].sugar:4)
end.
```

| | |
|---|---|
| Types | `integer` (-32767 to 32767), `real` (9 digits), `char`, `boolean`, lists of names, parts such as `1..9`, arrays (also of arrays), records |
| Doing | `:=` (whole arrays and records too), `if then else`, `while`, `repeat until`, `for to` and `downto`, `case of else end`, `begin end` |
| Sums | `+ - * / div mod and or not = <> < <= > >=`, and `x in [1, 3..5]` |
| Functions | `abs sqr sqrt sin cos arctan ln exp trunc round odd ord chr succ pred` |
| Writing and reading | `write writeln` with widths (`x:8:2`), `read readln`, `halt` |
| Constants | `true false maxint pi`, `&FF`, `'it''s'` |
| Notes | `{ like this }` and `(* like this *)` |

A text such as `'Tom'` fits in any `array[..] of char`: it is cut off, or filled up with spaces.

### Only on the Aurora

| | |
|---|---|
| Screen | `cls`, `mode(m)`, `at(x, y)`, `colour(ink, paper)`, `border(c)`, `palette(pot, colour)` |
| Drawing, in `mode(2)` and `mode(3)` | `ink(c)`, `plot(x, y)`, `draw(x, y)`, `circle(x, y, r)` |
| Sound | `sound(channel, pitch, volume, frames)`; the pitch is the number the sound chip gets, so lower is higher |
| Time and keys | `pause(frames)`, `time` (50 a second), `key` (`chr(0)` if there is none), `random(n)`: 0 to n-1 |
| The machine | `peek(a)`, `poke(a, v)`, `inp(port)`, `out(port, v)` |

### What did not fit

Pointers, files, variables that are sets, `with`, records with variants, `goto`, and procedures inside procedures or announced with `forward`. An array or a record goes to a procedure with `var`. Two texts cannot be compared with `=`; compare them letter by letter.

Whole numbers that get too big go round without a message, as they do in the Z80. So `for i := 1 to maxint` never ends.

## A program without Blaise

F2, then F4 and M, saves the machine code as `NAME.BIN`; the page of F4 shows its address. It needs the file `RUNTIME` (4.3 KB, on the tape and the disc):

```basic
HIMEM &5000:LOAD "RUNTIME" CODE
LOAD "NAME.BIN" CODE
CALL &9C3E
```

## Memory

| | |
|---|---|
| `&5000` | what a program needs while it runs, with the maths |
| `&60C3` | the editor, which is the one of Forge, and the compiler |
| `&9200` | the work area and the stack of the compiler |
| `&9A00` | the text; behind it the machine code; behind that the stack of the program |
| up to `&FF00` | the names, growing down; when the program runs, its variables are there |

A text can be 17 KB, but the machine code has to fit behind it. For a program of 10 KB of text and 8 KB of code there is still about 7 KB for variables and the stack.

## For who works on it

- `tapes/blaise/runtime.asm`, `compiler.asm`, `blaise.asm` (the editor); `rom.inc`, `float.inc` and `tables.inc` are made by `tools/blaise.js`.
- Blaise calls eleven routines of the ROM, for letters, keys, lines and notes. Their addresses come from `rom/aurora.sym`: after a change to the ROM, run `node tools/blaise.js` again.
- `node tools/test-blaise.js` compiles and runs it all: the language, 77 mistakes, 504 made-up sums that are worked out again in JavaScript, the editor, the examples and the tape.
