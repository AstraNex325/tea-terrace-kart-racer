// Damage model: three wearing parts. Tyres lose grip, the motor overheats
// under boost, the basket frame shakes leaves loose. The repair shed mends
// all three; the bill comes off the day's earnings.
export const damageModel = {
  tyres: 0,    // 0 new .. 100 bald
  motor: 0,    // 0 cool .. 100 overheating
  frame: 0,    // 0 tight .. 100 rattling
};

export function resetDamage() {
  damageModel.tyres = 0;
  damageModel.motor = 0;
  damageModel.frame = 0;
}

export function wearDamage(dt, { drifting, boosting, onCut, offRoad, coolingBonus = 0 }) {
  if (drifting) damageModel.tyres = Math.min(100, damageModel.tyres + dt * 3.2);
  if (boosting) damageModel.motor = Math.min(100, damageModel.motor + dt * 9 * (1 - coolingBonus));
  else damageModel.motor = Math.max(0, damageModel.motor - dt * 6);
  if (onCut) damageModel.frame = Math.min(100, damageModel.frame + dt * 2.4);
  if (offRoad) {
    damageModel.tyres = Math.min(100, damageModel.tyres + dt * 1.6);
    damageModel.frame = Math.min(100, damageModel.frame + dt * 1.8);
  }
}

export function crashDamage(severity) {
  damageModel.frame = Math.min(100, damageModel.frame + severity * 9);
  damageModel.tyres = Math.min(100, damageModel.tyres + severity * 4);
}

// How wear feeds back into driving: bald tyres slide, a hot motor caps boost.
export function gripFactor() {
  return 1 - damageModel.tyres / 260;
}
export function boostCapped() {
  return damageModel.motor >= 92;
}
export function frameRattle() {
  return damageModel.frame / 100;
}

export function repairAtShed(dt) {
  const rate = dt * 34;
  damageModel.tyres = Math.max(0, damageModel.tyres - rate);
  damageModel.motor = Math.max(0, damageModel.motor - rate * 1.6);
  damageModel.frame = Math.max(0, damageModel.frame - rate);
  return damageModel.tyres + damageModel.motor + damageModel.frame <= 0.01;
}

export function repairBill() {
  return Math.round((damageModel.tyres + damageModel.motor + damageModel.frame) / 14);
}
