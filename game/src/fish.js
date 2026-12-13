// Sunset Pier — fish: spawning, swimming, approaching the bobber, biting,
// fighting on the line, and fleeing. A fish is plain data; this module owns
// how it moves and how a catch is valued.

import { SPECIES, VIEW_W, WATER_Y, VIEW_H, clamp } from './config.js';

export function makeFish(rng, state) {
  const species = rng.weighted(SPECIES);
  const depthBand = species.depth;
  const depthFrac = rng.range(depthBand[0], depthBand[1]);
  const kg = rng.range(species.minKg, species.maxKg);
  return {
    species,
    x: rng.range(120, VIEW_W - 60),
    y: WATER_Y + 40 + depthFrac * (VIEW_H - WATER_Y - 90),
    dir: rng.next() < 0.5 ? -1 : 1,
    speed: rng.range(14, 42) * (species.fight * 0.6 + 0.6),
    kg,
    value: Math.max(1, Math.round(kg * species.perKg)),
    size: 14 + kg * 9,
    wobble: rng.range(0, Math.PI * 2),
    mode: 'swim', // swim | approach | nibble | hooked | flee
    biteAt: 0,
    pull: 0, // current pull strength while hooked, 0..1
    pullDir: 1,
  };
}

export function spawnInitialFish(state) {
  state.fishes = [];
  for (let i = 0; i < 7; i++) state.fishes.push(makeFish(state.rng, state));
}

export function topUpFish(state) {
  while (state.fishes.length < 7) state.fishes.push(makeFish(state.rng, state));
}

// One frame of fish movement. `cast` is the current cast (or null).
export function updateFish(state, fish, dt) {
  const cast = state.cast;
  fish.wobble += dt * 6;

  if (fish.mode === 'hooked') {
    // The hooked fish thrashes side to side and dives; its pull oscillates.
    fish.pullDir = fish.pullDir * 0.985 + (state.rng.next() - 0.5) * 0.12;
    fish.pull = clamp(0.35 + Math.sin(fish.wobble * 0.7) * 0.3 + fish.pullDir, 0.05, 1);
    fish.x += fish.pullDir * 90 * fish.species.fight * dt;
    fish.y += Math.sin(fish.wobble) * 26 * dt;
    fish.x = clamp(fish.x, 90, VIEW_W - 40);
    fish.y = clamp(fish.y, WATER_Y + 26, VIEW_H - 30);
    fish.dir = fish.pullDir >= 0 ? 1 : -1;
    return;
  }

  if (fish.mode === 'flee') {
    fish.x += fish.dir * 260 * dt;
    fish.y -= 30 * dt;
    return;
  }

  if (cast && cast.state === 'waiting' && fish.mode === 'swim') {
    // A waiting bobber attracts nearby fish; bait widens the radius.
    const attract = 230 + state.shop.bait * 60;
    const dx = cast.x - fish.x;
    const dy = (cast.y + 14) - fish.y;
    const dist = Math.hypot(dx, dy);
    if (dist < attract && state.rng.next() < dt * (0.9 + state.shop.bait * 0.35)) {
      fish.mode = 'approach';
    }
  }

  if (fish.mode === 'approach') {
    if (!cast || cast.state !== 'waiting') { fish.mode = 'swim'; return; }
    const dx = cast.x - fish.x;
    const dy = (cast.y + 12) - fish.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 26) {
      fish.mode = 'nibble';
      // Bite delay shrinks with better bait; a nibble always ends in a bite.
      fish.biteAt = state.time + 0.9 + state.rng.next() * (2.2 - state.shop.bait * 0.4);
      return;
    }
    const sp = 70 + state.shop.bait * 12;
    fish.x += (dx / dist) * sp * dt;
    fish.y += (dy / dist) * sp * dt;
    fish.dir = dx >= 0 ? 1 : -1;
    return;
  }

  if (fish.mode === 'nibble') {
    if (!cast || cast.state !== 'waiting') { fish.mode = 'swim'; return; }
    // Circle the bobber, then bite.
    const a = state.time * 2.4 + fish.wobble;
    fish.x = cast.x + Math.cos(a) * 22;
    fish.y = cast.y + 12 + Math.sin(a) * 8;
    if (state.time >= fish.biteAt) {
      fish.mode = 'swim';
      if (cast.state === 'waiting') startBite(state, fish);
    }
    return;
  }

  // Idle swimming: wander, turn at the edges, bob gently.
  fish.x += fish.dir * fish.speed * dt;
  fish.y += Math.sin(fish.wobble) * 8 * dt;
  if (fish.x < 80) { fish.x = 80; fish.dir = 1; }
  if (fish.x > VIEW_W - 40) { fish.x = VIEW_W - 40; fish.dir = -1; }
  if (state.rng.next() < dt * 0.12) fish.dir *= -1;
}

function startBite(state, fish) {
  const cast = state.cast;
  if (!cast) return;
  cast.state = 'bite';
  cast.fish = fish;
  cast.biteUntil = state.time + 2.2;
  state.sfx.bite();
  addSplash(state, cast.x, WATER_Y, 10);
}

export function addSplash(state, x, y, n) {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x, y, vx: state.rng.range(-70, 70), vy: state.rng.range(-190, -40),
      life: state.rng.range(0.3, 0.7), max: 0.7, size: state.rng.range(2, 5),
    });
  }
}
