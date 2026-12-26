"use client";

import { PackagePlus } from "lucide-react";
import { BackOfficeShell } from "@/src/components/layout/BackOfficeShell";
import { ProductsSidebar } from "@/src/components/layout/ProductsSidebar";

export default function NewProductPage() {
  return (
    <BackOfficeShell
      activeItem="products"
      requiredPermission="manage_products"
      sectionSidebar={({ theme }) => <ProductsSidebar theme={theme} />}
    >
      {({ theme }) => {
        const isDark = theme === "dark";

        return (
          <section className={`rounded-[8px] border p-6 ${isDark ? "border-slate-400/15 bg-raised" : "border-line bg-white"}`}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h1 className="text-2xl font-bold tracking-normal">New Product</h1>
                <p className={`mt-2 max-w-[680px] text-sm font-semibold leading-6 ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                  Create product records from the Products workspace.
                </p>
              </div>
              <span className="grid size-11 shrink-0 place-items-center rounded-[8px] bg-action text-white">
                <PackagePlus className="size-5" aria-hidden="true" />
              </span>
            </div>
          </section>
        );
      }}
    </BackOfficeShell>
  );
}
