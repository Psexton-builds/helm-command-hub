export const LIMITS = {
  idMax: 128,
  projectNameMax: 80,
  projectGoalMax: 600,
  projectStackMax: 300,
  projectConstraintsMax: 800,
  projectOutputFormatMax: 300,
  agentNameMax: 60,
  agentRoleMax: 80,
  agentSpecialtiesMax: 8,
  agentSpecialtyItemMax: 40,
  agentInstructionsMax: 2000,
  quotaNoteMax: 120,
  webhookUrlMax: 300,
  taskCreatedByMax: 60,
  taskTitleMax: 120,
  taskDescriptionMax: 2500,
  taskHandoffMax: 6000,
  taskOutputMax: 8000,
  commandTextMax: 1200,
  commandSummaryMax: 4000,
  modelUsedMax: 80,
  maxConcurrentMin: 1,
  maxConcurrentMax: 20,
  roleNameMax: 60,
  roleDescMax: 240,
  roleInstructionsMax: 3000,
  templateNameMax: 80,
  templateCategoryMax: 40,
  templateDescMax: 240,
  templateBodyMax: 5000,
} as const;

export const HTTPS_URL_REGEX = /^https:\/\/[^\s]+$/;

export function generateSafeId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12) || 'item';
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `${cleanPrefix}_${rand}`.slice(0, LIMITS.idMax);
}

export function clampText(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function sanitizeSpecialties(input: string[]): string[] {
  const cleaned: string[] = [];
  for (const item of input) {
    const trimmed = item.trim().slice(0, LIMITS.agentSpecialtyItemMax);
    if (trimmed && !cleaned.includes(trimmed)) {
      cleaned.push(trimmed);
    }
    if (cleaned.length >= LIMITS.agentSpecialtiesMax) break;
  }
  return cleaned;
}

export function validateWebhookUrl(url: string): string {
  const trimmed = url.trim().slice(0, LIMITS.webhookUrlMax);
  if (!trimmed) return '';
  if (!HTTPS_URL_REGEX.test(trimmed)) {
    throw new Error('Webhook URL must start with https:// and contain no spaces.');
  }
  return trimmed;
}

export function clampCapacity(value: number): number {
  const intVal = Math.round(Number.isFinite(value) ? value : 3);
  return Math.max(LIMITS.maxConcurrentMin, Math.min(LIMITS.maxConcurrentMax, intVal));
}

export function formatRelativeTime(isoOrDate: string | Date | null | undefined): string {
  if (!isoOrDate) return 'Just now';
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) return 'Just now';
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 45) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatTimestampLabel(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function getCooldownState(cooldownUntil?: string): {
  isCoolingDown: boolean;
  label: string;
} {
  if (!cooldownUntil) return { isCoolingDown: false, label: 'Ready' };
  const target = new Date(cooldownUntil);
  if (Number.isNaN(target.getTime())) return { isCoolingDown: false, label: 'Ready' };
  const diffMs = target.getTime() - Date.now();
  if (diffMs <= 0) return { isCoolingDown: false, label: 'Reset passed' };
  const diffHours = Math.ceil(diffMs / (1000 * 60 * 60));
  if (diffHours < 24) {
    const timeStr = target.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    return { isCoolingDown: true, label: `Resets ${timeStr} (${diffHours}h)` };
  }
  const dateStr = target.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return { isCoolingDown: true, label: `Resets ${dateStr}` };
}

export function addHoursIso(hours: number): string {
  const next = new Date(Date.now() + hours * 60 * 60 * 1000);
  return next.toISOString();
}

export function toDatetimeLocalValue(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
