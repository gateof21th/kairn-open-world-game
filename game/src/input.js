// Input: keyboard + mouse, with one-shot presses separated from held keys.
export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, down: false, clicked: false };

  const norm = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
  addEventListener('keydown', (e) => {
    const k = norm(e);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(k)) e.preventDefault();
    if (!held.has(k)) pressed.add(k);
    held.add(k);
  });
  addEventListener('keyup', (e) => held.delete(norm(e)));
  addEventListener('blur', () => held.clear());

  canvas.addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
  canvas.addEventListener('pointerdown', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.down = true; mouse.clicked = true; });
  addEventListener('pointerup', () => { mouse.down = false; });

  // Touch: left half is a virtual stick, right half taps interact. Good enough to roam.
  let touchId = null, touchOrigin = null;
  const stick = { x: 0, y: 0, active: false };
  canvas.addEventListener('touchstart', (e) => {
    for (const t of e.changedTouches) {
      if (t.clientX < innerWidth / 2 && touchId === null) {
        touchId = t.identifier; touchOrigin = { x: t.clientX, y: t.clientY }; stick.active = true;
      } else pressed.add('e');
    }
    e.preventDefault();
  }, { passive: false });
  canvas.addEventListener('touchmove', (e) => {
    for (const t of e.changedTouches) if (t.identifier === touchId) {
      stick.x = Math.max(-1, Math.min(1, (t.clientX - touchOrigin.x) / 55));
      stick.y = Math.max(-1, Math.min(1, (t.clientY - touchOrigin.y) / 55));
    }
    e.preventDefault();
  }, { passive: false });
  const endTouch = (e) => {
    for (const t of e.changedTouches) if (t.identifier === touchId) {
      touchId = null; stick.x = 0; stick.y = 0; stick.active = false;
    }
  };
  canvas.addEventListener('touchend', endTouch);
  canvas.addEventListener('touchcancel', endTouch);

  return {
    mouse, stick,
    axis() {
      let x = (held.has('d') || held.has('ArrowRight') ? 1 : 0) - (held.has('a') || held.has('ArrowLeft') ? 1 : 0);
      let y = (held.has('s') || held.has('ArrowDown') ? 1 : 0) - (held.has('w') || held.has('ArrowUp') ? 1 : 0);
      if (stick.active) { x += stick.x; y += stick.y; }
      const len = Math.hypot(x, y);
      return len > 1 ? { x: x / len, y: y / len } : { x, y };
    },
    sprinting: () => held.has('Shift'),
    wasPressed: (k) => pressed.has(k),
    endFrame() { pressed.clear(); mouse.clicked = false; },
  };
}
