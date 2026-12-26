# The FD-1 disc drive

The **FD-1** (1985) is a box for the expansion slot, with a 5.25 inch drive, a WD1770 controller and a 16 KB ROM of its own. In the emulator: click **Slot** and choose *FD-1 disc drive*.

An 80-track, double-sided 5.25 inch drive was what a serious home user could just about afford in 1985. A 3.5 inch drive also fits the connector: the disc format is the same.

## 1. The commands

With the FD-1 in the slot, the ordinary commands work on the disc:

| Command | What it does |
|---|---|
| `SAVE "name"` | the program. Also `SAVE "name" CODE start,length` and `SAVE "name" SCREEN`. If there is one already, it asks first |
| `LOAD "name"` | and `CODE [address]` and `SCREEN` |
| `LOAD ""` | shows the files of that type, and you type the number of the one you want |
| `VERIFY "name"` | compares |
| `CAT` | what is on the disc; after every 16 files it waits for a key |
| `ERASE "name"` | takes every file of that name away |
| `RENAME "old","new"` | |
| `FORMAT "disc name"` | makes a new disc ready, in about a minute. It empties the disc, so it asks first |
| `TAPE` / `DISC` | from now on SAVE, LOAD, VERIFY and CAT are for the recorder, or for the disc again |

Names have up to 12 characters. A program, a piece of code and a screen can have the same name. All commands work in a program too. A tape that loads its own parts wants `TAPE` first.

The FD-1 costs BASIC **not one byte**: `47824 bytes free`, as before.

Messages: `No disc in the drive`, `Not an Aurora disc (FORMAT it?)`, `No such file`, `Disc full`, `Too many files` (128), `The disc is write protected`, `Disc error on track 12`, `It needs a name`, `That name is taken`, `Verify failed`.

## 2. How fast

Measured at the real speed (300 turns a minute, 6 ms for a step of the head):

| | Disc | Cassette |
|---|---|---|
| A short program, motor running | 0.4 s | about 10 s |
| Load 32 K | 2.4 s | over 3 minutes |
| Save 32 K | 6.8 s | over 3 minutes |
| Hop It!, from `RUN` to the title page | 4 s | 2 minutes |
| `FORMAT` | 65 s | |

Saving is slower because every block goes through a buffer first, and the disc has to come round again. If the motor has stopped, it needs 1.2 seconds more to get up to speed.

## 3. Hardware

| Port | Read | Write |
|---|---|---|
| `&80` | status | command |
| `&81` | track | track |
| `&82` | sector | sector |
| `&83` | data | data |
| `&84` | bit 7 INTRQ, bit 6 DRQ | bit 1 = the side |

At 250 kbit/s a byte comes past every 32 microseconds: **112 T-states** of the Aurora. There is no DMA. The loop that waits for a byte, fetches it and stores it takes 106 at most.

The emulator does this for real: the disc turns, sectors come by at their own place, and a program that is too late gets *lost data*. Not there: reading a whole raw track, reading the next address, and a second drive.

The lowest two bits of a command that moves the head say how fast it steps, as in the data sheet of the WD1770: 0 = 6 ms, 1 = 12, 2 = 20, 3 = 30. The DOS always uses 6. Many steps in a row make a tone, of 167, 83, 50 or 33 hertz: about an E, the E below it, a G and a C. The emulator lets you hear every step at its own moment.

## 4. The format of the disc

80 tracks, 2 sides, 9 sectors of 512 bytes: 720 KB. Sectors are counted 0–1439: side 0 of track 0, side 1 of track 0, side 0 of track 1, and so on.

A track: 146 bytes `&4E`, then nine times [12 × `&00`, 3 × `&A1`, `&FE`, track, side, sector, 2, checksum, 22 × `&4E`, 12 × `&00`, 3 × `&A1`, `&FB`, 512 bytes, checksum, 84 × `&4E`], then `&4E` to the end.

| Sector | What |
|---|---|
| 0 | the label: `"AUFD"`, version 1, and at byte 8 the name of the disc (12 characters) |
| 1–2 | the block table: 2 bytes for each block. 0 = free, `&FFFF` = last of a file, else the next block |
| 3–10 | the directory: 128 entries of 32 bytes |
| 11–17 | not used |
| 18– | the blocks, numbered from 1: 474 blocks of 3 sectors. A block never crosses from one side to the other |

An entry: byte 0 = type + 1 (0 = free; types as on tape: 0 BASIC, 1 CODE, 3 SCREEN), 1–12 the name, 14–15 the length, 16–17 the address, 18–19 the first block.

A file that replaces another is written completely before the old one goes. First the data, then the block table, then the directory: if somebody pulls the plug, the old file is still there.

## 5. `.AFD` files

`AFD1`, one byte (1 = write protected), and then for each of the 160 track sides: 0 = never formatted, or 1 and nine sectors. A sector is 0 and one byte (it is full of that), or 1 and 512 bytes.

`tools/make-discs.js` makes the discs of the shelf (`discs/`) from the tapes. A new disc on the shelf is a line in `discs/discs.json`.
