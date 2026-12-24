# Albion Aurora: the real hardware

*Version 0.1 (draft): the design behind the circuit boards. Nothing has been built or simulated yet.*

The other documents say what the Aurora does. This one says how to build one that really works. [SYSTEM.md](SYSTEM.md) and [IRIS.md](IRIS.md) lead: a program must not be able to tell the board from the emulator. The sums are in `tools/hw-check.js`; run it after every change here.

## 1. Decisions

| Subject | Choice |
|---|---|
| IRIS | an **FPGA module in a socket**, with level shifters to 5 V |
| Everything else | parts of 1984, in sockets: Z80A, eight 4164s, 27128, AY-3-8910, two 6264s, 74LS, PALs |
| Shape | a main board and a separate keyboard board, for the case of 476 × 198 mm in [LORE.md](LORE.md#looks) |
| Power | **approved, closed supply modules** inside the case. No mains voltage on any board of ours |

### Where it differs from the story
| Document | Says | Here | Why |
|---|---|---|---|
| IRIS.md 10 | 40-pin DIP | a module with at least 60 signals | the video RAM alone takes 32 (13 address, 16 data, 3 control) |
| SYSTEM.md 1 | one PAL | two | one for memory, one for ports: one PAL has too few pins to decode ports exactly |
| IRIS.md 2 | sync not worked out | section 5 | a television needs exact numbers |

## 2. The boards

1. **Main board**: everything except keys and mains. Sockets along the back in the order of LORE.md; joysticks, volume and RESET on the right-hand side.
2. **Keyboard board**: 81 switches on 80 matrix positions (two SHIFTs share one), at 19.05 mm. The key block is 23.25 keys = 443 mm wide. No diodes: the ghosting is authentic. The light in CAPS. A 20-way cable: 10 rows, 8 columns, light, ground.
3. **Supply**: bought modules, screwed to the base plate.

## 3. Processor and memory

- **Clock.** 14 MHz oscillator → 74HC counter → 7, 3.5 and 1.75 MHz. The Z80 clock needs a high level of at least Vcc − 0.6 V, which 74LS does not reach: it gets a 74HC driver of its own. The divider is on the board and not in IRIS, so that the processor can be tested before IRIS works. A clock on CLKIN takes over from the oscillator at power-on (genlock).
- **Reset.** A supply monitor holds `/RESET` for some 200 ms; the slot can pull it low too. The RESET button goes through a debouncer to `/NMI`, and to bit 7 of port `&00`.
- **DRAM.** Eight 4164-15. `/RAS` follows `/MREQ`; a delay line switches the address multiplexers (2 × 74LS157) after 40 ns and gives `/CAS` after 60 ns. No `/CAS` during refresh.
- **DRAM data out** goes through a 74LS244 that is open only when RAM is really read. That gives "writes always go to RAM" under both ROMs, and it makes the late write of the Z80 harmless.
- **Data bus** has 2.2 kΩ pull-ups: unused ports read `&FF`, and so does the interrupt acknowledge, as in the emulator.

> **Buy the right 4164.** The Z80 refreshes 7 address bits. Only the type with **128 rows in 2 ms** works. The Texas Instruments TMS4164 wants 256 rows in 4 ms and **will lose its memory**. Check the data sheet of the exact make; OKI M3764A-15 and Fujitsu MB8265-15 are listed as the 128-row type.

### PAL 1: memory
| Output | Active when |
|---|---|
| `/ROMCS` | read, `&0000`–`&3FFF`, ROM bit = 1 |
| `/EXPROM` | read, `&C000`–`&FFFF`, expansion bit = 1, `/PRESENT` = 0 |
| `/RAMOE` | read, and neither of the two above |
| `CASEN` | memory cycle and not refresh |

With an empty slot the RAM shows at `&C000` even with the expansion bit on, as in SYSTEM.md 5.

### PAL 2: ports
Its ten inputs are A0–A7, `/IORQ` and `/M1` (high, so that an interrupt acknowledge selects nothing). Every port is decoded exactly, without mirrors.

| Select | Ports | Goes to |
|---|---|---|
| IRIS | `&10`–`&13` | FPGA module |
| SYS | `&00` | latch: ROM bit (1 after reset), expansion bit, CAPS light. Read: bits 0–1, bits 2–5 = 1, `/PRESENT`, RESET button |
| KBD | `&20` | 74LS175 → 74LS145 for the row; 74LS244 for the columns |
| AY | `&30`–`&31` | BDIR = write; BC1 = (write and A0 = 0) or (read and A0 = 1) |
| CAS | `&40` | latch for level and motor; the comparator on bit 7, other bits 1 |
| PRD, PST | `&50`, `&51` | 74LS374 for the data; a one-shot of 2 µs for the strobe |

BUSY has a pull-up: no printer means busy, as it should.

## 4. Timing

At 3.5 MHz, with the worst values of the Z80A and an allowance for a heavily loaded bus:

| What | There is | Needed | To spare |
|---|---|---|---|
| DRAM fetch, by `/RAS` | 309 ns | 223 ns | 86 ns |
| DRAM fetch, by `/CAS` | 309 ns | 253 ns | 56 ns |
| DRAM precharge before refresh | 123 ns | 100 ns | **23 ns** |
| DRAM refresh, all rows | 2 ms | 0.84 ms | |
| 27128-25, from the address | 426 ns | 290 ns | 136 ns |
| AY-3-8910 read | 589 ns | 565 ns | **24 ns** |
| 6264-15, one IRIS slot | 286 ns | 200 ns | 86 ns |

The Z80A values were read from the SGS Z8400 data sheet. **Those of the 4164, 27128, AY and 6264 are the usual ones for these types and still have to be checked** against the data sheets of the parts that are bought. So: 150 ns DRAM and no slower.

## 5. IRIS

**60 signals**: VRAM 13 + 16 + 3; processor 8 + 2 + 3; `/INT`, `/RESET`, 14 MHz; RGB 6; HSYNC, VSYNC, CSYNC, pixel clock; 2 for the direction of the shifters.

- Everything that can carry 5 V towards the FPGA goes through 74LVC245s. Its 3.3 V outputs are high enough for the Z80, LS and 6264 inputs.
- `/INT` goes through an open-collector gate, because the slot uses it as well.
- **The module is not chosen yet.** It needs 60 free I/Os at 3.3 V and must still be on sale. The Alchitry Cu gives 79 according to its maker, but a dealer lists it as retired. The socket on the main board waits for this choice.

### Sync, new
One line of 448 pixel clocks = 64 µs:

| Picture | Right border | Front porch | Sync | Back porch | Left border |
|---|---|---|---|---|---|
| 256 | 54 | 11 | 33 (4.71 µs) | 40 | 54 |

Lines 0–191 picture, 192–247 border, 248–255 VSYNC, 256–272 black, 273–311 border. CSYNC has its broad pulses in the first three lines of VSYNC. Interrupts stay where IRIS.md puts them.

## 6. Picture and sound out

- **RGB**: three 2-bit resistor ladders, buffers, 75 Ω.
- **VIDEO**: MC1377P encoder at 12 V with a 4.43 MHz crystal. Its maker stopped long ago: buy it before the board is final.
- **TV**: a UHF modulator for channel 36. Many modern televisions no longer have an analogue tuner, so nothing else may depend on it.
- **Sound**: the three AY channels and SOUNDIN mixed, to HI-FI, to the modulator, and through the volume control to an LM386 and the speaker.
- **Cassette**: LM393 comparator for EAR, a divider for MIC, a relay for the motor.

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

## 8. Power

- An estimate, on the high side: **2.9 A at +5 V**, of which 0.5 A for the slot.
- Candidates: Mean Well **IRM-30-5** (5 V, 6 A) and **IRM-10-12** (12 V, about 0.85 A), in a version with screw terminals, so that no mains track is needed on a board. The board version of the IRM-30 is 69.5 × 39 × 24 mm. The size with terminals, and whether both fit beside the MAINS socket under the 41 mm ridge, still has to be checked.
- MAINS is an IEC inlet with a fuse; the switch breaks both poles. **The steel base plate must be connected to mains earth**, with a screw used for nothing else.
- Have the mains part looked at by somebody qualified before the plug goes in.

## 9. The road to a working board

Each step must work before the next one costs money.

1. **IRIS in Verilog**, compared with `emu/js/iris.js` pixel by pixel, in all four modes, on the pictures of the existing games.
2. **The whole board in simulation**: a Z80, the PALs, a DRAM model that checks its own timing, and the real `aurora.rom`, up to `Ready`.
3. **Choose the parts**: FPGA module, 4164s, MC1377, sockets, keys. Data sheets checked, sizes measured.
4. **Schematic** in KiCad, electrical rules check without errors.
5. **Layout**: four layers (ground and +5 V inside), a capacitor at every chip, short `/RAS`, `/CAS` and clock tracks. Design rules check without errors.
6. **Build in stages**, with a measurement at each: supply, clock and reset, Z80 with ROM, DRAM, IRIS, sound, cassette, printer, slot.
