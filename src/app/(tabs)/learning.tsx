import React, { useMemo, useState } from 'react';
import { I18nManager, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { ProgressBar } from '@/components/ProgressBar';
import { isDue } from '@/features/vocabulary/srs';
import { GRAMMAR_LESSONS } from '@/features/grammar/lessons';
import { LEVELS, type Level } from '@/features/onboarding/model';
import { buildLevelCurriculum, type CurriculumUnit } from '@/features/learning/curriculum';
import { useProfile } from '@/store/profileStore';
import { useVocab } from '@/store/vocabStore';
import { useGrammar } from '@/store/grammarStore';
import { usePractice } from '@/store/practiceStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/colors';
import { localDateKey } from '@/utils/date';
import { fmt } from '@/i18n/format';
import { useT } from '@/i18n';

const UNIT_ICONS: Record<CurriculumUnit['key'], keyof typeof Ionicons.glyphMap> = {
  vocab: 'text-outline',
  grammar: 'library-outline',
  listening: 'headset-outline',
  speaking: 'mic-outline',
  writing: 'trophy-outline',
};

export default function LearningScreen() {
  const t = useT();
  const router = useRouter();
  const { colors } = useTheme();
  const profile = useProfile((s) => s.profile);
  const vocabProgress = useVocab((s) => s.progress);
  const grammarProgress = useGrammar((s) => s.progress);
  const practiceItems = usePractice((s) => s.items);

  const [selectedLevel, setSelectedLevel] = useState<Level>(profile?.level ?? 'A1');

  const dueCount = useMemo(() => {
    const todayKey = localDateKey();
    let count = 0;
    for (const card of vocabProgress.values()) {
      if (isDue(card, todayKey)) count += 1;
    }
    return count;
  }, [vocabProgress]);

  const grammarDone = useMemo(() => {
    let count = 0;
    for (const p of grammarProgress.values()) {
      if (p.completed) count += 1;
    }
    return count;
  }, [grammarProgress]);

  const curriculum = useMemo(() => {
    const learnedIds = new Set<string>();
    for (const [id, card] of vocabProgress.entries()) {
      if (card.totalReviews > 0) learnedIds.add(id);
    }
    const doneGrammarIds = new Set<string>();
    for (const [id, p] of grammarProgress.entries()) {
      if (p.completed) doneGrammarIds.add(id);
    }
    const donePracticeIds = new Set<string>(practiceItems.keys());
    return buildLevelCurriculum(selectedLevel, learnedIds, doneGrammarIds, donePracticeIds);
  }, [selectedLevel, vocabProgress, grammarProgress, practiceItems]);

  const chevron = I18nManager.isRTL ? 'chevron-back' : 'chevron-forward';

  return (
    <Screen title={t.learning.title}>
      <View style={s.sectionHeader}>
        <AppText variant="heading">{t.learning.pathTitle}</AppText>
        <AppText variant="caption" muted>{t.learning.pathSubtitle}</AppText>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.levelChips}>
        {LEVELS.map((lvl) => {
          const active = selectedLevel === lvl;
          return (
            <Pressable
              key={lvl}
              onPress={() => setSelectedLevel(lvl)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[
                s.levelChip,
                {
                  backgroundColor: active ? colors.secondary : colors.surface,
                  borderColor: active ? colors.secondary : colors.border,
                },
              ]}
            >
              <AppText variant="caption" style={{ color: active ? colors.onSecondary : colors.text }}>
                {t.levels[lvl].title}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>

      <Card style={s.progressCard}>
        <View style={s.progressTop}>
          <AppText variant="heading">{t.levels[selectedLevel].title}</AppText>
          <AppText variant="caption" style={{ color: colors.secondary }}>
            {fmt(t.learning.levelProgress, { n: curriculum.completionPercent })}
          </AppText>
        </View>
        <ProgressBar value={curriculum.completionPercent / 100} />

        <View style={s.unitsList}>
          {curriculum.units.map((unit) => {
            const title = t.learning.units[unit.key].title;
            const desc = t.learning.units[unit.key].desc;
            const showCount = unit.key === 'vocab' || unit.key === 'grammar' || unit.key === 'listening';
            return (
              <Pressable
                key={unit.step}
                onPress={() => router.push(unit.route)}
                accessibilityRole="button"
                accessibilityLabel={`${unit.step}. ${title}`}
                style={({ pressed }) => [
                  s.unitRow,
                  { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                  pressed && s.pressed,
                ]}
              >
                <View style={[s.stepBadge, { backgroundColor: colors.secondary }]}>
                  <AppText variant="caption" style={{ color: colors.onSecondary }}>{unit.step}</AppText>
                </View>
                <View style={s.flex}>
                  <AppText variant="heading">{title}</AppText>
                  <AppText variant="caption" muted>{desc}</AppText>
                </View>
                {showCount ? (
                  <View style={[s.badge, { backgroundColor: colors.surface }]}>
                    <AppText variant="caption" style={{ color: colors.secondary }}>
                      {unit.completedItems}/{unit.totalItems}
                    </AppText>
                  </View>
                ) : (
                  <Ionicons name={UNIT_ICONS[unit.key]} size={18} color={colors.secondary} />
                )}
                <Ionicons name={chevron} size={18} color={colors.textMuted} />
              </Pressable>
            );
          })}
        </View>
      </Card>

      <AppText variant="heading" style={s.modulesTitle}>{t.learning.allModulesTitle}</AppText>

      <Pressable onPress={() => router.push('/placement')} accessibilityRole="button" accessibilityLabel={t.learning.placement}>
        <Card style={s.row}>
          <View style={[s.icon, { backgroundColor: colors.surfaceAlt }]}>
            <Ionicons name="ribbon-outline" size={22} color={colors.accent} />
          </View>
          <View style={s.flex}>
            <AppText variant="heading">{t.learning.placement}</AppText>
            <AppText variant="caption" muted>{t.learning.placementSubtitle}</AppText>
          </View>
          <Ionicons name={chevron} size={20} color={colors.textMuted} />
        </Card>
      </Pressable>

      <Pressable onPress={() => router.push('/quotes')} accessibilityRole="button" accessibilityLabel={t.learning.quotes}>
        <Card style={s.row}>
          <View style={[s.icon, { backgroundColor: colors.surfaceAlt }]}>
            <Ionicons name="sparkles-outline" size={22} color={colors.secondary} />
          </View>
          <View style={s.flex}>
            <AppText variant="heading">{t.learning.quotes}</AppText>
            <AppText variant="caption" muted>{t.learning.quotesSubtitle}</AppText>
          </View>
          <Ionicons name={chevron} size={20} color={colors.textMuted} />
        </Card>
      </Pressable>

      <Pressable onPress={() => router.push('/vocabulary')} accessibilityRole="button" accessibilityLabel={t.learning.vocabulary}>
        <Card style={s.row}>
          <View style={[s.icon, { backgroundColor: colors.surfaceAlt }]}>
            <Ionicons name="text-outline" size={22} color={colors.secondary} />
          </View>
          <View style={s.flex}>
            <AppText variant="heading">{t.learning.vocabulary}</AppText>
            <AppText variant="caption" muted>{t.learning.vocabSubtitle}</AppText>
          </View>
          {dueCount > 0 ? (
            <View style={[s.badge, { backgroundColor: colors.surfaceAlt }]}>
              <AppText variant="caption" style={{ color: colors.warning }}>
                {fmt(t.learning.vocabDueBadge, { n: dueCount })}
              </AppText>
            </View>
          ) : null}
          <Ionicons name={chevron} size={20} color={colors.textMuted} />
        </Card>
      </Pressable>

      <Pressable onPress={() => router.push('/grammar')} accessibilityRole="button" accessibilityLabel={t.learning.grammar}>
        <Card style={s.row}>
          <View style={[s.icon, { backgroundColor: colors.surfaceAlt }]}>
            <Ionicons name="library-outline" size={22} color={colors.secondary} />
          </View>
          <View style={s.flex}>
            <AppText variant="heading">{t.learning.grammar}</AppText>
            <AppText variant="caption" muted>{t.learning.grammarSubtitle}</AppText>
          </View>
          <View style={[s.badge, { backgroundColor: colors.surfaceAlt }]}>
            <AppText variant="caption" style={{ color: colors.secondary }}>
              {fmt(t.learning.grammarDoneBadge, { done: grammarDone, total: GRAMMAR_LESSONS.length })}
            </AppText>
          </View>
          <Ionicons name={chevron} size={20} color={colors.textMuted} />
        </Card>
      </Pressable>

      <Pressable onPress={() => router.push('/listening')} accessibilityRole="button" accessibilityLabel={t.learning.listening}>
        <Card style={s.row}>
          <View style={[s.icon, { backgroundColor: colors.surfaceAlt }]}>
            <Ionicons name="headset-outline" size={22} color={colors.secondary} />
          </View>
          <View style={s.flex}>
            <AppText variant="heading">{t.learning.listening}</AppText>
            <AppText variant="caption" muted>{t.learning.listeningSubtitle}</AppText>
          </View>
          <Ionicons name={chevron} size={20} color={colors.textMuted} />
        </Card>
      </Pressable>

      <Pressable onPress={() => router.push('/expressions')} accessibilityRole="button" accessibilityLabel={t.learning.expressions}>
        <Card style={s.row}>
          <View style={[s.icon, { backgroundColor: colors.surfaceAlt }]}>
            <Ionicons name="chatbubbles-outline" size={22} color={colors.secondary} />
          </View>
          <View style={s.flex}>
            <AppText variant="heading">{t.learning.expressions}</AppText>
            <AppText variant="caption" muted>{t.learning.expressionsSubtitle}</AppText>
          </View>
          <Ionicons name={chevron} size={20} color={colors.textMuted} />
        </Card>
      </Pressable>

      <Pressable onPress={() => router.push('/writing')} accessibilityRole="button" accessibilityLabel={t.learning.writing}>
        <Card style={s.row}>
          <View style={[s.icon, { backgroundColor: colors.surfaceAlt }]}>
            <Ionicons name="create-outline" size={22} color={colors.secondary} />
          </View>
          <View style={s.flex}>
            <AppText variant="heading">{t.learning.writing}</AppText>
            <AppText variant="caption" muted>{t.learning.writingSubtitle}</AppText>
          </View>
          <Ionicons name={chevron} size={20} color={colors.textMuted} />
        </Card>
      </Pressable>

      <Pressable onPress={() => router.push('/quizzes')} accessibilityRole="button" accessibilityLabel={t.learning.quizzes}>
        <Card style={s.row}>
          <View style={[s.icon, { backgroundColor: colors.surfaceAlt }]}>
            <Ionicons name="help-circle-outline" size={22} color={colors.secondary} />
          </View>
          <View style={s.flex}>
            <AppText variant="heading">{t.learning.quizzes}</AppText>
            <AppText variant="caption" muted>{t.learning.quizzesSubtitle}</AppText>
          </View>
          <Ionicons name={chevron} size={20} color={colors.textMuted} />
        </Card>
      </Pressable>
    </Screen>
  );
}
const s = StyleSheet.create({
  sectionHeader: { gap: 2 },
  levelChips: { gap: 8, paddingVertical: 2 },
  levelChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1 },
  progressCard: { gap: 10 },
  progressTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  unitsList: { gap: 8, marginTop: 4 },
  unitRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth },
  stepBadge: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.75 },
  modulesTitle: { marginTop: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
});
