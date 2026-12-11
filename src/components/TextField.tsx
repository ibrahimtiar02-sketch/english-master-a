import React, { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/fonts';
import { radius } from '@/theme/colors';
import { AppText } from './AppText';

interface Props {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  error?: string | null;
  maxLength?: number;
}
export function TextField({ label, value, onChangeText, onBlur, placeholder, error, maxLength }: Props) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={s.wrap}>
      <AppText variant="caption" muted>{label}</AppText>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => { setFocused(false); onBlur?.(); }}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        maxLength={maxLength}
        autoCapitalize="words"
        returnKeyType="done"
        accessibilityLabel={label}
        style={[
          s.input,
          {
            color: colors.text, backgroundColor: colors.surface,
            borderColor: error ? colors.danger : focused ? colors.secondary : colors.border,
          },
        ]}
      />
      {error ? <AppText variant="caption" accessibilityRole="alert" style={{ color: colors.danger }}>{error}</AppText> : null}
    </View>
  );
}
const s = StyleSheet.create({
  wrap: { gap: 6 },
  input: { fontFamily: font.regular, fontSize: 17, borderWidth: 1.5, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12 },
});
