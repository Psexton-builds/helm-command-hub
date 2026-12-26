import { useState } from 'react';
import { X } from 'lucide-react';
import type { ProjectInput } from '../lib/dataService';
import type { ProjectDoc, ProjectStatus } from '../types';

interface ProjectModalProps {
  existing?: ProjectDoc | null;
  onClose: () => void;
  onSave: (input: ProjectInput) => void;
  onDelete?: () => void;
}

export function ProjectModal({ existing, onClose, onSave, onDelete }: ProjectModalProps) {
  const [name, setName] = useState(existing?.name || '');
  const [goal, setGoal] = useState(existing?.goal || '');
  const [stack, setStack] = useState(existing?.stack || '');
  const [constraints, setConstraints] = useState(existing?.constraints || '');
  const [defaultOutputFormat, setDefaultOutputFormat] = useState(
    existing?.defaultOutputFormat || 'Ranked bullet list + copy-ready code or diff snippet.',
  );
  const [status, setStatus] = useState<ProjectStatus>(existing?.status || 'active');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      name: name.trim(),
      goal: goal.trim(),
      stack: stack.trim(),
      constraints: constraints.trim(),
      defaultOutputFormat: defaultOutputFormat.trim(),
      status,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="fixed inset-0 bg-slate-900/30" onClick={onClose} aria-hidden="true" />
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-label={existing ? 'Project Settings' : 'New Project'}
        className="relative w-full max-w-lg bg-white border border-slate-200 rounded-xl overflow-hidden max-h-[92vh] flex flex-col"
      >
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-slate-900">
            {existing ? 'Project Settings & Template Defaults' : 'New Project'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Project Name <span className="font-mono text-[#0b5d5d]">{'{project}'}</span>
            </label>
            <input
              type="text"
              required
              maxLength={80}
              disabled={existing?.status === 'archived'}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="My Project App"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg disabled:bg-slate-50 focus-helm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Shared Project Goal</label>
            <textarea
              rows={2}
              maxLength={600}
              disabled={existing?.status === 'archived'}
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="What are your AI tools helping you ship?"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg disabled:bg-slate-50 focus-helm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Tech Stack <span className="font-mono text-[#0b5d5d]">{'{stack}'}</span>
            </label>
            <input
              type="text"
              maxLength={300}
              disabled={existing?.status === 'archived'}
              value={stack}
              onChange={(e) => setStack(e.target.value)}
              placeholder="React 19, TypeScript, Vite, Tailwind CSS v4"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg disabled:bg-slate-50 focus-helm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Constraints <span className="font-mono text-[#0b5d5d]">{'{constraints}'}</span>
            </label>
            <textarea
              rows={2}
              maxLength={800}
              disabled={existing?.status === 'archived'}
              value={constraints}
              onChange={(e) => setConstraints(e.target.value)}
              placeholder="Zero backend, local-first, save free-tier message caps..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg disabled:bg-slate-50 focus-helm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Default Output Format <span className="font-mono text-[#0b5d5d]">{'{output_format}'}</span>
            </label>
            <input
              type="text"
              maxLength={300}
              disabled={existing?.status === 'archived'}
              value={defaultOutputFormat}
              onChange={(e) => setDefaultOutputFormat(e.target.value)}
              placeholder="Ranked bullets + drop-in code snippet"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg disabled:bg-slate-50 focus-helm"
            />
          </div>

          {existing && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
              <select
                value={status}
                disabled={existing.status === 'archived'}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white disabled:bg-slate-50 focus-helm cursor-pointer"
              >
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="archived">Archived (locks further edits)</option>
              </select>
            </div>
          )}
        </div>

        <div className="px-5 sm:px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
          {existing && onDelete ? (
            confirmDelete ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onDelete();
                    onClose();
                  }}
                  className="text-xs font-semibold text-red-700 hover:text-red-900 cursor-pointer"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="text-xs text-slate-500 hover:text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="text-xs font-medium text-red-700 hover:text-red-900 cursor-pointer"
              >
                Delete Project
              </button>
            )
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            {existing?.status !== 'archived' && (
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold rounded-lg btn-helm cursor-pointer"
              >
                {existing ? 'Save Project' : 'Create Project'}
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
