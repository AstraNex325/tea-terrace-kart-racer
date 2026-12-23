// TERRACE THUNDER — race the fresh tea leaves down the Yunling terraces to the
// roasting house before the afternoon storm front seals the mountain.
// Shared constants: race shape, kart tuning, item kinds, rival roster.
export const GAME_TITLE = 'TERRACE THUNDER';
export const GAME_TAGLINE =
  'Race the fresh tea leaves down the Yunling terraces to the roasting house before the afternoon storm front seals the mountain.';
export const TOTAL_LAPS = 3;
export const SEASON_DAYS = 5;
export const WORLD = { w: 2400, h: 1700 };
export const TRACK_HALF_WIDTH = 74;
export const SHORTCUT_HALF_WIDTH = 40;

export const KART_TUNING = {
  engine: 300,          // px/s^2 at full throttle
  brake: 420,
  reverseMax: 120,
  topSpeed: 415,        // px/s on dry gravel road
  shortcutTopSpeed: 330,// bumpy terrace cut caps speed, still shorter
  grassTopSpeed: 165,
  grip: 7.2,            // lateral velocity kill rate, dry
  rainGrip: 3.4,        // wet road: the kart slides wide
  driftGrip: 2.1,       // handbrake drift: slide on purpose, charge boost
  steerRate: 2.55,      // rad/s at speed
  drag: 0.55,
  boostTopSpeed: 560,
  boostAccel: 520,
};

export const ITEM_KINDS = {
  ginger:  { label: 'GINGER BOOST', color: '#f59e0b', blurb: 'Fiery boost burst' },
  cover:   { label: 'RAIN COVER',   color: '#38bdf8', blurb: 'Shields leaves from rain' },
  mud:     { label: 'MUD BOMB',     color: '#a16207', blurb: 'Drop behind: rivals spin once' },
  sprig:   { label: 'FRESH SPRIG',  color: '#22c55e', blurb: 'Restores leaf freshness' },
};
export const ITEM_ORDER = ['ginger', 'cover', 'mud', 'sprig'];

// The player plus five rival tea-runners, each with a home terrace and a habit.
export const RIVALS = [
  { name: 'YOU',     home: 'Roasting House', color: '#e11d48', skill: 1.0,  boldness: 0.5 },
  { name: 'MEI-LIN', home: 'East Terraces', color: '#2563eb', skill: 1.0, boldness: 0.85 },
  { name: 'OLD BAO', home: 'Pine Ridge',    color: '#16a34a', skill: 0.975, boldness: 0.25 },
  { name: 'SAN-SAN', home: 'River Bend',    color: '#9333ea', skill: 0.99,  boldness: 0.65 },
  { name: 'AH-KE',   home: 'Stone Steps',   color: '#ea580c', skill: 0.96,  boldness: 0.45 },
  { name: 'YUN-YUN', home: 'Cloud Gate',    color: '#0891b2', skill: 0.985, boldness: 0.75 },
];

export const PLACE_POINTS = [10, 7, 5, 3, 2, 1];
export const ORDINALS = ['1st', '2nd', '3rd', '4th', '5th', '6th'];
