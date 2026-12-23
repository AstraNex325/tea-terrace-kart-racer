// The five-day picking season: each day is one race down the terraces, the
// season log keeps every day's grade and earnings, and coins buy refits that
// change how the next day drives. Win the season on points, not one race.
import { SEASON_DAYS, PLACE_POINTS } from './config.js';

export const seasonLog = {
  day: 1,
  coins: 30,
  points: {},        // name -> season points
  entries: [],       // one log line per finished day
  ownedRefits: [],
};

export function resetSeason(names) {
  seasonLog.day = 1;
  seasonLog.coins = 30;
  seasonLog.points = Object.fromEntries(names.map((n) => [n, 0]));
  seasonLog.entries = [];
  seasonLog.ownedRefits = [];
}

export const refitCatalog = [
  { id: 'tyres',  name: 'Stone-Grip Tyres', cost: 26, blurb: 'Wet grip +35% — hold the rainy line', apply: { wetGrip: 0.35 } },
  { id: 'cover',  name: 'Waxed Leaf Cover', cost: 22, blurb: 'Rain wilts leaves 55% slower', apply: { coverBonus: 0.55 } },
  { id: 'cool',   name: 'Spring-Water Radiator', cost: 24, blurb: 'Motor heats 60% slower under boost', apply: { coolingBonus: 0.6 } },
  { id: 'basket', name: 'Padded Bamboo Basket', cost: 20, blurb: 'Crashes bruise leaves half as much', apply: { bruiseBonus: 0.5 } },
  { id: 'gears',  name: 'Terrace Gearing', cost: 30, blurb: 'Top speed +6% on the long road', apply: { topSpeed: 0.06 } },
  { id: 'lamp',   name: 'Storm Lantern', cost: 16, blurb: 'See the fork card sooner, rain or shine', apply: { forkSight: 0.8 } },
];

export function refitBonuses() {
  const out = { wetGrip: 0, coverBonus: 0, coolingBonus: 0, bruiseBonus: 0, topSpeed: 0, forkSight: 0 };
  for (const id of seasonLog.ownedRefits) {
    const refit = refitCatalog.find((r) => r.id === id);
    if (refit) for (const [k, v] of Object.entries(refit.apply)) out[k] += v;
  }
  return out;
}

export function buyRefit(id) {
  const refit = refitCatalog.find((r) => r.id === id);
  if (!refit || seasonLog.ownedRefits.includes(id) || seasonLog.coins < refit.cost) return false;
  seasonLog.coins -= refit.cost;
  seasonLog.ownedRefits.push(id);
  return true;
}

// Record a finished day: points by place, coins by basket grade and place,
// minus the repair bill. Returns the log entry the season screen shows.
export function recordDay({ order, playerPlace, grade, basketCoins, bill, note }) {
  order.forEach((name, i) => {
    seasonLog.points[name] = (seasonLog.points[name] || 0) + (PLACE_POINTS[i] || 0);
  });
  const placePrize = [18, 12, 9, 6, 4, 2][playerPlace - 1] || 0;
  const earned = basketCoins + placePrize - bill;
  seasonLog.coins = Math.max(0, seasonLog.coins + earned);
  const entry = {
    day: seasonLog.day, playerPlace, grade, basketCoins, placePrize, bill, earned, note,
  };
  seasonLog.entries.push(entry);
  return entry;
}

export function seasonStandings() {
  return Object.entries(seasonLog.points)
    .map(([name, points]) => ({ name, points }))
    .sort((a, b) => b.points - a.points);
}

export function seasonFinished() {
  return seasonLog.day > SEASON_DAYS;
}
