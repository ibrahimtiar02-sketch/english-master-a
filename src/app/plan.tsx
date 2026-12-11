import React from 'react';
import { Screen } from '@/components/Screen';
import { BackButton } from '@/components/BackButton';
import { AppText } from '@/components/AppText';
import { PlanPreview } from '@/features/onboarding/PlanPreview';
import { useProfile } from '@/store/profileStore';
import { useT } from '@/i18n';

export default function PlanScreen() {
  const t = useT();
  const plan = useProfile((s) => s.plan);
  return (
    <Screen>
      <BackButton />
      <AppText variant="title" accessibilityRole="header">{t.plan.title}</AppText>
      {plan ? <PlanPreview plan={plan} highlightToday /> : null}
      <AppText variant="caption" muted>{t.onboarding.planNote}</AppText>
    </Screen>
  );
}
