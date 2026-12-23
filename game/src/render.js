// Rendering: bright tea terraces in flat colour — contour bands of green,
// pale gravel road with red-white kerbs, the bumpy Terrace Cut, the roasting
// house at the gate, and the storm front as a slate cloud wall eating the
// north. The static world is pre-rendered once; karts, pads and weather are
// drawn live each frame.
import { WORLD, TRACK_HALF_WIDTH, SHORTCUT_HALF_WIDTH, ITEM_KINDS } from './config.js';
import { track, FORK, itemPads, boostPads, repairShed, startLine, surfaceAt } from './track.js';
import { mudBombs } from './items.js';
import { stormFront } from './storm.js';
import { mulberry32 } from './race.js';

let worldCanvas = null;

function pathFromSamples(ctx, samples, close = true) {
  ctx.beginPath();
  samples.forEach((s, i) => (i === 0 ? ctx.moveTo(s.x, s.y) : ctx.lineTo(s.x, s.y)));
  if (close) ctx.closePath();
}

function drawTerraces(ctx, rng) {
  const grad = ctx.createLinearGradient(0, 0, 0, WORLD.h);
  grad.addColorStop(0, '#a7e08b');
  grad.addColorStop(0.55, '#7cc96a');
  grad.addColorStop(1, '#5db45c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  // Contour terrace bands sweeping across the mountain.
  const bandColors = ['#8fd47a', '#6fbf63', '#97da82', '#65b45e', '#a5e28d', '#74c468'];
  for (let band = 0; band < 15; band++) {
    ctx.fillStyle = bandColors[band % bandColors.length];
    ctx.beginPath();
    const yBase = band * 118 - 40;
    ctx.moveTo(0, yBase + 90);
    for (let x = 0; x <= WORLD.w; x += 160) {
      ctx.quadraticCurveTo(x + 80, yBase + 40 + Math.sin(x / 340 + band) * 46, x + 160, yBase + 90 + Math.sin((x + 160) / 340 + band) * 30);
    }
    ctx.lineTo(WORLD.w, yBase + 190);
    ctx.lineTo(0, yBase + 190);
    ctx.closePath();
    ctx.globalAlpha = 0.55;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(255,255,240,0.5)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // Tea bush rows: dotted arcs of deep green.
  for (let i = 0; i < 2600; i++) {
    const x = rng() * WORLD.w, y = rng() * WORLD.h;
    if (surfaceAt(x, y).kind !== 'grass') continue;
    ctx.fillStyle = rng() > 0.5 ? '#3e8f47' : '#2f7d3c';
    ctx.beginPath();
    ctx.arc(x, y, 5 + rng() * 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(190,242,160,0.8)';
    ctx.beginPath();
    ctx.arc(x - 2, y - 2, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // The river along the valley floor.
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 54;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-40, 1620);
  ctx.quadraticCurveTo(700, 1540, 1350, 1600);
  ctx.quadraticCurveTo(1900, 1650, 2450, 1560);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 6;
  ctx.setLineDash([26, 34]);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawRoad(ctx) {
  const samples = track.samples;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // Terrace Cut first (under the main road at both ends).
  pathFromSamples(ctx, FORK.cut, false);
  ctx.strokeStyle = '#a9805a';
  ctx.lineWidth = SHORTCUT_HALF_WIDTH * 2 + 14;
  ctx.stroke();
  pathFromSamples(ctx, FORK.cut, false);
  ctx.strokeStyle = '#d9b380';
  ctx.lineWidth = SHORTCUT_HALF_WIDTH * 2;
  ctx.stroke();
  // Stones on the cut.
  const rng = mulberry32(99);
  ctx.fillStyle = '#b08d5f';
  for (const p of FORK.cut) {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(p.x + (rng() - 0.5) * 56, p.y + (rng() - 0.5) * 56, 3 + rng() * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Low stone bridge at the middle of the cut.
  const bridge = FORK.cut[Math.floor(FORK.cut.length * FORK.bridgeT)];
  ctx.save();
  ctx.translate(bridge.x, bridge.y);
  ctx.rotate(Math.atan2(FORK.cut[24].y - FORK.cut[18].y, FORK.cut[24].x - FORK.cut[18].x));
  ctx.fillStyle = '#8a6d4b';
  ctx.fillRect(-58, -SHORTCUT_HALF_WIDTH - 8, 116, (SHORTCUT_HALF_WIDTH + 8) * 2);
  ctx.fillStyle = '#c9a876';
  for (let i = -5; i <= 5; i++) ctx.fillRect(i * 11 - 4, -SHORTCUT_HALF_WIDTH - 4, 8, (SHORTCUT_HALF_WIDTH + 4) * 2);
  ctx.restore();
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LOW BRIDGE', bridge.x, bridge.y + SHORTCUT_HALF_WIDTH + 30);

  // Main road: dark edge, pale gravel, kerbs, centre dashes.
  pathFromSamples(ctx, samples);
  ctx.strokeStyle = '#9c7c50';
  ctx.lineWidth = TRACK_HALF_WIDTH * 2 + 18;
  ctx.stroke();
  pathFromSamples(ctx, samples);
  ctx.strokeStyle = '#efe3c2';
  ctx.lineWidth = TRACK_HALF_WIDTH * 2;
  ctx.stroke();
  for (const side of [-1, 1]) {
    ctx.beginPath();
    samples.forEach((s, i) => {
      const x = s.x + s.nx * side * (TRACK_HALF_WIDTH - 7);
      const y = s.y + s.ny * side * (TRACK_HALF_WIDTH - 7);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 13;
    ctx.setLineDash([30, 30]);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineDashOffset = 30;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
  }
  pathFromSamples(ctx, samples);
  ctx.strokeStyle = 'rgba(180,140,80,0.65)';
  ctx.lineWidth = 5;
  ctx.setLineDash([22, 30]);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawStartGate(ctx) {
  const s = startLine;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(Math.atan2(s.ty, s.tx));
  // Chequered finish line — the line you cross first.
  const cell = 16;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 9; col++) {
      ctx.fillStyle = (row + col) % 2 ? '#111827' : '#ffffff';
      ctx.fillRect(-cell + row * cell, -TRACK_HALF_WIDTH + col * cell + 2, cell, cell);
    }
  }
  // Gantry posts and banner.
  ctx.fillStyle = '#7c4a21';
  ctx.fillRect(-8, -TRACK_HALF_WIDTH - 34, 16, 40);
  ctx.fillRect(-8, TRACK_HALF_WIDTH - 6, 16, 40);
  ctx.fillStyle = '#166534';
  ctx.fillRect(-14, -TRACK_HALF_WIDTH - 40, 28, (TRACK_HALF_WIDTH + 40) * 2);
  ctx.fillStyle = '#fef9c3';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.save();
  ctx.rotate(Math.PI / 2);
  ctx.fillText('ROASTING HOUSE GATE — FINISH', 0, 7);
  ctx.restore();
  ctx.restore();
}

function drawBuilding(ctx, x, y, w, h, roof, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(x - w / 2 + 6, y - h / 2 + 8, w, h);
  ctx.fillStyle = '#fff7e0';
  ctx.fillRect(x - w / 2, y - h / 2, w, h);
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 14, y - h / 2);
  ctx.lineTo(x, y - h / 2 - 40);
  ctx.lineTo(x + w / 2 + 14, y - h / 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7c4a21';
  ctx.fillRect(x - 14, y + h / 2 - 42, 28, 42);
  ctx.fillStyle = '#bae6fd';
  ctx.fillRect(x - w / 2 + 14, y - 12, 26, 26);
  ctx.fillRect(x + w / 2 - 40, y - 12, 26, 26);
  ctx.fillStyle = '#14532d';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x, y + h / 2 + 26);
}

function drawSign(ctx, x, y, text, color) {
  ctx.fillStyle = '#7c4a21';
  ctx.fillRect(x - 4, y, 8, 44);
  ctx.fillStyle = color;
  const w = ctx.measureText(text).width + 34;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 34, w, 36, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y - 9);
}

export function buildWorldCanvas() {
  if (worldCanvas) return worldCanvas;
  const canvas = document.createElement('canvas');
  canvas.width = WORLD.w;
  canvas.height = WORLD.h;
  const ctx = canvas.getContext('2d');
  const rng = mulberry32(20261223);
  drawTerraces(ctx, rng);
  drawRoad(ctx);
  drawStartGate(ctx);
  // Roasting house by the gate, repair shed by the start straight.
  drawBuilding(ctx, startLine.x - 210, startLine.y + 150, 190, 120, '#b91c1c', 'ROASTING HOUSE');
  drawBuilding(ctx, repairShed.x, repairShed.y, 150, 104, '#0369a1', 'REPAIR SHED');
  ctx.strokeStyle = 'rgba(3,105,161,0.8)';
  ctx.lineWidth = 5;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.arc(repairShed.x, repairShed.y, repairShed.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Fork signposts where the decision happens.
  const entry = track.samples[FORK.entry];
  ctx.font = 'bold 19px system-ui, sans-serif';
  drawSign(ctx, entry.x - 130, entry.y - 120, 'TERRACE CUT: fast, bruising', '#b45309');
  drawSign(ctx, entry.x + 150, entry.y - 150, 'PAN-MOUNTAIN ROAD: safe', '#166534');
  // Pine trees scattered off the road.
  for (let i = 0; i < 130; i++) {
    const x = rng() * WORLD.w, y = rng() * WORLD.h;
    if (surfaceAt(x, y).kind !== 'grass') continue;
    ctx.fillStyle = '#166534';
    ctx.beginPath();
    ctx.moveTo(x, y - 34);
    ctx.lineTo(x - 17, y + 14);
    ctx.lineTo(x + 17, y + 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(x, y - 20, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  worldCanvas = canvas;
  return canvas;
}

export function drawKart(ctx, kart, isPlayer, time) {
  ctx.save();
  ctx.translate(kart.x, kart.y);
  const spin = kart.spinTime > 0 ? kart.spinAngle : 0;
  ctx.rotate(kart.heading + spin);
  // Shadow and boost flame.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(3, 7, 30, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  if (kart.boostTime > 0) {
    const flicker = 26 + Math.sin(time * 40 + kart.slot) * 9;
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(-26, -9); ctx.lineTo(-26 - flicker, 0); ctx.lineTo(-26, 9);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(-26, -5); ctx.lineTo(-26 - flicker * 0.6, 0); ctx.lineTo(-26, 5);
    ctx.closePath(); ctx.fill();
  }
  if (kart.drifting) {
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(-20, side * 17, 8 + Math.sin(time * 24) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Wheels, body, nose.
  ctx.fillStyle = '#1f2937';
  for (const [wx, wy] of [[16, -17], [16, 17], [-16, -18], [-16, 18]]) {
    ctx.beginPath();
    ctx.roundRect(wx - 8, wy - 6, 16, 12, 4);
    ctx.fill();
  }
  ctx.fillStyle = kart.color;
  ctx.beginPath();
  ctx.roundRect(-26, -16, 54, 32, 12);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.roundRect(8, -11, 18, 22, 7);
  ctx.fill();
  ctx.fillStyle = kart.color;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(kart.slot + 1), 17, 5);
  // Driver helmet.
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(-2, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = kart.color;
  ctx.beginPath();
  ctx.arc(-2, 0, 10, Math.PI * 0.9, Math.PI * 2.1);
  ctx.fill();
  // The leaf basket — the cargo that pays.
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.roundRect(-34, -14, 14, 28, 4);
  ctx.fill();
  ctx.fillStyle = '#22c55e';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(-28 + (i % 2) * 5, -10 + i * 5, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Name plate (and item bubble for the player).
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const label = kart.name;
  const w = ctx.measureText(label).width + 14;
  ctx.fillStyle = isPlayer ? '#e11d48' : 'rgba(17,24,39,0.72)';
  ctx.beginPath();
  ctx.roundRect(kart.x - w / 2, kart.y - 52, w, 21, 9);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, kart.x, kart.y - 37);
  if (isPlayer && kart.item) {
    const kind = ITEM_KINDS[kart.item];
    ctx.fillStyle = kind.color;
    ctx.beginPath();
    ctx.arc(kart.x, kart.y - 72, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(kind.label[0], kart.x, kart.y - 67);
  }
}

export function drawDynamicWorld(ctx, raceState, view, time) {
  const world = buildWorldCanvas();
  ctx.save();
  ctx.translate(view.w / 2, view.h / 2);
  ctx.scale(view.zoom, view.zoom);
  ctx.translate(-view.cx, -view.cy);
  ctx.drawImage(world, 0, 0);

  // Flooded bridge water over the cut.
  if (stormFront.bridgeFlooded) {
    const bridge = FORK.cut[Math.floor(FORK.cut.length * FORK.bridgeT)];
    ctx.fillStyle = 'rgba(56,150,220,0.82)';
    ctx.beginPath();
    ctx.ellipse(bridge.x, bridge.y, 130, 86, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(bridge.x - 60 + i * 40, bridge.y + Math.sin(time * 3 + i) * 8, 16, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BRIDGE FLOODED — CUT CLOSED', bridge.x, bridge.y - 96);
  }

  // Item baskets and boost pads.
  for (const pad of itemPads) {
    if (pad.taken > 0) continue;
    const bob = Math.sin(time * 3.4 + pad.x) * 3;
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath(); ctx.ellipse(pad.x, pad.y + 14, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b45309';
    ctx.beginPath(); ctx.roundRect(pad.x - 15, pad.y - 8 + bob, 30, 22, 5); ctx.fill();
    ctx.fillStyle = '#22c55e';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.arc(pad.x - 9 + i * 6, pad.y - 10 + bob, 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', pad.x, pad.y + 8 + bob);
  }
  for (const pad of boostPads) {
    ctx.save();
    ctx.translate(pad.x, pad.y);
    ctx.fillStyle = pad.taken > 0 ? 'rgba(249,115,22,0.35)' : '#f97316';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-24 + i * 20, -20);
      ctx.lineTo(-4 + i * 20, 0);
      ctx.lineTo(-24 + i * 20, 20);
      ctx.lineTo(-14 + i * 20, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  for (const bomb of mudBombs) {
    ctx.fillStyle = '#713f12';
    ctx.beginPath(); ctx.arc(bomb.x, bomb.y, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a16207';
    ctx.beginPath(); ctx.arc(bomb.x - 4, bomb.y - 4, 7, 0, Math.PI * 2); ctx.fill();
  }

  const sorted = [...raceState.karts].sort((a, b) => a.y - b.y);
  for (const kart of sorted) drawKart(ctx, kart, kart === raceState.player, time);

  drawStormFront(ctx, view, time);
  ctx.restore();
}

// The cloud wall and its rain, sweeping south as the front advances.
function drawStormFront(ctx, view, time) {
  const line = stormFront.rainLine;
  if (line < -200) return;
  const left = view.cx - view.w / view.zoom / 2 - 80;
  const right = view.cx + view.w / view.zoom / 2 + 80;
  const top = view.cy - view.h / view.zoom / 2 - 80;
  if (line > top) {
    ctx.fillStyle = 'rgba(71,85,105,0.30)';
    ctx.fillRect(left, top, right - left, Math.max(0, line - top));
    // Rain streaks inside the front.
    ctx.strokeStyle = 'rgba(191,219,254,0.75)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    const rng = mulberry32(4242);
    for (let i = 0; i < 240; i++) {
      const x = left + rng() * (right - left);
      const y = top + ((rng() * 900 + time * 620) % Math.max(60, line - top));
      ctx.moveTo(x, y);
      ctx.lineTo(x - 7, y + 22);
    }
    ctx.stroke();
  }
  // Scalloped cloud wall on the front line.
  for (let x = left; x < right; x += 92) {
    const bob = Math.sin(time * 1.6 + x / 130) * 7;
    ctx.fillStyle = '#475569';
    ctx.beginPath(); ctx.arc(x + 46, line + bob, 58, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.beginPath(); ctx.arc(x + 30, line - 22 + bob, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath(); ctx.arc(x + 62, line - 34 + bob, 30, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const labelX = Math.max(left + 260, Math.min(right - 260, view.cx));
  ctx.fillText('⚡ STORM FRONT ⚡', labelX, line + 58);
}
