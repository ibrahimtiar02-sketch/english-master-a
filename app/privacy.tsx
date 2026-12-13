import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '@/hooks/useAppTheme';

export default function PrivacyPolicyScreen() {
  const { theme, language } = useAppTheme();

  const points =
    language === 'ar'
      ? [
          'جميع بيانات الجهاز وسجلات الاختبارات والشحن تُحفظ محلياً داخل قاعدة بيانات SQLite على جهازك فقط.',
          'لا يقوم تطبيق Device Info Pro بجمع أي بيانات خفية أو إرسالها في الخلفية.',
          'عند استخدام تحليل Gemini AI، يُطلب إذنك الصريح أولاً ويُرسل ملخص تقني منقّى عبر خادمك الوسيط الآمن فقط.',
          'لا يتم إرسال عنوان IP أو إحداثيات GPS أو قائمة التطبيقات المثبتة أو المعرّفات الشخصية إلى Gemini، ولا يُخزَّن أي مفتاح API داخل التطبيق.',
          'تُطلب الصلاحيات الحساسة (الموقع، الكاميرا، الميكروفون، البلوتوث) وقت استخدام الميزة فقط، ولا يتم تسجيل الصوت أو التقاط الصور في الخلفية.',
        ]
      : [
          'All device telemetry, diagnostic results, and charging logs are stored locally in SQLite on your device.',
          'Device Info Pro performs no hidden collection, background tracking, or unauthorized uploads.',
          'Gemini AI analysis requires your explicit consent and sends only a sanitized technical snapshot through your secure proxy server.',
          'IP addresses, GPS coordinates, installed app lists, and personal identifiers are never sent to Gemini, and no API keys are stored inside the APK.',
          'Sensitive permissions (Location, Camera, Microphone, Bluetooth) are requested strictly on demand, with zero background audio/camera capture.',
        ];

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.content}
    >
      <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.cardBorder }]}>
        <Text style={[styles.title, { color: theme.accent }]}>
          {language === 'ar' ? 'سياسة الخصوصية والأمان — Device Info Pro' : 'Privacy & Security Policy — Device Info Pro'}
        </Text>
        {points.map((p, idx) => (
          <Text key={idx} style={[styles.point, { color: theme.colors.textPrimary }]}>
            {`• ${p}`}
          </Text>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16 },
  card: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 12 },
  title: { fontSize: 16, fontWeight: '700' },
  point: { fontSize: 13, lineHeight: 20 },
});
