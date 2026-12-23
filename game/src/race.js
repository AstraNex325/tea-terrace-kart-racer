// Race state: grid, countdown, laps, standings, the fork decision, item use
// and the finish. Pure simulation — rendering and input live elsewhere, so
// the whole race can be stepped headlessly in tests.
import { RIVALS, TOTAL_LAPS } from './config.js';
import { gridSlot, nearestSampleIndex, surfaceAt, FORK, SAMPLE_COUNT, repairShed } from './track.js';
import { makeKart, stepKart, spinKart, bumpKarts } from './physics.js';
import { aiControls, decideRoute } from './ai.js';
import { resetItems, drawItem, tickPads, checkPads, dropMudBomb, checkMudBombs } from './items.js';
import { resetStorm, advanceStorm, isRainingAt, stormFront } from './storm.js';
import { resetFreshness, decayFreshness, bruiseLeaves, restoreLeaves, leafFreshness } from './freshness.js';
import { resetDamage, wearDamage, crashDamage, gripFactor, boostCapped, repairAtShed } from './damage.js';
import { resetRecorder, recordTick, recordLap, recordRoute, raceRecorder } from './recorder.js';
import { refitBonuses } from './season.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const race = {
  phase: 'grid',       // grid | countdown | racing | finished
  time: 0,
  countdown: 3.2,
  karts: [],
  player: null,
  rng: Math.random,
  forkCardUntil: 0,    // race time until which the fork price card shows
  message: '',
  messageUntil: 0,
  shedActive: false,
};

export function startRace(seed = 7) {
  race.rng = mulberry32(seed);
  race.phase = 'countdown';
  race.time = 0;
  race.countdown = 3.2;
  race.forkCardUntil = 0;
  race.message = '';
  race.shedActive = false;
  resetStorm(); resetFreshness(); resetDamage(); resetRecorder(); resetItems();
  race.karts = RIVALS.map((rival, i) => makeKart(rival.name, rival.color, i, gridSlot(i)));
  race.player = race.karts[0];
  return race;
}

export function standings() {
  return [...race.karts].sort((a, b) =>
    (b.finished - a.finished) ||
    (a.finished && b.finished ? a.finishTime - b.finishTime : b.progress - a.progress));
}

export function playerPlace() {
  return standings().indexOf(race.player) + 1;
}

function say(text, seconds = 2.6) {
  race.message = text;
  race.messageUntil = race.time + seconds;
}

export function useItem(kart) {
  if (!kart.item || kart.spinTime > 0) return null;
  const kind = kart.item;
  kart.item = null;
  if (kind === 'ginger') kart.boostTime = Math.max(kart.boostTime, 1.5);
  if (kind === 'mud') dropMudBomb(kart);
  if (kart === race.player) {
    raceRecorder.itemsUsed.push(kind);
    if (kind === 'cover') { leafFreshness.covered = 22; say('RAIN COVER ON — leaves shielded'); }
    if (kind === 'sprig') { restoreLeaves(16); say('FRESH SPRIG — freshness +16'); }
    if (kind === 'ginger') say('GINGER BOOST!');
    if (kind === 'mud') say('MUD BOMB DROPPED');
  }
  return kind;
}

function updateProgress(kart) {
  const idx = nearestSampleIndex(kart.x, kart.y, kart.index);
  let delta = idx - kart.index;
  if (delta > SAMPLE_COUNT / 2) delta -= SAMPLE_COUNT;
  if (delta < -SAMPLE_COUNT / 2) delta += SAMPLE_COUNT;
  // On the Terrace Cut the nearest loop sample jumps ahead — that is the
  // shortcut working, so accept forward jumps while on the cut.
  if (kart.onCut && delta > 0) { /* keep delta */ }
  else delta = Math.max(-30, Math.min(30, delta));
  kart.index = idx;
  kart.progress += delta;
  const lap = Math.floor(kart.progress / SAMPLE_COUNT) + 1;
  if (lap > kart.lap) {
    kart.lap = lap;
    if (kart === race.player) {
      recordLap(race.time);
      if (lap === TOTAL_LAPS) say('FINAL LAP — storm closing in!');
      else if (lap <= TOTAL_LAPS) say(`LAP ${lap} OF ${TOTAL_LAPS}`);
    }
  }
  if (!kart.finished && kart.progress >= TOTAL_LAPS * SAMPLE_COUNT) {
    kart.finished = true;
    kart.finishTime = race.time;
    if (kart === race.player) race.phase = 'finished';
  }
}

function forkLogic(kart, rival) {
  const nearFork = Math.abs(((kart.index - FORK.entry + SAMPLE_COUNT * 1.5) % SAMPLE_COUNT) - SAMPLE_COUNT / 2);
  const approaching = kart.index > FORK.entry - 46 && kart.index < FORK.entry + 6;
  if (approaching && kart.forkArmed) {
    kart.forkArmed = false;
    if (kart === race.player) {
      const sight = 1 + refitBonuses().forkSight;
      race.forkCardUntil = race.time + 4.2 * sight;
    } else {
      decideRoute(kart, rival, race.rng);
    }
  }
  if (kart.index > FORK.exit + 30 && kart.index < FORK.entry - 80) kart.forkArmed = true;
  if (kart === race.player && kart.forkArmed === false && kart.routeChoice === null) {
    if (kart.onCut) { kart.routeChoice = 'cut'; recordRoute(true); bruiseLeaves(7); say('TERRACE CUT — freshness −12, hold on!'); }
    else if (kart.index > FORK.entry + 26) { kart.routeChoice = 'road'; recordRoute(false); }
  }
  if (kart.index > FORK.exit + 30) kart.routeChoice = kart.routeChoice === 'cut' ? null : kart.routeChoice;
  return nearFork;
}

// One simulation step. playerControls comes from keyboard/mouse (or a test).
export function stepRace(dt, playerControls) {
  if (race.phase === 'countdown') {
    race.countdown -= dt;
    if (race.countdown <= 0) { race.phase = 'racing'; say('GO! Beat the storm down the mountain!', 2.2); }
    return race;
  }
  if (race.phase !== 'racing') return race;
  race.time += dt;
  const bonuses = refitBonuses();
  const leader = standings()[0];
  advanceStorm(dt, Math.min(leader.lap, TOTAL_LAPS), TOTAL_LAPS);
  tickPads(dt);

  race.karts.forEach((kart, i) => {
    if (kart.finished) {
      stepKart(kart, { throttle: 0.25, steer: 0, drift: false }, dt,
        { surface: 'road', raining: false, gripFactor: 1, boostAllowed: false });
      return;
    }
    let controls;
    if (kart === race.player) controls = playerControls;
    else {
      controls = aiControls(kart, RIVALS[i], race.player.progress, dt, race.rng);
      if (controls.useItem) useItem(kart);
    }
    const surface = surfaceAt(kart.x, kart.y);
    const raining = isRainingAt(kart.x, kart.y);
    const isPlayer = kart === race.player;
    stepKart(kart, controls, dt, {
      surface: surface.kind,
      raining,
      gripFactor: isPlayer ? gripFactor() : 1,
      wetGripBonus: isPlayer ? bonuses.wetGrip : 0,
      topSpeedBonus: isPlayer ? bonuses.topSpeed : 0,
      boostAllowed: !isPlayer || !boostCapped(),
    });
    updateProgress(kart);
    forkLogic(kart, RIVALS[i]);

    const pad = checkPads(kart);
    if (pad === 'boost') { kart.boostTime = Math.max(kart.boostTime, 1.1); if (isPlayer) say('GINGER-TEA BOOST PAD!'); }
    if (pad === 'item') {
      kart.item = drawItem(standings().indexOf(kart) + 1, race.karts.length, race.rng);
      if (isPlayer) say('ITEM BASKET — press SPACE / click to use');
    }
    if (checkMudBombs(kart) && spinKart(kart)) {
      if (isPlayer) { raceRecorder.spins += 1; bruiseLeaves(4 * (1 - bonuses.bruiseBonus)); say('MUD! You spin once — leaves bruised'); }
    }
    // Flooded bridge: the cut's low bridge is a wall of brown water.
    if (stormFront.bridgeFlooded && kart.onCut) {
      const cutT = surface.cutT ?? 0;
      if (cutT > 0.42 && cutT < 0.62) {
        kart.vx *= 0.86; kart.vy *= 0.86;
        if (isPlayer && race.time > race.messageUntil) say('FLOODED BRIDGE — the cut is closed!');
      }
    }
  });

  for (let i = 0; i < race.karts.length; i++) {
    for (let j = i + 1; j < race.karts.length; j++) {
      const closing = bumpKarts(race.karts[i], race.karts[j]);
      if (closing > 130) {
        const involvesPlayer = race.karts[i] === race.player || race.karts[j] === race.player;
        if (involvesPlayer) {
          crashDamage(closing / 160);
          bruiseLeaves(closing / 55 * (1 - bonuses.bruiseBonus));
          if (race.time > race.messageUntil) say('BUMP! Basket rattles — leaves bruised');
        }
      }
    }
  }

  const p = race.player;
  const pSurface = surfaceAt(p.x, p.y);
  decayFreshness(dt, {
    raining: isRainingAt(p.x, p.y),
    onCut: p.onCut,
    speed: p.speed,
    coverBonus: bonuses.coverBonus,
  });
  wearDamage(dt, {
    drifting: p.drifting,
    boosting: p.boostTime > 0,
    onCut: p.onCut,
    offRoad: p.offRoad,
    coolingBonus: bonuses.coolingBonus,
  });
  const inShed = Math.hypot(p.x - repairShed.x, p.y - repairShed.y) < repairShed.r && p.speed < 190;
  if (inShed) {
    if (!race.shedActive) { race.shedActive = true; raceRecorder.shedStops += 1; }
    if (repairAtShed(dt)) say('REPAIR SHED — kart mended, go!');
    else if (race.time > race.messageUntil) say('REPAIR SHED — mending tyres, motor, frame…', 1.2);
  } else race.shedActive = false;

  recordTick(dt, p.speed, race.time);
  return race;
}
