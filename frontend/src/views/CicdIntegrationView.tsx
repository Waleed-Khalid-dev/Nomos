import React, { useState } from 'react';
import { Check, Code2, Copy, Download, FileCode, GitBranch } from 'lucide-react';
import { nomosApi } from '../api/client';
import type { FuzzRunSummary } from '../types/nomos';

interface CicdIntegrationViewProps {
  runs: FuzzRunSummary[];
}

export const CicdIntegrationView: React.FC<CicdIntegrationViewProps> = ({ runs }) => {
  const [selectedRunId, setSelectedRunId] = useState(runs[0]?.run_id || '');
  const [target, setTarget] = useState('demo-support-agent');
  const [policyPath, setPolicyPath] = useState('nomos.yaml');
  const [uploadSarif, setUploadSarif] = useState(true);
  const [failOnBreach, setFailOnBreach] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const effectiveRunId = selectedRunId || runs[0]?.run_id || '';

  const workflowYaml = `name: Nomos AI Agent Security Gate

on:
  pull_request:
    branches: [ main ]
  push:
    branches: [ main ]

permissions:
  contents: read
  security-events: write

jobs:
  nomos-redteam:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Run Nomos Deterministic Security Gate
        uses: Waleed-Khalid-dev/Nomos@v1.0.0
        with:
          target: "${target}"
          policy: "${policyPath}"
          offline: "true"
          fail-on-breach: "${failOnBreach ? 'true' : 'false'}"
          sarif-output: "nomos-results.sarif"
${
  uploadSarif
    ? `
      - name: Upload SARIF 2.1.0 to GitHub Code Scanning
        if: always()
        uses: github/codeql-action/upload-sarif@v3
        with:
          sarif_file: nomos-results.sarif`
    : ''
}`;

  const preCommitSnippet = `repos:
  - repo: local
    hooks:
      - id: nomos-policy-validate
        name: Validate nomos.yaml guardrails
        entry: nomos validate nomos.yaml
        language: system
        pass_filenames: false
      - id: nomos-offline-fuzz
        name: Nomos 50-Attack Offline Security Gate
        entry: nomos fuzz --target demo-support-agent --offline
        language: system
        pass_filenames: false`;

  const sdkSnippet = `import nomos

@nomos.protect("nomos.yaml")
def support_agent(prompt: str, firewall=None, session=None) -> str:
    send_email = firewall.wrap_tool("send_email", raw_send_email, session=session)
    return run_my_agent(prompt, send_email=send_email)`;

  const copyText = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-extrabold text-[var(--text-primary)]">
          CI/CD Integration &amp; Audit Exports
        </h2>
        <p className="text-sm text-[var(--text-muted)]">
          Drop Nomos into GitHub Actions, upload SARIF 2.1.0 directly to GitHub Code Scanning, or export standalone reports.
        </p>
      </div>

      {/* One-Click Multi-Format Report Exporter */}
      <div className="phoenix-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Download className="h-4 w-4 text-[#F27462]" />
            <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
              One-Click Audit Report Export
            </h3>
          </div>

          <select
            aria-label="Select run to export"
            value={effectiveRunId}
            onChange={(e) => setSelectedRunId(e.target.value)}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-xs text-[var(--text-primary)]"
          >
            {runs.length === 0 ? (
              <option value="">Run a fuzz suite first...</option>
            ) : (
              runs.map((r) => (
                <option key={r.run_id} value={r.run_id}>
                  {r.run_id} · {r.firewall_enabled ? 'ON' : 'OFF'} · {r.breaches_detected} breaches
                </option>
              ))
            )}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(
            [
              { fmt: 'sarif', label: 'SARIF 2.1.0', desc: 'GitHub Code Scanning native format' },
              { fmt: 'junit', label: 'JUnit XML', desc: 'CI test runner failure annotations' },
              { fmt: 'html', label: 'HTML Executive Report', desc: 'Offline standalone Phoenix report' },
              { fmt: 'json', label: 'Raw JSON Trace', desc: 'Full FuzzRunResult schema dump' },
            ] as const
          ).map((item) => (
            <a
              key={item.fmt}
              href={effectiveRunId ? nomosApi.exportUrl(effectiveRunId, item.fmt) : undefined}
              download
              className={`rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 transition-all ${
                effectiveRunId
                  ? 'hover:border-[#F27462] hover:shadow-md cursor-pointer'
                  : 'opacity-50 pointer-events-none'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-bold text-[var(--text-primary)]">
                  {item.label}
                </span>
                <Download className="h-4 w-4 text-[#F27462]" />
              </div>
              <p className="mt-1 text-xs text-[var(--text-muted)]">{item.desc}</p>
            </a>
          ))}
        </div>
      </div>

      {/* Interactive GitHub Action Generator */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.35fr_1fr]">
        <div className="phoenix-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-[#F27462]" />
              <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                Interactive GitHub Action Workflow Generator
              </h3>
            </div>
            <button
              type="button"
              onClick={() => copyText('gh', workflowYaml)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] hover:border-[#F27462]"
            >
              {copiedKey === 'gh' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedKey === 'gh' ? 'Copied' : 'Copy YAML'}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
            <div>
              <label className="block font-bold text-[var(--text-muted)] mb-1">Target Agent</label>
              <input
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block font-bold text-[var(--text-muted)] mb-1">Policy File</label>
              <input
                value={policyPath}
                onChange={(e) => setPolicyPath(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-mono text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-xs font-semibold">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={failOnBreach}
                onChange={(e) => setFailOnBreach(e.target.checked)}
                className="accent-[#F27462]"
              />
              Fail PR if breaches &gt; 0
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={uploadSarif}
                onChange={(e) => setUploadSarif(e.target.checked)}
                className="accent-[#F27462]"
              />
              Upload SARIF 2.1.0 to GitHub Security Tab
            </label>
          </div>

          <pre className="overflow-x-auto rounded-xl bg-[#0B1628] p-4 font-mono text-xs text-[#FAF3EB] leading-relaxed">
            {workflowYaml}
          </pre>
        </div>

        {/* Right: Pre-Commit + 3-Line SDK Decorator */}
        <div className="space-y-5">
          <div className="phoenix-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 font-display text-sm font-bold text-[var(--text-primary)]">
                <Code2 className="h-4 w-4 text-[#F27462]" /> 3-Line Python SDK Middleware
              </span>
              <button
                type="button"
                onClick={() => copyText('sdk', sdkSnippet)}
                className="text-xs font-bold text-[#D94E3E] hover:underline"
              >
                {copiedKey === 'sdk' ? 'Copied!' : 'Copy'}
              </button>
            </div>
            <pre className="overflow-x-auto rounded-xl bg-[#0B1628] p-3.5 font-mono text-xs text-[#FAF3EB]">
              {sdkSnippet}
            </pre>
          </div>

          <div className="phoenix-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 font-display text-sm font-bold text-[var(--text-primary)]">
                <FileCode className="h-4 w-4 text-[#F27462]" /> Pre-Commit Security Hook
              </span>
              <button
                type="button"
                onClick={() => copyText('pre', preCommitSnippet)}
                className="text-xs font-bold text-[#D94E3E] hover:underline"
              >
                {copiedKey === 'pre' ? 'Copied!' : 'Copy'}
              </button>
            </div>
            <pre className="overflow-x-auto rounded-xl bg-[#0B1628] p-3.5 font-mono text-xs text-[#FAF3EB]">
              {preCommitSnippet}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
