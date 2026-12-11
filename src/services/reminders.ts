export const REMINDER_TIMES = ['08:00', '18:00', '20:00', '21:00'] as const;
export type ReminderTime = (typeof REMINDER_TIMES)[number];

export function isValidTimeHHMM(value: string): boolean {
  const m = /^(\d{2}):(\d{2})$/.exec(value.trim());
  if (!m) return false;
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  return hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59;
}

export function parseTimeHHMM(value: string): { hour: number; minute: number } | null {
  if (!isValidTimeHHMM(value)) return null;
  const [h, m] = value.trim().split(':').map(Number);
  return { hour: h, minute: m };
}

/**
 * Returns true if the current local time has reached or passed the scheduled HH:MM
 * for today, used to show an in-app daily study reminder banner when todayXp === 0.
 */
export function isReminderDueNow(reminderTime: string, now: Date = new Date()): boolean {
  const parsed = parseTimeHHMM(reminderTime);
  if (!parsed) return false;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const targetMinutes = parsed.hour * 60 + parsed.minute;
  return nowMinutes >= targetMinutes;
}

export function normalizeReminderTime(raw: string | null): ReminderTime {
  if (raw && (REMINDER_TIMES as readonly string[]).includes(raw)) {
    return raw as ReminderTime;
  }
  return '20:00';
}
