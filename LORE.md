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
- Died in 2017. In his loft was a box that later turned out to matter (see *After Albion*).

### Ray Holden, Tom's friend and the man who made it work
- Born in 1947 in Bolton. Met Tom in 1967 at the colour television factory in Lancashire, where they were both young engineers on the test benches.
- The two of them built electronics together for twenty years: in Ray's garage at weekends, and later at work. In the seventies they made their own **colour test-pattern generator** for TV repair shops and sold a few hundred of them. Its pattern lives on in the Aurora's SC-1 test card.
- Where Tom drew the beautiful idea, Ray made it buildable: the circuit board, the power supply, the RF modulator, the cassette interface, the keyboard matrix and the expansion slot were his. He also built the test rigs in the warehouse and the first hand-wired prototype of IRIS, in 74-series logic, that ran a year before the gate array existed.
- Down to earth, careful with money and the only one who could tell Tom "no" and be heard. People at Albion said: *"Tom dreams it. Ray makes it work."*
- He did not go along with every dream. When Tom started on Solstice in 1986, Ray thought the company could not afford it, and said so. They stayed friends, but there were two things Ray never told him: what he had thought in the room where the big order was turned down, and what was in his bag one morning in 1986 (see [Too late, too dear and too good](#too-late-too-dear-and-too-good)).
- After Albion he ran a repair business in Bolton for twenty years, and repaired a fair number of Auroras.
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
- A mathematics graduate from UMIST who had never written a line of assembler before Albion, and learned the Z80 in a month.
- Wrote the floating-point package: the five-byte numbers, the arithmetic, and `SIN`, `LOG`, `EXP` and `SQR`. Quiet, exact and stubborn about accuracy: she would rather lose a week than a last digit.
- Her rule, pinned above her desk: *"Round once, round right."*
- After Albion she went to work on flight simulators.

**Neil Barraclough, the machine underneath.**
- A self-taught programmer from Huddersfield who had written games for the ZX81 in his bedroom. The youngest of the three.
- Wrote everything that talks to the hardware: the interrupt code, the keyboard scan, the sound queue and envelopes, `BAND`, and the cassette loader with its blocks.
- The fastest coder in the building, and the untidiest; Mark went through his code with a red pen. He knew every T-state of IRIS's timing, because Ray let him sit next to the prototype with an oscilloscope.
- After Albion he went into game programming and wrote several hits for other machines.

**Kevin Ostler, the placement student.**
- A student at Manchester Polytechnic who spent his sandwich year at Albion in 1984, coming in a few days a week.
- Did what nobody else had time for: he typed in hundreds of programs from magazines to test the BASIC, wrote the table of abbreviations (`P.`, `G.` and the rest) and drew a good part of the character set.
- In the autumn of 1984 he wrote **Borealis**, the game in the box, in his evenings: a little fox runs through the snow under a dark sky, and every falling star it catches lights another stripe of the northern lights. It is in BASIC, except for 174 bytes of machine code that move the sprites; Neil helped him with those in a lunch hour. Tom liked it so much that he paid him for it and put it on the cassette.
- The team's joke was that "Kev found the bugs and Neil wrote them".

### Pennine Ventures, investor
- A group of businessmen from Leeds who saw the home computer craze and wanted to get rich quick.
- Cared nothing for computers, a great deal for sales figures.
- Kept putting money in while the story was good, and pulled the plug in 1986.

---

## Timeline

*Lines in italics are the real world outside. Everything else is ours.*

### Before
| When | What |
|---|---|
| **1946–1947** | Tom Ashcroft is born in Salford, Ray Holden in Bolton. |
| **1950s** | Harold Whitlam sells wireless sets to Tom's father, and notices a boy with a soldering iron behind the counter. On a holiday in the Highlands the boy sees the northern lights. |
| **1967** | Tom and Ray meet on the test benches of a colour television factory. |
| **1970s** | Weekends in Ray's garage. They build a colour test-pattern generator and sell a few hundred to repair shops. Tom goes to Ferranti and learns to design gate arrays. |

### 1982: a mill and a name
| When | What |
|---|---|
| ***April*** | *Sinclair announces the ZX Spectrum. Tom buys one, admires the price, and cannot look at the colours.* |
| **Summer** | Tom draws a video chip on the back of a wallpaper sample. Ray reads it for an evening and finds one mistake. He has been waiting for this, he says, since 1967. |
| **October** | Tom leaves Ferranti. He and Ray rent one floor of **Albion Works** in Ancoats, and the machine gets its first name: **Albion Micro Ltd**. |
| **December** | **Mark Doyle** is the first person they hire. There is no computer yet to write a BASIC for, so Mark begins on squared paper. |

### 1983: the wires
| When | What |
|---|---|
| **January** | **Jude Ansell** joins, and learns the Z80 in a month. |
| **March** | **The first picture.** Ray's prototype of IRIS is a table full of 74-series logic, wired by hand. At twenty to three at night it shows its first colours, and they will not stand still: a counter has been wired the wrong way round, and green, turquoise and violet drift slowly down the screen. Ray reaches for the soldering iron. Tom takes hold of his sleeve. *"Leave it. I've seen that before."* That night the machine is called **Aurora**, and Ray's mistake is still what you see when you switch one on. |
| **April** | **Neil Barraclough** joins, the youngest. Ray lets him sit beside the prototype with an oscilloscope, and he hardly leaves. |
| ***May*** | *The 48K Spectrum goes down to £129.95.* |
| **May** | **Pennine Ventures** puts in the first money, for a computer that will be ready at Christmas. |
| **September** | **Harold Whitlam**, 62 and three weeks into his retirement, walks in wearing a three-piece suit. |
| **November** | It will not be ready at Christmas. Tom has thought of something better for the sprites. Pennine pays a second time, and asks for a date in writing. |

### 1984: the machine
| When | What |
|---|---|
| **January** | **Kevin Ostler** starts his placement year, by typing in magazines. |
| ***April*** | *Amstrad announces the CPC464.* |
| **May** | The first IRIS chips come back from the foundry. The table of wires goes under a sheet. |
| **14–17 June** | Shown at the **Earls Court Computer Fair** in London. The Aurora effect on a big RGB monitor draws queues: the hit of the show. Tom talks about IRIS, Mark demonstrates BASIC, and every journalist asks which games there are. |
| **Late June** | The Amstrad is in the shops. Ray buys one and opens it on the bench. Tom decides that the Aurora must be better still, and it misses the summer. |
| **August** | The machine is finished. The tea sheet in the kitchen shows it. |
| **September** | The first ad, in *Personal Computer World*: **"No Waiting. Ever."**, a page about the architecture for readers who understand why separate video RAM matters. Shown again at the Personal Computer World Show. |
| **October** | Launched at **£349**, with a colour page in *Your Computer*: **"Your telly has never looked this good."** The press raves about the picture, the keyboard and the build quality. One review asks: *"A magnificent machine. But who, exactly, is going to buy it?"* One of the first goes to a magic shop in Stockport, paid for out of the till. |
| **November** | The first batch turns out to have the **scroll bug**. Tom does not come home for four days. **IRIS revision 2** follows in December. A crate of revision 1 chips goes under Ray's bench. Neil finishes **Space Attack!** |
| **Christmas** | Sales disappoint. In the shops the Aurora stands next to a Spectrum at £129 and the new Amstrad with its monitor. A boy in Stalybridge writes a letter. **Sold this year: 6,000.** |

### 1985: the full shelf
| When | What |
|---|---|
| **January** | A chain of shops offers to take **20,000 Auroras**, if they are made cheaper. Tom says no. Ray says nothing. |
| **Spring** | **Albyman**, and **Hop It!** by Manchester Magic, the one everybody has. The **LP-1** light pen, the **FD-1** disc drive and the **DP-1** printer. In his garage, Ray starts on something of his own. |
| **June** | The price drops to £249: **"The Aurora. Now £249."** |
| ***Summer*** | *The Atari ST comes to Britain, with a 68000 and a mouse.* Neil goes to look at one, and is quiet all afternoon. |
| **Summer** | **Blue Jax** and **Chip Shop Panic**. The regional studios buy Auroras for their weather maps. |
| **Autumn** | Everything at once: **Forge**, Volume 2 of the manual, **Back Office**, **Blaise**, **Bandstand**. The shelf is full, a year after people stopped looking at it. |
| **Summer** | In Oldham a mill is about to close. Kevin is its night watchman, and begins to see things. |
| **November** | **Under Glass**, by a wallpaper printer in Darwen, **Halliwell & Daughter**. Tom has the pond on his bench for an evening, because he does not believe it. |
| **December** | **Night Shift** by **Loose Ends** of Oldham, **Astroman**, and **Ship Canal**, of which the last tapes are copied on the 19th. With Under Glass that makes four of the best games the Aurora ever had, in six weeks. **Sold this year: 17,000**, which is fewer than the order. |

### 1986: the end
| When | What |
|---|---|
| **January** | Tom begins to draw a successor, code name **Solstice**: more colours, more memory, a faster video chip. He tells Ray and Harold. He does not tell Pennine Ventures. |
| **Spring** | Ray brings the **Dawn** to work in a shopping bag, and takes it home again. |
| **Easter** | **Nine Tables** by **Golden Mile Software**, written in a boarding house in Blackpool because it rained all winter. For it Trevor Pickup makes **Penny**, a language that had to be cheap. It gets further than the game. |
| ***7 April*** | *Amstrad buys Sinclair's computers for five million pounds.* Harold reads it out in the kitchen. Nobody says anything. |
| **Summer** | *"Still a beautiful machine."* The advertisements have become small. The money for the large ones has gone into samples of a chip that nobody outside the building knows about. |
| **September** | Pennine Ventures sends an accountant. He works in **Ledger**, which he likes very much, and finds Solstice on the second day. |
| **October** | **Lock-In** by **Two Pint Software**, from a corner table in a pub in Wigan, in Penny, borrowed for a crate of beer. It is the last new program that Albion Works sees. The kitchen plays it for a week. |
| **28 November** | **Albion Micro goes into liquidation.** It is a Friday. Harold writes his letters to the dealers by hand. Mark takes the ROM map off the wall and rolls it up. The heating has been off since Tuesday, so they stand around the prototypes for the last time. Ray turns off the lights, one bench after the other, and leaves one Aurora on. The liquidator finds it on Monday, with the colours still going round, and needs ten minutes to find the switch. **Sold this year: 7,500.** |
| **December** | Mark writes **[The Last One Out](#the-last-one-out)** and posts twelve cassettes, two days before Christmas. |

### 1987: the clearance
| When | What |
|---|---|
| **March** | **Brenda Cartwright**, school secretary, puts a card in the window of the post office in Todmorden: *"Who else has one of these?"* Nine people ring. That is the **Aurora User Group**. |
| **Spring** | A mail-order firm buys the stock and sells the last **4,500** Auroras for **£99**. For the first time they go to people of fourteen and fifteen. **Keith Openshaw** in Stalybridge buys two. **Craig Butterworth** in Rochdale buys one, with a paper round and a grandmother. |
| **Summer** | **Invader Overdrive** by **Wet Weekend**: Craig, and Nasreen Akhtar from the same class. Sixty-one copies, with an inlay from the school's photocopier. Number 40 goes to Neil, who rings up. *"This is what it was for."* |
| **Later** | Keith writes **And Now?** In Darwen the print room of Halliwell & Daughter closes. |
| **Autumn** | *The Northern Light* No. 1: eight pages, stapled, typed by Brenda and printed on a DP-1. The club has 41 members. |

What came after that is in [After Albion](#after-albion-the-fans).

**Sold in all: about 35,000.**

---

## Too late, too dear and too good

The Aurora was not beaten by a better machine. It was beaten by one that was there first, and in the end by the thing Tom was proudest of.

### Too late
In June 1984 Ray bought an Amstrad CPC464 out of his own pocket, put it on the bench and took the lid off. It had a Z80 and 64 KB, like theirs. The recorder was built in, and it came with a monitor: £359 with a colour one, ten pounds more than the Aurora was going to cost with nothing. Tom looked at it for a quarter of an hour. Twenty-seven colours to choose from and no sprites. *"It's a compromise in a box."*

*"Aye,"* said Ray. *"It's also in the shops."*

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

A Victorian mill of brick by the canal, later a warehouse, then a factory again. Albion Micro had one floor of it, with the stock downstairs.

In 1982 Ray had a list of three buildings, with the rent, the power supply and the loading bay of each. Pollard Street was at the bottom. Tom saw the old name on the front and did not ask about the rent any more. Things that lasted had been made in there for a hundred years, and that was where his computer belonged. It settled the name of the company as well: until that day it was called "the machine" in all his notes.

Harold thought it a present. *"Albion Micro, Albion Works. It sounds as if we have been here since 1890. You can't buy that."* The drawbacks came later. It was draughty, the goods lift worked on most days, and in winter the prototypes were the warmest thing in the building. Tom had chosen it for the same reason as the steel base plate: because it was right, not because it was needed.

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
| **2000s** | Collectors discover the machine. Good boxed examples get expensive, revision 1 machines with the scroll bug even more so. |
| **2019** | In a box in Tom Ashcroft's loft, **EPROMs, circuit diagrams and notebooks** for the successor Solstice are found. Ray Holden, by then in his seventies, helps the fans read Tom's handwriting and his shorthand. The fans start on a reconstruction... On the last evening Ray shows them the **Dawn**. |
| **November 2025** | A wall comes down in the old building of **Fellside Television** in Kendal. Behind it is an Aurora. It is on. |
| **Now** | We build the emulator. |

### The Aurora User Group
It began in March 1987 with a card in the window of the post office in **Todmorden**: *"Who else has one of these?"* and a drawing. Nine people rang. One of them wanted a hamster.

- **Brenda Cartwright**, school secretary, had put up the card. She could type, so she was the editor. She typed the paper in Copperplate and printed it on a DP-1 with a telephone directory under it.
- *The Northern Light* No. 1 (autumn 1987, eight pages, 30p or a stamp) is in [manual/northernlight.html](manual/northernlight.html), or at least four of its pages. There were 41 members then. They met on the first Saturday of the month in the reading room, which had three sockets.
- Ray mended their machines and wrote nothing himself. When Brenda asked him if there had ever been plans for a cheaper Aurora, he said that the kettle was boiling. They were on the telephone.
- The members voted on whether to print the mistake in the hedgehog. It was 14 to 2 against.
- The portraits on [the page of the people](manual/people.html) are Kevin's: 24 dots wide, drawn on an Aurora, begun for the Christmas card of 1984 and never really finished.

### The last word

Keith Openshaw came to that last evening in 2019 as well. He was forty-six and had brought one of his two Auroras. When the Dawn had been switched off, one of the younger fans asked him whether he had not been a little ashamed as a boy, with a cheap Spectrum, when there was a machine like this in the shop window.

*"Ashamed?"* said Keith. *"I had gone without everything for that Spectrum. I never once thought it was the cheap one. My mum and dad asked what it was for, and I couldn't tell them. I didn't know. I only knew there was something coming, and that I could see it from my bedroom and they couldn't see it from the roof."*

Ray nodded, and put the Dawn back in the bag.

### The one behind the wall

**Fellside Television** in Kendal bought its Aurora in the summer of 1985, with a GL-1, for the weather map. It did the weather every evening for almost six years. In February 1991 the studio got something newer. The Aurora stood in an alcove with its own socket, and nobody was sure what else hung on that cable. So somebody put a card on it, *DO NOT SWITCH OFF*, and the builders were told to go round it. They did. They put a wall in front.

The studio closed in 2009. The building became offices, then nothing, then flats. In **November 2025** an electrician called **Samina Yusuf** was looking for a circuit that used a little current day and night and was on no drawing. She took out a sheet of plasterboard. Behind it was a small television, very brown, with the weather for Thursday 14 February 1991: rain, clearing later.

Under the case was a sticker: *Repairs, R. Holden, Bolton*, and a number. She rang it.

*"Is it still on?"* said Ray.

She said that it was.

*"Then don't touch it, love. I'm coming."*

The map was only in the memory. It had never been saved, and without current it would be gone. Ray was over eighty and came with Keith, who drove, and with a shopping bag. There was a battery in it, and two clips. The Aurora has 5 and 12 volts on its expansion slot, to feed the add-ons. Ray had always said that a thing that can go out can also come in. He fastened the clips, looked at his watch for no reason, and pulled the plug out of the wall.

It went on raining in Lancashire.

The Aurora rode to Todmorden on the back seat with the belt on. She stands in the reading room now, on the first of the three sockets. A cloth goes over the television at night, but nobody switches her off. The last one out does the lights.

Keith sat looking at the map that evening for a long time. *"Somebody ought to write down how she works,"* he said. *"All of it. While we can still ask."*

*(Fellside Television, its building and Samina Yusuf are made up. That the slot carries 5 and 12 volts is in [SYSTEM.md](SYSTEM.md), section 5.)*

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

## Still open

- ~~The specification of the IRIS video chip~~: see [IRIS.md](IRIS.md) (version 0.1)
- ~~The memory map, bank switching and I/O ports~~: see [SYSTEM.md](SYSTEM.md) (version 0.1)
- ~~The BASIC dialect~~: see [BASIC.md](BASIC.md) (version 0.1)
- The exact 64-colour palette and which 16 colours are on at start-up
- ~~**The look of the logo and the case**~~: decided, see [Looks](#looks).
- More fictional British games studios and their games (the first is there: [Manchester Magic](#manchester-magic))
