import { create } from 'zustand';
import { loadProfile, saveProfile } from '@/database/profileRepo';
import type { LearningPlan, Profile } from '@/features/onboarding/model';

interface ProfileState {
  loaded: boolean;
  profile: Profile | null;
  plan: LearningPlan | null;
  hydrate: () => Promise<void>;
  save: (profile: Profile) => Promise<void>;
}

export const useProfile = create<ProfileState>((set) => ({
  loaded: false,
  profile: null,
  plan: null,
  hydrate: async () => {
    const stored = await loadProfile();
    set({ loaded: true, profile: stored?.profile ?? null, plan: stored?.plan ?? null });
  },
  save: async (profile) => {
    const plan = await saveProfile(profile);
    set({ loaded: true, profile, plan });
  },
}));
