// Sunset Pier — the tackle shop and the catch log. The log is the record of
// what the day was worth: every catch, its weight and value, and the running
// total. The shop spends the coins the log earned.

import { SHOP_ITEMS, money } from './config.js';

export function logCatch(state, fish) {
  const entry = {
    name: fish.species.name,
    kg: fish.kg,
    value: fish.value,
    at: state.elapsed,
  };
  state.catches.unshift(entry);
  if (state.catches.length > 8) state.catches.pop();
  state.catchCount += 1;
  state.totalWeight += fish.kg;
  state.totalValue += fish.value;
  state.coins += fish.value;
}

// What the day has been worth so far: coins in hand plus the value of fish
// already banked (they are the same pile — coins ARE the banked value).
export function dayWorth(state) { return state.totalValue; }

export function shopLevel(state, item) {
  if (item.id === 'sonar') return state.shop.sonar ? 1 : 0;
  return state.shop[item.id] || 0;
}

export function shopPrice(item, level) {
  return item.cost * (level + 1);
}

export function buyItem(state, item) {
  const level = shopLevel(state, item);
  if (level >= item.max) return { ok: false, why: 'Already maxed out.' };
  const price = shopPrice(item, level);
  if (state.coins < price) return { ok: false, why: `Need ${money(price)} — you have ${money(state.coins)}.` };
  state.coins -= price;
  item.apply(state);
  state.sfx.buy();
  return { ok: true, why: `${item.name} bought for ${money(price)}.` };
}

export function shopItems() { return SHOP_ITEMS; }
