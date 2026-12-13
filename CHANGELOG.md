# Changelog

All notable changes to **Device Info Pro** will be documented in this file.

## [2.0.2] - 2026-12-13
### Fixed & Verified (Final QA)
- **Production Actuator Wiring (`TestsScreen.tsx`)**: Wired `executeActuatorStep` directly into `TestsScreen.tsx`'s `startTest` execution flow so `speaker`, `flashlight`, and `vibration` runs share the verified `finally` lock/busy-state cleanup path.
- **Component Integration Coverage (`tests/phase8_hardening.test.ts`)**: Added `<TestsScreen />` component integration tests verifying `executionLockRef`/`busyId` release across success, failure, interactive cancellation, and SQLite persistence errors.

## [2.0.1] - 2026-12-13
### Fixed & Hardened
- **Test Lock & Lifecycle (`TestsScreen.tsx`, `testLifecycle.ts`)**: Fixed `executionLockRef` and `busyId` leak when `speaker`, `flashlight`, or `vibration` actuator tests fail or throw; guaranteed lock release in `finally` unless handed off to an active interactive dialog; added safe cancellation and SQLite error banner handling.
- **GPS Freshness & Permissions (`ConnectivityProvider.kt`)**: Enforced strict `location.elapsedRealtimeNanos >= requestStartElapsedNanos` check to reject stale/cached fixes; routed coarse-only permission (`ACCESS_COARSE_LOCATION`) to `NETWORK_PROVIDER` without calling `GPS_PROVIDER`; guaranteed `LocationListener` removal in `finally`.
- **Battery Session Sync (`BatteryScreen.tsx`)**: Separated telemetry history from SQLite session sync to eliminate re-render/DB loops, deduplicated writes by `dataUpdatedAt`, guarded async state updates with `mountedRef`, and finalized active charging sessions on unmount.
- **Gemini AI Proxy Security (`server/index.mjs`)**: Added timing-safe Bearer token authentication (`PROXY_ACCESS_TOKEN`), moved `GEMINI_API_KEY` from URL to `x-goog-api-key` header, gated `X-Forwarded-For` behind `TRUST_PROXY=true`, bounded rate-limiter memory to 10,000 buckets with periodic cleanup, restricted CORS via `ALLOWED_ORIGINS`, replaced blocklist with strict allowlist `sanitizeSnapshot`, and enforced JSON schema validation (`validateGeminiDiagnosis` + `validateAiAnalysisResponse`).
- **Native Resource Cleanup & Security Accuracy**: Guaranteed `AudioTrack`, `AudioRecord`, `CameraDevice`, and `SensorStreamManager` cleanup in `finally` / `@Synchronized`; updated `SecurityProvider.kt` to report Play Integrity attestation accurately as unverified/unconfigured when only Play Services is installed.

## [2.0.0] - 2026-12-13
### Added
- **Gemini AI Diagnostic Engine**: Added `/doctor` (`DoctorAiScreen.tsx`), `geminiDoctorService.ts`, and `server/` proxy with privacy consent, Device Health Index (`healthScore.ts`), and unified `Warning` diagnostic status.

## [1.0.0] - 2026-12-12
### Added
- **Phase 1 (Foundation)**: Modular 5-layer architecture, Expo SDK 54 + React Native 0.81 + TypeScript strict mode, Expo Dev Client, `eas.json`, Config Plugin (`plugins/withDeviceInfoPro.js`), SQLite 9-table schema with migrations and retention cleanup, Light/Dark/System themes + Accent Colors, Arabic (RTL) & English (LTR) localization, GitHub Actions CI.
- **Phase 2 (Core Device Info)**: Real Android SDK Kotlin providers for Dashboard, Device, System, CPU, GPU (EGL14/OpenGL ES + Vulkan), RAM (`ActivityManager.MemoryInfo`), Storage (`StatFs`/`StorageManager` + 4 MB safe benchmark), and Display (`DisplayMetrics`/`Display.Mode`/HDR/WCG).
- **Phase 3 (Hardware & Connectivity)**: Battery & Charging Power Monitor (`W = V × A` with microamp/millivolt normalization and SQLite session history), Location, Network (with explicit reachability & External IP test), Camera2, Sensors (live stream + lifecycle cleanup), Audio, Wireless (Wi-Fi/Bluetooth/NFC/USB), and Security & Privacy.
- **Phase 4 (Apps & Tools)**: Package-visibility-compliant Apps explorer, 15 practical tools (including native Flashlight, Stopwatch, Unit Converter, Clipboard), Live Monitoring Center, Global Search, and Favorites.
- **Phase 5 (Diagnostic Center)**: Unified Test Engine with 20 real interactive and automated hardware tests persisted in SQLite.
- **Phase 6 (Reports & History)**: Full & Quick PDF/TXT report generation, Share, Copy, Search/Filter, Delete with confirmation, and Device Snapshot Comparison.
- **Phase 7 (Optimization & Governance)**: `AppState` background polling pause & sensor stop, About, Privacy Policy, Permissions Manager, `CONTRIBUTING.md`.
- **Phase 8 (Final QA & Release)**: Full structural project audit, `v1.0.0` release tag, and complete ZIP archive.
