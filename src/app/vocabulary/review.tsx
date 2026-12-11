import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import {
  buildReviewQueue,
  createInitialCard,
  previewIntervals,
  type ReviewRating,
} from '@/features/vocabulary/srs';
import { VOCAB_WORDS, type VocabWord } from '@/features/vocabulary/words';
import { speakEnglish, stopSpeaking } from '@/services/speech';
import { useProfile } from '@/store/profileStore';
import { useSettings } from '@/store/settingsStore';
import { useVocab } from '@/store/vocabStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/colors';
import { fmt } from '@/i18n/format';
import { useT } from '@/i18n';

export default function VocabularyReviewScreen() {
  const t = useT();
  const router = useRouter();
  const { colors } = useTheme();
  const profile = useProfile((s) => s.profile);
  const sessionCardLimit = useSettings((s) => s.sessionCardLimit);
  const autoPlayAudio = useSettings((s) => s.autoPlayAudio);
  const showPhonetics = useSettings((s) => s.showPhonetics);
  const showArabicHints = useSettings((s) => s.showArabicHints);
  const progress = useVocab((s) => s.progress);
  const savedIds = useVocab((s) => s.savedIds);
  const toggleSaved = useVocab((s) => s.toggleSaved);
  const submitReview = useVocab((s) => s.submitReview);
  const completeSession = useVocab((s) => s.completeSession);

  useEffect(() => () => stopSpeaking(), []);

  const initialQueue = useMemo(
    () => buildReviewQueue(VOCAB_WORDS, progress, profile?.level ?? 'A1', undefined, sessionCardLimit),
    // Freeze initial queue for the active session
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const [queue, setQueue] = useState<VocabWord[]>(initialQueue);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);
  const [done, setDone] = useState(initialQueue.length === 0);
  const startedAtRef = useRef(Date.now());

  const currentWord = queue[index];
  const isSaved = currentWord ? savedIds.has(currentWord.id) : false;

  useEffect(() => {
    if (autoPlayAudio && currentWord && !done) {
      speakEnglish(currentWord.word, false);
    }
  }, [autoPlayAudio, currentWord, done]);

  const currentState = currentWord
    ? (progress.get(currentWord.id) ?? createInitialCard(currentWord.id))
    : null;
  const intervals = useMemo(
    () => (currentState ? previewIntervals(currentState) : null),
    [currentState],
  );

  function formatInterval(days: number): string {
    return days === 0 ? t.vocab.intervalToday : fmt(t.vocab.intervalDays, { n: days });
  }

  async function handleRate(rating: ReviewRating) {
    if (!currentWord || busy) return;
    stopSpeaking();
    setBusy(true);
    try {
      const res = await submitReview(currentWord.id, rating);
      const nextXp = xpEarned + res.xpEarned;
      const nextReviewed = reviewedCount + 1;
      const nextCorrect = correctCount + (rating === 'again' ? 0 : 1);
      setXpEarned(nextXp);
      setReviewedCount(nextReviewed);
      setCorrectCount(nextCorrect);

      const nextIndex = index + 1;
      if (nextIndex >= queue.length) {
        const elapsedMinutes = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 60000));
        await completeSession(elapsedMinutes);
        setDone(true);
      } else {
        setIndex(nextIndex);
        setRevealed(false);
      }
    } finally {
      setBusy(false);
    }
  }

  function restartPractice() {
    stopSpeaking();
    const nextQueue = buildReviewQueue(
      VOCAB_WORDS,
      useVocab.getState().progress,
      profile?.level ?? 'A1',
      undefined,
      sessionCardLimit,
    );
    startedAtRef.current = Date.now();
    setQueue(nextQueue);
    setIndex(0);
    setRevealed(false);
    setReviewedCount(0);
    setCorrectCount(0);
    setXpEarned(0);
    setDone(nextQueue.length === 0);
  }

  if (done) {
    const accuracy = reviewedCount > 0 ? Math.round((correctCount / reviewedCount) * 100) : 100;
    return (
      <Screen>
        <BackButton />
        <Card style={s.doneCard}>
          <View style={[s.doneIcon, { backgroundColor: colors.surfaceAlt }]}>
            <Ionicons name="checkmark-done-circle" size={44} color={colors.success} />
          </View>
          <AppText variant="title" style={s.centerText}>{t.vocab.sessionDoneTitle}</AppText>
          <AppText muted style={s.centerText}>{t.vocab.sessionDoneBody}</AppText>
        </Card>

        <View style={s.tiles}>
          <StatTile icon="layers-outline" color={colors.secondary} value={String(reviewedCount)} label={t.vocab.reviewedCount} />
          <StatTile icon="star" color={colors.accent} value={`+${xpEarned}`} label={t.vocab.xpEarned} />
          <StatTile icon="pulse-outline" color={colors.success} value={`${accuracy}%`} label={t.vocab.accuracy} />
        </View>

        <View style={s.doneActions}>
          <Button label={t.vocab.backToVocab} onPress={() => router.back()} />
          <Button variant="ghost" label={t.vocab.practiceMore} onPress={restartPractice} />
        </View>
      </Screen>
    );
  }

  const progressRatio = queue.length > 0 ? index / queue.length : 0;

  return (
    <Screen>
      <View style={s.headerRow}>
        <BackButton />
        <AppText variant="heading" style={s.headerTitle}>{t.vocab.sessionTitle}</AppText>
        <AppText variant="caption" muted>
          {fmt(t.vocab.cardProgress, { current: index + 1, total: queue.length })}
        </AppText>
      </View>

      <ProgressBar value={progressRatio} />

      {currentWord ? (
        <Pressable
          onPress={() => setRevealed(true)}
          accessibilityRole="button"
          accessibilityLabel={revealed ? currentWord.word : t.vocab.tapToFlip}
        >
          <Card style={s.flashcard}>
            <View style={s.cardMeta}>
              <View style={s.metaPills}>
                <View style={[s.pill, { backgroundColor: colors.surfaceAlt }]}>
                  <AppText variant="caption" style={{ color: colors.secondary }}>{currentWord.level}</AppText>
                </View>
                <View style={[s.pill, { backgroundColor: colors.surfaceAlt }]}>
                  <AppText variant="caption" muted>{t.vocab.pos[currentWord.partOfSpeech]}</AppText>
                </View>
              </View>
              <Pressable
                onPress={() => { void toggleSaved(currentWord.id); }}
                accessibilityRole="button"
                accessibilityLabel={isSaved ? t.vocab.savedWord : t.vocab.saveWord}
                accessibilityState={{ selected: isSaved }}
                hitSlop={8}
                style={[s.bookmarkBtn, { backgroundColor: colors.surfaceAlt }]}
              >
                <Ionicons
                  name={isSaved ? 'bookmark' : 'bookmark-outline'}
                  size={18}
                  color={isSaved ? colors.accent : colors.textMuted}
                />
              </Pressable>
            </View>

            <View style={s.wordCenter}>
              <AppText variant="title" style={[s.bigWord, s.ltrText]}>{currentWord.word}</AppText>
              {showPhonetics ? (
                <AppText muted style={s.ltrText}>{currentWord.phonetic}</AppText>
              ) : null}
              <View style={s.audioRow}>
                <Pressable
                  onPress={() => speakEnglish(currentWord.word, false)}
                  accessibilityRole="button"
                  accessibilityLabel={t.vocab.listen}
                  style={[s.audioBtn, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
                >
                  <Ionicons name="volume-high-outline" size={16} color={colors.secondary} />
                  <AppText variant="caption" style={{ color: colors.secondary }}>{t.vocab.listen}</AppText>
                </Pressable>
                <Pressable
                  onPress={() => speakEnglish(currentWord.word, true)}
                  accessibilityRole="button"
                  accessibilityLabel={t.vocab.listenSlow}
                  style={[s.audioBtn, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
                >
                  <Ionicons name="speedometer-outline" size={16} color={colors.textMuted} />
                  <AppText variant="caption" muted>{t.vocab.listenSlow}</AppText>
                </Pressable>
              </View>
            </View>

            {revealed ? (
              <View style={[s.answerBox, { borderTopColor: colors.border }]}>
                {showArabicHints ? (
                  <AppText variant="heading" style={s.centerText}>{currentWord.meaningAr}</AppText>
                ) : null}
                <AppText variant="caption" muted style={[s.centerText, s.ltrText]}>{currentWord.meaningEn}</AppText>

                <View style={[s.examplePanel, { backgroundColor: colors.surfaceAlt }]}>
                  <View style={s.exampleHeader}>
                    <AppText variant="caption" style={{ color: colors.secondary }}>{t.vocab.example}</AppText>
                    <Pressable
                      onPress={() => speakEnglish(currentWord.exampleEn, false)}
                      accessibilityRole="button"
                      accessibilityLabel={t.vocab.listen}
                      style={s.exampleAudioBtn}
                    >
                      <Ionicons name="volume-high-outline" size={15} color={colors.secondary} />
                      <AppText variant="caption" style={{ color: colors.secondary }}>{t.vocab.listen}</AppText>
                    </Pressable>
                  </View>
                  <AppText style={s.ltrText}>{currentWord.exampleEn}</AppText>
                  {showArabicHints ? <AppText muted>{currentWord.exampleAr}</AppText> : null}
                </View>
              </View>
            ) : (
              <AppText variant="caption" muted style={s.centerText}>{t.vocab.tapToFlip}</AppText>
            )}
          </Card>
        </Pressable>
      ) : null}

      {!revealed ? (
        <Button label={t.vocab.showAnswer} onPress={() => setRevealed(true)} />
      ) : intervals ? (
        <View style={s.ratingSection}>
          <AppText variant="caption" muted style={s.centerText}>{t.vocab.ratePrompt}</AppText>
          <View style={s.ratingGrid}>
            {(
              [
                { key: 'again', color: colors.danger },
                { key: 'hard', color: colors.warning },
                { key: 'good', color: colors.secondary },
                { key: 'easy', color: colors.success },
              ] as const
            ).map((item) => (
              <Pressable
                key={item.key}
                disabled={busy}
                onPress={() => { void handleRate(item.key); }}
                accessibilityRole="button"
                accessibilityLabel={t.vocab.ratings[item.key]}
                style={({ pressed }) => [
                  s.rateBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: item.color,
                    opacity: busy ? 0.5 : pressed ? 0.8 : 1,
                  },
                ]}
              >
                <AppText variant="caption" style={{ color: item.color }}>
                  {t.vocab.ratings[item.key]}
                </AppText>
                <AppText variant="caption" muted>
                  {formatInterval(intervals[item.key])}
                </AppText>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
    </Screen>
  );
}

const s = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  headerTitle: { flex: 1 },
  flashcard: { paddingVertical: 24, gap: 20 },
  cardMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  metaPills: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  bookmarkBtn: { width: 34, height: 34, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  wordCenter: { alignItems: 'center', gap: 6, paddingVertical: 12 },
  bigWord: { fontSize: 32, lineHeight: 44, textAlign: 'center' },
  audioRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  audioBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  answerBox: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 18, gap: 10 },
  examplePanel: { padding: 12, borderRadius: radius.md, gap: 4, marginTop: 4 },
  exampleHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  exampleAudioBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ratingSection: { gap: 10 },
  ratingGrid: { flexDirection: 'row', gap: 8 },
  rateBtn: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderRadius: radius.md,
    borderWidth: 1.5,
    alignItems: 'center',
    gap: 2,
  },
  doneCard: { alignItems: 'center', paddingVertical: 28, gap: 10 },
  doneIcon: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  tiles: { flexDirection: 'row', gap: 10 },
  doneActions: { gap: 10 },
  centerText: { textAlign: 'center' },
  ltrText: { writingDirection: 'ltr', textAlign: 'center' },
});
