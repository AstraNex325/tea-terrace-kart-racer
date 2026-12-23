// Leaf freshness: the cargo is the score. Fresh leaves picked at dawn wilt
// with time, rain and rough handling; the roasting house pays by grade, so a
// fast but bruised basket can earn less than a slower, careful one.
export const leafFreshness = {
  value: 100,       // 100 dawn-fresh .. 0 fit only for compost
  covered: 0,       // seconds of rain-cover protection left
};

export function resetFreshness() {
  leafFreshness.value = 100;
  leafFreshness.covered = 0;
}

export function decayFreshness(dt, { raining, onCut, speed, coverBonus = 0 }) {
  let rate = 0.22;                                   // wilting in the sun
  if (raining && leafFreshness.covered <= 0) rate += 1.6;
  if (onCut) rate += 1.15 + speed / 300;              // bouncing over terrace stones
  leafFreshness.value = Math.max(0, leafFreshness.value - rate * dt * (1 - coverBonus));
  leafFreshness.covered = Math.max(0, leafFreshness.covered - dt);
  return leafFreshness.value;
}

export function bruiseLeaves(amount) {
  leafFreshness.value = Math.max(0, leafFreshness.value - amount);
}

export function restoreLeaves(amount) {
  leafFreshness.value = Math.min(100, leafFreshness.value + amount);
}

export function freshnessGrade(value = leafFreshness.value) {
  if (value >= 82) return { grade: 'S', label: 'Dawn Grade', pricePerBasket: 46 };
  if (value >= 66) return { grade: 'A', label: 'First Flush', pricePerBasket: 34 };
  if (value >= 48) return { grade: 'B', label: 'Market Grade', pricePerBasket: 23 };
  if (value >= 30) return { grade: 'C', label: 'Everyday Tea', pricePerBasket: 14 };
  return { grade: 'D', label: 'Compost Grade', pricePerBasket: 6 };
}

// What the basket earns at the roasting house, before place prize and bills.
export function basketPrice(value = leafFreshness.value) {
  return freshnessGrade(value).pricePerBasket;
}
