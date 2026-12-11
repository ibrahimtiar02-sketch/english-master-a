import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { useSettings } from '@/store/settingsStore';
import { useTheme } from '@/theme/ThemeProvider';
import { useT } from '@/i18n';
import { TaskRow } from './TaskRow';
import { LearningPlan, weekOrder } from './model';

export function PlanPreview({ plan, highlightToday = false }: { plan: LearningPlan; highlightToday?: boolean }) {
  const t = useT();
  const { colors } = useTheme();
  const language = useSettings((s) => s.language);
  const today = new Date().getDay();
  return (
    <View style={s.list}>
      {weekOrder(language === 'ar').map((weekday) => {
        const day = plan.days.find((d) => d.weekday === weekday);
        if (!day) return null;
        const isToday = highlightToday && weekday === today;
        return (
          <Card key={weekday} style={[s.day, isToday && { borderColor: colors.secondary, borderWidth: 2 }]}>
            <View style={s.head}>
              <AppText variant="heading">{t.weekdays[weekday]}</AppText>
              {isToday ? <AppText variant="caption" style={{ color: colors.secondary }}>{t.plan.today}</AppText> : null}
            </View>
            {day.tasks.map((task) => <TaskRow key={task.area} task={task} />)}
          </Card>
        );
      })}
    </View>
  );
}
const s = StyleSheet.create({
  list: { gap: 10 },
  day: { gap: 10, padding: 14 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
