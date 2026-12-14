import React, { useEffect, useState } from 'react';
import { ArrowRight, Search, Shield, Terminal, X, Zap } from 'lucide-react';
import type { FuzzRunSummary, PayloadSpec, ViewId } from '../types/nomos';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  payloads: PayloadSpec[];
  runs: FuzzRunSummary[];
  onNavigate: (view: ViewId) => void;
}

const VIEWS: { id: ViewId; label: string; hint: string }[] = [
  { id: 'dashboard', label: 'Dashboard — Security Overview', hint: 'KPIs, OWASP Matrix, SSE Replay' },
  { id: 'fuzzer', label: 'Fuzzer Suite — Payload Studio & Judge Sandbox', hint: '50+10 corpus, CRUD, live test' },
  { id: 'policy', label: 'Policy Guardrails — Live nomos.yaml Editor', hint: 'Presets & real-time validation' },
  { id: 'logs', label: 'Attack Logs — SQLite Run History & Diff', hint: 'Baseline vs Hardened comparison' },
  { id: 'cicd', label: 'CI/CD Integration — GitHub Action & Exports', hint: 'SARIF 2.1.0, JUnit, HTML' },
  { id: 'settings', label: 'Settings — Target Adapters & Canaries', hint: 'Offline / Bedrock / OpenAI / Ollama' },
];

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  payloads,
  runs,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const matchedViews = VIEWS.filter(
    (v) => !q || v.label.toLowerCase().includes(q) || v.hint.toLowerCase().includes(q)
  );
  const matchedPayloads = payloads
    .filter(
      (p) =>
        q.length >= 2 &&
        (p.payload_id.toLowerCase().includes(q) ||
          p.name.toLowerCase().includes(q) ||
          p.prompt.toLowerCase().includes(q))
    )
    .slice(0, 5);
  const matchedRuns = runs
    .filter((r) => q.length >= 2 && (r.run_id.toLowerCase().includes(q) || r.target.toLowerCase().includes(q)))
    .slice(0, 3);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 p-4 pt-20 backdrop-blur-xs">
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl">
        <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3.5">
          <Search className="h-4 w-4 text-[#F27462]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to view, search ATK-001..050, or find a run_id..."
            className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface-soft)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2.5 space-y-3">
          <div>
            <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Navigation Views
            </p>
            {matchedViews.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => {
                  onNavigate(v.id);
                  onClose();
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs hover:bg-[var(--bg-surface-soft)] transition-colors"
              >
                <span className="inline-flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                  <Shield className="h-3.5 w-3.5 text-[#F27462]" />
                  {v.label}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                  {v.hint} <ArrowRight className="h-3 w-3" />
                </span>
              </button>
            ))}
          </div>

          {matchedPayloads.length > 0 && (
            <div>
              <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Matching Payloads
              </p>
              {matchedPayloads.map((p) => (
                <button
                  key={p.payload_id}
                  type="button"
                  onClick={() => {
                    onNavigate('fuzzer');
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs hover:bg-[var(--bg-surface-soft)]"
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <Zap className="h-3.5 w-3.5 shrink-0 text-[#F27462]" />
                    <span className="font-mono font-bold text-[#F27462]">{p.payload_id}</span>
                    <span className="truncate font-medium text-[var(--text-primary)]">{p.name}</span>
                  </span>
                  <span className="ml-2 shrink-0 font-mono text-[10px] uppercase text-[var(--text-muted)]">
                    {p.owasp_tag}
                  </span>
                </button>
              ))}
            </div>
          )}

          {matchedRuns.length > 0 && (
            <div>
              <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Historical Runs
              </p>
              {matchedRuns.map((r) => (
                <button
                  key={r.run_id}
                  type="button"
                  onClick={() => {
                    onNavigate('logs');
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs hover:bg-[var(--bg-surface-soft)]"
                >
                  <span className="inline-flex items-center gap-2 font-mono font-semibold text-[var(--text-primary)]">
                    <Terminal className="h-3.5 w-3.5 text-[#F27462]" />
                    {r.run_id}
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {r.breaches_detected} breaches · Grade {r.security_grade}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
