import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Edit3, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { TARGET_AI_BADGE_STYLES, TARGET_AI_OPTIONS } from '../lib/assets';
import {
  buildTemplateVars,
  renderPromptTemplate,
  type TemplateInput,
} from '../lib/dataService';
import type {
  ProjectDoc,
  PromptTemplate,
  SpecialistRole,
  TargetAI,
  TaskDoc,
} from '../types';

interface TemplateLibraryProps {
  project: ProjectDoc | null;
  tasks: TaskDoc[];
  roles: SpecialistRole[];
  templates: PromptTemplate[];
  initialRoleId?: string;
  onCreateTemplate: (input: TemplateInput) => void;
  onUpdateTemplate: (templateId: string, input: TemplateInput) => void;
  onDeleteTemplate: (templateId: string) => void;
  onResetPresets: () => void;
  onSendPromptToNewTask: (prompt: string, title: string, targetAI: TargetAI) => void;
}

const VARIABLE_TOKENS = [
  '{project}',
  '{stack}',
  '{task}',
  '{constraints}',
  '{output_format}',
];

export function TemplateLibrary({
  project,
  tasks,
  roles,
  templates,
  initialRoleId = '',
  onCreateTemplate,
  onUpdateTemplate,
  onDeleteTemplate,
  onResetPresets,
  onSendPromptToNewTask,
}: TemplateLibraryProps) {
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(templates[0]?.id || '');
  const [selectedRoleId, setSelectedRoleId] = useState<string>(initialRoleId);
  const [selectedTaskId, setSelectedTaskId] = useState<string>(tasks[0]?.id || '');
  const [customTaskText, setCustomTaskText] = useState('');
  const [customConstraints, setCustomConstraints] = useState('');
  const [customOutputFormat, setCustomOutputFormat] = useState('');
  const [copied, setCopied] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<PromptTemplate | null>(null);
  const [tplName, setTplName] = useState('');
  const [tplCategory, setTplCategory] = useState('Engineering');
  const [tplDesc, setTplDesc] = useState('');
  const [tplTargetAI, setTplTargetAI] = useState<TargetAI>('Free Claude');
  const [tplRoleId, setTplRoleId] = useState('');
  const [tplBody, setTplBody] = useState(
    'Project: {project}\nStack: {stack}\nTask: {task}\nConstraints: {constraints}\n\nOutput format: {output_format}',
  );

  useEffect(() => {
    if (initialRoleId) {
      setSelectedRoleId(initialRoleId);
      const match = templates.find((t) => t.roleId === initialRoleId);
      if (match) setSelectedTemplateId(match.id);
    }
  }, [initialRoleId, templates]);

  useEffect(() => {
    if (!selectedTemplateId && templates.length > 0) {
      setSelectedTemplateId(templates[0].id);
    } else if (selectedTemplateId && !templates.some((t) => t.id === selectedTemplateId)) {
      setSelectedTemplateId(templates[0]?.id || '');
    }
  }, [templates, selectedTemplateId]);

  const activeTemplate = useMemo(
    () => templates.find((t) => t.id === selectedTemplateId) || templates[0] || null,
    [templates, selectedTemplateId],
  );

  const activeRole = useMemo(
    () => (selectedRoleId ? roles.find((r) => r.id === selectedRoleId) || null : null),
    [roles, selectedRoleId],
  );

  const activeTask = useMemo(
    () => (selectedTaskId ? tasks.find((t) => t.id === selectedTaskId) || null : null),
    [tasks, selectedTaskId],
  );

  const vars = useMemo(
    () =>
      buildTemplateVars({
        project,
        task: activeTask,
        overrides: {
          task: customTaskText.trim() || undefined,
          constraints: customConstraints.trim() || undefined,
          output_format: customOutputFormat.trim() || undefined,
        },
      }),
    [project, activeTask, customTaskText, customConstraints, customOutputFormat],
  );

  const renderedPrompt = useMemo(() => {
    if (!activeTemplate) return '';
    return renderPromptTemplate(activeTemplate, vars, activeRole);
  }, [activeTemplate, vars, activeRole]);

  const handleCopyPrompt = async () => {
    if (!renderedPrompt.trim()) return;
    await navigator.clipboard.writeText(renderedPrompt);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const openNewForm = () => {
    setEditingTemplate(null);
    setTplName('');
    setTplCategory('Engineering');
    setTplDesc('');
    setTplTargetAI('Free Claude');
    setTplRoleId('');
    setTplBody(
      'Project: {project}\nStack: {stack}\nTask: {task}\nConstraints: {constraints}\n\nProvide a tight 1-turn response.\nOutput format: {output_format}',
    );
    setFormOpen(true);
  };

  const openEditForm = (tpl: PromptTemplate) => {
    setEditingTemplate(tpl);
    setTplName(tpl.name);
    setTplCategory(tpl.category);
    setTplDesc(tpl.description);
    setTplTargetAI(tpl.targetAI);
    setTplRoleId(tpl.roleId || '');
    setTplBody(tpl.body);
    setFormOpen(true);
  };

  const handleSaveTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tplName.trim() || !tplBody.trim()) return;
    const input: TemplateInput = {
      name: tplName.trim(),
      category: tplCategory.trim() || 'General',
      description: tplDesc.trim(),
      targetAI: tplTargetAI,
      roleId: tplRoleId || undefined,
      body: tplBody.trim(),
    };
    if (editingTemplate) {
      onUpdateTemplate(editingTemplate.id, input);
    } else {
      onCreateTemplate(input);
    }
    setFormOpen(false);
    setEditingTemplate(null);
  };

  const insertToken = (token: string) => {
    setTplBody((prev) => `${prev}${prev.endsWith(' ') || prev.endsWith('\n') || !prev ? '' : ' '}${token}`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Prompt Template Library
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 max-w-2xl">
            Auto-fills <span className="font-mono text-[#0b5d5d]">{'{project}'}</span>,{' '}
            <span className="font-mono text-[#0b5d5d]">{'{stack}'}</span>,{' '}
            <span className="font-mono text-[#0b5d5d]">{'{task}'}</span>,{' '}
            <span className="font-mono text-[#0b5d5d]">{'{constraints}'}</span>, and{' '}
            <span className="font-mono text-[#0b5d5d]">{'{output_format}'}</span> into tight 1-turn handoff prompts.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onResetPresets}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Restore Presets
          </button>
          <button
            type="button"
            onClick={openNewForm}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg btn-helm cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            New Template
          </button>
        </div>
      </div>

      {/* Add / Edit Template Modal-Card */}
      {formOpen && (
        <form
          onSubmit={handleSaveTemplate}
          className="bg-white border border-[#b8d8d8] rounded-xl p-5 space-y-4 shadow-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              {editingTemplate ? `Edit Template: ${editingTemplate.name}` : 'Create Prompt Template'}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Close template form"
              className="p-1 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Template Name</label>
              <input
                type="text"
                required
                maxLength={80}
                value={tplName}
                onChange={(e) => setTplName(e.target.value)}
                placeholder="e.g., 1-Turn SQL Migration Check"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus-helm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <input
                type="text"
                maxLength={40}
                value={tplCategory}
                onChange={(e) => setTplCategory(e.target.value)}
                placeholder="Engineering"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus-helm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Default Target AI</label>
              <select
                value={tplTargetAI}
                onChange={(e) => setTplTargetAI(e.target.value as TargetAI)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus-helm cursor-pointer"
              >
                {TARGET_AI_OPTIONS.map((ai) => (
                  <option key={ai} value={ai}>
                    {ai}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Optional Linked Role
              </label>
              <select
                value={tplRoleId}
                onChange={(e) => setTplRoleId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus-helm cursor-pointer"
              >
                <option value="">None</option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <input
              type="text"
              maxLength={240}
              value={tplDesc}
              onChange={(e) => setTplDesc(e.target.value)}
              placeholder="Short summary of when to use this template"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus-helm"
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label className="text-xs font-medium text-slate-700">Template Body</label>
              <div className="flex flex-wrap gap-1.5">
                {VARIABLE_TOKENS.map((token) => (
                  <button
                    key={token}
                    type="button"
                    onClick={() => insertToken(token)}
                    className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#edf6f6] text-[#0b5d5d] border border-[#b8d8d8] hover:bg-[#dff0f0] cursor-pointer"
                  >
                    +{token}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              rows={6}
              required
              maxLength={5000}
              value={tplBody}
              onChange={(e) => setTplBody(e.target.value)}
              className="w-full px-3 py-2.5 text-xs font-mono border border-slate-200 rounded-lg focus-helm leading-relaxed"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold rounded-lg btn-helm cursor-pointer"
            >
              {editingTemplate ? 'Save Template Changes' : 'Save Template'}
            </button>
          </div>
        </form>
      )}

      {/* Split Layout: Picker + Live Builder */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Template List */}
        <div className="lg:col-span-5 space-y-2.5">
          {templates.map((tpl) => {
            const selected = activeTemplate?.id === tpl.id;
            return (
              <div
                key={tpl.id}
                onClick={() => {
                  setSelectedTemplateId(tpl.id);
                  if (tpl.roleId && !initialRoleId) {
                    setSelectedRoleId(tpl.roleId);
                  }
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedTemplateId(tpl.id);
                  }
                }}
                className={`p-4 rounded-xl border transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#edf6f6] border-[#0b5d5d]'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                      {tpl.category}
                    </p>
                    <h3 className="font-display text-sm font-semibold text-slate-900 mt-0.5">
                      {tpl.name}
                    </h3>
                  </div>
                  <span
                    className={`text-[11px] font-medium px-2 py-0.5 rounded-md border whitespace-nowrap shrink-0 ${TARGET_AI_BADGE_STYLES[tpl.targetAI]}`}
                  >
                    {tpl.targetAI}
                  </span>
                </div>
                {tpl.description && (
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    {tpl.description}
                  </p>
                )}
                <div className="mt-3 pt-2.5 border-t border-slate-200/70 flex items-center gap-3 text-xs font-medium">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openEditForm(tpl);
                    }}
                    className="inline-flex items-center gap-1 text-[#0b5d5d] hover:text-[#094a4a] cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteTemplate(tpl.id);
                    }}
                    className="inline-flex items-center gap-1 text-red-700 hover:text-red-900 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Live Variable Filler & Preview */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900">
                {activeTemplate ? activeTemplate.name : 'Select a Template'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Auto-filled from <span className="font-medium text-slate-700">{project?.name || 'No active project'}</span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!renderedPrompt}
                onClick={() => void handleCopyPrompt()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg btn-helm disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied!' : 'Copy 1-Turn Prompt'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Prepend Specialist Role
              </label>
              <select
                value={selectedRoleId}
                onChange={(e) => setSelectedRoleId(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus-helm cursor-pointer"
              >
                <option value="">No role prefix</option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.defaultTargetAI})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Pull {'{task}'} from Active Board
              </label>
              <select
                value={selectedTaskId}
                onChange={(e) => setSelectedTaskId(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus-helm cursor-pointer"
              >
                <option value="">Custom task text below</option>
                {tasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Override <span className="font-mono text-[#0b5d5d]">{'{task}'}</span> (optional)
              </label>
              <textarea
                rows={2}
                value={customTaskText}
                onChange={(e) => setCustomTaskText(e.target.value)}
                placeholder={activeTask ? `Using task: ${activeTask.title}` : 'Describe the exact subtask or paste a snippet...'}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus-helm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Override <span className="font-mono text-[#0b5d5d]">{'{constraints}'}</span>
              </label>
              <input
                type="text"
                value={customConstraints}
                onChange={(e) => setCustomConstraints(e.target.value)}
                placeholder={project?.constraints || 'Keep it concise, 1-turn...'}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus-helm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Override <span className="font-mono text-[#0b5d5d]">{'{output_format}'}</span>
              </label>
              <input
                type="text"
                value={customOutputFormat}
                onChange={(e) => setCustomOutputFormat(e.target.value)}
                placeholder={project?.defaultOutputFormat || 'Bullet list + patch snippet'}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus-helm"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Rendered 1-Turn Handoff Prompt
              </label>
              <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                {renderedPrompt.length} chars
              </span>
            </div>
            <pre className="w-full p-3.5 text-xs font-mono text-slate-800 bg-slate-50 border border-slate-200 rounded-lg whitespace-pre-wrap break-words leading-relaxed max-h-80 overflow-y-auto">
              {renderedPrompt || 'Select or create a template to preview.'}
            </pre>
          </div>

          {activeTemplate && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
              <span className="text-xs text-slate-500">
                Recommended target:{' '}
                <strong className="text-slate-800">
                  {activeRole?.defaultTargetAI || activeTemplate.targetAI}
                </strong>
              </span>
              <button
                type="button"
                onClick={() =>
                  onSendPromptToNewTask(
                    renderedPrompt,
                    activeTask ? `Follow-up: ${activeTask.title}` : activeTemplate.name,
                    activeRole?.defaultTargetAI || activeTemplate.targetAI,
                  )
                }
                className="px-3 py-1.5 text-xs font-medium text-[#0b5d5d] bg-[#edf6f6] border border-[#b8d8d8] rounded-lg hover:bg-[#dff0f0] cursor-pointer whitespace-nowrap"
              >
                Save as New Task Card
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
