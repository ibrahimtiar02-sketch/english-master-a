import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isReminderDueNow,
  isValidTimeHHMM,
  normalizeReminderTime,
  parseTimeHHMM,
} from './reminders.ts';

test('isValidTimeHHMM validates 24-hour HH:MM strings', () => {
  assert.equal(isValidTimeHHMM('08:00'), true);
  assert.equal(isValidTimeHHMM('23:59'), true);
  assert.equal(isValidTimeHHMM('24:00'), false);
  assert.equal(isValidTimeHHMM('8:00'), false);
});

test('parseTimeHHMM extracts hour and minute', () => {
  assert.deepEqual(parseTimeHHMM('20:30'), { hour: 20, minute: 30 });
  assert.equal(parseTimeHHMM('bad'), null);
});

test('isReminderDueNow compares current local clock against target time', () => {
  const evening = new Date(2026, 11, 9, 20, 15);
  assert.equal(isReminderDueNow('20:00', evening), true);
  assert.equal(isReminderDueNow('21:00', evening), false);
});

test('normalizeReminderTime falls back to 20:00 for unknown values', () => {
  assert.equal(normalizeReminderTime('18:00'), '18:00');
  assert.equal(normalizeReminderTime('invalid'), '20:00');
  assert.equal(normalizeReminderTime(null), '20:00');
});
