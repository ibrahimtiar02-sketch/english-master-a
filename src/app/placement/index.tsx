import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { BackButton } from '@/components/BackButton';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { ProgressBar } from '@/components/ProgressBar';
import { StatTile } from '@/components/StatTile';
import { evaluatePlacementTest, PLACEMENT_QUESTIONS } from '@/features/placement/test';
import { useProfile } from '@/store/profileStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/colors';
import { fmt } from '@/i18n/format';
import { useT } from '@/i18n';

export default function PlacementTestScreen() {
  const t = useT();
  const router = useRouter();
  const { colors } = useTheme();
  const profile = useProfile((s) => s.profile);
  const saveOnboarding = useProfile((s) => s.saveOnboarding);

  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    PLACEMENT_QUESTIONS.map(() => null),
  );
  const [checked, setChecked] = useState(false);
  const [done, setDone] = useState(false);
  const [applied, setApplied] = useState(false);
  const [saving, setSaving] = useState(false);

  const q = PLACEMENT_QUESTIONS[index];
  const chosen = answers[index];
  const isCorrect = chosen === q.correctIndex;
  const result = evaluatePlacementTest(answers);

  function handleNext() {
    setChecked(false);
    if (index + 1 < PLACEMENT_QUESTIONS.length) {
      setIndex((i) => i + 1);
    } else {
      setDone(true);
    }
  }

  function handleRestart() {
    setIndex(0);
    setAnswers(PLACEMENT_QUESTIONS.map(() => null));
    setChecked(false);
    setDone(false);
    setApplied(false);
  }

  async function handleApplyLevel() {
    if (!profile || saving) return;
    setSaving(true);
    try {
      await saveOnboarding({
        ...profile,
        level: result.recommendedLevel,
      });
      setApplied(true);
    } finally {
      setSaving(false);
    }
  }

  if (done) {
    return (
      <Screen>
        <BackButton />
        <Card style={s.doneCard}>
          <View style={[s.doneIcon, { backgroundColor: colors.surfaceAlt }]}>
            <Ionicons name="ribbon-outline" size={38} color={colors.secondary} />
          </View>
          <AppText variant="title" style={s.center}>{t.placement.resultTitle}</AppText>
          <AppText variant="heading" style={[s.center, { color: colors.secondary }]}>
            {t.levels[result.recommendedLevel].title}
          </AppText>
          <AppText muted style={s.center}>{t.levels[result.recommendedLevel].desc}</AppText>
        </Card>

        <View style={s.tiles}>
          <StatTile
            icon="checkmark-circle-outline"
            color={colors.success}
            value={`${result.correctCount}/${result.totalCount}`}
            label={t.placement.scoreLabel}
          />
          <StatTile
            icon="pulse-outline"
            color={colors.accent}
            value={`${result.accuracy}%`}
            label={t.quizzes.accuracy}
          />
        </View>

        <View style={s.actions}>
          {profile ? (
            applied ? (
              <Card style={{ borderColor: colors.success, borderWidth: 1 }}>
                <AppText variant="heading" style={{ color: colors.success }}>
                  {fmt(t.placement.appliedMsg, { level: t.levels[result.recommendedLevel].title })}
                </AppText>
              </Card>
            ) : (
              <Button
                label={fmt(t.placement.applyLevel, { level: result.recommendedLevel })}
                loading={saving}
                onPress={() => { void handleApplyLevel(); }}
              />
            )
          ) : null}
          <Button variant="secondary" label={t.placement.retake} onPress={handleRestart} />
          <Button variant="ghost" label={t.placement.goLearning} onPress={() => router.replace('/(tabs)/learning')} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={s.headerRow}>
        <BackButton />
        <AppText variant="heading" style={s.flex}>{t.placement.title}</AppText>
        <AppText variant="caption" muted>
          {fmt(t.quizzes.questionOf, { current: index + 1, total: PLACEMENT_QUESTIONS.length })}
        </AppText>
      </View>

      <ProgressBar value={index / PLACEMENT_QUESTIONS.length} />

      <Card style={s.qCard}>
        <View style={[s.levelPill, { backgroundColor: colors.surfaceAlt }]}>
          <AppText variant="caption" style={{ color: colors.secondary }}>{q.level}</AppText>
        </View>

        <AppText variant="heading">{q.promptAr}</AppText>
        <AppText variant="heading" style={[s.ltr, { color: colors.secondary }]}>{q.promptEn}</AppText>

        <View style={s.options}>
          {q.options.map((opt, optIdx) => {
            const selected = chosen === optIdx;
            const rightOpt = optIdx === q.correctIndex;
            let borderColor = selected ? colors.secondary : colors.border;
            let bg = selected ? colors.surfaceAlt : colors.surface;
            if (checked) {
              if (rightOpt) {
                borderColor = colors.success;
                bg = colors.surfaceAlt;
              } else if (selected && !rightOpt) {
                borderColor = colors.danger;
              }
            }
            return (
              <Pressable
                key={optIdx}
                disabled={checked}
                onPress={() => setAnswers((prev) => prev.map((v, i) => (i === index ? optIdx : v)))}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[s.optBtn, { borderColor, backgroundColor: bg }]}
              >
                <AppText style={s.ltr}>{opt}</AppText>
              </Pressable>
            );
          })}
        </View>

        {checked ? (
          <View style={[s.explainBox, { backgroundColor: colors.surfaceAlt }]}>
            <AppText variant="heading" style={{ color: isCorrect ? colors.success : colors.danger }}>
              {isCorrect ? t.quizzes.correct : t.quizzes.incorrect}
            </AppText>
            <AppText variant="caption">{q.explanationAr}</AppText>
          </View>
        ) : null}
      </Card>

      {!checked ? (
        <Button
          label={t.quizzes.checkAnswer}
          disabled={chosen === null}
          onPress={() => setChecked(true)}
        />
      ) : (
        <Button
          label={index + 1 < PLACEMENT_QUESTIONS.length ? t.quizzes.nextQuestion : t.quizzes.finishQuiz}
          onPress={handleNext}
        />
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  flex: { flex: 1 },
  qCard: { gap: 12 },
  levelPill: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  options: { gap: 8 },
  optBtn: { paddingHorizontal: 14, paddingVertical: 12, borderRadius: radius.md, borderWidth: 1.5 },
  explainBox: { padding: 12, borderRadius: radius.md, gap: 4 },
  doneCard: { alignItems: 'center', gap: 10, paddingVertical: 20 },
  doneIcon: { width: 70, height: 70, borderRadius: 35, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
  tiles: { flexDirection: 'row', gap: 10 },
  actions: { gap: 10 },
  ltr: { writingDirection: 'ltr', textAlign: 'left' },
});
