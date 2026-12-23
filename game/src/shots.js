// Deterministic screenshot staging (?shot=1..4&seed=7): each shot puts the
// real game into the state it proves — the grid at the gate, the fork
// decision under the storm front, the season log with refits, and the finish
// report — then renders that state with the normal renderer.
import { race, startRace, stepRace } from './race.js';
import { sampleAt, FORK, SAMPLE_COUNT, startLine } from './track.js';
import { stormFront } from './storm.js';
import { leafFreshness } from './freshness.js';
import { damageModel } from './damage.js';
import { seasonLog, resetSeason } from './season.js';
import { raceRecorder } from './recorder.js';
import { RIVALS } from './config.js';

function placeKart(kart, index, offset, speed) {
  const s = sampleAt(index);
  kart.x = s.x + s.nx * offset;
  kart.y = s.y + s.ny * offset;
  kart.heading = Math.atan2(s.ty, s.tx);
  kart.vx = s.tx * speed;
  kart.vy = s.ty * speed;
  kart.speed = speed;
  kart.index = ((index % SAMPLE_COUNT) + SAMPLE_COUNT) % SAMPLE_COUNT;
  kart.progress = index;
  kart.lap = 1 + Math.floor(Math.max(0, index) / SAMPLE_COUNT);
}

export function stageShot(shot, seed = 7) {
  resetSeason(RIVALS.map((r) => r.name));
  startRace(seed);

  if (shot === 1) {
    // Grid at the roasting house gate: six karts, finish line, item baskets.
    race.phase = 'grid';
    race.time = 0;
    return { screen: 'title', camera: { cx: startLine.x - 30, cy: startLine.y - 250, zoom: 0.75 } };
  }

  if (shot === 2) {
    // The fork decision: storm front overhead, price card up, rivals alongside.
    race.phase = 'racing';
    race.time = 74;
    const forkIndex = FORK.entry - 26;
    placeKart(race.player, forkIndex + SAMPLE_COUNT, -18, 360);
    race.player.item = 'cover';
    race.player.boostTime = 0.8;
    placeKart(race.karts[1], forkIndex + SAMPLE_COUNT + 16, 30, 368);
    placeKart(race.karts[2], forkIndex + SAMPLE_COUNT - 20, 34, 340);
    placeKart(race.karts[3], forkIndex + SAMPLE_COUNT + 34, -36, 372);
    placeKart(race.karts[4], forkIndex + SAMPLE_COUNT - 44, -30, 330);
    placeKart(race.karts[5], forkIndex + SAMPLE_COUNT + 52, 8, 376);
    stormFront.progress = 0.48;
    stormFront.rainLine = -400 + 0.48 * 1500;
    stormFront.bridgeFlooded = false;
    leafFreshness.value = 78;
    damageModel.tyres = 34; damageModel.motor = 46; damageModel.frame = 22;
    race.forkCardUntil = race.time + 99;
    race.message = 'LAP 2 OF 3 — rain on the high terraces!';
    race.messageUntil = race.time + 99;
    const s = sampleAt(forkIndex);
    return { screen: 'race', camera: { cx: s.x + 90, cy: s.y - 40, zoom: 1.0 } };
  }

  if (shot === 3) {
    // Season log after three days, refit choices priced in coins.
    seasonLog.day = 3;
    seasonLog.coins = 74;
    seasonLog.ownedRefits = ['cover'];
    seasonLog.points = { YOU: 22, 'MEI-LIN': 24, 'OLD BAO': 13, 'SAN-SAN': 17, 'AH-KE': 9, 'YUN-YUN': 15 };
    seasonLog.entries = [
      { day: 1, playerPlace: 2, grade: 'A', basketCoins: 34, placePrize: 12, bill: 4, earned: 42, note: 'cut once, cover saved it' },
      { day: 2, playerPlace: 1, grade: 'S', basketCoins: 46, placePrize: 18, bill: 6, earned: 58, note: 'storm beaten home' },
      { day: 3, playerPlace: 3, grade: 'B', basketCoins: 23, placePrize: 9, bill: 9, earned: 23, note: 'bridge flooded, long road' },
    ];
    race.phase = 'racing';
    race.time = 40;
    return { screen: 'season', camera: { cx: startLine.x + 160, cy: startLine.y - 80, zoom: 0.8 } };
  }

  // Shot 4: finish report with grade stamp and recorder trace.
  seasonLog.day = 2;
  race.phase = 'finished';
  race.time = 186.4;
  raceRecorder.lapTimes = [64.2, 61.8, 60.4];
  raceRecorder.topSpeed = 548;
  raceRecorder.cutTaken = 1;
  raceRecorder.roadTaken = 2;
  raceRecorder.itemsUsed = ['cover', 'ginger', 'sprig'];
  raceRecorder.spins = 1;
  raceRecorder.shedStops = 1;
  raceRecorder.speedTrace = [0, 180, 320, 410, 360, 300, 430, 520, 470, 380, 300, 390, 450, 410, 330, 280, 420, 540, 480, 390, 340, 430, 470, 400, 360, 300, 380, 440];
  leafFreshness.value = 74;
  const report = {
    day: 2, place: 2, grade: 'A', gradeLabel: 'First Flush', freshness: 74,
    basketCoins: 34, placePrize: 12, bill: 5, earned: 41, totalTime: '3:06.4',
    verdict: 'First-flush basket, storm outrun. A fine day on the terraces.',
    order: ['MEI-LIN', 'YOU', 'SAN-SAN', 'YUN-YUN', 'OLD BAO', 'AH-KE'],
  };
  return { screen: 'report', camera: { cx: startLine.x + 160, cy: startLine.y - 80, zoom: 0.8 }, report };
}

export function warmUpSimulation(seed = 7) {
  startRace(seed);
  race.phase = 'racing';
  for (let i = 0; i < 60; i++) stepRace(1 / 30, { throttle: 1, steer: 0, drift: false });
}
