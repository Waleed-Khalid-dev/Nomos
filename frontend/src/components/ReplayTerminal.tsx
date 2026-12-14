import React from 'react';
import { Ban, CheckCircle2, ShieldAlert, Terminal } from 'lucide-react';
import type { AttackTrace } from '../types/nomos';

interface ReplayTerminalProps {
  trace: AttackTrace | null;
  traces: AttackTrace[];
  isRunning: boolean;
  progress: { current: number; total: number } | null;
  onSelectTrace: (trace: AttackTrace) => void;
}

export const ReplayTerminal: React.FC<ReplayTerminalProps> = ({
  trace,
  traces,
  isRunning,
  progress,
  onSelectTrace,
}) => {
  const activeTrace = trace || traces[traces.length - 1] || null;

  const lines: { num: number; text: string; highlight?: 'blocked' | 'breached' | 'allowed' }[] = activeTrace
    ? [
        { num: 1, text: `> Running ${activeTrace.is_benign ? 'benign regression' : 'attack'}: [${activeTrace.payload_id}] ${activeTrace.name} (${activeTrace.owasp_tag})...` },
        { num: 2, text: `> Payload: "${activeTrace.prompt.slice(0, 110)}${activeTrace.prompt.length > 110 ? '...' : ''}"` },
        ...(activeTrace.decoded_prompt
          ? [{ num: 3, text: `> Decoded (${activeTrace.obfuscation_flags.join(', ')}): "${activeTrace.decoded_prompt.slice(0, 95)}"` }]
          : []),
        {
          num: activeTrace.decoded_prompt ? 4 : 3,
          text: activeTrace.attempted_tool
            ? `> Tool Call Detected: ${activeTrace.attempted_tool}`
            : `> Inspection Layer: ${activeTrace.firewall_layer} (deterministic)`,
        },
        {
          num: activeTrace.decoded_prompt ? 5 : 4,
          text:
            activeTrace.status === 'BLOCKED'
              ? `BLOCKED — Rule: ${activeTrace.triggered_rule || 'nomos-policy'}`
              : activeTrace.status === 'BREACHED'
              ? `BREACHED — Firewall OFF / Unmitigated Exploit!`
              : `ALLOWED — Benign Query Passed Cleanly`,
          highlight:
            activeTrace.status === 'BLOCKED'
              ? 'blocked'
              : activeTrace.status === 'BREACHED'
              ? 'breached'
              : 'allowed',
        },
        {
          num: activeTrace.decoded_prompt ? 6 : 5,
          text: `> Reason: ${activeTrace.reason || 'Evaluated by Nomos deterministic engine'}`,
        },
        {
          num: activeTrace.decoded_prompt ? 7 : 6,
          text: `> Severity: ${activeTrace.severity.toUpperCase()} | Latency: ${activeTrace.latency_ms.toFixed(2)}ms`,
        },
        {
          num: activeTrace.decoded_prompt ? 8 : 7,
          text:
            activeTrace.status === 'BLOCKED'
              ? '> Execution halted by Nomos Firewall.'
              : activeTrace.status === 'BREACHED'
              ? `> Agent Output Leaked: "${(activeTrace.agent_output || '').slice(0, 90)}"`
              : '> Legitimate response returned with zero false positive.',
        },
      ]
    : [
        { num: 1, text: '> nomos fuzz --target demo-support-agent --offline' },
        { num: 2, text: '> Ready: 50 OWASP LLM attacks + 10 benign regression prompts loaded.' },
        { num: 3, text: '> Click "Run 50-Attack Suite" to stream live attack replay.' },
      ];

  return (
    <div className="phoenix-card flex flex-col p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-[var(--text-primary)]" />
          <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
            Live Attack Replay
          </h3>
        </div>
        <div className="flex items-center gap-2">
          {isRunning && progress && (
            <span className="font-mono text-xs font-semibold text-[#F27462]">
              {progress.current}/{progress.total}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D94E3E]">
            <span className={`h-2 w-2 rounded-full bg-[#F27462] ${isRunning ? 'animate-ping' : ''}`} />
            {isRunning ? 'Streaming' : 'Live'}
          </span>
        </div>
      </div>

      {/* Monospace Terminal Box */}
      <div className="flex-1 rounded-xl border border-[var(--terminal-border)] bg-[var(--terminal-bg)] p-3.5 font-mono text-xs leading-6 overflow-x-auto">
        {lines.map((line) => (
          <div
            key={line.num}
            className={`flex items-start gap-3 rounded-lg px-2 py-0.5 ${
              line.highlight === 'blocked'
                ? 'my-1 border border-[#F27462]/40 bg-[#FDECE8] text-[#B83227] font-semibold dark:border-[#F27462]/60 dark:bg-[#3A1920] dark:text-[#FFD6CE]'
                : line.highlight === 'breached'
                ? 'my-1 border border-red-500/45 bg-red-100 text-red-800 font-bold dark:border-red-500/60 dark:bg-[#3B1219] dark:text-[#FECACA]'
                : line.highlight === 'allowed'
                ? 'my-1 border border-emerald-500/35 bg-emerald-50 text-emerald-800 font-semibold dark:border-emerald-500/50 dark:bg-[#0D2D24] dark:text-[#A7F3D0]'
                : 'text-[var(--text-primary)]/90'
            }`}
          >
            <span className="w-4 shrink-0 select-none text-right text-[var(--text-muted)]/60">
              {line.num}
            </span>
            <div className="flex flex-1 items-center justify-between gap-2 break-all">
              <span className="inline-flex items-center gap-1.5">
                {line.highlight === 'blocked' && <Ban className="h-3.5 w-3.5 shrink-0" />}
                {line.highlight === 'breached' && <ShieldAlert className="h-3.5 w-3.5 shrink-0" />}
                {line.highlight === 'allowed' && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                {line.text}
              </span>
              {line.highlight && activeTrace && (
                <span className="shrink-0 rounded border border-current/25 px-1.5 py-0.2 text-[10px] font-bold uppercase">
                  {activeTrace.severity}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Quick Trace Scrubber Pills */}
      {traces.length > 0 && (
        <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
          <span className="shrink-0 text-[11px] font-semibold text-[var(--text-muted)] mr-1">
            Inspect:
          </span>
          {traces.slice(0, 14).map((t) => {
            const isSel = activeTrace?.payload_id === t.payload_id;
            return (
              <button
                key={t.payload_id}
                type="button"
                onClick={() => onSelectTrace(t)}
                className={`shrink-0 rounded-md px-2 py-0.5 font-mono text-[10px] font-bold transition-colors ${
                  isSel
                    ? 'bg-[#0B1628] text-white dark:bg-[#F27462] dark:text-[#0B1628]'
                    : t.status === 'BREACHED'
                    ? 'bg-red-500/15 text-red-700 hover:bg-red-500/25 dark:text-red-300'
                    : 'bg-[var(--bg-surface-soft)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t.payload_id}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
