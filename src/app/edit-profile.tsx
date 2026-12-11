import React from 'react';
import { useRouter } from 'expo-router';
import { OnboardingWizard } from '@/features/onboarding/OnboardingWizard';
import { useProfile } from '@/store/profileStore';

export default function EditProfileScreen() {
  const router = useRouter();
  const profile = useProfile((s) => s.profile);
  const save = useProfile((s) => s.save);
  return (
    <OnboardingWizard
      mode="edit"
      initial={profile ?? undefined}
      onSubmit={async (p) => { await save(p); router.back(); }}
      onExit={() => router.back()}
    />
  );
}
