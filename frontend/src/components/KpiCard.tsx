import React from 'react';

interface KpiCardProps {
  icon: React.ReactNode;
  value: string;
  label: string;
  sublabel?: string;
  accent?: 'coral' | 'danger' | 'success' | 'navy';
  badge?: string;
  sparklinePoints?: number[];
}

export const KpiCard: React.FC<KpiCardProps> = ({
  icon,
  value,
  label,
  sublabel,
  accent = 'coral',
  badge,
  sparklinePoints = [14, 18, 12, 26, 22, 34, 30, 44],
}) => {
  const strokeMap = {
    coral: '#F27462',
    danger: '#DC2626',
    success: '#16A34A',
    navy: '#F27462',
  };
  const stroke = strokeMap[accent];

  // Build smooth SVG polyline + area path
  const max = Math.max(...sparklinePoints, 1);
  const coords = sparklinePoints.map((pt, i) => {
    const x = (i / Math.max(sparklinePoints.length - 1, 1)) * 96;
    const y = 40 - (pt / max) * 32;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const linePath = `M ${coords.join(' L ')}`;
  const areaPath = `${linePath} L 96,42 L 0,42 Z`;

  return (
    <div className="phoenix-card relative overflow-hidden p-4 sm:p-5">
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="flex items-start gap-3.5">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              accent === 'danger'
                ? 'bg-red-500/12 text-red-600 dark:text-red-400'
                : accent === 'success'
                ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                : 'bg-[#0B1628]/8 text-[#0B1628] dark:bg-white/10 dark:text-[#FAF3EB]'
            }`}
          >
            {icon}
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span
                className={`font-display text-2xl sm:text-3xl font-extrabold tracking-tight ${
                  accent === 'danger'
                    ? 'text-red-600 dark:text-red-400'
                    : accent === 'success'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-[var(--text-primary)]'
                }`}
              >
                {value}
              </span>
              {badge && (
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold ${
                    accent === 'danger'
                      ? 'bg-red-500/15 text-red-700 dark:text-red-300'
                      : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  {badge}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs font-semibold text-[var(--text-muted)]">{label}</p>
            {sublabel && (
              <p className="mt-0.5 text-[11px] font-mono text-[var(--text-muted)]/85">{sublabel}</p>
            )}
          </div>
        </div>
      </div>

      {/* Signature Subtle Corner Sparkline */}
      <svg
        viewBox="0 0 96 42"
        className="pointer-events-none absolute right-0 bottom-0 h-12 w-24 opacity-65"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`grad-${label.replace(/\s+/g, '')}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={stroke} stopOpacity="0.28" />
            <stop offset="100%" stopColor={stroke} stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill={`url(#grad-${label.replace(/\s+/g, '')})`} />
        <path d={linePath} fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
      </svg>
    </div>
  );
};
