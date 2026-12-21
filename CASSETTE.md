# Albion Aurora: the cassette format

*Version 0.1 (draft)*

The Aurora loads and saves programs on an ordinary cassette recorder. The hardware is simple: one bit in and one bit out (port `&40`, see [SYSTEM.md](SYSTEM.md)). Everything happens in software, by measuring the time between the edges of the signal in Z80 T-states (3.5 MHz, so 1 T-state = 0.286 µs).

---

## 1. The idea: reliable rather than fast

Tom and Maggie hated the Spectrum feeling, and Neil Barraclough, who wrote the loader, had lost enough evenings to it himself: five minutes of waiting, then `Tape loading error` at the last moment, and all over again. So the Aurora loads **in blocks of 256 bytes**, each with its own number and checksum. If one block fails, the Aurora says which, and **you rewind a little and it carries on** from that block. (The BBC Micro did something similar.)

*From the manual: "Your Aurora never makes you start again."*

---

## 2. The signal

Every "pulse" is two half waves of equal length. A bit is one full wave.

| What | Half wave | Frequency |
|---|---|---|
| **Pilot tone** | 1400 T (400 µs) | 1250 Hz |
| **Sync** | one half wave of 400 T, then one of 600 T | |
| **Bit 0** | 875 T (250 µs), twice | 2000 Hz |
| **Bit 1** | 1750 T (500 µs), twice | 1000 Hz |

Bytes go **highest bit first**.

### Two speeds
| `SPEED` | Bits per second (average) | Loading 48 KB takes |
|---|---|---|
| 0 (default) | about 1330 | about 5 minutes |
| 1 (fast) | about 2670 | about 2.5 minutes |

At `SPEED 1` the bits are half as long (bit 0 = 437 T, bit 1 = 875 T). The pilot tone and the sync stay the same, and the header says at which speed the rest comes. Fast loading works fine with a good recorder; with a cheap one you get more errors.

---

## 3. How a file sits on the tape

```
[pilot 4 s][sync][HEADER]  [pilot 0.25 s][sync][BLOCK 0]  [pilot 0.25 s][sync][BLOCK 1]  ...
```

### The header (once per file, always at speed 0)

| Byte | Contents |
|---|---|
| 0 | `&A5`: "this is a header" |
| 1 | type: 0 = BASIC program · 1 = machine code (`CODE`) · 2 = array (`DATA`) · 3 = screen (`SCREEN`, straight into video RAM) |
| 2–13 | name, 12 characters, padded with spaces |
| 14–15 | length in bytes |
| 16–17 | load address (for `CODE` and `SCREEN`) or start line (for BASIC; `&FFFF` = do not start by itself) |
| 18 | speed of the blocks: 0 or 1 |
| 19 | number of blocks |
| 20–22 | free (0) |
| 23 | checksum: all the bytes before it XORed |

### A block

| Byte | Contents |
|---|---|
| 0 | `&5A`: "this is a data block" |
| 1 | block number (0–255) |
| 2–257 | 256 bytes of data (the last block is padded with zeros) |
| 258 | checksum: bytes 1–257 XORed |

So a file can be at most 64 KB: just enough.

---

## 4. What you see on the screen

### Loading
```
LOAD "GALAXIA"
Press PLAY on tape
Searching
Found BASIC "GALAXIA"
Loading block 07 of 31
```

- **During the pilot tone** the border flashes **green and violet**, changing colour at every edge: wide, slowly drifting stripes.
- **During the data** it turns **turquoise and blue**, in narrow, fast stripes.
- Files with another name are reported with `Skipping BASIC "OTHER"`, and the search goes on.
- **`SCREEN` files** load straight into video RAM, so you watch a game's loading screen appear block by block. The moment of the day in 1985.

### An error
```
Block 12 failed. Rewind a little and press PLAY
```
The Aurora then simply waits for block 12. If a block comes by that it already has, it skips it. ESC stops.

### Saving
```
SAVE "GALAXIA"
Press RECORD and PLAY, then any key
Saving block 07 of 31
```
The motor is switched on and off by the relay. Afterwards `VERIFY "GALAXIA"` can check that everything is on the tape properly.

### `CAT`
Reads the tape and shows only the headers, without loading anything:
```
BASIC  "GALAXIA"      7680
SCREEN "GALAXIA SCR" 12288
CODE   "GALAXIA MC"  23040
```

---

## 5. Commercial games and turbo loaders

After a short BASIC program, many games used their **own loading routine** in machine code: faster, with their own border pattern, and sometimes with music and a counter ticking down on the loading screen. A few studios became known for it. So the emulator must not only understand the ROM format, but also be able to play the raw signal.

---

## 6. For the emulator

Two kinds of tape file:

- **`.ATB`** (*Aurora Tape, Blocks*): the headers and blocks as bytes, for files in the ROM format. Small, and quick to load when the emulator's "turbo" is on.
- **`.WAV`**: the real sound, for turbo loaders and the full experience, beeps and all.

And of course: **the loading sound through the speaker**, as many recorders let you hear it. With a button to switch it off. 😄

---

## 7. Still open

- The exact `.ATB` format (a header with a version, then the blocks)
- How the emulator offers fast loading (all at once, or played faster with the stripes?)
- Whether a "cassette deck" appears on screen, with a counter and buttons
