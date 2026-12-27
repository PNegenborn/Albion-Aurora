# Albion Aurora: the real hardware

*Version 0.1 (draft): the design behind the circuit boards. The digital part of the main board starts the real ROM in simulation, up to `Ready`; nothing has been built.*

The other documents say what the Aurora does. This one says how to build one that really works. [SYSTEM.md](SYSTEM.md) and [IRIS.md](IRIS.md) lead: a program must not be able to tell the board from the emulator. The sums are in `tools/hw-check.js`; run it after every change here.

## 1. Decisions

| Subject | Choice |
|---|---|
| IRIS | an **FPGA board on four short cables** (Olimex iCE40HX8K-EVB), with level shifters to 5 V |
| Everything else | parts of 1984, in sockets: Z80A, eight 4164s, 27128, AY-3-8910, two 6264s, 74LS, PALs |
| Shape | a main board and a separate keyboard board, for the case of 476 × 198 mm in [LORE.md](LORE.md#looks) |
| Power | **approved, closed supply modules** inside the case. Mains is only on a small board of its own, never on the main board |

### Where it differs from the story
| Document | Says | Here | Why |
|---|---|---|---|
| IRIS.md 10 | a gate array in a 64-pin DIP | a module with at least 60 signals | there is no gate array to buy; the two extra signals turn the level shifters round |
| SYSTEM.md 1 | one PAL | two | one for memory, one for ports: one PAL has too few pins to decode ports exactly |
| IRIS.md 2 | sync not worked out | section 5 | a television needs exact numbers |

## 2. The boards

1. **Main board**: everything except keys and mains. Sockets along the back in the order of LORE.md; joysticks, volume and RESET on the right-hand side.
2. **Keyboard board**: 81 switches on 80 matrix positions (two SHIFTs share one), at 19.05 mm. The key block is 23.25 keys = 443 mm wide. No diodes: the ghosting is authentic. The light in CAPS. A 20-way flat cable with a plug that fits one way: 10 rows, 8 columns, light, ground. The board: chapter 14. The holes are for Cherry MX switches in a metal plate; the plate also holds the stabilisers under the wide keys. Deskthority dates the MX family to 1983, but the clicking one it can only show from July 1985, so the click of October 1984 is not proved. SPACE (8 keys wide) and the right SHIFT (2.5) are sizes nobody sells caps for today: those have to be made.
3. **Supply**: bought modules, in the corner behind the joysticks (chapter 8). The main board leaves that corner free, so it is L-shaped (chapter 13).

## 3. Processor and memory

- **Clock.** 14 MHz oscillator → 74HC counter → 7, 3.5 and 1.75 MHz. The Z80 clock needs a high level of at least Vcc − 0.6 V, which 74LS does not reach: it gets a 74HC driver of its own. The divider is on the board and not in IRIS, so that the processor can be tested before IRIS works. A clock on CLKIN takes over from the oscillator at power-on (genlock).
- **Reset.** A supply monitor holds `/RESET` for some 200 ms; the slot can pull it low too. The RESET button goes through a debouncer to `/NMI`, and to bit 7 of port `&00`.
- **DRAM.** Eight 4164-15. `/RAS` follows `/MREQ`; a delay line switches the address multiplexers (2 × 74LS157) after 40 ns and gives `/CAS` after 80 ns. The gates for `/RAS` and `/CAS` may take 15 ns at most (74LS00, 02, 04 or 10). No `/CAS` during refresh.
- **DRAM data out** goes through a 74LS244 that is open only when RAM is really read. That gives "writes always go to RAM" under both ROMs, and it makes the late write of the Z80 harmless.
- **Control lines.** The Z80 can sink only 1.8 mA, and `/RD` and `/WR` go to more chips than that allows. Two gates of a 74LS244 make `/RDB` and `/WRB` for the port strobes. 74S inputs (2 mA) never hang directly on the Z80.
- **Data bus** has 4.7 kΩ pull-ups: unused ports read `&FF`, and so does the interrupt acknowledge, as in the emulator. The AY can pull only 1.6 mA low and the Z80 1.8 mA. So the latches of the ports hang behind one 74LS244 of their own, and a card in the slot may load a data line with 0.2 mA: one 74LS244 or 245.

> **Buy the right 4164.** The Z80 refreshes 7 address bits. Only the type with **128 rows in 2 ms** works. The Texas Instruments TMS4164 wants 256 rows in 4 ms and **will lose its memory**. **OKI MSM3764A-15** and **Fujitsu MB8265-15** are right by their data books. Pin 1 of the Fujitsu is `/RFSH` and must be high; on the OKI it is not connected. So the board ties pin 1 to +5 V through 1 kΩ, and both fit.

### PAL 1: memory
| Output | Active when |
|---|---|
| `/ROMCS` | read, `&0000`–`&3FFF`, ROM bit = 1 |
| `/EXPROM` | read, `&C000`–`&FFFF`, expansion bit = 1, `/PRESENT` = 0 |
| `/RAMOE` | read, and neither of the two above |
| `CASEN` | memory cycle and not refresh |

With an empty slot the RAM shows at `&C000` even with the expansion bit on, as in SYSTEM.md 5.

### PAL 2: ports
Both PALs are the fast PAL16L8A (25 ns). The ten inputs of this one are A0–A7, `/IORQ` and `/M1` (high, so that an interrupt acknowledge selects nothing). Every port is decoded exactly, without mirrors.

| Select | Ports | Goes to |
|---|---|---|
| IRIS | `&10`–`&13` | FPGA module |
| SYS | `&00` | latch: ROM bit (1 after reset), expansion bit, CAPS light. Read: bits 0–1, bits 2–5 = 1, `/PRESENT`, RESET button |
| KBD | `&20` | 74LS175 → 74LS145 for the row; 74LS244 for the columns |
| AY | `&30`–`&31` | BDIR = write; BC1 = (write and A0 = 0) or (read and A0 = 1); in 74S gates, because reading is tight |
| CAS | `&40` | latch for level and motor; the comparator on bit 7, other bits 1 |
| PRD, PST | `&50`, `&51` | 74LS374 for the data; a one-shot of 2 µs for the strobe |

BUSY has a pull-up: no printer means busy, as it should.

## 4. Timing

At 3.5 MHz, with the worst values of the Z80A and an allowance for a heavily loaded bus:

| What | There is | Needed | To spare |
|---|---|---|---|
| DRAM fetch, by `/RAS` | 309 ns | 223 ns | 86 ns |
| DRAM fetch, by `/CAS` | 309 ns | 273 ns | 36 ns |
| DRAM column address before `/CAS` | 79 ns | 77 ns | **2 ns** |
| DRAM precharge before refresh | 123 ns | 100 ns | **23 ns** |
| DRAM refresh, all rows | 2 ms | 0.84 ms | |
| 27128-25, from the address | 426 ns | 290 ns | 136 ns |
| AY-3-8910 read | 589 ns | 565 ns | **24 ns** |
| 6264-15, one IRIS slot | 286 ns | 200 ns | 86 ns |

The 2 ns look thin, but they are what is left when the slowest 74LS157, the quickest gate and both errors of the delay line come together. The next tap, at 100 ns, would leave only 16 ns for the fetch.

### Checked against the data books
| Part | Source | Result |
|---|---|---|
| Z80A | SGS Z8400 | as used |
| 4164-15 | Fujitsu Memory Data Book 1982 (MB8265-15); OKI Memory Data Book 1983 (MSM3764A-15) | access, precharge and 128 rows in 2 ms confirmed; pin 1 found |
| 27128-25 | Hitachi IC Memories Data Book 1984 (HN4827128G-25) | 250 and 100 ns confirmed; lets go of the bus in 85 ns, not 60 |
| 6264-15 | the same (HM6264P-15) | confirmed |
| AY-3-8910 | General Instrument data sheet | confirmed; it wants the register number 400 ns before the end of the write, and gets it |
| 74LS157, 175, 244 | TI TTL Data Book, 2nd edition, 1981 | **74LS157: 27 ns from its select, not 20** |
| PAL16L8A | MMI PAL Handbook, 3rd edition, 1983 | 25 ns |

Two mistakes came out. `/CAS` used to come after 60 ns, which with a slow 74LS157 is before the column address. And the pull-ups were 2.2 kΩ, more than the AY or the Z80 can pull low. Both are changed above. The Intel 27128 table could not be read in the scan, so Hitachi's stands in for it. The 74LS145, 374 and 74S parts, the FPGA board and the level shifters still have the usual values.

## 5. IRIS

**60 signals**: VRAM 13 + 16 + 3; processor 8 + 2 + 3; `/INT`, `/RESET`, 14 MHz; RGB 6; HSYNC, VSYNC, CSYNC, pixel clock; 2 for the direction of the shifters.

- Everything that can carry 5 V towards the FPGA goes through 74LVC245s. Its 3.3 V outputs are high enough for the Z80, LS and 6264 inputs.
- `/INT` goes through an open-collector gate, because the slot uses it as well.
- **The module: Olimex iCE40HX8K-EVB, rev. B1.** On 24 December 2026 the maker had it in stock for €29.95. Its KiCad files are public, so the sizes and pins below come from the board itself.

| | |
|---|---|
| Size | 65 × 67 mm; four 3.3 mm holes, 39 × 44 mm apart |
| Connectors | EXT1–EXT4: 2 × 20 contacts, **1.27 mm**, for flat cable (so it is not a socket) |
| Free FPGA pins | 191, all at 3.3 V; IRIS needs 60 |
| Power | +5 V on contact 1 of each plug |

- **Every signal between two grounds.** The plugs have only three ground contacts. So the signals are on odd contacts only, and the main board grounds the even ones from 8 on. Keep the cables short, 10 cm at most. The pins are in `hardware/iris/iris_olimex.pcf`.
- **Reset waits for the FPGA.** It reads its program from flash at power-up; until its CDONE is high, `/RESET` must stay low.
- **Programming** is over SPI at 3.3 V on the connector PGM1, with a separate programmer.
- **Nothing extra is used**: not the fast SRAM on the module, not its 100 MHz clock, no PLL and no block RAM. IRIS stays a chip of 14 MHz with two 6264s.
- The others: the Alchitry Cu V2 has 79 pins, but on 0.4 mm connectors. The QMTECH boards have 2.54 mm headers, but need the maker's own software, so IRIS was not tried on them.

### The Verilog
`hardware/iris/iris.v` is the whole chip, in plain Verilog-2001 with one 14 MHz clock. `node tools/test-iris.js` compares it with the emulator, in about a minute; it needs Icarus Verilog. The video RAM in the test is a 6264 of 150 ns behind level shifters that gives rubbish until its access time is over.

- **What is proved**: all four modes, sprites, scrolling, both revisions, the interrupt flags and the ports, dot by dot on random memory and on scenes of six games.
- **What may differ**: a line in which the program changes something while it is drawn. The emulator draws a whole line at once, the chip follows the beam.
- **It fits** the FPGA of the Olimex, with its real pins: 23 % of the cells, and 46 to 50 MHz in two runs, where 14 is needed (`tools/synth-iris.mjs`). From clock to pin takes at most 14 ns and from pin to register 18 ns, inside the 50 ns that the 200 ns for the 6264 leaves for it.
- **The reset must last at least 10 µs**: IRIS fills its registers one by one meanwhile.
- **What is not proved**: the real board, its cables and its level shifters.

### Could it have been made in 1984?
The first Verilog came to some 10,800 to 12,400 gates. The second, which gives the same picture dot for dot, to **5,400 to 6,500** (`tools/count-iris.mjs`; the low figure counts transistors, the high one whole library cells, both with the usual sizes for CMOS and not those of one maker). What made the difference:

- Fine scroll moves the moment of fetching, so there is no delay line of eight pixels.
- Half a tile goes straight from the RAM into the shift register.
- Mirroring is done once, on the way in, for tiles and sprites.
- A sprite is fetched as soon as it is found, so there is no list of sprites.
- Registers, palette and sprite patterns are latches (3 to 4 gates a bit) and not flip-flops (6 to 7). `node tools/test-iris.js --latches` tests it that way.
- The palette has one way out, used by turns by the picture and the processor.
- The default palette is written during the reset, one register at a time.

IRIS.md first said 3,500 gates in 40 pins. A sprite takes 500 to 620 gates, so four take over 2,000, and what is left without any is already some 3,400. So IRIS.md now says 6,000 gates in a 64-pin DIP, which holds the 58 signals and 6 pins for power. LSI Logic's manual of 1985 has arrays of up to 10,000 gates; what could be ordered in 1984 has not been found yet. Until then the size is likely for 1984, but not proved.

### Sync, new
One line of 448 pixel clocks = 64 µs:

| Picture | Right border | Front porch | Sync | Back porch | Left border |
|---|---|---|---|---|---|
| 256 | 54 | 11 | 33 (4.71 µs) | 40 | 54 |

Lines 0–191 picture, 192–247 border, 248–255 VSYNC, 256–272 black, 273–311 border. CSYNC has its broad pulses in the first three lines of VSYNC. Interrupts stay where IRIS.md puts them.

## 6. Picture and sound out

**RGB.** A 74HCT244 makes sharp levels of 0 and 5 V out of the six lines, a resistor ladder turns two bits into four levels, and an emitter follower drives the cable: 0.7 V from black to white in 75 Ω, on a black of about 0.2 V. All of it hangs on a filtered +5 V of its own. Sync on pin 4 is TTL, with 330 Ω in series: about 1 V in a 75 Ω input.

**VIDEO.** The MC1377P with the circuit of its data sheet, at 12 V. Two things are different:
- **The colour filter** is one 22 µH coil with a trimmer instead of the TOKO transformer, which nobody sells any more. It loses the 3 dB the data sheet wants.
- **The brightness** goes through three small coils that delay it by about 150 ns, as long as the colour filter takes.

Its maker stopped long ago: **buy the MC1377P before the board is final.** We could not confirm that it could already be ordered in 1984.

**TV.** A UHF modulator for channel 36 is a bought box with its own socket, on a 4-way header: +5 V, ground, picture, sound. The one to buy is the **Astec UM1286**: it carries sound, which the UM1233 of the Spectrum does not. The Memotech MTX used it. Its own data sheet was not found, but that of its sister UM1285-8 was: sync at 2.2 V, white at 2.68 V, so about 0.5 V of picture. RV1 gives from 0 to about 1.2 V and RV2 a bias from 0 to 5 V, so both reach it (by hand calculation, not simulated). There is no clamp, so the level shifts a little between a dark and a bright picture. RV3 sets the sound. Many modern televisions no longer have an analogue tuner, so nothing else depends on it.

**Sound.** 1 kΩ on each AY channel, then a mixer with SOUNDIN, a follower, and from there to HI-FI, to the modulator, and through the volume control to an LM386N-1 on +5 V and the speaker (8 Ω).

**Cassette.**
- **EAR**: a filter from about 100 Hz to 15 kHz, two diodes that cut the signal off at 0.7 V, and an LM393 with a little hysteresis. Good from 0.15 to 6 V.
- **MIC**: about 20 mV.
- **REM**: a relay with a 1 A contact, driven by a BC337. A snubber spares the contact.

**Setting up**: CT1 for the exact 4.433619 MHz, CT2 for the strongest colour, RV1 to RV3 for the television.

## 7. The expansion slot

50 contacts, 2.54 mm. A = component side, B = solder side.

| | A | B | | A | B |
|---|---|---|---|---|---|
| 1 | +5 V | CLK 3.5 MHz | 14 | A11 | `/WR` |
| 2 | ground | ground | 15 | A12 | `/WAIT` |
| 3 | A0 | D0 | 16 | A13 | `/INT` |
| 4 | A1 | D1 | 17 | A14 | `/NMI` |
| 5 | A2 | D2 | 18 | A15 | `/RESET` |
| 6 | A3 | D3 | 19 | `/M1` | `/EXPROM` |
| 7 | A4 | D4 | 20 | `/RFSH` | `/PRESENT` |
| 8 | A5 | D5 | 21 | `/HALT` | HSYNC |
| 9 | A6 | D6 | 22 | `/BUSRQ` | VSYNC |
| 10 | A7 | D7 | 23 | `/BUSAK` | pixel clock |
| 11 | A8 | `/MREQ` | 24 | SOUNDIN | ground |
| 12 | A9 | `/IORQ` | 25 | +12 V | CLKIN |
| 13 | A10 | `/RD` | | | |

`/EXPROM` comes from the computer: a cartridge can connect it straight to the chip select of its ROM. `/INT`, `/NMI`, `/RESET`, `/WAIT` and `/BUSRQ` have pull-ups; a card may only pull them down.

The fingers are 1.40 mm wide and 8.89 mm deep, as the sheet of the EDAC 345 series asks. New here: a **slot for a key between 4 and 5**, so that a card with a key cannot go in the wrong way round. The board needs gold on the fingers and a 45° bevel.

## 8. Power

### What it needs

Added up chip by chip from data sheets, for +5 V:

| | Without a card | With a card of 0.5 A |
|---|---|---|
| typical | 1.2 A | 1.7 A |
| every chip at its maximum, at the real clock and wiring | 2.5 A | 3.0 A |
| the bare maxima added | 3.0 A | 3.5 A |

At +12 V: 70 mA at most for the MC1377 and the sound filter, and 100 mA allowed for the slot. Estimates, not from a data sheet: the FPGA board (200 mA), the UHF modulator (60 mA) and the card. No data sheet was found for the exact delay line. About 2,050 µF hangs on the +5 V.

### The choice

- **+5 V: RECOM RACM30-05SK/277**, 6 A, also at 60 °C in still air at 230 V (its data sheet, page 6). 52.5 × 40 × 25.5 mm. It may start into 10,000 µF, and it is specified with its output earthed.
- **+12 V: TRACO TMR 3-0512**, a converter from the 5 V: 250 mA, 21.8 × 9.1 × 11.2 mm. So only one module is on the mains. It adds about 0.5 A at 5 V, which makes **3.5 A** in the worst realistic case.
- The Mean Well modules considered before are out: the IRM-30-5 is too big, and the IRM-20-5 gives only 2.8 A at 60 °C.

### Does it fit?

By calculation only: **yes, because POWER moved up** (decided on 25 December 2026; the drawing in the manual shows it). At the old height, 27 mm above the base plate, the terminals of the switch would be inside the module. At 42 mm, with the rocker lying on its side, there are 4.5 mm between them. The TV socket must be a bare socket; the modulator hangs under the lid (chapter 12). **RESET moved forward** (also decided on 25 December 2026): from 183 to 160 mm from the front, 23 mm, for the MAINS inlet is inside the corner. Behind the wall there is now room for 10 mm instead of 8. The volume wheel had to make way: from 158 to 145.5 mm. It may be 13 mm deep behind the wall, because of the mains terminal of the supply board. `tools/hw-check.js` keeps 8 mm from everything live. It is tight: 1.2 mm between joystick 2 and the wheel, 1.0 mm between the wheel and the cap of RESET. **The mains wires must be tied down**, away from both.

### The mains part: to be checked by somebody qualified

Nothing here has been checked against the standard (EN IEC 62368-1) itself; the figures come from application notes and test reports.

- **The steel base plate is connected to mains earth**, with a screw used for nothing else. The 0 V goes to earth at one point, through a link that can be opened.
- 8 mm between mains and low voltage. The pins under the board come closer than that to the plate, so an insulating sheet goes between them.
- A fuse of T 2 A H 250 V in the inlet, a double-pole switch, covers over everything that is live.
- **Too high a voltage.** The module only steps in between 7.5 and 9.75 V, and that can destroy the old chips. The supply board has a cut-off of its own at about 6 V (chapter 15).
- First start with a dummy load and without the main board.

## 9. The road to a working board

Each step must work before the next one costs money.

1. ~~**IRIS in Verilog**~~ (done), compared with `emu/js/iris.js` pixel by pixel, in all four modes, on the pictures of the existing games.
2. ~~**The whole board in simulation**~~ (done, see chapter 10): the pins of a Z80, the PALs, a DRAM model that checks its own timing, and the real `aurora.rom`, up to `Ready`.
3. **Choose the parts**: FPGA module, 4164s, MC1377, keys, UHF modulator. Data sheets checked, sizes measured. The sockets on the boards are chosen (chapter 12).
4. **Schematic** in KiCad, electrical rules check without errors. All three boards are done (chapters 11 and 15).
5. **Layout**: four layers (ground and +5 V inside), a capacitor at every chip, short `/RAS`, `/CAS` and clock tracks. Design rules check without errors. Done for the main board (chapter 13) and the keyboard board (chapter 14) and the supply board (chapter 15).
6. **Build in stages**, with a measurement at each: supply, clock and reset, Z80 with ROM, DRAM, IRIS, sound, cassette, printer, slot.

## 10. The board in simulation

`hardware/board/board.v` is the digital part of the main board in Verilog: each chip with its delays, wired as in chapters 3 to 5. The memories, the AY and the 74LS latches check their own timing. `tools/test-board.js` runs it.

**How it works.** The emulator runs the ROM from power-on, with rubbish in both memories, and writes down every bus cycle. A model of the Z80A's pins, with the slowest times of its data sheet, plays them on the board. Every byte the board gives must be the byte the emulator read, and `/INT` must be low at exactly the right instructions. A Z80 that gets the same bytes at the same moments does the same thing next.

**Result** (`--all`, 24 December 2026): from power-on to `Ready` in frame 192 and a little further, 196 frames in 28 stretches, plus a program of its own that uses every port and the RAM under the ROM. In all 3.4 million bus cycles, 3.2 million bytes read and 7,322 interrupts, with not one wrong byte and no complaint from any chip. At the end of each stretch RAM and video RAM are the same as in the emulator. The picture is too, except on lines a program changes while they are drawn.

A short run (two frames in six places) is also right with every chip about four times as fast, with the worst mixture of slow address and quick `/CAS` (`--skew`), and in all four positions the slots of IRIS can have against the clock of the Z80. That position is chance at power-on.

**Would it notice a mistake?** Fourteen deliberate faults were tried and found: among them a ROM that opens during writes, no writes under the ROM, a 4164 with 256-row refresh, no pull-ups, an EPROM of 450 ns, and `/CAS` back at 60 ns.

**What it does not prove**
- What happens **inside** the Z80: that comes from the emulator.
- `/NMI` and the RESET button, a cartridge in the slot, the printer's strobe and the cassette signal.
- Noise, reflections and the supply. Picture, sound and cassette have a test of their own (chapter 11).

## 11. The schematic

Open `hardware/kicad/aurora.kicad_pro` in KiCad 10. Seven sheets, 325 parts: processor and clock, memory, ports, IRIS, slot and supply, picture, sound and cassette.

**How it is made.** `hardware/kicad/parts.js` lists every part and what is on each of its pins. `tools/make-schematic.js` draws the sheets from it, with the symbols of KiCad itself. **A change made by hand in KiCad is lost at the next run: change `parts.js`.** Wires are drawn as short stubs with a name; the same name is the same wire. The AY-3-8910, the delay line and the MC1377 are not in KiCad and have a symbol of our own (`albion.kicad_sym`).

**The keyboard board** is a project of its own, `hardware/kicad/keyboard/keyboard.kicad_pro`, drawn by the same tool from `hardware/kicad/keyboard.js`. That file also says where every key sits, in millimetres, for the layout.

**Checked**
- `node tools/make-schematic.js --check`: KiCad's electrical rules give 0 errors, and the netlist KiCad exports is the same as `parts.js`. Eight warnings remain. Three are about U47, a 74LVC245A that is wired to work in one direction only, which KiCad cannot know. Five say that our copies of two transistor symbols are written down differently from KiCad's.
- `node tools/test-board.js --schematic`: the real ROM on that netlist. `tools/netlist-board.js` turns it into Verilog, every chip by its pin numbers (`hardware/board/chips.v`), so a wire on the wrong pin is a fault in the test as it would be on the board. **Result** (`--schematic --all`, 24 December 2026, some 15 minutes): all 29 stretches right, 3.4 million bus cycles and 7,322 interrupts without a wrong byte. A short run is also right with fast chips, with `--skew` and in another position of the clock. Fourteen pairs of wires swapped on purpose (`--spoil U16.2=U17.2`) were all found. One of them only after the test itself was made stricter: it could not tell ROM from RAM behind bit 0 of port `&00`, because both held the same bytes.
- `node tools/test-analog.js` (a minute or two): the picture, sound and cassette circuits in ngspice, taken from the same netlist. Levels with 1% resistors and the best and worst transistors, the filters with 10% coils, and the cassette for real: a program SAVEd by the ROM goes through a simulated recorder and the drawn EAR circuit, and the ROM must LOAD and RUN it. Right with six recorders, from very soft to very loud, one of them cheap, hissing and unsteady, at both speeds. Ten deliberate faults: all found, three of them only after the checks were made sharper.
- `node tools/test-keyboard.js` (a few seconds): the real ROM on the drawn switches, through the cable and the plug of the drawn main board. All 81 give what is on their cap, also with each SHIFT, and with CTRL and AURORA; ESC stops a program that was typed on them. A column is high again in time for the next row, even with a whole column held down (2.6 µs of the 2.9 there are; the capacitance of cable and board is an estimate, so keep the cable under 30 cm). `test-board.js --schematic` has the drawn keyboard on the drawn main board too. Twelve pairs of wires swapped on purpose were all found.
- The equations of the two PALs in `hardware/board/pal1.pld` and `pal2.pld` are the ones that were simulated.

**Not checked by this**
- The inside of the MC1377, the LM386 and the crystal oscillator. The parts around them were checked against the data sheet; the colours on a real television were not.
- How loud the AY really is: 1 V per voice was assumed.
- The pin numbers of the AY-3-8910 and the MC1377 come from their data sheets, typed in by hand, and the simulation uses the same numbers. Look at them once more with the part in hand.
- **The delay line, U12.** The DDU7-100 has ten taps, not five as first drawn; the symbol is corrected. The board uses only pins 1, 4, 6, 7 and 14. In the Dallas data book of 1992 those are input, 40 ns, 80 ns, ground and +5 V on the 10-tap DS1010-100 as well as on the 5-tap DS1000-100, so either fits. Dallas calls both pin-compatible with the hybrid delay lines; a data sheet of the DDU7 itself was not found. The Dallas parts may be off by 5 % or 2 ns, whichever is more: 2 ns and 4 ns at these taps. The sums of chapter 4 allow 5 ns at both, so they still hold.
- A wrong symbol in KiCad's library would be wrong in the test too.
- The test treats resistors up to 100 Ω as wire, and leaves out the decoupling capacitors, the printer's strobe, RESET, CLKIN and the expansion slot.
- The footprints KiCad does not have come from `tools/make-footprints.js`, from the drawings of the makers (chapter 12). They have not been laid on a real socket: print them 1:1 and do that before ordering.

**Not of 1984** on these sheets: the FPGA board and its four 74LVC245A level shifters. A real IRIS would need neither.

## 12. The sockets

| Socket | Type | On the board | Remarks |
|---|---|---|---|
| VIDEO | Same Sky RCJ-014, yellow phono | J14 | |
| RGB | Same Sky SDS-60J, 6-pin DIN | J13 | shell on pin 5, ground |
| HI-FI | Same Sky SDS-50J, 5-pin DIN | J16 | the 3-pin SDS-30J is discontinued. A 3-pin plug fits; pins 4 and 5 are not connected |
| CASSETTE | Same Sky SDS-50J, 5-pin DIN | J19 | shell on pin 2, ground |
| PRINTER | Assmann A-57/36 FR/KL, 36-way Centronics with wire clips | J4 | RS no longer sells it. Abra Electronics listed a 57LE-40360, right angle, in stock: compare its drawing first. Others with 2.16 mm pitch, rows 4.29 mm apart and board locks 59.6 mm apart fit too |
| EXPANSION | the edge of the board itself | J11 | a cartridge gets an EDAC 345-050-520-202 or the like |
| Joysticks | 9-pin D, pins, right angle | J5, J6 | KiCad's own footprint; the shell is ground |
| TV | a bare socket in the back wall | – | a short coaxial lead to the UHF modulator, which is on J15. Astec UM1286: chapter 18 |
| MAINS, POWER | panel parts: IEC inlet with fuse, double-pole red rocker | – | candidates: Schurter 6220 (hole 27.6 × 31.5 mm), **Marquardt 1855.1102**, red (hole 12.9 mm wide, 19.2 to 19.8 mm long, by the thickness of the wall). It takes 50 A of capacitive inrush (its data sheet); the supply draws 30 A |
| Volume, RESET, speaker | panel parts on a cable | J17, J2, J18 | see chapter 18 for the volume wheel and RESET |

**The place of the UHF modulator.** Flat under the lid, above HI-FI, CASSETTE and the FPGA board: 194 to 262 mm from the MAINS side, 161.5 to 194.5 from the front, 27.2 to 49.2 above the base plate.

- **It may be 68 × 33 mm and 22 mm thick at most.** The sister type UM1285-8 is 66.2 × 32.2 mm between its tabs; its sheet does not give the thickness. Measure the real one before making anything for it.
- Its own socket is on a long side and points to the front. There are only 13 mm there, before the keyboard board: solder the coaxial lead, or use a flat angled plug. The lead to the TV socket is about 15 cm, the one to J15 about 10.
- **Not nearer to the supply**, though there is room and the leads would be shorter: the air slots end at 190 mm, and the warm air goes out there. The sister type is specified to 45 °C only, and the inside of the case may well get warmer. Measure the temperature there in the first hours.
- It lies on a ledge of the back wall and on a strip between two posts of the lid (chapter 19). Its metal case is 0 V, so it must not touch anything on mains earth: the 0 V goes to earth at one point only (chapter 8).
- By calculation, with 0.5 mm to spare at the tightest. `tools/hw-check.js` and `tools/make-case.js` keep watch.

**Checked** by `node tools/make-footprints.js`: every pin of every part on both boards has a pad (1,761 and 184 pins), and the sockets fit side by side at the places of the drawing in the manual. The narrowest gap is 3.4 mm, between CASSETTE and the folded-out clip of PRINTER.

**Not certain**
- **Which row of PRINTER is 1 to 18.** The order seen from outside comes from a guide by Winford. That the upper contacts go to the row farthest from the edge follows from the shape; the drawing does not say it. Measure it with a meter on the real socket: a mistake swaps every signal with its ground.
- Whether these exact types are from 1984. The kinds of socket are; the drawings are younger.

Drawings: Same Sky SDS-J and RCJ-01, Assmann ASS 0361 CO rev 04, EDAC 345/395.

## 13. The main board

`hardware/kicad/aurora.kicad_pcb`: 469 × 148.5 mm, L-shaped, four layers. Signals on the outside, ground and +5 V inside. All 325 parts are on it and every connection is made: 31.5 m of track and 341 holes between the layers.

**Do not change it by hand**: scripts make it, in this order.

1. `tools/place-board.js` looks for a place for every part and writes `placement.json`. Fixed are the sockets, the slot, the edge and the mounting holes.
2. `tools/make-board.py dsn` (with the Python of KiCad) makes the board without tracks, and a file for the router.
3. Freerouting 2.6.0 draws the tracks: `aurora.ses`.
4. `tools/make-board.py ses` puts them on the board and fills the planes. It also widens eight pieces of track that the router made too thin, and moves one away from the key slot.
5. `tools/make-board.py check` runs the design rules of KiCad, and compares the board with the schematic.

After a new placement steps 2 to 5 have to be done again.

### Checked

- **Design rules: 0 errors, 0 connections missing, no difference with the schematic.** 207 warnings are left, all about printing: numbers that overlap an outline, and outlines of sockets that pass the edge.
- **`/CAS` against the column address.** There are 2 ns to spare (chapter 4). Along the tracks the address travels at most 108 mm further than `/CAS` to the same chip, and the select of the 74LS157s 45 mm: together 1.1 ns. It fits, with about 1 ns left in the worst case of everything.
- **The data bus** is long: up to 0.68 m a line. With the chips and a card that is about 190 pF, an estimate. The Z80A is meant for no more than 200, and the 30 ns in chapter 4 covers it. A card in the slot must therefore be light: one chip a line.
- **The FPGA board** lies between the picture chips and the processor, so that its four flat cables stay under the 10 cm of chapter 5.

### Not certain

- **The height.** The board lies partly under the sloping keyboard. Tall parts are kept away from the front by a sum that takes walls of 2.5 mm and a height for the keyboard board. That sum was 1.4 mm too kind for a board on 5 mm spacers. On 3 mm it is right again: chapter 19. No case has been measured, for there is none.
- **Noise and radiation** are not simulated.
- **Before ordering**: lay the real parts on paper first (chapter 16).

## 14. The keyboard board

`hardware/kicad/keyboard/keyboard.kicad_pcb`: 460.9 × 124 mm, two layers, 8.5 m of track and 43 holes between the layers. Here too, scripts make it: `keyboard.js` says where everything sits, `tools/make-keyboard.py` (`dsn`, `ses`, `check`) does the same steps as in chapter 13, and the tracks are in `keyboard.ses`.

- **The plug is under the board**, right of F5, and opens to the back. The chips under it on the main board leave 2.7 mm.
- **A step in the right-hand edge.** By the sums the front joystick socket stands about 1.5 mm higher than this board hangs, so the board stays clear of it.
- **Seven M3 holes**: four in the corners, one in the gap left of the number pad, two between the keys.
- **The light sits inside the CAPS switch**, with its legs through it. KiCad calls that an overlap; the check knows it is meant.

Checked: design rules 0 errors, 0 connections missing, the same as the schematic, every switch within 0.01 mm of its place. `tools/test-keyboard.js` still gets every key right. The longest column is 724 mm of track, about the 50 pF that test reckons with (an estimate).

The metal plate that holds the switches: chapter 17. The trial on paper: chapter 16.

## 15. The supply board

**This is the only board with mains on it. Somebody qualified has to check it, and the wiring around it, before the plug goes in.** Everything below is calculation and simulation; nothing has been built or measured.

`hardware/kicad/supply/supply.kicad_pcb`: 104.9 × 48.6 mm, two layers, 24 parts and five M3 holes. `supply.js` says what is on it and where, `tools/make-schematic.js supply` draws the schematic, and `tools/make-supply.py` (`dsn`, `ses`, `check`) makes the board. The tracks are in `supply.ses`; the mains tracks are drawn by the script, not by the router.

- **J1**: N and L, from the switch. Mains earth does not come on this board but goes straight to the base plate. The fuse is in the inlet.
- **PS1** makes the 5 V, **U1** the 12 V, with a coil and a capacitor before and after it.
- **J2** is pin for pin the same as J12 on the main board. **J3** is the wire from 0 V to the earth screw.
- **J4** is the green light on the ridge: an LED on two wires of about 25 cm, along the lid. Pin 1, the square pad, is for the long leg. R7 (270 Ω) gives it about 10 mA. It hangs on the 5 V, so it goes out when the cut-off fires. R4 and R7 stand upright: there was no other room.
- **A corner is cut away** under the MAINS inlet and its wires.

### The cut-off

A TL431 watches the 5 V. Above the limit it fires a thyristor (BT151) that shorts the 5 V. `tools/test-supply.py` tries it in ngspice, from the netlist of the drawing:

- It fires at 5.93 V; with the worst parts between 5.81 and 6.06 V. The module gives about 5.2 V at most, and old TTL stands 7.
- If the voltage runs away at 6 V per millisecond, it stops at about 6.2 V.
- Switching on does not fire it.
- **Not simulated:** what the RACM30 does while it is shorted. Its data sheet promises protection against a short circuit. Test the cut-off with a bench supply before the main board is connected.

### Checked

Design rules: 0 errors, 0 connections missing, the same as the schematic. The distances, measured on the copper:

| | There is | At least |
|---|---|---|
| mains to low voltage | 10.8 mm | 8 mm |
| N to L | 4.0 mm | 4 mm |
| mains to the edge of the board | 3.4 mm | 3 mm |

These least distances are not from the standard itself (chapter 8). Deliberate faults were found: mains tracks too close together, and five wrong values in the cut-off. A sixth, 47 Ω for R3, was not found: the cut-off still works with it.

### When building

- Nylon screws and standoffs; an insulating sheet between the board and the steel plate.
- Cut the legs under the board to 2 mm. There are 5 mm to the plate.
- The coils are 12.7 mm high; about 2 mm stays free under the TV socket.
- No coil or thyristor type has been checked for stock yet.

## 16. On paper first

`hardware/fit-sheets.pdf`: the three boards and the key plate at true size, on A4, with a list of what to lay on them. `node tools/fit-sheets.js` makes it again. The rulers in the PDF were measured: 100 mm. What the printer makes of it is another matter, so **measure both rulers on every sheet**.

The most important line on the list is PRINTER: which row of pins is 1 to 18 (chapter 12). This trial shows whether parts fit on the boards. It says nothing about the height in the case.

## 17. The key plate

`hardware/key-plate.dxf`, for a laser shop: 460.9 × 124 mm, **1.5 mm steel**, seen from above, millimetres. `tools/make-plate.py` makes it from `keyboard.js` and checks it against the finished keyboard board: every stem and screw hole is in its place, no bridge is narrower than 3 mm, and nothing comes closer than 3 mm to the edge.

- **77 openings of 14 × 14 mm**, tolerance +0.05 mm, corners rounded by 0.3 mm at most. The width of the laser cut is for the shop to correct: say so with the order.
- **Four openings with room for a stabiliser**: DEL, 0 on the number pad, the right SHIFT and SPACE.
- **Seven M3 holes** above those of the board. The top of the plate is 5 mm above the top of the board, so the spacers between them are 3.5 mm.
- **No step at the right**, unlike the board: the plate is high enough to clear the joystick socket.

**Not certain**
- The measures of the switch are Cherry's, but read through Deskthority and the wiki of ai03. The stabiliser openings come from the plate generator of swill (`github.com/swill/kad`), not from Cherry. **Try a real switch and a real stabiliser in a small test piece first.**
- A stabiliser wire for a bar of 8 keys (133.35 mm between the stems) exists: Divinikey lists one. It bends easily in the post. A **key cap** of 8 keys has to be printed: chapter 18.
- The plate is bare metal under the user's fingers. Whether it needs a wire to mains earth is for the qualified person of chapter 8.
- How the plate is held in the case is not drawn, for there is no case yet.

## 18. Order files and parts

`hardware/order/`: `main.zip`, `keyboard.zip` and `supply.zip` (Gerbers and drill files) and `parts.csv` (415 parts, 132 different ones, and 53 IC sockets). KiCad's Python with `tools/order-files.py` makes them, reads every zip back and compares the outline and the number of holes with the board. **Run it again after every change to a board.**

**Do not order yet.** First the paper trial (chapter 16), the row order of PRINTER (chapter 12) and the check of the mains part by a qualified person (chapter 8).

What to tell the factory: 1.6 mm thick; `main.zip` has four layers, in the order F, GND (`g1`), +5 V (`g2`), B; gold on the edge connector, bevelled at 45 degrees; the other two have two layers.

**Hard to find**, looked up on 25 December 2026. Stock and prices are what the pages said, and old chips are often sold used or relabelled.

| Part | Found | Mind |
|---|---|---|
| MC1377P | Futurlec $3.90, Tedss $5.75, eBay | buy it before the board is final, and one spare |
| MB8265-15 | few left (ZDI listed two) | the one the sums are made for |
| MB8265A-15 | Electronics Surplus $1.00, 48 left; eBay | **fits.** Fujitsu's data book of 1984: `/RAS` 150 ns, `/CAS` 75 (was 100), precharge 100, row hold 15, 128 rows in 2 ms. Every time the sums use is as good as on the MB8265-15, or better. Only the set-up of `/WE` before `/CAS` is stricter (0 instead of -10 ns), and that is for early writes; here `/WE` comes after `/CAS`. Pin 1 must stay high, as the board does. Take ten: they are old stock |
| DDU7-100 | Federal Connectors $31.28 | or DS1010-100, no longer made; fits too (chapter 11) |
| volume wheel, 10 kΩ logarithmic | **Alps RK10J12R0A0B**, single pieces at LCSC, $0.76, some 700 in stock | **fits, just.** Wheel 14 mm, 14 mm along the wall; 12.7 mm behind it, and there are 13. It comes about 1.3 mm out of a wall of 2.5 mm; a wall made thinner there gives more. It is double: use pins 1, 2 and 3 of one half. It is soldered flat on a small board of its own. The wheel is 1 mm thick, much thinner than the one in the drawing, and the part is not of 1984 |
| RESET button | an ordinary 12 × 12 mm key switch, 7.3 mm high (Omron B3F-4055 or the like), with a **round red cap**, on a small board of 1.6 mm behind the wall: 9.1 mm deep, and there are 10 | caps for exactly this size of switch: Tayda $0.08, TinyTronics €0.15 (red; check that it is the round one). One shop gives 13 mm across and 8 high, another 12 mm for switch and cap together; then it stands 2 mm proud of the case. No drawing was found: measure one before the hole is made |
| UHF modulator | **Astec UM1286**, SYM Krilag €11, 6 in stock | 5 V, 9 to 20 mA (60 allowed), channel 36. Sound carrier adjustable from 5.5 to 6.1 MHz: 6.0 for Britain, 5.5 for the Netherlands. Pins, after the UM1285-8 and a Maplin catalogue of 1985 quoted on a forum: 1 picture, 2 supply, 3 sound, 4 fine tuning, case ground; the MTX manual also has 5 V on pin 2, but looks for the picture on pin 3. **Ask the seller for the sheet before wiring it.** J15 needs no change. The sister type is about 66 × 32 mm; its place is under the lid (chapter 12) |
| key cap for SPACE, 8 keys | no ready-made one found. Have it printed: a set of files with an 8u bar is sold on Etsy, and JLC3DP prints key caps | 152.4 mm less the gap; the outer stems must be 133.35 mm apart, as the plate has them. Print one stem first and try it on a switch |
| POWER switch | Marquardt 1855.1102, red; listed as a stock version by Marquardt | chapter 12 |

## 19. The case

`node tools/make-case.js` draws `hardware/case.pdf` (four sheets of A3) and `hardware/base-plate.dxf`, and checks both against the real circuit boards. All measures are in `hardware/case.js`, and nowhere else.

**There are measures and drawings, but no file to print.** For that somebody has to draw the lid in 3D from the four sheets. Everything here is calculated; nothing has been made or measured.

| | |
|---|---|
| Lid | one piece of ABS, 476.25 × 198.12 mm, walls of 2.5 (2 at the step to the ridge) |
| Base plate | steel, 1.5 mm, cut by laser, with six rubber feet |
| Height | 21.1 mm in front and 58.2 at the back, feet included; LORE.md says 21 and 58 |
| Screws | eight, from below. Never a ninth |

**Who can print it.** JLC3DP gives 580 × 480 × 480 mm as the largest size in ABS (FDM), so it fits in one piece. No price was asked.

### How it goes together

- **The keyboard hangs in the lid**, on seven posts: plate, spacers of 3.5, board, M3 × 10 from below.
- **The boards stand on the base plate.** Three of the eight screws pass through holes of the main board and hold that too.
- **The lid comes down last.** VIDEO, PRINTER, EXPANSION and the joystick sockets pass through the wall, so their openings run on down to the base plate.
- **The mains earth** has an M4 screw of its own in the corner, used for nothing else.

### What the sums found

- **The main board must stand on 3 mm, not 5.** On 5 the front row of chips touches the keyboard board. On 3 there is 0.6 mm left, if no chip stands more than 9 mm above the board, socket and all, and if every pin and peg under the keyboard board is cut to 1 mm.
- **The supply board stays on 5 mm**, for it carries the mains.
- **The pins under the main board** come close to the steel: cut them to 1.5 mm and put an insulating sheet under the board.
- **The power socket of the FPGA board is too high.** Take it off. It is not used: the 5 V comes through the flat cables.
- **The base plate has a piece cut out under EXPANSION.** The plug of a card reaches 0.9 mm below the top of the plate.
- **Half of the 16 air slots are only grooves.** They lie over the mains, and nothing may fall in there. The other eight are open, and there are 48 holes of 4 mm in the base plate, in front of the main board. Whether that is enough air is not known: measure the temperature in the first hours.
- **The sockets on the main board sit low**: the middle of VIDEO, the DIN sockets and PRINTER is 11 to 15 mm above the base plate, and EXPANSION is lower still. The manual drew them all at 27. Since 26 December 2026 its drawings of the back and the side take the height from `hardware/case.js`. Only MAINS and TV are at 27, and POWER at 42.

### Not certain, not drawn

- **ABS burns.** The kind from the print shop is not sold as flame-retardant, and no shop was found that prints this size in a kind that is. The person who checks the mains part must judge that too.
- **The green light** is on J4 of the supply board (chapter 15). The LED itself is not chosen; the hole on the ridge is 9.5 × 4.8 mm.
- **Estimates**: the height of the D sockets above the board (6.3 mm to the middle), of the plugs on the FPGA board, and of a chip in its socket.
- **Not drawn**: the fixing of the speaker, the volume wheel and RESET, the fillers under the open sockets, and the cover of EXPANSION. The speaker is one of 28 mm, not chosen yet.
