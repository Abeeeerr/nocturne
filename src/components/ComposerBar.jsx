import { useState } from 'react';

const MAX = 140;

export function ComposerBar({ onSubmit }) {
  const [text, setText] = useState('');

  async function submit() {
    const trimmed = text.trim();
    if (!trimmed) return;
    setText('');
    await onSubmit(trimmed.slice(0, MAX));
  }

  return (
    <div className="fixed bottom-4 left-1/2 z-20 w-[min(34rem,calc(100vw-2rem))] -translate-x-1/2">
      <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-[#0b0e23]/70 px-4 py-3 backdrop-blur-md">
        <input
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, MAX))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') submit();
          }}
          placeholder="One line about today…"
          aria-label="Journal entry"
          className="min-w-0 flex-1 bg-transparent text-sm text-[#fff7e6] placeholder-white/30 outline-none"
        />
        <span className={`text-xs tabular-nums ${text.length >= MAX ? 'text-amber-300' : 'text-white/30'}`}>
          {text.length}/{MAX}
        </span>
      </div>
    </div>
  );
}
