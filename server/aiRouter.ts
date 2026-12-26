import { getUtcDateKeys, InMemorySpendLedger, type SpendLedger } from './spendLedger.ts';

export type ProviderId =
  | 'gemini-free'
  | 'groq-free'
  | 'openrouter-free'
  | 'gemini-paid'
  | 'claude-paid';

export type RouterStatus =
  | 'ok'
  | 'paid_approval_required'
  | 'approval_confirmation_required'
  | 'spend_cap_exceeded'
  | 'error';

export interface ProviderModelConfig {
  id: ProviderId;
  tier: 'free' | 'paid';
  envKey: string;
  defaultModel: string;
  allowedModels: string[];
  estimatedCostPer1kCharsUsd: number;
  baseRequestCostUsd: number;
}

export const PROVIDER_REGISTRY: Record<ProviderId, ProviderModelConfig> = {
  'gemini-free': {
    id: 'gemini-free',
    tier: 'free',
    envKey: 'GEMINI_API_KEY',
    defaultModel: 'gemini-2.0-flash-lite',
    allowedModels: ['gemini-2.0-flash-lite', 'gemini-2.0-flash', 'gemini-2.5-flash'],
    estimatedCostPer1kCharsUsd: 0,
    baseRequestCostUsd: 0,
  },
  'groq-free': {
    id: 'groq-free',
    tier: 'free',
    envKey: 'GROQ_API_KEY',
    defaultModel: 'llama-3.3-70b-versatile',
    allowedModels: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
    estimatedCostPer1kCharsUsd: 0,
    baseRequestCostUsd: 0,
  },
  'openrouter-free': {
    id: 'openrouter-free',
    tier: 'free',
    envKey: 'OPENROUTER_API_KEY',
    defaultModel: 'meta-llama/llama-3.3-70b-instruct:free',
    allowedModels: [
      'meta-llama/llama-3.3-70b-instruct:free',
      'deepseek/deepseek-chat:free',
      'google/gemma-2-9b-it:free',
    ],
    estimatedCostPer1kCharsUsd: 0,
    baseRequestCostUsd: 0,
  },
  'gemini-paid': {
    id: 'gemini-paid',
    tier: 'paid',
    envKey: 'GEMINI_API_KEY',
    defaultModel: 'gemini-2.5-pro',
    allowedModels: ['gemini-2.5-pro', 'gemini-2.5-flash'],
    estimatedCostPer1kCharsUsd: 0.004,
    baseRequestCostUsd: 0.01,
  },
  'claude-paid': {
    id: 'claude-paid',
    tier: 'paid',
    envKey: 'ANTHROPIC_API_KEY',
    defaultModel: 'claude-sonnet-4-20250514',
    allowedModels: ['claude-sonnet-4-20250514', 'claude-3-5-haiku-20241022'],
    estimatedCostPer1kCharsUsd: 0.008,
    baseRequestCostUsd: 0.015,
  },
};

export const ALLOWED_ROLES = new Set([
  'Code Reviewer',
  'Security/QA Red-Team',
  'Writing Polish',
  'Planner/Architect',
  'Bug Triage',
  'General',
]);

export const DEFAULT_FREE_ORDER: ProviderId[] = [
  'gemini-free',
  'groq-free',
  'openrouter-free',
];

export const DEFAULT_PAID_PROVIDER: ProviderId = 'gemini-paid';

export interface AiRunRequest {
  prompt: string;
  role?: string;
  preferredModel?: string;
  allowPaid?: boolean;
  approvalConfirmed?: boolean;
  paidProvider?: ProviderId;
}

export interface RouteAttempt {
  provider: ProviderId;
  model: string;
  tier: 'free' | 'paid';
  outcome: 'ok' | 'rate_limited' | 'missing_key' | 'cooldown' | 'timeout' | 'error';
  detail?: string;
}

export interface BudgetSnapshot {
  dailySpentUsd: number;
  monthlySpentUsd: number;
  maxDailyUsd: number;
  maxMonthlyUsd: number;
  dailyRemainingUsd: number;
  monthlyRemainingUsd: number;
}

export interface AiRunResponse {
  status: RouterStatus;
  providerUsed?: ProviderId;
  modelUsed?: string;
  tier?: 'free' | 'paid';
  output?: string;
  estimatedCostUsd?: number;
  attempts?: RouteAttempt[];
  budget?: BudgetSnapshot;
  proposedProvider?: ProviderId;
  proposedModel?: string;
  estimatedMaxCostUsd?: number;
  reason?: string;
  error?: string;
}

export interface ProviderCallResult {
  ok: boolean;
  output?: string;
  statusCode?: number;
  error?: string;
  actualCostUsd?: number;
}

export type ProviderCaller = (params: {
  provider: ProviderId;
  model: string;
  prompt: string;
  role: string;
  apiKey: string;
  signal: AbortSignal;
}) => Promise<ProviderCallResult>;

export type BearerTokenVerifier = (
  token: string,
) => Promise<{ valid: boolean; userId?: string }>;

export interface RouterEnvConfig {
  allowedOrigins: string[];
  allowUnverifiedLocalRouter: boolean;
  maxDailyUsd: number;
  maxMonthlyUsd: number;
  maxBodyBytes: number;
  maxRequestsPerMinute: number;
  upstreamTimeoutMs: number;
  freeOrder: ProviderId[];
  defaultPaidProvider: ProviderId;
  apiKeys: Record<string, string | undefined>;
}

export interface RouterDeps {
  config?: RouterEnvConfig;
  ledger?: SpendLedger;
  caller?: ProviderCaller;
  verifyBearerToken?: BearerTokenVerifier;
  now?: () => Date;
}

export interface HttpLikeRequest {
  method: string;
  headers: Record<string, string | string[] | undefined>;
  rawBody: string;
  ip?: string;
}

export interface HttpLikeResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: AiRunResponse;
}

const ipHits = new Map<string, number[]>();

export function resetRateLimiter(): void {
  ipHits.clear();
}

export function loadConfigFromEnv(env: Record<string, string | undefined> = process.env): RouterEnvConfig {
  const allowedOrigins = (env.ALLOWED_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  const parsedOrder = (env.FREE_PROVIDER_ORDER || '')
    .split(',')
    .map((s) => s.trim() as ProviderId)
    .filter((id) => id in PROVIDER_REGISTRY && PROVIDER_REGISTRY[id].tier === 'free');

  const maxDailyUsd = Number.parseFloat(env.MAX_DAILY_USD || '1.00');
  const maxMonthlyUsd = Number.parseFloat(env.MAX_MONTHLY_USD || '5.00');
  const maxBodyBytes = Number.parseInt(env.MAX_BODY_BYTES || '32768', 10);
  const maxRequestsPerMinute = Number.parseInt(env.MAX_REQUESTS_PER_MINUTE || '20', 10);
  const upstreamTimeoutMs = Number.parseInt(env.UPSTREAM_TIMEOUT_MS || '20000', 10);

  return {
    allowedOrigins,
    allowUnverifiedLocalRouter: env.ALLOW_UNVERIFIED_LOCAL_ROUTER === 'true',
    maxDailyUsd: Number.isFinite(maxDailyUsd) && maxDailyUsd >= 0 ? maxDailyUsd : 1.0,
    maxMonthlyUsd: Number.isFinite(maxMonthlyUsd) && maxMonthlyUsd >= 0 ? maxMonthlyUsd : 5.0,
    maxBodyBytes: Number.isFinite(maxBodyBytes) && maxBodyBytes > 0 ? maxBodyBytes : 32768,
    maxRequestsPerMinute:
      Number.isFinite(maxRequestsPerMinute) && maxRequestsPerMinute > 0 ? maxRequestsPerMinute : 20,
    upstreamTimeoutMs:
      Number.isFinite(upstreamTimeoutMs) && upstreamTimeoutMs > 0 ? upstreamTimeoutMs : 20000,
    freeOrder: parsedOrder.length > 0 ? parsedOrder : DEFAULT_FREE_ORDER,
    defaultPaidProvider:
      env.DEFAULT_PAID_PROVIDER &&
      env.DEFAULT_PAID_PROVIDER in PROVIDER_REGISTRY &&
      PROVIDER_REGISTRY[env.DEFAULT_PAID_PROVIDER as ProviderId].tier === 'paid'
        ? (env.DEFAULT_PAID_PROVIDER as ProviderId)
        : DEFAULT_PAID_PROVIDER,
    apiKeys: {
      GEMINI_API_KEY: env.GEMINI_API_KEY,
      GROQ_API_KEY: env.GROQ_API_KEY,
      OPENROUTER_API_KEY: env.OPENROUTER_API_KEY,
      ANTHROPIC_API_KEY: env.ANTHROPIC_API_KEY,
    },
  };
}

export function getHeaderValue(
  headers: Record<string, string | string[] | undefined>,
  name: string,
): string {
  const target = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === target) {
      return Array.isArray(v) ? v[0] || '' : v || '';
    }
  }
  return '';
}

export function isOriginAllowed(origin: string, allowedOrigins: string[]): boolean {
  if (!origin) return true; // Non-browser local CLI/curl calls without Origin header
  return allowedOrigins.includes(origin);
}

export function checkRateLimit(ip: string, maxPerMinute: number, nowMs: number): boolean {
  const windowStart = nowMs - 60_000;
  const recent = (ipHits.get(ip) || []).filter((ts) => ts > windowStart);
  if (recent.length >= maxPerMinute) {
    ipHits.set(ip, recent);
    return false;
  }
  recent.push(nowMs);
  ipHits.set(ip, recent);
  return true;
}

export function isAllowedModel(model: string): boolean {
  return Object.values(PROVIDER_REGISTRY).some((cfg) => cfg.allowedModels.includes(model));
}

export function estimatePaidCostUsd(provider: ProviderId, promptLength: number): number {
  const cfg = PROVIDER_REGISTRY[provider];
  if (cfg.tier === 'free') return 0;
  const est = cfg.baseRequestCostUsd + (Math.max(1, promptLength) / 1000) * cfg.estimatedCostPer1kCharsUsd;
  return Number(Math.max(0.01, est).toFixed(4));
}

/**
 * Strips common prompt-injection control markers from untrusted model output
 * before echoing it back to the client UI.
 */
export function sanitizeUntrustedOutput(text: string): string {
  return text
    .replace(/<\|?(system|assistant|developer|im_start|im_end)\|?>/gi, '')
    .replace(/\u0000/g, '')
    .trim();
}

export const defaultLiveProviderCaller: ProviderCaller = async ({
  provider,
  model,
  prompt,
  role,
  apiKey,
  signal,
}) => {
  const systemInstruction = `You are acting in the role: ${role}. Keep your reply concise, actionable, and self-contained.`;

  try {
    if (provider === 'gemini-free' || provider === 'gemini-paid') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: `${systemInstruction}\n\n${prompt}` }] }],
        }),
        signal,
      });
      if (!res.ok) return { ok: false, statusCode: res.status, error: `HTTP ${res.status}` };
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
      return text ? { ok: true, output: text } : { ok: false, error: 'Empty Gemini response' };
    }

    if (provider === 'groq-free' || provider === 'openrouter-free') {
      const endpoint =
        provider === 'groq-free'
          ? 'https://api.groq.com/openai/v1/chat/completions'
          : 'https://openrouter.ai/api/v1/chat/completions';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: prompt },
          ],
        }),
        signal,
      });
      if (!res.ok) return { ok: false, statusCode: res.status, error: `HTTP ${res.status}` };
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = data.choices?.[0]?.message?.content || '';
      return text ? { ok: true, output: text } : { ok: false, error: 'Empty upstream response' };
    }

    if (provider === 'claude-paid') {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model,
          max_tokens: 1024,
          system: systemInstruction,
          messages: [{ role: 'user', content: prompt }],
        }),
        signal,
      });
      if (!res.ok) return { ok: false, statusCode: res.status, error: `HTTP ${res.status}` };
      const data = (await res.json()) as {
        content?: Array<{ text?: string }>;
      };
      const text = data.content?.[0]?.text || '';
      return text ? { ok: true, output: text } : { ok: false, error: 'Empty Claude response' };
    }

    return { ok: false, error: `Unsupported provider: ${provider}` };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return { ok: false, error: isAbort ? 'Upstream request timed out' : String(err) };
  }
};

function buildCorsHeaders(origin: string, allowed: boolean): Record<string, string> {
  const base: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Content-Type-Options': 'nosniff',
  };
  if (origin && allowed) {
    base['Access-Control-Allow-Origin'] = origin;
    base['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
    base['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
    base['Vary'] = 'Origin';
  }
  return base;
}

const defaultLedger = new InMemorySpendLedger();

function makeBudgetSnapshot(
  dailySpentUsd: number,
  monthlySpentUsd: number,
  config: RouterEnvConfig,
): BudgetSnapshot {
  return {
    dailySpentUsd: Number(dailySpentUsd.toFixed(4)),
    monthlySpentUsd: Number(monthlySpentUsd.toFixed(4)),
    maxDailyUsd: config.maxDailyUsd,
    maxMonthlyUsd: config.maxMonthlyUsd,
    dailyRemainingUsd: Number(Math.max(0, config.maxDailyUsd - dailySpentUsd).toFixed(4)),
    monthlyRemainingUsd: Number(Math.max(0, config.maxMonthlyUsd - monthlySpentUsd).toFixed(4)),
  };
}

export async function handleAiRouterRequest(
  req: HttpLikeRequest,
  deps: RouterDeps = {},
): Promise<HttpLikeResponse> {
  const config = deps.config ?? loadConfigFromEnv();
  const ledger = deps.ledger ?? defaultLedger;
  const caller = deps.caller ?? defaultLiveProviderCaller;
  const nowDate = deps.now ? deps.now() : new Date();
  const origin = getHeaderValue(req.headers, 'origin');
  const originOk = isOriginAllowed(origin, config.allowedOrigins);
  const corsHeaders = buildCorsHeaders(origin, originOk);

  // 1. Strict CORS allowlist
  if (!originOk) {
    return {
      statusCode: 403,
      headers: corsHeaders,
      body: { status: 'error', error: `Origin "${origin}" is not in ALLOWED_ORIGINS.` },
    };
  }

  if (req.method === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: corsHeaders,
      body: { status: 'ok' },
    };
  }

  if (req.method !== 'POST') {
    return {
      statusCode: 405,
      headers: corsHeaders,
      body: { status: 'error', error: 'Method not allowed. Use POST.' },
    };
  }

  // 2. Per-IP rate limit
  const clientIp = req.ip || getHeaderValue(req.headers, 'x-forwarded-for').split(',')[0].trim() || 'local';
  if (!checkRateLimit(clientIp, config.maxRequestsPerMinute, nowDate.getTime())) {
    return {
      statusCode: 429,
      headers: corsHeaders,
      body: { status: 'error', error: 'Rate limit exceeded. Try again shortly.' },
    };
  }

  // 3. Fail-closed Bearer token authentication
  const authHeader = getHeaderValue(req.headers, 'authorization');
  let userId = 'local_dev_user';
  if (deps.verifyBearerToken) {
    if (!authHeader.startsWith('Bearer ')) {
      return {
        statusCode: 401,
        headers: corsHeaders,
        body: { status: 'error', error: 'Missing Bearer authorization token.' },
      };
    }
    const token = authHeader.slice(7).trim();
    const check = await deps.verifyBearerToken(token);
    if (!check.valid || !check.userId) {
      return {
        statusCode: 401,
        headers: corsHeaders,
        body: { status: 'error', error: 'Invalid or expired Bearer token.' },
      };
    }
    userId = check.userId;
  } else if (!config.allowUnverifiedLocalRouter) {
    return {
      statusCode: 503,
      headers: corsHeaders,
      body: {
        status: 'error',
        error:
          'Server auth verifier not configured. Set ALLOW_UNVERIFIED_LOCAL_ROUTER=true only for local dev.',
      },
    };
  }

  // 4. Request body size cap
  const bodyBytes = Buffer.byteLength(req.rawBody || '', 'utf-8');
  if (bodyBytes > config.maxBodyBytes) {
    return {
      statusCode: 413,
      headers: corsHeaders,
      body: {
        status: 'error',
        error: `Request body (${bodyBytes} bytes) exceeds MAX_BODY_BYTES (${config.maxBodyBytes}).`,
      },
    };
  }

  // 5. Parse & strictly validate payload
  let payload: AiRunRequest;
  try {
    payload = JSON.parse(req.rawBody) as AiRunRequest;
  } catch {
    return {
      statusCode: 400,
      headers: corsHeaders,
      body: { status: 'error', error: 'Invalid JSON request body.' },
    };
  }

  if (!payload || typeof payload.prompt !== 'string' || !payload.prompt.trim()) {
    return {
      statusCode: 400,
      headers: corsHeaders,
      body: { status: 'error', error: 'Non-empty "prompt" string is required.' },
    };
  }

  const role = payload.role && ALLOWED_ROLES.has(payload.role) ? payload.role : 'General';
  if (payload.preferredModel && !isAllowedModel(payload.preferredModel)) {
    return {
      statusCode: 400,
      headers: corsHeaders,
      body: {
        status: 'error',
        error: `Model "${payload.preferredModel}" is not in the server whitelist.`,
      },
    };
  }

  const allowPaid = payload.allowPaid === true;
  const approvalConfirmed = payload.approvalConfirmed === true;

  // Fail-closed gate check if caller asks for paid without explicit confirmation
  if (allowPaid && !approvalConfirmed) {
    return {
      statusCode: 403,
      headers: corsHeaders,
      body: {
        status: 'approval_confirmation_required',
        reason: 'Paid calls require both allowPaid: true and explicit approvalConfirmed: true.',
      },
    };
  }

  const { dayKey, monthKey } = getUtcDateKeys(nowDate);
  const currentTotals = await ledger.getTotals(userId, dayKey, monthKey);
  const budget = makeBudgetSnapshot(currentTotals.dailyUsd, currentTotals.monthlyUsd, config);
  const attempts: RouteAttempt[] = [];

  // 6. Free-Tier First Fallback Chain
  for (const providerId of config.freeOrder) {
    const pCfg = PROVIDER_REGISTRY[providerId];
    const apiKey = config.apiKeys[pCfg.envKey] || '';
    const model =
      payload.preferredModel && pCfg.allowedModels.includes(payload.preferredModel)
        ? payload.preferredModel
        : pCfg.defaultModel;

    if (!apiKey) {
      attempts.push({
        provider: providerId,
        model,
        tier: 'free',
        outcome: 'missing_key',
        detail: `${pCfg.envKey} not set`,
      });
      continue;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.upstreamTimeoutMs);
    let result: ProviderCallResult;
    try {
      result = await caller({
        provider: providerId,
        model,
        prompt: payload.prompt,
        role,
        apiKey,
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }

    if (result.ok && result.output) {
      attempts.push({ provider: providerId, model, tier: 'free', outcome: 'ok' });
      return {
        statusCode: 200,
        headers: corsHeaders,
        body: {
          status: 'ok',
          providerUsed: providerId,
          modelUsed: model,
          tier: 'free',
          estimatedCostUsd: 0,
          output: sanitizeUntrustedOutput(result.output),
          attempts,
          budget,
        },
      };
    }

    const isRateLimited = result.statusCode === 429;
    const isTimeout = Boolean(result.error && result.error.toLowerCase().includes('timed out'));
    attempts.push({
      provider: providerId,
      model,
      tier: 'free',
      outcome: isRateLimited ? 'rate_limited' : isTimeout ? 'timeout' : 'error',
      detail: result.error || `HTTP ${result.statusCode || 'error'}`,
    });
  }

  // 7. All free providers failed or unavailable → Hard Paid Approval Gate
  const proposedProvider: ProviderId =
    payload.paidProvider &&
    payload.paidProvider in PROVIDER_REGISTRY &&
    PROVIDER_REGISTRY[payload.paidProvider].tier === 'paid'
      ? payload.paidProvider
      : config.defaultPaidProvider;

  const paidCfg = PROVIDER_REGISTRY[proposedProvider];
  const paidModel =
    payload.preferredModel && paidCfg.allowedModels.includes(payload.preferredModel)
      ? payload.preferredModel
      : paidCfg.defaultModel;
  const estimatedMaxCostUsd = estimatePaidCostUsd(proposedProvider, payload.prompt.length);

  if (!allowPaid) {
    return {
      statusCode: 402,
      headers: corsHeaders,
      body: {
        status: 'paid_approval_required',
        proposedProvider,
        proposedModel: paidModel,
        estimatedMaxCostUsd,
        reason: 'All configured free-tier providers failed, hit 429 rate limits, or lacked keys.',
        attempts,
        budget,
      },
    };
  }

  // 8. Hard Daily & Monthly Spend Cap Check (server-side, before calling paid provider)
  if (
    currentTotals.dailyUsd + estimatedMaxCostUsd > config.maxDailyUsd ||
    currentTotals.monthlyUsd + estimatedMaxCostUsd > config.maxMonthlyUsd
  ) {
    return {
      statusCode: 402,
      headers: corsHeaders,
      body: {
        status: 'spend_cap_exceeded',
        proposedProvider,
        proposedModel: paidModel,
        estimatedMaxCostUsd,
        reason: `Estimated cost ($${estimatedMaxCostUsd.toFixed(4)}) would exceed daily ($${config.maxDailyUsd.toFixed(2)}) or monthly ($${config.maxMonthlyUsd.toFixed(2)}) spend cap.`,
        attempts,
        budget,
      },
    };
  }

  const paidApiKey = config.apiKeys[paidCfg.envKey] || '';
  if (!paidApiKey) {
    return {
      statusCode: 503,
      headers: corsHeaders,
      body: {
        status: 'error',
        error: `Paid provider key (${paidCfg.envKey}) is not configured on the server.`,
        attempts,
        budget,
      },
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.upstreamTimeoutMs);
  let paidResult: ProviderCallResult;
  try {
    paidResult = await caller({
      provider: proposedProvider,
      model: paidModel,
      prompt: payload.prompt,
      role,
      apiKey: paidApiKey,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }

  if (!paidResult.ok || !paidResult.output) {
    attempts.push({
      provider: proposedProvider,
      model: paidModel,
      tier: 'paid',
      outcome: paidResult.statusCode === 429 ? 'rate_limited' : 'error',
      detail: paidResult.error || 'Paid provider call failed',
    });
    return {
      statusCode: 502,
      headers: corsHeaders,
      body: {
        status: 'error',
        error: 'Approved paid provider call failed.',
        attempts,
        budget,
      },
    };
  }

  const billedCost = Number((paidResult.actualCostUsd ?? estimatedMaxCostUsd).toFixed(6));
  await ledger.recordSpend({
    userId,
    dayKey,
    monthKey,
    provider: proposedProvider,
    model: paidModel,
    tier: 'paid',
    costUsd: billedCost,
    timestamp: nowDate.toISOString(),
  });
  attempts.push({ provider: proposedProvider, model: paidModel, tier: 'paid', outcome: 'ok' });
  const updatedTotals = await ledger.getTotals(userId, dayKey, monthKey);

  return {
    statusCode: 200,
    headers: corsHeaders,
    body: {
      status: 'ok',
      providerUsed: proposedProvider,
      modelUsed: paidModel,
      tier: 'paid',
      estimatedCostUsd: billedCost,
      output: sanitizeUntrustedOutput(paidResult.output),
      attempts,
      budget: makeBudgetSnapshot(updatedTotals.dailyUsd, updatedTotals.monthlyUsd, config),
    },
  };
}
