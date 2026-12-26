// Plays And Now? from the tape: a robot that catches coins and runs from the
// black blocks. Usage: node tools/test-andnow.js [--part story|again|game] [--picture folder]
'use strict';
const fs = require('fs'), path = require('path');
const Aurora = require('../emu/js/aurora.js'), Tape = require('../emu/js/tape.js'), { picture } = require('./program.js');
const arg = (k) => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; };
const part = arg('--part'), pics = arg('--picture'); let good = 0, bad = 0;
const ok = (c, what, got) => { if (c) good++; else { bad++; console.log('FAIL ' + what, got === undefined ? '' : JSON.stringify(got)); } };
const rom = new Uint8Array(fs.readFileSync(path.join(__dirname, '..', 'rom', 'aurora.rom')));

class Game {
  constructor(seed) {
    const t = new Tape(); t.loadATB(fs.readFileSync(path.join(__dirname, '..', 'tapes', 'andnow.atb'))); this.m = new Aurora(rom, { tape: t }); this.said = []; this.last = ''; this.held = new Set(); this.shots = 0;
    this.run(200 + seed); t.play(); this.type('LOAD ""\n'); this.run(10); let g = 0; while (t.motor) { this.run(1); if (++g > 60000) throw new Error('LOAD does not end'); } this.run(10); this.type('RUN\n'); this.until(() => this.row(21).includes('PRESS SPACE'), 1500, 'the title');
  }
  run(n) { while (n--) this.m.runFrame(); }
  type(s) { const r = this.m.ram; for (const c of s) { r[0x4003 + r[0x4013]] = c === '\n' ? 13 : c.charCodeAt(0); r[0x4013] = (r[0x4013] + 1) & 15; this.run(6); } }
  until(f, max, what) { for (let i = 0; i < max; i++) { this.run(1); if (f()) return i; } this.shot('stuck'); throw new Error(what + ' never comes: ' + this.screen()); }
  // the tile map and the sprites as IRIS has them
  tile(x, y) { const i = this.m.iris, a = (i.regs[2] & 0x38) * 256 + (y * 32 + x) * 2; return i.vram[a & 0x3fff] | (i.vram[(a + 1) & 0x3fff] & 1) << 8; }
  row(y) { let s = ''; for (let x = 0; x < 32; x++) s += String.fromCharCode(this.tile(x, y)); return s.trim(); }
  screen() { return Array.from({ length: 24 }, (_, y) => this.row(y)).filter(Boolean).join('|').replace(/[^ -~|]/g, '.').slice(0, 300); }
  sprite(n) { const i = this.m.iris, a = (i.regs[4] & 0x7f) * 128 + n * 4, v = i.vram; return { y: v[a], x: v[a + 1], tile: v[a + 2] | (v[a + 3] & 1) << 8, on: v[a] < 0xc0 }; }
  keys(want) { const k = new Set(want); for (const x of this.held) if (!k.has(x)) this.m.keyboard.release(x); for (const x of k) if (!this.held.has(x)) this.m.keyboard.press(x); this.held = k; }
  shot(n) { if (pics) picture(this.m, path.join(pics, `an-${n}.png`)); }
  // one frame of a player who wants the coin, and does not want the black ones
  play() {
    const me = this.sprite(0), coin = this.sprite(2), foes = [this.sprite(1), this.sprite(3)].filter((f) => f.on && f.tile === 392);
    // the cheapest way over a grid of 21 by 10, where it costs a lot to come near a black one
    let best = []; if (coin.on) {
      const W = 21, H = 10, at = (p) => Math.max(0, Math.min(W - 1, Math.round((p.x - 4) / 11.6))) + W * Math.max(0, Math.min(H - 1, Math.round((p.y - 10) / 12)));
      const cost = Array.from({ length: W * H }, (_, i) => foes.reduce((c, f) => { const d = Math.max(Math.abs(4 + (i % W) * 11.6 - f.x), Math.abs(10 + Math.floor(i / W) * 12 - f.y)); return c + (d < 42 ? (42 - d) * 0.8 : 0); }, 1));
      const far = Array(W * H).fill(1e9), todo = new Set([at(coin)]); far[at(coin)] = 0;
      while (todo.size) { let i = -1; for (const j of todo) if (i < 0 || far[j] < far[i]) i = j; todo.delete(i); const x = i % W, y = Math.floor(i / W); for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const X = x + dx, Y = y + dy, j = Y * W + X; if (X < 0 || Y < 0 || X >= W || Y >= H || i === j) continue; const d = far[i] + cost[i] * (dx && dy ? 1.3 : 1); if (d < far[j] - 1e-9) { far[j] = d; todo.add(j); } } }
      const m = at(me), x = m % W, y = Math.floor(m / W); let to = m; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const X = x + dx, Y = y + dy, j = Y * W + X; if (X >= 0 && Y >= 0 && X < W && Y < H && far[j] + cost[j] < far[to] + cost[to]) to = j; }
      const goal = to === m ? coin : { x: 4 + (to % W) * 11.6, y: 10 + Math.floor(to / W) * 12 }; if (goal.x < me.x - 3) best.push('ArrowLeft'); if (goal.x > me.x + 3) best.push('ArrowRight'); if (goal.y < me.y - 3) best.push('ArrowUp'); if (goal.y > me.y + 3) best.push('ArrowDown');
    }
    this.keys(best); this.run(2); const said = this.row(18); if (/^[A-Z]+: .*[.?!]$/.test(said) && said !== this.last) { this.last = said; this.said.push(said); this.shot('say' + String(this.said.length).padStart(2, '0')); }
  }
  number(text) { const r = this.row(0), i = r.indexOf(text); return i < 0 ? -1 : +r.slice(i + text.length).match(/\d+/)?.[0]; }
  lives() { return [26, 28, 30].filter((x) => this.tile(x, 0) === 202).length; }
}
module.exports = { Game };
const guard = (n, f) => { if (part && part !== n) return; try { f(); } catch (e) { bad++; console.log(`FAIL ${n}: ${e.message}`); } };
const start = (g) => { g.run(30); g.keys(['Space']); g.run(12); g.keys([]); };
if (require.main === module) {
  // the whole story, from the block that does nothing to Dad's go
  for (const seed of [1, 2, 3]) guard('story' + seed, () => {
    const g = new Game(seed * 7); g.shot('title'); start(g); let f = 0, once = {}, lost = 0, l = 3; const see = (k, c) => { if (c && !once[k]) { once[k] = f; g.shot(k); } };
    while (!g.row(7).includes('I HAD MADE A GAME') && f < 26000) { g.play(); f += 2; const now = g.lives(); see('coin', g.sprite(2).on && f > 200); see('score', g.number('SCORE') > 20); see('awake', g.sprite(1).tile === 392); see('brother', g.sprite(3).on); if (once.awake && now < l) lost++; l = now; if (g.m.iris.regs[0] === 0) break; }
    ok(g.row(7).includes('I HAD MADE A GAME'), 'the story ends', g.screen()); const all = g.said.join('|');
    for (const t of ['DAD: AND NOW?', 'NOTHING. NOT YET.', 'HOW MANY HAS HE GOT?', 'IS THE SOUND OFF, LOVE?', 'NOT THAT LOUD, LOVE.', 'IS IT HARD?', 'BEHIND YOU!', 'YOUR TEA IS COLD.', 'CAN I HAVE A GO?', 'WHICH ONE AM I?', 'THE GREEN ONE.', 'BUDGE UP. MY TURN.']) ok(all.includes(t), 'they say ' + t);
    ok(once.coin < once.score && once.score < once.awake && once.awake < once.brother, 'it grows in the right order', once); console.log(`story ${seed}: ${(f / 50).toFixed(0)} s, ${lost} lives, asleep until ${(once.awake / 50).toFixed(0)} s`);
    g.keys([]); g.until(() => g.row(18).startsWith('LEVEL 1'), 900, 'your own go'); g.shot('go');
  });
  // the game after it, till all lives are gone, and the second title page
  for (const seed of [1, 2, 3]) guard('game' + seed, () => {
    const g = new Game(seed * 11); const m = g.m; let f = 0; start(g); g.run(30);
    // straight to the game: stop the program and call it by hand
    m.keyboard.press('Escape'); g.run(8); m.keyboard.release('Escape'); g.run(20); g.type('MODE 0\n'); g.type('10 REM\n'.replace('10 REM', '70 done%=-1') + 'RUN\n'); g.until(() => g.row(21).includes('PRESS SPACE'), 1500, 'the title'); start(g); g.until(() => g.row(18).startsWith('LEVEL 1'), 600, 'level 1');
    let top = 1, best = 0, loops = 0, last = g.sprite(0), moved = 0; while (!/BEST SCORE|TEA IS/.test(g.row(18)) && f < 24000) { g.play(); f += 2; top = Math.max(top, +(g.row(18).match(/LEVEL (\d+)/)?.[1] || 0)); if (top === 2 && f % 200 === 0) g.shot('level2'); }
    best = g.number('SCORE');   // (on the way a number may be half written)
    ok(g.lives() === 0 || f >= 24000, 'three lives and it is over', [g.lives(), f]); g.keys([]); if (f < 24000) { g.until(() => g.row(20).includes('SPACE: FROM'), 900, 'the second title'); g.run(60); g.shot('title2'); ok(g.row(0) === 'BEST ' + best, 'the best score', [g.row(0), best]); g.type('g'); g.until(() => g.row(18).startsWith('LEVEL 1'), 900, 'G starts the game'); }
    console.log(`game ${seed}: ${(f / 50).toFixed(0)} s, level ${top}, ${best} points`);
  });
  // how fast does it go?
  guard('speed', () => {
    const g = new Game(5); start(g); g.until(() => g.row(18).includes('STEER IT!'), 900, 'the room'); g.run(80); g.keys(['ArrowLeft']); g.run(100); g.keys(['ArrowRight']); const x = g.sprite(0).x; g.run(20); const v = (g.sprite(0).x - x) / 20; console.log(`steering: ${(v * 50).toFixed(0)} pixels a second`); ok(v >= 1.2, 'fast enough', v); g.run(100); ok(g.sprite(0).x <= 236, 'stays on the screen', g.sprite(0));
  });
  console.log(`${good} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
}
