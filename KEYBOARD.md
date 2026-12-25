# Albion Aurora: the keyboard

*Version 0.1 (draft)*

What the whole machine looks like is in [LORE.md](LORE.md#looks). How the Z80 reads the keyboard is in [SYSTEM.md](SYSTEM.md) (port `&20`). This document describes the keys themselves and the matrix.

---

## 1. The keyboard as you see it

A **real mechanical keyboard** with a soft, clear click: the part the press wrote about most. *"The finest keyboard on any home computer under five hundred pounds."*

- **Dark grey keys** with white legends, on the anthracite grey case.
- **Five function keys** above the keyboard, each in a colour of the northern lights: F1 green, F2 sea green, F3 turquoise, F4 blue, F5 violet. Together they form a gradient, like the band on the case.
- **The AURORA key** left of the space bar, with the logo on it. The machine's own "special" key (like the Commodore key on the C64).
- **A number pad** on the right, with ENTER, `+` and `-`, and **four cursor keys** in an inverted T.
- A **Caps Lock light** in the CAPS key.
- British layout, with `£` on SHIFT+3.

```
 [F1][F2][F3][F4][F5]

 [ESC][1][2][3][4][5][6][7][8][9][0][-][=][DEL]       [7][8][9][-]
 [TAB][Q][W][E][R][T][Y][U][I][O][P][[][]][RET ]      [4][5][6][+]
 [CTRL][CAPS][A][S][D][F][G][H][J][K][L][;]['][#]      [1][2][3][EN]
 [SHIFT][\][Z][X][C][V][B][N][M][,][.][/][SHIFT]       [0  ][.][TR]
       [AUR][          SPACE           ]         [↑]
                                              [←][↓][→]
```

*(TR: see below. The drawing is a sketch, not a blueprint.)*

### What the special keys do
| Key | Function |
|---|---|
| **ESC** | stops a BASIC program (`Escape`). For a machine that has hung there is the RESET button on the side. |
| **DEL** | deletes the character left of the cursor |
| **cursor left, right** | walk through the line you are typing; what you type goes in between |
| **CTRL** | with a letter: control codes (CTRL+G = beep, CTRL+L = clear screen) |
| **AURORA** + **0–9, A–F** | puts a **colour change** (colour 0–15) in a string or on the screen. That way you make coloured text simply while typing. |
| **AURORA** + cursor key | scrolls the screen in the editor |
| **F1–F5** | for programs: `INKEY$` gives them as codes &81 to &85. Planned for BASIC: `LIST`, `RUN`, `LOAD ""`, `SAVE "`, `CAT`, to be set with `KEY n,"text"`. That is **not in this ROM**, so at the `Ready` prompt they do nothing. |
| **TR** (number pad) | "Tape Rewind" according to the manual; in fact a second ENTER position that never got a job. Fans call it the **"Tom key"**. |

---

## 2. The matrix

10 rows × 8 columns. Select a row with `OUT (&20),r`, read the columns with `IN A,(&20)`. **Pressed = 0.** Column 0 is bit 0.

| Row | bit 0 | bit 1 | bit 2 | bit 3 | bit 4 | bit 5 | bit 6 | bit 7 |
|---|---|---|---|---|---|---|---|---|
| **0** | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| **1** | 9 | 0 | - | = | DEL | ESC | TAB | [ |
| **2** | Q | W | E | R | T | Y | U | I |
| **3** | O | P | ] | RETURN | A | S | D | F |
| **4** | G | H | J | K | L | ; | ' | # |
| **5** | \ | Z | X | C | V | B | N | M |
| **6** | , | . | / | F1 | F2 | F3 | F4 | F5 |
| **7** | KP 0 | KP 1 | KP 2 | KP 3 | KP 4 | KP 5 | KP 6 | KP 7 |
| **8** | KP 8 | KP 9 | KP . | KP ENTER | KP + | KP - | CAPS | TR |
| **9** | SPACE | ↑ | ↓ | ← | → | SHIFT | CTRL | AURORA |

- **Both SHIFT keys** are wired in parallel to the same position (row 9, bit 5).
- **Row 9 is the games row.** The cursor keys, the space bar and the three modifier keys sit together, so a game can read them with one `IN`. That was Tom's idea, and it is in the technical chapter of the manual.
- The matrix has **no diodes**. Press three keys that form three corners of a rectangle and the fourth seems pressed too (*ghosting*). Row 9 on its own does not suffer from it, but games that also use letters can run into it. Authentic, and the emulator imitates it.

---

## 3. How the ROM reads the keyboard

- **50 times a second**, in the frame interrupt: all 10 rows.
- **Debounce**: a key only counts once it is down for two scans in a row.
- **Repeat**: after 0.6 seconds (30 frames), then 12 times a second (every 4 frames). Can be changed with `KEY REPEAT`.
- **Buffer**: 16 characters. Type faster than BASIC can keep up and nothing is lost.
- `KEY(n)` in BASIC gives the state of matrix position `n` = row × 8 + column (so 72 = space bar, 73 = up arrow).

---

## 4. In the emulator

Your PC keyboard is the Aurora's. The **Keys** button picks how:

- **Keys: PC** (the default): every key types what is printed on *your* key. Press SHIFT+2 on a US keyboard and you get `@`, even though `@` is SHIFT+' on the Aurora: the emulator presses the Aurora's own key for that character, and holds the Aurora's SHIFT down or up as it needs, whatever your SHIFT does. Letters go by the letter, so AZERTY and QWERTZ keyboards work too. The pound sign is on the **`** key. The "dead" keys of the US-International layout (`'`, `"`, `^`, `~`) type straight away.
- **Keys: Aurora**: every key sits at its place in the Aurora's matrix, so SHIFT+2 is `"` and SHIFT+3 is `£`, as on the real machine. For the full 1984 experience, and for games that read the matrix themselves.

In both, these keys stay at their place: ENTER, the cursor keys, ESC, TAB, DEL (Backspace), the number pad, F1–F5, SHIFT, CTRL and AURORA (Alt).

**CAPS follows your PC's Caps Lock.** The Aurora starts with CAPS on, and a PC usually with Caps Lock off, so a key that simply passed through would always be the wrong way round. When the two differ, the emulator presses the Aurora's CAPS key by itself. So for BASIC, put Caps Lock on: its words are in capitals (`print` is a variable, `PRINT` is a command).

 A key with CTRL or AURORA held also goes by its place, so AURORA+0–F gives the colour codes.

---

### Pasting a listing

- **Ctrl+V** in BASIC types the text on the clipboard, **Ctrl+C** in BASIC copies the program in memory. In other programs these are keys of the Aurora, and **Ctrl+Shift+V** pastes there.
- The button **Listing…** shows the program as text, to change, copy or replace. This also works in a browser that keeps its clipboard shut.
- `emu/js/typist.js` presses the real keys of the matrix, a few frames each, and waits when the Aurora is behind. Meanwhile the emulator runs as fast as it can. ESC stops it.
- Curly quotes, long dashes and hard spaces from web pages become the plain ones. Commands must be in capitals, as always.

## 5. Still open

- Whether the AURORA key gets a fixed role in games
- The sound of the keys in the emulator (key click on or off?)
