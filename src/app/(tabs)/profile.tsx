import React, { useMemo, useState } from 'react';
import { Alert, Image, Linking, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { TextField } from '@/components/TextField';
import { isLiveAiConfigured } from '@/features/ai-teacher/service';
import { StatTile } from '@/components/StatTile';
import { SegmentedControl } from '@/components/SegmentedControl';
import { REMINDER_TIMES, type ReminderTime } from '@/services/reminders';
import { checkForAppUpdate, type AppUpdateInfo } from '@/services/updater';
import { speakEnglish } from '@/services/speech';
import { useProfile } from '@/store/profileStore';
import { useVocab } from '@/store/vocabStore';
import {
  DAILY_XP_GOALS,
  SESSION_CARD_LIMITS,
  useSettings,
  type DailyXpGoal,
  type Lang,
  type SessionCardLimit,
  type SpeechAccent,
  type SpeechSpeed,
  type ThemePref,
} from '@/store/settingsStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/colors';
import { fmt } from '@/i18n/format';
import { useT } from '@/i18n';

const APP_VERSION = '1.6.7';

export default function SettingsScreen() {
  const t = useT();
  const router = useRouter();
  const { colors } = useTheme();
  const {
    language,
    theme,
    reminderEnabled,
    reminderTime,
    speechSpeed,
    speechAccent,
    autoPlayAudio,
    sessionCardLimit,
    dailyXpGoal,
    showPhonetics,
    showArabicHints,
    geminiApiKey,
    setLanguage,
    setTheme,
    setReminderEnabled,
    setReminderTime,
    setSpeechSpeed,
    setSpeechAccent,
    setAutoPlayAudio,
    setSessionCardLimit,
    setDailyXpGoal,
    setShowPhonetics,
    setShowArabicHints,
    setGeminiApiKey,
    resetSettings,
  } = useSettings();
  const profile = useProfile((s) => s.profile);
  const progress = useVocab((s) => s.progress);
  const savedIds = useVocab((s) => s.savedIds);
  const clearSavedWords = useVocab((s) => s.clearSavedWords);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [geminiDraft, setGeminiDraft] = useState(geminiApiKey);
  const [geminiSavedMsg, setGeminiSavedMsg] = useState<string | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo | null>(null);
  const [updateChecked, setUpdateChecked] = useState(false);

  async function handleCheckUpdates() {
    if (checkingUpdate) return;
    setCheckingUpdate(true);
    try {
      const info = await checkForAppUpdate(APP_VERSION);
      setUpdateInfo(info);
      setUpdateChecked(true);
    } finally {
      setCheckingUpdate(false);
    }
  }

  const learnedCount = useMemo(() => {
    let count = 0;
    for (const card of progress.values()) {
      if (card.totalReviews > 0) count += 1;
    }
    return count;
  }, [progress]);

  function confirmClearSaved() {
    Alert.alert(t.profile.clearSavedConfirmTitle, t.profile.clearSavedConfirmBody, [
      { text: t.profile.cancel, style: 'cancel' },
      {
        text: t.profile.confirm,
        style: 'destructive',
        onPress: () => {
          void clearSavedWords().then(() => setStatusMessage(t.profile.clearSavedDone));
        },
      },
    ]);
  }

  function confirmResetSettings() {
    Alert.alert(t.profile.resetConfirmTitle, t.profile.resetConfirmBody, [
      { text: t.profile.cancel, style: 'cancel' },
      {
        text: t.profile.confirm,
        style: 'destructive',
        onPress: () => {
          void resetSettings().then(() => setStatusMessage(t.profile.resetDone));
        },
      },
    ]);
  }

  return (
    <Screen title={t.profile.title}>
      {statusMessage ? (
        <Card style={{ borderColor: colors.success, borderWidth: 1 }}>
          <AppText variant="caption" style={{ color: colors.success }}>{statusMessage}</AppText>
        </Card>
      ) : null}

      <View style={rs.statsSection}>
        <AppText variant="heading">{t.profile.statsTitle}</AppText>
        <View style={rs.tiles}>
          <StatTile icon="book-outline" color={colors.secondary} value={String(learnedCount)} label={t.profile.statWordsLearned} />
          <StatTile icon="bookmark-outline" color={colors.accent} value={String(savedIds.size)} label={t.profile.statSavedWords} />
          <StatTile icon="star-outline" color={colors.success} value={String(dailyXpGoal)} label={t.profile.statDailyGoal} />
        </View>
      </View>

      {profile ? (
        <Card style={rs.card}>
          <AppText variant="heading">{t.profile.learningProfile}</AppText>
          <Row label={t.profile.fieldName} value={profile.displayName} />
          <Row label={t.profile.fieldLevel} value={t.levels[profile.level].title} />
          <Row label={t.profile.fieldGoal} value={t.goals[profile.goal]} />
          <Row label={t.profile.fieldTime} value={fmt(t.minutesOption, { n: profile.dailyMinutes })} />
          <Row label={t.profile.fieldFocus} value={profile.focus.map((a) => t.areas[a]).join('، ')} />
          <Button variant="ghost" label={t.profile.editProfile} onPress={() => router.push('/edit-profile')} />
        </Card>
      ) : null}

      <Card style={rs.cardLarge}>
        <View style={rs.sectionHeader}>
          <Ionicons name="volume-high-outline" size={20} color={colors.secondary} />
          <AppText variant="heading">{t.profile.audioSection}</AppText>
        </View>

        <SegmentedControl<SpeechAccent>
          label={t.profile.speechAccent}
          value={speechAccent}
          onChange={(v) => { void setSpeechAccent(v); }}
          options={[
            { value: 'en-US', label: t.profile.accentUS },
            { value: 'en-GB', label: t.profile.accentGB },
          ]}
        />

        <SegmentedControl<SpeechSpeed>
          label={t.profile.speechSpeed}
          value={speechSpeed}
          onChange={(v) => { void setSpeechSpeed(v); }}
          options={[
            { value: 'slow', label: t.profile.speedSlow },
            { value: 'normal', label: t.profile.speedNormal },
            { value: 'fast', label: t.profile.speedFast },
          ]}
        />

        <SegmentedControl<'on' | 'off'>
          label={t.profile.autoPlayAudio}
          value={autoPlayAudio ? 'on' : 'off'}
          onChange={(v) => { void setAutoPlayAudio(v === 'on'); }}
          options={[
            { value: 'on', label: t.profile.optionOn },
            { value: 'off', label: t.profile.optionOff },
          ]}
        />

        <Button
          variant="ghost"
          label={t.profile.testAudio}
          onPress={() => speakEnglish(t.profile.testAudioSample)}
        />
      </Card>

      <Card style={rs.cardLarge}>
        <View style={rs.sectionHeader}>
          <Ionicons name="school-outline" size={20} color={colors.secondary} />
          <AppText variant="heading">{t.profile.studySection}</AppText>
        </View>

        <View style={rs.timeBlock}>
          <AppText variant="caption" muted>{t.profile.sessionCardLimit}</AppText>
          <View style={rs.timeRow}>
            {SESSION_CARD_LIMITS.map((limit: SessionCardLimit) => {
              const active = sessionCardLimit === limit;
              return (
                <Pressable
                  key={limit}
                  onPress={() => { void setSessionCardLimit(limit); }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={[
                    rs.timeChip,
                    {
                      backgroundColor: active ? colors.secondary : colors.surfaceAlt,
                      borderColor: active ? colors.secondary : colors.border,
                    },
                  ]}
                >
                  <AppText variant="caption" style={{ color: active ? colors.onSecondary : colors.text }}>
                    {limit}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={rs.timeBlock}>
          <AppText variant="caption" muted>{t.profile.dailyXpGoal}</AppText>
          <View style={rs.timeRow}>
            {DAILY_XP_GOALS.map((goal: DailyXpGoal) => {
              const active = dailyXpGoal === goal;
              return (
                <Pressable
                  key={goal}
                  onPress={() => { void setDailyXpGoal(goal); }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={[
                    rs.timeChip,
                    {
                      backgroundColor: active ? colors.secondary : colors.surfaceAlt,
                      borderColor: active ? colors.secondary : colors.border,
                    },
                  ]}
                >
                  <AppText variant="caption" style={{ color: active ? colors.onSecondary : colors.text }}>
                    {goal} XP
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <SegmentedControl<'on' | 'off'>
          label={t.profile.showPhonetics}
          value={showPhonetics ? 'on' : 'off'}
          onChange={(v) => { void setShowPhonetics(v === 'on'); }}
          options={[
            { value: 'on', label: t.profile.optionOn },
            { value: 'off', label: t.profile.optionOff },
          ]}
        />

        <SegmentedControl<'on' | 'off'>
          label={t.profile.showArabicHints}
          value={showArabicHints ? 'on' : 'off'}
          onChange={(v) => { void setShowArabicHints(v === 'on'); }}
          options={[
            { value: 'on', label: t.profile.optionOn },
            { value: 'off', label: t.profile.optionOff },
          ]}
        />
      </Card>

      <Card style={rs.cardLarge}>
        <View style={rs.sectionHeader}>
          <Ionicons name="color-palette-outline" size={20} color={colors.secondary} />
          <AppText variant="heading">{t.profile.settings}</AppText>
        </View>
        <SegmentedControl<Lang>
          label={t.profile.language}
          value={language}
          onChange={setLanguage}
          options={[{ value: 'ar', label: t.profile.langAr }, { value: 'en', label: t.profile.langEn }]}
        />
        <SegmentedControl<ThemePref>
          label={t.profile.theme}
          value={theme}
          onChange={setTheme}
          options={[
            { value: 'system', label: t.profile.themeSystem },
            { value: 'light', label: t.profile.themeLight },
            { value: 'dark', label: t.profile.themeDark },
          ]}
        />
        <SegmentedControl<'on' | 'off'>
          label={t.profile.reminders}
          value={reminderEnabled ? 'on' : 'off'}
          onChange={(v) => { void setReminderEnabled(v === 'on'); }}
          options={[
            { value: 'on', label: t.profile.reminderOn },
            { value: 'off', label: t.profile.reminderOff },
          ]}
        />
        {reminderEnabled ? (
          <View style={rs.timeBlock}>
            <AppText variant="caption" muted>{t.profile.reminderTime}</AppText>
            <View style={rs.timeRow}>
              {REMINDER_TIMES.map((time: ReminderTime) => {
                const active = reminderTime === time;
                return (
                  <Pressable
                    key={time}
                    onPress={() => { void setReminderTime(time); }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={[
                      rs.timeChip,
                      {
                        backgroundColor: active ? colors.secondary : colors.surfaceAlt,
                        borderColor: active ? colors.secondary : colors.border,
                      },
                    ]}
                  >
                    <AppText variant="caption" style={{ color: active ? colors.onSecondary : colors.text }}>
                      {time}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}
      </Card>

      <Card style={rs.card}>
        <AppText variant="heading">{t.profile.geminiSection}</AppText>
        <AppText variant="caption" muted>{t.profile.geminiDesc}</AppText>
        <TextField
          value={geminiDraft}
          onChangeText={(v) => { setGeminiDraft(v); setGeminiSavedMsg(null); }}
          placeholder={t.profile.geminiPlaceholder}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry
        />
        <Button
          label={t.profile.geminiSave}
          onPress={() => {
            void setGeminiApiKey(geminiDraft).then(() => setGeminiSavedMsg(t.profile.geminiSaved));
          }}
        />
        {geminiSavedMsg ? (
          <AppText variant="caption" style={{ color: colors.success }}>{geminiSavedMsg}</AppText>
        ) : null}
        <AppText variant="caption" style={{ color: isLiveAiConfigured(geminiApiKey) ? colors.success : colors.warning }}>
          {isLiveAiConfigured(geminiApiKey) ? t.aiTeacher.liveBadge : t.aiTeacher.demoBadge}
        </AppText>
      </Card>

      <Card style={rs.card}>
        <AppText variant="heading">{t.profile.cloudSync}</AppText>
        <AppText variant="caption" muted>{t.profile.cloudSyncDesc}</AppText>
        <Button variant="ghost" label={t.profile.openSync} onPress={() => router.push('/sync')} />
      </Card>

      <Card style={rs.card}>
        <AppText variant="heading">{t.profile.dataSection}</AppText>
        <Button
          variant="ghost"
          label={t.profile.clearSavedWords}
          disabled={savedIds.size === 0}
          onPress={confirmClearSaved}
        />
        <Button
          variant="ghost"
          label={t.profile.resetSettings}
          onPress={confirmResetSettings}
        />
      </Card>

      <Card style={rs.card}>
        <View style={rs.sectionHeader}>
          <Ionicons name="person-circle-outline" size={22} color={colors.secondary} />
          <AppText variant="heading">{t.profile.developerSection}</AppText>
        </View>
        <View style={rs.devRow}>
          <Image source={require('../../../assets/developer.jpg')} style={[rs.devAvatar, { borderColor: colors.secondary }]} />
          <View style={rs.devMeta}>
            <AppText variant="heading">{t.profile.developerName}</AppText>
            <AppText variant="caption" muted>{t.profile.developerNameEn}</AppText>
          </View>
        </View>
        <View style={rs.contactRow}>
          <Pressable
            onPress={() => { void Linking.openURL('https://wa.me/24990925655109'); }}
            accessibilityRole="button"
            style={[rs.contactChip, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
          >
            <Ionicons name="logo-whatsapp" size={16} color={colors.success} />
            <AppText variant="caption">{t.profile.whatsapp}: 24990925655109</AppText>
          </Pressable>
          <Pressable
            onPress={() => { void Linking.openURL('https://wa.me/249113307094'); }}
            accessibilityRole="button"
            style={[rs.contactChip, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
          >
            <Ionicons name="logo-whatsapp" size={16} color={colors.success} />
            <AppText variant="caption">{t.profile.whatsapp}: 249113307094</AppText>
          </Pressable>
          <Pressable
            onPress={() => { void Linking.openURL('https://www.tiktok.com/@zol_comedy'); }}
            accessibilityRole="button"
            style={[rs.contactChip, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
          >
            <Ionicons name="logo-tiktok" size={16} color={colors.text} />
            <AppText variant="caption">{t.profile.tiktok}: @zol_comedy</AppText>
          </Pressable>
          <Pressable
            onPress={() => { void Linking.openURL('https://www.facebook.com/4ibrahimitiar'); }}
            accessibilityRole="button"
            style={[rs.contactChip, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
          >
            <Ionicons name="logo-facebook" size={16} color={colors.secondary} />
            <AppText variant="caption">{t.profile.facebook}</AppText>
          </Pressable>
        </View>
      </Card>

      <Card style={rs.card}>
        <AppText variant="heading">{t.profile.privacy}</AppText>
        <AppText muted>{t.profile.privacyBody}</AppText>
      </Card>

      <Card style={rs.card}>
        <Button
          variant="ghost"
          label={checkingUpdate ? t.profile.checkingUpdates : t.profile.checkUpdates}
          loading={checkingUpdate}
          onPress={() => { void handleCheckUpdates(); }}
        />
        {updateChecked && updateInfo ? (
          updateInfo.hasUpdate ? (
            <View style={rs.updateBox}>
              <AppText variant="caption" style={{ color: colors.secondary }}>
                {fmt(t.profile.updateAvailable, { v: updateInfo.latestVersion })}
              </AppText>
              <Button
                label={t.profile.updateNow}
                onPress={() => { void Linking.openURL(updateInfo.downloadUrl); }}
              />
            </View>
          ) : (
            <AppText variant="caption" style={{ color: colors.success, textAlign: 'center' }}>
              {t.profile.upToDate}
            </AppText>
          )
        ) : null}
      </Card>

      <AppText variant="caption" muted style={rs.version}>
        {fmt(t.profile.version, { v: APP_VERSION })}
      </AppText>
    </Screen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={rs.row} accessible accessibilityLabel={`${label}: ${value}`}>
      <AppText muted>{label}</AppText>
      <AppText variant="heading" style={rs.value}>{value}</AppText>
    </View>
  );
}

const rs = StyleSheet.create({
  statsSection: { gap: 10 },
  tiles: { flexDirection: 'row', gap: 10 },
  card: { gap: 10 },
  cardLarge: { gap: 16 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  value: { flexShrink: 1 },
  timeBlock: { gap: 8 },
  timeRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  timeChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1 },
  devRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  devAvatar: { width: 64, height: 64, borderRadius: 32, borderWidth: 2 },
  devMeta: { flex: 1, gap: 2 },
  updateBox: { gap: 8 },
  contactRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  contactChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1 },
  version: { textAlign: 'center', marginTop: 4 },
});
