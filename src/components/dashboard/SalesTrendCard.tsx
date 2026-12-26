"use client";

import { motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { FormSelect } from "@/src/components/ui/FormSelect";
import type { SalesTrendPoint } from "@/src/features/dashboard/types";
import type { PayDeskTheme } from "@/src/lib/theme";

type SalesTrendCardProps = {
  data: SalesTrendPoint[];
  theme: PayDeskTheme;
  rangeLabel: string;
  onRangeChange: (range: "today" | "week" | "month") => void;
};

function buildPath(points: SalesTrendPoint[]) {
  if (points.length < 2) {
    return "M 0 158 L 640 158";
  }

  const width = 640;
  const height = 190;
  const max = Math.max(...points.map((point) => point.value));
  const min = Math.min(...points.map((point) => point.value));
  const range = Math.max(1, max - min);

  return points
    .map((point, index) => {
      const x = (index / (points.length - 1)) * width;
      const y = height - ((point.value - min) / range) * 118 - 32;
      return `${index === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
}

function getPointX(index: number, length: number) {
  return length <= 1 ? 0 : (index / (length - 1)) * 640;
}

export function SalesTrendCard({ data, theme, rangeLabel, onRangeChange }: SalesTrendCardProps) {
  const isDark = theme === "dark";
  const labelInterval = Math.max(1, Math.ceil(data.length / 6));
  const linePath = buildPath(data);
  const areaPath = `${linePath} L 640 190 L 0 190 Z`;

  return (
    <motion.section
      className={`min-w-0 rounded-[8px] border p-4 sm:p-5 ${
        isDark ? "border-slate-400/15 bg-raised" : "border-line bg-white"
      }`}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, delay: 0.12, ease: "easeOut" }}
    >
      <div className="grid min-w-0 grid-cols-[1fr_auto] items-center gap-3">
        <div className="min-w-0">
          <h2 className={`text-sm font-bold ${isDark ? "text-foreground" : "text-slate-950"}`}>Sales Trend</h2>
          <p className={`mt-1 text-xs font-semibold ${isDark ? "text-slate-400" : "text-slate-500"}`}>
            Sales for the selected period
          </p>
        </div>
        <div className="min-w-0">
          <div className="flex w-full min-w-0 justify-end">
            <div className="relative w-28">
              <FormSelect
                aria-label="Sales period"
                value={rangeLabel.toLowerCase()}
                onChange={(event) => onRangeChange(event.target.value as "today" | "week" | "month")}
                selectClassName={`h-8 w-full max-w-full appearance-none rounded-[6px] px-3 pr-8 text-xs font-bold ${
                  isDark
                    ? "border-slate-400/15 bg-white/[0.03] text-slate-300 hover:border-accent/60"
                    : "border-line bg-white text-slate-600 hover:border-accent/60"
                }`}
              >
                <option value="today">Today</option>
                <option value="week">Week</option>
                <option value="month">Month</option>
              </FormSelect>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2" aria-hidden="true" />
            </div>
          </div>

        </div>

        <div className="col-span-2 min-w-0">
          {data.length === 0 ? (
            <p className="grid h-[230px] place-items-center text-sm text-[var(--secondary)]">No sales in this period</p>
          ) : (
            <svg viewBox="0 0 640 240" className="h-[230px] w-full overflow-visible" role="img" aria-label="Sales trend area chart">
              <defs>
                <linearGradient id="salesAreaGradient" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="var(--accent)" stopOpacity={isDark ? "0.42" : "0.28"} />
                  <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
                </linearGradient>
              </defs>
              {[48, 96, 144].map((y) => (
                <line key={y} x1="0" x2="640" y1={y} y2={y} stroke={isDark ? "#334155" : "#e7e2f4"} strokeOpacity="0.55" />
              ))}
              <path d={areaPath} fill="url(#salesAreaGradient)" />
              <path d={linePath} fill="none" stroke="var(--accent)" strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" />
              {data.map((point, index) => index % labelInterval === 0 || index === data.length - 1 ? (
                <text
                  key={index}
                  x={getPointX(index, data.length)}
                  y="226"
                  textAnchor={index === 0 ? "start" : index === data.length - 1 ? "end" : "middle"}
                  fill={isDark ? "#94a3b8" : "#64748b"}
                  fontSize="12"
                  fontWeight="700"
                >
                  {point.label}
                </text>
              ) : null)}
            </svg>
          )}
        </div>
      </div>
    </motion.section>
  );
}
