import { LEVELS, type Level, type StudyArea } from '../onboarding/model.ts';
import { VOCAB_WORDS } from '../vocabulary/words.ts';
import { GRAMMAR_LESSONS } from '../grammar/lessons.ts';
import { LISTENING_LESSONS } from '../listening/lessons.ts';

export type CurriculumRoute =
  | '/vocabulary'
  | '/grammar'
  | '/listening'
  | '/expressions'
  | '/writing'
  | '/quizzes'
  | '/(tabs)/speaking';

export interface CurriculumUnit {
  step: number;
  key: 'vocab' | 'grammar' | 'listening' | 'speaking' | 'writing';
  route: CurriculumRoute;
  totalItems: number;
  completedItems: number;
}

export function routeForStudyArea(area: StudyArea): CurriculumRoute {
  switch (area) {
    case 'vocabulary':
      return '/vocabulary';
    case 'grammar':
      return '/grammar';
    case 'listening':
      return '/listening';
    case 'speaking':
    case 'pronunciation':
      return '/(tabs)/speaking';
    case 'writing':
      return '/writing';
    case 'expressions':
      return '/expressions';
  }
}

export function buildLevelCurriculum(
  level: Level,
  learnedVocabIds: Set<string>,
  completedGrammarIds: Set<string>,
  completedPracticeIds: Set<string>,
): { units: CurriculumUnit[]; completionPercent: number } {
  const levelWords = VOCAB_WORDS.filter((w) => w.level === level);
  const learnedInLevel = levelWords.filter((w) => learnedVocabIds.has(w.id)).length;

  const levelGrammar = GRAMMAR_LESSONS.filter((g) => g.level === level);
  const grammarDone = levelGrammar.filter((g) => completedGrammarIds.has(g.id)).length;

  const levelListening = LISTENING_LESSONS.filter((l) => l.level === level);
  const listeningDone = levelListening.filter((l) => completedPracticeIds.has(l.id)).length;

  const units: CurriculumUnit[] = [
    {
      step: 1,
      key: 'vocab',
      route: '/vocabulary',
      totalItems: levelWords.length,
      completedItems: learnedInLevel,
    },
    {
      step: 2,
      key: 'grammar',
      route: '/grammar',
      totalItems: levelGrammar.length,
      completedItems: grammarDone,
    },
    {
      step: 3,
      key: 'listening',
      route: '/listening',
      totalItems: levelListening.length,
      completedItems: listeningDone,
    },
    {
      step: 4,
      key: 'speaking',
      route: '/(tabs)/speaking',
      totalItems: 1,
      completedItems: 0,
    },
    {
      step: 5,
      key: 'writing',
      route: '/quizzes',
      totalItems: 1,
      completedItems: 0,
    },
  ];

  // Overall level progress across the core measurable milestones (vocab target 30 words/level + grammar + listening)
  const vocabTarget = Math.min(30, levelWords.length);
  const totalMilestones = vocabTarget + levelGrammar.length + levelListening.length;
  const doneMilestones =
    Math.min(vocabTarget, learnedInLevel) + grammarDone + listeningDone;
  const completionPercent =
    totalMilestones > 0 ? Math.round((doneMilestones / totalMilestones) * 100) : 0;

  return { units, completionPercent };
}

export { LEVELS };
