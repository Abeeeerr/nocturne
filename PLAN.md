# PLAN.md — Nocturne 🌌

A one-line-a-day journal where every entry becomes a star in an infinite, slowly growing night sky.

---

## 1. Product decisions (locked — do not revisit)

- **Entry format:** one line of plain text only. Max 140 characters. No moods, no photos, no tags.
- **Entries per day:** unlimited. Multiple entries on one day form a tight local cluster.
- **Sky model:** ONE infinite sky, forever. User pans and zooms freely. No per-year or per-month resets.
- **Constellation lines:** consecutive entries (chronological order) are connected by faint lines, forming one continuous life-thread across the sky.
- **V1 extras (all in scope):** PNG export of the visible sky, streak tracking, search/filter of past entries, ambient night-sky sound (toggleable).
- **Aesthetic:** quiet, poetic, dark. Deep indigo→black sky, warm white/gold stars, subtle twinkle. No gamification visuals beyond a gentle streak counter.

## 2. Architecture

### 2.1 High-level
Single-page React app. The sky is one full-screen `<canvas>` behind a thin React UI layer (composer bar, panels). Canvas rendering is plain JS in `src/canvas/` — React never draws stars; it only sends state changes.

```
React state (entries, viewport, settings)
        │
        ▼
SkyRenderer (canvas/renderer.js) — requestAnimationFrame loop
        │ reads
        ▼
Derived star positions (canvas/starField.js — pure functions)
        ▲
        │ loads
IndexedDB (data/entriesDB.js)
```

### 2.2 Data model (IndexedDB, database `nocturne`, store `entries`)
```js
{
  id: string,          // crypto.randomUUID()
  text: string,        // ≤140 chars
  createdAt: string,   // ISO 8601 UTC
  localDay: string,    // "YYYY-MM-DD" in user's tz at creation time
  seed: number         // random uint32 fixed at creation; drives star position/size/twinkle phase
}
```
Settings in LocalStorage (`nocturne:settings`): `{ soundOn: boolean, lastViewport: {x, y, zoom} }`.

### 2.3 Star placement algorithm (deterministic, infinite sky)
Source of truth = `seed` + chronological index. Never store coordinates.
1. Entries sorted by `createdAt` → index i.
2. The "thread" walks outward: star i is placed at star (i−1)'s position + a step vector. Step angle = seededRandom(seed) * 2π biased ±60° from previous heading (so the thread meanders, never doubles back hard). Step length = 80–160 world-units (seeded).
3. Same-day entries: step length shrinks to 20–40 units → natural clusters on heavy days.
4. Star 0 sits at world origin (0,0).
5. Star radius 1.5–3px (seeded), twinkle phase offset (seeded).
Result: adding entries never moves old stars; the sky is stable and reproducible from data alone.

### 2.4 Viewport & rendering
- World coordinates → screen via `{x, y, zoom}` transform. Pan = drag/one-finger; zoom = wheel/pinch, clamped 0.2×–4×, centered on pointer.
- Render loop: clear → background gradient + static far-field specks (seeded from viewport tile hash) → constellation lines (rgba white ~0.12 alpha) → stars with twinkle (sin(time + phase)) → soft glow on today's stars.
- Cull: only draw stars/lines intersecting the viewport (simple AABB check; fine up to ~10k stars).
- Hit-testing on tap/click: nearest star within 12 screen px → open entry popover.

### 2.5 Modules
| Module | Responsibility |
|---|---|
| `canvas/renderer.js` | rAF loop, draw calls, culling |
| `canvas/starField.js` | pure: entries[] → positions/lines |
| `canvas/viewport.js` | pan/zoom state + pointer/touch handlers |
| `canvas/palette.js` | all colors/sizes as tokens |
| `data/entriesDB.js` | idb CRUD + `getAllSorted()` |
| `data/settings.js` | LocalStorage get/set |
| `audio/ambience.js` | Web Audio loop, fade in/out |
| `utils/rng.js` | mulberry32 seeded RNG |
| `utils/dates.js` | localDay, streak calculation |
| `utils/exportPNG.js` | offscreen re-render → PNG download |
| `utils/devSeed.js` | generate N fake entries for testing |
| `components/ComposerBar.jsx` | bottom input, char count, submit |
| `components/StarPopover.jsx` | tapped star → text + date |
| `components/SearchPanel.jsx` | filter list, click → fly-to star |
| `components/HUD.jsx` | streak count, sound toggle, export button |

### 2.6 Streaks
Streak = consecutive `localDay`s with ≥1 entry, counting back from today (or yesterday if today is empty — grace display "🔥 n (write today to keep it)"). Pure function in `utils/dates.js`, unit-testable.

### 2.7 Ambient sound
One looping local asset (`public/audio/night.mp3`, ~60s seamless loop — soft wind + faint crickets/drone). Web Audio with 2s fade in/out on toggle. Autoplay ONLY after first user gesture (browser requirement). Default off.

### 2.8 PNG export
Re-render current viewport to an offscreen canvas at 2× resolution, add tiny "nocturne" wordmark bottom-right, `toBlob` → download. No entry text in the image (stars only) — the sky is shareable, the words stay private.

## 3. Milestones

- **M1 — The Sky Exists (core loop):** canvas, pan/zoom, IndexedDB, composer; entries appear as stars with thread lines. *App is already usable at the end of M1.*
- **M2 — The Sky Feels Alive:** twinkle, background specks, today-glow, star popover on tap, fly-to animation.
- **M3 — Memory & Ritual:** search/filter panel with fly-to, streak logic + HUD.
- **M4 — Atmosphere & Sharing:** ambient sound, PNG export, first-run empty state ("Your sky is empty. Write your first line.").
- **M5 — Polish & Ship:** mobile touch QA, performance pass at 5k fake entries, favicon/meta, build.

## 4. Risks & mitigations

| Risk | Mitigation |
|---|---|
| Canvas perf degrades as entries grow | Viewport culling from day one; test with 5k devSeed entries in M5; static far-field cached per tile |
| Thread walks off into one direction forever | ±60° heading bias keeps it meandering; verify visually with 365-entry seed in M1 |
| Deterministic layout breaks if entries are deleted | V1: no deletion (diary ethos). If added later, positions derive from sorted order — document this constraint in code comments |
| Timezone bugs break streaks (entries near midnight, travel) | Store `localDay` at creation; streak logic only ever reads `localDay`; unit tests cover DST/midnight cases |
| Audio autoplay blocked | Sound is opt-in via toggle (a user gesture), default off |
| Pinch-zoom conflicts with browser gestures on mobile | `touch-action: none` on canvas; test iOS Safari + Android Chrome in M5 |
| PNG export blurry on retina | Render offscreen at devicePixelRatio × 2 |

## 5. Step-by-step tasks (executor-ready)

Each task is self-contained. Complete in order. Do not start a task until the previous one works.

### Milestone 1 — The Sky Exists
1. **Scaffold:** `npm create vite@latest nocturne -- --template react`, add Tailwind per official Vite guide, add `idb` package. Create the folder structure from CLAUDE.md. Verify `npm run dev` shows a blank dark page (`bg-[#070912]` on body).
2. **RNG + palette:** implement `utils/rng.js` (mulberry32(seed) returning a function that yields floats [0,1)) and `canvas/palette.js` exporting `{ skyTop:'#0b0e23', skyBottom:'#05060f', star:'#fff7e6', line:'rgba(255,247,230,0.12)', glow:'#ffd98a' }`. No other file may hardcode these values.
3. **DB layer:** implement `data/entriesDB.js` with `addEntry(text)` (builds full entry object incl. random seed + localDay) and `getAllSorted()` (ascending createdAt). Use `idb`, db name `nocturne`, store `entries`, keyPath `id`.
4. **Star math:** implement `canvas/starField.js` exporting `computeField(entries)` → `{ stars:[{id,x,y,r,phase,text,createdAt}], lines:[{x1,y1,x2,y2}] }` using the placement algorithm in §2.3 exactly. Pure function, no side effects.
5. **Viewport:** implement `canvas/viewport.js`: viewport object `{x,y,zoom}`, `worldToScreen`/`screenToWorld`, pointer handlers for drag-pan, wheel-zoom (clamp 0.2–4, zoom toward cursor), and touch handlers (one-finger pan, two-finger pinch). Set `touch-action:none` on the canvas.
6. **Renderer:** implement `canvas/renderer.js`: full-screen canvas sized to devicePixelRatio, rAF loop drawing vertical sky gradient, then lines, then stars (flat circles for now), with AABB culling. Expose `start(canvas, getState)` where getState returns `{field, viewport}`.
7. **Wire up App:** `App.jsx` holds entries state (loaded from DB on mount), computes field via useMemo, mounts canvas + renderer, connects viewport handlers. Verify: empty dark sky, pannable and zoomable.
8. **Composer:** build `components/ComposerBar.jsx` — fixed bottom-center translucent bar, single input, 140-char counter, Enter submits → `addEntry`, refresh entries, clear input, and animate viewport to center on the new star (simple 600ms ease). Verify: typing lines creates a growing thread of stars.
9. **Dev seed:** implement `utils/devSeed.js` — callable from browser console (`window.__seed(365)`) to insert N fake entries spread over past N days (some days with 2–4 entries). Verify the thread meanders pleasingly and clusters form.

### Milestone 2 — The Sky Feels Alive
10. **Twinkle + glow:** in renderer, star alpha = 0.75 + 0.25·sin(t·0.8 + phase); stars with `localDay === today` get a soft radial glow (palette.glow, ~4× radius, low alpha). Verify subtle, not disco.
11. **Far-field specks:** per 1000×1000 world tile, seed = hash(tileX,tileY); draw ~40 tiny (0.5–1px, alpha 0.15–0.3) static specks per visible tile behind everything. Cache per-tile speck arrays in a Map.
12. **Star popover:** hit-test on click/tap (§2.4); show `components/StarPopover.jsx` near the star: entry text, formatted date ("14 March 2026"), close on outside click/Esc.
13. **Fly-to:** implement `flyTo(x, y, zoom)` in viewport (900ms ease-in-out, used by composer submit and later search).

### Milestone 3 — Memory & Ritual
14. **Streak logic:** implement `getStreak(entries, todayLocalDay)` in `utils/dates.js` per §2.6. Write unit tests (vitest): empty, single day, gap, today-empty grace, multiple entries per day counted once.
15. **HUD:** build `components/HUD.jsx` top-right: streak ("✶ 12 days"), sound toggle (wired in task 17), export button (wired in task 18). Minimal, translucent, Tailwind.
16. **Search:** build `components/SearchPanel.jsx` — slide-in panel (top-left icon), text input filtering entries (case-insensitive substring), results list newest-first showing text + date; clicking a result closes panel and flyTo's its star, briefly pulsing it.

### Milestone 4 — Atmosphere & Sharing
17. **Ambience:** implement `audio/ambience.js` (Web Audio: fetch/decode `public/audio/night.mp3`, seamless loop, 2s gain fades). Wire HUD toggle; persist `soundOn` in settings; on load, if soundOn, start only after first user gesture. Source a CC0 night-ambience loop and document its origin in a comment.
18. **PNG export:** implement `utils/exportPNG.js` per §2.8 (offscreen canvas, 2× DPR, wordmark, toBlob download as `nocturne-sky.png`). Wire HUD button.
19. **Empty state:** if zero entries, render centered faint text over canvas: "Your sky is empty. Write your first line below." Fades out permanently after first entry.

### Milestone 5 — Polish & Ship
20. **Perf pass:** seed 5000 entries; ensure 55+ fps while panning on a mid device (use Chrome perf panel). If not, profile: likely fixes are pre-filtering lines by viewport and skipping twinkle below zoom 0.4.
21. **Mobile QA:** verify on iOS Safari + Android Chrome: pinch zoom, composer above keyboard (visualViewport API if needed), popover tap targets ≥44px, no page scroll/bounce.
22. **Ship:** favicon (single star), `<title>nocturne</title>`, meta description, `npm run build`, verify production build serves correctly with `npm run preview`.

## 6. Out of scope for V1 (do not build)
Entry editing/deletion, accounts/sync, import/export of data (JSON backup is a V2 candidate), themes, notifications/reminders, sharing entry text, i18n.
