import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { OptionCard } from '@/components/OptionCard';
import { ProgressBar } from '@/components/ProgressBar';
import { TextField } from '@/components/TextField';
import { Lang, useSettings } from '@/store/settingsStore';
import { useTheme } from '@/theme/ThemeProvider';
import { fmt } from '@/i18n/format';
import { useT } from '@/i18n';
import { PlanPreview } from './PlanPreview';
import { areaIcons } from './areaIcons';
import {
  DAILY_MINUTES, FOCUS_AREAS, GOALS, LEVELS, MAX_FOCUS, DraftError, FocusArea, Goal, Level, Profile,
  generatePlan, toProfile, validateDraft,
} from './model';

type StepKey = 'language' | 'name' | 'level' | 'goal' | 'minutes' | 'focus' | 'review';
const CREATE_STEPS: StepKey[] = ['language', 'name', 'level', 'goal', 'minutes', 'focus', 'review'];
const EDIT_STEPS: StepKey[] = ['name', 'level', 'goal', 'minutes', 'focus', 'review'];

interface Props {
  mode: 'create' | 'edit';
  initial?: Profile;
  onSubmit: (profile: Profile) => Promise<void>;
  /** Called when "Back" is pressed on the first step (edit mode). */
  onExit?: () => void;
}

export function OnboardingWizard({ mode, initial, onSubmit, onExit }: Props) {
  const t = useT();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const language = useSettings((s) => s.language);
  const setLanguage = useSettings((s) => s.setLanguage);

  const steps = mode === 'create' ? CREATE_STEPS : EDIT_STEPS;
  const [step, setStep] = useState(0);
  const [name, setName] = useState(initial?.displayName ?? '');
  const [nameTouched, setNameTouched] = useState(false);
  const [level, setLevel] = useState<Level | null>(initial?.level ?? null);
  const [goal, setGoal] = useState<Goal | null>(initial?.goal ?? null);
  const [minutes, setMinutes] = useState<number | null>(initial?.dailyMinutes ?? null);
  const [focus, setFocus] = useState<FocusArea[]>(initial?.focus ?? []);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);

  const draft = { displayName: name, level, goal, dailyMinutes: minutes, focus };
  const errors = validateDraft(draft);
  const nameError: DraftError | undefined = errors.find((e) => e === 'name_too_short' || e === 'name_too_long');
  const key = steps[step];

  const canNext = (() => {
    switch (key) {
      case 'language': return true;
      case 'name': return !nameError;
      case 'level': return level !== null;
      case 'goal': return goal !== null;
      case 'minutes': return minutes !== null;
      case 'focus': return focus.length >= 1 && focus.length <= MAX_FOCUS;
      case 'review': return errors.length === 0;
    }
  })();

  const profile = useMemo(() => toProfile(draft), [name, level, goal, minutes, focus]); // eslint-disable-line react-hooks/exhaustive-deps
  const plan = useMemo(() => (profile ? generatePlan(profile) : null), [profile]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step > 0) { setStep((s) => s - 1); return true; }
      return false;
    });
    return () => sub.remove();
  }, [step]);

  const goBack = () => { if (step > 0) setStep(step - 1); else onExit?.(); };
  const submit = async () => {
    if (!profile || saving) return;
    setSaving(true);
    setSaveFailed(false);
    try {
      await onSubmit(profile);
    } catch {
      if (alive.current) setSaveFailed(true);
    } finally {
      if (alive.current) setSaving(false);
    }
  };
  const onNext = () => { if (key === 'review') void submit(); else setStep(step + 1); };
  const toggleFocus = (a: FocusArea) =>
    setFocus((cur) => (cur.includes(a) ? cur.filter((x) => x !== a) : cur.length < MAX_FOCUS ? [...cur, a] : cur));

  const o = t.onboarding;
  const copy: Record<StepKey, { title: string; body: string }> = {
    language: { title: o.languageTitle, body: o.languageBody },
    name: { title: o.nameTitle, body: o.nameBody },
    level: { title: o.levelTitle, body: o.levelBody },
    goal: { title: o.goalTitle, body: o.goalBody },
    minutes: { title: o.minutesTitle, body: o.minutesBody },
    focus: { title: o.focusTitle, body: o.focusBody },
    review: { title: o.reviewTitle, body: o.reviewBody },
  };

  const showBack = step > 0 || mode === 'edit';
  const lastLabel = mode === 'create' ? o.finish : o.save;

  return (
    <KeyboardAvoidingView style={[s.flex, { backgroundColor: colors.bg }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={[s.content, { paddingTop: insets.top + 16 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <AppText variant="caption" muted>{fmt(o.stepOf, { n: step + 1, total: steps.length })}</AppText>
        <ProgressBar value={(step + 1) / steps.length} />
        <View>
          <AppText variant="title" accessibilityRole="header">{copy[key].title}</AppText>
          <AppText muted>{copy[key].body}</AppText>
        </View>

        {key === 'language' ? (
          <View style={s.list}>
            {([['ar', t.profile.langAr], ['en', t.profile.langEn]] as [Lang, string][]).map(([l, label]) => (
              <OptionCard key={l} title={label} selected={language === l} onPress={() => void setLanguage(l)} />
            ))}
          </View>
        ) : null}

        {key === 'name' ? (
          <TextField
            label={o.nameLabel}
            value={name}
            onChangeText={setName}
            onBlur={() => setNameTouched(true)}
            placeholder={o.namePlaceholder}
            maxLength={30}
            error={nameTouched && nameError ? o.errors[nameError] : null}
          />
        ) : null}

        {key === 'level' ? (
          <View style={s.list}>
            {LEVELS.map((l) => (
              <OptionCard key={l} title={t.levels[l].title} description={t.levels[l].desc} selected={level === l} onPress={() => setLevel(l)} />
            ))}
          </View>
        ) : null}

        {key === 'goal' ? (
          <View style={s.list}>
            {GOALS.map((g) => <OptionCard key={g} title={t.goals[g]} selected={goal === g} onPress={() => setGoal(g)} />)}
          </View>
        ) : null}

        {key === 'minutes' ? (
          <View style={s.list}>
            {DAILY_MINUTES.map((m) => (
              <OptionCard key={m} title={fmt(t.minutesOption, { n: m })} selected={minutes === m} onPress={() => setMinutes(m)} />
            ))}
          </View>
        ) : null}

        {key === 'focus' ? (
          <View style={s.list}>
            <AppText variant="caption" muted>{fmt(o.focusCount, { n: focus.length })}</AppText>
            {FOCUS_AREAS.map((a) => (
              <OptionCard
                key={a}
                mode="checkbox"
                icon={areaIcons[a]}
                title={t.areas[a]}
                selected={focus.includes(a)}
                disabled={!focus.includes(a) && focus.length >= MAX_FOCUS}
                onPress={() => toggleFocus(a)}
              />
            ))}
          </View>
        ) : null}

        {key === 'review' && profile && plan ? (
          <View style={s.list}>
            <Card style={s.summary}>
              <SummaryRow label={t.profile.fieldName} value={profile.displayName} />
              <SummaryRow label={t.profile.fieldLevel} value={t.levels[profile.level].title} />
              <SummaryRow label={t.profile.fieldGoal} value={t.goals[profile.goal]} />
              <SummaryRow label={t.profile.fieldTime} value={fmt(t.minutesOption, { n: profile.dailyMinutes })} />
              <SummaryRow label={t.profile.fieldFocus} value={profile.focus.map((a) => t.areas[a]).join('، ')} />
            </Card>
            <PlanPreview plan={plan} />
            <AppText variant="caption" muted>{o.planNote}</AppText>
            {saveFailed ? <AppText accessibilityRole="alert" style={{ color: colors.danger }}>{o.saveFailed}</AppText> : null}
          </View>
        ) : null}
      </ScrollView>

      <View style={[s.footer, { backgroundColor: colors.surface, borderTopColor: colors.border, paddingBottom: insets.bottom + 12 }]}>
        <View style={s.footerSide}>{showBack ? <Button variant="ghost" label={o.back} onPress={goBack} /> : null}</View>
        <View style={s.footerMain}>
          <Button label={key === 'review' ? lastLabel : o.next} onPress={onNext} disabled={!canNext || saving} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.summaryRow} accessible accessibilityLabel={`${label}: ${value}`}>
      <AppText muted>{label}</AppText>
      <AppText variant="heading" style={s.summaryValue}>{value}</AppText>
    </View>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 20, paddingBottom: 32, gap: 16 },
  list: { gap: 10 },
  summary: { gap: 10 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  summaryValue: { flexShrink: 1 },
  footer: { flexDirection: 'row', gap: 12, padding: 12, borderTopWidth: StyleSheet.hairlineWidth },
  footerSide: { flex: 1 },
  footerMain: { flex: 2 },
});
