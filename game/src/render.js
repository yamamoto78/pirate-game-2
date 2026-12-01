// Saltwind — render: everything the player sees. The charted sea, the ships,
// the cannon arc on the water, the HUD, the trade panel and the overlays.
import { WORLD, COLORS, GOODS, PORTS, UPGRADES, WIN_GOLD } from './config.js';
import { clamp } from './random.js';
import { cargoUsed } from './world.js';

function w2s(state, x, y) {
  const v = state.view;
  return { x: x - state.camera.x + v.w / 2, y: y - state.camera.y + v.h / 2 };
}

function drawSea(ctx, state) {
  const v = state.view;
  const g = ctx.createLinearGradient(0, 0, 0, v.h);
  g.addColorStop(0, COLORS.seaShallow);
  g.addColorStop(1, COLORS.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, v.w, v.h);
  const cam = state.camera;
  const ox = cam.x - v.w / 2, oy = cam.y - v.h / 2;
  // faint chart grid, like a sea chart's latitude lines
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  for (let gx = Math.floor(ox / 200) * 200; gx < ox + v.w; gx += 200) {
    ctx.beginPath(); ctx.moveTo(gx - ox, 0); ctx.lineTo(gx - ox, v.h); ctx.stroke();
  }
  for (let gy = Math.floor(oy / 200) * 200; gy < oy + v.h; gy += 200) {
    ctx.beginPath(); ctx.moveTo(0, gy - oy); ctx.lineTo(v.w, gy - oy); ctx.stroke();
  }
  // dotted trade routes between the ports
  ctx.strokeStyle = 'rgba(243,229,192,0.35)';
  ctx.setLineDash([2, 9]);
  ctx.lineWidth = 2;
  const order = ['alvaro', 'verde', 'coral', 'drake', 'gilded'];
  for (let i = 0; i < order.length - 1; i++) {
    const a = state.ports.find((p) => p.id === order[i]);
    const b = state.ports.find((p) => p.id === order[i + 1]);
    const sa = w2s(state, a.x, a.y), sb = w2s(state, b.x, b.y);
    ctx.beginPath(); ctx.moveTo(sa.x, sa.y); ctx.lineTo(sb.x, sb.y); ctx.stroke();
  }
  ctx.setLineDash([]);
  // a compass rose painted on the chart, south-east of the middle
  const cr = w2s(state, 1800, 1500);
  ctx.save();
  ctx.translate(cr.x, cr.y);
  ctx.strokeStyle = 'rgba(243,229,192,0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -64); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-6, -52); ctx.lineTo(0, -64); ctx.lineTo(6, -52); ctx.closePath();
    ctx.fillStyle = 'rgba(243,229,192,0.25)'; ctx.fill();
  }
  ctx.restore();
  // rolling wave strokes
  ctx.strokeStyle = 'rgba(191,232,216,0.28)';
  ctx.lineWidth = 2;
  const t = state.time;
  for (let i = 0; i < 46; i++) {
    const wx = ((i * 173 + t * 12) % (v.w + 120)) - 60;
    const wy = (i * 97) % (v.h + 60) - 30 + Math.sin(t * 0.7 + i) * 6;
    const len = 26 + (i % 3) * 12;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(wx + len / 2, wy - 5, wx + len, wy);
    ctx.stroke();
  }
}

function drawIsland(ctx, state, is) {
  const s = w2s(state, is.x, is.y);
  ctx.fillStyle = COLORS.sand;
  ctx.beginPath(); ctx.arc(s.x, s.y, is.r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.sandDark;
  ctx.beginPath(); ctx.arc(s.x, s.y, is.r * 0.72, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.palm;
  for (let i = 0; i < is.palms; i++) {
    const a = (i / is.palms) * Math.PI * 2 + is.x;
    const px = s.x + Math.cos(a) * is.r * 0.45;
    const py = s.y + Math.sin(a) * is.r * 0.45;
    ctx.beginPath(); ctx.arc(px, py, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = COLORS.palm; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py - 14); ctx.stroke();
  }
  // surf ring
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(s.x, s.y, is.r + 6 + Math.sin(state.time * 1.4) * 2, 0, Math.PI * 2); ctx.stroke();
}

function drawRock(ctx, state, r) {
  const s = w2s(state, r.x, r.y);
  ctx.fillStyle = COLORS.rock;
  ctx.beginPath();
  ctx.moveTo(s.x - r.r, s.y + r.r * 0.5);
  ctx.lineTo(s.x - r.r * 0.4, s.y - r.r);
  ctx.lineTo(s.x + r.r * 0.5, s.y - r.r * 0.7);
  ctx.lineTo(s.x + r.r, s.y + r.r * 0.4);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(s.x, s.y + 4, r.r + 3, 0.3, Math.PI - 0.3); ctx.stroke();
}

function drawPort(ctx, state, port) {
  const s = w2s(state, port.x, port.y);
  ctx.fillStyle = COLORS.sand;
  ctx.beginPath(); ctx.arc(s.x, s.y, 56, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6b4a';
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.6;
    ctx.fillRect(s.x + Math.cos(a) * 26 - 9, s.y + Math.sin(a) * 26 - 8, 18, 16);
  }
  ctx.fillStyle = '#5b3a26';
  ctx.beginPath(); ctx.arc(s.x, s.y, 10, 0, Math.PI * 2); ctx.fill();
  // wooden jetty into the sea
  ctx.strokeStyle = '#6e4f30'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(s.x, s.y + 40); ctx.lineTo(s.x + 26, s.y + 86); ctx.stroke();
  ctx.fillStyle = '#2b2118';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(port.name, s.x, s.y - 66);
  ctx.font = '11px Georgia, serif';
  ctx.fillStyle = 'rgba(43,33,24,0.75)';
  ctx.fillText('E — dock & trade', s.x, s.y - 50);
}

function drawWreck(ctx, state) {
  if (!state.wreck) return;
  const s = w2s(state, state.wreck.x, state.wreck.y);
  ctx.strokeStyle = '#6e4f30'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(s.x - 16, s.y); ctx.lineTo(s.x + 16, s.y - 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(s.x - 10, s.y + 8); ctx.lineTo(s.x + 12, s.y + 4); ctx.stroke();
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath(); ctx.arc(s.x, s.y - 8, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2b2118';
  ctx.font = 'bold 12px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('Wreck — E to salvage', s.x, s.y - 24);
}

function drawShip(ctx, state, x, y, angle, sailColor, trim, scale, name, hull, maxHull, isPlayer) {
  const s = w2s(state, x, y);
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  const bob = Math.sin(state.time * 1.8 + x * 0.01) * 1.5;
  ctx.translate(0, bob * 0.3);
  // wake
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath(); ctx.ellipse(-26, 0, 16, 7, 0, 0, Math.PI * 2); ctx.fill();
  // hull: pointed bow, round stern
  ctx.fillStyle = isPlayer ? COLORS.hull : '#4a3b32';
  ctx.beginPath();
  ctx.moveTo(30, 0);
  ctx.quadraticCurveTo(18, -11, -6, -10);
  ctx.quadraticCurveTo(-26, -9, -28, 0);
  ctx.quadraticCurveTo(-26, 9, -6, 10);
  ctx.quadraticCurveTo(18, 11, 30, 0);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = trim; ctx.lineWidth = 2; ctx.stroke();
  // deck
  ctx.fillStyle = '#a9805a';
  ctx.beginPath(); ctx.ellipse(-2, 0, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
  // masts and sails: two sails, billowing with the wind
  const billow = 1 + Math.sin(state.time * 2.2 + x * 0.02) * 0.06;
  ctx.fillStyle = sailColor;
  ctx.beginPath();
  ctx.moveTo(-4, -8); ctx.lineTo(14, -7 * billow); ctx.lineTo(14, 7 * billow); ctx.lineTo(-4, 8);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-16, -6); ctx.lineTo(-6, -5 * billow); ctx.lineTo(-6, 5 * billow); ctx.lineTo(-16, 6);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(4, -10); ctx.lineTo(4, 10); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-10, -8); ctx.lineTo(-10, 8); ctx.stroke();
  // flag at the stern
  ctx.fillStyle = isPlayer ? '#1c1c1c' : sailColor;
  ctx.beginPath(); ctx.moveTo(-28, -8); ctx.lineTo(-40, -4); ctx.lineTo(-28, 0); ctx.closePath(); ctx.fill();
  ctx.restore();
  // name and hull bar above the ship
  if (name) {
    ctx.fillStyle = 'rgba(20,20,20,0.65)';
    ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
    const tw = ctx.measureText(name).width;
    ctx.fillRect(s.x - tw / 2 - 4, s.y - 52, tw + 8, 15);
    ctx.fillStyle = '#f3e5c0';
    ctx.fillText(name, s.x, s.y - 40);
  }
  if (hull < maxHull) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(s.x - 22, s.y - 36, 44, 5);
    ctx.fillStyle = hull / maxHull > 0.5 ? '#7fb069' : '#c0392b';
    ctx.fillRect(s.x - 22, s.y - 36, 44 * clamp(hull / maxHull, 0, 1), 5);
  }
}

function drawCannonArc(ctx, state) {
  const p = state.player;
  if (state.phase !== 'playing') return;
  const s = w2s(state, p.x, p.y);
  const aim = state.aim || { x: p.x + Math.cos(p.angle) * 300, y: p.y + Math.sin(p.angle) * 300 };
  const a = Math.atan2(aim.y - p.y, aim.x - p.x);
  const range = p.cannonRange;
  const ready = p.reload <= 0;
  // faint full range ring
  ctx.strokeStyle = 'rgba(242,193,78,0.10)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(s.x, s.y, range, 0, Math.PI * 2); ctx.stroke();
  // the firing cone, dashed, toward the aim
  ctx.strokeStyle = ready ? 'rgba(242,193,78,0.85)' : 'rgba(242,193,78,0.35)';
  ctx.fillStyle = ready ? 'rgba(242,193,78,0.10)' : 'rgba(242,193,78,0.04)';
  ctx.setLineDash([7, 6]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(s.x, s.y);
  ctx.arc(s.x, s.y, range, a - 0.32, a + 0.32);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.setLineDash([]);
  // aim crosshair
  const t = w2s(state, aim.x, aim.y);
  ctx.strokeStyle = ready ? '#f2c14e' : 'rgba(242,193,78,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(t.x, t.y, 9, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(t.x - 14, t.y); ctx.lineTo(t.x - 5, t.y);
  ctx.moveTo(t.x + 5, t.y); ctx.lineTo(t.x + 14, t.y);
  ctx.moveTo(t.x, t.y - 14); ctx.lineTo(t.x, t.y - 5);
  ctx.moveTo(t.x, t.y + 5); ctx.lineTo(t.x, t.y + 14);
  ctx.stroke();
}

function drawBallsAndEffects(ctx, state) {
  for (const b of state.balls) {
    const s = w2s(state, b.x, b.y);
    ctx.fillStyle = '#141414';
    ctx.beginPath(); ctx.arc(s.x, s.y, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,200,120,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(s.x - b.vx * 0.03, s.y - b.vy * 0.03); ctx.lineTo(s.x, s.y); ctx.stroke();
  }
  for (const sp of state.splashes) {
    const s = w2s(state, sp.x, sp.y);
    const r = 6 + sp.t * 46;
    ctx.strokeStyle = `rgba(255,255,255,${0.8 - sp.t})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(s.x, s.y, r * 0.55, 0, Math.PI * 2); ctx.stroke();
  }
  for (const sm of state.smokes) {
    const s = w2s(state, sm.x, sm.y);
    ctx.fillStyle = `rgba(230,230,220,${0.55 - sm.t * 0.5})`;
    ctx.beginPath(); ctx.arc(s.x, s.y - sm.t * 12, sm.r, 0, Math.PI * 2); ctx.fill();
  }
  for (const f of state.floats) {
    const s = w2s(state, f.x, f.y);
    ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, s.x, s.y);
  }
}

function drawTopBar(ctx, state) {
  const v = state.view;
  const p = state.player;
  ctx.fillStyle = 'rgba(43,33,24,0.92)';
  ctx.fillRect(0, 0, v.w, 44);
  ctx.fillStyle = COLORS.parchment;
  ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('⚓ SALTWIND', 12, 29);
  const items = [
    `Gold ${Math.floor(p.gold)} / ${WIN_GOLD}`,
    `Crew ${p.crew}/${p.maxCrew}`,
    `Food ${Math.floor(p.food)}`,
    `Cargo ${cargoUsed(p)}/${p.hold}`,
    `Bounty ${p.bounty}`,
  ];
  ctx.font = '15px Georgia, serif';
  let x = 150;
  for (const it of items) {
    ctx.fillText(it, x, 28);
    x += ctx.measureText(it).width + 26;
  }
  // hull bar
  const hx = x + 6;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(hx, 14, 130, 16);
  ctx.fillStyle = p.hull / p.maxHull > 0.5 ? '#7fb069' : '#c0392b';
  ctx.fillRect(hx, 14, 130 * clamp(p.hull / p.maxHull, 0, 1), 16);
  ctx.fillStyle = COLORS.parchment;
  ctx.font = '12px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(`Hull ${Math.ceil(p.hull)}/${p.maxHull}`, hx + 65, 26);
  // timer and objective, right side
  const mm = Math.floor(state.timeLeft / 60);
  const ss = Math.floor(state.timeLeft % 60).toString().padStart(2, '0');
  ctx.textAlign = 'right';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText(`${mm}:${ss}`, v.w - 14, 20);
  ctx.font = '12px Georgia, serif';
  ctx.fillText('Earn 800 gold before the wind dies', v.w - 14, 37);
  ctx.textAlign = 'left';
}

function drawWindRose(ctx, state) {
  const cx = 72, cy = 112, r = 42;
  ctx.fillStyle = 'rgba(43,33,24,0.85)';
  ctx.beginPath(); ctx.arc(cx, cy, r + 6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = COLORS.parchment; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = COLORS.parchment;
  ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('N', cx, cy - r + 13);
  ctx.fillText('WIND', cx, cy + r + 16);
  // wind arrow: direction the wind blows toward
  const a = state.wind.dir;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(a + Math.PI / 2);
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  ctx.moveTo(0, -r + 8); ctx.lineTo(9, 8); ctx.lineTo(-9, 8);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = COLORS.parchment;
  ctx.font = '12px Georgia, serif';
  ctx.fillText(`${Math.round(state.wind.strength)} kn`, cx, cy + 4);
}

function drawMinimap(ctx, state) {
  const v = state.view;
  const mw = 210, mh = 148, mx = 12, my = v.h - mh - 12;
  ctx.fillStyle = 'rgba(43,33,24,0.85)';
  ctx.fillRect(mx - 4, my - 4, mw + 8, mh + 8);
  ctx.fillStyle = '#0e4d5c';
  ctx.fillRect(mx, my, mw, mh);
  const sx = mw / WORLD.w, sy = mh / WORLD.h;
  for (const is of state.islands) {
    ctx.fillStyle = COLORS.sand;
    ctx.beginPath(); ctx.arc(mx + is.x * sx, my + is.y * sy, Math.max(3, is.r * sx), 0, Math.PI * 2); ctx.fill();
  }
  for (const port of state.ports) {
    ctx.fillStyle = COLORS.gold;
    ctx.beginPath(); ctx.arc(mx + port.x * sx, my + port.y * sy, 3.5, 0, Math.PI * 2); ctx.fill();
  }
  for (const e of state.enemies) {
    ctx.fillStyle = e.type === 'merchant' ? '#7fb069' : '#c0392b';
    ctx.beginPath(); ctx.arc(mx + e.x * sx, my + e.y * sy, 3, 0, Math.PI * 2); ctx.fill();
  }
  const p = state.player;
  ctx.fillStyle = '#ffffff';
  ctx.save();
  ctx.translate(mx + p.x * sx, my + p.y * sy);
  ctx.rotate(p.angle);
  ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-5, -4); ctx.lineTo(-5, 4); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(243,229,192,0.6)'; ctx.lineWidth = 1;
  ctx.strokeRect(mx + (state.camera.x - v.w / 2) * sx, my + (state.camera.y - v.h / 2) * sy, v.w * sx, v.h * sy);
  ctx.fillStyle = COLORS.parchment;
  ctx.font = '11px Georgia, serif'; ctx.textAlign = 'left';
  const legend = 'CHART — gold: ports · red: foes · green: merchants';
  const lw = ctx.measureText(legend).width;
  ctx.fillStyle = 'rgba(43,33,24,0.85)';
  ctx.fillRect(mx - 4, my - 24, lw + 10, 18);
  ctx.fillStyle = COLORS.parchment;
  ctx.fillText(legend, mx + 1, my - 10);
}

function drawCannonStatus(ctx, state) {
  const v = state.view;
  const p = state.player;
  const bx = v.w - 252, by = v.h - 66;
  ctx.fillStyle = 'rgba(43,33,24,0.85)';
  ctx.fillRect(bx - 8, by - 8, 248, 58);
  ctx.fillStyle = COLORS.parchment;
  ctx.font = '13px Georgia, serif'; ctx.textAlign = 'left';
  const reloadPct = clamp(1 - p.reload / p.cannonReload, 0, 1);
  ctx.fillText(p.reload <= 0 ? 'Cannons READY — click the sea, or Space' : 'Cannons reloading…', bx, by + 8);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(bx, by + 16, 180, 10);
  ctx.fillStyle = p.reload <= 0 ? COLORS.gold : '#c98a2d';
  ctx.fillRect(bx, by + 16, 180 * reloadPct, 10);
  const sails = '▲'.repeat(Math.round(p.sail * 4)) + '△'.repeat(4 - Math.round(p.sail * 4));
  ctx.fillStyle = COLORS.parchment;
  ctx.fillText(`Sails ${sails}  (W/S)`, bx, by + 42);
}

// ---- trade panel: one list of buttons, drawn and hit-tested from the same list ----
export function tradePanelButtons(state) {
  const v = state.view;
  const p = state.player;
  const port = state.docked;
  if (!port) return [];
  const pw = 680, ph = 500;
  const px = (v.w - pw) / 2, py = (v.h - ph) / 2;
  const list = [];
  // tabs
  const tabs = [['trade', 'Trade'], ['crew', 'Crew & Food'], ['ship', 'Shipyard']];
  tabs.forEach(([id, label], i) => {
    list.push({ x: px + 24 + i * 130, y: py + 72, w: 120, h: 30, action: { kind: 'tab', id }, label, kind: 'tab', active: state.tradeTab === id });
  });
  list.push({ x: px + pw - 46, y: py + 12, w: 30, h: 26, action: { kind: 'close' }, label: '✕', kind: 'close' });
  if (state.tradeTab === 'trade') {
    let y = py + 140;
    for (const key of Object.keys(GOODS)) {
      const g = GOODS[key];
      const price = port.prices[key];
      const owned = p.cargo[key] || 0;
      list.push({ x: px + 470, y, w: 62, h: 26, action: { kind: 'buy', good: key, n: 1 }, label: 'Buy 1', kind: 'btn', disabled: p.gold < price || cargoUsed(p) >= p.hold });
      list.push({ x: px + 538, y, w: 62, h: 26, action: { kind: 'buy', good: key, n: 5 }, label: 'Buy 5', kind: 'btn', disabled: p.gold < price || cargoUsed(p) >= p.hold });
      list.push({ x: px + 606, y, w: 62, h: 26, action: { kind: 'sell', good: key, n: 1 }, label: 'Sell 1', kind: 'btn', disabled: owned < 1 });
      list.push({ x: px + 606, y: y + 30, w: 62, h: 26, action: { kind: 'sell', good: key, n: 999 }, label: 'Sell all', kind: 'btn', disabled: owned < 1 });
      y += 62;
    }
  } else if (state.tradeTab === 'crew') {
    list.push({ x: px + 24, y: py + 200, w: 130, h: 30, action: { kind: 'hire', n: 1 }, label: 'Hire 1 (15g)', kind: 'btn', disabled: p.gold < 15 || p.crew >= p.maxCrew });
    list.push({ x: px + 164, y: py + 200, w: 130, h: 30, action: { kind: 'hire', n: 4 }, label: 'Hire 4 (60g)', kind: 'btn', disabled: p.gold < 60 || p.crew >= p.maxCrew });
    list.push({ x: px + 24, y: py + 280, w: 130, h: 30, action: { kind: 'buy', good: 'food', n: 10 }, label: 'Buy 10 food', kind: 'btn', disabled: p.gold < port.prices.food * 10 || cargoUsed(p) + 10 > p.hold });
  } else {
    let y = py + 140;
    for (const u of UPGRADES) {
      const level = p.upgrades[u.id];
      const done = level >= u.costs.length;
      list.push({ x: px + 500, y, w: 150, h: 30, action: { kind: 'upgrade', id: u.id }, label: done ? 'MAXED' : `Buy — ${u.costs[level]}g`, kind: 'btn', disabled: done || p.gold < u.costs[level] });
      y += 62;
    }
    list.push({ x: px + 500, y: py + 140 + UPGRADES.length * 62, w: 150, h: 30, action: { kind: 'repair' }, label: `Repair hull`, kind: 'btn', disabled: p.hull >= p.maxHull });
  }
  return list;
}

function drawTradePanel(ctx, state) {
  const v = state.view;
  const p = state.player;
  const port = state.docked;
  if (!port) return;
  const pw = 680, ph = 500;
  const px = (v.w - pw) / 2, py = (v.h - ph) / 2;
  ctx.fillStyle = 'rgba(10,10,16,0.55)';
  ctx.fillRect(0, 0, v.w, v.h);
  ctx.fillStyle = COLORS.parchment;
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = '#8a6b4a'; ctx.lineWidth = 4;
  ctx.strokeRect(px, py, pw, ph);
  ctx.fillStyle = COLORS.ink;
  ctx.font = 'bold 22px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText(`${port.name} — Trading Post`, px + 24, py + 34);
  ctx.font = '13px Georgia, serif';
  ctx.fillText(port.blurb, px + 24, py + 56);
  ctx.fillText(`Your gold: ${Math.floor(p.gold)}   Cargo ${cargoUsed(p)}/${p.hold}   Crew ${p.crew}/${p.maxCrew}   Food ${Math.floor(p.food)}`, px + 24, py + 122);
  const buttons = tradePanelButtons(state);
  for (const b of buttons) {
    ctx.fillStyle = b.active ? '#2b2118' : b.disabled ? '#b8a888' : '#8a6b4a';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = b.active ? COLORS.parchment : '#fff8e6';
    ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 5);
  }
  ctx.textAlign = 'left';
  if (state.tradeTab === 'trade') {
    let y = py + 140;
    ctx.fillStyle = COLORS.ink;
    ctx.font = 'bold 14px Georgia, serif';
    for (const key of Object.keys(GOODS)) {
      const g = GOODS[key];
      const price = port.prices[key];
      const owned = p.cargo[key] || 0;
      ctx.fillText(`${g.icon} ${g.name}`, px + 24, y + 18);
      ctx.font = '13px Georgia, serif';
      ctx.fillText(`price ${price}g each · you hold ${owned}`, px + 150, y + 18);
      ctx.font = 'bold 14px Georgia, serif';
      y += 62;
    }
    ctx.font = '13px Georgia, serif';
    ctx.fillText('Buy low here, sell dear at the Gilded Isle. Prices drift with the market.', px + 24, py + ph - 36);
  } else if (state.tradeTab === 'crew') {
    ctx.fillStyle = COLORS.ink;
    ctx.font = '15px Georgia, serif';
    ctx.fillText(`Crew: ${p.crew} sailors. Each costs 1 gold a minute in wages.`, px + 24, py + 150);
    ctx.fillText('More crew reloads the cannons faster and handles the sails better.', px + 24, py + 176);
    ctx.fillText(`Food: ${Math.floor(p.food)}. The crew eats 1 food per sailor every 90 seconds.`, px + 24, py + 256);
    ctx.fillText('Hungry crews reload half as fast and sail 10% slower. Stock up.', px + 24, py + 320);
  } else {
    let y = py + 140;
    ctx.fillStyle = COLORS.ink;
    for (const u of UPGRADES) {
      const level = p.upgrades[u.id];
      ctx.font = 'bold 14px Georgia, serif';
      ctx.fillText(`${u.name}  ${'●'.repeat(level)}${'○'.repeat(u.costs.length - level)}`, px + 24, y + 20);
      ctx.font = '13px Georgia, serif';
      ctx.fillText(u.desc, px + 24, y + 42);
      y += 62;
    }
    ctx.font = '13px Georgia, serif';
    ctx.fillText(`Hull ${Math.ceil(p.hull)}/${p.maxHull} — repairs cost 1 gold per 2 hull, rounded up.`, px + 24, py + 140 + UPGRADES.length * 62 + 20);
  }
  ctx.fillStyle = COLORS.ink;
  ctx.font = '13px Georgia, serif';
  ctx.fillText('Esc or ✕ to set sail again', px + 24, py + ph - 18);
}

function drawTitle(ctx, state) {
  const v = state.view;
  ctx.fillStyle = 'rgba(8,26,34,0.82)';
  ctx.fillRect(0, 0, v.w, v.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('SALTWIND', v.w / 2, v.h / 2 - 110);
  ctx.fillStyle = COLORS.parchment;
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillText('a pirate trading voyage', v.w / 2, v.h / 2 - 66);
  ctx.font = '17px Georgia, serif';
  const lines = [
    'Sail the Amber Sea. Buy low, sell dear, and earn 800 gold before the wind dies.',
    'Mind the wind — it fills your sails or fights them. Mind your crew — they eat, and they want paying.',
    'Navy frigates hunt you when the bounty grows. Red corsairs hunt you always.',
    '',
    '← → steer    W / S raise & lower sails    Click the sea or Space — fire broadside',
    'E dock & trade, salvage wrecks    Esc close a panel',
  ];
  lines.forEach((ln, i) => ctx.fillText(ln, v.w / 2, v.h / 2 - 10 + i * 28));
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText(state.time > 0 ? 'Press Enter or click to set sail' : 'Press Enter or click to set sail', v.w / 2, v.h / 2 + 190);
}

function drawEnd(ctx, state) {
  const v = state.view;
  const p = state.player;
  ctx.fillStyle = 'rgba(8,26,34,0.85)';
  ctx.fillRect(0, 0, v.w, v.h);
  ctx.textAlign = 'center';
  if (state.phase === 'win') {
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText('PIRATE LEGEND!', v.w / 2, v.h / 2 - 80);
    ctx.fillStyle = COLORS.parchment;
    ctx.font = '22px Georgia, serif';
    ctx.fillText(`You earned ${Math.floor(p.gold)} gold and the Amber Sea is yours.`, v.w / 2, v.h / 2 - 30);
  } else {
    ctx.fillStyle = '#ff9a7a';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText(state.overReason === 'sunk' ? 'SUNK!' : "TIME'S UP!", v.w / 2, v.h / 2 - 80);
    ctx.fillStyle = COLORS.parchment;
    ctx.font = '22px Georgia, serif';
    ctx.fillText(`You finished with ${Math.floor(p.gold)} gold of the ${WIN_GOLD} you needed.`, v.w / 2, v.h / 2 - 30);
  }
  ctx.font = '17px Georgia, serif';
  ctx.fillText(`Ships sunk: ${state.stats.sunk}   Cannon hits: ${state.stats.hits} of ${state.stats.shots} shots   Gold earned trading & salvage: ${Math.floor(state.stats.earned)}`, v.w / 2, v.h / 2 + 20);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('Press R to sail again', v.w / 2, v.h / 2 + 80);
}

function drawStorm(ctx, state) {
  if (!state.storm.active) return;
  const v = state.view;
  ctx.fillStyle = 'rgba(8,16,34,0.48)';
  ctx.fillRect(0, 0, v.w, v.h);
  ctx.strokeStyle = 'rgba(200,220,255,0.5)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 60; i++) {
    const rx = (i * 211 + state.time * 700) % (v.w + 40) - 20;
    const ry = (i * 137 + state.time * 900) % (v.h + 40) - 20;
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 8, ry + 22); ctx.stroke();
  }
  if ((state.time * 2) % 7 < 0.18) {
    ctx.fillStyle = 'rgba(255,255,240,0.14)';
    ctx.fillRect(0, 0, v.w, v.h);
  }
}

export function render(ctx, state) {
  const v = state.view;
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawSea(ctx, state);
  for (const is of state.islands) drawIsland(ctx, state, is);
  for (const r of state.rocks) drawRock(ctx, state, r);
  for (const port of state.ports) drawPort(ctx, state, port);
  drawWreck(ctx, state);
  drawCannonArc(ctx, state);
  const p = state.player;
  for (const e of state.enemies) {
    drawShip(ctx, state, e.x, e.y, e.angle, e.sail, '#2b2118', 1, e.name, e.hull, e.maxHull, false);
  }
  drawShip(ctx, state, p.x, p.y, p.angle, COLORS.playerSail, COLORS.playerTrim, 1.15, 'Saltwind', p.hull, p.maxHull, true);
  drawBallsAndEffects(ctx, state);
  ctx.restore();
  drawStorm(ctx, state);
  if (state.phase === 'playing' || state.phase === 'trade') {
    drawTopBar(ctx, state);
    drawWindRose(ctx, state);
    drawMinimap(ctx, state);
    drawCannonStatus(ctx, state);
    if (state.messageT > 0) {
      ctx.fillStyle = 'rgba(43,33,24,0.9)';
      ctx.font = '15px Georgia, serif'; ctx.textAlign = 'center';
      const tw = ctx.measureText(state.message).width;
      ctx.fillRect(v.w / 2 - tw / 2 - 14, 54, tw + 28, 28);
      ctx.fillStyle = COLORS.parchment;
      ctx.fillText(state.message, v.w / 2, 73);
      ctx.textAlign = 'left';
    }
  }
  if (state.phase === 'trade') drawTradePanel(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state);
  if (state.phase === 'over' || state.phase === 'win') drawEnd(ctx, state);
}
