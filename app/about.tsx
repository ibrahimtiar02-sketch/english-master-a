import React from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { InfoCard } from '@/components/InfoCard';
import { useAppTheme } from '@/hooks/useAppTheme';

export default function AboutScreen() {
  const { theme, dict, language } = useAppTheme();

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.content}
    >
      <View style={[styles.hero, { backgroundColor: theme.colors.surface, borderColor: theme.colors.cardBorder }]}>
        <Image source={require('../assets/icon.png')} style={styles.logo} resizeMode="cover" />
        <Text style={[styles.title, { color: theme.accent }]}>{dict.app.name}</Text>
        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>{dict.app.tagline}</Text>
      </View>

      <InfoCard
        title={language === 'ar' ? 'معلومات التطبيق والمعمارية' : 'Application & Architecture'}
        rows={[
          { label: 'Version', value: '2.0.2', accent: true },
          { label: 'Platform', value: 'Android 8.0+ (API 26–35+)' },
          { label: 'UI Stack', value: 'React Native 0.81 + Expo SDK 54 + TypeScript' },
          { label: 'Native Layer', value: 'Kotlin + Expo Modules API' },
          { label: 'AI Engine', value: 'Gemini API via Secure Node.js Proxy' },
          { label: 'Local Database', value: 'SQLite (9 tables + retention)' },
        ]}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, gap: 14 },
  hero: { borderWidth: 1, borderRadius: 16, padding: 20, gap: 8, alignItems: 'center' },
  logo: { width: 72, height: 72, borderRadius: 18 },
  title: { fontSize: 22, fontWeight: '800' },
  subtitle: { fontSize: 13, textAlign: 'center' },
});
