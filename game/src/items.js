// Items: baskets on the road hand out a ginger boost, a rain cover, a mud
// bomb or a fresh sprig. Trailing karts draw stronger comebacks, so last
// place is never out of the race.
import { ITEM_ORDER } from './config.js';
import { itemPads, boostPads } from './track.js';

export const mudBombs = [];   // dropped hazards waiting on the road

export function resetItems() {
  mudBombs.length = 0;
  for (const pad of itemPads) pad.taken = 0;
  for (const pad of boostPads) pad.taken = 0;
}

export function drawItem(place, fieldSize, rng) {
  const behind = fieldSize <= 1 ? 0 : (place - 1) / (fieldSize - 1); // 0 leading .. 1 last
  const weights = {
    ginger: 2 + behind * 5,   // comeback boost for the back of the pack
    cover: 2.4,
    mud: 2.6 - behind * 1.2,  // leaders defend with mud
    sprig: 2.2,
  };
  let total = 0;
  for (const kind of ITEM_ORDER) total += weights[kind];
  let roll = rng() * total;
  for (const kind of ITEM_ORDER) {
    roll -= weights[kind];
    if (roll <= 0) return kind;
  }
  return 'ginger';
}

export function tickPads(dt) {
  for (const pad of itemPads) pad.taken = Math.max(0, pad.taken - dt);
  for (const pad of boostPads) pad.taken = Math.max(0, pad.taken - dt);
  for (let i = mudBombs.length - 1; i >= 0; i--) {
    mudBombs[i].age += dt;
    if (mudBombs[i].age > 26) mudBombs.splice(i, 1);
  }
}

// Returns 'item' | 'boost' | null for what the kart just ran over.
export function checkPads(kart) {
  for (const pad of boostPads) {
    if (pad.taken <= 0 && Math.hypot(pad.x - kart.x, pad.y - kart.y) < 44) {
      pad.taken = 4;
      return 'boost';
    }
  }
  if (!kart.item) {
    for (const pad of itemPads) {
      if (pad.taken <= 0 && Math.hypot(pad.x - kart.x, pad.y - kart.y) < 40) {
        pad.taken = 7;
        return 'item';
      }
    }
  }
  return null;
}

export function dropMudBomb(kart) {
  mudBombs.push({
    x: kart.x - Math.cos(kart.heading) * 40,
    y: kart.y - Math.sin(kart.heading) * 40,
    age: 0, owner: kart.name,
  });
}

export function checkMudBombs(kart) {
  for (let i = 0; i < mudBombs.length; i++) {
    const bomb = mudBombs[i];
    if (bomb.owner === kart.name && bomb.age < 1.2) continue;
    if (Math.hypot(bomb.x - kart.x, bomb.y - kart.y) < 34) {
      mudBombs.splice(i, 1);
      return true;
    }
  }
  return false;
}
