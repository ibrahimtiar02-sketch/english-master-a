import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/colors';
import { AppText } from './AppText';

interface Props<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}
export function SegmentedControl<T extends string>({ label, value, options, onChange }: Props<T>) {
  const { colors } = useTheme();
  return (
    <View style={s.wrap} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <AppText variant="caption" muted>{label}</AppText>
      <View style={[s.row, { backgroundColor: colors.surfaceAlt }]}>
        {options.map((o) => {
          const active = o.value === value;
          return (
            <Pressable
              key={o.value}
              onPress={() => onChange(o.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              style={[s.item, active && { backgroundColor: colors.secondary }]}
            >
              <AppText variant="caption" style={{ color: active ? colors.onSecondary : colors.text, textAlign: 'center' }}>{o.label}</AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  wrap: { gap: 8 },
  row: { flexDirection: 'row', borderRadius: radius.md, padding: 4 },
  item: { flex: 1, paddingVertical: 10, borderRadius: radius.sm, alignItems: 'center' },
});
