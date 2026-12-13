# Device Info Pro (v2.0.2)

Professional Android Device Information, Hardware Diagnostics & Gemini AI Analysis Platform built with **React Native 0.81.4**, **Expo SDK 54**, **TypeScript**, **Kotlin (Expo Modules API)**, **SQLite**, and a **Secure Node.js Gemini Proxy (`server/`)**.

## Architecture

- **UI Layer** (`src/screens`, `src/components`, `src/theme`, `src/localization`): Light/Dark/System themes, full Arabic (RTL) & English (LTR) support, 20 hardware & system tabs, 20 real diagnostic tests, 15 tools, Device Health Index, and **Device Doctor AI** (`/doctor`).
- **Application Layer** (`src/features`, `src/hooks`, `src/services`): Zustand settings store, React Query (background-aware), sanitized Gemini AI client (`geminiDoctorService.ts`), and PDF/TXT Report Generator.
- **Data Layer** (`src/database`, `src/repositories`): SQLite (9 tables with migrations, indexes, and automatic retention cleanup).
- **Native Android Layer** (`modules/device-info/android`): 10 Kotlin providers (`DeviceInfoProModule`) using official Android SDK APIs (API 26–35+), including fresh GPS fix acquisition, Camera2/AudioTrack/AudioRecord/SensorStreamManager resource cleanup, and accurate Play Integrity reporting.
- **Secure AI Proxy** (`server/`): Zero-dependency Node.js server holding `GEMINI_API_KEY` exclusively on the server side with rate limiting and telemetry sanitization.

## App Setup & Verification

```bash
npm install
npm run typecheck
npm run lint
npm test
npx expo-doctor
```

## Gemini AI Proxy Setup (`server/`)

Never place `GEMINI_API_KEY` inside the Android app. Deploy `server/` on any Node.js >= 18 host (Render, Railway, Fly.io, Cloud Run, or local dev):

```bash
cd server
cp .env.example .env
# Edit .env and set GEMINI_API_KEY=...
npm start
```

Then open **Device Doctor AI** inside the app, enter your proxy URL (e.g., `https://your-proxy.example.com`), enable privacy consent, and tap **Run AI Device Diagnosis**.

## Linking EAS & Building

```bash
npm install -g eas-cli
eas login
eas init

# Development Client / Standalone Preview APK / Play Store AAB
eas build --profile development --platform android
eas build --profile preview --platform android
eas build --profile production --platform android
```
