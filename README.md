# English Master AI

Arabic-first (RTL) English-learning app. React Native + Expo (SDK 58) + TypeScript + Expo Router.

## Build without a computer
See `ci/build-apk.yml` (a GitHub Actions workflow that installs the pinned Expo SDK 58 packages and
starts an Expo EAS cloud build). Copy it to `.github/workflows/build-apk.yml`, add the repository
secret `EXPO_TOKEN` and variable `EAS_PROJECT_ID`, then run "Build Android APK" from the Actions tab.

## Local setup (if you have a computer)
```bash
npm install

npm run typecheck
npm test             # pure-logic unit tests (Node 22+)
npx expo start --android
```
Arabic is the default language: on the very first launch the native layout switches to RTL
and the app reloads once. If it does not reload, tap "Restart now" or reopen the app.

## Structure
`src/app` routes · `src/components` reusable UI · `src/theme` colors, fonts, provider ·
`src/i18n` ar/en strings · `src/database` SQLite + repositories · `src/store` Zustand ·
`src/features/*` one folder per feature area (onboarding done; others in later phases) · `src/utils`, `src/constants`.
