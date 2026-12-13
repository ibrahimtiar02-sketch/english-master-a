import { DashboardSummaryNative } from '@modules/device-info';
import { TestResultRecord } from '@/repositories/testRepository';

export interface DeviceHealthBreakdown {
  score: number;
  grade: 'Excellent' | 'Good' | 'Fair' | 'Attention';
  testedCount: number;
  failedCount: number;
  warningCount: number;
  alerts: string[];
}

export function computeDeviceHealth(
  summary: DashboardSummaryNative,
  latestTests: Record<string, TestResultRecord>,
  language: 'ar' | 'en'
): DeviceHealthBreakdown {
  let score = 100;
  const alerts: string[] = [];
  const ar = language === 'ar';

  if (summary.ramUsagePct >= 90) {
    score -= 15;
    alerts.push(ar ? 'استهلاك RAM مرتفع جداً' : 'Very high RAM usage');
  } else if (summary.ramUsagePct >= 80) {
    score -= 7;
  }

  if (summary.storageUsagePct >= 92) {
    score -= 15;
    alerts.push(ar ? 'مساحة التخزين شبه ممتلئة' : 'Storage nearly full');
  } else if (summary.storageUsagePct >= 85) {
    score -= 7;
  }

  if (summary.batteryTemperatureC !== null) {
    if (summary.batteryTemperatureC >= 45) {
      score -= 18;
      alerts.push(ar ? 'حرارة البطارية مرتفعة جداً' : 'Battery temperature critically high');
    } else if (summary.batteryTemperatureC >= 40) {
      score -= 8;
      alerts.push(ar ? 'حرارة البطارية دافئة' : 'Battery temperature elevated');
    }
  }

  if (summary.batteryLevel !== null && summary.batteryLevel <= 10 && !summary.isCharging) {
    score -= 5;
  }

  const results = Object.values(latestTests);
  const testedCount = results.length;
  let failedCount = 0;
  let warningCount = 0;

  for (const r of results) {
    if (r.status === 'Failed') {
      failedCount += 1;
      score -= 8;
    } else if (r.status === 'Warning' || r.status === 'Inconclusive') {
      warningCount += 1;
      score -= 3;
    }
  }

  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const grade: DeviceHealthBreakdown['grade'] =
    clamped >= 90 ? 'Excellent' : clamped >= 75 ? 'Good' : clamped >= 55 ? 'Fair' : 'Attention';

  return {
    score: clamped,
    grade,
    testedCount,
    failedCount,
    warningCount,
    alerts,
  };
}
