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
At power-on the Aurora logo appears, with bands of colour beneath it that slowly wave from green through turquoise to violet, like the northern lights. It is done by shifting the palette on every line of the picture: no other 8-bit start-up screen looked like it. It began as a mistake in Ray's wiring (see [March 1983](#1983-the-wires)). Then:

```
ALBION AURORA BASIC 1.0
(C) 1984 Albion Micro Ltd
47824 bytes free

Ready
█
```

*(Where the 47824 comes from is in [SYSTEM.md](SYSTEM.md).)*

### The Aurora in the real world
Because of its picture, the Aurora turned up where you would not expect it:
- A few **regional TV studios** used Auroras for weather maps and captions, through a special genlock add-on.
- **Art colleges** in the north of England bought them for computer graphics classes.
- A small scene of **digital artists** grew up around it, drawing with the light pen.

---

## The people

### Tom Ashcroft, founder and hardware designer
- Born in 1946 in Salford, the son of Frank Ashcroft, who kept a small radio and television shop on the Eccles New Road. Tom learned to solder behind its counter.
- Worked on colour televisions first, then for years at Ferranti on gate arrays.
- A perfectionist with a feeling for design. He could talk beautifully about his machine, could not say no to an improvement, and was bad with money.
- Designed most of the IRIS video chip himself.
- Never designed alone if he could help it: almost everything he built, he built with Ray Holden.
- Taught electronics at the technical college in Salford from 1987 until 2011 (see [The evening class](#the-evening-class)), and never told a class what he had made.
- Died in October 2017, a few weeks after [he had looked out of the skylight](#the-third-bit-2017). In his loft was a box that later turned out to matter (see *After Albion*).

### Ray Holden, Tom's friend and the man who made it work
- Born in 1947 in Bolton. Met Tom in 1967 at the colour television factory in Lancashire, where they were both young engineers on the test benches.
- The two of them built electronics together for twenty years: in Ray's garage at weekends, and later at work. In the seventies they made their own **colour test-pattern generator** for TV repair shops and sold a few hundred of them. Its pattern lives on in the Aurora's SC-1 test card.
- Where Tom drew the beautiful idea, Ray made it buildable: the circuit board, the power supply, the RF modulator, the cassette interface, the keyboard matrix and the expansion slot were his. He also built the test rigs in the warehouse and the first hand-wired prototype of IRIS, in 74-series logic, that ran a year before the gate array existed.
- Down to earth, careful with money and the only one who could tell Tom "no" and be heard. People at Albion said: *"Tom dreams it. Ray makes it work."*
- He did not go along with every dream. When Tom started on Solstice in 1986, Ray thought the company could not afford it, and said so. They stayed friends, but there were two things Ray never told him: what he had thought in the room where the big order was turned down, and what was in his bag one morning in 1986 (see [Too late, too dear and too good](#too-late-too-dear-and-too-good)).
- After Albion he ran a repair business in Bolton for twenty years, until 2007, and repaired a fair number of Auroras.
- In 2019 he was the one who could explain Tom's notebooks to the fans (see *After Albion*).

### Harold Whitlam, sales and campaigns
- Born in 1921 in Oldham. After the war he spent thirty-five years selling radios, radiograms and televisions: first as a commercial traveller with a sample case and a Ford Anglia, later as national sales manager for a large wireless and TV maker. He knew every radio dealer in the North by name.
- One of those dealers was **Frank Ashcroft**, Tom's father. Harold sold him sets for twenty years and remembered the boy with the soldering iron behind the counter.
- He retired in 1983, heard what Frank's son was building, and turned up at the warehouse unannounced in a three-piece suit: *"You've built a lovely thing, lad. Now someone has to sell it."* He became sales director for a salary Pennine Ventures thought far too low and Tom thought far too high.
- He believed in demonstrations, dealers and the man of the house: put the machine in a good shop window, switch on the Aurora effect, and let the father see it. That had sold colour televisions in 1969, and he was sure it would sell computers in 1984.
- The British computer press was his great problem. In the summer of 1984 there were over forty computer magazines, many of them for one machine only, and most readers were boys with £129 to spend, not fathers with £349. Harold bought pages in the serious magazines and the big general ones, and kept out of the Spectrum and Commodore titles. The ads were admired. The orders did not follow.
- He and Pennine Ventures never agreed. They wanted the Aurora sold as a games machine to teenagers; he said a £349 machine would never win that fight. Both were partly right.
- He stayed until the liquidation, and wrote a personal letter to every dealer to thank them. He died in 1998.

### The BASIC team
Aurora BASIC was not the work of one person. It was written by a small team of three, in a corner of the warehouse that everyone called "the back office", with a placement student who came in when college allowed.

**Mark Doyle, team lead.**
- Programmer from Stockport, came from a firm that wrote business software for minicomputers. The first person Tom hired.
- Designed the language and wrote its core: the tokeniser, the editor, the interpreter loop, the error messages and everything to do with memory.
- The reason the BASIC is so tidy: procedures, clear error messages in plain English, and its own commands for colour, sprites and sound. The ROM map hung on the wall on a sheet of graph paper, and nobody added a byte without asking Mark.
- Went into the games industry after Albion.

**Jude Ansell, numbers.**
- Born in 1959 in Rochdale, the daughter of a man who made bus timetables. A mathematics graduate from UMIST who had never written a line of assembler before Albion, and learned the Z80 in a month.
- Wrote the floating-point package: the five-byte numbers, the arithmetic, and `SIN`, `LOG`, `EXP` and `SQR`. Quiet, exact and stubborn about accuracy: she would rather lose a week than a last digit.
- Her rule, pinned above her desk: *"Round once, round right."*
- After Albion she went to work on flight simulators.

**Neil Barraclough, the machine underneath.**
- Born in 1964. A self-taught programmer from Huddersfield who had written games for the ZX81 in his bedroom. The youngest of the three.
- Wrote everything that talks to the hardware: the interrupt code, the keyboard scan, the sound queue and envelopes, `BAND`, and the cassette loader with its blocks.
- The fastest coder in the building, and the untidiest; Mark went through his code with a red pen. He knew every T-state of IRIS's timing, because Ray let him sit next to the prototype with an oscilloscope.
- After Albion he went into game programming and wrote several hits for other machines.

**Kevin Ostler, the placement student.**
- A student at Manchester Polytechnic who spent his sandwich year at Albion in 1984, coming in a few days a week.
- Did what nobody else had time for: he typed in hundreds of programs from magazines to test the BASIC, wrote the table of abbreviations (`P.`, `G.` and the rest) and drew a good part of the character set.
- In the autumn of 1984 he wrote **Borealis**, the game in the box, in his evenings: a little fox runs through the snow under a dark sky, and every falling star it catches lights another stripe of the northern lights. It is in BASIC, except for 174 bytes of machine code that move the sprites; Neil helped him with those in a lunch hour. Tom liked it so much that he paid him for it and put it on the cassette.
- The team's joke was that "Kev found the bugs and Neil wrote them".

### Rita Cassidy and the long table
- Born in 1931 in Ancoats. Sewed raincoats for thirty-three years, two streets from Albion Works, until the firm closed in 1981. From August 1984 she ran the long table downstairs, where the Auroras were put together by twelve people, eight women and four men, nearly all of them from the same raincoat works.
- She had no opinion about computers and a very clear one about finishing. See [The long table](#the-long-table).
- The marks inside the lid are hers.

### Pennine Ventures, investor
- Five businessmen from Leeds (two in carpets, one in quarries, a car dealer and a solicitor) who wanted their tax back, saw the home computer craze and thought they could get rich as well. See [The money](#the-money).
- Cared nothing for computers, a great deal for sales figures.
- Kept putting money in while the story was good, and pulled the plug in 1986.

---

## Timeline

*Lines in italics are the real world outside. Everything else is ours.*

### Before
| When | What |
|---|---|
| **1946–1947** | Tom Ashcroft is born in Salford, Ray Holden in Bolton. |
| ***21 June 1948*** | *At the university in Manchester a computer runs the first program that was ever kept in a memory.* Two miles away, in Salford, Tom is two and has a cold. |
| ***12 October 1951*** | *Television reaches the North, from a mast on Holme Moss.* Harold Whitlam has sold Frank Ashcroft one set, for the window. That evening [the pavement is full](#the-window-1951). |
| **1950s** | Harold keeps calling, and notices that the boy behind the counter has a soldering iron. |
| ***1956*** | *Ferranti moves its computers into a factory in West Gorton, Manchester. For some years it is the largest computer works in Europe.* Frank Ashcroft sells televisions to people who work there. |
| ***September 1957*** | *One of the greatest magnetic storms ever measured.* Tom is eleven, in the Highlands, and ought to have been [back at school](#the-paintbox-1957). |
| ***December 1962*** | *The first Atlas, one of the most powerful computers in the world, is switched on at the university.* Tom, sixteen, comes with his school and [asks a question](#the-cupboards-1962). |
| ***1 July 1967*** | *BBC2 begins in colour, with the tennis. A set costs more than 250 pounds.* |
| **1967** | Tom and Ray meet on the test benches of a colour television factory, over [a green that is wrong](#the-green-1967). |
| ***15 November 1969*** | *BBC1 and ITV go over to colour.* Harold has the best Christmas of his life. |
| ***February 1972*** | *The miners are on strike, and the electricity goes off by turns.* In Ray's garage [the light stays on](#the-battery-1972). |
| **1970s** | The colour test-pattern generator: a few hundred sold, to repair shops. Tom goes to Ferranti and learns to design gate arrays. |
| ***1973*** | *VAT comes in, and colour sets suddenly sell very well.* Harold learns [what people do with the knobs](#too-much-colour-1973). |
| ***1976*** | *For the first time there are more colour sets in Britain than black and white ones.* Tom buys a paper to read it again. |
| ***1978 and 1979*** | *First the BBC and then ITV explain to the country that the microprocessor is coming, and that Britain is late.* |
| **1981** | Jude Ansell finishes her degree at UMIST and goes to work in [an insurance office](#the-last-digit-1981). |

### 1982: a mill and a name
| When | What |
|---|---|
| ***All year*** | *It is Information Technology Year, by order of the Government. Schools can buy a computer for half the money.* |
| ***April*** | *Sinclair announces the ZX Spectrum. Tom buys one, admires the price, and cannot look at the colours.* Ray takes the lid off. The biggest custom chip in it says **Ferranti** (see [The chip in the Spectrum](#the-chip-in-the-spectrum)). |
| **Summer** | Tom draws a video chip on the back of a wallpaper sample. Ray reads it for an evening and finds one mistake. He has been waiting for this, he says, since 1967. |
| ***July*** | *Some 30,000 people have paid for a Spectrum and are waiting for it.* Tom's own took eleven weeks. "You wait for a good thing," he says. Ray says that you wait for a cheap one as well. |
| **October** | Tom leaves Ferranti. He and Ray rent one floor of **Albion Works** in Ancoats, and the machine gets its first name: **Albion Micro Ltd**. |
| **December** | **Mark Doyle** is the first person they hire. There is no computer yet to write a BASIC for, so Mark begins on squared paper. |

### 1983: the wires
| When | What |
|---|---|
| ***January*** | *The BBC teaches the country to program, on Monday evenings.* |
| **January** | **Jude Ansell** joins, and learns the Z80 in a month. |
| ***15 March*** | *The Budget. Whoever puts money into a small new company gets the tax on it back.* Nobody at Albion Works notices. In Leeds they do. |
| **March** | **The first picture.** Ray's prototype of IRIS is a table full of 74-series logic, wired by hand. At twenty to three at night it shows its first colours, and they will not stand still: a counter has been wired the wrong way round, and green, turquoise and violet drift slowly down the screen. Ray reaches for the soldering iron. Tom takes hold of his sleeve. *"Leave it. I've seen that before."* That night the machine is called **Aurora**, and Ray's mistake is still what you see when you switch one on. |
| **April** | **Neil Barraclough** joins, the youngest, with [a carrier bag](#the-carrier-bag). Ray lets him sit beside the prototype with an oscilloscope, and he hardly leaves. |
| ***May*** | *The 48K Spectrum goes down to £129.95.* |
| **May** | **Pennine Ventures** puts in [the first money](#the-money), for a computer that will be ready at Christmas. |
| ***September*** | *Another British computer with chips of its own is announced: the Elan, later called the Enterprise. It is meant to be in the shops in the spring.* Tom reads it twice and is cheered up. |
| **September** | **Harold Whitlam**, 62 and three weeks into his retirement, walks in wearing a three-piece suit. |
| ***November*** | *Jupiter Cantab, a handful of people in Cambridge with a clever little computer, goes under. The big shops had ordered, and then not taken them.* Harold starts his folder. |
| **November** | It will not be ready at Christmas. Tom has thought of something better for the sprites. Pennine pays a second time, and asks for a date in writing. |
| ***December*** | *In Dundee they celebrate the millionth Spectrum. It is put together at the Timex works, by people who used to make watches, and most of them are women.* Ray cuts out the photograph. He looks at the tables, not at the computer. |
| ***Christmas*** | *Some 300,000 Acorn Electrons are on order and about a tenth of them can be delivered. The custom chip was not ready in time.* Tom gets [a telephone call](#the-christmas-they-missed). |

### 1984: the machine
| When | What |
|---|---|
| ***12 January*** | *Sinclair presents the QL, with delivery in 28 days. There is no finished machine. The first ones arrive in April, with a piece of the ROM hanging out at the back.* Tom hangs the report in the kitchen, as a warning. |
| **January** | **Kevin Ostler** starts his placement year, by typing in magazines. |
| ***April*** | *Amstrad announces the CPC464.* |
| **May** | The first IRIS chips come back from the foundry. The table of wires goes under a sheet. |
| **14–17 June** | Shown at the **Earls Court Computer Fair** in London. The Aurora effect on a big RGB monitor draws queues: the hit of the show. Tom talks about IRIS, Mark demonstrates BASIC, and every journalist asks which games there are. Harold [counts](#the-queue-at-earls-court). |
| ***21 June*** | *The first Amstrads are sold, four days after the fair has closed.* |
| **Late June** | Ray buys one and opens it on the bench. Tom decides that the Aurora must be better still, and it misses the summer. |
| **August** | The machine is finished. The tea sheet in the kitchen shows it. **Rita Cassidy** and eleven others come to [the long table](#the-long-table), and begin to make more of them. |
| **September** | The first ad, in *Personal Computer World*: **"No Waiting. Ever."**, a page about the architecture for readers who understand why separate video RAM matters. Shown again at the Personal Computer World Show, which has moved to Olympia. |
| **October** | Launched at **£349**, with a colour page in *Your Computer*: **"Your telly has never looked this good."** The press raves about the picture, the keyboard and the build quality. One review asks: *"A magnificent machine. But who, exactly, is going to buy it?"* One of the first goes to a magic shop in Stockport, paid for out of the till. Harold does his round of [the dealers](#the-window-1984). The very first one goes to Salford, where [the lid comes off](#the-lid). |
| ***Autumn*** | *BBC radio sends out computer programs, as noise, in a language called BASICODE. It comes from Hobbyscoop, a programme in the Netherlands.* Kevin [sits up with a cassette recorder](#the-noise-at-night). |
| ***1984*** | *Memory chips are scarce all over the world.* Ray counts his every evening and takes the box home. |
| ***1984*** | *On the other side of the city centre, in Central Street, Ocean Software is growing into one of the biggest names in games.* None of them is for the Aurora. |
| **November** | The first batch turns out to have the **scroll bug**. Tom does not come home for [four days](#four-days). **IRIS revision 2** follows in December. A crate of revision 1 chips goes under Ray's bench. Neil finishes **Space Attack!** |
| ***Christmas*** | *Of every three home computers sold in the last rush, two are a Sinclair or a Commodore.* |
| **Christmas** | Sales disappoint. In the shops the Aurora stands next to a Spectrum at £129 and the new Amstrad with its monitor. A boy in Stalybridge writes a letter. **Sold this year: 6,000.** |

### 1985: the full shelf
| When | What |
|---|---|
| ***January*** | *Christmas has left the shops with more computers than customers. Acorn cuts the Electron to £129.* |
| **January** | A chain of shops offers to take **20,000 Auroras**, if they are made cheaper. Tom says no. Ray says nothing. [Everybody remembers it differently.](#what-they-remember-january-1985) |
| ***February*** | *The boom is over. The receivers come to Oric on the 2nd. On the 20th Olivetti buys nearly half of Acorn.* Harold cuts the reports out and puts them in his folder. It has been getting thicker since November 1983, and still has no name on it. |
| ***18 February*** | *The BBC takes the magnetic symbols off its weather map and lets a computer draw it.* By the end of the week two regional studios have rung Albion. |
| **Spring** | **Albyman**, and **Hop It!** by Manchester Magic, the one everybody has. The **LP-1** light pen, the **FD-1** disc drive and the **DP-1** printer. In his garage, Ray starts on [something of his own](#the-light-under-the-door). |
| ***25 April*** | *Amstrad brings out the CPC664: £339 with a green screen, and a disc drive in the case.* |
| **June** | The price drops to £249: **"The Aurora. Now £249."** Harold [writes some letters](#a-hundred-pounds). |
| ***Summer*** | *The Atari ST comes to Britain, with a 68000 and a mouse.* |
| **Summer** | **Blue Jax** and **Chip Shop Panic**. The regional studios buy Auroras for their weather maps. Ray drives to [Kendal](#two-greys) with one. |
| **Summer** | In Oldham a mill is about to close. Kevin is its night watchman, and begins to see things. |
| ***August*** | *Dixons takes 160,000 Spectrums off Sinclair's hands in one deal.* That is nearly five times all the Auroras there will ever be. |
| ***September*** | *Memory has become cheap. One kind of chip has lost two thirds of its price since January.* Ray does his sums again, in the garage, and says nothing about it. |
| ***September*** | *Atari shows the ST to the public at the PCW Show in London.* Neil goes to look at one, and is [quiet all the way home](#none). |
| **Autumn** | Everything at once: **Forge**, Volume 2 of the manual, **Back Office**, **Blaise**, **Bandstand**. The shelf is full, a year after people stopped looking at it. |
| **November** | **Under Glass**, by a wallpaper printer in Darwen, **Halliwell & Daughter**. Tom has the pond on his bench for an evening, because he does not believe it. |
| ***November*** | *Winter comes early.* |
| **28 November** | [A small fire](#the-fire-1985) in the passage. Nobody is hurt. Two filing cabinets are lost, and with them a good part of what we should like to know. |
| **December** | **Night Shift** by **Loose Ends** of Oldham, **Astroman**, and **Ship Canal**, of which the last tapes are copied on the 19th. With Under Glass that makes four of the best games the Aurora ever had, in six weeks. **Sold this year: 17,000**, which is fewer than the order. |

### 1986: the end
| When | What |
|---|---|
| **January** | Tom begins to draw a successor, code name **Solstice**: more colours, more memory, a faster video chip. He tells Ray and Harold. He does not tell Pennine Ventures. |
| ***31 March*** | *Greater Manchester abolishes its own county council; the Government has decided it.* The letterhead of Albion Micro is out of date again. |
| **February** | [**Formby**](#formby), the Fortran of the Aurora, which Harold has promised to a man at a university. It is the last program that Albion Micro makes. |
| **Easter** | **Nine Tables** by **Golden Mile Software**, written in a boarding house in Blackpool because it rained all winter. For it Trevor Pickup makes **Penny**, a language that had to be cheap. It gets further than the game. |
| **Spring** | Ray brings the **Dawn** to work in a shopping bag, and takes it home again. |
| ***7 April*** | *Amstrad buys Sinclair's computers for five million pounds.* Harold reads it out in the kitchen. Nobody says anything. |
| ***2 to 4 May*** | *Heavy rain over Cumbria, a week after the accident at Chernobyl.* In Kendal [the Aurora draws it](#the-rain-1986). |
| **Summer** | *"Still a beautiful machine."* The advertisements have become small. The money for the large ones has gone into samples of a chip that nobody outside the building knows about. |
| ***August*** | *The first Spectrum by Amstrad: a real keyboard, and the cassette recorder in the case.* |
| **September** | Pennine Ventures sends an accountant. He works in **Ledger**, which he likes very much, and finds Solstice [on the second day](#the-accountant). |
| **October** | **Lock-In** by **Two Pint Software**, from a corner table in a pub in Wigan, in Penny, borrowed for a crate of beer. It is the last new program that Albion Works sees. The kitchen plays it for a week. |
| ***November*** | *The BBC brings out its Domesday discs. A million people, most of them schoolchildren, have written down what their neighbourhood looks like.* One of the schools is Brenda Cartwright's, in Todmorden. |
| **28 November** | **Albion Micro goes into liquidation.** It is [a Friday](#the-last-friday). Harold writes his letters to the dealers by hand. Mark takes the ROM map off the wall and rolls it up. The landlord has had the heating off since Tuesday, so they stand around the prototypes for the last time. Ray turns off the lights, one bench after the other, and leaves one Aurora on. The liquidator finds it on Monday, with the colours still going round, and needs ten minutes to find the switch. **Sold this year: 7,500.** |
| ***End of the year*** | *The Enterprise, which came out a year late as well, is finished too.* |
| **December** | Mark writes **[The Last One Out](#the-last-one-out)** and posts twelve cassettes, two days before Christmas. |

### 1987: the clearance
| When | What |
|---|---|
| **March** | **Brenda Cartwright**, school secretary, puts a card in the window of the post office in Todmorden: *"Who else has one of these?"* Nine people ring. That is the **Aurora User Group**. |
| **Spring** | A mail-order firm buys the stock and sells the last **4,500** Auroras for **£99**. For the first time they go to people of fourteen and fifteen. **Keith Openshaw** in Stalybridge [buys two](#the-parcel). **Craig Butterworth** in Rochdale buys one, with a paper round and a grandmother. |
| ***June*** | *Acorn's Archimedes, with a processor they drew themselves.* |
| **Summer** | **Invader Overdrive** by **Wet Weekend**: Craig, and Nasreen Akhtar from the same class. Sixty-one copies, with an inlay from the school's photocopier. Number 40 goes to Neil, who rings up. *"This is what it was for."* |
| **September** | Tom [stands in front of a class](#the-evening-class). |
| **Later** | Keith writes **And Now?** In Darwen the print room of Halliwell & Daughter closes. |
| **Autumn** | *The Northern Light* No. 1: eight pages, stapled, typed by Brenda and printed on a DP-1. The club has 41 members. |

What came after that is in [After Albion](#after-albion-the-fans).

**Sold in all: about 35,000.** The books that would have told us exactly were in [the wrong passage](#the-fire-1985).

---

## Before there was an Aurora

### The window, 1951
Frank Ashcroft had put the set in the window of the shop on the Eccles New Road, facing out, with the sound turned up as far as it would go. It was Harold Whitlam's idea. Harold had driven over with it on the back seat, wrapped in his own overcoat.

By eight o'clock you could not get past on the pavement. Men had put children on their shoulders. The picture was grey and about the size of a tea tray, and nobody said a word.

Tom was five. He was inside, behind the set, where he could see nothing but the back of it: the valves glowing orange, and through the glass all those faces, lit up blue. He told it often, later. *"Everybody was looking at the picture. I was looking at the people."*

Harold sold Frank eleven sets before Christmas. He learned that evening what he believed for the rest of his life: put it in a window, switch it on, and let them see it. In 1984 he did exactly the same with the Aurora. But by then they all had a television, and nobody stood on the pavement any more.

### The paintbox, 1957
They should have been home. The van had broken down near Lairg, the part had to come from Inverness, and school had started without him.

He was woken by his father, who said only: *"Come outside. Put your coat on."* It was green first, low over the hill, and then it was everywhere, and it moved. There was turquoise in it, and a violet that he had never seen on anything. Frank Ashcroft, who could explain how a wireless worked to anybody, stood in a field in his pyjamas and explained nothing.

The next day Tom tried to paint it. He had a tin with twelve colours. He put the green next to the violet while both were still wet, and they ran into each other and turned brown.

He kept the sheet. It was in the box in the loft, among the drawings of Solstice, and the fans did not know what it was. Ray did.

### The cupboards, 1962
The school had been allowed to send twelve boys to the university, to see the new computer. It was called Atlas, and it was one of the fastest in the world.

It filled a building. There were rows of grey cupboards, taller than the teacher, and it was warm, and it hummed. A man in a white coat told them what it could do in one second. The other boys wrote down the number.

Tom had walked round the back, where the doors were open. Then he put up his hand.

*"Where do you look?"* he asked.

*"What do you mean, look?"*

*"When it's working. What do you see?"*

The man showed him a typewriter that wrote by itself, and a strip of paper with holes. He was proud of it, and he was right.

*"All that,"* said Tom to his father that evening, *"and it's got nothing to look at."*

### The green, 1967
The colour service had started that week, and the factory was behind with everything. Tom was new. He had been putting the sets right at the end of the line, and sending every third one back.

Ray Holden came over from the next bench to see who was holding up the work.

*"What's wrong with it?"*

*"The green."*

Ray looked. *"It's in tolerance."*

*"I know it's in tolerance,"* said Tom. *"It's still wrong."*

Ray got out his meter, because he meant to prove it. It took him most of the dinner hour. One resistor in the whole batch had been drawn wrongly, and the green was out by so little that the meter hardly moved. He looked at the needle, and then at this boy of twenty-one who had seen it from a chair.

*"How did you know?"*

*"I've seen the real one,"* said Tom.

They changed the drawing that afternoon. Neither of them ever ate his dinner alone again.

### The battery, 1972
That February the electricity went off by turns, and the paper printed whose turn it was. In Bolton it was often a Saturday, and Saturday was the garage.

The test-pattern generator had just begun to work. It had no memory for its settings: it took an hour to set, and when the current went, the hour went as well. After the second time Tom sat down on a crate in the dark and said something about miners that he took back at once, because Ray's uncle was one.

Ray took the battery out of his Morris. The generator had a socket at the back that fed a small meter. He looked at it for a while with a torch, and put two clips on the wrong side of it.

*"That's an output,"* said Tom.

*"A thing that can go out can also come in,"* said Ray.

The next Saturday at ten past three the whole street went dark. In the garage eight bars of colour stood quite still on a screen, with a portable television hanging from the same battery. The woman from next door came to ask if she could boil an egg on it.

He did it once more, fifty-three years later, [in a building in Kendal](#the-one-behind-the-wall).

### Too much colour, 1973
In the seventies Harold sold colour sets faster than he could get them. He went to see the customers as well, some weeks later. He said that it was service. He was curious.

It was the same everywhere. The dealer had set the picture properly, with Tom and Ray's little box, and as soon as the van was round the corner somebody had turned the colour knob all the way up. The newsreaders were orange. The football pitch hurt your eyes.

*"Doesn't it look a bit strong?"* he asked a woman in Rochdale.

*"We've paid for colour,"* she said. *"We're having it."*

Harold told Tom about it as something funny. Tom did not laugh. He was quiet for a while, and then he said that they were right. They had been looking at grey for twenty years. If you gave people a machine that began with every colour it had, and moved, nobody would need to touch the knob.

That was ten years before the first picture of IRIS. Harold thought of it when he saw it.

### The last digit, 1981
Jude Ansell came from Rochdale, where her father made the timetables for the buses. He did it at the kitchen table, with a pencil, and when she was nine she found a bus in it that arrived before it had left. He bought her a slide rule.

At UMIST you punched your program on cards and handed it in, and the next morning you got a sheet of paper back. One answer of hers was wrong in the ninth digit. She was told that nobody needed nine. She handed the cards in again, and again, for most of a term, until she had found it: the machine rounded, then rounded what it had rounded. She wrote on the bottom of the last sheet: *Round once, round right.*

After that she worked for a year and a half in an insurance office in Manchester, where she was the only one who read the tables. In December 1982 there was a card on the notice board of her old department. Mark had written it, and it was a short one.

> *Wanted: someone who can count. No experience of computers needed. There is no computer yet. A. Works, Pollard St.*

She came on foot, in her dinner hour, and asked Mark how he meant to round.

*"What do you mean?"* said Mark.

*"I'll start in January,"* said Jude.

*(The dates of the broadcasts, the storm, the strike and the first computer are real. Where the green was wrong, and what Ray took out of his Morris, only we know.)*

---

## The year of the wires

### The carrier bag
Neil Barraclough was eighteen and came from Huddersfield on the bus, with a carrier bag. The advertisement had asked for a letter with experience. He had thought that it would be quicker to bring it.

Out of the bag came a ZX81. It had been opened so often that the screws were in a matchbox. The extra memory at the back was held on with a hair ribbon of his sister's, because if you breathed on it everything was gone. He put it on Mark's desk, asked for a television, and said that nobody was to walk about.

The tape loaded at the fourth attempt. It was a game with a lorry, on a mountain road, at night. The road moved. Every few seconds there was an oncoming car, and you could see its headlights before you saw the car.

*"That can't be done,"* said Mark, who had read the manual.

*"I know,"* said Neil. *"It said so in the magazine. That's why I did it."*

Mark asked to see how it was written. It was eleven sheets of paper without one word of explanation, and on the seventh it said *DON'T TOUCH*. Mark took out the red pen, there and then, and they were still at it when the last bus had gone. Ray drove him home. When they went past the table with the prototype, Neil stopped and asked what it was. Ray told him.

He was there at seven the next morning. Nobody had said yet that he had the job.

### The money
The two cars from Leeds came in the first week of May. Out of them got five gentlemen: carpets, carpets, quarries, a car dealer, and a solicitor to look after the others.

None of them had ever owned a computer. They had an accountant who had read the Budget. If you put your money into a small new company, the Government now gave you the tax on it back, and it had to be a company that made something. They had seen a bakery that morning.

Tom talked for forty minutes. He talked about bandwidth. The quarries looked out of the window. Then Ray went over to the table, pulled the sheet off, and switched it on without a word.

It took a while to warm up. Then there were the lights, green and turquoise and violet, down the whole height of the screen, in a hall with no heating. Nobody said anything until the car dealer took off his hat.

*"What does it do?"* he asked.

*"That,"* said Tom.

They signed on the Thursday. They called themselves **Pennine Ventures**, because it had to have a name for the form. The solicitor asked when it would be ready. Ray opened his mouth, and Tom said: *"Christmas."*

*"You didn't say which one,"* said Ray, on the stairs.

### The Christmas they missed
On the Monday before Christmas the telephone rang. It was somebody Tom had worked with at Ferranti, who should not have been calling.

*"Have you been in a shop this week?"*

Tom had not. The whole country wanted an Electron, said the voice. Acorn had orders for ten times what there was. There were mothers standing at counters with the money in their hands. Everything was ready, the cases, the keyboards, the boxes with the picture on them, and it was all waiting for one chip that would not come right.

*"I just thought,"* said the voice, *"you'd be glad you're late."*

Tom was glad. He told everybody at tea. He said that this was what you got when you promised a machine before the chip worked, and that they would never do it like that.

Harold Whitlam stirred his cup for a long time.

*"Mothers with the money in their hands,"* he said. *"I've been in this trade since the war, Tom. There's not many Christmases like that. You get one, if you're lucky."*

He was right. The next year there were computers enough, on every counter in the country, and the mothers had already bought one.

*(Real: the tax relief of 1983, the shortage of Electrons and the reason for it, and the end of Jupiter Cantab. The telephone call is ours, and so are the gentlemen from Leeds.)*

---

## The year of the machine

### The queue at Earls Court
It was the longest queue in the hall. Ray had hung a big monitor above the stand and taken care that nothing else was lit. People came round the corner, saw the lights going down the screen, and stood still, so that the next ones walked into them.

Tom explained bandwidth to anybody who wanted to know, and to several who did not. Mark typed. By Saturday afternoon neither of them had a voice left.

Harold did not explain anything. He stood to one side in his three-piece suit, with a pencil and the back of an envelope, and made little strokes in two rows. On the last evening, when the stand was being taken down, Tom asked him what they were.

*"This is how many stopped,"* said Harold. That row went over the edge and on to the front. *"And this is how many asked where they could buy one."*

There were thirty-one.

*"It isn't for sale yet,"* said Tom.

*"No,"* said Harold. *"That's what I told them."*

There had been a boy as well, on the Sunday, eleven or twelve, with a carrier bag full of leaflets. He had looked at the lights longer than anybody. Then he had read the card with the price, very carefully, and had thanked Ray and gone. Harold had not known in which row to put him.

### The long table
For the making of the Aurora Tom had written instructions. They were eleven pages long, with drawings, and everything in them was true.

Rita Cassidy read them standing up. She had sewn raincoats for thirty-three years, in a mill two streets away that now belonged to the pigeons, and she had brought eleven others with her. She put one Aurora together, exactly as it said. Then she took it apart again, laid the pieces in a row, and walked along them.

*"You've started with the lining,"* she told Tom.

After that the keyboard went in first and the lid was turned over once instead of four times. It saved six minutes. Tom took his eleven pages upstairs and came back in the evening to look, because he did not understand where the six minutes had been.

The boards came in soldered. At the long table they got a case, a keyboard, a speaker and a steel bottom, and went on the racks along the wall, twenty to a rack. There were never enough sockets, so Ray had built one large power supply for each rack, and fed them all through the expansion slot. They stayed on all night. In the morning somebody walked past with a cup of tea and looked for the one where the colours stood still. In the busy weeks of 1985 it was eighty a day, with the radio on.

In the raincoats everybody had put a mark in the seam, so that you knew whose it was when one came back. Nobody had told them to stop. So on the inside of every lid, where only somebody with a screwdriver would ever see it, there are two letters in tailor's chalk, under a coat of clear varnish. *R.C.*, *D.M.*, *P.O'B.* Ray found the first ones when he had a machine back for repair, and said nothing about it to anybody except Tom.

Tom went very quiet. Then he asked if he could do one.

There is one with *T.A.* It went out with the others, and for forty-one years nobody knew where it was (see [Forty-three lids](#forty-three-lids-2026)).

These are the twelve, with the mark to look for:

| Mark | Who | At the table |
|---|---|---|
| *R.C.* | **Rita Cassidy** | In charge. Finished the first one and the last one |
| *D.M.* | **Doreen Mather** | Keyboards. Tried every key with her eyes shut |
| *P.O'B.* | **Philomena O'Brien** | Speakers. Chose the station on the radio |
| *J.H.* | **Jack Hulme** | Steel bottoms, eight screws, never a ninth. Had been the presser, and missed the steam |
| *E.G.* | **Eileen Garvey** | Boards into cases. Had cut linings for twenty years |
| *V.P.* | **Vera Platt** | Lids. The varnish was her idea |
| *M.S.* | **Maurice Stubbs** | The racks. First in, with the tea, to see which colours stood still. He gave the good ones a pat |
| *S.K.* | **Surinder Kaur** | Faults. Ray taught her to solder, and after a month sent her the difficult ones |
| *C.R.* | **Carlo Rea** | Sockets and leads. His grandfather had sold ice cream in Ancoats |
| *E.W.* | **Ernest Walmsley** | Boxes. Sixty-three, had been the cutter, and would not hear of sitting down |
| *T.N.* | **Teresa Nowak** | Boxes, and the list of what must be in them |
| *L.C.* | **Lorraine Cassidy** | Rita's niece, nineteen, the only one who had never made a raincoat. Played *Borealis* on every machine that she tested, and said that it was necessary |

### The window, 1984
Harold still had the overcoat, but no longer the Anglia. In October he drove round the dealers in the North with an Aurora on the back seat, as he had done with a television in 1951, and he put it in the window himself.

In Oldham the shop belonged to a man whose father Harold had sold wireless sets to. They faced the screen to the street and switched off the lamps. It was a quarter to six, and dark, and it rained a little. The green came up, and the turquoise, and the violet. It was the loveliest window in the street.

A man with a briefcase stopped. He came in, asked what it was and what it cost, typed his name, and said that it was a proper keyboard. He came back on the Saturday with his wife and bought it. That was one.

Two boys had stopped as well. They stayed outside.

*"What is it?"* said the first.

*"Computer."*

*"What's it got?"*

The other one looked for a while. *"Colours,"* he said, and they went on to the shop at the corner, where there was a Spectrum you were allowed to play on.

Harold had heard it through the letter box. He told Tom about the man with the briefcase, and kept the boys to himself.

### The lid
The first Aurora out of the first box was not for a customer. Tom drove it to Salford on a Sunday, to the flat over what had been the shop on the Eccles New Road.

Frank Ashcroft had stopped in 1979. He was seventy, and had the bench in the back bedroom now. He watched the lights go round for a good while. *"That's Lairg,"* he said. Then he got out his screwdriver.

He had mended everything that people in that street had listened to or looked at for forty years. He looked at the board, and followed the lines with the back of a pencil, as he had once taught Tom to. It was lovely work, he said. He came to the big chip in the middle and stopped.

*"What's in there?"*

*"All of it,"* said Tom. *"The whole picture. There was a table full of wires, and now it's in there."*

*"And when it goes?"*

*"It won't go, Dad."*

*"Everything goes,"* said Frank. *"It's kept us for forty years, everything going. I mean, who opens it?"*

Tom said that nobody could. You would have to get another one.

Frank thought about that. He was not angry. He put the lid back and did up the screws, a little at a time, crosswise. *"Then you want to write down what's in it,"* he said. *"Properly. So that somebody can make you another."*

That is why the specification of IRIS was written as it was, from the winter of 1984, by a man who hated writing: every register, every T-state, and what happens when you do it wrong. It is the paper that the photocopies come from.

### The noise at night
The BBC had a programme about computers on the radio, and in the autumn it did something that made Kevin sit up. It sent out a program. First somebody said that you had to press the button now, and then there was a minute of screeching, for the whole country.

It was in BASICODE. That was a sort of Esperanto. A radio programme in the Netherlands had thought of it, Hobbyscoop, because its listeners had thirty kinds of computer and could not read each other's tapes. Every machine only needed one small program of its own to translate.

Nobody had written one for the Aurora. Kevin did it in two weekends. The tones were different from ours, so he had to listen to them with a program of his own, and he taped the wireless in his mother's kitchen, where the reception was best. The first time there was a sheep in the listing. It turned out to be next door's fridge.

He sent a copy to Hilversum, because it seemed polite. In the new year an answer came from somebody called Wim, in Zwolle, who must have been the only person in his town with an Aurora. He had bought it on holiday, and carried it home on the ferry in a duvet cover. It worked at once, he wrote, except for one thing. British and Dutch televisions put the sound in a different place, so the picture was there and the television was dumb.

*"But she has a little speaker of her own,"* he wrote. *"So she talks to me directly. I find that she has an accent."*

Tom had put that speaker in against everybody's advice. He read the letter out at tea, twice.

In March there was a cassette in the post. Wim had written something himself, in BASICODE, so that it would run on every computer in the country. It was called *The Leak*. A dike, nine holes, and one pair of hands. The whole kitchen stood round it. Neil, who had written *Space Attack!*, let Zwolle drown four times.

*"It's only hashes,"* he said. *"It's nothing but hashes. Give it here."*

The next year BASICODE learned to draw, and there was another one: a row of houses along a canal, never the same twice. Kevin taught the Aurora the new words in an evening. Wim had put one line of explanation at the bottom: *for people who live on a hill.*

### Four days
Neil found it on a Monday, and thought that it was his own fault. He was making stars drift behind the saucer in *Space Attack!*, and every so often there was a flash along the right-hand edge, a strip of rubbish eight pixels wide. He looked for it in his program until the evening. Then he made a program that did nothing but scroll, one pixel at a time, and counted.

*"It's one in eight,"* he told Ray. *"It's when it gets to seven."*

Ray went to fetch Tom.

When a picture is shifted sideways by a few pixels, a piece of a thirty-third tile comes into view on the right. The chip has to fetch that one too. It did, for a shift of one, two, three, four, five and six. In June, in the week after the Amstrad, Tom had made the scrolling better and drawn that corner again. Seven was not in it.

He did not believe it. He got out the drawings, all of them, and laid them on the floor of the hall in the order in which he had made them. On Tuesday he was still on his knees between them. He knew by then where it was. He was looking for how he could have missed it.

It was not in the prototype. The table of wires had scrolled perfectly for more than a year, and stood under a sheet, ten yards away.

Ray brought sandwiches and took away the ones from the day before. On Wednesday night he sat down on the floor as well, and said that nobody would see it, that it was one in eight, at the edge, and only if you scrolled.

*"I'll see it,"* said Tom.

On Thursday morning Mark found him asleep under the workbench with the last sheet beside him. The correction was drawn on it in pencil, very small and very neat: two gates. He had written underneath: *Seven is also a number.*

The new chips came in December. Whoever wrote to Albion Works got one by post, with a drawing of how to put it in and a letter in which Tom apologised himself. Two hundred and twelve people wrote. The others had never noticed.

*(Real: the QL and what was said about it, the fair, and what was sold that Christmas. The bug works exactly as it does here: see [IRIS.md](IRIS.md).)*

---

## The year of the full shelf

### What they remember, January 1985
Mark took the minutes, and the minutes burned. So this is put together from what people still knew.

Harold remembered the biscuits. The two buyers from [the chain](#too-dear) had come a long way, and he had got the good ones. Nobody took any.

Mark remembered the clock. After *"Then it isn't an Aurora"* there was nothing to write down, so Mark looked at the clock above the door and wrote the time instead: ten to four. When Mark looked up again it was six minutes to.

Tom remembered that it had not taken long.

Ray remembered his jacket. It was hanging over his chair, and in the inside pocket was a sheet of squared paper, folded in four, with the sums on it. He could feel it against his back. He thought: if Tom asks me, I shall give it to him. Tom did not ask. He looked round once, the way you look at somebody who has always agreed with you.

On the way out one of the buyers shook hands with Harold and said that it was a lovely machine. Harold went back in and ate a biscuit.

### The light under the door
The crate of old chips stood under Ray's bench, with a list on the lid. One evening in March he wrote on it: *1, for testing.* It was true, as far as it went.

He had never built anything without Tom. For the first week he kept putting things down on the left side of the bench, where Tom would have picked them up. There was nobody to say that it was ugly. It *was* ugly. The keys came out of a box of rejected pocket calculators, and wherever Tom would have used the better part, Ray took the one that he could get anywhere.

It took him until May. The first time he switched it on there was snow, and nothing else. He turned one wire round. Then the green came up through the snow, and the turquoise, and the violet, a little unsteady, on a board that had cost less than Tom's keyboard.

He sat and looked at it until the tea was cold. Then he put a cloth over it, because it was Sunday, and Tom usually looked in on Sundays.

### A hundred pounds
In June the price went down by a hundred pounds. The advertisement was cheerful. Harold was not. He had the names of a good many people who had paid the hundred pounds.

He could not give it back. There was no money for it, and he had asked. So he wrote to them. Every evening for two weeks he sat down with his fountain pen and wrote that the price had changed, that he was sorry they had to read it in a magazine, and that he had sold them the machine for what he honestly thought it was worth.

Eleven people wrote back angrily. One of the others was the man with the briefcase, from Oldham.

*"Dear Mr. Whitlam,"* he wrote. *"I have had it for eight months. My daughter has written a program that knows all our birthdays. I should not have wanted to wait."*

Harold did not put that one in the scrapbook. He carried it in his wallet.

### Two greys
In July Ray drove to Kendal, to Fellside Television, with an Aurora and a [GL-1](SYSTEM.md) on the back seat. The studio had a weather map made of steel, and a biscuit tin full of magnetic clouds, of which three no longer stuck.

He was there until the evening. Neil had drawn the map, the lakes and all, with a cloud, a sun, and rain that really fell. The weatherman pressed the keys himself, carefully, with one finger. He made it rain in Penrith. He made it stop. He did that a few times.

*"How many colours has it got?"* he asked.

*"Sixty-four."*

*"And how many of them are grey?"*

Ray worked it out. *"Two."*

The weatherman thought about it. *"That will do for most of June,"* he said, *"but November is going to be difficult."*

Before he left, Ray turned the machine over and put a sticker underneath. The firm had stickers for that, with the address in Pollard Street. He used one of his own, with his name on it, and Bolton. He could not have said why.

### None
In September Neil took the train to London, to see the Atari ST. He stood in the queue for an hour, held the mouse for four minutes, and drew a square. On the way back he looked out of the window until Stockport.

Tom was still at work. *"Well?"* he said. *"How many colours?"*

*"Sixteen."*

*"We've got sixteen. Out of how many?"*

*"Five hundred and twelve."*

Tom was silent for a moment. *"And how many sprites?"*

*"None."*

*"None?"* Tom began to smile. He took a pencil. *"It can't do sprites?"*

*"It doesn't need them, Tom,"* said Neil. *"It's just fast."*

Tom looked at him, and then at the paper. He had already written down *none*. He left it there, and under it he wrote a new word, and underlined it: *Solstice*.

*(Real: the Amstrad with its disc drive, the ST with sixteen colours out of 512 and no sprites in its hardware, and the show. The Aurora has two bits for each of red, green and blue, so between black and white there are exactly two greys. The studio, the letters and all the rest are ours.)*

---

## Too late, too dear and too good

The Aurora was not beaten by a better machine. It was beaten by one that was there first, and in the end by the thing Tom was proudest of.

### The chip in the Spectrum
In the summer of 1982 Tom had his new Spectrum on Ray's workbench. He was explaining what was wrong with it: two colours to a square, and as soon as something moves they run into each other. Ray let him talk and undid five screws.

*"Who makes this one?"* he asked. He had his finger on the big chip in the middle, the one that draws the picture.

Tom did not need to look. *"We do."*

It was a Ferranti gate array. Tom had not worked on it; it had been drawn in Cambridge, for a customer who counted every penny. But it came from the firm where he clocked in every morning, and he knew to a gate how full it was.

*"It's very clever,"* he said after a while. *"There's no room in it for anything else."*

*"So what would you want?"*

*"A bigger one,"* said Tom. He tore a piece off the wallpaper sample. In October he handed in his notice.

*(Real: Ferranti made the custom chips for the ZX81 and the Spectrum, and its semiconductor works was Gem Mill in Chadderton, near Oldham, a cotton mill as well. That Tom worked there is ours.)*

### Too late
In June 1984 Ray bought an Amstrad CPC464 out of his own pocket, put it on the bench and took the lid off. It had a Z80 and 64 KB, like theirs. The recorder was built in, and it came with a monitor: £359 with a colour one, ten pounds more than the Aurora was going to cost with nothing. Tom looked at it for a quarter of an hour. Twenty-seven colours to choose from and no sprites. *"It's a compromise in a box."*

*"Aye,"* said Ray. *"It's also in the shops."*

That was hardly a week after Earls Court, where the Aurora had been the hit of the show and nobody could buy one.

The Aurora could have been in the shops that summer. But now that Tom had seen the other one he wanted the difference to be bigger, and IRIS went back to the drawing board for one more change to the scrolling. That made it October. It also made it a rush, and in the rush the **scroll bug** got in. The man who could not send out anything that was not right had waited too long, and then sent out something that was wrong.

At Christmas there were two games for it: the one in the box, and *Space Attack!* The rest came in 1985, and most of it was very good.

### Too dear
In January 1985 a chain of shops, with a branch in every town, offered to take **20,000**. They wanted a simpler keyboard, ordinary memory instead of the fast static kind behind IRIS, and a price of £249. Harold was for it. Pennine Ventures had the pen out already.

*"Then it isn't an Aurora,"* said Tom.

Ray was in the room. He had done the sums the night before and knew that it could be built. Everybody waited for him, because he was the only one Tom listened to. He looked at Tom's face and said nothing. He held that against himself for the rest of his life, and never against Tom.

Later that year the Aurora went down to £249 anyway, with the expensive keyboard, the expensive memory and no order.

### Too good
Neil saw it before anybody. He had started on a ZX81 in his bedroom, and knew what you do there with a machine that cannot do something: you make it. One evening Tom asked him why the boys were not coming.

*"What's wrong with it?"*

*"Nothing,"* said Neil. *"That's what's wrong with it."*

Tom had looked at the colours running into each other on the cheap machines and thought: somebody should put that right. A fourteen-year-old looked at the same thing and thought: I bet I can get round that. A maze game that hiccups and bleeds, on a computer that cannot do maze games, is something you have won. On Monday the whole school wants to know how. When everybody pushes against the same wall, the wall gives way, and that made the cheap machines better every year.

The Aurora had walls too: four sprites on a line, sixteen colours, a ROM without a byte to spare. There were only 35,000 of them, mostly belonging to fathers, and hardly anybody was pushing.

And it was 1984. You were fourteen, with spots, and behind the television there was suddenly a world where nobody had been yet: not your parents, not your teachers, not the man in the shop. There was no map, and whatever you found was yours. Tom sold a beautiful machine. They were not looking for a machine. They were looking for a door, and nobody minds that a door creaks, as long as it opens and you can pay for it.

Years later somebody asked Neil which was the better computer. *"The Aurora. By a mile,"* he said. *"But I'd not have been let near one."*

### The Dawn
There was one more Aurora. After the order was turned down, Ray went home and built it, in the garage where he and Tom had built everything. One board. Ordinary memory. A keyboard like a pocket calculator. For the picture he used what nobody wanted: the crate of **revision 1** IRIS chips, scroll bug and all, running with half the memory speed. It showed two sprites on a line where the Aurora showed four, and when a third came along they took turns and flickered. If a program wrote to the screen at the wrong moment, it snowed. But it had the sixteen colours, and when you switched it on, there were the northern lights. By his sums it could be sold for £179.

He called it the **Dawn**. An aurora as well, but the one that everybody gets, every morning, for nothing.

Ray was ashamed of the flicker. Neil was the only one who saw it. He sat in the garage with it for an evening, found a way to hide the flicker behind the snow, and did not want to go home. *"Ray,"* he said, *"this is the one."*

In the spring of 1986 Ray took it to Albion Works in a shopping bag. Tom was at the door that morning, happier than he had been for a year, with the first drawings of Solstice. More colours. More memory. Ray looked at the drawings, said they were lovely, and kept the bag shut.

In November there was no company left to build it. After that there was always a reason to wait: first Tom was too sad for it, later he was happy again, and in the end it had been so long that Ray would have had to explain that as well. They saw each other nearly every week for thirty years. Tom died in 2017 and **never knew**.

In 2019, when Ray had explained the last of Tom's notebooks to the fans, he put an old shopping bag on the table. *"There's this, as well."* It still worked. Somebody asked what Tom had thought of it. Ray watched the northern lights go round for a while. *"He'd have wanted to change something,"* he said.

*(The Amstrad and its prices are real; what Tom and Ray say about it is made up, and so is the chain of shops. How a Dawn would work exactly has not been worked out yet: it has to follow [the golden rule](#the-golden-rule) like everything else.)*

---

## The year of the end

### The rain, 1986
On a Saturday at the end of June the telephone rang at Ray's house. It was the weatherman from Kendal.

There was nothing wrong with the machine, he said. He only wanted to know if you could take something off the map again, once it had been on. In the first days of May it had rained very hard, all over the fells. He had drawn it himself, with one finger, as he always did, and had said that it would be good for the gardens. Now the farmers had been told that they could not sell their sheep, and people were ringing up to ask why he had not said what was in it. He had not known. Nobody had.

Ray said that he could wipe the map with one key. The weatherman knew that.

*"I don't think I want to wipe it,"* he said. *"I think I just wanted to ring somebody."*

The sheep on some of those hills were not allowed to be sold for twenty-six years. He never said again on the air that rain was good for the gardens. But when he pressed the keys he still made it stop, at the end, before he said good night.

### The accountant
His name was Mr. Lomax. He came on a Monday in September with a sandwich box and asked for a quiet table. Harold gave him his own, and an Aurora with Ledger on it, because all the books were in Ledger.

He had meant to use a pencil. By eleven o'clock he had found out that if you changed a figure at the top, the one at the bottom changed as well. He did it a few times. He asked Mark if it would do that with a page of any size, and Mark told him exactly where it would stop.

*"It's very good, this,"* said Mr. Lomax.

On Tuesday he came to the advertisements. A sum of £41,600 had been spent on them since January. He asked if he might see one, and Harold, who was proud of them, fetched the scrapbook. Every advertisement they had ever placed was in it, with the date, the magazine and the price, in fountain pen.

Mr. Lomax turned the pages. He went through 1986 twice. Then he typed in what was in the scrapbook, and looked at the bottom of the column.

*"There is £33,000 here,"* he said, *"that did not advertise anything."*

Harold understood it a moment before he did. He had kept that book for three years, neatly, and never left anything out.

Tom told Mr. Lomax everything. He even showed him the drawings. He talked for an hour, about more colours and more memory, and Mr. Lomax listened to all of it and said that it looked very fine. Then he went back to the quiet table and wrote his report, in Copperplate.

In the last week of November a letter came from Leeds with a cheque for £24.95. He would like to keep the copy of Ledger, if that was in order.

### The last Friday
They had known for ten days. On the Friday everybody came in at nine, because nobody knew what else to do.

Jude finished the thing she had been working on. It was a faster square root. There was no ROM left for it to go into. She tested it all the same, and wrote the date on it.

Harold wrote letters. There were a hundred and eighty-three dealers, and he did not want any of them to read it in the paper. Kevin came over from Oldham and stuck on the stamps.

In the afternoon Mr. Grimshaw came up. They thought that it was about the rent. He stood in the doorway with his hat in his hand, looked at the benches, and asked if it was true. Then he went round and picked up the four buckets, one after the other, and emptied them, which he had never done before.

Mark took the ROM map off the wall. There was a pale square behind it, with one pencil note that nobody had known about: *0 bytes left. M.D.*

Tom said very little. He shook hands with everybody. When he got to Neil, he said: *"Four sprites on a line. I could have got you six."*

*"I know,"* said Neil. *"I got eight. They take turns."*

It was dark by then, and cold. Ray went along the benches. He pulled a hundred and thirteen plugs. At the last one he stood still for a moment, with his hand on it, and then he put on his coat.

*(Real: the rain of May 1986, and how long the last farms had to wait. Real as well: the end of the county council, the Amstrad Spectrum and the Domesday discs. The quarrel, the accountant and the plugs are ours.)*

---

## The clearance, 1987

### The parcel
Keith Openshaw had worked it out in the winter of 1984, on the back of an exercise book: £349, at what he got for washing cars, was the spring of 1987. He had not reckoned with the company. In December he read in a magazine that it had gone. He went on washing cars, because he could not think what else to do.

In April there was an advertisement, one column wide, between a printer ribbon and a joystick. *Albion Aurora. Last ones. £99.*

He read it on the stairs. He had £346.

The postman needed the trolley. There were two Auroras, a disc drive, a printer, a light pen, and every tape on the list. His mother asked why there were two. *"In case,"* said Keith.

He did not switch it on at once. He took it out of the box and put his hands on the keys, and nothing wobbled. Then he typed:

`10 PRINT "KEITH"`

He knew what line 20 was. He waited a bit before he typed it.

### The evening class
Tom did not work that spring. He repaired nothing, drew nothing, and watched programmes in which people bought houses.

In August Ray, who had said nothing for eight months, put a cutting on the kitchen table. The technical college in Salford needed somebody for a class on Tuesday evenings, *Electronics for Beginners*, from seven to nine. Tom said that he was not a teacher. *"No,"* said Ray. *"But you can't stop talking."*

There were eleven of them: a bus driver, two sisters, a man who had lost his job at the docks, and some boys who had been sent. In the first lesson Tom drew a television on the blackboard, seen from behind. He asked what people looked at when they looked at a television. *"The picture,"* said somebody.

*"I'll tell you what I looked at,"* said Tom.

He stayed for twenty-four years. The Tuesday became the whole week. He was a wonderful teacher, always over time and never at the end of the book. He never told them about the Aurora. In 1993 a boy brought one in, from a jumble sale, and asked if he knew anything about it. Tom took the lid off, looked at it for a while, and said that whoever had made this could not have been thinking about the money. He did not say what he had seen in the lid. It took the boy [thirty-three years](#forty-three-lids-2026) to find out.

---

## Selling the Aurora

Harold Whitlam's campaigns tell a small tragedy without villains: first confidence, then the search for an audience, then the price war, and finally a dealer clearing his stock. The ads had four faces:

| Year | Tone | Headline |
|---|---|---|
| **1984** | Ambition: big photographs, lots of white space, glossy paper | *YOUR TELLY HAS NEVER LOOKED THIS GOOD.* |
| **1985** | Persuading: more specifications, bundles, demonstrations, the lower price | *THE AURORA. NOW £249.* |
| **1986** | Defending: smaller ads for add-ons and software | *STILL A BEAUTIFUL MACHINE.* |
| **1987** | Clearing: the mail-order firm, stock and price only | *ALBION AURORA CLEARANCE. COMPLETE COMPUTER £99.* |

Why it was so hard:
- **The press was split into pieces.** A page in a Spectrum magazine reached many readers, but hardly any buyers for a £349 machine. The serious magazines reached the right readers, but not many of them.
- **Magazines live on software.** A magazine does not only sell ad space; it keeps a machine visible through reviews, type-in listings, tips and readers' letters. The Aurora had few games, so after the launch there was less to write about each month, so fewer people saw it, so fewer software houses wanted to make games for it. A downward spiral, while the hardware did not get one bit worse.
- **The buyers Albion did reach** were the serious hobbyist, the well-off enthusiast, the art college and the small TV or presentation studio. Lovely customers, but not a mass market.
- **The buyers Albion did not reach** were the teenagers. For them the question was not who had the most beautiful pixels, but whether there would be a computer at home at all, and whether their friends had the same one to swap tapes with. That was a selling point Albion could not put on a specification sheet.

Harold's own verdict, in a letter in 1987: *"We sold it to the fathers. The sons had already chosen."*

The extended dossier on the ads, the target groups and the British computer press of 1984 is in [Albion_Aurora_Advertenties_Doelgroep_Uitgebreid.docx](Albion_Aurora_Advertenties_Doelgroep_Uitgebreid.docx) (in Dutch).

---

### The Spare Room, No. 7
*The Spare Room*, "for people with a computer in it", was a monthly for the whole house (95p). For the issue of November 1984 its reporter **Pauline Raistrick** spent a wet day in September at Albion Works. The whole piece is in [manual/magazine.html](manual/magazine.html), with the advertisements around it.

- Nobody could tell her which games there would be. *"There is a fox,"* said Tom.
- She asked whether they could make a cheaper one. Ray opened his mouth, and Tom said no. That was four months before the order for 20,000.
- *"We waited until there was nothing wrong with it,"* said Tom. Ray looked at the ceiling. When the magazine was in the shops, the scroll bug had just been found.
- The verdict in the same issue is the one everybody remembers: *"A magnificent machine. But who, exactly, is going to buy it?"* Picture 10, keyboard 10, BASIC 9, games 1, price 4.
- The copy that survived is **Keith Openshaw's**: the newsagent wrote his name on the cover in pencil. Keith put a ring round the dealer in Stalybridge, and did a sum beside the advertisement: £349 ÷ £2.80 = 125 weeks. The spring of 1987. The ring of a mug on page 22 is his father's.
- Harold kept every advertisement in a scrapbook, and wrote underneath what he thought of it.

---

### The Spare Room, No. 8
The Christmas number, December 1984, is in [manual/magazine8.html](manual/magazine8.html).

- **The hedgehog.** A listing in the number of October did not start. After the correction in November it did not stop. In December the whole hedgehog was printed once more, this time for the Aurora that had been lent for a week and never collected. *"Four people have checked it. One of them was awake."* It has exactly one misprint. It runs, but he does something that a hedgehog should not do. Nobody at the magazine ever admitted it: *"It was correct when it left here."*
- Whoever wants to know which line it is must find it, as everybody had to in 1984. (Or look in `tools/hedgehog.js`, which is cheating.)
- The advertisement for Christmas: *Put it under the tree. Then try to get it back.*
- The letters page has the letter of Keith Openshaw. In his copy he wrote *"ME!!"* beside it, and next to the listing: *"Typed in 9 May 1987. Why does he DO that??"*

### A letter from a reader

From the letters page of The Spare Room, December 1984:

> *Sir,*
>
> *I started on a ZX81 and now have a Spectrum, and I will not hear a word against either. On Saturday, though, I tried an Albion Aurora at a radio dealer's in Stalybridge. I typed for ten minutes and nothing wobbled. The gentleman in the shop asked if I could program. I said yes, and put in the first program I ever wrote:*
>
> `10 PRINT "KEITH"`<br>
> `20 GOTO 10`
>
> *I have seen my name go up a screen many times, but never so beautifully. He let it run until closing time. I am now saving, and at my present rate I can afford one in the spring of 1987. Would you please ask Mr. Ashcroft to hold on?*
>
> *Keith Openshaw, Stalybridge*

Harold cut it out and pinned it over his desk. Tom read it every morning on his way to the kettle, and never said anything about it.

Albion Micro did not hold on: it went into liquidation in November 1986. The letter did not say so, but Keith was eleven. He had said the spring of 1987, and he kept his word. By then the mail-order firm had them for £99. He had saved up for the whole price, so he bought the machine, an FD-1, a DP-1, every tape in the list and a second Aurora *"in case"*. The first thing he typed on it had two lines.

The second was longer. Keith was fourteen by then, the age for which the Aurora had always been too dear, and his first real game was a green block and a black block. You could steer the green one. His family looked at it from the sofa and said: *"Hmm. Yes. Very nice. And now?"* So he put something in, and showed it again, and they said it again. In the end he put the family in as well. ***And Now?*** (1987) begins with the two blocks and becomes a game while you play it, until nobody on the sofa says anything any more and his father asks if he can have a go. Keith wrote the inlay in felt tip on squared paper and gave the tape away. It is the last program known to have been written for the Aurora in the eighties, and it is in BASIC, so that everybody can look inside.

## The address

**Albion Micro Ltd, Albion Works, Pollard Street, Ancoats, Manchester M4 7CV. Telephone 061-496 0184.**

A Victorian mill of brick by the canal, later a warehouse, then a factory again. Albion Micro had one floor of it, with the stock and [the long table](#the-long-table) downstairs.

In 1982 Ray had a list of three buildings, with the rent, the power supply and the loading bay of each. Pollard Street was at the bottom. Tom saw the old name on the front and did not ask about the rent any more. Things that lasted had been made in there for a hundred years, and that was where his computer belonged. It settled the name of the company as well: until that day it was called "the machine" in all his notes.

Harold thought it a present. *"Albion Micro, Albion Works. It sounds as if we have been here since 1890. You can't buy that."* The drawbacks came later. It was draughty, the goods lift worked on most days, and in winter the prototypes were the warmest thing in the building. Tom had chosen it for the same reason as the steel base plate: because it was right, not because it was needed.

### The neighbourhood
Ancoats had been one of the first places in the world to be built for factories: mill beside mill, along the canals. When Tom and Ray came, that was long over. The cotton had gone before they were born, and since the sixties one mill after another had been left to the pigeons. Between them stood small firms that needed a floor and could not pay for a better one.

In the daytime you heard a press somewhere, and a radio. After six there was nobody. From the back window you looked out on the Ashton Canal, which volunteers had dug out of its own rubbish ten years earlier, and in the evening the only light in the street was on the second floor. The night bus driver called it the disco.

Tom thought it the most beautiful street in Manchester. Pennine Ventures parked under a lamp and asked if the cars would still be there.

Nobody put a penny into the buildings, because nobody believed in them any more. In June 1989, two and a half years after Albion, the city decided that Ancoats was worth keeping. *"Now they tell us,"* said Ray.

### The landlord
Harold never let a visitor use the back stairs. It was a filthy old building. The cellar had an inch of canal in it. There were pigeons above the ceiling, and on wet days something came down the walls that had been in them since the last tenant but three. Four buckets had a fixed place, and Jude had numbered them.

The landlord was called **Mr. Grimshaw**. He had let the floor to *two gentlemen, light assembly*, and thought of a table with a lamp on it. There was one electricity meter for the whole building, and the bill was divided by the number of floors.

In the autumn of 1984 he came upstairs with that bill in his hand, and began to count. He counted soldering irons, oscilloscopes, televisions, nineteen Auroras that had been left on for a week to see which would fail, and three kettles. He got to a hundred and fourteen plugs. There were thirty-one sockets.

He was not a bad man. He had inherited the place, it cost him more than it brought in, and he was waiting for somebody to knock it down.

*"What do you make here?"* he asked.

*"Northern lights,"* said Neil, which did not help.

After that there were letters. Mr. Grimshaw wanted a meter of their own, more rent, and fewer kettles. Ray wrote back that the wiring was older than both of them, and offered to renew it himself, in his own time, for the price of the cable. Mr. Grimshaw answered that nobody was going to touch his wiring. Ray kept a copy of that letter at home.

### The fire, 1985
The winter came early that year. By the last week of November every electric fire they owned was on, and behind the stairs stood twenty-four cassette recorders in a rack, copying for Christmas.

It was a Thursday, the twenty-eighth, a little after seven. Kevin had looked in to collect something, smelled it first, and said: *"Is that toast?"*

It was the passage by the back stairs, where the cables came up. There was more smoke than fire. Ray pulled the big switch, Mark got everybody down to the street and counted them twice, and Tom went back in for the drawings of IRIS and was fetched out again by Harold, by the collar, with the drawings. The fire brigade needed twenty minutes. Nobody was hurt. The buckets had been full, for once, and Jude had known which was nearest.

The machines were all right. What had stood in the passage were two filing cabinets, because there had been no room for them anywhere else. What the fire had left, the water had. Gone were:

- **the delivery books** of 1984 and most of 1985, with the numbers of the machines and where they went. That is why nobody can say more than *about* 35,000;
- **the minutes**, and with them what was said in January about the order for 20,000. There is no paper on which Ray says nothing. He had to remember it by himself;
- the first drawings of the case, and the sheets on which Kevin had drawn the letters;
- the file with Mr. Grimshaw's correspondence.

The drawings of IRIS have brown edges, and a thumb.

Mr. Grimshaw said that it was the hundred and fourteen plugs. Ray said that it was the wiring. The officer from the fire brigade looked at both for a long time and wrote down: *both*. Ray went home and fetched his copy of the letter.

It made nothing better. From then on they had one circuit for the whole floor. Whoever wanted tea called out *"Kettle!"*, and everybody took their iron off. A year later, to the day, it was over, and on the last Tuesday it was Mr. Grimshaw who had turned off the heating.

*(The landlord, the quarrel and the fire are made up, like everything we tell about the inside of this building. The early winter of 1985 is real.)*

*(Albion Works and Pollard Street are real; the building now holds flats and offices. Everything we tell about it is made up, and Albion Micro never sat there. People live there today, so we give no number. The postcode cannot exist, because British postcodes never end in those letters, and the telephone number is from the range that Ofcom keeps free for drama.)*

**Repairs.** Every Aurora had a guarantee of twelve months. Machines came back in their own box with the fault report from page 59 of the manual, and went to Ray, who mended them, tried them for an evening and put in a note saying what it was. The guarantee did not cover tea. Ray could always tell.

---

## The machine (as the customer saw it)

### Looks
The machine is one low wedge with a ridge along the back. The drawings in `manual/pictures/` show it from all sides; they all come from one 3D model in `tools/manual-art.js`, and the measures below come from that model.

| | |
|---|---|
| Size | 476 mm wide, 198 mm deep, 21 mm high at the front and 58 mm at the back |
| Case | thick plastic, **anthracite grey** (`#4a5055`). It weighs more than you expect |
| Ridge | a strip 41 mm deep along the back, a step higher and a shade lighter (`#5b6268`) |
| Base | a **steel plate**, bare metal, just visible as a thin line below the case |
| Name | left on the ridge: **AURORA** in thin, widely spaced white capitals, with *by Albion Micro* beneath it |
| Power light | a small green light on the ridge, right of the name |
| Band of colour | on the back edge of the ridge, the right half: green `#2fa866`, sea green `#1fa98a`, turquoise `#1c9fb5`, blue `#2f6fc4`, violet `#6a4bc0`. The colours of the northern lights, and the Aurora's mark |
| Air slots | a row in the ridge, below the band. Do not put tea on them |
| Keys | a shade lighter than the case (`#6d757b`), white legends; F1 to F5 each in a colour of the band. The layout is in [KEYBOARD.md](KEYBOARD.md) |
| Power supply | built in: no separate brick |

### Sockets
At the back, from left to right as you look at the back:

| Label | Socket | For |
|---|---|---|
| **MAINS** | three pins | the mains lead |
| **POWER** | rocker switch, red, on its side and higher than the sockets | on and off |
| **TV** | phono, plain metal | the television, channel 36 (with the inevitable hiss) |
| **VIDEO** | phono, yellow | a monitor, composite |
| **RGB** | 6-pin DIN | a colour monitor |
| **HI-FI** | 3-pin DIN | the sound, for an amplifier |
| **CASSETTE** | 5-pin DIN | the cassette recorder |
| **PRINTER** | Centronics | a printer |
| **EXPANSION** | edge connector, under a cover | the FD-1 or a cartridge |

On the right-hand side, from front to back: joystick 1, joystick 2 (both 9-pin, Atari standard), the volume wheel for the built-in speaker, and the round red **RESET** button.

### The leads
- **Television lead**: black, a phono plug at one end and an aerial plug at the other.
- **Cassette lead**: grey, a 5-pin DIN plug at one end and three plugs at the other: **red** for MIC, **grey** for EAR, and a thin **black** one for REM, the motor.

### What the FD-1 looks like
A separate box beside the computer, about 160 mm wide, 225 mm deep and 90 mm high, in the same anthracite. The band of colour runs across the whole front, near the top. Below it is a black panel with the slot, a grey lever in the middle to close it, a small red light at the bottom left, and *FD-1* in white at the right. A flat grey ribbon cable goes to the expansion slot. The disc goes in with the label up, and the label goes in last. It has a mains lead of its own, and came with two blank discs, labels, write protect stickers and a leaflet for the ring binder.

### The books and the paper
- **The manual** is an A5 ring binder with four holes. The cover is in full colour: the mills of Ancoats at night, the northern lights in fine lines, and the Aurora in front. The inside is printed in black and one spot colour, blue-green `#00848f`.
- **The letterhead** has the name in the letters of the machine, and a short band of colour at the top right.

### In the box
- The Aurora itself, with TV lead and cassette lead
- **The manual, Volume 1: *First Light***: a thick ring binder for the beginner. How to connect everything, cassettes, and a BASIC course. Mark and Jude wrote it, and Harold asked the questions: whatever he did not understand was written again. (Volume 2 followed in 1985, see [Forge](#forge).)
- **Two cassettes**: *Aurora Studio* (a drawing program) and *Borealis* (a game that showed what the machine could do with colour)

### Slogans
- ***Colour without compromise.***
- ***Built to last. Built to play.***
- The adverts often showed a photo of a TV screen with the Aurora effect, headed: ***"Your telly has never looked this good."***

### Add-ons
| Name | What | Year |
|---|---|---|
| **LP-1** | Light pen, to draw straight on the screen | 1985 |
| **DP-1** | Dot printer with nine pins, 80 letters a second, £199 | 1985 |
| **FD-1** | Disc drive interface with a 5.25" drive, 720 KB on a disc; 3.5" drives fit too, for those who can pay for them | 1985 |
| **GL-1** | Genlock, to lay the Aurora's picture over a TV picture (for studios) | 1985 |
| **Aurora Toolkit** | ROM cartridge with what no longer fitted in the BASIC ROM: `RENUM`, `PLAY`, `FILL`, `TRACE` and an assembler | 1985 |
| **SC-1** | Service cartridge for dealers and engineers: the Albion test card (see below) | 1985 |

### Aurora Studio
The other cassette in the box. Tom wanted people to paint before they programmed, so that they would see what the machine was for. He designed the panel himself, with the sixteen pots in the middle and everything else as small as it could be. Jude wrote the quick half: she timed a fill of the whole sheet with a kitchen timer, and kept going until it was done before the kettle clicked. The two pictures on the tape are hers. One is Albion Works on a December afternoon, with the lights on where people were still working. The other is the teapot, because it was in front of her.

The **LP-1** light pen came in the spring of 1985. Ray wound the first one into the barrel of a felt-tip pen. It never sold well on its own, but the art colleges bought them by the half dozen, and those pens are the reason that there are Aurora pictures at all.

### Space Attack!
Neil thought Borealis was "very pretty", and that a computer needed something to shoot at. So he wrote **Space Attack!** (November 1984): eleven columns of space creatures, four shields, one gun, and not a line of BASIC in it except the loader. It took him five weeks of evenings, and he rewrote the interrupt routine four times.

It was meant to show other programmers what the Aurora could do. The invaders are tiles, because IRIS shows only four sprites on a line: Neil drew each of them four times, two pixels further each time. The sky behind them changes colour every second line, and it gets brighter as the invaders go; clear a wave and the northern lights blaze. Mark found the source "surprisingly readable" and still handed it back with red pencil on eleven pages.

It is also the first Aurora tape with a **loading screen**. The big green invader builds up on the TV strip by strip while the tape runs, and shop assistants soon learned to start the tape when somebody came in.

### Albyman
Everybody at Albion played the same maze game in the pub on Fridays, and Jude was the only one who counted. She worked out that the four pursuers were not chasing anybody at random: each had a simple rule of its own. In the spring of 1985 she put that on the Aurora as **Albyman**: a round yellow gentleman in a bowler hat who eats his way through a maze, with four **boggarts** (Lancashire house spirits, and bad-tempered) behind him.

- **Bertie** goes straight for you. **Mabel** aims for where you are going to be. **Norris** works out where he and Bertie can have you between them. **Clive** comes at you too, until he gets close; then he remembers something he had to do at home.
- After levels 2, 5 and 9 there is a **tea break**. The first prize under the boggarts' house is a cup of tea.
- Jude's other program is **Low Tide** (1985), sixty lines of BASIC that she wrote for herself and did not show to anybody for a month. It has no tune, no beat and no end. Two low voices breathe in and out, the wind comes up, now and then there is a bell and a star. Harold asked what it was for. *"For when you have been adding up all day,"* said Jude. He took a copy home.
- The sprite routines and the sound player are Neil's, from Space Attack!. Jude asked first; Neil asked for his name in the source, and got it. He also offered her his northern lights for the walls. She tried them for a week and took them out: *"You should be looking at the boggarts."*
- Her one contribution to the theory of games, according to Mark: *"She squares the distance and never takes the root. Nobody needs the root."*

### Manchester Magic
The best-known of the small studios that wrote for the Aurora, and the only one that never wrote for anything else first. **Manchester Magic** sat above a shop for conjurors' supplies in **Stockport**, a few miles south of Manchester. The shop belonged to **Stanley Hargreaves**, who had done a magic act in the working men's clubs for thirty years. The top hat and the wand on every cassette are his.

- **Denise Hargreaves** (24), his daughter, did the programming. She had worked on the timetables of the Manchester buses, which is where she learned to keep many things moving at once. She bought one of the first Auroras in October 1984, from the shop's takings, and told her father in December.
- **Martin Yates** (22) drew the pictures, on squared paper, in the reading room of the library, because it was heated.
- **Winifred Hargreaves**, Denise's aunt, taught the piano and arranged marches for the brass band. She had never touched a computer. She wrote the music as she would for the band: tune, chords, bass and drums, and *"no bar may be empty, love, people have paid"*.

Their rule came from Stanley: *"One trick at a time, but do it properly."* Every game was built round one thing the Aurora could do.

| Game | Year | The trick |
|---|---|---|
| **Hop It!** | spring 1985 | A frog must cross a busy road and a river. Every lane moves by itself, across the whole width of the television |
| **Chip Shop Panic** | summer 1985 | Friday night, one fryer and a queue out of the door. Thirty-two sprites, and none of them patient |
| **Bandstand** | autumn 1985 | A music program: draw notes on a piano roll, make your own sounds, and Winifred plays along |
| **The Vanishing Rabbit** | autumn 1985 | Twenty rooms of a theatre. The way out is there all the time, in a colour that only the right light shows |
| **Ship Canal** | Christmas 1985 | Bring a steamer from the Mersey to Manchester, through five locks. The water really rises |
| **Abracadabra** | 1986 | Two magicians and two joysticks. The last game they finished |

**Hop It!** was the best seller: some 6,000 copies, or one Aurora in six. The orange buses are Denise's old employer, and she always said that they kept to the timetable. Everybody remembers the tune, because it does not go away and does not stay the same either: every frog that gets home makes Winifred's band play it in another way. Neil Barraclough took the tape apart in one evening and wrote her a letter that began: *"Dear Miss Hargreaves, I have been doing it the hard way."*

**Chip Shop Panic** is Denise's own Friday nights: she had worked in Tattersall's on the Wellington Road since she was sixteen, and swore that everything in it had happened, the gull included. IRIS shows four sprites on a line, so a hatch has room for the cook and a queue of three, and not for one more; *"which is also how it was at Tattersall's"*. When a day is done, sixteen customers dance, and those are all thirty-two sprites there are.

The band was sent home for this one. Winifred had played the piano in a pub in Hyde on Friday nights during the war, and had not told anybody. The boogie came back in one afternoon: *"It is only twelve bars, love. The trick is to be late on purpose."*

**Bandstand** was never meant for the shops. Winifred wrote on music paper, and Denise typed it in as numbers, one evening for every tune. Halfway through the boogie she had had enough, and wrote a program so that her aunt could do it herself. Winifred, who had never touched a computer, asked for a piano at the bottom, *"because then I know where I am"*, and a button to throw away the last mistake. The five bands under the keys 5 to 9 are hers: she wrote down what her left hand does without being asked. Stanley saw a customer play with it for an hour and forget the card tricks he had come for, and said that it ought to be in a box. It sold some 900 copies, many of them to schools, and the tune that is in it when you start is Hop It!.

You could tell their first game across a shop. The title page of **Hop It!** is a stage: red curtains, light bulbs that run round the sign, the name on playing cards, and Stanley's hat on the boards with the wand against it. Whoever is in the game comes out of the hat. Martin drew it once, and wanted it on everything they made. Denise would not have it for **Chip Shop Panic**. *"There were no curtains at Tattersall's,"* she said. So that one opens on the Wellington Road on a Friday night, with the name in neon, the cook in the window, and people coming round the corner. The N has a loose wire. It had one in real life, too.

**Ship Canal** began with Stanley, whose father had been a pilot on the real one. He sat next to Denise for a month and said one thing, over and over: *"She doesn't stop, love. You have to have stopped already."* So the steamer has no brakes, only a telegraph, and the whole game is about thinking a hundred yards ahead. Denise wanted the water in the locks to rise line by line, with the ship on it, and would not let the game go until it did. Martin drew the pubs from life. Winifred borrowed a concertina from a man in Salford who wanted it back by Christmas, wrote a sailor's tune on it, and then heard what her niece's friends danced to on a Saturday. *"Well, sailors go out on Saturdays too"*, she said, and put handclaps under it. The stage with the curtains stayed at home this time: Martin drew the name as ten little ships. Denise's little sister Carol found it *"all boat and no going anywhere"*, so in the last three weeks Denise built a warehouse for the first harbour, with ladders, keys and a tide, and put the ship's cook in it. She is called **Nell**, after the Hargreaves' grandmother, who really did cook on the coasters. Winifred gave her the *Sailor's Hornpipe*, with claps. There was room for one harbour and not for five. The last tapes were copied on 19 December 1985. It sold some 2,500 copies, a good number for that winter, and the pilots' office in Eastham had one on the wall.

When Albion went under, Manchester Magic stopped too. Denise went back to the buses, as head of planning. The shop closed in 1994; the users' club has the sign.

### Blue Jax
**Blue Jax** (Albion Micro, summer 1985) came out of Ray's loft, where eleven model aeroplanes hung from the beams. He wanted a game with a proper biplane in it, and he wanted it to land, *"because taking off is only half the job"*. Neil wrote it in the evenings.

- **Jax** is nineteen and an apprentice sign painter. A rival firm has put up red signs all over Lancashire. Jax has a borrowed biplane, thirty-one paint bombs and one colour.
- The five routes go from Stockport by way of Oldham, Bolton and Wigan to **Blackpool**.
- **The music** was Harold's one condition: *"If it flies and it's British, lad, there is only one tune."* It is Thomas Arne's, from 1740, and Harold stood up the first time he heard it.
- **The medal**, the Czech Order of Merit of the Borjstkokers, comes in two classes. Nobody at Albion could ever explain where it came from. Two players wrote to ask what a Borjstkoker was, and Neil answered both: *"If you have to ask, you are second class."*

### Loose Ends
**Loose Ends** of **Oldham** made one game that people remember, **Night Shift** (December 1985). The office was a room on the second floor of the old Co-op, with one Aurora, one kettle and a window that did not shut.

- **Kevin Ostler** (21) did the programming. After his year at Albion he was a student again, and short of money. In the summer of 1985 he was night watchman in a spinning mill that was about to close. From half past ten to six he walked past machines that had been standing still for a year. *"They hadn't been switched off. They were waiting."*
- **Maureen Shawcross** (46) had been a weaver in that mill for twenty-two years and trained half the shed. She drew the figures. She had never seen a pixel, but she had worked from squared pattern paper all her life, and could not see the difference. *"It's a small cloth, that's all. Sixteen ends by sixteen picks."*
- **Colin Bright** (23) played the drums in a band that never got out of Oldham. The music goes clack, clack, click: that is a loom, and Maureen made him start again until it was running properly.

The name was Maureen's. It is what you spend the last hour of a shift on.

- Neil Barraclough gave Kevin the two line interrupts, and nothing else: *"You have had a year of me."* Tom Ashcroft offered to sell the game under Albion's name. Kevin said no, blushed, and was right: it was the only way three people could be paid.
- Harold Whitlam wanted to call it *Loom of Doom*. He was told that it was not his game.
- *Six o'clock. Go home and get some sleep.* is what the day foreman said to Kevin every morning.
- The inlay is a card for the clock at the gate. There is a time for coming in on Friday, and none for going out. People wrote to ask about it. Maureen answered them all: *"He is still in there, love."*
- A second game, *Lost Property*, was half finished when Albion went under. Maureen has the drawings, in a biscuit tin.

### Astroman
**Astroman** (December 1985) is by the author of **X-Version**, and Albion Micro published it as well. The parcel held one cassette and a drawing of an astronaut without his rocket.

- Harold Whitlam sold it with the line *Some assembly required*. Eleven people wrote to ask where the parts were.
- Tom Ashcroft and Ray Holden had it on the bench during a lunch hour, to look at the platforms that pass in front of the planet. They were still there at five. Ray's best is stage 6; Tom says that he let him.
- Neil's saucers in Space Attack! and the one in Astroman are said to be on speaking terms.

### Halliwell & Daughter
**Halliwell & Daughter** of **Darwen**, in Lancashire, printed wallpaper. They had done so for four generations, by hand, for people with high ceilings. In 1985 there were not many of those left, and the *Daughter* on the sign bought an Aurora.

- **Ruth Halliwell** (26) kept the books and mixed the colours. She had seen the advertisement with the test card in a waiting room and thought: *"Sixteen pots. Grandfather had twelve."* She learned machine code from Volume 2, and wrote to Tom Ashcroft about two mistakes in it.
- **Edwin Halliwell** (59), her father, drew the flowers and the stained glass. A flower on wallpaper is one quarter, printed four times. When Ruth explained that IRIS can turn a tile round, he said: *"So it's a block."* and had the six flowers ready on Sunday.
- **Alice Entwistle** (67) played the organ at the chapel and gave the tunes. She asked for a music box, *"because an organ would frighten the greenfly"*.

**Under Glass** (November 1985) was never meant to earn anything. It was a sample book: they wanted to show that a computer could be hung on the wall. Hettie Briggs is Edwin's great-aunt, who really was head gardener somewhere, and really did wear that hat. The kettle is made up. Probably.

- Tom Ashcroft had the pond on the bench for an evening, with an oscilloscope, because he did not believe it. *"She isn't drawing it. She's just telling IRIS to look the other way."* He bought ten copies and sent one to every shop that had stopped selling the machine.
- Jude Ansell hung the inlay in the back office. It is on real paper: the first five hundred were cut from the last roll of pattern 1862.
- It sold about 900. The firm closed the print room in 1987. Ruth designs fabrics; the blocks of the six flowers are in the museum at Blackburn, with a cassette next to them.

### Forge
**Forge** (Albion Micro, autumn 1985) was never planned as a product. Neil had written the Aurora's games on a borrowed development machine that was wanted back every Friday. So he wrote an editor and an assembler that ran on the Aurora itself, first on paper, then in itself: from the third version on, Forge assembled parts of Forge.

- It shipped on tape and on disc, in an orange box with an anvil on it. The sleeve said *"Strike while the iron is hot"*; Harold wanted *"No programming required"* and had to be talked out of it.
- Mark went through the messages with the red pen. Neil's *"SYNTAX"* became *"This I do not understand"*, and his *"FATAL"* became *"These do not go together"*. The question before a program runs, whether the text is saved, is Mark's too. Neil called it nagging until the evening it saved him four hours.
- The three examples are Neil's lessons to Kevin: one for the eye, one for the hand and one for the ear. Kevin's first program in it made the border flash and never stopped. He kept the tape.
- The monitor came last. Neil found mistakes by staring at the listing until it gave in; Kevin asked whether the machine could not simply go slower. Neil laughed, went home, and came back on Monday with single steps. The key is CTRL+D. Neil said it stood for *debug*. Kevin's name for it was *"Do it again, but slowly"*.
- **The coupon.** Volume 2 of the manual, *Under the Bonnet* (autumn 1985, by Neil and Tom, with Mark's red pen), is about the difficult things: IRIS, interrupts, and machine code with Forge. On its last page is an order form: Forge for **£4.95** instead of £14.95, postage included, or £6.95 on disc. Tom wanted to give it away. Harold said that what is free ends up in a drawer, and that with the forms he would at last know who his customers were. Kevin packed the parcels. *"Please allow 28 days for delivery"* was Harold's idea too; most went out the next morning.
- It is the big brother of the assembler in the **Aurora Toolkit**, which takes one line at a time.

### Back Office and Ledger
Harold Whitlam could live with a bad review, but not with the line that the Aurora was *"not a machine for business"* because it had no 80 columns. *"My father kept the books of a whole mill,"* he said, *"and his ledger had six columns."* So in the autumn of 1985 there came a disc called **Back Office**, after the corner of the mill where BASIC had been written.

- Its first program is **Ledger**, a spreadsheet: 26 columns, 99 rows, and forty characters to see them through. Mark Doyle wrote it. The green stripes are those of the paper in the big printers of Mark's first job.
- Colour does the work that width could not. A word is yellow, a number white, a formula light blue, and what you owe is red. Harold showed bank managers only the red.
- The sheet with the chip shop is Denise's. The names are real and the numbers are not: Stanley would not have them on a disc that went to strangers.
- The sheet about a loan works out what an Aurora costs in 24 months at 14.5%. Harold thought it a fine way to sell one. Tom looked at the last line, £55.14, and asked him to take it out. It stayed in.
- A mistake shows as a word: `DIV 0`, `LOOP`, `LOST`. Mark did not like error numbers in a program that is full of numbers.

### Copperplate
The second program of Back Office is **Copperplate**, the word processor, named after the handwriting that Harold Whitlam was taught at school with a steel pen and a ruler. *"If you made a blot, you began again. With this you do not."*

- Mark Doyle began it because of the guarantee letters. Harold typed every one from the beginning, and the third time that week he put one on Mark's desk with only the name changed.
- Forty letters are not enough for a line of a letter. Neil wanted to slide the screen sideways. Harold tried it for a morning and said it was like reading through a letterbox. So the screen breaks the lines in its own way, and **F5** shows the paper.
- The example `REPLY` is a real letter, with another name in it. Every keyboard that came back with tea in it got this letter. The biscuits were real too.

### Pigeonhole
The third program is **Pigeonhole**, the card index. It began in a shoe box: Ray Holden kept a card for every Aurora that came back, and could find any of them as long as nobody else had touched the box.

- Somebody dropped it in July 1985. It took Kevin two days to put 340 cards in order again, and on the third day Mark Doyle asked what was written on them.
- Neil found that sorting by number put machine 10 before machine 9. *"It is right, for a computer,"* Neil said. *"It is wrong for Ray,"* Mark said. Now numbers go by what they are worth.
- `REPAIRS` is what was left of the box, with other names. Number 7 lived on a boat.
- The letter `INVITE` was sent to the Pollard Street Darts and Computer Club. Everybody came, because everybody thought that the last paragraph was about them.

### Blaise
**Blaise** (Albion Micro, autumn 1985) is the Pascal of the Aurora. The schools had asked for it, and Harold Whitlam had promised it before anybody had been asked.

- Mark Doyle wanted a language in which a program could be read aloud. Neil Barraclough wanted it to be fast. They wrote it together, and for once they did not argue about who had won.
- Neil took the editor out of Forge on the first day. *"It knows how to hold a text,"* he said. *"It does not have to know what the text is about."*
- Mark wrote the messages. The compiler does not say *"error 104"*; it says *"What is J?"*
- Kevin Ostler tried it out with a program that called itself for ever, to see what would happen. That is why Blaise says *"Out of memory"*, and does not fall over.
- The maze is Kevin's as well. Tom never got out of it before his tea was cold.
- The name is that of Blaise Pascal. Harold thought it was somebody from the village.

### Formby
**Formby** (Albion Micro, February 1986) is the Fortran of the Aurora. In the autumn a man from one of the universities in Manchester had come to look at Blaise. He asked Harold Whitlam if the nice machine could do serious sums as well. Harold said that it could, and that it would be ready after Christmas. In the car park he wrote down what it was that he had promised. He wrote *"4 TRAN"*.

- Neil Barraclough read the standard over the Christmas holidays, and came back quiet. *"It thinks it is a card,"* he said. *"It was a card, and nobody has told it."* So the editor counts columns, and TAB goes to the seventh.
- Mark Doyle thought `FORMAT` the only beautiful thing in it. *"It says what the paper will look like. Every language should have to."* It takes more room than all the arithmetic together.
- Jude Ansell saw `RIPPLE` appear, row after row, and asked what it was. *"Nothing,"* said Neil. *"A test."* It hung in the shop window in Didsbury for a week.
- Tom made `TEA` himself, with a thermometer from the chemist's and eight cold mugs. The answer is nine minutes. Kevin still says that it depends on the mug.
- The name is FORmulas, and a town on the coast above Liverpool with sand hills and red squirrels. Harold had been there with his wife, and it had been dry.
- The university bought three. They came back to say that it was correct to nine figures and that it took all night. Then they asked if the machine in the corner, with the weather on it, was for sale.

### Wallchart
The last program of Back Office is **Wallchart**. For once Jude Ansell did not have to ask for colours.

- Harold Whitlam wanted to see the sales from the door of the office. *"If I have to put my glasses on,"* he said, *"it is not good news."*
- Jude tried the colours on everybody in the building. Ray Holden could not tell the first red from the first green, and had never told anyone. The colours were chosen again, and the lines got marks of different shapes.
- `TEA` is the sheet that hung in the kitchen: cups of tea a day in 1984. Tom's line goes up until August, when the machine was finished. Kevin's goes up in December, when the biscuits were found.

### The DP-1
An office wants paper. In the spring of 1985 Albion put a dot printer beside the Aurora: the **DP-1**, £199. Only the case, the badge and the letters were Albion's; the works came from a factory abroad that made them for half of Europe.

- Tom would not have the letters that were in it. *"People should get on paper what they saw on the telly."* So the shapes of the Aurora's own characters went into its ROM, and Jude checked all ninety-five with a magnifying glass.
- There was no room for an `LPRINT` in BASIC. Mark printed the three lines that do the same on a card and had one put in every box.
- Ray measured the noise in the back office at 61 decibels. Kevin found that it was quieter with a telephone directory under it, and that went into the leaflet as *"a firm, heavy surface"*.
- Harold had the green bars. *"Plain paper is for letters. Green bars are for money."*

### Leaflets and booklets
Every product had a piece of paper with it, and you could tell from across a shop which house it came from.

- **Albion's inlays** were laid out by Jude Ansell: a night sky, five lines, one photograph of the screen. Each author wrote the text, and Mark Doyle went over it with the red pen. Neil Barraclough would say no more about the saucer in Space Attack! than *"What the saucer is worth is not luck."* It brought in more letters than any advertisement.
- **Manchester Magic's** were drawn by Martin Yates and written by Denise Hargreaves, at the counter of the shop. All of them begin the way Stanley began his act.
- **The booklets** of Forge, Back Office, Blaise and the DP-1 are in the format of the manual. Harold Whitlam wrote the first page of Back Office himself, and Ray Holden the page about what to do when the printer does not.

### The FD-1
The first disc drive came to Manchester in a taxi, with an invoice that made Tom sit down. Ray wanted the new 3.5 inch drives, *"because you can put them in your shirt pocket"*. Harold asked what one disc cost, looked at the answer, and said: *"At that price they'll keep it in the bank, not in their pocket."* So the FD-1 got a 5.25 inch drive, with a connector for the other kind. It cost £229, almost as much as the Aurora itself by then.

There was no room for a disc system in the BASIC ROM, and hardly for a way in. Mark found seven bytes in the system memory that nobody used, between the bands and the `INPUT` buffer. Neil needed exactly seven to switch on the ROM in the box. He wrote *"it is meant to be"* on the listing, and Mark crossed that out with the red pen and wrote *"luck"*.

Neil was proudest of what you do not see: the Aurora still says `47824 bytes free`. The DOS works in the 16 KB under the BASIC ROM. *"It was there all the time. We just had to look under the carpet."* About 1,100 were sold.

### The SC-1 Service Cartridge and the Albion test card
Tom never forgot his years at the colour television factory. The first thing he asked for when IRIS revision 2 came back from the foundry was a **test card**, drawn in the style of the cards the broadcasters showed before the programmes started: grey cells with white lines, a big circle, colour bars, frequency gratings, a grey scale, and the name in the black box at the top. Ray dug out the drawings of the test-pattern generator the two of them had built in the seventies, and the card was laid out from those.

It became the **SC-1 Service Cartridge** (1985). Dealers used it to set up the TV next to the Aurora in the shop window; engineers used it to adjust monitors; the regional TV studios with a GL-1 genlock used it to line up their equipment. Plug it in, switch on, and after the Aurora effect the test card appears, with a clock in the bottom box that counts from the moment you switched on. SPACE switches a 1 kHz tone on and off, for setting the sound level. The Caps Lock light stays on while the cartridge runs, so an engineer can see from across the room that it is working.

The whole card fits in IRIS's 16 colours, which was the point: *"If our test card needs more than sixteen colours, our palette is wrong."* Where a broadcast card has six grey steps, the Aurora's has four, because each colour channel has four levels. Engineers called it "the honest card".

**Issue 2** came in the summer of 1985, for Stanley's repair bench. Behind the letter T are tests of everything that can break. Ray wrote down what he did with a dead Aurora, step by step, and Neil turned the page into a program. *"It says what I would say,"* said Ray, *"only it does not sigh first."* For the boards that did not start at all there was a **bench ROM** to put in the socket of the BASIC ROM. It uses no RAM until it knows that there is any, and counts out what is wrong in beeps. Two of them existed. One is still in Ray's shoebox.

Few were made, and the SC-1 is now one of the most sought-after Aurora items.

### Golden Mile Software
**Golden Mile Software** of **Blackpool** made one program, **Nine Tables** (Easter 1986). The office was the breakfast room of the *Sea Breeze*, a boarding house four streets behind the front, and only out of season.

- **Sheila Ormerod** (58) ran the *Sea Breeze*. Before that she had spent twenty summers behind a roulette table in a club that no longer exists. She knew every rule by heart, and what people do with their hands when they are lying.
- **Trevor Pickup** (24) changed light bulbs for the town: thousands of them, every autumn, along miles of sea front. In winter there was no work, so he lodged at Sheila's and wrote games. He owned an Aurora because of its colours. The bulbs around the tables light up in threes, as they do on the front.
- **Len Duxbury** (63) played the organ at tea dances. He wrote the swing at the door and the slow one in the room. *"If they notice the music, it's too loud. If they stop tapping, it's too soft."*

It rained that winter, and the guests stayed away. Sheila taught Trevor pontoon for matches. By February he owed her four thousand matches, and had the idea.

- Nine games in machine code would have taken nine winters. So Trevor first wrote a very small language, only for this, and called it **Penny**, because it had to be cheap.
- Trevor wanted the machine to win a little more often, *"to keep it exciting"*. Sheila put the kettle down. *"The house does not cheat, love. It does not have to."* It never looks at your cards.
- **Dot**, who brings the tea when your money is gone, is real. She was in the kitchen of the *Sea Breeze*. **Reg**, **Mavis** and the **Major** were regular guests. The Major bluffed at breakfast, too.
- The fox, the duck and the hedgehog on the cards are Trevor's. He could not draw kings.
- In June the season began. Trevor went back up his ladder, and Sheila needed the breakfast room for breakfast.

### Two Pint Software
**Two Pint Software** of **Wigan** was a man and his niece, at a corner table in the *Weaver's Rest*. They made **Lock-In** (October 1986).

- **Norman Tickle** (51) repaired fruit machines. Nineteen years, on a bicycle, with a screwdriver and a bag of coins. He knew from the sound which spring was tired. He would not have reels that simply stopped: *"They jump up a bit first, and when they land they shiver. If it doesn't shiver, it's a picture."* He stood next to the television with a stopwatch until they shivered properly.
- **Bev Tickle** (22) worked behind the bar and did the programming in the afternoons, when it was quiet. She had bought her Aurora with tips.
- **The landlord** is in the game under no name. He asked for that. A lock-in is what happens when the pub is closed, the curtains are drawn, and nobody goes home. He has never had one.

Norman had only one condition. The machines he looked after were set to keep part of what went in, and he had been the one with the key. *"This one plays fair, or it doesn't play."* So every stop comes up as often as any other, and the ladder gives exactly what it risks. It pays out a little more than it takes. A real one would have been taken off the wall within a week.

- Bev borrowed the little language Penny from Trevor Pickup in Blackpool, for a crate of beer. It is in the manual of neither.
- The door on the title page stays shut. People have tried every key.
- Two pints is what it cost: he bought one, she bought one, and by the second they had agreed.

### Wet Weekend
**Wet Weekend** of **Rochdale** was two people of fifteen in the same class, 4B, with one Aurora between them. They made **Invader Overdrive** (summer 1987).

- **Craig Butterworth** bought the machine from the clearance, £99, with a paper round and a grandmother. He did the invaders. He could not draw hands or legs, so nothing in the game has any.
- **Nasreen Akhtar** did the music and the speed. She had read that a machine could show four sprites on a line and took it as an insult. What marches and what rains is not made of sprites at all. She plays the bass line of the first level on her desk when she is waiting for something, still.
- **The bosses** are people they knew. Gerald was a caretaker, and proud of it. Kevin was in 4C. Mother is Craig's; she was asked first, and was disappointed.
- They wrote the rules in Penny, which had reached Rochdale on a tape with somebody's holiday photographs written on the label.

The inlay came off the photocopier of the school, on yellow paper, on a Tuesday after four. They sold sixty-one, for £1.50 or a swap.

Neil Barraclough got number 40 in the post. He rang the number on the back, and Craig's mother said that they were at school. *"This is what it was for,"* he told her. She wrote it down, and it hung next to the telephone for years. It came two and a half years too late, from two people who had never been able to pay for it new.

- The two of them did not know what the Aurora could not do. That is in the magazine that never wrote about it, under "faults".
- Nobody has ever sent in a photograph of wave 50.

### The Last One Out

Mark had nothing to do in December 1986, for the first time in five years, and still had an Aurora on the kitchen table. So Mark wrote down the building: fourteen places in Albion Works, on the last night, with every smell and every biscuit in it. You wake up behind the boxes when everybody has gone. A note from Ray is pinned to your sleeve: *"Last one out does the lights. Leave one machine on. She does not like the dark."*

It went out as twelve cassettes, each with one of the liquidator's own labels tied to it, to the people who had been there. It was never sold. One of the twelve reached the fans many years later, and that is the one everybody has now.

**What is true in it:** the kettle, the lift that stops six inches too high, Harold's second-best coat, the pigeon, and Ray leaving one Aurora on. **What is not:** nobody fell asleep behind the boxes.

There is a shopping bag in it, on Ray's bench. The game will not let you open it, whatever you type. Tom played it on Boxing Day and rang Ray.

> *"What's in the bag? It won't open. I've tried everything."*
> *"Shopping,"* said Ray.

Mark had seen Ray carry that bag in and out again, in the spring, and had never asked either. Tom laughed about it for years. He never found out.

---

## After Albion: the fans

| When | What |
|---|---|
| **1987–1995** | A small, loyal users' club (the **Aurora User Group**) keeps publishing a fanzine, *The Northern Light*, and writes its own software. |
| ***13 March 1989*** | *A great magnetic storm. The northern lights are seen as far south as Norfolk.* In Bolton [it is cloudy](#winter-hill-1989). |
| ***June 1989*** | *Ancoats becomes a conservation area.* Mr. Grimshaw, who has waited for years for somebody to knock his building down, [may not knock it down](#the-neighbourhood). |
| ***September 1993*** | *The last number of Your Sinclair. The Spectrum has had its time as well.* The Northern Light goes on. |
| ***1 December 1993*** | *Ferranti goes into receivership, brought down by a fraud in a firm it had bought.* Tom gets [another telephone call](#the-voice-1993). |
| **1994** | [Neil shows the club](#a-spectrum-in-a-window) a computer that thinks it is another one. The shop in Stockport closes. |
| **Autumn 1995** | *The Northern Light* No. 33, the last one. The ribbons for the DP-1 are finished, and the last page is so pale that people think it is meant to be. |
| ***15 June 1996*** | *A bomb destroys the middle of Manchester. Some 80,000 people have been led away in time, and nobody is killed.* It is a Saturday. Tom rings everybody he knows, one after the other, until they have all answered. |
| **1998** | [Harold dies](#the-wallet). |
| **2000s** | Collectors discover the machine. Good boxed examples get expensive, revision 1 machines with the scroll bug even more so. |
| **The 2000s** | *The mills in Ancoats become flats.* |
| ***October 2004*** | *UMIST ceases to exist; it becomes a part of the University of Manchester.* Jude still has the sheet with the ninth digit. |
| ***2 December 2009*** | *Analogue television goes off at Winter Hill, above Bolton.* Ray [stays up for it](#snow-2009). |
| ***February 2012*** | *The Raspberry Pi: a small British computer, for children, to program, cheap.* Neil sends one to Tom, with a note: *"Somebody did it."* Tom rings him up. He thinks that it is wonderful. He wonders about the connectors. |
| ***5 December 2015*** | *Storm Desmond. Kendal is under water, and Lancaster is dark for days. The substation in Kendal holds.* Behind a wall, and nobody knows it, [a light stays on](#the-one-behind-the-wall). |
| ***Night of 7 September 2017*** | *A magnetic storm. The northern lights are seen all over Britain, and little computers in school cupboards write it down.* Tom's [telephone buzzes](#the-third-bit-2017). |
| **October 2017** | Tom dies. He was seventy-one. |
| **2019** | In a box in Tom Ashcroft's loft, **EPROMs, circuit diagrams and notebooks** for the successor Solstice are found. Ray Holden, by then in his seventies, helps the fans read Tom's handwriting and his shorthand. The fans start on a reconstruction... On the last evening Ray shows them the **Dawn**. |
| ***10 May 2024*** | *The strongest magnetic storm in twenty years. The northern lights stand over Manchester.* [Ray looks](#the-green-2024). |
| **November 2025** | A wall comes down in the old building of **Fellside Television** in Kendal. Behind it is an Aurora. It is on. |
| **Christmas 2024** | A padded envelope from Roarrr!! lies on the mat of the reading room: [*One More Go*](#one-more-go-christmas-2024). |
| **13 December 2025** | Roarrr!! show [a green with a third bit](#oh-go-on-then-2025). Ray asks to see it again. |
| **7 March 2026** | [Forty-three lids](#forty-three-lids-2026) are opened in the reading room. One of them says *T.A.* |
| **Now** | We build the emulator. |

### The Aurora User Group
It began in March 1987 with a card in the window of the post office in **Todmorden**: *"Who else has one of these?"* and a drawing. Nine people rang. One of them wanted a hamster.

- **Brenda Cartwright**, school secretary, had put up the card. She could type, so she was the editor. She typed the paper in Copperplate and printed it on a DP-1 with a telephone directory under it.
- *The Northern Light* No. 1 (autumn 1987, eight pages, 30p or a stamp) is in [manual/northernlight.html](manual/northernlight.html), or at least four of its pages. There were 41 members then. They met on the first Saturday of the month in the reading room, which had three sockets.
- Ray mended their machines and wrote nothing himself. When Brenda asked him if there had ever been plans for a cheaper Aurora, he said that the kettle was boiling. They were on the telephone.
- The members voted on whether to print the mistake in the hedgehog. It was 14 to 2 against.
- The member **J. S., Halifax**, who had an Aurora in No. 1 and did not want to swap it, is [Jonathan Sugden](#my-fathers-computer).
- The portraits on [the page of the people](manual/people.html) are Kevin's: 24 dots wide, drawn on an Aurora, begun for the Christmas card of 1984 and never really finished.

### My father's computer
**Jonathan Sugden** (born 1972) of **Halifax** has written the whole history down as he knows it: [manual/fathers-computer.html](manual/fathers-computer.html). He was one of the sons.

- **His father**, Geoffrey, sold bathrooms. In November 1984 he bought an Aurora because it was heavy, put it on the sideboard next to the hi-fi, and switched it on for guests. He never touched a key.
- **The train.** Jonathan's first program of any size was a train on a viaduct. It showed him the [scroll bug](#four-days), and he is one of the two hundred and twelve who wrote. He was twelve, and put the new chip in on the dining table with a butter knife. The old one is on his key ring.
- **The question.** In his letter Tom had asked what he was scrolling. Jonathan never answered. The whole history is his answer.
- **The folder.** Harold's [letter about the hundred pounds](#a-hundred-pounds) went to Halifax as well. After his father's death in 2016 Jonathan found the carbon copy of the reply: *"I do not use the computer. (...) It is my lad who is on it."* He had never said a word about it.
- He studied computer science at the University of Manchester from 1990, a mile from Pollard Street, and did not know that. His father called it information technology. He looks after the programs that decide who is next in the hospitals of the North.
- In the summer of 1998 he stood next to a man in a raincoat, at the rebuilt Baby, who said: *"There. That's where you look."* Compare [The cupboards, 1962](#the-cupboards-1962). Whether it was Tom, nobody knows, and it should stay that way.
- He was at the table in 2019. Ray told them there about the [meeting in January 1985](#what-they-remember-january-1985), and what he had had in his pocket.

### Winter Hill, 1989
Ray rang at half past one in the night. *"It was on the wireless,"* he said. *"They've got them in Norfolk."*

Tom had his coat on over his pyjamas when the van came. They drove up Winter Hill, above Bolton, where the big television mast is, and stood next to each other with their backs against the bonnet. There was cloud from one side of the world to the other. The red lights went up the mast and into it.

They stayed until four. Now and then one of them said that it was getting lighter on that side.

*"It's behind there,"* said Tom. *"It's going on right now. All of it."*

*"Aye,"* said Ray. He had brought a flask, and after a while he poured.

Tom had seen it once, when he was eleven, and had been trying to show it to people ever since. Ray had never seen it at all. He had only built it.

### The voice, 1993
In the first week of December the telephone rang, and Tom knew the voice at once, although it was ten years older.

*"Have you seen the paper?"*

Tom had. Ferranti had been a name in Manchester for a hundred years. They had made one of the first computers you could buy, and the chip in the Spectrum. Now there were men with lists walking through the works.

*"I told you once you'd be glad you were late,"* said the voice.

*"You did."*

*"I've been here twenty-six years, Tom. I always thought you were mad to go."*

Tom looked at the clock. It was Wednesday, and he had a class at seven.

*"Can you explain a transistor?"* he asked. *"To somebody who drives a bus?"*

There was a new name on the notice board of the college in January, for the Thursdays.

### A Spectrum in a window
In 1994 Neil came to the reading room with a grey computer from work, and said that they had to see something. He started a program. A window opened, and in it stood the Spectrum: the black letters at the bottom, the border, the noise of the tape. It was not a picture of one. You could type.

*"Somebody wrote down everything it does,"* he said, *"every instruction, and now this thing thinks that it is one."*

The members stood round it for a long time. Then somebody asked if there was one of those for the Aurora.

*"No,"* said Neil. *"There were five million of these. Somebody would have to be mad."*

Brenda typed that into the minutes, because it was a motion. It was never put to the vote.

### The wallet
Harold died in the spring of 1998. He was seventy-seven. The church in Oldham was full of men in good overcoats who had once had a shop.

In his wallet his niece found a driving licence, a photograph of a Ford Anglia, and a letter about birthdays. There was an address on it. She thought that somebody ought to know.

The man with the briefcase had died himself by then. It was his daughter who came. She was a programmer, at an airline. She sat at the back, and afterwards she told Tom that the program with the birthdays was still in use, that she had moved it to four different computers since, and that every year it reminded her of her father's.

*"Which computer was it written on?"* asked Tom, who knew.

*"Oh, you won't have heard of it,"* she said. *"It had the most beautiful colours."*

### The disc and the lists
Brenda's school had taken part in the great Domesday project of 1986. Class 5 had counted the shops and the dogs, and had drawn the town hall, which stands exactly on the old border of Lancashire and Yorkshire. It went on a silver disc the size of a dinner plate, to be kept for a thousand years.

After fifteen there was hardly a machine left in the country that could play it. People at two universities worked for years to get it out again.

In the office next to the hall the Aurora printed the lists of who was absent, as it had every morning since 1986, from a cassette with a rubber band round it.

*"It isn't that it's better,"* said Brenda. *"It's that nobody told it to stop."*

### Snow, 2009
The transmitter on Winter Hill was switched off in the night of the second of December, one channel after the other. Digital was better, and it was free, and everybody had had a leaflet.

Ray had closed the workshop two years before. He had one set left with a round dial, and he had sat up to see the end. There was a programme, and then in the middle of a word there was snow.

He let it snow for a while. Then he fetched an Aurora from the back room and pushed the plug into the aerial socket, and turned the dial to channel 36.

She did not need a transmitter. She had always been one.

All over the country that month the old televisions were standing at the side of the road, and most Auroras had never talked to anything else. The next morning he drove round Bolton with the van and picked up nine.

### The third bit, 2017
Tom slept badly by then. It was a Thursday in September, a quarter to twelve, and the telephone buzzed on the bedside table.

It was a message from one of his last classes. She had become a teacher herself, in Lancaster, and in a cupboard at her school stood a box with a little computer in it and a sensor, that did nothing but watch which way north was. There were ten of those in the country. *North's all over the place, sir,* she wrote. *Go outside.*

He was seventy-one. The coat was on the hook. He got as far as the landing, and then it was quicker to go up than down. So he climbed the ladder to the loft, holding on with both hands, pushed the skylight open and put his head out.

There were street lamps and a good deal of cloud. Between two of the clouds, low, over the roofs on the other side, there was a piece of sky about as big as a tea tray. It was green.

It was sixty years since Lairg, give or take a week. He looked at it for as long as it lasted, which was a few minutes. He did not ring Ray. It was midnight, and Ray would have come.

The box with the drawings stood next to his knee. He had not opened it for thirty years. He found the last notebook and a pencil, and wrote something down while he still had it in his eyes.

He died in October. When the fans opened the box, two years later, Ray read everything to them. On the last page was a date, *8.9.17*, and one line under it. The handwriting was very shaky.

*Green: nearly. It wants a third bit.*

*"What does that mean?"* somebody asked.

*"She's got two bits for every colour,"* said Ray. *"That's four greens. He's saying there's one in between."* He looked at the date again. *"I don't know what he was looking at."*

He found out in May 2024, in the yard, in his slippers. He never told Keith the whole of it. What he said was that Tom had got the green right. By then he did not think that anybody ought to be marked down for one bit.

*(Real: the storm, the northern lights all over Britain that night, and the ten schools with a Raspberry Pi that measured it. Whether there was a hole in the clouds over Salford has not been looked up. The Aurora does have two bits for each colour, so four greens, one of which is none.)*

### The last word

Keith Openshaw came to that last evening in 2019 as well. He was forty-six and had brought one of his two Auroras. When the Dawn had been switched off, one of the younger fans asked him whether he had not been a little ashamed as a boy, with a cheap Spectrum, when there was a machine like this in the shop window.

*"Ashamed?"* said Keith. *"I had gone without everything for that Spectrum. I never once thought it was the cheap one. My mum and dad asked what it was for, and I couldn't tell them. I didn't know. I only knew there was something coming, and that I could see it from my bedroom and they couldn't see it from the roof."*

Ray nodded, and put the Dawn back in the bag.

### It can't do that, 2023
They came to the reading room on a wet Saturday in November, two of them, with a third on a telephone propped against the kettle. They called themselves **Roarrr!!**, with three r's and two exclamation marks, and were particular about it. On the telephone they were **Wet Lettuce** (code), **Custard** (pixels) and **Kettle** (noise). None of them had owned an Aurora. They had read [IRIS.md](IRIS.md)'s grandfather, the photocopied specification, on the train, looking for things it did not forbid.

*"We wrote it on a laptop,"* said Wet Lettuce. *"A thousand times as fast as she is. That's cheating, we know. But nothing in the box is new. You can look."*

Ray had the screwdriver with him. He looked. Then they put in the tape.

There were sixteen colours in an Aurora. He had soldered every one of them. He counted what was on the screen, and stopped at thirty. After that two towers wound themselves up and let go again, with light running through the border, where there was nothing at all, and then he was looking down a well in a screen mode that did not exist. Last came a thing with fourteen faces, bouncing on the beat over a floor that ran to the horizon. Behind it stood the mills of Ancoats, with a few lamps still burning.

*"It can't do that,"* said Ray.

*"No,"* said Custard, very pleased. *"That's what it's called."*

He wanted to see it again. He sat close to the glass, as he had on that bench in 1983, and after the third time he put his finger on the left edge of the picture. *"You change it behind the beam,"* he said. *"Just when she's done with it. And you're back before she comes round."*

*"Forty T-states,"* said Wet Lettuce. *"Forty-one, and you see it."*

Ray thought about who he would have rung. It would have taken a while to explain, and then there would have been a long silence on the line, and then: which register?

*(Roarrr!! and its three members are made up, and the demo is real: see [the source](tapes/cantdo/demo.asm). It says openly that it was made in the twenty-first century.)*

### The green, 2024
On a Friday evening in May Keith rang, out of breath. *"Go outside,"* he said. *"Put your coat on."*

Ray was seventy-seven. He did not go up the hill any more. He went into the yard behind the house, in his slippers, and looked over the roof of the garage.

It was green first, low down. Then it was everywhere, and it moved. There was turquoise in it, over Bolton, over the whole of Lancashire, and a violet that ran up to the top of the sky and went out and came back. In every street people had come out and stood with their heads back, and nobody said a word.

He had seen it every working day for four years, sixteen lines at a time, on a bench in Pollard Street. He had always thought that Tom had made it a bit prettier than it was.

He stayed until it faded, about two. When Keith rang back to ask what he had thought of it, it took him some time to answer.

*"He'd got the green right,"* said Ray.

### It still can't, 2024
A year after the first time, almost to the day, Roarrr!! were back. They had no tape with them. They had one floppy disc, and they asked whether the FD-1 was still any good.

*"It should be,"* said Ray. *"I built that one."*

Kettle was there in person this time, and turned out to be very tall. The disc went in and the light came on. There was a town at night, built out of chips and resistors, and they flew down the main road between the tracks. Then drops of quicksilver over a chequered floor. Then a spinning room, with the sun coming in. Ray did not look at the glass. He had his head on one side and was looking at the drive.

*"It hasn't stopped,"* he said.

*"No,"* said Wet Lettuce.

*"It's still reading."*

*"There's seven hundred K on there. She has sixty-four. So we don't keep it. A byte comes off the disc and goes to the glass, and then the next one's there."*

*"There's a hundred and twelve T-states between two of those."*

*"Yes,"* said Wet Lettuce. *"It's roomy, once you're used to it."*

He made them play it again with the lid off, so that he could see the head move. One small step, a wait until it stood still, and the sector it wanted came round just then. It did that seventy-seven times and was never late. At the end a round purple thing with three eyes opened its mouth and roared at him from a foot away, and he laughed until he had to sit down.

*"That's not a computer program,"* he said. *"That's a watch."*

*(As before: the three are made up and the film is real. See [the player](tapes/stillcant/player.asm). The pictures were worked out beforehand on a modern computer, and the disc says so itself.)*

### The one behind the wall

**Fellside Television** in Kendal bought its Aurora in the summer of 1985, with a GL-1, for the weather map. It did the weather every evening for almost six years. In February 1991 the studio got something newer. The Aurora stood in an alcove with its own socket, and nobody was sure what else hung on that cable. So somebody put a card on it, *DO NOT SWITCH OFF*, and the builders were told to go round it. They did. They put a wall in front.

The studio closed in 2009. The building became offices, then nothing, then flats. In December 2015 the river came into the streets of Kendal. Twenty miles to the south, Lancaster was without electricity for days. In Kendal the flood wall round the substation held, and the current stayed on. In **November 2025** an electrician called **Samina Yusuf** was looking for a circuit that used a little current day and night and was on no drawing. She took out a sheet of plasterboard. Behind it was a small television, very brown, with the weather for Thursday 14 February 1991: rain, clearing later.

Under the case was a sticker: *Repairs, R. Holden, Bolton*, and a number. She rang it.

*"Is it still on?"* said Ray.

She said that it was.

*"Then don't touch it, love. I'm coming."*

The map was only in the memory. It had never been saved, and without current it would be gone. Ray was seventy-eight and came with Keith, who drove, and with a shopping bag. There was a battery in it, and two clips. The Aurora has 5 and 12 volts on its expansion slot, to feed the add-ons. Ray had done it before, in a garage in 1972 (see [The battery](#the-battery-1972)). *"A thing that can go out can also come in,"* he told Keith. He fastened the clips, looked at his watch for no reason, and pulled the plug out of the wall.

It went on raining in Lancashire.

The Aurora rode to Todmorden on the back seat with the belt on. She stands in the reading room now, on the first of the three sockets. A cloth goes over the television at night, but nobody switches her off. The last one out does the lights.

Keith sat looking at the map that evening for a long time. *"Somebody ought to write down how she works,"* he said. *"All of it. While we can still ask."*

*(Fellside Television, its building and Samina Yusuf are made up. That the slot carries 5 and 12 volts is in [SYSTEM.md](SYSTEM.md), section 5.)*

### One more go, Christmas 2024
The envelope lay on the mat of the reading room between Christmas and New Year. There was a floppy disc in it, and a card with a robin. On the card it said: *You laughed at the end. So here is the rest of it. It goes round three times. Don't get up.*

Keith put it in, because Ray had his hands full of mince pie.

First there was an arcade at night, with nobody in it but a gold coin. The coin rolled out of the door and into a maze, with two bells after it. Then it was in a yard where parcels fell out of the sky. Then came the kettles.

*"Kettles,"* said Ray.

*"In formation,"* said Keith. He was fifty-one, and he was standing up. *"It's every game there was, isn't it? Only it's none of them."*

It went on: a road into the sun, a round tower that turned, a tunnel made of light, a pinball table. Above the picture four coins were hopping, and they hopped in time. Ray had stopped chewing.

*"That's smooth,"* he said. *"Those four. The film's jerky, they're not."* He leaned forward. *"They're sprites. They've left the film on the disc and put my sprites on top. And where's the music coming from? There's no room on there for the music."*

At the end the purple beast ate the coin and roared, and asked a question. Then the whole thing began again, with other tunes, and the hedges were red.

*"It's in the gaps,"* said Ray slowly. *"Between two sectors. There's a hundred and forty-six bytes of nothing there, for the drive to catch its breath. They're playing Mozart in it."*

He knew that gap. In 1985 he had wanted to make it shorter, to get more on a disc, and had left it because he could not think what harm it did.

They watched all three rounds. When the beast asked for the third time, Keith looked at Ray.

*"Go on,"* said Ray. *"One more."*

*(As before: the three are made up and the film is real; see [the player](tapes/onemore/player.asm). The games in it never existed. The tunes did, and are old enough to belong to everybody.)*

### Oh, go on then, 2025
It was the second Saturday of December, and Roarrr!! had brought nothing but questions. Was there a printer? Was there paper in it? And could they have the television, please, not the monitor?

*"It's a worse picture,"* said Ray.

*"We know,"* said Custard.

The Aurora from Kendal was at her weather map, so they took the one next to her. The glass went black, their name jumped up out of it letter by letter, and the drive growled along. *"Subtle,"* said Ray. Then the black opened from the middle, and a gull flew up a valley at sunset, over the water. Wet Lettuce gave Ray the cursor keys and he took her round the bend himself. *"That isn't a film,"* he said, after the second bend. Nobody had told him. A film does not mind which way you lean.

Then the disc drive began to hum. It hummed a C, and then an E.

*"There's nothing on that disc,"* said Ray.

*"No,"* said Kettle. *"It's only walking up and down. You gave it four speeds."*

*"I did not. That's Western Digital."* He put his hand on the case, all the same, as you would with a cat. When the printer came in with the drums he took his hand away and folded his arms, and he had a face like a man at a brass band contest.

The words came up in the sky without any fuss. *T.A., 8.9.17.* Everybody in the room knew that page. *"Green: nearly. It wants a third bit."*

And the sky went over from orange, slowly, to a green that was not on the chart. It hung above the hills and it lay in the water.

Ray said nothing for so long that Custard began to explain: two lines, two colours, equally bright, and the set mixes the two.

*"I know what a delay line does, love,"* said Ray. *"I was changing them in 1970."* He had not taken his eyes off it. *"He never asked me. I could have told him. It was in the telly."*

It went round to the beginning again, to the sunset. He gave the keys back.

*"Would you mind,"* he said, *"doing the green once more?"*

Keith tore off the paper afterwards. All that drumming had made a picture: hills, water and a gull, and under it *Your flight. For T.A.* It hangs in the reading room, next to the light switch.

*(As before: the three are made up, and the demo is real; see [the source](tapes/goon/demo.asm). Real: a PAL set averages the colour of two lines, with a delay line of 64 microseconds; the WD1770 steps at 6, 12, 20 or 30 milliseconds. There was colour television in Britain from 1967.)*

### Forty-three lids, 2026
It was Lorraine Cassidy who told them about the chalk. She had been nineteen at the long table, and came to the reading room in January to see the one from Kendal. She asked whether anybody had ever looked inside the lid.

Nobody had looked at the lid. They had all looked at the board.

So on the first Saturday of March everybody brought an Aurora and a screwdriver. Forty-three lids lay upside down on the tables, with their owners bent over them, and Lorraine went along the rows. *"That's Doreen,"* she said. *"That's Vera, she always leaned to the left. Oh, and that one's me. I'd forgotten I did a heart."* The one from Kendal kept hers on. She was working.

Keith had two. They were both Jack Hulme.

At the back sat a man of forty-nine called **Gareth Pym**, who mended lifts and had not been before. His came from a jumble sale. He had got the lid off and was looking at it with his glasses pushed up. *"I've got a T.A.,"* he said. *"Who's T.A.?"*

It went quiet from the front to the back.

They were dreadful letters. The T had been done twice, and somebody's sleeve had gone through the A. *"He pressed too hard,"* said Lorraine. *"He broke the chalk, and Auntie Rita gave him another bit. Then he wouldn't wait for the varnish. He asked her where it went now. She said, 'Where they all go, love. Out.'"* Ernest had put it in its box, and it had gone on the van with the rest.

Ray had not said anything. He asked Gareth whether anybody had ever had the lid off before.

*"Only my teacher,"* said Gareth. *"At the college in Salford, when I was sixteen. I took it in to ask if he knew anything about it. He looked in there that long, I thought it was broken."*

*"Did he say what he was looking at?"*

*"No. He said that whoever had made this can't have been thinking about the money. Then he put the screws back. He did them funny, a bit at a time, crosswise. I still do lifts like that."*

Ray took his glasses off and cleaned them.

Later Gareth said that it ought to be in the club, really, on one of the tables. He would not want anything for it. Ray shook his head.

*"He had it in his hands,"* he said, *"and he gave it you back."*

---

## Hooks for the emulator

Things from the story that can come back in the emulator:
- **IRIS revision 1 or 2**: a setting to switch the scroll bug on or off.
- **The Aurora effect** on the start-up screen.
- **RF or RGB**: a setting for a blurry TV picture with noise, or a sharp monitor picture.
- **The LP-1 light pen** (with the mouse), the **FD-1** and the **GL-1** as add-ons.
- **Aurora Studio** and **Borealis** as the cassettes in the box.
- **Solstice**: the lost prototype, as a secret extra machine for later.
- **The Dawn**: Ray's small Aurora, flicker, snow and all, as a machine to choose.
- ~~**The SC-1 test card**~~: in the emulator, as a cartridge for the expansion slot.

---

## Real facts, and where they come from
Looked up in December 2026. The story may be made up, but what it leans on should hold.

| Fact | Source |
|---|---|
| The Manchester "Baby" runs the first stored program, 21 June 1948 | [University of Manchester](https://www.manchester.ac.uk/about/news/the-moment-computing-became-real/) |
| Holme Moss brings television to the North, 12 October 1951 | [Wikipedia](https://en.wikipedia.org/wiki/Holme_Moss_transmitting_station) |
| The magnetic storm of September 1957 | [Kyoto University](https://repository.kulib.kyoto-u.ac.jp/dspace/bitstream/2433/278451/1/gdj3.140.pdf) (that it was seen from the Highlands is likely, but not looked up) |
| Colour on BBC2, 1 July 1967; on BBC1 and ITV, 15 November 1969 | [Science Museum](https://blog.sciencemuseum.org.uk/how-the-1967-wimbledon-championships-made-broadcasting-history), [Wikipedia](https://en.wikipedia.org/wiki/List_of_early_colour_TV_shows_in_the_UK) |
| Power cuts by rota, February 1972 | [Wikipedia](https://en.wikipedia.org/wiki/1972_United_Kingdom_miners%27_strike) |
| More colour sets than black and white, 1976 | [National Science and Media Museum](https://blog.scienceandmediamuseum.org.uk/the-decline-of-black-and-white-tv/) |
| Ferranti made the custom chips (ULAs) for the ZX81, Spectrum, Electron and BBC Micro | [Wikipedia, Gate array](https://en.wikipedia.org/wiki/Gate_array) |
| Gem Mill, Chadderton: cotton mill, then Ferranti's semiconductor works | [Grace's Guide](https://gracesguide.co.uk/Gem_Mill,_Oldham) |
| BBC2's *Making the Most of the Micro*, from Monday 10 January 1983 | [Wikipedia](https://en.wikipedia.org/wiki/Making_the_Most_of_the_Micro) |
| The Business Expansion Scheme: tax relief for private investors in small companies, Budget of 15 March 1983 | [Hansard](https://api.parliament.uk/historic-hansard/commons/1983/mar/15/enterprise) |
| Jupiter Cantab goes under, November 1983; large orders not taken up or not paid for | [Personal Computer News](https://www.jupiter-ace.co.uk/news_pcnews831103_2.html), [the Jupiter Ace archive](https://www.jupiter-ace.co.uk/what_is_jupiter_cantab.html) |
| Electron, Christmas 1983: about 300,000 ordered, some 30,000 to be had, because of the chip. Other sources give a lower number of orders | [Wikipedia](https://en.wikipedia.org/wiki/Acorn_Electron), [The Register](https://www.theregister.co.uk/2013/08/23/acorn_electron_history_at_30?page=4) |
| 48K Spectrum to £129.95, May 1983 | [Timex Sinclair User](https://timexsinclair.com/article/british-prices-fall-again/index.html) |
| Earls Court Computer Fair, 14 to 17 June 1984 | [the exhibition guide](https://archive.org/download/EarlsCourtComputerFair1984/EarlsCourtComputerFair1984_text.pdf) |
| Sinclair QL: presented 12 January 1984, delivery promised in 28 days, first ones in April, with an external ROM "dongle" | [Wikipedia](https://en.wikipedia.org/wiki/Sinclair_QL) |
| Large crowds at the Earls Court Computer Fair | [Popular Computing Weekly](https://www.retroisle.com/sinclair/ql/Articles/pcw_21jun_27jun_1984.php) |
| Ocean Software, Central Street, Manchester | [Science and Industry Museum](https://blog.scienceandindustrymuseum.org.uk/ocean-software/) |
| Sinclair and Commodore about 65 per cent of the last-minute sales, Christmas 1984 | [Personal Computer News](https://everygamegoing.com/larticle/monitor-spectrum-c64-top-xmas-micro-sales/6763) |
| Amstrad CPC464: £249 green, £359 colour; first sold 21 June 1984 | [Wikipedia](https://en.wikipedia.org/wiki/Amstrad_CPC_464), [Computing Today](https://cpcrulez.fr/people-cpc-the_amstrad_arrives.htm) |
| PCW Show moves to Olympia, September 1984 | [Crash](https://crashonline.org.uk/46/pcw_kean.htm) |
| Electron to £129, January 1985; Oric in receivership, 2 February 1985 | [The Register](https://www.theregister.co.uk/2013/08/23/acorn_electron_history_at_30?page=5), [The Register](https://www.theregister.co.uk/2013/01/28/the_oric_1_is_30_years_old?page=5) |
| Amstrad CPC664, 25 April 1985, £339 green, £449 colour | [Wikipedia](https://en.wikipedia.org/wiki/Amstrad_CPC) |
| The Atari 520ST at the PCW Show, 1985 | [Page 6](https://page6.org/archive/issue_16/page_40.htm), [Atari User](https://www.archive.org/download/AtariUser08Dec85/AtariUser/AtariUser06-Oct85.pdf) |
| BBC weather by computer, 18 February 1985 | [Wikipedia](https://en.wikipedia.org/wiki/BBC_Weather) |
| Olivetti buys 49 per cent of Acorn, 20 February 1985 | [Centre for Computing History](https://www.computinghistory.org.uk/cgi/computing-timeline.pl?year=1985) |
| Dixons takes 160,000 Spectrums (some of the deal was televisions), 1985 | [Sinclair User](https://sinclairuser.com/043/news.htm) |
| An early start to winter, November 1985 | [Wikipedia](https://en.wikipedia.org/wiki/Winter_of_1985%E2%80%9386_in_Great_Britain_and_Ireland) |
| Ancoats: cotton spinning over by the thirties, mills neglected and empty from the sixties, conservation area in June 1989 | [Historic England](https://historicengland.org.uk/images-books/publications/ancoats/ancoats), [Manchester City Council](https://www.manchester.gov.uk/info/511/conservation_areas/1216/ancoats_conservation_area/2) |
| The Ashton Canal, restored with the help of volunteers, reopened 1 April 1974 | [Pennine Waterways](https://penninewaterways.co.uk/ashton/ac2.htm) |
| Enterprise: announced 1983, on sale 1985, out of business by the end of 1986 | [The Register](https://www.theregister.com/2013/10/24/elan_flan_enterprise_micro_is_30_years_old/) |
| Amstrad buys Sinclair's computers for £5 million, 7 April 1986 | [Wikipedia](https://en.wikipedia.org/wiki/Amstrad) |

| Ferranti's computer works in West Gorton, 1956, by the end of the fifties the largest in Europe; the first Atlas, December 1962 | [S. Lavington](https://ieeemilestones.ethw.org/w/images/5/53/Lavington_2012b.pdf), [Science Museum Group](https://archives.sciencemuseumgroup.ac.uk/Details/archive/110059854) |
| VAT gives colour television a great push, 1973 | [The Press, May 1973](https://paperspast.natlib.govt.nz/newspapers/CHP19730521.2.38.5) |
| *Now the Chips Are Down* (BBC, 1978) and *The Mighty Micro* (ITV, 1979) | [Wikipedia](https://en.wikipedia.org/wiki/Now_the_Chips_Are_Down) |
| Information Technology Year 1982, and half the price for schools | [Centre for Computing History](https://computinghistory.org.uk/det/49343/Information-Technology-Year-1982), [Hansard](https://api.parliament.uk/historic-hansard/written-answers/1984/jul/25/micros-in-schools-scheme) |
| 30,000 Spectrums on order in July 1982 and not delivered | [The Register](https://www.theregister.com/Print/2012/04/23/retro_week_sinclair_zx_spectrum_at_30/), [Sinclair User](https://retroisle.com/sinclair/zxspectrum/Articles/sinclairuser_aug1982.php) |
| BASICODE, by the Dutch NOS for *Hobbyscoop*; on BBC radio in 1984, in *The Chip Shop* | [Hobbyscoop](https://hobbyscoop.nl/?p=92), [Wikipedia](https://en.wikipedia.com/wiki/BASICODE), [Personal Computer News](https://everygamegoing.com/larticle/monitor-chop-falls-on-bbc-radios-chip-shop/7087) |
| Television sound at 6.0 MHz in Britain and 5.5 MHz in the Netherlands | [Elektor](https://elektormagazine.com/magazine/elektor-199103/32337) |
| Memory scarce in 1984; prices tumble in 1985 (a 256K chip from $8.95 in January to $2.95 in September) | [Vice](https://motherboard.vice.com/read/the-year-that-the-entire-computer-industry-ran-out-of-memory) and [Tedium](https://tedium.co/2016/11/24/1988-ram-shortage-history/) |
| Rain over the uplands, 2 to 4 May 1986; the last limits on Cumbrian sheep lifted in 2012 | [Food Standards Agency](https://food.gov.uk/sites/default/files/media/document/fsa120306.pdf), [NERC](https://nora.nerc.ac.uk/511719/1/N511719JA.pdf) |
| The Spectrum was assembled by Timex in Dundee, from 1982; most of the assembly workers there were women | [Scottish Labour History](https://sslh.org.uk/2021/04/17/defending-the-right-to-work-the-1983-timex-workers-occupation-in-dundee/), [The Courier](https://www.thecourier.co.uk/fp/nostalgia/2030845/dundee-watchmakers-started-making-sinclair-computers-at-timex-in-1981/) |
| The millionth Spectrum, celebrated in Dundee in December 1983. Another source says September | [The Courier](https://thecourier.co.uk/fp/past-times/2545106/timex-clive-sinclairspectrum) |
| The magnetic storm of 7 and 8 September 2017; northern lights all over Britain | [British Geological Survey](https://geomag.bgs.ac.uk/data_service/space_weather/alerts/alert_2017-09-08.html), [AuroraWatch UK](https://wp.lancs.ac.uk/aurorawatchuk/2017/09/08/aurora-dances-across-the-uk-skies) |
| Ten schools with a Raspberry Pi that measures the magnetic field, and what they saw of that storm | [British Geological Survey](https://www.bgs.ac.uk/?p=37523) |
| Raspberry Pi, February 2012 | [University of Cambridge](https://www.cam.ac.uk/stories/raspberrypi) |
| Storm Desmond, December 2015: Lancaster without current, the substation in Kendal holds | [Lancaster University](https://www.lancaster.ac.uk/news/articles/2016/learning-from-lancasters-power-cuts/index.php), [Electricity North West](https://www.enwl.co.uk/about-us/news/case-studies/storm-desmond/) |
| The mills of Ancoats become flats, from about 2006 | [Wikipedia, Royal Mill](https://wikipedia.com/wiki/Royal_Mill) |
| Greater Manchester Council abolished, 31 March 1986 | [Wikipedia](https://en.wikipedia.org/wiki/Greater_Manchester_County_Council) |
| Spectrum +2, summer 1986, cassette recorder built in | [Spectrum Computing](https://spectrumcomputing.co.uk/entry/1000489/Hardware/ZX_Spectrum_128_2) |
| BBC Domesday, 1986; within some fifteen years hardly readable; rescued by emulation (Leeds and Michigan) and by the National Archives and the BBC | [Wikipedia](https://en.wikipedia.org/wiki/BBC_Domesday_Project), [Ariadne](https://ariadne.hosting.lboro.ac.uk/issue/36/tna), [The Register](https://www.theregister.co.uk/2003/07/11/bbc_domesday_project_saved/) |
| Acorn Archimedes, June 1987 | [The Register](https://www.theregister.com/Print/2012/06/01/acorn_archimedes_is_25_years_old/) |
| Northern lights seen as far south as Norfolk, March 1989 | [Wikipedia](https://www.wikipedia.org/wiki/March_1989_geomagnetic_storm), [Orwell Astronomical Society](https://oasi.org.uk/Obsvns/aurora/aurora.php) |
| Ferranti in receivership, 1 December 1993, after the fraud at ISC | [Hansard](https://api.parliament.uk/historic-hansard/written-answers/1993/dec/10/ferranti), [Science Museum Group](https://collection.sciencemuseumgroup.org.uk/people/ap11208) |
| The Manchester bomb, 15 June 1996 | [Wikipedia](https://en.wikipedia.org/wiki/1996_Manchester_bombing) |
| UMIST merges into the University of Manchester, October 2004 | [University of Manchester](https://www.manchester.ac.uk/about/history-heritage/history/) |
| Last *Your Sinclair*, September 1993 | [Spectrum Computing](https://spectrumcomputing.co.uk/x-issue/314/Your_Sinclair/93) |
| The rebuilt Baby, 1998, in the museum in Manchester; a tube shows the dots and dashes of its memory | [BCS](https://www.bcs.org/content/conWebDoc/59512), [Wikipedia](https://en.wikipedia.org/wiki/Manchester_Baby) |
| Computer science at the University of Manchester, with a degree course since 1965 | [the department](https://www.cs.manchester.ac.uk/about/history-and-heritage/) |
| Spectrum emulators on the Amiga (1993) and the PC (1994) | [World of Spectrum](https://worldofspectrum.org/faq/emulators/emulators.htm) |
| The old county border ran through Todmorden Town Hall | [Wikipedia](https://en.wikipedia.org/wiki/Todmorden) |
| Analogue television off at Winter Hill, 4 November and 2 December 2009 | [What Hi-Fi](https://www.whathifi.com/news/analogue-tv-switched-granada-region-today-paving-way-freeview-hd), [Wikipedia](https://en.wikipedia.com/wiki/Digital_switchover_dates_in_the_United_Kingdom) |
| Northern lights over Manchester, 10 May 2024, the first storm of that class since 2003 | [Royal Astronomical Society](https://ras.ac.uk/news-and-press/news/northern-lights-why-uk-may-get-repeat-surprise-show), [The Manc](https://themanc.com/news/mancs-stunned-as-northern-lights-glow-above-greater-manchester-in-rare-solar-storm) |

## Still open

- ~~The specification of the IRIS video chip~~: see [IRIS.md](IRIS.md) (version 0.1)
- ~~The memory map, bank switching and I/O ports~~: see [SYSTEM.md](SYSTEM.md) (version 0.1)
- ~~The BASIC dialect~~: see [BASIC.md](BASIC.md) (version 0.1)
- The exact 64-colour palette and which 16 colours are on at start-up
- ~~**The look of the logo and the case**~~: decided, see [Looks](#looks).
- More fictional British games studios and their games (the first is there: [Manchester Magic](#manchester-magic))
