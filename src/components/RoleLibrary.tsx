import { useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Edit3,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { TARGET_AI_BADGE_STYLES, TARGET_AI_OPTIONS } from '../lib/assets';
import type { RoleInput } from '../lib/dataService';
import type { SpecialistRole, TargetAI } from '../types';

interface RoleLibraryProps {
  roles: SpecialistRole[];
  onCreateRole: (input: RoleInput) => void;
  onUpdateRole: (roleId: string, input: RoleInput) => void;
  onDeleteRole: (roleId: string) => void;
  onResetPresets: () => void;
  onUseInTemplates: (roleId: string) => void;
}

export function RoleLibrary({
  roles,
  onCreateRole,
  onUpdateRole,
  onDeleteRole,
  onResetPresets,
  onUseInTemplates,
}: RoleLibraryProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<SpecialistRole | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('');
  const [defaultTargetAI, setDefaultTargetAI] = useState<TargetAI>('Free Claude');
  const [tagsText, setTagsText] = useState('');
  const [filterTarget, setFilterTarget] = useState<'all' | TargetAI>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const openNewForm = () => {
    setEditingRole(null);
    setName('');
    setDescription('');
    setInstructions('');
    setDefaultTargetAI('Free Claude');
    setTagsText('');
    setFormOpen(true);
  };

  const openEditForm = (role: SpecialistRole) => {
    setEditingRole(role);
    setName(role.name);
    setDescription(role.description);
    setInstructions(role.instructions);
    setDefaultTargetAI(role.defaultTargetAI);
    setTagsText(role.tags.join(', '));
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !instructions.trim()) return;
    const input: RoleInput = {
      name: name.trim(),
      description: description.trim(),
      instructions: instructions.trim(),
      defaultTargetAI,
      tags: tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 6),
    };
    if (editingRole) {
      onUpdateRole(editingRole.id, input);
    } else {
      onCreateRole(input);
    }
    setFormOpen(false);
    setEditingRole(null);
  };

  const handleCopy = async (role: SpecialistRole) => {
    const text = `Role: ${role.name}\n${role.instructions}`;
    await navigator.clipboard.writeText(text);
    setCopiedId(role.id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  const visibleRoles =
    filterTarget === 'all'
      ? roles
      : roles.filter((r) => r.defaultTargetAI === filterTarget);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Saved Specialist Roles
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 max-w-2xl">
            Reusable Poe-style persona instructions paired with a default AI tool so every handoff stays focused and quota-safe.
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
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg btn-helm transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            New Role
          </button>
        </div>
      </div>

      {/* Target AI Filter Chips */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFilterTarget('all')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer transition-colors ${
            filterTarget === 'all'
              ? 'bg-[#0b5d5d] text-white border-[#0b5d5d]'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
          }`}
        >
          All Tools ({roles.length})
        </button>
        {TARGET_AI_OPTIONS.map((ai) => {
          const count = roles.filter((r) => r.defaultTargetAI === ai).length;
          return (
            <button
              key={ai}
              type="button"
              onClick={() => setFilterTarget(ai)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer transition-colors ${
                filterTarget === ai
                  ? 'bg-[#0b5d5d] text-white border-[#0b5d5d]'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {ai} ({count})
            </button>
          );
        })}
      </div>

      {/* Inline New / Edit Role Form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#b8d8d8] rounded-xl p-5 space-y-4 shadow-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              {editingRole ? `Edit Role: ${editingRole.name}` : 'Create Specialist Role'}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Close role form"
              className="p-1 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Role Name</label>
              <input
                type="text"
                required
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Accessibility Auditor"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus-helm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Default Target AI</label>
              <select
                value={defaultTargetAI}
                onChange={(e) => setDefaultTargetAI(e.target.value as TargetAI)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus-helm cursor-pointer"
              >
                {TARGET_AI_OPTIONS.map((ai) => (
                  <option key={ai} value={ai}>
                    {ai}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Short Description</label>
            <input
              type="text"
              maxLength={240}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="When should you reach for this role?"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus-helm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Reusable System Instructions
            </label>
            <textarea
              rows={4}
              required
              maxLength={3000}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Define tone, priorities, constraints, and expected output format..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus-helm leading-relaxed"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Tags (comma-separated)
            </label>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="QA, Accessibility, Mobile"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus-helm"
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
              {editingRole ? 'Save Role Changes' : 'Save Role'}
            </button>
          </div>
        </form>
      )}

      {/* Roles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleRoles.map((role) => (
          <article
            key={role.id}
            className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-[#b8d8d8] transition-colors"
          >
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    {role.name}
                  </h3>
                  {role.description && (
                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                      {role.description}
                    </p>
                  )}
                </div>
                <span
                  className={`text-[11px] font-medium px-2 py-0.5 rounded-md border whitespace-nowrap shrink-0 ${TARGET_AI_BADGE_STYLES[role.defaultTargetAI]}`}
                >
                  {role.defaultTargetAI}
                </span>
              </div>

              <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 text-xs font-mono text-slate-700 leading-relaxed whitespace-pre-wrap max-h-36 overflow-y-auto">
                {role.instructions}
              </div>

              {role.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {role.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[11px] text-slate-600 bg-slate-100 px-2 py-0.5 rounded"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
              <div className="flex items-center gap-3 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => void handleCopy(role)}
                  className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  {copiedId === role.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => openEditForm(role)}
                  className="inline-flex items-center gap-1 text-[#0b5d5d] hover:text-[#094a4a] cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteRole(role.id)}
                  className="inline-flex items-center gap-1 text-red-700 hover:text-red-900 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>
              <button
                type="button"
                onClick={() => onUseInTemplates(role.id)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0b5d5d] hover:text-[#094a4a] cursor-pointer whitespace-nowrap"
              >
                Use in Template
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
