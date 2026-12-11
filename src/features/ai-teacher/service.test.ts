import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGeminiSystemPrompt,
  isAiProxyConfigured,
  isGeminiConfigured,
  isLiveAiConfigured,
  offlineErrorMessage,
  sendTeacherMessage,
} from './service.ts';
import type { Profile } from '../onboarding/model.ts';

const sampleProfile: Profile = {
  displayName: 'Ahmed',
  level: 'B1',
  goal: 'work',
  dailyMinutes: 20,
  focus: ['speaking', 'grammar'],
};

test('isAiProxyConfigured reflects EXPO_PUBLIC_AI_PROXY_URL', () => {
  const prev = process.env.EXPO_PUBLIC_AI_PROXY_URL;
  delete process.env.EXPO_PUBLIC_AI_PROXY_URL;
  try {
    assert.equal(isAiProxyConfigured(), false);
    assert.equal(isAiProxyConfigured('https://example.workers.dev'), true);
  } finally {
    if (prev !== undefined) process.env.EXPO_PUBLIC_AI_PROXY_URL = prev;
  }
});

test('isGeminiConfigured and isLiveAiConfigured detect a provided API key', () => {
  assert.equal(isGeminiConfigured(''), false);
  assert.equal(isGeminiConfigured('AIzaTestKey123'), true);
  assert.equal(isLiveAiConfigured('AIzaTestKey123'), true);
});

test('buildGeminiSystemPrompt includes level, mode, and Arabic instruction', () => {
  const prompt = buildGeminiSystemPrompt('correct', sampleProfile, 'ar');
  assert.ok(prompt.includes('B1'));
  assert.ok(prompt.includes('correct'));
  assert.ok(prompt.includes('Arabic'));
});

test('offlineErrorMessage returns clear Arabic prompt when offline', () => {
  assert.ok(offlineErrorMessage('ar').includes('لست متصل بالإنترنت'));
  assert.ok(offlineErrorMessage('en').includes('not connected'));
});

test('sendTeacherMessage rejects when no Gemini key or proxy is configured', async () => {
  const prevKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
  const prevProxy = process.env.EXPO_PUBLIC_AI_PROXY_URL;
  delete process.env.EXPO_PUBLIC_GEMINI_API_KEY;
  delete process.env.EXPO_PUBLIC_AI_PROXY_URL;
  try {
    await assert.rejects(
      () =>
        sendTeacherMessage({
          message: 'Hello',
          mode: 'chat',
          history: [],
          profile: sampleProfile,
          language: 'ar',
          geminiApiKey: '',
          proxyUrl: '',
        }),
      /Gemini/,
    );
  } finally {
    if (prevKey !== undefined) process.env.EXPO_PUBLIC_GEMINI_API_KEY = prevKey;
    if (prevProxy !== undefined) process.env.EXPO_PUBLIC_AI_PROXY_URL = prevProxy;
  }
});
