# DEV_LOG — Helm & Multi-Agent AI Command Hub

> Last updated: 2026-12-23  
> Local-first workspace tracker covering **Helm v0.4.0**, **Helm v0.3 Launch-Ready Polish**, **Helm v0.2 Core Upgrades**, and the **Multi-Agent AI Workflow Notebook**.

---
## v0.4.0 Public Release (2026-12-25)
- Repository Psexton-builds/helm-command-hub published as Public on GitHub with single squashed commit 46de603 (chore: initial public release).
- Added https://helm-command-hub.vercel.app to the GitHub repository About panel.
- Deployed to Vercel Hobby (team wulf6, project helm-command-hub) using Vite preset, build command npm run build, output directory dist, and blank environment variables.
- Pending optional item: enable 2FA on the Vercel account.
## 1. Helm v0.4.0 — Free-Tier First AI Router & Cloud-Ready Proxy (2026-12-23)

- **Version bump:** `0.3.0` → **`0.4.0`** (`package.json`, sidebar badge `v0.4.0 local+cloud`). `Helm-v0.3-ReadyToLaunch.zip` preserved untouched as offline backup.
- **Secure Server-Side AI Proxy (`server/aiRouter.ts`, `server/spendLedger.ts`, `server/index.ts`, `api/ai/run.ts`):**
  - All provider API keys strictly server-side (`process.env.*` — zero keys in `src/` or `VITE_*`).
  - Configurable **Free-Tier First Fallback Chain:** `gemini-free` → `groq-free` → `openrouter-free`.
  - **Hard Paid Approval Gate (fail-closed):** `allowPaid` defaults to `false`. When all free providers fail, hit `429`, or lack keys, returns HTTP `402` with `status: "paid_approval_required"`, proposed model, estimated max USD cost, and fallback reasons—**never** silently calls a paid model. Paid calls require **both** `allowPaid: true` and `approvalConfirmed: true`.
  - **Hard Daily & Monthly Spend Caps:** Server-side enforcement via `MAX_DAILY_USD` (default `$1.00`) and `MAX_MONTHLY_USD` (default `$5.00`) backed by abstracted `SpendLedger` (`InMemorySpendLedger` + `JsonFileSpendLedger`, Firestore-ready interface). Exceeding caps returns `spend_cap_exceeded`.
  - **Security Hardening:** Fail-closed Bearer token auth hook (`verifyBearerToken` + dev-only `ALLOW_UNVERIFIED_LOCAL_ROUTER=true`), strict `ALLOWED_ORIGINS` CORS allowlist (`403`), per-IP sliding-window rate limiting (`429`), request body size cap (`413`), upstream `AbortController` timeout, model/role whitelist (`400`), and prompt-injection marker sanitization on untrusted output.
- **Client UI Integration (`src/lib/routerClient.ts`, `src/components/RouterStatusModal.tsx`, `src/components/TaskDrawer.tsx`, `src/App.tsx`):**
  - Added **Free-First** status pill in header opening `RouterStatusModal` (optional backend proxy URL & Bearer token; blank stays 100% offline/local with `helm_workspace_v2` backward compatibility).
  - Added **Run with AI (Free-First)** panel inside `TaskDrawer.tsx` showing active mode badge, fallback attempts, remaining daily/monthly budget, and an explicit **Paid Approval Required** banner (**Approve Paid Call** / **Keep Waiting / Cancel**).
- **Cloud Sync Starter & Docs:**
  - Updated `.env.example` (server-side vars only, zero real secrets).
  - Added `DEPLOY.md` (Vercel + optional Firebase Auth/Firestore free-tier deployment steps).
  - Added `src/lib/cloudSync.example.ts` (disabled-by-default adapter stub).
- **Offline Red-Team & Unit Tests (`tests/aiRouter.test.ts`):**
  - **`10/10` tests passed** (100% offline with mocked providers, zero live calls or API keys):
    1. Free provider succeeds first try (`$0`, no paid call)
    2. Primary free returns `429` → falls back to secondary free (`$0`)
    3. All free fail → `paid_approval_required` & `0` paid calls
    4. `allowPaid: true` without `approvalConfirmed: true` → rejected fail-closed (`403`)
    5. Approved paid call exceeding daily/monthly cap → `spend_cap_exceeded` (`402`)
    6. Missing Bearer token without dev opt-in → fail-closed (`503`/`401`)
    7. Disallowed CORS origin → rejected (`403`)
    8. Unknown/unlisted model name → rejected (`400`)
    9. Body over `MAX_BODY_BYTES` → rejected (`413`)
    10. Strips prompt-injection control markers from untrusted output
- **TypeScript Verification:**
  - `npx tsc --noEmit`: **Passed (`0` errors)**
  - Build note: Sandbox VM runs **Node v18.20.4**; `@tailwindcss/oxide@4.3.5` requires **Node.js 20+** for local `npm run build`.

---

## 2. Helm v0.3 — Launch-Ready Polish (2026-12-23)

- Polished `README.md` with local-first pitch, Node 20+ Quick Start, and separate private GitHub repo steps (`psexton-builds/helm-command-hub`).
- Added importable `presets/guitar-app-starter.json` (*CAGED & Scale Overlay*, *12-bar Blues Blend Mode*, *Minor Diatonic Progression Builder*, *Interval Heatmap*, plus 2 PWA templates).
- Added both PWA templates to `src/lib/seedData.ts`, verified `npx tsc --noEmit` (`0` errors), and backed up `Helm-v0.3-ReadyToLaunch.zip` to Drive.

---

## 3. Helm v0.2 — Local-First Core Upgrades (2026-12-22)

- Converted from AI Studio's Firebase/Express prototype into a 100% local-first, zero-backend app (`helm_workspace_v2` + JSON export/import) with calm teal (`#0b5d5d`) theme.
- Added Saved Specialist Roles (`RoleLibrary.tsx`), Tool Cooldown/Quota Tracking (`cooldownUntil`, `quotaNote`, `+24h`/`Clear`), Prompt Template Library (`TemplateLibrary.tsx`), Side-by-Side Compare & Merge (`ComparePanel.tsx`), mobile PWA polish (`manifest.webmanifest`, icons), and one-click `DEV_LOG.md` exporter.

---

## 4. Separate Local App v0.1 — Phase 5 Summary (Anonymized, On Hold)

> Strictly anonymized — **no real patient names or personal medical details.**

- Completed Phases 1–5 (bulk CSV/PDF/image intake, server-side hardening & rate limiting, RFC 4180 CSV export, printable Doctor Visit-Prep Sheet, Standard light/teal default theme + optional High Contrast, PWA icons, `'member_1'` anonymization, 3-step quick tour + synthetic sample data).
- Verified: **`13/13`** red-team tests passed, **`0` TS errors**. On hold for local Node 20.19+/22+ build, live testing, and deployment to a separate private repository.

---

## 5. Multi-Agent AI Workflow Notebook

- **Gemini (Google AI Plus, $4.99/mo)** central orchestrator + **Free Claude** + **Free ChatGPT** + **Antigravity IDE** via structured 1-turn handoff briefs and side-by-side verdict logging.
