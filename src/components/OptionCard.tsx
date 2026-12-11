import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/colors';
import { AppText } from './AppText';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
interface Props {
  title: string;
  description?: string;
  selected: boolean;
  onPress: () => void;
  mode?: 'radio' | 'checkbox';
  disabled?: boolean;
  icon?: IconName;
}

export function OptionCard({ title, description, selected, onPress, mode = 'radio', disabled = false, icon }: Props) {
  const { colors } = useTheme();
  const mark: IconName = selected ? 'checkmark-circle' : mode === 'radio' ? 'ellipse-outline' : 'square-outline';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={mode}
      accessibilityLabel={description ? `${title}. ${description}` : title}
      accessibilityState={{ selected, checked: selected, disabled }}
      style={[
        s.card,
        {
          backgroundColor: selected ? colors.surfaceAlt : colors.surface,
          borderColor: selected ? colors.secondary : colors.border,
          opacity: disabled ? 0.45 : 1,
        },
      ]}
    >
      {icon ? (
        <View style={[s.icon, { backgroundColor: colors.surfaceAlt }]}>
          <Ionicons name={icon} size={22} color={colors.secondary} />
        </View>
      ) : null}
      <View style={s.text}>
        <AppText variant="heading">{title}</AppText>
        {description ? <AppText variant="caption" muted>{description}</AppText> : null}
      </View>
      <Ionicons name={mark} size={24} color={selected ? colors.secondary : colors.textMuted} />
    </Pressable>
  );
}
const s = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.lg, borderWidth: 2 },
  icon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 2 },
});
