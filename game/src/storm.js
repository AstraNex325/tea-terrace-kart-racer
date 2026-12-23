// The afternoon storm front: it rolls in from the north-west ridge a little
// further every lap, rains on the high terraces first, floods the low bridge
// on the Terrace Cut, and finally seals the mountain. Every route choice in
// the race is priced against where the front stands.
export const stormFront = {
  progress: 0,        // 0 clear sky .. 1 mountain sealed
  bridgeFlooded: false,
  rainLine: 0,        // world y above which it is raining (front sweeps south)
};

export function resetStorm() {
  stormFront.progress = 0.08;
  stormFront.bridgeFlooded = false;
  stormFront.rainLine = -400;
}

// The front advances with race time and jumps when the leader starts a lap,
// so the last lap is always run in weather.
export function advanceStorm(dt, leaderLap, totalLaps) {
  const lapShare = Math.min(1, (leaderLap - 1) / Math.max(1, totalLaps - 1));
  const target = 0.08 + lapShare * 0.78;
  stormFront.progress = Math.min(1, Math.max(stormFront.progress + dt * 0.0045, target));
  stormFront.rainLine = -400 + stormFront.progress * 1500;
  stormFront.bridgeFlooded = stormFront.progress >= 0.62;
  return stormFront;
}

export function isRainingAt(x, y) {
  return y < stormFront.rainLine;
}

export function stormLabel() {
  const p = stormFront.progress;
  if (p < 0.3) return 'STORM FRONT: distant thunder';
  if (p < 0.62) return 'STORM FRONT: rain on the high terraces';
  if (p < 0.9) return 'STORM FRONT: low bridge flooded — cut closed';
  return 'STORM FRONT: mountain sealing shut';
}

// The fork decision, priced in the open: what the Terrace Cut saves and what
// it costs, against the safe pan-mountain road. Shown on the decision card.
export function forkPriceCard(freshness) {
  return {
    cut: {
      title: 'TERRACE CUT',
      saves: 'saves ~6 s',
      costs: stormFront.bridgeFlooded
        ? 'BRIDGE FLOODED — CLOSED'
        : 'freshness −12 · bumpy · slip risk',
      open: !stormFront.bridgeFlooded,
    },
    road: {
      title: 'PAN-MOUNTAIN ROAD',
      saves: 'the long way round',
      costs: 'freshness safe · dry grip',
      open: true,
    },
    freshnessNow: Math.round(freshness),
  };
}
