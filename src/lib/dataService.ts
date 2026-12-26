import type {
  AgentProvider,
  AgentStatus,
  AgentTier,
  AvatarKey,
  ProjectDoc,
  ProjectStatus,
  PromptTemplate,
  SpecialistRole,
  TargetAI,
  TaskDoc,
  TaskPriority,
  TaskStatus,
} from '../types';

export interface ProjectInput {
  name: string;
  goal: string;
  stack?: string;
  constraints?: string;
  defaultOutputFormat?: string;
  status?: ProjectStatus;
}

export interface AgentInput {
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
  cooldownUntil?: string;
  quotaNote?: string;
}

export interface TaskInput {
  assignedAgentId: string;
  createdByAgent?: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  handoffPrompt?: string;
  outputSummary?: string;
  dependsOnTaskId?: string;
}

export interface RoleInput {
  name: string;
  description: string;
  instructions: string;
  defaultTargetAI: TargetAI;
  tags: string[];
}

export interface TemplateInput {
  name: string;
  category: string;
  description: string;
  targetAI: TargetAI;
  roleId?: string;
  body: string;
}

export interface TemplateVars {
  project: string;
  stack: string;
  task: string;
  constraints: string;
  output_format: string;
}

export function buildTemplateVars(params: {
  project?: ProjectDoc | null;
  task?: TaskDoc | null;
  overrides?: Partial<TemplateVars>;
}): TemplateVars {
  const { project, task, overrides } = params;
  return {
    project: overrides?.project ?? (project ? `${project.name}${project.goal ? ` — ${project.goal}` : ''}` : ''),
    stack: overrides?.stack ?? (project?.stack || 'Not specified'),
    task: overrides?.task ?? (task ? `${task.title}${task.description ? `\n${task.description}` : ''}` : ''),
    constraints: overrides?.constraints ?? (project?.constraints || 'Keep it concise, 1-turn, and quota-saving.'),
    output_format:
      overrides?.output_format ??
      (project?.defaultOutputFormat || 'Ranked bullet list + concrete next step.'),
  };
}

export function renderPromptTemplate(
  template: PromptTemplate | string,
  vars: TemplateVars,
  role?: SpecialistRole | null,
): string {
  const rawBody = typeof template === 'string' ? template : template.body;
  const filled = rawBody
    .replace(/\{project\}/gi, vars.project || '[project]')
    .replace(/\{stack\}/gi, vars.stack || '[stack]')
    .replace(/\{task\}/gi, vars.task || '[task]')
    .replace(/\{constraints\}/gi, vars.constraints || '[constraints]')
    .replace(/\{output_format\}/gi, vars.output_format || '[output_format]');

  if (role?.instructions?.trim()) {
    return `Role: ${role.name}\n${role.instructions.trim()}\n\n${filled}`;
  }
  return filled;
}
