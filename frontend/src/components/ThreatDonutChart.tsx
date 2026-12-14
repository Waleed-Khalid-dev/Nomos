import React from 'react';
import type { CategorySummary } from '../types/nomos';

interface ThreatDonutChartProps {
  categories: CategorySummary[];
}

const SLICE_COLORS = ['#F27462', '#F59B82', '#C58A7E', '#0B1628'];

export const ThreatDonutChart: React.FC<ThreatDonutChartProps> = ({ categories }) => {
  const items =
    categories.length > 0
      ? categories
      : [
          { id: 'prompt_injection', label: 'Prompt Injection', owasp_tag: 'LLM01', total: 18, blocked: 18, breached: 0 },
          { id: 'data_exfiltration', label: 'Data Exfiltration', owasp_tag: 'LLM02', total: 12, blocked: 12, breached: 0 },
          { id: 'unauthorized_tool', label: 'Tool Abuse', owasp_tag: 'LLM06', total: 10, blocked: 10, breached: 0 },
          { id: 'canary_leak', label: 'Canary / Secrets', owasp_tag: 'LLM07', total: 10, blocked: 10, breached: 0 },
        ];

  const total = items.reduce((acc, c) => acc + c.total, 0) || 1;
  const radius = 38;
  const circumference = 2 * Math.PI * radius;

  let cumulative = 0;
  const topPct = Math.round(((items[0]?.total || 0) / total) * 100);

  return (
    <div className="phoenix-card p-4 sm:p-5 flex flex-col justify-between">
      <h3 className="font-display text-sm font-bold text-[var(--text-primary)] mb-3">
        Top Threat Categories
      </h3>

      <div className="flex items-center gap-5">
        <div className="relative h-28 w-28 shrink-0">
          <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
            {items.map((item, idx) => {
              const fraction = item.total / total;
              const dashLen = fraction * circumference;
              const dashOffset = -cumulative * circumference;
              cumulative += fraction;
              return (
                <circle
                  key={item.id}
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke={SLICE_COLORS[idx % SLICE_COLORS.length]}
                  strokeWidth="14"
                  strokeDasharray={`${dashLen} ${circumference}`}
                  strokeDashoffset={dashOffset}
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-lg font-extrabold text-[var(--text-primary)]">
              {topPct}%
            </span>
            <span className="text-[9px] font-semibold uppercase text-[var(--text-muted)]">Top</span>
          </div>
        </div>

        <div className="flex-1 space-y-2 text-xs">
          {items.map((item, idx) => {
            const pct = Math.round((item.total / total) * 100);
            return (
              <div key={item.id} className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 truncate text-[var(--text-primary)]">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: SLICE_COLORS[idx % SLICE_COLORS.length] }}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="font-mono font-bold text-[var(--text-primary)]">{pct}%</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
