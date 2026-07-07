import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { addEntry, getAllSorted } from './data/entriesDB.js';
import { getSettings, updateSettings } from './data/settings.js';
import { computeField } from './canvas/starField.js';
import { createViewport } from './canvas/viewport.js';
import { startRenderer } from './canvas/renderer.js';
import { createAmbience } from './audio/ambience.js';
import { getStreak, toLocalDay } from './utils/dates.js';
import { exportPNG } from './utils/exportPNG.js';
import { installDevSeed } from './utils/devSeed.js';
import { ComposerBar } from './components/ComposerBar.jsx';
import { StarPopover } from './components/StarPopover.jsx';
import { SearchPanel } from './components/SearchPanel.jsx';
import { HUD } from './components/HUD.jsx';

export default function App() {
  const canvasRef = useRef(null);
  const [entries, setEntries] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [popover, setPopover] = useState(null); // { star, screenX, screenY }
  const [soundOn, setSoundOn] = useState(() => getSettings().soundOn);

  const field = useMemo(() => computeField(entries), [entries]);
  const todayLocalDay = toLocalDay(new Date());
  const streak = useMemo(() => getStreak(entries, todayLocalDay), [entries, todayLocalDay]);

  const viewportRef = useRef(null);
  if (!viewportRef.current) {
    viewportRef.current = createViewport(getSettings().lastViewport);
  }
  const viewport = viewportRef.current;

  const fieldRef = useRef(field);
  fieldRef.current = field;
  const pulseRef = useRef(null);
  const ambienceRef = useRef(null);
  if (!ambienceRef.current) ambienceRef.current = createAmbience();

  const refresh = useCallback(async () => {
    setEntries(await getAllSorted());
    setLoaded(true);
  }, []);

  useEffect(() => {
    refresh();
    installDevSeed();
    window.addEventListener('nocturne:refresh', refresh);
    return () => window.removeEventListener('nocturne:refresh', refresh);
  }, [refresh]);

  // Renderer + viewport wiring
  useEffect(() => {
    const canvas = canvasRef.current;
    const stop = startRenderer(canvas, () => ({
      field: fieldRef.current,
      viewport,
      todayLocalDay: toLocalDay(new Date()),
      pulse: pulseRef.current,
    }));

    let persistTimer = null;
    viewport.setOnChange((s) => {
      clearTimeout(persistTimer);
      persistTimer = setTimeout(
        () => updateSettings({ lastViewport: { x: s.x, y: s.y, zoom: s.zoom } }),
        400
      );
    });

    const detach = viewport.attach(canvas, {
      onInteract: () => setPopover(null),
      onTap: (sx, sy) => {
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        let best = null;
        let bestDist = 12; // screen px
        for (const s of fieldRef.current.stars) {
          const p = viewport.worldToScreen(s.x, s.y, w, h);
          const d = Math.hypot(p.x - sx, p.y - sy);
          if (d <= bestDist) {
            bestDist = d;
            best = { star: s, screenX: p.x, screenY: p.y };
          }
        }
        setPopover(best);
      },
    });

    return () => {
      stop();
      detach();
      clearTimeout(persistTimer);
    };
  }, [viewport]);

  // If sound was left on, resume after the first user gesture (autoplay policy).
  useEffect(() => {
    if (!getSettings().soundOn) return;
    const start = () => {
      ambienceRef.current.setOn(true);
      window.removeEventListener('pointerdown', start);
    };
    window.addEventListener('pointerdown', start, { once: true });
    return () => window.removeEventListener('pointerdown', start);
  }, []);

  async function handleSubmit(text) {
    setPopover(null);
    const entry = await addEntry(text);
    const next = [...entries, entry];
    setEntries(next);
    const f = computeField(next);
    const star = f.stars.find((s) => s.id === entry.id);
    if (star) viewport.flyTo(star.x, star.y, Math.max(viewport.state.zoom, 1), 600);
  }

  function handleSearchSelect(entry) {
    const star = fieldRef.current.stars.find((s) => s.id === entry.id);
    if (!star) return;
    setPopover(null);
    viewport.flyTo(star.x, star.y, Math.max(viewport.state.zoom, 1.2), 900);
    setTimeout(() => {
      pulseRef.current = { id: star.id, start: performance.now() / 1000 };
    }, 900);
  }

  function handleToggleSound() {
    const next = !soundOn;
    setSoundOn(next);
    updateSettings({ soundOn: next });
    ambienceRef.current.setOn(next);
  }

  function handleExport() {
    const canvas = canvasRef.current;
    exportPNG(field, viewport, canvas.clientWidth, canvas.clientHeight, todayLocalDay);
  }

  return (
    <div className="h-full w-full">
      <canvas ref={canvasRef} className="h-full w-full touch-none" />
      {loaded && entries.length === 0 && (
        <p className="pointer-events-none fixed left-1/2 top-1/2 z-10 w-full -translate-x-1/2 -translate-y-1/2 px-6 text-center text-sm text-[#fff7e6]/40">
          Your sky is empty. Write your first line below.
        </p>
      )}
      <SearchPanel entries={entries} onSelect={handleSearchSelect} />
      <HUD
        streak={streak}
        soundOn={soundOn}
        onToggleSound={handleToggleSound}
        onExport={handleExport}
      />
      {popover && (
        <StarPopover
          star={popover.star}
          screenX={popover.screenX}
          screenY={popover.screenY}
          onClose={() => setPopover(null)}
        />
      )}
      <ComposerBar onSubmit={handleSubmit} />
    </div>
  );
}
