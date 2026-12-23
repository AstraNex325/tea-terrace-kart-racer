// Keyboard and mouse: WASD/arrows drive, SHIFT drifts, SPACE fires the item;
// holding the mouse steers toward the pointer and throttles, a click fires
// the item, ENTER advances screens. Clicks are reported for refit buttons.
export const input = {
  keys: new Set(),
  mouseDown: false,
  mouseX: 0,
  mouseY: 0,
  clicks: [],
  pressed: new Set(),
};

export function attachInput(canvas) {
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (!event.repeat) input.pressed.add(key);
    input.keys.add(key);
  });
  window.addEventListener('keyup', (event) => input.keys.delete(event.key.toLowerCase()));
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseDown = true;
    input.clicks.push({
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    });
  });
  window.addEventListener('pointerup', () => { input.mouseDown = false; });
}

export function wasPressed(key) {
  return input.pressed.has(key);
}

export function endInputFrame() {
  input.pressed.clear();
  input.clicks.length = 0;
}

// Driving controls for this frame, keyboard first, mouse steering blended in.
export function drivingControls(canvasWidth) {
  const k = input.keys;
  let throttle = 0, steer = 0;
  if (k.has('w') || k.has('arrowup')) throttle += 1;
  if (k.has('s') || k.has('arrowdown')) throttle -= 1;
  if (k.has('a') || k.has('arrowleft')) steer -= 1;
  if (k.has('d') || k.has('arrowright')) steer += 1;
  if (input.mouseDown && steer === 0) {
    steer = Math.max(-1, Math.min(1, (input.mouseX - canvasWidth / 2) / (canvasWidth * 0.32)));
    if (throttle === 0) throttle = 1;
  }
  return {
    throttle,
    steer,
    drift: k.has('shift'),
    useItem: wasPressed(' ') || wasPressed('e'),
  };
}
