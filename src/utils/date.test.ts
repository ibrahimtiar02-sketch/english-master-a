import test from 'node:test';
import assert from 'node:assert/strict';
import { computeStreak, localDateKey, addDays } from './date.ts';

const today = new Date(2026, 11, 7); // 7 Dec 2026
const keys = (offsets: number[]) => new Set(offsets.map((n) => localDateKey(addDays(today, n))));

test('no activity gives streak 0', () => assert.equal(computeStreak(new Set(), today), 0));
test('today only gives 1', () => assert.equal(computeStreak(keys([0]), today), 1));
test('streak counts consecutive days ending today', () => assert.equal(computeStreak(keys([0, -1, -2]), today), 3));
test('streak is kept when only yesterday is active', () => assert.equal(computeStreak(keys([-1, -2]), today), 2));
test('a gap ends the streak', () => assert.equal(computeStreak(keys([0, -1, -3]), today), 2));
test('activity older than yesterday gives 0', () => assert.equal(computeStreak(keys([-2, -3]), today), 0));
test('date key is zero padded', () => assert.equal(localDateKey(new Date(2026, 0, 5)), '2026-01-05'));
test('addDays crosses month boundary', () => assert.equal(localDateKey(addDays(new Date(2026, 11, 31), 1)), '2027-01-01'));
