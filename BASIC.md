# Aurora BASIC 1.0

*Language specification, version 0.1 (draft)*

Aurora BASIC lives in the 16 KB ROM of the Albion Aurora, together with the operating system. It was written in 1983–1984, in Z80 assembler, by a team of three led by Mark Doyle: Mark did the language and the interpreter, Jude Ansell the floating-point arithmetic, and Neil Barraclough everything that talks to the hardware (see [LORE.md](LORE.md)). This document describes the language as the user sees it. The hardware is in [IRIS.md](IRIS.md) and [SYSTEM.md](SYSTEM.md), the story in [LORE.md](LORE.md).

---

## 1. Its character

Aurora BASIC is a **structured BASIC in the style of BBC BASIC**, with a few ideas from Locomotive BASIC (Amstrad) and MSX BASIC, and its own commands for the IRIS chip and the AY.

- **Line numbers** (1–32767), as was usual in 1984.
- **Type everything out.** The Aurora has a real keyboard, so no keywords under a single key as on the Spectrum. You may abbreviate with a full stop, though: `P.` for `PRINT`, `G.` for `GOTO` (as on the BBC).
- **Procedures and functions** with parameters and local variables: `DEF PROC`, `DEF FN`, `LOCAL`.
- **Loops**: `FOR…NEXT`, `REPEAT…UNTIL`, `WHILE…WEND`. On one line there is a colon after `REPEAT`: `REPEAT:UNTIL TIME>t`.
- **Events**, driven from the frame interrupt: `EVERY`, `AFTER`, `ON SPRITE`, `ON LINE`.
- **A line editor**: `EDIT 120` gives a line back; walk through it with the cursor keys, change something and press RETURN. The same keys work in every line you type, and in `INPUT`. (The screen editor of the first plan did not fit.)
- **Tidy error messages in plain English**, with the line number.
- **Fast**: keywords are turned into one-byte tokens as you type, and whole numbers (`%`) work in 16 bits instead of floating point. The tokens are &80–&CD for statements and &D0–&FB for functions, in the order of the keyword table in `rom/basic.asm`.

Mark's starting point: *"BASIC should feel like the machine is on your side."*

---

## 2. The ROM budget

16 KB is not much for a BASIC like this plus an operating system. This is roughly how the ROM is shared out:

| Part | Size |
|---|---|
| Start-up, RAM test, Aurora effect | 0.5 KB |
| Operating system: keyboard, text screen, editor | 1.5 KB |
| Cassette routines | 1 KB |
| Interrupt handling: sound queue, bands, events | 1 KB |
| Floating point arithmetic (5 bytes per number) | 3 KB |
| The BASIC interpreter itself | 5.5 KB |
| Graphics, tile and sprite commands | 1.5 KB |
| Keyword table | 0.8 KB |
| Error messages | 0.5 KB |
| Font (96 characters × 8 bytes) | 0.75 KB |
| **Together** | **about 16 KB** (5 bytes free at the end, 11 in small gaps) |

### What no longer fitted
Mark's team had to cut things. This list later appeared in the manual of the **Aurora Toolkit**, a ROM cartridge Albion brought out in 1985:

- `RENUM`: renumber lines
- `PLAY`: music in a string, like `PLAY "CDEFG"`
- `FILL`: colour in an area
- `TRACE`: show the line numbers while running
- a built-in Z80 assembler, as BBC BASIC has

---

## 3. Numbers, variables and strings

| Kind | Example | Range |
|---|---|---|
| Floating point | `score`, `x` | ± 1.7 × 10³⁸, 9 digits, 5 bytes |
| Whole number | `lives%`, `x%` | −32768 to 32767, 2 bytes, much faster |
| String | `name$` | 0–255 characters |

- **Long names**, every letter counts: `highscore` and `highscore2` are different. A name may not start with a keyword (`total` is not allowed, because of `TO`), as on the BBC.
- **Arrays** with `DIM`, also with more dimensions: `DIM map%(31,23)`.
- **Hexadecimal numbers** with `&`: `&C000`. `HEX$(n)` gives the text back.
- **True and false**: `TRUE` = −1, `FALSE` = 0.

---

## 4. Keywords

### Program and editor
`NEW` · `RUN` · `LIST [from][,to]` · `DELETE from,to` · `AUTO [start][,step]` · `CONT` · `STOP` · `END` · `CLEAR` · `REM` (or `'`)

### Flow
`GOTO` · `GOSUB` · `RETURN` · `IF…THEN…ELSE` (on one line) · `ON n GOTO` / `ON n GOSUB` · `FOR…TO…STEP…NEXT` · `REPEAT…UNTIL` · `WHILE…WEND`

### Procedures and functions
```
DEF PROC name(param1, param2$)
  LOCAL i%
  ...
ENDPROC

DEF FN name(x) = expression
```
You call a procedure with `PROC name(1,"a")`, a function with `FN name(3)`.

### Input and output
`PRINT` (with `;` and `,`, and `TAB(n)`) · `INPUT` · `GET` (waits for a key) · `INKEY$` (reads without waiting) · `KEY(n)` (is key n down right now?) · `STICK(n)` (joystick 1 or 2: bits for the directions) · `FIRE(n)`

### Data
`DATA` · `READ` · `RESTORE [line]`

### Strings
`LEFT$` · `MID$` · `RIGHT$` · `LEN` · `CHR$` · `ASC` · `STR$` · `VAL` · `HEX$` · `STRING$(n,a$)` · `INSTR(a$,b$)` · `UPPER$`

### Arithmetic
`ABS` · `SGN` · `INT` · `SQR` · `SIN` · `COS` · `TAN` · `ATN` · `LOG` · `EXP` · `PI` · `RND(n)` · `MOD` · `DIV` · `AND` · `OR` · `NOT` · `EOR`

`RND(n)` gives a whole number from 1 to n; `RND(1)` a number between 0 and 1.

### Time
- `TIME`: counts up 50 times a second; can also be set: `TIME = 0`.
- `WAIT n`: waits `n` frames (1/50 s). **`WAIT 1` waits for the next frame**: that is how games in BASIC get smooth movement.

### Cassette
`SAVE "name"` · `LOAD "name"` (or `LOAD ""` for the first one that comes along) · `VERIFY "name"` · `CAT` (shows the names of everything on the tape, until ESC) · `SAVE "name" CODE start,length` and `LOAD "name" CODE [address]` for machine code · `SAVE "name" SCREEN` and `LOAD "name" SCREEN` for video RAM · `SPEED 0` / `SPEED 1` (normal or fast). `MERGE` did not fit; it is on the Aurora Toolkit. The format is in [CASSETTE.md](CASSETTE.md).

With the FD-1 disc drive in the slot these commands work on the disc, and `DISC`, `TAPE`, `ERASE`, `RENAME` and `FORMAT` come with it: see [DISC.md](DISC.md).

### Keyboard
`KEY n,"text"` (set function key F1–F5) · `KEY REPEAT delay,rate` (in frames). See [KEYBOARD.md](KEYBOARD.md). (Not in this ROM. `KEY(n)`, which looks at a key, is.)

### Memory and machine code
`PEEK` · `POKE` · `DPEEK` / `DPOKE` (16 bits) · `VPEEK` / `VPOKE` (video RAM) · `IN` / `OUT` · `CALL address` · `USR(address)` · `HIMEM` (the top of BASIC's memory, to make room for machine code)

---

## 5. Screen and colour

### Modes
`MODE n` picks one of the four IRIS modes and clears the screen:

| `MODE` | What | Does `PRINT` work? |
|---|---|---|
| 0 | text, 40 × 24 | yes |
| 1 | tiles, 32 × 24 | yes, the characters become tiles 32–127 |
| 2 | bitmap 256 × 192, 4 colours | yes, drawn in pixels |
| 3 | bitmap 128 × 192, 16 colours | yes, 21 characters to a line |

In `MODE 1` BASIC turns the font into tiles, and **the tile number equals the character code**: `TILE 5,3,ASC("A")` puts an A on the screen. That costs 3 KB of video RAM; more than 300 tiles are left for your own drawings.

### Colour
- `COLOUR f[,b]`: foreground and background colour for text (palette register 0–15).
- `BORDER c`: border colour.
- `PALETTE r,c`: set palette register `r` to colour `c` (0–63).
- `PALETTE r,red,green,blue`: the same, with each channel 0–3.
- `CLS`: clear the screen to the background colour.

### Drawing (MODE 2 and 3)
`PLOT x,y` · `DRAW x,y` (a line from the previous point) · `MOVE x,y` · `CIRCLE x,y,r` · `GCOLOUR c` (drawing colour) · `POINT(x,y)` (what colour is this pixel?)

The origin is **top left**; x runs right, y runs down. That is how IRIS sees it too.

---

## 6. Tiles and sprites

### Drawing a tile: `DEFTILE`
Every pixel is one hexadecimal digit, 0–F: the colour number. Eight strings of eight digits make an 8 × 8 tile. It is one program line; here it is broken up so you can see the picture:

```
100 DEFTILE 200,"00033000",
               "00333300",
               "03333330",
               "33133133",
               "33333333",
               "03300330",
               "00300300",
               "03000030"
```

Ideal for type-in listings from magazines: you can almost see the drawing in the listing.

### Placing tiles and scrolling (MODE 1)
- `TILE x,y,n[,flags]`: tile `n` at place `x,y` (0–31) of the tile map. Flags: 1 = mirror horizontally, 2 = mirror vertically, 4 = above the sprites.
- `TILE(x,y)`: which tile is here?
- `SCROLL x,y`: shift the picture (0–255), by the pixel.

### Sprites
A sprite is 16 × 16 pixels and is made of 4 tiles: `n`, `n+1` (top), `n+2`, `n+3` (bottom).
- `SPRITE s,x,y,n`: put sprite `s` (0–31) at `x,y` with tiles from `n`.
- `SPRITE s,x,y`: just move it.
- `SPRITE s OFF` · `SPRITE OFF` (all off)
- `SPRITE SIZE 2`: all sprites twice as big.
- `HIT(a,b)`: do sprites `a` and `b` touch? (The ROM compares the rectangles; IRIS only reports *that* something collided.)

If more than 4 sprites come on one line, the fifth disappears. BASIC does nothing about it; that is up to you.

---

## 7. The Aurora effect: `BAND`

The showpiece. With `BAND` you put colour changes in a table, and the **interrupt handler in the ROM** carries them out line by line, in machine code. BASIC itself is far too slow for that, but it does not have to be: you set up the table once, and the ROM does the rest, 50 times a second.

- `BAND line,r,c`: on picture line `line`, set palette register `r` to colour `c`.
- `BAND CLEAR`: empty the table.
- `BAND ON` / `BAND OFF`
- At most **64 bands**, and at most **2 on the same line** (the ROM cannot do more in the blanking). A third gives `Too many bands on line 40`.

A sky running from dark blue to orange, with colour 1 as the sky:

```
 10 MODE 0: COLOUR 15,1: CLS
 20 FOR i%=0 TO 7
 30   READ k%
 40   BAND i%*24,1,k%
 50 NEXT i%
 60 BAND ON
 70 PRINT TAB(12);"ALBION AURORA"
 80 DATA &01,&02,&03,&13,&17,&27,&26,&39
```

The colours stay while your program carries on. That is how most BASIC programs made their lovely title screens.

---

## 8. Events

Four kinds, all checked from the frame interrupt. BASIC runs the handler **between two statements**, so not at the exact moment, but reliably.

- `EVERY n GOSUB line`: every `n` frames (as in Locomotive BASIC).
- `AFTER n GOSUB line`: once, after `n` frames.
- `ON SPRITE GOSUB line`: when IRIS reports a sprite collision (as in MSX).
- `ON LINE n GOSUB line`: when the picture reaches line `n`.

About `ON LINE`: because BASIC only reacts after the current statement, it is late. Measured: with the program in a `WAIT 1` loop and a short handler (`SCROLL s%,0:RETURN`) the new scroll starts about 18 lines after line `n`, and stays within a line or two. A sum in front of it costs dozens of lines more, and a program that is busy with long statements makes it jump up and down. So ask for a line some 18 higher than you want, and work the numbers out beforehand. Then it is good enough for **one boundary per frame**, for instance a still score bar above a scrolling playfield (with `SCROLL` in the handler). For colour changes per line, use `BAND`.

Switching off: `EVERY OFF`, `AFTER OFF`, `SPRITE GOSUB OFF`, `LINE GOSUB OFF`. `RUN`, `CLEAR` and a change to the program switch everything off.

The rules:

- **One of each kind.** A new `EVERY` replaces the old one.
- **A handler ends with `RETURN`** and is not interrupted by another event. What happens meanwhile waits, but is remembered only once. A handler left with `GOTO` never ends, and then no event comes any more.
- **The order**, when several are waiting: `ON LINE`, `AFTER`, `EVERY`, `ON SPRITE`. After a handler the program always gets one statement, so a handler that is too slow makes the program crawl, but never stops it.
- **`WAIT` lets events through**, and still takes as long as it says (unless a handler takes longer than what was left of it).
- **`GET`, `INPUT` and the cassette do not**: the events wait until they are done.
- **`ON LINE` takes a place among the bands** and switches `BAND ON`. It counts for the two bands a line may have; `BAND OFF` and `BAND CLEAR` stop it too.
- **`ON SPRITE`** comes again in every frame in which sprites touch. With `HIT(a,b)` the handler finds out which.

---

## 9. Sound

The AY has three channels (0, 1, 2) and a noise generator.

- `SOUND channel,tone,volume,duration`: play a tone. `tone` is an AY period (the higher, the lower the note), `volume` 0–15, `duration` in frames. Tones go into a **queue** per channel (at most 4), so your program carries on while the music plays.
- `SOUND channel,tone,16,duration`: volume 16 = use the envelope.
- `ENVELOPE shape,speed`: pick one of the AY envelopes (0–15) and the speed.
- `NOISE channel,pitch,volume,duration`: noise, for explosions and wind.
- `BEEP`: the familiar beep.
- `SOUND OFF`: silence, queues emptied.

The pitches of the musical notes are a table in the manual. A `PLAY` with notes in a string no longer fitted in the ROM (see 2).

---

## 10. Error messages

In plain English, with the line number after it. Some examples:

| Message | When |
|---|---|
| `Mistake in line 40` | the general syntax error: BASIC does not understand the line |
| `No such variable in line 40` | a variable is used before it was given a value |
| `No such line in line 40` | `GOTO` or `GOSUB` to a line that is not there |
| `Out of memory in line 40` | |
| `Number too big in line 40` | |
| `Division by zero in line 40` | |
| `Subscript out of range in line 40` | an array index outside the `DIM` |
| `Type mismatch in line 40` | a string where a number belongs, or the other way round |
| `NEXT without FOR in line 40` | |
| `Too many bands on line 40` | more than 2 `BAND`s on the same picture line (here 40 is the picture line) |
| `Escape` | the program was stopped with ESC (or with a short press of the RESET button) |
| `Block 12 failed. Rewind a little and press PLAY` | not a real error: the Aurora waits for that block (see CASSETTE.md) |

After an error the editor puts the cursor on the faulty line, ready to fix. Hardly any other machine could do that.

---

## 11. An example: a falling star

```
 10 REM Falling star - Aurora BASIC
 20 MODE 1: BORDER 0: CLS
 30 DEFTILE 200,"00000000","00000000","00000000","000000EE","000000EE","00000000","00000000","00000000"
 40 DEFTILE 201,"00000000","00000000","00000000","EE000000","EE000000","00000000","00000000","00000000"
 50 DEFTILE 202,"00000000","00000000","00000000","00000000","00000000","00000000","00000000","00000000"
 60 DEFTILE 203,"00000000","00000000","00000000","00000000","00000000","00000000","00000000","00000000"
 70 FOR i%=0 TO 11: BAND i%*16,0,i%+1: NEXT i%: BAND ON
 80 x%=RND(140)+100: y%=0
 90 REPEAT
100   SPRITE 0,x%,y%,200
110   y%=y%+2: x%=x%-1
120   WAIT 1
130 UNTIL y%>191
140 SOUND 0,200,15,10
150 GOTO 80
```

*(Colours and tiles are only a sketch; the real examples will be written once the emulator runs them.)*

---

## 12. The reconstruction: what is there so far

The ROM is being rebuilt in phases. **Phase 1** (version 0.2) brought the interpreter with whole numbers. **Phase 2** (version 0.3) adds numbers with a decimal point and strings. **Phase 3** (version 0.4) adds procedures and functions. **Phase 4** (version 0.5) adds the four screen modes, tiles, sprites and drawing. **Phase 5** (version 0.6) adds the cassette. **Phase 6** (version 0.7) adds the events. How it was built is told in [DESIGN.md](DESIGN.md).

Choices made while building:

- **`CONT`** carries on after `STOP`, or after ESC with the statement that was interrupted, with all loops, `GOSUB`s and variables as they were. You may look at and change variables in between. After an edit, `CLEAR`, `END` or an error in the program the answer is `Can't CONT`.
- **`EDIT n`** puts line `n` on the screen with the cursor at the end. Left and right walk, typing inserts, DEL takes away the character before the cursor, RETURN enters all of the line wherever the cursor is, ESC leaves the program as it was. With another number in front you get a copy.
- **`AUTO`** starts at 10 in steps of 10 unless you say otherwise. An empty line or ESC ends it. A line that exists already is replaced, without a warning.
- **`PRINT`** puts no spaces before or after numbers: `PRINT "SCORE: ";s` gives `SCORE: 100`. A `,` jumps to the next column of 10.
- **`/`** always divides with a decimal point: `7/2` is `3.5`. For whole numbers there is `DIV`. `MOD` has the sign of the number being divided, as on the BBC.
- **`INPUT`** asks for one line per variable. Not a number? Then the Aurora says `Number please` and asks again. For a string (`INPUT n$`) the whole line counts, commas included.
- **`KEY(n)`** is true while key `n` of the matrix (row × 8 + column, see [KEYBOARD.md](KEYBOARD.md)) is down. `STICK(n)` gives the directions as bits (1 up, 2 down, 4 left, 8 right), `FIRE(n)` true or false.
- **`DIM`** handles one or two dimensions.
- **`BAND`** on two lines straight after each other works: the ROM then waits one line itself in the interrupt. One quirk: a band on **line 1** already starts on line 0, because there is no line interrupt before line 0. It is a footnote in the manual, and nobody ever minded.
- **`HIMEM address`** keeps BASIC below that address and does a `CLEAR`, so it belongs at the start of a program. `HIMEM &FE00` leaves the top 512 bytes for machine code; `HIMEM 0` gives everything back.
- **Busy variables first.** The ROM looks variables up in the order in which they were made. In a program with forty of them, giving the busiest ones a value on the first line can make it more than twice as fast.
- **`BAND`** on every *second* line is too fast for the ROM: after two or three of them the interrupts have fallen behind, and once a line has been missed the bands after it are gone until the next frame. Either straight after each other or three lines apart is safe.
- `SOUND` with a full queue waits until there is room (ESC stops it).

### Numbers (phase 2)

- **Three kinds**: `x` is a number with a decimal point (5 bytes, 9 digits, up to ±1.7 × 10³⁸), `x%` a whole number (16 bits), `x$` a string.
- **Whole numbers stay whole as long as they can.** `2+3` works in 16 bits. If the answer does not fit, the Aurora moves to a decimal point by itself: `300*300` gives `90000` and `32767+1` gives `32768`. A `%` variable that gets too big gives `Number too big`.
- **A decimal into a `%` variable** is cut off towards 0: `a%=2.9` gives 2, `a%=-2.9` gives −2. `INT` always rounds down: `INT(-2.5)` is −3.
- **`PRINT`** gives up to 9 digits without trailing zeros: `0.333333333`, `2.5`, `100`. From 1E9 up and below 0.01 with a power of ten: `1.23456789E9`, `1E-3`.
- **Writing numbers**: a point and an `E` are allowed: `.5`, `1.5E-5`, `&FF`.
- **`RND(1)`** gives a number from 0 to 1. `RND(n)` still gives a whole number from 1 to n.
- **How accurate?** Adding, subtracting, multiplying and dividing are correct to half a bit. `SIN`, `COS`, `ATN`, `LOG` and `SQR` are right to a few parts in a billion. `EXP` of large numbers gets 8 of the 9 digits, like the Microsoft BASIC of the time. `LOG` is the natural logarithm.
- **How fast?** An addition takes about 0.5 ms, a multiplication 1.6 ms, a division 4.6 ms and a `SIN` or `SQR` some 25 ms. If you want speed, use `%` variables. They are ten times faster, and every Aurora manual put that in a box.

### Strings (phase 2)

- A string is 0 to 255 characters. `+` joins strings, and `=`, `<>`, `<`, `>`, `<=` and `>=` compare them by character code.
- The functions: `LEN`, `LEFT$`, `RIGHT$`, `MID$(a$,start[,n])`, `CHR$`, `ASC` (0 for an empty string), `STR$`, `VAL` (0 if there is no number; `&hex` is allowed), `HEX$` (without leading zeros), `STRING$(n,a$)`, `INSTR(a$,b$)` (0 if it is not in it), `UPPER$` and `INKEY$` (the key being pressed or `""`, without waiting).
- **`DATA`** may hold strings, with or without quotes: `DATA "hello, world",bye,3`.
- **No garbage collection.** A string gets room for 8 characters extra. If it grows beyond that room, it gets a new block at the end, and the old block stays until `CLEAR` or `RUN`. The BBC did the same. The upside: the Aurora never pauses in the middle of a game to tidy up. The downside: a program that keeps growing strings forever runs out of memory after a long while. A string that is the last thing in memory does grow in place, so `a$=a$+"x"` in a loop costs nothing extra.
- **Too deep?** An expression with more than about 25 nested brackets gives `Too complex`, because the machine stack is only 256 bytes.

### Procedures and functions (phase 3)

- **`PROC name(…)`** calls `DEF PROC name(…)`; the procedure runs until `ENDPROC`. The body is on the lines after the `DEF` (or after a `:` on the same line). A program usually ends with `END` before its procedures, because a `DEF` line met in the normal run is skipped, but the lines after it are not.
- **`FN name(…)`** works out `DEF FN name(…) = expression`, on one line. An `FN` can give a number or a string (`DEF FN twice$(s$)=s$+s$`).
- **Parameters** are ordinary variables of any kind: `x`, `n%`, `t$`. Arrays cannot be passed. The number of arguments must match, or the Aurora says `Wrong arguments`.
- **How it works, and why it matters.** As on the BBC, the variables stay global: a parameter or `LOCAL` lends out the old value of its variable and gets it back at `ENDPROC` or at the end of the `FN`. All the arguments are worked out before any parameter changes, so `PROC draw(n-1,n*2)` sees the old `n` twice, and recursion works: `PROC hanoi(6,1,3,2)` makes its 63 moves.
- **`LOCAL a,b$`** may only be used inside a procedure (`Not in a PROC` otherwise). A `LOCAL` starts at 0 or `""`. Put `LOCAL` at the start of a procedure, not inside a loop.
- **Names**: a name after `PROC` and `FN` is kept as typed, so keywords inside it are no problem (`PROC printscore`). Write it without a space before the bracket: `PROC move(1,2)`.
- **Errors**: `No such PROC or FN`, `Wrong arguments`, `Not in a PROC` (an `ENDPROC` or `LOCAL` outside a procedure). An error inside an `FN` gives the line of its `DEF`.
- **Speed.** The first call goes through the program for the `DEF`; after that the Aurora remembers where it is (among the variables, as the BBC did), until `RUN`, `CLEAR` or a change to the program. A `PROC` without parameters is a little faster than a `GOSUB`; each parameter costs about 2 ms.
- **`GOSUB` inside a procedure** is fine. A `RETURN` cannot jump out of a procedure, and a `NEXT` cannot reach a `FOR` outside it.

### Screen modes, tiles, sprites and drawing (phase 4)

- **`MODE n`** clears all of the video RAM, puts every sprite away, resets `SCROLL`, `SPRITE SIZE` and the drawing colour (15), and clears the screen. `BAND` and the palette stay.
- **Text in every mode.** `PRINT`, `INPUT` and the editor work in all four modes, 24 lines each: 40 characters in `MODE 0`, 32 in `MODE 1` and `MODE 2`, 21 in `MODE 3`.
  - In **`MODE 1`** the characters are tiles 32–127, drawn in the `COLOUR` that was set *before* the `MODE`. A later `COLOUR` does not change them: set the colours first, then the mode. The cursor in `MODE 1` is the character under it standing on its head.
  - In **`MODE 2` and `MODE 3`** the ROM draws the characters into the bitmap, in the current `COLOUR`. There is no cursor in the bitmap modes. Scrolling moves 11.5 KB through IRIS and takes about a third of a second (in `MODE 0` about 65 ms), which is why programs in these modes keep their text short.
  - In **`MODE 2`** a colour number is taken `AND 3`: the four colours are palette registers 0–3 (set them with `PALETTE`).
- **`DEFTILE n,a$,b$,…`**: eight strings of up to eight hex digits; missing digits are 0. Works in every mode, because sprites are made of tiles too. In the bitmap modes the free tiles for sprites are 384–443.
- **`TILE x,y,n[,flags]`**: flags 1 mirror sideways, 2 mirror up and down, 4 above the sprites, and 8–64 are free for the program (bits 12–15 of the map word: "wall", "water"). **`TILE(x,y)`** gives the whole map word: `TILE(x,y) AND 511` is the tile, `TILE(x,y) DIV 512` the flags.
- **`SPRITE s,x,y,n`**: `y` is the top line of the sprite (the ROM writes `y-1`, as IRIS wants). `SPRITE s,x,y` only moves it. A sprite that is "off" is parked below the picture, at line 192.
- **`HIT(a,b)`** compares the two 16 × 16 squares (32 × 32 after `SPRITE SIZE 2`); a sprite that is off never hits.
- **Drawing** in `MODE 2` and `MODE 3`: `PLOT`, `MOVE`, `DRAW` (Bresenham), `CIRCLE`, `GCOLOUR` and `POINT(x,y)`. Anything off the picture is left out, so lines and circles may stick out over the edges. `POINT` gives −1 off the picture, and −1 in `MODE 0` and `MODE 1`, where these commands do nothing. In `MODE 3` the pixels are twice as wide, so `CIRCLE` halves its sideways distances, and a circle stays round.
- **Speed** (measured): a `PLOT` takes about 1 ms, most of it working out the two numbers. Inside `DRAW` a pixel costs 0.11 to 0.15 ms (380 to 510 T-states), so a line across the `MODE 3` screen takes about 20 ms and one corner to corner 34 ms. A `CIRCLE` with a radius of 50 takes about 70 ms. A line with both ends on the picture is drawn straight in video RAM; a line that runs off the picture goes pixel by pixel and is about half as fast.
- `DRAW` always draws from left to right, so a line from A to B has exactly the same pixels as one from B to A.

### Two things to know when typing in listings

- There is no `^` for powers: write `x*x`, or `EXP(n*LOG(x))`.
- `REPEAT` is a statement of its own: `REPEAT:UNTIL TIME>t` waits, `REPEAT UNTIL TIME>t` is a `Mistake`.

### The cassette (phase 5)

- **`SAVE "name"`** saves the program; names are up to 12 characters (longer ones are cut). `SAVE "name" CODE start,length` saves bytes from memory, `SAVE "name" SCREEN` all 16 KB of video RAM. After `Press REC and PLAY, then any key`, ESC instead of a key stops it.
- **`LOAD "name"`** looks for a BASIC program of that name and skips the rest (`Skipping CODE "MUSIC"`); `LOAD ""` takes the first BASIC program. `LOAD "name" CODE` loads bytes where they came from, `LOAD "name" CODE address` somewhere else, and `LOAD "name" SCREEN` into video RAM. The type has to match: `LOAD ""` skips a `CODE` file.
- **After loading a program** the variables are cleared and the Aurora says `Ready`, also when the `LOAD` was in a program. After `LOAD … CODE` and `LOAD … SCREEN` a program carries on, so a game can load its own loading screen and code.
- **A program that does not fit** gives `Out of memory` as soon as its header is found, before anything is overwritten.
- **`VERIFY "name"`** compares; `Verify failed` if anything differs.
- **`CAT`** shows the headers on the tape until ESC, which then says `Escape`.
- **`SPEED 1`** saves the blocks twice as fast; the header always goes at speed 0 and says which speed follows, so `LOAD` needs no `SPEED`.
- **ESC** (or a tap on RESET) stops the tape at any time.
- While the tape runs, the interrupts are off: `TIME` stands still, the sound queue waits, and `BAND` does not work.

## 13. Still open

- The jump table for machine code (which ROM routines you may use with `CALL`)
- The exact note table for `SOUND`
- The layout of `LIST`: indenting loops and procedures (like the BBC with `LISTO`)?
- Working out the Aurora Toolkit cartridge
