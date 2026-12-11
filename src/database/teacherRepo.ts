import { getDb } from './db';
import type { TeacherMessage, TeacherMode } from '@/features/ai-teacher/service';
import { localDateKey } from '@/utils/date';

interface MsgRow {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  mode: TeacherMode;
  is_demo: number;
  created_at: string;
}

export async function getTeacherMessages(limit: number = 60): Promise<TeacherMessage[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<MsgRow>(
    `SELECT id, role, content, mode, is_demo, created_at
     FROM teacher_messages ORDER BY created_at DESC LIMIT ?`,
    limit,
  );
  return rows.reverse().map((r) => ({
    id: r.id,
    role: r.role,
    content: r.content,
    mode: r.mode,
    isDemo: r.is_demo === 1,
    createdAt: r.created_at,
  }));
}

export async function saveTeacherTurn(
  userMsg: TeacherMessage,
  assistantMsg: TeacherMessage,
  xpEarned: number = 5,
): Promise<void> {
  const db = await getDb();
  const today = localDateKey();
  await db.withTransactionAsync(async () => {
    for (const m of [userMsg, assistantMsg]) {
      await db.runAsync(
        `INSERT INTO teacher_messages (id, role, content, mode, is_demo, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        m.id,
        m.role,
        m.content,
        m.mode,
        m.isDemo ? 1 : 0,
        m.createdAt,
      );
    }
    if (xpEarned > 0) {
      await db.runAsync(
        `INSERT INTO daily_activity (date, xp, minutes, lessons)
         VALUES (?, ?, 1, 0)
         ON CONFLICT(date) DO UPDATE SET
           xp = xp + excluded.xp,
           minutes = minutes + 1`,
        today,
        xpEarned,
      );
    }
  });
}

export async function clearTeacherMessages(): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM teacher_messages');
}
