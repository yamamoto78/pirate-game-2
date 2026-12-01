// Saltwind — main: boot the game, run the loop, and route clicks and keys to the
// right phase (title, sailing, trade, game over). Nothing here is game rules.
import { createWorld } from './world.js';
import { createInput, wasPressed, endFrame } from './input.js';
import { update, buyGood, sellGood, hireCrew, buyUpgrade, repairHull } from './update.js';
import { render, tradePanelButtons } from './render.js';
import { stageShot, runSelfTest } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');
const selftest = params.get('selftest') === '1';

let state = createWorld(seed);
const input = createInput(canvas);

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  state.view = { w: canvas.width, h: canvas.height };
}
window.addEventListener('resize', resize);
resize();

if (shot) {
  stageShot(state, shot);
  state.frozen = true; // a staged scene: render it, never advance it
}

function startGame() {
  if (state.phase === 'title') state.phase = 'playing';
}

function resetGame() {
  state = createWorld(seed);
  state.view = { w: canvas.width, h: canvas.height };
}

function handleTradeClick() {
  const buttons = tradePanelButtons(state);
  for (const b of buttons) {
    if (b.disabled) continue;
    const mx = input.mouse.cx, my = input.mouse.cy;
    if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
      const a = b.action;
      if (a.kind === 'tab') state.tradeTab = a.id;
      else if (a.kind === 'close') { state.phase = 'playing'; state.docked = null; }
      else if (a.kind === 'buy') buyGood(state, a.good, a.n);
      else if (a.kind === 'sell') sellGood(state, a.good, a.n);
      else if (a.kind === 'hire') hireCrew(state, a.n);
      else if (a.kind === 'upgrade') buyUpgrade(state, a.id);
      else if (a.kind === 'repair') repairHull(state);
      break;
    }
  }
}

let last = performance.now();
window.__frames = 0;
window.__lastDt = 0;
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  window.__frames++;
  window.__lastDt = dt;
  try {
    if (state.phase === 'title') {
      if (wasPressed(input, 'Enter') || input.mouse.clicked) startGame();
    } else if (state.phase === 'playing') {
      if (!state.frozen) update(state, input, dt);
    } else if (state.phase === 'trade') {
      if (wasPressed(input, 'Escape')) { state.phase = 'playing'; state.docked = null; }
      else if (input.mouse.clicked) handleTradeClick();
    } else if (state.phase === 'over' || state.phase === 'win') {
      if (wasPressed(input, 'KeyR')) resetGame();
    }
    render(ctx, state);
  } catch (err) {
    // One bad frame must never sink the whole voyage.
    console.error('Saltwind frame error:', err);
  }
  endFrame(input);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__game = {
  get state() { return state; },
  input,
  canvas,
  start: startGame,
  reset: resetGame,
};

if (selftest) {
  setTimeout(() => { runSelfTest(window.__game); }, 300);
}
