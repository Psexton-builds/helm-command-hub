import { Clock } from 'lucide-react';
import { PROVIDER_LABELS } from '../lib/assets';
import { getCooldownState } from '../lib/validation';
import type { AgentDoc, TaskDoc } from '../types';
import { AgentAvatar } from './AgentAvatar';

interface HierarchyChartProps {
  agents: AgentDoc[];
  tasks: TaskDoc[];
  onSelectAgent: (agent: AgentDoc) => void;
  onAddAgent: () => void;
}

function getAgentStatusTone(status: AgentDoc['status']): string {
  if (status === 'active') return 'text-emerald-700';
  if (status === 'paused') return 'text-amber-700';
  return 'text-slate-500';
}

function getAgentStatusLabel(status: AgentDoc['status']): string {
  if (status === 'active') return 'Active';
  if (status === 'paused') return 'Paused';
  return 'Offline';
}

export function HierarchyChart({
  agents,
  tasks,
  onSelectAgent,
  onAddAgent,
}: HierarchyChartProps) {
  const commanders = agents.filter((a) => a.tier === 'commander');
  const subordinates = agents.filter((a) => a.tier !== 'commander');
  const topAgent = commanders[0] || agents[0] || null;
  const remainingTop = commanders.slice(1);
  const directReports = topAgent
    ? [...remainingTop, ...subordinates.filter((a) => a.id !== topAgent.id)]
    : subordinates;

  const activeTasksFor = (agentId: string) =>
    tasks.filter(
      (t) =>
        t.assignedAgentId === agentId &&
        (t.status === 'in_progress' || t.status === 'queued' || t.status === 'needs_review'),
    );

  const currentFocusTask = (agentId: string) => {
    const active = activeTasksFor(agentId);
    return (
      active.find((t) => t.status === 'in_progress') ||
      active.find((t) => t.status === 'needs_review') ||
      active[0] ||
      null
    );
  };

  if (!topAgent) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
        <h2 className="font-display text-lg font-semibold text-slate-900">
          No AI tools added yet
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Add Gemini Plus as your lead orchestrator, then connect Free Claude, Free ChatGPT, or Antigravity IDE below.
        </p>
        <button
          type="button"
          onClick={onAddAgent}
          className="mt-5 px-4 py-2 text-sm font-semibold rounded-lg btn-helm transition-colors cursor-pointer"
        >
          Add First Tool
        </button>
      </div>
    );
  }

  const topActive = activeTasksFor(topAgent.id);
  const topFocus = currentFocusTask(topAgent.id);
  const topCooldown = getCooldownState(topAgent.cooldownUntil);

  return (
    <section aria-label="Agent Command Hierarchy" className="py-1">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Command Hierarchy
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Select any tool to inspect its workload, cooldown timer, or assign a task.
          </p>
        </div>
        <button
          type="button"
          onClick={onAddAgent}
          className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          Add Tool
        </button>
      </div>

      {/* Top Tier: Commander */}
      <div className="flex justify-center">
        <button
          type="button"
          onClick={() => onSelectAgent(topAgent)}
          className="w-full max-w-md text-left bg-white border border-[#b8d8d8] hover:border-[#0b5d5d] rounded-xl p-4 sm:p-5 transition-colors cursor-pointer"
        >
          <div className="flex items-start gap-3.5 sm:gap-4">
            <AgentAvatar avatarKey={topAgent.avatarKey} name={topAgent.name} size="lg" />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-display text-base font-semibold text-slate-900 truncate">
                  {topAgent.name}
                </h3>
                <span className={`text-xs font-medium shrink-0 ${getAgentStatusTone(topAgent.status)}`}>
                  {getAgentStatusLabel(topAgent.status)}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                {PROVIDER_LABELS[topAgent.provider]} · Orchestrator ·{' '}
                <span className="font-mono tabular-nums text-slate-700">
                  {topActive.length}/{topAgent.maxConcurrentTasks}
                </span>{' '}
                tasks
              </p>
              <p className="text-xs text-slate-600 mt-2 truncate">
                {topFocus ? `Current: ${topFocus.title}` : topAgent.role}
              </p>
              {topCooldown.isCoolingDown && (
                <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                  <Clock className="w-3 h-3" aria-hidden="true" />
                  {topCooldown.label}
                </p>
              )}
            </div>
          </div>
        </button>
      </div>

      {/* Connector lines */}
      {directReports.length > 0 && (
        <div className="relative h-8 hidden sm:flex justify-center" aria-hidden="true">
          <div className="w-px h-4 bg-slate-300" />
          {directReports.length > 1 && (
            <div
              className="absolute top-4 h-px bg-slate-300"
              style={{
                width: `calc(${Math.min(78, Math.max(40, (directReports.length - 1) * 28))}%)`,
              }}
            />
          )}
        </div>
      )}

      {/* Subordinate Tier: Specialists & Workers */}
      {directReports.length > 0 && (
        <div className="mt-3 sm:mt-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {directReports.map((rep) => {
            const repActive = activeTasksFor(rep.id);
            const repFocus = currentFocusTask(rep.id);
            const repCooldown = getCooldownState(rep.cooldownUntil);
            return (
              <button
                key={rep.id}
                type="button"
                onClick={() => onSelectAgent(rep)}
                className="text-left bg-white border border-slate-200 hover:border-[#b8d8d8] rounded-xl p-4 transition-colors cursor-pointer"
              >
                <div className="flex items-start gap-3">
                  <AgentAvatar avatarKey={rep.avatarKey} name={rep.name} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-display text-sm font-semibold text-slate-900 truncate">
                        {rep.name}
                      </h3>
                      <span className={`text-[11px] font-medium shrink-0 ${getAgentStatusTone(rep.status)}`}>
                        {getAgentStatusLabel(rep.status)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {rep.tier} ·{' '}
                      <span className="font-mono tabular-nums text-slate-700">
                        {repActive.length}/{rep.maxConcurrentTasks}
                      </span>{' '}
                      tasks
                    </p>
                    <p className="text-xs text-slate-600 mt-1.5 truncate">
                      {repFocus ? `Next: ${repFocus.title}` : rep.role}
                    </p>
                    {repCooldown.isCoolingDown ? (
                      <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        {repCooldown.label}
                      </p>
                    ) : rep.quotaNote ? (
                      <p className="mt-2 text-[11px] text-slate-500 truncate">
                        {rep.quotaNote}
                      </p>
                    ) : null}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
