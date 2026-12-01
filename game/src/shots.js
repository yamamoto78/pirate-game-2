// Saltwind — screenshots and self-test. ?shot=cover|trade|battle|storm stages one
// frozen, deterministic scene for the camera; ?selftest=1 plays the game for real
// (real key and mouse events) and writes the verdict into the page.
import { WIN_GOLD } from './config.js';
import { spawnEnemy, nearestPort } from './world.js';
import { tradePanelButtons } from './render.js';

function placePlayer(state, x, y, angle, sail) {
  const p = state.player;
  p.x = x; p.y = y; p.angle = angle; p.sail = sail; p.speed = 60;
  state.camera.x = x; state.camera.y = y;
}

export function stageShot(state, shot) {
  const p = state.player;
  state.view = state.view || { w: 1280, h: 800 };
  if (shot === 'cover') {
    // The cover: mid-voyage, ship under sail on the charted sea, a corsair on the
    // horizon, a frigate further off, and the cannon arc drawn on the water.
    placePlayer(state, 1500, 1300, -0.6, 1);
    state.wind.dir = -0.6; state.wind.strength = 5.5;
    p.gold = 320; p.cargo.rum = 6; p.cargo.spice = 4; p.food = 18; p.crew = 8;
    const c = spawnEnemy(state, 'corsair', 1980, 1050);
    c.angle = Math.PI * 0.75;
    const f = spawnEnemy(state, 'frigate', 2350, 1650);
    f.angle = Math.PI * 0.9;
    state.aim = { x: c.x, y: c.y };
    p.reload = 0;
    state.timeLeft = 390;
    state.phase = 'playing';
  } else if (shot === 'trade') {
    // Docked at Port Alvaro with the cargo and crew panel open.
    const port = nearestPort(state, 99999);
    const alvaro = state.ports.find((pt) => pt.id === 'alvaro');
    placePlayer(state, alvaro.x + 90, alvaro.y + 40, 0.4, 0);
    p.gold = 240; p.cargo.rum = 6; p.cargo.silk = 2; p.cargo.spice = 4; p.food = 14; p.crew = 7;
    state.docked = alvaro;
    state.tradeTab = 'trade';
    state.timeLeft = 320;
    state.phase = 'trade';
  } else if (shot === 'battle') {
    // A broadside in flight: cannonballs, smoke, splashes, a corsair taking fire.
    placePlayer(state, 1600, 1400, -0.5, 0.75);
    state.wind.dir = -0.5; state.wind.strength = 6;
    p.gold = 410; p.hull = 78; p.cargo.timber = 8; p.crew = 9; p.food = 12;
    const c = spawnEnemy(state, 'corsair', 1850, 1230);
    c.hull = 20; c.angle = Math.PI * 0.8;
    state.aim = { x: c.x, y: c.y };
    p.reload = 0;
    for (let i = -1; i <= 1; i++) {
      const a = Math.atan2(c.y - p.y, c.x - p.x) + i * 0.07;
      state.balls.push({
        x: p.x + Math.cos(a) * 160, y: p.y + Math.sin(a) * 160,
        vx: Math.cos(a) * 540, vy: Math.sin(a) * 540,
        from: 'player', damage: p.cannonDamage, life: 0.8,
      });
    }
    state.smokes.push({ x: p.x + 40, y: p.y - 10, t: 0.2, r: 10 });
    state.smokes.push({ x: p.x + 60, y: p.y + 14, t: 0.4, r: 14 });
    state.splashes.push({ x: c.x - 60, y: c.y + 40, t: 0.2, big: false });
    state.timeLeft = 280;
    state.phase = 'playing';
  } else if (shot === 'storm') {
    // A storm at sea: dark sky, rain, big waves, the wind rose spinning hard.
    placePlayer(state, 2300, 2000, 2.4, 0.5);
    state.wind.dir = 2.4; state.wind.strength = 9.5;
    state.storm.active = true; state.storm.t = 18;
    p.gold = 180; p.hull = 64; p.cargo.spice = 5; p.crew = 6;
    const c = spawnEnemy(state, 'corsair', 2500, 1750);
    c.angle = Math.PI;
    state.timeLeft = 200;
    state.phase = 'playing';
  }
  state.time = 42;
}

// ---- self-test: drives the real game with real events, 12 checks ----
function key(code) {
  window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }));
  window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
}
function keyDown(code) { window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })); }
function keyUp(code) { window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })); }
function clickAt(x, y) {
  const c = document.getElementById('game');
  const r = c.getBoundingClientRect();
  c.dispatchEvent(new MouseEvent('mousedown', { clientX: r.left + x, clientY: r.top + y, bubbles: true }));
  window.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
}
const wait = (ms) => new Promise((res) => setTimeout(res, ms));

export async function runSelfTest(api) {
  const results = [];
  const check = (name, ok) => results.push({ name, ok: !!ok });
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const nonBlank = () => {
    const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let sum = 0;
    for (let i = 0; i < d.length; i += 4013) sum += d[i] + d[i + 1] + d[i + 2];
    return sum > 0;
  };
  try {
    await wait(600);
    check('game boots and paints the sea', nonBlank());
    key('Enter');
    await wait(400);
    check('Enter sets sail (title -> playing)', api.state.phase === 'playing');
    const p = api.state.player;
    const x0 = p.x, y0 = p.y;
    key('KeyW'); await wait(120); key('KeyW'); await wait(120);
    check('sails rise to full', p.sail === 1);
    await wait(1200);
    check('the ship moves under sail', Math.hypot(p.x - x0, p.y - y0) > 40 && p.speed > 20);
    const a0 = p.angle;
    keyDown('KeyA'); await wait(500); keyUp('KeyA');
    check('the helm turns the ship', Math.abs(p.angle - a0) > 0.15);
    // wind: fast with it, slow into it
    api.state.wind.dir = p.angle; api.state.wind.strength = 6;
    await wait(1200);
    const fast = p.speed;
    api.state.wind.dir = p.angle + Math.PI;
    await wait(1200);
    const slow = p.speed;
    check('wind matters: with it faster than into it', fast > slow + 10);
    api.state.wind.dir = p.angle; api.state.wind.strength = 5;
    // cannons
    const balls0 = api.state.balls.length;
    key('Space');
    await wait(200);
    check('broadside fires three balls and starts the reload', api.state.balls.length >= balls0 + 3 && p.reload > 0);
    // cannonball damage: put a corsair dead ahead and fire at it
    const e = spawnEnemy(api.state, 'corsair', p.x + Math.cos(p.angle) * 220, p.y + Math.sin(p.angle) * 220);
    e.angle = p.angle + Math.PI;
    const hull0 = e.hull;
    api.state.aim = { x: e.x, y: e.y };
    p.reload = 0;
    key('Space');
    await wait(900);
    check('cannonballs damage the enemy', e.hull < hull0 || !api.state.enemies.includes(e));
    // docking and trade
    const port = api.state.ports.find((pt) => pt.id === 'alvaro');
    p.x = port.x + 90; p.y = port.y + 40; p.speed = 0;
    await wait(200);
    key('KeyE');
    await wait(300);
    check('docking opens the trade panel', api.state.phase === 'trade' && api.state.docked === port);
    p.gold = 500;
    const gold0 = p.gold, rum0 = p.cargo.rum || 0;
    const btns = tradePanelButtons(api.state);
    const buy = btns.find((b) => b.action.kind === 'buy' && b.action.good === 'rum' && b.action.n === 1);
    if (buy) clickAt(buy.x + buy.w / 2, buy.y + buy.h / 2);
    await wait(300);
    check('buying rum spends gold and fills the hold', p.gold < gold0 && (p.cargo.rum || 0) > rum0);
    const gold1 = p.gold;
    const sell = btns.find((b) => b.action.kind === 'sell' && b.action.good === 'rum' && b.action.n === 1);
    if (sell) clickAt(sell.x + sell.w / 2, sell.y + sell.h / 2);
    await wait(300);
    check('selling rum pays gold back', p.gold > gold1 && (p.cargo.rum || 0) < rum0 + 1);
    // crew + shipyard
    const crewTab = btns.find((b) => b.action.kind === 'tab' && b.action.id === 'crew');
    if (crewTab) clickAt(crewTab.x + crewTab.w / 2, crewTab.y + crewTab.h / 2);
    await wait(200);
    const crew0 = p.crew;
    const btns2 = tradePanelButtons(api.state);
    const hire = btns2.find((b) => b.action.kind === 'hire');
    if (hire) clickAt(hire.x + hire.w / 2, hire.y + hire.h / 2);
    await wait(200);
    const shipTab = btns2.find((b) => b.action.kind === 'tab' && b.action.id === 'ship');
    if (shipTab) clickAt(shipTab.x + shipTab.w / 2, shipTab.y + shipTab.h / 2);
    await wait(200);
    const btns3 = tradePanelButtons(api.state);
    const up = btns3.find((b) => b.action.kind === 'upgrade');
    if (up) clickAt(up.x + up.w / 2, up.y + up.h / 2);
    await wait(200);
    check('hiring crew and buying an upgrade work', p.crew > crew0 && p.upgrades.hold === 1);
    // close the panel, then the win line
    key('Escape');
    await wait(300);
    check('Esc closes the panel and sailing resumes', api.state.phase === 'playing');
    p.gold = WIN_GOLD - 5;
    p.cargo.rum = (p.cargo.rum || 0) + 2;
    const port2 = api.state.ports.find((pt) => pt.id === 'gilded');
    p.x = port2.x + 90; p.y = port2.y + 40; p.speed = 0;
    await wait(200);
    key('KeyE');
    await wait(300);
    const btns4 = tradePanelButtons(api.state);
    const sell2 = btns4.find((b) => b.action.kind === 'sell' && b.action.good === 'rum' && b.action.n === 1);
    if (sell2) clickAt(sell2.x + sell2.w / 2, sell2.y + sell2.h / 2);
    await wait(300);
    check('reaching 800 gold wins the voyage', api.state.phase === 'win');
  } catch (err) {
    results.push({ name: `self-test crashed: ${err.message}`, ok: false });
  }
  const passed = results.filter((r) => r.ok).length;
  const diag = `DIAG frames=${window.__frames} time=${api.state.time.toFixed(2)} dt=${window.__lastDt} phase=${api.state.phase} sail=${api.state.player.sail} speed=${api.state.player.speed.toFixed(1)}`;
  const div = document.getElementById('selftest');
  const text = `SELFTEST ${passed}/${results.length} ` + results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}`).join(' | ') + ' | ' + diag;
  if (div) div.textContent = text;
  document.title = `SELFTEST ${passed}/${results.length} ${passed === results.length ? 'PASS' : 'FAIL'}`;
}
