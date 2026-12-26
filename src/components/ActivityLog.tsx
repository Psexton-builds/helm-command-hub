import { useState } from 'react';
import { Download, Plus } from 'lucide-react';
import { formatRelativeTime } from '../lib/validation';
import type { CommandLogDoc, LogEntryType } from '../types';

interface ActivityLogProps {
  logs: CommandLogDoc[];
  onExportDevLog: () => void;
  onAddNote: (title: string, summary: string) => void;
}

const TYPE_STYLES: Record<LogEntryType, { label: string; cls: string }> = {
  command: { label: 'Handoff', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  compare: { label: 'Compare', cls: 'bg-teal-50 text-[#0b5d5d] border-teal-200' },
  manual: { label: 'Note', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  milestone: { label: 'Milestone', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
};

export function ActivityLog({ logs, onExportDevLog, onAddNote }: ActivityLogProps) {
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddNote(title.trim(), summary.trim());
    setTitle('');
    setSummary('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Project DEV_LOG &amp; Decisions
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Every handoff, side-by-side compare verdict, and milestone note in one exportable log.
          </p>
        </div>
        <button
          type="button"
          onClick={onExportDevLog}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg btn-helm cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          Export DEV_LOG.md
        </button>
      </div>

      {/* Quick Manual Entry */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <input
            type="text"
            value={title}
            maxLength={140}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Log headline (e.g., Switched auth to localStorage)"
            className="sm:col-span-2 px-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-lg focus-helm"
          />
          <button
            type="submit"
            disabled={!title.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0b5d5d] bg-[#edf6f6] border border-[#b8d8d8] rounded-lg hover:bg-[#dff0f0] disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Add Entry
          </button>
        </div>
        <textarea
          rows={2}
          value={summary}
          maxLength={2000}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="Optional details, trade-offs, or next steps..."
          className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus-helm"
        />
      </form>

      {logs.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <h3 className="font-display text-base font-semibold text-slate-900">
            No devlog entries yet
          </h3>
          <p className="mt-1.5 text-sm text-slate-600">
            Add a note above, queue a handoff brief, or save a side-by-side comparison verdict.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {logs.map((log) => {
            const style = TYPE_STYLES[log.entryType] || TYPE_STYLES.command;
            return (
              <article key={log.id} className="p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span
                      className={`text-[11px] font-medium px-2 py-0.5 rounded border whitespace-nowrap ${style.cls}`}
                    >
                      {style.label}
                    </span>
                    <h3 className="text-sm font-semibold text-slate-900 break-words">
                      {log.commandText}
                    </h3>
                  </div>
                  <span className="font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap">
                    {formatRelativeTime(log.createdAt)}
                  </span>
                </div>
                {log.taskTitle && (
                  <p className="mt-1.5 text-xs font-medium text-[#0b5d5d]">
                    Task: {log.taskTitle}
                  </p>
                )}
                {log.summary && (
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">
                    {log.summary}
                  </p>
                )}
                <p className="mt-2.5 text-xs text-slate-400 font-mono tabular-nums">
                  {log.modelUsed}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
