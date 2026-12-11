import { getDb } from './db';
import { generatePlan, isProfile, parsePlan, LearningPlan, Profile } from '@/features/onboarding/model';

interface PrefRow { display_name: string; level: string; goal: string; daily_minutes: number; focus: string }

export interface StoredProfile { profile: Profile; plan: LearningPlan }

/** Returns null when nothing is saved (or the saved row is unreadable), which sends the user to onboarding. */
export async function loadProfile(): Promise<StoredProfile | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<PrefRow>(
    'SELECT display_name, level, goal, daily_minutes, focus FROM learning_preferences WHERE id = 1',
  );
  if (!row) return null;
  let focus: unknown = null;
  try { focus = JSON.parse(row.focus); } catch { /* handled by isProfile */ }
  const candidate: unknown = {
    displayName: row.display_name, level: row.level, goal: row.goal, dailyMinutes: row.daily_minutes, focus,
  };
  if (!isProfile(candidate)) return null;
  const planRow = await db.getFirstAsync<{ plan_json: string }>(
    'SELECT plan_json FROM learning_plans WHERE active = 1 ORDER BY id DESC LIMIT 1',
  );
  const plan = (planRow ? parsePlan(planRow.plan_json) : null) ?? generatePlan(candidate);
  return { profile: candidate, plan };
}

/** Saves preferences and replaces the active plan in one transaction. */
export async function saveProfile(profile: Profile): Promise<LearningPlan> {
  const plan = generatePlan(profile);
  const now = new Date().toISOString();
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO learning_preferences (id, display_name, level, goal, daily_minutes, focus, created_at, updated_at)
       VALUES (1, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET display_name = excluded.display_name, level = excluded.level,
         goal = excluded.goal, daily_minutes = excluded.daily_minutes, focus = excluded.focus,
         updated_at = excluded.updated_at`,
      profile.displayName, profile.level, profile.goal, profile.dailyMinutes, JSON.stringify(profile.focus), now, now,
    );
    await db.runAsync('UPDATE learning_plans SET active = 0 WHERE active = 1');
    await db.runAsync(
      'INSERT INTO learning_plans (created_at, level, goal, daily_minutes, plan_json, active) VALUES (?, ?, ?, ?, ?, 1)',
      now, profile.level, profile.goal, profile.dailyMinutes, JSON.stringify(plan),
    );
  });
  return plan;
}
