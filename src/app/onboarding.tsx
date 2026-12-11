import React from 'react';
import { OnboardingWizard } from '@/features/onboarding/OnboardingWizard';
import { useProfile } from '@/store/profileStore';

export default function OnboardingScreen() {
  const save = useProfile((s) => s.save);
  return <OnboardingWizard mode="create" onSubmit={save} />;
}
