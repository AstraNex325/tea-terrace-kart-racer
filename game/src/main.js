// TERRACE THUNDER — main loop and screen flow: title grid, five days of
// racing down the Yunling terraces, season log and refits between days, and
// the finish report that stamps each basket's grade.
import { RIVALS, SEASON_DAYS } from './config.js';
import { race, startRace, stepRace, standings, playerPlace, useItem } from './race.js';
import { drawDynamicWorld } from './render.js';
import { drawHud, drawForkCard, drawTitlePanel, drawSeasonScreen, drawFinishReport, refitButtons } from './hud.js';
import { attachInput, drivingControls, wasPressed, endInputFrame, input } from './input.js';
import { resetSeason, seasonLog, recordDay, buyRefit, seasonStandings } from './season.js';
import { leafFreshness, freshnessGrade } from './freshness.js';
import { repairBill } from './damage.js';
import { finishGrade } from './recorder.js';
import { stageShot } from './shots.js';
import { ensureAudio, sfx } from './audio.js';
import { startLine } from './track.js';
import { stormFront } from './storm.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = Number(params.get('shot') || 0);
const seed = Number(params.get('seed') || 7);

let screen = 'title';   // title | race | report | season | verdict
let report = null;
let camera = { cx: startLine.x - 30, cy: startLine.y - 250, zoom: 0.75 };
let lastCountBeep = 99;
let bridgeWasFlooded = false;

function resize() {
  canvas.width = Math.min(1600, window.innerWidth);
  canvas.height = Math.min(1000, window.innerHeight);
}
window.addEventListener('resize', resize);
resize();
attachInput(canvas);

resetSeason(RIVALS.map((r) => r.name));
startRace(seed);
race.phase = 'grid';

if (shot >= 1 && shot <= 4) {
  const staged = stageShot(shot, seed);
  screen = staged.screen;
  camera = staged.camera;
  report = staged.report || null;
  canvas.width = 1280;
  canvas.height = 800;
}

function beginDay() {
  startRace(seed + seasonLog.day * 101);
  screen = 'race';
  lastCountBeep = 99;
  bridgeWasFlooded = false;
  status.textContent = `Day ${seasonLog.day} of ${SEASON_DAYS}: race the leaves down before the storm seals the mountain.`;
}

function finishDay() {
  const order = standings().map((k) => k.name);
  const place = playerPlace();
  const grade = freshnessGrade();
  const bill = repairBill();
  const note = place === 1 ? 'first home, basket singing' : 'storm priced into every corner';
  const entry = recordDay({
    order, playerPlace: place, grade: grade.grade,
    basketCoins: grade.pricePerBasket, bill, note,
  });
  const graded = finishGrade({
    place, grade: grade.grade, freshness: leafFreshness.value, totalTime: race.time,
  });
  report = {
    day: entry.day, place, grade: grade.grade, gradeLabel: grade.label,
    freshness: graded.freshness, basketCoins: entry.basketCoins,
    placePrize: entry.placePrize, bill: entry.bill, earned: entry.earned,
    totalTime: graded.totalTime, verdict: graded.verdict, order,
  };
  screen = 'report';
  sfx.fanfare();
  status.textContent = `Day ${entry.day} finished ${place} of 6, basket grade ${grade.grade}.`;
}

function update(dt) {
  if (shot) return;
  const clicked = input.clicks[0] || null;
  if (clicked) ensureAudio();
  if (screen === 'title') {
    if (wasPressed('enter') || clicked) { ensureAudio(); beginDay(); }
    return;
  }
  if (screen === 'race') {
    const controls = drivingControls(canvas.width);
    if (controls.useItem || (clicked && race.phase === 'racing')) {
      if (useItem(race.player)) sfx.item();
    }
    const wasCountdown = race.phase === 'countdown';
    stepRace(dt, controls);
    if (wasCountdown && race.phase === 'countdown') {
      const count = Math.ceil(race.countdown);
      if (count !== lastCountBeep && count >= 1) { lastCountBeep = count; sfx.count(); }
    }
    if (wasCountdown && race.phase === 'racing') sfx.go();
    if (!bridgeWasFlooded && stormFront.bridgeFlooded) {
      bridgeWasFlooded = true;
      sfx.thunder();
    }
    // Camera follows the player, leaning into the heading.
    const p = race.player;
    const lookX = p.x + Math.cos(p.heading) * 90;
    const lookY = p.y + Math.sin(p.heading) * 90;
    camera.cx += (lookX - camera.cx) * Math.min(1, dt * 4.5);
    camera.cy += (lookY - camera.cy) * Math.min(1, dt * 4.5);
    camera.zoom += ((p.boostTime > 0 ? 0.86 : 0.95) - camera.zoom) * Math.min(1, dt * 2);
    if (race.phase === 'finished') finishDay();
    return;
  }
  if (screen === 'report') {
    if (wasPressed('enter') || clicked) {
      screen = seasonLog.day >= SEASON_DAYS ? 'verdict' : 'season';
    }
    return;
  }
  if (screen === 'season') {
    if (clicked) {
      for (const button of refitButtons(canvas.width, canvas.height)) {
        if (clicked.x >= button.x && clicked.x <= button.x + button.w &&
            clicked.y >= button.y && clicked.y <= button.y + button.h) {
          if (buyRefit(button.refit.id)) sfx.item();
          return;
        }
      }
    }
    if (wasPressed('enter')) {
      seasonLog.day += 1;
      beginDay();
    }
    return;
  }
  if (screen === 'verdict') {
    if (wasPressed('enter') || clicked) {
      resetSeason(RIVALS.map((r) => r.name));
      startRace(seed);
      race.phase = 'grid';
      screen = 'title';
    }
  }
}

function drawVerdict(w, h) {
  ctx.fillStyle = 'rgba(20,83,45,0.5)';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.97)';
  ctx.beginPath(); ctx.roundRect(w / 2 - 380, 70, 760, h - 140, 16); ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#14532d';
  ctx.font = 'bold 42px system-ui, sans-serif';
  const table = seasonStandings();
  const champion = table[0];
  ctx.fillText(champion.name === 'YOU' ? '🏆 SEASON CHAMPION OF THE TERRACES' : `🏆 ${champion.name} TAKES THE SEASON`, w / 2, 150);
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillStyle = '#475569';
  ctx.fillText('Five days of dawn baskets, storm fronts and priced shortcuts.', w / 2, 188);
  table.forEach((row, i) => {
    const y = 248 + i * 42;
    ctx.fillStyle = row.name === 'YOU' ? '#e11d48' : '#334155';
    ctx.font = row.name === 'YOU' ? 'bold 26px system-ui, sans-serif' : '24px system-ui, sans-serif';
    ctx.fillText(`${i + 1}. ${row.name} — ${row.points} pts`, w / 2, y);
  });
  ctx.fillStyle = '#b45309';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(`Coins banked: ${seasonLog.coins} · refits fitted: ${seasonLog.ownedRefits.length}`, w / 2, 248 + table.length * 42 + 16);
  ctx.fillStyle = '#e11d48';
  ctx.fillText('▶ ENTER — new season', w / 2, h - 110);
  ctx.textAlign = 'left';
}

let last = performance.now();
let accumulator = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  accumulator += dt;
  const step = 1 / 60;
  while (accumulator >= step) {
    update(step);
    accumulator -= step;
  }
  endInputFrame();

  const w = canvas.width, h = canvas.height;
  ctx.fillStyle = '#7cc96a';
  ctx.fillRect(0, 0, w, h);
  drawDynamicWorld(ctx, race, { ...camera, w, h }, shot ? 12.5 : now / 1000);
  if (screen === 'title') {
    drawHud(ctx, race, 1, w, h);
    drawTitlePanel(ctx, w, h);
  } else if (screen === 'race') {
    drawHud(ctx, race, playerPlace(), w, h);
    if (race.time < race.forkCardUntil) drawForkCard(ctx, w, h);
  } else if (screen === 'season') {
    drawSeasonScreen(ctx, w, h);
  } else if (screen === 'report' && report) {
    drawFinishReport(ctx, w, h, report);
  } else if (screen === 'verdict') {
    drawVerdict(w, h);
  }
  if (shot) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
