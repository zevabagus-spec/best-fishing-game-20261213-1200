// Keyboard and mouse, translated into the few verbs the game understands:
// press (charge / strike / confirm), hold (reel), and the menu keys.
// Coordinates are converted into the 1280x720 logical scene.

import { FIELD } from './config.js';

export function createInput(canvas, handlers) {
  const input = { holding: false, mouseX: 0, mouseY: 0 };

  function toScene(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const offsetX = (rect.width - FIELD.width * scale) / 2;
    const offsetY = (rect.height - FIELD.height * scale) / 2;
    return {
      x: (event.clientX - rect.left - offsetX) / scale,
      y: (event.clientY - rect.top - offsetY) / scale,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'enter') {
      event.preventDefault();
      input.holding = true;
      handlers.press();
    } else handlers.key(key);
  });
  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'enter') {
      input.holding = false;
      handlers.release();
    }
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = toScene(event);
    input.mouseX = point.x;
    input.mouseY = point.y;
    input.holding = true;
    handlers.press(point);
  });
  window.addEventListener('pointerup', () => {
    if (input.holding) {
      input.holding = false;
      handlers.release();
    }
  });
  canvas.addEventListener('pointermove', (event) => {
    const point = toScene(event);
    input.mouseX = point.x;
    input.mouseY = point.y;
  });
  return input;
}
