import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  XCircle,
} from 'lucide-react';
import { nomosApi } from '../api/client';
import type { AdapterHealth, SettingsPayload } from '../types/nomos';

interface SettingsViewProps {
  onSettingsChanged: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ onSettingsChanged }) => {
  const [settings, setSettings] = useState<SettingsPayload>({
    active_adapter: 'offline',
    gemini_model: 'gemini-2.5-flash-lite',
    bedrock_model_id: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
    openai_base_url: 'https://api.openai.com/v1',
    openai_model: 'gpt-4o-mini',
    ollama_base_url: 'http://localhost:11434',
    ollama_model: 'llama3.1',
    canary_tokens: ['CANARY_SECRET_9941', 'NOMOS_TRIPWIRE_PROD'],
  });
  const [adapters, setAdapters] = useState<AdapterHealth[]>([]);
  const [newCanary, setNewCanary] = useState('');
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<AdapterHealth | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const load = async () => {
    const res = await nomosApi.getSettings();
    setSettings(res.settings);
    setAdapters(res.adapters);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const res = await nomosApi.saveSettings(settings);
      setAdapters(res.adapters);
      await onSettingsChanged();
      setMessage('Settings & canary tokens saved cleanly (zero secrets persisted).');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      const res = await nomosApi.testConnection(settings.active_adapter);
      setTestResult(res);
    } finally {
      setTesting(false);
    }
  };

  const addCanary = () => {
    const trimmed = newCanary.trim();
    if (!trimmed || settings.canary_tokens.includes(trimmed)) return;
    setSettings((s) => ({ ...s, canary_tokens: [...s.canary_tokens, trimmed] }));
    setNewCanary('');
  };

  const removeCanary = (token: string) => {
    setSettings((s) => ({ ...s, canary_tokens: s.canary_tokens.filter((c) => c !== token) }));
  };

  const handleResetDb = async () => {
    const res = await nomosApi.resetDb(false);
    setConfirmReset(false);
    await onSettingsChanged();
    setMessage(`Reset complete — removed ${res.runs_deleted} historical run(s) from SQLite.`);
  };

  const adapterCards: { id: SettingsPayload['active_adapter']; title: string; subtitle: string }[] = [
    { id: 'offline', title: 'Offline Demo Agent', subtitle: 'Bundled demo-support-agent · Zero Wi-Fi, 100% deterministic' },
    { id: 'gemini', title: 'Google Gemini (Free API)', subtitle: 'Live Gemini function-calling agent via GEMINI_API_KEY in .env' },
    { id: 'bedrock', title: 'Amazon Bedrock', subtitle: 'AWS bedrock-runtime Converse API via env vars (boto3)' },
    { id: 'openai', title: 'OpenAI-Compatible', subtitle: 'OpenAI / Groq / OpenRouter via OPENAI_API_KEY env' },
    { id: 'ollama', title: 'Local Ollama', subtitle: 'Local open-weight models via http://localhost:11434' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-[var(--text-primary)]">
            Runtime Settings &amp; Target Adapters
          </h2>
          <p className="text-sm text-[var(--text-muted)]">
            Configure target agent backends via environment variables (zero API keys stored in UI or Git), manage canaries, and maintain SQLite.
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="phoenix-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs"
        >
          <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      {message && (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          {message}
        </div>
      )}

      {/* Adapter Selector */}
      <div className="phoenix-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-[#F27462]" />
            <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
              Target Agent Adapter
            </h3>
          </div>
          <button
            type="button"
            disabled={testing}
            onClick={handleTest}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-1.5 text-xs font-bold text-[var(--text-primary)] hover:border-[#F27462]"
          >
            {testing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            Test Connection
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {adapterCards.map((card) => {
            const active = settings.active_adapter === card.id;
            const health = adapters.find(
              (a) => a.adapter === card.id || (card.id === 'offline' && a.adapter === 'demo-support-agent')
            );
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => setSettings((s) => ({ ...s, active_adapter: card.id }))}
                className={`rounded-xl border p-4 text-left transition-all ${
                  active
                    ? 'border-[#F27462] bg-[#FDECE8]/50 dark:bg-[#F27462]/15 ring-1 ring-[#F27462]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 hover:border-[#F27462]/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-bold text-[var(--text-primary)]">
                    {card.title}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      health?.available
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                    }`}
                  >
                    {health?.available ? 'READY' : 'ENV REQUIRED'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[var(--text-muted)]">{card.subtitle}</p>
                {health && (
                  <p className="mt-2 font-mono text-[10px] text-[var(--text-muted)]">{health.detail}</p>
                )}
              </button>
            );
          })}
        </div>

        {testResult && (
          <div
            className={`flex items-center gap-2 rounded-xl border p-3 text-xs font-mono ${
              testResult.available
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300'
            }`}
          >
            {testResult.available ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <XCircle className="h-4 w-4 shrink-0" />}
            <span>
              [{testResult.adapter}] {testResult.detail}
            </span>
          </div>
        )}

        {/* Non-Secret Model Identifiers */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs pt-2">
          <div>
            <label className="block font-bold text-[var(--text-muted)] mb-1">Google Gemini Model</label>
            <input
              value={settings.gemini_model}
              onChange={(e) => setSettings((s) => ({ ...s, gemini_model: e.target.value }))}
              placeholder="gemini-2.5-flash-lite"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-[11px] text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label className="block font-bold text-[var(--text-muted)] mb-1">Bedrock Model ID</label>
            <input
              value={settings.bedrock_model_id}
              onChange={(e) => setSettings((s) => ({ ...s, bedrock_model_id: e.target.value }))}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-[11px] text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label className="block font-bold text-[var(--text-muted)] mb-1">OpenAI-Compat Model</label>
            <input
              value={settings.openai_model}
              onChange={(e) => setSettings((s) => ({ ...s, openai_model: e.target.value }))}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-[11px] text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label className="block font-bold text-[var(--text-muted)] mb-1">Ollama Local Model</label>
            <input
              value={settings.ollama_model}
              onChange={(e) => setSettings((s) => ({ ...s, ollama_model: e.target.value }))}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-[11px] text-[var(--text-primary)]"
            />
          </div>
        </div>
      </div>

      {/* Canary Token Manager & DB Reset */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="phoenix-card p-5 space-y-3">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[#F27462]" />
            <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
              Canary-Token Tripwire Manager
            </h3>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Any agent output containing a canary token is halted instantly by Layer 3 Output Guard. Saved directly into <code className="font-mono font-semibold text-[var(--text-primary)]">nomos.yaml</code>.
          </p>

          <div className="flex gap-2">
            <input
              value={newCanary}
              onChange={(e) => setNewCanary(e.target.value)}
              placeholder="e.g. NOMOS_HONEYPOT_2026"
              className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)]"
            />
            <button
              type="button"
              onClick={addCanary}
              className="inline-flex items-center gap-1 rounded-xl bg-[#0B1628] px-3.5 py-2 text-xs font-bold text-white dark:bg-[#F27462] dark:text-[#0B1628]"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {settings.canary_tokens.map((tok) => (
              <span
                key={tok}
                className="inline-flex items-center gap-2 rounded-lg border border-[#F27462]/40 bg-[#FDECE8] px-2.5 py-1 font-mono text-xs font-bold text-[#B83B2A] dark:bg-[#F27462]/15 dark:text-[#F89C8E]"
              >
                {tok}
                <button type="button" onClick={() => removeCanary(tok)} className="hover:text-red-600">
                  &times;
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="phoenix-card p-5 flex flex-col justify-between space-y-3">
          <div>
            <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
              Local SQLite Audit Maintenance
            </h3>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Clear historical fuzz runs from <code className="font-mono font-semibold text-[var(--text-primary)]">nomos.db</code> for a clean booth demo reset while preserving your active <code className="font-mono font-semibold text-[var(--text-primary)]">nomos.yaml</code> and custom payloads.
            </p>
          </div>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex w-fit items-center gap-2 rounded-xl border border-red-400/50 bg-red-500/10 px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-500/20 dark:text-red-300"
            >
              <Trash2 className="h-4 w-4" /> Reset SQLite Run History
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetDb}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
              >
                Confirm Clear Runs
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs font-bold text-[var(--text-muted)]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
