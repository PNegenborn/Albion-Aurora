# Albion Aurora: lore bible

*The history of a computer that never existed, but could have.*

This document is the story behind the machine. Everything in it may be used for the emulator, manuals, start-up screens, adverts, cassette inlays and games. The technical details here are a sketch; the hard specifications are in their own documents.

---

## The golden rule

**Everything the Aurora can do must have been possible in hardware in 1984.**
Every feature can be explained with the chips, clock cycles and memory bandwidth of the time. The emulator may do nothing the real machine could not have done.

---

## In one paragraph

The **Albion Aurora** is a premium British home computer from 1984, made by **Albion Micro Ltd** of Manchester. It was designed by an idealistic engineer who believed that people pay for quality, and that computers should be *beautiful*, on the screen and on the desk. The Aurora had the richest colour picture of any British home computer of its day. It was solid, gorgeous and too expensive. Sinclair and Amstrad won with cheap-and-good-enough. After a little over two years Albion Micro went bust. Some 35,000 Auroras were sold, and the people who had one still swear by it.

---

## Colour: the soul of the machine

The name says it: an **aurora** is the northern lights. Colour and picture are the heart of the machine and of the story.

### Why colour?
Before he joined Ferranti, Tom Ashcroft, the founder, spent a few years at a colour television factory in Lancashire. He saw how beautiful a well set-up colour picture could be, and he was annoyed by the home computers of the early eighties: smeary colours, *attribute clash* (colours "bleeding" into each other), garish palettes. His hobby-horse:

> *"Every home computer treats colour as an afterthought. We treat it as the point."*

As a boy, Tom once saw the northern lights, on a holiday in the Scottish Highlands. He always said it was the most beautiful thing he had ever seen, and that he named his computer after that moment.

### What makes the Aurora special
- **IRIS**, its own video chip: a custom gate array, Tom's own design and his great pride.
- **A palette of 64 colours**, 16 of them on screen at once. (2 bits for each of red, green and blue. Technically possible in 1984: IBM's EGA did exactly this the same year.)
- **No attribute clash** in the tile mode and the 128×192 bitmap mode: every pixel picks its own colour from the 16.
- **The palette can be changed on every line of the picture** with a raster interrupt. That gives more than 16 colours on one screen: colour gradients in the sky, rainbow bars, glittering water. It became the Aurora's trademark.
- **Hardware sprites and smooth scrolling** for games.
- **Its own 16 KB of video RAM**, so that all 64 KB of main memory stays free for programs. Tom chose expensive static RAM over cheap dynamic RAM for it: twice the bandwidth, and one of the reasons for the high price.
- **What it could not do**: 80 columns of text, and a 256×192 bitmap in 16 colours. The business press complained about that. Solstice would have done both.
- **An RGB output** next to the ordinary TV socket: Tom felt that such a lovely picture should not be squeezed through a blurry aerial cable.

The full technical description is in [IRIS.md](IRIS.md).

### The "Aurora effect"
At power-on the Aurora logo appears, with bands of colour beneath it that slowly wave from green through turquoise to violet, like the northern lights. It is done by shifting the palette on every line of the picture: no other 8-bit start-up screen looked like it. Then:

```
ALBION AURORA BASIC 1.0
(C) 1984 Albion Micro Ltd
47872 bytes free

Ready
█
```

*(Where the 47872 comes from is in [SYSTEM.md](SYSTEM.md).)*

### The Aurora in the real world
Because of its picture, the Aurora turned up where you would not expect it:
- A few **regional TV studios** used Auroras for weather maps and captions, through a special genlock add-on.
- **Art colleges** in the north of England bought them for computer graphics classes.
- A small scene of **digital artists** grew up around it, drawing with the light pen.

---

## The people

### Tom Ashcroft, founder and hardware designer
- Born in 1946 in Salford.
- Worked on colour televisions first, then for years at Ferranti on gate arrays.
- A perfectionist with a feeling for design. He could talk beautifully about his machine, could not say no to an improvement, and was bad with money.
- Designed most of the IRIS video chip himself.
- Died in 2017. In his loft was a box that later turned out to matter (see *After Albion*).

### Maggie Doyle, software
- Programmer; wrote **Aurora BASIC** in the 16 KB ROM on her own.
- She is why the BASIC is so tidy: procedures, clear error messages in plain English, and its own commands for colour, sprites and sound.
- After Albion she went into the games industry.

### Pennine Ventures, investor
- A group of businessmen from Leeds who saw the home computer craze and wanted to get rich quick.
- Cared nothing for computers, a great deal for sales figures.
- Kept putting money in while the story was good, and pulled the plug in 1986.

---

## Timeline

| When | What |
|---|---|
| **1982** | Tom Ashcroft leaves Ferranti and founds **Albion Micro Ltd** in an old textile warehouse in Manchester. Maggie Doyle and two colleagues join him. |
| **1983** | Pennine Ventures comes in. The design runs late, because Tom keeps wanting something better (above all in the video chip). A second round of investment is needed. |
| **June 1984** | Shown at a computer fair in London. The Aurora effect on a big RGB monitor draws queues. The hit of the show. |
| **October 1984** | Launched at **£349**. The press raves about the picture, the keyboard and the build quality. |
| **November 1984** | The first batch turns out to have a **bug in the IRIS chip**: in one mode smooth scrolling sometimes goes wrong (the "scroll bug"). **IRIS revision 2** follows quickly. Revision 1 machines later become collectors' items. |
| **Christmas 1984** | Sales disappoint. In the shops the Aurora stands next to a Spectrum at £129 and the new Amstrad CPC with its monitor. |
| **1985** | The price drops to £249. The **LP-1 light pen** and the **FD-1 disk drive interface** appear. A handful of good games, mostly from small British studios. |
| **1986** | Tom works in secret on a successor, code name **Solstice**: more colours, more memory, a faster video chip. Pennine Ventures pulls the plug. **November 1986: Albion Micro goes into liquidation.** |
| **1987** | A mail-order firm buys up the remaining stock and sells the last Auroras for £99. |

**Sold in all: about 35,000.**

---

## The machine (as the customer saw it)

### Looks
- **Anthracite grey case** of thick plastic, with a metal base plate. It weighs more than you expect.
- A thin **band of colour from green to turquoise to violet** runs across the top right corner: the colours of the northern lights. It is the Aurora's mark.
- The logo **AURORA** in thin, widely spaced letters, with *by Albion Micro* beneath it.
- **A real keyboard** with nicely clicking keys, function keys and a separate number pad.
- **Built-in power supply**: no separate brick.

### Sockets
- RF for the TV (with the inevitable hiss)
- RGB and composite for a monitor
- Cassette port
- Two joystick ports (Atari standard)
- Printer port (Centronics)
- Expansion slot at the back

### In the box
- The Aurora itself, with TV lead and cassette lead
- **The manual**: a thick ring binder with a BASIC course and a technical chapter with the memory map and the circuit diagrams
- **Two cassettes**: *Aurora Studio* (a drawing program) and *Borealis* (a game that showed what the machine could do with colour)

### Slogans
- ***Colour without compromise.***
- ***Built to last. Built to play.***
- The adverts often showed a photo of a TV screen with the Aurora effect, headed: ***"Your telly has never looked this good."***

### Add-ons
| Name | What | Year |
|---|---|---|
| **LP-1** | Light pen, to draw straight on the screen | 1985 |
| **FD-1** | Disk drive interface for 3" or 3.5" drives | 1985 |
| **GL-1** | Genlock, to lay the Aurora's picture over a TV picture (for studios) | 1985 |
| **Aurora Toolkit** | ROM cartridge with what no longer fitted in the BASIC ROM: `RENUM`, `PLAY`, `FILL`, `TRACE` and an assembler | 1985 |
| **SC-1** | Service cartridge for dealers and engineers: the Albion test card (see below) | 1985 |

### The SC-1 Service Cartridge and the Albion test card
Tom never forgot his years at the colour television factory. The first thing he asked for when IRIS revision 2 came back from the foundry was a **test card**, drawn in the style of the cards the broadcasters showed before the programmes started: grey cells with white lines, a big circle, colour bars, frequency gratings, a grey scale, and the name in the black box at the top.

It became the **SC-1 Service Cartridge** (1985). Dealers used it to set up the TV next to the Aurora in the shop window; engineers used it to adjust monitors; the regional TV studios with a GL-1 genlock used it to line up their equipment. Plug it in, switch on, and after the Aurora effect the test card appears, with a clock in the bottom box that counts from the moment you switched on. SPACE switches a 1 kHz tone on and off, for setting the sound level. The Caps Lock light stays on while the cartridge runs, so an engineer can see from across the room that it is working.

The whole card fits in IRIS's 16 colours, which was the point: *"If our test card needs more than sixteen colours, our palette is wrong."* Where a broadcast card has six grey steps, the Aurora's has four, because each colour channel has four levels. Engineers called it "the honest card".

Few were made, and the SC-1 is now one of the most sought-after Aurora items.

---

## After Albion: the fans

| When | What |
|---|---|
| **1987–1995** | A small, loyal users' club (the **Aurora User Group**) keeps publishing a fanzine, *The Northern Light*, and writes its own software. |
| **2000s** | Collectors discover the machine. Good boxed examples get expensive, revision 1 machines with the scroll bug even more so. |
| **2019** | In a box in Tom Ashcroft's loft, **EPROMs, circuit diagrams and notebooks** for the successor Solstice are found. The fans start on a reconstruction... |
| **Now** | We build the emulator. |

---

## Hooks for the emulator

Things from the story that can come back in the emulator:
- **IRIS revision 1 or 2**: a setting to switch the scroll bug on or off.
- **The Aurora effect** on the start-up screen.
- **RF or RGB**: a setting for a blurry TV picture with noise, or a sharp monitor picture.
- **The LP-1 light pen** (with the mouse), the **FD-1** and the **GL-1** as add-ons.
- **Aurora Studio** and **Borealis** as the cassettes in the box.
- **Solstice**: the lost prototype, as a secret extra machine for later.
- ~~**The SC-1 test card**~~: in the emulator, as a cartridge for the expansion slot.

---

## Still open

- ~~The specification of the IRIS video chip~~: see [IRIS.md](IRIS.md) (version 0.1)
- ~~The memory map, bank switching and I/O ports~~: see [SYSTEM.md](SYSTEM.md) (version 0.1)
- ~~The BASIC dialect~~: see [BASIC.md](BASIC.md) (version 0.1)
- The exact 64-colour palette and which 16 colours are on at start-up
- The look of the logo and the case
- A few fictional British games studios and their games
