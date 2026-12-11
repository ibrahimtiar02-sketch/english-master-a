import * as Speech from 'expo-speech';
import { useSettings, type SpeechSpeed } from '@/store/settingsStore';

const SPEED_RATE: Record<SpeechSpeed, number> = {
  slow: 0.65,
  normal: 0.95,
  fast: 1.15,
};

let sequenceToken = 0;

export function speakEnglish(text: string, slow?: boolean): void {
  const clean = text.trim();
  if (!clean) return;
  sequenceToken += 1;
  try {
    const { speechSpeed, speechAccent } = useSettings.getState();
    const rate = slow ? 0.65 : SPEED_RATE[speechSpeed];
    void Speech.stop();
    Speech.speak(clean, {
      language: speechAccent,
      rate,
      pitch: 1.0,
    });
  } catch {
    // Graceful no-op if TTS engine is unavailable
  }
}

export function speakSequence(
  lines: string[],
  onLineChange?: (index: number | null) => void,
): void {
  const token = ++sequenceToken;
  try {
    void Speech.stop();
  } catch {
    // Ignore
  }

  const speakAt = (idx: number) => {
    if (token !== sequenceToken || idx >= lines.length) {
      if (token === sequenceToken) onLineChange?.(null);
      return;
    }
    const clean = lines[idx].trim();
    if (!clean) {
      speakAt(idx + 1);
      return;
    }
    onLineChange?.(idx);
    try {
      const { speechSpeed, speechAccent } = useSettings.getState();
      Speech.speak(clean, {
        language: speechAccent,
        rate: SPEED_RATE[speechSpeed],
        pitch: 1.0,
        onDone: () => speakAt(idx + 1),
        onStopped: () => {
          if (token === sequenceToken) onLineChange?.(null);
        },
        onError: () => speakAt(idx + 1),
      });
    } catch {
      onLineChange?.(null);
    }
  };

  speakAt(0);
}

export function stopSpeaking(): void {
  sequenceToken += 1;
  try {
    void Speech.stop();
  } catch {
    // Ignore
  }
}
