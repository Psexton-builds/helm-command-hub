import type {
  AgentDoc,
  CommandLogDoc,
  HelmWorkspaceData,
  ProjectDoc,
  TaskDoc,
} from '../types';
import { createPresetRoles, createPresetTemplates, createStarterWorkspace } from './seedData';
import { formatTimestampLabel } from './validation';

const STORAGE_KEY = 'helm_workspace_v2';

export function loadWorkspace(): HelmWorkspaceData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const starter = createStarterWorkspace();
      saveWorkspace(starter);
      return starter;
    }
    const parsed = JSON.parse(raw) as Partial<HelmWorkspaceData>;
    return normalizeWorkspace(parsed);
  } catch {
    const starter = createStarterWorkspace();
    saveWorkspace(starter);
    return starter;
  }
}

export function saveWorkspace(data: HelmWorkspaceData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...data, version: 2 }));
  } catch {
    // Ignore storage quota issues silently in UI helper; callers can export JSON backup.
  }
}

export function normalizeWorkspace(parsed: Partial<HelmWorkspaceData>): HelmWorkspaceData {
  const now = new Date().toISOString();
  const projects = Array.isArray(parsed.projects)
    ? parsed.projects.map((p) => ({
        ...p,
        stack: p.stack ?? '',
        constraints: p.constraints ?? '',
        defaultOutputFormat:
          p.defaultOutputFormat ?? 'Concise bullet list + concrete next step.',
        createdAt: p.createdAt || now,
        updatedAt: p.updatedAt || now,
      }))
    : [];
  const agents = Array.isArray(parsed.agents)
    ? parsed.agents.map((a) => ({
        ...a,
        specialties: Array.isArray(a.specialties) ? a.specialties : [],
        cooldownUntil: a.cooldownUntil ?? '',
        quotaNote: a.quotaNote ?? '',
        createdAt: a.createdAt || now,
        updatedAt: a.updatedAt || now,
      }))
    : [];
  const tasks = Array.isArray(parsed.tasks)
    ? parsed.tasks.map((t) => ({
        ...t,
        dependsOnTaskId: t.dependsOnTaskId ?? '',
        handoffPrompt: t.handoffPrompt ?? '',
        outputSummary: t.outputSummary ?? '',
        createdAt: t.createdAt || now,
        updatedAt: t.updatedAt || now,
      }))
    : [];
  const logs = Array.isArray(parsed.logs)
    ? parsed.logs.map((l) => ({
        ...l,
        entryType: l.entryType ?? 'command',
        createdAt: l.createdAt || now,
      }))
    : [];
  const roles =
    Array.isArray(parsed.roles) && parsed.roles.length > 0
      ? parsed.roles
      : createPresetRoles(now);
  const templates =
    Array.isArray(parsed.templates) && parsed.templates.length > 0
      ? parsed.templates
      : createPresetTemplates(now);

  return {
    version: 2,
    projects,
    agents,
    tasks,
    logs,
    roles,
    templates,
  };
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportWorkspaceJson(data: HelmWorkspaceData): void {
  const payload: HelmWorkspaceData = {
    ...data,
    version: 2,
    exportedAt: new Date().toISOString(),
  };
  const dateStamp = new Date().toISOString().slice(0, 10);
  downloadTextFile(
    `helm-backup-${dateStamp}.json`,
    JSON.stringify(payload, null, 2),
    'application/json;charset=utf-8',
  );
}

export function parseImportedWorkspaceJson(rawText: string): HelmWorkspaceData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Selected file is not valid JSON.');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Invalid Helm backup format.');
  }
  const candidate = parsed as Partial<HelmWorkspaceData>;
  if (!Array.isArray(candidate.projects) && !Array.isArray(candidate.tasks) && !Array.isArray(candidate.roles)) {
    throw new Error('JSON file does not contain Helm workspace data.');
  }
  return normalizeWorkspace(candidate);
}

export function generateDevLogMarkdown(params: {
  project: ProjectDoc;
  agents: AgentDoc[];
  tasks: TaskDoc[];
  logs: CommandLogDoc[];
}): string {
  const { project, agents, tasks, logs } = params;
  const generatedAt = formatTimestampLabel(new Date().toISOString());

  const lines: string[] = [
    `# DEV_LOG — ${project.name}`,
    '',
    `> Exported from Helm v0.2 on ${generatedAt}`,
    '',
    '## Project Brief',
    '',
    `- **Status:** ${project.status}`,
    `- **Goal:** ${project.goal || '—'}`,
    `- **Stack:** ${project.stack || '—'}`,
    `- **Constraints:** ${project.constraints || '—'}`,
    `- **Default Output Format:** ${project.defaultOutputFormat || '—'}`,
    '',
    '## AI Tool Roster',
    '',
  ];

  if (agents.length === 0) {
    lines.push('_No agents configured._', '');
  } else {
    agents.forEach((a) => {
      const cooldown = a.cooldownUntil ? ` | Cooldown until: ${formatTimestampLabel(a.cooldownUntil)}` : '';
      const quota = a.quotaNote ? ` | ${a.quotaNote}` : '';
      lines.push(`- **${a.name}** (${a.tier}, ${a.status}) — ${a.role}${quota}${cooldown}`);
    });
    lines.push('');
  }

  lines.push('## Devlog & Decision History', '');
  if (logs.length === 0) {
    lines.push('_No devlog entries recorded yet._', '');
  } else {
    const sortedLogs = [...logs].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    sortedLogs.forEach((log) => {
      const tag = log.entryType.toUpperCase();
      lines.push(`### [${tag}] ${log.commandText}`);
      lines.push(`*${formatTimestampLabel(log.createdAt)} · ${log.modelUsed}*`);
      lines.push('');
      if (log.taskTitle) {
        lines.push(`**Task:** ${log.taskTitle}`);
        lines.push('');
      }
      if (log.summary) {
        lines.push(log.summary);
        lines.push('');
      }
    });
  }

  const comparedTasks = tasks.filter((t) => t.comparison && t.comparison.entries.length > 0);
  if (comparedTasks.length > 0) {
    lines.push('## Side-by-Side Comparisons', '');
    comparedTasks.forEach((t) => {
      const cmp = t.comparison!;
      const winnerLabel =
        cmp.winner === 'merged'
          ? 'Merged / Hybrid'
          : cmp.entries.find((e) => e.id === cmp.winner)?.toolName || cmp.winner || 'Unselected';
      lines.push(`### ${t.title}`);
      lines.push(`- **Winner:** ${winnerLabel}`);
      lines.push(`- **Tools Compared:** ${cmp.entries.map((e) => e.toolName).join(', ')}`);
      if (cmp.verdict) {
        lines.push(`- **Verdict:** ${cmp.verdict}`);
      }
      lines.push('');
    });
  }

  const completedTasks = tasks.filter((t) => t.status === 'completed');
  lines.push('## Completed Tasks', '');
  if (completedTasks.length === 0) {
    lines.push('_No completed tasks yet._', '');
  } else {
    completedTasks.forEach((t) => {
      lines.push(`- [x] **${t.title}** (${t.priority})`);
      if (t.outputSummary) {
        lines.push(`  - Outcome: ${t.outputSummary.replace(/\n+/g, ' ')}`);
      }
    });
    lines.push('');
  }

  return lines.join('\n');
}

export function exportDevLogMarkdown(params: {
  project: ProjectDoc;
  agents: AgentDoc[];
  tasks: TaskDoc[];
  logs: CommandLogDoc[];
}): void {
  const md = generateDevLogMarkdown(params);
  downloadTextFile('DEV_LOG.md', md, 'text/markdown;charset=utf-8');
}
