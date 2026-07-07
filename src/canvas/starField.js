import { mulberry32 } from '../utils/rng.js';

// Pure: entries[] → { stars, lines }. Positions derive ONLY from each
// entry's seed and its chronological order (§2.3) — never stored.
// Constraint: if deletion is ever added, positions of later stars would
// shift because they derive from sorted order.
export function computeField(entries) {
  const sorted = [...entries].sort((a, b) =>
    a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0
  );

  const stars = [];
  const lines = [];
  let x = 0;
  let y = 0;
  let heading = 0;

  for (let i = 0; i < sorted.length; i++) {
    const e = sorted[i];
    const rng = mulberry32(e.seed);
    const angleRand = rng();
    const lenRand = rng();
    const radiusRand = rng();
    const phaseRand = rng();
    const tintRand = rng(); // color temperature, drawn after the four position draws so old skies keep their layout

    if (i === 0) {
      x = 0;
      y = 0;
      heading = angleRand * Math.PI * 2;
    } else {
      // Meander: new heading stays within ±60° of the previous one.
      heading += (angleRand * 2 - 1) * (Math.PI / 3);
      const sameDay = e.localDay === sorted[i - 1].localDay;
      const len = sameDay ? 20 + lenRand * 20 : 80 + lenRand * 80;
      const nx = x + Math.cos(heading) * len;
      const ny = y + Math.sin(heading) * len;
      lines.push({ x1: x, y1: y, x2: nx, y2: ny });
      x = nx;
      y = ny;
    }

    stars.push({
      id: e.id,
      x,
      y,
      r: 1.5 + radiusRand * 1.5,
      phase: phaseRand * Math.PI * 2,
      tint: tintRand,
      text: e.text,
      createdAt: e.createdAt,
      localDay: e.localDay,
    });
  }

  return { stars, lines };
}
