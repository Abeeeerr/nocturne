// "YYYY-MM-DD" in the user's local timezone.
export function toLocalDay(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Previous calendar day of a "YYYY-MM-DD" string. Done in UTC on the
// plain date so DST shifts in the local zone can't skip or repeat a day.
export function prevLocalDay(localDay) {
  const [y, m, d] = localDay.split('-').map(Number);
  const t = Date.UTC(y, m - 1, d) - 86400000;
  const p = new Date(t);
  const mm = String(p.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(p.getUTCDate()).padStart(2, '0');
  return `${p.getUTCFullYear()}-${mm}-${dd}`;
}

// Streak = consecutive localDays with ≥1 entry, counting back from today,
// or from yesterday if today is empty (grace: streak shown but at risk).
// Returns { days, needsToday }.
export function getStreak(entries, todayLocalDay) {
  const days = new Set(entries.map((e) => e.localDay));
  let start = todayLocalDay;
  let needsToday = false;
  if (!days.has(start)) {
    start = prevLocalDay(todayLocalDay);
    needsToday = true;
    if (!days.has(start)) return { days: 0, needsToday: false };
  }
  let count = 0;
  let cursor = start;
  while (days.has(cursor)) {
    count += 1;
    cursor = prevLocalDay(cursor);
  }
  return { days: count, needsToday };
}

export function formatEntryDate(isoString) {
  return new Date(isoString).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
