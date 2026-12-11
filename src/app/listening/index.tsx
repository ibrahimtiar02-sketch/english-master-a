import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { BackButton } from '@/components/BackButton';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { LISTENING_LESSONS, type ListeningLesson } from '@/features/listening/lessons';
import { scoreQuiz } from '@/features/quizzes/model';
import { speakEnglish, speakSequence, stopSpeaking } from '@/services/speech';
import { usePractice } from '@/store/practiceStore';
import { useSettings } from '@/store/settingsStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/colors';
import { fmt } from '@/i18n/format';
import { useT } from '@/i18n';

export default function ListeningScreen() {
  const t = useT();
  const { colors } = useTheme();
  const lang = useSettings((s) => s.language);
  const items = usePractice((s) => s.items);
  const completeItem = usePractice((s) => s.completeItem);

  const [selected, setSelected] = useState<ListeningLesson>(LISTENING_LESSONS[0]);
  const [showAr, setShowAr] = useState(false);
  const [showNotes, setShowNotes] = useState(true);
  const [activeLine, setActiveLine] = useState<number | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    LISTENING_LESSONS[0].questions.map(() => null),
  );
  const [submitted, setSubmitted] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => () => stopSpeaking(), []);

  function pickLesson(lesson: ListeningLesson) {
    stopSpeaking();
    setActiveLine(null);
    setSelected(lesson);
    setShowAr(false);
    setAnswers(lesson.questions.map(() => null));
    setSubmitted(false);
    setFeedbackMsg(null);
  }

  function handlePlayAll() {
    if (activeLine !== null) {
      stopSpeaking();
      setActiveLine(null);
      return;
    }
    speakSequence(
      selected.lines.map((l) => l.en),
      (idx) => setActiveLine(idx),
    );
  }

  const allAnswered = answers.length === selected.questions.length && answers.every((a) => a !== null);

  async function handleSubmit() {
    if (!allAnswered || saving) return;
    setSaving(true);
    try {
      const res = scoreQuiz(answers, selected.questions);
      await completeItem(selected.id, 'listening', res.accuracy, res.xpEarned, 3);
      setSubmitted(true);
      setFeedbackMsg(fmt(t.listening.doneMessage, { score: res.accuracy, xp: res.xpEarned }));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen>
      <BackButton />
      <View>
        <AppText variant="title" accessibilityRole="header">{t.listening.title}</AppText>
        <AppText muted>{t.listening.subtitle}</AppText>
      </View>

      <View style={s.lessonTabs}>
        {LISTENING_LESSONS.map((lesson) => {
          const active = selected.id === lesson.id;
          const saved = items.get(lesson.id);
          return (
            <Pressable
              key={lesson.id}
              onPress={() => pickLesson(lesson)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[
                s.lessonTab,
                {
                  backgroundColor: active ? colors.secondary : colors.surface,
                  borderColor: active ? colors.secondary : colors.border,
                },
              ]}
            >
              <AppText variant="caption" style={{ color: active ? colors.onSecondary : colors.text }}>
                {lesson.level} · {lang === 'ar' ? lesson.titleAr : lesson.titleEn}
              </AppText>
              {saved ? (
                <Ionicons
                  name="checkmark-circle"
                  size={15}
                  color={active ? colors.onSecondary : colors.success}
                />
              ) : null}
            </Pressable>
          );
        })}
      </View>

      <Card style={s.dialogueCard}>
        <AppText variant="heading">{lang === 'ar' ? selected.titleAr : selected.titleEn}</AppText>
        <AppText variant="caption" muted>{lang === 'ar' ? selected.contextAr : selected.contextEn}</AppText>

        <Button
          variant={activeLine !== null ? 'secondary' : 'primary'}
          label={activeLine !== null ? t.listening.stopAll : t.listening.playAll}
          onPress={handlePlayAll}
        />

        <View style={s.lines}>
          {selected.lines.map((line, i) => {
            const isSpeaking = activeLine === i;
            return (
              <View
                key={i}
                style={[
                  s.lineBox,
                  {
                    backgroundColor: colors.surfaceAlt,
                    borderColor: isSpeaking ? colors.secondary : 'transparent',
                    borderWidth: 1.5,
                  },
                ]}
              >
                <View style={s.lineHeader}>
                  <AppText variant="caption" style={{ color: colors.secondary }}>{line.speaker}</AppText>
                  <Pressable
                    onPress={() => {
                      setActiveLine(null);
                      speakEnglish(line.en);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`${t.listening.listenLine}: ${line.speaker}`}
                    hitSlop={6}
                    style={s.listenBtn}
                  >
                    <Ionicons name="volume-high-outline" size={15} color={colors.secondary} />
                    <AppText variant="caption" style={{ color: colors.secondary }}>{t.listening.listenLine}</AppText>
                  </Pressable>
                </View>
                <AppText style={s.ltr}>{line.en}</AppText>
                {showAr ? <AppText variant="caption" muted>{line.ar}</AppText> : null}
                {showNotes && line.noteAr ? (
                  <View style={[s.noteBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Ionicons name="bulb-outline" size={14} color={colors.accent} />
                    <AppText variant="caption" style={s.noteText}>{line.noteAr}</AppText>
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>

        <View style={s.toggleRow}>
          <Button
            variant="ghost"
            label={showAr ? t.listening.hideTranslation : t.listening.showTranslation}
            onPress={() => setShowAr((v) => !v)}
          />
          <Button
            variant="ghost"
            label={showNotes ? t.listening.hideNotes : t.listening.showNotes}
            onPress={() => setShowNotes((v) => !v)}
          />
        </View>
      </Card>

      {selected.keyPhrases && selected.keyPhrases.length > 0 ? (
        <Card style={s.phrasesCard}>
          <AppText variant="heading">{t.listening.keyPhrasesTitle}</AppText>
          {selected.keyPhrases.map((kp, idx) => (
            <View key={idx} style={[s.phraseRow, { borderTopColor: colors.border }]}>
              <View style={s.phraseHeader}>
                <AppText variant="heading" style={[s.ltr, { color: colors.secondary, flex: 1 }]}>
                  {kp.phrase}
                </AppText>
                <Pressable
                  onPress={() => speakEnglish(kp.phrase)}
                  accessibilityRole="button"
                  accessibilityLabel={`${t.listening.listenLine}: ${kp.phrase}`}
                  hitSlop={6}
                  style={s.listenBtn}
                >
                  <Ionicons name="volume-high-outline" size={16} color={colors.secondary} />
                </Pressable>
              </View>
              <AppText>{kp.meaningAr}</AppText>
              <AppText variant="caption" muted>{kp.noteAr}</AppText>
            </View>
          ))}
        </Card>
      ) : null}

      <AppText variant="heading">{t.listening.questionsTitle}</AppText>
      {selected.questions.map((q, qIdx) => {
        const chosen = answers[qIdx];
        return (
          <Card key={q.id} style={s.qCard}>
            <AppText variant="caption" muted>{lang === 'ar' ? q.promptAr : q.promptEn}</AppText>
            <AppText variant="heading" style={s.ltr}>{q.promptEn}</AppText>
            <View style={s.options}>
              {q.options.map((opt, optIdx) => {
                const isSelected = chosen === optIdx;
                const isCorrect = optIdx === q.correctIndex;
                let borderColor = isSelected ? colors.secondary : colors.border;
                if (submitted) {
                  if (isCorrect) borderColor = colors.success;
                  else if (isSelected) borderColor = colors.danger;
                }
                return (
                  <Pressable
                    key={optIdx}
                    disabled={submitted}
                    onPress={() => setAnswers((prev) => prev.map((v, i) => (i === qIdx ? optIdx : v)))}
                    style={[s.optBtn, { borderColor, backgroundColor: isSelected ? colors.surfaceAlt : colors.surface }]}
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

      {feedbackMsg ? (
        <Card style={{ borderColor: colors.success, borderWidth: 1 }}>
          <AppText variant="heading" style={{ color: colors.success }}>{feedbackMsg}</AppText>
        </Card>
      ) : (
        <Button label={t.listening.submitAnswers} disabled={!allAnswered || saving} onPress={() => { void handleSubmit(); }} />
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  lessonTabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  lessonTab: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1 },
  dialogueCard: { gap: 10 },
  lines: { gap: 8 },
  lineBox: { padding: 10, borderRadius: radius.md, gap: 6 },
  lineHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  listenBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  noteBox: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, padding: 8, borderRadius: radius.sm, borderWidth: StyleSheet.hairlineWidth, marginTop: 2 },
  noteText: { flex: 1 },
  toggleRow: { gap: 6 },
  phrasesCard: { gap: 10 },
  phraseRow: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 10, gap: 4 },
  phraseHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  qCard: { gap: 10 },
  options: { gap: 8 },
  optBtn: { paddingHorizontal: 14, paddingVertical: 11, borderRadius: radius.md, borderWidth: 1.5 },
  ltr: { writingDirection: 'ltr', textAlign: 'left' },
});
