// The story of The Last One Out: places, things, words, and what happens.
// Everything the player can read is in this file. tools/lastone.js packs it.
'use strict';
const PLACES = ['office', 'benches', 'ray', 'tom', 'landing', 'kitchen', 'lift', 'hall', 'stock', 'harold', 'cellar', 'loft', 'roof', 'yard'];
const at = (n) => { const i = PLACES.indexOf(n); if (i < 0) throw new Error('no place ' + n); return i + 1; };
const HELD = 255;
// the things you can carry (or not) come first, then the scenery
const NOUNS = ['TORCH', 'BATTERIES', 'RADIO', 'DRIVER', 'FUSE', 'KETTLE', 'BISCUIT', 'TIN', 'MAGNET', 'STRING', 'LINE', 'KEY', 'LEAD', 'STAMP', 'LETTER', 'BAG', 'AURORA', 'MUG', 'NOTE',
  'DESK', 'WINDOW', 'FUSEBOX', 'PLUG', 'LIGHTS', 'LIFT', 'SHAFT', 'DOOR', 'COAT', 'RADIATOR', 'PIGEON', 'BUTTON', 'RAY', 'VAN', 'POSTBOX', 'SPEAKER', 'DRAWING', 'WALL', 'BOXES', 'STAIRS', 'WATER', 'BENCH', 'SCOPE', 'TEA', 'CUPBOARD', 'CHAIR', 'AERIAL', 'CITY', 'PINBOARD', 'BUCKET', 'PHONE', 'ME', 'WORKS', 'WIRES', 'LAMP', 'STREET', 'SCREEN'];
const NOBJ = 19, no = (n) => { const i = NOUNS.indexOf(n); if (i < 0) throw new Error('no noun ' + n); return i + 1; };
const VERBS = ['N', 'S', 'E', 'W', 'U', 'D', 'IN', 'OUT', 'GO', 'LOOK', 'EXAM', 'TAKE', 'DROP', 'INV', 'OPEN', 'CLOSE', 'PUT', 'TURN', 'ON', 'OFF', 'UNSCREW', 'TIE', 'LOWER', 'PRESS', 'UNLOCK', 'GIVE', 'CONNECT', 'POST', 'STICK', 'TALK', 'MAKE', 'EAT', 'DRINK', 'WAIT', 'SLEEP', 'HELP', 'HINT', 'SCORE', 'SAVE', 'RESTORE', 'OOPS', 'QUIT', 'QUIET', 'USE', 'BREAK', 'LISTEN', 'SHOUT', 'PULL', 'LOCK', 'MAGIC', 'CUT', 'RING', 'STROKE', 'EVENT', 'DESC'];
const vb = (n) => { const i = VERBS.indexOf(n); if (i < 0) throw new Error('no verb ' + n); return i + 1; };
const FLAGS = ['torch', 'power', 'up', 'down', 'liftup', 'tied', 'door', 'pigeon', 'lead', 'aurora', 'stamped', 'posted', 'bag', 'desk', 'radio', 'tin', 'plug', 'coat', 'radiator', 'loaded', 'met', 'keyseen', 'lights', 'tea'];
const fl = (n) => { const i = FLAGS.indexOf(n); if (i < 0) throw new Error('no flag ' + n); return i; };

// ---- texts ----
const texts = [''];
const text = (s) => { s = s.replace(/\s*\n\s*/g, ' ').replace(/ ?\/ ?/g, '\n').trim(); let i = texts.indexOf(s); if (i < 0) { i = texts.length; texts.push(s); } if (i > 511) throw new Error('too many texts'); return i; };
// ---- what a rule is made of ----
const here = (o) => [1, no(o)], away = (o) => [2, no(o)], have = (o) => [3, no(o)], inn = (r) => [4, at(r)], is = (f) => [5, fl(f)], not = (f) => [6, fl(f)];
const say = (s) => { const i = text(s); return i < 256 ? [16, i] : [25, i - 256]; }, set = (f) => [17, fl(f)], clr = (f) => [18, fl(f)], move = (o, l) => [19, no(o), l === HELD || l === 0 ? l : at(l)], points = (k, n) => [20, k, n], go = (r) => [21, at(r)], end = (n) => [22, n], noise = (n) => [23, ['', 'clunk', 'power', 'lift', 'coo', 'ding', 'door', 'click', 'splash'].indexOf(n)], show = () => [24, 0];
const rules = [];
const R = (v, a, b, ...ops) => { for (const x of [].concat(v)) for (const y of [].concat(a)) rules.push([vb(x), y ? no(y) : 0, b ? no(b) : 0, ...ops.flat(), 0]); };

// ---- the places: short name, zone (0 outside, 1 upstairs, 2 downstairs, 3 no lamp, 4 the lift), can you see without a lamp, ways out ----
const X = (o) => ['n', 's', 'e', 'w', 'u', 'd'].map((k) => (o[k] ? at(o[k]) : 0));
const ROOMS = [
  ['THE BACK OFFICE', 1, 1, X({ e: 'benches' }), 'This is the corner of the BASIC team. The great sheet of graph paper is still on the wall, but the ROM map that hung over it has gone home, rolled up. There is a desk with a drawer, a red chair, and a pile of boxes with a dent in it the size of you.'],
  ['THE BENCHES', 1, 1, X({ w: 'office', n: 'ray', s: 'tom', e: 'landing' }), 'Three rows of benches under the mill windows. The machines are covered up as if somebody is going on holiday. One Aurora on the front row has no cover. She sits before a television with her keys in the moonlight.'],
  ["RAY'S BENCH", 1, 1, X({ s: 'benches' }), 'Every tool hangs in its own painted outline. The first IRIS is here, the one made of wires, and beside it the oscilloscope that Neil was never away from.'],
  ["TOM'S ROOM", 1, 1, X({ n: 'benches' }), 'A drawing board, a table, and a view of the canal. On the table lies a loudspeaker with its back off. Tom was going to do something about the sound.'],
  ['THE LANDING', 1, 1, X({ w: 'benches', e: 'kitchen', d: 'hall', u: 'loft' }), 'The stairs go down into the dark, and a ladder goes up to the loft. The goods lift has a folding gate, a call button, and a reputation. By the stairs is the big switch for the lights on this floor.'],
  ['THE KITCHEN', 1, 1, X({ w: 'landing' }), 'White tiles, a sink, a cupboard and a pinboard. More of the Aurora was designed in here than anybody will ever admit.'],
  ['THE GOODS LIFT', 4, 0, X({}), 'A steel box with two buttons: red for up, green for down. A notice says how many people may ride in it. None.'],
  ['THE HALL', 2, 1, X({ u: 'landing', n: 'stock', e: 'harold', d: 'cellar' }), 'Green tiles, a coat stand, and the red front doors to the south with a half moon of glass over them. The switch for the lights down here is beside a low door that leads to the cellar.'],
  ['THE STOCK ROOM', 2, 0, X({ s: 'hall' }), 'Shelves up to the ceiling with Auroras in their boxes. Four thousand people have not bought one of these. At the back is the lift.'],
  ["HAROLD'S OFFICE", 2, 1, X({ w: 'hall' }), 'The only wallpaper in the building. A desk, a black telephone, a radiator, and an advertisement in a frame. It smells of polish and pipe tobacco.'],
  ['THE CELLAR', 3, 0, X({ u: 'hall' }), 'Brick arches, and an inch of canal on the floor. An iron fuse box hangs on the wall at the only height where it stays dry. A red bucket floats by on business of its own.'],
  ['THE LOFT', 3, 0, X({ d: 'landing', u: 'roof' }), 'Rafters, dust, and a hundred years of things that might come in useful. A skylight stands open to the roof.'],
  ['THE ROOF', 0, 1, X({ d: 'loft' }), 'Slates, a gutter, and the big aerial that Ray put up. It has stopped raining for the moment. Manchester lies all round you with its lamps on.'],
  ['THE YARD', 0, 1, X({ n: 'hall' }), 'Wet cobbles, a street lamp and a red postbox. ALBION WORKS, it says over the door, as it has for ninety years. The gate to Pollard Street is to the east.'],
];
// ---- the things: name in a list, where, can you take it, what you see ----
const THINGS = [
  ['a torch', 0, 1, 'A rubber torch. PROPERTY OF R. HOLDEN is scratched into it, and under that, in other handwriting: WAS.'],
  ['two batteries', 0, 1, 'Two fat ones. They are not new, but nor is anything else here.'],
  ['a transistor radio', 'kitchen', 1, 'It has done nothing but the cricket since 1982. There is a little lid at the back.'],
  ['a screwdriver', 'ray', 1, "The good one. Ray counts them. He will know."],
  ['a fuse', 0, 1, 'Thirteen amps, out of a kettle. It has no idea what is coming.'],
  ['a kettle', 'kitchen', 0, 'It has boiled eleven thousand times. The plug lies beside it, a square brown one with a screw in it.'],
  ['a ginger biscuit', 0, 1, 'The last ginger biscuit of Albion Micro Ltd.'],
  ['a biscuit tin', 'kitchen', 0, 'There is a picture of a coach and horses on the lid.'],
  ['a magnet', 0, 1, 'A ring as big as a doughnut, and very fond of your belt buckle.'],
  ['a ball of string', 'stock', 1, 'Parcel string, forty feet of it. The good kind.'],
  ['a magnet on a string', 0, 1, 'You could catch a very stupid fish with this.'],
  ['a door key', 0, 1, 'It says FRONT on a label, in Harold\'s best handwriting.'],
  ['an aerial lead', 'loft', 1, 'Brown, two yards long. It is what stands between a computer and a television.'],
  ['a postage stamp', 0, 1, 'Seventeen pence, first class. The Queen looks as if she has heard the news.'],
  ['a letter', 0, 1, 'One of the letters that Harold wrote to the dealers, every one by hand. This one is for a wireless shop in Stalybridge.'],
  ['a shopping bag', 'ray', 1, 'A brown checked shopping bag with something flat in it. Ray has brought it along every day since the spring and has taken it home again every night. Nobody has asked. Tonight he has forgotten it, and Ray never forgets a thing.'],
  ['an Aurora', 'benches', 0, 'Serial number 7. The steel base is cold, and the keys are not worn at all, because everybody who used her took care.'],
  ['a mug', 'kitchen', 1, 'It says ROUND ONCE, ROUND RIGHT. It is Jude\'s, and has been washed exactly once.'],
  ['a note', HELD, 1, 'LAST ONE OUT DOES THE LIGHTS. / LEAVE ONE MACHINE ON. SHE DOES NOT LIKE THE DARK. / R.'],
];
const INTRO = text('Friday the 28th of November, 1986. Albion Micro of Manchester went into liquidation at ten past four this afternoon. / / You helped to cover up the machines. Then you sat down behind the boxes, only for a minute. That was at seven. / / Now it is half past eleven, the lights are out, and there is a note pinned to your sleeve.');

// ---- words. Five letters count ----
const WORDS = {}; const word = (list, v, n) => { for (const w of list.split(' ')) { const k = w.slice(0, 5).padEnd(5); const e = WORDS[k] = WORDS[k] || [0, 0]; if (v) { if (e[0] && e[0] !== v) throw new Error('verb twice ' + w); e[0] = v; } if (n) { if (e[1] && e[1] !== n) throw new Error('noun twice ' + w); e[1] = n; } } };
const V = { N: 'N NORTH', S: 'S SOUTH', E: 'E EAST', W: 'W WEST', U: 'U UP UPSTAIRS', D: 'D DOWN DOWNSTAIRS', IN: 'IN ENTER INSIDE', OUT: 'OUT EXIT LEAVE OUTSIDE', GO: 'GO WALK RUN CLIMB', LOOK: 'LOOK L DESCRIBE', EXAM: 'EXAMINE X INSPECT READ SEARCH CHECK', TAKE: 'TAKE GET GRAB PICK REMOVE CATCH', DROP: 'DROP THROW DISCARD', INV: 'INVENTORY I INV', OPEN: 'OPEN', CLOSE: 'CLOSE SHUT', PUT: 'PUT INSERT PLACE FIT MOUNT', TURN: 'TURN SWITCH FLIP FLICK', ON: 'LIGHT START', OFF: 'EXTINGUISH STOP DOUSE', UNSCREW: 'UNSCREW SCREW DISMANTLE UNDO', TIE: 'TIE KNOT FASTEN', LOWER: 'LOWER DANGLE FISH HANG', PRESS: 'PRESS PUSH CALL', UNLOCK: 'UNLOCK', GIVE: 'GIVE FEED OFFER HAND', CONNECT: 'CONNECT ATTACH JOIN PLUG', POST: 'POST SEND MAIL', STICK: 'STICK LICK GLUE', TALK: 'TALK ASK SPEAK SAY HELLO TELL', MAKE: 'MAKE BREW BOIL FILL', EAT: 'EAT', DRINK: 'DRINK', WAIT: 'WAIT Z', SLEEP: 'SLEEP SIT LIE', HELP: 'HELP INFO COMMANDS', HINT: 'HINT CLUE', SCORE: 'SCORE', SAVE: 'SAVE', RESTORE: 'RESTORE LOAD', OOPS: 'OOPS BACK', QUIT: 'QUIT Q', QUIET: 'QUIET SILENCE SOUND', USE: 'USE', BREAK: 'BREAK KICK HIT SMASH KILL FORCE', LISTEN: 'LISTEN', SHOUT: 'SHOUT SCREAM CRY SWEAR', PULL: 'PULL MOVE DRAG LIFT', LOCK: 'LOCK', MAGIC: 'XYZZY PLUGH ALBION', CUT: 'CUT', RING: 'RING PHONE DIAL', STROKE: 'STROKE PAT KISS HUG SHOO CHASE' };
const N = { TORCH: 'TORCH FLASHLIGHT', BATTERIES: 'BATTERIES BATTERY', RADIO: 'RADIO TRANSISTOR WIRELESS LID', DRIVER: 'SCREWDRIVER DRIVER TOOLS TOOL', FUSE: 'FUSE', KETTLE: 'KETTLE', BISCUIT: 'BISCUIT CRUMBS GINGER', TIN: 'TIN', MAGNET: 'MAGNET', STRING: 'STRING BALL', LINE: 'LINE', KEY: 'KEY KEYS', LEAD: 'LEAD CABLE CORD', STAMP: 'STAMP', LETTER: 'LETTER ENVELOPE', BAG: 'BAG SHOPPING', AURORA: 'AURORA COMPUTER MACHINE', MUG: 'MUG CUP', NOTE: 'NOTE SLEEVE', DESK: 'DESK DRAWER DRAWERS TABLE', WINDOW: 'WINDOW WINDOWS SKYLIGHT', FUSEBOX: 'FUSEBOX BOX', PLUG: 'PLUG', LIGHTS: 'LIGHTS LIGHT SWITCH SWITCHES', LIFT: 'LIFT ELEVATOR GATE', SHAFT: 'SHAFT PIT GRATING GRATE HOLE', DOOR: 'DOOR DOORS LOCK FRONT', COAT: 'COAT HAT POCKET POCKETS STAND', RADIATOR: 'RADIATOR HEATER', PIGEON: 'PIGEON BIRD NEST DOVE', BUTTON: 'BUTTON BUTTONS RED GREEN', RAY: 'RAY MAN HOLDEN HIM', VAN: 'VAN CAR ESCORT', POSTBOX: 'POSTBOX POST PILLAR', SPEAKER: 'LOUDSPEAKER SPEAKER', DRAWING: 'DRAWING DRAWINGS BOARD SOLSTICE PLANS', WALL: 'WALL MAP PAPER GRAPH WALLPAPER TILES', BOXES: 'BOXES SHELVES SHELF PARCEL CRATE PILE STOCK', STAIRS: 'STAIRS LADDER STEPS', WATER: 'WATER SINK TAP CANAL', BENCH: 'BENCH BENCHES COVERS COVER OUTLINE', SCOPE: 'OSCILLOSCOPE SCOPE', TEA: 'TEA', CUPBOARD: 'CUPBOARD', CHAIR: 'CHAIR', AERIAL: 'AERIAL ANTENNA', CITY: 'CITY MANCHESTER SKY LAMPS STARS MOON CHIMNEY', PINBOARD: 'PINBOARD NOTICE ADVERTISEMENT ADVERT FRAME POSTER', BUCKET: 'BUCKET', PHONE: 'PHONE TELEPHONE', ME: 'ME MYSELF SELF', WORKS: 'WORKS BUILDING MILL', WIRES: 'WIRES IRIS PROTOTYPE', LAMP: 'LAMP', STREET: 'STREET ROAD POLLARD', SCREEN: 'SCREEN TELEVISION TV TELLY' };
for (const [k, s] of Object.entries(V)) word(s, vb(k), 0); for (const [k, s] of Object.entries(N)) word(s, 0, no(k));
const T_ON = 200, T_OFF = 201, T_ALL = 202, T_IT = 203, T_AND = 204, T_SKIP = 205;
word('ON', 0, T_ON); word('OFF', 0, T_OFF); word('ALL EVERYTHING', 0, T_ALL); word('IT THEM THAT', 0, T_IT); word('AND THEN', 0, T_AND);
word('THE A AN TO WITH AT INTO ONTO THROUGH FROM MY SOME OF FOR UNDER BEHIND OVER PLEASE BY OLD GOODS CALL FLOOR', 0, 0);
for (const w of 'THE A AN TO WITH AT INTO ONTO THROUGH FROM MY SOME OF FOR UNDER BEHIND OVER PLEASE BY OLD GOODS FLOOR'.split(' ')) { const k = w.slice(0, 5).padEnd(5); if (!WORDS[k][0] && !WORDS[k][1]) WORDS[k][1] = T_SKIP; }

// ---------------------------------------------------------------------------
//  What happens. The first rule that fits is the one
// ---------------------------------------------------------------------------
// light
R('OPEN', 'DESK', 0, inn('office'), not('desk'), say('The drawer sticks, and then it does not. Inside are a red pen, a dry one, and a torch.'), set('desk'), move('TORCH', 'office'), noise('clunk'));
R('EXAM', 'DESK', 0, inn('office'), not('desk'), say('Mark\'s desk. You could rule a line by it. The drawer is shut.'));
R('EXAM', 'DESK', 0, inn('office'), say('A red pen, a dry red pen, and room for a torch.'));
R(['OPEN', 'EXAM'], 'DESK', 0, inn('harold'), say('Everything has been tidied away. On the blotter you can still read, back to front, *it has been a privilege*. One envelope is missing from the row he laid out: he always does them in tens, and there are nine marks in the dust.'));
R('EXAM', 'DESK', 0, inn('tom'), say('A loudspeaker, and a pad on which somebody has worked out the same thing four times and got the same answer. The answer is underlined, and it is not good.'));
R('OPEN', 'RADIO', 0, here('RADIO'), not('radio'), say('The lid comes off. Two batteries roll out into your hand. So that is why it was so quiet in here.'), set('radio'), move('BATTERIES', HELD), noise('click'));
R('OPEN', 'RADIO', 0, here('RADIO'), say('It is open, and it is empty.'));
R('TAKE', 'BATTERIES', 0, here('RADIO'), not('radio'), say('You take the lid off the radio and shake out two batteries.'), set('radio'), move('BATTERIES', HELD), noise('click'));
R('ON', 'RADIO', 0, here('RADIO'), not('radio'), say('A very small voice says that there will be rain in the north-west. You look at the window. The voice is right. You switch it off again.'));
R('ON', 'RADIO', 0, here('RADIO'), say('Not a sound. You have its batteries.'));
R(['PUT', 'CONNECT'], 'BATTERIES', 'TORCH', here('TORCH'), here('BATTERIES'), say('They go in the right way round at the second try, like everybody\'s.'), set('loaded'), move('BATTERIES', 0), noise('click'));
R('OPEN', 'TORCH', 0, here('TORCH'), not('loaded'), say('There is room for two batteries, and there are none.'));
R('ON', 'TORCH', 0, here('TORCH'), not('loaded'), say('Click. Click click. There are no batteries in it.'), noise('click'));
R('ON', 'TORCH', 0, here('TORCH'), not('torch'), set('torch'), say('A yellow beam, as thick as your arm, full of dust.'), points(0, 10), noise('click'), show());
R('ON', 'TORCH', 0, here('TORCH'), say('It is on.'));
R('OFF', 'TORCH', 0, here('TORCH'), is('torch'), clr('torch'), say('Click.'), noise('click'), show());
R(['ON', 'OFF'], 'LAMP', 0, inn('harold'), say('Harold\'s lamp has a chain, and the chain came off in September.'));
// the fuse
R('EXAM', 'FUSEBOX', 0, inn('cellar'), not('power'), say('Four holders. Three of them have a white fuse in them. The third one from the left is black, and there is nothing in it any more but a smell.'));
R('EXAM', 'FUSEBOX', 0, inn('cellar'), say('Three proper fuses, and one out of a kettle. It is warm, and it is holding.'));
R('OPEN', 'FUSEBOX', 0, inn('cellar'), say('It is open. It has been open since the building was a warehouse.'));
R(['PUT', 'GIVE', 'CONNECT'], 'FUSE', 0, inn('cellar'), here('FUSE'), move('FUSE', 0), set('power'), say('It is much too small. You bend the clips, and it sits. / There is a deep hum, as if the building has turned over in bed. Above your head a hundred lamps come on by themselves.'), points(1, 15), noise('power'), show());
R(['TAKE', 'PULL'], 'FUSE', 0, inn('cellar'), is('power'), say('You have only just got it in. Leave it.'));
R('EXAM', 'PLUG', 0, inn('kitchen'), not('plug'), say('A brown plug with one big screw in the middle. In every British plug lives a fuse.'));
R(['UNSCREW', 'OPEN'], ['PLUG', 'KETTLE'], 0, inn('kitchen'), is('plug'), say('It is in two halves already.'));
R(['UNSCREW', 'OPEN'], ['PLUG', 'KETTLE'], 0, inn('kitchen'), have('DRIVER'), set('plug'), move('FUSE', HELD), say('One screw, and the plug falls open like an oyster. You take out the fuse. The kettle has made its last tea.'), noise('click'));
R(['UNSCREW', 'OPEN'], ['PLUG', 'KETTLE'], 0, inn('kitchen'), say('Your thumbnail is not up to it. You need a screwdriver.'));
R('TAKE', 'FUSE', 0, inn('kitchen'), not('plug'), say('It is inside the plug, and the plug is screwed shut.'));
R('EXAM', 'PLUG', 0, inn('kitchen'), say('Two halves of a plug, and no fuse.'));
R(['MAKE', 'ON', 'PUT'], ['TEA', 'KETTLE'], 0, inn('kitchen'), is('plug'), say('You would need the fuse for that. You think about it for longer than you should.'));
R(['MAKE', 'ON'], ['TEA', 'KETTLE'], 0, inn('kitchen'), not('power'), say('Nothing. There is no power. You have never felt so far from home.'));
R(['EAT', 'DRINK'], 'TEA', 0, say('If only.'));
// biscuits and pigeons
R('OPEN', 'TIN', 0, inn('kitchen'), not('tin'), set('tin'), move('BISCUIT', 'kitchen'), say('Crumbs, and one ginger biscuit that nobody wanted to be seen taking.'), noise('clunk'));
R('OPEN', 'TIN', 0, inn('kitchen'), say('Only crumbs now.'));
R('EAT', 'BISCUIT', 0, here('BISCUIT'), say('You take a very small bite, for the shock. Then you think of who might need it more, and put it back in your pocket.'), move('BISCUIT', HELD));
R(['GIVE', 'DROP', 'PUT', 'BREAK'], 'BISCUIT', 0, inn('loft'), here('BISCUIT'), not('pigeon'), move('BISCUIT', 0), set('pigeon'), say('The pigeon looks at the biscuit with one eye, and then, to be sure, with the other. It gets up, walks over with its hands behind its back, and carries off the largest piece to a rafter. / The aerial lead is free.'), noise('coo'));
R(['TAKE', 'PULL'], 'LEAD', 0, inn('loft'), not('pigeon'), here('LEAD'), say('The pigeon is sitting on it. You pull. The pigeon looks at you the way Mark looks at a wasted byte, and stays where it is.'), noise('coo'));
R('TAKE', 'LEAD', 0, inn('loft'), is('pigeon'), here('LEAD'), move('LEAD', HELD), points(2, 10), say('You pull the lead out of the nest. It is warm.'));
R(['STROKE', 'TALK'], 'PIGEON', 0, inn('loft'), not('pigeon'), say('It has heard all that before.'), noise('coo'));
R('BREAK', 'PIGEON', 0, inn('loft'), say('It has been a bad enough day for everybody.'));
R('TAKE', 'PIGEON', 0, inn('loft'), say('It moves over by exactly as much as you reach. You could do this all night. So could the pigeon.'), noise('coo'));
R('EXAM', 'PIGEON', 0, inn('loft'), not('pigeon'), say('A stout grey pigeon on a nest of twigs, straw and aerial lead. It looks hungry, but then they always do.'), noise('coo'));
R('EXAM', 'PIGEON', 0, inn('loft'), say('It is on a rafter, with ginger on its chin.'), noise('coo'));
// the lift and the key
R(['PRESS', 'ON'], ['BUTTON', 'LIFT'], 0, inn('landing'), not('power'), say('The button goes in and comes out again. That is all it does.'), noise('click'));
R('PRESS', 'BUTTON', 0, inn('lift'), not('power'), say('Nothing. It is a cupboard with ambitions.'), noise('click'));
R(['PRESS', 'ON'], ['BUTTON', 'LIFT'], 0, inn('landing'), not('liftup'), set('liftup'), say('Far below something wakes up and is not pleased. It comes up, complaining at every floor although there is only one, and stops six inches too high. That is good, for this lift.'), noise('lift'));
R(['PRESS', 'ON'], ['BUTTON', 'LIFT'], 0, inn('landing'), say('It is here.'));
R('PRESS', 'BUTTON', 0, inn('lift'), is('liftup'), clr('liftup'), say('Down, with a noise like a dropped piano being picked up again.'), noise('lift'));
R('PRESS', 'BUTTON', 0, inn('lift'), set('liftup'), say('Up. You hold on to the wall, and the wall holds on to you.'), noise('lift'));
R('PRESS', 'BUTTON', 0, inn('stock'), say('There is no button on this side. Ray has been meaning to.'));
R(['U', 'D'], 0, 0, inn('lift'), say('Press the button. It likes to be asked.'));
R(['IN', 'GO', 'OPEN'], 'LIFT', 0, inn('landing'), not('liftup'), say('You slide the gate open. There is no lift behind it, only a cold draught and a long way down. You slide it shut again.'));
R('IN', 0, 0, inn('landing'), not('liftup'), say('There is no lift behind the gate. It is a good thing that you looked.'));
R(['IN', 'GO', 'OPEN'], 'LIFT', 0, inn('landing'), go('lift'), noise('door')); R('IN', 0, 0, inn('landing'), go('lift'), noise('door'));
R(['IN', 'GO', 'OPEN'], 'LIFT', 0, inn('stock'), is('liftup'), say('The lift is upstairs. Here is only the pit.'));
R('IN', 0, 0, inn('stock'), is('liftup'), say('The lift is upstairs. Here is only the pit.'));
R(['IN', 'GO', 'OPEN'], 'LIFT', 0, inn('stock'), go('lift'), noise('door')); R('IN', 0, 0, inn('stock'), go('lift'), noise('door'));
R('OUT', 0, 0, inn('lift'), is('liftup'), go('landing'), noise('door')); R('OUT', 0, 0, inn('lift'), go('stock'), noise('door'));
R(['OPEN', 'GO'], ['LIFT', 'DOOR'], 0, inn('lift'), is('liftup'), go('landing'), noise('door')); R(['OPEN', 'GO'], ['LIFT', 'DOOR'], 0, inn('lift'), go('stock'), noise('door'));
R('EXAM', 'SHAFT', 0, inn('stock'), not('liftup'), say('The lift is standing on top of it. Whatever is down there, it is under half a ton of Victorian engineering.'));
R('EXAM', ['SHAFT', 'LIFT'], 0, inn('stock'), is('liftup'), away('KEY'), set('keyseen'), say('There is a grating over the pit, with holes as big as your fist. An arm and a half below it, on the oily bottom, something shines. It is a key.'));
R('EXAM', 'SHAFT', 0, inn('stock'), say('A grating, and nothing under it but oil.'));
R('EXAM', 'LIFT', 0, inn('stock'), say('It stands at the bottom of its shaft, and looks as if it means to stay there.'));
R('EXAM', 'LIFT', 0, inn('landing'), say('A folding gate, a button, and a small brass plate: 1894.'));
R(['EXAM', 'UNSCREW', 'OPEN'], 'SPEAKER', 0, inn('tom'), away('MAGNET'), away('LINE'), say('The back is off already. The magnet was only stuck on with glue, and Tom has been at the glue.'));
R(['TAKE', 'PULL'], ['MAGNET', 'SPEAKER'], 0, inn('tom'), away('MAGNET'), away('LINE'), move('MAGNET', HELD), say('It comes off the loudspeaker with a crack, and goes straight for your belt buckle.'), noise('clunk'));
R('EXAM', 'SPEAKER', 0, inn('tom'), say('A paper cone. It will not say much without its magnet.'));
R(['TIE', 'PUT', 'CONNECT'], 'STRING', 'MAGNET', here('STRING'), here('MAGNET'), set('tied'), move('STRING', 0), move('MAGNET', 0), move('LINE', HELD), say('Twice round and a reef knot. You were a scout for three weeks.'));
R(['TIE', 'PUT', 'CONNECT'], 'STRING', 'KEY', inn('stock'), is('keyseen'), away('KEY'), say('You would have to be able to reach it.'));
R(['LOWER', 'PUT', 'DROP', 'USE', 'TAKE'], 'LINE', 0, inn('stock'), have('LINE'), is('liftup'), away('KEY'), move('KEY', HELD), points(3, 15), say('Down it goes, through the grating, past the first ledge. You feel it swing. Then: clack. / You pull up the string, hand over hand, and there is a door key on the end of it.'), noise('clunk'));
R(['LOWER', 'USE'], 'LINE', 0, inn('stock'), not('liftup'), say('The lift is in the way. It stands right on top of the pit.'));
R(['LOWER', 'USE'], ['STRING', 'MAGNET'], 0, inn('stock'), is('liftup'), say('The string alone will not hold a key, and the magnet alone will not come back.'));
R('TAKE', 'KEY', 0, inn('stock'), is('liftup'), away('KEY'), have('LINE'), move('KEY', HELD), points(3, 15), say('You let the magnet down through the grating, and swing it. Clack. Up comes the string with a door key on the end of it.'), noise('clunk'));
R('TAKE', 'KEY', 0, inn('stock'), is('keyseen'), away('KEY'), say('You lie down on the floor and push your arm through the grating up to the shoulder. Not enough arm. The key is made of iron, and it does not care.'));
// Harold
R('EXAM', 'PINBOARD', 0, inn('harold'), say('*Your telly has never looked this good.* Somebody has pencilled on the glass, very small: spare front door key went down the lift shaft on Thursday. Please do not tell Ray. H.'));
R('EXAM', 'RADIATOR', 0, inn('harold'), not('radiator'), set('radiator'), move('LETTER', HELD), say('It has been cold since Tuesday. Behind it, standing upright in the dust, is a letter. Harold has written to every dealer to say thank you, and this one never went. You take it out.'));
R('EXAM', 'RADIATOR', 0, inn('harold'), say('Cold iron, and no more letters.'));
R('RING', 0, 0, inn('harold'), say('Dead. They came for the line at five o\'clock.'));
R(['EXAM', 'OPEN'], 'COAT', 0, inn('hall'), not('coat'), set('coat'), move('STAMP', HELD), say('Harold\'s second-best coat and his hat. He went home without them. In the pocket are a peppermint, which you leave, and a stamp, which you do not.'));
R('EXAM', 'COAT', 0, inn('hall'), say('A coat, a hat, and a peppermint for next time.'));
R('TAKE', 'COAT', 0, inn('hall'), say('He may come back for it. You hope so.'));
R(['STICK', 'PUT', 'CONNECT'], 'STAMP', 0, here('STAMP'), here('LETTER'), move('STAMP', 0), set('stamped'), say('You stick it on, quite straight. Harold would have measured it.'));
R('STICK', 'STAMP', 0, here('STAMP'), say('It tastes of glue and duty. You need a letter to go with it.'));
R(['POST', 'PUT'], 'LETTER', 0, inn('yard'), here('LETTER'), not('stamped'), say('Not without a stamp. Harold would never forgive you.'));
R(['POST', 'PUT'], 'LETTER', 0, inn('yard'), here('LETTER'), move('LETTER', 0), set('posted'), points(4, 10), say('It drops with a small dry sound. First collection Saturday, 9.15. In Stalybridge somebody is going to be thanked.'), noise('clunk'));
R('POST', 'LETTER', 0, here('LETTER'), say('There is a postbox outside, in the yard.'));
R('OPEN', 'LETTER', 0, here('LETTER'), say('It is not for you.'));
// the Aurora
R(['CONNECT', 'PUT'], 'LEAD', 0, inn('benches'), here('LEAD'), move('LEAD', 0), set('lead'), say('One end in the Aurora, one end in the television. It clicks, at both ends. Ray chose the sockets.'), noise('click'));
R('EXAM', 'AURORA', 0, inn('benches'), is('aurora'), say('The colours go round, slowly, and light up the ceiling, the covers and your hands. READY, it says. She was always ready.'));
R('EXAM', 'AURORA', 0, inn('benches'), not('lead'), say('Serial number 7, with a television behind her. The aerial lead between them has gone. Somebody must have borrowed it, and by the look of the scratches on the bench it was somebody with claws.'));
R('ON', ['AURORA', 'SCREEN'], 0, inn('benches'), not('power'), say('You press the switch. Nothing. There is no power in the whole building.'), noise('click'));
R('ON', ['AURORA', 'SCREEN'], 0, inn('benches'), not('lead'), say('The red lamp comes on. The television shows nothing but snow, because there is no lead between the two. You switch them off again.'), noise('click'));
R('ON', ['AURORA', 'SCREEN'], 0, inn('benches'), not('aurora'), set('aurora'), points(5, 15), say('A click, a hum, and the smell of warm dust. / Then the colours come up out of the dark, green and blue and violet, and begin to go round. You have seen it a thousand times. You stand and look at it anyway.'), noise('power'), show());
R('ON', ['AURORA', 'SCREEN'], 0, inn('benches'), say('She is on.'));
R('OFF', ['AURORA', 'SCREEN'], 0, inn('benches'), is('aurora'), say('Your hand goes to the switch, and stays there, and comes back. No. She does not like the dark.'));
R('EXAM', 'SCREEN', 0, inn('benches'), not('aurora'), say('Dark glass. You are in it, and you look tired.'));
R('EXAM', 'SCREEN', 0, inn('benches'), say('The colours go round and round.'));
R('TAKE', 'AURORA', 0, inn('stock'), say('They have all been counted. Twice, by a man in a hat.'));
// lamps
R('OFF', ['LIGHTS', 'LAMP'], 0, inn('landing'), is('up'), not('power'), clr('up'), say('Clunk. You cannot see any difference, because there is none.'), noise('clunk'));
R('OFF', ['LIGHTS', 'LAMP'], 0, inn('landing'), is('up'), clr('up'), say('Clunk. The lamps go out one row after the other, from the kitchen to the far end, the way Ray does it.'), noise('clunk'), show());
R('ON', ['LIGHTS', 'LAMP'], 0, inn('landing'), not('up'), set('up'), say('Clunk.'), noise('clunk'), show());
R('OFF', ['LIGHTS', 'LAMP'], 0, inn('hall'), is('down'), clr('down'), say('Clunk. The hall, the stock and Harold\'s office are dark.'), noise('clunk'), show());
R('ON', ['LIGHTS', 'LAMP'], 0, inn('hall'), not('down'), set('down'), say('Clunk.'), noise('clunk'), show());
R('ON', 'LIGHTS', 0, inn('landing'), not('power'), say('The switch is on. The lamps are not.')); R('ON', 'LIGHTS', 0, inn('hall'), not('power'), say('The switch is on. The lamps are not.'));
R(['ON', 'OFF'], 'LIGHTS', 0, inn('landing'), say('They are.')); R(['ON', 'OFF'], 'LIGHTS', 0, inn('hall'), say('They are.'));
R(['ON', 'OFF'], 'LIGHTS', 0, say('The switch for upstairs is on the landing, and the one for downstairs is in the hall.'));
R(['PRESS', 'PULL', 'TURN'], 'LIGHTS', 0, say('Say what you want: LIGHTS ON or LIGHTS OFF.'));
R('EXAM', 'LIGHTS', 0, inn('landing'), is('up'), say('A brown switch as big as a saucer. It is ON.')); R('EXAM', 'LIGHTS', 0, inn('landing'), say('It is OFF.'));
R('EXAM', 'LIGHTS', 0, inn('hall'), is('down'), say('A brown switch as big as a saucer. It is ON.')); R('EXAM', 'LIGHTS', 0, inn('hall'), say('It is OFF.'));
// the front door
R(['UNLOCK', 'OPEN', 'PUT', 'USE'], ['DOOR', 'KEY'], 0, inn('hall'), have('KEY'), not('door'), set('door'), points(6, 5), say('The key turns as if it had never been away. Cold air comes in, and the sound of rain on cobbles.'), noise('door'));
R(['UNLOCK', 'OPEN'], 'DOOR', 0, inn('hall'), not('door'), say('Locked. They have locked you in with four thousand computers. You need a key.'));
R(['UNLOCK', 'OPEN'], 'DOOR', 0, inn('hall'), say('It is open.'));
R('LOCK', 'DOOR', 0, inn('yard'), say('You pull it to. It falls into the lock by itself, as it has since 1894.'));
R('EXAM', 'DOOR', 0, inn('hall'), not('door'), say('Two red doors, and a lock from the days when there was something to steal.'));
R('BREAK', ['DOOR', 'WINDOW'], 0, say('Ray would have to mend it.'));
R(['S', 'OUT'], 0, 0, inn('hall'), not('door'), say('The front door is locked.'), noise('clunk'));
R(['S', 'OUT'], 0, 0, inn('hall'), go('yard'), noise('door')); R('GO', 'DOOR', 0, inn('hall'), is('door'), go('yard'), noise('door'));
R('IN', 0, 0, inn('hall'), go('stock')); R('OUT', 0, 0, inn('roof'), say('There is a quicker way down, but only once.'));
// Ray, and home
R('GIVE', 'BAG', 0, inn('yard'), here('BAG'), move('BAG', 0), set('bag'), points(7, 10), say('Ray looks at the bag for a while before he takes it. / *You didn\'t look, did you?* / *No.* / *What do you think is in it?* / *Shopping,* you say. / *Aye,* says Ray. *Shopping.* He puts it on the seat beside him and does up the belt round it.'));
R('GIVE', 0, 0, inn('yard'), say('*Hang on to it,* says Ray.'));
R('TALK', 0, 0, inn('yard'), not('bag'), say('*Did you do the lights?* says Ray. And then, a bit too quickly: *I think I left a bag.*'));
R('TALK', 0, 0, inn('yard'), say('*Get in,* says Ray. *It\'s Saturday nearly.*'));
R('EXAM', ['RAY', 'VAN'], 0, inn('yard'), say('A white van with the engine running. Ray has got a scarf on and is pretending to read a map of Bolton, where he was born.'));
R('EXAM', ['WORKS', 'WINDOW', 'LIGHTS'], 0, inn('yard'), is('aurora'), say('In one window on the first floor the colours are going round.'));
R('EXAM', ['WORKS', 'WINDOW', 'LIGHTS'], 0, inn('yard'), say('A big brick mill. There is no colour in it anywhere.'));
R(['E', 'OUT'], 0, 0, inn('yard'), is('up'), say('*Lights,* says Ray, without looking up. There is a row of yellow windows on the first floor.'));
R(['E', 'OUT'], 0, 0, inn('yard'), is('down'), say('*Lights,* says Ray, without looking up. The ground floor is lit like a ballroom.'));
R(['IN', 'GO'], ['VAN', 'STREET', 'LIFT'], 0, inn('yard'), is('up'), say('*Lights first,* says Ray.')); R(['IN', 'GO'], ['VAN', 'STREET', 'LIFT'], 0, inn('yard'), is('down'), say('*Lights first,* says Ray.'));
R(['E', 'OUT'], 0, 0, inn('yard'), is('aurora'), points(8, 10), end(1)); R(['IN', 'GO'], ['VAN', 'STREET'], 0, inn('yard'), is('aurora'), points(8, 10), end(1));
R(['E', 'OUT'], 0, 0, inn('yard'), points(8, 10), end(2)); R(['IN', 'GO'], ['VAN', 'STREET'], 0, inn('yard'), points(8, 10), end(2));
R('IN', 0, 0, inn('yard'), go('hall'), noise('door')); R(['OPEN', 'EXAM'], 'VAN', 0, inn('yard'), say('A white van with the engine running.'));
// the bag
R('OPEN', 'BAG', 0, here('BAG'), say('Your hand is on the zip. You have worked here for two years, and in all that time nobody has opened Ray\'s bag. You are not going to be the first.'));
R('BREAK', 'BAG', 0, here('BAG'), say('Certainly not.')); R('LISTEN', 'BAG', 0, here('BAG'), say('It is not ticking. If anything, it is waiting.'));
// looking around
const see = (n, r, s, ...more) => R('EXAM', n, 0, inn(r), ...more, say(s));
see('WALL', 'office', 'Graph paper, one square for every byte. Where the map used to hang, somebody has written in red: 0 LEFT. WELL DONE ALL.'); see('CHAIR', 'office', 'Red, on wheels. Neil once did the length of the building in it in nine seconds.'); see('BOXES', 'office', 'Listing paper. It is softer than it looks.');
see('BENCH', 'benches', 'White sheets, and under every one of them the shape of a keyboard.'); R(['TAKE', 'PULL', 'OPEN'], 'BENCH', 0, inn('benches'), say('Let them sleep.'));
see('WIRES', 'ray', 'Eleven hundred wires, all of them by hand. In March 1983 it gave a picture for the first time, at twenty to three in the morning, and the colours would not stand still.'); see('SCOPE', 'ray', 'With the power off it shows a small round window, and you in it.', not('power')); see('SCOPE', 'ray', 'One green wave, over and over. It has nobody to show it to.');
R(['TAKE', 'BREAK'], 'WIRES', 0, inn('ray'), say('Do not even breathe on it.')); see('BENCH', 'ray', 'An outline in white paint for every tool.');
see('DRAWING', 'tom', 'SOLSTICE, it says in the corner. More colours, more memory, more of everything. It is the most beautiful computer you have ever seen, and there is not going to be one.'); R(['TAKE', 'BREAK'], 'DRAWING', 0, inn('tom'), say('It is all he has got left of it. You leave it where it is.'));
see('WATER', 'tom', 'Black, with a street lamp in it.'); see('WATER', 'cellar', 'It is part of the canal, whatever Harold told the insurance.'); see('WATER', 'kitchen', 'It drips. It has dripped since 1982.'); R('DRINK', 'WATER', 0, inn('cellar'), say('No. Really, no.'));
see('PINBOARD', 'kitchen', 'A rota for the washing-up, with only one name on it, and a photograph: everybody on the roof, in the sun, with an Aurora in the middle like a baby.'); see('CUPBOARD', 'kitchen', 'Sugar, and a jar of something that Jude is studying.'); R('OPEN', 'CUPBOARD', 0, inn('kitchen'), say('Sugar, and a jar of something that Jude is studying.'));
see('PINBOARD', 'lift', 'NOT FOR PASSENGERS. Under it, in pencil: nor for much else.'); see('BUTTON', 'lift', 'Red is up and green is down. On paper.'); see('BUTTON', 'landing', 'It says CALL.');
see('PINBOARD', 'hall', 'VISITORS PLEASE REPORT TO. The rest has fallen off.'); see('BOXES', 'stock', 'White boxes with five stripes on them. Each one was going to be somebody\'s Christmas.'); R('OPEN', 'BOXES', 0, inn('stock'), say('They are sealed. They belong to the bank now, and the bank would not know what to do with them.')); see('FUSEBOX', 'stock', 'White boxes with five stripes on them. Each one was going to be somebody\'s Christmas.');
see('PHONE', 'harold', 'He has rung nine hundred shops with it.'); see('LAMP', 'harold', 'Green glass. It has been out of order since September.');
see('BUCKET', 'cellar', 'FIRE, it says. It has been looking for one for years.'); R('TAKE', 'BUCKET', 0, inn('cellar'), say('It floats just out of reach, and goes round the corner to be sure.'), noise('splash'));
see('BOXES', 'loft', 'Test-card generators from 1974, by T. Ashcroft and R. Holden. They sold three hundred of these. That was the good year.'); see('CITY', 'roof', 'Chimneys, cranes, and ten thousand yellow windows. Behind some of them somebody of fourteen ought to be asleep, and is typing.'); see('AERIAL', 'roof', 'It points at Winter Hill. On a good night you can get Wales.'); see('POSTBOX', 'yard', 'Red, with a crown on it. Next collection Saturday, 9.15.');
R(['TAKE', 'BREAK', 'CUT'], 'AERIAL', 0, inn('roof'), say('Ray put it up in a gale. It is staying up.'));
R('EXAM', 'WINDOW', 0, inn('loft'), say('It is open. You can go up, onto the roof.')); R('EXAM', 'WINDOW', 0, say('Rain, the canal, and the lamp on Pollard Street.')); R('EXAM', 'WATER', 0, say('There is a lot of it about.')); R('EXAM', 'STAIRS', 0, say('Up, or down. They leave it to you.')); R('EXAM', 'ME', 0, say('You look like somebody who has slept on listing paper. There are green lines across your cheek.')); R('EXAM', 'RAY', 0, say('He is not here, although you can tell that he was.')); R('EXAM', 'CITY', 0, say('You would see it better from the roof.'));
R(['GO', 'U'], 'STAIRS', 0, inn('landing'), say('Up the ladder, or down the stairs?')); R('GO', 'STAIRS', 0, say('Say UP or DOWN.'));
// odds and ends
R('MAGIC', 0, 0, say('Nothing happens. You are in Manchester.')); R('LISTEN', 0, 0, inn('loft'), say('Coo.'), noise('coo')); R('LISTEN', 0, 0, inn('cellar'), say('Drip. A long pause, for effect. Drip.'), noise('splash')); R('LISTEN', 0, 0, is('power'), say('Rain, and the lamps humming in B flat.')); R('LISTEN', 0, 0, say('Rain. And under it, very quietly, a hundred years of machines standing still.'));
R('SLEEP', 0, 0, say('You have done quite enough of that.')); R('SHOUT', 0, 0, say('It echoes, and comes back politer.')); R('WAIT', 0, 0, say('A minute goes by. It does not look back.')); R('RING', 0, 0, say('There is a telephone in Harold\'s office.'));
R('EAT', 0, 0, say('You are not as hungry as that.')); R('DRINK', 0, 0, say('What you want is tea.')); R('TALK', 0, 0, say('Nobody answers. It is a comfort, in a way.')); R('STROKE', 0, 0, say('There, there.')); R('USE', 0, 0, say('Tell me what you want to do with it.')); R('TURN', 0, 0, say('Turn it ON, or turn it OFF?'));
R('HELP', 0, 0, say('Say what you want to do: OPEN DRAWER, TAKE TORCH, PUT IT IN THE BAG AND GO NORTH. / N, S, E, W, U, D, IN and OUT are for walking. X looks closely at something, L looks round, I is what you carry. / SAVE and RESTORE keep your place, and OOPS takes back your last line. If you are stuck, ask for a HINT.'));
R('HINT', 0, 0, not('desk'), say('Mark kept everything in order, also the things in the drawer.')); R('HINT', 0, 0, not('loaded'), not('radio'), say('The radio in the kitchen has something that the torch has not.')); R('HINT', 0, 0, not('loaded'), say('PUT BATTERIES IN TORCH.')); R('HINT', 0, 0, not('torch'), say('SWITCH ON TORCH.'));
R('HINT', 0, 0, not('power'), not('plug'), say('The lights are out because of a fuse in the cellar. Where in a kitchen does a fuse live? And what would Ray use to get at it?')); R('HINT', 0, 0, not('power'), say('Take the fuse down to the cellar, and put it in the fuse box.'));
R('HINT', 0, 0, away('KEY'), not('door'), not('keyseen'), say('Somebody has written on the glass in Harold\'s office. You cannot see into the pit while the lift stands on it, so call the lift up from the landing.')); R('HINT', 0, 0, away('KEY'), not('door'), not('tied'), say('The key is made of iron. Tom has a loudspeaker, and in the stock room is some string.')); R('HINT', 0, 0, away('KEY'), not('door'), say('LOWER MAGNET in the stock room, when the lift is up.'));
R('HINT', 0, 0, not('lead'), not('pigeon'), say('One machine has to stay on, and her aerial lead has gone up in the world. Pigeons like biscuits.')); R('HINT', 0, 0, not('lead'), say('CONNECT LEAD, at the benches.')); R('HINT', 0, 0, not('aurora'), say('SWITCH ON AURORA.')); R('HINT', 0, 0, not('door'), say('UNLOCK DOOR, in the hall.'));
R('HINT', 0, 0, not('posted'), not('radiator'), say('Did Harold post all of his letters? Look behind things that are cold.')); R('HINT', 0, 0, not('posted'), say('A letter needs a stamp, and an old gentleman keeps his stamps in his coat. The postbox is in the yard.')); R('HINT', 0, 0, not('bag'), say('Ray has forgotten something. He is in the yard, and will not say so.')); R('HINT', 0, 0, say('The note said it: do the lights. One switch is on the landing and one is in the hall. Then go east from the yard.'));
// said after a place is described
R('DESC', 0, 0, inn('benches'), is('aurora'), say('The Aurora is on, and the whole room is full of slow colours.')); R('DESC', 0, 0, inn('loft'), not('pigeon'), say('On a shelf a pigeon sits on its nest, and out of the nest hangs a yard of aerial lead.')); R('DESC', 0, 0, inn('loft'), is('pigeon'), say('A pigeon looks down at you from a rafter, chewing.'));
R('DESC', 0, 0, inn('landing'), is('liftup'), say('The lift is here.')); R('DESC', 0, 0, inn('stock'), is('liftup'), say('The lift is upstairs. In its place is a pit with a grating over it.')); R('DESC', 0, 0, inn('stock'), not('liftup'), say('The lift is here, standing over its pit.')); R('DESC', 0, 0, inn('hall'), is('door'), say('The front door is open.'));
R('DESC', 0, 0, inn('yard'), not('met'), set('met'), say('A white van stands at the gate with its engine running. The window goes down. / *I went home,* says Ray, *and there was one coat too many on the stand and one of us too few in the car. So I came back.*')); R('DESC', 0, 0, inn('yard'), is('aurora'), say('High up in one window the colours go round.')); R('DESC', 0, 0, inn('yard'), say('Ray is waiting in the van.'));

const DEFAULTS = { IN: 'You are in.', OUT: 'Which way?', GO: 'Which way?', OPEN: 'It does not open.', CLOSE: 'Leave it. Nobody is going to complain now.', PUT: 'That does not go there.', ON: 'It has no switch.', OFF: 'It has no switch.', UNSCREW: 'There is no screw in it.', TIE: 'That would not help.', LOWER: 'There is nowhere to let it down.', PRESS: 'You push. It pushes back.', UNLOCK: 'It has no lock.', GIVE: 'Nobody here wants it.', CONNECT: 'It does not fit.', POST: 'You cannot post that.', STICK: 'It does not stick.', MAKE: 'Not tonight.', BREAK: 'It has been a bad enough day.', PULL: 'It does not move.', LOCK: 'It has no lock.', CUT: 'You have nothing to cut it with, and no reason.', LOOK: '', QUIET: 'The rain does as you say.' };
const SYS = {}; const sys = (k, s) => { SYS[k] = text(s); };
sys('dark', 'It is pitch dark. You can hear something dripping, or thinking.'); sys('notdark', 'Not in the dark. You would lose a finger.'); sys('noway', 'You cannot go that way.'); sys('taken', 'Taken.'); sys('dropped', 'You put it down.'); sys('have', 'You have it already.'); sys('fixed', 'That stays where it is.'); sys('nohave', 'You are not carrying that.'); sys('nothere', 'You see nothing like that here.'); sys('nothing', 'Nothing that you did not know already.'); sys('noverb', 'Start with what you want to do, like TAKE or OPEN.'); sys('what', 'What exactly?'); sys('unknown', 'I do not know the word'); sys('carry', 'You carry'); sys('empty', 'You carry nothing but your own tired self.'); sys('see', 'You can see'); sys('and', 'and'); sys('ways', 'You can go'); sys('saved', 'Saved, for as long as the machine is on. RESTORE brings you back here.'); sys('nosave', 'There is nothing to go back to.'); sys('restored', 'And we are back.'); sys('oops', 'We will say no more about it.'); sys('sure', 'Stop? You have not done the lights. (Y/N)'); sys('help0', 'Say HELP if you want to know how this works.'); sys('noall', 'There is nothing to be had here.'); sys('scoreis', 'Out of a hundred, you have'); sys('it', 'What do you mean by "it"?');
sys('light', 'Now you can see where you are.');
sys('end1', 'You go round once more in your head. Kitchen, stairs, hall. All dark. Then you get in. / / As the van turns into Pollard Street you both look back. Albion Works is black from end to end, except for one window, high up, where the colours are going round: green and blue and violet, and green again. / / *That\'ll puzzle them on Monday,* says Ray. / / Neither of you says anything after that, until well past the canal.');
sys('end2', 'You get in. As the van turns into Pollard Street you both look back. Albion Works is black from end to end. / / *Did you leave one on?* says Ray. / / You do not answer. He nods, and changes gear, and it is a long way to Bolton.');
sys('bag1', 'The bag sits between you and says nothing either.'); sys('bag2', 'Ray looks once at the empty seat beside him. Then he says that it does not matter.');
sys('rank0', 'You have been the last one out. Somebody had to be.'); sys('rank1', 'Harold would have given you a peppermint.'); sys('rank2', 'Nothing left undone. Ray would have done it the same way. Ray did.'); sys('again', 'Press a key.'); sys('dirs', 'north'); for (const d of ['south', 'east', 'west', 'up', 'down']) text(d);
SYS.south = text('south'); const DIRS = ['north', 'south', 'east', 'west', 'up', 'down'].map(text);
const names = THINGS.map((t) => text(t[0])), exams = THINGS.map((t) => text(t[3])), titles = ROOMS.map((r) => text(r[0])), longs = ROOMS.map((r) => text(r[4])), defaults = VERBS.map((v) => text(DEFAULTS[v] || ''));
const INDARK = ['N', 'S', 'E', 'W', 'U', 'D', 'IN', 'OUT', 'GO', 'LOOK', 'INV', 'DROP', 'ON', 'OFF', 'PRESS', 'WAIT', 'HELP', 'HINT', 'SCORE', 'SAVE', 'RESTORE', 'OOPS', 'QUIT', 'QUIET', 'LISTEN', 'SHOUT', 'SLEEP', 'MAGIC', 'TALK', 'EAT', 'EVENT', 'DESC'];
module.exports = { PLACES, NOUNS, NOBJ, VERBS, FLAGS, ROOMS, THINGS, WORDS, texts, rules, SYS, INTRO, DIRS, names, exams, titles, longs, defaults, INDARK, at, no, vb, fl, HELD, T: { T_ON, T_OFF, T_ALL, T_IT, T_AND, T_SKIP } };
