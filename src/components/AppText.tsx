import React from 'react';
import { Text, TextProps, TextStyle } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/fonts';

export type TextVariant = 'title' | 'heading' | 'body' | 'caption';
const variants: Record<TextVariant, TextStyle> = {
  title: { fontFamily: font.extrabold, fontSize: 28, lineHeight: 42 },
  heading: { fontFamily: font.bold, fontSize: 18, lineHeight: 28 },
  body: { fontFamily: font.regular, fontSize: 15, lineHeight: 26 },
  caption: { fontFamily: font.semibold, fontSize: 13, lineHeight: 20 },
};

export function AppText({ variant = 'body', muted, style, ...rest }: TextProps & { variant?: TextVariant; muted?: boolean }) {
  const { colors } = useTheme();
  return <Text {...rest} style={[variants[variant], { color: muted ? colors.textMuted : colors.text }, style]} />;
}
