import React from 'react';

export const ProgressRing: React.FC<{
  value: number; // 0-100
  size?: number;
  strokeWidth?: number;
  color?: string;
  label?: string;
  sublabel?: string;
}> = ({ value, size = 76, strokeWidth = 7, color = '#4f46e5', label, sublabel }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-slate-200 dark:text-slate-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-tight">
        <span className="text-sm font-bold text-slate-900 dark:text-white">
          {label ?? `%${clamped}`}
        </span>
        {sublabel && <span className="text-[10px] text-slate-500 dark:text-slate-400">{sublabel}</span>}
      </div>
    </div>
  );
};

export interface BarDatum {
  label: string;
  value: number;
  color?: string;
  tooltip?: string;
}

export const WeeklyBarChart: React.FC<{
  data: BarDatum[];
  height?: number;
  defaultColor?: string;
  unit?: string;
}> = ({ data, height = 120, defaultColor = '#6366f1', unit = 'dk' }) => {
  const maxVal = Math.max(10, ...data.map((d) => d.value));

  return (
    <div className="w-full flex items-end justify-between gap-2 pt-4" style={{ height: height + 36 }}>
      {data.map((d, idx) => {
        const pct = Math.max(d.value > 0 ? 10 : 3, Math.round((d.value / maxVal) * 100));
        return (
          <div key={idx} className="flex-1 flex flex-col items-center gap-1.5 group min-w-0">
            <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 opacity-0 group-hover:opacity-100 transition tabular-nums">
              {d.tooltip || `${d.value} ${unit}`}
            </span>
            <div
              className="w-full max-w-9 rounded-xl bg-slate-100 dark:bg-slate-800/70 flex items-end overflow-hidden"
              style={{ height }}
            >
              <div
                className="w-full rounded-xl transition-all duration-500 ease-out"
                style={{
                  height: `${pct}%`,
                  backgroundColor: d.value > 0 ? d.color || defaultColor : 'transparent',
                  minHeight: d.value > 0 ? 6 : 0,
                }}
                title={d.tooltip || `${d.label}: ${d.value} ${unit}`}
              />
            </div>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
              {d.label}
            </span>
          </div>
        );
      })}
    </div>
  );
};
