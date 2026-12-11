import test from 'node:test';
import assert from 'node:assert/strict';
import { GRAMMAR_LESSONS } from '../grammar/lessons.ts';
import {
  buildQuizSession,
  getAllGrammarQuestions,
  getAllVocabQuestions,
  scoreQuiz,
  xpLevelInfo,
} from './model.ts';

test('grammar lessons have unique IDs and valid question indices', () => {
  const ids = new Set<string>();
  for (const lesson of GRAMMAR_LESSONS) {
    assert.ok(!ids.has(lesson.id), `Duplicate lesson id: ${lesson.id}`);
    ids.add(lesson.id);
    assert.ok(lesson.rules.length >= 2);
    assert.ok(lesson.questions.length >= 2);
    for (const q of lesson.questions) {
      assert.equal(q.options.length, 4);
      assert.ok(q.correctIndex >= 0 && q.correctIndex < 4);
    }
  }
});

test('vocab MCQ generator builds 4 distinct options with valid correctIndex', () => {
  const qs = getAllVocabQuestions();
  assert.ok(qs.length >= 40);
  for (const q of qs) {
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options).size, 4);
    assert.ok(q.correctIndex >= 0 && q.correctIndex < 4);
  }
});

test('buildQuizSession respects topic filter and limit', () => {
  const grammarOnly = buildQuizSession('grammar', 'ALL', 5);
  assert.equal(grammarOnly.length, 5);
  assert.ok(grammarOnly.every((q) => q.topic === 'grammar'));

  const vocabOnly = buildQuizSession('vocabulary', 'B1', 6);
  assert.equal(vocabOnly.length, 6);
  assert.ok(vocabOnly.every((q) => q.topic === 'vocabulary'));
  assert.equal(vocabOnly[0].level, 'B1');
});

test('scoreQuiz computes accuracy and XP bonus at 60%+ threshold', () => {
  const qs = getAllGrammarQuestions().slice(0, 4);
  const pass = scoreQuiz(qs.map((q) => q.correctIndex), qs);
  assert.equal(pass.correct, 4);
  assert.equal(pass.accuracy, 100);
  assert.equal(pass.xpEarned, 4 * 15 + 20);

  const fail = scoreQuiz([qs[0].correctIndex, -1, -1, -1], qs);
  assert.equal(fail.correct, 1);
  assert.equal(fail.accuracy, 25);
  assert.equal(fail.xpEarned, 15 + 5);
});

test('xpLevelInfo advances levels cleanly at cumulative thresholds', () => {
  const l1 = xpLevelInfo(0);
  assert.equal(l1.level, 1);
  assert.equal(l1.currentLevelXp, 0);
  assert.equal(l1.nextLevelXp, 100);

  const l2 = xpLevelInfo(150);
  assert.equal(l2.level, 2);
  assert.equal(l2.currentLevelXp, 50);
  assert.equal(l2.nextLevelXp, 200);

  const l3 = xpLevelInfo(300);
  assert.equal(l3.level, 3);
  assert.equal(l3.currentLevelXp, 0);
  assert.equal(l3.nextLevelXp, 300);
});
