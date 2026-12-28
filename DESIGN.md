# Design diary

*How the Albion Aurora emulator and its ROM were designed and written, and why.*

The other documents describe the machine as if it were real. This one is the workshop: the choices, the trade-offs, the bugs that taught us something. It is kept up as the work goes on, newest phase last.

---

## The rules we work by

1. **Everything must have been possible in 1984.** Every feature is checked against the chips, clock cycles and memory bandwidth of the time. If the sums do not work, the feature goes, or it becomes a story (a limit, a quirk, something "saved for Solstice").
2. **The documents lead, the emulator follows.** If the emulator and a specification disagree, the emulator is wrong.
3. **The ROM is real Z80 code.** BASIC is not written in JavaScript and faked: it is Z80 assembly that runs on the emulated CPU, in 16 KB, as Mark Doyle's team would have had to write it. That keeps us honest about speed and size.
4. **Test by typing.** The best proof that BASIC works is to type a program in, the way a user would, and read what appears on the screen.

---

## Chapter 1: the machine on paper

Before any code there were five specifications: the story ([LORE.md](LORE.md)), the video chip ([IRIS.md](IRIS.md)), the memory and ports ([SYSTEM.md](SYSTEM.md)), the language ([BASIC.md](BASIC.md)) and the keyboard and cassette ([KEYBOARD.md](KEYBOARD.md), [CASSETTE.md](CASSETTE.md)).

Some decisions that shaped everything after:

- **Z80A at 3.5 MHz**, from a 14 MHz crystal (÷ 4). A faster Z80B existed in 1984, but no home computer used one; the Aurora gains its speed elsewhere (see the next point). Overclocking stays an idea for a fan "turbo mod" later.
- **IRIS has its own 16 KB of static RAM.** This is the single most important hardware choice. It doubles the video bandwidth (one 16-bit access every 286 ns), and it means the Z80 never waits for video: no memory contention. Expensive, which fits the £349 price and the story.
- **Bandwidth sums decided the features.** 224 VRAM slots per line, of which 128 during the visible picture. Tiles need 3 of every 4 slots, sprites need 52 slots in blanking. That allows 8 sprites per line in bandwidth, but gate count limits it to 4 ("Eight would be lovely. Eight won't fit."). 256×192 in 16 colours would need 24 KB, so it is not there.
- **64 colours, 16 at a time**, with palette changes per line: the Aurora effect. IBM's EGA did 16 of 64 the same year, so it is plausible.

## Chapter 2: the emulator core

- **One frame = 312 lines × 224 T-states = 69,888 T-states.** The machine runs line by line: the CPU runs 224 T-states, then IRIS draws that line. That is accurate enough for palette changes per line (the Aurora effect) without emulating every slot.
- **The Z80** was written from scratch in JavaScript, with all documented and the common undocumented instructions. 116 tests check it, together with the assembler.
- **An own assembler** (`tools/asm.js`), two-pass, in the British style: `&C000` for hex, `&` also as AND inside expressions, `.local` labels, `include` and `incbin`. Writing our own meant no outside tools, and an error format we like (`basic.asm:493: relative jump out of range (-135)`).
- **Sound**: AY register writes are stamped with the T-state they happened at, and replayed in the audio thread at the right moment. That keeps notes in time even though JavaScript runs a frame at a time.
- **The first real bug**: `LD (DE),A` and `LD (nn),HL` were swapped in the opcode table. The machine's clock stood still. The tests found it; that is when we decided every phase gets its own test suite.

## Chapter 3: Aurora BASIC, phase 1 (whole numbers)

The interpreter, in Z80 assembly, with 16-bit integers only.

- **Tokens.** Keywords are turned into one byte when a line is entered; the keyword table has bit 7 set on the last letter of each word (`strbit7`), the classic way to save a byte per word.
- **Variables** live after the program, found by a linear search. Long names, all letters significant, as on the BBC.
- **A control stack** for `FOR`, `GOSUB`, `REPEAT` and `WHILE`, apart from the Z80 stack, so that `NEXT` without a `FOR` and similar mistakes can be reported properly.
- **`BAND` and the consecutive-line bug.** The ROM's line interrupt takes over 170 T-states before it can write the palette, and a line is only 224 T. Two bands on lines straight after each other therefore missed the second line. The fix: when the next band is on the very next line, the interrupt handler waits for it itself instead of returning. We measured that the colours now land exactly on lines 100, 101 and 102. The quirk that a band on line 1 starts on line 0 stays: there is no interrupt before line 0. It became a footnote in the manual.
- **Long jumps everywhere.** To get the ROM building quickly, every `jr` became `jp` at first. In phase 2 a small script turned 52 of them back into `jr` where they fit, and concluded that the remaining 336 were too far. That conclusion was wrong; chapter 8 tells why.

48 tests in `tools/test-basic.js` type programs in and compare the screen.

## Chapter 4: phase 2, numbers and strings

### The number format
**5 bytes: 4 bytes of mantissa and 1 byte of exponent**, the same size as Microsoft BASIC and BBC BASIC used. That gives 9 significant digits and a range up to about 1.7 × 10³⁸.

- Packed in memory: `[m0][m1][m2][m3 with the sign in bit 7][exponent]`. The value is 0.1mmm… × 2^(exp−128); exponent 0 means zero. The leading 1 is not stored, which frees a bit for the sign.
- Unpacked for working in **two 7-byte registers in RAM, FA and FB**: a guard byte, 4 mantissa bytes, the exponent and the sign. The guard byte gives correct rounding.
- **Every operation ends in one routine, `fa_fin`**, which normalises, rounds half up and checks the range. One place for "Number too big" and for underflow to zero.
- **Multiplication uses the Z80's alternate registers** (`exx`). That is possible because the ROM's interrupt handler only saves AF, BC, DE and HL and never touches the alternate set. A small design rule with a big pay-off.
- **Division** is restoring division, 40 bits, into a separate quotient area.

### Values with a type
Every expression now produces a value with a type in `VTYPE`: 0 = whole number in HL, 1 = float in FA, 2 = string (pointer and length). The trick that kept phase 1 working: the old entry point `expr` still exists and simply calls the new evaluator and converts to a whole number. Old statements did not need to change.

- **Whole numbers stay whole as long as they can.** `2+3` is done in 16 bits, fast. Only when the result overflows does it become a float: `300*300` gives 90000. This is a choice for speed: integer maths is about ten times faster.
- **`/` always gives a float.** In phase 1 it behaved like `DIV`; now `7/2` is 3.5. `DIV` and `MOD` stay whole-number operations.
- **Comparisons** of all three types go through one mask (less, equal, greater), so `<`, `=`, `>=` and the rest share the same code.

### The functions
`SQR` by Newton's method. `SIN` by reducing to a quarter turn and a Taylor series; `COS` is `SIN(x + π/2)`, `TAN` is `SIN/COS`. `ATN` with a 15° reduction. `LOG` with the series for (m−1)/(m+1). `EXP` as a power of two times a polynomial. The constants (π, ln 2, the series coefficients, powers of ten) are worked out by `tools/fpconst.js` and written to `rom/fpconst.asm`, so they are exact to the last bit.

A bug worth remembering: **`SIN` of small negative numbers lost precision**, because taking the fractional part of a negative number adds a whole turn first. The fix is the identity sin(−x) = −sin(x): work on |x| and put the sign back.

### Strings, and why there is no garbage collection
Strings are stored like the BBC did it. A string variable holds a 4-byte descriptor: pointer, room, length. The text lives in a block after the variables, with **8 characters of spare room**. If a new value fits, it is written in place. If the block is the last one in memory, it grows in place. Otherwise a new block is made and the old one is left behind until `CLEAR` or `RUN`.

Why no garbage collection? Microsoft BASIC on the C64 had one, and it was famous for freezing a program for seconds at a time. For a machine made for games, a pause in the middle of the action is worse than slowly using up memory. And the common case, `a$=a$+"x"` in a loop, grows in place and costs nothing.

New strings are built in a **256-byte string buffer** at `&4400`. That moved the start of BASIC to `&4500`, so the start-up screen now says **47872 bytes free** instead of 48128.

### Smaller choices
- **The machine stack is only 256 bytes**, so the evaluator checks its depth and gives `Too complex` instead of crashing. That allows about 25 nested brackets.
- **`INPUT a$`** takes the whole line, commas included. **`DATA`** strings may be quoted or bare.
- **`ASC("")` is 0**, `HEX$` has no leading zeros, `INSTR` gives 0 when it finds nothing.

### How it was tested
- `tools/test-basic.js`: now **102 tests** that type programs in and read the screen. A helper compares floats with a relative margin, because a printed number has 9 digits.
- `tools/test-float.js`: calls the maths routines directly on the emulated CPU, with **1,500 random values per routine**, and compares them with JavaScript. It reports the worst error and the average time in T-states:

| Routine | Worst error | Average T-states | At 3.5 MHz |
|---|---|---|---|
| add | 2.3e-10 | 1,570 | 0.45 ms |
| multiply | 2.3e-10 | 5,765 | 1.6 ms |
| divide | 2.3e-10 | 16,088 | 4.6 ms |
| SQR | 3.4e-10 | 92,549 | 26 ms |
| SIN | 2.9e-10 | 79,256 | 23 ms |
| LOG | 4.6e-10 | 83,518 | 24 ms |
| EXP | 1.9e-8 | 92,726 | 26 ms |

These are realistic numbers for a 1984 BASIC: the C64 and the BBC were in the same range. `EXP` of large arguments loses its last digit, as Microsoft's did; we accepted that as authentic.

- **Bugs the tests found**: `ASC` returned a 16-bit address instead of a character code (a register's high byte was not cleared). `STRING$` produced zero bytes (a register was overwritten by a helper). `INPUT` lost its `? ` prompt (a register was not saved around the new store routine). All three were one-instruction fixes, found in minutes because the tests pointed at them.
- **In the browser**: a demo with `UPPER$`, `SIN` in degrees, `1/3` and `EXP(40*LOG(2))` = 1.09951163E12 ran without errors.

**The ROM after phase 2: 13,336 of 16,384 bytes used, 3,048 free.**

## Chapter 5: the SC-1 test card

A request from the user: a test card, like the ones on television before the programmes started. The question was where it would live on a real Aurora.

- **Not in the BASIC ROM.** There are 3 KB left there, and the picture data alone is 6.9 KB. Drawing it with code would be smaller, but circles and gratings in Z80 code would eat ROM that BASIC still needs.
- **On a cartridge.** SYSTEM.md already described the expansion slot with an autostart signature (`"AU"`, type 1, start at `&C004`), but the ROM did not yet look there. That check is now in the cold start, right after the Aurora effect: 42 bytes. A cartridge without the signature is switched off again, so BASIC starts as usual. The story fits: a service cartridge for dealers and engineers, from a founder who had worked in a colour television factory.

How the card is made:

- **Drawn for the machine, not converted.** `tools/testcard.js` draws the card on a grid of 16-pixel cells, so that most edges fall on tile boundaries. Then it cuts the 256×192 picture into 768 tiles of 8×8 and keeps only the different ones, also recognising tiles that are mirror images of each other (IRIS can mirror a tile for free). **167 unique tiles**, well under the 448 that fit beside the map. Tile data plus map: 6.9 KB of the 16 KB cartridge.
- **Exactly 16 colours.** Black, white, two greys, the six colour bars at 75% (level 2 of 3 in each channel), and six colours for the side bars. The broadcast card's six grey steps become four, because a channel has four levels. That is a limit of the machine, and showing it honestly is what a test card is for.
- **The gratings** use the four greys to approximate a sine wave, at periods of 16, 8, 4 and 3 pixels, and finally single-pixel black and white lines.
- **The clock** in the bottom box is made of 22 reserved tiles (0–9 and the colon, each split into a top and a bottom half so the 7-row glyphs sit in the middle of the 16-pixel box). Once a second the cartridge writes 16 map entries; nothing else in VRAM changes.
- **No interrupts.** The cartridge runs with interrupts off and simply polls the IRIS status register for the frame flag. Simple, and the ROM's interrupt handler (which expects BASIC's variables) never runs.
- **The 1 kHz tone**: AY channel A with period 109 (1,750,000 / 16 / 109 = 1003 Hz), switched with SPACE, read straight from row 9 of the keyboard matrix.
- **The sprite list** is ended in an unseen row of the tile map, so no stray sprites appear.

`tools/test-cart.js` checks that an empty slot and a slot without a signature both start BASIC, that the card sets up IRIS, that the clock counts a minute in 3,050 frames, and that SPACE switches the tone. In the browser the **Slot** button inserts the cartridge and switches the machine off and on.

**The ROM after this chapter: 13,378 bytes used, 3,006 free.**

## Chapter 6: phase 3, procedures and functions

Version 0.4 brings `DEF PROC`, `PROC`, `ENDPROC`, `LOCAL`, `DEF FN` and `FN`. In the story this is the part of Aurora BASIC that made it a "structured" BASIC; the lore now gives the BASIC a team of three (Mark Doyle, Jude Ansell, Neil Barraclough) and a placement student, Kevin Ostler.

### Lending out values
The simplest scheme that a 1984 ROM could afford is the BBC's: **variables stay global, and a procedure borrows them.** A parameter or a `LOCAL` puts the old value of its variable in a 9-byte `F_LOCAL` frame on the control stack: the variable's address, its type, and up to 5 bytes of value. `ENDPROC`, or the end of an `FN`, walks down the control stack and copies every kept value back. No new kind of variable, no second symbol table, and recursion comes for free.

- **Arguments are worked out first.** Binding happens in three steps: every parameter lends out its value; then all the arguments are worked out in the caller's world, each kept on the control stack (a number as a float, a string as a copy); then they are popped in reverse and given to the parameters. Doing it in one pass would be smaller but wrong: in `PROC draw(n-1,n*2)` the second argument would already see the new `n`. Recursion depends on it, so the extra bytes were worth it.
- **Strings need one extra step.** Before a string parameter gets its value, its descriptor is cleared. Otherwise the string routine might grow the new text into the old block, and the value kept for later would be overwritten. A test (`PROC restores`) checks that the old string comes back intact.
- **Barriers.** A `PROC` frame stops searches on the control stack just like a `GOSUB` frame does, so `RETURN`, `NEXT`, `UNTIL` and `WEND` cannot reach outside a procedure. That was one small routine (`barrier`) replacing two comparisons.
- **`FN` runs inside an expression.** It saves the control stack pointer and the current line on the Z80 stack, binds its parameters, works out the expression after `=` in the `DEF` line, and gives the values back. The routine that gives them back keeps HL, the float accumulator and the string pointer, so the result survives.
- **`DEF` met in the normal run is skipped** like a `REM`. That costs nothing.

### Finding the DEF
The first version went through the whole program on every call. Measured: a `PROC` whose `DEF` was 100 lines further down cost **6.9 ms** a call, against 1.2 ms when it was near. Games put their procedures at the end, so that was the wrong way round.

The fix is the BBC's trick: **remember the DEF among the variables.** After the first search the ROM makes a variable whose name is the `PROC` or `FN` token followed by the name (no real variable can start with a token byte), holding the line and the position after the name. The next call finds it with the ordinary variable lookup. `RUN`, `CLEAR` and editing a line already throw all variables away, so the cache can never point at a line that has moved. 106 bytes, and the far `PROC` went from 6.9 ms to **1.16 ms**.

### Timings
Measured with 500 calls in a loop, minus the empty loop:

| Call | Time |
|---|---|
| `GOSUB` / `RETURN` | 1.40 ms |
| `PROC p` / `ENDPROC` | 1.16 ms |
| `PROC p` with `LOCAL i` | 2.20 ms |
| `PROC p(k)` | 3.27 ms |
| `PROC p(k,"a")` | 5.03 ms |
| `a=FN f(k)` (one parameter) | 4.59 ms |

A parameter costs about 2 ms: the argument is worked out, turned into a float, kept, taken back and stored, and the parameter's name is looked up among the variables. Fast enough for a game that calls a few procedures a frame; the manual's advice stays the same: `%` variables, and not too many parameters in the inner loop.

### How it was tested
- `tools/test-basic.js`: **27 new tests, 129 in all**: simple calls, all three kinds of parameter, values coming back after the call, recursion (and 200 levels deep), arguments that swap (`PROC sw(y,x)`), `LOCAL`, `GOSUB` inside a procedure, `PROC` after `ELSE`, `PROC` typed as a direct command, `FN` with strings, nested `FN`s, no-argument `FN`, every error message, and the line an error inside an `FN` reports.
- **The bug the tests found**: the argument counter lived in register B, and the routine that takes a comma (`accept`) uses B. Every call with arguments said `Wrong arguments`. Moved the counter to C.
- **A second one, found by the cache**: the routine that takes the token off the name again used HL, which still held the variable just found. The second call of every procedure went to a nonsense address. One `push hl` / `pop hl`.
- **In the browser**: a demo with a coloured banner (`PROC` with `LOCAL`), `FN stars$(i)`, `FN sq`, `FN hyp(5,12)` = 13 and `PROC hanoi(6,1,3,2)` = 63 moves ran without errors.

**The ROM after phase 3: 14,042 of 16,384 bytes used, 2,342 free.**

## Chapter 7: phase 4, screen modes, tiles, sprites and drawing

Version 0.5 brings `MODE 0`–`3`, `DEFTILE`, `TILE`, `TILE(x,y)`, `SCROLL`, `SPRITE` (with `OFF` and `SIZE`), `HIT`, `GCOLOUR`, `PLOT`, `MOVE`, `DRAW`, `CIRCLE` and `POINT`. This is the phase where the ROM budget started to pinch: there were 2,342 bytes free at the start and 911 at the end.

### One text screen for four modes
The text code (clear, print a character, delete, new line, scroll, cursor) used to know only the 40-column text mode. Rather than four copies, it now reads a **table of four rows**: where the text starts in video RAM, how many bytes from one text line to the next (80, 64, 512 or 512), how many characters to a line (40, 32, 32, 21) and how many bytes a character takes across (2, 2, 2, 3). Working out a character's address is a few additions in a loop, cheap enough for 24 lines and 40 columns.

- **Modes 0 and 1** write a word per character into the name table or tile map: the code, then the colours (mode 0) or no flags (mode 1).
- **Modes 2 and 3** draw the character into the bitmap. One routine, `glyph`, does that for all three non-text modes: it shifts the 6 font pixels of each row out one by one, picks the foreground or background colour, and packs them 2 to a byte (4 bits a pixel) or 4 to a byte (2 bits a pixel). In mode 3 a character is 6 pixels = exactly 3 bytes, so 21 to a line. In mode 2, 6 pixels would be 1.5 bytes, so the character is padded to 8 pixels (2 bytes) and there are 32 to a line.
- **`MODE 1` turns the font into tiles** by calling the same `glyph` 96 times, with rows 4 bytes apart instead of 64. That is why the tile number equals the character code, as the manual promised, and why the colours are those of the moment of `MODE`.
- **Scrolling** copies the text area up through IRIS in 16-byte pieces, now for any size: 1.8 KB in mode 0, 1.5 KB in mode 1, 11.5 KB in the bitmap modes. The last line is cleared by printing spaces with the ordinary routine; slower than a fill, but no extra code.
- **The cursor** swaps the colours in mode 0. In mode 1 there is no colour byte to swap, so it sets the "mirror vertically" flag of the tile: the character under the cursor stands on its head. That cost four bytes and looks exactly like something a 1984 programmer would have done. The bitmap modes have no cursor at all.

### The video RAM in each mode
Mode 0 keeps its layout (font at `&3000`, names at `&3800`). Modes 1 to 3 put the sprite table at **`&3780`**, just below the tile map at `&3800`. In mode 1 that leaves tiles 0–443 free (the "some 440 tiles" of IRIS.md), with the font in tiles 32–127. In the bitmap modes the bitmap takes `&0000`–`&2FFF`, and tiles 384–443 are left for sprites. `MODE` clears all 16 KB first, so nothing of the previous mode shows through, and switches the picture off while it works.

### Sprites and tiles
- **Sprites "off" are parked at Y = 192**, below the picture, not ended with `&D0`. Ending the list would switch off every sprite after it as well, and `SPRITE 5,…` must work whether or not sprites 0–4 are in use.
- **`HIT`** compares rectangles from the sprite table, as IRIS.md said the ROM would: IRIS only reports *that* two sprites touched.
- **`TILE`** takes flags 0–127 and puts them in bits 9–15 of the map word, so the four bits IRIS leaves free (12–15) are usable from BASIC. `TILE(x,y)` gives the whole word back.

### Drawing
- **`paddr`** works out a pixel's byte, mask and shift for both bitmap modes and says (with carry) when the pixel is off the picture. `PLOT`, `DRAW`, `CIRCLE` and `POINT` all go through it, so clipping is in one place: a line from (−50,−50) to (300,300) draws only what is visible and never writes past the bitmap into the sprite area (a test checks exactly that).
- **`DRAW`** is Bresenham's algorithm with 16-bit signed numbers. **`CIRCLE`** is the midpoint algorithm, plotting four points at a time, twice per step. In mode 3, where a pixel is twice as wide as it is high, the sideways distances are halved: four instructions for a round circle.
- DRAW and CIRCLE need 12 bytes of scratch memory. They borrow the float scratch registers `FT` and `FU`, which are free once the arguments have been worked out. For `CIRCLE` that means the radius must be worked out before the centre is stored, so a radius like `SQR(50)` cannot overwrite it.

### How it was tested
- **26 new tests, 154 in all.** The graphics tests run a program and then look straight into the video RAM and the IRIS registers: the map word of `TILE`, the 32 bytes of a `DEFTILE`, the four bytes of a sprite, single pixels in both bitmap modes, a clipped line, and circles in modes 2 and 3. Values are carried back to the text screen by ending the program with `MODE 0:PRINT`.
- **Bugs found**: `POINT` loaded −1 into HL *before* testing whether the pixel was on the picture, so it always gave 0. `TILE(x,y)` lost its row in `close_bracket`, which uses A. And two of my own tests were wrong: the `Ready` after `END` is printed over the top of a bitmap, so a pixel tested in row 0 had been overwritten by the letter R.
- **`tools/headless.js --keys`** now types any text straight into the keyboard buffer (the matrix typing could not do `:`), which made it easy to run whole programs and look at the result.
- **Measured**: `PLOT` about 2 ms, a pixel inside `DRAW` 0.45 ms, `CIRCLE` with radius 50 about 110 ms, one line of scrolling 65 ms in mode 0 and 0.32 s in the bitmap modes. Slow by today's standards; fast enough for a 1984 BASIC that draws a picture once and then leaves it.
- **Two demos**: in `MODE 1` a star field with `DEFTILE` stars and bricks, scrolling sideways with `SCROLL`, with two flying saucers made of four tiles each; in `MODE 3` fifteen circles in fifteen colours with lines fanning out. Both were checked as pictures, and the `MODE 1` one ran in the browser.

**The ROM after phase 4: 15,473 of 16,384 bytes used, 911 free.**

## Chapter 8: winning bytes back

Before the cassette and the events could go in, the ROM needed room. Two changes gave **422 bytes** back, from 911 free to **1,333**, without touching a single feature. All tests (154 BASIC, 116 Z80, 10 cartridge and the maths test) pass unchanged.

### Short jumps, properly this time (+179 bytes)
A `jp` takes three bytes, a `jr` two, but a `jr` only reaches 128 bytes either way. In phase 2 a script had changed every `jp` to `jr` and changed them back wherever the assembler complained. It kept only 52, and that turned out to be the assembler's fault, in a way. When one `jr` is out of range, every label after it moves, so the assembler reports a long cascade of errors, most of them false. The script believed them all.

This time the script first read the label addresses from `aurora.sym`, tried `jr` only where the target was within reach (with some margin), and after each build changed back only the errors *before* the first "symbol changed value", the only ones that can be trusted. It took 22 builds. **179 jumps became `jr`**; 206 are really too far.

A `jr` is a little faster when it is not taken (7 T-states against 10) and a little slower when it is (12 against 10). It evens out.

### RST: the six most-called routines (+243 bytes)
The Z80 has eight one-byte calls, `RST 00` to `RST 38`. `RST 00` is the reset and `RST 38` the interrupt; the six in between were already marked "reserved for Aurora BASIC" in the ROM. Now each holds a jump to one of the six routines BASIC calls most:

| RST | Routine | What it does | Calls |
|---|---|---|---|
| `&08` | `skipsp` | skip spaces, look at the next character | 23 |
| `&10` | `expect` | this character must come next, or `Mistake` | 20 |
| `&18` | `expr` | work out an expression | 19 |
| `&20` | `accept` | take this character if it is there | 18 |
| `&28` | `expr_max` | work out a whole number up to a limit | 17 |
| `&30` | `fb_load` | load the second float register | 33 |

Each call goes from three bytes to one: 130 calls, 260 bytes, less the 18 bytes of the six jumps. (One byte more came free because the code moved closer together.) The Spectrum ROM did the same with `RST 18` and `RST 20` for its own "get the next character" routines. In the source they are written `rst RST_SKIPSP` and so on, so the code still says what it does.

The cost is one extra `jp` per call, 4 T-states. Measured on a loop of 300 turns with arithmetic and `SQR`: 11.90 s before, 11.92 s after. Nobody would notice.

**The ROM after chapter 8: 15,051 of 16,384 bytes used, 1,333 free.**

## Chapter 9: phase 5, the cassette

Version 0.6 brings `SAVE`, `LOAD`, `VERIFY`, `CAT` and `SPEED`, for programs, bytes (`CODE`) and the whole video RAM (`SCREEN`), and a cassette recorder in the emulator.

### Counting edges, as in 1984
The hardware is one bit out and one bit in, so everything is software, as on the Spectrum and the BBC. While the tape runs the interrupts are off, and every bit is timed:

- **Writing**: `half` flips the output and waits in a `DJNZ` loop: 59 + 13 × B T-states. A 0 is two short half waves, a 1 two long ones (twice the count). The border shows the signal in pink and rose, because the value written to port `&40` doubles as the border colour: bits 0 and 1 are the signal and the motor, and with `&0A`/`&0B` the border is colour 10 or 11. Two outputs, one register, no extra code.
- **Reading**: `edge` counts in a loop of 45 T-states until the signal changes, and swaps the border colour when it does: green and violet during the pilot tone, turquoise and blue during the data. A bit is the steps of two half waves together; above the threshold it is a 1.
- **A spoilt record** (a timeout in the middle, or a checksum that is not 0) jumps straight out of however deep the reading is: `rrec` keeps the stack pointer, `tfail` puts it back and returns with no carry. The loader then says `Block 3 failed. Rewind and PLAY` and simply waits for block 3 to come round again.

### The recorder in the emulator
`tape.js` keeps a tape as a list of half waves in T-states. The machine tells it the time (T-states since power on) whenever port `&40` is read or written and at the end of every frame; it only moves while Play or Rec is down and the motor relay is on. `.ATB` files hold the records as bytes; going in they become half waves with the exact timings of the specification, going out they are read back by the same rules as the ROM. `.WAV` goes both ways. With **Fast loading** the page runs up to 25 frames per screen refresh while the tape moves: a small program loads in a third of a second.

### Bugs found by the tests (twelve of them, in `tools/test-tape.js`)
- **The last bit of every record.** A half wave ends at the next edge, and after the last bit there was none: its length depended on whatever the ROM did next. Every header's checksum came out one bit wrong. Now every record ends with one more edge.
- **A block overwrote the header.** `rrec` stored the first byte of every record at the start of the header buffer, also when it was a block, so the loader forgot what it was loading. The byte now goes there only for a header.
- **The emulator lost the last edge of a tape.** At the end of the last half wave it stopped the tape *before* flipping the signal. A tape recorded in the emulator ends in silence, so nobody noticed until a tape came back in through `.WAV`, without that silence.
- **The progress line wrapped in `MODE 3`.** "Saving block 64 of 64" is 21 characters: exactly a line in `MODE 3`. Printed over itself for every block, it wrapped every time, the screen scrolled (a third of a second in a bitmap mode), and the reader missed the start of the next block. Now it says `Loading 7 of 31`, and nothing at all for a `SCREEN`, whose picture would get the words in it.
- **Too little room between a 0 and a 1.** Measured while loading, a 0 at speed 1 is 15 to 21 steps and a 1 is 32 to 39; the threshold was 23. It is now in the middle: 57 at speed 0, 26 at speed 1.

### The bytes, honestly
The cassette code came to about 1.3 KB, and the first build was 76 bytes over. Worse, the count of free bytes had been wrong all along: the build added up every byte not used, including the gaps between the `RST` entries and before the NMI at `&0066`, 46 bytes in pieces of four and five that ordinary code cannot use. (The "1,333 free" of chapter 8 was really 1,287 at the end of the ROM.) The build now reports both: free at the end, and free in small gaps.

What made it fit:
- **Routines inside the gaps.** `expect` (`RST &10`) is exactly eight bytes when its "Mistake" exit is a jump in the four free bytes after `RESET`; `accept` (`RST &20`) is seven. They now live in their `RST` slots instead of behind a jump. `tpick` (find the n-th string, used by the error messages and the tape) is eleven bytes, in the twelve before the NMI. The Spectrum ROM does the same.
- **Four statements that were only a jump** (`END`, `STOP`, `CLEAR`, `CLS`) now point straight at their routine in the statement table.
- **Smaller things**: the last block is padded with whatever is in the buffer, not zeros; `VERIFY` of a `SCREEN` checks only the checksums; `CAT` ends with `Escape`, as on the BBC Micro; shorter messages.
- `MERGE` and arrays on tape (`DATA`) did not fit at all: they go to the Aurora Toolkit cartridge.

**The ROM after phase 5: 41 bytes free at the end, 23 in small gaps.** Mark Doyle's famous eleven free bytes are getting close.

---

## Chapter 10: a tape to play, and a PC keyboard

**The demonstration tape.** `tools/make-tape.js` makes a tape the way it was done in 1984: it types the listing into an emulated Aurora a line at a time (and stops at the first `Mistake`), types `SAVE`, presses REC and PLAY, and writes the recording as `.atb` and `.wav`. With `--check` it loads the tape into a second, fresh Aurora, compares the program byte for byte, types `RUN` and saves pictures along the way. So the tape on disk has really been through the ROM twice. Writing the demo turned up two things the ROM does not do: `REPEAT UNTIL x` on one line needs a colon (`REPEAT:UNTIL x`), and there is no `^` for powers. Both are now noted for the manual.

**The PC keyboard.** The emulator used to put every PC key at the same place in the Aurora's matrix. On a British machine that means SHIFT+2 gives `"` and SHIFT+' gives `@`: authentic, but maddening on a PC keyboard. The PC layout looks at the character the PC key makes (the browser's `key`, not its `code`), finds which Aurora key makes that character and with or without SHIFT, and presses that. The trick is in the matrix: while such a key is down, the emulator holds the Aurora's SHIFT position down or up as the character needs, whatever the real SHIFT does. When the key comes up, the real SHIFT counts again. The ROM never knows: it simply sees an Aurora keyboard on which someone pressed the right keys.

**A flicker under the title.** The demo's title runs twelve bands on palette register 1, and the border is register 1 too. The frame interrupt comes at the end of the picture and puts the palette back, but it played the sound first, and the sound takes longer when a new note starts. So every new note (every 12 frames) the bottom border kept the colour of the last band a few lines longer: a stripe that flashed with the tune. The frame interrupt now puts the palette back first and plays the sound after. Same bytes, no flicker. (The top few lines of the bottom border still show the last band, but the same in every frame, as they would on the real machine.)

**A flicker on the right, on rev 1.** With the emulator set to IRIS rev 1, the demo's scrolling star field had a strip of rubbish flashing along its right edge: the rev 1 scroll bug, doing exactly what IRIS.md says it does at fine scroll 7. Measured over 600 frames it was all in the last tile column, and on rev 2 there was nothing. A demonstration tape from Albion itself would never have shown that in a shop, so the demo now does what the rev 1 games did: it reads the chip revision from IRIS register 15 at the start (`OUT &12,15:rv=IN(&13)`, repeated until the answer is 1 or 2, in case an interrupt selects another register in between) and on rev 1 skips scroll position 7. It scrolls a little more jerkily there, as the lore says.

## Chapter 11: a faster DRAW

The kaleidoscope (`tapes/kaleido.bas`, after a program of the user's own) drew so slowly that it was the first thing anyone noticed. Measured: **1,500 T-states a pixel**, about five times what a good line routine of 1984 needed. A profile showed the time spread over everything, because every pixel did everything again: `paddr` looked up the screen mode three times and multiplied y by 64 with six additions, the mask and the colour were each shifted in a loop of their own, the VRAM address was set by two calls that each switched the interrupts off and on, and Bresenham kept all its variables in memory.

**First round (2×, and 51 bytes smaller).** `paddr` reads the mode once and makes y × 64 from y × 256 with four shifts, then ORs x in (the low six bits are free); `pset` shifts mask and colour in one loop and reads and writes the byte in one stretch with the interrupts off; `DRAW` keeps its error term, the short side and the count in the other register set (`EXX`: the interrupt routine never touches it).

**Second round (another 1.7×).** What the fast routines of the time did: when both ends of a line are on the picture, so is every pixel between them, and there is no need to work out an address at all. The line walks through VRAM: a step along x rotates the mask (and the colour with it) by 2 or 4 bits, and when the mask comes round the address goes up by one; a step along y adds 64 or −64. Lines that run off the picture still go through `pset`, pixel by pixel, which leaves out what cannot be seen.

That cost about 120 bytes, and the ROM had 92. What made it fit:

- **Always left to right.** When the far end is to the left, the ends are swapped. x only ever steps by +1, so there is one mask rotation, not two, and no sign for x. As a bonus a line from A to B has the same pixels as one from B to A.
- **One pixel writer.** `pset` (for `PLOT`, `CIRCLE` and the slow way) and the fast loop share the code that writes a pixel: `psetm` shifts mask and colour, `pwrite` reads, mixes (old XOR ((old XOR colour) AND mask)) and writes back.
- **Registers instead of memory**: the "far end is off the picture" flag lives in A′, the bits per pixel in C.
- **Shared words in the error messages.** Five messages said " without " and three "No such ": 61 bytes. In the ROM they are now the bytes 1 and 2, and `print_str` prints the words from a little table (using `tpick`, which was there already). The Spectrum ROM printed its keywords the same way. The messages on the screen are unchanged.

Every line was checked against a reference in JavaScript, pixel for pixel: 80 random lines in `MODE 2` and `MODE 3`, a third of them running off the picture, and the graphics position afterwards, also below zero. All exact. Compared with the old routine a handful of pixels moved, where a line passes exactly between two: both are correct Bresenham, they round the half the other way.

**Measured, old → new:** a pixel in `DRAW` 1,500–1,670 → 380–510 T-states; a line across the `MODE 3` screen 55 → 21 ms, corner to corner 88 → 34 ms; `CIRCLE` with radius 50 112 → 70 ms. **The ROM: 6 bytes free at the end** (and 23 in small gaps).

## Chapter 12: a second pass over the ROM

With 6 bytes left, the ROM was gone over once more, looking for bytes without giving up anything. **286 came back**, and every feature, every short form and every pixel on the screen is as it was.

| What | Bytes |
|---|---|
| The keyword table without its token bytes | 122 |
| The font in 7 bytes a character instead of 8 | 44 |
| Shared pieces of code (see below) | 79 |
| Error messages using the keyword table | 17 |
| Ten `call skipsp` that could be the 1-byte `RST &08` | 20 |
| Two small ones (`ld bc` for `ld b` + `ld c`, a `call` + `ret` that is a `jp`) | 4 |

**The keyword table.** Every keyword had its token byte after it: 122 bytes. If the table is in token order, the place of a word in the table *is* its token, and the byte can go. The catch is the short forms with a full stop: of two keywords that start the same, the first in the table wins, so `L.` was `LIST` because `LIST` came before `LET`. In token order, `LET` (&8F) comes first. A script compared every short form, old and new, and found nine that would change (`L.`, `R.`, `I.`, `C.`, `RE.`, `LO.`, `DE.`, `CO.` and `TA.`). Swapping nine pairs of token values (`LIST` and `LET`, `RUN` and `RETURN` and so on) puts them all back, and the script now finds no difference at all. Looking up a keyword now counts the entries in `A′`, and printing one skips that many entries, which is shorter than before. The two unused tokens &CE and &CF get a byte `&FF` that can never match. A new test types every one of the 122 keywords and checks what `LIST` gives back.

Because the tokens changed, programs saved by the earlier ROM would come back with the wrong words: the demo and kaleidoscope tapes were made again. A real Aurora would never do this after launch; it is the kind of change Mark's team could still make in the summer of 1984.

**The font.** The characters are 6 pixels wide, so bits 1 and 0 of every row are empty, and the bottom row (row 7) is used by only six characters: the descenders of `g j p q y` and the block at 127. The ROM now keeps 7 bytes a character, with row 7 in the empty bits of rows 0, 1 and 2. One routine, `font_row`, gives the next row and puts row 7 together; the text mode font in video RAM and the glyphs of the other modes both use it. A test compared the video RAM of the old and new ROM after printing every character in all four modes: identical. It costs a little time: printing in `MODE 3` is 1.7% slower, and switching to `MODE 1` (which turns the font into tiles) 4%.

**Shared code.** A script looked for runs of instructions that appear more than once. What was worth it:
- `fsign` for the start of `*` and `/` (the sign of the answer, the two exponents), shorter too because one `ld hl,(FB+5)` fetches exponent and sign together: 22 bytes;
- short entries `ft_load`, `fu_load`, `ft_store` and `fu_store` in front of the load and store routines, used 17 times: 35 bytes;
- `cs_pop`, "drop the top frame", in front of `cs_drop`: 9 bytes;
- the two sides of `OR` and `EOR` fetched by one routine: 6 bytes;
- the "is this line past the last one" check of `LIST` and `DELETE`: 7 bytes.

Other repeats, such as the adding of four bytes in the multiply and divide loops, were left alone: a `call` there would cost speed in the inner loop, for a handful of bytes.

**Error messages.** `print_str` now prints a byte from &80 to &8F as its keyword, so `NEXT without FOR` is stored as three bytes. Only &80–&8F, because &90–&9F are the colour codes, and the "ALBION AURORA" on the start-up screen starts with one. That covers `NEXT`, `FOR`, `RETURN`, `GOSUB`, `UNTIL`, `WEND` and `WHILE`; `REPEAT` (&95) stays text. Four new tests check the "without" messages.

**Measured, old → new:** 40 lines printed in `MODE 3`, 414 → 421 frames; 200 in `MODE 0`, 741 → 739; ten switches to `MODE 1`, 413 → 429; 300 rounds of sums with `SQR` and `SIN`, 1,081 → 1,083. **The ROM: 292 bytes free at the end** (and 23 in small gaps).

## Chapter 13: a third pass, and a jump that finds its own way

One more round over the ROM won **199 bytes**, again without giving up a feature: 54 from jumps, 145 from sharing code.

**`JPS`, jump, short if possible.** A `jp` takes three bytes, a `jr` two, but a `jr` reaches only 128 bytes. The ROM is full of lines such as `jp nz,err_type`, to a routine far away. The trick: if there is another `jp nz,err_type` nearby, a `jr nz` to *that* will do. The condition still holds on arrival, so it jumps on. By hand this makes unreadable source that breaks at the next change, so the assembler does it: the source says `jps nz,err_type`, and it becomes a `jr` to the target, a `jr` to another `jps` with the same target and condition (or none), or a full `jp`. Hops go forward, or back to a jump that is then kept as a full `jp`, so they can never run in a circle. It costs 12 T-states a hop, only when the jump is taken. The interrupt code, where every T-state counts for `BAND`, does not use it. A test assembles 40 random programs of 60 jumps and follows every one to its target.

**Shared code.** The largest group is how an expression ends: 21 places set the kind of value (whole number, number, string) in their own five to nine bytes, and now go through `ret_int`, `ret_num`, `ret_str` and their neighbours. Further: `chk_esc` (was ESC pressed?), `eval_str`, `paren_num`, `strlen_bc`, `vpeek`, `outsp` (print a space), `frame_leave`, `call_hl` for `CALL` and `USR`, and `fquot`, the (m-1)/(m+1) that `LOG` and `ATN` both need. `get_xy` and `two_args` turned out to be the same routine under two names.

**Checked:** all tests pass; every character in all four modes gives the same video RAM as before; 80 random lines are right; both tapes come out byte for byte the same. Speed: printing and mode switches take the same number of frames, 300 rounds of sums 1,083 → 1,084. **The ROM: 491 bytes free at the end** (and 23 in small gaps).

## Chapter 14: phase 6, events

`EVERY`, `AFTER`, `ON SPRITE` and `ON LINE` (version 0.7) took **429 bytes**; 250 was the guess.

**The idea.** The interrupt does as little as possible: it counts the timers down and sets a bit in `EVPEND`. Between two statements the interpreter does `EVPEND AND EVON`, and only if something is left does it look further and do a `GOSUB` to the handler. A program without events pays about 40 T-states a statement for this: 300 rounds of sums went from 1,084 to 1,092 frames. The frame of the running handler is kept in `EVFRAME`; the `RETURN` that takes away exactly that frame ends the handler, so a `GOSUB` inside a handler is no problem.

**`WAIT` had to change.** It used to count frames itself. Games spend most of their time in `WAIT`, so events must come through. Now the interrupt counts `WAIT` down like the other timers; if an event comes in the middle, the `GOSUB` goes back to the `WAIT` itself, which carries on with what is left. A `WAIT` inside a handler has a timer of its own.

**Two mistakes, found by testing.**
- *The slow handler.* An `EVERY 3` with a handler that took five frames ran for ever: at every `RETURN` the next event was already waiting, and the program never got a turn. Now it always gets one statement after a handler.
- *The disturbed bands.* The first version did the bookkeeping for `ON LINE` in the line interrupt. All tests passed, but a comparison of every palette write with the old ROM showed that bands two lines apart had gone missing: the interrupt had become some 100 T-states too long. The line interrupt is now as short as it was. `ON LINE` is a false band in the table (it writes to IRIS register 14, which does nothing), and BASIC looks between statements whether the next band is already past it. The palette writes are back on the same lines as before.

The same comparison showed something that was there all along: a long row of bands on every second line is too fast for the ROM, also before this chapter. It is now in [BASIC.md](BASIC.md).

**`ON LINE` measured.** The design said "a few lines late". It is about 18 with a short handler, and over 80 with one sum in front of the `SCROLL`. The chapter in BASIC.md now says so.

The event variables did not fit in the system variables, so they have 48 bytes of their own at `&4500`; the program starts at `&4530`, and the start-up screen says 47824 bytes free. Old tapes still load, because the load address of a BASIC program is ignored.

**Checked:** 15 new tests, 172 in all. `tools/test-basic.js --part 1/4` runs a quarter, so four can run side by side. **The ROM: 62 bytes free at the end** (and 23 in small gaps).

## Chapter 15: Borealis

The first real game, and the one the lore promised: `tapes/borealis.bas`. A fox runs through the snow and catches falling stars; every star lights a stripe of the northern lights (12 `BAND`s on palette register 0), a star that is missed puts one out, and ice costs a life. A star caught in a leap counts double. The colours are not decoration here: the sky is the score.

**The first version was all BASIC, and did not work.** One step of the game (three things falling and the fox) took 175 ms, and it was asked for every 40. The events for collisions never got a turn. Three things were learned:

- *Variables are looked up in order*, and the game had some forty. Making the busy ones first brought the step to 65 ms.
- *The lookup loop in the ROM* subtracted two 16-bit addresses for every variable it passed. Comparing the low bytes first is faster, for 5 bytes.
- *A number in an expression costs about 1 ms*, whatever you do. Three objects need some twenty of them in a step. That cannot be done 50 times a second.

So Borealis does what games did in 1984: **174 bytes of machine code** in `DATA` lines (`tapes/borealis.asm`), called with `EVERY 1`. It adds speeds to positions, lets the fox fall, sees what has landed and writes the sprite table, in about 1.5 ms with the `GOSUB` round it. BASIC only sets speeds and keeps the rules: some twenty times a second it reads the keys, looks for catches and moves one stripe of the aurora on. `ON SPRITE` just sets a flag, because a long handler would hold up the movement.

It needed memory that BASIC leaves alone, so **`HIMEM`** from the specification is now there (20 bytes).

**Tested** with a robot that plays. The first version was too easy: in four games of nearly five minutes it never lost. So things now fall faster (and gain more speed each level), there is more ice (30% in level 1, up to 60%), and from level 2 they drift sideways, always towards the middle so nothing leaves the screen. In the same four games the robot now loses three times, in level 5 or 6. A player who just runs to and fro does not get past level 1. The tape was loaded and played in the browser. **The ROM: 37 bytes free at the end** (and 23 in small gaps).

## Chapter 16: one loop for every operator, AUTO and CONT

`AUTO` and `CONT` needed more than the 37 bytes that were left, so the heart of BASIC was rewritten first.

**The evaluator.** Until now every level of precedence was a routine of its own (`OR`, `AND`, comparisons, plus and minus, times), and every value went down and up through all of them. Now one routine, `eval_rank`, reads a value, looks the operator behind it up in a table of ranks, and calls itself for the right side with a higher rank. That gave 47 bytes. The hope was that it would also be much faster, and that is only partly so: a loop with array elements and `SPRITE` takes 12% less time, but plain sums differ by only 1 or 2% either way.

**More room.**

- *`skipsp` and `expr`* now sit in the gaps between the `RST` entries, which nothing else could use. `skipsp` is in two halves with a jump between them.
- *Whole number times whole number*: the check that the product fits is now "did the sign come out right?", instead of a comparison with 32768. 13 bytes.

**`CONT`.** `STOP` and ESC put a frame on the control stack with the place in the program, and as long as that frame is on top, the loops and `GOSUB`s under it stay. `CONT` takes it off and carries on. After `STOP` that is the next statement. After ESC it is the statement that was interrupted, from its start: so `GET` asks again, and a `WAIT` starts again. An edit, `CLEAR`, `END` or an error in the program makes it `Can't CONT`.

The first version was wrong: ESC between two statements did the one before it again, so a counter could count double. It was found by reading the code; a test that breaks a counting loop off at 24 different moments now guards it.

**`AUTO [start][,step]`** prints the next line number and reads a line, until an empty line or ESC. It does not warn if the line exists already: the new one replaces it.

**Checked:** 178 BASIC tests, 5 of them new, and all other suites. 660 random expressions give the same text on the screen as the old ROM, and 25 products round the edges of 16 bits are right. Bands fall on the same lines, both older tapes load, and Borealis plays. **The ROM: 0 bytes free at the end** (and 11 in small gaps): Mark's eleven, at last.

**The page, afterwards.** The screen kept 230 pixels free for what is below it, a number from before there was a cassette recorder. In a lower window the computer was squeezed and the recorder lay over it. Now the screen takes exactly the room the two leave.

## Chapter 17: Space Attack!

The user asked for a Space Raiders with Aurora touches: it should look like Space Invaders, be a top product, be in assembler as far as possible, have a picture while it loads, and make sounds that show what the machine can do. It is 16 KB at &8000, a third of it code; BASIC only loads it (`tapes/spaceattack/loader.bas`).

**Invaders are tiles.** Eleven in a row do not fit in four sprites a line. Tiles sit on a grid of 8 pixels, so every invader is in video RAM at four shifts (0, 2, 4, 6 pixels) and in two steps of its walk: 100 tiles for five kinds. At shift 6 an invader sticks out into the next one's place, and one extra tile holds a tail and a head together. A row is drawn as a background of 32 bytes with the invaders over it, then sent to IRIS in one go. The rows move one after the other, from below, as in the arcade; with fewer invaders the wait gets shorter, and so the march gets faster.

**The sky.** Two ribbons of northern light, 28 steps of colour each, go up and down in palette register 0, one step every two lines. Every fourth interrupt is for register 15 instead: the ship, the shields and the logo. One interrupt changes one colour, and it sends the colour first and thinks afterwards: 54 T-states after the line ends, in the border. The border is register 0 as well, so the light runs across the whole television.

**The shields** are 24 tiles of their own, and a hit takes a bite of up to 17 pixels out of them in video RAM. The same routine is the collision test: is there a pixel here?

**Sound.** Three effects at a time, one per AY channel; an effect is a list with a period and a volume (or noise) for every frame, worked out by `tools/spaceattack.js`. The march is on A, the shot and the saucer on B, everything that breaks on C. The big moments use all three: the ship explodes with a rumble, a falling tone and noise at once. The title tune has a lead, an arpeggio and a bass.

**The loading screen** is a `SCREEN` file in `MODE 3`. The ROM's messages go to the last three lines, which the picture keeps dark. One line too many, and the ROM scrolled the picture just as a block came by: the first tape stopped at block 2 of 64.

**Mistakes on the way.** The line table lay over the list of living invaders. ESC in a game went through the title page straight to BASIC, because the key was still down. An explosion on landing was never heard, as the game-over tune came one instruction later. And the user, playing, saw all the invaders vanish: with the left columns shot away, the swarm runs on until its own x is below 0, and the row was then drawn past the end of its buffer. The robot always shot whoever was nearest, so it never got there; the buffer now goes round, and a test follows a single column from edge to edge. And a first measurement said that the game was silent: the emulator only hands registers to the AY when sound is worked out, and the test did not do that.

**Checked:** `tools/test-spaceattack.js` loads the tape for real and tests 58 things: the prizes, the end of a wave, the landing, the extra ship at 5,000, ESC on both IRIS revisions, and what is on each sound channel. A robot played through four waves. During play the game uses half of every frame, 68% at worst, and never misses one; only drawing a new field takes five frames.

**CAPS follows the PC.** On the page, Caps Lock was the wrong way round: the Aurora starts with it on, a PC with it off, and the key simply passed through. Now the emulator presses the Aurora's CAPS key when the two lights differ, and a letter comes out as the PC means it.

## Chapter 18: Albyman

The user asked for something like Pac-Man, as close as possible but under another name, in Z80 code, with fine effects and sounds. The rules follow the arcade game: dots, four power dots, four pursuers with their own characters, spells of scatter and chase, a tunnel, prizes, 200 to 1600 for eating them in a row, an extra life at 10,000, less power in every level. The name, the figures, the maze, the drawings and the music are our own. It is 21 KB at &8000, most of it pictures and sounds.

**The maze** had to be new anyway. The arcade screen stands upright, 28 by 31 tiles; IRIS shows 32 by 24. Ours is 26 by 24 with the score beside it, 188 dots. `tools/albyman.js` has the corridors as a list of lines for the left half, and works the walls out: everything more than three pixels from a corridor, with the corners rounded. That gives only 17 different tiles, as IRIS mirrors the right half.

**The walls** are two palette registers, 14 for the inside and 15 for the edge, so one write changes all of them. Every level has its own colour, five by turns, and the walls turn red when Albyman is caught. In the first version the northern lights shone through them, with the line interrupt of Space Attack!. It was pretty and it was restless, and the user asked for it to go. Without it the game only needs the frame interrupt.

**Who goes where.** Everybody has a place in pixels, and a boggart only thinks in the middle of a tile: from there he takes the direction whose next tile is nearest to his goal, never back. The goals differ, and that is all there is to the four characters. The distance is squared, out of a table of 64.

**Albyman himself** may choose a corner before he is there: the last direction stays until he can take it. He also cuts corners, because he drifts to the middle of the new corridor while he already runs along it. The boggarts cannot do that, and that is how you shake them off.

**Six sprites, four on a line.** Albyman always comes first in the table. The other five take turns, so when it gets crowded somebody flickers, but never he.

**Sound.** The siren is on channel A and climbs as the dots go; eating is on B, two sounds by turns; prizes and crunches are on C. Eating a boggart is a rising tone with noise under it, and the tunes use all three channels.

**Mistakes on the way.** The title text was printed for ever, through the whole ROM, because the pointer stayed on the 0 at the end of the first line. And the first tests measured level 2 before "READY!" had even appeared.

**Two faults the user found.** Albyman going right showed the picture for going up, and so did the boggarts' eyes: the routine that looks up the picture returned what was left of its count, 1, instead of 0. And on the title page a stray sprite appeared at the top now and then: leaving a sprite out also spoiled the register that decided whether to draw it, so it was drawn after all. The robots had never looked at the pictures. Now a test compares every sprite with the way it goes, and watches the title page for more than twenty seconds.

**Checked:** `tools/test-albyman.js` loads the tape for real and tests 74 things. More than 1,700 choices of the boggarts are worked out a second time in JavaScript and are all the same. Robots ran about in levels 1, 6 and 21, and nobody was ever inside a wall. The game never misses a frame during play and needs about half of each.

## Chapter 19: Hop It!

A Frogger-type game, with cheerful, full music that varies, by a software house that had to be invented as well: Manchester Magic (see [LORE.md](LORE.md#manchester-magic)). It is 19 KB at &8000. The arcade game has five lanes of road and five of river on an upright screen; IRIS shows 192 lines, so here it is four and four.

**Nothing on the road moves.** A lane is 16 places of 16 pixels, which is exactly the 256 pixels of the tile map, so it goes round by itself. At the end of every lane the line interrupt gives IRIS another horizontal scroll. Eight lanes at eight speeds, a pixel or less at a time, for twelve short interrupts a frame. A crowded level costs no more than an empty one. The same interrupt sets the border, so the river and the road run on across the whole television. On an IRIS revision 1 the scroll skips the position with the bug.

**Collisions are a sum.** Add the scroll of the lane to the frog's place, divide by 16, and look in the list of what is there. A frog on a log moves by the number of pixels that the lane moved in that frame, so he never slides.

**Diving turtles** all share the same four tiles. When they dive, those four tiles are drawn again, and every diver on the river goes down.

**The music** is our own. The user had a children's song in mind, but that is somebody's work, so this is a new march in the same bouncing mood. `tools/hopit.js` holds the tune once, as notes and chords, and works out five arrangements: plain; a tone higher with an echo; minor and soft; a fourth higher with runs; and fast. Every frog that gets home starts the next one. Channel A has the tune, B plays three-note chords one note a frame, and C has the bass with the drums in between. A sound effect borrows a channel, and the tune goes on behind it and comes back in the right place.

**Checked:** `tools/test-hopit.js` loads the tape for real and tests 95 things, on both revisions of IRIS. It follows the tune note for note. Its robot thinks ahead: it knows the speed of every lane and works out a way across, and it brought five frogs home in all eight levels without losing one. So every level can be done. The game never missed a frame.

## Chapter 20: Chip Shop Panic, and a house style

The second game of Manchester Magic. One cook, four pans on the left, four queues on the right. There is no button for anything: walking up to a pan puts food in, takes a portion out, scrapes a burnt pan or chases a gull; walking up to the counter serves. Fire is for the free scraps, which make everybody patient again.

**The limit is the design.** A person is two sprites, one above the other. IRIS shows four sprites on a line: the cook and three customers. So the screen is four hatches of 40 lines, and nobody ever flickers. All 32 sprites are on the screen at once on one page only, when sixteen customers dance at the end of the day; then there is no room left in the table for the end mark, and `put_sprites` must leave it out.

**The pans are tiles.** What is in a pan is a picture of eight tiles, and only the pictures of now are in video RAM. Every four frames one pan gets its turn: 256 bytes, so it bubbles for next to nothing.

**The first version was far too easy.** The robot in the test cooked through the whole week, and nobody was ever left with less than two thirds of his patience. The days now have more people, closer together, with less patience. The same robot still loses no star, but on Friday it gets down to an eighth and needs the scraps. A person is not a robot, so Monday stays quiet.

**The stage.** The title pages of Hop It!, Space Attack! and Albyman looked alike, although Hop It! comes from another company. Manchester Magic now has a stage of its own (`tools/magic.js` and `tapes/magic/stage.asm`), used by both games. The curtains, the boards and the hat are tiles with the priority bit, so sprites go behind them: that is all it takes to come out of a hat. The bulbs run because two tiles change places. The stage and the shop take turns in the same place in video RAM.

**The flicker in Hop It!** The border has the colour of the lane, and now and then a colour came one line too low: measured, in about one frame in twenty at every change. The interrupt came at the end of the line and had 96 T-states until the next one began, and it used all of them; a long instruction or a moment with the interrupts off made it late. Now it comes one line early, gets everything ready, and waits for the line itself by looking at the IRIS status. That costs twelve lines of time in a frame, and the borders stand still. `tools/test-hopit.js` watches every border line now.

**A boogie, not a march.** The first music for this game came straight out of the band of Hop It!: the same key, nearly the same chords, the same drums, the same bass and the same sound. The user heard it at once. Now it is a twelve-bar blues with three chords, a boogie bass with a note on every step, and chords just after the beat. Three small things in the player do most of the work: the steps are long and short by turns (tempo + 2, tempo - 2), so it swings; the piano stops ringing sooner; and every note comes in a semitone low for two frames, like a pianist who hits two keys. Every day has its own version: Tuesday answers itself, Wednesday is slow, Thursday is in minor because of the gull, and Friday runs.

**The shelf.** The button **Tapes…** reads `tapes/tapes.json` from the web server and puts the chosen tape in the recorder. A server that does not want to send an unknown `.atb` file gives the `.wav` instead: the same tape, only longer on its way.

The music tool of Hop It! moved to `tools/band.js`, so both games use it. The tape of Hop It! was byte for byte the same afterwards.

## Chapter 21: Bandstand, a music program

The user wanted to see how the music of Hop It! works, on the Aurora itself, with every effect of the sound chip and with pictures. Bandstand is an editor of 12 KB and a player of 1.3 KB.

**A sound is 48 bytes.** Sixteen of them, with a drawn volume curve of up to 32 steps, tone, noise with its own slide, a slide in pitch (every step twice as fast, so ten steps go from a bend to a laser), a tremble that comes after a while, the crushed note of Chip Shop Panic, and the chip's own envelope. That last one can run at a speed of its own, or as fast as the note: then the envelope is a wave itself, the *buzz*. For the tent shapes the period is half as long, because they take two rounds for one wave.

**Four tracks, three channels.** The drums borrow the channel of the bass while they sound, and a sound can be noise *on top*, like the hi-hat of Hop It!, which leaves the bass alone. A chord is one note with a kind; the three notes take turns, one a frame.

**The same as the game.** `tools/bandstand.js` turns the patterns of Hop It! into a song. The test runs both players without a screen, side by side, for one whole round of the title music, 6160 frames: the same notes, noise and drums in the same frame, with at most one step of difference in the volume and a kick drum that starts a few hertz off. The first comparison, on the real title page, was no use: the game drops a frame there now and then when it is busy with the curtains.

**The screen.** The roll is 192 tiles used as a picture of 128 × 96 pixels, numbered downwards, so a column of two steps is 384 bytes in a row. The first version took ten frames for a page. Now the empty columns are ready in memory, and `LDI` and `OUTI` in long rows copy them; the little graph is drawn only when the sound changes. A page takes six frames, a cursor move less than one. The music runs on the interrupt and never waits for the screen. All 448 tiles are in use: the last one is the `&`, needed for `HIMEM &B600`.

**Two octaves, and everybody in them.** The track you work on is where it belongs. The others are folded into the same two octaves, so you see the chords and the bass under the melody.

**Winifred** (keys 5 to 9) looks for a chord in every bar. If there is none, she tries six of them against the melody, two points for the root and one for the other notes, and then writes chords, bass and drums from a table of 28 bytes a style.

**The tape is BASIC's work.** There is no room for tape routines and no need: the editor stops, says in one byte what it wants, and the BASIC loader does the `SAVE` or `LOAD` and calls it again. The player is saved with the song. First a program had to call it with `EVERY 1`, but a `PRINT` that scrolls held up the music. Now `CALL &B609` puts a small routine in front of the ROM's interrupt: the ROM goes first, so `BAND` stays where it is, and once a frame the music follows. `CALL &B60C` stops it.

**A line that was not there.** The tape maker of the games read the BASIC loader out of memory a moment too early, and lost its last line. In four games that had just gone well. It now waits.

## Chapter 22: The FD-1 disc drive

The user asked whether a floppy drive would be much trouble, and chose 5.25 inch: 3.5 was too expensive for the time.

**The way in.** The BASIC ROM was full, and it needed a hook. Three calls and a `RET` to start with are 13 bytes. They came from the check of the slot at power-on: it looked whether a cartridge was present *and* whether it had the right letters, and whether it was a game. The letters are enough. Afterwards four bytes were free. The hook itself lives in seven unused bytes of RAM behind the `BAND` table, and switching in a ROM and jumping to it takes exactly seven bytes. `SAVE`, `LOAD` and `CAT` ask it first; new words come in through the error `Mistake`, as on the Spectrum's Interface 1. `FORMAT` arrives as `FOR` and `MAT`, because that is what the tokeniser makes of it.

**Under the carpet.** The DOS has 16 KB of work space that costs nothing: the RAM under the BASIC ROM. While it works, page 0 is RAM and page 3 its own ROM, with interrupts off. To call BASIC, or read a program above `&C000`, 35 bytes of code in the lowest part of the stack page change the pages and change them back.

**112 T-states.** That is the time for one byte. The first loop that also watched for a missing disc took 154 for the first one, and the error only showed when a sector came along at the wrong moment. Now the motor is brought up to speed first, with a step of nothing, and one loop of at most 106 does everything, patience included. Loading goes straight to its place and reads nine sectors in one turn. Saving goes through a buffer, because memory above `&C000` cannot be seen while the DOS ROM is there, and costs a turn for every block.

**Pulling out the disc.** A WD1770 that is waiting counts the holes in the disc, so without a disc it waits for ever. The emulator does that too. The DOS therefore has a time limit of its own.

**An old script.** In the browser the drive did not work, while all tests passed. The page had the new disc code, and an old `aurora.js` without the ports, out of the browser's own store. `tools/build.js` now puts a stamp behind the name of every script that changes when the script does.

**A menu for the slot.** The **Slot** button used to go round: empty, disc drive, test card, and every step switched the Aurora off and on. With three things to choose from that is one restart too many, and a program in memory was gone before you were where you wanted to be. Now it opens a list, in the style of the shelf. Choosing what is already in the slot leaves the power on.

## Chapter 23: Blue Jax

The user remembered flying slantwise over a river on another home computer, and wanted that feeling, with *Rule, Britannia!*. The feeling is all that was taken. The name is the user's, and the pilot, the paint, the landscape, the drawings and the routes are our own. Nobody is shot at: Jax turns red signs blue, and lands to fill up.

**The slope costs nothing.** IRIS scrolls both ways, so the land moves two pixels to the left and one down in two registers, and only the row and the column that come into view are drawn. A place has three numbers: how far ahead, how far across, how high. Screen x is 2(p + Q) - 24 and y is 44 + Q - p - z. Jax himself never moves ahead; the land does.

**The shadow is the game.** On a slanted picture nobody can see how high a plane is. The shadow shows where he is, and the distance to it how high. Bombs, balloons and geese have one too.

**Drawing with solids.** Hand-drawn houses did not fit together at the edges of tiles. `bluejax-art.js` therefore builds everything from boxes, roofs and tubes in three dimensions and looks at them from one side. The first landscape had 712 tiles; there is room for 251. Buildings now stand on places where the grid cuts them in the same way, and all 448 tiles of video memory are in use.

**A line of rubbish.** The score bar stands still while the land moves, so three registers change in the middle of the picture. That is too much for the gap after one line, and a stripe appeared under the bar. The horizontal scroll is now written one line earlier, where nothing shows.

**The melody** had two notes that were too short, and the building tool refused it: 124 steps instead of 128. It is Arne's tune of 1740 in our own arrangement. It went from a march to a solemn hymn and back, and ended up lively: a bass that jumps octaves, chords between the beats, and long notes that the cornet blows again.

**A plane with cut wings.** The user saw that the plane on the title page was not whole. The drawing was two pixels wider than its four sprites on either side, and so were the rival and the balloon. The tool now draws on a bigger sheet, and makes the drawing a little smaller until all of it fits, outline included. On the title page Jax also vanished at an edge that nobody can see, because picture and border have the same colour there. He now stays under the sign, to and fro.

**A robot pilot** flies all five routes, twice each. On routes 4 and 5 it came one or two signs short, so those ask for fewer signs. On route 5 it still loses one flight in two, which is about right for the last one.

**The order.** Whoever finishes a route gets the Czech Order of Merit of the Borjstkokers, second class; with every sign painted, first class. That was a joke of the user's, and it is now official.

## Chapter 24: Five tunes for the Music disc

The user asked for tunes from the eighties, if they were free of rights. The famous ones are not. So: Grieg (1875), Strauss (1866) and Arne (1740), in arrangements of our own, and two new tunes the way a games machine likes them, with a buzzing bass, racing chords and runs over them. `tools/tunes.js` writes them down as notes and chord names, and puts Bandstand's player in front, so `LOAD "NIGHT RUN" CODE` and `CALL &B609` play one from BASIC.

**A waltz in a program for marches.** A pattern has 32 steps and a bar of a waltz twelve. Eight bars fill exactly three patterns, and Bandstand never notices.

**Silence that was none.** The first test heard nothing. The sound chip in the emulator takes in what is written to it when it makes the sound for a frame, and the test had not asked for any.

**An old shelf.** The browser kept the old lists of tapes and discs, so Blue Jax was missing from **Tapes...** although it was there. The page now asks the server for the newest list each time.

## Chapter 25: A shelf without a server

The user opens `emu/index.html` straight from the disk, and there **Tapes...** and **Discs...** did not work: a browser does not let such a page fetch files. It may load scripts, though; that is how the ROM gets in. So `tools/shelf.js` also writes every tape and disc as a script in `emu/shelf/`, and the page loads one at the moment somebody takes it off the shelf. A web server goes on using the files themselves. It was tested in a separate Chrome with a page that really came from the disk.

## Chapter 26: Ship Canal

One of the five titles in the lore of Manchester Magic, and until now only a line in a table: *"The water really rises."* The game is ours from the keel up.

**No brakes.** All the difficulty is in one idea: the telegraph asks for a speed, and the ship takes a hundred pixels to get there or to stop. Bridges, coal and locks all ask for the same skill, stopping in the right place. Astern brakes harder, and costs coal.

**Three sprites and one more.** The steamer is 48 pixels wide, three of the four sprites that IRIS shows on a line. So one thing at a time comes floating down, and the smoke stays above the funnel. When coal falls, one puff of smoke makes room for it.

**Water in front of the ship.** The row of tiles where air and water meet has priority over sprites, so her hull lies in the water instead of on it. In a lock that row has eight versions, one for every line the water can stand in it. The lock is drawn again for every line that it rises, three columns a frame.

**What can change is not in the map.** The land is 1,103 columns, stored as 194 top halves and 46 bottom halves. Bridges, gates, lights and anglers are laid over a column at the moment it is drawn. When something changes, its columns are simply drawn again.

**Five skies in one register.** The sky is one palette register that gets another colour at five lines. Every reach has its own five, from a clear morning at Eastham to the night at Mode Wheel.

**A line that never came.** After the first lock the game stood still. The table of line interrupts was switched off by putting line 255 at its head, and one interrupt that was already on its way then waited for that line. There are 192.

**Another kind of music again.** The first version was a jig for a concertina. The user wanted more ships, more cheer and more of the eighties. It is now a sailor's tune of our own over the band of a 1985 disco: a bass that jumps octaves, chords in threes, claps, and an echo of the tune in its own rests. The concertina stayed: two reeds that are not quite in tune are one voice of the sound chip that wavers a little every other frame.

**Ten little ships.** The title page first stood on the stage of Hop It! and Chip Shop Panic, and the user found it too much like them. Now every letter of the name is a ship with a cream top, a blue hull with portholes and a red foot, one with a funnel and one with a flag, and the steamer sails below them past a bank that goes round for ever. Those 123 tiles do not fit next to the land, so they borrow the places of land that the page does not show, and give them back when the game starts. The first drawing lay too deep in the water: the I read as a T and the L as an I.

**The clock.** The first robot captain came in with two minutes to spare on every reach, without a scratch. The clock is now set to about half a minute more than it needs, and every next voyage takes off four seconds.

## Chapter 27: Shore leave

The user remembered a game with ladders, keys and numbered doors in a ship, and thought of a harbour where you have to do such a level. The kind of game is all that was taken. Nell, her warehouse, the signs on the keys, the tide and the drawings are our own; the tune is the *Sailor's Hornpipe*, eighteenth century, in our own arrangement.

**Six kilobytes in the cellar.** The game filled memory from `&6C00` to just under its variables. BASIC only needs a few hundred bytes for the loader, so the game now starts at `&5400`. The harbour takes nearly all of that: 1 KB of tiles, 1.8 KB of figures, 750 bytes of music and about 2.5 KB of code. IRIS mirrors sprites itself, so everybody is drawn looking one way.

**The harbour belongs to the voyage.** Coal, planks and clocks go straight to the ship: fuel, hull, and seconds for the next reach. Nobody can lose the game ashore. Three hearts gone, or high water, and she goes back on board with what she has.

**One hand.** A second key takes the place of the first, so the order matters. The fish key lies beside the way down: whoever comes back from the cellar with the anchor and walks into it has swapped them, as the robot found out.

**A robot that complained.** The robot Nell found every unfair spot. A rat could stand at the foot of a ladder, at the edge of the shaft and beside the pallet; now every rat has its own piece of floor. A jump was six and a half lines high where six were needed; now four will do. And the cellar was under water after 23 seconds, which is now about 50. The robot takes 79 seconds for all eight chests, and the ship leaves after about two and a half minutes.

## Chapter 28: X-Version

The user has a web game with a grid, pods and enemies that ride round the edge, and asked for it on the Aurora: not so fancy, 1984 style. It is 20 KB at &8000, a third of it pictures. Eight of its twelve levels come from the web game, made to measure for 26 x 17 crossings; the snake, the dragon and the mirrors stayed behind.

**The grid is tiles.** The crossings are 8 pixels apart, so a pod is one tile, and so are the laser beams, the blasts and the smoke. Only the ship, the enemies and the shots are sprites. They take turns when there are more than four on a line; the ship is always first in the list and never flickers.

**The track** is four palette registers that change places. The colours run round the screen and not a byte of video RAM is written for it.

**The stars** are where the BASIC ROM says: its bytes serve as a list of random numbers.

**Mistakes on the way.** With room for twelve nukes at a time, a rectangle of them stopped halfway. With room for forty it all went off at once, so a nuke now waits five frames before it lights the next. Every nuke in a row made the whole television flash; now there is one flash for a whole row, which is kinder to the eyes. And two lasers rubbed each other out: those that burn are now drawn last.

**After the first flight** the user found that the ship sometimes turned strangely. With an old key still down it changed its mind at every crossing and flew off in a zigzag; now the newest key counts. It also turns in steps of 45 degrees instead of all at once, and a mirrored sprite is moved one pixel, because its middle is at 7 and not at 7½. Everything goes about 18% faster.

**The music** became space disco at 150 beats a minute: a bass in octaves, a melody that slides and trembles, and a run over the chord. In the last two frames of every step the run plays the note of three steps ago, softly: an echo on a chip that has none.

**Checked:** `tools/test-xversion.js` loads the tape for real, tests the rules one by one and lets a robot clear all twelve levels. Hardly a frame is late: fewer than one in a hundred at worst.

## Chapter 29: Forge

The user asked for a Z80 assembler with an editor, on the Aurora itself. The first step was the editor and the assembler, the second the monitor, further down in this chapter.

**Memory.** Forge is 13 KB at &5000 (3.8 KB of that is the monitor), with its variables, line buffers and clipboard below &8C00. The text starts at &8C00, the labels go straight behind it, and the machine code goes to &E000 unless `ORG` says something else. The assembler never writes over the text or the labels: it stops with *"No room there"*.

**The text** is lines that end with 13. A run of spaces up to a multiple of eight is kept as one TAB, which makes a normal source about a third shorter. The line with the cursor lives in a buffer and is put back when you leave it, so a key costs the same in a short text as in a long one.

**The assembler** makes two passes and stops at the first mistake, with the cursor on that line. An operand becomes eight bytes: what kind it is, which register, a prefix for IX and IY, a displacement and a value. Thirty short routines turn those into instructions. Instructions are found through 32 chains and labels through 64. About 100 lines take a second.

**Saving, loading and running** go through a few lines of BASIC, as in Bandstand: Forge leaves a number and returns, BASIC does the work and calls back. So tape and disc both work and not a byte of the ROM had to change. BASIC also says that it got to the end. After an ESC or a bad tape, `GOTO 180` brings the text back, and Forge says that it did not work.

**Mistakes on the way**
- RETURN on the bottom line of the screen lost the rest of the line: scrolling used the same buffer. A robot found it after 69 keys.
- `JR PO` was accepted, and became something else.
- The first example waited for line 194, and IRIS only counts to 191. Then its bars trembled: the colour changed sometimes just before and sometimes just after a line began. A pause of a few microseconds put it always after.
- F3 was still down when a short program started, and *"any key stops it"* stopped it at once. Forge now waits until all keys are up.
- Forge had a loading screen, an anvil. The user took it out: a tool should simply be there quickly. It had also given trouble, because it scrolled away under the messages of the second file and the ROM missed a block.

**Checked:** `tools/test-forge.js` runs Forge on the emulated Z80. 1,018 instructions, a page of sums and a program with 500 labels give the same bytes as `tools/asm.js`, which built the ROM. Every message is tried. Four robots press 22,000 keys at random, and after every key the text, the cursor and the screen are compared with a simple editor in JavaScript. The tape is loaded for real, the three examples run, and a saved program is loaded and called from BASIC. `tools/test-disc.js` does the same from disc.

**The monitor** (CTRL+D) shows a program from the inside: all registers, with the ones that just changed in yellow, ten instructions with the names of the labels, and forty bytes of memory. SPACE does one step, N goes over a whole `CALL` or loop, T walks slowly, and G runs at full speed to the breakpoint. Registers and memory can be changed, and every question takes a sum with labels.

- *Back to text:* the instructions follow a pattern in their bits, so 24 groups of short templates are enough for all of them. In a template a capital is something to fill in: `ld P,N` is a register pair and a number.
- *One step:* the instruction is copied to a small buffer with a jump back behind it, all registers are loaded, and the real Z80 runs it. So the flags are always right. Jumps, calls and returns would not come back; those are done by hand. For a condition the monitor asks the Z80 itself, with a `JP` on the same condition.
- *Hands off the screen:* while stepping, an instruction that uses IRIS, the keyboard or the system port gets an empty port instead, which reads &FF. The monitor stays on the screen, and a program that waits for a line goes on at once. G uses the real ports.
- *The breakpoint* is a `CALL` of three bytes over the program, taken out again when it stops. So it must not stand just in front of a place that something jumps to: the program would land in the middle of the `CALL`. Stepping has no such limit; T and N compare addresses.

**Mistakes in the monitor**
- A prefix for IX in front of a jump does nothing on a Z80, but the monitor ran that jump in its buffer and got lost. Nobody writes that, but you meet it when you step through data. The test did.
- The memory did not fit: the monitor was 174 bytes too long, so everything behind it moved up, and the text has 3 KB less.
- After G, ESC had no address to go back to. Found by reading, before it could crash.

**Checked:** 2,620 instructions go back to text and through the assembler again to the same bytes. 33,000 single steps, with random registers and memory, give the same registers, flags and memory as the Z80 of the emulator. The page itself is tried key by key, with G through BASIC and the real loader.

## Chapter 30: The manual

The user wants a manual in two volumes: one for the beginner (what plugs in where, cassettes, discs, BASIC) and later a technical one, with machine code in Forge. Before the first page there had to be pictures and an address. The address was invented at first, until the user asked for a real old industrial building near the centre. There turned out to be an Albion Works in Ancoats.

`tools/manual-art.js` draws everything as SVG. The Aurora is one small 3D model with the keys of KEYBOARD.md, so the view from the front, the plan with numbers and the machine on the table always agree. The places of the sockets were not decided anywhere; they are now, in LORE.md.

**The book** is made by `tools/manual.js` from the text in `manual/text/`. A page is a real A5 page with holes for the ring binder, so what you see is what the printer makes. Nothing in it is a mock-up: every listing is typed into the emulated Aurora and run, the tool stops if the right words are not on the screen, and the pictures of the screen come from that same run. That already paid for itself: the first program in the book promised fifteen colours, and the picture showed fourteen. Number 1 is blue on blue. The book now says so.

**The look.** The first version had soft tints, gradients and razor-sharp screens. The user asked whether that was the style of 1984, and it was not: it was a web page dressed up as a book. Full colour was dear, so now only the cover has it. The inside is printed by `tools/press.js` in two inks, black and the blue-green of the Aurora. Every other colour becomes halftone dots, and the second plate lies a fraction of a millimetre off, as it always did. The screens are photographs of a television in black and white (a curved tube, picture lines, the window behind the camera), and the listings come from a matrix printer that uses the letters of our own ROM. On the screen the paper has yellowed; when you print the book the paper is left white. (The photographs are mixed with the paper by `mix-blend-mode`. On the screen that is fine, but in print it made the browser hang, so there it is off.)

**Chapters 2 and 3**, the keyboard and cassettes, were tried out before they were written, and the machine corrected the papers. KEYBOARD.md said that F1 to F5 type `LIST` and `RUN`, and BASIC.md promised an editor that walks over the screen. Neither is in the ROM, so the book teaches what does work: type the line again. The chapter told the reader to press ESC in Borealis and type `LIST`; the listing then ran straight across the northern lights and could not be read. Now it says to hold RESET, which clears the screen and keeps the program. `tools/manual.js` also has a cassette recorder: it loads Borealis from its own tape, checks that "about a minute" is true, and saves, verifies and lists the reader's program.

**Chapter 4** is the BASIC course, from a sum to a guessing game, in eleven steps that each use only what came before. It has no `GOTO`, because Mark would not have it. The text says that the game can always be won in seven turns, so the tool plays it by halving and stops if it takes more. The check of the pages had a hole: it measured before the photographs were loaded, and missed one that ran into the page number. It now waits for them, and also looks for listings that stick out into the margin.

**Chapter 5** is about colour and sound. It has the one thing the rest of the book goes without: two pages of plates in full colour, on whiter paper. They are printed as in 1984, with cyan, magenta, yellow and black, each with its own screen of dots at its own angle, so there are only sixteen colours in the file. The tool checks what the text promises: the colour of the sky at two heights, every note that reaches the sound chip, and the game. *Teatime* is a listing of one page in which sugar falls from the ceiling and you catch it in a cup. A robot has to catch at least ten lumps and must lose in the end. The tune is our own. The photographs are now developed by four workers at once.

**Chapters 6 and 7** finish Volume 1. Chapter 6 teaches how to look for a mistake, with a program of ours that says the average of 4, 5 and 6 is 3.75, and ends with a fault report to copy and post ("Was there tea?"). Chapter 7 is made by the machine: `tools/manual-words.js` holds every word and every message, and `tools/manual.js` compares the words with the table in the ROM, runs each example on a fresh Aurora and checks its answer, and provokes 26 of the 28 messages on purpose. If the ROM ever learns a new word, the book cannot be made until it is in there. References to pages are filled in by the tool.

**The supplement about the FD-1** is a leaflet for the ring binder, as if from the spring of 1985. `tools/manual-fd1.js` puts a drive in the slot of an emulated Aurora and does everything the text says at the real speed of the disc: format, save, choose, rename, move a program from cassette to disc, save a picture and get it back. The first draft had a menu that came back by itself, but a program that is loaded does not start: the text now says to type `RUN`.

**On the emulator's page** the button *Manual* opens the book in a tab of its own, so the machine keeps running and you can type from the page. The chapters and page numbers in the book are links on a screen; on paper you do not see the difference.

**Volume 1** is written as if in October 1984, so it does not know the FD-1 or Forge. Those get supplements, and Volume 2 has a coupon: Forge for £4.95.

**Volume 2: Under the Bonnet** is written as if in the autumn of 1985, with the violet end of the band as its second ink (`AURORA_SPOT` in `tools/press.js`). `tools/manual-two.js` loads Forge from its own disc, puts each program in the editor and presses F3 or CTRL+D, as a reader would. One program is really typed, to see that the indent does what the book says. The opening claim was measured: 960 stars take BASIC 6.3 seconds and machine code 0.017. The table of ticks is checked against the Z80 of the emulator. The ROM has no jump table and no room for one, so the book builds its own small routines instead, beginning with `place`.

**The book found a mistake in Forge.** In the monitor the name of the last label could be followed by letters of an older text (`STARTIRIS`), because it was drawn up to the first strange character and not up to its length. The tests always began with clean memory and never saw it. Now one of them fills the memory with rubbish first.

**Chapters 3 and 4** build a small library, `TOOLS`, that goes under every later program: `setup`, `reg` and `place`. On top of it come a brick wall, the same wall sliding, and a duck on the canal. The drawings on squared paper and the `DB` lines in the listings come from the same letters in `tools/manual-two-listings.js`, so they cannot differ. Long programs are printed in parts, and the tool puts the parts together before Forge gets them. The first wall had a crooked second column: IRIS was wiped, and an empty sprite table means 32 sprites at the top left, not none. That is now in the book, with the `&D0` that cures it.

**Chapters 5 and 6** go on with the duck of chapter 4 instead of starting afresh: he gets an evening sky, then a waltz and a splash. The reader changes three lines, then four; `tools/manual-two.js` makes the same changes in the same places, so the instructions are tested as well as the listings. The sky changes one paint pot at eleven lines. The new colour must be in the pot within the 96 T-states between two lines, so the routine writes a colour that was looked up at the bell before; the tool counts 76. For the music it keeps a log of everything the sound chip hears and compares every note, its pitch and its length with the score. The waltz is our own.

**Chapter 7** is a complete game, *Lamplighter*, in five steps. The reader begins with the main loop and a list of empty routines ("promises"), and takes a name off the list whenever that routine has been written, so there is something to run after every step. `tools/manual-two.js` builds all five in-between versions, puts each through Forge and plays it: walking, ladders, joystick, a lamp that lights its house, the wind, sheltering, winning and losing. The game has no letters, because letters are tiles that have to be drawn and typed: the sky is the clock, the coloured houses are the score of this evening, and the moons that of all of them. The tiles are typed once, as they look with light; the Z80 makes the dark ones through a table of sixteen colours. A lit lamp is stored as 16 and not as 1, because the lit tiles are sixteen further on. The robot, which only runs to the nearest dark lamp, gets four to seven moons. In the first version the dark houses were one blue surface; paint pot 3 became a darker blue for that. The whole text is on the Forge disc, written by the same tool, so it cannot differ from the book.

**Chapter 8** puts BASIC and machine code together: a search through the ROM (58.5 seconds in BASIC, 0.244 in machine code), a routine as `DATA` lines with a check sum, and a waltz that plays on while you type. For that last one the Z80 goes to `im 2` with a table of 257 equal bytes; our bell first calls the one in the ROM as if it were a subroutine, and plays only when `TIME` has moved on. It costs BASIC 0.8 percent. The test makes the `DATA` with the program from the book and compares them with the listing on the next page.

**Chapter 9** has the tables. `tools/manual-two-tables.js` does not contain a single timing: it assembles every instruction, runs it three thousand times on the emulated Z80 with random registers, and prints the length, the ticks and what became of the flags. Where a flag depends on something chance does not reach (the second set of registers, I, a sum of exactly zero) or on which no two books agree, it is filled in by hand. The table of all 256 codes also comes from the assembler, and the tool stops if there is a hole in it. The pins of the plugs were made up for this chapter and are now in SYSTEM.md.

**The wind of Lamplighter** went wrong and the user saw it: "strange things move across the screen". `random` used register B, and B held the speed of the wind. So it did not blow at 2 dots a picture but at any number, and jumped all over the street. The robot had not noticed, because it only looked at who won. Now a test follows the wind from picture to picture. A wind that really passes every lamp is also a harder one, so the evenings became longer (185 instead of 150), and the robot is back at four to seven moons.

## Chapter 31: DEV.md, for whoever builds the next thing

Everything somebody needs to write for the Aurora was there, spread over ten documents and thirty tools. `DEV.md` is the way in: which document answers which question, how to go from a source file to a tape, and the mistakes we made ourselves. It comes with an example that is as small as a complete program can be (`examples/kite.asm`, one sprite) and `tools/program.js`, which makes a tape of any source file, loads it from that tape into a fresh Aurora and takes a picture. Whoever cannot see the screen, such as Claude, can then still look at it.

With two volumes and a leaflet, the **Manual** button of the emulator became a menu, built like the one of the expansion slot.

## Chapter 32: Ledger, and a disc for the office

The user asked for a disc with business programs and suggested beginning with a spreadsheet. That is the right first one: in those years it was the reason to buy a computer at all. The disc is called Back Office.

**The maths** is that of BASIC. The ROM promises no fixed addresses, so `tools/ledger.js` copies the source of the library from `rom/float.asm` into the program, without the sines and the random numbers. If the ROM's maths is ever repaired, Ledger gets it with the next build.

**The memory.** A cell is a record of 12 bytes plus its text, and a table with 26 × 99 addresses says where each is. Formulas are kept as the text that was typed and read again at every sum. That takes about 15 ms each, but it costs no second form to keep in step, and inserting a row only has to rewrite text. There are no lists of which cell needs which: the program goes over the sheet until nothing is waiting any more. What is still waiting after a round without progress is going in a circle, and gets the word `LOOP`. A chain of 99 cells in the worst order takes 2.5 seconds; the household sheet takes under half a second.

**The screen** has 40 columns, so about four cells are in sight. Moving one line up or down copies what is already on the screen and draws one new row; a step takes three frames at most. Numbers that do not fit lose decimals first and become `####` only when there is nothing left to lose. A text runs on over empty neighbours.

**Testing.** JavaScript makes 1,500 formulas at random together with their answers. Three robots type, copy, wipe, insert and delete, and after each step the whole sheet is compared with a simple one in JavaScript. The robots found no mistake in the sums, but they did find one in the test: the simple sheet took the `E2` in `1E2` for a cell.

**What is left out:** sorting, undo, and pointing at a cell while typing a formula. The program ends 43 bytes below its variables, so any of these needs a new division of the memory. Printing came with the next chapter.

**Afterwards** the variables moved up by 512 bytes to make room for printing. The stack was measured first: the deepest formula still leaves over 500 bytes. There are now some 200 bytes free.

## Chapter 33: the DP-1, a printer you can see

The socket was on the back of the Aurora from the first drawing, and its two ports went nowhere. Now there is a printer on it. The code is in two halves. `printer.js` is the machine and knows no web page: a memory of 2,048 characters, a head that goes both ways, a paper motor, all counted in T-states. `paper.js` draws what the pins do. So the tests can hang the same printer on an Aurora without a browser, collect the dots, and read them back into letters by looking them up in the font.

**No printer means busy.** The port used to say "never busy", so letters vanished without a word. With nothing in the socket the line now stays high, as it would, and Ledger asks *"Is there a printer, and is it on?"*

**Ledger** prints with the code that draws the screen: the same routine fills a line of 80 characters instead of 40, and what the colours say is left out. A sheet that is wider goes on over the next pages. ESC stops Ledger, but the printer finishes what it has in its memory, as they did.

**The example** went wrong twice on things that BASIC.md already said: there is no `^`, and `REPEAT UNTIL` on one line needs a colon between the two. The hills in the picture were first worked out once for every line of dots, which took nearly three minutes; now once in all, and the page takes under one.

**On the page** the paper first pushed the television down to the size of a stamp, because the screen takes the room that is left. With the paper out it now keeps its size and the page scrolls.

## Chapter 34: Copperplate, or two ways to break a line

**The text** is one row of characters with a gap where the cursor is. A letter goes into the gap; walking carries letters across it. So typing takes as long at the top of thirty thousand letters as at the end. Bold, underlined and wide are single codes in the row, shown as a letter in a grey box, and they stop at the end of a paragraph, so a forgotten one cannot spoil the rest.

**The lines** are not kept anywhere. One routine walks along the text and says where a line must end. For the screen it counts 39 cells and the boxes; for the paper it counts what F2 says, without the boxes, and with wide letters as two. Everything on the paper comes from it: F5, the printer, the page numbers.

**While you type** only what changes is drawn. The line before the cursor is worked out again as well, because a word may fit there now. From there on it stops as soon as a line begins where it used to, apart from the letters that were added.

**What the tests found.** Four robots do 260 things each, and after each one the whole screen, letters and colours, is compared with a second version in JavaScript. They found a choice that kept its old colours when the cursor was already on the first line. A clock found worse: going up a screen drew all twenty steps in between and took over four seconds. Now it draws once, and takes about half a second.

**A line that is straight on the right** shares out the spaces with a small sum: add what is left over at every space, and give one away each time the total passes the number of spaces. The spaces in front of a paragraph do not count, or the line would be longer than the paper.

**On the disc** Ledger and Copperplate both called their machine code `PROGRAM`, so the second one loaded the first. The disc tool now gives each its own name, as it already did for the games.

**What it cannot do:** go back a step, though what you cut can be put down again; check spelling; and hyphenate. A single paragraph of tens of thousands of letters makes it slow. There are about 450 bytes free.

## Chapter 35: Pigeonhole, and letters for everybody

**Two rows of addresses.** The cards lie in the memory in the order in which they were written, one behind the other. A row of addresses says how they are sorted, and a second one which of them are in sight. A new card is put in its place in the first row; nothing else moves. A changed card is taken out and written again at the end, because it may be longer now. Everything the user sees, on the screen and on paper, goes by the second row, so *find* works for lists, labels and letters without another word.

**The order** is the one people expect: small and capital letters are the same, and digits count as numbers, so 9 comes before 10 and Flat 9 before Flat 10. Behind a point they go one by one, so that 4.5 is more than 4.45. Two cards with the same line stay in the order in which they were written.

**Sorting** 800 cards took over twelve seconds at first. Most of that went to letters that are the same in both, such as a street in every line, so those now take a short way; and the steps of the sort are always odd. It takes seven now, and only when a full box is loaded or sorted by another line.

**Letters for everybody** need no new word processor. Pigeonhole loads a text of Copperplate behind the cards, copies it once for every card in sight with the lines filled in and a new page in between, and saves the result as another text of Copperplate. A line with only `<Town>` on it goes away if there is no town. What it does not know stays as it was typed.

**What the tests found:** the names above the columns were missing because one flag was set too early. The other mistakes were in the second version in JavaScript that the first is compared with, which is also a use of a test: it makes you say twice what you mean.

**What it cannot do:** sort by two lines, and more than eight lines on a card. A letter is loaded behind the cards without knowing how long it is, so it should be a page or two, not a book. There are about 500 bytes free.

## Chapter 36: Wallchart, or every tile once

**The screen.** The picture modes of IRIS give either few colours or few dots. Tiles give both, as long as every tile is used only once: 22 by 15 of them make a sheet of 176 by 120 dots in which every dot has its own colour. The letters around it are tiles too, made from the font of the text screen, which has to move out of the way and come back afterwards.

**The memory** was the hard part. Ledger's way of walking about in a sheet came along, with its index of 5 KB. While a chart is on the screen nobody walks, so the numbers, the font and the lines for the printer lie on top of the index, and it is made again on the way back.

**The scale** starts at nought, always. The step is 1, 2 or 5 with noughts, the smallest that needs seven steps or fewer.

**The colours** were not picked by eye. A script tried the 64 colours of the Aurora in sets of eight and kept the set in which neighbours stay apart for people who see less red or green. Four of them are pale on white, so names and numbers are always black, and the lines have marks of different shapes. On paper every colour is a pattern.

**A pie** is drawn a line at a time: for every slice, the program works out where the two edges cross that line and fills what is between them. A small table of sines is all it needs.

**What the tests found, and did not.** Four robots draw charts and measure every bar and slice. They found that steps smaller than one were never tried, because of one wrong flag. But the letters were ruined after the second chart and all tests passed: they read the codes on the screen, not the dots. Only looking at a picture showed it. The tests now compare the font as well.

**What it cannot do:** more than four lines or 22 things, two scales, and changing numbers; that is what Ledger is for. There are about 300 bytes free.

## Chapter 37: Blaise, or Pascal in one breath

The request: a place to write Pascal, that fits the machine. Two questions came first: what does it make, and where does everything go?

**Machine code, in one pass.** Many small Pascals made a code of their own and then played it, which is short but slow. Blaise writes Z80 code while it reads. There is no second pass and no list of what has been read; the text goes by once, and jumps that are not known yet are filled in when they are.

**One place, used twice.** The names of the program grow down from the top of memory. When the program runs nobody needs them any more, so its variables get that same place. The text stays where it is, between the compiler and the code.

**Where did it go wrong?** A program that divides by 0 knows an address, not a line. A table of lines would cost memory all the time, for something that happens now and then. So Blaise compiles the text again, and stops as soon as the code reaches that address. The line it is at then is the answer.

**A small look back.** A sum puts its left side on the stack and works out the right side. If the right side turns out to be a number or a plain variable, the compiler goes back a few bytes and loads it straight into DE. That one trick saves a push and a pop in most of the sums there are.

**The ROM helps.** Letters, lines, circles and notes come from the ROM, so that a program prints and scrolls as BASIC does, for almost no bytes. It is the first program that does this. The addresses are looked up when Blaise is built, and a different ROM would need a different Blaise.

**What the tests found**
- `i + b`, a number plus a yes or no, was accepted: the check compared the left side with itself.
- A counter behind a large array was too far from IX to be used by `for`. The small variables of a procedure now get their room first.
- The garden took 107 seconds, nearly all of it sines. With one table of cosines it takes 17. The program is a better example for it.

It is 16.8 KB: 4.3 to run programs, about 4.9 for the editor and 7.4 for the compiler. Pointers, files and sets did not fit in the evening, nor in the memory; `PASCAL.md` says so.

## Chapter 38: A manual for everything, from two houses

The request: manuals for all products, from the right maker and in the right style. There are sixteen of them.

**Two kinds.** A game on cassette has an *inlay*: a strip of panels as wide as the box, with a front, the story, the keys and what everything is worth. The demonstration, Kaleidoscope and the service cartridge have a small card. A program you work with has a *booklet*, A5 like the manual: Forge, Blaise, Back Office (one for all four programs), Bandstand, and the DP-1.

**Two houses.** Albion prints a dark sky, five lines in the colours of the machine and plain letters; each product has a colour of its own, as each volume has. Manchester Magic prints Stanley's stage: curtains, bulbs, the name on playing cards, and what the game is about comes out of the hat. Ship Canal has no curtains, as on the screen. The texts differ as well. Albion explains; Manchester Magic begins with *"Ladies and gentlemen!"*. Whoever made it signs it.

**Real pictures.** The photographs are made by the test robots, which play the game until there is something to see. The covers of the games are in four colours, the booklets in black and one more, like the volumes.

**What is checked.** Every name behind `LOAD` on an inlay must be on the Games disc. The first version had five of them wrong: they were short names from the workshop. The listings of the booklets go through Forge, Blaise, BASIC and the printer before they are printed. The points and lives were read from the source of each game. A page that is too full is found by measuring it in a browser.

## Chapter 39: Night Shift

The request: a game of the kind of Arcadia, the user's own shooter for the web. Night Shift takes the general plan from it: waves, better weapons, bonus levels and big machines. The world, the figures, the levels and the music are its own: a cotton mill at night.

**Asleep on the wall.** IRIS shows four sprites on a line, and a wave wants forty enemies. The wall of the mill is the tile map and scrolls down for ever, so a rack of sleeping bobbins is simply painted on it, in the rows nobody sees yet. They move smoothly and cost nothing. One that wakes up is taken off the wall and becomes a sprite on the same spot. The thread you shoot is in the tiles too, so all sprites are left for what flies.

**A second map in a hole.** The score must stand still while the wall moves. It has a map of its own, two rows in the video memory between the tiles, and an empty list of sprites, so that nothing flies through it. The big machines hang in the rows of the wall above the screen; a second line interrupt cuts them out and gives them scroll registers of their own. That is how something of 176 by 80 dots swings from side to side.

**One black line.** At the edge of the bar four registers must change, and between two lines there is time for two. So the picture is switched off for one whole line. The line is black anyway.

**The clock is the difficulty.** Every level is half an hour of the night. The sky in the windows gets lighter, the loom rhythm goes from 126 to 167 beats, and the enemies get a second step now and then, more often every hour.

**What the tests found**
- The routine that adds points spoiled the number it was adding. Prizes and chains came out too low, and nothing looked wrong.
- The blinking of a new ship told the sprite routine that four sprites came first, when there were two.
- A robot with three lives gets somewhere between level 2 and 15; with ships for ever a night takes nearly seven minutes. No picture was late in some 160,000. Another check looks at every picture for things that jump, sprites that are missing and dirt in the bar.

It is 32.5 KB, of which more than half is drawings.

**A house of its own.** The game was Albion's for one evening. Then the user asked for a new company, and that made sense: nothing about it looks like Albion. *Loose Ends* of Oldham is a student, a weaver and a drummer. Their inlay is a card for the clock at the gate, in the typewriter letters of a mill office, and a cloth label with a loose thread is sewn into the corner of the loading screen. The woven name on the title page was already theirs.

## Chapter 40: Under Glass

The request: something in the spirit of a well-known game about flying with a pack on your back, as a showcase, by a company that wants to show something beautiful. We took the feeling of it, thrust and weight and a soft landing, and nothing else. The idea that made it a game of its own is one sentence: *the water that lifts you is the water that the flowers need.* So flying, watering, fighting and running out are all the same kettle.

**A pond for nothing.** IRIS adds the scroll register to the number of the line. If you take three off it for every line, the picture runs backwards at double speed: the house, upside down and half as high. There is no second picture anywhere, so whatever grows above also grows below. It takes two registers a line for 32 lines, in the 96 T-states between them, and those have to be the same ones every time. An interrupt comes when the instruction before it is finished, which can be 20 T-states late, or 40 when the program has just switched interrupts off. So the routine asks for a second interrupt and waits for that one in a `HALT`: then it is never more than four out. After that every turn of the loop is 224 T-states, one line. It costs an eighth of the machine.

**The edge hides the brush.** Twelve colours must get darker and bluer where the water begins. That takes three and a half lines, so there are eight lines of stone there, in the only four colours that stay the same.

**A sky of eleven colours in two pots.** The glass is a check of two colours. A line interrupt changes one of them, the next one the other, and every band is a mixture of two neighbours. The sky has nine lists, from noon to dark, and every six minutes one colour goes on to the next list, the ones near the ground first. So it is evening before you have seen it change. The test counted 27 colours in one picture.

**A flower is a quarter.** An open flower is four tiles, turned round three times. A stalk is one tile and its mirror. That leaves room for six kinds, and for the name in stained glass, which stands exactly where the pond can see it.

**What the tests found**
- The message *Everything is in bloom* changed a register while the last plant was being drawn, and the plant went on drawing itself through the whole memory. It only happened to those who won.
- Tile 0 was a piece of the gardener, so the empty places on the bar were full of hats.
- One test puts the pond next to the house and compares them dot for dot, 200 pictures long, also when the water is rough.
- With three hats the robot gets to room 4, 5 or 7 of the eight. With hats for ever it goes round twice in 13 minutes.

It is 25 KB, tape and all in two and a half minutes. There are 6 KB left, which has not happened for a while.

## Chapter 41: Astroman

After Under Glass came the wish for the plain thing: build a rocket, fill it up, fly away, like *Astroman*, the web game that Peter Negenborn wrote. So this is a version of his own game for the Aurora. The astronaut, the visitors, the planets, the hazards and the platforms are Astroman's; everything was drawn again for sixteen colours, and the tunes are new.

**What fits.** The web game has a screen of 960 dots and as many colours as it likes. Here a thing is 16 dots, and no more than four of them stand on one line. So the pieces of the rocket, on their platforms and on the pad, are tiles. They become sprites when they move: the one over his head, the one that falls, and all five at lift-off, when nothing else is in the picture. The moving platforms and the trip through the meteors stayed at home.

**A world without edges.** Places from left to right are words, in steps of 1/128 of a dot, and the picture begins at &1000. A sprite that is half outside on the left has the *early* bit of IRIS. So a thing slides out on the right and comes in on the left, and never just disappears.

**Mixed tiles.** Planets are large and platforms are everywhere, so they meet. The first version cut a square hole in the planet round every piece. Now the game mixes such a tile when it needs it: where the piece has the sky, it takes the dots of the planet. There are 50 places in video RAM for that. In the nebula, where platforms come and go, it remembers what was behind them.

**Five planets for the price of one.** Every planet is four colours, eleven colours of sky and one of two pictures. The ground, the hills and the platforms are the same tiles everywhere.

**What the tests found**
- A test left over from another routine made an invisible wall of every step. He could go up and down, but not to the left or the right.
- If he was hit with a tank in his arms, the tank fell down, and the list of visitors went on in the list of tanks. One robot out of three found that one.
- The first change of the platforms in the nebula put one back that had not gone yet, mixed with itself.
- The robots with three lives get to planet 1, 2 or 3. They are not clever: they fly straight at things. With lives for ever they passed all five planets and the mothership in ten minutes, and no picture was late.

**Louder, faster, further away.** The first music was friendly, and it had to be 1985 in space. So there are five new tunes, between 141 and 173 beats a minute: a bass in sixteenths that jumps octaves, a run that never stops, and drums that keep to the beat. The run floats slowly round its note, a dot of the period up and down, so that it rubs against the melody like a second synthesizer. The chip has three voices, so the drums borrow the bass for a few frames, and nobody misses it. Every tank of fuel makes the band a little faster. A test follows the bass and the melody of all five and compares them with the score.

**Less flute, more synthesizer.** That was too much whistling for the man who asked for it. A square wave high up sounds like a flute, whatever you play on it. So everything went down an octave, and the bass now uses the envelope of the chip. That is meant for one fade per note, but at sixteen steps for every wave of the tone it is a sawtooth. Its period is a sixteenth of that of the tone, and that never comes out exactly: the two drift apart a little, and that drift is the sound of 1985. After three frames the buzz closes and the plain tone is left, like a filter. The melodies are new as well: few notes, many of them half a tone from where you expect them, and each comes up out of nothing. The share of the sound above 900 Hz went from some 30 to some 12 per cent.

**A little harder.** One visitor more at the same time, they come sooner and fly faster, and the mothership takes 36 hits and shoots more often.

It is 31 KB, and the tape takes three minutes.

## Chapter 42: Tests for a board that does not exist yet

There is a plan for a real Aurora ([HARDWARE.md](HARDWARE.md)), and a new board needs something to say what is wrong with it. So the SC-1 got a second issue: the test card as before, and behind **T** the tests.

**The egg and the hen.** A cartridge is started by the BASIC ROM, which has cleared the RAM and used its stack by then. On a fresh board just that may be what does not work. So the same source makes two things: the cartridge, and a ROM for the socket of the BASIC ROM. Up to the point where RAM has proved itself, the program has no stack and no `CALL`: texts return through `IY`, and the memory test through `HL'`.

**A row of 255.** Memory gets a row of bytes that repeats after 255, not 256. A bit that is stuck shows up, and so does an address line that is loose, because two addresses that are really one never want the same byte. Then once more upside down. The bits that were wrong are the numbers of the chips. If all eight are wrong, it is no chip, and the screen says so.

**Behind its own back.** The 16 KB under the ROM cannot be seen while the ROM runs. The memory test has only relative jumps, so a copy in RAM tests that part.

**The 4164 that forgets.** The Z80 refreshes 128 rows. One make of 4164 wants 256. After four seconds in a loop of a few bytes, half of such a chip has not been refreshed; if all the wrong addresses are in that half, the screen names the cause. A warm chip forgets sooner than a cold one, so one good round proves little. Page 6 goes on all night, with its count in video RAM, because the test leaves nothing else alone.

**Boards with mistakes.** `tools/test-service.js` builds thirty of them: a dead IRIS, a video chip or a RAM chip with a stuck bit, loose address lines, no interrupts, an interrupt that never stops, a key that is stuck, and that 4164. Every one has to be found and called by its name.

**What it found in the emulator.** Registers of the sound chip could be read back only a frame after they had been written. Now at once, as on the real one.

**What it does not prove.** It has never seen a real board. Whether sprites and scrolling are right is for the test that compares IRIS with the emulator dot by dot.

## Chapter 43: IRIS in Verilog

The first real part of a real Aurora: the video chip, in Verilog, compared with the emulator dot by dot (`tools/test-iris.js`). Random memory in every mode, a processor that never rests, and scenes of six games of which every port access is played back at its own T-state.

**The sum that was wrong.** IRIS.md searched 32 sprites in 16 slots. A word holds one Y, not two, so it takes 32. It still fits, but not in one go: `OUTI` comes back after 16 T-states, and the search and the patterns take 52 slots. So every fourth slot belongs to the processor, whatever IRIS is doing.

**Sprite 31, alone.** One fault was left after the first full run, and only the noise showed it: one line in a whole picture. If the last sprite of the table is the only one on a line, its number is needed in the slot right after it was found, and it was not there yet. No game would have done that often enough to notice.

**Half the gates.** The first version worked and was three times too big for the chip in the story. The second does the same with half: less waiting, less copying, and latches for whatever only has to be remembered. Every trick is one that was known in 1984. The free bits of the registers went as well, and read as 0 now, in the emulator too. It is still more than the 3,500 gates that IRIS.md gave, which four sprites and a palette simply do not fit in. So the document gave way this time: 6,000 gates, and 64 pins in place of 40.

**What it does not prove.** A simulation has no noise, no bad solder and no FPGA. The chip still has to be fitted into a real part.

## Chapter 44: Eight more tunes, from Bach to the ring road

The Music disc had five tunes and now has thirteen (`tools/tunes.js`). Everything is either long out of copyright and arranged here anew, or made for this disc.

**The classics.** Bach's Toccata in D minor (the opening, and then the subject of the fugue with an answer; what the other voices do there is worked out for three voices and is not Bach's), his Prelude in C, the first part of Beethoven's *Fuer Elise*, and Pachelbel's Canon, which is played straight and then once more in the clothes of 1985.

**Our own.** *Turbo Lane* is a driving game that does not exist. *Sea Front* is easy listening, with a bossa beat and chords with a seventh. *Clockwork* is the clever one: groups of three over a beat of four, and tunes made to fit on top of each other. *Last Bus* is slow.

**Voices instead of chords.** The first five have a tune, a bass and strummed chords. That does not do for Bach, so `Score` takes three voices as long as you like and cuts them into patterns of 32 steps. Equal patterns are kept once.

**Their own instruments.** A tune brings its sixteen sounds with it, so a tune may swap the ones it does not use: an organ pipe, a pedal, a harpsichord, a piano, a synthesizer, vibes. The pedal is the buzzing envelope of the sound chip, the trick from Astroman.

**Checked** by playing every tune to its end on the emulator, and by looking for notes that rub on the beat. What was left are the sevenths that belong there. Nobody has listened yet; that is for the ears of the owner.

## Chapter 45: Three for the band

What people remember of *Hop It!* is one tune that comes back in other clothes. The Music disc now has three new ones made that way: *Duck Parade*, *Wellingtons* (with a skip in it) and *Saucepans*, which makes sixteen tunes in all.

In `tools/tunes.js` a tune is four lines of four bars with their chords, and the clothes are a table: whistle, march, pub piano, tiptoe, island, disco, gallop, music box, everybody at once. Each says who plays, what the bass does, where the chords fall and what is hit. `parade()` puts the two together, so a new variation is one line.

**Tiptoe** is the only one that touches the notes. The third and the sixth of the key go down, and every chord is changed for one that has those notes. **The pub piano** may not leave a long note alone: it adds the next note of the chord, but never above E6, where a square wave gets shrill.

The melodies are new. They were compared with that of *Hop It!*, and share no more than a few steps in a row.

## Chapter 46: And now?

*And Now?* is a game about making a game, so it had to be in BASIC, where `LIST` shows everything. The story is one loop with a number: at step 2 there is a coin, at 3 a score, at 4 sound, at 5 colour, at 6 the black block wakes up, at 7 it has a brother. The family on the sofa are four sprites that sit higher the better it gets.

BASIC is quick enough for one block, not for three. The first version asked every question in every round, and the player moved at half speed as soon as the chase began. Now the chase has a loop of its own, and **the black blocks take turns**: one moves in the even rounds, the other in the odd ones. The player moves in all of them. Positions of the chaser are in sixteenths of a dot, so its speed can go up in small steps.

The robot finds its way over a grid on which it is expensive to come near a black block. It plays the story to the end and reaches level 5 to 7 of the game. The first robot looked one step ahead and never got past level 1, which said more about the robot than about the game.

## Chapter 47: Low Tide

Everything on the Music disc has a tune and a beat. This has neither. A Bandstand song is a list of patterns, and a list repeats, so *Low Tide* is a program: sixty lines of BASIC that write straight into the sound chip with `OUT`.

- **Two voices breathe**: the volume is half a sine, each with its own pace, so they never line up. A voice only takes a new note while it is silent.
- **They are never quite in tune.** The second is a fifth, an octave or a twelfth above the first, plus one or two, and both wander slowly. The difference is what you hear as shimmer.
- **The third channel is shared** by the wind (noise that rises and falls) and the bells (the envelope generator, once down).

Sine is slow in BASIC, about a fifth of a second per round. For a game that is hopeless. Here it is the tempo. The test does not listen but reads the registers for three minutes: no volume may jump by more than one step, no note may change while it can be heard, and another start must give another evening.

## Chapter 48: Why it had to fail

By now the Aurora had more good software than its own history allowed: the story said it failed for want of games, and there was a shelf full of them. The two were put right together. The shelf stays, but it came a year late.

The rest came out of a talk about real machines. The cheap computers were loved for what they could not do, because that was what a fourteen-year-old could conquer. So the Aurora now fails for three reasons that hang together: too late, too dear and, worst of all, too good. In [LORE.md](LORE.md) the facts about the Amstrad CPC464 (announced in April 1984, in the shops in June, £359 with a colour monitor) were looked up, not remembered. Sources do not agree on the prices; the ones used are the suggested retail prices.

The story also leaves a machine behind that we could build: the **Dawn**, an Aurora with walls in it.

## Chapter 49: Ready, without a board

The main board now exists in Verilog, every chip with its worst delays, and it starts the real ROM. There was no Z80 in Verilog at hand, so the emulator writes down each bus cycle and a model of the Z80's pins plays them back; the board must answer with the same bytes. The results are in [HARDWARE.md](HARDWARE.md), chapter 10.

- **At first no mistake in the board was found.** All the faults on the way were in the test: an interrupt acknowledge one clock short, a keyboard without ghosting, an alarm in the sound chip that went off at the wrong edge.
- **The emulator is a hair early with interrupts.** A Z80 looks at `/INT` when the last clock of an instruction starts; the emulator also lets it see one that comes during that clock. So a real Aurora is sometimes one instruction later. The test accounts for it; the emulator was left alone.
- **Then the data books came out, and there were two.** An address multiplexer of 27 ns instead of 20 could put the column address behind `/CAS`; the simulation had missed it because there every chip was slow together. And the pull-ups on the data bus were too strong for the sound chip. A simulation knows only what you tell it.

## Chapter 50: The history as a page

The timeline in [LORE.md](LORE.md) was a list of launches. It is now told by month, and the empty years 1982 and 1983 have people in them. Real events stand between the invented ones, in italics, and were looked up. The numbers sold per year add up to the 35,000 that was there already.

`manual/history.html` tells the same story to somebody who has never heard of the Aurora. It uses the paper, the letters and the photographs of the manual, and every year has one of the five colours of the machine. It says at the end that none of it happened: the page may look like a museum, but it may not fool anybody.

Two snapshots in it are real photographs with a free licence, printed again as if in 1983: a wire-wrapped Z80 board as Ray's prototype, and an oscilloscope on which one line of a colour television picture was drawn (sync, burst, eight steps). There are no real people in them, on purpose, and the makers are named on the page.

The start-up screen got a story as well. It began as a counter that Ray had wired the wrong way round.

## Chapter 51: A magazine that nobody printed

The advertisements were only headlines in the lore. They needed something to stand in, so there is a magazine around them now: *The Spare Room*, with its own name, face and reporter. The real magazines of 1984 are left alone: a made-up article under a real title would be a forgery instead of a joke.

- **Two hands.** The magazine is cheap and cheerful: heavy slab letters, three narrow columns, mustard and brick red. Albion's own pages in it are the opposite: white space, one photograph, few words. That is how Harold wanted to stand out.
- **The four advertisements** follow the table in the lore: 1984 large, 1985 with a price, 1986 a quarter page, 1987 somebody else's.
- **The interview** knows less than the reader does. The Amstrad is under a tea towel, the scroll bug has not been found, and the cheaper Aurora gets a no.
- **The page** is one sheet of A4 that scales as a whole, like a scan. On a telephone it falls apart into one column. The people in the drawing are silhouettes.
- **Forty years in a box.** `tools/old-paper.py` computes two layers that lie over every page: yellow edges and spots are multiplied, folds and rubbed ink are screened, so they also show on black. The first try was so brown that it looked like a treasure map; a magazine in an attic is only yellow at the edges. It is Keith's copy, and he has written in it.

## Still to come

Four more harbours for Ship Canal, if there is room; there are about 1,100 bytes left, so they would have to come from the tape or the disc.


The screen editor. The ROM is full, so it goes to the Aurora Toolkit cartridge.

## Chapter 52: A hedgehog, a club and a front door

- **The hedgehog had to be real.** *The Spare Room* No. 8 prints a program of 93 lines, and `tools/hedgehog.js` types it in on an emulated Aurora, twice: once as it was meant and once as it was printed. The right version walks along the snow and eats his apple. The printed one differs in exactly one line, gives no error message, and is wrong. That was the hard part: most misprints simply stop with a message, and then the Aurora itself gives the answer away. The tool also checks that the page prints the same text, letter for letter.
- **He is drawn in his own DATA**, one figure for a dot, so that you see him in the listing before you have typed him in. That costs lines, but it is why people typed.
- **The Northern Light was really printed.** `tools/northernlight.js` sends the text to the DP-1 of the emulator and draws every dot that the pins strike, on paper with green bars. Only the title is by hand. The text is in the page as well, for whoever cannot see the picture.
- **The portraits** (`tools/portraits.py`) are 24 by 28 dots in the palette of 64, put together from hair, glasses, collars and one top hat. Nobody was drawn after a real person.
- **The front door** is `index.html`, which used to jump straight to the emulator. It shows everything there is as the thing itself, a cover or an advertisement, photographed from the pages by `tools/covers.py`. When a page changes, run that again, and then `tools/landing.py`.

## Chapter 53: The chip shop gets its own front

Hop It! and Chip Shop Panic shared the stage of Chapter 20: same curtains, same cards, same hat. The user found them too much alike, as with Ship Canal before. A house style that makes two games look like one game is a bad house style.

- **The title page is the shop from across the road**, on a Friday night: neon letters, a striped awning, a lit window and an open door. It is drawn in `tools/chipshop.js`. The machine code still uses `draw_stage` and `bulbs`, because those only copy a map and swap two tiles.
- **Nobody vanishes in the open.** The cook comes up from behind the tiled wall under the window. People come from behind the house next door and go in at the door, where the wall beside it covers them: tiles that lie over the sprites.
- **The loose letter.** The nine tiles of the N are together in video RAM, with a dark copy on the tape. They are exchanged four times in two and a half seconds, so it is a hesitation, not a flicker.
- **The night** is palette register 0 in dark blue. It goes back to black when the page is left, or the whole shop would be blue.
- **The inlay** has the same street on its front, and no stage.

## Chapter 54: The drawing starts the ROM

The main board is a schematic in KiCad now: the digital part, 188 parts on five sheets ([HARDWARE.md](HARDWARE.md), chapter 11).

- **Drawn by a program.** A list of pins can be read, compared and checked; a drawing made by hand can only be looked at. The price is that it is not a pretty drawing: names instead of long wires.
- **What is drawn is what is tested.** Chapter 49 proved a description of the board, and between that and a drawing lies every typing error. So KiCad's own netlist goes back into Verilog, pin by pin, and has to start the ROM again. Wires swapped on purpose show whether it would notice.
- **Drawing found something as well.** Counting what hangs on each pin showed that the Z80 could not pull `/RD` and `/WR` low for everybody. They have a buffer now.

## Chapter 55: The last one out

A text adventure, asked for by the user in one word. It is set in our own building, on the last night of the company.

- **The top of the screen is a picture, the rest is text.** MODE 3 has the colours, MODE 0 has the forty columns, and IRIS can change mode halfway. A line interrupt does that on line 69, every frame, with a palette of its own for the letters.
- **One picture, three lights.** Every place is drawn once. The lamps, the torch and the night are three palettes, so putting in a fuse changes the whole house and costs sixteen bytes. In the yard three registers belong to the windows: you can see from outside what you left on.
- **It did not fit.** Pictures, words and machine code came to seven kilobytes too much. Pictures are now unpacked into the RAM underneath the BASIC ROM. The interrupt puts the ROM back for a moment, because the keyboard is read by a routine in there.
- **The words are packed in pairs.** The two letters that come together most often get a code of their own, 128 times over. 20,946 letters became 11,353 bytes.
- **The story is data** (`tools/lastone-story.js`): a rule has a verb, two things, conditions and steps. The machine code knows nothing about kettles.
- **Kind to the reader.** No deaths, no dead ends, hints that know how far you are, and OOPS for the last line. Several sentences on a line are fine. Adventures of 1986 were seldom like that; Mark was tired of bad news.
- **Found by a robot** that types the whole walk of 60 lines: LIGHTS OFF was heard as the verb LIGHT, and GET IN THE VAN as TAKE. The first letters on the screen were nonsense, because the ROM keeps its font in seven bytes a letter and I had copied it as eight.

## Chapter 56: A program through the ear

Picture, sound and cassette are on the schematic now, and ngspice reads them from the same netlist ([HARDWARE.md](HARDWARE.md), chapters 6 and 11).

- **The test of a cassette input is a cassette.** Levels and corner frequencies say little. So the ROM saves a program, a simulated recorder spoils it, the drawn circuit listens, and the ROM has to load it again. That showed that the comparator was a little deaf: on a soft tape it missed the short sync pulse.
- **The simulator can be wrong too.** For a while a 5 V line reached 9 V and every edge came twice. That was the arithmetic, not the circuit. A fault only counts as found if the simulator itself did not stumble.
- **Parts that cannot be bought** decided more than taste. One coil and a trimmer replace a transformer that is gone, and the modulator hangs on a plug, because nobody knows which one will turn up.

## Chapter 57: Nine tables

A casino, asked for by the user with a list of games. The list became nine tables; crown and anchor, the old dice game of the Royal Navy, is the one nobody asked for.

- **A language for one program.** Nine sets of rules by hand in Z80 would be long, and wrong somewhere. *Penny* (`tools/penny.js`) has sixteen-bit numbers, rows of bytes and words, functions, `if` and `while`, and little else: no recursion, so every variable has a fixed address. The rules are in `tables.pen`. Screen, sound and arithmetic are ordinary assembly.
- **It was 1.7 KB too long.** Every fixed value in a call was fetched and put away separately. Now the values stand behind the `CALL`, and one small routine copies them. That saved more than two kilobytes and cost no table.
- **52 cards from few tiles.** IRIS can mirror a tile both ways, so the lower corner of a card is the upper one turned round. All cards, dice, squares and both alphabets take 249 tiles. The wheel, the signs in the room and the pier take turns in the rest.
- **The rules are written twice,** once in Penny and once in JavaScript by the tester. Thousands of hands go to both judges. Every roulette bet is counted over all 37 numbers: each gives back 36 for 37, as it should. Robots play each table, and after every hand the purse has to agree.
- **The house does not cheat.** The other players look only at their own cards and the open ones. The inlay said that Reg never bluffs and the Major cannot help himself, while all three were bluffing equally often. The game was changed, not the inlay.
- **Music:** a swing in triplets for the front door, with a walking bass and brushes made of noise; and a slow one for the room.

## Chapter 58: Lock-In

A British pub fruit machine, asked for by the user: reels that really move, that lift and tremble when they land, a game at the top, things to collect, HOLD, and light.

- **Three reels that move by the line.** IRIS scrolls the whole screen or nothing, and sprites would run out at four on a line. So a reel has two ways of moving. While it spins, eight lines a frame, the map does it with tiles that are already there: 4,649 T-states. When it lifts, lands or is nudged, its 32 tiles are drawn again for every frame, 1,024 bytes: 29,744 T-states. That is too much for three reels, but only one ever lifts or lands at a time, and it is done before the beam reaches the glass.
- **The shiver** is a list of eighteen numbers: past the mark, back over it, and less each time.
- **Light costs almost nothing.** Bulbs are three colours that change places, so the light runs along the string by itself. The paper behind the symbols is one colour of the palette, and a win changes that.
- **Honest odds.** Every stop is as likely as any other, and a step up the ladder succeeds as often as is fair for the prize. The reels alone give back 17%; the rest is in holding, nudging and the small games. The first version gave back 173%. Now a careful robot gets about 123% and a careless one about 110%, over some four thousand goes each. That is more than any real machine would, and it is meant to be: this is for fun, with play money.
- **Penny again.** The language made for Nine Tables did the rules here too, which is why there was time for the reels.
- **Found by looking and by robots:** all bulbs blinked together instead of running, the squares at the top ran into each other, and a robot threw no dart because it was waiting for a machine that was waiting for it.

## Chapter 59: Eighty-one switches

The keyboard board is drawn ([HARDWARE.md](HARDWARE.md), chapters 2 and 11), and the ROM types on it.

- **The cap is the truth.** A switch knows nothing but two wires, so a mistake in the matrix looks fine on paper. The test presses the switch that has a Q on it and asks the ROM what it got.
- **ESC gives no character.** The test first called it broken. So it types `10 GOTO 10` on the switches, runs it, and presses ESC.
- **Holding a whole column down is the slow case**: every row in it hangs on the same pull-up. It still fits, with 0.2 µs to spare.

## Chapter 60: Sockets that exist

Every socket on the boards now has a type, and holes from the maker's drawing ([HARDWARE.md](HARDWARE.md), chapter 12).

- **A schematic does not know what can be bought.** The 3-pin DIN socket is discontinued. HI-FI gets the 5-pin one, which takes the same plug.
- **The expansion slot got a key.** Turned round, a card would get +12 V on its clock and +5 V on CLKIN. One slot of 1.07 mm in the board prevents that, for a card whose socket has the key.
- **The drawing of the printer socket has no pin numbers.** The numbers came from elsewhere, and one step of the reasoning is ours, so it is on the list of things to measure.

## Chapter 61: Invader Overdrive

The first game here that began as a web game of our own (`spacexxxl`). Name, waves, finales, bosses and jokes came along. The invaders and bosses were drawn again, and the music is new.

- **Not everything is a sprite.** IRIS shows four on a line, and a wave has forty invaders. So the ranks, the flood and the rain are tiles, made ready in four shifted places: 24 tiles for each kind and direction. Divers, bombs, gifts and the ship are sprites. When an invader leaves the ranks it changes from one into the other, and back when it comes home.
- **The ranks walk one after the other,** the lowest first, two in each picture. That spreads the work, and it looks like a march.
- **The boss glides by the scroll register.** Two line interrupts give lines 16 to 79 their own HSCROLL. The boss itself never moves in the map, and costs nothing.
- **Measure first.** The first version was late in a quarter of the pictures. The profile gave one culprit: twelve bullets each looking at sixteen sprites, 12,000 T-states. Now there is a short list of what can be hit, and a bullet looks at the sprites in one picture and at the rain in the next. It moves 8 lines and they are 16 high, so nothing slips through; the test fires at 24 different places to be sure. With every weapon at once in wave 9, at most 7% of the pictures are late, and on other waves 4% or fewer.
- **An empty list is not a hit.** That short list brought a bug along. With nobody in the picture the routine came back with the carry still set, and carry means hit: so in an empty sky every bullet vanished at once. The tests always had something to shoot at. The user saw it in the first evening. Now a robot fires into nothing as well.
- **The music listens.** The rules work out the stress twice a second or so: the wave, how few are left, the chain, a finale. Bass, drums, chords, tune, cymbals, and from 137 to 180 beats a minute. After losing a ship it falls back to half, so there is something to build up again.
- **What rains stops at the roofs.** A tile has no see-through colour, and the first rain punched black holes in the houses. The town became lower, the moon went, and now they burst on the roofs.
- The town does not scroll in layers, as it does on the web. With swarms made of tiles there is only one map.

## Chapter 62: One minute

The website had two manuals, twenty booklets and no answer to the first question of every visitor: how do I start a game? So there is a quick start now.

- **It was played before it was written.** Every step was done in the browser first. The very first command failed: `load` in small letters is a Mistake, and a PC usually has Caps Lock off. That is now the first thing on the page, before any button.
- **Fast loading has a place of its own.** Real speed is a memory, and it is nice two or three times. The page says so, and then says which button to press: Hop It! is in after six seconds instead of two minutes and twenty.
- **Six games, not twenty-seven tapes.** Somebody who has just arrived wants a recommendation, not a catalogue.

## Chapter 63: Every part in its place

The main board has a shape, places and tracks ([HARDWARE.md](HARDWARE.md), chapter 13).

- **The case decides, not the circuit.** The mains part needs its own corner, so the board is an L. Under the front keys there is hardly any height, so only flat parts go there.
- **A finished board was thrown away.** The first one was fully connected, but two cables of the FPGA board would have been 20 cm, twice what is allowed. Now the length of the cables is a rule for the placement.
- **The router does not know everything.** It passed the key slot between the fingers too closely, and made some tracks too thin. The design rules of KiCad found both.
- **The supply that was chosen does not fit.** That could only come out here, and it is still open.

## Chapter 64: The keys get a board

The keyboard board has its tracks ([HARDWARE.md](HARDWARE.md), chapter 14). It took the router seven seconds, against more than five minutes for the main board.

- **Two boards that each fit can still collide.** The front joystick socket would have touched the keyboard board. It came out by laying the sums of both side by side, and gave the board a step in its edge.
- **The plug first opened to the front**, into the board. A position on paper says nothing about a direction.
- **Copies need numbers of their own.** KiCad blamed the AURORA key for a mistake at CAPS, because copied parts shared their inner numbers. The main board had the same fault and was made again, with the same tracks.

## Chapter 65: A pen for the mouse

Aurora Studio had been in the box since the first version of the lore, and nobody had ever made it. Its light pen had ports but no pen.

- **The picture is kept twice**, on the screen and in memory. The memory copy is the real one. So the panel may cover the picture, the magnifying glass can show a piece of it, and undo is a third copy that changes places with it.
- **Two languages.** Dots, lines of dots and filling are in assembly. The tools, the panel and the keys are in Penny, where a mistake is easier to see. Together 14 KB.
- **Filling took seventeen seconds** for a whole sheet. Every dot went to memory and to the screen by itself, and a map kept what had been done. Now a row goes to the screen in one piece, and with a single colour the map is not needed: what is done has the new colour. Nine seconds.
- **The list of corners is finite.** A sheet of loose dots has more corners than it holds. Then a hole is left, and the booklet says so.
- **The end of a stroke was missing.** A quick hand lifts the pen before the line has caught up. The pen now remembers where the tip came down and where it left the glass, until somebody has read it.
- **A picture is a program.** The file starts with 60 bytes that set the colours and copy the picture, so it needs no explanation in BASIC: load it, call it.
- **The robot had no patience.** Several tests failed because the program was still drawing when the next key came. The robot now waits until the program asks for a new frame.

The history got its missing people at the same time: the small software houses, Brenda and her card in the post office window, and a year 1987 in which something happens. The last Aurora got a place too, chosen by the owner of the project: behind a wall in a television studio, and still on. She could be moved without switching her off because the slot carries 5 and 12 volts. The machine was specified long before the story needed it.

## Chapter 66: What the wall socket has to give

The supply is chosen, on paper ([HARDWARE.md](HARDWARE.md), chapter 8).

- **"On the high side" was not.** The old estimate of 2.9 A came out about right as a realistic worst case, by luck: the logic was guessed too low and the FPGA board too high.
- **One module on the mains, not two.** The 12 V is made from the 5 V.
- **The module fits only if the POWER switch moves up**, which is a matter of looks, so it waits for a decision.

## Chapter 67: The switch moves up

The user agreed: POWER is now 15 mm higher on the back, with its rocker lying down. The drawing, the manual and LORE.md follow. Behind it there is room for the supply board ([HARDWARE.md](HARDWARE.md), chapter 15).

- **The third board has the least on it and asks for the most care.** It has a check of its own that measures the distance between the mains and the rest on the copper itself.
- **A module that protects itself is not enough.** It steps in at 7.5 V or later, and old TTL stands 7. So there is a cut-off of our own at about 6 V.
- **It stays unproven until somebody qualified has looked at it.** The documents say so in every place where it matters.

## Chapter 68: Checking the real world

The timeline has lines in italics for the world outside. In December 2026 they were looked up one by one, and the sources went into a table at the end of LORE.md. No date of the real world turned out to be wrong. One of ours was: Ray, born in 1947, was "over eighty" in 2025. He was seventy-eight. The search gave more than it corrected:

- **Ferranti made the chip in the Spectrum.** Tom worked at Ferranti, so the colours he could not look at came from his own firm. That scene was lying ready in two facts we already had.
- **The BBC let a computer draw its weather map in February 1985.** We had sold Auroras to regional studios for their weather maps that summer, without knowing why they would want them just then.
- **The Enterprise** was a real British machine with two chips of its own, a year late, and gone by the end of 1986. The Aurora is less of an invention than we thought.
- **The boom ended in the weeks after the big order was turned down.** Whether Tom's refusal was a mistake is an open question, and the owner of the project decided that the story leaves it open. The dates are there for anyone who wants to do the sum.

After that the history is being walked through from the beginning, a few years at a time: look up what really happened, see what it does to our people, and write only what follows from both. **Round one, 1946 to 1982:** the shop window of 1951, the paintbox, the green that was in tolerance, the battery of 1972 and a card on a notice board. The battery explains how Ray could move an Aurora without switching her off in 2025. That trick was written first and got its reason afterwards.

**Round two, 1983:** Neil and his carrier bag, the gentlemen from Leeds, and the Christmas they missed. Pennine Ventures used to be five people who wanted to get rich quick; the Budget of 1983 gave them a reason to look at a mill in Ancoats at all. The Electron, stuck behind its own custom chip, is a warning that Tom hears and does not understand.

**Round three, 1984:** two rows of strokes on an envelope, a window in Oldham, and the four days in November, which had been one sentence. The scroll bug in the story is the one in the emulator: fine scroll 7, the 33rd tile, the right eight pixels.

**The fire** was the idea of the owner of the project: a filthy old building, trouble with the landlord about the electricity, and a small fire in which papers were lost. It turned out to be useful as well. It explains why the lore has always said *about* 35,000, and why nobody can look up what was said about the big order. The date is a year to the day before the end.

**Round four, 1985:** the meeting about the big order, told by people who each remember something else, because the minutes burned; Ray alone in his garage; Harold's letters about the hundred pounds; the weather in Kendal; and Neil at the Atari ST. The joke about the two greys is arithmetic: two bits per colour leave two steps between black and white. The sticker that Samina Yusuf finds in 2025 is put on here.

**Three times round, 1986 to now and back again.** First forward to the present: the accountant and the scrapbook, the last Friday, Tom as a teacher, Winter Hill, Harold's wallet, the end of analogue television. Then again from the beginning, with more facts, and once more for the gaps.

- **The best fact of all** was waiting at the end. On 10 May 2024 the northern lights really stood over Manchester. Tom had been dead for seven years, but Ray could look, and give the answer to a quarrel of 1967.
- **A fact that could have spoiled the story**: did the current in Kendal really never fail between 1991 and 2025? In December 2015 the town was flooded and Lancaster went dark for days. The substation in Kendal held. That there was never any other cut in thirty-four years we have not been able to check; that is the one thing the story asks you to believe.
- **BASICODE** came from the Netherlands, which is where this project comes from too. An Aurora on a Dutch television would have had a picture and no sound, because the sound sits at 5.5 MHz there and at 6.0 in Britain. The speaker in the case saves it. BASICODE for the Aurora was only a story when this was written; the next chapter puts that right.

## Chapter 69: Programs out of the wireless

Kevin's translator existed only in the lore. Now it is on tape, and an Aurora can read BASICODE from its cassette socket. ([BASICODE.md](BASICODE.md))

**Small letters.** Aurora BASIC only knows its own words in capitals. So the reader turns every name into small letters, and `IN$`, `HO` or `VE` can never be mistaken for a word of ours. That took one decision from 1983 and saved a table of exceptions.

**The ROM types it in.** The reader does not build program lines itself. It writes a line into the ROM's own line buffer and calls the same routine that runs when you press RETURN. The subroutines of BASICODE are lines 20 to 962 of the loader. They stay, so the result is an ordinary program that needs no reader any more.

**Powers.** BASICODE has `^` and we have not. `a^b` becomes `FN power(a,b)`, and that means going back through what has been written to find where `a` began. `a^2` becomes a multiplication, because `EXP(2*LOG(3))` is not quite 9.

**The eighth bit.** The sources do not agree whether it counts in the checksum. The reader compares seven, and has no opinion.

**The sound** is measured from edge to edge, as the ROM does. The tests play it too fast, too slow, with wow, hum and hiss, upside down and at the sampling rate of a small MP3. We have had no recording of the real broadcasts to try.

**What the tests found:** a subroutine that used a variable before it had a value; a file of a tape with nothing in it, because the leader was taken for the end; and one test that was itself wrong, and drew canal houses for three minutes without noticing that they were finished.

**The two programs** are ours, by Wim of Zwolle. Everything else in BASICODE belongs to the people who wrote it, and none of it is here.

## Chapter 70: The boy in the next room

The history was complete, and it was told from inside the mill. The owner of the project wanted it once more, from outside: by a fan whose father had bought a *real* computer, as a status symbol, and never used it, and whose life went another way because it stood there. ([manual/fathers-computer.html](manual/fathers-computer.html))

**He was already there.** The Northern Light No. 1 has had a small advertisement since it was made: *"HAVE an Aurora. Do not want to swap it. Only wanted to say so. J. S., Halifax."* So he became Jonathan Sugden, of Halifax.

**What can he know?** Only what a member of the club could have heard: from Ray in 2019, from the paper, from the machine. Thoughts that nobody ever spoke are left out. What he cannot know he leaves open, such as who the man in the raincoat was, and whether Tom was right about the big order.

**The train is real.** A boy of twelve had to be able to find the scroll bug in BASIC, so the program was written first and the story after it. It runs on both revisions of IRIS. The two photographs differ in the last eight dots on the right, one frame in eight, and `tools/train.js` checks that.

**One question holds it together.** Tom writes: *I should be interested to know what you were scrolling.* The answer is the last line of the page, forty-one years late.

**The headings** are in the letters of the ROM. The font is packed: the eighth row of every letter hides in the spare bits of the first three. The first version of the page did not know that, and every *y* had a crumb next to it.

## Chapter 71: Copy and paste

There was a listing on a web page and no way to get it into the machine but typing. That is how it was in 1984, and it is fun once.

**The keys, not the memory.** The quick way would be to put the program straight into RAM. Instead the emulator presses the keys, so the Aurora does the work: she reads the line, finds the words and gives her own *Mistake*. It also works for INPUT. Programs with keyboard code of their own, such as Forge and Blaise, should take it too, but that has not been tried yet.

**The Aurora sets the pace.** A key counts after two scans, and a long line takes time to store. The typist watches the keyboard buffer and waits after RETURN until it is empty. *And Now?*, 13,389 characters, arrives without one wrong byte. It would be twenty-seven minutes of typing at the real speed.

**The other way** is a small LIST in JavaScript that takes its words from the ROM. The test takes a program out, types it in again and compares the bytes.

**Two owners of Ctrl+C.** Copperplate and Ledger use it themselves. So it belongs to the PC only when BASIC says Ready.

## Chapter 72: Paper before copper

The boards can be printed at true size, and the metal plate for the keys is drawn ([HARDWARE.md](HARDWARE.md), chapters 16 and 17).

- **Paper costs nothing, a board does.** The list on the first sheet starts with what was only worked out and never measured.
- **The plate and the board come from the same list of keys**, and a script holds them against each other.
- **The stabilisers are the weak spot.** Their openings are second-hand knowledge, so a small test piece comes before the whole plate.

## Chapter 73: Ready to order, and not ordering

The files for the board factory and the list of parts are there ([HARDWARE.md](HARDWARE.md), chapter 18).

- **A shop found a mistake that no test could.** Looking for the delay line showed it has ten taps, where the schematic drew five. The simulation used the same wrong picture. The two taps in use happen to sit on the same pins.
- **The zips are read back.** The number of holes and the outline must be those of the board.
- **RESET moved 23 mm forward.** The mains inlet sat right behind it. The volume wheel had to move along, 12.5 mm: on a side that is full, nothing moves alone.
- **A file that is ready looks like permission.** So the same chapter says what must happen first.

## Chapter 74: EDIT, and a fourth look at a full ROM

*"Can you edit a line?"* No. You typed it again. The specification had promised a screen editor, and there were 4 bytes left.

**Where 163 bytes were found.** Nothing was given up but one message.

| | Bytes |
|---|---|
| The table of shifted keys: its letters were never read, so *Ready*, two numbers and the mixer bits live there now, and the number pad is out of it. Also gone: the message `Not in this ROM` | about 75 |
| A text between quotes was read by two equal routines | 26 |
| One adder for `*` and `/` | 13 |
| 10 and 1E8 stood in the ROM twice | 10 |
| One way to set register 0 of IRIS, and one way to say true, false and "a pair of numbers" | 37 |

**What was not done.** The words can be packed in 6 bits a letter. By the sums that would save some 85 bytes and cost a quarter of a second for every line with commands in it. Mark's team would have said no.

**How it works.** `EDIT` lets `LIST` write into the line buffer instead of on the screen, and then reads a line as always, with a text in it already. So the cursor keys work everywhere: at *Ready*, in `AUTO` and in `INPUT`. The rest of the line is printed again after every change, and the cursor walks back over it, also from one row to the row above.

**The place of a word.** `KEY` looked free, because `KEY 1,"RUN"` had never been made. But `KEY(n)` is in half the games. `MERGE` really did nothing, so its token is now `EDIT`.

**Eight programs had to be made again**: BASICODE, Blaise, Studio, *Lock-In*, *Nine Tables* and *The Last One Out* use addresses in the ROM, and Ledger, Wallchart and Blaise take its sums with them. On a real machine this could not have been done after June 1984.

**Checked:** 64 new tests in `tools/test-edit.js`. Lines and strings are as fast as before; long sums are 4% slower, for the shared adder. The picture after editing is compared with the picture of the finished line, in all four modes, and a robot edited 25 lines with random keys. `RENUM` was written as a trial: 195 bytes more. There are 5.

## Chapter 75: It can't do that

The user had *"one more silly idea"*: a demo, by people who make a computer do more than its designer thought possible. Honestly dated: 2023, made on fast computers with a cross assembler. The user also named the crew: **Roarrr!!**

**First the emulator had to become honest.** IRIS.md says that a new colour shows *at once*. The emulator drew whole lines, so a colour changed in the middle of a line came a line late. Now `Iris.beam()` repaints the rest of the line from that dot on, and the left border belongs to the end of the line before it. Twelve games were compared dot by dot, old against new. Eleven stayed the same, but for one or two frames. *Hop It!* changed its border 10 T-states too late on six lines; there the border now goes before the scroll.

**Three parts, three gaps in the rules.**

| Part | The trick | What it costs |
|---|---|---|
| Plasma | Nine palette registers are nine columns, and the tiles mix the dots between them. Every four lines all nine are written *behind the beam*: after the last dot in the old colour, before the first in the new. 36 colours besides the letters | 36 T-states a register, and a window of about 20 T-states for the whole row |
| Towers | One map of 256 lines holds a square tower in 256 positions. A new vertical scroll on every line picks one. With a sideways scroll and a colour that is three registers in the 96 T-states between two lines | 224 T-states a line, counted, with the interrupts off |
| Tunnel | A tile is a pair of blocks, and 256 tiles are all pairs of 16 colours: the map becomes a picture of 64 × 40 blocks. The scroll goes four lines further every four lines, so a tile of eight lines shows only four | 90 T-states for two blocks; 25 pictures a second |

**What the big computer does.** The tower is mirrored up and down as well, so 256 positions take 145 tiles instead of 384. The distance and angle of every block in the tunnel come from a table. Only the adding is left for the Z80.

**What went wrong.**
- The tunnel needed 2 % more time than there is in two frames, and so took three. `INC L` instead of `INC HL` (three rows of the table to a page) and an interrupt without a table saved it.
- The towers lost every second picture: the loop ended a hair after line 192, and the `HALT` waited for an interrupt that had been.
- The plasma's first column was written 12 T-states too early. Nobody saw it; the test did.

**Checked** with `tools/test-cantdo.js` on both revisions of IRIS: no dot of the plasma has the colour of another row, every line of the towers takes 224 T-states, the tunnel shows a new picture every second frame, and ESC leads back to BASIC.

Music, a solid and one long run came next: chapter 76.

## Chapter 76: Music and a solid

*"Music and 3D."* And while that was being made: *"in the moving text, over the pictures, also explain how it was made?"*

**Room.** The demo did not fit any more. Behind the ROM lie 16 KB of RAM that BASIC cannot use. The demo switches the ROM off and puts its tables, the music and a drawing buffer there; ESC puts the ROM back. Pictures are packed now: a piece that is in the video RAM already is only pointed at. That saves 11 KB, without a buffer to unpack in.

**Music.** An own tune in D minor, 64 bars, two minutes. The tunnel had four lines of time left for each picture, so the player may hardly think. The big computer works out every frame and cuts the tune in rows of six frames; only 253 of the 3,072 rows are different. It takes 6.8 KB. The music leads: each part has sixteen bars, and the solid lands on the beat.

**The solid.** A cuboctahedron: six squares, eight triangles. How it turns comes from a table of 256 positions. The rest is done live, 25 times a second:

| Step | T-states a picture |
|---|---|
| Empty the buffer, with `PUSH` | 11,200 |
| Twelve corners with perspective. `x*f` is the difference of two squares from a table | 4,400 |
| Which faces, how much light, the sides | 16,000 |
| Fill, with a jump into a row of `LD (DE),A` | 46,000 |
| To IRIS, as sixteen sprites of double size | 31,300 |

Two pictures of the television have 139,776. Interrupts, music and the sprite table take most of what is left.

**The floor** costs one register per row of squares. There are two floors in the map, each the mirror of the other, and `VSCROLL` jumps between them. The sunset is colour 0, changed behind the picture, so it runs on into the border.

**What went wrong.**
- At first a picture took three frames. The place to jump in when filling is simply *end - right + left*; that saved 90 T-states a line. The solid also went from 28 to 25 dots, so the corners of the square need not be copied.
- The tables loaded from tape at address 0, but the FD-1 refuses everything below `&4000`, and rightly so. Only trying it with the disc showed that. And the drive uses the RAM behind the ROM up to `&1DFF` itself, while the demo fills nearly all the rest. So the top of the tables goes behind the ROM at once, and the bottom 7.5 KB waits in the video RAM until everything is loaded.
- One line of sky trembled in the border, a few times in fourteen seconds. No eye had seen it; the test had. Choosing an address in IRIS must not be interrupted, and that held up the next colour. Now the tiles lie in such an order that one address is enough, chosen while the picture is off.
- The plasma has no room for all the letters, so it only gets those of its own text.

**The moving text** says how each part works, and that it was made on a modern laptop, with a cross assembler and tools in JavaScript. In the last part it goes behind the solid.

**Checked** in `tools/test-cantdo.js`, on both revisions: 25 pictures a second for 14 seconds, no holes in 700 drawings, a border that never changes, and two minutes without a hand in which the music does not miss a frame.

## Chapter 77: A film from a floppy

*"Can you make another demo, even madder? A year later? With a lot of precalculated data for extreme graphics?"*

**The idea.** Precalculated data needs room, and the Aurora has 64 KB. A disc has 720. So: never load it. Play it from the disc while it turns, picture and sound, without a buffer.

**The sum.** The FD-1 turns five times a second and gives a byte every 112 T-states. That is 23 KB a second at best, and a full picture of tiles is 24 KB. For twelve pictures a second there are four sectors each, 2 KB. The rest is packing.

**Never miss a turn.** A step of the head takes 6 ms, and then it trembles for 15. Nine sectors a turn leave 22 ms each, so every track begins one sector further than the one before. Once round the film takes 33.08 seconds, and no turn is lost.

**How a picture is packed.** Two maps, and some 440 tiles that they share. For every picture the tool looks for the new tiles that help most, and lets every cell choose the best tile that is there, also in a mirror. Then the interrupt changes maps. Tiles of two colours are sent as one bit a dot, and here is the trick: unpacking a row takes longer than one byte, so every second byte is a **rider**. It is only put in a buffer, costs no thinking, and carries the changes of the map. They are put in place in the gap before the next sector.

**The music** is on the disc too: the values for the sound chip, between the pictures, at most 37 ms late.

**What went wrong.**
- The first films were a mess of loose blocks. The cause was dithering: a pattern of dots is a new tile everywhere, and it does not match its own mirror. Without it, and with sixteen colours chosen by hand for each scene, everything became calm.
- The riders were fetched 14 T-states too late. That went well, until the interrupt that changes the picture came in between; then a byte was gone and the rest of the shot was rubbish. Now each is taken in the middle of a row.
- The fifteen tiles of one colour got the wrong two colours. The sky was full of bricks.
- The words were unreadable, because a wrong letter is a small fault to a computer. In the lowest rows a fault now counts eight times. The picture became wide screen, which also saves a quarter of the bytes.
- After ESC the player waited for a sector that had already come, for ever. The test found it.

**The scenes** are our own: a town on a circuit board, quicksilver, a spinning room, and the beast of Roarrr!!. They are worked out ray by ray on the big computer; the Aurora only shows them. That is said openly.

**Checked** in `tools/test-stillcant.js`, on both revisions. A second unpacker, written separately, reads the disc, and after every one of 1,552 sectors the 16 KB of video memory must be the same. No byte late, no sector missed. ESC gives BASIC back with silence, and a SAVE does not touch the film. The catalogue calls the film 65,535 bytes long: the FD-1 cannot count further.

## Chapter 78: Who made them, who mended them, and one green

*"OK, the history."* A fourth walk through it, this time looking for what was missing. The years themselves were full. Three things were not there at all.

**Who put 35,000 computers together?** Nobody had been told. Looked up: the Spectrum was built at Timex in Dundee, and most of the hands were women's. So there is a long table now, with eight women and four men who used to make raincoats, and Rita Cassidy, who finds six minutes in Tom's eleven pages. Their marks are inside the lid, in chalk. The sum had to fit: 17,000 in 1985 is some seventy a day. And so did the plugs. Mr. Grimshaw counted a hundred and fourteen, so eighty machines on test could not each have one; they are fed through the expansion slot, a trick that Ray knew already.

**What did Tom's father say?** He had sold and mended things all his life, and asks the only question that matters about a custom chip: who opens it? That also explains something. The specification of IRIS is unusually complete, and now we know whom it was written for.

**How did Tom die?** That was one line. The British Geological Survey had the rest: on the night of 7 September 2017 the northern lights stood over the whole country, sixty years after the September in which Tom had seen them as a boy, and school computers of the kind that Neil had sent him measured it. He sees a piece as big as a tea tray, and writes down what is wrong with the green. The Aurora has two bits for each colour, so he is right.

**Kept as it was:** Tom never knew of the Dawn, and the order for 20,000 is still refused without an excuse. Two of the new facts have sources that do not agree or were not looked up (the month of the millionth Spectrum, the clouds over Salford), and the lore says so.

**Then the user asked for the one marked T.A.** It had been lying in the lore for weeks. In 1993 a boy brings an Aurora from a jumble sale to Tom's class; Tom takes the lid off, looks for a while, and says something odd about money. That was written long before there was any chalk. Now we know what he was looking at. Nothing had to be changed to make it fit, which is the best kind of find.

## Chapter 79: Taken apart

*"Exploded views, are those possible too?"* They are, and there was more to draw from than for any picture before it: the boards exist. `tools/manual-inside.js` reads the places of the chips, the sockets and the 81 switches from the files the factory would get, and draws them in the ink of the manual.

- **One thing is not as on our boards.** The real main board has an FPGA board and four level shifters where IRIS would be. The manual is of 1984, so the picture shows IRIS as one chip of 64 pins, lying in the room of the FPGA board.
- **The page before it says: leave the screws alone.** So this one says why you need not touch them. It stands after the fault report, for the lore says that is on page 59.
- **Eight screws**, as Jack Hulme counted them.
- **The heights are drawn, not measured.** There is no case yet.
- **The UHF modulator is not in the picture.** Its place was found after it: under the lid, just past the air slots, where it is less warm.

## Chapter 80: The third bit

*"The next Roarrr!! demo... what could be more spectacular than this?"* The first one worked everything out, the second read everything from a disc. More of the same would only be larger. So the third uses what stands around the Aurora: the television, the disc drive and the printer.

- **The television has the third bit.** A PAL set averages the colour of two lines and leaves their brightness alone. One step of green is as bright as two steps of red, so there are pairs that become one colour without stripes. The emulator did not do that yet. Now it does, for everything on TV (RF), and the setting for a monitor shows the honest stripes.
- **The controller has a scale.** Four step rates, and they happen to be close to C, G, E and E. One command plays half a bar and costs the Z80 nothing. So the tune had to be in C. The emulator only knew one rate, and gave one knock for each frame; now every step sounds at its own moment.
- **The drum is a picture.** Four strokes of the needles to half a bar, long, short, short, long, and together they are one line of dots. The first version sent the empty space before a stroke as dots too, and came too late for the beat. Spaces do the same in a sixth of the bytes, so every stroke now begins at a multiple of three cells.
- **The flight is worked out while you look.** 64 columns, 16 steps into the distance, on a map of 32 KB. All 256 pairs of colours are tiles, so a picture is 1024 numbers. Water has no colour at all: the sky shows through it, upside down. It began at seven frames for a picture and is now at five or six. That is some nine pictures a second, and it does not get smoother than that.
- **The river runs askew over the map**, and at first it left the picture on the right. Looking along it costs nothing: it is in the table of distances.
- **An intro, asked for afterwards.** Four bars, heard once. Everything is black, and ROARRR!! is cut out of it: the letters are holes, and the sunset runs past behind them. That costs nothing, because the sky was already a list of colours that is copied every frame. Each letter jumps up and lands on a beat, the drive roars, and then the black opens from the horizon. It keeps the mixed colours and the green to itself. The four bars stand behind the last bar of the tune, so for a moment "the show is over" and "the intro begins" were the same number, and there was no intro at all.
- **It plays without the drive and without the printer.** Then the sky says *(if you had one)*.
- **ESC hung at first.** The way back to BASIC had switched off the interrupt that BASIC waits for. The test found it.

Northern lights are not a trick that every program should have. Here it is what the story was waiting for: Tom wrote down in 2017 what was wrong with the green, and it is put right on the television that he drew the machine for.

## Chapter 81: A case, on paper

*The case is drawn from the boards, and then the boards had to give way.* Until now the case was a few assumptions in other people's sums: walls of 2.5 mm, a keyboard that hangs 12.6 mm down. Written out in one file, and checked against the real parts, it said no in four places.

- **An old sum was 1.4 mm too kind.** It decided where tall parts could lie under the keyboard, and nobody had asked how high the board itself stood. On spacers of 5 mm the front row of chips touches the keyboard. On 3 mm every place on the board is good again, and nothing had to be drawn anew.
- **Then the slot was too low.** The plug of a card is thicker than the room under the board, so the steel plate has a piece cut out of it.
- **One mistake went unseen.** Ten were put in to try the checks, and moving the whole keyboard 2 mm forward was not noticed: the openings and the keys moved together. Now the first key is also held against the drawings of the manual.
- **Eight screws, as in the story.** Jack Hulme counts them, and there is never a ninth. Three of them hold the main board as well.
- **Eight slots are not slots.** They lie over the mains.
- **The manual was wrong about the back.** It had all sockets in one neat row. The real ones stand on a board, close to the bottom. So the drawing now takes their height from the case, and the names moved down with them.

## Chapter 82: One more go

*"Another demo, also from 2024, after It Still Can't. Very colourful graphics, 3D animations of games, a lot of music, well-known tunes. Press everything out of it."*

**The disc was full.** It Still Can't uses every sector that comes by, and lasts 33 seconds. More film was impossible. So the question became: what is not used yet?

- **The gap.** Between two sectors lie 146 bytes in which nothing comes, some 16,000 T-states. The riders of the last sector need a third of that. In the rest there is now a complete music player with three voices, 45 turns a second, and it goes on while the head steps.
- **The disc, again.** Without music on it the film is only a picture. So the same reel can go round three times with another medley each time.
- **The colours.** Every shot brings sixteen colours along. In the second and third round they go through a table that turns red, green and blue about. Gold, white and black stay, or it would not be a coin.
- **The sprites.** They cost the disc nothing. Four coins hop above the film, exactly on the beat, and eighteen sweep past before every cut. Four on a line is what IRIS can do, so the formation is made for that. They move 45 times a second over a film that does eleven, and that makes the whole look smoother than it is.

**Nods, not copies.** The user asked for hints at well-known games. They are kinds of games: a maze, things that fall, things that come in rows, a race, a climb, a tunnel, a pinball table. Every shape and creature in them was drawn for this film: bells, parcels, kettles with faces, a tower with coloured steps. The hero is the coin itself.

**The tunes** are Bach, Mozart, Beethoven, Rossini, Offenbach, Grieg, Joplin, Rimsky-Korsakov and a Russian song, all long free, and arranged here.

**What went wrong.**
- Next to the words stood blocks of the scene before last. A cell that had to become black was not sent, because the tool thought that it was black already.
- A speck at the top left was a sprite too many: the list had no end.
- The kettles were a heap of crumbs. Fewer and larger ones halved the fault; the bytes had gone into detail that nobody could see.
- The coins went black in the middle of their sweep, for at a cut there is no picture for a third of a second. Now they are gone just before.

**Checked** in `tools/test-onemore.js`: a second unpacker compares the video memory after every sector on both revisions, a second player checks every register in every turn of all three rounds, and no byte is late in any of them. The film of It Still Can't still comes out of the same tool, bit for bit.

## Chapter 83: The green light comes on

*The manual promised it on the first page, and no drawing had it.* "Switch the Aurora on. The green light comes on." It was on the ridge in every picture and in the table of LORE.md, but nobody had connected it to anything. Drawing the case brought it out: there was a hole with nothing behind it.

It went on the supply board, because the main board was finished. That board was full, so two resistors now stand upright. And it tells the truth there: when the cut-off shorts the 5 V, the light goes out.

## Chapter 84: Little steps in the northern lights

*"The Albion has strange little stripes in the colours when it starts."* At the left edge every band began one line too late, for some twenty pixels.

The fault was in the ROM from the first day. The colour of the next band was ready ten T-states after the picture of a line had begun. Nobody could see it, because the emulator drew a line all at once. Since the first demo of Roarrr!! it follows the beam, and then it showed what a real television would have shown.

The routine is too slow for the gap between two lines, and always will be. So it now asks two lines earlier, and waits until the beam has left the picture. That took four bytes in a ROM that has five to spare. They came from two `AND` instructions in the same routine that a third one had made useless, so not one address in the ROM has moved.

`tools/test-startup.js` looks at every line of the three seconds, on both revisions.

## Chapter 85: It thinks it is a card

*"Could it have a Fortran compiler?"* The user asked to be reminded of the question, and then said: build it. It became **Formby**.

**One pass, nothing recursive.** Fortran of 1977 has a gift for a small machine: no unit calls itself. So every variable has one fixed address, and there is no stack frame at all. A loop variable is a plain `LD HL,(nn)`. The compiler is a sister of Blaise's: the same editor, the same way of patching jumps, the same maths out of the ROM.

**What was hard.**
- *Nothing has to be announced.* A unit may be called before the compiler has seen it, so the call remembers what it gave, and the unit complains at its own heading if that does not fit.
- *Everything goes by address.* `CALL S(I)` may change `I`, but `CALL S(I+0)` may not change the number nought. A value gets a cell of its own first.
- *`DO` counts its rounds before it begins.* That is the rule of 1977, and it saves an old mistake: a loop up to 32767 ends here, and does not in Blaise.
- *`FORMAT` is a language inside the language.* It is kept as text and read while the program runs, with brackets in brackets, and the rule that it starts again at the last open bracket.

**The size.** The estimate was 17 to 19 KB; it became 23.3. The `FORMAT` and the reading of numbers took most of the difference. What is left for text, code and variables is 18 KB. All four examples fit easily, a thesis does not.

**The columns** are the character of the thing, so the editor takes them seriously. The colours follow the columns: the numbers in front are yellow and a note is dim, and a letter typed in front does not push the statement along.

**What went wrong.** `MAX(3,9,4)` said 5: the comparison left the difference behind instead of the number. A constant with a point in a `PARAMETER` lost its name on the way. A `COMMON` without a name was looked for under the name of its first variable, so that every unit had a block of its own. And the first `RIPPLE` took 55 seconds, because it drew a square root for every dot. Now it makes one table and takes half of that, which is also how it was done on the big machines. The last one only showed now and then: every test run wrote the same helper files again, and two at once could read half a file. Now only what has changed is written.

**Checked** in `tools/test-formby.js`: the language, the `FORMAT`, some forty mistakes with their line, 510 made-up sums and conditions next to JavaScript, the editor by hand, the printer, the tape, and machine code that runs without Formby.
