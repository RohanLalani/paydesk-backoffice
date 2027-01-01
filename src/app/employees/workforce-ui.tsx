import { useEffect, useRef, type ReactNode } from "react";
import { X, ArrowUpDown, ArrowDown, ArrowUp } from "lucide-react";

export type Row = {
  id: string;
  name: string;
  status: string;
  assignmentId: string;
  start: string;
  end: string;
  date: string;
  minutes: number;
  cost: number | null;
  gross: number;
  regular: number;
  overtime: number;
  net: number;
  deductions: number;
  scheduled: number;
  sales: number;
  enabled: boolean;
  staffId: string;
  account: string;
  role: string;
  verified: boolean;
  kind: string;
  day: string;
  reason?: string;
  locked?: boolean;
  errors?: string[];
  shifts?: Row[];
  leave?: Row[];
  daily?: Row[];
  wages?: Row[];
  employees?: Row[];
  permissions?: string[];
  stores?: string[];
  breaks?: Row[];
  adjustments?: Record<string, number | string | null>;
  [key: string]: unknown;
};
export type Options = {
  departments: Row[];
  workers: Row[];
  owner: boolean;
  permissions: string[];
  zone: string;
  settings?: Row;
};
export type Result = {
  items: Row[];
  total: number;
  minutes?: number;
  cost?: number | null;
  balances?: Row[];
  metrics?: Record<string, number>;
  totals?: Row;
  series?: Row[];
  missing?: boolean;
};
export type Col = [string, string];
export const titles = {
  employees: "Employee Details",
  schedule: "Shift Scheduler",
  attendance: "Attendance",
  timesheets: "Timesheets",
  "time-off": "Time Off",
  payroll: "Payroll Generator",
  history: "Payroll History",
  labor: "Labor Reports",
};
export type Section = keyof typeof titles;
export const btn =
  "inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-line bg-surface px-3 text-sm font-semibold hover:bg-tint disabled:opacity-50";
export const primary =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-action px-4 text-sm font-semibold text-white hover:bg-action-hover disabled:opacity-50";
export const link = "text-sm font-semibold text-accent hover:underline disabled:opacity-50";
export const field =
  "min-w-0 w-full rounded-md border border-line bg-control px-2.5 text-sm font-normal text-foreground h-9";
export const muted = "text-sm text-[var(--secondary)]";
export const frequencies = ["Weekly", "Biweekly", "Semimonthly", "Monthly"];
export const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const types = ["Full-time", "Part-time", "Temporary"],
  statuses = ["Active", "Inactive", "Terminated"];
export function short(v: unknown) {
  return typeof v === "string" || typeof v === "number" ? String(v) : "";
}
export const iso = (d: Date) => d.toISOString().slice(0, 10);
export function move(d: string, n: number) {
  return iso(new Date(Date.parse(d) + n * 86400000));
}
export function local(v: unknown, z: string) {
  if (!v) return "";
  const f = new Intl.DateTimeFormat("sv-SE", {
    timeZone: z,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  return f.format(new Date(String(v))).replace(" ", "T");
}
export const today = (z: string) => local(new Date().toISOString(), z).slice(0, 10);
export function range(date: string, mode: string) {
  const d = new Date(date),
    month = date.slice(0, 7) + "-01";
  if (mode === "Monthly")
    return { start: month, end: iso(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0))) };
  if (mode === "Daily") return { start: date, end: date };
  if (mode === "Semimonthly")
    return d.getUTCDate() <= 15
      ? { start: month, end: move(month, 14) }
      : { start: move(month, 15), end: iso(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0))) };
  const start = move(date, -((d.getUTCDay() + 6) % 7));
  return { start, end: move(start, mode === "Biweekly" ? 13 : 6) };
}
export const hours = (n: unknown) => (typeof n === "number" ? (n / 60).toFixed(2) : "—");
export const cash = (n: unknown) =>
  typeof n === "number" ? (n / 100).toLocaleString("en-US", { style: "currency", currency: "USD" }) : "—";
export const displayDate = (v: string) =>
  v
    ? new Date(v.slice(0, 10) + "T12:00:00Z").toLocaleDateString("en-US", {
        timeZone: "UTC",
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "—";
const money = [
  "gross",
  "net",
  "deductions",
  "sales",
  "regularPay",
  "overtimePay",
  "additional",
  "cents",
  "cost",
];
const lengths = ["regular", "overtime", "minutes", "breakMinutes", "remaining"];
export function phone(v: unknown) {
  const digits = short(v)
    .replace(/\D/g, "")
    .replace(/^1(?=\d{10}$)/, "");
  return digits.length === 10 ? digits.replace(/(\d{3})(\d{3})(\d{4})/, "($1) $2-$3") : short(v);
}
export function value(r: Row, k: string, z: string) {
  const v = r[k];
  if (k === "start" && r.day && !v) return "Unavailable";
  if (k === "phone" && v) return phone(v);
  if (v == null || v === "") return "—";
  if (money.includes(k)) return cash(v);
  if (lengths.includes(k) || (k === "scheduled" && typeof v === "number")) return hours(v);
  if (k === "percent") return Number(v).toFixed(2) + "%";
  if (k === "day" && String(v).length === 1) return weekdays[Number(v) - 1];
  if (["start", "end", "scheduled"].includes(k) && String(v).includes("T"))
    return local(v, z).slice(11) + (k === "end" && local(v, z).slice(0, 10) !== r.date ? " +1" : "");
  if (/^\d{4}-\d\d-\d\d$/.test(short(v))) return displayDate(String(v));
  if (k === "role" && v === "employee") return "Cashier";
  return short(v);
}
export function DataTable({
  cols,
  rows,
  zone,
  actions,
  sort,
  direction,
  onSort,
  choose,
  checked,
  onOpen,
  empty = "No records for this selection.",
}: {
  cols: Col[];
  rows: Row[];
  zone: string;
  actions?: (row: Row) => ReactNode;
  sort?: string;
  direction?: string;
  onSort?: (key: string) => void;
  choose?: (id: string) => void;
  checked?: string[];
  onOpen?: (row: Row) => void;
  empty?: string;
}) {
  const align = (k: string) =>
    money.includes(k) || lengths.includes(k) || k === "percent" ? "text-right" : "text-left";
  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-surface">
      <table className="w-full whitespace-nowrap text-left text-sm tabular-nums">
        <thead className="bg-tint text-xs">
          <tr>
            {choose && <th className="px-3">Select</th>}
            {cols.map(([k, label]) => {
              const Icon = sort === k ? (direction === "desc" ? ArrowDown : ArrowUp) : ArrowUpDown;
              return (
                <th
                  key={k}
                  aria-sort={sort === k ? (direction === "desc" ? "descending" : "ascending") : undefined}
                  className={"h-10 px-3 font-semibold " + align(k)}
                >
                  {onSort ? (
                    <button className="inline-flex items-center gap-1" onClick={() => onSort(k)}>
                      {label}
                      <Icon className="size-3 opacity-60" />
                    </button>
                  ) : (
                    label
                  )}
                </th>
              );
            })}
            {actions && <th className="px-3 text-right">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id ?? i} className="border-t border-line hover:bg-tint">
              {choose && (
                <td className="px-3">
                  <input
                    aria-label={"Select " + r.name}
                    type="checkbox"
                    checked={checked?.includes(r.id) ?? false}
                    disabled={r.status === "Locked"}
                    onChange={() => choose(r.id)}
                  />
                </td>
              )}
              {cols.map(([k], j) => (
                <td key={k} className={"h-11 px-3 py-1.5 " + align(k)}>
                  {j === 0 && onOpen ? (
                    <button className={link} onClick={() => onOpen(r)}>
                      {value(r, k, zone)}
                    </button>
                  ) : k === "id" ? (
                    <span title={short(r.id)}>…{short(r.id).slice(-8)}</span>
                  ) : k === "status" ? (
                    <span
                      className={
                        "text-xs font-semibold " +
                        (["Active", "Approved", "Paid", "Published", "Completed"].includes(r.status)
                          ? "text-accent"
                          : ["Absent", "Rejected", "Incomplete", "Voided", "Terminated"].includes(r.status)
                            ? "text-danger"
                            : "")
                      }
                    >
                      {r.status}
                    </span>
                  ) : (
                    value(r, k, zone)
                  )}
                </td>
              ))}
              {actions && (
                <td className="px-3">
                  <div className="flex justify-end gap-3">{actions(r)}</div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p className={"border-t border-line px-4 py-9 text-center " + muted}>{empty}</p>}
    </div>
  );
}
export function Modal({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="work-title"
      onCancel={close}
      className="m-auto max-h-[88dvh] w-[min(94vw,48rem)] overflow-y-auto rounded-xl border border-line bg-surface text-foreground backdrop:bg-black/45"
    >
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-surface px-6 py-4">
        <h2 className="text-lg font-semibold" id="work-title">
          {title}
        </h2>
        <button onClick={close} aria-label="Close" className={btn}>
          <X className="size-4" />
        </button>
      </header>
      <div className="space-y-5 p-6">{children}</div>
    </dialog>
  );
}
export function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export function csv(rows: Row[], cols: Col[], zone: string, file: string) {
  const quote = (s: string) =>
    '"' + (/^[\s]*[=+@-]/.test(s) && !/^-[\d.]+$/.test(s) ? "'" : "") + s.replaceAll('"', '""') + '"';
  save(
    new Blob(
      [
        "\ufeff" +
          [cols.map((c) => c[1]), ...rows.map((r) => cols.map(([k]) => value(r, k, zone)))]
            .map((line) => line.map(quote).join(","))
            .join("\r\n"),
      ],
      { type: "text/csv;charset=utf-8" },
    ),
    file + ".csv",
  );
}
