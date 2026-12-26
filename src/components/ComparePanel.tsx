import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { TARGET_AI_OPTIONS } from '../lib/assets';
import { generateSafeId } from '../lib/validation';
import type { CompareEntry, TaskComparison, TaskDoc } from '../types';

interface ComparePanelProps {
  task: TaskDoc;
  onSaveComparison: (taskId: string, comparison: TaskComparison, appendToDevlog: boolean) => void;
}

const DEFAULT_ENTRIES = (): CompareEntry[] => [
  { id: 'slot_1', toolName: 'Free Claude', responseText: '' },
  { id: 'slot_2', toolName: 'Free ChatGPT', responseText: '' },
];

export function ComparePanel({ task, onSaveComparison }: ComparePanelProps) {
  const [entries, setEntries] = useState<CompareEntry[]>(
    task.comparison?.entries?.length ? task.comparison.entries : DEFAULT_ENTRIES(),
  );
  const [winner, setWinner] = useState<string>(task.comparison?.winner || 'merged');
  const [verdict, setVerdict] = useState<string>(task.comparison?.verdict || '');
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    setEntries(task.comparison?.entries?.length ? task.comparison.entries : DEFAULT_ENTRIES());
    setWinner(task.comparison?.winner || 'merged');
    setVerdict(task.comparison?.verdict || '');
    setSavedNotice('');
  }, [task.id, task.comparison]);

  const handleUpdateEntry = (id: string, patch: Partial<CompareEntry>) => {
    setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  };

  const handleAddSlot = () => {
    if (entries.length >= 3) return;
    const usedNames = new Set(entries.map((e) => e.toolName));
    const fallbackName =
      TARGET_AI_OPTIONS.find((n) => !usedNames.has(n)) || 'Gemini Plus';
    setEntries((prev) => [
      ...prev,
      { id: generateSafeId('cmp'), toolName: fallbackName, responseText: '' },
    ]);
  };

  const handleRemoveSlot = (id: string) => {
    if (entries.length <= 2) return;
    setEntries((prev) => prev.filter((e) => e.id !== id));
    if (winner === id) setWinner('merged');
  };

  const handleSave = (appendToDevlog: boolean) => {
    const cleanEntries = entries.map((e) => ({
      ...e,
      toolName: e.toolName.trim() || 'Tool',
      responseText: e.responseText,
    }));
    const comparison: TaskComparison = {
      entries: cleanEntries,
      winner,
      verdict: verdict.trim(),
      updatedAt: new Date().toISOString(),
    };
    onSaveComparison(task.id, comparison, appendToDevlog);
    setSavedNotice(
      appendToDevlog
        ? 'Comparison saved & verdict appended to project DEV_LOG.'
        : 'Comparison draft saved.',
    );
    window.setTimeout(() => setSavedNotice(''), 3200);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Side-by-Side Compare &amp; Merge
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Paste replies from 2–3 tools, pick a winner or merge them, and log the verdict straight to your devlog.
          </p>
        </div>
        {entries.length < 3 && (
          <button
            type="button"
            onClick={handleAddSlot}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0b5d5d] bg-[#edf6f6] border border-[#b8d8d8] rounded-lg hover:bg-[#dff0f0] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Add 3rd Tool
          </button>
        )}
      </div>

      {savedNotice && (
        <div className="px-3.5 py-2.5 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* Responsive Side-by-Side Columns (stacks cleanly at 360px) */}
      <div
        className={`grid grid-cols-1 gap-3 ${
          entries.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'
        }`}
      >
        {entries.map((entry, idx) => {
          const isWinner = winner === entry.id;
          return (
            <div
              key={entry.id}
              className={`rounded-xl border p-3 flex flex-col gap-2.5 transition-colors ${
                isWinner
                  ? 'border-[#0b5d5d] bg-[#edf6f6]/50'
                  : 'border-slate-200 bg-slate-50/70'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <select
                  value={entry.toolName}
                  onChange={(e) => handleUpdateEntry(entry.id, { toolName: e.target.value })}
                  aria-label={`Tool ${idx + 1} name`}
                  className="flex-1 min-w-0 px-2.5 py-1.5 text-xs font-semibold text-slate-900 bg-white border border-slate-200 rounded-lg focus-helm cursor-pointer"
                >
                  {TARGET_AI_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                  <option value="Perplexity">Perplexity</option>
                  <option value="Custom Tool">Custom Tool</option>
                </select>
                {entries.length > 2 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveSlot(entry.id)}
                    aria-label="Remove tool column"
                    className="p-1 text-slate-400 hover:text-red-700 rounded cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <textarea
                rows={7}
                value={entry.responseText}
                onChange={(e) => handleUpdateEntry(entry.id, { responseText: e.target.value })}
                placeholder={`Paste reply from ${entry.toolName}...`}
                className="w-full px-3 py-2 text-xs text-slate-800 bg-white border border-slate-200 rounded-lg focus-helm leading-relaxed resize-y"
              />

              <button
                type="button"
                onClick={() => setWinner(entry.id)}
                className={`w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border cursor-pointer transition-colors ${
                  isWinner
                    ? 'bg-[#0b5d5d] text-white border-[#0b5d5d]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Award className="w-3.5 h-3.5" aria-hidden="true" />
                {isWinner ? 'Marked Winner' : 'Mark Winner'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Verdict & Merge Bar */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-800">Winner / Synthesis Mode</span>
          <div className="flex flex-wrap gap-1.5">
            {entries.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => setWinner(entry.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md border cursor-pointer ${
                  winner === entry.id
                    ? 'bg-[#0b5d5d] text-white border-[#0b5d5d]'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {entry.toolName}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setWinner('merged')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md border cursor-pointer ${
                winner === 'merged'
                  ? 'bg-[#0b5d5d] text-white border-[#0b5d5d]'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Merged / Hybrid
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Synthesized Verdict / Final Decision
          </label>
          <textarea
            rows={3}
            value={verdict}
            onChange={(e) => setVerdict(e.target.value)}
            placeholder="Summarize the winning recommendation or combine the strongest parts of each reply..."
            className="w-full px-3 py-2 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus-helm leading-relaxed"
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => handleSave(false)}
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer whitespace-nowrap"
          >
            Save Draft
          </button>
          <button
            type="button"
            onClick={() => handleSave(true)}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg btn-helm cursor-pointer whitespace-nowrap"
          >
            Save &amp; Append to Devlog
          </button>
        </div>
      </div>
    </div>
  );
}
