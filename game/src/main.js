// Sunset Pier — game state, input, and the update loop. One canvas, one
// requestAnimationFrame loop, no network requests, keyboard + mouse.

import { VIEW_W, VIEW_H, WATER_Y, PIER_Y, DAY_LENGTH, clamp } from './config.js';
import { makeRng } from './random.js';
import { SoundFX } from './audio.js';
import { makeFish, spawnInitialFish, updateFish, topUpFish, addSplash } from './fish.js';
import { logCatch, buyItem, shopItems } from './shop.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || (Date.now() % 2147483647));
const shotName = params.get('shot');

export function newState() {
  const rng = makeRng(seed);
  const state = {
    rng,
    sfx: new SoundFX(),
    time: 0, // animation clock (never resets)
    elapsed: 0, // day clock: 0..DAY_LENGTH
    phase: 'title', // title | play | shop | dayend
    coins: 0,
    catches: [],
    catchCount: 0,
    totalWeight: 0,
    totalValue: 0,
    anglerX: 150,
    cast: null,
    fishes: [],
    particles: [],
    clouds: Array.from({ length: 5 }, (_, i) => ({
      x: rng.range(0, VIEW_W), y: rng.range(36, 150), s: rng.range(0.7, 1.4), speed: rng.range(4, 10),
    })),
    trees: Array.from({ length: 9 }, (_, i) => ({
      x: 60 + i * 140 + rng.range(-20, 20), y: WATER_Y - rng.range(2, 14),
    })),
    shop: { bait: 0, line: 0, reel: 0, sonar: false, lure: 0 },
    banner: null,
    hint: 'Click the water to cast your line',
    buttons: {},
    hoverBtn: null,
    keys: {},
    mouseDown: false,
    mouseX: 0,
    mouseY: 0,
    shotMode: false,
  };
  spawnInitialFish(state);
  return state;
}

let state = newState();
window.__game = state; // for play-testing from the console / automation

if (shotName) {
  applyShot(state, shotName, seed);
  state.shotMode = true;
}

function showBanner(title, sub) {
  state.banner = { title, sub, at: state.time };
}

function startCast(targetX) {
  const x = clamp(targetX, 120, VIEW_W - 30);
  state.cast = {
    state: 'flying', x, y: PIER_Y - 60,
    fromX: state.anglerX + 52, fromY: PIER_Y - 88,
    t: 0, fish: null, tension: 0.25, distance: 60, biteUntil: 0,
  };
  state.sfx.cast();
  state.hint = '';
}

function finishCast() {
  state.cast = null;
}

function hookFish() {
  const cast = state.cast;
  if (!cast || cast.state !== 'bite' || !cast.fish) return;
  const fish = cast.fish;
  fish.mode = 'hooked';
  cast.state = 'hooked';
  cast.distance = 55 + fish.species.fight * 12;
  cast.tension = 0.3;
  state.sfx.splash();
  addSplash(state, cast.x, WATER_Y, 12);
  state.hint = 'It is on! HOLD mouse / SPACE to reel — ease off before the line snaps!';
}

function landFish() {
  const cast = state.cast;
  const fish = cast.fish;
  state.fishes = state.fishes.filter((f) => f !== fish);
  logCatch(state, fish);
  state.sfx.catchChime();
  setTimeout(() => state.sfx.coin(), 250);
  addSplash(state, cast.x, WATER_Y, 16);
  showBanner(`Caught a ${fish.species.name}!`, `${fish.kg.toFixed(1)} kg — worth $${fish.value}  •  ${state.catchCount} fish today`);
  topUpFish(state);
  finishCast();
  state.hint = 'Nice catch! Cast again, or press B for the tackle shop.';
}

function loseFish(why) {
  const cast = state.cast;
  if (cast && cast.fish) {
    cast.fish.mode = 'flee';
    setTimeout(() => {
      state.fishes = state.fishes.filter((f) => f !== cast.fish);
      topUpFish(state);
    }, 1200);
  }
  if (why === 'snap') {
    state.sfx.snap();
    showBanner('The line snapped!', 'A stronger line from the shop would have held it.');
  } else if (why === 'escape') {
    showBanner('It got away…', 'It swam too far out. Reel sooner next time.');
  } else {
    showBanner('Too slow!', 'The fish stole the bait and swam off.');
  }
  finishCast();
}

function update(dt) {
  state.time += dt;
  if (state.banner && state.time - state.banner.at > 3) state.banner = null;

  // Particles always animate.
  for (const pt of state.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 420 * dt;
    pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);

  if (state.phase !== 'play') return;

  state.elapsed += dt;
  if (state.elapsed >= DAY_LENGTH) {
    state.elapsed = DAY_LENGTH;
    state.phase = 'dayend';
    state.cast = null;
    state.sfx.catchChime();
    return;
  }

  // Move along the pier.
  if (state.keys['ArrowLeft'] || state.keys['KeyA']) state.anglerX = clamp(state.anglerX - 170 * dt, 60, 300);
  if (state.keys['ArrowRight'] || state.keys['KeyD']) state.anglerX = clamp(state.anglerX + 170 * dt, 60, 300);

  // Cast flight.
  const cast = state.cast;
  if (cast && cast.state === 'flying') {
    cast.t += dt / 0.55;
    const t = Math.min(1, cast.t);
    cast.x = cast.fromX + (cast.x - cast.fromX) * t;
    cast.y = cast.fromY + (WATER_Y + 2 - cast.fromY) * t - Math.sin(t * Math.PI) * 90;
    if (t >= 1) {
      cast.state = 'waiting';
      cast.y = WATER_Y + 2;
      state.sfx.plip();
      addSplash(state, cast.x, WATER_Y, 8);
    }
  }

  // Missed bite window.
  if (cast && cast.state === 'bite' && state.time > cast.biteUntil) {
    loseFish('slow');
  }

  // Reeling.
  if (cast && cast.state === 'hooked') {
    const reeling = state.mouseDown || state.keys['Space'];
    const fish = cast.fish;
    const reelRate = 16 + state.shop.reel * 7;
    const snapCap = 1 + state.shop.line * 0.35;
    if (reeling) {
      cast.distance -= reelRate * dt;
      cast.tension += fish.pull * 0.45 * dt;
      if (Math.random() < dt * 8) state.sfx.reelTick();
    } else {
      cast.tension -= 0.6 * dt;
      cast.distance += fish.pull * 6 * dt;
    }
    cast.tension = clamp(cast.tension, 0, 1.2);
    if (cast.tension >= snapCap) { loseFish('snap'); return; }
    if (cast.distance >= 120) { loseFish('escape'); return; }
    if (cast.distance <= 0) { landFish(); return; }
  }

  for (const fish of [...state.fishes]) updateFish(state, fish, dt);
  state.fishes = state.fishes.filter((f) => f.x > -80 && f.x < VIEW_W + 80);
  topUpFish(state);
}

// ---- input ----

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (VIEW_W / r.width), y: (e.clientY - r.top) * (VIEW_H / r.height) };
}

function buttonAt(x, y) {
  for (const [id, b] of Object.entries(state.buttons)) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return id;
  }
  return null;
}

canvas.addEventListener('mousemove', (e) => {
  const p = canvasPos(e);
  state.mouseX = p.x;
  state.mouseY = p.y;
  state.hoverBtn = buttonAt(p.x, p.y);
});

canvas.addEventListener('mousedown', (e) => {
  state.sfx.ensure();
  const p = canvasPos(e);
  state.mouseDown = true;
  const btn = buttonAt(p.x, p.y);
  if (btn) { handleButton(btn, p); return; }
  if (state.phase === 'title') { state.phase = 'play'; state.hint = 'Click the water to cast your line'; return; }
  if (state.phase === 'dayend') return;
  if (state.phase === 'shop') { state.phase = 'play'; return; }
  pressAction(p);
});

window.addEventListener('mouseup', () => { state.mouseDown = false; });

function handleButton(id, p) {
  if (id === 'shopBtn') { state.phase = 'shop'; return; }
  if (id === 'soundBtn') { state.sfx.toggleMute(); return; }
  if (id === 'shopClose') {
    // Clicking the dimmed area around the panel closes the shop.
    const panel = state.buttons.shopClose;
    if (panel && panel.panel && (p.x < panel.x || p.x > panel.x + panel.w || p.y < panel.y || p.y > panel.y + panel.h)) {
      state.phase = 'play';
    }
    return;
  }
  if (id.startsWith('buy_')) {
    const item = shopItems().find((it) => 'buy_' + it.id === id);
    if (item) {
      const res = buyItem(state, item);
      showBanner(res.ok ? 'Bought!' : 'Cannot buy', res.why);
      if (!res.ok) state.sfx.denied();
    }
  }
}

function pressAction(p) {
  if (state.phase !== 'play') return;
  const cast = state.cast;
  if (!cast) {
    if (p.y > WATER_Y - 10) startCast(p.x);
    else state.hint = 'Aim at the water — click below the surface line.';
    return;
  }
  if (cast.state === 'bite') hookFish();
  // While waiting or hooked, pressing does nothing extra (hold to reel).
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') e.preventDefault();
  if (e.repeat) return;
  state.keys[e.code] = true;
  state.sfx.ensure();
  if (e.code === 'KeyB' && (state.phase === 'play' || state.phase === 'shop')) {
    state.phase = state.phase === 'shop' ? 'play' : 'shop';
  }
  if (e.code === 'KeyM') state.sfx.toggleMute();
  if (e.code === 'KeyR' && state.phase === 'dayend') {
    const keepCoins = state.coins;
    state = newState();
    state.coins = keepCoins;
    state.phase = 'play';
    window.__game = state;
  }
  if (e.code === 'Space' || e.code === 'Enter') {
    if (state.phase === 'title') { state.phase = 'play'; return; }
    if (state.phase === 'dayend') return;
    if (state.phase === 'shop') return;
    const cast = state.cast;
    if (!cast) startCast(state.anglerX + 320);
    else if (cast.state === 'bite') hookFish();
  }
  if (e.code === 'Escape' && state.phase === 'shop') state.phase = 'play';
});

window.addEventListener('keyup', (e) => { state.keys[e.code] = false; });

// ---- loop ----

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.shotMode) update(dt);
  state.buttons = {};
  render(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
