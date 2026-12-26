import http from 'http';
import { handleAiRouterRequest, loadConfigFromEnv } from './aiRouter.ts';
import { JsonFileSpendLedger } from './spendLedger.ts';

const PORT = Number.parseInt(process.env.ROUTER_PORT || '8787', 10);
const ledger = new JsonFileSpendLedger();

const server = http.createServer(async (req, res) => {
  const url = req.url || '/';

  if (url === '/api/health' && req.method === 'GET') {
    const cfg = loadConfigFromEnv();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        ok: true,
        service: 'helm-ai-router',
        version: '0.4.0',
        mode: 'free-first',
        allowPaidDefault: false,
        maxDailyUsd: cfg.maxDailyUsd,
        maxMonthlyUsd: cfg.maxMonthlyUsd,
      }),
    );
    return;
  }

  if (url.startsWith('/api/ai/run')) {
    let rawBody = '';
    const maxReadBytes = 64 * 1024;
    let overflowed = false;

    req.on('data', (chunk: Buffer) => {
      if (Buffer.byteLength(rawBody, 'utf-8') + chunk.length > maxReadBytes) {
        overflowed = true;
        return;
      }
      rawBody += chunk.toString('utf-8');
    });

    req.on('end', async () => {
      if (overflowed) {
        res.writeHead(413, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'error', error: 'Request payload too large.' }));
        return;
      }
      const result = await handleAiRouterRequest(
        {
          method: req.method || 'GET',
          headers: req.headers,
          rawBody,
          ip: req.socket.remoteAddress || '127.0.0.1',
        },
        { ledger },
      );
      res.writeHead(result.statusCode, result.headers);
      res.end(JSON.stringify(result.body));
    });
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ status: 'error', error: 'Not found' }));
});

server.listen(PORT, () => {
  console.log(`Helm v0.4.0 AI Router listening on http://localhost:${PORT} (Free-First, Paid Gate Locked)`);
});
