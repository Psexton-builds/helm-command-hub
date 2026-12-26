# Helm Command Hub (v0.4.0)

Helm Command Hub is a local-first Progressive Web App (PWA) for coordinating multi-agent AI workflows, reusable specialist roles, and structured task handoffs. It pairs a zero-backend browser workspace (`localStorage`) with an optional, server-side **free-tier-first AI router** built around fail-closed security controls and explicit paid-usage approval.

> **Status:** `v0.4.0` complete (offline-tested and locally verified). Repository remains private while `v0.5` UX simplification is in progress.

## Key Features

- **Local-First Workspace:** Runs completely offline out of the box with browser persistence (`helm_workspace_v2`) and one-click JSON export/import backups.
- **Free-Tier-First AI Router:** Optional server-side proxy that tries free providers in configurable order (`gemini-free -> groq-free -> openrouter-free`) before stopping.
- **Fail-Closed Paid Approval Gate:** Paid API calls are disabled by default (`allowPaid: false`). If all free tiers fail or hit rate limits, the router returns HTTP `402` (`paid_approval_required`) with the proposed model and estimated max cost. Executing a paid call requires both `allowPaid: true` and `approvalConfirmed: true`.
- **Hard Spend Caps:** Server-side daily and monthly USD limits (`MAX_DAILY_USD` default `$1.00`, `MAX_MONTHLY_USD` default `$5.00`) backed by an abstracted `SpendLedger` (`InMemorySpendLedger` and `JsonFileSpendLedger`).
- **Security Hardening:** Strict `ALLOWED_ORIGINS` CORS allowlist, fail-closed Bearer token auth hook (with explicit dev-only local opt-in), per-IP sliding-window rate limiting, request body size cap, upstream `AbortController` timeouts, model/role whitelisting, and prompt-injection marker sanitization.
- **Workflow Productivity Tools:** Saved specialist roles, prompt template library with `{variables}`, tool cooldown/quota tracking, side-by-side compare and merge panel, and one-click `DEV_LOG.md` Markdown export.

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS v4, PWA manifest and icons
- **State & Storage:** Browser `localStorage` (`helm_workspace_v2`) + JSON backup export/import
- **Optional Router Proxy:** TypeScript (`tsx` / Node.js 20+), server-side environment variables only (zero `VITE_*` secrets)
- **Testing:** Offline red-team and unit test suite with mocked providers (`tests/aiRouter.test.ts`)

## Architecture Overview

```text
helm-command-hub/
├── api/ai/run.ts               # Serverless proxy endpoint adapter
├── server/
│   ├── aiRouter.ts             # Free-first fallback chain, approval gate, validation
│   ├── index.ts                # Local dev router server (default port 8787)
│   └── spendLedger.ts          # Daily/monthly spend cap ledger abstraction
├── src/
│   ├── components/             # Task board, drawer, role/template libraries, compare panel, router modal
│   ├── lib/                    # localStore, routerClient, seedData, validation, cloudSync stub
│   └── App.tsx
├── tests/
│   └── aiRouter.test.ts        # 10 offline red-team and routing tests
├── presets/                    # Importable starter workflow presets
├── .env.example                # Blank server-side environment template
└── DEPLOY.md                   # Optional deployment guide
```

### Offline Mode vs. Router Mode

- **Offline Mode (Default):** Leave the optional Backend Proxy URL blank in the AI Router modal. Helm operates 100% locally with zero network calls and zero API keys.
- **Router Mode (Optional):** Run the local proxy server or deploy `api/ai/run.ts` with server-side provider keys kept exclusively in `.env` (never exposed to client code).

## Verified Quality Checks

The `v0.4.0` build has been verified with the following checks:

- **Offline Router Tests (`npm run test:router`):** `10/10` passed with mocked providers and zero live API calls, covering free-tier success, 429 fallback, fail-closed `402` paid approval gate, `403` missing confirmation rejection, `402` spend cap enforcement, `503/401` auth failure, `403` CORS rejection, `400` unknown model rejection, `413` body size limit, and prompt-injection marker stripping.
- **TypeScript (`npx tsc --noEmit`):** `0` errors.
- **Production Build (`npm run build`):** Vite production build verified on Node.js 20+ (including Node `v26.15.1` locally on Windows).

## How to Run Locally

### Prerequisites

- **Node.js 20+** (required for Tailwind CSS v4 `@tailwindcss/oxide` and Vite)
- **npm**

### 1. Install Dependencies

```bash
git clone https://github.com/psexton-builds/helm-command-hub.git
cd helm-command-hub
npm install
```

### 2. Configure Environment (Optional, Server-Side Only)

To run purely offline, skip this step. If testing the optional local AI router:

```bash
cp .env.example .env
```

Keep `.env` strictly local and uncommitted (`.gitignore` excludes `.env*` while keeping `.env.example`). Never prefix API keys with `VITE_`.

### 3. Run Verification & Dev Server

```bash
# Type-check TypeScript
npx tsc --noEmit

# Run offline router red-team tests (no live keys or network calls required)
npm run test:router

# Start the Vite frontend dev server
npm run dev

# Optional: start the local AI router proxy in a separate terminal
npm run dev:router

# Build for production
npm run build
```

## Roadmap

- **v0.5 (In Progress):** UX simplification pass with plain-English labels, streamlined onboarding flow, and progressive disclosure moving advanced customization into Settings.

## Privacy & Security Note

- No API keys, credentials, or personal data are stored in client bundles or committed to version control.
- `.env` stays local and uncommitted.
- All workspace data stays in your browser unless you explicitly configure an optional backend proxy.

## Screenshots & Demo

- **Live Demo:** _[Add deployed URL here once public]_
- **Screenshots:** _[Add desktop and mobile screenshots here]_

## License

_[Choose and add a license before making this repository public]_
