import { I18nManager } from 'react-native';
import { reloadAppAsync } from 'expo';
import { create } from 'zustand';
import { getSetting, setSetting } from '@/database/settingsRepo';
import { DEFAULT_LANGUAGE } from '@/constants/app';
import { normalizeReminderTime, type ReminderTime } from '@/services/reminders';

export type Lang = 'ar' | 'en';
export type ThemePref = 'system' | 'light' | 'dark';
export type SpeechSpeed = 'slow' | 'normal' | 'fast';
export type SpeechAccent = 'en-US' | 'en-GB';
export type SessionCardLimit = 5 | 10 | 15 | 20;
export type DailyXpGoal = 30 | 50 | 100 | 150;

export const SESSION_CARD_LIMITS: SessionCardLimit[] = [5, 10, 15, 20];
export const DAILY_XP_GOALS: DailyXpGoal[] = [30, 50, 100, 150];

interface SettingsState {
  ready: boolean;
  language: Lang;
  theme: ThemePref;
  reminderEnabled: boolean;
  reminderTime: ReminderTime;
  speechSpeed: SpeechSpeed;
  speechAccent: SpeechAccent;
  autoPlayAudio: boolean;
  sessionCardLimit: SessionCardLimit;
  dailyXpGoal: DailyXpGoal;
  showPhonetics: boolean;
  showArabicHints: boolean;
  geminiApiKey: string;
  needsRestart: boolean;
  hydrate: () => Promise<void>;
  setLanguage: (l: Lang) => Promise<void>;
  setTheme: (t: ThemePref) => Promise<void>;
  setReminderEnabled: (enabled: boolean) => Promise<void>;
  setReminderTime: (time: ReminderTime) => Promise<void>;
  setSpeechSpeed: (speed: SpeechSpeed) => Promise<void>;
  setSpeechAccent: (accent: SpeechAccent) => Promise<void>;
  setAutoPlayAudio: (enabled: boolean) => Promise<void>;
  setSessionCardLimit: (limit: SessionCardLimit) => Promise<void>;
  setDailyXpGoal: (goal: DailyXpGoal) => Promise<void>;
  setShowPhonetics: (show: boolean) => Promise<void>;
  setShowArabicHints: (show: boolean) => Promise<void>;
  setGeminiApiKey: (key: string) => Promise<void>;
  resetSettings: () => Promise<void>;
}

/** Applies the native layout direction. Returns true when a restart is needed for it to take effect. */
function applyDirection(lang: Lang): boolean {
  const rtl = lang === 'ar';
  if (I18nManager.isRTL === rtl) return false;
  I18nManager.allowRTL(rtl);
  I18nManager.forceRTL(rtl);
  return true;
}

/** Reloads the app so the native layout direction takes effect. Exported for the restart notice. */
export async function restartApp(): Promise<void> {
  try { await reloadAppAsync(); } catch { /* the restart notice stays visible so the user can reopen manually */ }
}

function parseCardLimit(raw: string | null): SessionCardLimit {
  const n = Number(raw);
  return n === 5 || n === 10 || n === 15 || n === 20 ? n : 10;
}

function parseXpGoal(raw: string | null): DailyXpGoal {
  const n = Number(raw);
  return n === 30 || n === 50 || n === 100 || n === 150 ? n : 50;
}

export const useSettings = create<SettingsState>((set) => ({
  ready: false,
  language: DEFAULT_LANGUAGE,
  theme: 'system',
  reminderEnabled: true,
  reminderTime: '20:00',
  speechSpeed: 'normal',
  speechAccent: 'en-US',
  autoPlayAudio: false,
  sessionCardLimit: 10,
  dailyXpGoal: 50,
  showPhonetics: true,
  showArabicHints: true,
  geminiApiKey: '',
  needsRestart: false,
  hydrate: async () => {
    const [
      lang,
      theme,
      remEnabled,
      remTime,
      speed,
      accent,
      autoPlay,
      cardLimit,
      xpGoal,
      phonetics,
      arHints,
    ] = await Promise.all([
      getSetting('language'),
      getSetting('theme'),
      getSetting('reminder_enabled'),
      getSetting('reminder_time'),
      getSetting('speech_speed'),
      getSetting('speech_accent'),
      getSetting('auto_play_audio'),
      getSetting('session_card_limit'),
      getSetting('daily_xp_goal'),
      getSetting('show_phonetics'),
      getSetting('show_arabic_hints'),
    ]);
    const language: Lang = lang === 'en' ? 'en' : DEFAULT_LANGUAGE;
    const themePref: ThemePref = theme === 'light' || theme === 'dark' ? theme : 'system';
    const reminderEnabled = remEnabled === null ? true : remEnabled === 'true';
    const reminderTime = normalizeReminderTime(remTime);
    const speechSpeed: SpeechSpeed = speed === 'slow' || speed === 'fast' ? speed : 'normal';
    const speechAccent: SpeechAccent = accent === 'en-GB' ? 'en-GB' : 'en-US';
    const autoPlayAudio = autoPlay === 'true';
    const sessionCardLimit = parseCardLimit(cardLimit);
    const dailyXpGoal = parseXpGoal(xpGoal);
    const showPhonetics = phonetics === null ? true : phonetics === 'true';
    const showArabicHints = arHints === null ? true : arHints === 'true';
    const restart = applyDirection(language);
    set({
      language,
      theme: themePref,
      reminderEnabled,
      reminderTime,
      speechSpeed,
      speechAccent,
      autoPlayAudio,
      sessionCardLimit,
      dailyXpGoal,
      showPhonetics,
      showArabicHints,
      ready: true,
      needsRestart: restart,
    });
    if (restart) void restartApp();
  },
  setLanguage: async (language) => {
    await setSetting('language', language);
    const restart = applyDirection(language);
    set({ language, needsRestart: restart });
  },
  setTheme: async (theme) => {
    await setSetting('theme', theme);
    set({ theme });
  },
  setReminderEnabled: async (reminderEnabled) => {
    await setSetting('reminder_enabled', reminderEnabled ? 'true' : 'false');
    set({ reminderEnabled });
  },
  setReminderTime: async (reminderTime) => {
    await setSetting('reminder_time', reminderTime);
    set({ reminderTime });
  },
  setSpeechSpeed: async (speechSpeed) => {
    await setSetting('speech_speed', speechSpeed);
    set({ speechSpeed });
  },
  setSpeechAccent: async (speechAccent) => {
    await setSetting('speech_accent', speechAccent);
    set({ speechAccent });
  },
  setAutoPlayAudio: async (autoPlayAudio) => {
    await setSetting('auto_play_audio', autoPlayAudio ? 'true' : 'false');
    set({ autoPlayAudio });
  },
  setSessionCardLimit: async (sessionCardLimit) => {
    await setSetting('session_card_limit', String(sessionCardLimit));
    set({ sessionCardLimit });
  },
  setDailyXpGoal: async (dailyXpGoal) => {
    await setSetting('daily_xp_goal', String(dailyXpGoal));
    set({ dailyXpGoal });
  },
  setShowPhonetics: async (showPhonetics) => {
    await setSetting('show_phonetics', showPhonetics ? 'true' : 'false');
    set({ showPhonetics });
  },
  setShowArabicHints: async (showArabicHints) => {
    await setSetting('show_arabic_hints', showArabicHints ? 'true' : 'false');
    set({ showArabicHints });
  },
  resetSettings: async () => {
    await Promise.all([
      setSetting('theme', 'system'),
      setSetting('reminder_enabled', 'true'),
      setSetting('reminder_time', '20:00'),
      setSetting('speech_speed', 'normal'),
      setSetting('speech_accent', 'en-US'),
      setSetting('auto_play_audio', 'false'),
      setSetting('session_card_limit', '10'),
      setSetting('daily_xp_goal', '50'),
      setSetting('show_phonetics', 'true'),
      setSetting('show_arabic_hints', 'true'),
    ]);
    set({
      theme: 'system',
      reminderEnabled: true,
      reminderTime: '20:00',
      speechSpeed: 'normal',
      speechAccent: 'en-US',
      autoPlayAudio: false,
      sessionCardLimit: 10,
      dailyXpGoal: 50,
      showPhonetics: true,
      showArabicHints: true,
    });
  },
}));
