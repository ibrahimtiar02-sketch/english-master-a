import React from 'react';
import { StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';
import { AppText } from './AppText';
import { Card } from './Card';

interface Props {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  color: string;
  value: string;
  label: string;
}
export function StatTile({ icon, color, value, label }: Props) {
  const { colors } = useTheme();
  return (
    <Card style={s.tile} accessible accessibilityLabel={`${label}: ${value}`}>
      <Ionicons name={icon} size={22} color={color} />
      <AppText variant="title" style={{ color: colors.text }}>{value}</AppText>
      <AppText variant="caption" muted>{label}</AppText>
    </Card>
  );
}
const s = StyleSheet.create({ tile: { flex: 1, gap: 2, padding: 14 } });
