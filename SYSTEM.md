# Albion Aurora: system specification

*Memory, bank switching and I/O. Version 0.1 (draft)*

This document describes how the Z80 sees the rest of the machine. The video chip has its own document, [IRIS.md](IRIS.md), and the story is in [LORE.md](LORE.md). Hexadecimal numbers the British way: `&C000`.

---

## 1. Overview

| Part | What | Controlled by |
|---|---|---|
| CPU | Z80A, 3.5 MHz (14 MHz ÷ 4) | |
| Main memory | 64 KB DRAM (eight 4164 chips) | the Z80 refreshes it itself |
| ROM | 16 KB, Aurora BASIC + operating system (one 27128 EPROM, later a mask ROM) | |
| Video | IRIS with its own 16 KB of video RAM | ports `&10`–`&13` |
| Sound | AY-3-8910, 1.75 MHz (14 MHz ÷ 8) | ports `&30`–`&31` |
| Logic | a handful of 74LS chips and one PAL for address decoding | |

### No waiting, ever
Because the picture comes from its own video RAM, the Z80 shares main memory with nobody. So there are **no wait states**, unlike on the Spectrum (where the ULA and the Z80 fight over the same memory). Every instruction takes exactly as long as the Z80 book says. That made the Aurora faster in practice than machines with the same clock, and it was splashed across the adverts: ***"No waiting. Ever."***

For the emulator this means that main memory needs no contention.

---

## 2. Memory map

The Z80's 64 KB address space is split into four pages of 16 KB.

```
         after reset                ROM off (all RAM)
&FFFF ┌──────────────────┐        ┌──────────────────┐
      │  RAM page 3      │        │  RAM page 3      │   (or expansion ROM, see 2.3)
&C000 ├──────────────────┤        ├──────────────────┤
      │  RAM page 2      │        │  RAM page 2      │
&8000 ├──────────────────┤        ├──────────────────┤
      │  RAM page 1      │        │  RAM page 1      │
&4000 ├──────────────────┤        ├──────────────────┤
      │  BASIC ROM       │        │  RAM page 0      │
&0000 └──────────────────┘        └──────────────────┘
```

### 2.1 The BASIC ROM in page 0
At power-on the Z80 starts at address `&0000`, so the ROM has to be there. Bit 0 of port `&00` (see chapter 3) switches it out, and then all 64 KB is RAM.

**Writes always go to RAM.** Even with the ROM switched in, a write to `&0000`–`&3FFF` lands in the RAM underneath. Reads then give the ROM. So a program can fill the RAM under the ROM before switching the ROM out. (The Amstrad CPC did the same.)

### 2.2 Interrupts without the ROM
The ROM puts the Z80 in **interrupt mode 1**: on every interrupt the Z80 jumps to `&0038`. Anyone who switches the ROM out must put something there, or the machine hangs at the next frame interrupt. The manual warns about this in a box in bold type. Games often use interrupt mode 2.

### 2.3 The expansion ROM in page 3
Bit 1 of port `&00` makes the ROM of whatever is in the **expansion slot** (e.g. the FD-1 or a game cartridge) appear at `&C000`–`&FFFF`. Here too, writes go to the RAM underneath.

That has a consequence: **code in the expansion ROM cannot read the RAM at `&C000`–`&FFFF`**. That is why the stack and the system buffers of the operating system are low in memory, at `&4000`–`&44FF`. A classic quirk that writers of add-ons still grumble about.

### 2.4 How BASIC uses the RAM

| Address | Size | What |
|---|---|---|
| `&0000`–`&3FFF` | 16 KB | (RAM under the ROM, not used by BASIC) |
| `&4000`–`&40FF` | 256 | system variables |
| `&4100`–`&41FF` | 256 | input line and keyboard buffer |
| `&4200`–`&42FF` | 256 | cassette buffer and buffer for add-ons |
| `&4300`–`&43FF` | 256 | machine stack (grows down from `&4400`) |
| `&4400`–`&44FF` | 256 | string buffer: where BASIC builds new strings |
| `&4500`–`&452F` | 48 | timers and handlers of the BASIC events |
| `&4530`–`&FFFF` | 47,824 | BASIC program, variables and strings |

So the start-up screen says:

```
ALBION AURORA BASIC 1.0
(C) 1984 Albion Micro Ltd
47824 bytes free

Ready
```

Machine code programs that switch the ROM out have the full 65,536 bytes.

### 2.5 The ROM itself
16 KB for a BASIC with procedures, tidy error messages, and commands for colour, sprites and sound, plus the operating system with the cassette routines, the keyboard and the text screen. That is tight. The Spectrum had 16 KB, the BBC Micro 32 KB.

*Mark Doyle in an interview in 1985: "There are eleven free bytes in that ROM. I know where every one of them is."*

The font is in the ROM and is copied to video RAM at start-up. The layout of the ROM (which routines are where, the jump table for machine code) will get its own document.

---

## 3. I/O ports

The Z80 has a separate I/O space. The Aurora decodes only the **low 8 address bits**; the high byte does not matter.

| Port | Read | Write | Part |
|---|---|---|---|
| `&00` | system status | system register | system |
| `&10`–`&13` | see IRIS.md | see IRIS.md | IRIS |
| `&20` | keyboard columns | select keyboard row | keyboard |
| `&30` | — | AY register number | sound |
| `&31` | read AY register | write AY register | sound |
| `&40` | cassette input | cassette output and motor | cassette |
| `&50` | printer status | printer data | printer |
| `&51` | — | printer strobe | printer |
| `&60`–`&7F` | — | — | reserved by Albion |
| `&80`–`&FF` | expansion slot | expansion slot | add-ons |

Unused ports read as `&FF`.

### 3.1 Port `&00`: system

**Write:**

| Bit | Meaning | After reset |
|---|---|---|
| 0 | 1 = BASIC ROM in page 0, 0 = RAM | 1 |
| 1 | 1 = expansion ROM in page 3, 0 = RAM | 0 |
| 2 | Caps Lock light (1 = on) | 0 |
| 3–7 | not used | |

**Read:**

| Bit | Meaning |
|---|---|
| 0–1 | the current state of bits 0 and 1 |
| 6 | 0 = something is in the expansion slot |
| 7 | 0 = the **RESET button** on the side is pressed (the button itself gives an NMI, see 4) |

### 3.2 Port `&20`: keyboard
The keyboard is a matrix of **10 rows × 8 columns = 80 keys**: the main keyboard, five function keys, four cursor keys and a number pad.

- `OUT (&20),r` selects row `r` (0–9), through a 74LS145.
- `IN A,(&20)` gives the 8 columns of that row. **A pressed key reads as 0.**
- Rows 10–15 select no row at all; then you read `&FF`.

The ROM reads the whole keyboard 50 times a second, in the frame interrupt. Which key is where is in [KEYBOARD.md](KEYBOARD.md).

### 3.3 Ports `&30`–`&31`: sound (AY-3-8910)
- `OUT (&30),n` selects AY register `n` (0–15).
- `OUT (&31),v` writes `v` to that register; `IN A,(&31)` reads it.

Besides its three tone channels and noise generator, the AY has **two I/O ports**, and they are used for the **joysticks** (as on MSX):

| AY register | What |
|---|---|
| 14 (port A) | joystick 1 |
| 15 (port B) | joystick 2 |

For each joystick (active low, 0 = pressed): bit 0 up, 1 down, 2 left, 3 right, 4 fire button 1, 5 fire button 2. Bits 6–7 are always 1. The joystick ports are the usual 9-pin Atari sockets.

**Sound output**: the three channels are mixed and go to the TV sound (through the RF modulator), to a DIN socket for the hi-fi, and to a **small built-in speaker** with a volume knob on the side.

### 3.4 Port `&40`: cassette

**Read**: bit 7 = the signal from the cassette recorder (after a comparator, so 0 or 1). Other bits: 1.

**Write**:

| Bit | Meaning |
|---|---|
| 0 | output level to the recorder |
| 1 | motor relay (1 = motor on) |

Loading and saving are done entirely in software, by timing the signal, as on the Spectrum. The format (speed, header, the beeps and the border colours while loading) is in [CASSETTE.md](CASSETTE.md).

### 3.5 Ports `&50`–`&51`: printer (Centronics)
- `OUT (&50),b`: data to the printer.
- `OUT (&51),x`: a strobe pulse (the value does not matter).
- `IN A,(&50)`: bit 0 = 1 while the printer is busy (BUSY), and also when there is no printer.

The printer that Albion sold with it is the DP-1: see [PRINTER.md](PRINTER.md).

---

## 4. Interrupts and reset

| Signal | Source |
|---|---|
| `/INT` | IRIS (frame and line interrupt), and devices in the expansion slot |
| `/NMI` | the RESET button on the side, and the expansion slot |
| `/RESET` | power-on, and the expansion slot |

- The interrupt handler in the ROM reads the IRIS status register first. If nothing happened there, the interrupt came from the slot.
- The **RESET button** gives an NMI rather than a hard reset. The ROM then jumps to `&0066`, checks whether the button stays down for half a second, and only then does a warm restart: BASIC starts again, but the program is kept. A short press stops a running program. (Tom's reason: *"A good machine should forgive you."*)

---

## 5. The expansion slot

At the back there is a 50-way edge connector. On it are:

- the Z80's full address and data bus, and all control signals
- `/INT`, `/NMI`, `/RESET`, `/WAIT`
- `/EXPROM`: the slot supplies the ROM for `&C000`–`&FFFF` (see 2.3)
- `/PRESENT`: tied to ground = something is plugged in (see port `&00`, bit 6)
- **video**: HSYNC, VSYNC and the 7 MHz pixel clock, for the light pen
- **clock in**: an external 14 MHz clock replaces the crystal, for the genlock
- **sound in**: mixed in with the AY sound
- +5 V, +12 V and ground

### Starting add-ons
At power-on the ROM switches in the expansion ROM and reads the first bytes at `&C000`. An empty slot shows the RAM below, which has just been cleared:

| Address | Contents |
|---|---|
| `&C000`–`&C001` | `"AU"`: the signature |
| `&C002` | type: `&01` = **autostart** (a game: it does not come back) · `&02` = **extension** (adds BASIC commands, like the FD-1) |
| `&C003` | version |
| `&C004` | start address or initialisation routine; it is called with interrupts off |

An extension puts seven bytes at `HOOK` (`&42C1`): `LD A,3 : OUT (0),A : JP &C007`. Without one there is a `RET`. The BASIC ROM calls `HOOK` in three places: when it has read the name for `SAVE`, `LOAD` or `VERIFY`, at the start of `CAT`, and before the error `Mistake`, so that an extension can have words of its own. The FD-1 also calls routines in the BASIC ROM at fixed addresses, so it belongs to this version of it.

The 16 KB of RAM under the BASIC ROM is the work space of the FD-1.

### The LP-1 light pen
It passes the slot on, so the FD-1 fits behind it.

| Port | Read |
|---|---|
| `&88` | X, 0–255 |
| `&89` | Y, 0–191. Reading Y lets go of a position that was kept |
| `&8A` | bit 0 the tip against the glass, bit 1 the button on the side, bit 7 the pen sees the picture. A short press is kept until this port is read, and so are the places where the tip came down and where it left the glass |
| `&8B` | `&4C`: there is a pen |

In the emulator the mouse is the pen (`emu/js/pen.js`): the left button is the tip, the right button the one on the side.

### What existed
| Add-on | Ports | How |
|---|---|---|
| **FD-1** disk drive interface | `&80`–`&87` | a WD1770 and a 16 KB ROM with the disc commands: see [DISC.md](DISC.md) |
| **LP-1** light pen | `&88`–`&8B` | tracks the position of the beam itself from HSYNC, VSYNC and the pixel clock; that is why it cost more than the competition's |
| **GL-1** genlock | `&8C` | supplies a 14 MHz clock locked to the incoming TV signal, and mixes the pictures |
| **ROM cartridge** | — | just a ROM, with autostart |
| **SC-1** service cartridge | — | the Albion test card, with autostart, and from issue 2 the tests of the machine (see [LORE.md](LORE.md)) |

---

## 5a. The pins

Numbered as printed on the socket; seen from the outside. (Drawn up for chapter 9 of Volume 2.)

| Pin | RGB (6-pin DIN) | HI-FI (3-pin DIN) | CASSETTE (5-pin DIN) |
|---|---|---|---|
| 1 | red | sound | motor |
| 2 | green | ground | ground |
| 3 | blue | sound | motor |
| 4 | sync | | from the recorder (EAR) |
| 5 | ground | | to the recorder (MIC) |
| 6 | not used | | |

**Joysticks** (9-pin, Atari): 1 up, 2 down, 3 left, 4 right, 5 not used, 6 fire, 7 +5 V, 8 ground, 9 second fire button. The Aurora has one voice for both ears, so pins 1 and 3 of HI-FI are joined. The printer socket is a standard 36-way Centronics.

---

## 6. After power-on

1. The Z80 starts at `&0000` in the ROM. Interrupts are off.
2. The RAM is tested and cleared.
3. IRIS: default palette, font to video RAM, text mode.
4. **The Aurora effect**: the logo with the waving bands of colour, about 3 seconds. Pressing a key skips it.
5. Check the expansion slot; with an autostart cartridge: start it.
6. Interrupt mode 1, interrupts on.
7. `47824 bytes free`, `Ready`, blinking cursor.

---

## 7. Still open

- The layout of the ROM and the jump table for machine code
- ~~The keyboard layout~~: see [KEYBOARD.md](KEYBOARD.md)
- ~~The cassette format~~: see [CASSETTE.md](CASSETTE.md)
- ~~The BASIC dialect~~: see [BASIC.md](BASIC.md)
- The exact sound of the speaker and the RF output in the emulator
