import { DeviceInfoProNative } from '@modules/device-info';
import {
  AiAnalysisError,
  AiAnalysisResponse,
  AiDiagnosis,
  AiDiagnosticSnapshot,
  AiSeverity,
} from '@/features/ai/types';
import { DIAGNOSTIC_TESTS } from '@/features/tests/testsCatalog';
import { testRepository } from '@/repositories/testRepository';
import { AppLanguage } from '@/types/common';

const VALID_SEVERITIES = new Set<AiSeverity>(['healthy', 'low', 'medium', 'high', 'critical']);
const VALID_CONFIDENCE = new Set(['high', 'medium', 'low']);
const VALID_PRIORITY = new Set(['immediate', 'soon', 'optional']);

export function validateProxyUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  if (!trimmed) {
    throw new AiAnalysisError('PROXY_NOT_CONFIGURED', 'AI proxy server URL is not configured.');
  }
  if (!/^https?:\/\/.+/i.test(trimmed)) {
    throw new AiAnalysisError('INVALID_PROXY_URL', 'Proxy URL must start with http:// or https://');
  }
  return trimmed;
}

export function validateAiAnalysisResponse(raw: unknown): AiAnalysisResponse {
  if (!raw || typeof raw !== 'object') {
    throw new AiAnalysisError('SERVER_ERROR', 'Malformed AI response payload.');
  }
  const resp = raw as Record<string, unknown>;
  const diag = resp.diagnosis as Record<string, unknown> | undefined;
  if (!diag || typeof diag !== 'object') {
    throw new AiAnalysisError('SERVER_ERROR', 'Missing diagnosis object in AI response.');
  }
  if (typeof diag.overallSeverity !== 'string' || !VALID_SEVERITIES.has(diag.overallSeverity as AiSeverity)) {
    throw new AiAnalysisError('SERVER_ERROR', 'Invalid severity level in AI response.');
  }
  if (typeof diag.summary !== 'string' || !diag.summary.trim()) {
    throw new AiAnalysisError('SERVER_ERROR', 'Missing summary in AI response.');
  }
  if (!Array.isArray(diag.confirmedFindings) || !Array.isArray(diag.probableCauses) || !Array.isArray(diag.recommendedActions)) {
    throw new AiAnalysisError('SERVER_ERROR', 'Incomplete diagnosis arrays in AI response.');
  }
  for (const f of diag.confirmedFindings as Array<Record<string, unknown>>) {
    if (!f || typeof f.component !== 'string' || typeof f.observation !== 'string' || !VALID_SEVERITIES.has(f.severity as AiSeverity)) {
      throw new AiAnalysisError('SERVER_ERROR', 'Invalid confirmedFinding entry in AI response.');
    }
  }
  for (const c of diag.probableCauses as Array<Record<string, unknown>>) {
    if (!c || typeof c.title !== 'string' || typeof c.explanation !== 'string' || !VALID_CONFIDENCE.has(String(c.confidence))) {
      throw new AiAnalysisError('SERVER_ERROR', 'Invalid probableCause entry in AI response.');
    }
  }
  for (const a of diag.recommendedActions as Array<Record<string, unknown>>) {
    if (!a || typeof a.step !== 'string' || !VALID_PRIORITY.has(String(a.priority))) {
      throw new AiAnalysisError('SERVER_ERROR', 'Invalid recommendedAction entry in AI response.');
    }
  }
  if (!Array.isArray(diag.untestedComponents) || !Array.isArray(diag.limitations)) {
    throw new AiAnalysisError('SERVER_ERROR', 'Missing untestedComponents or limitations in AI response.');
  }

  return {
    model: typeof resp.model === 'string' ? resp.model : 'gemini',
    analyzedAt: typeof resp.analyzedAt === 'string' ? resp.analyzedAt : new Date().toISOString(),
    diagnosis: diag as unknown as AiDiagnosis,
  };
}

export async function buildSanitizedDiagnosticSnapshot(): Promise<AiDiagnosticSnapshot> {
  const [summary, ram, storage, battery, security, latestTests] = await Promise.all([
    DeviceInfoProNative.getDashboardSummary(),
    DeviceInfoProNative.getRamInfo(),
    DeviceInfoProNative.getStorageInfo(),
    DeviceInfoProNative.getBatteryInfo(),
    DeviceInfoProNative.getSecurityInfo(),
    testRepository.getLatestByTest(),
  ]);

  const testedEntries = Object.values(latestTests).map((t) => ({
    testId: t.testId,
    status: t.status,
    summary: t.resultSummary,
    durationMs: t.durationMs,
  }));
  const testedIds = new Set(Object.keys(latestTests));
  const untestedTestIds = DIAGNOSTIC_TESTS.filter((t) => !testedIds.has(t.id)).map((t) => t.id);

  return {
    capturedAt: new Date().toISOString(),
    device: {
      manufacturer: summary.manufacturer,
      model: summary.model,
      androidVersion: summary.androidVersion,
      apiLevel: summary.apiLevel,
      cpuName: summary.cpuName,
      cpuCores: summary.cpuCores,
      gpuRenderer: summary.gpuRenderer,
      displayResolution: summary.displayResolution,
      refreshRateHz: summary.refreshRateHz,
      sensorsCount: summary.sensorsCount,
    },
    memory: {
      totalBytes: ram.totalBytes,
      availableBytes: ram.availableBytes,
      usagePercentage: Number(ram.usagePercentage.toFixed(1)),
      lowMemory: ram.lowMemory,
    },
    storage: {
      totalBytes: storage.totalBytes,
      freeBytes: storage.freeBytes,
      usagePercentage: Number(storage.usagePercentage.toFixed(1)),
    },
    battery: {
      levelPct: battery.levelPct,
      status: battery.status,
      isCharging: battery.isCharging,
      health: battery.health,
      temperatureC: battery.temperatureC,
      voltageVolts: battery.voltageVolts,
      chargingPowerWatts: battery.chargingPowerWatts,
      dischargingPowerWatts: battery.dischargingPowerWatts,
      measurementSupported: battery.measurementSupported,
    },
    security: {
      isDeviceSecure: security.isDeviceSecure,
      encryptionStatus: security.encryptionStatus,
      securityPatch: security.securityPatch,
      adbEnabled: security.adbEnabled,
      playIntegrityVerified: security.playIntegrityVerified,
    },
    tests: testedEntries,
    untestedTestIds,
  };
}

export async function checkProxyHealth(
  proxyUrl: string
): Promise<{ ok: boolean; geminiConfigured: boolean; authConfigured?: boolean; model?: string }> {
  const base = validateProxyUrl(proxyUrl);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${base}/api/health`, { signal: controller.signal });
    if (!res.ok) {
      throw new AiAnalysisError('SERVER_ERROR', `Health check returned HTTP ${res.status}`);
    }
    return (await res.json()) as {
      ok: boolean;
      geminiConfigured: boolean;
      authConfigured?: boolean;
      model?: string;
    };
  } catch (err) {
    if (err instanceof AiAnalysisError) throw err;
    if (err instanceof Error && err.name === 'AbortError') {
      throw new AiAnalysisError('TIMEOUT', 'Proxy health check timed out.');
    }
    throw new AiAnalysisError('NETWORK_OFFLINE', 'Unable to reach AI proxy server.');
  } finally {
    clearTimeout(timer);
  }
}

export async function analyzeWithDeviceDoctorAi(params: {
  proxyUrl: string;
  accessToken?: string;
  consentGranted: boolean;
  language: AppLanguage;
  snapshot: AiDiagnosticSnapshot;
}): Promise<AiAnalysisResponse> {
  if (!params.consentGranted) {
    throw new AiAnalysisError(
      'CONSENT_REQUIRED',
      'User consent is required before sending sanitized telemetry to Device Info Pro AI.'
    );
  }

  const base = validateProxyUrl(params.proxyUrl);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (params.accessToken?.trim()) {
    headers.Authorization = `Bearer ${params.accessToken.trim()}`;
  }

  try {
    const res = await fetch(`${base}/api/analyze`, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        language: params.language,
        snapshot: params.snapshot,
      }),
    });

    if (res.status === 401 || res.status === 403) {
      throw new AiAnalysisError('SERVER_ERROR', 'Proxy authentication failed (401/403). Check your access token.');
    }
    if (res.status === 429) {
      throw new AiAnalysisError('RATE_LIMITED', 'API rate limit exceeded. Please wait and retry.');
    }
    if (res.status === 503) {
      throw new AiAnalysisError(
        'SERVER_UNCONFIGURED',
        'Proxy server is missing GEMINI_API_KEY or PROXY_ACCESS_TOKEN (503).'
      );
    }
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new AiAnalysisError('SERVER_ERROR', `Proxy returned HTTP ${res.status}: ${text.slice(0, 120)}`);
    }

    const json = (await res.json()) as unknown;
    return validateAiAnalysisResponse(json);
  } catch (err) {
    if (err instanceof AiAnalysisError) throw err;
    if (err instanceof Error && err.name === 'AbortError') {
      throw new AiAnalysisError('TIMEOUT', 'AI analysis request timed out.');
    }
    throw new AiAnalysisError(
      'NETWORK_OFFLINE',
      'Network error or proxy server unreachable. Check your internet connection.'
    );
  } finally {
    clearTimeout(timer);
  }
}
