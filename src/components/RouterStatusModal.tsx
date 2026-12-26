import { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import {
  loadRouterConfig,
  saveRouterConfig,
  type RouterClientConfig,
} from '../lib/routerClient';

interface RouterStatusModalProps {
  onClose: () => void;
  onSaved: (cfg: RouterClientConfig) => void;
}

export function RouterStatusModal({ onClose, onSaved }: RouterStatusModalProps) {
  const initial = loadRouterConfig();
  const [baseUrl, setBaseUrl] = useState(initial.baseUrl);
  const [bearerToken, setBearerToken] = useState(initial.bearerToken);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean: RouterClientConfig = {
      baseUrl: baseUrl.trim().replace(/\/+$/, ''),
      bearerToken: bearerToken.trim(),
    };
    saveRouterConfig(clean);
    onSaved(clean);
    onClose();
  };

  const handleClear = () => {
    const clean: RouterClientConfig = { baseUrl: '', bearerToken: '' };
    setBaseUrl('');
    setBearerToken('');
    saveRouterConfig(clean);
    onSaved(clean);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="fixed inset-0 bg-slate-900/30" onClick={onClose} aria-hidden="true" />
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-label="AI Router Settings"
        className="relative w-full max-w-lg bg-white border border-slate-200 rounded-xl overflow-hidden max-h-[92vh] flex flex-col"
      >
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#0b5d5d]" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-slate-900">
              AI Router — Free-First Gate
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close router settings"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
          <div className="p-3.5 bg-[#edf6f6] border border-[#b8d8d8] rounded-xl space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#0b5d5d] text-white">
                Free-First (Default)
              </span>
              <span className="text-[11px] font-medium text-[#0b5d5d]">
                Paid Gate: Fail-Closed
              </span>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              Tries free providers in order (<span className="font-mono">gemini-free</span> →{' '}
              <span className="font-mono">groq-free</span> →{' '}
              <span className="font-mono">openrouter-free</span>). If all fail or hit 429,
              the server stops and requires explicit click-to-approve confirmation before any
              paid call (default caps: <strong>$1.00/day</strong>, <strong>$5.00/mo</strong>).
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Optional Backend Proxy URL (leave blank for 100% offline mode)
            </label>
            <input
              type="url"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="http://localhost:8787"
              className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus-helm"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              All API keys stay strictly server-side in <span className="font-mono">process.env.*</span> — never pasted in the browser.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Optional Bearer Token (for cloud deployments with auth enabled)
            </label>
            <input
              type="password"
              value={bearerToken}
              onChange={(e) => setBearerToken(e.target.value)}
              placeholder="Leave blank if running local dev router"
              className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus-helm"
            />
          </div>
        </div>

        <div className="px-5 sm:px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleClear}
            className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            Reset to Offline Mode
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold rounded-lg btn-helm cursor-pointer"
            >
              Save Router Settings
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
