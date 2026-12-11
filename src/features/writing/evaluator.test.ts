import test from 'node:test';
import assert from 'node:assert/strict';
import { countWords, evaluateWriting } from './evaluator.ts';
import { WRITING_PROMPTS } from './prompts.ts';

test('countWords handles empty and multi-space strings', () => {
  assert.equal(countWords(''), 0);
  assert.equal(countWords('   hello   world  '), 2);
});

test('evaluateWriting rewards sample response with high score and XP', () => {
  const prompt = WRITING_PROMPTS[0];
  const res = evaluateWriting(prompt.sampleEn, prompt);
  assert.ok(res.wordCount >= prompt.minWords);
  assert.ok(res.score >= 85);
  assert.equal(res.xpEarned, 25);
  assert.ok(res.matchedKeywords.length >= 3);
});

test('evaluateWriting flags short lowercase text without punctuation', () => {
  const prompt = WRITING_PROMPTS[0];
  const res = evaluateWriting('hello world', prompt);
  assert.ok(res.score < 40);
  assert.equal(res.xpEarned, 10);
});
