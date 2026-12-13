import { executeActuatorStep, evaluateFreshGpsOutcome } from '../src/features/tests/testLifecycle';
import {
  analyzeWithDeviceDoctorAi,
  validateAiAnalysisResponse,
} from '../src/services/geminiDoctorService';
import { AiAnalysisError } from '../src/features/ai/types';

describe('Phase 8 Hardening: Test Locks, GPS & Gemini Client Validation', () => {
  it('1. releases lock and busyId when speaker test fails', async () => {
    const lockRef = { current: false };
    const stopAllRef = { current: false };
    let busyId: string | null = null;
    let active = false;
    const saved: Array<{ id: string; status: string }> = [];

    const outcome = await executeActuatorStep('speaker', {
      lockRef,
      stopAllRef,
      setBusyId: (id) => {
        busyId = id;
      },
      setActive: (v) => {
        active = v;
      },
      saveResult: async (id, o) => {
        saved.push({ id, status: o.status });
      },
      fireActuator: async () => ({ status: 'Failed', durationMs: 10, summary: 'AudioTrack failed' }),
    });

    expect(outcome).toBe('failed');
    expect(lockRef.current).toBe(false);
    expect(busyId).toBeNull();
    expect(active).toBe(false);
    expect(saved).toEqual([{ id: 'speaker', status: 'Failed' }]);
  });

  it('2. releases lock and busyId when flashlight test fails or throws', async () => {
    const lockRef = { current: false };
    let busyId: string | null = null;

    const outcome = await executeActuatorStep('flashlight', {
      lockRef,
      stopAllRef: { current: false },
      setBusyId: (id) => {
        busyId = id;
      },
      setActive: () => {},
      saveResult: async () => {},
      fireActuator: async () => ({ status: 'NotAvailable', durationMs: 5, summary: 'No flash' }),
    });

    expect(outcome).toBe('failed');
    expect(lockRef.current).toBe(false);
    expect(busyId).toBeNull();
  });

  it('3. releases lock and busyId when vibration test fails', async () => {
    const lockRef = { current: false };
    let busyId: string | null = null;

    const outcome = await executeActuatorStep('vibration', {
      lockRef,
      stopAllRef: { current: false },
      setBusyId: (id) => {
        busyId = id;
      },
      setActive: () => {},
      saveResult: async () => {},
      fireActuator: async () => ({ status: 'NotAvailable', durationMs: 5, summary: 'No vibrator' }),
    });

    expect(outcome).toBe('failed');
    expect(lockRef.current).toBe(false);
    expect(busyId).toBeNull();
  });

  it('4. prevents concurrent execution of the same or second test while locked', async () => {
    const lockRef = { current: true };
    const outcome = await executeActuatorStep('speaker', {
      lockRef,
      stopAllRef: { current: false },
      setBusyId: () => {},
      setActive: () => {},
      saveResult: async () => {},
      fireActuator: async () => null,
    });
    expect(outcome).toBe('locked');
  });

  it('5. releases lock even if SQLite saveResult rejects', async () => {
    const lockRef = { current: false };
    let busyId: string | null = null;

    await expect(
      executeActuatorStep('speaker', {
        lockRef,
        stopAllRef: { current: false },
        setBusyId: (id) => {
          busyId = id;
        },
        setActive: () => {},
        saveResult: async () => {
          throw new Error('SQLITE_DISK_FULL');
        },
        fireActuator: async () => ({ status: 'Failed', durationMs: 5, summary: 'Fail' }),
      })
    ).rejects.toThrow('SQLITE_DISK_FULL');

    expect(lockRef.current).toBe(false);
    expect(busyId).toBeNull();
  });

  it('6. handles GPS with coarse permission only (NETWORK_PROVIDER)', () => {
    const res = evaluateFreshGpsOutcome(
      {
        permissionGranted: true,
        finePermissionGranted: false,
        coarsePermissionGranted: true,
        gpsHardwareAvailable: true,
        locationServicesEnabled: true,
        gpsProviderEnabled: true,
        freshFixObtained: true,
        staleFixRejected: false,
        timedOut: false,
        provider: 'network',
        latitude: 15.5007,
        longitude: 32.5599,
        accuracyMeters: 45,
        elapsedMs: 1200,
        error: null,
      },
      false
    );
    expect(res.status).toBe('Passed');
    expect(res.summary).toContain('Coarse (NETWORK)');
  });

  it('7. returns Inconclusive when GPS times out without a fresh fix', () => {
    const res = evaluateFreshGpsOutcome(
      {
        permissionGranted: true,
        finePermissionGranted: true,
        coarsePermissionGranted: true,
        gpsHardwareAvailable: true,
        locationServicesEnabled: true,
        gpsProviderEnabled: true,
        freshFixObtained: false,
        staleFixRejected: false,
        timedOut: true,
        provider: 'gps',
        latitude: null,
        longitude: null,
        accuracyMeters: null,
        elapsedMs: 10000,
        error: null,
      },
      false
    );
    expect(res.status).toBe('Inconclusive');
  });

  it('8. rejects stale cached GPS reading and returns Inconclusive', () => {
    const res = evaluateFreshGpsOutcome(
      {
        permissionGranted: true,
        finePermissionGranted: true,
        coarsePermissionGranted: true,
        gpsHardwareAvailable: true,
        locationServicesEnabled: true,
        gpsProviderEnabled: true,
        freshFixObtained: false,
        staleFixRejected: true,
        timedOut: true,
        provider: 'gps',
        latitude: null,
        longitude: null,
        accuracyMeters: null,
        elapsedMs: 10000,
        error: null,
      },
      false
    );
    expect(res.status).toBe('Inconclusive');
    expect(res.summary).toContain('stale');
  });

  it('11. rejects malformed Gemini AI responses on client', () => {
    expect(() => validateAiAnalysisResponse({ diagnosis: { overallSeverity: 'unknown' } })).toThrow(
      AiAnalysisError
    );
    expect(() => validateAiAnalysisResponse(null)).toThrow(AiAnalysisError);
  });

  it('12. maps offline/unreachable proxy errors cleanly', async () => {
    const origFetch = globalThis.fetch;
    globalThis.fetch = (async () => {
      throw new TypeError('Network request failed');
    }) as typeof fetch;

    try {
      await expect(
        analyzeWithDeviceDoctorAi({
          proxyUrl: 'https://unreachable.invalid',
          accessToken: 'tok',
          consentGranted: true,
          language: 'en',
          snapshot: {
            capturedAt: new Date().toISOString(),
            device: {
              manufacturer: 'Google',
              model: 'Pixel',
              androidVersion: '15',
              apiLevel: 35,
              cpuName: null,
              cpuCores: 8,
              gpuRenderer: null,
              displayResolution: '1080x2400',
              refreshRateHz: 60,
              sensorsCount: 10,
            },
            memory: { totalBytes: 100, availableBytes: 50, usagePercentage: 50, lowMemory: false },
            storage: { totalBytes: 100, freeBytes: 50, usagePercentage: 50 },
            battery: {
              levelPct: 80,
              status: 'Discharging',
              isCharging: false,
              health: 'Good',
              temperatureC: 30,
              voltageVolts: 4,
              chargingPowerWatts: null,
              dischargingPowerWatts: 2,
              measurementSupported: true,
            },
            security: {
              isDeviceSecure: true,
              encryptionStatus: 'Active',
              securityPatch: null,
              adbEnabled: false,
              playIntegrityVerified: false,
            },
            tests: [],
            untestedTestIds: [],
          },
        })
      ).rejects.toMatchObject({ code: 'NETWORK_OFFLINE' });
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it('13. allows running a new test immediately after a previous test fails', async () => {
    const lockRef = { current: false };
    const stopAllRef = { current: false };
    let busyId: string | null = null;
    let active = false;

    const first = await executeActuatorStep('speaker', {
      lockRef,
      stopAllRef,
      setBusyId: (id) => {
        busyId = id;
      },
      setActive: (v) => {
        active = v;
      },
      saveResult: async () => {},
      fireActuator: async () => ({ status: 'Failed', durationMs: 5, summary: 'Speaker failed' }),
    });
    expect(first).toBe('failed');
    expect(lockRef.current).toBe(false);
    expect(busyId).toBeNull();

    const second = await executeActuatorStep('vibration', {
      lockRef,
      stopAllRef,
      setBusyId: (id) => {
        busyId = id;
      },
      setActive: (v) => {
        active = v;
      },
      saveResult: async () => {},
      fireActuator: async () => null,
    });
    expect(second).toBe('handed_off');
    expect(active).toBe(true);
    expect(lockRef.current).toBe(true);
  });

  it('14. returns RequiresPermission and Warning for denied GPS permission or disabled location services', () => {
    const denied = evaluateFreshGpsOutcome(
      {
        permissionGranted: false,
        gpsHardwareAvailable: true,
        locationServicesEnabled: true,
        gpsProviderEnabled: true,
        freshFixObtained: false,
        timedOut: false,
        provider: null,
        latitude: null,
        longitude: null,
        accuracyMeters: null,
        elapsedMs: 5,
        error: null,
      },
      false
    );
    expect(denied.status).toBe('RequiresPermission');

    const disabled = evaluateFreshGpsOutcome(
      {
        permissionGranted: true,
        finePermissionGranted: true,
        coarsePermissionGranted: true,
        gpsHardwareAvailable: true,
        locationServicesEnabled: false,
        gpsProviderEnabled: false,
        freshFixObtained: false,
        timedOut: false,
        provider: null,
        latitude: null,
        longitude: null,
        accuracyMeters: null,
        elapsedMs: 5,
        error: null,
      },
      false
    );
    expect(disabled.status).toBe('Warning');
  });
});


describe('Phase 8.2 TestsScreen Component Integration', () => {
  it('verifies TestsScreen module exports and real actuator/GPS wiring', async () => {
    // Component-level render test using @testing-library/react-native when jest runs in CI
    const React = await import('react');
    const { render, fireEvent, waitFor } = await import('@testing-library/react-native');
    const { DeviceInfoProNative } = await import('@modules/device-info');
    const { testRepository } = await import('@/repositories/testRepository');
    const { TestsScreen } = await import('../src/screens/tests/TestsScreen');

    jest.spyOn(testRepository, 'ensureSeeded').mockResolvedValue(undefined);
    jest.spyOn(testRepository, 'getLatestByTest').mockResolvedValue({});
    const saveSpy = jest.spyOn(testRepository, 'saveResult').mockResolvedValue(undefined);

    jest.spyOn(DeviceInfoProNative, 'playSpeakerTestTone').mockResolvedValue({
      played: false,
      error: 'AudioTrack init failed',
    });
    jest.spyOn(DeviceInfoProNative, 'triggerVibration').mockResolvedValue({
      supported: true,
      triggered: true,
    });

    const screen = render(React.createElement(TestsScreen));
    const startButtons = await waitFor(() => screen.getAllByText(/Start test|ابدأ الاختبار/));
    expect(startButtons.length).toBeGreaterThan(5);

    // Trigger Speaker test (index 5 in DIAGNOSTIC_TESTS) -> fails and releases lock
    fireEvent.press(startButtons[5]);
    await waitFor(() => {
      expect(saveSpy).toHaveBeenCalledWith(
        expect.objectContaining({ testId: 'speaker', status: 'Failed' })
      );
    });

    // Immediately trigger Vibration test (index 8) -> proves lock was released after Speaker failure
    fireEvent.press(startButtons[8]);
    await waitFor(() => {
      expect(DeviceInfoProNative.triggerVibration).toHaveBeenCalled();
    });
  });
});
