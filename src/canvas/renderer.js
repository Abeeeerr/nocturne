import { palette } from './palette.js';
import { mulberry32, hash2d } from '../utils/rng.js';

const TILE = 1000; // world units per far-field tile
const SPECKS_PER_TILE = 70;

// The galaxy band: a fixed diagonal through world space. Star/haze density
// swells near it, so panning far in any direction still crosses the milky
// way somewhere. 0..1, gaussian falloff with distance from the band line.
const BAND_ANGLE = -0.42;
const BAND_HALF_WIDTH = 2300; // world units
function bandFactor(x, y) {
  const d = Math.abs(-Math.sin(BAND_ANGLE) * x + Math.cos(BAND_ANGLE) * y);
  const t = d / BAND_HALF_WIDTH;
  return Math.exp(-t * t);
}
const speckCache = new Map();
const hazeCache = new Map();

// tint value (0..1) → palette color: cool blue-white / neutral / warm gold,
// weighted toward neutral like a real star population.
function tintColor(tint) {
  if (tint < 0.2) return palette.starCool;
  if (tint > 0.82) return palette.starWarm;
  return palette.star;
}

// Pre-rendered star sprites: white-hot core falling off into a colored halo,
// plus 4-point diffraction spikes on the bright variant. Per-star radial
// gradients are far too slow at 5k stars; drawImage of a cached sprite isn't.
const SPRITE = 96;
const spriteCache = new Map();
function starSprite(color, bright) {
  const key = `${color}|${bright}`;
  let c = spriteCache.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = SPRITE;
    const ctx = c.getContext('2d');
    const m = SPRITE / 2;

    if (bright) {
      // Diffraction spikes: tapering cross, drawn under the halo.
      const spike = ctx.createLinearGradient(m - m, m, m + m, m);
      spike.addColorStop(0, 'rgba(0,0,0,0)');
      spike.addColorStop(0.5, color);
      spike.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.32;
      ctx.fillStyle = spike;
      ctx.fillRect(0, m - 0.75, SPRITE, 1.5);
      const spikeV = ctx.createLinearGradient(m, 0, m, SPRITE);
      spikeV.addColorStop(0, 'rgba(0,0,0,0)');
      spikeV.addColorStop(0.5, color);
      spikeV.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = spikeV;
      ctx.fillRect(m - 0.75, 0, 1.5, SPRITE);
      ctx.globalAlpha = 1;
    }

    const g = ctx.createRadialGradient(m, m, 0, m, m, m);
    g.addColorStop(0, palette.starCore);
    g.addColorStop(0.12, color);
    g.addColorStop(0.28, `${color}44`);
    g.addColorStop(0.55, `${color}14`);
    g.addColorStop(1, `${color}00`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(m, m, m, 0, Math.PI * 2);
    ctx.fill();
    spriteCache.set(key, c);
  }
  return c;
}

// One big soft blob, tinted per haze color — scaled up for nebula patches.
const hazeSprites = new Map();
function hazeSprite(color) {
  let c = hazeSprites.get(color);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, color);
    g.addColorStop(1, `${color}00`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    hazeSprites.set(color, c);
  }
  return c;
}

function specksForTile(tx, ty) {
  const key = `${tx},${ty}`;
  let specks = speckCache.get(key);
  if (!specks) {
    const rng = mulberry32(hash2d(tx, ty));
    specks = [];
    const band = bandFactor((tx + 0.5) * TILE, (ty + 0.5) * TILE);
    const count = SPECKS_PER_TILE + Math.round(SPECKS_PER_TILE * 1.6 * band);
    for (let i = 0; i < count; i++) {
      const bright = rng() > 0.92; // the occasional standout pinprick
      specks.push({
        x: tx * TILE + rng() * TILE,
        y: ty * TILE + rng() * TILE,
        r: bright ? 0.9 + rng() * 0.5 : 0.35 + rng() * 0.55,
        alpha: (bright ? 0.35 + rng() * 0.25 : 0.1 + rng() * 0.2) * (1 + 0.35 * band),
        color: tintColor(rng()),
        phase: rng() * Math.PI * 2,
      });
    }
    speckCache.set(key, specks);
  }
  return specks;
}

function hazeForTile(tx, ty) {
  const key = `${tx},${ty}`;
  let blobs = hazeCache.get(key);
  if (!blobs) {
    const rng = mulberry32(hash2d(tx * 7 + 3, ty * 5 + 11));
    blobs = [];
    const band = bandFactor((tx + 0.5) * TILE, (ty + 0.5) * TILE);
    const n = (rng() < 0.55 ? 1 : rng() < 0.8 ? 2 : 0) + (band > 0.35 ? 1 + Math.floor(rng() * 2) : 0);
    for (let i = 0; i < n; i++) {
      // Inside the band, blobs turn pale and luminous — galaxy dust.
      const galactic = band > 0.35 && rng() < band;
      blobs.push({
        x: tx * TILE + rng() * TILE,
        y: ty * TILE + rng() * TILE,
        r: galactic ? 380 + rng() * 620 : 280 + rng() * 460,
        alpha: galactic ? (0.025 + rng() * 0.03) * band : 0.03 + rng() * 0.035,
        color: galactic ? palette.milkyWay : palette.haze[Math.floor(rng() * palette.haze.length)],
      });
    }
    hazeCache.set(key, blobs);
  }
  return blobs;
}

// Draws one frame. Shared by the live rAF loop and PNG export.
// scene = { field, viewport, w, h, time, todayLocalDay, pulse }
export function drawScene(ctx, scene) {
  const { field, viewport, w, h, time, todayLocalDay, pulse } = scene;
  const { zoom } = viewport.state;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, palette.skyTop);
  grad.addColorStop(0.55, palette.skyMid);
  grad.addColorStop(1, palette.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Visible world rect for culling (with a margin generous enough for haze).
  const tl = viewport.screenToWorld(-40, -40, w, h);
  const br = viewport.screenToWorld(w + 40, h + 40, w, h);
  const tx0 = Math.floor((tl.x - 800) / TILE);
  const tx1 = Math.floor((br.x + 800) / TILE);
  const ty0 = Math.floor((tl.y - 800) / TILE);
  const ty1 = Math.floor((br.y + 800) / TILE);

  // Nebula haze, deepest layer. Fades out as you zoom in: from afar it reads
  // as galaxy dust, but up close the blobs blow up into screen-filling
  // smudges, so the near sky stays clean and dark.
  const hazeFade = 0.25 + 0.75 * Math.min(1, Math.max(0, (0.9 - zoom) / 0.7));
  for (let tx = tx0; tx <= tx1; tx++) {
    for (let ty = ty0; ty <= ty1; ty++) {
      for (const b of hazeForTile(tx, ty)) {
        const p = viewport.worldToScreen(b.x, b.y, w, h);
        const r = b.r * zoom;
        ctx.globalAlpha = b.alpha * hazeFade;
        ctx.drawImage(hazeSprite(b.color), p.x - r, p.y - r, r * 2, r * 2);
      }
    }
  }
  ctx.globalAlpha = 1;

  // Far-field specks with a slow shimmer.
  const twinkle = zoom >= 0.4; // perf: skip twinkle when zoomed far out
  for (let tx = tx0; tx <= tx1; tx++) {
    for (let ty = ty0; ty <= ty1; ty++) {
      for (const s of specksForTile(tx, ty)) {
        if (s.x < tl.x || s.x > br.x || s.y < tl.y || s.y > br.y) continue;
        const p = viewport.worldToScreen(s.x, s.y, w, h);
        ctx.globalAlpha = twinkle
          ? s.alpha * (0.8 + 0.2 * Math.sin(time * 0.5 + s.phase))
          : s.alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;

  // Constellation lines.
  ctx.strokeStyle = palette.line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const l of field.lines) {
    const minX = Math.min(l.x1, l.x2);
    const maxX = Math.max(l.x1, l.x2);
    const minY = Math.min(l.y1, l.y2);
    const maxY = Math.max(l.y1, l.y2);
    if (maxX < tl.x || minX > br.x || maxY < tl.y || minY > br.y) continue;
    const a = viewport.worldToScreen(l.x1, l.y1, w, h);
    const b = viewport.worldToScreen(l.x2, l.y2, w, h);
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  ctx.stroke();

  // Entry stars: glowing sprites with twinkle; today's stars get the gold halo.
  for (const s of field.stars) {
    if (s.x < tl.x || s.x > br.x || s.y < tl.y || s.y > br.y) continue;
    const p = viewport.worldToScreen(s.x, s.y, w, h);
    const core = Math.max(1, s.r * zoom);
    const bright = s.r > 2.4;
    // Halo scales sub-linearly with zoom so close-ups stay crisp points,
    // not bokeh blobs. Sprite core sits at ~12% of sprite radius.
    const half = (core * (bright ? 7 : 5)) / Math.sqrt(Math.max(1, zoom));

    if (s.localDay === todayLocalDay) {
      ctx.globalAlpha = 0.35;
      const gr = half * 1.4;
      ctx.drawImage(starSprite(palette.glow, true), p.x - gr, p.y - gr, gr * 2, gr * 2);
    }

    // Zoomed out, entry stars must outshine the far-field; zoomed in,
    // ease off so they read as quiet points rather than torches.
    const dim = Math.min(1, Math.max(0, (zoom - 0.6) / 0.9));
    const base = 0.78 - 0.16 * dim;
    ctx.globalAlpha = twinkle ? base + 0.18 * Math.sin(time * 0.8 + s.phase) : base;
    const color = tintColor(s.tint ?? 0.5);
    ctx.drawImage(starSprite(color, bright), p.x - half, p.y - half, half * 2, half * 2);
    // Crisp core dot on top — the scaled sprite alone washes out at small sizes.
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, core * 0.75, 0, Math.PI * 2);
    ctx.fill();

    // Brief expanding ring when a search result flies to this star.
    if (pulse && pulse.id === s.id) {
      const age = (time - pulse.start) / 1.5;
      if (age >= 0 && age < 1) {
        ctx.globalAlpha = (1 - age) * 0.6;
        ctx.strokeStyle = palette.glow;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, core + age * 24, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  ctx.globalAlpha = 1;

  // Vignette: corners fall off into darkness like the edge of vision.
  const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.45, w / 2, h / 2, Math.hypot(w, h) * 0.62);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, palette.vignette);
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);
}

// getState() → { field, viewport, todayLocalDay, pulse }
export function startRenderer(canvas, getState) {
  const ctx = canvas.getContext('2d');
  let raf = 0;
  let stopped = false;

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    return { w, h, dpr };
  }

  function frame(now) {
    if (stopped) return;
    const { w, h, dpr } = resize();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const state = getState();
    drawScene(ctx, { ...state, w, h, time: now / 1000 });
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  return () => {
    stopped = true;
    cancelAnimationFrame(raf);
  };
}
