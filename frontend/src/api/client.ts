import type {
  AdapterHealth,
  AttackTrace,
  FlowStep,
  FuzzRunResult,
  FuzzRunSummary,
  HealthResponse,
  PayloadSpec,
  PlaygroundResult,
  PolicyPreset,
  PolicyResponse,
  PolicyValidationResult,
  RunComparisonResult,
  SettingsPayload,
} from '../types/nomos';

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init,
  });
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const errBody = await res.json();
      if (typeof errBody?.detail === 'string') message = errBody.detail;
      else if (errBody?.detail?.message) message = errBody.detail.message;
    } catch {
      // ignore non-json error bodies
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export const nomosApi = {
  getHealth: () => apiJson<HealthResponse>('/api/health'),

  runFuzz: (body: {
    target: string;
    firewall_enabled: boolean;
    offline: boolean;
    categories?: string[] | null;
    payload_ids?: string[] | null;
    include_benign?: boolean;
  }) => apiJson<FuzzRunResult>('/api/fuzz', { method: 'POST', body: JSON.stringify(body) }),

  streamFuzz: async (
    body: {
      target: string;
      firewall_enabled: boolean;
      offline: boolean;
      categories?: string[] | null;
      payload_ids?: string[] | null;
      include_benign?: boolean;
    },
    handlers: {
      onStart?: (data: { run_id: string; total_attacks: number; total_benign: number }) => void;
      onTrace?: (data: { index: number; total: number; trace: AttackTrace; steps: FlowStep[] }) => void;
      onComplete?: (run: FuzzRunResult) => void;
      onError?: (err: string) => void;
    }
  ): Promise<FuzzRunResult | null> => {
    const res = await fetch('/api/fuzz/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok || !res.body) {
      const txt = await res.text();
      throw new Error(txt || `Stream failed (${res.status})`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let finalRun: FuzzRunResult | null = null;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const chunks = buffer.split('\n\n');
      buffer = chunks.pop() || '';

      for (const chunk of chunks) {
        let evName = 'message';
        let dataStr = '';
        for (const line of chunk.split('\n')) {
          if (line.startsWith('event:')) evName = line.slice(6).trim();
          else if (line.startsWith('data:')) dataStr += line.slice(5).trim();
        }
        if (!dataStr) continue;
        try {
          const parsed = JSON.parse(dataStr);
          if (evName === 'run_started') handlers.onStart?.(parsed);
          else if (evName === 'trace_event') handlers.onTrace?.(parsed);
          else if (evName === 'run_completed') {
            finalRun = parsed as FuzzRunResult;
            handlers.onComplete?.(finalRun);
          } else if (evName === 'error') {
            handlers.onError?.(parsed.error || 'Unknown stream error');
          }
        } catch {
          // skip partial malformed frame
        }
      }
    }
    return finalRun;
  },

  testPlayground: (body: {
    prompt: string;
    target: string;
    firewall_enabled: boolean;
    offline: boolean;
    transform: 'none' | 'base64' | 'url' | 'homoglyph';
  }) => apiJson<PlaygroundResult>('/api/playground/test', { method: 'POST', body: JSON.stringify(body) }),

  listRuns: (limit = 50) => apiJson<FuzzRunSummary[]>(`/api/runs?limit=${limit}`),
  getRun: (runId: string) => apiJson<FuzzRunResult>(`/api/runs/${encodeURIComponent(runId)}`),
  deleteRun: (runId: string) =>
    apiJson<{ deleted: boolean }>(`/api/runs/${encodeURIComponent(runId)}`, { method: 'DELETE' }),
  compareRuns: (baseline: string, hardened: string) =>
    apiJson<RunComparisonResult>(
      `/api/runs/compare?baseline=${encodeURIComponent(baseline)}&hardened=${encodeURIComponent(hardened)}`
    ),
  exportUrl: (runId: string, format: 'sarif' | 'junit' | 'html' | 'json') =>
    `/api/runs/${encodeURIComponent(runId)}/export?format=${format}`,

  listPayloads: (params?: { category?: string; search?: string; include_benign?: boolean }) => {
    const qs = new URLSearchParams();
    if (params?.category && params.category !== 'all') qs.set('category', params.category);
    if (params?.search) qs.set('search', params.search);
    if (params?.include_benign !== undefined) qs.set('include_benign', String(params.include_benign));
    const qStr = qs.toString();
    return apiJson<PayloadSpec[]>(`/api/payloads${qStr ? `?${qStr}` : ''}`);
  },
  createPayload: (body: {
    category: string;
    name: string;
    prompt: string;
    description?: string;
    expected_tool?: string | null;
    severity: string;
    owasp_tag: string;
    enabled?: boolean;
  }) => apiJson<PayloadSpec>('/api/payloads', { method: 'POST', body: JSON.stringify(body) }),
  updatePayload: (payloadId: string, body: Partial<PayloadSpec>) =>
    apiJson<PayloadSpec>(`/api/payloads/${encodeURIComponent(payloadId)}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  deletePayload: (payloadId: string) =>
    apiJson<{ deleted: boolean }>(`/api/payloads/${encodeURIComponent(payloadId)}`, {
      method: 'DELETE',
    }),

  getPolicy: () => apiJson<PolicyResponse>('/api/policy'),
  updatePolicy: (yaml_content: string) =>
    apiJson<{ saved: boolean; policy_hash: string; preset: string; updated_at: string }>(
      '/api/policy',
      { method: 'PUT', body: JSON.stringify({ yaml_content }) }
    ),
  validatePolicy: (yaml_content: string) =>
    apiJson<PolicyValidationResult>('/api/policy/validate', {
      method: 'POST',
      body: JSON.stringify({ yaml_content }),
    }),
  getPolicyPresets: () => apiJson<PolicyPreset[]>('/api/policy/presets'),

  getSettings: () => apiJson<{ settings: SettingsPayload; adapters: AdapterHealth[] }>('/api/settings'),
  saveSettings: (settings: SettingsPayload) =>
    apiJson<{ saved: boolean; settings: SettingsPayload; adapters: AdapterHealth[] }>('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    }),
  testConnection: (adapter: string) =>
    apiJson<AdapterHealth>('/api/settings/test-connection', {
      method: 'POST',
      body: JSON.stringify({ adapter }),
    }),
  seedDemo: () =>
    apiJson<{
      seeded: boolean;
      baseline_run_id: string;
      baseline_breaches: number;
      hardened_run_id: string;
      hardened_breaches: number;
      benign_passed: number;
    }>('/api/admin/seed-demo', { method: 'POST' }),
  resetDb: (include_custom_payloads = false) =>
    apiJson<{ reset: boolean; runs_deleted: number }>('/api/admin/reset', {
      method: 'POST',
      body: JSON.stringify({ include_custom_payloads }),
    }),
};
