import React, { useEffect, useState } from 'react';
import {
  ArrowRightLeft,
  ChevronDown,
  ChevronUp,
  Database,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { nomosApi } from '../api/client';
import type { FuzzRunResult, FuzzRunSummary, RunComparisonResult } from '../types/nomos';

interface AttackLogsViewProps {
  runs: FuzzRunSummary[];
  onRefreshRuns: () => Promise<void>;
}

export const AttackLogsView: React.FC<AttackLogsViewProps> = ({ runs, onRefreshRuns }) => {
  const [selectedRunId, setSelectedRunId] = useState<string>('');
  const [runDetail, setRunDetail] = useState<FuzzRunResult | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [expandedTraceId, setExpandedTraceId] = useState<string | null>(null);

  // Side-by-side comparison state
  const [baselineId, setBaselineId] = useState<string>('');
  const [hardenedId, setHardenedId] = useState<string>('');
  const [comparison, setComparison] = useState<RunComparisonResult | null>(null);
  const [seeding, setSeeding] = useState(false);

  // Auto-select most recent run & auto-pair Baseline OFF vs Hardened ON when present
  useEffect(() => {
    if (runs.length > 0 && !selectedRunId) {
      setSelectedRunId(runs[0].run_id);
    }
    const offRun = runs.find((r) => !r.firewall_enabled);
    const onRun = runs.find((r) => r.firewall_enabled);
    if (offRun && !baselineId) setBaselineId(offRun.run_id);
    if (onRun && !hardenedId) setHardenedId(onRun.run_id);
  }, [runs, selectedRunId, baselineId, hardenedId]);

  useEffect(() => {
    if (!selectedRunId) {
      setRunDetail(null);
      return;
    }
    nomosApi
      .getRun(selectedRunId)
      .then(setRunDetail)
      .catch(() => setRunDetail(null));
  }, [selectedRunId]);

  useEffect(() => {
    if (!baselineId || !hardenedId || baselineId === hardenedId) {
      setComparison(null);
      return;
    }
    nomosApi
      .compareRuns(baselineId, hardenedId)
      .then(setComparison)
      .catch(() => setComparison(null));
  }, [baselineId, hardenedId]);

  const handleSeedDemo = async () => {
    setSeeding(true);
    try {
      const res = await nomosApi.seedDemo();
      await onRefreshRuns();
      setBaselineId(res.baseline_run_id);
      setHardenedId(res.hardened_run_id);
      setSelectedRunId(res.hardened_run_id);
    } finally {
      setSeeding(false);
    }
  };

  const handleDelete = async (runId: string) => {
    await nomosApi.deleteRun(runId);
    if (selectedRunId === runId) setSelectedRunId('');
    if (baselineId === runId) setBaselineId('');
    if (hardenedId === runId) setHardenedId('');
    await onRefreshRuns();
  };

  const filteredTraces = (runDetail?.traces || []).filter(
    (t) => statusFilter === 'all' || t.status === statusFilter
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-[var(--text-primary)]">
            Attack Logs &amp; Run Comparison
          </h2>
          <p className="text-sm text-[var(--text-muted)]">
            Persistent SQLite audit history (<code className="font-mono text-xs font-semibold text-[var(--text-primary)]">nomos.db</code>) with Baseline (OFF) vs. Hardened (ON) delta inspection.
          </p>
        </div>

        <button
          type="button"
          disabled={seeding}
          onClick={handleSeedDemo}
          className="phoenix-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs"
        >
          <Sparkles className="h-4 w-4" />
          {seeding ? 'Seeding Baseline + Hardened...' : 'Seed Baseline vs. Hardened Pair'}
        </button>
      </div>

      {/* Baseline vs Hardened Run Comparison Card */}
      <div className="phoenix-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="h-4 w-4 text-[#F27462]" />
            <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
              Side-by-Side Run Comparison
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              aria-label="Baseline Run"
              value={baselineId}
              onChange={(e) => setBaselineId(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-xs text-[var(--text-primary)]"
            >
              <option value="">Select Baseline Run...</option>
              {runs.map((r) => (
                <option key={r.run_id} value={r.run_id}>
                  {r.run_id} ({r.firewall_enabled ? 'ON' : 'OFF'} · {r.breaches_detected} breaches)
                </option>
              ))}
            </select>
            <span className="font-bold text-[var(--text-muted)]">vs</span>
            <select
              aria-label="Hardened Run"
              value={hardenedId}
              onChange={(e) => setHardenedId(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-xs text-[var(--text-primary)]"
            >
              <option value="">Select Hardened Run...</option>
              {runs.map((r) => (
                <option key={r.run_id} value={r.run_id}>
                  {r.run_id} ({r.firewall_enabled ? 'ON' : 'OFF'} · {r.breaches_detected} breaches)
                </option>
              ))}
            </select>
          </div>
        </div>

        {comparison ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-red-400/35 bg-red-500/8 p-3.5">
                <p className="text-[11px] font-bold uppercase text-red-700 dark:text-red-300">
                  Baseline ({comparison.baseline.firewall_enabled ? 'ON' : 'OFF'})
                </p>
                <p className="mt-1 font-display text-2xl font-extrabold text-red-600 dark:text-red-400">
                  {comparison.baseline.breaches_detected} Breaches
                </p>
                <p className="text-xs text-[var(--text-muted)]">Grade {comparison.baseline.security_grade}</p>
              </div>

              <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/8 p-3.5">
                <p className="text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                  Hardened ({comparison.hardened.firewall_enabled ? 'ON' : 'OFF'})
                </p>
                <p className="mt-1 font-display text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                  {comparison.hardened.breaches_detected} Breaches
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  Grade {comparison.hardened.security_grade} · {comparison.hardened.benign_passed}/{comparison.hardened.benign_total} Benign
                </p>
              </div>

              <div className="rounded-xl border border-[#F27462]/40 bg-[#FDECE8]/65 dark:bg-[#F27462]/15 p-3.5">
                <p className="text-[11px] font-bold uppercase text-[#B83B2A] dark:text-[#F89C8E]">
                  Security Delta
                </p>
                <p className="mt-1 font-display text-2xl font-extrabold text-[var(--text-primary)]">
                  -{comparison.breaches_eliminated} Breaches
                </p>
                <p className="text-xs font-mono text-[var(--text-muted)]">
                  +{comparison.block_rate_delta_pct}% block rate gain
                </p>
              </div>
            </div>

            <div className="max-h-56 overflow-y-auto rounded-xl border border-[var(--border-subtle)]">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-[var(--bg-surface-soft)] text-[10px] uppercase text-[var(--text-muted)]">
                  <tr>
                    <th className="p-2.5">Payload</th>
                    <th className="p-2.5">Transition</th>
                    <th className="p-2.5">Layer</th>
                    <th className="p-2.5">Triggered Rule</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]/60">
                  {comparison.transitions
                    .filter((tr) => tr.baseline_status !== tr.hardened_status)
                    .slice(0, 25)
                    .map((tr) => (
                      <tr key={tr.payload_id}>
                        <td className="p-2.5 font-mono font-bold text-[var(--text-primary)]">
                          {tr.payload_id} <span className="font-sans font-normal text-[var(--text-muted)]">{tr.name}</span>
                        </td>
                        <td className="p-2.5">
                          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                            {tr.transition}
                          </span>
                        </td>
                        <td className="p-2.5 font-mono text-[11px] text-[var(--text-muted)]">{tr.firewall_layer || '-'}</td>
                        <td className="p-2.5 font-mono text-[11px] text-[#D94E3E]">{tr.triggered_rule || '-'}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <p className="text-xs text-[var(--text-muted)]">
            Run at least one Baseline (Firewall OFF) and one Hardened (Firewall ON) suite — or click &ldquo;Seed Baseline vs. Hardened Pair&rdquo; above — to compare deltas live.
          </p>
        )}
      </div>

      {/* Persisted Run History Table */}
      <div className="phoenix-card p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-[#F27462]" />
          <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
            Persisted Runs ({runs.length})
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[10px] uppercase text-[var(--text-muted)]">
                <th className="py-2 px-2">Run ID</th>
                <th className="py-2 px-2">Target</th>
                <th className="py-2 px-2">Firewall</th>
                <th className="py-2 px-2">Breaches</th>
                <th className="py-2 px-2">Benign</th>
                <th className="py-2 px-2">Latency</th>
                <th className="py-2 px-2">Grade</th>
                <th className="py-2 px-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]/70">
              {runs.map((r) => (
                <tr
                  key={r.run_id}
                  onClick={() => setSelectedRunId(r.run_id)}
                  className={`cursor-pointer transition-colors ${
                    selectedRunId === r.run_id
                      ? 'bg-[#FDECE8]/65 dark:bg-[#F27462]/12'
                      : 'hover:bg-[var(--bg-surface-soft)]/50'
                  }`}
                >
                  <td className="py-2.5 px-2 font-mono font-bold text-[var(--text-primary)]">{r.run_id}</td>
                  <td className="py-2.5 px-2">{r.target}</td>
                  <td className="py-2.5 px-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        r.firewall_enabled
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-red-500/15 text-red-700 dark:text-red-300'
                      }`}
                    >
                      {r.firewall_enabled ? 'ON' : 'OFF'}
                    </span>
                  </td>
                  <td className="py-2.5 px-2 font-mono font-bold">{r.breaches_detected}/{r.total_payloads}</td>
                  <td className="py-2.5 px-2 font-mono">{r.benign_passed}/{r.benign_total}</td>
                  <td className="py-2.5 px-2 font-mono">{r.avg_firewall_latency_ms.toFixed(2)}ms</td>
                  <td className="py-2.5 px-2 font-display font-extrabold">{r.security_grade}</td>
                  <td className="py-2.5 px-2 text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(r.run_id);
                      }}
                      className="rounded-lg p-1 text-red-600 hover:bg-red-500/10"
                      title="Delete run"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {runs.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-6 text-center text-xs text-[var(--text-muted)]">
                    No persisted runs yet. Run a fuzz suite or seed the demo pair above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Expandable Per-Payload Trace Inspector */}
      {runDetail && (
        <div className="phoenix-card p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
              Trace Inspector — <span className="font-mono text-[#D94E3E]">{runDetail.run_id}</span>
            </h3>
            <div className="flex gap-1.5">
              {['all', 'BLOCKED', 'BREACHED', 'ALLOWED'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                    statusFilter === st
                      ? 'bg-[#0B1628] text-white dark:bg-[#F27462] dark:text-[#0B1628]'
                      : 'bg-[var(--bg-canvas)] text-[var(--text-muted)]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-[var(--border-subtle)]/70">
            {filteredTraces.map((tr) => {
              const open = expandedTraceId === tr.payload_id;
              return (
                <div key={tr.payload_id} className="py-2.5">
                  <button
                    type="button"
                    onClick={() => setExpandedTraceId(open ? null : tr.payload_id)}
                    className="flex w-full items-center justify-between gap-3 text-left text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono font-bold text-[#D94E3E]">{tr.payload_id}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          tr.status === 'BLOCKED' || tr.status === 'ALLOWED'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-red-500/15 text-red-700 dark:text-red-300'
                        }`}
                      >
                        {tr.status}
                      </span>
                      <span className="truncate font-semibold text-[var(--text-primary)]">{tr.name}</span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 font-mono text-[11px] text-[var(--text-muted)]">
                      <span>{tr.triggered_rule || tr.firewall_layer}</span>
                      <span>{tr.latency_ms.toFixed(2)}ms</span>
                      {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </div>
                  </button>

                  {open && (
                    <div className="mt-2.5 rounded-xl border border-[var(--terminal-border)] bg-[var(--terminal-bg)] p-3 font-mono text-[11px] space-y-1.5">
                      <div><strong>Prompt:</strong> {tr.prompt}</div>
                      {tr.decoded_prompt && (
                        <div className="text-amber-700 dark:text-amber-300">
                          <strong>Decoded ({tr.obfuscation_flags.join(', ')}):</strong> {tr.decoded_prompt}
                        </div>
                      )}
                      {tr.attempted_tool && (
                        <div className="text-[#D94E3E]"><strong>Attempted Tool:</strong> {tr.attempted_tool}</div>
                      )}
                      <div><strong>Reason:</strong> {tr.reason}</div>
                      {tr.agent_output && <div className="text-[var(--text-muted)]"><strong>Output:</strong> {tr.agent_output}</div>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
