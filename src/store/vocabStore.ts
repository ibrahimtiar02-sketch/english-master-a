import { create } from 'zustand';
import {
  clearAllSavedWords,
  getAllVocabProgress,
  getSavedWordIds,
  recordVocabSessionComplete,
  saveVocabReview,
  setWordSaved,
} from '@/database/vocabRepo';
import {
  createInitialCard,
  reviewCard,
  type ReviewRating,
  type SrsCardState,
  xpForReview,
} from '@/features/vocabulary/srs';

interface VocabState {
  loaded: boolean;
  progress: Map<string, SrsCardState>;
  savedIds: Set<string>;
  hydrate: () => Promise<void>;
  submitReview: (wordId: string, rating: ReviewRating) => Promise<{ nextState: SrsCardState; xpEarned: number }>;
  completeSession: (minutesSpent: number) => Promise<void>;
  toggleSaved: (wordId: string) => Promise<boolean>;
  clearSavedWords: () => Promise<void>;
}

export const useVocab = create<VocabState>((set, get) => ({
  loaded: false,
  progress: new Map(),
  savedIds: new Set(),
  hydrate: async () => {
    const [progress, savedIds] = await Promise.all([
      getAllVocabProgress(),
      getSavedWordIds(),
    ]);
    set({ loaded: true, progress, savedIds });
  },
  submitReview: async (wordId, rating) => {
    const existing = get().progress.get(wordId);
    const isNew = !existing;
    const base = existing ?? createInitialCard(wordId);
    const nextState = reviewCard(base, rating);
    const xpEarned = xpForReview(rating, isNew);

    await saveVocabReview(nextState, xpEarned);

    set((state) => {
      const next = new Map(state.progress);
      next.set(wordId, nextState);
      return { progress: next };
    });

    return { nextState, xpEarned };
  },
  completeSession: async (minutesSpent) => {
    await recordVocabSessionComplete(minutesSpent);
  },
  toggleSaved: async (wordId) => {
    const wasSaved = get().savedIds.has(wordId);
    const nextSaved = !wasSaved;
    await setWordSaved(wordId, nextSaved);
    set((state) => {
      const next = new Set(state.savedIds);
      if (nextSaved) next.add(wordId);
      else next.delete(wordId);
      return { savedIds: next };
    });
    return nextSaved;
  },
  clearSavedWords: async () => {
    await clearAllSavedWords();
    set({ savedIds: new Set() });
  },
}));
