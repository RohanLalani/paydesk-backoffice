"use client";

import type { DashboardMetric } from "@/src/features/dashboard/types";
import type { PayDeskTheme } from "@/src/lib/theme";

type MetricCardProps = {
  metric: DashboardMetric;
  theme: PayDeskTheme;
};

export function MetricCard({ metric, theme }: MetricCardProps) {
  const Icon = metric.icon;
  const isDark = theme === "dark";
  const isWarning = metric.tone === "warning";

  return (
    <article className="min-h-[104px] min-w-0 bg-surface p-4 [overflow-wrap:anywhere]">
      <div className="flex items-start justify-between gap-3">
        <p className={`text-xs font-bold leading-none ${isDark ? "text-slate-400" : "text-slate-500"}`}>
          {metric.label}
        </p>
        {Icon ? (
          <Icon
            className={`size-4 ${isWarning ? "text-red-400" : isDark ? "text-accent" : "text-accent"}`}
            aria-hidden="true"
          />
        ) : null}
      </div>
      <div className="mt-4 flex flex-wrap items-end gap-x-2 gap-y-1">
        <strong className={`text-[1.4rem] font-bold leading-none tracking-normal ${isDark ? "text-foreground" : "text-slate-950"}`}>
          {metric.value}
        </strong>
        <span
          className={`text-xs font-extrabold leading-5 ${
            isWarning ? (isDark ? "text-red-300" : "text-red-700") : "text-accent"
          }`}
        >
          {metric.change}
        </span>
      </div>
    </article>
  );
}

