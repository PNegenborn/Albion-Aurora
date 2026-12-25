# Albion Aurora: the cassette format

*Version 0.2: built into the ROM and the emulator (phase 5)*

The Aurora loads and saves programs on an ordinary cassette recorder. The hardware is simple: one bit in and one bit out (port `&40`, see [SYSTEM.md](SYSTEM.md)). Everything happens in software, by measuring the time between the edges of the signal in Z80 T-states (3.5 MHz, so 1 T-state = 0.286 µs).

---

## 1. The idea: reliable rather than fast

Tom and Mark hated the Spectrum feeling, and Neil Barraclough, who wrote the loader, had lost enough evenings to it himself: five minutes of waiting, then `Tape loading error` at the last moment, and all over again. So the Aurora loads **in blocks of 256 bytes**, each with its own number and checksum. If one block fails, the Aurora says which, and **you rewind a little and it carries on** from that block. (The BBC Micro did something similar.)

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

### What the ROM really writes
The ROM times every half wave with a delay loop, so its numbers are a little off the round ones above, and the reader has to allow for that (and for a worn tape):

| What | Written by the ROM |
|---|---|
| Pilot tone | 1444 T |
| Sync | 397 T, then 600 to 770 T (the code that runs in between adds to it) |
| Bit 0 | about 880 T and 935 T |
| Bit 1 | about 1700 T and 1755 T |
| Between bytes | the first half wave of the next byte is some 110 T longer |

**After the last byte of every record comes one more edge.** Without it, the last half wave would only end when something else happened, and its bit would be read as a 1 or not at all. (The first version of the ROM forgot this: the checksum of every header came out one bit wrong.)

### How it is read
The reader counts in a loop of 45 T-states until the signal changes: one "step". A bit is one full wave, measured as the steps of both half waves together:

| | Speed 0 | Speed 1 |
|---|---|---|
| Bit 0 | 35 to 41 steps | 15 to 21 steps |
| Bit 1 | 74 to 80 steps | 32 to 39 steps |
| Read as a 1 above | 57 | 26 |

(Measured while loading 600 bytes. The first version had 52 and 23: at speed 1 that left two steps between a 0 and a 1.)

A pilot tone is 256 half waves in a row of 22 to 39 steps; the sync is the first half wave after it of fewer than 16 steps. If the signal does not change for 256 steps (11,500 T-states, 3 ms), the reader looks again from the start, and checks whether ESC is down.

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
| 16–17 | load address: where the bytes came from (for BASIC `&4530`, which is ignored) |
| 18 | speed of the blocks: 0 or 1 |
| 19 | number of blocks |
| 20–22 | free (0) |
| 23 | checksum: all the bytes before it XORed, so that all 24 together give 0 |

### A block

| Byte | Contents |
|---|---|
| 0 | `&5A`: "this is a data block" |
| 1 | block number (0–255) |
| 2–257 | 256 bytes of data (the last block is padded with whatever was in the buffer) |
| 258 | checksum: bytes 0–257 XORed, so that all 259 together give 0 |

So a file can be at most 64 KB: just enough.

---

## 4. What you see on the screen

### Loading
```
LOAD "GALAXIA"
Press PLAY on tape
Found BASIC "GALAXIA"
Loading 7 of 31
```

The last line is printed over itself for every block. It is kept short so that it fits the 21 characters of `MODE 3` (an early version said "Loading block 7 of 31", wrapped onto the next line in `MODE 3`, scrolled the screen for every block, and missed the next one while it scrolled). A `SCREEN` file shows no count at all: the words would end up in its picture.

- **During the pilot tone** the border flashes **green and violet**, changing colour at every edge: wide, slowly drifting stripes.
- **During the data** it turns **turquoise and blue**, in narrow, fast stripes.
- Files with another name are reported with `Skipping BASIC "OTHER"`, and the search goes on.
- **`SCREEN` files** load straight into video RAM, so you watch a game's loading screen appear block by block. The moment of the day in 1985.

### An error
```
Block 12 failed. Rewind and PLAY
```
The Aurora then simply waits for block 12. If a block comes by that it already has, it skips it. ESC stops.

### Saving
```
SAVE "GALAXIA"
Press REC and PLAY, then any key
Saving 7 of 31
```
The motor is switched on and off by the relay. While it saves, the border shows the signal in pink and rose. Afterwards `VERIFY "GALAXIA"` reads the tape and compares it with what is in memory: `Verify failed` if anything differs. (A `SCREEN` file is only checked for its checksums.)

### `CAT`
Reads the tape and shows only the headers, without loading anything, until you press ESC (as on the BBC Micro, it then says `Escape`):
```
BASIC "GALAXIA" 7680
SCREEN "GALAXIA SCR" 16384
CODE "GALAXIA MC" 23040
```

A `SCREEN` file is all 16 KB of video RAM: whatever the mode, the picture, the tiles and the sprite table come back as they were. The palette and the mode do not: set those first.

---

## 5. Commercial games and turbo loaders

After a short BASIC program, many games used their **own loading routine** in machine code: faster, with their own border pattern, and sometimes with music and a counter ticking down on the loading screen. A few studios became known for it. So the emulator must not only understand the ROM format, but also be able to play the raw signal.

---

## 6. In the emulator

Under the computer stands a **cassette recorder**: a window with what it is doing and the time (`PLAY 0:12 / 1:30`), and the buttons **Rew**, **Play**, **Rec** and **Stop**. As on the real thing, the tape only moves while Play (or Rec) is down *and* the Aurora's motor relay is on. Inside, a tape is a list of half waves in T-states: playing sets the level on port `&40` bit 7; recording keeps the time between the edges the Aurora writes.

- **Real speed / Fast loading.** With fast loading on, the emulator runs up to 25 frames at a time while the tape moves, without sound. A program of a few seconds is in at once.
- **The sound.** The recorder's own little speaker: the tape is heard while it moves, in and out.
- **The tape stays in** between visits (kept in the browser as `.ATB`), and survives the Power button.
- **Tapes…** shows the tapes in the folder `tapes/` on the web server; the one you click goes in, with Play down.
- **Insert…** takes an `.ATB`, a `.WAV`, or a recording such as an `.MP3`; **Save .ATB** and **.WAV** take the tape out as a file; **New tape** gives an empty one.

Tape files:

- **`.ATB`** (*Aurora Tape, Blocks*): the records as bytes. `ATB`, a version byte (1), then for every record: its speed (0 or 1; 2 for a text in [BASICODE](BASICODE.md)), its length (2 bytes, low first), and its bytes. Going in, the emulator makes the signal with the exact timings of section 2; going out, it reads the records back from the half waves by the same rules as the ROM.
- **`.WAV`**: the sound, 8 bit at 44.1 kHz when it goes out; any PCM `.WAV` goes in (the edges are where the signal crosses the middle; hum and slow drift are taken off first, and soft recordings are no trouble). This is the way for turbo loaders, once there are any.

---

## 7. Still open

- Turbo loaders of the commercial games: none exist yet
- `MERGE` and `SAVE`/`LOAD … DATA` for arrays: not in the ROM (the Aurora Toolkit cartridge)
