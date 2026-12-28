# Albion Aurora

*An emulator of the 1984 Albion Aurora machine! If they had ever built this beauty....*

An emulator for a British home computer from 1984 that never existed, but could have.

## The documents

| Document | What |
|---|---|
| [LORE.md](LORE.md) | the story: Albion Micro, the people, the timeline |
| [IRIS.md](IRIS.md) | the video chip |
| [SYSTEM.md](SYSTEM.md) | memory, bank switching, I/O ports |
| [HARDWARE.md](HARDWARE.md) | building a real one: the design behind the circuit boards (`tools/hw-check.js` checks its sums) |
| `hardware/iris/iris.v` | IRIS in Verilog, for the FPGA on a real board; `tools/test-iris.js` compares it with the emulator dot by dot, `tools/synth-iris.mjs` fits it into the FPGA, `tools/count-iris.mjs` counts its gates |
| `hardware/board/board.v` | the digital part of the main board in Verilog; `tools/test-board.js` starts the real ROM on it, up to `Ready` |
| `hardware/kicad/` | the schematic for KiCad, drawn by `tools/make-schematic.js` from `parts.js`: the whole main board, the keyboard board from `keyboard.js` in `keyboard/`, and the supply board from `supply.js` in `supply/` (mains: read HARDWARE.md, chapter 15, first; `tools/make-supply.py` makes it, `tools/test-supply.py` tests its cut-off). `hardware/fit-sheets.pdf` has everything at true size to print (`tools/fit-sheets.js`), and `hardware/key-plate.dxf` is the metal plate for the keys (`tools/make-plate.py`). `tools/make-footprints.js` makes the footprints of the sockets. `aurora.kicad_pcb` is the main board with its tracks, made by `tools/place-board.js` and `tools/make-board.py`; `tools/make-keyboard.py` makes the keyboard board. `tools/test-keyboard.js` presses every key, `tools/test-analog.js` tests picture, sound and cassette |
| `hardware/case.pdf`, `hardware/base-plate.dxf` | the case in drawings, and the steel plate for the laser: made and checked by `tools/make-case.js` from `hardware/case.js`. There is no file for a 3D printer. HARDWARE.md, chapter 19 |
| `hardware/order/` | files for a board factory and the list of parts, made by `tools/order-files.py`. Not to be ordered yet: HARDWARE.md, chapter 18 |
| [BASIC.md](BASIC.md) | Aurora BASIC |
| [KEYBOARD.md](KEYBOARD.md) | the keyboard and its matrix |
| [CASSETTE.md](CASSETTE.md) | the cassette format |
| [DEV.md](DEV.md) | **start here to write software for the Aurora**, by yourself or with Claude |
| [DESIGN.md](DESIGN.md) | the design diary: how the emulator and the ROM were built, and why |

## The emulator

Open `emu/index.html` in a browser, or start a small web server:

```
python -m http.server 8084
```

in this folder and go to http://127.0.0.1:8084/ (it goes on to `emu/`).

**On a web server:** put `index.html`, `emu/` and `tapes/` there, side by side (of `tapes/` only `tapes.json` and the `.atb` and `.wav` files are needed). The button **Tapes…** then shows what is on the shelf; a click puts the tape in and presses Play. For a new tape, add a line to `tapes/tapes.json`.

The button **Manual** shows a list of all manuals: the two volumes, the FD-1, the DP-1, the SC-1 and a leaflet or booklet for every program. So put `manual/` next to `emu/` as well (all its `.html` files and `screens/` are enough). **?**, on the panel of the disc drive, opens the supplement about the FD-1.

**Without a server:** open `emu/index.html` straight from the disk. **Tapes…** and **Discs…** then take their tapes and discs from `emu/shelf/`. Run `node tools/shelf.js` after a change to `tapes/` or `discs/` (`make-discs.js` does it too).

| Folder / file | What |
|---|---|
| `emu/js/z80.js` | the Z80 processor |
| `emu/js/iris.js` | the IRIS video chip, line by line |
| `emu/js/ay.js` | the AY-3-8910 |
| `emu/js/keyboard.js` | the keyboard matrix (with ghosting) |
| `emu/js/typist.js` | pastes text by pressing the keys, and takes the BASIC program out as text (Ctrl+V, Ctrl+C, the button Listing) |
| `emu/js/aurora.js` | the machine: memory, ports, the time per line |
| `emu/js/tape.js` | the cassette recorder, `.ATB` and `.WAV` |
| `emu/js/main.js` | the web page: picture, sound, buttons |
| `rom/aurora.asm` | the system ROM, in Z80 assembly |
| `rom/basic.asm` | Aurora BASIC, in Z80 assembly (included in the ROM) |
| `rom/float.asm` | the maths library: numbers with a decimal point, `SIN`, `LOG` and so on |
| `rom/fpconst.asm` | its constants, made by `tools/fpconst.js` |
| `rom/font.txt` | the font, as little drawings |
| `tools/asm.js` | a Z80 assembler |
| `tools/build.js` | builds the ROM and `emu/js/rom.js` |
| `tools/test-z80.js` | tests for the assembler and the Z80 |
| `tools/test-basic.js` | tests for Aurora BASIC: types programs in and reads the screen |
| `tools/test-float.js` | checks the maths library against thousands of random numbers |
| `tools/test-cart.js` | tests for the expansion slot and the SC-1 test card |
| `tools/test-tape.js` | tests for the cassette: saves and loads through the emulated recorder |
| `tools/testcard.js` | draws the Albion test card and turns it into IRIS tiles |
| `rom/carts/testcard.asm`, `card.asm`, `service.asm` | the SC-1 Service Cartridge, issue 2: the test card, and behind **T** the tests of RAM, video, interrupts, keys, joysticks, sound, colours, cassette and printer |
| `rom/carts/bench.asm` | the bench ROM: the same tests for the socket of the BASIC ROM, for a board without RAM that works |
| `tools/test-service.js` | tests of those tests, on good boards and on boards with a chip, an address line or a type of 4164 that is wrong |
| `emu/js/carts.js` | the cartridges as base64, made by `tools/build.js` |
| `tools/fpconst.js` | works out the constants of the maths library (π, powers of ten, series) |
| `tools/headless.js` | runs the machine without a browser and saves the screen as a PNG |
| `tools/make-tape.js` | puts a BASIC program on tape: types it into an emulated Aurora and `SAVE`s it |
| `tools/test-keys.js` | tests for the PC keyboard layout |
| `tools/test-edit.js` | tests for `EDIT` and the cursor keys in a line, with a robot |
| `tools/test-startup.js` | the start-up screen: one colour on every line, and every band four lines high |
| `tools/test-paste.js` | types whole programs on the keys and compares them byte by byte; takes them out and types them in again |
| `tools/program.js` | one Z80 source file to a tape with a loader, and a picture of it running |
| `examples/kite.asm` | the smallest complete program: one sprite, keys and joystick |
| `tapes/demo.bas` | the demonstration tape, as a listing; `demo.atb` and `demo.wav` are the tape |
| `tapes/borealis.bas` | **Borealis**, the game in the box: catch the falling stars and light the northern lights (`.atb`, `.wav`) |
| `tapes/spaceattack.atb`, `.wav` | **Space Attack!**, Neil's machine code game, with a loading screen: `LOAD ""`, then `RUN` |
| `tapes/spaceattack/` | its source: `game.asm` (the game), `loader.bas` (the BASIC that loads it), `gfx.inc` (made by the tool) |
| `tools/spaceattack.js` | draws its pictures, makes its sounds, assembles it and builds the tape |
| `tools/test-spaceattack.js` | loads that tape for real and tests the game |
| `tapes/albyman.atb`, `.wav` | **Albyman**, Jude's maze game in machine code, with a loading screen: `LOAD ""`, then `RUN` |
| `tapes/albyman/` | its source: `game.asm`, `loader.bas`, and `gfx.inc` (made by the tool) |
| `tools/albyman.js` | makes its maze, pictures, sounds and loading screen, assembles it and builds the tape |
| `tools/test-albyman.js` | loads that tape for real and tests the game, with every choice of the four boggarts worked out again |
| `tapes/bluejax.atb`, `.wav` | **Blue Jax**: an old biplane, a slanted landscape and red signs that must be blue, in machine code with a loading screen: `LOAD ""`, then `RUN` |
| `tapes/bluejax/` | its source: `game.asm`, `loader.bas`, and `gfx.inc` (made by the tool) |
| `tapes/shipcanal.atb`, `.wav` | **Ship Canal**: a steamer from the Mersey to Manchester, with bridges to whistle for and locks to fill, in machine code with a loading screen: `LOAD ""`, then `RUN` |
| `tapes/shipcanal/` | its source: `game.asm`, `harbour.asm` (Nell goes ashore after the first lock), `loader.bas`, and `gfx.inc` (made by the tool) |
| `tools/shipcanal-art.js` | draws the steamer, the banks and the five reaches of the canal |
| `tools/shipcanal-harbour.js` | draws the warehouse of the first harbour, and says what lies and who lives where |
| `tools/shipcanal.js` | makes its music, sounds and loading screen, assembles it and builds the tape |
| `tools/test-shipcanal.js` | loads that tape for real and tests the game, with a robot captain that sails all five reaches |
| `tapes/nightshift.atb`, `.wav` | **Night Shift**, by Loose Ends of Oldham: a flying shuttle against the loose machines of a cotton mill, fifteen levels and three big machines, in machine code with a loading screen: `LOAD ""`, then `RUN`. SHIFT is steam, P pauses, M switches the music off |
| `tapes/nightshift/` | its source: `game.asm`, `loader.bas`, and `gfx.inc` and `sine.inc` (made by the tool) |
| `tools/nightshift.js` | makes its pictures, the mill, the machines, music, sounds and loading screen, assembles it and builds the tape |
| `tools/test-nightshift.js` | loads that tape for real and tests the game, with robots that work whole nights and a check of every picture |
| `tapes/cantdo.atb`, `.wav` | **It Can't Do That**, the demo of Roarrr!! (2023), two minutes with its own music: a plasma of 36 colours, two towers with another scroll on every line, a tunnel in 64 × 38 blocks, and a solid worked out 25 times a second. SPACE = the next one, ESC = BASIC |
| `tapes/cantdo/`, `tools/cantdo.js` | its source, and the tool that works out the pictures and tables; the music is in `tools/cantdo-music.js` (`--wav file` makes a recording); `tools/test-cantdo.js` tests it |
| `discs/stillcant.afd` | **It Still Can't**, the second demo of Roarrr!! (2024): a film of 33 seconds with music, 702 KB, that plays straight from the turning disc, about twelve pictures a second. `LOAD "STILL"`, then `RUN`; ESC = BASIC. Only on disc: it does not fit in the memory |
| `discs/onemore.afd` | **One More Go** (Christmas 2024), again by Roarrr!!: a gold coin rolls through eight games that never were, in 3D, to a medley of famous old tunes. The reel of 702 KB goes round three times, 100 seconds, each time with other music and other colours, while the coins dance over it. `LOAD "ONE"`, then `RUN`; ESC = BASIC. Only on disc |
| `tapes/stillcant/`, `tools/stillcant.js` | the player, and the tool that works out the film and packs it (about half a minute); the pictures are in `tools/stillcant-scenes.js`, the music in `tools/stillcant-music.js`; `tools/test-stillcant.js` compares the whole video memory after every sector |
| `tools/test-onemore.js` | One More Go: every byte of the film on both revisions, every turn of the music, the coins (`--part film1`, `film2`, `rounds`, `music`, `coins`, `end`, `disc`). The film is made with `FILM=onemore node tools/stillcant.js` |
| `discs/goon.afd`, `tapes/goon.atb`, `.wav` | **Oh, Go On Then**, the third demo of Roarrr!! (2025), an intro of eight seconds, then 69 seconds and round again: a flight you steer yourself (cursor left and right) through a valley worked out on the spot, about nine pictures a second. The FD-1 hums the bass, the DP-1 is the drum and prints a picture of your flight while it drums, and a television (**TV (RF)**, not the monitor) makes colours the Aurora has not got. `LOAD "GO ON"`, then `RUN`; ESC = BASIC |
| `tapes/goon/`, `tools/goon.js` | its source, and the tool that makes the valley, the skies and the tables; the music is in `tools/goon-music.js`; `tools/test-goon.js` tests it (`--part sky`, `band`, `alone`, `steer`, `end`, `tape`, `disc`, `pal`, `intro`) |
| `emu/js/pal.js` | what a PAL television does with the colours of two lines |
| `tapes/astroman.atb`, `.wav` | **Astroman**, after Peter Negenborn's own web game: a rocket in five pieces, five tanks of fuel, five planets with their own trouble and a mothership, in machine code with a loading screen: `LOAD ""`, then `RUN`. Up is the jetpack, SPACE the laser, P pauses, M switches the music off |
| `tapes/astroman/` | its source: `game.asm`, `loader.bas`, and `gfx.inc` and `waves.inc` (made by the tool) |
| `tools/astroman.js` | makes its figures, rocket, planets, skies, music, sounds and loading screen, assembles it and builds the tape |
| `tools/test-astroman.js` | loads that tape for real, tests the game rule by rule, and has a robot that builds rockets |
| `tapes/underglass.atb`, `.wav` | **Under Glass**, by Halliwell & Daughter of Darwen: a gardener with a kettle on her back, eight rooms of flowers, a sky that goes from noon to dark and a pond that mirrors all of it, in machine code with a loading screen: `LOAD ""`, then `RUN`. Up flies, SPACE is the hose, P pauses, M switches the music off |
| `tapes/andnow.atb`, `.wav`, `.bas` | **And Now?**, by Keith Openshaw, aged 14: two blocks that become a game while a family watches from the sofa. All in BASIC, so `LIST` shows how it works: `LOAD ""`, then `RUN`. Cursor keys, SPACE starts |
| `tools/test-andnow.js` | loads that tape for real and has a robot play the story and the game |
| `BASICODE.md`, `tapes/basicode.atb`, `.wav` | **BASICODE**: reads programs that came over the radio, and makes Aurora BASIC of them: `LOAD ""`, `RUN`, then put in a BASICODE tape. Also on the disc *Forge* |
| `tapes/leak.atb`, `tapes/houses.atb` | two programs in BASICODE, as sound: **The Leak** and **A Row of Houses** (not for `LOAD`) |
| `tapes/basicode/` | the source: `reader.asm`, `loader.bas` with the standard subroutines, and the two programs as text |
| `tools/basicode.js` | builds the reader and its tapes, and puts a BASICODE text of your own on tape |
| `tools/test-basicode.js` | plays BASICODE to the Aurora, also with hum, hiss and wow, and looks at what stands in memory |
| `tapes/lowtide.atb`, `.wav`, `.bas` | **Low Tide**, by Jude Ansell: no tune, no beat, no end. Two voices that breathe, wind, bells and stars, never the same twice. SPACE stops it |
| `tools/test-lowtide.js` | listens to that tape at the sound chip for three minutes |
| `tapes/underglass/` | its source: `game.asm`, `loader.bas`, and `gfx.inc` and `waves.inc` (made by the tool) |
| `tools/underglass.js` | makes its glasshouse, flowers, rooms, skies, music, sounds and loading screen, assembles it and builds the tape |
| `tools/test-underglass.js` | loads that tape for real and tests the game, compares the pond with the house dot for dot, and has a robot gardener |
| `tools/shelf.js` | puts every tape and disc in `emu/shelf/` as a script, so that the shelves also work when `emu/index.html` is opened straight from the disk |
| `tools/bluejax-art.js` | draws the landscape: solid shapes, seen from the side and above, cut into tiles |
| `tools/bluejax.js` | makes its sprites, routes, music and loading screen, assembles it and builds the tape |
| `tools/test-bluejax.js` | loads that tape for real and tests the game, with a robot pilot that flies all five routes |
| `tapes/xversion.atb`, `.wav` | **X-Version**: a ship on a grid, pods to eat and enemies that shoot from the edge, in machine code with a loading screen: `LOAD ""`, then `RUN`. P pauses, M switches the music off |
| `tapes/xversion/` | its source: `game.asm`, `loader.bas`, and `gfx.inc` (made by the tool) |
| `tools/xversion.js` | makes its pictures, twelve levels, sounds and loading screen, assembles it and builds the tape |
| `tools/test-xversion.js` | loads that tape for real and tests the game, with a robot that clears all twelve levels |
| `tapes/hopit.atb`, `.wav` | **Hop It!** by Manchester Magic: a frog, a road, a river and a band, in machine code with a loading screen: `LOAD ""`, then `RUN` |
| `tapes/hopit/` | its source: `game.asm`, `loader.bas`, and `gfx.inc` (made by the tool) |
| `tools/hopit.js` | makes its pictures, lanes, music and loading screen, assembles it and builds the tape |
| `tools/test-hopit.js` | loads that tape for real and tests the game, with a robot that works out a way across every level |
| `tapes/chipshop.atb`, `.wav` | **Chip Shop Panic** by Manchester Magic: four pans, four queues and one cook, in machine code with a loading screen: `LOAD ""`, then `RUN` |
| `tapes/chipshop/` | its source: `game.asm`, `loader.bas`, and `gfx.inc` (made by the tool) |
| `tools/chipshop.js` | makes its people, pans, days, music and loading screen, assembles it and builds the tape |
| `tools/test-chipshop.js` | loads that tape for real and tests the game, with a robot that cooks its way through the week |
| `tools/magic.js`, `tapes/magic/stage.asm` | the stage of Manchester Magic: the title page of Hop It! |
| `tapes/studio.atb`, `.wav` | **Aurora Studio**, the drawing program that came in the box: ten tools in sixteen colours, mirrors, a magnifying glass, undo, and colours that go round. `LOAD ""`, then `RUN`. Set **Pen** to LP-1 and the mouse is a light pen |
| `tapes/studio/game.asm`, `studio.pen` | the fast half in Z80 assembly and the other half in Penny |
| `tools/studio.js`, `test-studio.js` | builds it with its letters, buttons and two pictures; robots try every tool, with the keys and the pen, and save and load on disc |
| `emu/js/pen.js` | the LP-1 light pen |
| `tapes/bandstand.atb`, `.wav` | **Bandstand** by Manchester Magic: a music program with a piano roll, sixteen sounds of your own and everything the sound chip can do: `LOAD ""`, then `RUN`. Press F1 for the keys |
| `tapes/bandstand/bandstand.asm`, `player.asm` | the editor and the player in Z80 assembly; the player goes on tape with every tune |
| `tools/bandstand.js` | makes its pictures, sounds and first song (Hop It!), assembles it and builds the tape |
| `tools/test-bandstand.js` | compares the music with the game frame by frame, presses every key, and saves, loads and plays a tune from BASIC |
| `tapes/forge.atb`, `.wav` | **Forge** by Albion Micro: write Z80 machine code on the Aurora itself, with an editor, an assembler, a monitor that runs it step by step (CTRL+D), and three examples: `LOAD ""`, then `RUN`. Press F1 for the keys |
| `tapes/forge/forge.asm`, `assembler.asm`, `monitor.asm` | the editor, the assembler and the monitor, in Z80 assembly; `tables.inc` is made by the tool |
| `tapes/forge/*.txt` | the examples: bars of colour, a bouncing ball and a siren |
| `tapes/ledger.atb`, `.wav` | **Ledger** by Albion Micro: the spreadsheet. 26 columns, 99 rows, formulas, and three sheets to try (`HOUSE`, `CHIPS`, `LOAN`: F4, then L). `LOAD ""`, then `RUN`; F1 shows the keys, F4 and P print the sheet |
| `tapes/ledger/ledger.asm` | the program in Z80 assembly; `float.inc` is the maths of the ROM, copied by the tool |
| `tools/ledger.js`, `tools/ledger-sheets.js` | assemble it, make the example sheets and build the tape |
| `tools/test-ledger.js` | works out 1,500 formulas next to JavaScript, checks how numbers look, lets three robots type, copy, insert and delete next to a simple sheet in JavaScript, and saves and loads from tape |
| `tapes/copper.atb`, `.wav` | **Copperplate** by Albion Micro: the word processor. Words go to the next line by themselves; blocks, find and change, bold, underlined, wide, centred; F5 shows the paper, F4 and P print it. Three texts to try (`GUIDE`, `REPLY`, `MENU`: F4, then L). `LOAD ""`, then `RUN`; F1 shows the keys |
| `tapes/copper/copper.asm` | the program in Z80 assembly |
| `tools/copper.js`, `tools/copper-texts.js` | assemble it, make the example texts and build the tape |
| `tools/test-copper.js` | lets four robots type, walk, cut, paste and change looks next to a simple text in JavaScript, and compares the whole screen after every step; reads the paper back from the dots; saves and loads |
| `tapes/pigeon.atb`, `.wav` | **Pigeonhole** by Albion Micro: the card index. Up to 800 cards of eight lines, always sorted; find with F3 (`hyde`, or `Town=hyde`); prints lists and address labels, and makes a letter for everybody in sight from a text of Copperplate with `<Name>` in it. Three boxes to try (`CLUB`, `REPAIRS`, `TAPES`) and the letter `INVITE`. `LOAD ""`, then `RUN`; F1 shows the keys |
| `tapes/pigeon/pigeon.asm` | the program in Z80 assembly |
| `tools/pigeon.js`, `tools/pigeon-boxes.js` | assemble it, make the example boxes and build the tape |
| `tools/test-pigeon.js` | checks the order of thousands of pairs, lets three robots write, change, find, sort and throw away cards next to a simple box in JavaScript, reads lists and labels back from the paper, makes letters, saves and loads |
| `tapes/blaise.atb`, `.wav` | **Blaise** by Albion Micro: Pascal, with an editor and a compiler that makes machine code; four examples (`HELLO`, `HANOI`, `GARDEN`, `MAZE`). See `PASCAL.md` |
| `tapes/blaise/*.asm`, `*.pas` | the editor, the compiler and the part a program needs to run, in Z80 assembly; and the examples |
| `tools/blaise.js`, `tools/test-blaise.js` | build it, with its tape; compile and run programs, mistakes and made-up sums, and drive the editor |
| `tapes/formby.atb`, `.wav` | **Formby** by Albion Micro: Fortran, a large part of FORTRAN 77, with an editor that knows about punched cards and a compiler that makes machine code; four examples (`HELLO`, `PRIMES`, `TEA`, `RIPPLE`). See `FORTRAN.md` |
| `tapes/formby/*.asm`, `*.for` | the editor, the compiler and the part a program needs to run, in Z80 assembly; and the examples |
| `tools/formby.js`, `tools/test-formby.js` | build it, with its tape; compile and run programs, mistakes and made-up sums, and drive the editor |
| `tapes/wallchart.atb`, `.wav` | **Wallchart** by Albion Micro: charts from the sheets of Ledger. Bars, heaps, lines and pies in 176 x 120 dots and sixteen colours, chosen so that colour-blind people can tell them apart; prints them with patterns. A sheet remembers its chart. Three to try (`CHIPS`, `HOUSE`, `TEA`). `LOAD ""`, then `RUN`; F1 shows the keys. On the disc it is called `CHARTS` |
| `tapes/wallchart/wallchart.asm` | the program in Z80 assembly |
| `tools/wallchart.js` | assembles it and builds the tape; the sheets are in `tools/ledger-sheets.js` |
| `tools/test-wallchart.js` | lets four robots make sheets, measures every scale, bar, point and slice on the screen and compares it with a second calculation in JavaScript; reads the paper back; saves, loads, and opens the result with Ledger |
| `manual/pictures.html`, `manual/pictures/*.svg` | the pictures for the manual: the machine from all sides, its sockets, the recorder, the FD-1 and the letterhead |
| `manual/history.html` | the history of Albion Micro as a page for the website: the story year by year, with photographs of the screen. The button **Manual** opens it too. Written by hand, from [LORE.md](LORE.md) |
| `manual/fathers-computer.html` | *My Father's Computer*: the whole history told by a fan, Jonathan Sugden of Halifax. The text is `manual/text/fathers-computer.txt`; `tools/fan.js` makes the page, with headings in the ROM's own letters. His train (`tools/train-listing.js`) is a real program: `tools/train.js` runs it on both revisions of IRIS and takes the two photographs |
| `manual/magazine.html` | *The Spare Room*, No. 7, November 1984: an invented magazine with an interview at Albion Works, a verdict, small ads, and the four advertisements for the Aurora. Under **Manual** too; written by hand. The old paper is made by `tools/old-paper.py` |
| `tapes/ninetables/`, `tapes/ninetables.atb` | **Nine Tables**, a casino by Golden Mile Software: pontoon, blackjack, roulette, punto banco, craps, five card draw, Texas hold 'em, four card poker, crown and anchor. Play money only. `tables.pen` holds the rules, `game.asm` the machine underneath |
| `tools/penny.js` | Penny, a small language that becomes Z80 assembly; made for `tables.pen` |
| `tools/ninetables.js` | draws the cards, wheel, dice and pier, writes the music, compiles, assembles and builds the tape |
| `tools/test-ninetables.js` | has the rules a second time: judges thousands of poker hands, counts the odds of every roulette bet, and lets robots play each table while it checks the purse |
| `tapes/lockin/`, `tapes/lockin.atb` | **Lock-In**, a pub fruit machine by Two Pint Software: reels that lift, spin and shiver, hold, nudge, a ladder, darts, barrels and a game at the top. Play money only. `lockin.pen` holds the rules, `game.asm` the reels and the machine underneath |
| `tapes/overdrive/`, `tapes/overdrive.atb` | **Invader Overdrive** by Wet Weekend: the Aurora version of our own web game. Waves that fly in, march and dive, a silly finale after each one, five bosses, a big shot, and music that gains a layer with every step of stress. `overdrive.pen` holds the rules (Penny), `engine.asm` the fast part, `sound.asm` the band. Built by `tools/overdrive.js` with the drawings of `tools/overdrive-art.js`; `tools/test-overdrive.js` measures the speed of every wave, beats all bosses and plays it with robots |
| `tools/lockin.js` | draws the symbols, lamps and pub, writes the piano music, compiles, assembles and builds the tape |
| `tools/test-lockin.js` | compares the reels dot by dot, tries all 4,096 positions, and lets a careful and a careless robot play and count the money |
| `tapes/lastone/`, `tapes/lastone.atb` | **The Last One Out**, an adventure in Albion Works by Mark Doyle: type what you want to do. Fourteen places with pictures, two endings |
| `tools/lastone-story.js` | its story: places, things, words and rules |
| `tools/lastone-art.js` | its pictures, 128 by 72 dots |
| `tools/lastone.js` | packs both, writes the music, paints the loading screen, assembles the game and builds the tape |
| `tools/test-lastone.js` | types the whole story into an emulated Aurora and reads the answers, with both endings |
| `index.html` | the front door for the website: the machine, its history, people, magazines, advertisements, club, books and games; made by `tools/landing.py`, with the pictures of `tools/covers.py` |
| `manual/quickstart.html` | The quick start for visitors of the website: Caps Lock, a game from disc or tape, Fast loading, and the highlights. Written by `tools/landing.py`; first in the Manual menu |
| `manual/magazine8.html` | *The Spare Room*, No. 8, December 1984, with a hedgehog to type in. It has one misprint. `tools/hedgehog.js` tests it, and knows the answer |
| `manual/northernlight.html` | *The Northern Light*, No. 1: the club paper of 1987, printed on the emulated DP-1 by `tools/northernlight.js` |
| `manual/people.html` | the nineteen people, with portraits by `tools/portraits.py` |
| `photos/`, `manual/photos/` | photographs by others with a free licence, and the prints of 1983 that `tools/history-photos.py` makes of them for the history page. Makers and licences are in `photos/README.md`; they must stay on the page |
| `manual/volume1.html` | the manual, Volume 1: *First Light*, complete: seven chapters, 72 pages; it prints as an A5 book |
| `manual/fd1.html`, `manual/supplements/fd1.html` | the supplement about the FD-1, a leaflet of 12 pages, and its text. `tools/manual-fd1.js` makes it |
| `manual/<name>.html` | the cassette inlays of the games and the small cards (demonstration, Kaleidoscope, SC-1): `tools/leaflets.js` makes them from the texts in `tools/leaflet-games.js`. With `--pictures` the test robots play first and new photographs of the screen are made, for the booklets too |
| `manual/forge.html`, `blaise.html`, `formby.html`, `backoffice.html`, `dp1.html`, `bandstand.html`, `studio.html` | the booklets of the big programs and the printer, 5 to 8 pages. `tools/booklets.js` makes them from `manual/supplements/`, and runs every listing first |
| `tools/leaflet-style.js` | what the four houses look like in print: Albion's sky and five lines, the stage of Manchester Magic, the time card of Loose Ends, and the pattern book of Halliwell & Daughter |
| `manual/volume2.html`, `manual/text2/*.html` | the manual, Volume 2: *Under the Bonnet*, about machine code with Forge, and its text. Complete: the cover, all nine chapters and the coupon, 139 pages |
| `tools/manual-two.js`, `tools/manual-two-listings.js`, `tools/manual-two-lamp.js`, `tools/manual-two-basic.js`, `tools/manual-two-tables.js` | make Volume 2: every program goes through Forge on an emulated Aurora, runs with F3 or step by step, and its results and times are checked |
| `manual/text/*.html` | the text of the manual, a file for each chapter |
| `tools/manual.js` | makes the book: types every listing into the emulated Aurora, checks what it says and takes the pictures of the screen |
| `tools/press.js`, `tools/manual-ink.js` | print the inside of the manual as in 1984: black, one spot colour and halftone dots, photographs of a television, listings from a matrix printer |
| `tools/manual-art.js` | draws them, from one small 3D model of the Aurora |
| `tools/manual-inside.js` | the exploded view in Volume 1, drawn from the files of the real circuit boards |
| `tools/forge.js` | makes its tables, assembles it, packs the examples and builds the tape |
| `tools/test-forge.js` | compares every Z80 instruction with `tools/asm.js`, tries every mistake, lets four robots type at random, turns every instruction back into text, compares single steps with the Z80 of the emulator, and saves, loads and runs programs from tape |
| `DISC.md` | the FD-1 disc drive: commands, speed, hardware and disc format |
| `emu/js/disc.js` | the drive: a WD1770, a disc that turns, and `.AFD` files |
| `rom/carts/fd1.asm` | the FD-1's own ROM: the disc system in Z80 assembly |
| `discs/blaise.afd` | **Blaise**, the Pascal, with its examples and `RUNTIME`, and room for your own |
| `discs/formby.afd` | **Formby**, the Fortran, with its examples and `RUNTIME`, and room for your own |
| `discs/office.afd` | **Back Office**, the business disc: Ledger, Copperplate, Pigeonhole and Wallchart with their examples, how to print from BASIC, and room for your own |
| `discs/studio.afd` | Aurora Studio with its two pictures, and room for forty-nine of your own |
| `discs/games.afd`, `music.afd`, `forge.afd` | the games on one disc, Bandstand with sixteen tunes and *Low Tide*, and Forge with its examples and the text of the game *Lamplighter* (F4, L, `LAMPS`, then F3); the last two have room for your own. Set the slot to FD-1, take one with **Discs...**, then `CAT` or `LOAD ""` |
| `tools/make-discs.js` | makes those discs from the tapes |
| `tools/tunes.js` | the five tunes on the Music disc: Grieg, Strauss, Arne and two of our own |
| `PRINTER.md` | the DP-1 dot printer: printing from BASIC, special characters, how it works |
| `emu/js/printer.js`, `emu/js/paper.js` | the printer, and the paper in it |
| `tapes/printer.bas`, `.atb`, `.wav` | **Printer**: letters, a picture and the screen on paper, from BASIC |
| `tools/test-printer.js`, `tools/printer.js` | read what was printed back from the dots: every letter and code, the speed, and the program Printer |
| `tools/test-disc.js` | formats, saves, loads and spoils discs at the real speed |
| `tools/band.js` | Winifred's band: works a tune out into patterns, in any key and style |
| `tapes/tapes.json` | the list behind the **Tapes…** button |
| `tapes/borealis.asm` | Borealis's machine code, which moves the sprites; the `DATA` lines from 7010 hold the same bytes |
| `tapes/kaleido.bas` | a kaleidoscope: rectangles in random colours, growing from the middle (`.atb`, `.wav`) |

## Building and testing

```
node tools/build.js
node tools/test-z80.js
node tools/test-basic.js
node tools/test-float.js
node tools/test-cart.js
node tools/test-tape.js
node tools/test-keys.js
node tools/spaceattack.js
node tools/test-spaceattack.js
node tools/albyman.js
node tools/test-albyman.js
node tools/shipcanal.js
node tools/test-shipcanal.js
node tools/shelf.js
node tools/bluejax.js
node tools/test-bluejax.js
node tools/xversion.js
node tools/test-xversion.js
node tools/nightshift.js
node tools/astroman.js
node tools/test-astroman.js --part build    # also: tape title music fly bugs gifts planets boss robot1
node tools/underglass.js
node tools/test-underglass.js --part rules    # also: tape title pond fly bugs rooms prize robot1
node tools/test-nightshift.js --part rules    # also: tape title levels boss1 boss2 boss3 eyes eyes2 robot1
node tools/hopit.js
node tools/test-hopit.js
node tools/chipshop.js
node tools/test-chipshop.js
node tools/bandstand.js
node tools/test-bandstand.js
node tools/forge.js
node tools/test-forge.js
node tools/ledger.js
node tools/test-ledger.js
node tools/copper.js
node tools/test-copper.js
node tools/pigeon.js
node tools/test-pigeon.js
node tools/blaise.js
node tools/test-blaise.js
node tools/formby.js
node tools/test-formby.js
node tools/wallchart.js
node tools/test-wallchart.js
node tools/make-tape.js tapes/printer.bas "PRINTER"
node tools/test-printer.js
node tools/make-discs.js
node tools/test-disc.js
node tools/program.js examples/kite.asm "KITE" --picture kite.png
node tools/make-tape.js tapes/demo.bas "AURORA DEMO" --check 150,1100,1800,2700
node tools/headless.js 300 screen.png --type "hello\n" --at 250
node tools/headless.js 250 card.png --cart testcard
node tools/headless.js 900 m3.png --keys "MODE 3:CIRCLE 64,96,40\n" --at 250
```

## The demonstration tape

`tapes/demo.atb` is a tape with one program on it, `AURORA DEMO`: a title in the colours of the northern lights with a little tune, a colour wheel that turns through the palette, two saucers bouncing over a scrolling star field, and a page of sums (π, sines, the towers of Hanoi). It loops; a key skips to the next part.

`tapes/kaleido.atb` holds `KALEIDOSCOPE`: rectangles in `MODE 3` that grow out of the middle, each set with its own steps, in the 16 colours; now and then a long spell of black wipes them out again. Any key stops it.

In the emulator: **Tapes…** and pick it (or **Insert…**, `tapes/demo.atb`, and **Play**), type `LOAD ""` and then `RUN`. With **Fast loading** it is in at once; at real speed it takes 23 seconds.

## Where it stands (version 0.7)

Works: start-up with the RAM test, the Aurora effect, the start-up chime, the text screen, the keyboard (Caps Lock, SHIFT, CTRL, AURORA colour codes, repeat, ESC), the RESET button (short: stop, hold: warm restart), TV or monitor picture, IRIS rev 1 or 2. The expansion slot with autostart: the **Slot** button puts the SC-1 test card in (and switches the Aurora off and on, as you should); SPACE switches its 1 kHz tone on and off.

**Aurora BASIC, phases 1 to 6** (the 16 KB ROM is full: 5 bytes free at the end, 11 in small gaps): whole numbers, numbers with a decimal point (`SIN`, `SQR`, `LOG` and the rest) and strings with all the string functions, procedures and functions with parameters and `LOCAL` (`DEF PROC`, `PROC`, `ENDPROC`, `DEF FN`, `FN`), all four screen modes with text in each, tiles (`DEFTILE`, `TILE`, `SCROLL`), sprites (`SPRITE`, `HIT`) and drawing (`PLOT`, `DRAW`, `CIRCLE`, `POINT`). Typing programs in, `EDIT` with the cursor keys, `LIST`, `RUN`, `DELETE`, abbreviations with a full stop, all the loops, `GOSUB`, `IF…THEN…ELSE`, `ON`, arrays, `READ`/`DATA`, `INPUT`, `COLOUR`, `BORDER`, `PALETTE`, `BAND`, `SOUND` with a queue, `NOISE`, `ENVELOPE`, `BEEP`, `WAIT`, `TIME`, `PEEK`/`POKE`, `CALL`/`USR`, `STICK`, `FIRE`, `KEY(n)`, `GET` and the error messages.

The cassette: `SAVE`, `LOAD`, `VERIFY`, `CAT` and `SPEED`, for programs, bytes (`CODE`) and the screen (`SCREEN`), with the cassette recorder under the computer.

Events: `EVERY`, `AFTER`, `ON SPRITE` and `ON LINE` call a subroutine between two statements.

Not in the ROM for want of room: `RENUM`, `MERGE` and text on the function keys.

## Licence

Code is under the [MIT licence](LICENSE); words, pictures and music are under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). A few parts are by others and keep their own licence: [LICENSES.md](LICENSES.md) says which.
