import React, { useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { BackButton } from '@/components/BackButton';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { GRAMMAR_LESSONS } from '@/features/grammar/lessons';
import { scoreQuiz } from '@/features/quizzes/model';
import { useGrammar } from '@/store/grammarStore';
import { useSettings } from '@/store/settingsStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/colors';
import { fmt } from '@/i18n/format';
import { useT } from '@/i18n';

export default function GrammarLessonScreen() {
  const t = useT();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const lang = useSettings((s) => s.language);
  const completeLesson = useGrammar((s) => s.completeLesson);

  const lesson = useMemo(() => GRAMMAR_LESSONS.find((l) => l.id === id), [id]);
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    lesson ? lesson.questions.map(() => null) : [],
  );
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [xpEarned, setXpEarned] = useState(0);
  const [accuracy, setAccuracy] = useState(0);
  const startedAtRef = useRef(Date.now());

  if (!lesson) {
    return (
      <Screen>
        <BackButton />
        <EmptyState icon="alert-circle-outline" title={t.grammar.notFound} />
      </Screen>
    );
  }

  const allAnswered = answers.length === lesson.questions.length && answers.every((a) => a !== null);

  async function handleSubmit() {
    if (!lesson || !allAnswered || saving) return;
    setSaving(true);
    try {
      const result = scoreQuiz(answers, lesson.questions);
      const mins = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 60000));
      await completeLesson(lesson.id, result.accuracy, result.xpEarned, mins);
      setAccuracy(result.accuracy);
      setXpEarned(result.xpEarned);
      setSubmitted(true);
    } finally {
      setSaving(false);
    }
  }

  function handleRetry() {
    if (!lesson) return;
    startedAtRef.current = Date.now();
    setAnswers(lesson.questions.map(() => null));
    setSubmitted(false);
  }

  return (
    <Screen>
      <BackButton />
      <View style={s.titleBlock}>
        <View style={[s.pill, { backgroundColor: colors.surfaceAlt }]}>
          <AppText variant="caption" style={{ color: colors.secondary }}>{lesson.level}</AppText>
        </View>
        <AppText variant="title" accessibilityRole="header">
          {lang === 'ar' ? lesson.titleAr : lesson.titleEn}
        </AppText>
        <AppText muted>{lang === 'ar' ? lesson.summaryAr : lesson.summaryEn}</AppText>
      </View>

      <AppText variant="heading">{t.grammar.rulesTitle}</AppText>
      {lesson.rules.map((r, idx) => (
        <Card key={idx} style={s.ruleCard}>
          <AppText>{lang === 'ar' ? r.ruleAr : r.ruleEn}</AppText>
          <View style={[s.exampleBox, { backgroundColor: colors.surfaceAlt }]}>
            <AppText variant="heading" style={s.ltr}>{r.exampleEn}</AppText>
            <AppText variant="caption" muted>{r.exampleAr}</AppText>
          </View>
        </Card>
      ))}

      <Card style={[s.tipCard, { borderColor: colors.secondary, borderWidth: 1 }]}>
        <View style={s.tipRow}>
          <Ionicons name="bulb-outline" size={20} color={colors.secondary} />
          <AppText variant="heading" style={{ color: colors.secondary }}>{t.grammar.tipTitle}</AppText>
        </View>
        <AppText>{lang === 'ar' ? lesson.tipAr : lesson.tipEn}</AppText>
      </Card>

      <AppText variant="heading">{t.grammar.practiceTitle}</AppText>
      {lesson.questions.map((q, qIdx) => {
        const chosen = answers[qIdx];
        return (
          <Card key={q.id} style={s.qCard}>
            <AppText variant="caption" muted>{lang === 'ar' ? q.promptAr : q.promptEn}</AppText>
            <AppText variant="heading" style={s.ltr}>{q.promptEn}</AppText>
            <View style={s.options}>
              {q.options.map((opt, optIdx) => {
                const selected = chosen === optIdx;
                const isCorrect = optIdx === q.correctIndex;
                let borderColor = selected ? colors.secondary : colors.border;
                let bg = selected ? colors.surfaceAlt : colors.surface;
                if (submitted) {
                  if (isCorrect) {
                    borderColor = colors.success;
                    bg = colors.surfaceAlt;
                  } else if (selected && !isCorrect) {
                    borderColor = colors.danger;
                  }
                }
                return (
                  <Pressable
                    key={optIdx}
                    disabled={submitted}
                    onPress={() => {
                      setAnswers((prev) => prev.map((v, i) => (i === qIdx ? optIdx : v)));
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    style={[s.optBtn, { borderColor, backgroundColor: bg }]}
                  >
                    <AppText style={s.ltr}>{opt}</AppText>
                  </Pressable>
                );
              })}
            </View>
            {submitted ? (
              <AppText variant="caption" style={{ color: chosen === q.correctIndex ? colors.success : colors.danger }}>
                {lang === 'ar' ? q.explanationAr : q.explanationEn}
              </AppText>
            ) : null}
          </Card>
        );
      })}

      {!submitted ? (
        <Button label={t.grammar.checkAnswers} disabled={!allAnswered || saving} onPress={() => { void handleSubmit(); }} />
      ) : (
        <Card style={s.doneCard}>
          <AppText variant="heading" style={{ color: colors.success }}>{t.grammar.lessonDoneTitle}</AppText>
          <AppText>{fmt(t.grammar.lessonDoneBody, { score: accuracy, xp: xpEarned })}</AppText>
          <View style={s.doneActions}>
            <Button label={t.grammar.backToGrammar} onPress={() => router.back()} />
            <Button variant="ghost" label={t.grammar.retryLesson} onPress={handleRetry} />
          </View>
        </Card>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  titleBlock: { gap: 6 },
  pill: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  ruleCard: { gap: 10 },
  exampleBox: { padding: 12, borderRadius: radius.md, gap: 4 },
  tipCard: { gap: 8 },
  tipRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  qCard: { gap: 10 },
  options: { gap: 8 },
  optBtn: { paddingHorizontal: 14, paddingVertical: 12, borderRadius: radius.md, borderWidth: 1.5 },
  doneCard: { gap: 12 },
  doneActions: { gap: 8 },
  ltr: { writingDirection: 'ltr', textAlign: 'left' },
});
