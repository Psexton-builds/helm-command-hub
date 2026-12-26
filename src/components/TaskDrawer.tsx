import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  FileText,
  GitCompare,
  Loader2,
  Play,
  ShieldCheck,
  X,
} from 'lucide-react';
import { PRIORITY_LABELS, PROVIDER_LABELS, STATUS_LABELS } from '../lib/assets';
import { buildTemplateVars, renderPromptTemplate } from '../lib/dataService';
import {
  loadRouterConfig,
  runThroughRouter,
  type ClientAiRunResponse,
} from '../lib/routerClient';
import type {
  AgentDoc,
  ProjectDoc,
  PromptTemplate,
  SpecialistRole,
  TaskComparison,
  TaskDoc,
  TaskPriority,
  TaskStatus,
} from '../types';
import { AgentAvatar } from './AgentAvatar';
import { ComparePanel } from './ComparePanel';

interface TaskDrawerProps {
  task: TaskDoc;
  project: ProjectDoc;
  agents: AgentDoc[];
  allTasks: TaskDoc[];
  roles: SpecialistRole[];
  templates: PromptTemplate[];
  initialTab?: 'brief' | 'compare';
  onOpenRouterSettings: () => void;
  onClose: () => void;
  onSaveFull: (
    taskId: string,
    updates: {
      assignedAgentId: string;
      title: string;
      description: string;
      priority: TaskPriority;
      status: TaskStatus;
      handoffPrompt: string;
      outputSummary: string;
      dependsOnTaskId: string;
    },
  ) => void;
  onSaveComparison: (
    taskId: string,
    comparison: TaskComparison,
    appendToDevlog: boolean,
  ) => void;
  onDelete: (taskId: string) => void;
  onDuplicate: (task: TaskDoc) => void;
}

export function TaskDrawer({
  task,
  project,
  agents,
  allTasks,
  roles,
  templates,
  initialTab = 'brief',
  onOpenRouterSettings,
  onClose,
  onSaveFull,
  onSaveComparison,
  onDelete,
  onDuplicate,
}: TaskDrawerProps) {
  const [activeTab, setActiveTab] = useState<'brief' | 'compare'>(initialTab);
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description);
  const [assignedAgentId, setAssignedAgentId] = useState(task.assignedAgentId);
  const [priority, setPriority] = useState<TaskPriority>(task.priority);
  const [status, setStatus] = useState<TaskStatus>(task.status);
  const [handoffPrompt, setHandoffPrompt] = useState(task.handoffPrompt);
  const [outputSummary, setOutputSummary] = useState(task.outputSummary);
  const [dependsOnTaskId, setDependsOnTaskId] = useState(task.dependsOnTaskId);

  const [quickRoleId, setQuickRoleId] = useState('');
  const [quickTemplateId, setQuickTemplateId] = useState(templates[0]?.id || '');
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState('');

  // Free-First AI Router state
  const [runningAi, setRunningAi] = useState(false);
  const [routerResult, setRouterResult] = useState<ClientAiRunResponse | null>(null);

  useEffect(() => {
    setTitle(task.title);
    setDescription(task.description);
    setAssignedAgentId(task.assignedAgentId);
    setPriority(task.priority);
    setStatus(task.status);
    setHandoffPrompt(task.handoffPrompt);
    setOutputSummary(task.outputSummary);
    setDependsOnTaskId(task.dependsOnTaskId);
    setNotice('');
    setRouterResult(null);
  }, [task]);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, task.id]);

  const isLocked = task.status === 'completed';
  const assignedAgent = agents.find((a) => a.id === assignedAgentId) || null;
  const routerCfg = loadRouterConfig();

  const handleSave = (nextStatusOverride?: TaskStatus) => {
    if (isLocked) return;
    onSaveFull(task.id, {
      assignedAgentId,
      title,
      description,
      priority,
      status: nextStatusOverride ?? status,
      handoffPrompt,
      outputSummary,
      dependsOnTaskId,
    });
    if (nextStatusOverride) setStatus(nextStatusOverride);
    setNotice(nextStatusOverride === 'completed' ? 'Task completed and saved.' : 'Changes saved.');
  };

  const handleApplyTemplate = () => {
    const tpl = templates.find((t) => t.id === quickTemplateId);
    const role = roles.find((r) => r.id === quickRoleId) || null;
    if (!tpl) return;
    const vars = buildTemplateVars({
      project,
      task: { ...task, title, description },
    });
    setHandoffPrompt(renderPromptTemplate(tpl, vars, role));
    setNotice(`Filled "${tpl.name}" using active project variables. Click Save Changes to persist.`);
  };

  const handleCopyBrief = async () => {
    if (!handoffPrompt.trim()) return;
    await navigator.clipboard.writeText(handoffPrompt);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleRunAi = async (approvePaid = false) => {
    const promptText = handoffPrompt.trim() || `${title}\n${description}`.trim();
    if (!promptText) return;
    const roleName = roles.find((r) => r.id === quickRoleId)?.name || 'General';
    setRunningAi(true);
    setNotice('');
    const result = await runThroughRouter({
      prompt: promptText,
      role: roleName,
      allowPaid: approvePaid,
      approvalConfirmed: approvePaid,
    });
    setRouterResult(result);
    if (result.status === 'ok' && result.output) {
      setOutputSummary(result.output);
      setNotice(
        `Completed via ${result.providerUsed} (${result.tier === 'free' ? '$0.00 free' : `$${(result.estimatedCostUsd ?? 0).toFixed(4)} paid`}). Click Save Changes to keep output.`,
      );
    }
    setRunningAi(false);
  };

  const compareCount = task.comparison?.entries?.filter((e) => e.responseText.trim()).length || 0;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-900/25"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Task Details"
        className="relative w-full max-w-3xl bg-white h-full border-l border-slate-200 flex flex-col overflow-hidden"
      >
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-slate-500">
              {STATUS_LABELS[task.status]} · Created by {task.createdByAgent}
            </p>
            <h2 className="font-display text-base font-semibold text-slate-900 truncate">
              {title || 'Task Details'}
            </h2>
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

        {/* Drawer Tabs */}
        <div className="px-4 sm:px-6 pt-3 border-b border-slate-200 flex items-center gap-2 bg-slate-50/70">
          <button
            type="button"
            onClick={() => setActiveTab('brief')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'brief'
                ? 'border-[#0b5d5d] text-[#0b5d5d]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            Brief &amp; Details
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('compare')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'compare'
                ? 'border-[#0b5d5d] text-[#0b5d5d]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <GitCompare className="w-3.5 h-3.5" aria-hidden="true" />
            Compare &amp; Merge{compareCount > 0 ? ` (${compareCount})` : ''}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5">
          {notice && (
            <div className="px-4 py-2.5 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg">
              {notice}
            </div>
          )}

          {activeTab === 'compare' ? (
            <ComparePanel task={task} onSaveComparison={onSaveComparison} />
          ) : (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Title</label>
                <input
                  type="text"
                  value={title}
                  disabled={isLocked}
                  maxLength={120}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 focus-helm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Assigned Tool</label>
                  <select
                    value={assignedAgentId}
                    disabled={isLocked}
                    onChange={(e) => setAssignedAgentId(e.target.value)}
                    className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 focus-helm cursor-pointer"
                  >
                    <option value="">Unassigned</option>
                    {agents.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Priority</label>
                  <select
                    value={priority}
                    disabled={isLocked}
                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                    className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 focus-helm cursor-pointer"
                  >
                    {(['urgent', 'high', 'medium', 'low'] as TaskPriority[]).map((p) => (
                      <option key={p} value={p}>
                        {PRIORITY_LABELS[p]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Status</label>
                  <select
                    value={status}
                    disabled={isLocked}
                    onChange={(e) => setStatus(e.target.value as TaskStatus)}
                    className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 focus-helm cursor-pointer"
                  >
                    {(['queued', 'in_progress', 'needs_review', 'completed'] as TaskStatus[]).map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABELS[s]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {assignedAgent && (
                <div className="flex items-center justify-between gap-3 py-3 border-y border-slate-100">
                  <div className="flex items-center gap-3 min-w-0">
                    <AgentAvatar avatarKey={assignedAgent.avatarKey} name={assignedAgent.name} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{assignedAgent.name}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {PROVIDER_LABELS[assignedAgent.provider]} · {assignedAgent.role}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Description</label>
                <textarea
                  rows={3}
                  value={description}
                  disabled={isLocked}
                  maxLength={2500}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 focus-helm"
                />
              </div>

              {/* Run with AI (Free-First) Panel */}
              {!isLocked && (
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900">
                        <ShieldCheck className="w-4 h-4 text-[#0b5d5d]" aria-hidden="true" />
                        Run with AI
                      </span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#edf6f6] text-[#0b5d5d] border border-[#b8d8d8]">
                        Free-First (Default)
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={onOpenRouterSettings}
                        className="text-[11px] font-medium text-slate-600 hover:text-slate-900 cursor-pointer whitespace-nowrap"
                      >
                        {routerCfg.baseUrl ? 'Proxy Connected' : 'Local Offline Mode'}
                      </button>
                      <button
                        type="button"
                        disabled={runningAi}
                        onClick={() => void handleRunAi(false)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg btn-helm disabled:opacity-60 cursor-pointer whitespace-nowrap"
                      >
                        {runningAi ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        {runningAi ? 'Routing...' : 'Run Free-First'}
                      </button>
                    </div>
                  </div>

                  {/* Router Outcome / Paid Approval Gate */}
                  {routerResult && routerResult.status === 'offline' && (
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {routerResult.reason}
                    </p>
                  )}

                  {routerResult && routerResult.status === 'paid_approval_required' && (
                    <div
                      role="alert"
                      className="p-3.5 bg-amber-50 border border-amber-300 rounded-lg space-y-2.5"
                    >
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-amber-900">
                            Paid Approval Required — No Paid Call Was Made
                          </p>
                          <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">
                            {routerResult.reason}
                          </p>
                          <p className="text-xs font-mono text-amber-900 mt-1.5">
                            Proposed: <strong>{routerResult.proposedModel}</strong> · Est. max:{' '}
                            <strong>${(routerResult.estimatedMaxCostUsd ?? 0).toFixed(4)}</strong>
                          </p>
                          {routerResult.budget && (
                            <p className="text-[11px] font-mono text-amber-800 mt-0.5">
                              Remaining today: ${routerResult.budget.dailyRemainingUsd.toFixed(2)} / ${routerResult.budget.maxDailyUsd.toFixed(2)} · Month: ${routerResult.budget.monthlyRemainingUsd.toFixed(2)} / ${routerResult.budget.maxMonthlyUsd.toFixed(2)}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setRouterResult(null)}
                          className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                        >
                          Keep Waiting / Cancel
                        </button>
                        <button
                          type="button"
                          disabled={runningAi}
                          onClick={() => void handleRunAi(true)}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-amber-700 hover:bg-amber-800 rounded-lg disabled:opacity-60 cursor-pointer"
                        >
                          Approve Paid Call
                        </button>
                      </div>
                    </div>
                  )}

                  {routerResult && routerResult.status === 'spend_cap_exceeded' && (
                    <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
                      <strong>Blocked by spend cap:</strong> {routerResult.reason}
                    </div>
                  )}

                  {routerResult && routerResult.status === 'error' && (
                    <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
                      {routerResult.error || 'Router request failed.'}
                    </div>
                  )}

                  {routerResult && routerResult.status === 'ok' && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900 space-y-1">
                      <p>
                        Ran on <strong>{routerResult.providerUsed}</strong> ({routerResult.modelUsed}) ·{' '}
                        <span className="font-mono">
                          {routerResult.tier === 'free'
                            ? '$0.00 (Free)'
                            : `$${(routerResult.estimatedCostUsd ?? 0).toFixed(4)} (Paid)`}
                        </span>
                      </p>
                      {routerResult.budget && (
                        <p className="text-[11px] font-mono text-emerald-800">
                          Remaining budget — Today: ${routerResult.budget.dailyRemainingUsd.toFixed(2)} · Month: ${routerResult.budget.monthlyRemainingUsd.toFixed(2)}
                        </p>
                      )}
                    </div>
                  )}

                  {routerResult?.attempts && routerResult.attempts.length > 0 && (
                    <div className="text-[11px] font-mono text-slate-600 space-y-0.5">
                      {routerResult.attempts.map((a, i) => (
                        <div key={`${a.provider}-${i}`}>
                          {i + 1}. {a.provider} ({a.outcome}){a.detail ? ` — ${a.detail}` : ''}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Quick Template + Role Variable Filler */}
              {!isLocked && templates.length > 0 && (
                <div className="p-3.5 bg-[#edf6f6]/60 border border-[#b8d8d8] rounded-xl space-y-2.5">
                  <p className="text-xs font-semibold text-[#0b5d5d]">
                    Quick-Fill Handoff from Template &amp; Role
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      value={quickTemplateId}
                      onChange={(e) => setQuickTemplateId(e.target.value)}
                      className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus-helm cursor-pointer"
                    >
                      {templates.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={quickRoleId}
                      onChange={(e) => setQuickRoleId(e.target.value)}
                      className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus-helm cursor-pointer"
                    >
                      <option value="">No role prefix</option>
                      {roles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyTemplate}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg btn-helm cursor-pointer"
                  >
                    Fill Handoff Brief
                  </button>
                </div>
              )}

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-medium text-slate-700">
                    Ready-to-Run Handoff Brief (paste into {assignedAgent ? assignedAgent.name : 'target tool'})
                  </label>
                  <button
                    type="button"
                    disabled={!handoffPrompt.trim()}
                    onClick={() => void handleCopyBrief()}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#0b5d5d] hover:text-[#094a4a] disabled:opacity-40 cursor-pointer whitespace-nowrap"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <textarea
                  rows={6}
                  value={handoffPrompt}
                  disabled={isLocked}
                  maxLength={6000}
                  onChange={(e) => setHandoffPrompt(e.target.value)}
                  placeholder="Use the template filler above or type a tight 1-turn handoff prompt..."
                  className="w-full px-3.5 py-2.5 text-xs font-mono text-slate-800 bg-slate-50 border border-slate-200 rounded-lg disabled:bg-slate-50 focus:bg-white focus-helm leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Outcome / Result Notes
                </label>
                <textarea
                  rows={4}
                  value={outputSummary}
                  disabled={isLocked}
                  maxLength={8000}
                  onChange={(e) => setOutputSummary(e.target.value)}
                  placeholder="Paste the winning output or final summary here so your devlog stays up to date."
                  className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 focus-helm leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Depends On</label>
                <select
                  value={dependsOnTaskId}
                  disabled={isLocked}
                  onChange={(e) => setDependsOnTaskId(e.target.value)}
                  className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg disabled:bg-slate-50 focus-helm cursor-pointer"
                >
                  <option value="">No dependency</option>
                  {allTasks
                    .filter((t) => t.id !== task.id)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                </select>
              </div>
            </>
          )}
        </div>

        <div className="px-4 sm:px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onDelete(task.id)}
            className="text-xs font-medium text-red-700 hover:text-red-900 cursor-pointer"
          >
            Delete Task
          </button>

          {activeTab === 'brief' && (
            <div className="flex flex-wrap items-center gap-2">
              {isLocked ? (
                <button
                  type="button"
                  onClick={() => onDuplicate(task)}
                  className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  Duplicate as Follow-Up
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => handleSave('completed')}
                    className="px-3.5 py-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 cursor-pointer whitespace-nowrap"
                  >
                    Mark Complete
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSave()}
                    className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg btn-helm cursor-pointer whitespace-nowrap"
                  >
                    Save Changes
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
