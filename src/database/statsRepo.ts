import { getDb } from './db';
import { computeStreak, localDateKey } from '@/utils/date';

export interface Stats { totalXp: number; todayXp: number; streak: number }

export async function getStats(): Promise<Stats> {
  const db = await getDb();
  const total = await db.getFirstAsync<{ s: number | null }>('SELECT SUM(xp) AS s FROM daily_activity');
  const todayRow = await db.getFirstAsync<{ xp: number }>(
    'SELECT xp FROM daily_activity WHERE date = ?', localDateKey(),
  );
  const rows = await db.getAllAsync<{ date: string }>(
    'SELECT date FROM daily_activity WHERE xp > 0 OR lessons > 0 OR minutes > 0',
  );
  return {
    totalXp: total?.s ?? 0,
    todayXp: todayRow?.xp ?? 0,
    streak: computeStreak(new Set(rows.map((r) => r.date))),
  };
}
