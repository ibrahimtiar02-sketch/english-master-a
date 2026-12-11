import React from 'react';
import { I18nManager, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';

export function BackButton() {
  const router = useRouter();
  const { colors } = useTheme();
  const t = useT();
  return (
    <Pressable
      onPress={() => router.back()}
      accessibilityRole="button"
      accessibilityLabel={t.onboarding.back}
      hitSlop={12}
      style={[s.btn, { backgroundColor: colors.surfaceAlt }]}
    >
      <Ionicons name={I18nManager.isRTL ? 'chevron-forward' : 'chevron-back'} size={22} color={colors.text} />
    </Pressable>
  );
}
const s = StyleSheet.create({ btn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' } });
