import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { BackButton } from '@/components/BackButton';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { WISDOM_QUOTES, type QuoteCategory } from '@/features/quotes/quotes';
import { speakEnglish, stopSpeaking } from '@/services/speech';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/colors';
import { useT } from '@/i18n';

type Filter = 'all' | QuoteCategory;
const CATEGORIES: Filter[] = ['all', 'life', 'success', 'learning', 'leadership'];

export default function QuotesScreen() {
  const t = useT();
  const { colors } = useTheme();
  const [category, setCategory] = useState<Filter>('all');

  useEffect(() => () => stopSpeaking(), []);

  const filtered = useMemo(
    () => (category === 'all' ? WISDOM_QUOTES : WISDOM_QUOTES.filter((q) => q.category === category)),
    [category],
  );

  return (
    <Screen>
      <BackButton />
      <View>
        <AppText variant="title" accessibilityRole="header">{t.quotes.title}</AppText>
        <AppText muted>{t.quotes.subtitle}</AppText>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <Pressable
              key={cat}
              onPress={() => setCategory(cat)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[
                s.chip,
                {
                  backgroundColor: active ? colors.secondary : colors.surface,
                  borderColor: active ? colors.secondary : colors.border,
                },
              ]}
            >
              <AppText variant="caption" style={{ color: active ? colors.onSecondary : colors.text }}>
                {t.quotes.categories[cat]}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={s.list}>
        {filtered.map((q) => (
          <Card key={q.id} style={s.card}>
            <View style={s.topRow}>
              <View style={[s.pill, { backgroundColor: colors.surfaceAlt }]}>
                <AppText variant="caption" style={{ color: colors.secondary }}>
                  {t.quotes.categories[q.category]}
                </AppText>
              </View>
              <View style={s.audioRow}>
                <Pressable
                  onPress={() => speakEnglish(q.textEn, false)}
                  accessibilityRole="button"
                  accessibilityLabel={t.vocab.listen}
                  style={[s.audioBtn, { backgroundColor: colors.surfaceAlt }]}
                >
                  <Ionicons name="volume-high-outline" size={15} color={colors.secondary} />
                  <AppText variant="caption" style={{ color: colors.secondary }}>{t.vocab.listen}</AppText>
                </Pressable>
                <Pressable
                  onPress={() => speakEnglish(q.textEn, true)}
                  accessibilityRole="button"
                  accessibilityLabel={t.vocab.listenSlow}
                  style={[s.audioBtn, { backgroundColor: colors.surfaceAlt }]}
                >
                  <Ionicons name="speedometer-outline" size={15} color={colors.textMuted} />
                  <AppText variant="caption" muted>{t.vocab.listenSlow}</AppText>
                </Pressable>
              </View>
            </View>

            <AppText variant="heading" style={s.ltr}>“{q.textEn}”</AppText>
            <AppText variant="caption" muted style={s.ltr}>— {q.authorEn}</AppText>

            <View style={[s.divider, { backgroundColor: colors.border }]} />

            <AppText>{q.textAr}</AppText>
            <AppText variant="caption" muted>— {q.authorAr}</AppText>

            <View style={[s.noteBox, { backgroundColor: colors.surfaceAlt }]}>
              <Ionicons name="bulb-outline" size={16} color={colors.accent} />
              <AppText variant="caption" style={s.noteText}>{q.explanationAr}</AppText>
            </View>
          </Card>
        ))}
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
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  audioRow: { flexDirection: 'row', gap: 6 },
  audioBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.pill },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: 2 },
  noteBox: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, padding: 10, borderRadius: radius.md, marginTop: 2 },
  noteText: { flex: 1 },
  ltr: { writingDirection: 'ltr', textAlign: 'left' },
});
