# Rakshak AI — Requirement Traceability

| Requirement | Implementation Location | Verification Status | Remaining External Dependency |
| --- | --- | --- | --- |
| Rakshak AI Brand & Dual Theme (Light/Dark) | `index.html`, `src/index.css`, `src/context/ThemeContext.tsx`, `src/components/RakshakLogo.tsx` | Verified in browser | None |
| 3D Rakshak Digital City Intro | `src/components/digital-city/*` | Verified in headless Chromium | Physical mobile GPU FPS check |
| Separated Auth (Create / Sign In / Demo) | `src/pages/AuthPage.tsx`, `server/authStore.ts` | Verified via unit test & API | Live Twilio SMS + Supabase project credentials |
| Per-User Isolation (Fresh = 0 Metrics) | `server/userStore.ts`, `src/pages/OverviewPage.tsx` | Verified via unit test | Supabase env vars for cross-restart persistence |
| Real-Time Travel Sync (Flights/Train/Bus/Hotel) | `server/keyManager.ts` (`google_search`), `server/app.ts`, `src/pages/TravelPage.tsx` | Verified with grounded API | None (requires `GEMINI_API_KEY`) |
| Scam Message & Suspicious Link Analyser | `server/scamAnalyser.ts`, `src/pages/SafetyToolsPage.tsx` | Verified via unit tests | None |
| Exact Integer Paise Arithmetic & Split Bills | `server/money.ts`, `src/pages/SafetyToolsPage.tsx` | Verified via unit tests | None |
| Ask Rakshak (EN/HI/Hinglish + Mic Visualizer) | `src/pages/AskRakshakPage.tsx`, `server/app.ts` | Verified in browser | Real microphone hardware check |
| Mood Indigo-style Perspective Poster Carousel | `src/components/PerspectiveCarousel.tsx` | Verified in browser | None |
| Floating Capsule Scan QR Button | `src/components/BottomNav.tsx` | Verified desktop & mobile | Physical mobile safe-area notch test |
| Activity History (Filters, Delete, CSV Export) | `src/pages/ActivityPage.tsx`, `server/app.ts` | Verified via API & UI | None |
| Air-Gapped `/secure-pin` Isolation | `src/pages/SecurePinPage.tsx`, `src/utils/mediaRegistry.ts` | Verified zero AI/voice imports | None |
| Supabase PostgreSQL Schema + RLS | `supabase/migrations/001_initial_schema.sql` | File created & reviewed | Apply migration to live Supabase project |
