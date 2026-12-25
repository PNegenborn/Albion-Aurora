# BASICODE for the Aurora

*In the story: by Kevin Ostler, two weekends in the autumn of 1984, in his mother's kitchen.*

BASICODE was real. The Dutch radio programme *Hobbyscoop* (NOS) sent out computer programs as sound, in a BASIC that every home computer could read with a small translator of its own. The BBC did the same in 1984, in *The Chip Shop*. This is the translator for the Aurora.

## Use

1. Load **BASICODE**: from tape (`LOAD ""`, `RUN`) or from the disc *Forge* (`LOAD "BASICODE"`, `RUN`).
2. Put in the tape with the program, press a key on the Aurora, and Play. In the emulator: **Tapes…** has *The Leak* and *A Row of Houses*; **Insert…** takes a recording of your own (`.WAV`, `.MP3` and others).
3. The text appears while it comes in. At `Ready`: `RUN`.

`GOTO 990` reads another one. `SAVE "NAME"` keeps the program as ordinary Aurora BASIC; it does not need the reader any more.

| It says | |
|---|---|
| The checksum is right. | every letter is as it was sent |
| The checksum is WRONG. | something was misheard; the program is there, look at the `LIST` |
| The end is missing | the sound stopped; what came in is there |
| Too long, left out: line 1230 | the line did not fit in the 228 letters of the ROM's buffer after translation |
| Too long for the Aurora / No more room | the first part of the program is there |

## The sound

| | |
|---|---|
| Speed | 1200 bits a second, some 109 letters a second |
| 0 | one wave of 1200 Hz |
| 1 | two waves of 2400 Hz |
| A letter | a 0, eight bits with the lowest first, two times a 1. Bit 7 is always 1 |
| A program | 5 s of 2400 Hz, STX (2), the text with CR (13) after every line, ETX (3), the checksum, 2400 Hz again |
| Checksum | everything from STX to ETX, XORed. The sources do not agree about its bit 7, so the reader looks at the other seven |

## What is translated

- Names become small letters, and get spaces where they need them: `IFB=ATHEN2000` becomes `IF b=a THEN 2000`.
- `a^2` becomes `FN square(a)`, any other power `FN power(a,b)`. Both are in the lines below 1000.
- `DEF FNA(X)` becomes `DEF FN a(x)`.
- Text between quotes, after `REM` and after `DATA` stays as it is.
- Lines below 1000 in the program are left out: those numbers belong to the translator.

## The standard subroutines

| Line | What it does |
|---|---|
| 20 | the beginning of every program: clears everything, goes on at 1010 |
| 100, 110, 120 | clear the screen; put the cursor at `HO`,`VE`; ask where it is |
| 150 | `SR$` in reverse |
| 200, 210 | a key in `IN$`, and its code in `IN`: without waiting, and with |
| 220 | which letter stands at `HO`,`VE` |
| 250, 260, 270 | beep; a random number in `RV`; free memory in `FR` |
| 300, 310, 330 | a number as text; the same in `CT` columns with `CN` decimals; capitals |
| 350, 360 | `SR$` to the printer; a new line there |
| 400, 450 | a tone (`SP`, `SD`, `SV`); wait `SD` tenths for a key |
| 600, 610, 630, 650 | the drawing screen; a point; a line; text. 256 × 192 |
| 950 | the end |

**Not there:** files (500 to 580 answer with an error, `IN=-1`), and the colours of BASICODE-3C. Subroutine 280 does nothing: ESC always works.

## Your own

`node tools/basicode.js program.txt out.atb` puts a text on tape as sound. Lines may have 60 letters. `tapes/basicode/leak.txt` is an example.

## Tested, and not

`tools/test-basicode.js` tries every kind of line, the sums, the sound with everything that can be wrong with it, and has a robot stand at the dike. **Not tried:** a recording of the real broadcasts.

## Sources

[The BASICODE specification by Geist-zz](https://github.com/Geist-zz/basicode/blob/master/BASICODE.rst) · [BASICODE-2, The Chip Shop](https://basicode.meulie.net/BASICODE-2-the-Chip-Shop/09.html) · [Hobbyscoop](https://hobbyscoop.nl/?p=710) · [Wikipedia](https://en.wikipedia.org/wiki/BASICODE)
