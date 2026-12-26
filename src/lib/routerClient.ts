export interface RouterClientConfig {
  /** Optional backend proxy base URL, e.g. http://localhost:8787 or https://your-helm.vercel.app */
  baseUrl: string;
  /** Optional Bearer token for authenticated cloud router deployments */
  bearerToken: string;
}

export interface ClientRouteAttempt {
  provider: string;
  model: string;
  tier: 'free' | 'paid';
  outcome: string;
  detail?: string;
}

export interface ClientBudgetSnapshot {
  dailySpentUsd: number;
  monthlySpentUsd: number;
  maxDailyUsd: number;
  maxMonthlyUsd: number;
  dailyRemainingUsd: number;
  monthlyRemainingUsd: number;
}

export interface ClientAiRunResponse {
  status:
    | 'ok'
    | 'paid_approval_required'
    | 'approval_confirmation_required'
    | 'spend_cap_exceeded'
    | 'offline'
    | 'error';
  providerUsed?: string;
  modelUsed?: string;
  tier?: 'free' | 'paid';
  output?: string;
  estimatedCostUsd?: number;
  attempts?: ClientRouteAttempt[];
  budget?: ClientBudgetSnapshot;
  proposedProvider?: string;
  proposedModel?: string;
  estimatedMaxCostUsd?: number;
  reason?: string;
  error?: string;
}

const ROUTER_CONFIG_KEY = 'helm_router_config_v1';

export function loadRouterConfig(): RouterClientConfig {
  try {
    const raw = window.localStorage.getItem(ROUTER_CONFIG_KEY);
    if (!raw) return { baseUrl: '', bearerToken: '' };
    const parsed = JSON.parse(raw) as Partial<RouterClientConfig>;
    return {
      baseUrl: typeof parsed.baseUrl === 'string' ? parsed.baseUrl.trim() : '',
      bearerToken: typeof parsed.bearerToken === 'string' ? parsed.bearerToken.trim() : '',
    };
  } catch {
    return { baseUrl: '', bearerToken: '' };
  }
}

export function saveRouterConfig(cfg: RouterClientConfig): void {
  try {
    window.localStorage.setItem(
      ROUTER_CONFIG_KEY,
      JSON.stringify({
        baseUrl: cfg.baseUrl.trim().replace(/\/+$/, ''),
        // Keep token empty in persistent storage unless the user explicitly enters one locally.
        bearerToken: cfg.bearerToken.trim(),
      }),
    );
  } catch {
    // Ignore storage errors gracefully.
  }
}

export async function runThroughRouter(params: {
  prompt: string;
  role?: string;
  allowPaid?: boolean;
  approvalConfirmed?: boolean;
  config?: RouterClientConfig;
}): Promise<ClientAiRunResponse> {
  const cfg = params.config ?? loadRouterConfig();
  if (!cfg.baseUrl) {
    return {
      status: 'offline',
      reason:
        'No AI Router backend URL configured. Helm is running in 100% offline/local mode—copy the brief above or configure a local/cloud proxy URL in Router Settings.',
    };
  }

  const endpoint = `${cfg.baseUrl.replace(/\/+$/, '')}/api/ai/run`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (cfg.bearerToken) {
    headers.Authorization = `Bearer ${cfg.bearerToken}`;
  }

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        prompt: params.prompt,
        role: params.role || 'General',
        allowPaid: params.allowPaid === true,
        approvalConfirmed: params.approvalConfirmed === true,
      }),
    });
    const data = (await res.json()) as ClientAiRunResponse;
    return data;
  } catch (err) {
    return {
      status: 'error',
      error: err instanceof Error ? err.message : 'Unable to reach AI Router backend.',
    };
  }
}
