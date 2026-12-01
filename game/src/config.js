// Saltwind — configuration: one place for every number the game balances on.
// Ports, goods, ship stats, upgrades, enemies, events and the win line.
export const WORLD = { w: 3600, h: 2600 };

export const WIN_GOLD = 800;
export const TIME_LIMIT = 480; // seconds of voyage

export const COLORS = {
  seaDeep: '#0b3d4d',
  seaShallow: '#12707f',
  seaFoam: '#bfe8d8',
  sand: '#e8c97a',
  sandDark: '#c9a45c',
  palm: '#2e7d4f',
  rock: '#5b4a3a',
  playerSail: '#f5e6c4',
  playerTrim: '#e8a33d',
  navySail: '#f2f2ea',
  corsairSail: '#c0392b',
  merchantSail: '#7fb069',
  gold: '#f2c14e',
  hull: '#7a3b2e',
  parchment: '#f3e5c0',
  parchmentDark: '#d9c08a',
  ink: '#2b2118',
  danger: '#c0392b',
  ok: '#2e7d4f',
};

export const GOODS = {
  rum:    { name: 'Rum',    base: 12, icon: '◉' },
  silk:   { name: 'Silk',   base: 40, icon: '✦' },
  spice:  { name: 'Spice',  base: 30, icon: '✿' },
  timber: { name: 'Timber', base: 8,  icon: '▤' },
  food:   { name: 'Food',   base: 4,  icon: '●' },
};

export const PORTS = [
  { id: 'alvaro', name: 'Port Alvaro', x: 420,  y: 2100, blurb: 'Home port. Rum and timber are cheap here.', mods: { rum: 0.7, timber: 0.8, silk: 1.2, spice: 1.1, food: 1.0 } },
  { id: 'verde',  name: 'Isla Verde',  x: 600,  y: 500,  blurb: 'Spice gardens. Spice and food are cheap here.', mods: { spice: 0.7, food: 0.8, rum: 1.2, timber: 1.1, silk: 1.0 } },
  { id: 'coral',  name: 'Coral Cay',   x: 3100, y: 900,  blurb: 'Silk weavers. Silk is cheap here.', mods: { silk: 0.7, rum: 1.3, spice: 1.0, timber: 1.2, food: 1.1 } },
  { id: 'drake',  name: 'Fort Drake',  x: 2900, y: 400,  blurb: 'A navy fort. Timber and silk at fair prices.', mods: { timber: 0.9, silk: 0.9, rum: 1.1, spice: 1.2, food: 0.9 } },
  { id: 'gilded', name: 'Gilded Isle', x: 3200, y: 2250, blurb: 'The far isle. Everything sells dear here.', mods: { rum: 1.5, silk: 1.5, spice: 1.5, timber: 1.4, food: 1.2 } },
];

export const ISLANDS = [
  { x: 1500, y: 700,  r: 150, palms: 6 },
  { x: 2100, y: 1600, r: 190, palms: 8 },
  { x: 1100, y: 1500, r: 110, palms: 4 },
  { x: 2600, y: 1300, r: 130, palms: 5 },
  { x: 1800, y: 2300, r: 120, palms: 5 },
];

export const ROCKS = [
  { x: 1000, y: 1000, r: 34 }, { x: 2400, y: 800, r: 40 }, { x: 1600, y: 1200, r: 30 },
  { x: 2800, y: 1800, r: 44 }, { x: 800, y: 1800, r: 30 }, { x: 2100, y: 2100, r: 36 },
  { x: 1300, y: 400, r: 30 },  { x: 3400, y: 1500, r: 38 },
];

export const SHIP_BASE = {
  maxHull: 100,
  maxCrew: 12,
  hold: 20,
  cannonDamage: 12,
  cannonRange: 420,
  cannonReload: 2.2,
  maxSpeed: 150,
  turnRate: 1.7,
};

export const UPGRADES = [
  { id: 'hold',   name: 'Bigger Hold',    desc: '+10 cargo space',   costs: [60, 120, 200] },
  { id: 'cannon', name: 'Long Guns',      desc: '+5 cannon damage',  costs: [70, 140, 220] },
  { id: 'hull',   name: 'Ironclad Hull',  desc: '+25 max hull, full repair', costs: [60, 130, 210] },
  { id: 'sails',  name: 'Topsails',       desc: '+8% sailing speed', costs: [50, 110, 190] },
  { id: 'crew',   name: 'Crew Quarters',  desc: '+4 max crew',       costs: [40, 90, 160] },
];

export const ENEMY_TYPES = {
  corsair:  { name: 'Red Corsair',  hull: 42,  speed: 128, damage: 9,  range: 360, reload: 3.2, bounty: 0,  salvage: 14, sail: COLORS.corsairSail },
  frigate:  { name: "King's Frigate", hull: 120, speed: 96,  damage: 15, range: 400, reload: 3.8, bounty: 0,  salvage: 42, sail: COLORS.navySail },
  merchant: { name: 'Merchant Galleon', hull: 34, speed: 84, damage: 0, range: 0,   reload: 99,  bounty: 50, salvage: 22, sail: COLORS.merchantSail },
};

export const WAGES_PER_CREW_PER_MIN = 1;
export const FOOD_PER_CREW_PER_90S = 1;
export const DOCK_RANGE = 150;
export const SALVAGE_RANGE = 70;
