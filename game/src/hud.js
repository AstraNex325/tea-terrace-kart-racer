// HUD and screens: lap/place/storm bar, leaf-freshness gauge with its grade
// price, damage bars, item slot, minimap, the fork price card, the season
// log with refit choices, and the finish report with the recorder trace.
import { GAME_TITLE, GAME_TAGLINE, TOTAL_LAPS, SEASON_DAYS, ITEM_KINDS, ORDINALS } from './config.js';
import { track, FORK, SAMPLE_COUNT } from './track.js';
import { stormFront, stormLabel, forkPriceCard } from './storm.js';
import { leafFreshness, freshnessGrade } from './freshness.js';
import { damageModel } from './damage.js';
import { seasonLog, refitCatalog, seasonStandings } from './season.js';
import { raceRecorder, formatTime } from './recorder.js';

function panel(ctx, x, y, w, h, fill = 'rgba(255,255,255,0.93)') {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,83,45,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function bar(ctx, x, y, w, h, share, color) {
  ctx.fillStyle = 'rgba(15,23,42,0.16)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
  ctx.fillStyle = color;
  const fw = Math.max(0, Math.min(1, share)) * w;
  if (fw > 2) { ctx.beginPath(); ctx.roundRect(x, y, fw, h, h / 2); ctx.fill(); }
}

export function drawMinimap(ctx, raceState, x, y, w, h) {
  panel(ctx, x, y, w, h, 'rgba(240,253,244,0.9)');
  const sx = (v) => x + 12 + (v / 2400) * (w - 24);
  const sy = (v) => y + 12 + (v / 1700) * (h - 24);
  ctx.strokeStyle = '#a9805a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  FORK.cut.forEach((p, i) => (i === 0 ? ctx.moveTo(sx(p.x), sy(p.y)) : ctx.lineTo(sx(p.x), sy(p.y))));
  ctx.stroke();
  ctx.strokeStyle = '#78716c';
  ctx.lineWidth = 5;
  ctx.beginPath();
  track.samples.forEach((s, i) => (i === 0 ? ctx.moveTo(sx(s.x), sy(s.y)) : ctx.lineTo(sx(s.x), sy(s.y))));
  ctx.closePath();
  ctx.stroke();
  // Storm front line on the minimap.
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 8, sy(Math.max(0, stormFront.rainLine)));
  ctx.lineTo(x + w - 8, sy(Math.max(0, stormFront.rainLine)));
  ctx.stroke();
  for (const kart of raceState.karts) {
    ctx.fillStyle = kart.color;
    ctx.beginPath();
    ctx.arc(sx(kart.x), sy(kart.y), kart === raceState.player ? 6 : 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
}

export function drawHud(ctx, raceState, place, w, h) {
  const p = raceState.player;
  // Top bar: day, lap, place, time, storm.
  panel(ctx, 14, 12, 560, 64);
  ctx.fillStyle = '#14532d';
  ctx.textAlign = 'left';
  ctx.font = 'bold 25px system-ui, sans-serif';
  ctx.fillText(`DAY ${seasonLog.day}/${SEASON_DAYS} · LAP ${Math.min(p.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 30, 42);
  ctx.font = 'bold 25px system-ui, sans-serif';
  ctx.fillStyle = '#e11d48';
  ctx.fillText(`${ORDINALS[place - 1]} of 6`, 330, 42);
  ctx.fillStyle = '#334155';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(formatTime(raceState.time), 462, 42);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#475569';
  ctx.fillText(stormLabel(), 30, 66);
  bar(ctx, 330, 54, 224, 11, stormFront.progress, '#475569');

  // Freshness gauge with live grade and price.
  const grade = freshnessGrade();
  panel(ctx, 14, h - 118, 356, 104);
  ctx.fillStyle = '#14532d';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText(`FRESHNESS ${Math.round(leafFreshness.value)}`, 30, h - 88);
  ctx.fillStyle = '#b45309';
  ctx.textAlign = 'right';
  ctx.fillText(`GRADE ${grade.grade} · ${grade.pricePerBasket} coins`, 354, h - 88);
  ctx.textAlign = 'left';
  bar(ctx, 30, h - 78, 324, 16, leafFreshness.value / 100,
    leafFreshness.value > 60 ? '#22c55e' : leafFreshness.value > 35 ? '#f59e0b' : '#dc2626');
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = '#475569';
  const cover = leafFreshness.covered > 0 ? ` · RAIN COVER ${Math.ceil(leafFreshness.covered)}s` : '';
  ctx.fillText(`${grade.label}${cover} — rain & bumps wilt the basket`, 30, h - 44);
  // Damage bars.
  const rows = [['TYRES', damageModel.tyres], ['MOTOR', damageModel.motor], ['FRAME', damageModel.frame]];
  rows.forEach(([label, value], i) => {
    const y = h - 34 + i * 0; // compact single row below handled next
    void y;
    const bx = 30 + i * 112;
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(label, bx, h - 26);
    bar(ctx, bx, h - 22, 96, 8, value / 100, value > 70 ? '#dc2626' : '#f59e0b');
  });

  // Item slot and speed, bottom right.
  panel(ctx, w - 252, h - 118, 238, 104);
  ctx.fillStyle = '#14532d';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('ITEM [SPACE]', w - 236, h - 88);
  if (p.item) {
    const kind = ITEM_KINDS[p.item];
    ctx.fillStyle = kind.color;
    ctx.beginPath(); ctx.roundRect(w - 236, h - 78, 206, 34, 9); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText(kind.label, w - 224, h - 55);
    ctx.fillStyle = '#475569';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(kind.blurb, w - 236, h - 28);
  } else {
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText('— drive over a ? basket —', w - 236, h - 52);
  }
  ctx.fillStyle = '#334155';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(p.speed * 0.24)} km/h`, w - 30, h - 88);
  ctx.textAlign = 'left';
  if (p.driftCharge > 0.05) bar(ctx, w - 236, h - 40, 206, 9, p.driftCharge, '#f97316');

  drawMinimap(ctx, raceState, w - 252, 12, 238, 168);

  // Standings tower under the minimap.
  const order = [...raceState.karts].sort((a, b) => b.progress - a.progress);
  panel(ctx, w - 252, 190, 238, 168);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#14532d';
  ctx.fillText('RACE ORDER', w - 236, 214);
  order.forEach((kart, i) => {
    const y = 240 + i * 20;
    ctx.fillStyle = kart.color;
    ctx.beginPath(); ctx.arc(w - 228, y - 5, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = kart === p ? '#e11d48' : '#334155';
    ctx.font = kart === p ? 'bold 16px system-ui, sans-serif' : '15px system-ui, sans-serif';
    ctx.fillText(`${i + 1}. ${kart.name}`, w - 214, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#64748b';
    ctx.fillText(kart.finished ? formatTime(kart.finishTime) : `lap ${Math.min(kart.lap, TOTAL_LAPS)}`, w - 30, y);
    ctx.textAlign = 'left';
  });

  if (raceState.time < raceState.messageUntil && raceState.message) {
    ctx.font = 'bold 27px system-ui, sans-serif';
    const tw = ctx.measureText(raceState.message).width + 44;
    panel(ctx, (w - tw) / 2, 92, tw, 48, 'rgba(20,83,45,0.92)');
    ctx.fillStyle = '#fef9c3';
    ctx.textAlign = 'center';
    ctx.fillText(raceState.message, w / 2, 125);
    ctx.textAlign = 'left';
  }
  if (raceState.phase === 'countdown') {
    ctx.fillStyle = 'rgba(20,83,45,0.9)';
    ctx.font = 'bold 120px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.max(1, Math.ceil(raceState.countdown))), w / 2, h / 2 - 40);
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('Fresh leaves aboard — beat the storm to the roasting house!', w / 2, h / 2 + 8);
    ctx.textAlign = 'left';
  }
}

// The fork decision card: both routes priced in the open before you commit.
export function drawForkCard(ctx, w, h) {
  const card = forkPriceCard(leafFreshness.value);
  const cw = 640, ch = 172, x = (w - cw) / 2, y = h - ch - 138;
  panel(ctx, x, y, cw, ch, 'rgba(255,251,235,0.96)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#92400e';
  ctx.font = 'bold 23px system-ui, sans-serif';
  ctx.fillText(`⚡ THE FORK — storm at ${Math.round(stormFront.progress * 100)}% · freshness ${card.freshnessNow} ⚡`, w / 2, y + 36);
  const halves = [
    { data: card.cut, hx: x + 18, color: '#b45309', arrow: '◀ steer LEFT onto the cut' },
    { data: card.road, hx: x + cw / 2 + 8, color: '#166534', arrow: 'stay RIGHT on the road ▶' },
  ];
  for (const half of halves) {
    ctx.fillStyle = half.data.open ? 'rgba(255,255,255,0.85)' : 'rgba(148,163,184,0.5)';
    ctx.beginPath(); ctx.roundRect(half.hx, y + 52, cw / 2 - 26, 102, 12); ctx.fill();
    ctx.strokeStyle = half.color; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = half.color;
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.fillText(half.data.title, half.hx + (cw / 2 - 26) / 2, y + 82);
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(half.data.saves, half.hx + (cw / 2 - 26) / 2, y + 108);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(half.data.costs, half.hx + (cw / 2 - 26) / 2, y + 130);
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(half.arrow, half.hx + (cw / 2 - 26) / 2, y + 148);
  }
  ctx.textAlign = 'left';
}

export function drawTitlePanel(ctx, w, h) {
  panel(ctx, 36, 92, 500, 262, 'rgba(255,255,255,0.94)');
  ctx.fillStyle = '#14532d';
  ctx.font = 'bold 42px system-ui, sans-serif';
  ctx.fillText(`🍃 ${GAME_TITLE}`, 62, 156);
  ctx.fillStyle = '#334155';
  ctx.font = '19px system-ui, sans-serif';
  const words = GAME_TAGLINE.split(' ');
  let line = '', ly = 192;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > 438) { ctx.fillText(line, 62, ly); ly += 26; line = word; }
    else line = line ? `${line} ${word}` : word;
  }
  ctx.fillText(line, 62, ly);
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = '#b45309';
  ctx.fillText('5-day season · freshness is money', 62, ly + 36);
  ctx.fillStyle = '#475569';
  ctx.font = '16px system-ui, sans-serif';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('WASD drive · SHIFT drift · SPACE item · mouse steers', 62, ly + 62);
  ctx.fillStyle = '#e11d48';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText('▶ Press ENTER or click to start Day 1', 62, 336);
  void w; void h;
}

export function refitButtons(w, h) {
  return refitCatalog.map((refit, i) => ({
    refit,
    x: w / 2 + 26,
    y: 168 + i * 76,
    w: 470,
    h: 64,
  }));
}

// Season log + refit choice between days.
export function drawSeasonScreen(ctx, w, h, hoverId = null) {
  ctx.fillStyle = 'rgba(20,83,45,0.45)';
  ctx.fillRect(0, 0, w, h);
  panel(ctx, 60, 44, w - 120, h - 88, 'rgba(255,255,255,0.97)');
  ctx.fillStyle = '#14532d';
  ctx.font = 'bold 36px system-ui, sans-serif';
  ctx.fillText(`📖 SEASON LOG — after Day ${Math.min(seasonLog.day, SEASON_DAYS)} of ${SEASON_DAYS}`, 96, 104);
  ctx.fillStyle = '#b45309';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`🪙 ${seasonLog.coins} coins`, w - 96, 104);
  ctx.textAlign = 'left';
  // Log entries.
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillStyle = '#334155';
  ctx.fillText('DAY-BY-DAY BASKETS', 96, 150);
  if (seasonLog.entries.length === 0) {
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillStyle = '#64748b';
    ctx.fillText('No days raced yet — the first basket is still on the bush.', 96, 184);
  }
  seasonLog.entries.forEach((entry, i) => {
    const y = 186 + i * 58;
    ctx.fillStyle = i % 2 ? 'rgba(220,252,231,0.7)' : 'rgba(254,249,195,0.7)';
    ctx.beginPath(); ctx.roundRect(92, y - 26, w / 2 - 140, 50, 10); ctx.fill();
    ctx.fillStyle = '#14532d';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(`Day ${entry.day}: ${ORDINALS[entry.playerPlace - 1]} · Grade ${entry.grade}`, 108, y);
    ctx.fillStyle = '#475569';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(`basket ${entry.basketCoins} + prize ${entry.placePrize} − repairs ${entry.bill} = ${entry.earned >= 0 ? '+' : ''}${entry.earned} coins · ${entry.note}`, 108, y + 20);
  });
  // Standings.
  const sy = 186 + Math.max(1, seasonLog.entries.length) * 58 + 26;
  ctx.fillStyle = '#334155';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('SEASON POINTS', 96, sy);
  seasonStandings().forEach((row, i) => {
    const y = sy + 30 + i * 24;
    ctx.fillStyle = row.name === 'YOU' ? '#e11d48' : '#475569';
    ctx.font = row.name === 'YOU' ? 'bold 17px system-ui, sans-serif' : '16px system-ui, sans-serif';
    ctx.fillText(`${i + 1}. ${row.name}`, 108, y);
    ctx.textAlign = 'right';
    ctx.fillText(`${row.points} pts`, w / 2 - 60, y);
    ctx.textAlign = 'left';
  });
  // Refit choices.
  ctx.fillStyle = '#334155';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('REFITS — click to buy for tomorrow', w / 2 + 26, 150);
  for (const button of refitButtons(w, h)) {
    const { refit } = button;
    const owned = seasonLog.ownedRefits.includes(refit.id);
    const afford = seasonLog.coins >= refit.cost;
    ctx.fillStyle = owned ? '#dcfce7' : hoverId === refit.id && afford ? '#fef9c3' : '#ffffff';
    ctx.beginPath(); ctx.roundRect(button.x, button.y, button.w, button.h, 12); ctx.fill();
    ctx.strokeStyle = owned ? '#22c55e' : afford ? '#b45309' : '#cbd5e1';
    ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#14532d';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText(`${owned ? '✓ ' : ''}${refit.name}`, button.x + 18, button.y + 27);
    ctx.textAlign = 'right';
    ctx.fillStyle = owned ? '#16a34a' : afford ? '#b45309' : '#94a3b8';
    ctx.fillText(owned ? 'FITTED' : `${refit.cost} coins`, button.x + button.w - 18, button.y + 27);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#64748b';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(refit.blurb, button.x + 18, button.y + 50);
  }
  ctx.fillStyle = '#e11d48';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(seasonLog.day > SEASON_DAYS ? '▶ ENTER — season verdict' : `▶ ENTER — start Day ${seasonLog.day + 1}`, w / 2, h - 66);
  ctx.textAlign = 'left';
}

// Finish report: place, basket grade and price, recorder trace, verdict.
export function drawFinishReport(ctx, w, h, report) {
  ctx.fillStyle = 'rgba(20,83,45,0.45)';
  ctx.fillRect(0, 0, w, h);
  panel(ctx, w / 2 - 430, 52, 860, h - 104, 'rgba(255,255,255,0.97)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#14532d';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(`🏁 DAY ${report.day} — ${ORDINALS[report.place - 1].toUpperCase()} AT THE ROASTING HOUSE`, w / 2, 118);
  ctx.fillStyle = '#334155';
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText(report.verdict, w / 2, 152);
  // Grade stamp.
  ctx.save();
  ctx.translate(w / 2 - 300, 268);
  ctx.rotate(-0.12);
  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(report.grade, 0, 14);
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(report.gradeLabel.toUpperCase(), 0, 44);
  ctx.restore();
  ctx.fillStyle = '#14532d';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText(`Freshness ${report.freshness} · basket ${report.basketCoins} coins`, w / 2 - 262, 392);
  ctx.fillStyle = '#475569';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText(`prize ${report.placePrize} · repairs ${report.bill} · net ${report.earned >= 0 ? '+' : ''}${report.earned} coins`, w / 2 - 262, 422);
  // Recorder panel.
  const rx = w / 2 - 90, ry = 186;
  panel(ctx, rx, ry, 470, 252, 'rgba(240,253,244,0.95)');
  ctx.fillStyle = '#14532d';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🎙 RACE RECORDER', rx + 22, ry + 36);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#334155';
  const lines = [
    `Total time ${report.totalTime} · top speed ${Math.round(raceRecorder.topSpeed * 0.24)} km/h`,
    `Lap splits: ${raceRecorder.lapTimes.map(formatTime).join('  ·  ') || '—'}`,
    `Route: Terrace Cut ×${raceRecorder.cutTaken} · Pan-Mountain Road ×${raceRecorder.roadTaken}`,
    `Items used: ${raceRecorder.itemsUsed.join(', ') || 'none'} · spins ${raceRecorder.spins} · shed stops ${raceRecorder.shedStops}`,
  ];
  lines.forEach((line, i) => ctx.fillText(line, rx + 22, ry + 72 + i * 28));
  // Speed trace.
  const trace = raceRecorder.speedTrace;
  if (trace.length > 2) {
    const tx = rx + 22, ty = ry + 196, tw = 426, th = 40;
    ctx.strokeStyle = '#cbd5e1';
    ctx.strokeRect(tx, ty, tw, th);
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    trace.forEach((speed, i) => {
      const px = tx + (i / (trace.length - 1)) * tw;
      const py = ty + th - Math.min(1, speed / 560) * th;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.fillStyle = '#64748b';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('speed trace', tx, ty - 6);
  }
  // Final order.
  ctx.fillStyle = '#14532d';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('FINAL ORDER', w / 2 - 400, 486);
  report.order.forEach((name, i) => {
    const x = w / 2 - 400 + (i % 3) * 280;
    const y = 518 + Math.floor(i / 3) * 30;
    ctx.fillStyle = name === 'YOU' ? '#e11d48' : '#475569';
    ctx.font = name === 'YOU' ? 'bold 18px system-ui, sans-serif' : '17px system-ui, sans-serif';
    ctx.fillText(`${i + 1}. ${name}`, x, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e11d48';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(report.day >= SEASON_DAYS ? '▶ ENTER — season verdict' : '▶ ENTER — season log & refits', w / 2, h - 84);
  ctx.textAlign = 'left';
  void SAMPLE_COUNT;
}
