# Deploying Helm v0.4.0 (Vercel + Optional Firebase Free Tier)

Helm runs **100% offline/local** out of the box with zero backend required. Follow these steps only when you're ready to deploy the **Free-Tier First AI Router** for phone + PC access.

## 1. Local Offline Testing (No API Keys Needed)

Requires **Node.js 20+** for Vite + Tailwind v4 (`@tailwindcss/oxide`).

```bash
npm install
npx tsc --noEmit
npx tsx tests/aiRouter.test.ts
```

Start the frontend and local router in separate terminals:

```bash
# Terminal 1 — Frontend (http://localhost:5173)
npm run dev

# Terminal 2 — Local AI Router (http://localhost:8787)
ALLOW_UNVERIFIED_LOCAL_ROUTER=true npx tsx server/index.ts
```

In Helm, click the **Free-First** pill in the header and enter `http://localhost:8787`.

## 2. Deploy to Vercel (Free Hobby Tier)

1. Push Helm to its **own** private GitHub repository (e.g., `psexton-builds/helm-command-hub`).
2. Import the repository in [Vercel](https://vercel.com/).
3. Vercel automatically detects Vite (`npm run build` → `dist/`) and exposes `api/ai/run.ts` at `POST /api/ai/run`.
4. Add **Server-Side Environment Variables** in Vercel Project Settings (never use `VITE_` prefixes):
   - `GEMINI_API_KEY` (optional — free tier first)
   - `GROQ_API_KEY` (optional — free tier fallback)
   - `OPENROUTER_API_KEY` (optional — free tier fallback)
   - `ANTHROPIC_API_KEY` (optional — paid fallback only after explicit approval)
   - `MAX_DAILY_USD="1.00"`
   - `MAX_MONTHLY_USD="5.00"`
   - `ALLOWED_ORIGINS="https://your-helm-domain.vercel.app"`
   - `ALLOW_UNVERIFIED_LOCAL_ROUTER="false"`

## 3. Optional Firebase Auth & Firestore (Cloud Sync + Persistent Ledger)

1. Create a Firebase project on the free **Spark** plan.
2. Enable **Authentication → Google** (or Email Link) and verify ID tokens in `api/ai/run.ts` by passing a `verifyBearerToken` function backed by Firebase Admin SDK.
3. Replace `InMemorySpendLedger` in `api/ai/run.ts` with a Firestore collection implementing `SpendLedger` (`server/spendLedger.ts`) so daily/monthly spend caps persist across cold starts.
4. Wire `src/lib/cloudSync.example.ts` into a real `cloudSync.ts` adapter scoped strictly by `request.auth.uid`.
5. Keep all Firestore rules fail-closed (`allow read, write: if request.auth != null && request.auth.uid == userId;`).
