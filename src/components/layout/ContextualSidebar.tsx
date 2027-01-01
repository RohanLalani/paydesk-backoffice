"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SecondaryNavigationItem } from "@/src/features/navigation/primaryNavigation";
import { resolveRouteMatch } from "@/src/features/navigation/routeMatching";
import type { PayDeskTheme } from "@/src/lib/theme";

export function ContextualSidebar({
  label,
  items,
  theme,
}: {
  label: string;
  items: SecondaryNavigationItem[];
  theme: PayDeskTheme;
}) {
  const pathname = usePathname();
  const activeItem = resolveRouteMatch(pathname, items);
  const isDark = theme === "dark";

  const panelClass = isDark
    ? "border-slate-400/15 bg-night text-foreground"
    : "border-line bg-background text-slate-950";
  const eyebrowClass = isDark ? "text-slate-300" : "text-slate-600";
  const inactiveClass = isDark
    ? "text-slate-300 hover:bg-white/[0.05] hover:text-white focus-visible:ring-accent/40"
    : "text-slate-600 hover:bg-tint hover:text-accent focus-visible:ring-accent/30";

  if (!items.length) {
    return null;
  }

  return (
    <aside className={`hidden w-[190px] xl:w-[214px] shrink-0 border-r px-2 py-5 lg:block lg:h-full lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain ${panelClass}`}>
      <p className={`px-2 text-[10px] font-extrabold uppercase tracking-[0.08em] ${eyebrowClass}`}>
        {label}
      </p>
      <nav className="mt-4 space-y-1" aria-label={label}>
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeItem?.href === item.href;

          return (
            <div key={item.href}>
              {item.href === "/employees/setup" && <p className={"mt-4 border-t border-line px-2 pt-4 pb-2 text-[10px] font-extrabold uppercase tracking-wide " + eyebrowClass}>Payroll &amp; Compliance</p>}
            <Link
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              title={item.label}
              className={`flex h-10 items-center gap-2 rounded-md px-2 text-[13px] font-medium transition focus-visible:outline-none focus-visible:ring-4 ${
                isActive
                  ? "bg-tint text-accent"
                  : inactiveClass
              }`}
            >
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              <span className="leading-tight">{item.label}</span>
            </Link></div>
          );
        })}
      </nav>
    </aside>
  );
}
