import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/theme/ThemeProvider';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { useT } from '@/i18n';

export default function NotFound() {
  const t = useT();
  const router = useRouter();
  const { colors } = useTheme();
  return (
    <View style={[s.wrap, { backgroundColor: colors.bg }]}>
      <AppText variant="heading">{t.errors.notFound}</AppText>
      <Button label={t.errors.goHome} onPress={() => router.replace('/')} />
    </View>
  );
}
const s = StyleSheet.create({ wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 } });
