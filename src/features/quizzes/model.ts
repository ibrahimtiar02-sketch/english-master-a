import { LEVELS, type Level } from '../onboarding/model.ts';
import { GRAMMAR_LESSONS } from '../grammar/lessons.ts';
import { VOCAB_WORDS } from '../vocabulary/words.ts';

export type QuizTopic = 'mixed' | 'grammar' | 'vocabulary';

export interface QuizQuestion {
  id: string;
  level: Level;
  topic: 'grammar' | 'vocabulary';
  promptEn: string;
  promptAr: string;
  options: string[];
  correctIndex: number;
  explanationAr: string;
  explanationEn: string;
}

export interface QuizScoreResult {
  correct: number;
  total: number;
  accuracy: number;
  xpEarned: number;
}

export interface XpLevelInfo {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progress: number;
}

/** Deterministic option rotation so vocab quiz answers appear in varied positions. */
function buildVocabQuestion(index: number): QuizQuestion {
  const target = VOCAB_WORDS[index];
  const distractors: string[] = [];
  for (let offset = 1; offset < VOCAB_WORDS.length && distractors.length < 3; offset++) {
    const candidate = VOCAB_WORDS[(index + offset * 7) % VOCAB_WORDS.length];
    if (candidate.id !== target.id && candidate.meaningAr !== target.meaningAr && !distractors.includes(candidate.meaningAr)) {
      distractors.push(candidate.meaningAr);
    }
  }
  const correctIndex = index % 4;
  const options = [...distractors];
  options.splice(correctIndex, 0, target.meaningAr);

  return {
    id: `vq_${target.id}`,
    level: target.level,
    topic: 'vocabulary',
    promptEn: `What is the meaning of "${target.word}"?`,
    promptAr: `ما معنى كلمة "${target.word}"؟`,
    options,
    correctIndex,
    explanationAr: `${target.word} تعني "${target.meaningAr}". مثال: ${target.exampleEn}`,
    explanationEn: `"${target.word}" means "${target.meaningEn}" Example: ${target.exampleEn}`,
  };
}

export function getAllGrammarQuestions(): QuizQuestion[] {
  const list: QuizQuestion[] = [];
  for (const lesson of GRAMMAR_LESSONS) {
    for (const q of lesson.questions) {
      list.push({
        ...q,
        level: lesson.level,
        topic: 'grammar',
      });
    }
  }
  return list;
}

export function getAllVocabQuestions(): QuizQuestion[] {
  return VOCAB_WORDS.map((_, i) => buildVocabQuestion(i));
}

export function buildQuizSession(
  topic: QuizTopic,
  preferredLevel: Level | 'ALL',
  limit: number = 8,
): QuizQuestion[] {
  const grammarQs = topic === 'vocabulary' ? [] : getAllGrammarQuestions();
  const vocabQs = topic === 'grammar' ? [] : getAllVocabQuestions();

  // Interleave grammar and vocab when mixed
  const pool: QuizQuestion[] = [];
  const maxLen = Math.max(grammarQs.length, vocabQs.length);
  for (let i = 0; i < maxLen; i++) {
    if (i < grammarQs.length) pool.push(grammarQs[i]);
    if (i < vocabQs.length) pool.push(vocabQs[i]);
  }

  if (preferredLevel === 'ALL') {
    return pool.slice(0, limit);
  }

  const targetIdx = LEVELS.indexOf(preferredLevel);
  const sorted = [...pool].sort((a, b) => {
    const da = Math.abs(LEVELS.indexOf(a.level) - targetIdx);
    const db = Math.abs(LEVELS.indexOf(b.level) - targetIdx);
    return da - db;
  });

  return sorted.slice(0, limit);
}

export function scoreQuiz(
  answers: (number | null)[],
  questions: Pick<QuizQuestion, 'correctIndex'>[],
): QuizScoreResult {
  const total = questions.length;
  if (total === 0) return { correct: 0, total: 0, accuracy: 0, xpEarned: 0 };

  let correct = 0;
  for (let i = 0; i < total; i++) {
    if (answers[i] === questions[i].correctIndex) correct += 1;
  }
  const accuracy = Math.round((correct / total) * 100);
  const bonus = accuracy >= 60 ? 20 : 5;
  const xpEarned = correct * 15 + bonus;
  return { correct, total, accuracy, xpEarned };
}

/** Each level requires 100 * level XP (100, 200, 300, ...). */
export function xpLevelInfo(totalXp: number): XpLevelInfo {
  const safeXp = Math.max(0, Math.floor(totalXp));
  let level = 1;
  let remaining = safeXp;
  let needed = 100;

  while (remaining >= needed) {
    remaining -= needed;
    level += 1;
    needed = level * 100;
  }

  return {
    level,
    currentLevelXp: remaining,
    nextLevelXp: needed,
    progress: needed > 0 ? remaining / needed : 0,
  };
}
