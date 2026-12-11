import React from 'react';
import { I18nManager, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/AppText';
import { routeForStudyArea } from '@/features/learning/curriculum';
import { useTheme } from '@/theme/ThemeProvider';
import { fmt } from '@/i18n/format';
import { useT } from '@/i18n';
import { areaIcons } from './areaIcons';
import type { PlanTask } from './model';

export function TaskRow({ task }: { task: PlanTask }) {
  const t = useT();
  const router = useRouter();
  const { colors } = useTheme();
  const name = t.areas[task.area];
  const minutes = fmt(t.minShort, { n: task.minutes });
  const chevron = I18nManager.isRTL ? 'chevron-back' : 'chevron-forward';

  return (
    <Pressable
      onPress={() => router.push(routeForStudyArea(task.area))}
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${minutes}`}
      style={({ pressed }) => [s.row, pressed && s.pressed]}
    >
      <View style={[s.icon, { backgroundColor: colors.surfaceAlt }]}>
        <Ionicons name={areaIcons[task.area]} size={18} color={colors.secondary} />
      </View>
      <AppText style={s.name}>{name}</AppText>
      <AppText variant="caption" muted>{minutes}</AppText>
      <Ionicons name={chevron} size={16} color={colors.textMuted} />
    </Pressable>
  );
}
const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  pressed: { opacity: 0.7 },
  icon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  name: { flex: 1 },
});
