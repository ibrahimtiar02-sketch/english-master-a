import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildReviewQueue,
  createInitialCard,
  isDue,
  isMastered,
  previewIntervals,
  reviewCard,
  xpForReview,
} from './srs.ts';
import { VOCAB_WORDS } from './words.ts';

const today = new Date(2026, 11, 9); // 2026-12-09

test('initial card is due today with default ease factor 2.5', () => {
  const card = createInitialCard('a1_morning', today);
  assert.equal(card.repetitions, 0);
  assert.equal(card.easeFactor, 2.5);
  assert.equal(isDue(card, '2026-12-09'), true);
  assert.equal(isMastered(card), false);
});

test('SM-2 advances intervals on good reviews and reaches mastered state', () => {
  let card = createInitialCard('a1_morning', today);
  card = reviewCard(card, 'good', today);
  assert.equal(card.repetitions, 1);
  assert.equal(card.intervalDays, 1);
  assert.equal(card.dueDate, '2026-12-10');

  card = reviewCard(card, 'good', new Date(2026, 11, 10));
  assert.equal(card.repetitions, 2);
  assert.equal(card.intervalDays, 6);

  card = reviewCard(card, 'good', new Date(2026, 11, 16));
  assert.equal(card.repetitions, 3);
  assert.ok(card.intervalDays >= 7);
  assert.equal(isMastered(card), true);
});

test('again rating resets repetitions and keeps interval at 0', () => {
  let card = createInitialCard('a1_morning', today);
  card = reviewCard(card, 'good', today);
  card = reviewCard(card, 'good', today);
  card = reviewCard(card, 'again', today);
  assert.equal(card.repetitions, 0);
  assert.equal(card.intervalDays, 0);
  assert.equal(card.dueDate, '2026-12-09');
  assert.equal(card.totalReviews, 3);
  assert.equal(card.correctReviews, 2);
});

test('ease factor never drops below 1.3', () => {
  let card = createInitialCard('a1_morning', today);
  for (let i = 0; i < 10; i++) {
    card = reviewCard(card, 'again', today);
  }
  assert.ok(card.easeFactor >= 1.3);
});

test('previewIntervals returns distinct increasing days for good vs easy on new card', () => {
  const card = createInitialCard('a1_morning', today);
  const preview = previewIntervals(card, today);
  assert.equal(preview.again, 0);
  assert.equal(preview.good, 1);
  assert.equal(preview.easy, 4);
});

test('buildReviewQueue puts due cards first and fills with user level words', () => {
  const progress = new Map();
  const dueWord = VOCAB_WORDS.find((w) => w.level === 'A1')!;
  const futureWord = VOCAB_WORDS.find((w) => w.level === 'C1')!;
  progress.set(dueWord.id, { ...createInitialCard(dueWord.id, today), dueDate: '2026-12-08' });
  progress.set(futureWord.id, { ...createInitialCard(futureWord.id, today), dueDate: '2026-12-20' });

  const queue = buildReviewQueue(VOCAB_WORDS, progress, 'B1', '2026-12-09', 5);
  assert.equal(queue.length, 5);
  assert.equal(queue[0].id, dueWord.id);
  assert.equal(queue[1].level, 'B1');
  assert.equal(queue.some((w) => w.id === futureWord.id), false);
});

test('vocab word bank has 1000+ unique words across A1-C1 with complete bilingual fields', () => {
  const ids = new Set<string>();
  const counts = { A1: 0, A2: 0, B1: 0, B2: 0, C1: 0 };
  for (const w of VOCAB_WORDS) {
    assert.ok(!ids.has(w.id), `Duplicate id: ${w.id}`);
    ids.add(w.id);
    assert.ok(w.word.trim().length > 0);
    assert.ok(w.phonetic.trim().length > 0);
    assert.ok(w.meaningAr.trim().length > 0);
    assert.ok(w.meaningEn.trim().length > 0);
    assert.ok(w.exampleEn.trim().length > 0);
    assert.ok(w.exampleAr.trim().length > 0);
    counts[w.level] += 1;
  }
  assert.ok(VOCAB_WORDS.length >= 1000, `Expected >= 1000 words, got ${VOCAB_WORDS.length}`);
  assert.ok(counts.A1 >= 220, `Expected >= 220 A1 words, got ${counts.A1}`);
  assert.ok(counts.A2 >= 190, `Expected >= 190 A2 words, got ${counts.A2}`);
  assert.ok(counts.B1 >= 220, `Expected >= 220 B1 words, got ${counts.B1}`);
  assert.ok(counts.B2 >= 400, `Expected >= 400 B2 words, got ${counts.B2}`);
  assert.ok(counts.C1 >= 240, `Expected >= 240 C1 words, got ${counts.C1}`);
});

test('xpForReview awards bonus XP for new words answered correctly', () => {
  assert.equal(xpForReview('good', true), 12);
  assert.equal(xpForReview('good', false), 10);
  assert.equal(xpForReview('again', true), 2);
});
