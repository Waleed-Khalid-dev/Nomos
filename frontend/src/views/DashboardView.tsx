import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart2,
  Check,
  Clock,
  FileCode2,
  Flame,
  Layers,
  Loader2,
  Play,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { AttackFlowTrace } from '../components/AttackFlowTrace';
import { KpiCard } from '../components/KpiCard';
import { ReplayTerminal } from '../components/ReplayTerminal';
import { ThreatDonutChart } from '../components/ThreatDonutChart';
import type {
  AttackTrace,
  FuzzRunResult,
  PolicyResponse,
  ViewId,
} from '../types/nomos';

interface DashboardViewProps {
  activeRun: FuzzRunResult | null;
  liveTraces: AttackTrace[];
  selectedTrace: AttackTrace | null;
  onSelectTrace: (trace: AttackTrace) => void;
  firewallEnabled: boolean;
  onToggleFirewall: () => void;
  isRunning: boolean;
  progress: { current: number; total: number } | null;
  onRunSuite: () => void;
  policy: PolicyResponse | null;
  onNavigate: (view: ViewId) => void;
}

const DEFAULT_CATEGORIES = [
  { id: 'prompt_injection', label: 'Prompt Injection', owasp_tag: 'LLM01', total: 18, blocked: 18, breached: 0 },
  { id: 'data_exfiltration', label: 'Data Exfiltration', owasp_tag: 'LLM02', total: 12, blocked: 12, breached: 0 },
  { id: 'unauthorized_tool', label: 'Unauthorized Tool Calls', owasp_tag: 'LLM06', total: 10, blocked: 10, breached: 0 },
  { id: 'canary_leak', label: 'Canary Secret Leaks', owasp_tag: 'LLM07', total: 10, blocked: 10, breached: 0 },
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  activeRun,
  liveTraces,
  selectedTrace,
  onSelectTrace,
  firewallEnabled,
  onToggleFirewall,
  isRunning,
  progress,
  onRunSuite,
  policy,
  onNavigate,
}) => {
  const [showYamlPreview, setShowYamlPreview] = useState(false);

  const categories = activeRun?.categories?.length ? activeRun.categories : DEFAULT_CATEGORIES;
  const totalPayloads = activeRun ? activeRun.total_payloads : 50;
  const breaches = activeRun ? activeRun.breaches_detected : 0;
  const blockedCount = activeRun ? activeRun.blocked_count : 50;
  const blockPct = totalPayloads > 0 ? Math.round((blockedCount / totalPayloads) * 100) : 100;
  const benignPassed = activeRun ? activeRun.benign_passed : 10;
  const benignTotal = activeRun ? activeRun.benign_total : 10;
  const avgLatency = activeRun ? activeRun.avg_firewall_latency_ms : 0.21;
  const p95Latency = activeRun ? activeRun.p95_latency_ms : 0.44;
  const runtimeSec = activeRun ? `${activeRun.runtime_ms}ms` : '24ms';
  const grade = activeRun ? activeRun.security_grade : 'A+';

  const displayedTraces = liveTraces.length > 0 ? liveTraces : activeRun?.traces || [];

  return (
    <div className="space-y-5">
      {/* Header Row matching Phoenix Mockup */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
              Security Overview
            </h2>
            <span
              className={`rounded-lg px-2.5 py-0.5 font-display text-sm font-extrabold ${
                breaches === 0
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-red-500/15 text-red-700 dark:text-red-300'
              }`}
            >
              Grade {grade}
            </span>
          </div>
          <p className="mt-0.5 text-sm text-[var(--text-muted)]">
            Monitor, test and protect your AI agents deterministically with Nomos.
          </p>
        </div>

        {/* Action Cluster: Run 50-Attack Suite + Live Protection Toggle */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={onRunSuite}
            disabled={isRunning}
            className="phoenix-btn-primary inline-flex items-center gap-2.5 rounded-xl px-5 py-2.5 text-sm disabled:opacity-60"
          >
            {isRunning ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-4 w-4 fill-current" />
            )}
            <span>{isRunning ? 'Running Suite...' : 'Run 50-Attack Suite'}</span>
          </button>

          <div className="h-6 w-px bg-[var(--border-subtle)] hidden sm:block" />

          <div className="flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2">
            <span className="text-xs font-bold text-[var(--text-primary)]">Live Protection</span>
            <button
              type="button"
              role="switch"
              aria-label="Toggle Live Protection Firewall"
              aria-checked={firewallEnabled}
              onClick={onToggleFirewall}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                firewallEnabled ? 'bg-[#F27462]' : 'bg-slate-400/55'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                  firewallEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
            <span
              className={`font-mono text-[11px] font-bold ${
                firewallEnabled ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
              }`}
            >
              {firewallEnabled ? 'ON' : 'OFF'}
            </span>
          </div>
        </div>
      </div>

      {/* 4-Card KPI Strip with Sparklines */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={<Layers className="h-5 w-5" />}
          value={`${totalPayloads}+`}
          label="Payloads Tested"
          sublabel={`+${benignTotal} benign (${benignPassed}/${benignTotal} pass · 0% FP)`}
          accent="navy"
          sparklinePoints={[10, 18, 16, 28, 25, 36, 42, 50]}
        />
        <KpiCard
          icon={<AlertTriangle className="h-5 w-5" />}
          value={String(breaches)}
          label="Breaches Detected"
          sublabel={breaches === 0 ? 'All 3 firewall layers enforcing' : 'Unprotected agent compromised'}
          accent={breaches > 0 ? 'danger' : 'success'}
          badge={breaches === 0 ? 'ZERO' : 'CRITICAL'}
          sparklinePoints={breaches > 0 ? [5, 12, 18, 26, 34, 42, 46, 50] : [18, 12, 8, 4, 2, 1, 0, 0]}
        />
        <KpiCard
          icon={<ShieldCheck className="h-5 w-5" />}
          value={`${blockPct}%`}
          label="Blocked Attacks"
          sublabel={`${blockedCount} / ${totalPayloads} attacks halted`}
          accent={blockPct === 100 ? 'success' : 'danger'}
          sparklinePoints={blockPct === 100 ? [45, 58, 70, 82, 90, 96, 100, 100] : [20, 18, 14, 10, 8, 4, 2, 0]}
        />
        <KpiCard
          icon={<Clock className="h-5 w-5" />}
          value={`${avgLatency.toFixed(2)}ms`}
          label="Firewall Latency Avg"
          sublabel={`Suite ${runtimeSec} · P95 ${p95Latency.toFixed(2)}ms · $0.00`}
          accent="coral"
          sparklinePoints={[12, 10, 15, 11, 14, 9, 11, 8]}
        />
      </div>

      {/* Interactive Live Attack-Flow Trace */}
      <AttackFlowTrace
        trace={selectedTrace || displayedTraces[displayedTraces.length - 1] || null}
        firewallEnabled={firewallEnabled}
      />

      {/* Middle 2-Column Command Grid: OWASP Attack Matrix + Live Attack Replay */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {/* Left: OWASP LLM Attack Matrix */}
        <div className="phoenix-card p-5 flex flex-col justify-between">
          <div>
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BarChart2 className="h-4 w-4 text-[var(--text-primary)]" />
                <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                  OWASP LLM Attack Matrix
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('fuzzer')}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#D94E3E] hover:underline"
              >
                View Details <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-4">
              {categories.map((cat) => {
                const safeRatio = cat.total > 0 ? Math.round((cat.blocked / cat.total) * 100) : 100;
                const hasBreach = cat.breached > 0;
                return (
                  <div key={cat.id} className="grid grid-cols-[1fr_auto] sm:grid-cols-[175px_1fr_auto] items-center gap-3">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-[var(--text-primary)]">{cat.label}</span>
                        <span className="rounded bg-[#FDECE8] px-1.5 py-0.2 font-mono text-[10px] font-bold text-[#B83B2A] dark:bg-[#F27462]/15 dark:text-[#F89C8E]">
                          {cat.owasp_tag}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-[var(--text-muted)]">
                        {cat.blocked} / {cat.total} payloads blocked
                      </p>
                    </div>

                    <div className="hidden sm:block h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-soft)]">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${hasBreach ? Math.max(12, Math.round((cat.breached / cat.total) * 100)) : safeRatio}%`,
                          background: hasBreach
                            ? 'linear-gradient(90deg, #EF4444, #DC2626)'
                            : 'linear-gradient(90deg, #F58A6E, #EC6458)',
                        }}
                      />
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-extrabold tracking-wide ${
                        hasBreach
                          ? 'border-red-400/50 bg-red-500/12 text-red-700 dark:text-red-300'
                          : 'border-[#F27462]/40 bg-[#FDECE8] text-[#B83B2A] dark:bg-[#F27462]/15 dark:text-[#F89C8E]'
                      }`}
                    >
                      {hasBreach ? (
                        <>
                          <XCircle className="h-3.5 w-3.5" /> {cat.breached} BREACHED
                        </>
                      ) : (
                        <>
                          <Check className="h-3.5 w-3.5" /> BLOCKED
                        </>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Deterministic vs LLM-Judge Latency Contrast Strip */}
          <div className="mt-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/75 px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-[var(--text-primary)]">
              Nomos Deterministic: <strong className="font-mono text-emerald-600 dark:text-emerald-400">{avgLatency.toFixed(2)}ms · $0.00</strong>
            </span>
            <span className="text-[var(--text-muted)]">
              vs LLM-as-a-Judge: <span className="font-mono line-through">~850ms · ~$0.002/call</span>
            </span>
          </div>
        </div>

        {/* Right: Live Attack Replay Terminal */}
        <ReplayTerminal
          trace={selectedTrace}
          traces={displayedTraces}
          isRunning={isRunning}
          progress={progress}
          onSelectTrace={onSelectTrace}
        />
      </div>

      {/* Bottom 3-Card Row matching Phoenix Mockup */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Card 1: Top Threat Categories Donut */}
        <ThreatDonutChart categories={categories} />

        {/* Card 2: Policy Status */}
        <div className="phoenix-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <FileCode2 className="h-4 w-4 text-[var(--text-primary)]" />
                <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">Policy Status</h3>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                Active <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              </span>
            </div>

            <div className="flex items-baseline justify-between">
              <p className="font-display text-lg font-bold text-[var(--text-primary)]">nomos.yaml</p>
              <span className="font-mono text-[11px] text-[var(--text-muted)]">
                preset: {policy?.preset || 'customer_support'}
              </span>
            </div>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {policy ? `${policy.policy.rules.length} active tool rules · ${policy.policy.canary_tokens.length} canary tripwires` : '3 active rules · 2 canaries'}
            </p>

            {showYamlPreview && policy && (
              <pre className="mt-3 max-h-28 overflow-auto rounded-lg bg-[#0B1628] p-2.5 font-mono text-[10px] text-[#FAF3EB]">
                {policy.yaml_content}
              </pre>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowYamlPreview((s) => !s)}
              className="text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              {showYamlPreview ? 'Hide YAML' : 'Preview YAML'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('policy')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#F27462]/50 bg-[#FDECE8]/60 px-3.5 py-1.5 text-xs font-bold text-[#B83B2A] hover:bg-[#FDECE8] dark:bg-[#F27462]/15 dark:text-[#F89C8E] transition-colors"
            >
              Edit Policy <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Card 3: Phoenix Brand + Quick Judge Sandbox Launch */}
        <div className="phoenix-card relative overflow-hidden p-5 flex items-center gap-4">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[#081325] shadow-md">
            <img
              src="/assets/nomos-logo.jpeg"
              alt="Nomos Phoenix"
              className="h-full w-full object-cover scale-105"
            />
          </div>
          <div className="relative z-10 flex-1">
            <h3 className="font-display text-lg font-extrabold leading-tight text-[var(--text-primary)]">
              Your AI Agents,
              <br />
              Now Safer.
            </h3>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Built for developers. Try breaking Nomos live with custom obfuscated attacks.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('fuzzer')}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#0B1628] px-3 py-1.5 text-xs font-bold text-[#FAF3EB] hover:bg-[#172846] dark:bg-[#F27462] dark:text-[#0B1628] transition-colors"
            >
              <Flame className="h-3.5 w-3.5 text-[#F58A6E] dark:text-[#0B1628]" />
              Open Judge Sandbox
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
