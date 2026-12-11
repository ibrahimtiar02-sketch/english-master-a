import { getDb } from './db';
import { localDateKey } from '@/utils/date';

export type PracticeArea = 'speaking' | 'listening' | 'expressions';

export interface PracticeItem {
  itemId: string;
  area: PracticeArea;
  completed: boolean;
  score: number;
  updatedAt: string;
}

export interface WritingSubmission {
  id: number;
  promptId: string;
  content: string;
  wordCount: number;
  score: number;
  createdAt: string;
}

interface PracticeRow {
  item_id: string;
  area: PracticeArea;
  completed: number;
  score: number;
  updated_at: string;
}

interface WritingRow {
  id: number;
  prompt_id: string;
  content: string;
  word_count: number;
  score: number;
  created_at: string;
}

export async function getPracticeProgress(): Promise<Map<string, PracticeItem>> {
  const db = await getDb();
  const rows = await db.getAllAsync<PracticeRow>(
    'SELECT item_id, area, completed, score, updated_at FROM practice_progress',
  );
  const map = new Map<string, PracticeItem>();
  for (const r of rows) {
    map.set(r.item_id, {
      itemId: r.item_id,
      area: r.area,
      completed: r.completed === 1,
      score: r.score,
      updatedAt: r.updated_at,
    });
  }
  return map;
}

export async function markPracticeComplete(
  itemId: string,
  area: PracticeArea,
  score: number,
  xpEarned: number,
  minutesSpent: number = 2,
): Promise<PracticeItem> {
  const db = await getDb();
  const now = new Date().toISOString();
  const today = localDateKey();
  const mins = Math.max(1, Math.round(minutesSpent));

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO practice_progress (item_id, area, completed, score, updated_at)
       VALUES (?, ?, 1, ?, ?)
       ON CONFLICT(item_id) DO UPDATE SET
         completed = 1,
         score = MAX(score, excluded.score),
         updated_at = excluded.updated_at`,
      itemId,
      area,
      score,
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

  return { itemId, area, completed: true, score, updatedAt: now };
}

export async function getRecentWritingSubmissions(limit: number = 10): Promise<WritingSubmission[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<WritingRow>(
    `SELECT id, prompt_id, content, word_count, score, created_at
     FROM writing_submissions ORDER BY id DESC LIMIT ?`,
    limit,
  );
  return rows.map((r) => ({
    id: r.id,
    promptId: r.prompt_id,
    content: r.content,
    wordCount: r.word_count,
    score: r.score,
    createdAt: r.created_at,
  }));
}

export async function saveWritingSubmission(
  promptId: string,
  content: string,
  wordCount: number,
  score: number,
  xpEarned: number,
): Promise<void> {
  const db = await getDb();
  const now = new Date().toISOString();
  const today = localDateKey();

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO writing_submissions (prompt_id, content, word_count, score, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      promptId,
      content,
      wordCount,
      score,
      now,
    );
    await db.runAsync(
      `INSERT INTO daily_activity (date, xp, minutes, lessons)
       VALUES (?, ?, 3, 1)
       ON CONFLICT(date) DO UPDATE SET
         xp = xp + excluded.xp,
         minutes = minutes + 3,
         lessons = lessons + 1`,
      today,
      xpEarned,
    );
  });
}
