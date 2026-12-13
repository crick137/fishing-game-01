// Sunset Pier — deterministic screenshot scenes, the same pattern the kit's
// starter uses (?shot=start&seed=1). Each scene is a real render of the
// game's own code with fixed state: no compositing, no borrowed images.

import { VIEW_W, WATER_Y } from './config.js';
import { makeFish } from './fish.js';
import { logCatch } from './shop.js';

// A small fixed set of believable earlier catches for the log.
function seedLog(state, entries) {
  for (const [name, kg, value] of entries) {
    logCatch(state, { species: { name }, kg, value });
  }
  // logCatch pays the coins; for staged scenes keep the coins as shown.
}

function placeFish(state, specs) {
  state.fishes = specs.map(([sx, sy, dir]) => {
    const f = makeFish(state.rng, state);
    f.x = sx; f.y = sy; f.dir = dir; f.mode = 'swim';
    return f;
  });
}

export function applyShot(state, name, seed) {
  state.phase = 'play';
  state.elapsed = 96; // mid-afternoon: golden light, sun low-ish
  state.time = 12;
  state.hint = '';

  if (name === 'start') {
    // Title screen over the lake, fish visible below the surface.
    state.phase = 'title';
    state.elapsed = 40;
    placeFish(state, [
      [420, 420, 1], [640, 500, -1], [900, 430, 1], [1050, 560, -1], [760, 600, 1],
    ]);
    return;
  }

  if (name === 'cast') {
    // The cover: line taut in the water, a bass fighting on the end of it,
    // tension meter live, and a log that already shows the day's worth.
    seedLog(state, [['Yellow Perch', 0.7, 6], ['Bluegill', 0.4, 2], ['Largemouth Bass', 1.8, 25]]);
    state.coins = 33;
    const bass = makeFish(state.rng, state);
    bass.species = { id: 'bass', name: 'Largemouth Bass', body: '#588157', belly: '#dde5b6', fin: '#3a5a40', fight: 1.2 };
    bass.kg = 1.8; bass.value = 25; bass.size = 30;
    bass.mode = 'hooked'; bass.pull = 0.62; bass.pullDir = 0.4;
    state.cast = {
      state: 'hooked', x: 820, y: WATER_Y + 2, fish: bass,
      tension: 0.62, distance: 34, biteUntil: 0,
    };
    placeFish(state, [
      [420, 430, 1], [560, 520, -1], [1020, 470, 1], [1120, 590, -1],
    ]);
    state.fishes.push(bass);
    state.hint = 'HOLD mouse / SPACE to reel — ease off before the line snaps!';
    return;
  }

  if (name === 'catch') {
    // A fresh catch, banner up, log full — the catch is counted.
    seedLog(state, [
      ['Yellow Perch', 0.7, 6], ['Bluegill', 0.4, 2], ['Largemouth Bass', 1.8, 25],
      ['Crappie', 0.9, 9], ['Channel Catfish', 3.1, 37],
    ]);
    state.coins = 79;
    state.banner = { title: 'Caught a Channel Catfish!', sub: '3.1 kg — worth $37  •  5 fish today', at: 11.4 };
    state.cast = null;
    placeFish(state, [
      [430, 440, 1], [650, 520, -1], [950, 450, 1], [1080, 580, -1], [760, 610, 1],
    ]);
    state.hint = 'Nice catch! Cast again, or press B for the tackle shop.';
    return;
  }

  if (name === 'shop') {
    // The tackle shop open over the lake, log and day's worth visible.
    seedLog(state, [
      ['Yellow Perch', 0.7, 6], ['Bluegill', 0.4, 2], ['Largemouth Bass', 1.8, 25],
      ['Crappie', 0.9, 9],
    ]);
    state.coins = 42;
    state.shop.bait = 1;
    state.phase = 'shop';
    placeFish(state, [
      [430, 440, 1], [650, 520, -1], [950, 450, 1], [1080, 580, -1],
    ]);
    return;
  }

  // Unknown shot name: plain mid-game scene.
  placeFish(state, [[420, 430, 1], [700, 520, -1], [1000, 470, 1]]);
}
