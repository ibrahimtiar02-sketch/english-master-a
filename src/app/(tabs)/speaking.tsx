import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { ProgressBar } from '@/components/ProgressBar';
import { LEVELS, type Level } from '@/features/onboarding/model';
import { PRONUNCIATION_DRILLS } from '@/features/speaking/drills';
import { speakEnglish, stopSpeaking } from '@/services/speech';
import { usePractice } from '@/store/practiceStore';
import { useSettings } from '@/store/settingsStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/colors';
import { fmt } from '@/i18n/format';
import { useT } from '@/i18n';

export default function SpeakingScreen() {
  const t = useT();
  const { colors } = useTheme();
  const lang = useSettings((s) => s.language);
  const items = usePractice((s) => s.items);
  const completeItem = usePractice((s) => s.completeItem);
  const [filter, setFilter] = useState<'ALL' | Level>('ALL');
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => () => stopSpeaking(), []);

  const practicedCount = useMemo(
    () => PRONUNCIATION_DRILLS.filter((d) => items.get(d.id)?.completed).length,
    [items],
  );

  const drills = useMemo(
    () => (filter === 'ALL' ? PRONUNCIATION_DRILLS : PRONUNCIATION_DRILLS.filter((d) => d.level === filter)),
    [filter],
  );

  async function handlePractice(id: string) {
    if (busyId) return;
    setBusyId(id);
    try {
      await completeItem(id, 'speaking', 100, 10, 2);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Screen title={t.speaking.title}>
      <AppText muted>{t.speaking.subtitle}</AppText>

      <Card style={s.progressCard}>
        <AppText variant="caption" muted>
          {fmt(t.speaking.progressLabel, { done: practicedCount, total: PRONUNCIATION_DRILLS.length })}
        </AppText>
        <ProgressBar value={PRONUNCIATION_DRILLS.length > 0 ? practicedCount / PRONUNCIATION_DRILLS.length : 0} />
      </Card>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
        {(['ALL', ...LEVELS] as ('ALL' | Level)[]).map((lvl) => {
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
                {lvl === 'ALL' ? t.vocab.filterAll : lvl}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={s.list}>
        {drills.map((d) => {
          const done = items.get(d.id)?.completed ?? false;
          return (
            <Card key={d.id} style={s.drillCard}>
              <View style={s.topRow}>
                <View style={[s.pill, { backgroundColor: colors.surfaceAlt }]}>
                  <AppText variant="caption" style={{ color: colors.secondary }}>
                    {d.level} · {d.focusSound}
                  </AppText>
                </View>
                {done ? (
                  <View style={s.doneTag}>
                    <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                    <AppText variant="caption" style={{ color: colors.success }}>{t.speaking.practicedBadge}</AppText>
                  </View>
                ) : null}
              </View>

              <AppText variant="heading" style={s.ltr}>{d.phrase}</AppText>
              <AppText variant="caption" muted style={s.ltr}>{d.phonetic}</AppText>
              <AppText>{d.meaningAr}</AppText>

              <View style={s.audioRow}>
                <Pressable
                  onPress={() => speakEnglish(d.phrase, false)}
                  accessibilityRole="button"
                  accessibilityLabel={`${t.speaking.listen}: ${d.phrase}`}
                  style={[s.audioBtn, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
                >
                  <Ionicons name="volume-high-outline" size={16} color={colors.secondary} />
                  <AppText variant="caption" style={{ color: colors.secondary }}>{t.speaking.listen}</AppText>
                </Pressable>
                <Pressable
                  onPress={() => speakEnglish(d.phrase, true)}
                  accessibilityRole="button"
                  accessibilityLabel={`${t.speaking.listenSlow}: ${d.phrase}`}
                  style={[s.audioBtn, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
                >
                  <Ionicons name="speedometer-outline" size={16} color={colors.textMuted} />
                  <AppText variant="caption" muted>{t.speaking.listenSlow}</AppText>
                </Pressable>
              </View>

              <View style={[s.box, { backgroundColor: colors.surfaceAlt }]}>
                <AppText variant="caption" style={{ color: colors.secondary }}>{t.speaking.syllables}</AppText>
                <AppText variant="caption" style={s.ltr}>{d.syllables}</AppText>
              </View>

              <View style={s.tipBox}>
                <AppText variant="caption" style={{ color: colors.secondary }}>{t.speaking.tipLabel}</AppText>
                <AppText variant="caption" muted>{lang === 'ar' ? d.tipAr : d.tipEn}</AppText>
              </View>

              <Button
                variant={done ? 'ghost' : 'primary'}
                label={done ? t.speaking.practicedBadge : t.speaking.markPracticed}
                disabled={busyId === d.id}
                onPress={() => { void handlePractice(d.id); }}
              />
            </Card>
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
  drillCard: { gap: 8 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  doneTag: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  audioRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  audioBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  box: { padding: 10, borderRadius: radius.md, gap: 2 },
  tipBox: { gap: 2 },
  ltr: { writingDirection: 'ltr', textAlign: 'left' },
});
