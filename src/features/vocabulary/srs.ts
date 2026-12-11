import { LEVELS, type Level } from '../onboarding/model.ts';
import { addDays, localDateKey } from '../../utils/date.ts';
import type { VocabWord } from './words';

export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';

export interface SrsCardState {
  wordId: string;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  dueDate: string; // YYYY-MM-DD local date key
  lastReviewedAt: string | null;
  totalReviews: number;
  correctReviews: number;
}

const MIN_EASE = 1.3;
const DEFAULT_EASE = 2.5;

const QUALITY: Record<ReviewRating, number> = {
  again: 1,
  hard: 3,
  good: 4,
  easy: 5,
};

export function createInitialCard(wordId: string, today: Date = new Date()): SrsCardState {
  return {
    wordId,
    repetitions: 0,
    intervalDays: 0,
    easeFactor: DEFAULT_EASE,
    dueDate: localDateKey(today),
    lastReviewedAt: null,
    totalReviews: 0,
    correctReviews: 0,
  };
}

/**
 * Pure SM-2 spaced repetition transition.
 * - 'again' resets repetitions to 0 and schedules for today (0 days) so it can be re-queued.
 * - 'hard' / 'good' / 'easy' advance repetitions and compute next interval in days.
 */
export function reviewCard(card: SrsCardState, rating: ReviewRating, now: Date = new Date()): SrsCardState {
  const q = QUALITY[rating];
  let { repetitions, intervalDays, easeFactor } = card;

  if (rating === 'again') {
    repetitions = 0;
    intervalDays = 0;
  } else {
    if (repetitions === 0) {
      intervalDays = rating === 'easy' ? 4 : 1;
    } else if (repetitions === 1) {
      intervalDays = rating === 'hard' ? 3 : rating === 'easy' ? 8 : 6;
    } else {
      const mult = rating === 'hard' ? 0.8 : rating === 'easy' ? 1.3 : 1;
      intervalDays = Math.max(1, Math.round(intervalDays * easeFactor * mult));
    }
    repetitions += 1;
  }

  const nextEase = easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  easeFactor = Math.max(MIN_EASE, Math.round(nextEase * 100) / 100);

  return {
    wordId: card.wordId,
    repetitions,
    intervalDays,
    easeFactor,
    dueDate: localDateKey(addDays(now, intervalDays)),
    lastReviewedAt: now.toISOString(),
    totalReviews: card.totalReviews + 1,
    correctReviews: card.correctReviews + (rating === 'again' ? 0 : 1),
  };
}

export function previewIntervals(card: SrsCardState, now: Date = new Date()): Record<ReviewRating, number> {
  return {
    again: reviewCard(card, 'again', now).intervalDays,
    hard: reviewCard(card, 'hard', now).intervalDays,
    good: reviewCard(card, 'good', now).intervalDays,
    easy: reviewCard(card, 'easy', now).intervalDays,
  };
}

export function isDue(card: SrsCardState, todayKey: string = localDateKey()): boolean {
  return card.dueDate <= todayKey;
}

export function isMastered(card: SrsCardState): boolean {
  return card.repetitions >= 3 && card.intervalDays >= 7;
}

export function xpForReview(rating: ReviewRating, isNew: boolean): number {
  const base = rating === 'again' ? 2 : rating === 'hard' ? 6 : rating === 'good' ? 10 : 12;
  return isNew && rating !== 'again' ? base + 2 : base;
}

/**
 * Builds an ordered review queue up to `limit` cards:
 * 1. Due cards (oldest dueDate first).
 * 2. New (unseen) cards, prioritizing the user's current level, then adjacent levels.
 */
export function buildReviewQueue(
  words: VocabWord[],
  progress: Map<string, SrsCardState>,
  userLevel: Level,
  todayKey: string = localDateKey(),
  limit: number = 10,
): VocabWord[] {
  const byId = new Map(words.map((w) => [w.id, w]));
  const dueCards: { word: VocabWord; dueDate: string }[] = [];

  for (const state of progress.values()) {
    if (isDue(state, todayKey)) {
      const word = byId.get(state.wordId);
      if (word) dueCards.push({ word, dueDate: state.dueDate });
    }
  }
  dueCards.sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const queue: VocabWord[] = dueCards.slice(0, limit).map((x) => x.word);
  if (queue.length >= limit) return queue;

  const userIdx = LEVELS.indexOf(userLevel);
  const unseen = words
    .filter((w) => !progress.has(w.id))
    .sort((a, b) => {
      const da = Math.abs(LEVELS.indexOf(a.level) - userIdx);
      const db = Math.abs(LEVELS.indexOf(b.level) - userIdx);
      return da - db;
    });

  for (const w of unseen) {
    if (queue.length >= limit) break;
    queue.push(w);
  }
  return queue;
}
