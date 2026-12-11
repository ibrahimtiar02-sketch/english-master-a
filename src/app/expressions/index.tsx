import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { BackButton } from '@/components/BackButton';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { EXPRESSIONS, type ExpressionCategory } from '@/features/expressions/phrases';
import { speakEnglish, stopSpeaking } from '@/services/speech';
import { usePractice } from '@/store/practiceStore';
import { useSettings } from '@/store/settingsStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/colors';
import { useT } from '@/i18n';

type CatFilter = 'all' | ExpressionCategory;

export default function ExpressionsScreen() {
  const t = useT();
  const { colors } = useTheme();
  const lang = useSettings((s) => s.language);
  const items = usePractice((s) => s.items);
  const completeItem = usePractice((s) => s.completeItem);
  const [cat, setCat] = useState<CatFilter>('all');

  useEffect(() => () => stopSpeaking(), []);

  const filtered = useMemo(
    () => (cat === 'all' ? EXPRESSIONS : EXPRESSIONS.filter((e) => e.category === cat)),
    [cat],
  );

  return (
    <Screen>
      <BackButton />
      <View>
        <AppText variant="title" accessibilityRole="header">{t.expressions.title}</AppText>
        <AppText muted>{t.expressions.subtitle}</AppText>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
        {(['all', 'everyday', 'work', 'travel', 'polite'] as CatFilter[]).map((c) => {
          const active = cat === c;
          return (
            <Pressable
              key={c}
              onPress={() => setCat(c)}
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
                {t.expressions.categories[c]}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={s.list}>
        {filtered.map((exp) => {
          const learned = items.get(exp.id)?.completed ?? false;
          return (
            <Card key={exp.id} style={s.card}>
              <View style={s.topRow}>
                <View style={[s.pill, { backgroundColor: colors.surfaceAlt }]}>
                  <AppText variant="caption" style={{ color: colors.secondary }}>
                    {exp.level} · {t.expressions.categories[exp.category]}
                  </AppText>
                </View>
                <View style={s.topRight}>
                  <Pressable
                    onPress={() => speakEnglish(exp.phrase)}
                    accessibilityRole="button"
                    accessibilityLabel={`${t.vocab.listen}: ${exp.phrase}`}
                    hitSlop={6}
                    style={[s.audioPill, { backgroundColor: colors.surfaceAlt }]}
                  >
                    <Ionicons name="volume-high-outline" size={15} color={colors.secondary} />
                    <AppText variant="caption" style={{ color: colors.secondary }}>{t.vocab.listen}</AppText>
                  </Pressable>
                  {learned ? (
                    <View style={s.doneTag}>
                      <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                      <AppText variant="caption" style={{ color: colors.success }}>{t.expressions.learnedBadge}</AppText>
                    </View>
                  ) : null}
                </View>
              </View>

              <AppText variant="heading" style={s.ltr}>{exp.phrase}</AppText>
              <AppText>{exp.meaningAr}</AppText>
              <AppText variant="caption" muted>{t.expressions.literal}: {exp.literalAr}</AppText>
              <AppText variant="caption" muted>{lang === 'ar' ? exp.usageAr : exp.usageEn}</AppText>

              <View style={[s.exampleBox, { backgroundColor: colors.surfaceAlt }]}>
                <View style={s.exampleRow}>
                  <AppText style={[s.ltr, s.exampleText]}>{exp.exampleEn}</AppText>
                  <Pressable
                    onPress={() => speakEnglish(exp.exampleEn)}
                    accessibilityRole="button"
                    accessibilityLabel={t.vocab.listen}
                    hitSlop={6}
                  >
                    <Ionicons name="volume-high-outline" size={16} color={colors.secondary} />
                  </Pressable>
                </View>
                <AppText variant="caption" muted>{exp.exampleAr}</AppText>
              </View>

              {!learned ? (
                <Button
                  label={t.expressions.learnedBtn}
                  onPress={() => { void completeItem(exp.id, 'expressions', 100, 5, 1); }}
                />
              ) : null}
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  chips: { gap: 8, paddingVertical: 2 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1 },
  list: { gap: 12 },
  card: { gap: 8 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  audioPill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  doneTag: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  exampleBox: { padding: 10, borderRadius: radius.md, gap: 4 },
  exampleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  exampleText: { flex: 1 },
  ltr: { writingDirection: 'ltr', textAlign: 'left' },
});
