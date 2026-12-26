import { useMemo, useState } from 'react';
import { Check, Copy, Plus, Sparkles } from 'lucide-react';
import { TARGET_AI_BADGE_STYLES, TARGET_AI_OPTIONS } from '../lib/assets';
import { buildTemplateVars, renderPromptTemplate } from '../lib/dataService';
import type {
  AgentDoc,
  ProjectDoc,
  PromptTemplate,
  SpecialistRole,
  TargetAI,
} from '../types';

interface CommandConsoleProps {
  project: ProjectDoc;
  agents: AgentDoc[];
  roles: SpecialistRole[];
  templates: PromptTemplate[];
  onCreateTaskFromCommand: (params: {
    title: string;
    description: string;
    handoffPrompt: string;
    targetAI: TargetAI;
    roleName: string;
  }) => void;
  onOpenTemplates: () => void;
}

const QUICK_PROMPTS = [
  'Break down our next milestone into 3 focused subtasks across Gemini Plus, Free Claude, and Antigravity IDE',
  'Audit our latest feature for edge cases, security risks, and mobile layout issues (360px–390px)',
  'Polish our documentation and release summary into a crisp, copy-ready draft',
];

export function CommandConsole({
  project,
  agents,
  roles,
  templates,
  onCreateTaskFromCommand,
  onOpenTemplates,
}: CommandConsoleProps) {
  const [command, setCommand] = useState('');
  const [selectedRoleId, setSelectedRoleId] = useState(roles[0]?.id || '');
  const [selectedTemplateId, setSelectedTemplateId] = useState(templates[0]?.id || '');
  const [targetAI, setTargetAI] = useState<TargetAI>('Gemini Plus');
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState('');

  const activeRole = useMemo(
    () => roles.find((r) => r.id === selectedRoleId) || null,
    [roles, selectedRoleId],
  );
  const activeTemplate = useMemo(
    () => templates.find((t) => t.id === selectedTemplateId) || null,
    [templates, selectedTemplateId],
  );

  const generatedPrompt = useMemo(() => {
    const taskText = command.trim();
    if (!taskText) return '';
    const vars = buildTemplateVars({
      project,
      overrides: { task: taskText },
    });
    if (activeTemplate) {
      return renderPromptTemplate(activeTemplate, vars, activeRole);
    }
    return renderPromptTemplate(
      'Project: {project}\nStack: {stack}\nTask: {task}\nConstraints: {constraints}\nOutput format: {output_format}',
      vars,
      activeRole,
    );
  }, [command, project, activeTemplate, activeRole]);

  const handleCopy = async () => {
    if (!generatedPrompt) return;
    await navigator.clipboard.writeText(generatedPrompt);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleQueueTask = () => {
    const text = command.trim();
    if (!text) return;
    onCreateTaskFromCommand({
      title: text.slice(0, 90),
      description: text,
      handoffPrompt: generatedPrompt,
      targetAI,
      roleName: activeRole?.name || 'General',
    });
    setNotice(`Queued "${text.slice(0, 50)}" for ${targetAI} and logged to DEV_LOG.`);
    setCommand('');
    window.setTimeout(() => setNotice(''), 3200);
  };

  return (
    <section
      aria-label="Local Handoff Console"
      className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-base sm:text-lg font-semibold text-slate-900">
            1-Turn Handoff Console
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Local-first prompt router — zero API key required. Pair a saved role &amp; template to build a quota-saving brief in seconds.
          </p>
        </div>
        <span className="text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
          {agents.filter((a) => a.status === 'active').length} active tools
        </span>
      </div>

      {/* Role, Template & Target Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Specialist Role
          </label>
          <select
            value={selectedRoleId}
            onChange={(e) => {
              const id = e.target.value;
              setSelectedRoleId(id);
              const found = roles.find((r) => r.id === id);
              if (found) setTargetAI(found.defaultTargetAI);
            }}
            className="w-full px-3 py-2 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus-helm cursor-pointer"
          >
            <option value="">No role prefix</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Prompt Template
          </label>
          <select
            value={selectedTemplateId}
            onChange={(e) => setSelectedTemplateId(e.target.value)}
            className="w-full px-3 py-2 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus-helm cursor-pointer"
          >
            <option value="">Simple brief</option>
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Target AI Tool
          </label>
          <select
            value={targetAI}
            onChange={(e) => setTargetAI(e.target.value as TargetAI)}
            className="w-full px-3 py-2 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus-helm cursor-pointer"
          >
            {TARGET_AI_OPTIONS.map((ai) => (
              <option key={ai} value={ai}>
                {ai}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Command Input */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="text"
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          maxLength={1200}
          placeholder="Describe the subtask you want to hand off in 1 clean turn..."
          aria-label="Subtask for handoff prompt"
          className="flex-1 min-w-0 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus-helm transition-colors"
        />
        <button
          type="button"
          disabled={!command.trim() || project.status === 'archived'}
          onClick={handleQueueTask}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold rounded-lg btn-helm disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Queue Task
        </button>
      </div>

      {/* Quick Starters */}
      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            disabled={project.status === 'archived'}
            onClick={() => setCommand(suggestion)}
            className="text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-md transition-colors cursor-pointer disabled:opacity-50 text-left"
          >
            {suggestion}
          </button>
        ))}
      </div>

      {notice && (
        <div className="px-3.5 py-2.5 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between gap-2">
          <span>{notice}</span>
        </div>
      )}

      {/* Instant Preview */}
      {generatedPrompt && (
        <div className="border border-[#b8d8d8] bg-[#edf6f6]/50 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0b5d5d]">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Ready-to-Copy Handoff
              </span>
              <span
                className={`text-[11px] font-medium px-2 py-0.5 rounded-md border ${TARGET_AI_BADGE_STYLES[targetAI]}`}
              >
                {targetAI}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenTemplates}
                className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer whitespace-nowrap"
              >
                Open Full Builder
              </button>
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg btn-helm cursor-pointer whitespace-nowrap"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy Prompt'}
              </button>
            </div>
          </div>
          <pre className="p-3 text-xs font-mono text-slate-800 bg-white border border-slate-200 rounded-lg whitespace-pre-wrap break-words leading-relaxed max-h-56 overflow-y-auto">
            {generatedPrompt}
          </pre>
        </div>
      )}
    </section>
  );
}
