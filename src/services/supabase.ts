import { getSetting, setSetting } from '@/database/settingsRepo';

export interface SupabaseSession {
  accessToken: string;
  userId: string;
  email: string;
}

const KEY_SESSION = 'supabase_session';
const KEY_LAST_SYNC = 'last_sync_at';

export function getSupabaseConfig(): { url: string; anonKey: string } | null {
  const url = typeof process !== 'undefined' ? process.env?.EXPO_PUBLIC_SUPABASE_URL?.trim() : '';
  const anonKey = typeof process !== 'undefined' ? process.env?.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() : '';
  if (!url || !anonKey) return null;
  return { url: url.replace(/\/+$/, ''), anonKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

export async function getSavedSession(): Promise<SupabaseSession | null> {
  const raw = await getSetting(KEY_SESSION);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<SupabaseSession>;
    if (parsed.accessToken && parsed.userId && parsed.email) {
      return parsed as SupabaseSession;
    }
    return null;
  } catch {
    return null;
  }
}

export async function saveSession(session: SupabaseSession | null): Promise<void> {
  await setSetting(KEY_SESSION, session ? JSON.stringify(session) : '');
}

export async function getLastSyncAt(): Promise<string | null> {
  const v = await getSetting(KEY_LAST_SYNC);
  return v && v.length > 0 ? v : null;
}

export async function setLastSyncAt(iso: string): Promise<void> {
  await setSetting(KEY_LAST_SYNC, iso);
}

export async function signInWithEmail(email: string, password: string): Promise<SupabaseSession> {
  const cfg = getSupabaseConfig();
  if (!cfg) throw new Error('Supabase not configured');
  const res = await fetch(`${cfg.url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: cfg.anonKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email.trim(), password }),
  });
  const data = (await res.json()) as {
    access_token?: string;
    user?: { id?: string; email?: string };
    error_description?: string;
    msg?: string;
  };
  if (!res.ok || !data.access_token || !data.user?.id) {
    throw new Error(data.error_description || data.msg || 'Sign in failed');
  }
  const session: SupabaseSession = {
    accessToken: data.access_token,
    userId: data.user.id,
    email: data.user.email ?? email.trim(),
  };
  await saveSession(session);
  return session;
}

export async function signUpWithEmail(email: string, password: string): Promise<SupabaseSession> {
  const cfg = getSupabaseConfig();
  if (!cfg) throw new Error('Supabase not configured');
  const res = await fetch(`${cfg.url}/auth/v1/signup`, {
    method: 'POST',
    headers: { apikey: cfg.anonKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email.trim(), password }),
  });
  const data = (await res.json()) as {
    access_token?: string;
    user?: { id?: string; email?: string };
    error_description?: string;
    msg?: string;
  };
  if (!res.ok || !data.access_token || !data.user?.id) {
    throw new Error(data.error_description || data.msg || 'Sign up failed');
  }
  const session: SupabaseSession = {
    accessToken: data.access_token,
    userId: data.user.id,
    email: data.user.email ?? email.trim(),
  };
  await saveSession(session);
  return session;
}
