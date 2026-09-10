"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { BackOfficeShell, type BackOfficeShellContext } from "@/src/components/layout/BackOfficeShell";
import { formatRedemptionMode, getPointsPrograms, type LoyaltyPointsProgramList } from "@/src/features/loyalty/api";

function dateTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "-"
    : new Intl.DateTimeFormat(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }).format(date);
}

export function LoyaltySummaryWorkspace() {
  return (
    <BackOfficeShell activeItem="loyalty">
      {(context) => <LoyaltySummaryContent {...context} />}
    </BackOfficeShell>
  );
}

function LoyaltySummaryContent({ capabilities, selectedStore, theme }: BackOfficeShellContext) {
  const isDark = theme === "dark";
  const panel = isDark ? "border-slate-400/15 bg-[#0f172a]" : "border-[#ded8f3] bg-white";
  const nested = isDark ? "border-slate-400/15 bg-white/[0.03]" : "border-[#ded8f3] bg-[#fbfaff]";
  const muted = isDark ? "text-slate-400" : "text-slate-500";
  const border = isDark ? "border-slate-400/15" : "border-[#ded8f3]";
  const hover = isDark ? "hover:bg-white/[0.04]" : "hover:bg-[#fbfaff]";
  const [programs, setPrograms] = useState<LoyaltyPointsProgramList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadPrograms = useCallback(async () => {
    if (!capabilities.loyalty.available) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(false);

    try {
      setPrograms(await getPointsPrograms(selectedStore.id));
    } catch {
      setError(true);
      setPrograms(null);
    } finally {
      setLoading(false);
    }
  }, [capabilities.loyalty.available, selectedStore.id]);

  useEffect(() => {
    queueMicrotask(() => void loadPrograms());
  }, [loadPrograms]);

  if (!capabilities.loyalty.available) {
    return (
      <section className={`rounded-[8px] border p-6 ${panel}`}>
        <h1 className="text-2xl font-bold tracking-normal">Loyalty Summary</h1>
        <p className={`mt-2 max-w-[720px] text-sm font-semibold leading-6 ${muted}`}>
          Manage customer loyalty tools and rewards for this store.
        </p>
        <div className={`mt-8 rounded-[8px] border p-5 ${nested}`}>
          <h2 className="text-base font-bold tracking-normal">Feature unavailable</h2>
          <p className={`mt-2 text-sm font-semibold leading-6 ${muted}`}>
            Loyalty is a paid service and is not active for the selected store.
          </p>
          <a href="/settings/store/services" className="mt-4 inline-flex h-10 items-center rounded-[7px] bg-[#4f2df2] px-4 text-sm font-bold text-white transition hover:bg-[#4322dd] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7c5cff]/35">
            Manage services
          </a>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-5">
      <div className={`rounded-[8px] border p-6 ${panel}`}>
        <h1 className="text-2xl font-bold tracking-normal">Loyalty Summary</h1>
        <p className={`mt-2 max-w-[720px] text-sm font-semibold leading-6 ${muted}`}>
          Manage customer loyalty tools and rewards for this store.
        </p>
      </div>

      <section className={`overflow-hidden rounded-[8px] border ${panel}`}>
        <div className={`border-b px-5 py-4 ${border}`}>
          <h2 className="text-base font-extrabold">Saved Points Programs</h2>
        </div>
        {loading ? (
          <div className="flex items-center gap-2 p-5 text-sm font-bold">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Loading programs...
          </div>
        ) : error ? (
          <div className="p-5">
            <p className="text-sm font-bold text-red-500">Unable to load loyalty programs.</p>
            <button type="button" onClick={() => void loadPrograms()} className="mt-3 h-10 rounded-[7px] bg-[#4f2df2] px-4 text-sm font-bold text-white">
              Retry
            </button>
          </div>
        ) : programs?.items.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr className={`border-b text-xs font-extrabold uppercase ${border} ${muted}`}>
                  <th className="px-4 py-3">Program Name</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Redemption Mode</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Last Updated</th>
                </tr>
              </thead>
              <tbody>
                {programs.items.map((program) => (
                  <tr key={program.id} className={`border-b ${border} ${hover}`}>
                    <td className="px-4 py-3 font-semibold">{program.name}</td>
                    <td className="px-4 py-3 font-semibold">Points Program</td>
                    <td className="px-4 py-3 font-semibold">{formatRedemptionMode(program.redemptionMode)}</td>
                    <td className="px-4 py-3 font-semibold">{program.isActive ? "Active" : "Inactive"}</td>
                    <td className="px-4 py-3 font-semibold">{dateTime(program.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-5">
            <p className={`text-sm font-semibold ${muted}`}>No points programs have been saved yet.</p>
          </div>
        )}
      </section>
    </section>
  );
}
