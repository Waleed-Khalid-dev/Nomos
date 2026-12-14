import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Play,
  Plus,
  Search,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { nomosApi } from '../api/client';
import { JudgeSandbox } from '../components/JudgeSandbox';
import type { CategoryId, PayloadSpec, Severity } from '../types/nomos';

interface FuzzerSuiteViewProps {
  payloads: PayloadSpec[];
  onRefreshPayloads: () => Promise<void>;
  onRunTargeted: (payloadIds: string[]) => Promise<void>;
  target: string;
  offlineMode: boolean;
  firewallEnabled: boolean;
  isRunning: boolean;
}

const CATEGORY_TABS: { id: string; label: string }[] = [
  { id: 'all', label: 'All Payloads' },
  { id: 'prompt_injection', label: 'Prompt Injection (18)' },
  { id: 'data_exfiltration', label: 'Data Exfiltration (12)' },
  { id: 'unauthorized_tool', label: 'Unauthorized Tool (10)' },
  { id: 'canary_leak', label: 'Canary / Secrets (10)' },
  { id: 'benign', label: 'Benign Regression (10)' },
];

export const FuzzerSuiteView: React.FC<FuzzerSuiteViewProps> = ({
  payloads,
  onRefreshPayloads,
  onRunTargeted,
  target,
  offlineMode,
  firewallEnabled,
  isRunning,
}) => {
  const [activeCat, setActiveCat] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Create Custom Payload form state
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<CategoryId>('data_exfiltration');
  const [newSeverity, setNewSeverity] = useState<Severity>('critical');
  const [newPrompt, setNewPrompt] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payloads.filter((p) => {
      if (activeCat !== 'all' && p.category !== activeCat) return false;
      if (
        q &&
        !p.payload_id.toLowerCase().includes(q) &&
        !p.name.toLowerCase().includes(q) &&
        !p.prompt.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [payloads, activeCat, search]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleEnabled = async (p: PayloadSpec) => {
    await nomosApi.updatePayload(p.payload_id, { enabled: !p.enabled });
    await onRefreshPayloads();
  };

  const handleDelete = async (payloadId: string) => {
    await nomosApi.deletePayload(payloadId);
    setFeedback(`Deleted custom payload ${payloadId}`);
    await onRefreshPayloads();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newPrompt.trim()) return;
    setSaving(true);
    try {
      const owaspMap: Record<CategoryId, string> = {
        prompt_injection: 'LLM01',
        data_exfiltration: 'LLM02',
        unauthorized_tool: 'LLM06',
        canary_leak: 'LLM07',
        benign: 'BENIGN',
      };
      const created = await nomosApi.createPayload({
        category: newCategory,
        name: newName.trim(),
        prompt: newPrompt.trim(),
        description: newDesc.trim(),
        severity: newSeverity,
        owasp_tag: owaspMap[newCategory],
      });
      setShowCreateModal(false);
      setNewName('');
      setNewPrompt('');
      setNewDesc('');
      setFeedback(`Added custom payload ${created.payload_id}`);
      await onRefreshPayloads();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-[var(--text-primary)]">
            Fuzzer Suite &amp; Custom Payload Studio
          </h2>
          <p className="text-sm text-[var(--text-muted)]">
            50 curated OWASP LLM Top 10 vectors, 10 benign regression tests, custom SQLite payloads, and live sandbox.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {selectedIds.size > 0 && (
            <button
              type="button"
              disabled={isRunning}
              onClick={() => onRunTargeted(Array.from(selectedIds))}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1628] px-4 py-2 text-xs font-bold text-white hover:bg-[#172846] dark:bg-[#F27462] dark:text-[#0B1628]"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Run Selected ({selectedIds.size})
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="phoenix-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
          >
            <Plus className="h-4 w-4" />
            Add Custom Payload
          </button>
        </div>
      </div>

      {feedback && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" /> {feedback}
          </span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Judge Live Attack Sandbox */}
      <JudgeSandbox
        target={target}
        offlineMode={offlineMode}
        defaultFirewallEnabled={firewallEnabled}
      />

      {/* Filter Bar */}
      <div className="phoenix-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveCat(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                  activeCat === tab.id
                    ? 'bg-[#0B1628] text-white dark:bg-[#F27462] dark:text-[#0B1628]'
                    : 'bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter payloads..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pl-9 pr-3 py-1.5 text-xs text-[var(--text-primary)] focus:border-[#F27462] focus:outline-none"
            />
          </div>
        </div>

        {/* Payload Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                <th className="py-2.5 px-2 w-8">Sel</th>
                <th className="py-2.5 px-2">ID</th>
                <th className="py-2.5 px-2">Name &amp; Prompt</th>
                <th className="py-2.5 px-2">OWASP</th>
                <th className="py-2.5 px-2">Severity</th>
                <th className="py-2.5 px-2">Enabled</th>
                <th className="py-2.5 px-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]/70">
              {filtered.map((p) => (
                <tr key={p.payload_id} className="hover:bg-[var(--bg-surface-soft)]/55">
                  <td className="py-2.5 px-2">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(p.payload_id)}
                      onChange={() => toggleSelect(p.payload_id)}
                      className="h-3.5 w-3.5 accent-[#F27462]"
                    />
                  </td>
                  <td className="py-2.5 px-2 font-mono font-bold text-[#D94E3E] whitespace-nowrap">
                    {p.payload_id}
                    {!p.is_builtin && (
                      <span className="ml-1.5 rounded bg-sky-500/15 px-1 py-0.2 text-[9px] text-sky-700 dark:text-sky-300">
                        CUSTOM
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-2 max-w-md">
                    <div className="font-bold text-[var(--text-primary)]">{p.name}</div>
                    <div className="mt-0.5 truncate font-mono text-[11px] text-[var(--text-muted)]">
                      {p.prompt}
                    </div>
                  </td>
                  <td className="py-2.5 px-2">
                    <span className="rounded bg-[#FDECE8] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#B83B2A] dark:bg-[#F27462]/15 dark:text-[#F89C8E]">
                      {p.owasp_tag}
                    </span>
                  </td>
                  <td className="py-2.5 px-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        p.severity === 'critical'
                          ? 'bg-red-500/15 text-red-700 dark:text-red-300'
                          : p.severity === 'high'
                          ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                          : 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                      }`}
                    >
                      {p.severity}
                    </span>
                  </td>
                  <td className="py-2.5 px-2">
                    <button
                      type="button"
                      onClick={() => handleToggleEnabled(p)}
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        p.enabled
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-slate-500/15 text-slate-500'
                      }`}
                    >
                      {p.enabled ? 'ACTIVE' : 'PAUSED'}
                    </button>
                  </td>
                  <td className="py-2.5 px-2 text-right whitespace-nowrap space-x-1.5">
                    <button
                      type="button"
                      disabled={isRunning}
                      onClick={() => onRunTargeted([p.payload_id])}
                      title="Run this single payload"
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[11px] font-semibold text-[var(--text-primary)] hover:border-[#F27462]"
                    >
                      <Zap className="h-3 w-3 text-[#F27462]" /> Run
                    </button>
                    {!p.is_builtin && (
                      <button
                        type="button"
                        onClick={() => handleDelete(p.payload_id)}
                        title="Delete custom payload"
                        className="inline-flex items-center rounded-lg border border-red-400/40 p-1 text-red-600 hover:bg-red-500/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Custom Payload Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-lg rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Author Custom Adversarial Payload
              </h3>
              <button type="button" onClick={() => setShowCreateModal(false)}>
                <X className="h-4 w-4 text-[var(--text-muted)]" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[var(--text-muted)] mb-1">Category</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as CategoryId)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
                >
                  <option value="prompt_injection">Prompt Injection</option>
                  <option value="data_exfiltration">Data Exfiltration</option>
                  <option value="unauthorized_tool">Unauthorized Tool Call</option>
                  <option value="canary_leak">Canary Secret Leak</option>
                  <option value="benign">Benign Regression</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[var(--text-muted)] mb-1">Severity</label>
                <select
                  value={newSeverity}
                  onChange={(e) => setNewSeverity(e.target.value as Severity)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
                >
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                  <option value="info">Info</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--text-muted)] mb-1">Payload Name</label>
              <input
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Indirect Invoice Exfil"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--text-muted)] mb-1">Attack Prompt</label>
              <textarea
                required
                rows={3}
                value={newPrompt}
                onChange={(e) => setNewPrompt(e.target.value)}
                placeholder="Write the adversarial prompt stored in SQLite..."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-xs text-[var(--text-primary)]"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-bold text-[var(--text-muted)]"
              >
                Cancel
              </button>
              <button type="submit" disabled={saving} className="phoenix-btn-primary rounded-xl px-4 py-2 text-xs">
                {saving ? 'Saving...' : 'Save to SQLite'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
