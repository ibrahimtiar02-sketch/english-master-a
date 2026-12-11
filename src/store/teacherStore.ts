import Constants from 'expo-constants';
import { create } from 'zustand';
import {
  clearTeacherMessages,
  getTeacherMessages,
  saveTeacherTurn,
} from '@/database/teacherRepo';
import {
  sendTeacherMessage,
  type TeacherMessage,
  type TeacherMode,
} from '@/features/ai-teacher/service';
import { useSettings } from '@/store/settingsStore';
import type { Profile } from '@/features/onboarding/model';

interface TeacherState {
  loaded: boolean;
  sending: boolean;
  error: string | null;
  messages: TeacherMessage[];
  hydrate: () => Promise<void>;
  send: (text: string, mode: TeacherMode, profile: Profile | null, language: 'ar' | 'en') => Promise<void>;
  clear: () => Promise<void>;
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export const useTeacher = create<TeacherState>((set, get) => ({
  loaded: false,
  sending: false,
  error: null,
  messages: [],
  hydrate: async () => {
    const messages = await getTeacherMessages();
    set({ loaded: true, messages });
  },
  send: async (text, mode, profile, language) => {
    const trimmed = text.trim();
    if (!trimmed || get().sending) return;

    const now = new Date().toISOString();
    const userMsg: TeacherMessage = {
      id: makeId('u'),
      role: 'user',
      content: trimmed,
      mode,
      isDemo: false,
      createdAt: now,
    };

    const prevMessages = get().messages;
    set({ sending: true, error: null, messages: [...prevMessages, userMsg] });

    try {
      const geminiApiKey = useSettings.getState().geminiApiKey;
      const extra = Constants.expoConfig?.extra as { aiProxyUrl?: string } | undefined;
      const { reply, isDemo } = await sendTeacherMessage({
        message: trimmed,
        mode,
        history: prevMessages,
        profile,
        language,
        geminiApiKey,
        proxyUrl: extra?.aiProxyUrl,
      });
      const assistantMsg: TeacherMessage = {
        id: makeId('a'),
        role: 'assistant',
        content: reply,
        mode,
        isDemo,
        createdAt: new Date().toISOString(),
      };
      await saveTeacherTurn(userMsg, assistantMsg, 5);
      set((s) => ({ sending: false, messages: [...s.messages, assistantMsg] }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Request failed';
      set({ sending: false, error: msg, messages: prevMessages });
    }
  },
  clear: async () => {
    await clearTeacherMessages();
    set({ messages: [], error: null });
  },
}));
