import { useMemo, useState } from 'react';
import { ArrowRight, GitCompare, Search } from 'lucide-react';
import {
  PRIORITY_LABELS,
  PRIORITY_TEXT_COLORS,
  STATUS_LABELS,
  STATUS_TEXT_COLORS,
} from '../lib/assets';
import type { AgentDoc, TaskDoc, TaskPriority, TaskStatus } from '../types';

interface TaskBoardProps {
  agents: AgentDoc[];
  tasks: TaskDoc[];
  initialAgentFilter?: string;
  onSelectTask: (task: TaskDoc, tab?: 'brief' | 'compare') => void;
  onMoveStatus: (task: TaskDoc, nextStatus: TaskStatus) => void;
  onNewTask: () => void;
}

const COLUMNS: TaskStatus[] = ['queued', 'in_progress', 'needs_review', 'completed'];

const NEXT_STATUS: Record<TaskStatus, TaskStatus | null> = {
  queued: 'in_progress',
  in_progress: 'needs_review',
  needs_review: 'completed',
  completed: null,
};

export function TaskBoard({
  agents,
  tasks,
  initialAgentFilter = 'all',
  onSelectTask,
  onMoveStatus,
  onNewTask,
}: TaskBoardProps) {
  const [viewMode, setViewMode] = useState<'board' | 'table'>('board');
  const [search, setSearch] = useState('');
  const [agentFilter, setAgentFilter] = useState<string>(initialAgentFilter);
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all');

  const agentMap = useMemo(() => new Map(agents.map((a) => [a.id, a])), [agents]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (agentFilter !== 'all') {
        if (agentFilter === 'unassigned' && t.assignedAgentId !== '') return false;
        if (agentFilter !== 'unassigned' && t.assignedAgentId !== agentFilter) return false;
      }
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (q) {
        const assigneeName = agentMap.get(t.assignedAgentId)?.name.toLowerCase() || '';
        return (
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          assigneeName.includes(q)
        );
      }
      return true;
    });
  }, [tasks, search, agentFilter, priorityFilter, agentMap]);

  return (
    <div className="space-y-5">
      {/* Toolbar (wraps cleanly at 360px) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
          <div className="relative flex-1 min-w-[180px] sm:max-w-xs">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks or tools..."
              aria-label="Search tasks"
              className="w-full pl-9 pr-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus-helm"
            />
          </div>

          <select
            value={agentFilter}
            onChange={(e) => setAgentFilter(e.target.value)}
            aria-label="Filter by tool"
            className="px-3 py-2 text-xs sm:text-sm text-slate-700 bg-white border border-slate-200 rounded-lg focus-helm cursor-pointer"
          >
            <option value="all">All Tools</option>
            <option value="unassigned">Unassigned</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'all' | TaskPriority)}
            aria-label="Filter by priority"
            className="px-3 py-2 text-xs sm:text-sm text-slate-700 bg-white border border-slate-200 rounded-lg focus-helm cursor-pointer"
          >
            <option value="all">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('board')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'board'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Board
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'table'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Table
          </button>
        </div>
      </div>

      {tasks.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <h3 className="font-display text-lg font-semibold text-slate-900">
            No tasks on this project yet
          </h3>
          <p className="mt-2 text-sm text-slate-600">
            Queue a 1-turn handoff brief from the Command Center or add your first task manually.
          </p>
          <button
            type="button"
            onClick={onNewTask}
            className="mt-5 px-4 py-2 text-sm font-semibold rounded-lg btn-helm transition-colors cursor-pointer"
          >
            New Task
          </button>
        </div>
      ) : viewMode === 'board' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {COLUMNS.map((status) => {
            const colTasks = filteredTasks.filter((t) => t.status === status);
            return (
              <div key={status} className="space-y-3 min-w-0">
                <div className="flex items-baseline justify-between px-1 pb-2 border-b border-slate-200">
                  <h3 className="font-display text-sm font-semibold text-slate-800">
                    {STATUS_LABELS[status]}
                  </h3>
                  <span className="font-mono tabular-nums text-xs text-slate-500">
                    {colTasks.length}
                  </span>
                </div>

                {colTasks.length === 0 ? (
                  <p className="text-xs text-slate-400 px-1 py-4">No tasks here</p>
                ) : (
                  colTasks.map((task) => {
                    const assignee = agentMap.get(task.assignedAgentId);
                    const nextStatus = NEXT_STATUS[task.status];
                    const hasCompare = Boolean(task.comparison?.verdict || task.comparison?.entries?.some((e) => e.responseText.trim()));
                    return (
                      <article
                        key={task.id}
                        className="bg-white border border-slate-200 hover:border-[#b8d8d8] rounded-xl p-4 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectTask(task, 'brief')}
                          className="w-full text-left cursor-pointer"
                        >
                          <p className="text-xs text-slate-500">
                            <span className={`font-medium ${PRIORITY_TEXT_COLORS[task.priority]}`}>
                              {PRIORITY_LABELS[task.priority]}
                            </span>
                            <span aria-hidden="true"> · </span>
                            <span>{assignee ? assignee.name : 'Unassigned'}</span>
                          </p>
                          <h4 className="mt-1.5 text-sm font-semibold text-slate-900 leading-snug break-words">
                            {task.title}
                          </h4>
                          {task.description && (
                            <p className="mt-1.5 text-xs text-slate-600 line-clamp-2">
                              {task.description}
                            </p>
                          )}
                        </button>

                        <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => onSelectTask(task, 'brief')}
                              className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                            >
                              Brief
                            </button>
                            <button
                              type="button"
                              onClick={() => onSelectTask(task, 'compare')}
                              className={`inline-flex items-center gap-1 text-xs font-medium cursor-pointer ${
                                hasCompare
                                  ? 'text-[#0b5d5d] hover:text-[#094a4a]'
                                  : 'text-slate-500 hover:text-[#0b5d5d]'
                              }`}
                            >
                              <GitCompare className="w-3 h-3" aria-hidden="true" />
                              {hasCompare ? 'Compared' : 'Compare'}
                            </button>
                          </div>
                          {nextStatus && (
                            <button
                              type="button"
                              onClick={() => onMoveStatus(task, nextStatus)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0b5d5d] hover:text-[#094a4a] cursor-pointer whitespace-nowrap"
                            >
                              {STATUS_LABELS[nextStatus]}
                              <ArrowRight className="w-3 h-3" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Task</th>
                <th className="py-3 px-4">Assigned Tool</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredTasks.map((task) => {
                const assignee = agentMap.get(task.assignedAgentId);
                return (
                  <tr key={task.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => onSelectTask(task, 'brief')}
                        className="font-medium text-slate-900 hover:text-[#0b5d5d] text-left cursor-pointer"
                      >
                        {task.title}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {assignee ? assignee.name : 'Unassigned'}
                    </td>
                    <td className={`py-3 px-4 text-xs font-medium whitespace-nowrap ${STATUS_TEXT_COLORS[task.status]}`}>
                      {STATUS_LABELS[task.status]}
                    </td>
                    <td className={`py-3 px-4 text-xs font-medium whitespace-nowrap ${PRIORITY_TEXT_COLORS[task.priority]}`}>
                      {PRIORITY_LABELS[task.priority]}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-3 text-xs font-medium">
                      <button
                        type="button"
                        onClick={() => onSelectTask(task, 'compare')}
                        className="text-[#0b5d5d] hover:text-[#094a4a] cursor-pointer"
                      >
                        Compare
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectTask(task, 'brief')}
                        className="text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        Open
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
