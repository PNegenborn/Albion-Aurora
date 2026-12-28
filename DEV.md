# Writing software for the Albion Aurora

*The way in, for people and for Claude. This page says where everything is and what went wrong before you; the facts themselves are in the documents it points to.*

## With Claude

Open this folder in Claude Code and say something like:

> Read DEV.md. Make a game for the Aurora in Z80 in which … Build it with tools/program.js, look at the picture, play it with a script, and put it on tape.

What helps:

- **Let it look.** `tools/program.js --picture` saves what is on the screen. Without that, Claude is drawing in the dark.
- **Let it play.** A robot of twenty lines that presses keys and reads the memory finds more mistakes than an hour of reading code.
- **Own names, own drawings, own tunes.** Take an idea from the old games, not their characters, levels or music. Traditional tunes are fine.
- Texts in the project are in English.

## The machine on a postcard

| | | More |
|---|---|---|
| Processor | Z80A, 3.5 MHz, no waiting; 69,888 T-states in a picture, 50 pictures a second | [SYSTEM.md](SYSTEM.md) |
| Memory | ROM `&0000`–`&3FFF` (RAM behind it), the system `&4000`–`&452F`, BASIC from `&4530`, free up to `&FFFF` | [SYSTEM.md](SYSTEM.md) 2 |
| Picture | IRIS, with 16 KB of its own behind ports `&10`–`&13`; four modes, 32 sprites of 16 × 16 (4 on a line), 16 colours out of 64, smooth scrolling | [IRIS.md](IRIS.md) |
| Sound | AY-3-8910 at 1.75 MHz, ports `&30` and `&31`: three voices, hiss, envelopes | [SYSTEM.md](SYSTEM.md) 3.3 |
| Keys | port `&20`: write a row, read eight keys, 0 = down. Row 9 has space, the cursor keys, SHIFT and CTRL | [KEYBOARD.md](KEYBOARD.md) |
| Joysticks | AY registers 14 and 15: up, down, left, right, fire, 0 = pushed | [SYSTEM.md](SYSTEM.md) 3.3 |
| BASIC | with `PROC`, `REPEAT`, sprites, sound and `EVERY` | [BASIC.md](BASIC.md) |
| Tape, disc | | [CASSETTE.md](CASSETTE.md), [DISC.md](DISC.md) |
| Printer | ports `&50` and `&51`; there is no `LPRINT` | [PRINTER.md](PRINTER.md) |

All instructions with their times, all registers and a table of notes are in chapter 9 of [Volume 2 of the manual](manual/volume2.html). Chapters 4 to 7 explain tiles, sprites, interrupts and music step by step.

## Three ways to write

**1. In BASIC.** Write `mygame.bas` with line numbers, and:

```
node tools/make-tape.js mygame.bas "MY GAME" --check 100,400
```

It types the program into an emulated Aurora, saves it on tape, loads it back, runs it and takes pictures at those frames. Examples: `tapes/borealis.bas`, `tapes/demo.bas`.

**2. In Z80, on your own computer.** Start from [examples/kite.asm](examples/kite.asm), a complete program with one sprite, keys and joystick:

```
node tools/program.js examples/kite.asm "KITE" --picture kite.png --frames 100 --keys "20+ArrowRight,60-ArrowRight"
```

That gives `examples/kite.atb` (and `.wav`) with a loader in front. The program begins at its lowest address and ends with `RET`.

**In Pascal, on the Aurora itself,** with Blaise: **Discs…**, *Blaise*, `LOAD "BLAISE"`, `RUN`. Faster than BASIC, easier than Z80. The language is in `PASCAL.md`.

**In Fortran,** with Formby: **Discs…**, *Formby*, `LOAD "FORMBY"`, `RUN`. For tables, sums and paper. The language is in `FORTRAN.md`.

**3. In Z80, on the Aurora itself,** with Forge: **Discs…**, *Forge*, `LOAD "FORGE"`, `RUN`. F1 is help. On that disc is also the text of a whole game: F4, L, `LAMPS`.

Then play it: open `emu/index.html`, put the `.atb` in with **Insert…**, press **Play**, type `LOAD ""` and then `RUN`. BASIC words are in capitals.

## The assembler

`tools/asm.js` knows all of the Z80, and `org equ db dw ds include incbin`. Numbers: `&FF`, `%1010`, `'A'`. A label that begins with a dot belongs to the label above it. `jps` is a jump that becomes short when it can. From a script:

```js
const { assemble } = require('./tools/asm.js');
const { image, written, symbols } = assemble(text);   // symbols is a Map: symbols.get('score')
```

## Testing without a screen

```js
const { start, picture } = require('./tools/program.js');
const { m, run } = start('examples/kite.atb');        // loaded from tape, and running
m.keyboard.press('ArrowRight'); run(50); m.keyboard.release('ArrowRight');
console.log(m.iris.vram[0x3F81]);                     // X of the first sprite
picture(m, 'now.png');
```

`m.ram` is the memory, `m.iris.vram` and `m.iris.regs` the picture, `m.ay.regs` the sound, and `m.ay.portA = 0xF7` pushes joystick 1 to the right. Look at `tools/test-hopit.js` for a robot that plays a whole game.

Worth testing every time: that it loads from its own tape, that `RET` leaves BASIC in one piece, that a game can be won **and** lost, and that nothing jumps: follow every moving thing from picture to picture.

## What went wrong before you

**IRIS**
- **`di` while you talk to her.** The interrupt in the ROM uses her ports as well, and puts back the register that **BASIC** had chosen. In between two `OUT`s that is fatal.
- **An address is two bytes, low first.** Read port `&11` before it, so that you begin at the low one. Add `&40` to the high one to write.
- **An empty sprite list is not empty.** Zeros are 32 sprites in the top left corner. End the list with Y = `&D0`.
- **A sprite is drawn one line below its Y.**
- **Sprites are four tiles in a row:** top left, top right, bottom left, bottom right. Only 4 on a line; the fifth is not there.
- **Draw right after the bell** at line 192. You then have 26,880 T-states before anybody sees it. Later than that, it flickers.
- **Colours per line:** the new colour must be in its pot within 96 T-states of the line bell, or it shows a kink.
- **Put the pots back** when you leave. `MODE 0` clears the screen but not your colours.

**The Z80**
- **Write down which registers a routine spoils.** The wind in *Lamplighter* jumped all over the street because the dice used the register its speed was in.
- **Without the ROM there must be something at `&0038`,** and `&0066` for the RESET button.
- `CALL` and `USR` from BASIC may use A, BC, DE, HL and IX. Leave IY and the second set alone, and end with `ei`.

**Tape and disc**
- BASIC's loader comes first, then the picture, then the code: `HIMEM` below the code, before it loads.
- Names have at most 12 characters. In Forge 8.
- Fill the screen with spaces by hand before a loading picture, or text scrolls through it. The loaders in `tapes/*/loader.bas` show how.

## On the shelf

| To put it under | Do this |
|---|---|
| **Tapes…** | the `.atb` and `.wav` in `tapes/`, a line in `tapes/tapes.json` |
| **Discs…** | a line in `DISCS` in `tools/make-discs.js`, then `node tools/make-discs.js` |
| both, without a server | `node tools/shelf.js` (`make-discs.js` does it too) |

## Changing the machine

Everything the emulator does should have been possible in 1984; the rules are at the top of [DESIGN.md](DESIGN.md), and so is the story of every part. The ROM is full. After a change to `rom/`: `node tools/build.js`, and then the tests listed in [README.md](README.md). The world it all comes from is in [LORE.md](LORE.md).
