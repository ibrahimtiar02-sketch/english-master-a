export type AiSeverity = 'healthy' | 'low' | 'medium' | 'high' | 'critical';

export interface AiConfirmedFinding {
  component: string;
  observation: string;
  severity: AiSeverity;
}

export interface AiProbableCause {
  title: string;
  explanation: string;
  confidence: 'high' | 'medium' | 'low';
}

export interface AiRecommendedAction {
  step: string;
  priority: 'immediate' | 'soon' | 'optional';
}

export interface AiDiagnosis {
  overallSeverity: AiSeverity;
  summary: string;
  confirmedFindings: AiConfirmedFinding[];
  probableCauses: AiProbableCause[];
  recommendedActions: AiRecommendedAction[];
  untestedComponents: string[];
  limitations: string[];
}

export interface AiAnalysisResponse {
  model: string;
  analyzedAt: string;
  diagnosis: AiDiagnosis;
}

export interface AiDiagnosticSnapshot {
  capturedAt: string;
  device: {
    manufacturer: string;
    model: string;
    androidVersion: string;
    apiLevel: number;
    cpuName: string | null;
    cpuCores: number;
    gpuRenderer: string | null;
    displayResolution: string;
    refreshRateHz: number;
    sensorsCount: number;
  };
  memory: {
    totalBytes: number;
    availableBytes: number;
    usagePercentage: number;
    lowMemory: boolean;
  };
  storage: {
    totalBytes: number;
    freeBytes: number;
    usagePercentage: number;
  };
  battery: {
    levelPct: number | null;
    status: string;
    isCharging: boolean;
    health: string;
    temperatureC: number | null;
    voltageVolts: number | null;
    chargingPowerWatts: number | null;
    dischargingPowerWatts: number | null;
    measurementSupported: boolean;
  };
  security: {
    isDeviceSecure: boolean;
    encryptionStatus: string;
    securityPatch: string | null;
    adbEnabled: boolean;
    playIntegrityVerified: boolean;
  };
  tests: Array<{
    testId: string;
    status: string;
    summary: string;
    durationMs: number;
  }>;
  untestedTestIds: string[];
}

export type AiErrorCode =
  | 'PROXY_NOT_CONFIGURED'
  | 'INVALID_PROXY_URL'
  | 'CONSENT_REQUIRED'
  | 'NETWORK_OFFLINE'
  | 'TIMEOUT'
  | 'RATE_LIMITED'
  | 'SERVER_UNCONFIGURED'
  | 'SERVER_ERROR';

export class AiAnalysisError extends Error {
  code: AiErrorCode;
  constructor(code: AiErrorCode, message: string) {
    super(message);
    this.name = 'AiAnalysisError';
    this.code = code;
  }
}
