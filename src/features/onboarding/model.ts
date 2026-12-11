export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'] as const;
export type Level = (typeof LEVELS)[number];
export const GOALS = ['work', 'travel', 'study', 'conversation', 'exams', 'general'] as const;
export type Goal = (typeof GOALS)[number];
export const FOCUS_AREAS = ['vocabulary', 'grammar', 'listening', 'speaking', 'pronunciation', 'writing', 'expressions'] as const;
export type FocusArea = (typeof FOCUS_AREAS)[number];
export const DAILY_MINUTES = [10, 15, 20, 30, 45, 60] as const;
export type DailyMinutes = (typeof DAILY_MINUTES)[number];

export const MAX_FOCUS = 3;
export const NAME_MIN = 2;
export const NAME_MAX = 30;

export interface Profile {
  displayName: string;
  level: Level;
  goal: Goal;
  dailyMinutes: DailyMinutes;
  focus: FocusArea[];
}
export interface PlanTask { area: FocusArea; minutes: number }
/** weekday follows Date.getDay(): 0 = Sunday ... 6 = Saturday */
export interface PlanDay { weekday: number; tasks: PlanTask[] }
export interface LearningPlan { dailyMinutes: number; days: PlanDay[] }

// ---------- validation
export interface ProfileDraft {
  displayName: string;
  level: Level | null;
  goal: Goal | null;
  dailyMinutes: number | null;
  focus: FocusArea[];
}
export type DraftError =
  | 'name_too_short' | 'name_too_long' | 'level_required' | 'goal_required'
  | 'minutes_required' | 'focus_required' | 'focus_too_many';

export function normalizeName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}
const includes = <T extends readonly unknown[]>(list: T, v: unknown): v is T[number] => list.includes(v as T[number]);

export function validateDraft(d: ProfileDraft): DraftError[] {
  const errors: DraftError[] = [];
  const name = normalizeName(d.displayName);
  if (name.length < NAME_MIN) errors.push('name_too_short');
  if (name.length > NAME_MAX) errors.push('name_too_long');
  if (!includes(LEVELS, d.level)) errors.push('level_required');
  if (!includes(GOALS, d.goal)) errors.push('goal_required');
  if (!includes(DAILY_MINUTES, d.dailyMinutes)) errors.push('minutes_required');
  if (d.focus.length < 1) errors.push('focus_required');
  if (d.focus.length > MAX_FOCUS) errors.push('focus_too_many');
  return errors;
}

export function toProfile(d: ProfileDraft): Profile | null {
  if (validateDraft(d).length > 0) return null;
  return {
    displayName: normalizeName(d.displayName),
    level: d.level as Level,
    goal: d.goal as Goal,
    dailyMinutes: d.dailyMinutes as DailyMinutes,
    focus: FOCUS_AREAS.filter((a) => d.focus.includes(a)),
  };
}

/** Runtime check for data read back from storage. */
export function isProfile(v: unknown): v is Profile {
  if (typeof v !== 'object' || v === null) return false;
  const p = v as Record<string, unknown>;
  return (
    typeof p.displayName === 'string' && normalizeName(p.displayName).length >= NAME_MIN &&
    includes(LEVELS, p.level) && includes(GOALS, p.goal) && includes(DAILY_MINUTES, p.dailyMinutes) &&
    Array.isArray(p.focus) && p.focus.length >= 1 && p.focus.length <= MAX_FOCUS &&
    p.focus.every((a) => includes(FOCUS_AREAS, a))
  );
}

// ---------- plan generation (rule-based and deterministic; this is not AI)
const GOAL_BOOST: Record<Goal, FocusArea[]> = {
  work: ['writing', 'expressions', 'speaking'],
  travel: ['speaking', 'listening', 'expressions'],
  study: ['grammar', 'vocabulary', 'writing'],
  conversation: ['speaking', 'listening', 'pronunciation'],
  exams: ['grammar', 'listening', 'writing', 'vocabulary'],
  general: ['vocabulary', 'speaking'],
};

export function areaWeights(profile: Pick<Profile, 'level' | 'goal' | 'focus'>): Record<FocusArea, number> {
  const w = {} as Record<FocusArea, number>;
  for (const a of FOCUS_AREAS) w[a] = 1;
  for (const a of profile.focus) w[a] += 3;
  for (const a of GOAL_BOOST[profile.goal]) w[a] += 1;
  if (profile.level === 'A1' || profile.level === 'A2') { w.vocabulary += 1; w.listening += 1; w.pronunciation += 1; }
  if (profile.level === 'B2' || profile.level === 'C1') { w.expressions += 1; w.writing += 1; }
  return w;
}

export function tasksPerDay(minutes: number): number {
  return minutes <= 15 ? 1 : minutes <= 30 ? 2 : 3;
}

/** Splits the daily minutes into 5-minute multiples; the first task takes any remainder. */
export function splitMinutes(minutes: number, count: number): number[] {
  const base = Math.floor(minutes / count / 5) * 5;
  const first = minutes - base * (count - 1);
  return Array.from({ length: count }, (_, i) => (i === 0 ? first : base));
}

export function generatePlan(profile: Profile): LearningPlan {
  const weights = areaWeights(profile);
  const total = FOCUS_AREAS.reduce((s, a) => s + weights[a], 0);
  const count = tasksPerDay(profile.dailyMinutes);
  const split = splitMinutes(profile.dailyMinutes, count);
  const credit = {} as Record<FocusArea, number>;
  for (const a of FOCUS_AREAS) credit[a] = 0;

  const days: PlanDay[] = [];
  for (let weekday = 0; weekday < 7; weekday++) {
    const used = new Set<FocusArea>();
    const tasks: PlanTask[] = [];
    for (let slot = 0; slot < count; slot++) {
      for (const a of FOCUS_AREAS) credit[a] += weights[a];
      let best: FocusArea | null = null;
      for (const a of FOCUS_AREAS) {
        if (used.has(a)) continue;
        if (best === null || credit[a] > credit[best]) best = a;
      }
      const pick = best as FocusArea;
      credit[pick] -= total;
      used.add(pick);
      tasks.push({ area: pick, minutes: split[slot] });
    }
    days.push({ weekday, tasks });
  }
  return { dailyMinutes: profile.dailyMinutes, days };
}

export function parsePlan(json: string): LearningPlan | null {
  try {
    const v: unknown = JSON.parse(json);
    if (typeof v !== 'object' || v === null) return null;
    const p = v as { dailyMinutes?: unknown; days?: unknown };
    if (typeof p.dailyMinutes !== 'number' || !Array.isArray(p.days) || p.days.length !== 7) return null;
    for (const d of p.days as unknown[]) {
      const day = d as { weekday?: unknown; tasks?: unknown };
      if (typeof day.weekday !== 'number' || !Array.isArray(day.tasks) || day.tasks.length < 1) return null;
      for (const t of day.tasks as unknown[]) {
        const task = t as { area?: unknown; minutes?: unknown };
        if (!includes(FOCUS_AREAS, task.area) || typeof task.minutes !== 'number') return null;
      }
    }
    return v as LearningPlan;
  } catch {
    return null;
  }
}

/** Display order of weekdays (Date.getDay values). Arabic weeks start on Saturday. */
export function weekOrder(startOnSaturday: boolean): number[] {
  return startOnSaturday ? [6, 0, 1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6];
}
