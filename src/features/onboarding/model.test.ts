import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DAILY_MINUTES, FOCUS_AREAS, type Profile, type ProfileDraft, generatePlan, isProfile, normalizeName, parsePlan,
  splitMinutes, tasksPerDay, toProfile, validateDraft, weekOrder,
} from './model.ts';
import { fmt } from '../../i18n/format.ts';

const base: Profile = { displayName: 'Ahmed', level: 'B1', goal: 'travel', dailyMinutes: 30, focus: ['speaking'] };
const draft = (o: Partial<ProfileDraft> = {}): ProfileDraft => ({
  displayName: 'Ahmed', level: 'B1', goal: 'travel', dailyMinutes: 30, focus: ['speaking'], ...o,
});

test('a complete draft is valid', () => assert.deepEqual(validateDraft(draft()), []));
test('empty draft reports every missing answer', () => {
  const e = validateDraft({ displayName: '', level: null, goal: null, dailyMinutes: null, focus: [] });
  assert.deepEqual(e, ['name_too_short', 'level_required', 'goal_required', 'minutes_required', 'focus_required']);
});
test('name length limits', () => {
  assert.ok(validateDraft(draft({ displayName: 'A' })).includes('name_too_short'));
  assert.ok(validateDraft(draft({ displayName: '   ' })).includes('name_too_short'));
  assert.ok(validateDraft(draft({ displayName: 'x'.repeat(31) })).includes('name_too_long'));
  assert.deepEqual(validateDraft(draft({ displayName: 'x'.repeat(30) })), []);
});
test('Arabic names are accepted', () => assert.deepEqual(validateDraft(draft({ displayName: 'إبراهيم' })), []));
test('name is normalized', () => assert.equal(normalizeName('  Ali   Hassan '), 'Ali Hassan'));
test('focus limits: 1 to 3', () => {
  assert.ok(validateDraft(draft({ focus: [] })).includes('focus_required'));
  assert.ok(validateDraft(draft({ focus: ['speaking', 'grammar', 'writing', 'listening'] })).includes('focus_too_many'));
});
test('unsupported minutes are rejected', () => assert.ok(validateDraft(draft({ dailyMinutes: 25 })).includes('minutes_required')));
test('toProfile returns null when invalid and a clean profile when valid', () => {
  assert.equal(toProfile(draft({ level: null })), null);
  const p = toProfile(draft({ displayName: '  Sara  ', focus: ['writing', 'grammar'] }));
  assert.equal(p?.displayName, 'Sara');
  assert.deepEqual(p?.focus, ['grammar', 'writing']); // stable order
});
test('isProfile accepts good data and rejects corrupt data', () => {
  assert.equal(isProfile(base), true);
  assert.equal(isProfile(null), false);
  assert.equal(isProfile({ ...base, level: 'Z9' }), false);
  assert.equal(isProfile({ ...base, focus: [] }), false);
  assert.equal(isProfile({ ...base, focus: ['cooking'] }), false);
  assert.equal(isProfile({ ...base, dailyMinutes: 25 }), false);
});

test('tasks per day and minute split', () => {
  assert.deepEqual(DAILY_MINUTES.map(tasksPerDay), [1, 1, 2, 2, 3, 3]);
  assert.deepEqual(splitMinutes(45, 3), [15, 15, 15]);
  assert.deepEqual(splitMinutes(20, 2), [10, 10]);
  assert.deepEqual(splitMinutes(10, 1), [10]);
});
test('every plan covers 7 days, sums to the daily minutes and never repeats an area in one day', () => {
  for (const minutes of DAILY_MINUTES) {
    const plan = generatePlan({ ...base, dailyMinutes: minutes });
    assert.equal(plan.days.length, 7);
    assert.deepEqual(plan.days.map((d) => d.weekday), [0, 1, 2, 3, 4, 5, 6]);
    for (const day of plan.days) {
      assert.equal(day.tasks.reduce((s, t) => s + t.minutes, 0), minutes);
      assert.equal(new Set(day.tasks.map((t) => t.area)).size, day.tasks.length);
      assert.equal(day.tasks.length, tasksPerDay(minutes));
    }
  }
});
test('plan generation is deterministic', () => assert.deepEqual(generatePlan(base), generatePlan({ ...base })));
test('chosen focus areas get the most practice', () => {
  const plan = generatePlan({ ...base, dailyMinutes: 30, focus: ['grammar'], goal: 'general', level: 'B1' });
  const counts = new Map<string, number>();
  for (const d of plan.days) for (const t of d.tasks) counts.set(t.area, (counts.get(t.area) ?? 0) + 1);
  const grammar = counts.get('grammar') ?? 0;
  for (const a of FOCUS_AREAS) if (a !== 'grammar' && !['vocabulary', 'speaking'].includes(a)) assert.ok(grammar > (counts.get(a) ?? 0), a);
});
test('goal and level change the plan', () => {
  const a = generatePlan({ ...base, goal: 'work' });
  const b = generatePlan({ ...base, goal: 'exams' });
  assert.notDeepEqual(a, b);
  assert.notDeepEqual(generatePlan({ ...base, level: 'A1' }), generatePlan({ ...base, level: 'C1' }));
});
test('plan survives a JSON round trip; corrupt plans are rejected', () => {
  const plan = generatePlan(base);
  assert.deepEqual(parsePlan(JSON.stringify(plan)), plan);
  assert.equal(parsePlan('not json'), null);
  assert.equal(parsePlan(JSON.stringify({ dailyMinutes: 30, days: [] })), null);
  assert.equal(parsePlan(JSON.stringify({ ...plan, days: plan.days.map((d) => ({ ...d, tasks: [{ area: 'cooking', minutes: 5 }] })) })), null);
});
test('week order', () => {
  assert.deepEqual(weekOrder(true), [6, 0, 1, 2, 3, 4, 5]);
  assert.deepEqual(weekOrder(false), [0, 1, 2, 3, 4, 5, 6]);
});
test('fmt replaces known placeholders only', () => {
  assert.equal(fmt('Step {n} of {total}', { n: 2, total: 7 }), 'Step 2 of 7');
  assert.equal(fmt('Hi {name} {x}', { name: 'A' }), 'Hi A {x}');
});
