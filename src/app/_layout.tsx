import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useSettings } from '@/store/settingsStore';
import { useProfile } from '@/store/profileStore';
import { useVocab } from '@/store/vocabStore';
import { useGrammar } from '@/store/grammarStore';
import { useTeacher } from '@/store/teacherStore';
import { usePractice } from '@/store/practiceStore';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';
import { fontAssets } from '@/theme/fonts';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { RestartNotice } from '@/components/RestartNotice';
import { useT } from '@/i18n';

export { ErrorBoundary } from 'expo-router';

void SplashScreen.preventAutoHideAsync();

function Gate() {
  const settingsReady = useSettings((s) => s.ready);
  const hydrateSettings = useSettings((s) => s.hydrate);
  const profileLoaded = useProfile((s) => s.loaded);
  const hydrateProfile = useProfile((s) => s.hydrate);
  const vocabLoaded = useVocab((s) => s.loaded);
  const hydrateVocab = useVocab((s) => s.hydrate);
  const grammarLoaded = useGrammar((s) => s.loaded);
  const hydrateGrammar = useGrammar((s) => s.hydrate);
  const teacherLoaded = useTeacher((s) => s.loaded);
  const hydrateTeacher = useTeacher((s) => s.hydrate);
  const practiceLoaded = usePractice((s) => s.loaded);
  const hydratePractice = usePractice((s) => s.hydrate);
  const onboarded = useProfile((s) => s.profile !== null);
  const ready = settingsReady && profileLoaded && vocabLoaded && grammarLoaded && teacherLoaded && practiceLoaded;
  const [failed, setFailed] = useState(false);
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const { colors, isDark } = useTheme();
  const t = useT();

  const start = useCallback(() => {
    setFailed(false);
    Promise.all([
      hydrateSettings(),
      hydrateProfile(),
      hydrateVocab(),
      hydrateGrammar(),
      hydrateTeacher(),
      hydratePractice(),
    ]).catch(() => setFailed(true));
  }, [hydrateSettings, hydrateProfile, hydrateVocab, hydrateGrammar, hydrateTeacher, hydratePractice]);
  useEffect(start, [start]);

  // A font failure must not block the app: text falls back to the system font.
  const fontsDone = fontsLoaded || fontError !== null;
  const splashDone = (ready && fontsDone) || failed;
  useEffect(() => {
    if (splashDone) void SplashScreen.hideAsync();
  }, [splashDone]);

  if (failed) {
    return (
      <View style={[s.center, { backgroundColor: colors.bg }]}>
        <AppText variant="heading">{t.errors.startupTitle}</AppText>
        <AppText muted style={s.centerText}>{t.errors.startupBody}</AppText>
        <Button label={t.errors.retry} onPress={start} />
      </View>
    );
  }
  if (!ready || !fontsDone) {
    return <View style={[s.center, { backgroundColor: colors.bg }]}><ActivityIndicator color={colors.secondary} /></View>;
  }
  return (
    <View style={s.flex}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Protected guard={onboarded}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="plan" />
          <Stack.Screen name="edit-profile" />
          <Stack.Screen name="sync" />
          <Stack.Screen name="vocabulary/index" />
          <Stack.Screen name="vocabulary/review" />
          <Stack.Screen name="grammar/index" />
          <Stack.Screen name="grammar/[id]" />
          <Stack.Screen name="quizzes/index" />
          <Stack.Screen name="listening/index" />
          <Stack.Screen name="expressions/index" />
          <Stack.Screen name="writing/index" />
          <Stack.Screen name="placement/index" />
          <Stack.Screen name="quotes/index" />
        </Stack.Protected>
        <Stack.Protected guard={!onboarded}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
      </Stack>
      <RestartNotice />
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider><Gate /></ThemeProvider>
    </SafeAreaProvider>
  );
}
const s = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  centerText: { textAlign: 'center' },
});
