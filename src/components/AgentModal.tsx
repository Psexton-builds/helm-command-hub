import { useState } from 'react';
import { X } from 'lucide-react';
import { PROVIDER_LABELS } from '../lib/assets';
import type { AgentInput } from '../lib/dataService';
import { toDatetimeLocalValue } from '../lib/validation';
import type { AgentDoc, AgentProvider, AgentStatus, AgentTier, AvatarKey } from '../types';
import { AgentAvatar } from './AgentAvatar';

interface AgentModalProps {
  existing?: AgentDoc | null;
  onClose: () => void;
  onSave: (input: AgentInput) => void;
}

const AVATAR_OPTIONS: { key: AvatarKey; label: string }[] = [
  { key: 'gemini', label: 'Prism' },
  { key: 'claude', label: 'Arch' },
  { key: 'research', label: 'Lens' },
  { key: 'builder', label: 'Cubes' },
  { key: 'monogram', label: 'Initials' },
];

export function AgentModal({ existing, onClose, onSave }: AgentModalProps) {
  const [name, setName] = useState(existing?.name || '');
  const [provider, setProvider] = useState<AgentProvider>(existing?.provider || 'claude');
  const [role, setRole] = useState(existing?.role || '');
  const [tier, setTier] = useState<AgentTier>(existing?.tier || 'specialist');
  const [specialtiesText, setSpecialtiesText] = useState(existing?.specialties.join(', ') || '');
  const [status, setStatus] = useState<AgentStatus>(existing?.status || 'active');
  const [maxConcurrentTasks, setMaxConcurrentTasks] = useState(existing?.maxConcurrentTasks || 4);
  const [instructions, setInstructions] = useState(existing?.instructions || '');
  const [quotaNote, setQuotaNote] = useState(existing?.quotaNote || '');
  const [cooldownLocal, setCooldownLocal] = useState(toDatetimeLocalValue(existing?.cooldownUntil));
  const [webhookUrl, setWebhookUrl] = useState(existing?.webhookUrl || '');
  const [avatarKey, setAvatarKey] = useState<AvatarKey>(existing?.avatarKey || 'claude');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !role.trim()) {
      setError('Name and role are required.');
      return;
    }
    const specialties = specialtiesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const cooldownUntil = cooldownLocal ? new Date(cooldownLocal).toISOString() : '';
    onSave({
      name: name.trim(),
      provider,
      role: role.trim(),
      tier,
      specialties,
      status,
      maxConcurrentTasks,
      instructions: instructions.trim(),
      webhookUrl: webhookUrl.trim(),
      avatarKey,
      quotaNote: quotaNote.trim(),
      cooldownUntil,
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
        aria-label={existing ? 'Edit AI Tool' : 'Add AI Tool'}
        className="relative w-full max-w-lg bg-white border border-slate-200 rounded-xl overflow-hidden max-h-[92vh] flex flex-col"
      >
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-slate-900">
            {existing ? `Edit ${existing.name}` : 'Add AI Tool or Agent'}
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
          {error && (
            <div role="alert" className="px-3.5 py-2.5 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tool Name</label>
              <input
                type="text"
                required
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Free Claude"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus-helm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Platform</label>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value as AgentProvider)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus-helm cursor-pointer"
              >
                {(Object.keys(PROVIDER_LABELS) as AgentProvider[]).map((p) => (
                  <option key={p} value={p}>
                    {PROVIDER_LABELS[p]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Primary Role</label>
            <input
              type="text"
              required
              maxLength={80}
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="Code review and writing polish"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus-helm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Hierarchy Tier</label>
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value as AgentTier)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus-helm cursor-pointer"
              >
                <option value="commander">Commander</option>
                <option value="specialist">Specialist</option>
                <option value="worker">Worker</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AgentStatus)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus-helm cursor-pointer"
              >
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="offline">Offline</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Max Tasks</label>
              <input
                type="number"
                min={1}
                max={20}
                value={maxConcurrentTasks}
                onChange={(e) => setMaxConcurrentTasks(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus-helm"
              />
            </div>
          </div>

          {/* Cooldown / Reset Tracking */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Cooldown / Reset Date &amp; Time
              </label>
              <input
                type="datetime-local"
                value={cooldownLocal}
                onChange={(e) => setCooldownLocal(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus-helm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Quota / Reset Note
              </label>
              <input
                type="text"
                maxLength={120}
                value={quotaNote}
                onChange={(e) => setQuotaNote(e.target.value)}
                placeholder="e.g., Free cap resets every 5h"
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus-helm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Specialties (comma-separated, max 8)
            </label>
            <input
              type="text"
              value={specialtiesText}
              onChange={(e) => setSpecialtiesText(e.target.value)}
              placeholder="Code Review, Copywriting, TypeScript, QA"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus-helm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Delegation Instructions
            </label>
            <textarea
              rows={3}
              maxLength={2000}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="What does this tool do best and how should prompts be structured for it?"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus-helm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">Emblem</label>
            <div className="flex flex-wrap gap-2">
              {AVATAR_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setAvatarKey(opt.key)}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                    avatarKey === opt.key
                      ? 'border-[#0b5d5d] bg-[#edf6f6] text-[#0b5d5d]'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <AgentAvatar avatarKey={opt.key} name={name || opt.label} size="sm" />
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="px-5 sm:px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-semibold rounded-lg btn-helm cursor-pointer"
          >
            {existing ? 'Save Changes' : 'Add Tool'}
          </button>
        </div>
      </form>
    </div>
  );
}
