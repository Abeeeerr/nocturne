# CLAUDE.md — Nocturne

## What this project is
Nocturne is a one-line-a-day journal rendered as a growing night sky. Each entry becomes a star on an infinite pannable/zoomable canvas. Consecutive entries are connected by faint constellation lines. Client-side only.

## Stack (do not deviate)
- React 18 + Vite + Tailwind CSS
- HTML5 Canvas for the sky (single canvas layer; do NOT use SVG or DOM nodes for stars)
- IndexedDB for entries (via the `idb` library), LocalStorage for settings only
- No backend, no auth, no external APIs, no analytics
- Web Audio API for ambient sound (local audio assets only)

## Hard rules
- Build ONLY what the current task in PLAN.md asks for. No unrequested features, no "nice to haves."
- Modular structure: one responsibility per file. Canvas logic never imports React components.
- All data stays on-device. Never add network calls.
- Every entry is immutable data + derived render state. Never store pixel coordinates as source of truth — store seed + date, derive position.
- Mobile-first: touch pan/pinch-zoom must work as well as mouse.

## Project structure
```
src/
  components/     # React UI (entry composer, panels, modals)
  canvas/         # sky renderer, star math, pan/zoom, constellation lines
  data/           # IndexedDB layer (entries), LocalStorage (settings)
  audio/          # ambient sound engine
  utils/          # date helpers, seeded RNG, PNG export
```

## Conventions
- Functional components + hooks only. No class components.
- Named exports everywhere except page-level components.
- Tailwind for all UI styling; canvas drawing uses the palette tokens in `src/canvas/palette.js` — never hardcode colors twice.
- Dates stored as ISO strings (UTC) with a separate `localDay` field (YYYY-MM-DD in user's timezone) for streaks/grouping.
- Seeded randomness only (mulberry32). Same entry must always render the same star.

## Testing the sky
- `npm run dev` and add fake entries via the dev seed script (`src/utils/devSeed.js`) — never test with production IndexedDB data assumptions.
