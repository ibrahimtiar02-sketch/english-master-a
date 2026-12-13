import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  HelpCircle,
  Lock,
  RefreshCw,
  Server,
  ShieldAlert,
  Wrench,
} from 'lucide-react-native';
import { SectionScaffold } from '@/components/SectionScaffold';
import { AiAnalysisError, AiAnalysisResponse, AiSeverity } from '@/features/ai/types';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { useAppTheme } from '@/hooks/useAppTheme';
import {
  analyzeWithDeviceDoctorAi,
  buildSanitizedDiagnosticSnapshot,
  checkProxyHealth,
} from '@/services/geminiDoctorService';

export function DoctorAiScreen() {
  const { theme, language } = useAppTheme();
  const ar = language === 'ar';

  const aiProxyUrl = useSettingsStore((s) => s.aiProxyUrl);
  const aiConsentGranted = useSettingsStore((s) => s.aiConsentGranted);
  const setAiProxyUrl = useSettingsStore((s) => s.setAiProxyUrl);
  const setAiConsentGranted = useSettingsStore((s) => s.setAiConsentGranted);

  const [urlDraft, setUrlDraft] = useState(aiProxyUrl);
  const [accessToken, setAccessToken] = useState('');
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [healthBanner, setHealthBanner] = useState<{ ok: boolean; text: string } | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<AiAnalysisResponse | null>(null);

  const mapError = (err: unknown): string => {
    if (err instanceof AiAnalysisError) {
      switch (err.code) {
        case 'PROXY_NOT_CONFIGURED':
          return ar
            ? 'يرجى إدخال رابط خادم الوسيط الآمن (Proxy Server URL) وحفظه أولاً. لا يُخزَّن مفتاح Gemini داخل التطبيق.'
            : 'Please configure and save the secure Proxy Server URL first. No Gemini key is stored inside the app.';
        case 'INVALID_PROXY_URL':
          return ar
            ? 'رابط الخادم غير صالح؛ يجب أن يبدأ بـ https:// أو http://'
            : 'Invalid proxy URL; it must start with https:// or http://';
        case 'CONSENT_REQUIRED':
          return ar
            ? 'يرجى تفعيل موافقة الخصوصية أولاً قبل إرسال بيانات الفحص غير الشخصية للتحليل.'
            : 'Please enable privacy consent before sending sanitized diagnostic telemetry for analysis.';
        case 'RATE_LIMITED':
          return ar
            ? 'تم تجاوز حد الطلبات (429). يرجى الانتظار دقيقة ثم المحاولة مجدداً.'
            : 'API rate limit exceeded (429). Please wait a minute and retry.';
        case 'SERVER_UNCONFIGURED':
          return ar
            ? 'الخادم متصل لكن متغير GEMINI_API_KEY غير مضبوط على الخادم (503).'
            : 'Proxy reached, but GEMINI_API_KEY is not configured on the server (503).';
        case 'TIMEOUT':
          return ar
            ? 'انتهت مهلة الاتصال بالخادم. تحقق من سرعة الإنترنت أو حالة الخادم.'
            : 'Request timed out waiting for the AI proxy server.';
        case 'NETWORK_OFFLINE':
          return ar
            ? 'تعذّر الاتصال بالإنترنت أو بخادم التحليل. تحقق من الشبكة ورابط الخادم.'
            : 'Unable to reach the AI proxy server. Check your internet connection and URL.';
        default:
          return err.message;
      }
    }
    return err instanceof Error ? err.message : String(err);
  };

  const handleSaveAndTest = async () => {
    setErrorMsg(null);
    setHealthBanner(null);
    await setAiProxyUrl(urlDraft);
    setCheckingHealth(true);
    try {
      const health = await checkProxyHealth(urlDraft);
      setHealthBanner({
        ok: health.ok && health.geminiConfigured,
        text: health.geminiConfigured
          ? ar
            ? `الخادم متصل ومُهيّأ (${health.model ?? 'Gemini'})`
            : `Proxy connected & configured (${health.model ?? 'Gemini'})`
          : ar
            ? 'الخادم متصل لكن GEMINI_API_KEY غير مضبوط على الخادم'
            : 'Proxy reachable, but GEMINI_API_KEY is missing on server',
      });
    } catch (err) {
      setHealthBanner({ ok: false, text: mapError(err) });
    } finally {
      setCheckingHealth(false);
    }
  };

  const handleRunDiagnosis = async () => {
    setErrorMsg(null);
    setAnalyzing(true);
    try {
      const trimmed = urlDraft.trim();
      if (trimmed !== aiProxyUrl) {
        await setAiProxyUrl(trimmed);
      }
      const snapshot = await buildSanitizedDiagnosticSnapshot();
      const response = await analyzeWithDeviceDoctorAi({
        proxyUrl: trimmed || aiProxyUrl,
        accessToken,
        consentGranted: aiConsentGranted,
        language,
        snapshot,
      });
      setResult(response);
    } catch (err) {
      setErrorMsg(mapError(err));
    } finally {
      setAnalyzing(false);
    }
  };

  const severityColor = (sev: AiSeverity) => {
    switch (sev) {
      case 'healthy':
        return theme.colors.success;
      case 'low':
        return theme.colors.info;
      case 'medium':
        return theme.colors.warning;
      case 'high':
      case 'critical':
        return theme.colors.error;
    }
  };

  const severityLabel = (sev: AiSeverity) => {
    const labels: Record<AiSeverity, { ar: string; en: string }> = {
      healthy: { ar: 'سليم', en: 'Healthy' },
      low: { ar: 'خطورة منخفضة', en: 'Low Severity' },
      medium: { ar: 'خطورة متوسطة', en: 'Medium Severity' },
      high: { ar: 'خطورة مرتفعة', en: 'High Severity' },
      critical: { ar: 'حرج', en: 'Critical' },
    };
    return ar ? labels[sev].ar : labels[sev].en;
  };

  return (
    <SectionScaffold
      title={ar ? 'طبيب الجهاز الذكي (Gemini AI)' : 'Device Doctor AI (Gemini)'}
      subtitle={
        ar
          ? 'تحليل هندسي ذكي لقراءات العتاد ونتائج الفحوص الحقيقية عبر خادم وسيط آمن'
          : 'Engineering diagnosis from real telemetry & test outcomes via secure proxy'
      }
      state="Success"
    >
      <Image
        source={require('../../../assets/doctor-ai-banner.png')}
        style={[styles.heroBanner, { borderColor: theme.colors.cardBorder }]}
        resizeMode="cover"
      />

      {/* Proxy Configuration Card */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.cardBorder },
        ]}
      >
        <View style={styles.rowHeader}>
          <Server size={18} color={theme.accent} />
          <Text style={[styles.cardTitle, { color: theme.colors.textPrimary }]}>
            {ar ? 'إعداد الخادم الوسيط الآمن (Proxy)' : 'Secure AI Proxy Server'}
          </Text>
        </View>
        <Text style={[styles.helper, { color: theme.colors.textSecondary }]}>
          {ar
            ? 'لا يُخزَّن مفتاح Gemini داخل التطبيق لحمايته. أدخل رابط خادم server/ المنشور (مثل https://your-proxy.onrender.com).'
            : 'No Gemini API key is stored in the APK. Enter your deployed server/ proxy URL (e.g., https://your-proxy.onrender.com).'}
        </Text>
        <TextInput
          value={urlDraft}
          onChangeText={setUrlDraft}
          placeholder="https://your-device-doctor-proxy.example.com"
          placeholderTextColor={theme.colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          style={[
            styles.input,
            {
              color: theme.colors.textPrimary,
              borderColor: theme.colors.cardBorder,
              backgroundColor: theme.colors.surfaceElevated,
            },
          ]}
        />
        <TextInput
          value={accessToken}
          onChangeText={setAccessToken}
          placeholder={ar ? 'رمز الوصول للخادم (Bearer Token - اختياري في الجلسة)' : 'Proxy Bearer Token (session-only, never hardcoded)'}
          placeholderTextColor={theme.colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry
          style={[
            styles.input,
            {
              color: theme.colors.textPrimary,
              borderColor: theme.colors.cardBorder,
              backgroundColor: theme.colors.surfaceElevated,
            },
          ]}
        />
        <TouchableOpacity
          onPress={() => void handleSaveAndTest()}
          disabled={checkingHealth}
          style={[styles.secondaryBtn, { borderColor: theme.accent }]}
        >
          {checkingHealth ? (
            <ActivityIndicator size="small" color={theme.accent} />
          ) : (
            <RefreshCw size={15} color={theme.accent} />
          )}
          <Text style={[styles.secondaryBtnText, { color: theme.accent }]}>
            {ar ? 'حفظ وفحص الاتصال' : 'Save & Test Proxy'}
          </Text>
        </TouchableOpacity>
        {healthBanner && (
          <Text
            style={{
              color: healthBanner.ok ? theme.colors.success : theme.colors.warning,
              fontSize: 12,
              fontWeight: '700',
            }}
          >
            {healthBanner.text}
          </Text>
        )}
      </View>

      {/* Privacy Consent Card */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.cardBorder },
        ]}
      >
        <View style={styles.consentRow}>
          <View style={{ flex: 1, gap: 4 }}>
            <View style={styles.rowHeader}>
              <Lock size={16} color={theme.accent} />
              <Text style={[styles.cardTitle, { color: theme.colors.textPrimary }]}>
                {ar ? 'موافقة إرسال بيانات الفحص' : 'Diagnostic Telemetry Consent'}
              </Text>
            </View>
            <Text style={[styles.helper, { color: theme.colors.textSecondary }]}>
              {ar
                ? 'يُرسل فقط: الطراز، المعالج، RAM، التخزين، البطارية، حالة الأمان، ونتائج الاختبارات. يُستبعد تماماً: عنوان IP، إحداثيات GPS، قائمة التطبيقات.'
                : 'Sends only: model, CPU, RAM, storage, battery, security posture & test results. Excluded: IP address, GPS coordinates, installed apps.'}
            </Text>
          </View>
          <Switch
            value={aiConsentGranted}
            onValueChange={(v) => void setAiConsentGranted(v)}
            trackColor={{ false: theme.colors.cardBorder, true: theme.accent }}
          />
        </View>
      </View>

      {/* Run Diagnosis CTA */}
      <TouchableOpacity
        onPress={() => void handleRunDiagnosis()}
        disabled={analyzing}
        style={[styles.primaryBtn, { backgroundColor: theme.accent, opacity: analyzing ? 0.7 : 1 }]}
      >
        {analyzing ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <Bot size={18} color="#FFFFFF" />
        )}
        <Text style={styles.primaryBtnText}>
          {analyzing
            ? ar
              ? 'جارٍ تحليل قراءات الجهاز...'
              : 'Analyzing device telemetry...'
            : ar
              ? 'تشغيل التشخيص الذكي الآن'
              : 'Run AI Device Diagnosis'}
        </Text>
      </TouchableOpacity>

      {errorMsg && (
        <View
          style={[
            styles.errorCard,
            { backgroundColor: `${theme.colors.error}18`, borderColor: theme.colors.error },
          ]}
        >
          <AlertTriangle size={18} color={theme.colors.error} />
          <Text style={{ color: theme.colors.error, fontSize: 13, fontWeight: '600', flex: 1 }}>
            {errorMsg}
          </Text>
        </View>
      )}

      {/* Structured AI Diagnosis Result */}
      {result && (
        <>
          <View
            style={[
              styles.card,
              { backgroundColor: theme.colors.surface, borderColor: severityColor(result.diagnosis.overallSeverity) },
            ]}
          >
            <View style={styles.summaryTop}>
              <View
                style={[
                  styles.severityBadge,
                  { backgroundColor: `${severityColor(result.diagnosis.overallSeverity)}22` },
                ]}
              >
                <ShieldAlert size={16} color={severityColor(result.diagnosis.overallSeverity)} />
                <Text
                  style={{
                    color: severityColor(result.diagnosis.overallSeverity),
                    fontWeight: '800',
                    fontSize: 13,
                  }}
                >
                  {severityLabel(result.diagnosis.overallSeverity)}
                </Text>
              </View>
              <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                {`${result.model} · ${new Date(result.analyzedAt).toLocaleTimeString()}`}
              </Text>
            </View>
            <Text style={[styles.summaryText, { color: theme.colors.textPrimary }]}>
              {result.diagnosis.summary}
            </Text>
          </View>

          {result.diagnosis.confirmedFindings?.length > 0 && (
            <View
              style={[
                styles.card,
                { backgroundColor: theme.colors.surface, borderColor: theme.colors.cardBorder },
              ]}
            >
              <View style={styles.rowHeader}>
                <CheckCircle2 size={17} color={theme.colors.success} />
                <Text style={[styles.cardTitle, { color: theme.colors.textPrimary }]}>
                  {ar ? 'حقائق مؤكدة من الفحص' : 'Confirmed Findings (Observed)'}
                </Text>
              </View>
              {result.diagnosis.confirmedFindings.map((item, idx) => (
                <View key={idx} style={[styles.itemBox, { backgroundColor: theme.colors.surfaceElevated }]}>
                  <Text style={{ color: severityColor(item.severity), fontWeight: '800', fontSize: 13 }}>
                    {item.component}
                  </Text>
                  <Text style={{ color: theme.colors.textPrimary, fontSize: 13, lineHeight: 19 }}>
                    {item.observation}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {result.diagnosis.probableCauses?.length > 0 && (
            <View
              style={[
                styles.card,
                { backgroundColor: theme.colors.surface, borderColor: theme.colors.cardBorder },
              ]}
            >
              <View style={styles.rowHeader}>
                <HelpCircle size={17} color={theme.colors.warning} />
                <Text style={[styles.cardTitle, { color: theme.colors.textPrimary }]}>
                  {ar ? 'أسباب محتملة (تقديرات هندسية)' : 'Probable Causes (Hypotheses)'}
                </Text>
              </View>
              {result.diagnosis.probableCauses.map((cause, idx) => (
                <View key={idx} style={[styles.itemBox, { backgroundColor: theme.colors.surfaceElevated }]}>
                  <Text style={{ color: theme.colors.warning, fontWeight: '800', fontSize: 13 }}>
                    {`${cause.title} (${cause.confidence})`}
                  </Text>
                  <Text style={{ color: theme.colors.textPrimary, fontSize: 13, lineHeight: 19 }}>
                    {cause.explanation}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {result.diagnosis.recommendedActions?.length > 0 && (
            <View
              style={[
                styles.card,
                { backgroundColor: theme.colors.surface, borderColor: theme.colors.cardBorder },
              ]}
            >
              <View style={styles.rowHeader}>
                <Wrench size={17} color={theme.accent} />
                <Text style={[styles.cardTitle, { color: theme.colors.textPrimary }]}>
                  {ar ? 'خطوات الإصلاح العملية' : 'Practical Repair Steps'}
                </Text>
              </View>
              {result.diagnosis.recommendedActions.map((act, idx) => (
                <View key={idx} style={[styles.itemBox, { backgroundColor: theme.colors.surfaceElevated }]}>
                  <Text style={{ color: theme.accent, fontWeight: '800', fontSize: 11 }}>
                    {`#${idx + 1} · ${act.priority.toUpperCase()}`}
                  </Text>
                  <Text style={{ color: theme.colors.textPrimary, fontSize: 13, lineHeight: 19 }}>
                    {act.step}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {(result.diagnosis.untestedComponents?.length > 0 || result.diagnosis.limitations?.length > 0) && (
            <View
              style={[
                styles.card,
                { backgroundColor: theme.colors.surface, borderColor: theme.colors.cardBorder },
              ]}
            >
              <Text style={[styles.cardTitle, { color: theme.colors.textSecondary }]}>
                {ar ? 'مكونات لم تُفحص وقيود التحليل' : 'Untested Components & Limitations'}
              </Text>
              {result.diagnosis.untestedComponents?.length > 0 && (
                <Text style={{ color: theme.colors.textSecondary, fontSize: 12, lineHeight: 18 }}>
                  {`${ar ? 'لم يتم فحصها بعد:' : 'Not yet tested:'} ${result.diagnosis.untestedComponents.join(', ')}`}
                </Text>
              )}
              {result.diagnosis.limitations?.map((lim, idx) => (
                <Text key={idx} style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                  {`• ${lim}`}
                </Text>
              ))}
            </View>
          )}
        </>
      )}
    </SectionScaffold>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 10 },
  rowHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 14, fontWeight: '800' },
  helper: { fontSize: 12, lineHeight: 18 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13 },
  secondaryBtn: {
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryBtnText: { fontSize: 13, fontWeight: '700' },
  consentRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  primaryBtn: {
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  errorCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  summaryTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  severityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  summaryText: { fontSize: 14, lineHeight: 21, fontWeight: '600' },
  itemBox: { borderRadius: 12, padding: 10, gap: 4 },
  heroBanner: { width: '100%', height: 150, borderRadius: 16, borderWidth: 1 },
});
