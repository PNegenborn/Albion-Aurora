// The web page around the emulated Albion Aurora: screen, sound, keyboard
// and the controls.
'use strict';

(function () {
  const $ = (id) => document.getElementById(id);
  const rom = Uint8Array.from(atob(window.AURORA_ROM), (c) => c.charCodeAt(0));
  const CARTS = [
    [null, 'Empty', 'Nothing in it: the Aurora as it came out of the box, with the cassette recorder'],
    ['fd1', 'FD-1 disc drive', 'A 5.25 inch drive, 720 KB on a disc. SAVE, LOAD and CAT then go to the disc'],
    ['testcard', 'SC-1 test card', 'The service cartridge: a test card with a clock. SPACE switches a tone on and off, T goes to the tests of the machine'],
    ['bench', 'Bench ROM', 'Not in the slot but in the socket of the BASIC ROM: the tests for a board that does nothing yet'],
  ];
  const settings = Object.assign({ revision: 2, video: 'rf', sound: true, cart: null, printer: false, pen: false, fastTape: false, keys: 'pc' },
    JSON.parse(localStorage.getItem('aurora.settings') || '{}'));
  const save = () => localStorage.setItem('aurora.settings', JSON.stringify(settings));

  // the bench ROM is not a cartridge: it takes the place of the BASIC ROM
  const basicSocket = () => settings.cart === 'bench' && window.AURORA_CARTS ? Uint8Array.from(atob(AURORA_CARTS.bench), (c) => c.charCodeAt(0)) : rom;
  const cartridge = () => settings.cart && settings.cart !== 'bench' && window.AURORA_CARTS && AURORA_CARTS[settings.cart]
    ? Uint8Array.from(atob(AURORA_CARTS[settings.cart]), (c) => c.charCodeAt(0)) : null;
  // the cassette stays in the recorder between visits
  const tape = new Tape();
  try {
    const saved = localStorage.getItem('aurora.tape');
    if (saved) tape.loadATB(Uint8Array.from(atob(saved), (c) => c.charCodeAt(0)));
  } catch (e) { /* a spoilt tape: start with an empty one */ }
  // and so does the disc in the drive
  const b64 = (a) => { let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return btoa(s); };
  const drive = new FD1();
  try {
    const saved = localStorage.getItem('aurora.disc');
    if (saved) drive.insert(FD1.Disc.fromAFD(Uint8Array.from(atob(saved), (c) => c.charCodeAt(0))));
    drive.touched = !!saved && localStorage.getItem('aurora.disc.own') === '1';
  } catch (e) { /* a spoilt disc: the drive is empty */ }
  const device = () => settings.cart === 'fd1' ? drive : null;
  // the printer keeps its paper when the Aurora goes off, but not between visits
  const dp1 = new Printer(Printer.unpack(Uint8Array.from(atob(window.AURORA_FONT), (c) => c.charCodeAt(0))));
  const paper = new Paper($('paper'));
  dp1.strike = (y, x, pins, bold) => paper.strike(y, x, pins, bold);
  const socket = () => settings.printer ? dp1 : null;
  const lp1 = new LightPen(), penSocket = () => settings.pen ? lp1 : null;
  let machine = new Aurora(basicSocket(), { revision: settings.revision, cartridge: cartridge(), device: device(), printer: socket(), pen: penSocket(), tape });

  // ---- screen ----
  const canvas = $('screen');
  canvas.width = Iris.WIDTH;
  canvas.height = Iris.HEIGHT;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(Iris.WIDTH, Iris.HEIGHT);
  const seen = new Uint32Array(image.data.buffer);
  function draw() {
    // a television mixes the colours of two lines, a monitor shows what it gets
    if (settings.video === 'rf') Pal.decode(machine.iris.frame, seen, Iris.WIDTH, Iris.HEIGHT);
    else seen.set(machine.iris.frame);
    ctx.putImageData(image, 0, 0);
    $('caps').classList.toggle('on', !!machine.capsLed);
  }

  // RF noise: a small noise texture, moved about every frame
  const noise = $('noise');
  (function makeNoise() {
    const n = document.createElement('canvas');
    n.width = n.height = 128;
    const c = n.getContext('2d'), d = c.createImageData(128, 128);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = Math.random() * 255;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
      d.data[i + 3] = 255;
    }
    c.putImageData(d, 0, 0);
    noise.style.backgroundImage = `url(${n.toDataURL()})`;
  })();

  // ---- sound ----
  const RATE = 44100;
  let audio = null, nextTime = 0, sampleFrac = 0, dcIn = 0, dcOut = 0;
  function startAudio() {
    if (audio || !settings.sound) return;
    try {
      audio = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: RATE });
      nextTime = 0;
    } catch (e) { audio = null; }
  }
  function playFrame() {
    sampleFrac += RATE / Aurora.FPS;
    const n = Math.floor(sampleFrac);
    sampleFrac -= n;
    const buf = new Float32Array(n);
    machine.ay.render(buf, n, RATE);
    tapeSound(buf, n);
    driveSound(buf, n);
    printerSound(buf, n);
    if (!audio || !settings.sound || audio.state !== 'running') { if (audio && audio.state === 'suspended') audio.resume(); return; }
    // remove the DC offset (as the coupling capacitor does)
    for (let i = 0; i < n; i++) {
      const x = buf[i];
      dcOut = x - dcIn + 0.995 * dcOut;
      dcIn = x;
      buf[i] = dcOut * 0.6;
    }
    const b = audio.createBuffer(1, n, RATE);
    b.copyToChannel(buf, 0);
    const src = audio.createBufferSource();
    src.buffer = b;
    src.connect(audio.destination);
    const now = audio.currentTime;
    if (nextTime < now + 0.02 || nextTime > now + 0.25) nextTime = now + 0.06;
    src.start(nextTime);
    nextTime += n / RATE;
  }

  // The recorder's own little speaker: the tape is heard while it moves.
  let tapeLevel = 0;
  function tapeSound(buf, n) {
    const edges = tape.edges;
    if (!tape.running && !edges.length) return;
    const start = machine.clock() - Aurora.T_FRAME;
    let k = 0;
    for (let i = 0; i < n; i++) {
      const t = start + i * Aurora.T_FRAME / n;
      while (k < edges.length && edges[k][0] <= t) tapeLevel = edges[k++][1];
      buf[i] += tapeLevel ? 0.12 : -0.12;
    }
  }

  // The printer: the needles rattle at 480 columns a second, the paper ticks on
  let rattle = 0, struck = 0, pinned = 0;
  function printerSound(buf, n) {
    if (!machine.printer || !dp1.working) return;
    const strikes = dp1.struck - struck; struck = dp1.struck;
    pinned = strikes > 0 ? 1 : pinned * 0.4;
    const loud = 0.05 + 0.2 * Math.min(1, pinned);
    for (let i = 0; i < n; i++) { rattle = (rattle + (pinned > 0.3 ? 480 : 110) / RATE) % 1; buf[i] += loud * Math.exp(-rattle * 7) * (Math.random() * 1.6 - 0.6); }
  }

  // The drive: a hum while it turns, a tick at every index hole and a knock
  // for each step of the head. Many steps in a row are a tone.
  let knock = 0, hum = 0, hiss = 0;
  function driveSound(buf, n) {
    if (!machine.device) return;
    const knocks = drive.knocks.splice(0), start = machine.clock() - Aurora.T_FRAME;
    if (!drive.motor && knock < 0.001 && !knocks.length) return;
    let k = 0;
    for (let i = 0; i < n; i++) {
      while (k < knocks.length && knocks[k] <= start + i * Aurora.T_FRAME / n) { knock = 1; k++; }
      hum += 100 * 2 * Math.PI / RATE;
      hiss += (Math.random() * 2 - 1 - hiss) * 0.08;
      if (drive.motor) buf[i] += Math.sin(hum) * 0.008 + hiss * (drive.disc ? 0.05 : 0.02);
      if (knock > 0.001) { buf[i] += knock * Math.sin((1 - knock) * 90) * 0.13; knock *= 0.9965; }
    }
  }

  const caps = new Keyboard.CapsFollower(), typist = new Typist();

  // ---- main loop: 50.08 frames per second ----
  const frameMs = 1000 / Aurora.FPS;
  let last = performance.now(), acc = 0, paused = false;
  function loop(now) {
    acc += now - last;
    last = now;
    if (acc > 200) acc = frameMs;       // tab was hidden: don't race to catch up
    let ran = 0;
    while (acc >= frameMs && ran < 4) {
      if (!paused) { if (typist.busy) typist.frame(machine); else caps.frame(machine); machine.runFrame(); playFrame(); }
      acc -= frameMs;
      ran++;
    }
    // fast tape: while the tape moves, run up to 25 frames at a time, silently
    if (settings.fastTape && !paused && tape.running) {
      for (let i = 0; i < 25 && tape.running; i++) machine.runFrame();
      nextTime = 0;
      ran++;
    }
    // a listing is typed in as fast as this computer can run the Aurora
    if (typist.busy && !paused) {
      const until = performance.now() + 11;
      while (typist.busy && performance.now() < until) { typist.frame(machine); machine.runFrame(); }
      nextTime = 0;
      ran++;
    }
    // "Fast loading" helps FORMAT too: that takes a minute
    if (settings.fastTape && !paused && machine.device && drive.formatting) {
      for (let i = 0; i < 25 && drive.formatting; i++) machine.runFrame();
      ran++;
    }
    if (ran) showTape();
    if (ran) showDrive();
    if (ran) showPrinter();
    if (ran) draw();
    noise.style.backgroundPosition = `${(Math.random() * 128) | 0}px ${(Math.random() * 128) | 0}px`;
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // ---- keyboard ----
  const isTyping = (e) => e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  // The ROM only believes a key after two scans (40 ms), so every key stays
  // down for at least 70 ms, however short the tap.
  const pressedAt = new Map();
  // Caps Lock: the Aurora follows the PC. (Not on the way down: not every
  // browser has the new state by then.)
  const seeCaps = (e) => { if (e.getModifierState) caps.see(e.getModifierState('CapsLock')); };
  window.addEventListener('mousemove', seeCaps);
  window.addEventListener('mousedown', seeCaps);
  window.addEventListener('keyup', seeCaps);
  window.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]')) return;   // the keys are for the list
    if (e.code === 'CapsLock') return;
    seeCaps(e);
    if (isTyping(e) || e.metaKey) return;
    // In BASIC, Ctrl+V and Ctrl+C are the PC's. Anywhere else they are keys of
    // the Aurora (Copperplate has its own); Ctrl+Shift+V always pastes.
    if (e.ctrlKey && !e.altKey && ((e.code === 'KeyV' && (e.shiftKey || Typist.ready(machine))) || (e.code === 'KeyC' && Typist.ready(machine)))) { machine.keyboard.releaseAll(); return; }
    if (typist.busy) { if (e.code === 'Escape') typist.stop(machine); if (Keyboard.MAP[e.code]) e.preventDefault(); return; }
    startAudio();
    if (e.repeat) { if (Keyboard.MAP[e.code] || machine.keyboard.down.has(e.code)) e.preventDefault(); return; }
    // PC layout: the character on the PC key, typed on the Aurora with or
    // without SHIFT as it needs. Not with CTRL or AURORA (Alt): those go by place.
    const pc = settings.keys === 'pc' && !e.ctrlKey && !e.altKey ? Keyboard.charFor(e, machine.capsLed) : null;
    const ok = pc ? machine.keyboard.pressAt(e.code, pc[0], pc[1], pc[2]) : machine.keyboard.press(e.code);
    if (ok) { pressedAt.set(e.code, performance.now()); e.preventDefault(); }
  });
  window.addEventListener('keyup', (e) => {
    if (!machine.keyboard.down.has(e.code)) return;
    e.preventDefault();
    const held = performance.now() - (pressedAt.get(e.code) ?? 0);
    const code = e.code;
    if (held >= 70) machine.keyboard.release(code);
    else setTimeout(() => machine.keyboard.release(code), 70 - held);
  });
  window.addEventListener('blur', () => { if (!typist.busy) machine.keyboard.releaseAll(); });

  // ---- a listing in, a listing out ----
  const listing = () => Typist.ready(machine) ? Typist.listing(machine, machine.rom) : '';
  const elsewhere = (e) => isTyping(e) || document.querySelector('dialog[open]');
  window.addEventListener('paste', (e) => {
    const t = e.clipboardData && e.clipboardData.getData('text/plain');
    if (elsewhere(e) || !t) return;
    e.preventDefault(); typist.type(t);
  });
  window.addEventListener('copy', (e) => {
    if (elsewhere(e) || String(getSelection())) return;
    const t = listing(); if (!t) return;
    e.preventDefault(); e.clipboardData.setData('text/plain', t);
  });
  const box = $('text-box'), note = (s) => { $('text-note').textContent = s; };
  $('listing').addEventListener('click', (e) => {
    e.currentTarget.blur(); if (typist.busy) typist.stop(machine);
    box.value = listing(); $('text-new').checked = !!box.value; $('text-new').parentElement.hidden = !box.value;
    note(box.value ? 'This is the program in the Aurora. Change it, or paste another over it.' : ''); $('text').showModal(); box.focus(); box.select();
  });
  $('text-type').addEventListener('click', () => {
    if (!box.value.trim()) { note('There is nothing to type yet.'); return; }
    startAudio(); const lost = typist.type(($('text-new').checked ? 'NEW\n' : '') + box.value);
    if (lost) { typist.stop(machine); note(lost + (lost === 1 ? ' character has' : ' characters have') + ' no key on the Aurora. They are gone from the listing now: look at it, and click again.'); box.value = Typist.clean(box.value).text; return; }
    $('text').close();
  });
  $('text-copy').addEventListener('click', async () => {
    box.select(); let done = false;
    try { await navigator.clipboard.writeText(box.value); done = true; } catch (err) { done = document.execCommand('copy'); }
    note(done ? 'Copied.' : 'This browser does not allow it. The text is selected: press Ctrl+C.');
  });
  $('text-close').addEventListener('click', () => $('text').close());

  // ---- controls ----
  function power() {
    typist.stop(machine);
    machine = new Aurora(basicSocket(), { revision: settings.revision, cartridge: cartridge(), device: device(), printer: socket(), pen: penSocket(), tape });
  }
  const resetBtn = $('reset');
  const pressReset = (e) => { e.preventDefault(); typist.stop(machine); startAudio(); machine.pressReset(); resetBtn.classList.add('down'); };
  const releaseReset = () => { machine.releaseReset(); resetBtn.classList.remove('down'); };
  resetBtn.addEventListener('mousedown', pressReset);
  resetBtn.addEventListener('touchstart', pressReset);
  window.addEventListener('mouseup', releaseReset);
  window.addEventListener('touchend', releaseReset);

  $('power').addEventListener('click', (e) => { startAudio(); power(); e.currentTarget.blur(); });

  function applyVideo() {
    document.body.dataset.video = settings.video;
    $('video').textContent = settings.video === 'rf' ? 'TV (RF)' : 'Monitor (RGB)';
  }
  $('video').addEventListener('click', (e) => {
    settings.video = settings.video === 'rf' ? 'rgb' : 'rf';
    save(); applyVideo(); e.currentTarget.blur();
  });

  // ---- the light pen: the mouse on the glass ----
  const glass = canvas.parentElement;
  const aim = (e) => { const r = canvas.getBoundingClientRect(); lp1.move((e.clientX - r.left) / r.width * Iris.WIDTH - 32, (e.clientY - r.top) / r.height * Iris.HEIGHT - 24); };
  function applyPen() { $('pen').textContent = 'Pen: ' + (settings.pen ? 'LP-1' : 'none'); glass.style.cursor = settings.pen ? 'crosshair' : ''; glass.style.touchAction = settings.pen ? 'none' : ''; }
  glass.addEventListener('pointermove', aim);
  glass.addEventListener('pointerdown', (e) => { if (!settings.pen) return; aim(e); if (lp1.seen) lp1.press(e.button === 2, true); glass.setPointerCapture(e.pointerId); e.preventDefault(); });
  for (const t of ['pointerup', 'pointercancel']) glass.addEventListener(t, (e) => { if (t === 'pointercancel') { lp1.press(false, false); lp1.press(true, false); } else lp1.press(e.button === 2, false); });
  glass.addEventListener('contextmenu', (e) => { if (settings.pen) e.preventDefault(); });
  $('pen').addEventListener('click', (e) => { settings.pen = !settings.pen; lp1.lift(); machine.pen = penSocket(); save(); applyPen(); e.currentTarget.blur(); });
  applyPen();

  function applyRevision() { $('revision').textContent = 'IRIS rev ' + settings.revision; }
  $('revision').addEventListener('click', (e) => {
    settings.revision = settings.revision === 2 ? 1 : 2;
    machine.iris.revision = settings.revision;
    save(); applyRevision(); e.currentTarget.blur();
  });

  function applyKeys() {
    $('keys').textContent = settings.keys === 'pc' ? 'Keys: PC' : 'Keys: Aurora';
    $('keys').title = settings.keys === 'pc'
      ? 'PC layout: every key types what is printed on it (` gives £). Click for the Aurora\'s own British layout.'
      : 'Aurora layout: every key sits where it is on the Aurora (SHIFT+2 is ", SHIFT+3 is £). Click for the PC layout.';
  }
  $('keys').addEventListener('click', () => {
    settings.keys = settings.keys === 'pc' ? 'aurora' : 'pc';
    machine.keyboard.releaseAll(); applyKeys(); save();
  });
  applyKeys();
  function applySound() { $('sound').textContent = settings.sound ? 'Sound on' : 'Sound off'; }
  $('sound').addEventListener('click', (e) => {
    settings.sound = !settings.sound;
    if (settings.sound) startAudio();
    save(); applySound(); e.currentTarget.blur();
  });

  // A cartridge goes in with the power off, as the manual says in bold.
  function applyCart() { $('cart').textContent = `Slot: ${inSlot()[1]} \u25be`; }
  const inSlot = () => CARTS.find((c) => c[0] === settings.cart) || CARTS[0];
  $('cart').addEventListener('click', () => {
    const list = $('slot-list');
    list.textContent = '';
    for (const c of CARTS) {
      const b = document.createElement('button'), now = c === inSlot();
      for (const [tag, cls, text] of [['b', '', c[1]], ['small', '', now ? 'in the slot now' : ''], ['small', 'text', c[2]]]) {
        const el = document.createElement(tag); el.className = cls; el.textContent = text; b.append(el);
      }
      if (now) { b.className = 'now'; b.autofocus = true; b.setAttribute('aria-current', 'true'); }
      b.addEventListener('click', () => {
        $('slot').close();
        if (now) return;   // nothing changes, so the power stays on
        settings.cart = c[0];
        save(); applyCart(); applyDrive(); startAudio(); power();
      });
      list.append(b);
    }
    $('slot').showModal();
  });
  // The manual lies next to emu/, on a web server and on the disk alike.
  const BOOKS = [
    'The machine',
    ['quickstart', 'Quick start', 'A game in one minute, from disc or tape'],
    ['history', 'The history', 'Who made it, and why it came too late'],
    ['fathers-computer', 'My Father\'s Computer', 'The whole story, by somebody who was allowed to dust it'],
    ['people', 'The people', 'Nineteen of them, drawn by Kevin'],
    ['magazine', 'The Spare Room, No. 7', 'A magazine of 1984: an interview, a verdict, and the advertisements'],
    ['magazine8', 'The Spare Room, No. 8', 'December 1984: the hedgehog, to type in yourself'],
    ['northernlight', 'The Northern Light, No. 1', 'The paper of the Aurora User Group, 1987'],
    ['volume1', 'Volume 1: First Light', 'Setting up, the keyboard, cassettes, and BASIC from the beginning'],
    ['volume2', 'Volume 2: Under the Bonnet', 'Machine code with Forge, a whole game, and all the tables'],
    ['fd1', 'The FD-1', 'The disc drive'],
    ['dp1', 'The DP-1', 'The dot printer, and how to print from BASIC'],
    ['sc1', 'The SC-1', 'The service cartridge, the test card and the tests'],
    'Programs by Albion Micro',
    ['studio', 'Aurora Studio', 'Drawing, with the keys or the light pen'],
    ['backoffice', 'Back Office', 'Ledger, Copperplate, Pigeonhole and Wallchart'],
    ['forge', 'Forge', 'The editor, the assembler and the monitor'],
    ['blaise', 'Blaise', 'Pascal'],
    ['formby', 'Formby', 'Fortran'],
    ['basicode', 'BASICODE', 'Programs out of the wireless'],
    ['borealis', 'Borealis', 'The game in the box'],
    ['spaceattack', 'Space Attack!', 'Fifty-five of them, and they are in a hurry'],
    ['albyman', 'Albyman', 'He only wanted his tea'],
    ['bluejax', 'Blue Jax', 'One biplane. One colour'],
    ['xversion', 'X-Version', 'Eat every pod'],
    ['astroman', 'Astroman', 'Some assembly required'],
    ['demo', 'The demonstration', 'For the shop window'],
    ['kaleido', 'Kaleidoscope', 'Colours for a quiet evening'],
    'Programs by Manchester Magic',
    ['bandstand', 'Bandstand', 'The music program'],
    ['hopit', 'Hop It!', 'Five frogs. One road. No hurry'],
    ['chipshop', 'Chip Shop Panic', 'And one with vinegar, love'],
    ['shipcanal', 'Ship Canal', 'She does not stop, love'],
    'Programs by Loose Ends',
    ['nightshift', 'Night Shift', 'On duty until six o\'clock'],
    'Programs by Halliwell & Daughter',
    ['underglass', 'Under Glass', 'What lifts you is what they drink'],
    'A program by Golden Mile Software',
    ['ninetables', 'Nine Tables', 'It is only paper money, love'],
    'A program by Two Pint Software',
    ['lockin', 'Lock-In', 'Last orders were hours ago'],
    'A program by Wet Weekend',
    ['overdrive', 'Invader Overdrive', 'They come in peace. (They don\'t)'],
    'A program by Mark Doyle',
    ['lastone', 'The Last One Out', 'An adventure in Albion Works'],
    'A program by Keith Openshaw, aged 14',
    ['andnow', 'And Now?', 'I have made a game!'],
  ];
  for (const book of BOOKS) {
    if (typeof book === 'string') { const h = document.createElement('h3'); h.textContent = book; $('books-list').append(h); continue; }
    const [file, name, text] = book;
    const b = document.createElement('button');
    for (const [tag, cls, t] of [['b', '', name], ['small', '', ''], ['small', 'text', text]]) {
      const el = document.createElement(tag); el.className = cls; el.textContent = t; b.append(el);
    }
    b.addEventListener('click', () => { $('books').close(); window.open(`../manual/${file}.html`, 'aurora-' + file); });
    $('books-list').append(b);
  }
  $('manual').addEventListener('click', () => $('books').showModal());
  $('books-close').addEventListener('click', () => $('books').close());
  $('d-manual').addEventListener('click', (e) => { window.open('../manual/fd1.html', 'aurora-fd1'); e.currentTarget.blur(); });
  $('slot-close').addEventListener('click', () => $('slot').close());
  for (const [menu, button] of [['slot', 'cart'], ['books', 'manual']]) {
    $(menu).addEventListener('click', (e) => { if (e.target === $(menu)) $(menu).close(); });
    $(menu).addEventListener('close', () => $(button).blur());   // or SPACE would open it again
    $(menu).addEventListener('keydown', (e) => {
      const step = { ArrowDown: 1, ArrowUp: -1 }[e.key], all = [...$(menu + '-list').querySelectorAll('button')];
      if (!step) return;
      e.preventDefault();
      all[(all.indexOf(document.activeElement) + step + all.length) % all.length].focus();
    });
  }

  // ---- the cassette recorder ----
  const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  let shown = '';
  function showTape() {
    const total = tape.seconds(tape.pulses.length);
    const what = tape.state === 'record' ? 'REC ' : tape.state === 'play' ? 'PLAY' : 'STOP';
    const wait = tape.state !== 'stop' && !tape.motor ? ' (motor off)' : '';
    const text = tape.pulses.length || tape.state === 'record'
      ? `${what} ${mmss(tape.seconds())} / ${mmss(total)}${wait}` : `empty${tape.state !== 'stop' ? ' ' + what : ''}`;
    if (text !== shown) { $('t-window').textContent = shown = text; }
    if (!tape.running) keepTape();   // a SAVE has just finished
    $('t-play').classList.toggle('on', tape.state !== 'stop');
    $('t-rec').classList.toggle('on', tape.state === 'record');
  }
  function keepTape() {
    if (!tape.changed) return;
    tape.changed = false;
    try {
      const atb = tape.toATB();
      let bin = '';
      for (let i = 0; i < atb.length; i++) bin += String.fromCharCode(atb[i]);
      localStorage.setItem('aurora.tape', btoa(bin));
    } catch (e) { /* too big for the browser's storage: it stays until the page closes */ }
  }
  const deckButton = (id, fn) => $(id).addEventListener('click', (e) => { startAudio(); fn(); showTape(); e.currentTarget.blur(); });
  deckButton('t-play', () => tape.play());
  deckButton('t-rec', () => tape.record());
  deckButton('t-stop', () => { tape.stop(); keepTape(); });
  deckButton('t-rew', () => { tape.rewind(); keepTape(); });
  deckButton('t-eject', () => { tape.eject(); localStorage.removeItem('aurora.tape'); });
  deckButton('t-insert', () => $('t-file').click());
  function applyFast() { $('t-fast').textContent = settings.fastTape ? 'Fast loading' : 'Real speed'; }
  deckButton('t-fast', () => { settings.fastTape = !settings.fastTape; save(); applyFast(); });
  $('t-file').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const data = new Uint8Array(await f.arrayBuffer());
    try {
      if (/\.wav$/i.test(f.name)) tape.loadWAV(data);
      else if (/\.(mp3|ogg|oga|flac|m4a|aac)$/i.test(f.name)) {   // a recording, of the radio perhaps
        const rate = 44100, all = await new OfflineAudioContext(1, 1, rate).decodeAudioData(data.buffer), x = new Float32Array(all.length);
        for (let c = 0; c < all.numberOfChannels; c++) { const y = all.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] += y[i] / all.numberOfChannels; }
        tape.loadSamples(x, rate);
      } else tape.loadATB(data);
      tape.changed = true;
      keepTape();
    } catch (err) { alert('That tape will not play: ' + err.message); }
    showTape();
  });

  // ---- the disk drive ----
  let discShown = '', keepTimer = 0;
  function showDrive() {
    const text = !drive.disc ? 'no disc' : `${labelOf(drive.disc)}, track ${String(drive.head).padStart(2, '0')}`;
    if (text !== discShown) $('d-window').textContent = discShown = text;
    $('d-led').classList.toggle('on', drive.motor && !!machine.device);
    if (drive.disc && drive.disc.changed && !drive.motor) keepDisc();
  }
  function labelOf(d) {
    const t = d.tracks[0];
    if (!t || String.fromCharCode(...t.subarray(0, 4)) !== 'AUFD') return 'not formatted';
    return String.fromCharCode(...t.subarray(8, 20)).trim();
  }
  function keepDisc() {
    clearTimeout(keepTimer);
    if (!drive.disc) { localStorage.removeItem('aurora.disc'); return; }
    drive.disc.changed = false;
    localStorage.setItem('aurora.disc.own', drive.touched ? '1' : '0');
    try { localStorage.setItem('aurora.disc', b64(drive.disc.toAFD())); $('d-window').title = ''; } catch (e) {
      $('d-window').title = 'This disc is too full for the browser to remember. Use Save .AFD to keep it.';
      $('d-window').textContent = discShown = 'Save .AFD to keep it!';
    }
  }
  function applyDrive() {
    $('drive').hidden = settings.cart !== 'fd1';
    $('d-protect').textContent = drive.disc && drive.disc.protect ? 'Protected' : 'Can write';
    $('d-protect').disabled = $('d-eject').disabled = $('d-save').disabled = !drive.disc;
  }
  function putIn(disc) { drive.insert(disc); keepDisc(); applyDrive(); showDrive(); }
  const driveButton = (id, fn) => $(id).addEventListener('click', (e) => { startAudio(); fn(); applyDrive(); showDrive(); e.currentTarget.blur(); });
  driveButton('d-insert', () => $('d-file').click());
  driveButton('d-new', () => { if (sure('A new disc goes in')) putIn(new FD1.Disc()); });
  driveButton('d-eject', () => { if (sure('The disc comes out')) { drive.eject(); keepDisc(); } });
  driveButton('d-protect', () => { drive.disc.protect = !drive.disc.protect; keepDisc(); });
  driveButton('d-save', () => {
    const n = labelOf(drive.disc).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'aurora-disc';
    download(drive.disc.toAFD(), n + '.afd', 'application/octet-stream'); drive.touched = false;
  });
  // Work of your own on the disc? Then ask first: it is nowhere else.
  function sure(what) { const ok = !drive.touched || confirm(what + ', and what you saved on this disc is gone. Save .AFD keeps a copy. Go on?'); if (ok) drive.touched = false; return ok; }
  $('d-file').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try { const d = FD1.Disc.fromAFD(new Uint8Array(await f.arrayBuffer())); if (sure('Another disc goes in')) putIn(d); } catch (err) { alert('That disc cannot be read: ' + err.message); }
  });

  // ---- the printer ----
  let printShown = '', looking = true, atPage = 0;
  function showPrinter() {
    if (!settings.printer) return;
    const line = Math.floor(dp1.paper % Printer.PAGE / 12) + 1, text = `${dp1.idle ? 'ready' : 'printing'}, page ${dp1.page}, line ${line}`;
    $('p-led').classList.toggle('on', !dp1.idle);
    if (text === printShown) return;
    $('p-window').textContent = printShown = text;
    if (!looking || dp1.idle && atPage === dp1.paper) return;
    atPage = dp1.paper;                              // keep the line that is being printed in sight
    const page = paper.page(dp1.page - 1), box = $('paper');
    if (page) box.scrollTop = page.offsetTop - box.offsetTop + page.offsetHeight * (dp1.paper % Printer.PAGE + 40) / Printer.PAGE - box.clientHeight;
  }
  function applyPrinter() {
    $('printer').textContent = 'Printer: ' + (settings.printer ? 'DP-1' : 'none');
    $('dp1').hidden = !settings.printer;
    document.body.classList.toggle('paper-out', settings.printer && looking);
    $('paper').hidden = !looking; $('p-look').textContent = looking ? 'Hide paper' : 'Show paper';
  }
  const printerButton = (id, fn) => $(id).addEventListener('click', (e) => { startAudio(); fn(); applyPrinter(); printShown = ''; showPrinter(); e.currentTarget.blur(); });
  const send = (s) => { for (const c of s) dp1.put(c.charCodeAt(0), machine.clock()); };
  printerButton('printer', () => {
    settings.printer = !settings.printer; save();
    machine.printer = socket();
    if (machine.printer) { dp1.powerOn(); dp1.last = machine.clock(); }
  });
  printerButton('p-test', () => {
    const all = String.fromCharCode(...Array.from({ length: 95 }, (_, i) => i + 32));
    send('\x1b@\x0eALBION DP-1\x14\r\n\n' + all.slice(0, 80) + '\r\n' + all.slice(80) + '\r\n\x1bE' + 'bold ' + '\x1bF\x1b-1underlined\x1b-0 \x0fsmall, 132 letters on a line\x12 \x0ewide\x14\r\n\n');
  });
  printerButton('p-form', () => send('\f'));
  printerButton('p-look', () => { looking = !looking; });
  printerButton('p-save', () => paper.picture(dp1.page - 1).toBlob((b) => download(b, 'dp1-paper.png', 'image/png')));
  printerButton('p-tear', () => {
    if (paper.used && !confirm('The paper goes in the bin. Save .PNG keeps a copy. Go on?')) return;
    dp1.powerOn(); dp1.paper = 0; paper.clear(0);
  });

  // ---- the shelf: the tapes and discs in the folders beside the emulator ----
  // A page straight from the disk may not fetch them; then they come as
  // scripts from shelf/ (made by tools/shelf.js).
  const fromDisk = (name) => new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = `shelf/${name.replace('/', '-')}.js?t=${Date.now()}`;
    s.onload = () => {
      const text = (window.AURORA_SHELF || {})[name];
      s.remove();
      if (!text) { reject(new Error(name + ' is empty')); return; }
      delete window.AURORA_SHELF[name];
      resolve(new Response(Uint8Array.from(atob(text), (c) => c.charCodeAt(0))));
    };
    s.onerror = () => { s.remove(); reject(new Error(name + ' is not there')); };
    document.head.append(s);
  });
  const get = async (name) => {
    if (location.protocol === 'file:') return fromDisk(name);
    const r = await fetch('../' + name, { cache: 'no-cache' });
    if (!r.ok) throw new Error(`${name}: ${r.status}`);
    return r;
  };
  async function openShelf(what) {
    $('shelf-title').textContent = what.toUpperCase();
    const list = $('shelf-list');
    list.textContent = 'One moment...';
    $('shelf').showModal();
    try {
      const tapes = await (await get(`${what}/${what}.json`)).json();
      list.textContent = '';
      for (const t of tapes) {
        const b = document.createElement('button');
        const add = (tag, text, cls = '') => { const e = document.createElement(tag); e.textContent = text; e.className = cls; b.append(e); };
        add('b', t.name); add('small', `${t.by}, ${t.year}`); add('small', t.text, 'text');
        if (t.by === 'Manchester Magic') b.className = 'magic';
        b.addEventListener('click', () => (what === 'discs' ? discFromShelf : fromShelf)(t));
        list.append(b);
      }
    } catch (e) {
      list.textContent = location.protocol === 'file:'
        ? 'The folder emu/shelf is not there. Use Insert... for a file of your own.'
        : 'There is nothing to be found on this web server (' + what + '/' + what + '.json).';
    }
  }
  // Into the recorder and Play down: LOAD "" does the rest. A web server that
  // does not know .atb gives the .wav.
  async function fromShelf(t) {
    try {
      const bytes = async (ext) => new Uint8Array(await (await get('tapes/' + t.file + ext)).arrayBuffer());
      try { tape.loadATB(await bytes('.atb')); } catch (e) { tape.loadWAV(await bytes('.wav')); }
      tape.changed = true;
      keepTape();
      tape.play();
      $('shelf').close();
    } catch (e) { $('shelf-list').textContent = `"${t.name}" will not come off the shelf: ${e.message}`; }
    showTape();
  }
  async function discFromShelf(t) {
    try {
      const d = FD1.Disc.fromAFD(new Uint8Array(await (await get(`discs/${t.file}.afd`)).arrayBuffer()));
      if (!sure('Another disc goes in')) return;
      putIn(d);
      $('shelf').close();
    } catch (e) { $('shelf-list').textContent = `"${t.name}" will not come off the shelf: ${e.message}`; }
  }
  deckButton('t-shelf', () => openShelf('tapes'));
  driveButton('d-shelf', () => openShelf('discs'));
  $('shelf-close').addEventListener('click', () => $('shelf').close());

  function download(data, name, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  deckButton('t-save', () => { tape.stop(); download(tape.toATB(), 'aurora-tape.atb', 'application/octet-stream'); });
  deckButton('t-wav', () => { tape.stop(); download(tape.toWAV(), 'aurora-tape.wav', 'audio/wav'); });

  document.addEventListener('click', startAudio, { once: true });
  applyVideo(); applyRevision(); applySound(); applyCart(); applyFast(); showTape(); applyDrive(); showDrive(); applyPrinter();

  // for testing from the console
  window.aurora = { get machine() { return machine; }, tape, drive, pause(v = true) { paused = v; } };
})();
