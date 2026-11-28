// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
// One run is 1200 metres from the farmyard to the forest: the turkey escapes at 1200 m,
// and the farmer catches it when the gap behind closes to zero.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Metres of forest safety at the end of the run. */
export const ESCAPE_DISTANCE = 1200;

/** Pixels the world scrolls for one metre of distance. */
export const PX_PER_METRE = 10;

export const TURKEY = {
  x: 220,
  width: 64,
  height: 56,
  gravity: 2500,
  jumpVelocity: -960,
  doubleJumpVelocity: -860,
  invulnerable: 1.5,
  stumble: 0.55,
};

export const RUN = {
  startSpeed: 330,
  speedPerStage: 45,
  maxSpeed: 560,
};

export const LIVES = 3;

/** How far behind the turkey the farmer starts, in pixels. */
export const FARMER = {
  startGap: 260,
  maxGap: 320,
  catchGap: 0,
  hitCloses: 75,
  cornOpens: 6,
  recoverPerSecond: 9,
};

/** Obstacle kinds: what the turkey must jump over on its way out. */
export const OBSTACLE = {
  fence: { width: 26, height: 48 },
  bale: { width: 56, height: 56 },
  oven: { width: 88, height: 82 },
  knife: { width: 20, height: 64 },
  interval: 1.05,
  intervalJitter: 0.55,
  minInterval: 0.55,
  dodgePoints: 5,
};

export const CORN = {
  size: 26,
  points: 10,
  interval: 1.7,
  intervalJitter: 0.9,
};

/** The four stretches of the escape, by distance in metres. */
export const STAGES = [
  { at: 0, name: 'Farmyard', skyTop: '#f7b267', skyBottom: '#f4845f', hill: '#7a9e4b', ground: '#8a6a3b', far: '#5d7f3e' },
  { at: 300, name: 'Barnyard', skyTop: '#f4845f', skyBottom: '#e85d4a', hill: '#6d8f43', ground: '#7d5f33', far: '#527338' },
  { at: 700, name: 'Kitchen', skyTop: '#e8a34c', skyBottom: '#c96f3f', hill: '#8a6f4d', ground: '#6e4f2a', far: '#7a5c3a' },
  { at: 1000, name: 'Forest Edge', skyTop: '#f7b267', skyBottom: '#a8c686', hill: '#4e7a3a', ground: '#5d7a35', far: '#3e5c2e' },
];

/** How many obstacles and corn cobs can exist at once; the pools are allocated once, at boot. */
export const POOL_SIZE = 48;

export const PALETTE = {
  backdrop: '#2b1d12',
  turkey: '#8a5230',
  turkeyDark: '#6e3f22',
  tail: ['#a0522d', '#d2691e', '#e8a33c', '#c96f3f'],
  head: '#e8e0d0',
  wattle: '#e5534b',
  beak: '#f2a93b',
  farmerShirt: '#3b6ea5',
  farmerOveralls: '#2f4d6d',
  farmerSkin: '#e8b98a',
  farmerHat: '#d9c27a',
  knifeBlade: '#dfe3ea',
  knifeHandle: '#3a2a1a',
  ovenBody: '#4a4a52',
  ovenDoor: '#2b2b31',
  ovenFire: '#ff9a3c',
  fenceWood: '#7a5230',
  hay: '#e8c96a',
  corn: '#f2c94c',
  cornHusk: '#6da34a',
  panel: 'rgba(32, 20, 10, 0.88)',
  panelEdge: '#f2c94c',
  text: '#fff6e6',
  muted: '#e8d9b8',
  danger: '#ff5a4a',
  good: '#9be15d',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best escape is kept between visits (this browser only). */
export const BEST_KEY = 'turkey-run.best';
