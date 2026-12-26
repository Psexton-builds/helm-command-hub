export type ProjectStatus = 'active' | 'paused' | 'archived';

export type AgentProvider =
  | 'gemini'
  | 'claude'
  | 'openai'
  | 'antigravity'
  | 'cursor'
  | 'perplexity'
  | 'custom';

export type TargetAI =
  | 'Gemini Plus'
  | 'Free ChatGPT'
  | 'Free Claude'
  | 'Antigravity IDE';

export type AgentTier = 'commander' | 'specialist' | 'worker';
export type AgentStatus = 'active' | 'paused' | 'offline';
export type AvatarKey = 'gemini' | 'claude' | 'research' | 'builder' | 'monogram';
export type TaskPriority = 'urgent' | 'high' | 'medium' | 'low';
export type TaskStatus = 'queued' | 'in_progress' | 'needs_review' | 'completed';

export interface ProjectDoc {
  id: string;
  name: string;
  goal: string;
  stack: string;
  constraints: string;
  defaultOutputFormat: string;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AgentDoc {
  id: string;
  projectId: string;
  name: string;
  provider: AgentProvider;
  role: string;
  tier: AgentTier;
  specialties: string[];
  status: AgentStatus;
  maxConcurrentTasks: number;
  instructions: string;
  webhookUrl: string;
  avatarKey: AvatarKey;
  /** Optional ISO date/datetime string when a tool's free quota resets or cooldown ends */
  cooldownUntil?: string;
  /** Optional human-readable quota/reset note, e.g. "Daily cap resets 5:00 PM" */
  quotaNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CompareEntry {
  id: string;
  toolName: string;
  responseText: string;
}

export interface TaskComparison {
  entries: CompareEntry[];
  /** Selected winning entry id, or 'merged' when synthesizing across replies */
  winner: string;
  verdict: string;
  updatedAt: string;
}

export interface TaskDoc {
  id: string;
  projectId: string;
  assignedAgentId: string;
  createdByAgent: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  handoffPrompt: string;
  outputSummary: string;
  dependsOnTaskId: string;
  comparison?: TaskComparison;
  createdAt: string;
  updatedAt: string;
}

export type LogEntryType = 'command' | 'compare' | 'manual' | 'milestone';

export interface CommandLogDoc {
  id: string;
  projectId: string;
  entryType: LogEntryType;
  commandText: string;
  summary: string;
  modelUsed: string;
  createdTasksCount: number;
  reassignedTasksCount: number;
  taskTitle?: string;
  createdAt: string;
}

export interface SpecialistRole {
  id: string;
  name: string;
  description: string;
  instructions: string;
  defaultTargetAI: TargetAI;
  tags: string[];
  isPreset?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PromptTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  targetAI: TargetAI;
  roleId?: string;
  body: string;
  isPreset?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProposedNewTask {
  title: string;
  description: string;
  assignedAgentId: string;
  priority: TaskPriority;
  status: Exclude<TaskStatus, 'completed'>;
  handoffPrompt: string;
}

export interface ProposedTaskUpdate {
  taskId: string;
  reason: string;
  assignedAgentId: string;
  priority: TaskPriority;
  status: TaskStatus;
  handoffPrompt?: string;
}

export interface CommanderPlan {
  commanderSummary: string;
  tasksToCreate: ProposedNewTask[];
  taskUpdates: ProposedTaskUpdate[];
  delegationNotes: string[];
}

export interface HelmWorkspaceData {
  version: 2;
  exportedAt?: string;
  projects: ProjectDoc[];
  agents: AgentDoc[];
  tasks: TaskDoc[];
  logs: CommandLogDoc[];
  roles: SpecialistRole[];
  templates: PromptTemplate[];
}

export type ActiveView = 'command' | 'board' | 'roles' | 'templates' | 'roster' | 'history';
