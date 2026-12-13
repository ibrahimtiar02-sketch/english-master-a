import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  PermissionsAndroid,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Play, RotateCcw, Square, Zap } from 'lucide-react-native';
import { DeviceInfoProNative } from '@modules/device-info';
import { SectionScaffold } from '@/components/SectionScaffold';
import {
  DIAGNOSTIC_TESTS,
  DiagnosticStatus,
  DiagnosticTestDefinition,
} from '@/features/tests/testsCatalog';
import { useAppTheme } from '@/hooks/useAppTheme';
import { evaluateFreshGpsOutcome, executeActuatorStep } from '@/features/tests/testLifecycle';
import { TestResultRecord, testRepository } from '@/repositories/testRepository';
import { formatBytes } from '@/utils/formatters';
import { ConfirmDialog } from './interactive/ConfirmDialog';
import { FullscreenModal } from './interactive/FullscreenModal';
import { MultiTouchTest } from './interactive/MultiTouchTest';
import { PatternTest } from './interactive/PatternTest';
import { TouchGridTest } from './interactive/TouchGridTest';
import { buildColorTestPages, buildDeadPixelPages } from './interactive/patterns';
import { TestVerdict } from './interactive/types';
import {
  AUTOMATIC_TEST_IDS,
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  STATUS_LABELS,
  TEST_ICONS,
} from './testMeta';

interface Outcome {
  status: DiagnosticStatus;
  durationMs: number;
  summary: string;
}

type PermissionName = Parameters<typeof PermissionsAndroid.request>[0];

const ACTUATOR_IDS = new Set(['speaker', 'flashlight', 'vibration']);
const FULLSCREEN_IDS = new Set(['screen_color', 'dead_pixel', 'touch', 'multi_touch']);

export function TestsScreen() {
  const { theme, language } = useAppTheme();
  const ar = language === 'ar';

  const [latest, setLatest] = useState<Record<string, TestResultRecord>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [active, setActive] = useState<DiagnosticTestDefinition | null>(null);
  const [runAll, setRunAll] = useState({ running: false, done: 0, total: 0 });
  const [saveError, setSaveError] = useState<string | null>(null);

  const startedAtRef = useRef(0);
  const stopAllRef = useRef(false);
  const executionLockRef = useRef(false);
  const mountedRef = useRef(true);

  const loadResults = useCallback(async () => {
    try {
      await testRepository.ensureSeeded();
      const map = await testRepository.getLatestByTest();
      if (mountedRef.current) {
        setLatest(map);
      }
    } catch (err) {
      if (mountedRef.current) {
        setSaveError(err instanceof Error ? err.message : 'Failed to load test results');
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void loadResults();
    return () => {
      mountedRef.current = false;
      stopAllRef.current = true;
      executionLockRef.current = false;
      try {
        DeviceInfoProNative.stopSensorStream();
      } catch {
        // module not ready
      }
      void DeviceInfoProNative.setFlashlight(false).catch(() => undefined);
    };
  }, [loadResults]);

  const save = useCallback(
    async (testId: string, outcome: Outcome) => {
      try {
        setSaveError(null);
        await testRepository.saveResult({
          testId,
          status: outcome.status,
          durationMs: outcome.durationMs,
          resultSummary: outcome.summary,
        });
        await loadResults();
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Database write error';
        if (mountedRef.current) {
          setSaveError(
            ar ? `تعذّر حفظ نتيجة الاختبار (${testId}): ${msg}` : `Failed to save result (${testId}): ${msg}`
          );
        }
      }
    },
    [ar, loadResults]
  );

  // ---------------------------------------------------------------- sensors
  const sampleSensorOnce = (sensorType: number, timeoutMs = 2000): Promise<number[] | null> => {
    return new Promise((resolve) => {
      let resolved = false;
      let timer: ReturnType<typeof setTimeout> | null = null;
      const cleanup = () => {
        if (timer) {
          clearTimeout(timer);
          timer = null;
        }
        try {
          sub?.remove();
        } catch {
          // ignore
        }
        try {
          DeviceInfoProNative.stopSensorStream();
        } catch {
          // ignore
        }
      };

      const sub = DeviceInfoProNative.addListener?.('onSensorReading', (evt) => {
        if (!resolved && evt.sensorType === sensorType) {
          resolved = true;
          cleanup();
          resolve(evt.values);
        }
      });

      let started = false;
      try {
        started = DeviceInfoProNative.startSensorStream(sensorType);
      } catch {
        started = false;
      }

      if (!started) {
        cleanup();
        resolve(null);
        return;
      }

      timer = setTimeout(() => {
        if (!resolved) {
          resolved = true;
          cleanup();
          resolve(null);
        }
      }, timeoutMs);
    });
  };

  // -------------------------------------------------- automatic (no UI) tests
  const runAutomatic = async (test: DiagnosticTestDefinition): Promise<Outcome> => {
    const start = Date.now();
    const elapsed = () => Date.now() - start;
    const out = (status: DiagnosticStatus, summary: string, durationMs = elapsed()): Outcome => ({
      status,
      summary,
      durationMs,
    });

    try {
      if (test.requiresPermission) {
        const granted = await PermissionsAndroid.request(test.requiresPermission as PermissionName);
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          return out('RequiresPermission', ar ? 'رُفضت الصلاحية' : 'Permission denied by user');
        }
      }

      switch (test.id) {
        case 'proximity': {
          const vals = await sampleSensorOnce(8, 2500);
          return vals
            ? out('Passed', `${ar ? 'القراءة' : 'Reading'}: ${vals[0]?.toFixed(2)} cm`)
            : out('NotAvailable', ar ? 'مستشعر التقارب غير متوفر' : 'Proximity sensor unavailable');
        }
        case 'accelerometer': {
          const vals = await sampleSensorOnce(1, 2000);
          return vals
            ? out(
                'Passed',
                `X:${vals[0]?.toFixed(2)} Y:${vals[1]?.toFixed(2)} Z:${vals[2]?.toFixed(2)}`
              )
            : out('NotAvailable', ar ? 'المستشعر غير موجود' : 'Sensor missing');
        }
        case 'gyroscope': {
          const vals = await sampleSensorOnce(4, 2000);
          return vals
            ? out(
                'Passed',
                `X:${vals[0]?.toFixed(3)} Y:${vals[1]?.toFixed(3)} Z:${vals[2]?.toFixed(3)}`
              )
            : out('NotAvailable', ar ? 'الجيروسكوب غير موجود' : 'Gyroscope not present');
        }
        case 'compass': {
          const vals = await sampleSensorOnce(2, 2000);
          return vals
            ? out('Passed', `${vals.map((v) => v.toFixed(1)).join(', ')} µT`)
            : out('NotAvailable', ar ? 'البوصلة غير موجودة' : 'Compass sensor missing');
        }
        case 'microphone': {
          const mic = await DeviceInfoProNative.sampleMicrophoneLevel();
          if (!mic.permissionGranted) {
            return out('RequiresPermission', ar ? 'رُفضت صلاحية الميكروفون' : 'Mic permission denied');
          }
          if (!mic.supported) {
            return out('Failed', mic.error ?? (ar ? 'خطأ في الميكروفون' : 'Mic error'));
          }
          return out('Passed', `Peak: ${mic.peakDbfs?.toFixed(1)} dBFS`);
        }
        case 'camera': {
          const cam = await DeviceInfoProNative.testCameraSession();
          if (!cam.permissionGranted) {
            return out('RequiresPermission', ar ? 'رُفضت صلاحية الكاميرا' : 'Camera permission denied');
          }
          if (cam.supported === false && !cam.error) {
            return out('NotAvailable', ar ? 'لا توجد كاميرا مدعومة' : 'No camera hardware found');
          }
          return cam.opened
            ? out('Passed', `${ar ? 'فُتحت وأُغلقت الكاميرا' : 'Opened & closed camera'} ${cam.cameraId}`)
            : out('Failed', `${ar ? 'فشل الفتح' : 'Open failed'} (${cam.error ?? cam.errorCode ?? 'Unknown'})`);
        }
        case 'gps': {
          const fix = await DeviceInfoProNative.requestFreshLocationFix(10000);
          return evaluateFreshGpsOutcome(fix, ar);
        }
        case 'wifi_internet': {
          const t0 = Date.now();
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 5000);
          try {
            const r = await fetch('https://clients3.google.com/generate_204', {
              signal: controller.signal,
            });
            const lat = Date.now() - t0;
            return out(r.ok ? 'Passed' : 'Warning', `HTTP ${r.status} · ${lat} ms`, lat);
          } catch {
            return out('Failed', ar ? 'لا يوجد اتصال بالإنترنت' : 'No internet reachability');
          } finally {
            clearTimeout(timeout);
          }
        }
        case 'bluetooth': {
          const w = await DeviceInfoProNative.getWirelessInfo();
          if (!w.bluetoothSupported) {
            return out('NotAvailable', ar ? 'البلوتوث غير مدعوم' : 'Bluetooth not supported');
          }
          return w.bluetoothEnabled
            ? out('Passed', `Bluetooth ON · BLE ${w.bleSupported ? 'Ready' : 'N/A'}`)
            : out('Warning', ar ? 'البلوتوث متوقف حالياً' : 'Bluetooth currently disabled');
        }
        case 'cpu_performance': {
          const bench = await DeviceInfoProNative.runCpuBenchmark();
          return out(
            'Passed',
            `${bench.primesFound} primes · ${bench.durationMs.toFixed(1)} ms`,
            bench.durationMs
          );
        }
        case 'ram': {
          const ram = await DeviceInfoProNative.getRamInfo();
          return out(
            ram.lowMemory ? 'Warning' : 'Passed',
            `${formatBytes(ram.availableBytes, 1)} ${ar ? 'متاحة' : 'available'} (${ram.usagePercentage.toFixed(1)}%)`
          );
        }
        case 'storage_rw': {
          const st = await DeviceInfoProNative.runSafeStorageBenchmark();
          return st.status === 'Available'
            ? out(
                'Passed',
                `W ${st.writeSpeedMbPerSec?.toFixed(1)} MB/s · R ${st.readSpeedMbPerSec?.toFixed(1)} MB/s`
              )
            : out('Failed', st.error ?? 'Failed');
        }
        case 'hardware_availability': {
          const audit = await DeviceInfoProNative.runHardwareAvailabilityAudit();
          return out('Passed', `${audit.supportedCount}/${audit.totalChecked} ${ar ? 'ميزة مدعومة' : 'features supported'}`);
        }
        default:
          return out('Inconclusive', 'Unknown test');
      }
    } catch (err) {
      return out('Failed', err instanceof Error ? err.message : String(err));
    }
  };

  // ------------------------------------------- speaker / flashlight / vibration
  const fireActuator = async (id: string): Promise<Outcome | null> => {
    const start = Date.now();
    const fail = (status: DiagnosticStatus, summary: string): Outcome => ({
      status,
      summary,
      durationMs: Date.now() - start,
    });
    try {
      if (id === 'speaker') {
        const res = await DeviceInfoProNative.playSpeakerTestTone();
        return res.played ? null : fail('Failed', res.error ?? 'AudioTrack failed');
      }
      if (id === 'flashlight') {
        const on = await DeviceInfoProNative.setFlashlight(true);
        if (!on.supported) return fail('NotAvailable', on.error ?? 'No flash');
        setTimeout(() => {
          void DeviceInfoProNative.setFlashlight(false).catch(() => undefined);
        }, 900);
        return null;
      }
      if (id === 'vibration') {
        const vib = await DeviceInfoProNative.triggerVibration();
        return vib.supported ? null : fail('NotAvailable', vib.reason ?? 'No vibrator');
      }
      return null;
    } catch (err) {
      return fail('Failed', err instanceof Error ? err.message : String(err));
    }
  };

  // ----------------------------------------------------------------- actions
  const startTest = async (test: DiagnosticTestDefinition) => {
    if (executionLockRef.current || busyId !== null || runAll.running) return;
    startedAtRef.current = Date.now();

    if (ACTUATOR_IDS.has(test.id)) {
      await executeActuatorStep(test.id, {
        lockRef: executionLockRef,
        stopAllRef,
        setBusyId: (id) => {
          if (mountedRef.current) setBusyId(id);
        },
        setActive: (show) => {
          if (mountedRef.current) setActive(show ? test : null);
        },
        saveResult: save,
        fireActuator,
      });
      return;
    }

    executionLockRef.current = true;
    setBusyId(test.id);
    let handedOffToInteractive = false;

    try {
      if (AUTOMATIC_TEST_IDS.has(test.id)) {
        const outcome = await runAutomatic(test);
        await save(test.id, outcome);
        return;
      }

      if (mountedRef.current) {
        handedOffToInteractive = true;
        setActive(test);
      }
    } catch (err) {
      await save(test.id, {
        status: 'Failed',
        summary: err instanceof Error ? err.message : String(err),
        durationMs: Date.now() - startedAtRef.current,
      });
    } finally {
      if (!handedOffToInteractive) {
        executionLockRef.current = false;
        if (mountedRef.current) setBusyId(null);
      }
    }
  };

  const closeInteractive = () => {
    void DeviceInfoProNative.setFlashlight(false).catch(() => undefined);
    executionLockRef.current = false;
    setActive(null);
    setBusyId(null);
  };

  const completeInteractive = async (verdict: TestVerdict) => {
    const test = active;
    if (!test) {
      executionLockRef.current = false;
      setBusyId(null);
      return;
    }
    const duration = Date.now() - startedAtRef.current;
    setActive(null);
    try {
      await save(test.id, { status: verdict.status, summary: verdict.summary, durationMs: duration });
    } finally {
      void DeviceInfoProNative.setFlashlight(false).catch(() => undefined);
      executionLockRef.current = false;
      if (mountedRef.current) {
        setBusyId(null);
      }
    }
  };

  const runAllAutomatic = async () => {
    if (executionLockRef.current || busyId !== null || runAll.running) return;
    executionLockRef.current = true;
    const queue = DIAGNOSTIC_TESTS.filter((t) => AUTOMATIC_TEST_IDS.has(t.id));
    stopAllRef.current = false;
    setRunAll({ running: true, done: 0, total: queue.length });

    try {
      for (let i = 0; i < queue.length; i++) {
        if (stopAllRef.current || !mountedRef.current) break;
        const test = queue[i];
        if (!test) continue;
        setBusyId(test.id);
        const outcome = await runAutomatic(test);
        if (!mountedRef.current) break;
        await save(test.id, outcome);
        if (mountedRef.current) {
          setRunAll({ running: true, done: i + 1, total: queue.length });
        }
      }
    } finally {
      executionLockRef.current = false;
      if (mountedRef.current) {
        setBusyId(null);
        setRunAll((s) => ({ ...s, running: false }));
      }
    }
  };

  // ----------------------------------------------------------------- derived
  const summary = useMemo(() => {
    let passed = 0;
    let failed = 0;
    let warn = 0;
    let other = 0;
    for (const t of DIAGNOSTIC_TESTS) {
      const r = latest[t.id];
      if (!r) continue;
      if (r.status === 'Passed') passed++;
      else if (r.status === 'Failed') failed++;
      else if (r.status === 'Warning' || r.status === 'Inconclusive' || r.status === 'RequiresPermission') warn++;
      else other++;
    }
    const total = DIAGNOSTIC_TESTS.length;
    return { passed, failed, warn, other, notRun: total - passed - failed - warn - other, total };
  }, [latest]);

  const colorPages = useMemo(() => buildColorTestPages(language), [language]);
  const deadPixelPages = useMemo(() => buildDeadPixelPages(language), [language]);

  const statusColor = (status?: DiagnosticStatus) => {
    switch (status) {
      case 'Passed':
        return theme.colors.success;
      case 'Failed':
        return theme.colors.error;
      case 'Warning':
      case 'RequiresPermission':
      case 'Inconclusive':
        return theme.colors.warning;
      default:
        return theme.colors.textMuted;
    }
  };

  const seg = (count: number, color: string) =>
    count > 0 ? <View key={color} style={{ flex: count, backgroundColor: color }} /> : null;

  // ------------------------------------------------------------------ render
  return (
    <SectionScaffold
      title={ar ? 'مركز الفحص' : 'Diagnostic Center'}
      subtitle={
        ar
          ? `${summary.total} اختباراً حقيقياً للعتاد والنظام`
          : `${summary.total} real hardware & system diagnostics`
      }
      state="Success"
    >
      {saveError && (
        <View
          style={[
            styles.errorBanner,
            { backgroundColor: `${theme.colors.error}20`, borderColor: theme.colors.error },
          ]}
        >
          <Text style={{ color: theme.colors.error, fontSize: 12, fontWeight: '700' }}>{saveError}</Text>
        </View>
      )}

      {/* Summary card */}
      <View
        style={[
          styles.summary,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.cardBorder },
        ]}
      >
        <View style={styles.summaryTop}>
          <View>
            <Text style={[styles.bigNumber, { color: theme.colors.textPrimary }]}>
              {`${summary.passed}/${summary.total}`}
            </Text>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
              {ar ? 'اختبارات ناجحة' : 'tests passed'}
            </Text>
          </View>
          <View style={styles.legend}>
            <LegendItem color={theme.colors.error} label={ar ? 'فشل' : 'Failed'} value={summary.failed} />
            <LegendItem color={theme.colors.warning} label={ar ? 'تحذير/تنبيه' : 'Warning'} value={summary.warn} />
            <LegendItem color={theme.colors.textMuted} label={ar ? 'لم يُنفّذ' : 'Not run'} value={summary.notRun + summary.other} />
          </View>
        </View>
        <View style={[styles.bar, { backgroundColor: theme.colors.cardBorder }]}>
          {seg(summary.passed, theme.colors.success)}
          {seg(summary.warn, theme.colors.warning)}
          {seg(summary.failed, theme.colors.error)}
        </View>

        <TouchableOpacity
          onPress={runAll.running ? () => (stopAllRef.current = true) : () => void runAllAutomatic()}
          disabled={!runAll.running && busyId !== null}
          style={[
            styles.runAllBtn,
            {
              backgroundColor: runAll.running ? theme.colors.error : theme.accent,
              opacity: !runAll.running && busyId !== null ? 0.5 : 1,
            },
          ]}
        >
          {runAll.running ? <Square size={16} color="#FFFFFF" /> : <Zap size={16} color="#FFFFFF" />}
          <Text style={styles.runAllText}>
            {runAll.running
              ? `${ar ? 'إيقاف' : 'Stop'} (${runAll.done}/${runAll.total})`
              : ar
                ? 'تشغيل كل الاختبارات التلقائية'
                : 'Run all automatic tests'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Categories */}
      {CATEGORY_ORDER.map((cat) => {
        const tests = DIAGNOSTIC_TESTS.filter((t) => t.category === cat);
        if (tests.length === 0) return null;
        return (
          <View key={cat} style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>
              {ar ? CATEGORY_LABELS[cat].ar : CATEGORY_LABELS[cat].en}
            </Text>
            {tests.map((test) => {
              const last = latest[test.id];
              const isBusy = busyId === test.id;
              const Icon = TEST_ICONS[test.id] ?? Zap;
              const color = statusColor(last?.status);
              return (
                <View
                  key={test.id}
                  style={[
                    styles.card,
                    { backgroundColor: theme.colors.surface, borderColor: theme.colors.cardBorder },
                  ]}
                >
                  <View style={styles.cardTop}>
                    <View style={[styles.iconBubble, { backgroundColor: theme.colors.accentSoft }]}>
                      <Icon size={20} color={theme.accent} />
                    </View>
                    <View style={styles.cardText}>
                      <Text style={[styles.testTitle, { color: theme.colors.textPrimary }]}>
                        {ar ? test.nameAr : test.nameEn}
                      </Text>
                      <Text style={{ color: theme.colors.textSecondary, fontSize: 12, lineHeight: 17 }}>
                        {ar ? test.descriptionAr : test.descriptionEn}
                      </Text>
                    </View>
                  </View>

                  {last && (
                    <View style={[styles.resultBox, { backgroundColor: theme.colors.surfaceElevated }]}>
                      <View style={styles.resultHead}>
                        <View style={[styles.dot, { backgroundColor: color }]} />
                        <Text style={{ color, fontWeight: '800', fontSize: 12 }}>
                          {ar ? STATUS_LABELS[last.status].ar : STATUS_LABELS[last.status].en}
                        </Text>
                        <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                          {`· ${last.durationMs} ms`}
                        </Text>
                      </View>
                      <Text style={{ color: theme.colors.textPrimary, fontSize: 12 }}>
                        {last.resultSummary}
                      </Text>
                    </View>
                  )}

                  <TouchableOpacity
                    disabled={busyId !== null || runAll.running}
                    onPress={() => void startTest(test)}
                    style={[
                      styles.runBtn,
                      last
                        ? { borderColor: theme.accent, borderWidth: 1 }
                        : { backgroundColor: theme.accent },
                      { opacity: busyId !== null && !isBusy ? 0.5 : 1 },
                    ]}
                  >
                    {isBusy ? (
                      <ActivityIndicator size="small" color={last ? theme.accent : '#FFFFFF'} />
                    ) : last ? (
                      <RotateCcw size={15} color={theme.accent} />
                    ) : (
                      <Play size={15} color="#FFFFFF" />
                    )}
                    <Text style={[styles.runText, { color: last ? theme.accent : '#FFFFFF' }]}>
                      {isBusy
                        ? ar
                          ? 'جارٍ التنفيذ...'
                          : 'Running...'
                        : last
                          ? ar
                            ? 'إعادة الاختبار'
                            : 'Run again'
                          : ar
                            ? 'ابدأ الاختبار'
                            : 'Start test'}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        );
      })}

      {/* Full-screen interactive tests */}
      <FullscreenModal
        visible={active !== null && FULLSCREEN_IDS.has(active.id)}
        onRequestClose={closeInteractive}
        backgroundColor={active?.id === 'touch' || active?.id === 'multi_touch' ? '#0B1220' : '#000000'}
        hideStatusBar={active?.id === 'screen_color' || active?.id === 'dead_pixel'}
      >
        {active?.id === 'screen_color' && (
          <PatternTest
            pages={colorPages}
            language={language}
            passSummary={ar ? 'الألوان والتدرجات سليمة' : 'Colors and gradients look correct'}
            failSummary={ar ? 'لوحظ عيب في الألوان أو التدرجات' : 'Color/gradient defect reported'}
            onComplete={(v) => void completeInteractive(v)}
            onCancel={closeInteractive}
          />
        )}
        {active?.id === 'dead_pixel' && (
          <PatternTest
            pages={deadPixelPages}
            language={language}
            passSummary={ar ? 'لا توجد بكسلات ميتة أو عالقة' : 'No dead or stuck pixels found'}
            failSummary={ar ? 'تم الإبلاغ عن بكسل ميت أو عالق' : 'Dead or stuck pixel reported'}
            onComplete={(v) => void completeInteractive(v)}
            onCancel={closeInteractive}
          />
        )}
        {active?.id === 'touch' && (
          <TouchGridTest
            language={language}
            onComplete={(v) => void completeInteractive(v)}
            onCancel={closeInteractive}
          />
        )}
        {active?.id === 'multi_touch' && (
          <MultiTouchTest
            language={language}
            onComplete={(v) => void completeInteractive(v)}
            onCancel={closeInteractive}
          />
        )}
      </FullscreenModal>

      {/* Speaker / flashlight / vibration confirmation */}
      <ConfirmDialog
        visible={active !== null && ACTUATOR_IDS.has(active.id)}
        language={language}
        title={active ? (ar ? active.nameAr : active.nameEn) : ''}
        message={
          active?.id === 'speaker'
            ? ar
              ? 'هل سمعت النغمة بوضوح؟'
              : 'Did you clearly hear the tone?'
            : active?.id === 'flashlight'
              ? ar
                ? 'هل أضاء الفلاش الخلفي؟'
                : 'Did the rear flash light up?'
              : ar
                ? 'هل شعرت بالاهتزاز؟'
                : 'Did you feel the vibration?'
        }
        onReplay={() => {
          if (active) void fireActuator(active.id);
        }}
        onPass={() =>
          void completeInteractive({
            status: 'Passed',
            summary: ar ? 'أكّد المستخدم نجاح الاختبار' : 'Confirmed by user',
          })
        }
        onFail={() =>
          void completeInteractive({
            status: 'Failed',
            summary: ar ? 'لم يلاحظ المستخدم النتيجة' : 'Not perceived by user',
          })
        }
        onCancel={closeInteractive}
      />
    </SectionScaffold>
  );
}

function LegendItem({ color, label, value }: { color: string; label: string; value: number }) {
  const { theme } = useAppTheme();
  return (
    <View style={styles.legendItem}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>{`${label}: ${value}`}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  errorBanner: { borderWidth: 1, borderRadius: 12, padding: 12 },
  summary: { borderWidth: 1, borderRadius: 20, padding: 16, gap: 12 },
  summaryTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bigNumber: { fontSize: 34, fontWeight: '800' },
  legend: { gap: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  bar: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden' },
  runAllBtn: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  runAllText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  section: { gap: 10, marginTop: 6 },
  sectionTitle: { fontSize: 13, fontWeight: '800', letterSpacing: 0.4, marginTop: 6 },
  card: { borderWidth: 1, borderRadius: 18, padding: 14, gap: 10 },
  cardTop: { flexDirection: 'row', gap: 12 },
  iconBubble: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardText: { flex: 1, gap: 3 },
  testTitle: { fontSize: 15, fontWeight: '800' },
  resultBox: { borderRadius: 12, padding: 10, gap: 4 },
  resultHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  runBtn: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  runText: { fontWeight: '800', fontSize: 13 },
});
