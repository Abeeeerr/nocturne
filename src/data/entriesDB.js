import { openDB } from 'idb';
import { toLocalDay } from '../utils/dates.js';

const DB_NAME = 'nocturne';
const STORE = 'entries';

function getDB() {
  return openDB(DB_NAME, 1, {
    upgrade(db) {
      db.createObjectStore(STORE, { keyPath: 'id' });
    },
  });
}

export async function addEntry(text) {
  const now = new Date();
  const entry = {
    id: crypto.randomUUID(),
    text: text.slice(0, 140),
    createdAt: now.toISOString(),
    localDay: toLocalDay(now),
    seed: crypto.getRandomValues(new Uint32Array(1))[0],
  };
  const db = await getDB();
  await db.put(STORE, entry);
  return entry;
}

// Insert a pre-built entry (dev seeding only — normal writes go through addEntry).
export async function addRawEntry(entry) {
  const db = await getDB();
  await db.put(STORE, entry);
  return entry;
}

// Dev seeding only — the app itself never deletes (diary ethos, no deletion in V1).
export async function clearAll() {
  const db = await getDB();
  await db.clear(STORE);
}

export async function getAllSorted() {
  const db = await getDB();
  const all = await db.getAll(STORE);
  all.sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0));
  return all;
}
