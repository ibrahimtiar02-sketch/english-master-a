import { create } from 'zustand';
import {
  getPracticeProgress,
  getRecentWritingSubmissions,
  markPracticeComplete,
  saveWritingSubmission,
  type PracticeArea,
  type PracticeItem,
  type WritingSubmission,
} from '@/database/practiceRepo';

interface PracticeState {
  loaded: boolean;
  items: Map<string, PracticeItem>;
  writings: WritingSubmission[];
  hydrate: () => Promise<void>;
  completeItem: (
    itemId: string,
    area: PracticeArea,
    score: number,
    xpEarned: number,
    minutesSpent?: number,
  ) => Promise<void>;
  submitWriting: (
    promptId: string,
    content: string,
    wordCount: number,
    score: number,
    xpEarned: number,
  ) => Promise<void>;
}

export const usePractice = create<PracticeState>((set) => ({
  loaded: false,
  items: new Map(),
  writings: [],
  hydrate: async () => {
    const [items, writings] = await Promise.all([
      getPracticeProgress(),
      getRecentWritingSubmissions(10),
    ]);
    set({ loaded: true, items, writings });
  },
  completeItem: async (itemId, area, score, xpEarned, minutesSpent = 2) => {
    const updated = await markPracticeComplete(itemId, area, score, xpEarned, minutesSpent);
    set((s) => {
      const next = new Map(s.items);
      next.set(itemId, updated);
      return { items: next };
    });
  },
  submitWriting: async (promptId, content, wordCount, score, xpEarned) => {
    await saveWritingSubmission(promptId, content, wordCount, score, xpEarned);
    const writings = await getRecentWritingSubmissions(10);
    set({ writings });
  },
}));
