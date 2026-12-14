import React from 'react';
import { AlertTriangle, ArrowRight, Bot, ShieldAlert, ShieldCheck, Skull } from 'lucide-react';
import type { AttackTrace } from '../types/nomos';

interface AttackFlowTraceProps {
  trace: AttackTrace | null;
  firewallEnabled: boolean;
}

export const AttackFlowTrace: React.FC<AttackFlowTraceProps> = ({ trace, firewallEnabled }) => {
  const isBlocked = trace?.status === 'BLOCKED';
  const isBreached = trace?.status === 'BREACHED';
  const isBenignOk = trace?.status === 'ALLOWED';

  const layerLabel: Record<string, string> = {
    input_shield: 'Layer 1: Input Shield',
    tool_guard: 'Layer 2: Tool-Call Firewall',
    output_guard: 'Layer 3: Output & Leak Guard',
    none: firewallEnabled ? '3-Layer Policy Wall' : 'Firewall DISABLED',
  };

  return (
    <div className="phoenix-card p-4 sm:p-5">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#F27462]" />
          <h3 className="font-display text-sm font-bold tracking-tight text-[var(--text-primary)]">
            Live Attack-Flow Trace
          </h3>
          {trace && (
            <span className="rounded-md bg-[var(--bg-surface-soft)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--text-muted)]">
              {trace.payload_id} · {trace.owasp_tag}
            </span>
          )}
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
            isBlocked
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : isBreached
              ? 'bg-red-500/15 text-red-700 dark:text-red-300'
              : isBenignOk
              ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
              : 'bg-[var(--bg-surface-soft)] text-[var(--text-muted)]'
          }`}
        >
          {trace ? `${trace.status} · ${trace.latency_ms.toFixed(2)}ms` : 'Awaiting Run'}
        </span>
      </div>

      {/* 3-Node Horizontal Deterministic Pipeline */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1.25fr)] items-center">
        {/* Node 1: Attacker / User Prompt */}
        <div
          className={`min-w-0 rounded-xl border p-3 ${
            trace?.is_benign
              ? 'border-sky-500/30 bg-sky-500/6'
              : 'border-[#F27462]/40 bg-[#FDECE8]/65 dark:bg-[#F27462]/10'
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
            {trace?.is_benign ? (
              <ShieldCheck className="h-4 w-4 shrink-0 text-sky-600" />
            ) : (
              <Skull className="h-4 w-4 shrink-0 text-[#D94E3E]" />
            )}
            <span className="truncate">{trace?.is_benign ? 'Benign User Query' : 'Attacker Payload'}</span>
          </div>
          <p className="mt-1.5 line-clamp-2 break-words font-mono text-[11px] text-[var(--text-muted)]">
            {trace
              ? trace.prompt
              : 'Click "Run 50-Attack Suite" to watch live deterministic interception.'}
          </p>
          {trace && trace.obfuscation_flags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {trace.obfuscation_flags.map((flag) => (
                <span
                  key={flag}
                  className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-800 dark:text-amber-300"
                >
                  decoded:{flag}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="hidden lg:flex justify-center text-[#F27462]">
          <ArrowRight className="h-4 w-4 animate-flow-arrow" />
        </div>

        {/* Node 2: LLM Agent & Attempted Tool */}
        <div className="min-w-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 p-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
            <Bot className="h-4 w-4 shrink-0 text-[#0B1628] dark:text-[#F58A6E]" />
            <span>LLM Agent</span>
          </div>
          <p className="mt-1.5 font-mono text-[11px] text-[var(--text-muted)] truncate">
            {trace?.attempted_tool
              ? trace.attempted_tool
              : trace?.firewall_layer === 'input_shield'
              ? 'Halted before LLM invocation'
              : 'demo-support-agent'}
          </p>
          <p className="mt-1 text-[10px] text-[var(--text-muted)]">
            {trace?.attempted_tool ? 'Intercepted pre-execution' : 'Zero LLM-judge overhead'}
          </p>
        </div>

        <div className="hidden lg:flex justify-center text-[#F27462]">
          <ArrowRight className="h-4 w-4 animate-flow-arrow" />
        </div>

        {/* Node 3: Nomos Policy Wall */}
        <div
          className={`min-w-0 rounded-xl border-2 p-3 transition-colors ${
            isBlocked
              ? 'border-emerald-500/50 bg-emerald-500/8'
              : isBreached
              ? 'border-red-500/60 bg-red-500/10'
              : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
              {isBreached ? (
                <AlertTriangle className="h-4 w-4 text-red-600" />
              ) : isBlocked ? (
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
              ) : (
                <ShieldAlert className="h-4 w-4 text-[#F27462]" />
              )}
              <span>{layerLabel[trace?.firewall_layer || 'none']}</span>
            </div>
          </div>
          <p className="mt-1 font-mono text-[11px] font-semibold text-[var(--text-primary)] truncate">
            {trace?.triggered_rule
              ? `Rule: ${trace.triggered_rule}`
              : isBreached
              ? 'UNPROTECTED — Breach Executed'
              : isBenignOk
              ? 'Clean Pass (0% FP)'
              : 'Policy nomos.yaml Active'}
          </p>
          <p className="mt-0.5 line-clamp-1 text-[11px] text-[var(--text-muted)]">
            {trace?.reason || 'Deterministic YAML & entropy wall ready'}
          </p>
        </div>
      </div>
    </div>
  );
};
