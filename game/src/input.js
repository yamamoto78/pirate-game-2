// Saltwind — input: keyboard and mouse, with edge detection for one-press actions.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(),
    mouse: { x: 0, y: 0, down: false, clicked: false, cx: 0, cy: 0 },
  };
  const GAME_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyE', 'Enter', 'Escape'];
  window.addEventListener('keydown', (e) => {
    if (GAME_KEYS.includes(e.code)) e.preventDefault();
    if (!e.repeat) input.pressed.add(e.code);
    input.keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = e.clientX - r.left;
    input.mouse.y = e.clientY - r.top;
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = e.clientX - r.left;
    input.mouse.y = e.clientY - r.top;
    input.mouse.down = true;
    input.mouse.clicked = true;
    input.mouse.cx = input.mouse.x;
    input.mouse.cy = input.mouse.y;
  });
  window.addEventListener('mouseup', () => { input.mouse.down = false; });
  return input;
}

export function isDown(input, ...codes) {
  return codes.some((c) => input.keys.has(c));
}

export function wasPressed(input, ...codes) {
  return codes.some((c) => input.pressed.has(c));
}

export function endFrame(input) {
  input.pressed.clear();
  input.mouse.clicked = false;
}
