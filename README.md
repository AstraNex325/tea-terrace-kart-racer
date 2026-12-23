# TERRACE THUNDER: race the fresh tea leaves down the Yunling terraces to the roasting house before the afternoon storm front seals the mountain

[![make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/AstraNex325/tea-terrace-kart-racer/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/AstraNex325/tea-terrace-kart-racer/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

Entry for the [make.fun kart racer bounty](https://make.fun/bounty/best-kart-racer-game-20261222-1600).

You are a tea-runner on the Yunling terraces. Dawn-picked leaves wilt by the
minute, the roasting house pays by freshness grade, and every afternoon a
storm front rolls over the ridge, rains on the high terraces, floods the low
bridge and seals the mountain. Six karts, three laps a day, five days of
season: at the fork you choose, priced in the open — the bumpy Terrace Cut
that saves seconds and bruises the basket, or the safe pan-mountain road
past the repair shed. Items (ginger boost, rain cover, mud bomb, fresh
sprig) keep last place dangerous; tyres, motor heat and frame rattle wear
down and mend at the shed; coins buy refits between days; the race recorder
stamps every finish next to the grade.

## Play

```sh
node serve.ts          # then open http://localhost:8080
```

WASD / arrow keys drive, SHIFT drifts to charge a boost, SPACE or click uses
the item, holding the mouse steers and throttles, ENTER advances screens.
Static files under `game/`, no network requests, no build step.

## Layout

- `game/src/track.js` — the terrace circuit, the Terrace Cut, pads, shed
- `game/src/storm.js` — the storm front and the fork price card
- `game/src/freshness.js` — leaf freshness, grades and basket pricing
- `game/src/damage.js` — tyres / motor / frame wear and the repair shed
- `game/src/season.js` — five-day season log and the refit catalog
- `game/src/race.js`, `physics.js`, `ai.js`, `items.js` — simulation
- `game/src/render.js`, `hud.js` — bright terraces, HUD, report screens
- `main.ts` — hand-in: copies `game/` + `screenshots/`, writes the dossier
