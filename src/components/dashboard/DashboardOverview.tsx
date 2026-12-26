"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { AuthAccount } from "@/src/features/auth/types";
import {
  buildDashboardMetrics,
  fetchDashboardOverview,
  mapRecentActivity,
} from "@/src/features/dashboard/api";
import type { DashboardRange } from "@/src/features/dashboard/types";
import type { PayDeskTheme } from "@/src/lib/theme";
import { MetricCard } from "@/src/components/dashboard/MetricCard";
import { QuickActions } from "@/src/components/dashboard/QuickActions";
import { RecentActivityCard } from "@/src/components/dashboard/RecentActivityCard";
import { SalesTrendCard } from "@/src/components/dashboard/SalesTrendCard";

type DashboardOverviewProps = {
  account: AuthAccount | null;
  storeId: string;
  theme: PayDeskTheme;
};

export function DashboardOverview({ account, storeId, theme }: DashboardOverviewProps) {
  const [range, setRange] = useState<DashboardRange>("today");
  const isDark = theme === "dark";
  const { data: summary, status, refetch } = useQuery({
    queryKey: ["dashboard", storeId, range],
    queryFn: ({ signal }) => fetchDashboardOverview(storeId, range, signal),
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const metrics = summary ? buildDashboardMetrics(summary) : [];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-bold">Store overview</h1>
        <QuickActions account={account} theme={theme} />
      </div>

      <section aria-label="Store metrics" aria-busy={status === "pending"} className="mt-5 grid empty:hidden grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-3 xl:grid-cols-6">
        {status === "pending"
          ? Array.from({ length: 6 }, (_, index) => (
              <div
                key={index}
                className={`min-h-[104px] animate-pulse ${
                  isDark ? "border-slate-400/15 bg-raised" : "border-line bg-white"
                }`}
              />
            ))
          : null}

        {status === "success" ? metrics.map((metric) => (
          <MetricCard key={metric.id} metric={metric} theme={theme} />
        )) : null}
      </section>

      {status === "error" ? (
        <div role="alert" className={`mt-7 rounded-[8px] border p-5 ${isDark ? "border-red-400/20 bg-red-950/20 text-red-100" : "border-red-200 bg-red-50 text-red-700"}`}>
          <p className="text-sm font-bold">Could not load dashboard analytics</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-4 h-10 rounded-[7px] bg-action px-4 text-sm font-bold text-white transition hover:bg-action-hover"
          >
            Retry
          </button>
        </div>
      ) : null}

      {status === "success" && summary ? (
        <section className="mt-5 grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
          <SalesTrendCard
            data={summary.salesTrend}
            theme={theme}
            rangeLabel={range}
            onRangeChange={setRange}
          />
          <RecentActivityCard
            activities={mapRecentActivity(summary)}
            inventoryAlerts={summary.inventoryAlerts}
            topProducts={summary.topProducts}
            theme={theme}
          />
        </section>
      ) : null}
    </div>
  );
}
