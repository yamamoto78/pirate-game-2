// Saltwind — the world: one state object holding the ship, the sea, the ports,
// the enemies, the weather and every event. Created fresh from a seed.
import { WORLD, PORTS, ISLANDS, ROCKS, GOODS, SHIP_BASE, ENEMY_TYPES } from './config.js';
import { makeRng, clamp } from './random.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const ports = PORTS.map((p) => ({
    ...p,
    prices: Object.fromEntries(
      Object.entries(GOODS).map(([k, g]) => [k, Math.round(g.base * p.mods[k] * rng.range(0.92, 1.08))]),
    ),
  }));
  const state = {
    seed,
    rng,
    time: 0,
    timeLeft: 480,
    phase: 'title', // title | playing | trade | over | win
    wind: { dir: rng.range(0, Math.PI * 2), strength: rng.range(3, 6), targetDir: 0, targetStrength: 5, changeIn: 18 },
    player: {
      x: 560, y: 1980, angle: -Math.PI / 2, speed: 0, sail: 0.5,
      hull: SHIP_BASE.maxHull, maxHull: SHIP_BASE.maxHull,
      gold: 120, crew: 6, maxCrew: SHIP_BASE.maxCrew, food: 20,
      cargo: { rum: 0, silk: 0, spice: 0, timber: 0, food: 0 },
      hold: SHIP_BASE.hold,
      cannonDamage: SHIP_BASE.cannonDamage, cannonRange: SHIP_BASE.cannonRange,
      cannonReload: SHIP_BASE.cannonReload, reload: 0,
      upgrades: { hold: 0, cannon: 0, hull: 0, sails: 0, crew: 0 },
      bounty: 0, kills: 0,
    },
    ports,
    islands: ISLANDS.map((i) => ({ ...i })),
    rocks: ROCKS.map((r) => ({ ...r })),
    enemies: [],
    balls: [],
    splashes: [],
    smokes: [],
    floats: [], // floating damage / gold numbers
    wreck: null,
    wreckIn: 42,
    storm: { active: false, t: 0, nextIn: rng.range(55, 85), warnIn: -1 },
    camera: { x: 560, y: 1980 },
    docked: null,
    tradeTab: 'trade',
    message: '',
    messageT: 0,
    stats: { shots: 0, hits: 0, earned: 0, sunk: 0 },
    wageT: 0,
    foodT: 0,
    priceT: 0,
    spawnT: 14,
    shake: 0,
  };
  state.wind.targetDir = state.wind.dir;
  return state;
}

export function cargoUsed(player) {
  return Object.values(player.cargo).reduce((a, b) => a + b, 0);
}

export function cargoWeight(player) {
  return cargoUsed(player);
}

export function spawnEnemy(state, type, x, y) {
  const t = ENEMY_TYPES[type];
  const e = {
    type, name: t.name, x, y,
    angle: state.rng.range(0, Math.PI * 2),
    speed: 0, maxSpeed: t.speed,
    hull: t.hull, maxHull: t.hull,
    damage: t.damage, range: t.range, reloadMax: t.reload, reload: state.rng.range(1, 2.5),
    salvage: t.salvage, sail: t.sail, state: 'hunt', turn: 0,
  };
  state.enemies.push(e);
  return e;
}

export function nearestEnemy(state, maxDist) {
  let best = null; let bd = maxDist;
  for (const e of state.enemies) {
    const d = Math.hypot(e.x - state.player.x, e.y - state.player.y);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

export function nearestPort(state, maxDist) {
  let best = null; let bd = maxDist;
  for (const p of state.ports) {
    const d = Math.hypot(p.x - state.player.x, p.y - state.player.y);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

export function addFloat(state, x, y, text, color) {
  state.floats.push({ x, y, text, color: color || '#ffffff', t: 0 });
}

export function addSplash(state, x, y, big) {
  state.splashes.push({ x, y, t: 0, big: !!big });
}

export function addSmoke(state, x, y) {
  state.smokes.push({ x, y, t: 0, r: 6 });
}

export function announce(state, text) {
  state.message = text;
  state.messageT = 4;
}

export function clampToWorld(state, e, margin) {
  e.x = clamp(e.x, margin, WORLD.w - margin);
  e.y = clamp(e.y, margin, WORLD.h - margin);
}
