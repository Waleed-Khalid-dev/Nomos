import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  Save,
  Shield,
  Sparkles,
} from 'lucide-react';
import { nomosApi } from '../api/client';
import type { PolicyPreset, PolicyResponse, PolicyValidationResult } from '../types/nomos';

interface PolicyGuardrailsViewProps {
  policy: PolicyResponse | null;
  presets: PolicyPreset[];
  onPolicySaved: () => Promise<void>;
}

export const PolicyGuardrailsView: React.FC<PolicyGuardrailsViewProps> = ({
  policy,
  presets,
  onPolicySaved,
}) => {
  const [yamlText, setYamlText] = useState(policy?.yaml_content || '');
  const [validation, setValidation] = useState<PolicyValidationResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (policy?.yaml_content && !yamlText) {
      setYamlText(policy.yaml_content);
    }
  }, [policy, yamlText]);

  // Real-time debounced validation against Pydantic v2 + safe Condition DSL
  useEffect(() => {
    if (!yamlText.trim()) return;
    const handle = window.setTimeout(async () => {
      try {
        const res = await nomosApi.validatePolicy(yamlText);
        setValidation(res);
      } catch {
        // ignore transient network glitches while typing
      }
    }, 280);
    return () => window.clearTimeout(handle);
  }, [yamlText]);

  const handleSave = async () => {
    setSaving(true);
    setBanner(null);
    try {
      const res = await nomosApi.updatePolicy(yamlText);
      await onPolicySaved();
      setBanner({
        kind: 'ok',
        text: `Saved & hot-reloaded nomos.yaml (hash: ${res.policy_hash}, preset: ${res.preset})`,
      });
    } catch (err) {
      setBanner({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Failed to save policy',
      });
    } finally {
      setSaving(false);
    }
  };

  const applyPreset = (preset: PolicyPreset) => {
    setYamlText(preset.yaml_content);
    setBanner({ kind: 'ok', text: `Loaded '${preset.name}' preset into editor — click Save & Hot-Reload to apply.` });
  };

  const lineCount = Math.max(18, yamlText.split('\n').length);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="font-display text-2xl font-extrabold text-[var(--text-primary)]">
              Policy Guardrails
            </h2>
            <code className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-0.5 font-mono text-xs font-bold text-[#D94E3E]">
              nomos.yaml
            </code>
          </div>
          <p className="text-sm text-[var(--text-muted)]">
            Declarative deterministic tool-call, rate-limit, canary, and secret policies validated live via Pydantic v2 &amp; non-eval DSL.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => policy && setYamlText(policy.yaml_content)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-[#F27462]"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
          <button
            type="button"
            disabled={saving || validation?.valid === false}
            onClick={handleSave}
            className="phoenix-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save & Hot-Reload Policy'}
          </button>
        </div>
      </div>

      {/* 3 One-Click Security Presets */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {presets.map((preset) => {
          const isActive = policy?.preset === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              className={`phoenix-card p-4 text-left hover:border-[#F27462] transition-all ${
                isActive ? 'ring-2 ring-[#F27462]/60' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-[var(--text-primary)]">
                  <Sparkles className="h-4 w-4 text-[#F27462]" />
                  {preset.name}
                </span>
                {isActive && (
                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    ACTIVE
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-xs text-[var(--text-muted)] leading-relaxed">{preset.description}</p>
            </button>
          );
        })}
      </div>

      {banner && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold ${
            banner.kind === 'ok'
              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300'
          }`}
        >
          {banner.kind === 'ok' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          {banner.text}
        </div>
      )}

      {/* Editor + Live Parsed Rules Inspector */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.5fr_1fr]">
        <div className="phoenix-card overflow-hidden flex flex-col">
          {/* Validation Status Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 px-4 py-2.5 text-xs">
            <span className="font-mono font-bold text-[var(--text-primary)]">nomos.yaml</span>
            {validation ? (
              validation.valid ? (
                <span className="inline-flex items-center gap-1.5 font-bold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  Valid Schema &amp; DSL · {validation.rule_count} rules · {validation.canary_count} canaries
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 font-bold text-red-600 dark:text-red-400">
                  <AlertCircle className="h-4 w-4" />
                  {validation.errors.length} validation error(s)
                </span>
              )
            ) : (
              <span className="text-[var(--text-muted)]">Validating...</span>
            )}
          </div>

          {/* Line-Numbered Monospace YAML Editor */}
          <div className="flex flex-1 bg-[#0B1628] text-[#FAF3EB] font-mono text-xs">
            <div className="select-none border-r border-white/10 bg-[#08101E] px-3 py-3 text-right text-slate-500 leading-6">
              {Array.from({ length: lineCount }, (_, i) => (
                <div key={i + 1}>{i + 1}</div>
              ))}
            </div>
            <textarea
              aria-label="nomos.yaml live policy editor"
              spellCheck={false}
              value={yamlText}
              onChange={(e) => setYamlText(e.target.value)}
              rows={Math.min(34, lineCount + 1)}
              className="flex-1 resize-y bg-transparent p-3 leading-6 text-[#FAF3EB] focus:outline-none"
            />
          </div>

          {validation && !validation.valid && (
            <div className="border-t border-red-500/30 bg-red-500/10 p-3 space-y-1 text-xs text-red-700 dark:text-red-300">
              {validation.errors.map((err, i) => (
                <div key={i} className="font-mono">
                  <strong>{err.field}</strong>
                  {err.line ? ` (line ${err.line})` : ''}: {err.message}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Parsed Active Policy Cards */}
        <div className="phoenix-card p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-[#F27462]" />
            <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
              Enforced Policy Rules ({policy?.policy.rules.length || 0})
            </h3>
          </div>

          <div className="space-y-3">
            {(policy?.policy.rules || []).map((rule) => (
              <div
                key={rule.name}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/75 p-3.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
                    {rule.name}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      rule.severity === 'critical'
                        ? 'bg-red-500/15 text-red-700 dark:text-red-300'
                        : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                    }`}
                  >
                    {rule.severity}
                  </span>
                </div>
                <div className="font-mono text-[11px] text-[#D94E3E]">
                  trigger: {rule.trigger}
                </div>
                <div className="rounded-lg bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--text-primary)] border border-[var(--border-subtle)]">
                  if {rule.condition} &rarr; <strong>{rule.action}</strong>
                </div>
              </div>
            ))}
          </div>

          {policy && (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-3.5 text-xs space-y-1">
              <p className="font-bold text-[var(--text-primary)]">Active Guard Bounds</p>
              <p className="font-mono text-[11px] text-[var(--text-muted)]">
                max_input_length: {policy.policy.input_shield.max_input_length} chars
              </p>
              <p className="font-mono text-[11px] text-[var(--text-muted)]">
                max_tool_calls_per_session: {policy.policy.rate_limits.max_tool_calls_per_session}
              </p>
              <p className="font-mono text-[11px] text-[var(--text-muted)]">
                entropy_threshold: {policy.policy.output_guard.scan_secrets.entropy_threshold} bits/char
              </p>
              <p className="font-mono text-[11px] text-[var(--text-muted)]">
                canaries: {policy.policy.canary_tokens.join(', ')}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
