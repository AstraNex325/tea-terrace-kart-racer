// Race recorder: lap splits, top speed, route choices and item use, kept as
// the trace the finish report stamps next to the grade — proof of how the
// basket got down the mountain.
export const raceRecorder = {
  lapTimes: [],
  topSpeed: 0,
  cutTaken: 0,
  roadTaken: 0,
  itemsUsed: [],
  spins: 0,
  shedStops: 0,
  speedTrace: [],
};

let lapStart = 0;
let traceClock = 0;

export function resetRecorder() {
  raceRecorder.lapTimes = [];
  raceRecorder.topSpeed = 0;
  raceRecorder.cutTaken = 0;
  raceRecorder.roadTaken = 0;
  raceRecorder.itemsUsed = [];
  raceRecorder.spins = 0;
  raceRecorder.shedStops = 0;
  raceRecorder.speedTrace = [];
  lapStart = 0;
  traceClock = 0;
}

export function recordTick(dt, speed, raceTime) {
  raceRecorder.topSpeed = Math.max(raceRecorder.topSpeed, speed);
  traceClock += dt;
  if (traceClock >= 1.2) {
    traceClock = 0;
    raceRecorder.speedTrace.push(Math.round(speed));
    if (raceRecorder.speedTrace.length > 90) raceRecorder.speedTrace.shift();
  }
  return raceTime;
}

export function recordLap(raceTime) {
  raceRecorder.lapTimes.push(raceTime - lapStart);
  lapStart = raceTime;
}

export function recordRoute(tookCut) {
  if (tookCut) raceRecorder.cutTaken += 1;
  else raceRecorder.roadTaken += 1;
}

export function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return '--:--.-';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

// The finish grade: place, basket grade and recorder facts in one verdict.
export function finishGrade({ place, grade, freshness, totalTime }) {
  const verdicts = {
    S: 'The roasting house pays dawn prices. Thunder beaten, leaves singing.',
    A: 'First-flush basket, storm outrun. A fine day on the terraces.',
    B: 'Market grade — the rain took its share, the road gave the rest.',
    C: 'Everyday tea. The mountain charged for every shortcut.',
    D: 'Compost grade. The storm drank this basket; tomorrow, cover it.',
  };
  return {
    place, grade, freshness: Math.round(freshness),
    totalTime: formatTime(totalTime),
    verdict: verdicts[grade] || verdicts.C,
  };
}
