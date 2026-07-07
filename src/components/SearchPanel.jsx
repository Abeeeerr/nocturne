import { useState } from 'react';
import { formatEntryDate } from '../utils/dates.js';

export function SearchPanel({ entries, onSelect }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();
  const results = q
    ? entries.filter((e) => e.text.toLowerCase().includes(q))
    : entries;
  const newestFirst = [...results].reverse();

  return (
    <>
      <button
        onClick={() => setOpen(!open)}
        aria-label="Search entries"
        className="fixed left-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-[#0b0e23]/70 text-sm text-[#fff7e6]/80 backdrop-blur-md hover:bg-white/10"
      >
        ⌕
      </button>
      <div
        className={`fixed left-0 top-0 z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-white/10 bg-[#070912]/90 pt-16 backdrop-blur-md transition-transform duration-300 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-4 pb-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your sky…"
            aria-label="Search entries"
            className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-[#fff7e6] placeholder-white/30 outline-none focus:border-white/25"
          />
        </div>
        <ul className="flex-1 overflow-y-auto px-2 pb-4">
          {newestFirst.map((e) => (
            <li key={e.id}>
              <button
                onClick={() => {
                  setOpen(false);
                  onSelect(e);
                }}
                className="w-full rounded-lg px-3 py-2 text-left hover:bg-white/5"
              >
                <p className="truncate text-sm text-[#fff7e6]/90">{e.text}</p>
                <p className="mt-0.5 text-xs text-white/35">{formatEntryDate(e.createdAt)}</p>
              </button>
            </li>
          ))}
          {newestFirst.length === 0 && (
            <li className="px-3 py-2 text-sm text-white/35">No entries match.</li>
          )}
        </ul>
      </div>
    </>
  );
}
