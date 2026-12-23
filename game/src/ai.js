// Rival tea-runners: each follows the racing line with a personal offset,
// brakes for the hairpin, decides at the fork by boldness and the storm, uses
// items, and rubber-bands gently so the pack stays a race, not a parade.
import { sampleAt, FORK, SAMPLE_COUNT } from './track.js';
import { stormFront } from './storm.js';

function angleWrap(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

// Where this rival aims: ahead on the loop, or along the Terrace Cut when
// they have chosen it and the bridge still stands.
export function aiTarget(kart, lookahead) {
  if (kart.routeChoice === 'cut' && !stormFront.bridgeFlooded) {
    const cut = FORK.cut;
    let nearest = 0, best = Infinity;
    for (let i = 0; i < cut.length; i++) {
      const d = (cut[i].x - kart.x) ** 2 + (cut[i].y - kart.y) ** 2;
      if (d < best) { best = d; nearest = i; }
    }
    const p = cut[Math.min(cut.length - 1, nearest + 7)];
    if (nearest >= cut.length - 3) kart.routeChoice = null;
    return p;
  }
  const s = sampleAt(kart.index + lookahead);
  return { x: s.x + s.nx * kart.aiOffset, y: s.y + s.ny * kart.aiOffset };
}

export function decideRoute(kart, rival, rng) {
  if (stormFront.bridgeFlooded) { kart.routeChoice = 'road'; return 'road'; }
  const wantsCut = rng() < rival.boldness;
  kart.routeChoice = wantsCut ? 'cut' : 'road';
  return kart.routeChoice;
}

export function aiControls(kart, rival, playerProgress, dt, rng) {
  const lookahead = 16 + Math.floor(kart.speed / 26);
  const target = aiTarget(kart, lookahead);
  const wanted = Math.atan2(target.y - kart.y, target.x - kart.x);
  const turn = angleWrap(wanted - kart.heading);
  const steer = Math.max(-1, Math.min(1, turn * 2.4));

  // Brake when the line ahead bends hard; coast through the cut's bumps.
  const ahead = sampleAt(kart.index + 34);
  const here = sampleAt(kart.index);
  const bend = Math.abs(angleWrap(Math.atan2(ahead.ty, ahead.tx) - Math.atan2(here.ty, here.tx)));
  let throttle = 1;
  if (bend > 0.85 && kart.speed > 265) throttle = 0.15;
  else if (bend > 0.55 && kart.speed > 330) throttle = 0.55;
  if (kart.onCut && kart.speed > 305) throttle = 0.4;

  // Gentle rubber-band around the player's progress.
  const gap = (kart.progress - playerProgress) / SAMPLE_COUNT;
  const pace = rival.skill * (gap > 0.22 ? 0.94 : gap < -0.22 ? 1.05 : 1);
  if (kart.speed > 415 * pace) throttle = Math.min(throttle, 0.25);

  kart.aiWobble += dt * 0.7;
  kart.aiOffset = Math.sin(kart.aiWobble + kart.slot * 1.7) * 30;

  const useItem = kart.item && rng() < dt * 0.16 && kart.speed > 200;
  return { throttle, steer, drift: Math.abs(turn) > 0.62 && kart.speed > 290, useItem };
}
