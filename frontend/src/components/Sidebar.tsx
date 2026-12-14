import React from 'react';
import {
  Activity,
  BarChart3,
  Code2,
  ExternalLink,
  Home,
  Settings,
  Shield,
  ShieldCheck,
  X,
  Zap,
} from 'lucide-react';
import type { ViewId } from '../types/nomos';

interface SidebarProps {
  activeView: ViewId;
  onNavigate: (view: ViewId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: ViewId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'fuzzer', label: 'Fuzzer Suite', icon: Zap },
  { id: 'policy', label: 'Policy Guardrails', icon: Shield },
  { id: 'logs', label: 'Attack Logs', icon: BarChart3 },
  { id: 'cicd', label: 'CI/CD Integration', icon: Code2 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onNavigate,
  mobileOpen,
  onCloseMobile,
}) => {
  const sidebarContent = (
    <aside className="relative flex h-full w-64 flex-col overflow-hidden bg-[#0B1628] text-[#FAF3EB] select-none">
      {/* Top Phoenix Emblem & Brand */}
      <div className="relative z-10 flex flex-col items-center px-5 pt-6 pb-5 border-b border-white/10">
        {mobileOpen && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="absolute right-3 top-3 rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        )}
        <div className="relative mb-3 flex h-24 w-24 items-center justify-center rounded-2xl overflow-hidden ring-1 ring-[#F27462]/30 shadow-lg bg-[#081325]">
          <img
            src="/assets/nomos-logo.jpeg"
            alt="Nomos Phoenix Emblem"
            className="h-full w-full object-cover scale-105"
          />
        </div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-white">Nomos</h1>
        <p className="mt-0.5 text-center text-[11px] italic tracking-wide text-slate-300/85 leading-snug">
          Codified Law for
          <br />
          Autonomous AI Agents
        </p>
      </div>

      {/* Navigation Tabs */}
      <nav className="relative z-10 flex-1 space-y-1.5 px-3.5 py-5 overflow-y-auto">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                onNavigate(id);
                onCloseMobile();
              }}
              className={`group flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-150 ${
                active
                  ? 'phoenix-nav-active'
                  : 'text-slate-200/85 hover:bg-white/8 hover:text-white'
              }`}
            >
              <Icon
                className={`h-[18px] w-[18px] shrink-0 transition-transform ${
                  active ? 'text-[#0B1628]' : 'text-slate-400 group-hover:text-[#F58A6E]'
                }`}
              />
              <span>{label}</span>
              {id === 'dashboard' && !active && (
                <Activity className="ml-auto h-3.5 w-3.5 text-slate-500 opacity-0 group-hover:opacity-100" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Open Source Card */}
      <div className="relative z-10 px-4 pb-6">
        <div className="rounded-xl border border-white/10 bg-[#0F1E36]/90 p-3.5 backdrop-blur-sm">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F27462]/15 text-[#F27462]">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-white leading-snug">
                Security. Deterministic.
                <br />
                Open Source.
              </p>
              <a
                href="https://github.com/Waleed-Khalid-dev/Nomos"
                target="_blank"
                rel="noreferrer"
                className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#F58A6E] hover:text-[#FBA98F] transition-colors"
              >
                View on GitHub <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Signature Bottom-Left Phoenix Wave Accent */}
      <svg
        viewBox="0 0 260 110"
        className="pointer-events-none absolute bottom-0 left-0 w-full opacity-90"
        aria-hidden="true"
      >
        <path
          d="M0,110 L0,45 C42,68 92,76 156,110 Z"
          fill="#F27462"
          fillOpacity="0.22"
        />
        <path
          d="M0,110 L0,64 C55,82 104,90 142,110 Z"
          fill="#F58A6E"
          fillOpacity="0.55"
        />
        <path
          d="M0,110 L0,84 C38,94 76,101 112,110 Z"
          fill="#FAF0E1"
          fillOpacity="0.88"
        />
      </svg>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <div className="hidden lg:block lg:shrink-0 h-full">{sidebarContent}</div>

      {/* Mobile / tablet slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full shadow-2xl">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
