import fs from 'fs';
import path from 'path';

export interface SpendRecord {
  userId: string;
  dayKey: string; // YYYY-MM-DD (UTC)
  monthKey: string; // YYYY-MM (UTC)
  provider: string;
  model: string;
  tier: 'free' | 'paid';
  costUsd: number;
  timestamp: string;
}

export interface SpendTotals {
  dailyUsd: number;
  monthlyUsd: number;
}

export interface SpendLedger {
  getTotals(userId: string, dayKey: string, monthKey: string): Promise<SpendTotals>;
  recordSpend(record: SpendRecord): Promise<void>;
}

export function getUtcDateKeys(now = new Date()): { dayKey: string; monthKey: string } {
  const iso = now.toISOString();
  return {
    dayKey: iso.slice(0, 10),
    monthKey: iso.slice(0, 7),
  };
}

/**
 * Ephemeral in-memory ledger for offline unit tests and stateless previews.
 */
export class InMemorySpendLedger implements SpendLedger {
  private records: SpendRecord[] = [];

  async getTotals(userId: string, dayKey: string, monthKey: string): Promise<SpendTotals> {
    let dailyUsd = 0;
    let monthlyUsd = 0;
    for (const r of this.records) {
      if (r.userId !== userId) continue;
      if (r.monthKey === monthKey) {
        monthlyUsd += r.costUsd;
        if (r.dayKey === dayKey) dailyUsd += r.costUsd;
      }
    }
    return {
      dailyUsd: Number(dailyUsd.toFixed(6)),
      monthlyUsd: Number(monthlyUsd.toFixed(6)),
    };
  }

  async recordSpend(record: SpendRecord): Promise<void> {
    this.records.push(record);
  }

  getAllRecords(): SpendRecord[] {
    return [...this.records];
  }
}

/**
 * Local JSON-file ledger for single-machine development persistence.
 * Swap with a Firestore implementation implementing `SpendLedger` for cloud production.
 */
export class JsonFileSpendLedger implements SpendLedger {
  private filePath: string;

  constructor(filePath = path.resolve(process.cwd(), '.helm-spend-ledger.json')) {
    this.filePath = filePath;
  }

  private readAll(): SpendRecord[] {
    try {
      if (!fs.existsSync(this.filePath)) return [];
      const raw = fs.readFileSync(this.filePath, 'utf-8');
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as SpendRecord[]) : [];
    } catch {
      return [];
    }
  }

  async getTotals(userId: string, dayKey: string, monthKey: string): Promise<SpendTotals> {
    const records = this.readAll();
    let dailyUsd = 0;
    let monthlyUsd = 0;
    for (const r of records) {
      if (r.userId !== userId) continue;
      if (r.monthKey === monthKey) {
        monthlyUsd += r.costUsd;
        if (r.dayKey === dayKey) dailyUsd += r.costUsd;
      }
    }
    return {
      dailyUsd: Number(dailyUsd.toFixed(6)),
      monthlyUsd: Number(monthlyUsd.toFixed(6)),
    };
  }

  async recordSpend(record: SpendRecord): Promise<void> {
    const records = this.readAll();
    records.push(record);
    fs.writeFileSync(this.filePath, JSON.stringify(records, null, 2), 'utf-8');
  }
}
