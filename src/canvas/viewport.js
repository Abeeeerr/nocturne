const MIN_ZOOM = 0.2;
const MAX_ZOOM = 4;

// Viewport = the world point at screen center plus a zoom factor.
export function createViewport(initial = {}) {
  const state = {
    x: initial.x ?? 0,
    y: initial.y ?? 0,
    zoom: clampZoom(initial.zoom ?? 1),
  };

  let flyAnim = null;
  let onChange = null;

  function clampZoom(z) {
    return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));
  }

  function worldToScreen(wx, wy, w, h) {
    return {
      x: (wx - state.x) * state.zoom + w / 2,
      y: (wy - state.y) * state.zoom + h / 2,
    };
  }

  function screenToWorld(sx, sy, w, h) {
    return {
      x: (sx - w / 2) / state.zoom + state.x,
      y: (sy - h / 2) / state.zoom + state.y,
    };
  }

  function changed() {
    if (onChange) onChange(state);
  }

  // Zoom toward a screen point so the world under the pointer stays put.
  function zoomAt(sx, sy, factor, w, h) {
    const before = screenToWorld(sx, sy, w, h);
    state.zoom = clampZoom(state.zoom * factor);
    state.x = before.x - (sx - w / 2) / state.zoom;
    state.y = before.y - (sy - h / 2) / state.zoom;
    changed();
  }

  function flyTo(wx, wy, zoom = state.zoom, duration = 900) {
    if (flyAnim) cancelAnimationFrame(flyAnim.raf);
    const from = { x: state.x, y: state.y, zoom: state.zoom };
    const to = { x: wx, y: wy, zoom: clampZoom(zoom) };
    const start = performance.now();
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const anim = {};
    flyAnim = anim;
    function step(now) {
      const t = Math.min(1, (now - start) / duration);
      const k = ease(t);
      state.x = from.x + (to.x - from.x) * k;
      state.y = from.y + (to.y - from.y) * k;
      state.zoom = from.zoom + (to.zoom - from.zoom) * k;
      changed();
      if (t < 1) anim.raf = requestAnimationFrame(step);
      else flyAnim = null;
    }
    anim.raf = requestAnimationFrame(step);
  }

  function cancelFly() {
    if (flyAnim) {
      cancelAnimationFrame(flyAnim.raf);
      flyAnim = null;
    }
  }

  // Pointer events cover mouse and touch; two active pointers = pinch.
  function attach(canvas, { onTap, onInteract } = {}) {
    canvas.style.touchAction = 'none';
    const pointers = new Map();
    let pinchDist = 0;
    let downPos = null;
    let moved = false;

    const rectSize = () => ({ w: canvas.clientWidth, h: canvas.clientHeight });

    function onPointerDown(e) {
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) {
        downPos = { x: e.clientX, y: e.clientY };
        moved = false;
      }
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
      }
      cancelFly();
      if (onInteract) onInteract();
    }

    function onPointerMove(e) {
      if (!pointers.has(e.pointerId)) return;
      const prev = pointers.get(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const { w, h } = rectSize();

      if (pointers.size === 1) {
        const dx = e.clientX - prev.x;
        const dy = e.clientY - prev.y;
        if (downPos && Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) moved = true;
        state.x -= dx / state.zoom;
        state.y -= dy / state.zoom;
        changed();
      } else if (pointers.size === 2) {
        moved = true;
        const [a, b] = [...pointers.values()];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        if (pinchDist > 0) zoomAt(mid.x, mid.y, dist / pinchDist, w, h);
        pinchDist = dist;
      }
    }

    function onPointerUp(e) {
      pointers.delete(e.pointerId);
      pinchDist = 0;
      if (pointers.size === 0 && downPos && !moved && onTap) {
        onTap(e.clientX, e.clientY);
      }
      if (pointers.size === 0) downPos = null;
    }

    function onWheel(e) {
      e.preventDefault();
      const { w, h } = rectSize();
      const factor = Math.exp(-e.deltaY * 0.0015);
      cancelFly();
      zoomAt(e.clientX, e.clientY, factor, w, h);
      if (onInteract) onInteract();
    }

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
    };
  }

  return {
    state,
    worldToScreen,
    screenToWorld,
    flyTo,
    attach,
    setOnChange(fn) {
      onChange = fn;
    },
  };
}
