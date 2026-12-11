import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';
import { AppText } from './AppText';
import { Card } from './Card';

export function EmptyState({ icon, title, body }: { icon: React.ComponentProps<typeof Ionicons>['name']; title: string; body: string }) {
  const { colors } = useTheme();
  return (
    <Card style={s.card}>
      <View style={[s.icon, { backgroundColor: colors.surfaceAlt }]}>
        <Ionicons name={icon} size={28} color={colors.secondary} />
      </View>
      <AppText variant="heading" style={s.center}>{title}</AppText>
      <AppText muted style={s.center}>{body}</AppText>
    </Card>
  );
}
const s = StyleSheet.create({
  card: { alignItems: 'center', gap: 10, paddingVertical: 28 },
  icon: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
});
