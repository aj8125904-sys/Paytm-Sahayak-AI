# Rakshak AI — Your Intelligent Digital Payment Safety Companion

**Think Before You Pay.**  
*Every transaction deserves a second thought.*

Rakshak AI is a mobile-first, dual-theme digital payment safety platform featuring a cinematic Three.js 3D Digital City tour (`/intro`), deterministic fraud & risk scoring, multilingual conversational assistance (`EN` / `HI` / `Hinglish`), live web-grounded travel schedule sync (`Flights`, `Trains`, `Bus`, `Hotels`), exact integer paise math, per-user workspace isolation, and an air-gapped `/secure-pin` practice screen.

## Honest Capability Matrix

| Capability | Mode | Notes |
| --- | --- | --- |
| Live Flights / Trains / Bus / Hotels Search | **Live (Web-Grounded)** | Uses server-side Gemini Interactions API with `{ type: "google_search" }` and returns verifiable source links. Does not issue tickets or debit funds. |
| Ask Rakshak & Message Safety Insights | **Live AI + Deterministic Fallback** | Uses server-side Gemini with automatic multilingual deterministic rules when rate-limited or offline. |
| Scam Message Analyser & Link Checker | **Live (Deterministic Engine)** | Pure TypeScript rules run locally with zero external dependency. |
| Exact Paise Split Bills & MDR Fee Engine | **Live (Deterministic Math)** | Integer paise arithmetic eliminates floating-point rounding drift. |
| 3D Rakshak Digital City (`/intro`) | **Live (Three.js WebGL)** | Procedural geometry & textures, `RoomEnvironment` IBL, reduced-motion static fallback. |
| Air-Gapped `/secure-pin` | **Practice Sandbox** | Zero AI/voice imports, automatic camera/mic/TTS teardown, zero PIN logging or storage. |
| Mobile SMS OTP Auth | **Local OTP Preview** | HMAC-SHA256 hashed OTP flow works end-to-end locally; live carrier SMS requires configuring `TWILIO_ACCOUNT_SID`/`TWILIO_AUTH_TOKEN` and `SUPABASE_URL`/`SUPABASE_ANON_KEY`. |
| Supabase PostgreSQL Persistence | **Migration Ready** | Complete RLS schema provided in `supabase/migrations/001_initial_schema.sql`. Uses isolated in-memory per-user workspaces when env vars are absent. |

## Environment Variables

Copy `.env.example` to `.env`:
- `GEMINI_API_KEY`: Server-side key for Gemini AI & live Google Search travel grounding.
- `CORS_ORIGIN`: Comma-separated allowed origins.
- `MDR_FRAMEWORK_LIVE`: `"true"` or `"false"` (defaults to `"false"` -> ₹0 fee).
- Optional (for live production SMS & DB): `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`.

## Scripts

- `npm run dev` — Run Express + Vite dev server on port 3000.
- `npm run build` — Build frontend and bundle server (`dist/server.mjs`).
- `npm run lint` — TypeScript check (`tsc --noEmit`).
- `npx tsx --test server/rules.test.ts` — Run unit tests covering fee rules, risk scoring, prompt injection defense, exact paise math, scam analyser, link checker, and per-user isolation.

## 3–5 Minute Hackathon Demo Script

1. **Open `/intro` (3D Digital City)**: Walk through Gateway -> Digital Street -> QR Counter -> Intelligence Engine. Show `Skip introduction` and smooth scene controls.
2. **Create a Fresh Account (`/auth`)**: Register with a mobile number, fill the local OTP preview, and open `/overview` to prove fresh accounts start strictly at **0 checks, 0 docs, 0 reminders, 0 milestones**.
3. **Run Safety Checks (`/safety`)**: Test the *Fake KYC SMS* sample, inspect a suspicious URL, split `₹1,000` across `3` people (`₹333.34 / ₹333.33 / ₹333.33`), and take the Quiz.
4. **Live Travel Sync (`/travel`)**: Search `New Delhi (DEL) → Mumbai (BOM)` flights to show live web-grounded schedules + clickable source links + honest practice booking boundary.
5. **Ask Rakshak (`/ask`) & Air-Gapped PIN (`/scan` → `/secure-pin`)**: Ask a Hinglish scam question, toggle **Dark Mode**, and verify `/secure-pin` cuts active mic/camera streams cleanly.
