/**
 * Cloudflare Worker AI Proxy for English Master AI
 *
 * Keeps your GEMINI_API_KEY secret on Cloudflare while allowing all app users
 * to chat with the Gemini AI Teacher without entering any API key.
 *
 * Environment Variables / Secrets on Cloudflare:
 * - GEMINI_API_KEY (Secret): Your Google AI Studio Gemini API key
 * - GEMINI_MODEL (Optional Text Variable): Defaults to "gemini-2.5-flash"
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
  });
}

function buildSystemPrompt(mode, level, goal, language) {
  const langRule =
    language === 'ar'
      ? 'Explain rules, feedback, and tips in clear Arabic while keeping English examples and corrections in English.'
      : 'Respond clearly in English, adding brief helpful examples suited to the student level.';

  const modeRules = {
    chat: 'Have a friendly, encouraging English conversation suited to their CEFR level and ask one short follow-up question.',
    correct: 'Correct any grammar, spelling, or phrasing mistakes in the student message, show the corrected English sentence, and list concise explanations.',
    explain: 'Explain the requested English grammar rule or vocabulary word clearly with 2 practical examples and a quick tip.',
    roleplay: 'Act out a realistic everyday or workplace dialogue scene with the student, staying in character and guiding their next reply.',
  };

  return (
    `You are English Master AI, a patient and practical bilingual English teacher. ` +
    `Student CEFR level: ${level || 'A1'}. Learning goal: ${goal || 'general'}. ` +
    `Mode: ${mode || 'chat'}. ${modeRules[mode] || modeRules.chat} ${langRule} ` +
    `Keep replies concise and easy to read on a mobile screen.`
  );
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (request.method !== 'POST') {
      return jsonResponse({ error: 'Method not allowed' }, 405);
    }

    const apiKey = String(env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return jsonResponse({ error: 'Server GEMINI_API_KEY is not configured' }, 500);
    }

    let payload;
    try {
      payload = await request.json();
    } catch {
      return jsonResponse({ error: 'Invalid JSON body' }, 400);
    }

    const message = typeof payload.message === 'string' ? payload.message.trim() : '';
    if (!message) {
      return jsonResponse({ error: 'Message is required' }, 400);
    }

    const model = env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    const systemPrompt = buildSystemPrompt(
      payload.mode,
      payload.level,
      payload.goal,
      payload.language,
    );

    const history = Array.isArray(payload.history)
      ? payload.history.slice(-10).map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: String(m.content || '') }],
        }))
      : [];

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const upstream = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [...history, { role: 'user', parts: [{ text: message }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 700,
          ...(model.includes('2.5') ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
        },
      }),
    });

    if (!upstream.ok) {
      let detail = '';
      try {
        const errJson = await upstream.json();
        detail = errJson?.error?.message ? `: ${errJson.error.message}` : '';
      } catch {
        // ignore parse failure
      }
      return jsonResponse({ error: `Gemini upstream error (${upstream.status})${detail}` }, 502);
    }

    const data = await upstream.json();
    const reply = data?.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || '')
      .join('')
      .trim();

    if (!reply) {
      return jsonResponse({ error: 'Empty reply from Gemini' }, 502);
    }

    return jsonResponse({ reply }, 200);
  },
};
