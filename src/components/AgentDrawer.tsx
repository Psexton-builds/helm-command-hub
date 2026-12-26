import { Clock, X } from 'lucide-react';
import { PRIORITY_LABELS, PROVIDER_LABELS, STATUS_LABELS } from '../lib/assets';
import { getCooldownState } from '../lib/validation';
import type { AgentDoc, TaskDoc } from '../types';
import { AgentAvatar } from './AgentAvatar';

interface AgentDrawerProps {
  agent: AgentDoc;
  tasks: TaskDoc[];
  onClose: () => void;
  onEdit: (agent: AgentDoc) => void;
  onToggleStatus: (agent: AgentDoc) => void;
  onAssignNewTask: (agentId: string) => void;
  onSelectTask: (task: TaskDoc) => void;
}

export function AgentDrawer({
  agent,
  tasks,
  onClose,
  onEdit,
  onToggleStatus,
  onAssignNewTask,
  onSelectTask,
}: AgentDrawerProps) {
  const agentTasks = tasks.filter((t) => t.assignedAgentId === agent.id);
  const activeCount = agentTasks.filter((t) => t.status !== 'completed').length;
  const cooldown = getCooldownState(agent.cooldownUntil);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-slate-900/25" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`${agent.name} details`}
        className="relative w-full max-w-md bg-white h-full border-l border-slate-200 flex flex-col"
      >
        <div className="px-5 sm:px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <AgentAvatar avatarKey={agent.avatarKey} name={agent.name} size="lg" />
            <div className="min-w-0">
              <h2 className="font-display text-lg font-semibold text-slate-900 truncate">
                {agent.name}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {PROVIDER_LABELS[agent.provider]} · {agent.tier} ·{' '}
                {agent.status === 'active'
                  ? 'Active'
                  : agent.status === 'paused'
                    ? 'Paused'
                    : 'Offline'}
              </p>
              <p className="text-xs text-slate-600 mt-1">{agent.role}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-6">
          <div className="grid grid-cols-2 gap-4 pb-5 border-b border-slate-100">
            <div>
              <p className="text-xs text-slate-500">Current load</p>
              <p className="font-mono tabular-nums text-lg font-semibold text-slate-900 mt-0.5">
                {activeCount}/{agent.maxConcurrentTasks}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Completed</p>
              <p className="font-mono tabular-nums text-lg font-semibold text-slate-900 mt-0.5">
                {agentTasks.filter((t) => t.status === 'completed').length}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold text-slate-700">Cooldown / Quota Status</h3>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium ${
                cooldown.isCoolingDown
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}
            >
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              {cooldown.label}
            </span>
            {agent.quotaNote && (
              <p className="text-xs text-slate-500 pt-0.5">{agent.quotaNote}</p>
            )}
          </div>

          {agent.specialties.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-slate-700">Specialties</h3>
              <p className="mt-1.5 text-sm text-slate-600">{agent.specialties.join(' · ')}</p>
            </div>
          )}

          {agent.instructions && (
            <div>
              <h3 className="text-xs font-semibold text-slate-700">Delegation Instructions</h3>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{agent.instructions}</p>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-slate-700">
                Assigned Tasks ({agentTasks.length})
              </h3>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onAssignNewTask(agent.id);
                }}
                className="text-xs font-medium text-[#0b5d5d] hover:text-[#094a4a] cursor-pointer"
              >
                Assign Task
              </button>
            </div>

            {agentTasks.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">No tasks assigned to this tool yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                {agentTasks.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectTask(t);
                    }}
                    className="w-full text-left p-3.5 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <p className="text-sm font-medium text-slate-900">{t.title}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      {STATUS_LABELS[t.status]} · {PRIORITY_LABELS[t.priority]}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="px-5 sm:px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onToggleStatus(agent)}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            {agent.status === 'active' ? 'Pause Tool' : 'Resume Tool'}
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(agent);
            }}
            className="px-4 py-2 text-sm font-semibold rounded-lg btn-helm cursor-pointer"
          >
            Edit Tool
          </button>
        </div>
      </aside>
    </div>
  );
}
