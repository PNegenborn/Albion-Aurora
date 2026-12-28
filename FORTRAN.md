# Formby: Fortran for the Aurora

**Formby** (Albion Micro, February 1986) is a text editor and a Fortran compiler in one program of 23.3 KB. It understands a large part of FORTRAN 77 and makes real Z80 machine code, in one pass, in memory.

- Disc: put the FD-1 in the slot, take **Formby** from **Discs…**, `LOAD "FORMBY"`, `RUN`.
- Tape: **Tapes…**, *Formby*, `LOAD ""`, `RUN`.
- Keys: **F1** help, **F2** look for mistakes, **F3** run, **F4** save and load. **ESC** stops a program.
- Examples (F4, L): `HELLO`, `PRIMES`, `TEA`, `RIPPLE`.

A mistake puts the cursor where it is, with a sentence about it. So does a program that stops on the way, such as one that leaves an array.

## Columns

| Column | |
|---|---|
| 1 | `C` or `*`: the line is a note |
| 1–5 | the number of a statement |
| 6 | anything but a space or 0: the statement goes on |
| 7–72 | the statement |

TAB goes to column 7, and then on by threes. RETURN stays where the line began. What you type in the first six columns takes the place of spaces, so nothing moves along. `!` begins a note anywhere.

## The language

```fortran
      PROGRAM YARDS
      WRITE (*,10)
   10 FORMAT (' YARDS  METRES')
      DO 30 I = 20, 100, 20
         X = I*0.9144
         WRITE (*,20) I, X
   20    FORMAT (I6,F8.2)
   30 CONTINUE
      END
```

| | |
|---|---|
| What there is | `INTEGER` (-32767 to 32767), `REAL` (9 digits), `LOGICAL`, `CHARACTER*n`, arrays with bounds of their own (`A(0:9)`), `DIMENSION`, `PARAMETER`, `DATA` (also `3*0.`), `COMMON` with and without a name, `IMPLICIT`, `EXTERNAL`, `SAVE` |
| Names | I to N are whole numbers, the rest are not, unless you say so. `IMPLICIT NONE` works |
| Doing | `=`, `DO 10 I=a,b,c`, `DO ... END DO`, `DO WHILE`, `CONTINUE`, `IF (..) x`, `IF (..) THEN / ELSE IF / ELSE / END IF`, `IF (x) 1,2,3`, `GOTO 10`, `GOTO (10,20),I`, `STOP` |
| Units | `PROGRAM`, `SUBROUTINE`, `CALL`, `FUNCTION` (also `REAL FUNCTION`), `RETURN`, `END`. What goes in can be changed; an array can be `A(N,*)` |
| Sums | `+ - * / **`, `.LT. .LE. .EQ. .NE. .GE. .GT.`, `.AND. .OR. .NOT. .EQV. .NEQV.` |
| Functions | `ABS SQRT SIN COS TAN ATAN ATAN2 EXP LOG LOG10 INT NINT REAL MOD MIN MAX CHAR ICHAR`, and old names such as `AMOD` |
| In and out | `WRITE (u,f)`, `PRINT f,`, `READ (*,*)`. Unit `*` or 6 is the screen, 7 the printer. Whole arrays, and `(A(I),I=1,5)` |
| `FORMAT` | `I F E G L A X T / : $`, `'texts'`, `5HTEXTS`, `3(..)`; or as a text in the statement: `'(I5)'` |

### Only on the Aurora

| | |
|---|---|
| Screen | `CALL CLS`, `MODE(m)`, `AT(x,y)`, `COLOUR(ink,paper)`, `BORDER(c)`, `PALETTE(pot,colour)` |
| Drawing, in `MODE` 2 and 3 | `CALL INK(c)`, `PLOT(x,y)`, `DRAW(x,y)`, `CIRCLE(x,y,r)` |
| Sound and time | `CALL SOUND(channel,pitch,volume,frames)`, `CALL PAUSE(frames)` |
| Functions | `KEY()`, `TIME()` (50 a second), `RAN()`, `RANDOM(n)`: 0 to n-1 |
| The machine | `CALL POKE(a,v)`, `CALL OUT(port,v)`, `PEEK(a)`, `INP(port)` |

### What did not fit

`COMPLEX`, `DOUBLE PRECISION`, files, `EQUIVALENCE`, `BLOCK DATA`, statement functions, parts of a text (`A(2:4)`) and `//`. `READ` only takes `*`. A `CHARACTER` that comes into a unit must say how long it is. A named `COMMON` may not grow in a later unit.

Variables have one fixed place, as in the Fortran of those days. So they keep what is in them between two calls, and a unit cannot call itself. The first letter of a line is printed: nothing is taken away for the paper.

## A program without Formby

F2, then F4 and M, saves the machine code as `NAME.BIN`; the page of F4 shows its address. It needs the file `RUNTIME` (5.9 KB, on the tape and the disc). That of Blaise is a different one.

```basic
HIMEM &5000:LOAD "RUNTIME" CODE
LOAD "NAME.BIN" CODE
CALL &B6D0
```

## Memory

| | |
|---|---|
| `&5000` | what a program needs while it runs, with the maths and the `FORMAT` |
| behind it | the editor and the compiler |
| `&AE00` | the work area and the stack of the compiler |
| `&B600` | the text, up to 10 KB; behind it the machine code |
| up to `&FF00` | the names, growing down; when the program runs, its variables are there |

Text, code and variables have 18 KB together. Blaise has 25 KB: the `FORMAT`, the three kinds of `IF` and the arrays that go from unit to unit have to live somewhere.

## For who works on it

- `tapes/formby/runtime.asm`, `compiler.asm`, `shared.inc` and `formby.asm` (the editor); `rom.inc`, `float.inc` and `tables.inc` are made by `tools/formby.js`.
- Formby calls routines of the ROM. After a change to the ROM, run `node tools/formby.js` again.
- `node tools/test-formby.js` compiles and runs it all: the language, `FORMAT`, mistakes, 510 made-up sums that are worked out again in JavaScript, the editor, the examples and the tape.
