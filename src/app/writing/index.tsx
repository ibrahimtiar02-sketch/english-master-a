import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { BackButton } from '@/components/BackButton';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { WRITING_PROMPTS, type WritingPrompt } from '@/features/writing/prompts';
import { countWords, evaluateWriting, type WritingEvaluation } from '@/features/writing/evaluator';
import { usePractice } from '@/store/practiceStore';
import { useSettings } from '@/store/settingsStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/colors';
import { font } from '@/theme/fonts';
import { fmt } from '@/i18n/format';
import { useT } from '@/i18n';

export default function WritingScreen() {
  const t = useT();
  const { colors } = useTheme();
  const lang = useSettings((s) => s.language);
  const writings = usePractice((s) => s.writings);
  const submitWriting = usePractice((s) => s.submitWriting);

  const [selected, setSelected] = useState<WritingPrompt>(WRITING_PROMPTS[0]);
  const [text, setText] = useState('');
  const [showSample, setShowSample] = useState(false);
  const [evaluation, setEvaluation] = useState<WritingEvaluation | null>(null);
  const [saving, setSaving] = useState(false);

  const words = useMemo(() => countWords(text), [text]);

  function pickPrompt(p: WritingPrompt) {
    setSelected(p);
    setText('');
    setShowSample(false);
    setEvaluation(null);
  }

  async function handleEvaluate() {
    if (!text.trim() || saving) return;
    setSaving(true);
    try {
      const res = evaluateWriting(text, selected);
      await submitWriting(selected.id, text.trim(), res.wordCount, res.score, res.xpEarned);
      setEvaluation(res);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen>
      <BackButton />
      <View>
        <AppText variant="title" accessibilityRole="header">{t.writing.title}</AppText>
        <AppText muted>{t.writing.subtitle}</AppText>
      </View>

      <View style={s.tabs}>
        {WRITING_PROMPTS.map((p) => {
          const active = selected.id === p.id;
          return (
            <Pressable
              key={p.id}
              onPress={() => pickPrompt(p)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[
                s.tab,
                {
                  backgroundColor: active ? colors.secondary : colors.surface,
                  borderColor: active ? colors.secondary : colors.border,
                },
              ]}
            >
              <AppText variant="caption" style={{ color: active ? colors.onSecondary : colors.text }}>
                {p.level} · {lang === 'ar' ? p.titleAr : p.titleEn}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      <Card style={s.promptCard}>
        <AppText variant="heading">{lang === 'ar' ? selected.titleAr : selected.titleEn}</AppText>
        <AppText>{lang === 'ar' ? selected.promptAr : selected.promptEn}</AppText>
        <AppText variant="caption" muted>{fmt(t.writing.targetWords, { n: selected.minWords })}</AppText>
        <View style={s.kwRow}>
          <AppText variant="caption" style={{ color: colors.secondary }}>{t.writing.suggestedWords}:</AppText>
          {selected.suggestedWords.map((kw) => (
            <View key={kw} style={[s.kwPill, { backgroundColor: colors.surfaceAlt }]}>
              <AppText variant="caption" style={s.ltr}>{kw}</AppText>
            </View>
          ))}
        </View>
      </Card>

      <Card style={s.editorCard}>
        <TextInput
          value={text}
          onChangeText={(v) => { setText(v); if (evaluation) setEvaluation(null); }}
          placeholder={t.writing.placeholder}
          placeholderTextColor={colors.textMuted}
          multiline
          textAlignVertical="top"
          style={[s.textarea, { color: colors.text, backgroundColor: colors.surfaceAlt }]}
        />
        <View style={s.editorFooter}>
          <AppText variant="caption" muted>{fmt(t.writing.wordCount, { n: words })}</AppText>
          <Pressable onPress={() => setShowSample((v) => !v)}>
            <AppText variant="caption" style={{ color: colors.secondary }}>
              {showSample ? t.writing.hideSample : t.writing.showSample}
            </AppText>
          </Pressable>
        </View>
        {showSample ? (
          <View style={[s.sampleBox, { backgroundColor: colors.surfaceAlt }]}>
            <AppText variant="caption" style={s.ltr}>{selected.sampleEn}</AppText>
          </View>
        ) : null}
        <Button label={t.writing.evaluateBtn} disabled={!text.trim() || saving} onPress={() => { void handleEvaluate(); }} />
      </Card>

      {evaluation ? (
        <Card style={{ borderColor: colors.success, borderWidth: 1, gap: 8 }}>
          <AppText variant="heading" style={{ color: colors.success }}>
            {fmt(t.writing.resultTitle, { score: evaluation.score, xp: evaluation.xpEarned })}
          </AppText>
          {(lang === 'ar' ? evaluation.feedbackAr : evaluation.feedbackEn).map((line, i) => (
            <AppText key={i} variant="caption">{line}</AppText>
          ))}
        </Card>
      ) : null}

      {writings.length > 0 ? (
        <>
          <AppText variant="heading">{t.writing.recentTitle}</AppText>
          {writings.slice(0, 3).map((w) => (
            <Card key={w.id} style={s.draftCard}>
              <View style={s.editorFooter}>
                <AppText variant="caption" style={{ color: colors.secondary }}>{w.score}%</AppText>
                <AppText variant="caption" muted>{fmt(t.writing.wordCount, { n: w.wordCount })}</AppText>
              </View>
              <AppText variant="caption" numberOfLines={2} style={s.ltr}>{w.content}</AppText>
            </Card>
          ))}
        </>
      ) : null}
    </Screen>
  );
}

const s = StyleSheet.create({
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tab: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1 },
  promptCard: { gap: 8 },
  kwRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  kwPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill },
  editorCard: { gap: 10 },
  textarea: {
    minHeight: 130,
    borderRadius: radius.md,
    padding: 14,
    fontFamily: font.regular,
    fontSize: 15,
    writingDirection: 'ltr',
    textAlign: 'left',
  },
  editorFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sampleBox: { padding: 10, borderRadius: radius.md },
  draftCard: { gap: 4 },
  ltr: { writingDirection: 'ltr', textAlign: 'left' },
});
