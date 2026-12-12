import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ProgressBar } from '@/components/ProgressBar';
import { StatTile } from '@/components/StatTile';
import { TaskRow } from '@/features/onboarding/TaskRow';
import { isDue } from '@/features/vocabulary/srs';
import { xpLevelInfo } from '@/features/quizzes/model';
import { isReminderDueNow } from '@/services/reminders';
import { checkForAppUpdate, type AppUpdateInfo } from '@/services/updater';
import { getStats, Stats } from '@/database/statsRepo';
import { useProfile } from '@/store/profileStore';
import { useSettings } from '@/store/settingsStore';
import { useVocab } from '@/store/vocabStore';
import { useTheme } from '@/theme/ThemeProvider';
import { localDateKey } from '@/utils/date';
import { fmt } from '@/i18n/format';
import { useT } from '@/i18n';

export default function HomeScreen() {
  const t = useT();
  const router = useRouter();
  const { colors } = useTheme();
  const profile = useProfile((s) => s.profile);
  const plan = useProfile((s) => s.plan);
  const reminderEnabled = useSettings((s) => s.reminderEnabled);
  const reminderTime = useSettings((s) => s.reminderTime);
  const dailyXpGoal = useSettings((s) => s.dailyXpGoal);
  const progress = useVocab((s) => s.progress);
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo | null>(null);

  useEffect(() => {
    let mounted = true;
    void checkForAppUpdate('1.6.7').then((info) => {
      if (mounted && info.hasUpdate) setUpdateInfo(info);
    });
    return () => { mounted = false; };
  }, []);

  const load = useCallback(() => {
    let alive = true;
    setError(false);
    getStats()
      .then((s) => { if (alive) setStats(s); })
      .catch(() => { if (alive) setError(true); });
    return () => { alive = false; };
  }, []);
  useFocusEffect(load);

  const today = plan?.days.find((d) => d.weekday === new Date().getDay());

  const dueCount = useMemo(() => {
    const todayKey = localDateKey();
    let count = 0;
    for (const card of progress.values()) {
      if (isDue(card, todayKey)) count += 1;
    }
    return count;
  }, [progress]);

  const xpInfo = stats ? xpLevelInfo(stats.totalXp) : null;
  const dailyXpRatio = stats ? Math.min(1, stats.todayXp / Math.max(1, dailyXpGoal)) : 0;
  const showReminder = Boolean(
    reminderEnabled && stats && stats.todayXp === 0 && isReminderDueNow(reminderTime),
  );

  return (
    <Screen>
      <View>
        <AppText variant="title">{fmt(t.home.greetingName, { name: profile?.displayName ?? '' })}</AppText>
        <AppText muted>{t.tagline}</AppText>
      </View>

      {updateInfo?.hasUpdate ? (
        <Card style={[s.reminderCard, { borderColor: colors.secondary, borderWidth: 1 }]}>
          <View style={s.reminderRow}>
            <Ionicons name="cloud-download-outline" size={20} color={colors.secondary} />
            <AppText variant="heading" style={{ color: colors.secondary }}>
              {fmt(t.profile.updateAvailable, { v: updateInfo.latestVersion })}
            </AppText>
          </View>
          <Button
            label={t.profile.updateNow}
            onPress={() => { void Linking.openURL(updateInfo.downloadUrl); }}
          />
        </Card>
      ) : null}

      {showReminder ? (
        <Card style={[s.reminderCard, { borderColor: colors.warning, borderWidth: 1 }]}>
          <View style={s.reminderRow}>
            <Ionicons name="notifications-outline" size={20} color={colors.warning} />
            <AppText variant="heading" style={{ color: colors.warning }}>{t.home.reminderTitle}</AppText>
          </View>
          <AppText variant="caption" muted>{t.home.reminderBody}</AppText>
        </Card>
      ) : null}

      {profile ? (
        <Card style={s.info}>
          <View style={s.infoRow}>
            <AppText muted>{t.home.level}</AppText>
            <AppText variant="heading">{t.levels[profile.level].title}</AppText>
          </View>
          <View style={[s.divider, { backgroundColor: colors.border }]} />
          <View style={s.infoRow}>
            <AppText muted>{t.home.dailyGoal}</AppText>
            <AppText variant="heading">{fmt(t.minutesOption, { n: profile.dailyMinutes })}</AppText>
          </View>
        </Card>
      ) : null}

      {error ? (
        <Card style={s.errorCard}>
          <AppText variant="heading">{t.errors.statsTitle}</AppText>
          <Button label={t.errors.retry} onPress={() => { load(); }} />
        </Card>
      ) : !stats ? (
        <ActivityIndicator color={colors.secondary} />
      ) : (
        <>
          <View style={s.tiles}>
            <StatTile icon="flame" color={colors.warning} value={String(stats.streak)} label={t.home.streak} />
            <StatTile icon="star" color={colors.accent} value={String(stats.totalXp)} label={t.home.xp} />
          </View>
          {xpInfo ? (
            <Card style={s.xpCard}>
              <View style={s.infoRow}>
                <AppText variant="caption">{fmt(t.home.xpLevel, { n: xpInfo.level })}</AppText>
                <AppText variant="caption" muted>
                  {fmt(t.home.xpProgress, { current: xpInfo.currentLevelXp, next: xpInfo.nextLevelXp })}
                </AppText>
              </View>
              <ProgressBar value={xpInfo.progress} />
              <View style={[s.divider, { backgroundColor: colors.border, marginVertical: 2 }]} />
              <View style={s.infoRow}>
                <AppText variant="caption">{t.home.todayXp}</AppText>
                <AppText variant="caption" muted>
                  {fmt(t.home.todayXpGoal, { current: stats.todayXp, goal: dailyXpGoal })}
                </AppText>
              </View>
              <ProgressBar value={dailyXpRatio} />
            </Card>
          ) : null}
        </>
      )}

      {today ? (
        <>
          <AppText variant="heading">{t.home.todayPlan}</AppText>
          <Card style={s.plan}>
            {today.tasks.map((task) => <TaskRow key={task.area} task={task} />)}
          </Card>
          <Button variant="ghost" label={t.home.viewWeek} onPress={() => router.push('/plan')} />
        </>
      ) : null}

      <AppText variant="heading">{t.home.todayLesson}</AppText>
      <Card style={s.lessonCard}>
        <View style={s.lessonHeader}>
          <View style={[s.lessonIcon, { backgroundColor: colors.surfaceAlt }]}>
            <Ionicons name="albums-outline" size={22} color={colors.secondary} />
          </View>
          <View style={s.lessonText}>
            <AppText variant="heading">{t.home.vocabCardTitle}</AppText>
            <AppText variant="caption" muted>
              {dueCount > 0 ? fmt(t.home.vocabCardDue, { n: dueCount }) : t.home.vocabCardDone}
            </AppText>
          </View>
        </View>
        <View style={s.lessonActions}>
          <Button label={t.home.vocabStart} onPress={() => router.push('/vocabulary/review')} />
          <Button variant="ghost" label={t.home.quickQuiz} onPress={() => router.push('/quizzes')} />
        </View>
      </Card>
    </Screen>
  );
}
const s = StyleSheet.create({
  reminderCard: { gap: 6 },
  reminderRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  info: { gap: 12 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  divider: { height: StyleSheet.hairlineWidth },
  tiles: { flexDirection: 'row', gap: 12 },
  xpCard: { gap: 8 },
  errorCard: { gap: 12, alignItems: 'flex-start' },
  plan: { gap: 12 },
  lessonCard: { gap: 14 },
  lessonHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  lessonIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  lessonText: { flex: 1, gap: 2 },
  lessonActions: { gap: 8 },
});
