import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluatePlacementTest, PLACEMENT_QUESTIONS } from './test.ts';

test('placement questions have bilingual prompts, 4 options, and Arabic explanations', () => {
  assert.ok(PLACEMENT_QUESTIONS.length >= 10);
  for (const q of PLACEMENT_QUESTIONS) {
    assert.ok(q.promptAr.trim().length > 0);
    assert.ok(q.promptEn.trim().length > 0);
    assert.ok(q.explanationAr.trim().length > 0);
    assert.equal(q.options.length, 4);
    assert.ok(q.correctIndex >= 0 && q.correctIndex < 4);
  }
});

test('evaluatePlacementTest assigns A1 when all answers wrong and C1 when all right', () => {
  const allWrong = PLACEMENT_QUESTIONS.map((q) => (q.correctIndex + 1) % 4);
  assert.equal(evaluatePlacementTest(allWrong).recommendedLevel, 'A1');

  const allRight = PLACEMENT_QUESTIONS.map((q) => q.correctIndex);
  const res = evaluatePlacementTest(allRight);
  assert.equal(res.recommendedLevel, 'C1');
  assert.equal(res.accuracy, 100);
});
