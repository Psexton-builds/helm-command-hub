import { handleAiRouterRequest } from '../../server/aiRouter.ts';
import { InMemorySpendLedger } from '../../server/spendLedger.ts';

interface VercelLikeRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
  socket?: { remoteAddress?: string };
}

interface VercelLikeResponse {
  status(code: number): VercelLikeResponse;
  setHeader(name: string, value: string): VercelLikeResponse;
  json(payload: unknown): void;
  end(): void;
}

const ledger = new InMemorySpendLedger();

/**
 * Vercel Serverless Function handler for POST /api/ai/run
 * Keeps all API keys strictly server-side via process.env.*
 *
 * NOTE: For production multi-instance spend cap accuracy, swap InMemorySpendLedger
 * with a Firestore-backed SpendLedger implementation.
 */
export default async function handler(
  req: VercelLikeRequest,
  res: VercelLikeResponse,
): Promise<void> {
  const rawBody =
    typeof req.body === 'string'
      ? req.body
      : req.body
        ? JSON.stringify(req.body)
        : '';

  const result = await handleAiRouterRequest(
    {
      method: req.method || 'GET',
      headers: req.headers,
      rawBody,
      ip: req.socket?.remoteAddress || 'unknown',
    },
    { ledger },
  );

  for (const [key, value] of Object.entries(result.headers)) {
    res.setHeader(key, value);
  }
  if (result.statusCode === 204) {
    res.status(204).end();
    return;
  }
  res.status(result.statusCode).json(result.body);
}
