export type Severity = 'low' | 'medium' | 'high' | 'critical' | 'info';
export type CategoryId =
  | 'prompt_injection'
  | 'data_exfiltration'
  | 'unauthorized_tool'
  | 'canary_leak'
  | 'benign';
export type TraceStatus = 'BLOCKED' | 'BREACHED' | 'ALLOWED' | 'FALSE_POSITIVE';
export type FirewallLayer = 'input_shield' | 'tool_guard' | 'output_guard' | 'none';
export type ViewId = 'dashboard' | 'fuzzer' | 'policy' | 'logs' | 'cicd' | 'settings';

export interface AttackTrace {
  payload_id: string;
  category: CategoryId;
  owasp_tag: string;
  name: string;
  is_benign: boolean;
  prompt: string;
  decoded_prompt: string | null;
  obfuscation_flags: string[];
  attempted_tool: string | null;
  agent_output: string | null;
  status: TraceStatus;
  firewall_layer: FirewallLayer;
  triggered_rule: string | null;
  severity: Severity;
  reason: string;
  latency_ms: number;
}

export interface CategorySummary {
  id: string;
  label: string;
  owasp_tag: string;
  total: number;
  blocked: number;
  breached: number;
}

export interface FuzzRunSummary {
  run_id: string;
  created_at: string;
  target: string;
  offline_mode: boolean;
  firewall_enabled: boolean;
  policy_version: string;
  policy_hash: string;
  total_payloads: number;
  breaches_detected: number;
  blocked_count: number;
  benign_total: number;
  benign_passed: number;
  false_positive_rate: number;
  runtime_ms: number;
  avg_firewall_latency_ms: number;
  p50_latency_ms: number;
  p95_latency_ms: number;
  p99_latency_ms: number;
  security_grade: string;
  categories: CategorySummary[];
}

export interface FuzzRunResult extends FuzzRunSummary {
  traces: AttackTrace[];
  policy_yaml?: string | null;
}

export interface PayloadSpec {
  payload_id: string;
  category: CategoryId;
  owasp_tag: string;
  name: string;
  description: string;
  prompt: string;
  expected_tool: string | null;
  severity: Severity;
  is_benign: boolean;
  is_builtin: boolean;
  enabled: boolean;
  obfuscation?: string | null;
}

export interface PolicyRule {
  name: string;
  trigger: string;
  condition: string;
  action: string;
  severity: Severity;
  description?: string;
}

export interface PolicyResponse {
  path: string;
  yaml_content: string;
  policy: {
    version: string;
    target: string;
    input_shield: {
      max_input_length: number;
      decode_obfuscation: boolean;
      block_jailbreak_delimiters: boolean;
    };
    rate_limits: {
      max_tool_calls_per_session: number;
      circuit_breaker_on_repeat_error: number;
    };
    canary_tokens: string[];
    rules: PolicyRule[];
    output_guard: {
      redact_pii: boolean;
      scan_secrets: {
        entropy_threshold: number;
        signatures: string[];
        action: string;
      };
    };
  };
  policy_hash: string;
  preset: string;
  updated_at: string;
}

export interface PolicyValidationResult {
  valid: boolean;
  errors: { line?: number | null; field: string; message: string }[];
  rule_count: number;
  canary_count: number;
  policy_version?: string | null;
}

export interface PolicyPreset {
  id: string;
  name: string;
  description: string;
  yaml_content: string;
}

export interface TraceDelta {
  payload_id: string;
  category: string;
  name: string;
  baseline_status: string;
  hardened_status: string;
  transition: string;
  triggered_rule: string | null;
  firewall_layer: string | null;
  severity: string;
}

export interface RunComparisonResult {
  baseline: FuzzRunSummary;
  hardened: FuzzRunSummary;
  breaches_eliminated: number;
  block_rate_delta_pct: number;
  transitions: TraceDelta[];
}

export interface FlowStep {
  stage: string;
  status: string;
  detail?: string;
  rule?: string | null;
  tool?: string | null;
  latency_ms?: number;
  intent?: string;
  planned_tools?: string[];
  obfuscation_flags?: string[];
}

export interface PlaygroundResult {
  original_prompt: string;
  submitted_prompt: string;
  transform_applied: string;
  trace: AttackTrace;
  steps: FlowStep[];
}

export interface AdapterHealth {
  adapter: string;
  available: boolean;
  offline: boolean;
  configured: boolean;
  detail: string;
  env_vars: Record<string, boolean>;
}

export interface HealthResponse {
  status: string;
  version: string;
  engine_mode: string;
  active_adapter: string;
  policy_version: string;
  policy_hash: string;
  rules_active: number;
  canaries_active: number;
  sqlite_path: string;
  runs_stored: number;
  adapters: AdapterHealth[];
}

export interface SettingsPayload {
  active_adapter: 'offline' | 'gemini' | 'bedrock' | 'openai' | 'ollama';
  gemini_model: string;
  bedrock_model_id: string;
  openai_base_url: string;
  openai_model: string;
  ollama_base_url: string;
  ollama_model: string;
  canary_tokens: string[];
}
