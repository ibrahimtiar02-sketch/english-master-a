import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { AppText } from './AppText';

export function Screen({ title, children }: { title?: string; children: React.ReactNode }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={[s.content, { paddingTop: insets.top + 16 }]}
      showsVerticalScrollIndicator={false}
    >
      {title ? <AppText variant="title" accessibilityRole="header" style={s.title}>{title}</AppText> : null}
      {children}
    </ScrollView>
  );
}
const s = StyleSheet.create({ content: { padding: 20, paddingBottom: 40, gap: 16 }, title: { marginBottom: 4 } });
