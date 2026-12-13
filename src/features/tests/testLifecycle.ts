import { FreshLocationFixResult } from '@modules/device-info';
import { DiagnosticStatus } from '@/features/tests/testsCatalog';

export interface TestOutcome {
  status: DiagnosticStatus;
  durationMs: number;
  summary: string;
}

export function evaluateFreshGpsOutcome(
  fix: FreshLocationFixResult,
  ar: boolean
): TestOutcome {
  if (!fix.permissionGranted) {
    return {
      status: 'RequiresPermission',
      durationMs: fix.elapsedMs,
      summary: ar ? 'صلاحية الموقع مطلوبة' : 'Location permission required',
    };
  }
  if (!fix.gpsHardwareAvailable && fix.provider === null && !fix.locationServicesEnabled) {
    return {
      status: 'NotAvailable',
      durationMs: fix.elapsedMs,
      summary: ar ? 'عتاد الموقع غير متوفر' : 'Location hardware not present',
    };
  }
  if (!fix.locationServicesEnabled) {
    return {
      status: 'Warning',
      durationMs: fix.elapsedMs,
      summary: ar ? 'خدمات الموقع متوقفة في إعدادات الجهاز' : 'Location services disabled',
    };
  }
  if (fix.freshFixObtained && fix.latitude !== null && fix.longitude !== null) {
    const acc = fix.accuracyMeters !== null ? `±${fix.accuracyMeters.toFixed(1)} m` : 'N/A';
    const coarseNote =
      fix.finePermissionGranted === false
        ? ar
          ? ' · دقة تقريبية (NETWORK)'
          : ' · Coarse (NETWORK)'
        : '';
    return {
      status: 'Passed',
      durationMs: fix.elapsedMs,
      summary: `${fix.latitude.toFixed(5)}, ${fix.longitude.toFixed(5)} (${acc}, ${fix.provider ?? 'GPS'}${coarseNote})`,
    };
  }
  if (fix.staleFixRejected) {
    return {
      status: 'Inconclusive',
      durationMs: fix.elapsedMs,
      summary: ar
        ? 'تم رفض قراءة موقع قديمة/مخزنة مؤقتاً؛ لم تصل إشارة جديدة'
        : 'Rejected stale/cached location fix; no fresh signal received',
    };
  }
  if (fix.timedOut) {
    return {
      status: 'Inconclusive',
      durationMs: fix.elapsedMs,
      summary: ar
        ? 'انتهت المهلة دون الحصول على إشارة موقع جديدة'
        : 'Timed out waiting for a fresh location fix',
    };
  }
  if (!fix.gpsHardwareAvailable) {
    return {
      status: 'NotAvailable',
      durationMs: fix.elapsedMs,
      summary: ar ? 'عتاد GPS غير موجود في الجهاز' : 'GPS hardware not present',
    };
  }
  return {
    status: 'Failed',
    durationMs: fix.elapsedMs,
    summary: fix.error ?? (ar ? 'فشل الحصول على موقع جديد' : 'Failed to acquire fresh fix'),
  };
}

export interface ExecutionController {
  lockRef: { current: boolean };
  stopAllRef: { current: boolean };
  setBusyId: (id: string | null) => void;
  setActive: (active: boolean) => void;
  saveResult: (testId: string, outcome: TestOutcome) => Promise<void>;
  fireActuator: (id: string) => Promise<TestOutcome | null>;
}

/**
 * Pure, testable actuator test runner that guarantees lock release
 * whenever fireActuator fails or throws, and keeps lock only when
 * handed off to an active interactive confirmation dialog.
 */
export async function executeActuatorStep(
  testId: string,
  ctrl: ExecutionController
): Promise<'handed_off' | 'failed' | 'locked'> {
  if (ctrl.lockRef.current) return 'locked';
  ctrl.lockRef.current = true;
  ctrl.setBusyId(testId);
  let handedOff = false;

  try {
    const failure = await ctrl.fireActuator(testId);
    if (failure) {
      await ctrl.saveResult(testId, failure);
      return 'failed';
    }
    handedOff = true;
    ctrl.setActive(true);
    return 'handed_off';
  } catch (err) {
    await ctrl.saveResult(testId, {
      status: 'Failed',
      durationMs: 0,
      summary: err instanceof Error ? err.message : String(err),
    });
    return 'failed';
  } finally {
    if (!handedOff) {
      ctrl.lockRef.current = false;
      ctrl.setBusyId(null);
    }
  }
}
