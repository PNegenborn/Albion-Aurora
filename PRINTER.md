# The DP-1 dot printer

*Albion Micro, spring 1985. A nine-pin dot printer for the **PRINTER** socket of the Aurora.*

In the emulator: the button **Printer** puts it on the socket, and the paper comes out at the bottom of the page. **Self test** prints all letters, **Form feed** goes on to the next page, **Save .PNG** keeps the paper as a picture, and **Tear off** throws it away. The paper is not kept when you close the page.

## The machine

| | |
|---|---|
| Letters | 80 on a line, 40 wide ones or 132 small ones; the same shapes as on the screen |
| Dots | 60 columns an inch, 72 rows an inch, nine pins |
| Speed | 80 letters a second, in both directions; about 77 with the paper |
| Paper | fanfold with holes and green bars, 11 inches a page, 66 lines |
| Memory | 2,048 letters: the Aurora can go on while it prints |

## Printing

There is no `LPRINT` in the ROM: it was full. Three ports do the work, and they are the same as in [SYSTEM.md](SYSTEM.md) 3.5.

```
1000 DEF PROC lp(t$)
1010 LOCAL i:t$=t$+CHR$(13)+CHR$(10)
1020 FOR i=1 TO LEN(t$)
1030 REPEAT:UNTIL (IN(&50) AND 1)=0
1040 OUT &50,ASC(MID$(t$,i,1)):OUT &51,0
1050 NEXT i
1060 ENDPROC
```

`IN(&50)` has bit 0 set while the memory of the printer is full, and also when there is no printer. So look first, or the program waits for ever (ESC helps).

A line is printed at character 13, 10 or 12, or when it is full.

**Ledger**, **Copperplate** and **Pigeonhole** print with F4 and then P; Pigeonhole prints address labels with F4 and A. **Wallchart** prints the chart on the screen with F4; every colour becomes a pattern.

The program `PRINTER`, on tape and on the disc *Back Office*, shows letters, a picture and the screen on paper. It leaves a routine at `&BF00`: `CALL &BF00` prints the text screen of `MODE 0`.

## Special characters

| Send | What it does |
|---|---|
| 13 | print the line; back to the left |
| 10 | print the line; the paper goes on one line |
| 12 | print the line; on to the next page |
| 14, 20 | wide letters on, off |
| 15, 18 | small letters on, off |
| 27, `"E"` and 27, `"F"` | bold on, off |
| 27, `"-1"` and 27, `"-0"` | a line under the letters on, off |
| 27, `"A"`, n | n dots from line to line (72 an inch; usually 12) |
| 27, `"K"`, low, high, then the columns | a picture: low + 256 × high columns of eight dots, 128 on top |
| 27, `"@"` | everything as after switching on |

For a picture without gaps between the lines, use 27, `"A"`, 8 first.

## How the emulator does it

`emu/js/printer.js` is the machine: its memory, its characters, the head and the paper motor, in T-states of the Aurora. It only says which pins strike where. `emu/js/paper.js` draws the dots on a page. `tools/printer.js` reads the dots back into letters, for the tests.
