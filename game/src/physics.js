// Kart physics: throttle, steering that bites with speed, handbrake drift
// that charges a boost, surface grip (dry road, wet road, bumpy cut, grass),
// spins that turn the kart exactly once, and kart-to-kart bumps.
import { KART_TUNING } from './config.js';

export function makeKart(name, color, slot, grid) {
  return {
    name, color, slot,
    x: grid.x, y: grid.y, heading: grid.heading,
    vx: 0, vy: 0, speed: 0,
    index: grid.index, progress: -16 - Math.floor(slot / 2) * 17,
    lap: 1, finished: false, finishTime: 0,
    item: null, boostTime: 0, spinTime: 0, spinAngle: 0,
    driftCharge: 0, drifting: false, offRoad: false, onCut: false,
    routeChoice: null, forkArmed: true, aiOffset: 0, aiWobble: Math.random() * 6.28,
  };
}

export function forwardSpeed(kart) {
  return kart.vx * Math.cos(kart.heading) + kart.vy * Math.sin(kart.heading);
}

// controls: { throttle -1..1, steer -1..1, drift bool }
// env: { surface, raining, gripFactor, topSpeedBonus, boostAllowed }
export function stepKart(kart, controls, dt, env) {
  const T = KART_TUNING;
  const fx = Math.cos(kart.heading), fy = Math.sin(kart.heading);
  let fwd = kart.vx * fx + kart.vy * fy;
  let lat = -kart.vx * fy + kart.vy * fx;

  if (kart.spinTime > 0) {
    kart.spinTime -= dt;
    kart.spinAngle += dt * Math.PI * 2;   // exactly one full turn, then grip returns
    fwd *= Math.max(0, 1 - dt * 2.4);
    lat *= Math.max(0, 1 - dt * 2.4);
  } else {
    const speedShare = Math.min(1, Math.abs(fwd) / 190);
    const steerAuthority = 0.35 + 0.65 * speedShare;
    kart.heading += controls.steer * T.steerRate * steerAuthority * dt * (fwd < 0 ? -1 : 1);

    kart.drifting = controls.drift && fwd > 150 && Math.abs(controls.steer) > 0.25;
    if (kart.drifting) kart.driftCharge = Math.min(1, kart.driftCharge + dt * 0.85);
    else if (kart.driftCharge > 0.35 && env.boostAllowed) {
      kart.boostTime = Math.max(kart.boostTime, 0.55 + kart.driftCharge * 0.8);
      kart.driftCharge = 0;
    } else kart.driftCharge = Math.max(0, kart.driftCharge - dt * 1.6);

    const boosting = kart.boostTime > 0;
    if (boosting) kart.boostTime -= dt;
    let top = T.topSpeed * (1 + (env.topSpeedBonus || 0));
    if (env.surface === 'cut') top = T.shortcutTopSpeed;
    if (env.surface === 'grass') top = T.grassTopSpeed;
    if (boosting) top = T.boostTopSpeed;
    if (controls.throttle > 0) {
      const accel = boosting ? T.boostAccel : T.engine;
      fwd += accel * controls.throttle * dt * Math.max(0, 1 - fwd / (top * 1.12));
      if (fwd > top) fwd = Math.max(top, fwd - dt * 260);
    } else if (controls.throttle < 0) {
      if (fwd > 12) fwd -= T.brake * dt;
      else fwd = Math.max(-T.reverseMax, fwd + controls.throttle * T.engine * 0.55 * dt);
    }
    fwd -= fwd * T.drag * dt * (env.surface === 'grass' ? 2.6 : 1);
    if (Math.abs(fwd) < 2 && controls.throttle === 0) fwd = 0;

    let grip = T.grip * (env.gripFactor ?? 1);
    if (env.raining) grip = T.rainGrip * (1 + (env.wetGripBonus || 0)) * (env.gripFactor ?? 1);
    if (env.surface === 'cut') grip *= 0.72;
    if (kart.drifting) grip = T.driftGrip;
    lat *= Math.exp(-grip * dt);
  }

  const nfx = Math.cos(kart.heading), nfy = Math.sin(kart.heading);
  kart.vx = nfx * fwd - nfy * lat;
  kart.vy = nfy * fwd + nfx * lat;
  kart.x += kart.vx * dt;
  kart.y += kart.vy * dt;
  kart.speed = Math.hypot(kart.vx, kart.vy);
  kart.offRoad = env.surface === 'grass';
  kart.onCut = env.surface === 'cut';
  return kart;
}

export function spinKart(kart) {
  if (kart.spinTime > 0) return false;
  kart.spinTime = 1.05;
  kart.spinAngle = 0;
  kart.boostTime = 0;
  kart.driftCharge = 0;
  return true;
}

// Soft circle bumps: karts shove each other, the faster one keeps its line.
export function bumpKarts(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  if (dist === 0 || dist >= 46) return 0;
  const push = (46 - dist) / 2, ux = dx / dist, uy = dy / dist;
  a.x -= ux * push; a.y -= uy * push;
  b.x += ux * push; b.y += uy * push;
  const closing = Math.abs((a.vx - b.vx) * ux + (a.vy - b.vy) * uy);
  const shove = Math.min(90, closing * 0.35);
  a.vx -= ux * shove; a.vy -= uy * shove;
  b.vx += ux * shove; b.vy += uy * shove;
  return closing;
}
