import { useEffect, useRef } from 'react';
import { formatEntryDate } from '../utils/dates.js';

export function StarPopover({ star, screenX, screenY, onClose }) {
  const ref = useRef(null);

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    function onDown(e) {
      if (ref.current && !ref.current.contains(e.target)) onClose();
    }
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown);
    };
  }, [onClose]);

  const left = Math.min(Math.max(screenX, 130), window.innerWidth - 130);
  const above = screenY > 120;

  return (
    <div
      ref={ref}
      className="fixed z-30 w-64 -translate-x-1/2 rounded-xl border border-white/10 bg-[#0b0e23]/90 px-4 py-3 backdrop-blur-md"
      style={{ left, top: above ? screenY - 16 : screenY + 16, transform: `translate(-50%, ${above ? '-100%' : '0'})` }}
    >
      <p className="text-sm leading-snug text-[#fff7e6]">{star.text}</p>
      <p className="mt-1.5 text-xs text-white/40">{formatEntryDate(star.createdAt)}</p>
    </div>
  );
}
