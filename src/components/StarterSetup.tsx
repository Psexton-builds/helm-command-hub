import { Compass } from 'lucide-react';

interface StarterSetupProps {
  onLoadStarter: () => void;
  onCreateBlank: () => void;
}

export function StarterSetup({ onLoadStarter, onCreateBlank }: StarterSetupProps) {
  return (
    <div className="max-w-xl mx-auto py-10 px-2">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 text-center space-y-5">
        <div className="w-12 h-12 mx-auto rounded-xl bg-[#edf6f6] border border-[#b8d8d8] text-[#0b5d5d] flex items-center justify-center">
          <Compass className="w-6 h-6" aria-hidden="true" />
        </div>
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900">
            Welcome to Helm
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Local-first command hub for coordinating Gemini Plus, Free Claude, Free ChatGPT, and Antigravity IDE — zero backend, zero required paid API keys.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onLoadStarter}
            className="px-5 py-2.5 text-sm font-semibold rounded-lg btn-helm cursor-pointer"
          >
            Load Starter Workspace
          </button>
          <button
            type="button"
            onClick={onCreateBlank}
            className="px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            Create Blank Project
          </button>
        </div>
      </div>
    </div>
  );
}
