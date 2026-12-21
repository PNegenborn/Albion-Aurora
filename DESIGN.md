# Design diary

*How the Albion Aurora emulator and its ROM were designed and written, and why.*

The other documents describe the machine as if it were real. This one is the workshop: the choices, the trade-offs, the bugs that taught us something. It is kept up as the work goes on, newest phase last.

---

## The rules we work by

1. **Everything must have been possible in 1984.** Every feature is checked against the chips, clock cycles and memory bandwidth of the time. If the sums do not work, the feature goes, or it becomes a story (a limit, a quirk, something "saved for Solstice").
2. **The documents lead, the emulator follows.** If the emulator and a specification disagree, the emulator is wrong.
3. **The ROM is real Z80 code.** BASIC is not written in JavaScript and faked: it is Z80 assembly that runs on the emulated CPU, in 16 KB, as Maggie Doyle's team would have had to write it. That keeps us honest about speed and size.
4. **Test by typing.** The best proof that BASIC works is to type a program in, the way a user would, and read what appears on the screen.

---

## Chapter 1: the machine on paper

Before any code there were five specifications: the story ([LORE.md](LORE.md)), the video chip ([IRIS.md](IRIS.md)), the memory and ports ([SYSTEM.md](SYSTEM.md)), the language ([BASIC.md](BASIC.md)) and the keyboard and cassette ([KEYBOARD.md](KEYBOARD.md), [CASSETTE.md](CASSETTE.md)).

Some decisions that shaped everything after:

- **Z80A at 3.5 MHz**, from a 14 MHz crystal (÷ 4). A faster Z80B existed in 1984, but no home computer used one; the Aurora gains its speed elsewhere (see the next point). Overclocking stays an idea for a fan "turbo mod" later.
- **IRIS has its own 16 KB of static RAM.** This is the single most important hardware choice. It doubles the video bandwidth (one 16-bit access every 286 ns), and it means the Z80 never waits for video: no memory contention. Expensive, which fits the £349 price and the story.
- **Bandwidth sums decided the features.** 224 VRAM slots per line, of which 128 during the visible picture. Tiles need 3 of every 4 slots, sprites need 36 slots in blanking. That allows 8 sprites per line in bandwidth, but gate count limits it to 4 ("Eight would be lovely. Eight won't fit."). 256×192 in 16 colours would need 24 KB, so it is not there.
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
- **Long jumps everywhere.** To get the ROM building quickly, every `jr` became `jp` at first. In phase 2 a small script turned 52 of them back into `jr` where they fit. The remaining 336 are genuinely too far: `basic.asm` is large, and its routines are far apart.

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

Version 0.4 brings `DEF PROC`, `PROC`, `ENDPROC`, `LOCAL`, `DEF FN` and `FN`. In the story this is the part of Aurora BASIC that made it a "structured" BASIC; the lore now gives the BASIC a team of three (Maggie Doyle, Jude Ansell, Neil Barraclough) and a placement student, Kevin Ostler.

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

---

## Still to come

`MODE 1`–`3` with drawing, tiles and sprites, events, the cassette, and the screen editor. With 2.3 KB left, the ROM budget is going to be the story of the next phases, just as it was for Maggie's team.
