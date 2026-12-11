import { getDb } from '@/database/db';
import {
  getSupabaseConfig,
  setLastSyncAt,
  type SupabaseSession,
} from './supabase';

export interface BackupSnapshot {
  version: 1;
  exportedAt: string;
  dailyActivity: { date: string; xp: number; minutes: number; lessons: number }[];
  vocabProgress: {
    word_id: string;
    repetitions: number;
    interval_days: number;
    ease_factor: number;
    due_date: string;
    last_reviewed_at: string | null;
    total_reviews: number;
    correct_reviews: number;
  }[];
  grammarProgress: {
    lesson_id: string;
    completed: number;
    best_score: number;
    attempts: number;
    completed_at: string | null;
  }[];
  practiceProgress: {
    item_id: string;
    area: string;
    completed: number;
    score: number;
    updated_at: string;
  }[];
}

export async function exportBackupSnapshot(): Promise<BackupSnapshot> {
  const db = await getDb();
  const [dailyActivity, vocabProgress, grammarProgress, practiceProgress] = await Promise.all([
    db.getAllAsync<BackupSnapshot['dailyActivity'][number]>(
      'SELECT date, xp, minutes, lessons FROM daily_activity',
    ),
    db.getAllAsync<BackupSnapshot['vocabProgress'][number]>(
      `SELECT word_id, repetitions, interval_days, ease_factor, due_date,
              last_reviewed_at, total_reviews, correct_reviews FROM vocab_progress`,
    ),
    db.getAllAsync<BackupSnapshot['grammarProgress'][number]>(
      'SELECT lesson_id, completed, best_score, attempts, completed_at FROM grammar_progress',
    ),
    db.getAllAsync<BackupSnapshot['practiceProgress'][number]>(
      'SELECT item_id, area, completed, score, updated_at FROM practice_progress',
    ),
  ]);

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    dailyActivity,
    vocabProgress,
    grammarProgress,
    practiceProgress,
  };
}

export async function importBackupSnapshot(rawJson: string): Promise<void> {
  const data = JSON.parse(rawJson) as Partial<BackupSnapshot>;
  if (data.version !== 1 || !Array.isArray(data.dailyActivity) || !Array.isArray(data.vocabProgress)) {
    throw new Error('Invalid backup format');
  }
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    for (const d of data.dailyActivity ?? []) {
      await db.runAsync(
        `INSERT INTO daily_activity (date, xp, minutes, lessons)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(date) DO UPDATE SET
           xp = MAX(xp, excluded.xp),
           minutes = MAX(minutes, excluded.minutes),
           lessons = MAX(lessons, excluded.lessons)`,
        d.date, d.xp, d.minutes, d.lessons,
      );
    }
    for (const v of data.vocabProgress ?? []) {
      await db.runAsync(
        `INSERT INTO vocab_progress (
           word_id, repetitions, interval_days, ease_factor, due_date,
           last_reviewed_at, total_reviews, correct_reviews
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(word_id) DO UPDATE SET
           repetitions = MAX(repetitions, excluded.repetitions),
           interval_days = MAX(interval_days, excluded.interval_days),
           ease_factor = excluded.ease_factor,
           due_date = excluded.due_date,
           last_reviewed_at = COALESCE(excluded.last_reviewed_at, last_reviewed_at),
           total_reviews = MAX(total_reviews, excluded.total_reviews),
           correct_reviews = MAX(correct_reviews, excluded.correct_reviews)`,
        v.word_id, v.repetitions, v.interval_days, v.ease_factor,
        v.due_date, v.last_reviewed_at, v.total_reviews, v.correct_reviews,
      );
    }
    for (const g of data.grammarProgress ?? []) {
      await db.runAsync(
        `INSERT INTO grammar_progress (lesson_id, completed, best_score, attempts, completed_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(lesson_id) DO UPDATE SET
           completed = MAX(completed, excluded.completed),
           best_score = MAX(best_score, excluded.best_score),
           attempts = MAX(attempts, excluded.attempts),
           completed_at = COALESCE(completed_at, excluded.completed_at)`,
        g.lesson_id, g.completed, g.best_score, g.attempts, g.completed_at,
      );
    }
    for (const p of data.practiceProgress ?? []) {
      await db.runAsync(
        `INSERT INTO practice_progress (item_id, area, completed, score, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(item_id) DO UPDATE SET
           completed = MAX(completed, excluded.completed),
           score = MAX(score, excluded.score),
           updated_at = excluded.updated_at`,
        p.item_id, p.area, p.completed, p.score, p.updated_at,
      );
    }
  });
}

export async function pushCloudBackup(session: SupabaseSession): Promise<string> {
  const cfg = getSupabaseConfig();
  if (!cfg) throw new Error('Supabase not configured');
  const snapshot = await exportBackupSnapshot();
  const now = new Date().toISOString();
  const res = await fetch(`${cfg.url}/rest/v1/user_backups`, {
    method: 'POST',
    headers: {
      apikey: cfg.anonKey,
      Authorization: `Bearer ${session.accessToken}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates',
    },
    body: JSON.stringify({
      user_id: session.userId,
      snapshot_json: snapshot,
      updated_at: now,
    }),
  });
  if (!res.ok) throw new Error(`Cloud sync failed (${res.status})`);
  await setLastSyncAt(now);
  return now;
}

export async function pullCloudBackup(session: SupabaseSession): Promise<string | null> {
  const cfg = getSupabaseConfig();
  if (!cfg) throw new Error('Supabase not configured');
  const res = await fetch(
    `${cfg.url}/rest/v1/user_backups?user_id=eq.${encodeURIComponent(session.userId)}&select=snapshot_json,updated_at`,
    {
      headers: {
        apikey: cfg.anonKey,
        Authorization: `Bearer ${session.accessToken}`,
      },
    },
  );
  if (!res.ok) throw new Error(`Cloud restore failed (${res.status})`);
  const rows = (await res.json()) as { snapshot_json?: unknown; updated_at?: string }[];
  if (!rows.length || !rows[0].snapshot_json) return null;
  await importBackupSnapshot(JSON.stringify(rows[0].snapshot_json));
  const syncedAt = rows[0].updated_at ?? new Date().toISOString();
  await setLastSyncAt(syncedAt);
  return syncedAt;
}
