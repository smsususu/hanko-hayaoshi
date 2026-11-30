import type { HighScoreRecord } from './types';

const STORAGE_KEY = 'boss_hanko_speed_record_v1';

export function loadHighScore(): HighScoreRecord | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<HighScoreRecord>;
    if (
      typeof parsed.bestScore === 'number' &&
      Number.isFinite(parsed.bestScore) &&
      typeof parsed.bestRankTitle === 'string' &&
      parsed.bestRankTitle.length > 0
    ) {
      return {
        bestScore: Math.max(0, Math.floor(parsed.bestScore)),
        bestRankTitle: parsed.bestRankTitle,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveHighScoreIfBetter(
  score: number,
  rankTitle: string
): { record: HighScoreRecord; isNewRecord: boolean } {
  const existing = loadHighScore();
  const normalizedScore = Math.max(0, Math.floor(score));

  if (!existing || normalizedScore > existing.bestScore) {
    const next: HighScoreRecord = {
      bestScore: normalizedScore,
      bestRankTitle: rankTitle,
    };
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      }
    } catch {
      // Ignore storage quota or private-mode errors gracefully
    }
    return { record: next, isNewRecord: true };
  }

  return { record: existing, isNewRecord: false };
}
