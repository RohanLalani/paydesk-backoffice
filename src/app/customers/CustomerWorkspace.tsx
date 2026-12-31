"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, X } from "lucide-react";
import { BackOfficeShell } from "@/src/components/layout/BackOfficeShell";
import { apiClient } from "@/src/lib/apiClient";

type Report = "customers" | "earned" | "spent";
type Row = {
  id: string;
  name: string;
  phone: string;
  number: string;
  email?: string;
  tier?: string;
  date: string;
  joined: string;
  last: string;
  balance: number;
  earned: number;
  spent: number;
  total: number;
  customers: number;
  transactions: number;
};
type Result = { items: Row[]; total: number; loyalty: boolean; timeZone: string };
const titles = { customers: "Customers", earned: "Rewards Earned", spent: "Rewards Spent" };
const blank = { name: "", phone: "", from: "", to: "" };
const format = new Intl.NumberFormat("en-US");
const dateFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "short",
  day: "numeric",
  year: "numeric",
});
const field = "h-9 min-w-0 rounded-md border border-line bg-control px-3 text-sm font-normal text-foreground";
const button =
  "inline-flex h-9 items-center justify-center rounded-md border border-line bg-surface px-3 text-sm font-semibold hover:bg-tint disabled:opacity-45";
const muted = "text-[var(--secondary)]";

function phone(raw: string) {
  const digits = raw.replace(/\D/g, "").replace(/^(?:001|0111|1)(?=\d{10}$)/, "");
  return digits.length === 10 ? digits.replace(/^(\d{3})(\d{3})(\d{4})$/, "($1) $2-$3") : raw;
}
function value(row: Row, key: keyof Row) {
  const item = row[key];
  if (item == null || item === "") return "—";
  if (typeof item === "number") return format.format(item);
  if (key === "phone") return phone(item);
  if (["last", "date", "joined"].includes(key)) return dateFormat.format(new Date(item));
  return item;
}

export function CustomerWorkspace({ report }: { report: Report }) {
  return (
    <BackOfficeShell activeItem="customers" requiredPermission="manage_customers">
      {({ selectedStore }) => (
        <ReportTable key={selectedStore.id + report} storeId={selectedStore.id} report={report} />
      )}
    </BackOfficeShell>
  );
}

function ReportTable({ storeId, report }: { storeId: string; report: Report }) {
  const directory = report === "customers";
  const [daily, setDaily] = useState(false);
  const [filters, setFilters] = useState(blank);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(25);
  const [sort, setSort] = useState(directory ? "name" : "total");
  const [direction, setDirection] = useState(directory ? "asc" : "desc");
  const [retry, setRetry] = useState(0);
  const [response, setResponse] = useState<{ key: string; data?: Result; error?: string }>();
  const [detail, setDetail] = useState<Row>();
  const dialog = useRef<HTMLDialogElement>(null);
  const query = new URLSearchParams({
    report,
    view: daily ? "daily" : "customer",
    page: String(page),
    size: String(size),
    sort,
    direction,
  });
  for (const [k, v] of Object.entries(filters))
    if (v.trim() && !(daily && (k === "phone" || k === "name"))) query.set(k, v.trim());
  const url = `/customer/store/${encodeURIComponent(storeId)}/report?${query}`;
  const key = url + "#" + retry;
  const invalid = filters.to && filters.from > filters.to;
  const current = response?.key === key ? response : undefined;
  const data = current?.data;
  const error = invalid ? "The end date must be on or after the start date." : current?.error;
  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / size));

  useEffect(() => {
    if (invalid) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      apiClient<Result>(url, { signal: controller.signal, cache: "no-store" })
        .then((data) => {
          if (!controller.signal.aborted) setResponse({ key, data });
        })
        .catch((e) => {
          if (!controller.signal.aborted)
            setResponse({ key, error: e instanceof Error ? e.message : "Unable to load this report." });
        });
    }, 220);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [url, key, invalid]);

  function change(next: typeof filters) {
    setFilters(next);
    setPage(1);
  }
  function switchView(next: boolean) {
    if (next === daily) return;
    setDaily(next);
    change({ ...filters, name: "", phone: "" });
    setSort(next ? "date" : "total");
    setDirection("desc");
  }
  function input(k: keyof typeof blank, label: string, type: string, placeholder?: string) {
    return (
      <label className="grid min-w-0 gap-1.5 text-xs font-semibold">
        {label}
        <input
          className={field}
          type={type}
          placeholder={placeholder}
          autoComplete="off"
          maxLength={120}
          min={k === "to" ? filters.from : undefined}
          max={k === "from" ? filters.to : undefined}
          value={filters[k]}
          onChange={(e) => change({ ...filters, [k]: e.target.value })}
        />
      </label>
    );
  }
  const columns: [keyof Row, string][] = daily
    ? [["date", "Date"]]
    : [
        ["name", "Customer"],
        ["phone", "Phone number"],
      ];
  if (directory) {
    if (data?.loyalty) columns.push(["balance", "Balance"], ["earned", "Earned"], ["spent", "Spent"]);
    columns.push(["last", "Last transaction"], ["joined", "Registered"], ["number", "Customer ID"]);
  } else {
    columns.push(["total", report === "earned" ? "Points earned" : "Points spent"]);
    if (daily) columns.push(["customers", "Unique customers"]);
    columns.push(["transactions", "Transactions"]);
    if (!daily) columns.push(["last", report === "earned" ? "Last earned" : "Last redeemed"]);
  }
  const filtered = Object.values(filters).some(Boolean);
  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-bold">{titles[report]}</h1>
        {!directory && (
          <div
            role="group"
            aria-label="Group rewards by"
            className="inline-flex rounded-lg border border-line bg-surface p-1"
          >
            {["Customer", "Daily"].map((label, i) => (
              <button
                key={label}
                aria-pressed={daily === !!i}
                onClick={() => switchView(!!i)}
                className="rounded-md px-4 py-1.5 text-sm font-semibold hover:bg-tint aria-pressed:bg-action aria-pressed:text-white"
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </header>
      <div className="flex flex-wrap items-end gap-3 border-y border-line py-4 [&>label]:w-[calc(50%_-_0.375rem)] sm:[&>label]:w-40">
        {!daily && (
          <>
            {input("name", "Customer name", "search", "Search by name")}
            {input("phone", "Phone number", "tel", "(555) 123-4567")}
          </>
        )}
        {!directory && (
          <>
            {input("from", "From", "date")}
            {input("to", "To", "date")}
          </>
        )}
        <button
          className="h-9 whitespace-nowrap text-sm font-semibold text-accent hover:underline disabled:text-[var(--secondary)] disabled:no-underline"
          disabled={!filtered}
          onClick={() => change(blank)}
        >
          Clear Filters
        </button>
      </div>
      {error ? (
        <div role="alert" className="flex flex-wrap items-center gap-4 text-sm">
          <span className="text-danger">{error}</span>
          {!invalid && (
            <button className={button} onClick={() => setRetry(retry + 1)}>
              Retry
            </button>
          )}
        </div>
      ) : !data ? (
        <p role="status" className={muted}>
          Loading {titles[report].toLowerCase()}…
        </p>
      ) : (
        <>
          <div className={"flex flex-wrap justify-between gap-2 text-sm " + muted}>
            <p role="status">
              <strong className="text-foreground">{format.format(data.total)}</strong>{" "}
              {daily ? (data.total === 1 ? "day" : "days") : data.total === 1 ? "customer" : "customers"}
            </p>
            {!directory && (
              <p>
                {!filters.from && !filters.to ? "All time · " : ""}
                {data.timeZone}
              </p>
            )}
          </div>
          <div className="overflow-x-auto rounded-lg border border-line bg-surface">
            <table className="w-full whitespace-nowrap text-left text-sm tabular-nums">
              <caption className="sr-only">
                {titles[report]} by {daily ? "date" : "customer"}
              </caption>
              <thead className="bg-tint text-xs">
                <tr>
                  {columns.map(([k, label]) => {
                    const Icon = sort !== k ? ArrowUpDown : direction === "asc" ? ArrowUp : ArrowDown;
                    const right = [
                      "balance",
                      "spent",
                      "earned",
                      "total",
                      "customers",
                      "transactions",
                    ].includes(k);
                    return (
                      <th
                        key={k}
                        scope="col"
                        aria-sort={
                          sort === k ? (direction === "asc" ? "ascending" : "descending") : undefined
                        }
                        className={"px-3 font-semibold " + (right ? "text-right" : "")}
                      >
                        <button
                          className="inline-flex h-10 items-center gap-1.5 hover:text-accent"
                          onClick={() => {
                            setDirection(
                              sort === k
                                ? direction === "asc"
                                  ? "desc"
                                  : "asc"
                                : ["name", "phone", "number"].includes(k)
                                  ? "asc"
                                  : "desc",
                            );
                            setSort(k);
                            setPage(1);
                          }}
                        >
                          {label}
                          <Icon
                            aria-hidden
                            className={"size-3.5 " + (sort === k ? "text-accent" : "opacity-55")}
                          />
                        </button>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {data.items.map((row) => (
                  <tr key={daily ? row.date : row.id} className="border-t border-line hover:bg-tint">
                    {columns.map(([k]) => (
                      <td
                        key={k}
                        className={
                          "h-12 px-3 " +
                          (typeof row[k] === "number" ? "text-right " : "") +
                          (k === "total" || k === "balance" ? "font-semibold" : "")
                        }
                      >
                        {k === "name" && directory ? (
                          <>
                            <button
                              className="block text-left font-semibold text-accent hover:underline"
                              onClick={() => {
                                setDetail(row);
                                dialog.current?.showModal();
                              }}
                            >
                              {row.name}
                            </button>
                            {row.email && (
                              <span className={"block max-w-44 truncate text-xs " + muted} title={row.email}>
                                {row.email}
                              </span>
                            )}
                          </>
                        ) : (
                          value(row, k)
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {!data.items.length && (
              <div className="border-t border-line p-8 text-center text-sm">
                <p className="font-semibold">
                  {filtered
                    ? "No results match these filters."
                    : directory
                      ? "No customers at this store yet."
                      : `No points ${report} yet.`}
                </p>
                {filtered && (
                  <button className="mt-2 text-accent hover:underline" onClick={() => change(blank)}>
                    Clear Filters
                  </button>
                )}
              </div>
            )}
          </div>
          <footer className="flex flex-wrap items-center justify-end gap-3 text-sm">
            <label className="mr-auto flex items-center gap-2">
              Rows per page
              <select
                className={field}
                value={size}
                onChange={(e) => {
                  setSize(+e.target.value);
                  setPage(1);
                }}
              >
                {[25, 50, 100].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <span>
              Page {page} of {pages}
            </span>
            <button
              aria-label="Previous page"
              className={button}
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              aria-label="Next page"
              className={button}
              disabled={page >= pages}
              onClick={() => setPage(page + 1)}
            >
              <ChevronRight className="size-4" />
            </button>
          </footer>
        </>
      )}
      <dialog
        ref={dialog}
        onClose={() => setDetail(undefined)}
        aria-labelledby="customer-name"
        className="m-auto w-[min(92vw,28rem)] rounded-xl border border-line bg-surface p-6 text-foreground backdrop:bg-black/40"
      >
        {detail && (
          <>
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 id="customer-name" className="break-words font-semibold">
                {detail.name}
              </h2>
              <button aria-label="Close details" className={button} onClick={() => dialog.current?.close()}>
                <X className="size-4" />
              </button>
            </div>
            <dl className="divide-y divide-line text-sm">
              {[...columns.slice(1), ["email", "Email"] as const, ["tier", "Store tier"] as const].map(
                ([k, label]) => (
                  <div key={k} className="flex justify-between gap-4 py-2.5">
                    <dt className={muted}>{label}</dt>
                    <dd className="min-w-0 break-all text-right">{value(detail, k)}</dd>
                  </div>
                ),
              )}
            </dl>
          </>
        )}
      </dialog>
    </section>
  );
}
