import type { Profile } from '@/features/onboarding/model';

export type TeacherMode = 'chat' | 'correct' | 'explain' | 'roleplay';

export interface TeacherMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  mode: TeacherMode;
  isDemo: boolean;
  createdAt: string;
}

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

export function offlineErrorMessage(language: 'ar' | 'en'): string {
  return language === 'ar'
    ? 'أنت لست متصل بالإنترنت، رجاءً الاتصال للاستفادة من المعلم الذكي.'
    : 'You are not connected to the internet. Please connect to use the AI Teacher.';
}

export function getAiProxyUrl(overrideUrl?: string): string | null {
  const local = overrideUrl?.trim();
  if (local) return local;
  const raw = typeof process !== 'undefined' ? process.env?.EXPO_PUBLIC_AI_PROXY_URL : undefined;
  const trimmed = raw?.trim();
  return trimmed ? trimmed : null;
}

export function isAiProxyConfigured(overrideUrl?: string): boolean {
  return getAiProxyUrl(overrideUrl) !== null;
}

export function getGeminiApiKey(overrideKey?: string): string | null {
  const local = overrideKey?.trim();
  if (local) return local;
  const envRaw = typeof process !== 'undefined' ? process.env?.EXPO_PUBLIC_GEMINI_API_KEY : undefined;
  const envTrimmed = envRaw?.trim();
  return envTrimmed ? envTrimmed : null;
}

export function getGeminiModel(): string {
  const raw = typeof process !== 'undefined' ? process.env?.EXPO_PUBLIC_GEMINI_MODEL : undefined;
  const trimmed = raw?.trim();
  return trimmed || DEFAULT_GEMINI_MODEL;
}

export function isGeminiConfigured(overrideKey?: string): boolean {
  return getGeminiApiKey(overrideKey) !== null;
}

export function isLiveAiConfigured(overrideKey?: string, overrideProxyUrl?: string): boolean {
  return isGeminiConfigured(overrideKey) || isAiProxyConfigured(overrideProxyUrl);
}

export function buildGeminiSystemPrompt(
  mode: TeacherMode,
  profile: Profile | null,
  language: 'ar' | 'en',
): string {
  const level = profile?.level ?? 'A1';
  const goal = profile?.goal ?? 'general';
  const name = profile?.displayName ? `Student name: ${profile.displayName}. ` : '';
  const langRule =
    language === 'ar'
      ? 'Explain rules, feedback, and tips in clear Arabic while keeping English examples and corrections in English.'
      : 'Respond clearly in English, adding brief helpful examples suited to the student level.';

  const modeRules: Record<TeacherMode, string> = {
    chat: 'Have a friendly, encouraging English conversation suited to their CEFR level and ask one short follow-up question.',
    correct: 'Correct any grammar, spelling, or phrasing mistakes in the student message, show the corrected English sentence, and list concise explanations.',
    explain: 'Explain the requested English grammar rule or vocabulary word clearly with 2 practical examples and a quick tip.',
    roleplay: 'Act out a realistic everyday or workplace dialogue scene with the student, staying in character and guiding their next reply.',
  };

  return (
    `You are English Master AI, a patient and practical bilingual English teacher. ` +
    `${name}Student CEFR level: ${level}. Learning goal: ${goal}. ` +
    `Mode: ${mode}. ${modeRules[mode]} ${langRule} Keep replies concise and easy to read on a mobile screen.`
  );
}

async function sendToGemini(params: {
  apiKey: string;
  message: string;
  mode: TeacherMode;
  history: TeacherMessage[];
  profile: Profile | null;
  language: 'ar' | 'en';
}): Promise<string> {
  const model = getGeminiModel();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(params.apiKey)}`;
  const systemPrompt = buildGeminiSystemPrompt(params.mode, params.profile, params.language);

  const recent = params.history.slice(-10).map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    let res: Response;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [...recent, { role: 'user', parts: [{ text: params.message }] }],
          generationConfig: { temperature: 0.7, maxOutputTokens: 700 },
        }),
      });
    } catch {
      throw new Error(offlineErrorMessage(params.language));
    }

    if (!res.ok) {
      throw new Error(
        params.language === 'ar'
          ? `تعذر الاتصال بـ Gemini (رمز الخطأ ${res.status}). تحقق من صحة المفتاح.`
          : `Gemini request failed (HTTP ${res.status}). Check your API key.`,
      );
    }
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const reply = data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? '')
      .join('')
      .trim();
    if (!reply) {
      throw new Error(
        params.language === 'ar'
          ? 'لم يُرجع Gemini رداً. حاول مرة أخرى.'
          : 'Gemini returned an empty response. Please try again.',
      );
    }
    return reply;
  } finally {
    clearTimeout(timer);
  }
}

export async function sendTeacherMessage(params: {
  message: string;
  mode: TeacherMode;
  history: TeacherMessage[];
  profile: Profile | null;
  language: 'ar' | 'en';
  geminiApiKey?: string;
  proxyUrl?: string;
}): Promise<{ reply: string; isDemo: boolean }> {
  const geminiKey = getGeminiApiKey(params.geminiApiKey);
  if (geminiKey) {
    const reply = await sendToGemini({ ...params, apiKey: geminiKey });
    return { reply, isDemo: false };
  }

  const proxyUrl = getAiProxyUrl(params.proxyUrl);
  if (!proxyUrl) {
    throw new Error(
      params.language === 'ar'
        ? 'يرجى إضافة مفتاح Gemini API في الإعدادات أولاً.'
        : 'Please add your Gemini API key in Settings first.',
    );
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    let res: Response;
    try {
      res = await fetch(proxyUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: params.message,
          mode: params.mode,
          language: params.language,
          level: params.profile?.level ?? 'A1',
          goal: params.profile?.goal ?? 'general',
          history: params.history.slice(-10).map((m) => ({ role: m.role, content: m.content })),
        }),
      });
    } catch {
      throw new Error(offlineErrorMessage(params.language));
    }
    if (!res.ok) {
      let detail = '';
      try {
        const errJson = (await res.json()) as { error?: unknown };
        if (typeof errJson?.error === 'string' && errJson.error.trim()) {
          detail = `: ${errJson.error.trim()}`;
        }
      } catch {
        // ignore non-JSON error body
      }
      throw new Error(`HTTP ${res.status}${detail}`);
    }
    const data = (await res.json()) as { reply?: unknown };
    if (typeof data.reply !== 'string' || !data.reply.trim()) {
      throw new Error('Empty AI reply');
    }
    return { reply: data.reply.trim(), isDemo: false };
  } finally {
    clearTimeout(timer);
  }
}
