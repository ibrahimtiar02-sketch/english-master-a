import React, { useMemo, useState } from 'react';
import { I18nManager, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { BackButton } from '@/components/BackButton';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { ProgressBar } from '@/components/ProgressBar';
import { LEVELS, type Level } from '@/features/onboarding/model';
import { GRAMMAR_LESSONS } from '@/features/grammar/lessons';
import { useGrammar } from '@/store/grammarStore';
import { useSettings } from '@/store/settingsStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/colors';
import { fmt } from '@/i18n/format';
import { useT } from '@/i18n';

type LevelFilter = 'ALL' | Level;

export default function GrammarHubScreen() {
  const t = useT();
  const router = useRouter();
  const { colors } = useTheme();
  const lang = useSettings((s) => s.language);
  const progress = useGrammar((s) => s.progress);
  const [filter, setFilter] = useState<LevelFilter>('ALL');

  const completedCount = useMemo(() => {
    let n = 0;
    for (const p of progress.values()) {
      if (p.completed) n += 1;
    }
    return n;
  }, [progress]);

  const lessons = useMemo(
    () => (filter === 'ALL' ? GRAMMAR_LESSONS : GRAMMAR_LESSONS.filter((l) => l.level === filter)),
    [filter],
  );

  return (
    <Screen>
      <BackButton />
      <View>
        <AppText variant="title" accessibilityRole="header">{t.grammar.title}</AppText>
        <AppText muted>{t.grammar.subtitle}</AppText>
      </View>

      <Card style={s.progressCard}>
        <AppText variant="caption" muted>
          {fmt(t.grammar.completedCount, { done: completedCount, total: GRAMMAR_LESSONS.length })}
        </AppText>
        <ProgressBar value={GRAMMAR_LESSONS.length > 0 ? completedCount / GRAMMAR_LESSONS.length : 0} />
      </Card>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
        {(['ALL', ...LEVELS] as LevelFilter[]).map((lvl) => {
          const active = filter === lvl;
          return (
            <Pressable
              key={lvl}
              onPress={() => setFilter(lvl)}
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
                {lvl === 'ALL' ? t.grammar.filterAll : lvl}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={s.list}>
        {lessons.map((lesson) => {
          const item = progress.get(lesson.id);
          const done = item?.completed ?? false;
          return (
            <Pressable
              key={lesson.id}
              onPress={() => router.push(`/grammar/${lesson.id}`)}
              accessibilityRole="button"
              accessibilityLabel={lang === 'ar' ? lesson.titleAr : lesson.titleEn}
            >
              <Card style={s.lessonCard}>
                <View style={s.lessonTop}>
                  <View style={[s.levelPill, { backgroundColor: colors.surfaceAlt }]}>
                    <AppText variant="caption" style={{ color: colors.secondary }}>{lesson.level}</AppText>
                  </View>
                  <View style={s.flex}>
                    <AppText variant="heading">
                      {lang === 'ar' ? lesson.titleAr : lesson.titleEn}
                    </AppText>
                    <AppText variant="caption" muted style={s.ltr}>{lesson.titleEn}</AppText>
                  </View>
                  <Ionicons
                    name={done ? 'checkmark-circle' : (I18nManager.isRTL ? 'chevron-back' : 'chevron-forward')}
                    size={22}
                    color={done ? colors.success : colors.textMuted}
                  />
                </View>
                <AppText variant="caption" muted>
                  {lang === 'ar' ? lesson.summaryAr : lesson.summaryEn}
                </AppText>
                {done && item ? (
                  <AppText variant="caption" style={{ color: colors.success }}>
                    {fmt(t.grammar.completedBadge, { score: item.bestScore })}
                  </AppText>
                ) : null}
              </Card>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  progressCard: { gap: 8 },
  chips: { gap: 8, paddingVertical: 2 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1 },
  list: { gap: 12 },
  lessonCard: { gap: 8 },
  lessonTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  levelPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  flex: { flex: 1 },
  ltr: { writingDirection: 'ltr', textAlign: 'left' },
});
