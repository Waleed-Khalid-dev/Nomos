import React from 'react';
import { ChevronDown, Cloud, Menu, Moon, Search, Sun, WifiOff } from 'lucide-react';

interface TopBarProps {
  offlineMode: boolean;
  target: string;
  onChangeTarget: (t: string) => void;
  darkMode: boolean;
  onToggleDark: () => void;
  onOpenSearch: () => void;
  onOpenMobileMenu: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  offlineMode,
  target,
  onChangeTarget,
  darkMode,
  onToggleDark,
  onOpenSearch,
  onOpenMobileMenu,
}) => {
  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 px-4 sm:px-6 backdrop-blur-md">
      {/* Left: Mobile Drawer Button + Search Bar */}
      <div className="flex flex-1 items-center gap-3 max-w-xl">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="rounded-xl border border-[var(--border-subtle)] p-2 text-[var(--text-primary)] hover:bg-[var(--bg-surface-soft)] lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={onOpenSearch}
          className="flex w-full items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 px-3.5 py-2 text-left text-sm text-[var(--text-muted)] hover:border-[#F27462]/50 transition-colors"
        >
          <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
          <span className="truncate flex-1">Search payloads, policies, or logs...</span>
          <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--text-muted)]">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Right: Target Switcher, Offline Mode Pill, Theme Toggle, Profile Badge */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        <div className="relative hidden md:flex items-center shrink-0">
          <select
            aria-label="Select Target Agent Adapter"
            value={target}
            onChange={(e) => onChangeTarget(e.target.value)}
            className="h-9 appearance-none whitespace-nowrap rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pl-3 pr-8 text-xs font-semibold text-[var(--text-primary)] focus:border-[#F27462] focus:outline-none cursor-pointer"
          >
            <option value="demo-support-agent">demo-support-agent</option>
            <option value="gemini">Google Gemini (Live)</option>
            <option value="bedrock">Amazon Bedrock</option>
            <option value="openai">OpenAI-Compatible</option>
            <option value="ollama">Local Ollama</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
        </div>

        <div
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${
            offlineMode
              ? 'border-[#F27462]/30 bg-[#FDECE8] text-[#B83B2A] dark:bg-[#F27462]/15 dark:text-[#F89C8E]'
              : 'border-emerald-500/30 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              offlineMode ? 'bg-[#F27462]' : 'bg-emerald-500 animate-pulse'
            }`}
          />
          {offlineMode ? (
            <>
              <WifiOff className="h-3.5 w-3.5 hidden sm:inline" />
              <span>Offline Mode</span>
            </>
          ) : (
            <>
              <Cloud className="h-3.5 w-3.5 hidden sm:inline" />
              <span>Live Adapter</span>
            </>
          )}
        </div>

        <div className="h-5 w-px bg-[var(--border-subtle)] hidden sm:block" />

        <button
          type="button"
          onClick={onToggleDark}
          title={darkMode ? 'Switch to Phoenix Cream Light Theme' : 'Switch to Phoenix Midnight Dark Theme'}
          aria-label="Toggle color theme"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[#F27462]/60 transition-colors"
        >
          {darkMode ? <Sun className="h-4 w-4 text-[#F58A6E]" /> : <Moon className="h-4 w-4 text-[#0B1628]" />}
        </button>

        <div
          title="Team XOF — Waleed Khalid & Nafees Aftab"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0B1628] text-xs font-bold text-[#FAF3EB] ring-2 ring-[#F27462]/30 dark:bg-[#F27462] dark:text-[#0B1628]"
        >
          N
        </div>
      </div>
    </header>
  );
};
