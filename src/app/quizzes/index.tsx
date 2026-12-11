import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { BackButton } from '@/components/BackButton';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { ProgressBar } from '@/components/ProgressBar';
import { StatTile } from '@/components/StatTile';
import { LEVELS, type Level } from '@/features/onboarding/model';
import {
  buildQuizSession,
  scoreQuiz,
  type QuizQuestion,
  type QuizTopic,
} from '@/features/quizzes/model';
import { useProfile } from '@/store/profileStore';
import { useGrammar } from '@/store/grammarStore';
import { useSettings } from '@/store/settingsStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/colors';
import { fmt } from '@/i18n/format';
import { useT } from '@/i18n';

type Phase = 'setup' | 'active' | 'results';

export default function QuizzesScreen() {
  const t = useT();
  const { colors } = useTheme();
  const lang = useSettings((s) => s.language);
  const profile = useProfile((s) => s.profile);
  const recentQuizzes = useGrammar((s) => s.recentQuizzes);
  const recordQuiz = useGrammar((s) => s.recordQuiz);

  const [topic, setTopic] = useState<QuizTopic>('mixed');
  const [levelFilter, setLevelFilter] = useState<Level | 'ALL'>(profile?.level ?? 'ALL');
  const [phase, setPhase] = useState<Phase>('setup');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<{ correct: number; total: number; accuracy: number; xpEarned: number } | null>(null);
  const startedAtRef = useRef(Date.now());

  function startQuiz() {
    const qs = buildQuizSession(topic, levelFilter, 8);
    startedAtRef.current = Date.now();
    setQuestions(qs);
    setAnswers(qs.map(() => null));
    setIndex(0);
    setChecked(false);
    setResult(null);
    setPhase('active');
  }

  async function handleNext() {
    if (index + 1 < questions.length) {
      setIndex(index + 1);
      setChecked(false);
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      const res = scoreQuiz(answers, questions);
      const mins = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 60000));
      await recordQuiz(topic, levelFilter, res.correct, res.total, res.xpEarned, mins);
      setResult(res);
      setPhase('results');
    } finally {
      setSaving(false);
    }
  }

  if (phase === 'results' && result) {
    return (
      <Screen>
        <BackButton />
        <Card style={s.doneCard}>
          <View style={[s.doneIcon, { backgroundColor: colors.surfaceAlt }]}>
            <Ionicons name="trophy" size={40} color={colors.warning} />
          </View>
          <AppText variant="title" style={s.center}>{t.quizzes.resultsTitle}</AppText>
          <AppText muted style={s.center}>
            {fmt(t.quizzes.scoreSummary, { correct: result.correct, total: result.total })}
          </AppText>
        </Card>

        <View style={s.tiles}>
          <StatTile icon="pulse-outline" color={colors.success} value={`${result.accuracy}%`} label={t.quizzes.accuracy} />
          <StatTile icon="star" color={colors.accent} value={`+${result.xpEarned}`} label={t.quizzes.xpEarned} />
        </View>

        <View style={s.actions}>
          <Button label={t.quizzes.tryAnother} onPress={startQuiz} />
          <Button variant="ghost" label={t.quizzes.backToSetup} onPress={() => setPhase('setup')} />
        </View>
      </Screen>
    );
  }

  if (phase === 'active' && questions[index]) {
    const q = questions[index];
    const chosen = answers[index];
    const isCorrect = chosen === q.correctIndex;

    return (
      <Screen>
        <View style={s.headerRow}>
          <BackButton />
          <AppText variant="heading" style={s.flex}>{t.quizzes.title}</AppText>
          <AppText variant="caption" muted>
            {fmt(t.quizzes.questionOf, { current: index + 1, total: questions.length })}
          </AppText>
        </View>

        <ProgressBar value={index / questions.length} />

        <Card style={s.qCard}>
          <View style={s.qMeta}>
            <View style={[s.pill, { backgroundColor: colors.surfaceAlt }]}>
              <AppText variant="caption" style={{ color: colors.secondary }}>{q.level}</AppText>
            </View>
            <View style={[s.pill, { backgroundColor: colors.surfaceAlt }]}>
              <AppText variant="caption" muted>{t.quizzes.topics[q.topic]}</AppText>
            </View>
          </View>

          <AppText variant="heading">{lang === 'ar' ? q.promptAr : q.promptEn}</AppText>
          <AppText variant="heading" style={s.ltr}>{q.promptEn}</AppText>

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
                  onPress={() => {
                    setAnswers((prev) => prev.map((v, i) => (i === index ? optIdx : v)));
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  style={[s.optBtn, { borderColor, backgroundColor: bg }]}
                >
                  <AppText>{opt}</AppText>
                </Pressable>
              );
            })}
          </View>

          {checked ? (
            <View style={[s.feedback, { backgroundColor: colors.surfaceAlt }]}>
              <AppText variant="caption" style={{ color: isCorrect ? colors.success : colors.danger }}>
                {isCorrect ? t.quizzes.correct : t.quizzes.incorrect}
              </AppText>
              <AppText variant="caption" muted>{lang === 'ar' ? q.explanationAr : q.explanationEn}</AppText>
            </View>
          ) : null}
        </Card>

        {!checked ? (
          <Button label={t.quizzes.checkAnswer} disabled={chosen === null} onPress={() => setChecked(true)} />
        ) : (
          <Button
            label={index + 1 < questions.length ? t.quizzes.nextQuestion : t.quizzes.finishQuiz}
            disabled={saving}
            onPress={() => { void handleNext(); }}
          />
        )}
      </Screen>
    );
  }

  return (
    <Screen>
      <BackButton />
      <View>
        <AppText variant="title" accessibilityRole="header">{t.quizzes.title}</AppText>
        <AppText muted>{t.quizzes.subtitle}</AppText>
      </View>

      <Card style={s.setupCard}>
        <AppText variant="heading">{t.quizzes.chooseTopic}</AppText>
        <View style={s.rowChips}>
          {(['mixed', 'grammar', 'vocabulary'] as QuizTopic[]).map((tp) => {
            const active = topic === tp;
            return (
              <Pressable
                key={tp}
                onPress={() => setTopic(tp)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[
                  s.chip,
                  {
                    backgroundColor: active ? colors.secondary : colors.surfaceAlt,
                    borderColor: active ? colors.secondary : colors.border,
                  },
                ]}
              >
                <AppText variant="caption" style={{ color: active ? colors.onSecondary : colors.text }}>
                  {t.quizzes.topics[tp]}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        <AppText variant="heading">{t.quizzes.chooseLevel}</AppText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.rowChips}>
          {(['ALL', ...LEVELS] as (Level | 'ALL')[]).map((lvl) => {
            const active = levelFilter === lvl;
            return (
              <Pressable
                key={lvl}
                onPress={() => setLevelFilter(lvl)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[
                  s.chip,
                  {
                    backgroundColor: active ? colors.secondary : colors.surfaceAlt,
                    borderColor: active ? colors.secondary : colors.border,
                  },
                ]}
              >
                <AppText variant="caption" style={{ color: active ? colors.onSecondary : colors.text }}>
                  {lvl === 'ALL' ? t.quizzes.allLevels : lvl}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>

        <Button label={t.quizzes.startQuiz} onPress={startQuiz} />
      <Button variant="secondary" label={t.placement.title} onPress={() => router.push('/placement')} />
      </Card>

      <AppText variant="heading">{t.quizzes.recentTitle}</AppText>
      {recentQuizzes.length === 0 ? (
        <Card><AppText muted>{t.quizzes.noAttempts}</AppText></Card>
      ) : (
        <View style={s.list}>
          {recentQuizzes.map((a) => (
            <Card key={a.id} style={s.attemptRow}>
              <View style={s.flex}>
                <AppText variant="heading">
                  {t.quizzes.topics[(a.topic as QuizTopic) || 'mixed'] ?? a.topic} · {a.level}
                </AppText>
                <AppText variant="caption" muted>
                  {fmt(t.quizzes.scoreSummary, { correct: a.correct, total: a.total })}
                </AppText>
              </View>
              <AppText variant="caption" style={{ color: colors.accent }}>+{a.xpEarned} XP</AppText>
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  setupCard: { gap: 12 },
  rowChips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1 },
  list: { gap: 10 },
  attemptRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  qCard: { gap: 12 },
  qMeta: { flexDirection: 'row', justifyContent: 'space-between' },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  options: { gap: 8 },
  optBtn: { paddingHorizontal: 14, paddingVertical: 12, borderRadius: radius.md, borderWidth: 1.5 },
  feedback: { padding: 12, borderRadius: radius.md, gap: 4 },
  doneCard: { alignItems: 'center', paddingVertical: 28, gap: 10 },
  doneIcon: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  tiles: { flexDirection: 'row', gap: 12 },
  actions: { gap: 10 },
  center: { textAlign: 'center' },
  ltr: { writingDirection: 'ltr', textAlign: 'left' },
});
