import React from 'react';
import { StyleSheet, View, ViewProps } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/colors';

export function Card({ style, ...rest }: ViewProps) {
  const { colors, isDark } = useTheme();
  return (
    <View
      {...rest}
      style={[s.card, { backgroundColor: colors.surface, borderColor: colors.border, shadowOpacity: isDark ? 0 : 0.06 }, style]}
    />
  );
}
const s = StyleSheet.create({
  card: {
    borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, padding: 16,
    shadowColor: '#101B35', shadowOffset: { width: 0, height: 4 }, shadowRadius: 12, elevation: 2,
  },
});
