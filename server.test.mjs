import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import {
  createRateLimiter,
  createServerHandler,
  sanitizeSnapshot,
  validateGeminiDiagnosis,
} from './index.mjs';

const VALID_SNAPSHOT = {
  capturedAt: '2026-12-13T10:00:00.000Z',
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
  memory: { totalBytes: 8000, availableBytes: 4000, usagePercentage: 50, lowMemory: false },
  storage: { totalBytes: 128000, freeBytes: 64000, usagePercentage: 50 },
  battery: {
    levelPct: 85,
    status: 'Discharging',
    isCharging: false,
    health: 'Good',
    temperatureC: 32.5,
    voltageVolts: 4.1,
    chargingPowerWatts: null,
    dischargingPowerWatts: 2.3,
    measurementSupported: true,
  },
  security: {
    isDeviceSecure: true,
    encryptionStatus: 'Active',
    securityPatch: '2026-10-05',
    adbEnabled: false,
    playIntegrityVerified: false,
  },
  tests: [{ testId: 'gps', status: 'Passed', summary: 'Fix OK', durationMs: 900 }],
  untestedTestIds: ['camera'],
};

const VALID_AI_RESPONSE = {
  overallSeverity: 'healthy',
  summary: 'Device telemetry looks healthy.',
  confirmedFindings: [],
  probableCauses: [],
  recommendedActions: [],
  untestedComponents: ['camera'],
  limitations: [],
};

test('allowlist sanitizeSnapshot accepts valid snapshot and rejects disallowed/personal fields', () => {
  const clean = sanitizeSnapshot(VALID_SNAPSHOT);
  assert.equal(clean.device.model, 'Pixel 8');

  assert.throws(() => sanitizeSnapshot({ ...VALID_SNAPSHOT, localIp: '192.168.1.10' }), /DISALLOWED_FIELD/);
  assert.throws(() => sanitizeSnapshot({ ...VALID_SNAPSHOT, latitude: 15.5, longitude: 32.5 }), /DISALLOWED_FIELD/);
  assert.throws(
    () =>
      sanitizeSnapshot({
        ...VALID_SNAPSHOT,
        device: { ...VALID_SNAPSHOT.device, installedApps: ['com.example'] },
      }),
    /DISALLOWED_FIELD/
  );
});

test('validateGeminiDiagnosis rejects invalid severity, confidence, or >30 confirmedFindings', () => {
  assert.throws(() => validateGeminiDiagnosis({ overallSeverity: 'extreme' }), /INVALID_OVERALL_SEVERITY/);
  assert.throws(
    () =>
      validateGeminiDiagnosis({
        ...VALID_AI_RESPONSE,
        probableCauses: [{ title: 'X', explanation: 'Y', confidence: 'certain' }],
      }),
    /INVALID_CAUSE_ITEM/
  );

  const tooManyFindings = Array.from({ length: 31 }, (_, i) => ({
    component: `comp_${i}`,
    observation: 'obs',
    severity: 'low',
  }));
  assert.throws(
    () =>
      validateGeminiDiagnosis({
        ...VALID_AI_RESPONSE,
        confirmedFindings: tooManyFindings,
      }),
    /INVALID_CONFIRMED_FINDINGS/
  );
});

test('createRateLimiter caps bucket map at 10,000 keys and evicts oldest entry', () => {
  const limiter = createRateLimiter({ windowMs: 60_000, max: 5 });
  try {
    for (let i = 0; i < 10_005; i++) {
      limiter.check(`10.0.${Math.floor(i / 256)}.${i % 256}`);
    }
    assert.equal(limiter.size(), 10_000);
  } finally {
    limiter.stop();
  }
});

test('server enforces Bearer auth, rate limit (429), and rejects invalid Gemini output (502)', async () => {
  const limiter = createRateLimiter({ windowMs: 60_000, max: 2 });
  let mockGeminiCalls = 0;

  const mockFetch = async () => {
    mockGeminiCalls += 1;
    if (mockGeminiCalls === 1) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: JSON.stringify({ overallSeverity: 'invalid' }) }] } }],
        }),
      };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: JSON.stringify(VALID_AI_RESPONSE) }] } }],
      }),
    };
  };

  const server = http.createServer(
    createServerHandler({
      geminiApiKey: 'test-key-123',
      proxyAccessToken: 'secret-token',
      allowedOrigins: ['https://allowed.example.com'],
      rateLimiter: limiter,
      fetchImpl: mockFetch,
    })
  );

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    const unauth = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language: 'en', snapshot: VALID_SNAPSHOT }),
    });
    assert.equal(unauth.status, 401);

    const badAi = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer secret-token' },
      body: JSON.stringify({ language: 'en', snapshot: VALID_SNAPSHOT }),
    });
    assert.equal(badAi.status, 502);

    const okAi = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer secret-token' },
      body: JSON.stringify({ language: 'en', snapshot: VALID_SNAPSHOT }),
    });
    assert.equal(okAi.status, 200);

    const rlRes = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer secret-token' },
      body: JSON.stringify({ language: 'en', snapshot: VALID_SNAPSHOT }),
    });
    assert.equal(rlRes.status, 429);
  } finally {
    limiter.stop();
    await new Promise((resolve) => server.close(resolve));
  }
});

test('TRUST_PROXY=false ignores X-Forwarded-For while TRUST_PROXY=true isolates buckets by X-Forwarded-For', async () => {
  const mockFetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      candidates: [{ content: { parts: [{ text: JSON.stringify(VALID_AI_RESPONSE) }] } }],
    }),
  });

  // 1. trustProxy: false -> spoofing X-Forwarded-For still shares the same socket IP bucket
  const limiterFalse = createRateLimiter({ windowMs: 60_000, max: 1 });
  const srvFalse = http.createServer(
    createServerHandler({
      geminiApiKey: 'test-key-123',
      proxyAccessToken: 'secret-token',
      trustProxy: false,
      rateLimiter: limiterFalse,
      fetchImpl: mockFetch,
    })
  );
  await new Promise((resolve) => srvFalse.listen(0, '127.0.0.1', resolve));
  const urlFalse = `http://127.0.0.1:${srvFalse.address().port}`;

  try {
    const r1 = await fetch(`${urlFalse}/api/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer secret-token',
        'X-Forwarded-For': '203.0.113.10',
      },
      body: JSON.stringify({ language: 'en', snapshot: VALID_SNAPSHOT }),
    });
    assert.equal(r1.status, 200);

    const r2 = await fetch(`${urlFalse}/api/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer secret-token',
        'X-Forwarded-For': '203.0.113.11',
      },
      body: JSON.stringify({ language: 'en', snapshot: VALID_SNAPSHOT }),
    });
    assert.equal(r2.status, 429);
  } finally {
    limiterFalse.stop();
    await new Promise((resolve) => srvFalse.close(resolve));
  }

  // 2. trustProxy: true -> distinct X-Forwarded-For IPs get separate buckets
  const limiterTrue = createRateLimiter({ windowMs: 60_000, max: 1 });
  const srvTrue = http.createServer(
    createServerHandler({
      geminiApiKey: 'test-key-123',
      proxyAccessToken: 'secret-token',
      trustProxy: true,
      rateLimiter: limiterTrue,
      fetchImpl: mockFetch,
    })
  );
  await new Promise((resolve) => srvTrue.listen(0, '127.0.0.1', resolve));
  const urlTrue = `http://127.0.0.1:${srvTrue.address().port}`;

  try {
    const r1 = await fetch(`${urlTrue}/api/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer secret-token',
        'X-Forwarded-For': '203.0.113.10',
      },
      body: JSON.stringify({ language: 'en', snapshot: VALID_SNAPSHOT }),
    });
    assert.equal(r1.status, 200);

    const r2 = await fetch(`${urlTrue}/api/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer secret-token',
        'X-Forwarded-For': '203.0.113.11',
      },
      body: JSON.stringify({ language: 'en', snapshot: VALID_SNAPSHOT }),
    });
    assert.equal(r2.status, 200);
  } finally {
    limiterTrue.stop();
    await new Promise((resolve) => srvTrue.close(resolve));
  }
});
