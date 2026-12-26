import type {
  AgentProvider,
  AvatarKey,
  TargetAI,
  TaskPriority,
  TaskStatus,
} from '../types';

export const ASSET_PATHS: Record<Exclude<AvatarKey, 'monogram'> | 'authHero', string> = {
  gemini: '/src/assets/images/agent_gemini_emblem_1797981052825.jpg',
  claude: '/src/assets/images/agent_claude_emblem_1797981052760.jpg',
  research: '/src/assets/images/agent_research_emblem_1797981053371.jpg',
  builder: '/src/assets/images/agent_builder_emblem_1797981053338.jpg',
  authHero: '/src/assets/images/auth_hero_command_1797981054407.jpg',
};

export const TARGET_AI_OPTIONS: TargetAI[] = [
  'Gemini Plus',
  'Free ChatGPT',
  'Free Claude',
  'Antigravity IDE',
];

export const TARGET_AI_BADGE_STYLES: Record<TargetAI, string> = {
  'Gemini Plus': 'bg-teal-50 text-[#0b5d5d] border-teal-200',
  'Free Claude': 'bg-amber-50 text-amber-800 border-amber-200',
  'Free ChatGPT': 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'Antigravity IDE': 'bg-slate-100 text-slate-800 border-slate-200',
};

export const PROVIDER_LABELS: Record<AgentProvider, string> = {
  gemini: 'Gemini Plus',
  claude: 'Free Claude',
  openai: 'Free ChatGPT',
  antigravity: 'Antigravity IDE',
  cursor: 'Cursor',
  perplexity: 'Perplexity',
  custom: 'Custom Bot',
};

export const STATUS_LABELS: Record<TaskStatus, string> = {
  queued: 'Queued',
  in_progress: 'In Progress',
  needs_review: 'Needs Review',
  completed: 'Completed',
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  urgent: 'Urgent',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

export const PRIORITY_TEXT_COLORS: Record<TaskPriority, string> = {
  urgent: 'text-red-700',
  high: 'text-amber-700',
  medium: 'text-slate-700',
  low: 'text-slate-500',
};

export const STATUS_TEXT_COLORS: Record<TaskStatus, string> = {
  queued: 'text-slate-600',
  in_progress: 'text-[#0b5d5d]',
  needs_review: 'text-amber-700',
  completed: 'text-emerald-700',
};

export function targetAIToProvider(target: TargetAI): AgentProvider {
  switch (target) {
    case 'Gemini Plus':
      return 'gemini';
    case 'Free Claude':
      return 'claude';
    case 'Free ChatGPT':
      return 'openai';
    case 'Antigravity IDE':
      return 'antigravity';
  }
}
