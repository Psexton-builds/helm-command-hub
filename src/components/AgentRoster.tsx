import { Clock } from 'lucide-react';
import { PROVIDER_LABELS } from '../lib/assets';
import { addHoursIso, getCooldownState } from '../lib/validation';
import type { AgentDoc, TaskDoc } from '../types';
import { AgentAvatar } from './AgentAvatar';

interface AgentRosterProps {
  agents: AgentDoc[];
  tasks: TaskDoc[];
  onEditAgent: (agent: AgentDoc) => void;
  onToggleStatus: (agent: AgentDoc) => void;
  onSetCooldown: (agentId: string, cooldownUntil: string) => void;
  onDeleteAgent: (agent: AgentDoc) => void;
  onAddAgent: () => void;
  onInspectAgentTasks: (agentId: string) => void;
}

const TIER_LABELS: Record<AgentDoc['tier'], string> = {
  commander: 'Commander',
  specialist: 'Specialist',
  worker: 'Worker',
};

export function AgentRoster({
  agents,
  tasks,
  onEditAgent,
  onToggleStatus,
  onSetCooldown,
  onDeleteAgent,
  onAddAgent,
  onInspectAgentTasks,
}: AgentRosterProps) {
  const sorted = [...agents].sort((a, b) => {
    const rank = { commander: 0, specialist: 1, worker: 2 };
    return rank[a.tier] - rank[b.tier] || a.name.localeCompare(b.name);
  });

  if (agents.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
        <h3 className="font-display text-lg font-semibold text-slate-900">
          Your tool roster is empty
        </h3>
        <p className="mt-2 text-sm text-slate-600">
          Add Gemini Plus as Lead Orchestrator, then register Free Claude, Free ChatGPT, or Antigravity IDE.
        </p>
        <button
          type="button"
          onClick={onAddAgent}
          className="mt-5 px-4 py-2 text-sm font-semibold rounded-lg btn-helm transition-colors cursor-pointer"
        >
          Add AI Tool
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
      <table className="w-full text-left border-collapse min-w-[820px]">
        <thead>
          <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
            <th className="py-3 px-4">AI Tool</th>
            <th className="py-3 px-4">Tier</th>
            <th className="py-3 px-4">Cooldown / Quota Reset</th>
            <th className="py-3 px-4">Status</th>
            <th className="py-3 px-4 text-right">Load</th>
            <th className="py-3 px-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-sm">
          {sorted.map((agent) => {
            const activeCount = tasks.filter(
              (t) => t.assignedAgentId === agent.id && t.status !== 'completed',
            ).length;
            const cooldown = getCooldownState(agent.cooldownUntil);
            const statusTone =
              agent.status === 'active'
                ? 'text-emerald-700'
                : agent.status === 'paused'
                  ? 'text-amber-700'
                  : 'text-slate-500';
            return (
              <tr key={agent.id} className="hover:bg-slate-50 transition-colors">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-3">
                    <AgentAvatar avatarKey={agent.avatarKey} name={agent.name} size="sm" />
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">{agent.name}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {PROVIDER_LABELS[agent.provider]} · {agent.role}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                  {TIER_LABELS[agent.tier]}
                </td>
                <td className="py-3 px-4 text-xs whitespace-nowrap">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-medium ${
                          cooldown.isCoolingDown
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}
                      >
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        {cooldown.label}
                      </span>
                      {cooldown.isCoolingDown ? (
                        <button
                          type="button"
                          onClick={() => onSetCooldown(agent.id, '')}
                          className="text-[11px] font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
                        >
                          Clear
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSetCooldown(agent.id, addHoursIso(24))}
                          className="text-[11px] font-medium text-[#0b5d5d] hover:text-[#094a4a] cursor-pointer"
                        >
                          +24h
                        </button>
                      )}
                    </div>
                    {agent.quotaNote && (
                      <span className="text-[11px] text-slate-500">{agent.quotaNote}</span>
                    )}
                  </div>
                </td>
                <td className={`py-3 px-4 text-xs font-medium whitespace-nowrap ${statusTone}`}>
                  {agent.status === 'active'
                    ? 'Active'
                    : agent.status === 'paused'
                      ? 'Paused'
                      : 'Offline'}
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => onInspectAgentTasks(agent.id)}
                    className="hover:text-[#0b5d5d] cursor-pointer"
                  >
                    {activeCount}/{agent.maxConcurrentTasks}
                  </button>
                </td>
                <td className="py-3 px-4 text-right whitespace-nowrap space-x-3 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => onToggleStatus(agent)}
                    className="text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    {agent.status === 'active' ? 'Pause' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditAgent(agent)}
                    className="text-[#0b5d5d] hover:text-[#094a4a] cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteAgent(agent)}
                    className="text-red-700 hover:text-red-900 cursor-pointer"
                  >
                    Remove
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
