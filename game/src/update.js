// Saltwind — update: every rule of the game. Sailing and wind, cannons, enemies,
// trade, crew, storms, wrecks, upgrades, and the win and lose lines.
import { WORLD, COLORS, WIN_GOLD, TIME_LIMIT, GOODS, UPGRADES, ENEMY_TYPES, SHIP_BASE, WAGES_PER_CREW_PER_MIN, DOCK_RANGE, SALVAGE_RANGE } from './config.js';
import { clamp, lerp, angleLerp, dist } from './random.js';
import { cargoUsed, spawnEnemy, nearestEnemy, nearestPort, addFloat, addSplash, addSmoke, announce, clampToWorld } from './world.js';

// How well the wind fills the sails: 1.0 running with it, ~0.7 on a beam reach,
// 0.12 dead into it. Tacking matters: the wind is a real opponent.
export function windFactor(heading, windDir) {
  let a = Math.abs(heading - windDir) % (Math.PI * 2);
  if (a > Math.PI) a = Math.PI * 2 - a;
  return 0.12 + 0.88 * Math.pow(Math.cos(a / 2), 1.2);
}

export function fireBroadside(state) {
  const p = state.player;
  if (p.reload > 0 || state.phase !== 'playing') return false;
  const aim = state.aim || { x: p.x + Math.cos(p.angle) * 300, y: p.y + Math.sin(p.angle) * 300 };
  const base = Math.atan2(aim.y - p.y, aim.x - p.x);
  for (let i = -1; i <= 1; i++) {
    const a = base + i * 0.07;
    state.balls.push({
      x: p.x + Math.cos(a) * 26, y: p.y + Math.sin(a) * 26,
      vx: Math.cos(a) * 540, vy: Math.sin(a) * 540,
      from: 'player', damage: p.cannonDamage, life: 1.1,
    });
  }
  const crewBonus = Math.max(0, p.crew - 4) * 0.12;
  const upBonus = p.upgrades.cannon * 0.15;
  p.reload = Math.max(1.1, p.cannonReload - crewBonus - upBonus) * (p.food <= 0 ? 1.5 : 1);
  state.stats.shots += 3;
  state.shake = 6;
  addSmoke(state, p.x + Math.cos(base) * 30, p.y + Math.sin(base) * 30);
  return true;
}

export function enemyFire(state, e) {
  const p = state.player;
  const base = Math.atan2(p.y - e.y, p.x - e.x);
  state.balls.push({
    x: e.x + Math.cos(base) * 24, y: e.y + Math.sin(base) * 24,
    vx: Math.cos(base) * 500, vy: Math.sin(base) * 500,
    from: 'enemy', damage: e.damage, life: 1.2,
  });
  e.reload = e.reloadMax;
  addSmoke(state, e.x + Math.cos(base) * 28, e.y + Math.sin(base) * 28);
}

export function buyGood(state, good, n) {
  const p = state.player;
  const port = state.docked;
  if (!port || !GOODS[good]) return false;
  const price = port.prices[good];
  const room = p.hold - cargoUsed(p);
  const count = Math.min(n, room, Math.floor(p.gold / price));
  if (count <= 0) return false;
  p.gold -= price * count;
  p.cargo[good] = (p.cargo[good] || 0) + count;
  return true;
}

export function sellGood(state, good, n) {
  const p = state.player;
  const port = state.docked;
  if (!port || !GOODS[good]) return false;
  const have = p.cargo[good] || 0;
  const count = Math.min(n, have);
  if (count <= 0) return false;
  p.cargo[good] -= count;
  p.gold += port.prices[good] * count;
  state.stats.earned += port.prices[good] * count;
  if (p.gold >= WIN_GOLD) { state.phase = 'win'; }
  return true;
}

export function sellAll(state, good) {
  return sellGood(state, good, 999);
}

export function hireCrew(state, n) {
  const p = state.player;
  const cost = 15 * n;
  const room = p.maxCrew - p.crew;
  const count = Math.min(n, room, Math.floor(p.gold / 15));
  if (count <= 0) return false;
  p.gold -= 15 * count;
  p.crew += count;
  return true;
}

export function buyUpgrade(state, id) {
  const p = state.player;
  const def = UPGRADES.find((u) => u.id === id);
  if (!def) return false;
  const level = p.upgrades[id];
  if (level >= def.costs.length) return false;
  const cost = def.costs[level];
  if (p.gold < cost) return false;
  p.gold -= cost;
  p.upgrades[id] = level + 1;
  if (id === 'hold') p.hold += 10;
  if (id === 'hull') { p.maxHull += 25; p.hull = p.maxHull; }
  if (id === 'crew') p.maxCrew += 4;
  if (id === 'cannon') p.cannonDamage += 5;
  return true;
}

export function repairHull(state) {
  const p = state.player;
  const missing = p.maxHull - p.hull;
  if (missing <= 0) return false;
  const cost = Math.ceil(missing * 0.6);
  if (p.gold < cost) return false;
  p.gold -= cost;
  p.hull = p.maxHull;
  return true;
}

function collideIslands(state, e, radius) {
  for (const is of state.islands) {
    const d = dist(e.x, e.y, is.x, is.y);
    const min = is.r + radius;
    if (d < min && d > 0.01) {
      const nx = (e.x - is.x) / d, ny = (e.y - is.y) / d;
      e.x = is.x + nx * min; e.y = is.y + ny * min;
      return is;
    }
  }
  for (const r of state.rocks) {
    const d = dist(e.x, e.y, r.x, r.y);
    const min = r.r + radius;
    if (d < min && d > 0.01) {
      const nx = (e.x - r.x) / d, ny = (e.y - r.y) / d;
      e.x = r.x + nx * min; e.y = r.y + ny * min;
      return r;
    }
  }
  return null;
}

export function update(state, input, dt) {
  if (state.phase !== 'playing') return;
  const p = state.player;
  state.time += dt;
  state.timeLeft = Math.max(0, TIME_LIMIT - state.time);
  if (state.timeLeft <= 0) { state.phase = 'over'; state.overReason = 'time'; return; }
  if (p.gold >= WIN_GOLD) { state.phase = 'win'; return; }

  // --- wind: slow drift toward a target, a new target every little while ---
  const w = state.wind;
  w.changeIn -= dt;
  if (w.changeIn <= 0) {
    w.changeIn = state.rng.range(16, 26);
    w.targetDir = w.dir + state.rng.range(-0.9, 0.9);
    w.targetStrength = state.storm.active ? state.rng.range(8, 10) : state.rng.range(2.5, 7);
  }
  w.dir = angleLerp(w.dir, w.targetDir, dt * 0.12);
  w.strength = lerp(w.strength, w.targetStrength, dt * 0.2);

  // --- storm: warning, then wild wind, rain and a hull tax on full sail ---
  const st = state.storm;
  if (!st.active) {
    st.nextIn -= dt;
    if (st.nextIn <= 5 && st.warnIn < 0) { st.warnIn = 5; announce(state, 'Storm brewing on the horizon!'); }
    if (st.nextIn <= 0) {
      st.active = true; st.t = 20; st.warnIn = -1;
      w.targetStrength = 9.5;
      announce(state, 'Storm! Lower your sails or take damage!');
    }
  } else {
    st.t -= dt;
    w.targetDir = w.dir + state.rng.range(-0.5, 0.5);
    if (p.sail > 0.6) p.hull -= 2 * dt;
    else if (p.sail > 0.3) p.hull -= 0.6 * dt;
    if (st.t <= 0) {
      st.active = false; st.nextIn = state.rng.range(60, 95);
      w.targetStrength = state.rng.range(3, 6);
      announce(state, 'The storm passes. The sea calms.');
    }
  }
  if (p.hull <= 0) { p.hull = 0; state.phase = 'over'; state.overReason = 'sunk'; return; }

  // --- helm: turn, sails, speed against the wind, cargo and crew ---
  const turn = (input.keys.has('ArrowLeft') || input.keys.has('KeyA') ? -1 : 0)
    + (input.keys.has('ArrowRight') || input.keys.has('KeyD') ? 1 : 0);
  if (input.pressed.has('ArrowUp') || input.pressed.has('KeyW')) p.sail = clamp(p.sail + 0.25, 0, 1);
  if (input.pressed.has('ArrowDown') || input.pressed.has('KeyS')) p.sail = clamp(p.sail - 0.25, 0, 1);
  const cargoFactor = 1 - Math.min(0.35, cargoUsed(p) * 0.012);
  const sailsFactor = 1 + p.upgrades.sails * 0.08;
  const foodFactor = p.food <= 0 ? 0.9 : 1;
  const windF = windFactor(p.angle, w.dir);
  const windSpeed = 0.5 + w.strength / 10;
  const targetSpeed = SHIP_BASE.maxSpeed * p.sail * windF * windSpeed * cargoFactor * sailsFactor * foodFactor;
  p.speed = lerp(p.speed, targetSpeed, dt * 0.8);
  p.angle += turn * SHIP_BASE.turnRate * dt * (0.35 + 0.65 * Math.min(1, Math.abs(p.speed) / 80));
  p.x += Math.cos(p.angle) * p.speed * dt;
  p.y += Math.sin(p.angle) * p.speed * dt;
  clampToWorld(state, p, 30);
  if (collideIslands(state, p, 16)) {
    p.speed *= 0.4;
    if (state.time - (p.lastBump || -9) > 1) { p.hull -= 3; p.lastBump = state.time; addFloat(state, p.x, p.y - 30, '-3 hull', '#ff9a7a'); }
  }
  if (p.hull <= 0) { p.hull = 0; state.phase = 'over'; state.overReason = 'sunk'; return; }

  // --- wages and food: the crew is paid by the minute and eats by the hour ---
  state.wageT += dt;
  if (state.wageT >= 60) {
    state.wageT = 0;
    const pay = p.crew * WAGES_PER_CREW_PER_MIN;
    p.gold = Math.max(0, p.gold - pay);
    announce(state, `Paid ${pay} gold in crew wages.`);
  }
  state.foodT += dt;
  if (state.foodT >= 90) {
    state.foodT = 0;
    const eat = p.crew * 1;
    p.food = Math.max(0, (p.cargo.food || 0) + p.food - eat);
    p.cargo.food = 0;
    if (p.food <= 0) announce(state, 'Out of food! The crew is hungry and slow.');
  }

  // --- prices drift at every port ---
  state.priceT += dt;
  if (state.priceT >= 30) {
    state.priceT = 0;
    for (const port of state.ports) {
      for (const k of Object.keys(port.prices)) {
        const base = GOODS[k].base * port.mods[k];
        port.prices[k] = Math.round(clamp(port.prices[k] * state.rng.range(0.92, 1.08), base * 0.5, base * 2));
      }
    }
  }

  // --- floating wreck: sail close and press E to salvage ---
  state.wreckIn -= dt;
  if (!state.wreck && state.wreckIn <= 0) {
    state.wreckIn = state.rng.range(45, 70);
    let x = 0, y = 0, ok = false;
    for (let tries = 0; tries < 12 && !ok; tries++) {
      x = state.rng.range(200, WORLD.w - 200); y = state.rng.range(200, WORLD.h - 200);
      ok = state.islands.every((i) => dist(x, y, i.x, i.y) > i.r + 120);
    }
    if (ok) { state.wreck = { x, y }; announce(state, 'A wreck floats nearby — salvage it!'); }
  }
  if (state.wreck && input.pressed.has('KeyE') && dist(p.x, p.y, state.wreck.x, state.wreck.y) < SALVAGE_RANGE) {
    const gain = state.rng.int(15, 30);
    p.gold += gain;
    state.stats.earned += gain;
    addFloat(state, state.wreck.x, state.wreck.y - 20, `+${gain} gold`, COLORS.gold);
    announce(state, `Salvaged ${gain} gold from the wreck.`);
    state.wreck = null;
  }

  // --- docking: press E near a port to open the trade panel ---
  if (input.pressed.has('KeyE')) {
    const port = nearestPort(state, DOCK_RANGE);
    if (port) { state.docked = port; state.phase = 'trade'; state.tradeTab = 'trade'; return; }
  }

  // --- cannons: click the sea to aim, Space to fire at the nearest foe ---
  if (input.mouse.clicked || input.pressed.has('Space')) {
    const view = state.view;
    if (input.mouse.clicked && view) {
      state.aim = { x: state.camera.x + (input.mouse.x - view.w / 2), y: state.camera.y + (input.mouse.y - view.h / 2) };
    } else {
      const foe = nearestEnemy(state, 900);
      state.aim = foe ? { x: foe.x, y: foe.y } : { x: p.x + Math.cos(p.angle) * 300, y: p.y + Math.sin(p.angle) * 300 };
    }
    fireBroadside(state);
  }
  if (p.reload > 0) p.reload -= dt;

  // --- enemies: keep the sea busy, sail them, let them shoot ---
  state.spawnT -= dt;
  if (state.spawnT <= 0 && state.enemies.length < 4) {
    state.spawnT = state.rng.range(12, 18);
    const roll = state.rng.next();
    const type = roll < 0.45 ? 'corsair' : roll < 0.7 ? 'merchant' : (p.bounty >= 50 || state.time > 180 ? 'frigate' : 'corsair');
    const a = state.rng.range(0, Math.PI * 2);
    const d = state.rng.range(650, 900);
    const e = spawnEnemy(state, type, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d);
    clampToWorld(state, e, 40);
  }
  for (const e of state.enemies) {
    const d = dist(e.x, e.y, p.x, p.y);
    let desired = e.angle;
    if (e.type === 'merchant') {
      desired = d < 320 ? Math.atan2(e.y - p.y, e.x - p.x) : e.angle + 0.1;
    } else if (e.type === 'frigate' && p.bounty < 50) {
      // The navy patrols Fort Drake unless you have a bounty on your head.
      const fort = state.ports.find((pt) => pt.id === 'drake');
      desired = Math.atan2(fort.y - e.y, fort.x - e.x);
      if (d < 200) desired = Math.atan2(e.y - p.y, e.x - p.x);
    } else {
      desired = Math.atan2(p.y - e.y, p.x - e.x);
      if (d < e.range * 0.8) desired += Math.PI / 2.4; // cross your bow, don't ram
      if (d < e.range && e.reload <= 0 && e.damage > 0) enemyFire(state, e);
    }
    e.angle = angleLerp(e.angle, desired, dt * 0.9);
    e.speed = lerp(e.speed, e.maxSpeed, dt * 0.5);
    e.x += Math.cos(e.angle) * e.speed * dt;
    e.y += Math.sin(e.angle) * e.speed * dt;
    clampToWorld(state, e, 30);
    collideIslands(state, e, 14);
    if (e.reload > 0) e.reload -= dt;
  }
  // enemies keep their distance from each other
  for (let i = 0; i < state.enemies.length; i++) {
    for (let j = i + 1; j < state.enemies.length; j++) {
      const a = state.enemies[i], b = state.enemies[j];
      const d = dist(a.x, a.y, b.x, b.y);
      if (d < 60 && d > 0.01) {
        const nx = (a.x - b.x) / d, ny = (a.y - b.y) / d;
        a.x += nx * (60 - d) / 2; a.y += ny * (60 - d) / 2;
        b.x -= nx * (60 - d) / 2; b.y -= ny * (60 - d) / 2;
      }
    }
  }

  // --- cannonballs: fly, hit ships, splash in the sea ---
  for (let i = state.balls.length - 1; i >= 0; i--) {
    const b = state.balls[i];
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    let dead = b.life <= 0;
    if (!dead && (b.x < 0 || b.x > WORLD.w || b.y < 0 || b.y > WORLD.h)) dead = true;
    if (!dead && b.from === 'player') {
      for (let j = state.enemies.length - 1; j >= 0; j--) {
        const e = state.enemies[j];
        if (dist(b.x, b.y, e.x, e.y) < 26) {
          e.hull -= b.damage;
          state.stats.hits++;
          addFloat(state, e.x, e.y - 26, `-${b.damage}`, '#ffd27a');
          addSmoke(state, b.x, b.y);
          if (e.hull <= 0) {
            state.enemies.splice(j, 1);
            p.gold += e.salvage;
            state.stats.earned += e.salvage;
            state.stats.sunk++;
            addFloat(state, e.x, e.y - 30, `Sunk! +${e.salvage} gold`, COLORS.gold);
            announce(state, `Sunk a ${e.name}! Salvaged ${e.salvage} gold.`);
            if (e.type === 'merchant') { p.bounty += 50; announce(state, 'The navy has put a bounty on your head!'); }
          }
          dead = true;
          break;
        }
      }
    }
    if (!dead && b.from === 'enemy') {
      if (dist(b.x, b.y, p.x, p.y) < 24) {
        p.hull -= b.damage;
        addFloat(state, p.x, p.y - 30, `-${b.damage}`, '#ff9a7a');
        state.shake = 5;
        dead = true;
        if (p.hull <= 0) { p.hull = 0; state.phase = 'over'; state.overReason = 'sunk'; return; }
      }
    }
    if (!dead) {
      for (const is of state.islands) {
        if (dist(b.x, b.y, is.x, is.y) < is.r) { addSplash(state, b.x, b.y, false); dead = true; break; }
      }
    }
    if (dead) {
      if (b.life > 0) addSplash(state, b.x, b.y, false);
      state.balls.splice(i, 1);
    }
  }

  // --- effects and camera ---
  for (let i = state.splashes.length - 1; i >= 0; i--) { state.splashes[i].t += dt; if (state.splashes[i].t > 0.7) state.splashes.splice(i, 1); }
  for (let i = state.smokes.length - 1; i >= 0; i--) { state.smokes[i].t += dt; state.smokes[i].r += dt * 14; if (state.smokes[i].t > 0.9) state.smokes.splice(i, 1); }
  for (let i = state.floats.length - 1; i >= 0; i--) { state.floats[i].t += dt; state.floats[i].y -= dt * 26; if (state.floats[i].t > 1.2) state.floats.splice(i, 1); }
  if (state.messageT > 0) state.messageT -= dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 18);
  const vw = state.view ? state.view.w : 1280;
  const vh = state.view ? state.view.h : 800;
  const tx = clamp(p.x, vw / 2, WORLD.w - vw / 2);
  const ty = clamp(p.y, vh / 2, WORLD.h - vh / 2);
  state.camera.x = lerp(state.camera.x, tx, dt * 3);
  state.camera.y = lerp(state.camera.y, ty, dt * 3);
}
