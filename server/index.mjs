import crypto from 'node:crypto';
import http from 'node:http';
import { pathToFileURL } from 'node:url';

const PORT = Number(process.env.PORT || 8787);
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const RATE_LIMIT_WINDOW_MS = Number(process.env.RATE_LIMIT_WINDOW_MS || 60_000);
const RATE_LIMIT_MAX = Number(process.env.RATE_LIMIT_MAX || 20);
const REQUEST_TIMEOUT_MS = Number(process.env.REQUEST_TIMEOUT_MS || 22_000);
const MAX_BODY_BYTES = 64 * 1024;

const ALLOWED_SEVERITIES = new Set(['healthy', 'low', 'medium', 'high', 'critical']);
const ALLOWED_CONFIDENCE = new Set(['high', 'medium', 'low']);
const ALLOWED_PRIORITY = new Set(['immediate', 'soon', 'optional']);

export function redactSecrets(text) {
  return String(text || '')
    .replace(/AIza[0-9A-Za-z\-_]{20,}/g, '[REDACTED_KEY]')
    .replace(/Bearer\s+[0-9A-Za-z\-_.~+/=]+/gi, 'Bearer [REDACTED_TOKEN]');
}

export function timingSafeEqualStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function createRateLimiter({ windowMs = RATE_LIMIT_WINDOW_MS, max = RATE_LIMIT_MAX } = {}) {
  const buckets = new Map();
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, bucket] of buckets.entries()) {
      if (now - bucket.windowStart > windowMs) {
        buckets.delete(key);
      }
    }
  }, Math.max(10_000, windowMs));
  cleanupTimer.unref();

  return {
    check(key) {
      const now = Date.now();
      const bucket = buckets.get(key);
      if (!bucket || now - bucket.windowStart > windowMs) {
        if (buckets.size >= 10_000) {
          const oldestKey = buckets.keys().next().value;
          if (oldestKey !== undefined) buckets.delete(oldestKey);
        }
        buckets.set(key, { windowStart: now, count: 1 });
        return { allowed: true, remaining: Math.max(0, max - 1), retryAfterSec: 0 };
      }
      if (bucket.count >= max) {
        const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - bucket.windowStart)) / 1000));
        return { allowed: false, remaining: 0, retryAfterSec };
      }
      bucket.count += 1;
      return { allowed: true, remaining: Math.max(0, max - bucket.count), retryAfterSec: 0 };
    },
    size() {
      return buckets.size;
    },
    stop() {
      clearInterval(cleanupTimer);
    },
  };
}

function assertAllowedKeys(obj, allowedKeys, path) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    throw new Error(`INVALID_SNAPSHOT:${path}_MUST_BE_OBJECT`);
  }
  const allowed = new Set(allowedKeys);
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) {
      throw new Error(`INVALID_SNAPSHOT:DISALLOWED_FIELD_${path}.${key}`);
    }
  }
}

function asBoundedStr(val, path, maxLen = 120) {
  if (typeof val !== 'string') throw new Error(`INVALID_SNAPSHOT:${path}_MUST_BE_STRING`);
  return val.trim().slice(0, maxLen);
}

function asNullableBoundedStr(val, path, maxLen = 120) {
  if (val === null || val === undefined) return null;
  return asBoundedStr(val, path, maxLen);
}

function asFiniteNum(val, path) {
  if (typeof val !== 'number' || !Number.isFinite(val)) {
    throw new Error(`INVALID_SNAPSHOT:${path}_MUST_BE_FINITE_NUMBER`);
  }
  return val;
}

function asNullableFiniteNum(val, path) {
  if (val === null || val === undefined) return null;
  return asFiniteNum(val, path);
}

function asBool(val, path) {
  if (typeof val !== 'boolean') throw new Error(`INVALID_SNAPSHOT:${path}_MUST_BE_BOOLEAN`);
  return val;
}

/**
 * Strict allowlist validator & sanitizer for AiDiagnosticSnapshot.
 * Rejects any unknown fields, personal identifiers, GPS coordinates, IP addresses, or app lists.
 */
export function sanitizeSnapshot(raw) {
  assertAllowedKeys(
    raw,
    ['capturedAt', 'device', 'memory', 'storage', 'battery', 'security', 'tests', 'untestedTestIds'],
    'snapshot'
  );

  assertAllowedKeys(
    raw.device,
    [
      'manufacturer',
      'model',
      'androidVersion',
      'apiLevel',
      'cpuName',
      'cpuCores',
      'gpuRenderer',
      'displayResolution',
      'refreshRateHz',
      'sensorsCount',
    ],
    'device'
  );
  assertAllowedKeys(raw.memory, ['totalBytes', 'availableBytes', 'usagePercentage', 'lowMemory'], 'memory');
  assertAllowedKeys(raw.storage, ['totalBytes', 'freeBytes', 'usagePercentage'], 'storage');
  assertAllowedKeys(
    raw.battery,
    [
      'levelPct',
      'status',
      'isCharging',
      'health',
      'temperatureC',
      'voltageVolts',
      'chargingPowerWatts',
      'dischargingPowerWatts',
      'measurementSupported',
    ],
    'battery'
  );
  assertAllowedKeys(
    raw.security,
    ['isDeviceSecure', 'encryptionStatus', 'securityPatch', 'adbEnabled', 'playIntegrityVerified'],
    'security'
  );

  if (!Array.isArray(raw.tests) || raw.tests.length > 30) {
    throw new Error('INVALID_SNAPSHOT:tests_INVALID_ARRAY');
  }
  const cleanTests = raw.tests.map((item, idx) => {
    assertAllowedKeys(item, ['testId', 'status', 'summary', 'durationMs'], `tests[${idx}]`);
    return {
      testId: asBoundedStr(item.testId, `tests[${idx}].testId`, 64),
      status: asBoundedStr(item.status, `tests[${idx}].status`, 32),
      summary: asBoundedStr(item.summary, `tests[${idx}].summary`, 200),
      durationMs: asFiniteNum(item.durationMs, `tests[${idx}].durationMs`),
    };
  });

  if (!Array.isArray(raw.untestedTestIds) || raw.untestedTestIds.length > 30) {
    throw new Error('INVALID_SNAPSHOT:untestedTestIds_INVALID_ARRAY');
  }
  const cleanUntested = raw.untestedTestIds.map((id, idx) =>
    asBoundedStr(id, `untestedTestIds[${idx}]`, 64)
  );

  return {
    capturedAt: asBoundedStr(raw.capturedAt, 'capturedAt', 64),
    device: {
      manufacturer: asBoundedStr(raw.device.manufacturer, 'device.manufacturer', 80),
      model: asBoundedStr(raw.device.model, 'device.model', 80),
      androidVersion: asBoundedStr(raw.device.androidVersion, 'device.androidVersion', 32),
      apiLevel: asFiniteNum(raw.device.apiLevel, 'device.apiLevel'),
      cpuName: asNullableBoundedStr(raw.device.cpuName, 'device.cpuName', 100),
      cpuCores: asFiniteNum(raw.device.cpuCores, 'device.cpuCores'),
      gpuRenderer: asNullableBoundedStr(raw.device.gpuRenderer, 'device.gpuRenderer', 100),
      displayResolution: asBoundedStr(raw.device.displayResolution, 'device.displayResolution', 32),
      refreshRateHz: asFiniteNum(raw.device.refreshRateHz, 'device.refreshRateHz'),
      sensorsCount: asFiniteNum(raw.device.sensorsCount, 'device.sensorsCount'),
    },
    memory: {
      totalBytes: asFiniteNum(raw.memory.totalBytes, 'memory.totalBytes'),
      availableBytes: asFiniteNum(raw.memory.availableBytes, 'memory.availableBytes'),
      usagePercentage: asFiniteNum(raw.memory.usagePercentage, 'memory.usagePercentage'),
      lowMemory: asBool(raw.memory.lowMemory, 'memory.lowMemory'),
    },
    storage: {
      totalBytes: asFiniteNum(raw.storage.totalBytes, 'storage.totalBytes'),
      freeBytes: asFiniteNum(raw.storage.freeBytes, 'storage.freeBytes'),
      usagePercentage: asFiniteNum(raw.storage.usagePercentage, 'storage.usagePercentage'),
    },
    battery: {
      levelPct: asNullableFiniteNum(raw.battery.levelPct, 'battery.levelPct'),
      status: asBoundedStr(raw.battery.status, 'battery.status', 40),
      isCharging: asBool(raw.battery.isCharging, 'battery.isCharging'),
      health: asBoundedStr(raw.battery.health, 'battery.health', 40),
      temperatureC: asNullableFiniteNum(raw.battery.temperatureC, 'battery.temperatureC'),
      voltageVolts: asNullableFiniteNum(raw.battery.voltageVolts, 'battery.voltageVolts'),
      chargingPowerWatts: asNullableFiniteNum(raw.battery.chargingPowerWatts, 'battery.chargingPowerWatts'),
      dischargingPowerWatts: asNullableFiniteNum(
        raw.battery.dischargingPowerWatts,
        'battery.dischargingPowerWatts'
      ),
      measurementSupported: asBool(raw.battery.measurementSupported, 'battery.measurementSupported'),
    },
    security: {
      isDeviceSecure: asBool(raw.security.isDeviceSecure, 'security.isDeviceSecure'),
      encryptionStatus: asBoundedStr(raw.security.encryptionStatus, 'security.encryptionStatus', 60),
      securityPatch: asNullableBoundedStr(raw.security.securityPatch, 'security.securityPatch', 32),
      adbEnabled: asBool(raw.security.adbEnabled, 'security.adbEnabled'),
      playIntegrityVerified: asBool(raw.security.playIntegrityVerified, 'security.playIntegrityVerified'),
    },
    tests: cleanTests,
    untestedTestIds: cleanUntested,
  };
}

/**
 * Strict runtime JSON schema validator for Gemini diagnosis output.
 */
export function validateGeminiDiagnosis(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('INVALID_AI_RESPONSE:ROOT_NOT_OBJECT');
  }
  if (!ALLOWED_SEVERITIES.has(raw.overallSeverity)) {
    throw new Error('INVALID_AI_RESPONSE:INVALID_OVERALL_SEVERITY');
  }
  if (typeof raw.summary !== 'string' || !raw.summary.trim()) {
    throw new Error('INVALID_AI_RESPONSE:MISSING_SUMMARY');
  }
  if (!Array.isArray(raw.confirmedFindings) || raw.confirmedFindings.length > 30) {
    throw new Error('INVALID_AI_RESPONSE:INVALID_CONFIRMED_FINDINGS');
  }
  for (const item of raw.confirmedFindings) {
    if (
      !item ||
      typeof item.component !== 'string' ||
      typeof item.observation !== 'string' ||
      !ALLOWED_SEVERITIES.has(item.severity)
    ) {
      throw new Error('INVALID_AI_RESPONSE:INVALID_FINDING_ITEM');
    }
  }
  if (!Array.isArray(raw.probableCauses)) {
    throw new Error('INVALID_AI_RESPONSE:INVALID_PROBABLE_CAUSES');
  }
  for (const cause of raw.probableCauses) {
    if (
      !cause ||
      typeof cause.title !== 'string' ||
      typeof cause.explanation !== 'string' ||
      !ALLOWED_CONFIDENCE.has(cause.confidence)
    ) {
      throw new Error('INVALID_AI_RESPONSE:INVALID_CAUSE_ITEM');
    }
  }
  if (!Array.isArray(raw.recommendedActions)) {
    throw new Error('INVALID_AI_RESPONSE:INVALID_RECOMMENDED_ACTIONS');
  }
  for (const action of raw.recommendedActions) {
    if (
      !action ||
      typeof action.step !== 'string' ||
      !ALLOWED_PRIORITY.has(action.priority)
    ) {
      throw new Error('INVALID_AI_RESPONSE:INVALID_ACTION_ITEM');
    }
  }
  if (!Array.isArray(raw.untestedComponents) || !raw.untestedComponents.every((x) => typeof x === 'string')) {
    throw new Error('INVALID_AI_RESPONSE:INVALID_UNTESTED_COMPONENTS');
  }
  if (!Array.isArray(raw.limitations) || !raw.limitations.every((x) => typeof x === 'string')) {
    throw new Error('INVALID_AI_RESPONSE:INVALID_LIMITATIONS');
  }
  return raw;
}

function buildSystemInstruction(language) {
  const isAr = language === 'ar';
  return [
    'You are Device Doctor AI, an expert Android hardware and systems diagnostic physician.',
    'STRICT ENGINEERING RULES:',
    '1. Base every statement strictly on the telemetry and diagnostic test results provided in the JSON input.',
    '2. NEVER invent measurements, fabricate sensor values, or claim to have tested components that are missing, NotAvailable, RequiresPermission, or not run.',
    '3. Clearly distinguish CONFIRMED FINDINGS (directly observed in telemetry/test results) from PROBABLE CAUSES (engineering hypotheses).',
    '4. Provide practical, safe, actionable repair steps.',
    '5. Output ONLY valid JSON matching this exact schema:',
    '{',
    '  "overallSeverity": "healthy" | "low" | "medium" | "high" | "critical",',
    '  "summary": string,',
    '  "confirmedFindings": [{ "component": string, "observation": string, "severity": "healthy"|"low"|"medium"|"high"|"critical" }],',
    '  "probableCauses": [{ "title": string, "explanation": string, "confidence": "high"|"medium"|"low" }],',
    '  "recommendedActions": [{ "step": string, "priority": "immediate"|"soon"|"optional" }],',
    '  "untestedComponents": string[],',
    '  "limitations": string[]',
    '}',
    isAr
      ? '6. Write all human-readable text fields in clear, professional Arabic (keeping standard technical terms like RAM, CPU, GPU, GPS, Android in English where helpful).'
      : '6. Write all human-readable text fields in clear, professional English.',
  ].join('\n');
}

function getCorsHeaders(req, allowedOrigins) {
  const origin = req.headers.origin;
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
  };
  if (origin && allowedOrigins.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Vary'] = 'Origin';
    headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
  }
  return headers;
}

function sendJson(req, res, statusCode, payload, allowedOrigins, extraHeaders = {}) {
  res.writeHead(statusCode, { ...getCorsHeaders(req, allowedOrigins), ...extraHeaders });
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

async function callGemini({ apiKey, model, language, snapshot, fetchImpl = fetch }) {
  // Never pass GEMINI_API_KEY in the URL; always use x-goog-api-key header.
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetchImpl(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: buildSystemInstruction(language) }],
        },
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Analyze this real Android device diagnostic snapshot and return the structured JSON diagnosis:\n${JSON.stringify(snapshot)}`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (response.status === 429) {
      const err = new Error('RATE_LIMITED');
      err.status = 429;
      throw err;
    }

    if (!response.ok) {
      const err = new Error(`UPSTREAM_HTTP_${response.status}`);
      err.status = 502;
      throw err;
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      const err = new Error('EMPTY_AI_RESPONSE');
      err.status = 502;
      throw err;
    }

    const parsed = JSON.parse(rawText);
    return validateGeminiDiagnosis(parsed);
  } finally {
    clearTimeout(timer);
  }
}

export function createServerHandler({
  geminiApiKey = process.env.GEMINI_API_KEY || '',
  proxyAccessToken = process.env.PROXY_ACCESS_TOKEN || '',
  geminiModel = GEMINI_MODEL,
  allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  trustProxy = process.env.TRUST_PROXY === 'true',
  rateLimiter = createRateLimiter(),
  fetchImpl = fetch,
} = {}) {
  return async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, getCorsHeaders(req, allowedOrigins));
      res.end();
      return;
    }

    const clientIp =
      trustProxy && req.headers['x-forwarded-for']
        ? String(req.headers['x-forwarded-for']).split(',')[0].trim()
        : String(req.socket?.remoteAddress || 'unknown');

    if (req.url === '/api/health' && req.method === 'GET') {
      sendJson(
        req,
        res,
        200,
        {
          ok: true,
          service: 'Device Info Pro AI Proxy',
          model: geminiModel,
          geminiConfigured: Boolean(geminiApiKey),
          authConfigured: Boolean(proxyAccessToken),
        },
        allowedOrigins
      );
      return;
    }

    if (req.url === '/api/analyze' && req.method === 'POST') {
      if (!proxyAccessToken) {
        sendJson(
          req,
          res,
          503,
          { error: 'PROXY_AUTH_NOT_CONFIGURED', message: 'PROXY_ACCESS_TOKEN is not configured.' },
          allowedOrigins
        );
        return;
      }

      const authHeader = String(req.headers.authorization || '');
      const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      if (!timingSafeEqualStr(bearer, proxyAccessToken)) {
        sendJson(req, res, 401, { error: 'UNAUTHORIZED', message: 'Invalid or missing Bearer token.' }, allowedOrigins);
        return;
      }

      const rl = rateLimiter.check(clientIp);
      if (!rl.allowed) {
        sendJson(
          req,
          res,
          429,
          { error: 'RATE_LIMITED', message: 'Too many requests. Please wait before retrying.' },
          allowedOrigins,
          { 'Retry-After': String(rl.retryAfterSec), 'X-RateLimit-Remaining': '0' }
        );
        return;
      }

      if (!geminiApiKey) {
        sendJson(
          req,
          res,
          503,
          { error: 'GEMINI_NOT_CONFIGURED', message: 'GEMINI_API_KEY is not configured on the server.' },
          allowedOrigins
        );
        return;
      }

      let body;
      try {
        body = await readJsonBody(req);
      } catch (e) {
        const code = e.message === 'PAYLOAD_TOO_LARGE' ? 413 : 400;
        sendJson(req, res, code, { error: e.message }, allowedOrigins);
        return;
      }

      let sanitized;
      try {
        sanitized = sanitizeSnapshot(body.snapshot);
      } catch (e) {
        sendJson(req, res, 400, { error: redactSecrets(e.message) }, allowedOrigins);
        return;
      }

      const language = body.language === 'ar' ? 'ar' : 'en';

      try {
        const diagnosis = await callGemini({
          apiKey: geminiApiKey,
          model: geminiModel,
          language,
          snapshot: sanitized,
          fetchImpl,
        });
        sendJson(
          req,
          res,
          200,
          {
            model: geminiModel,
            analyzedAt: new Date().toISOString(),
            diagnosis,
          },
          allowedOrigins,
          { 'X-RateLimit-Remaining': String(rl.remaining) }
        );
      } catch (e) {
        if (e.name === 'AbortError') {
          sendJson(req, res, 504, { error: 'UPSTREAM_TIMEOUT', message: 'Gemini API request timed out.' }, allowedOrigins);
          return;
        }
        const status = e.status || (String(e.message).startsWith('INVALID_AI_RESPONSE') ? 502 : 502);
        sendJson(
          req,
          res,
          status,
          { error: redactSecrets(e.message || 'UPSTREAM_ERROR') },
          allowedOrigins
        );
      }
      return;
    }

    sendJson(req, res, 404, { error: 'NOT_FOUND' }, allowedOrigins);
  };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const server = http.createServer(createServerHandler());
  server.listen(PORT, () => {
    console.log(`Device Info Pro AI Proxy listening on port ${PORT}`);
  });
}
