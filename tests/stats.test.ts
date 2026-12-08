import { describe, it, expect } from 'vitest';
import { computeNextStats, statsForLang, statsFromResults, type StatsRecord } from '../src/engine/stats.js';
import type { GameResult } from '../src/engine/types.js';

function game(lang: 'en' | 'fr', puzzleNumber: number, solved: boolean, guessCount?: number): GameResult {
  return { lang, puzzleNumber, solved, guessCount, rows: [] };
}

const T = '2026-06-23T00:00:00.000Z';

describe('computeNextStats', () => {
  it('creates a fresh lang bucket on first play', () => {
    const s = computeNextStats(null, game('en', 1, true, 3), T);
    const en = statsForLang(s, 'en')!;
    expect(en.gamesPlayed).toBe(1);
    expect(en.gamesWon).toBe(1);
    expect(en.currentStreak).toBe(1);
    expect(en.maxStreak).toBe(1);
    expect(en.lastPuzzleNumber).toBe(1);
    expect(en.guessDistribution).toEqual([{ guesses: 3, count: 1 }]);
  });

  it('extends streak on consecutive wins and tracks max', () => {
    let s: StatsRecord | null = null;
    s = computeNextStats(s, game('en', 1, true, 4), T);
    s = computeNextStats(s, game('en', 2, true, 3), T);
    s = computeNextStats(s, game('en', 3, true, 2), T);
    const en = statsForLang(s, 'en')!;
    expect(en.currentStreak).toBe(3);
    expect(en.maxStreak).toBe(3);
    expect(en.gamesWon).toBe(3);
  });

  it('resets streak to 0 on a loss, keeps max', () => {
    let s: StatsRecord | null = null;
    s = computeNextStats(s, game('en', 1, true, 4), T);
    s = computeNextStats(s, game('en', 2, true, 3), T);
    s = computeNextStats(s, game('en', 3, false), T);
    const en = statsForLang(s, 'en')!;
    expect(en.currentStreak).toBe(0);
    expect(en.maxStreak).toBe(2);
    expect(en.gamesPlayed).toBe(3);
    expect(en.gamesWon).toBe(2);
  });

  it('restarts streak at 1 after a gap', () => {
    let s: StatsRecord | null = null;
    s = computeNextStats(s, game('en', 1, true, 4), T);
    s = computeNextStats(s, game('en', 5, true, 3), T); // gap
    expect(statsForLang(s, 'en')!.currentStreak).toBe(1);
  });

  it('keeps EN and FR streaks independent', () => {
    let s: StatsRecord | null = null;
    s = computeNextStats(s, game('en', 1, true, 4), T);
    s = computeNextStats(s, game('fr', 1, true, 5), T);
    s = computeNextStats(s, game('en', 2, true, 3), T);
    expect(statsForLang(s, 'en')!.currentStreak).toBe(2);
    expect(statsForLang(s, 'fr')!.currentStreak).toBe(1);
  });

  it('does not disturb streak when replaying an older puzzle', () => {
    let s: StatsRecord | null = null;
    s = computeNextStats(s, game('en', 10, true, 4), T);
    s = computeNextStats(s, game('en', 3, true, 2), T); // older puzzle
    const en = statsForLang(s, 'en')!;
    expect(en.lastPuzzleNumber).toBe(10);
    expect(en.currentStreak).toBe(1);
    expect(en.gamesPlayed).toBe(2);
    expect(en.gamesWon).toBe(2);
  });
});

describe('statsFromResults', () => {
  // listRecords returns results by record key, and keys sort as text
  // (`en-10` before `en-9`), so streaks only come out right when the results
  // are put back in puzzle order. A result saved by a tile host counts the same
  // as one the site wrote.
  it('rebuilds streaks and totals from results in record-key order', () => {
    const s = statsFromResults(
      [
        { lang: 'en', puzzleNumber: 10, solved: true, guessCount: 3 },
        { lang: 'en', puzzleNumber: 11, solved: true, guessCount: 4 },
        { lang: 'en', puzzleNumber: 7, solved: false },
        { lang: 'en', puzzleNumber: 8, solved: true, guessCount: 3 },
        { lang: 'en', puzzleNumber: 9, solved: true, guessCount: 5 },
        { lang: 'en', puzzleNumber: 9, solved: true, guessCount: 5 }, // a second copy
      ],
      T,
    );
    expect(s).toStrictEqual({
      $type: 'bzh.herve.atmot.stats',
      byLang: [
        {
          lang: 'en',
          currentStreak: 4,
          maxStreak: 4,
          gamesPlayed: 5,
          gamesWon: 4,
          lastPuzzleNumber: 11,
          guessDistribution: [
            { guesses: 3, count: 2 },
            { guesses: 4, count: 1 },
            { guesses: 5, count: 1 },
          ],
        },
      ],
      updatedAt: T,
    });
  });
});
