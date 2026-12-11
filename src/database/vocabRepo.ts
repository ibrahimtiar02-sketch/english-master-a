import { getDb } from './db';
import type { SrsCardState } from '@/features/vocabulary/srs';
import { localDateKey } from '@/utils/date';

interface VocabRow {
  word_id: string;
  repetitions: number;
  interval_days: number;
  ease_factor: number;
  due_date: string;
  last_reviewed_at: string | null;
  total_reviews: number;
  correct_reviews: number;
}

export async function getAllVocabProgress(): Promise<Map<string, SrsCardState>> {
  const db = await getDb();
  const rows = await db.getAllAsync<VocabRow>(
    `SELECT word_id, repetitions, interval_days, ease_factor, due_date,
            last_reviewed_at, total_reviews, correct_reviews
     FROM vocab_progress`,
  );
  const map = new Map<string, SrsCardState>();
  for (const r of rows) {
    map.set(r.word_id, {
      wordId: r.word_id,
      repetitions: r.repetitions,
      intervalDays: r.interval_days,
      easeFactor: r.ease_factor,
      dueDate: r.due_date,
      lastReviewedAt: r.last_reviewed_at,
      totalReviews: r.total_reviews,
      correctReviews: r.correct_reviews,
    });
  }
  return map;
}

export async function getSavedWordIds(): Promise<Set<string>> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ word_id: string }>('SELECT word_id FROM saved_words');
  return new Set(rows.map((r) => r.word_id));
}

export async function setWordSaved(wordId: string, saved: boolean): Promise<void> {
  const db = await getDb();
  if (saved) {
    await db.runAsync(
      'INSERT OR IGNORE INTO saved_words (word_id, saved_at) VALUES (?, ?)',
      wordId,
      new Date().toISOString(),
    );
  } else {
    await db.runAsync('DELETE FROM saved_words WHERE word_id = ?', wordId);
  }
}

export async function clearAllSavedWords(): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM saved_words');
}

export async function saveVocabReview(state: SrsCardState, xpEarned: number): Promise<void> {
  const db = await getDb();
  const today = localDateKey();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO vocab_progress (
         word_id, repetitions, interval_days, ease_factor, due_date,
         last_reviewed_at, total_reviews, correct_reviews
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(word_id) DO UPDATE SET
         repetitions = excluded.repetitions,
         interval_days = excluded.interval_days,
         ease_factor = excluded.ease_factor,
         due_date = excluded.due_date,
         last_reviewed_at = excluded.last_reviewed_at,
         total_reviews = excluded.total_reviews,
         correct_reviews = excluded.correct_reviews`,
      state.wordId,
      state.repetitions,
      state.intervalDays,
      state.easeFactor,
      state.dueDate,
      state.lastReviewedAt,
      state.totalReviews,
      state.correctReviews,
    );
    if (xpEarned > 0) {
      await db.runAsync(
        `INSERT INTO daily_activity (date, xp, minutes, lessons)
         VALUES (?, ?, 0, 0)
         ON CONFLICT(date) DO UPDATE SET xp = xp + excluded.xp`,
        today,
        xpEarned,
      );
    }
  });
}

export async function recordVocabSessionComplete(minutesSpent: number): Promise<void> {
  const db = await getDb();
  const today = localDateKey();
  const mins = Math.max(1, Math.round(minutesSpent));
  await db.runAsync(
    `INSERT INTO daily_activity (date, xp, minutes, lessons)
     VALUES (?, 0, ?, 1)
     ON CONFLICT(date) DO UPDATE SET
       minutes = minutes + excluded.minutes,
       lessons = lessons + 1`,
    today,
    mins,
  );
}
