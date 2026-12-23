// The Yunling terrace circuit: a closed gravel loop down the tea terraces,
// with one bumpy shortcut — the Terrace Cut — across the hairpin, a low
// bridge the storm front floods shut, item pads, boost pads and a repair shed.
import { TRACK_HALF_WIDTH, SHORTCUT_HALF_WIDTH } from './config.js';

// Control points of the main loop (clockwise from the roasting house gate).
const LOOP_POINTS = [
  [420, 1330], [760, 1420], [1180, 1400], [1560, 1300], [1880, 1120],
  [2050, 860], [1960, 600], [1680, 470], [1420, 560], [1330, 820],
  [1120, 980], [880, 900], [760, 640], [860, 380], [1180, 250],
  [860, 180], [540, 260], [330, 520], [300, 880], [330, 1160],
];

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export function buildTrackSamples() {
  const pts = LOOP_POINTS, n = pts.length, per = 24, samples = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (let j = 0; j < per; j++) {
      const [x, y] = catmullRom(p0, p1, p2, p3, j / per);
      samples.push({ x, y, tx: 0, ty: 0, nx: 0, ny: 0, dist: 0 });
    }
  }
  let total = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = samples[i], b = samples[(i + 1) % samples.length];
    a.tx = b.x - a.x; a.ty = b.y - a.y;
    const len = Math.hypot(a.tx, a.ty) || 1;
    a.tx /= len; a.ty /= len; a.nx = -a.ty; a.ny = a.tx;
    a.dist = total; total += len;
  }
  return { samples, length: total };
}

export const track = buildTrackSamples();
export const SAMPLE_COUNT = track.samples.length;

// The Terrace Cut: leaves the loop before the hairpin climb and rejoins after
// it, over a low stone bridge. Shorter, bumpier, and the first thing the
// storm front floods.
export const FORK = (() => {
  const entry = Math.floor(SAMPLE_COUNT * 0.345);
  const exit = Math.floor(SAMPLE_COUNT * 0.545);
  const a = track.samples[entry], b = track.samples[exit];
  const mid1 = { x: a.x + (b.x - a.x) * 0.33 - 60, y: a.y + (b.y - a.y) * 0.33 + 130 };
  const mid2 = { x: a.x + (b.x - a.x) * 0.68 + 40, y: a.y + (b.y - a.y) * 0.68 + 90 };
  const cut = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40, u = 1 - t;
    cut.push({
      x: u * u * u * a.x + 3 * u * u * t * mid1.x + 3 * u * t * t * mid2.x + t * t * t * b.x,
      y: u * u * u * a.y + 3 * u * u * t * mid1.y + 3 * u * t * t * mid2.y + t * t * t * b.y,
      t,
    });
  }
  return { entry, exit, cut, bridgeT: 0.52 };
})();

export function sampleAt(index) {
  return track.samples[((index % SAMPLE_COUNT) + SAMPLE_COUNT) % SAMPLE_COUNT];
}

export function nearestSampleIndex(x, y, hint = -1) {
  let best = 0, bestD = Infinity;
  const search = (i) => {
    const s = sampleAt(i), d = (s.x - x) ** 2 + (s.y - y) ** 2;
    if (d < bestD) { bestD = d; best = ((i % SAMPLE_COUNT) + SAMPLE_COUNT) % SAMPLE_COUNT; }
  };
  if (hint >= 0) { for (let k = -70; k <= 70; k++) search(hint + k); }
  else for (let i = 0; i < SAMPLE_COUNT; i += 2) search(i);
  return best;
}

export function distanceToCut(x, y) {
  let best = Infinity, bestT = 0;
  for (const p of FORK.cut) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < best) { best = d; bestT = p.t; }
  }
  return { dist: best, t: bestT };
}

// Which surface is under a point: 'road', 'cut' (terrace shortcut), 'grass'.
export function surfaceAt(x, y) {
  const idx = nearestSampleIndex(x, y);
  const s = track.samples[idx];
  const roadDist = Math.hypot(s.x - x, s.y - y);
  const cut = distanceToCut(x, y);
  if (cut.dist <= SHORTCUT_HALF_WIDTH && cut.dist < roadDist) return { kind: 'cut', index: idx, cutT: cut.t };
  if (roadDist <= TRACK_HALF_WIDTH) return { kind: 'road', index: idx };
  return { kind: 'grass', index: idx };
}

function padsAt(fractions, offsets) {
  const pads = [];
  for (const f of fractions) {
    const s = sampleAt(Math.floor(SAMPLE_COUNT * f));
    for (const off of offsets) pads.push({ x: s.x + s.nx * off, y: s.y + s.ny * off, taken: 0 });
  }
  return pads;
}

// Item baskets waiting on the road, and ginger-tea boost pads on the climbs.
export const itemPads = padsAt([0.975, 0.08, 0.22, 0.40, 0.60, 0.74, 0.90], [-38, 0, 38]);
export const boostPads = padsAt([0.16, 0.47, 0.68, 0.96], [0]);

// The repair shed beside the start straight: drive through to mend the kart,
// at the price of the seconds it takes.
export const repairShed = (() => {
  const s = sampleAt(Math.floor(SAMPLE_COUNT * 0.025));
  return { x: s.x + s.nx * (TRACK_HALF_WIDTH + 46), y: s.y + s.ny * (TRACK_HALF_WIDTH + 46), r: 62 };
})();

export const startLine = sampleAt(0);
export function gridSlot(slot) {
  const row = Math.floor(slot / 2), col = slot % 2;
  const s = sampleAt(-16 - row * 17);
  return {
    x: s.x + s.nx * (col === 0 ? -34 : 34),
    y: s.y + s.ny * (col === 0 ? -34 : 34),
    heading: Math.atan2(s.ty, s.tx),
    index: ((SAMPLE_COUNT - 16 - row * 17) % SAMPLE_COUNT + SAMPLE_COUNT) % SAMPLE_COUNT,
  };
}
