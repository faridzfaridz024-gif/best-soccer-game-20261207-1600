// Senja Cup — keyboard and mouse input, mapped to game actions.
export function makeInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, clicked: false, down: false };

  function keyOf(e) {
    return e.key.length === 1 ? e.key.toLowerCase() : e.key;
  }

  window.addEventListener('keydown', (e) => {
    const k = keyOf(e);
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
    keys.add(k);
    keys.add(e.key);
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(keyOf(e));
    keys.delete(e.key);
  });
  window.addEventListener('blur', () => keys.clear());

  function toGame(e) {
    const r = canvas.getBoundingClientRect();
    const sx = 960 / r.width;
    const sy = 600 / r.height;
    mouse.x = (e.clientX - r.left) * sx;
    mouse.y = (e.clientY - r.top) * sy;
  }
  canvas.addEventListener('pointermove', toGame);
  canvas.addEventListener('pointerdown', (e) => {
    toGame(e);
    mouse.down = true;
    mouse.clicked = true;
  });
  window.addEventListener('pointerup', () => { mouse.down = false; });

  return {
    keys,
    mouse,
    // Movement axis from WASD or arrow keys, normalized.
    axis() {
      let x = 0;
      let y = 0;
      if (keys.has('a') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('d') || keys.has('ArrowRight')) x += 1;
      if (keys.has('w') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('s') || keys.has('ArrowDown')) y += 1;
      if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
      return { x, y };
    },
    sprint() {
      return keys.has('Shift');
    },
    shootPressed() {
      return keys.has(' ');
    },
    passPressed() {
      if (keys.has('x')) { keys.delete('x'); return true; }
      if (mouse.clicked) { mouse.clicked = false; return true; }
      return false;
    },
    restartPressed() {
      return keys.has('r') || keys.has('R');
    },
  };
}
