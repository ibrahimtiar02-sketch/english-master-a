import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';
import { font } from '@/theme/fonts';
import { useT } from '@/i18n';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
const icon = (name: IconName, focused: IconName) =>
  ({ color, focused: f, size }: { color: string; focused: boolean; size: number }) =>
    <Ionicons name={f ? focused : name} size={size} color={color} />;

export default function TabsLayout() {
  const { colors } = useTheme();
  const t = useT();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.secondary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarLabelStyle: { fontSize: 11, fontFamily: font.semibold },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t.tabs.home, tabBarIcon: icon('home-outline', 'home') }} />
      <Tabs.Screen name="ai-teacher" options={{ title: t.tabs.aiTeacher, tabBarAccessibilityLabel: t.aiTeacher.title, tabBarIcon: icon('sparkles-outline', 'sparkles') }} />
      <Tabs.Screen name="speaking" options={{ title: t.tabs.speaking, tabBarIcon: icon('mic-outline', 'mic') }} />
      <Tabs.Screen name="learning" options={{ title: t.tabs.learning, tabBarIcon: icon('book-outline', 'book') }} />
      <Tabs.Screen name="profile" options={{ title: t.tabs.profile, tabBarIcon: icon('settings-outline', 'settings') }} />
    </Tabs>
  );
}
