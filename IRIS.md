# IRIS: the video chip of the Albion Aurora

*Technical specification, version 0.1 (draft)*

IRIS is the Aurora's custom video chip: a gate array, designed by Tom Ashcroft and made in 1984. This document is the source for the emulator. Everything in it has been checked against what was possible in 1984. If the emulator does something different from this document, the emulator is wrong.

Hexadecimal numbers are written the British way: `&3000`. How IRIS fits into the rest of the machine (memory, ports, interrupts) is in [SYSTEM.md](SYSTEM.md).

---

## 1. In short

| | |
|---|---|
| Resolution | 256 × 192 pixels, with a coloured border around them |
| Colours | a palette of **64 colours** (2 bits for each of R, G, B), **16 at once** |
| Palette changes | on every line of the picture, with a line interrupt (the **Aurora effect**) |
| Screen modes | text 40×24, tiles, bitmap 256×192 (4 colours), bitmap 128×192 (16 colours) |
| Tiles | 8×8 pixels, 16 colours per pixel, can be mirrored horizontally and vertically |
| Sprites | **32 sprites** of 16×16 pixels in 15 colours, **at most 4 on a line** |
| Scrolling | hardware smooth scroll, horizontal and vertical, by the pixel |
| Video RAM | **16 KB of static RAM** (two 8K×8 chips), 16 bits wide, apart from main memory |
| Outputs | digital RGB (6 lines) → resistor ladder → RGB monitor, and a PAL encoder → composite and RF |
| Revisions | **rev 1** (October 1984, with the scroll bug) and **rev 2** (December 1984) |

---

## 2. Clocks and picture timing

One **14 MHz** crystal drives the whole machine:

| Clock | Frequency | From |
|---|---|---|
| Master clock | 14 MHz | crystal |
| Pixel clock | 7 MHz | ÷ 2 |
| Z80 clock | 3.5 MHz | ÷ 4 |
| VRAM slot | 3.5 MHz (one access every 2 pixel clocks = 286 ns) | ÷ 4 |

A separate 4.43 MHz crystal sits with the PAL encoder for the colour carrier; IRIS has nothing to do with it.

### One line

| | Pixel clocks | µs | Z80 T-states |
|---|---|---|---|
| Whole line | 448 | 64 | 224 |
| Visible picture | 256 | 36.6 | 128 |
| Border + horizontal blanking | 192 | 27.4 | 96 |

### One frame

| | Lines |
|---|---|
| Visible picture (lines 0–191) | 192 |
| Bottom border | 56 |
| Vertical sync | 8 |
| Top border | 56 |
| **Total** | **312** |

That gives **50.08 frames a second**, non-interlaced, and **69,888 T-states per frame**.

Line 0 is the first line of the visible picture. Lines 192–311 are outside it (border and blanking).

---

## 3. Video RAM and bandwidth

### Why static RAM?
The biggest problem of any video chip in 1984 is **bandwidth**: how often per second can you read the video RAM? Cheap machines used dynamic RAM (DRAM), which is slow for random access and has to be refreshed. Tom chose **two Hitachi-style 8K×8 static RAM chips (6264, 150 ns)**, side by side as one memory of 8K × 16 bits. That was expensive, one of the reasons for the £349 price, but it gives IRIS twice the bandwidth of the competition.

- **One 16-bit access every 286 ns** (one slot).
- There are **224 slots** per line: 128 during the visible picture and 96 during border and blanking.

### What each mode fetches per line

| Mode | During the visible picture | Left for the CPU |
|---|---|---|
| Text | per character: 1 word (code + colour) + 1 byte (font) = 2 slots per 6 pixels | about 48 |
| Tiles | per tile: 1 word (name) + 2 words (pattern) = 3 of the 4 slots; 33 tiles for fine scroll | about 29 |
| Bitmap hi/lo | 64 bytes = 32 words per line | about 96 |

The sprite work happens during blanking (96 slots):

| What | Slots |
|---|---|
| Search all 32 Y positions (for the next line); X is in the same word | 32 |
| For each sprite found: tile number, flags | 1 × 4 |
| For each sprite found: a pattern row of 16 pixels × 4 bits | 4 × 4 |
| **Together** | **52** |
| Left for the CPU | about 40 |

*(Version 0.1 said 16 for the search, two Y positions at a time. But a sprite has four bytes in the table, so a word of 16 bits holds only one Y.)*

### Why only 4 sprites on a line?
The bandwidth would just allow 8 (72 of the 96 slots; the CPU needs the rest). But each sprite needs its own place in the chip for a row of the pattern (16 pixels × 4 bits), its X and some logic: 500 to 600 gates per sprite. Four sprites were all that fitted in the gate array. Tom's notebook: *"Eight would be lovely. Eight won't fit. Four it is."* (Solstice would have had 8.)

### The CPU and the video RAM
The Z80 talks to IRIS through I/O ports and has no direct access to the video RAM. IRIS has a **one-byte write buffer**: the CPU writes, and IRIS stores the byte in the next free slot. Because even the fastest Z80 instruction (`OUTI`/`OTIR`, 16–21 T-states) is slower than the free slots, **the CPU never has to wait**. For reading, IRIS fetches the byte in advance (prefetch). For this to be true, IRIS keeps **every fourth slot free** for the CPU (every third in text mode), also while it searches for sprites: 52 slots in a row would be too long for `OUTI`.

Because the memory is two separate chips (even and odd bytes), IRIS can write a single byte without touching the other byte of the word.

---

## 4. Colour

### The palette of 64
Every colour is 6 bits: **2 bits red, 2 bits green, 2 bits blue**, so each channel has 4 levels. IRIS drives 6 digital lines; a resistor ladder turns them into analogue voltages.

For the emulator: levels 0, 1, 2, 3 = `&00`, `&55`, `&AA`, `&FF`.

A colour code in a byte: `00RRGGBB`.

### The 16 palette registers
IRIS has 16 palette registers (registers 16–31), each holding one of the 64 colours. Every pixel on the screen points at one of these 16 registers. **Colour 0 is transparent in sprites.** In ordinary tiles colour 0 is just palette register 0, the background colour; only in tiles with priority (see 5) is colour 0 transparent, so that the sprites behind them stay visible.

### The default palette (after power-on)

| # | Name | Code | R G B |
|---|---|---|---|
| 0 | black | `&00` | 0 0 0 |
| 1 | dark blue | `&02` | 0 0 2 |
| 2 | dark red | `&20` | 2 0 0 |
| 3 | purple | `&22` | 2 0 2 |
| 4 | dark green | `&08` | 0 2 0 |
| 5 | sea green | `&0A` | 0 2 2 |
| 6 | brown | `&24` | 2 1 0 |
| 7 | light grey | `&2A` | 2 2 2 |
| 8 | dark grey | `&15` | 1 1 1 |
| 9 | blue | `&17` | 1 1 3 |
| 10 | red | `&35` | 3 1 1 |
| 11 | pink | `&37` | 3 1 3 |
| 12 | green | `&1D` | 1 3 1 |
| 13 | cyan | `&1F` | 1 3 3 |
| 14 | yellow | `&3D` | 3 3 1 |
| 15 | white | `&3F` | 3 3 3 |

*(A proposal; the final palette will be chosen once we see it on the screen.)*

### The Aurora effect: more than 16 colours
A palette register may be changed at any time, and the new colour shows **at once**. With the line interrupt (see chapter 8) a program can change a few palette registers at the end of every line. That gives colour gradients in the sky, rainbow bars and glittering water, with far more than 16 colours on one screen.

**The limit is time, not hardware.** Blanking lasts 96 T-states. After the interrupt handling there is time for about **1 to 3 palette changes per line**. Do it too late and the change shows in the middle of the line: a visible "kink". That is authentic, and demo programmers later used it on purpose.

---

### What a television makes of it: the third bit
A PAL television does not show the colour of a line on its own. It keeps the line before it in a delay line and shows the average of the two. The brightness stays as it was on each line. So if two colours that are about equally bright are on lines in turn, the television shows one colour that lies between them, and IRIS has never heard of it. With pairs that differ no more than 1% in brightness that gives some two dozen new colours; with more difference there are more of them, but you begin to see lines.

An RGB monitor gets every line as it is, and shows stripes.

`emu/js/pal.js` does this for the setting **TV (RF)**. *Oh, Go On Then* lives on it.

## 5. Screen modes

Chosen with register 0, bits 0–1.

### Mode 0: TEXT (40 × 24)
- Characters of 6 × 8 pixels, 40 to a row = 240 pixels wide, with an 8-pixel border left and right.
- One word per character in the **name table**: low byte = character code, high byte = colour (bits 0–3 foreground, bits 4–7 background).
- The **font** (256 characters × 8 bytes = 2 KB) is in video RAM and so can be changed. Bits 7–2 of each byte are used (6 pixels).
- Name table: 40 × 24 × 2 = 1,920 bytes.
- No sprites in text mode (the bandwidth is there, but the BASIC editor does not use them; see the open questions).

*The business press missed 80 columns. IRIS could not do it: that would have needed twice the pixel clock, and then the bandwidth runs out. Solstice would have managed it.*

### Mode 1: TILES (the games mode)
- The screen is made of tiles of 8 × 8 pixels, **every pixel its own colour from 16** (4 bits per pixel, 32 bytes per tile).
- The **tile map** is 32 × 32 tiles (256 × 256 pixels); 32 × 24 of it is visible. The map wraps round: scroll off the right and you come back on the left.
- Each tile has a word in the map:

| Bits | Meaning |
|---|---|
| 0–8 | tile number (0–511) |
| 9 | mirror horizontally |
| 10 | mirror vertically |
| 11 | priority: this tile lies **above** the sprites (colour 0 stays transparent) |
| 12–15 | free for the program (e.g. "wall", "water", "deadly") |

- **Tile number × 32 = the address in video RAM.** There is no separate pattern table: tile 0 is at `&0000`, tile 511 at `&3FE0`. Where the map and the sprite table are, there is no room for tiles. That leaves some **440 tiles**.

### Mode 2: BITMAP HI (256 × 192, 4 colours)
- 2 bits per pixel, 64 bytes per line, 12 KB in all at `&0000`–`&2FFF`.
- Which 4 palette registers? Register 9 bits 0–1 choose the group: 0 = colours 0–3, 1 = 4–7, 2 = 8–11, 3 = 12–15.
- Sprites work as usual, with all 16 colours.

### Mode 3: BITMAP LO (128 × 192, 16 colours)
- 4 bits per pixel, pixels twice as wide. 64 bytes per line, 12 KB in all at `&0000`–`&2FFF`.
- The drawing mode of *Aurora Studio*.
- In both bitmap modes `&3000`–`&3FFF` is left for sprites and their table.

### Why no 256 × 192 in 16 colours?
That takes 24 KB, and IRIS has 16. With 32 KB the machine would have been even dearer. The tile mode does give every pixel 16 colours, as long as the picture is made of repeating tiles. That is exactly why nearly all games used the tile mode.

---

## 6. Sprites

- **32 sprites**, each **16 × 16 pixels**, 4 bits per pixel, colour 0 transparent.
- A sprite is made of 4 tiles: `n` (top left), `n+1` (top right), `n+2` (bottom left), `n+3` (bottom right). Sprites and tiles share the same memory and the same palette.
- **At most 4 sprites on a line.** If a fifth comes along, it is not drawn, and IRIS sets the overflow flag with the number of the fifth sprite. Games get round it by showing sprites in turns: **the famous flicker**.
- **Lower number = on top.**
- **Double size**: register 0 bit 4 makes all sprites 32 × 32 (every pixel 2×2). It costs no extra bandwidth.
- **Collision**: as soon as two non-transparent sprite pixels touch, IRIS sets the collision flag. Which sprites, the program has to work out itself.

### The sprite table
32 × 4 bytes = 128 bytes, at an address given by register 4.

| Byte | Meaning |
|---|---|
| 0 | Y position (the line of the top, minus 1) |
| 1 | X position |
| 2 | tile number, bits 0–7 |
| 3 | bit 0: tile number bit 8 · bit 1: mirror horizontally · bit 7: **early** (32 pixels to the left, to let a sprite slide in from the left) · other bits: free |

**Y = `&D0` means: end of the list.** Sprites after it are not looked at. Handy for switching all sprites off quickly.

---

## 7. Scrolling

- **Register 6 (HSCROLL)** and **register 7 (VSCROLL)**: the offset of the tile map in pixels, 0–255. Any value will do: IRIS simply adds it to the address.
- The low 3 bits of HSCROLL are the **fine scroll**: for it, IRIS fetches 33 tiles per line instead of 32.
- **Blank left column** (register 0 bit 3): the left 8 pixels are drawn in the border colour, to hide the tile that is just sliding in.
- The scroll registers may be changed during the picture (with the line interrupt). That makes a **still score bar** above a scrolling playfield, or parallax layers.

### The scroll bug (rev 1)
IRIS revision 1 has a fault in the logic that fetches the 33rd tile. **When the fine scroll is exactly 7**, that tile is not fetched, and the right 8 pixels of every line show the pattern data of the line before: a strip of rubbish along the right edge.

When scrolling smoothly sideways that happens once in eight frames: the notorious **"right-edge flicker"**. Games for rev 1 often skipped position 7, so they scrolled a little more jerkily. Rev 2 (from December 1984) does not have the fault. Programs can read the revision in register 15.

---

## 8. Interrupts

IRIS is connected to the Z80's `/INT` line. Two sources, each switched on separately:

- **Frame interrupt** (register 0 bit 5): at the start of line 192, just after the last visible line. Once a frame: the clock of every game.
- **Line interrupt** (register 0 bit 6): at the **end of the visible part** of the line in register 8. The program then has the blanking (96 T-states, minus the interrupt handling) to change palettes or scroll registers for the next line. In the handler it sets register 8 to the next line it wants.

Reading the status register acknowledges the interrupt and clears the flags.

---

## 9. Ports and registers

### I/O ports
IRIS answers to ports `&10`–`&13` (the low 8 address bits).

| Port | Read | Write |
|---|---|---|
| `&10` | a byte from VRAM, address + 1 | a byte to VRAM, address + 1 |
| `&11` | **status** (and resets the two-step flip-flop) | **address**, in two steps: first the low byte, then the high byte (bits 0–5 = A8–A13, bit 6: 1 = write, 0 = read) |
| `&12` | — | register number (0–31) |
| `&13` | the value of the chosen register | a value for the chosen register |

**Status register** (port `&11`, read):

| Bit | Meaning |
|---|---|
| 7 | frame interrupt happened |
| 6 | line interrupt happened |
| 5 | sprite overflow (more than 4 on a line) |
| 4 | sprite collision |
| 0–3 | always 0 |

### Registers

| No | Name | Contents |
|---|---|---|
| 0 | MODE | bits 0–1: mode · bit 2: picture on · bit 3: blank left column · bit 4: double sprites · bit 5: frame interrupt on · bit 6: line interrupt on · bit 7: free |
| 1 | BORDER | border colour (palette register 0–15) |
| 2 | NAMES | address of the name table / tile map, in steps of 2 KB (bits 3–5 = A11–A13) |
| 3 | FONT | address of the font (text mode), in steps of 2 KB |
| 4 | SPRITES | address of the sprite table, in steps of 128 bytes (bits 0–6 = A7–A13) |
| 5 | — | free |
| 6 | HSCROLL | horizontal scroll 0–255 |
| 7 | VSCROLL | vertical scroll 0–255 |
| 8 | LINE | the line for the line interrupt (0–191) |
| 9 | BMPGROUP | bits 0–1: colour group for bitmap hi |
| 10 | SPRNUM | (read) number of the last overflow sprite |
| 11–14 | — | free |
| 15 | REVISION | (read) 1 or 2 |
| 16–31 | PALETTE | palette registers 0–15, each a colour code `00RRGGBB` |

Bits and registers that are free are not kept: they read as 0.

After a reset: mode 0, picture off, interrupts off, the default palette, all other registers 0.

---

## 10. The chip itself

- Design: Tom Ashcroft, 1983–1984; hand-wired prototype in 74-series logic and the board around it by Ray Holden
- Made as: a CMOS gate array, **64-pin DIP** (the size of a 68000): 58 signals and 6 pins for power and ground
- Signals: video RAM 32 (13 address, 16 data, `/OE` and two `/WE`), processor 13 (8 data, A0, A1, `/CS`, `/RD`, `/WR`), `/INT`, `/RESET`, 14 MHz, RGB 6, HSYNC, VSYNC, CSYNC, pixel clock
- Size: around **6,000 gates**; very large for a 1984 gate array, and one of the reasons the Aurora came half a year later than planned
- Marking: `ALBION IRIS` with `AM8401` (rev 1) or `AM8401A` (rev 2) beneath it

*(Version 0.1 said 3,500 gates in 40 pins. The Verilog of the chip, see [HARDWARE.md](HARDWARE.md), showed that neither is possible with four sprites and a bus of 16 bits to the video RAM.)*

---

## 11. Still open

- The default palette: to be chosen once we see it on the screen
- Allow sprites in text mode?
- The exact timing within a line (which slot does what), for a cycle-exact emulator
- What the RF output looks like: how much blur, noise and colour bleeding do we imitate?
- Working out the start-up screen and the Aurora effect
