import { getDb } from './db';
import { localDateKey } from '@/utils/date';

export interface GrammarProgress {
  lessonId: string;
  completed: boolean;
  bestScore: number; // percentage 0..100
  attempts: number;
  completedAt: string | null;
}

export interface QuizAttempt {
  id: number;
  topic: string;
  level: string;
  correct: number;
  total: number;
  xpEarned: number;
  createdAt: string;
}

interface GrammarRow {
  lesson_id: string;
  completed: number;
  best_score: number;
  attempts: number;
  completed_at: string | null;
}

interface QuizRow {
  id: number;
  topic: string;
  level: string;
  correct: number;
  total: number;
  xp_earned: number;
  created_at: string;
}

export async function getAllGrammarProgress(): Promise<Map<string, GrammarProgress>> {
  const db = await getDb();
  const rows = await db.getAllAsync<GrammarRow>(
    'SELECT lesson_id, completed, best_score, attempts, completed_at FROM grammar_progress',
  );
  const map = new Map<string, GrammarProgress>();
  for (const r of rows) {
    map.set(r.lesson_id, {
      lessonId: r.lesson_id,
      completed: r.completed === 1,
      bestScore: r.best_score,
      attempts: r.attempts,
      completedAt: r.completed_at,
    });
  }
  return map;
}

export async function saveGrammarLessonResult(
  lessonId: string,
  accuracy: number,
  xpEarned: number,
  minutesSpent: number,
): Promise<GrammarProgress> {
  const db = await getDb();
  const now = new Date().toISOString();
  const today = localDateKey();
  const mins = Math.max(1, Math.round(minutesSpent));
  const passed = accuracy >= 50 ? 1 : 0;

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO grammar_progress (lesson_id, completed, best_score, attempts, completed_at)
       VALUES (?, ?, ?, 1, ?)
       ON CONFLICT(lesson_id) DO UPDATE SET
         completed = MAX(completed, excluded.completed),
         best_score = MAX(best_score, excluded.best_score),
         attempts = attempts + 1,
         completed_at = COALESCE(completed_at, excluded.completed_at)`,
      lessonId,
      passed,
      accuracy,
      passed ? now : null,
    );

    await db.runAsync(
      `INSERT INTO daily_activity (date, xp, minutes, lessons)
       VALUES (?, ?, ?, 1)
       ON CONFLICT(date) DO UPDATE SET
         xp = xp + excluded.xp,
         minutes = minutes + excluded.minutes,
         lessons = lessons + 1`,
      today,
      xpEarned,
      mins,
    );
  });

  const row = await db.getFirstAsync<GrammarRow>(
    'SELECT lesson_id, completed, best_score, attempts, completed_at FROM grammar_progress WHERE lesson_id = ?',
    lessonId,
  );
  return {
    lessonId,
    completed: (row?.completed ?? passed) === 1,
    bestScore: row?.best_score ?? accuracy,
    attempts: row?.attempts ?? 1,
    completedAt: row?.completed_at ?? (passed ? now : null),
  };
}

export async function getRecentQuizAttempts(limit: number = 10): Promise<QuizAttempt[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<QuizRow>(
    `SELECT id, topic, level, correct, total, xp_earned, created_at
     FROM quiz_attempts ORDER BY id DESC LIMIT ?`,
    limit,
  );
  return rows.map((r) => ({
    id: r.id,
    topic: r.topic,
    level: r.level,
    correct: r.correct,
    total: r.total,
    xpEarned: r.xp_earned,
    createdAt: r.created_at,
  }));
}

export async function saveQuizAttempt(
  topic: string,
  level: string,
  correct: number,
  total: number,
  xpEarned: number,
  minutesSpent: number,
): Promise<void> {
  const db = await getDb();
  const now = new Date().toISOString();
  const today = localDateKey();
  const mins = Math.max(1, Math.round(minutesSpent));

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO quiz_attempts (topic, level, correct, total, xp_earned, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      topic,
      level,
      correct,
      total,
      xpEarned,
      now,
    );
    await db.runAsync(
      `INSERT INTO daily_activity (date, xp, minutes, lessons)
       VALUES (?, ?, ?, 1)
       ON CONFLICT(date) DO UPDATE SET
         xp = xp + excluded.xp,
         minutes = minutes + excluded.minutes,
         lessons = lessons + 1`,
      today,
      xpEarned,
      mins,
    );
  });
}
