import test from 'node:test';
import assert from 'node:assert/strict';
import { isNewerVersion, normalizeVersion } from './updater.ts';

test('normalizeVersion parses v-prefixed semantic versions', () => {
  assert.deepEqual(normalizeVersion('v1.6.7'), [1, 6, 7]);
  assert.deepEqual(normalizeVersion('1.7.0'), [1, 7, 0]);
});

test('isNewerVersion detects newer versions accurately', () => {
  assert.equal(isNewerVersion('v1.6.8', '1.6.7'), true);
  assert.equal(isNewerVersion('v1.7.0', '1.6.9'), true);
  assert.equal(isNewerVersion('v2.0.0', '1.9.9'), true);
  assert.equal(isNewerVersion('v1.6.7', '1.6.7'), false);
  assert.equal(isNewerVersion('v1.6.6', '1.6.7'), false);
});
