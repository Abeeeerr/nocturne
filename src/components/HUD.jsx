export function HUD({ streak, soundOn, onToggleSound, onExport }) {
  return (
    <div className="fixed right-4 top-4 z-20 flex items-center gap-2">
      <div
        className="rounded-full border border-white/10 bg-[#0b0e23]/70 px-3 py-1.5 text-xs text-[#fff7e6]/80 backdrop-blur-md"
        title={streak.needsToday ? 'Write today to keep your streak' : 'Current streak'}
      >
        ✶ {streak.days} {streak.days === 1 ? 'day' : 'days'}
        {streak.needsToday && streak.days > 0 && (
          <span className="text-white/40"> · write today to keep it</span>
        )}
      </div>
      <button
        onClick={onToggleSound}
        aria-label={soundOn ? 'Turn ambient sound off' : 'Turn ambient sound on'}
        className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-[#0b0e23]/70 text-sm backdrop-blur-md hover:bg-white/10"
      >
        {soundOn ? '🔊' : '🔇'}
      </button>
      <button
        onClick={onExport}
        aria-label="Export sky as PNG"
        title="Export sky as PNG"
        className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-[#0b0e23]/70 text-sm text-[#fff7e6]/80 backdrop-blur-md hover:bg-white/10"
      >
        ↓
      </button>
    </div>
  );
}
