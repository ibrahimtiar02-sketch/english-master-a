import { DashboardSummaryNative } from '../modules/device-info/src/DeviceInfoProModule';
import { DiagnosticStatus } from '../src/features/tests/testsCatalog';
import { STATUS_LABELS } from '../src/screens/tests/testMeta';
import { computeDeviceHealth } from '../src/utils/healthScore';
import { validateProxyUrl, analyzeWithDeviceDoctorAi } from '../src/services/geminiDoctorService';
import { AiAnalysisError } from '../src/features/ai/types';

describe('Phase 7 Device Doctor AI & Health Index', () => {
  const baseSummary: DashboardSummaryNative = {
    deviceName: 'Pixel Test',
    manufacturer: 'Google',
    model: 'Pixel 8',
    androidVersion: '15',
    apiLevel: 35,
    cpuName: 'Tensor G3',
    cpuCores: 9,
    gpuRenderer: 'Immortalis',
    ramTotalBytes: 8_000_000_000,
    ramUsedBytes: 4_000_000_000,
    ramUsagePct: 50,
    storageTotalBytes: 128_000_000_000,
    storageUsedBytes: 64_000_000_000,
    storageUsagePct: 50,
    batteryLevel: 85,
    isCharging: false,
    batteryTemperatureC: 31,
    chargingPowerWatts: null,
    displayResolution: '1080x2400',
    refreshRateHz: 120,
    sensorsCount: 24,
    networkStatus: 'Wi-Fi',
  };

  it('includes Warning in STATUS_LABELS alongside all unified statuses', () => {
    const required: DiagnosticStatus[] = [
      'Passed',
      'Failed',
      'Warning',
      'Inconclusive',
      'NotAvailable',
      'RequiresPermission',
    ];
    for (const status of required) {
      expect(STATUS_LABELS[status]).toBeDefined();
      expect(STATUS_LABELS[status].en.length).toBeGreaterThan(0);
      expect(STATUS_LABELS[status].ar.length).toBeGreaterThan(0);
    }
  });

  it('computes health score deductions from real telemetry & test failures', () => {
    const healthy = computeDeviceHealth(baseSummary, {}, 'en');
    expect(healthy.score).toBe(100);
    expect(healthy.grade).toBe('Excellent');

    const stressed = computeDeviceHealth(
      { ...baseSummary, ramUsagePct: 92, storageUsagePct: 95, batteryTemperatureC: 46 },
      {
        gps: {
          id: 1,
          testId: 'gps',
          status: 'Failed',
          durationMs: 10000,
          resultSummary: 'Failed',
          runAt: Date.now(),
        },
      },
      'ar'
    );
    expect(stressed.score).toBeLessThan(60);
    expect(stressed.failedCount).toBe(1);
    expect(stressed.alerts.length).toBeGreaterThanOrEqual(3);
  });

  it('validates proxy URL and enforces user consent before sending telemetry', async () => {
    expect(() => validateProxyUrl('')).toThrow(AiAnalysisError);
    expect(() => validateProxyUrl('ftp://bad-url')).toThrow(AiAnalysisError);
    expect(validateProxyUrl('https://proxy.example.com/')).toBe('https://proxy.example.com');

    await expect(
      analyzeWithDeviceDoctorAi({
        proxyUrl: 'https://proxy.example.com',
        consentGranted: false,
        language: 'en',
        snapshot: {
          capturedAt: new Date().toISOString(),
          device: {
            manufacturer: 'Google',
            model: 'Pixel 8',
            androidVersion: '15',
            apiLevel: 35,
            cpuName: 'Tensor G3',
            cpuCores: 9,
            gpuRenderer: 'Immortalis',
            displayResolution: '1080x2400',
            refreshRateHz: 120,
            sensorsCount: 24,
          },
          memory: { totalBytes: 100, availableBytes: 50, usagePercentage: 50, lowMemory: false },
          storage: { totalBytes: 100, freeBytes: 50, usagePercentage: 50 },
          battery: {
            levelPct: 80,
            status: 'Discharging',
            isCharging: false,
            health: 'Good',
            temperatureC: 30,
            voltageVolts: 4.1,
            chargingPowerWatts: null,
            dischargingPowerWatts: 2.5,
            measurementSupported: true,
          },
          security: {
            isDeviceSecure: true,
            encryptionStatus: 'Active',
            securityPatch: '2026-10-05',
            adbEnabled: false,
            playIntegrityVerified: false,
          },
          tests: [],
          untestedTestIds: ['gps'],
        },
      })
    ).rejects.toThrow(AiAnalysisError);
  });
});
