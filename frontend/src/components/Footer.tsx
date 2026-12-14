import React from 'react';
import { Heart, WifiOff } from 'lucide-react';

interface FooterProps {
  offlineMode: boolean;
  runsCount: number;
}

export const Footer: React.FC<FooterProps> = ({ offlineMode, runsCount }) => {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-2.5 text-xs text-[var(--text-muted)]">
      <div className="flex items-center gap-4">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Nomos v1.0.0
        </span>
        <span className="hidden sm:inline text-[var(--border-subtle)]">|</span>
        <span className="inline-flex items-center gap-1.5">
          <WifiOff className="h-3.5 w-3.5 text-[#F27462]" />
          {offlineMode ? 'Zero External Network · Offline Mode' : 'Hybrid Cloud Adapter Enabled'}
        </span>
        <span className="hidden md:inline text-[var(--border-subtle)]">|</span>
        <span className="hidden md:inline font-mono text-[11px]">
          SQLite Audit Store ({runsCount} {runsCount === 1 ? 'run' : 'runs'})
        </span>
      </div>

      <div className="flex items-center gap-3">
        <span className="font-semibold text-[var(--text-primary)]">
          Team XOF · AWS × IEEE HACKDAY 2026
        </span>
        <span className="hidden sm:inline text-[var(--border-subtle)]">|</span>
        <span className="hidden sm:inline-flex items-center gap-1">
          <Heart className="h-3.5 w-3.5 fill-[#F27462] text-[#F27462]" />
          Built for Safer AI
        </span>
      </div>
    </footer>
  );
};
