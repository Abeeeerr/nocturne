import { describe, it, expect } from 'vitest';
import { getStreak, prevLocalDay } from './dates.js';

const entry = (localDay) => ({ localDay });

describe('prevLocalDay', () => {
  it('handles month and year boundaries', () => {
    expect(prevLocalDay('2026-03-01')).toBe('2026-02-28');
    expect(prevLocalDay('2024-03-01')).toBe('2024-02-29');
    expect(prevLocalDay('2026-01-01')).toBe('2025-12-31');
  });

  it('is stable across DST transition dates', () => {
    // US spring-forward 2026-03-08 and fall-back 2026-11-01
    expect(prevLocalDay('2026-03-09')).toBe('2026-03-08');
    expect(prevLocalDay('2026-11-02')).toBe('2026-11-01');
  });
});

describe('getStreak', () => {
  it('returns 0 for no entries', () => {
    expect(getStreak([], '2026-07-07')).toEqual({ days: 0, needsToday: false });
  });

  it('counts a single day written today', () => {
    expect(getStreak([entry('2026-07-07')], '2026-07-07')).toEqual({
      days: 1,
      needsToday: false,
    });
  });

  it('counts consecutive days back from today', () => {
    const entries = [entry('2026-07-05'), entry('2026-07-06'), entry('2026-07-07')];
    expect(getStreak(entries, '2026-07-07')).toEqual({ days: 3, needsToday: false });
  });

  it('stops at a gap', () => {
    const entries = [entry('2026-07-03'), entry('2026-07-06'), entry('2026-07-07')];
    expect(getStreak(entries, '2026-07-07')).toEqual({ days: 2, needsToday: false });
  });

  it('grants grace when today is empty but yesterday has an entry', () => {
    const entries = [entry('2026-07-05'), entry('2026-07-06')];
    expect(getStreak(entries, '2026-07-07')).toEqual({ days: 2, needsToday: true });
  });

  it('returns 0 when both today and yesterday are empty', () => {
    expect(getStreak([entry('2026-07-01')], '2026-07-07')).toEqual({
      days: 0,
      needsToday: false,
    });
  });

  it('counts multiple entries on one day once', () => {
    const entries = [entry('2026-07-07'), entry('2026-07-07'), entry('2026-07-06')];
    expect(getStreak(entries, '2026-07-07')).toEqual({ days: 2, needsToday: false });
  });

  it('counts streaks across month boundaries', () => {
    const entries = [entry('2026-06-30'), entry('2026-07-01')];
    expect(getStreak(entries, '2026-07-01')).toEqual({ days: 2, needsToday: false });
  });
});
