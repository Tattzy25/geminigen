import React from 'react';
import { Settings, Cpu, Sparkles, Terminal, Activity, History, ShieldCheck, Zap } from 'lucide-react';
import { WorkerConfig } from '../types';

interface HeaderProps {
  workerConfig: WorkerConfig;
  onOpenSettings: () => void;
  onToggleInspector: () => void;
  onToggleHistory: () => void;
  showInspector: boolean;
  showHistory: boolean;
  isProcessing: boolean;
  historyCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  workerConfig,
  onOpenSettings,
  onToggleInspector,
  onToggleHistory,
  showInspector,
  showHistory,
  isProcessing,
  historyCount,
}) => {
  const isDemo = !workerConfig.url || workerConfig.url === 'demo';

  return (
    <header className="sticky top-0 z-40 w-full bg-white dark:bg-neutral-950 border-b border-neutral-200 dark:border-neutral-800 px-4 py-3 sm:px-6">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Brand Title */}
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-black dark:bg-white text-white dark:text-black shadow-sm">
            <Sparkles className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-black dark:text-white">
                AURA EDIT
              </h1>
              <span className="text-[10px] font-mono uppercase tracking-widest px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 border border-neutral-300 dark:border-neutral-700">
                WORKER SHELL
              </span>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 hidden sm:block">
              Natural Language Image Editor & Generator Endpoint Shell
            </p>
          </div>
        </div>

        {/* Worker URL Connection Status Badge */}
        <div className="flex items-center gap-2 bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-full px-3 py-1.5 text-xs">
          <div className="relative flex h-2.5 w-2.5">
            {isProcessing ? (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-black dark:bg-white opacity-75"></span>
            ) : null}
            <span
              className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                isProcessing
                  ? 'bg-neutral-400 dark:bg-neutral-600'
                  : 'bg-black dark:bg-white'
              }`}
            ></span>
          </div>

          <div className="flex items-center gap-1.5 max-w-[200px] sm:max-w-[280px] truncate">
            <Cpu className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400 shrink-0" />
            <span className="font-mono text-[11px] text-neutral-700 dark:text-neutral-300 truncate">
              {isDemo ? 'Default Demo Endpoint' : workerConfig.url}
            </span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* History Toggle */}
          <button
            onClick={onToggleHistory}
            className={`theme-btn-secondary text-xs relative ${
              showHistory ? 'border-black dark:border-white font-bold' : ''
            }`}
            title="History Stack"
          >
            <History className="w-3.5 h-3.5" />
            <span className="hidden md:inline">History</span>
            {historyCount > 0 && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-black text-white dark:bg-white dark:text-black">
                {historyCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
