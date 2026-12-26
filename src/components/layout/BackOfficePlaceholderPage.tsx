"use client";

import Link from "next/link";
import { BackOfficeShell, type BackOfficeShellContext } from "@/src/components/layout/BackOfficeShell";
import type { BackOfficeNavKey } from "@/src/components/layout/BackOfficeSidebar";

export function BackOfficePlaceholderPage({
  activeItem,
  title,
  description,
  unavailable,
  actionHref,
  actionLabel,
}: {
  activeItem: BackOfficeNavKey;
  title: string;
  description: string;
  unavailable?: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <BackOfficeShell activeItem={activeItem}>
      {({ theme }: BackOfficeShellContext) => {
        const isDark = theme === "dark";

        return (
          <section className={`rounded-[8px] border p-6 ${isDark ? "border-slate-400/15 bg-raised" : "border-line bg-white"}`}>
            <h1 className="text-2xl font-bold tracking-normal">{title}</h1>
            <p className={`mt-2 max-w-[720px] text-sm font-semibold leading-6 ${isDark ? "text-slate-400" : "text-slate-500"}`}>
              {description}
            </p>
            <div className={`mt-5 border-t pt-5 ${isDark ? "border-slate-400/15" : "border-line"}`}>
              <h2 className="text-base font-bold tracking-normal">
                {unavailable ? "Feature unavailable" : "Coming soon"}
              </h2>
              {unavailable && <p className={`mt-2 text-sm font-semibold leading-6 ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                {unavailable}
              </p>}
              {actionHref && actionLabel ? (
                <Link
                  href={actionHref}
                  className="mt-4 inline-flex h-10 items-center rounded-[7px] bg-action px-4 text-sm font-bold text-white transition hover:bg-action-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/35"
                >
                  {actionLabel}
                </Link>
              ) : null}
            </div>
          </section>
        );
      }}
    </BackOfficeShell>
  );
}
