import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { useSettings, restartApp } from '@/store/settingsStore';
import { useT } from '@/i18n';
import { AppText } from './AppText';
import { Button } from './Button';

/** Shown when the layout direction changed and a restart is needed for it to apply. */
export function RestartNotice() {
  const needs = useSettings((s) => s.needsRestart);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const t = useT();
  if (!needs) return null;
  return (
    <View
      accessibilityRole="alert"
      style={[s.bar, { backgroundColor: colors.surface, borderColor: colors.warning, top: insets.top + 8 }]}
    >
      <AppText variant="caption" style={s.text}>{t.restart.body}</AppText>
      <Button label={t.restart.action} onPress={() => void restartApp()} />
    </View>
  );
}
const s = StyleSheet.create({
  bar: {
    position: 'absolute', start: 16, end: 16, zIndex: 10, padding: 12, borderRadius: 16, borderWidth: 1.5,
    flexDirection: 'row', alignItems: 'center', gap: 12, elevation: 6,
  },
  text: { flex: 1 },
});
