import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/colors';
import { AppText } from './AppText';

interface Props { label: string; onPress: () => void; variant?: 'primary' | 'ghost'; disabled?: boolean }
export function Button({ label, onPress, variant = 'primary', disabled = false }: Props) {
  const { colors } = useTheme();
  const primary = variant === 'primary';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      android_ripple={{ color: colors.border }}
      style={({ pressed }) => [
        s.btn,
        { backgroundColor: primary ? colors.secondary : colors.surfaceAlt, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 },
      ]}
    >
      <AppText variant="caption" style={{ color: primary ? colors.onSecondary : colors.text }}>{label}</AppText>
    </Pressable>
  );
}
const s = StyleSheet.create({ btn: { paddingHorizontal: 20, paddingVertical: 13, borderRadius: radius.md, alignItems: 'center' } });
