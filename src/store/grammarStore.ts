import { create } from 'zustand';
import {
  getAllGrammarProgress,
  getRecentQuizAttempts,
  saveGrammarLessonResult,
  saveQuizAttempt,
  type GrammarProgress,
  type QuizAttempt,
} from '@/database/grammarRepo';

interface GrammarState {
  loaded: boolean;
  progress: Map<string, GrammarProgress>;
  recentQuizzes: QuizAttempt[];
  hydrate: () => Promise<void>;
  completeLesson: (
    lessonId: string,
    accuracy: number,
    xpEarned: number,
    minutesSpent: number,
  ) => Promise<GrammarProgress>;
  recordQuiz: (
    topic: string,
    level: string,
    correct: number,
    total: number,
    xpEarned: number,
    minutesSpent: number,
  ) => Promise<void>;
}

export const useGrammar = create<GrammarState>((set) => ({
  loaded: false,
  progress: new Map(),
  recentQuizzes: [],
  hydrate: async () => {
    const [progress, recentQuizzes] = await Promise.all([
      getAllGrammarProgress(),
      getRecentQuizAttempts(10),
    ]);
    set({ loaded: true, progress, recentQuizzes });
  },
  completeLesson: async (lessonId, accuracy, xpEarned, minutesSpent) => {
    const updated = await saveGrammarLessonResult(lessonId, accuracy, xpEarned, minutesSpent);
    set((state) => {
      const next = new Map(state.progress);
      next.set(lessonId, updated);
      return { progress: next };
    });
    return updated;
  },
  recordQuiz: async (topic, level, correct, total, xpEarned, minutesSpent) => {
    await saveQuizAttempt(topic, level, correct, total, xpEarned, minutesSpent);
    const recentQuizzes = await getRecentQuizAttempts(10);
    set({ recentQuizzes });
  },
}));
