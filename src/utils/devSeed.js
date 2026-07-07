import { addRawEntry, clearAll } from '../data/entriesDB.js';
import { toLocalDay } from './dates.js';

const SAMPLE_LINES = [
  'walked home under a pink sky',
  'coffee with S — laughed too loud',
  'finished the chapter at last',
  'rain all day, read by the window',
  'small win at work today',
  'missed the bus, found a bakery',
  'called home, mum sounded happy',
  'planted basil on the sill',
  'quiet day. needed it.',
  'the moon was huge tonight',
  'new song on repeat all evening',
  'wrote three bad pages, kept one',
];

// Dev only: window.__seed(365) inserts fake entries over the past N days.
// Some days get 2–4 entries (clusters), some are skipped (gaps).
export function installDevSeed() {
  window.__seed = async function seed(n = 365) {
    let count = 0;
    for (let daysAgo = n - 1; daysAgo >= 0; daysAgo--) {
      const roll = Math.random();
      let perDay = 1;
      if (roll < 0.2) perDay = 0; // gap day
      else if (roll < 0.35) perDay = 2 + Math.floor(Math.random() * 3); // 2–4
      for (let j = 0; j < perDay; j++) {
        const d = new Date();
        d.setDate(d.getDate() - daysAgo);
        d.setHours(8 + Math.floor(Math.random() * 14), Math.floor(Math.random() * 60), j, 0);
        await addRawEntry({
          id: crypto.randomUUID(),
          text: SAMPLE_LINES[Math.floor(Math.random() * SAMPLE_LINES.length)],
          createdAt: d.toISOString(),
          localDay: toLocalDay(d),
          seed: crypto.getRandomValues(new Uint32Array(1))[0],
        });
        count++;
      }
    }
    window.dispatchEvent(new Event('nocturne:refresh'));
    return `${count} entries seeded`;
  };

  window.__clear = async function clear() {
    await clearAll();
    window.dispatchEvent(new Event('nocturne:refresh'));
    return 'all entries cleared';
  };
}
