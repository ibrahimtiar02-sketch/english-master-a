# Progress
## Status: All Phases Complete (v1.2.0 — 1,316 Words, Long Conversations with Arabic Explanations & Settings)
Verified here: syntax, en/ar translation parity, import resolution across all phases, JSON configs, **1,316-word** A1–C1 vocabulary bank, long 10-turn dialogues with Arabic explanations & sequential audio playback, `saved_words` SQLite migration (v7), `expo-speech` TTS integration, and unit tests written for date/streak, onboarding, SRS + 1,000+ word bank, quizzes/XP, AI teacher, writing evaluator, and reminders.
Not verified (no network / Node 18 in the build sandbox): `npm install`, `npm run typecheck`, Node 22+ `npm test`, running on a device, EAS build.

## Remaining
None — ready for `npm run typecheck`, `npm test` (Node 22+), and EAS APK/AAB build via `ci/build-apk.yml`.

## v1.2.0 — 1,000+ Words, Long Conversations & UX Polish: complete
- **Vocabulary Expansion (`src/features/vocabulary/words.ts`)**: Expanded to **1,316 curated bilingual words** across all CEFR levels (`A1=233`, `A2=193`, `B1=230`, `B2=411`, `C1=249`) with smooth 50-item pagination and live word count badge in `src/app/vocabulary/index.tsx`.
- **Long Conversations & Arabic Explanations (`src/features/listening/lessons.ts`, `src/app/listening/index.tsx`, `src/services/speech.ts`)**: Added 3 full 10-turn conversations (`B1` Job Interview, `B2` Medical Appointment, `C1` Strategic Partnership) with per-line Arabic explanations (`noteAr`), key expressions & Arabic notes (`keyPhrases`), and sequential full-conversation audio playback (`speakSequence`) with active line highlighting.
- **Home Daily XP Goal (`src/app/(tabs)/index.tsx`)**: Wired `dailyXpGoal` from `settingsStore` into a live daily XP progress bar on the Home screen.

## v1.1.0 — Settings Overhaul & Multi-Level Expansion: complete
- Renamed Profile tab to Settings (`الإعدادات`), added learning summary stats, audio accent/speed/auto-play & test button, study/review controls (`sessionCardLimit`, `dailyXpGoal`, IPA & Arabic hint toggles), and data reset actions.

## Phase 1–7 & Phase 3 (Steps 1–9): complete
- Expo SDK 58, Expo Router, SQLite (`src/database/db.ts`), bilingual `ar`/`en` RTL (`src/i18n/`), onboarding, SM-2 flashcards + My Words bookmarks, `expo-speech`, grammar lessons, quizzes, AI Teacher, speaking/listening/expressions/writing, Supabase sync, and daily reminders.
