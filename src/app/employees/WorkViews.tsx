import { type ReactNode } from "react";
import {
  type Row,
  type Result,
  type Col,
  type Options,
  DataTable,
  btn,
  link,
  muted,
  cash,
  hours,
  local,
  move,
  displayDate,
  short,
  csv,
  weekdays,
} from "./workforce-ui";
import { type Dialog } from "./WorkForm";

export function Calendar({
  data,
  zone,
  start,
  end,
  mode,
  open,
}: {
  data: Result;
  zone: string;
  start: string;
  end: string;
  mode: string;
  open: (r: Row | undefined, id: string, date: string) => void;
}) {
  const dates: string[] = [];
  for (let day = start; day <= end; day = move(day, 1)) dates.push(day);
  const tag = (s: Row, id: string, label?: string) => (
    <button
      key={s.id}
      onClick={() => open(s, id, s.date)}
      className={
        "mb-1 block w-full rounded border-l-2 px-2 py-1.5 text-left text-xs " +
        (s.status === "Draft"
          ? "border-dashed border-[var(--secondary)] bg-background"
          : "border-accent bg-tint text-accent")
      }
    >
      {label && <span className="block font-semibold">{label}</span>}
      {local(s.start, zone).slice(11)} – {local(s.end, zone).slice(11)}
      {local(s.end, zone).slice(0, 10) !== s.date ? " +1" : ""}
      <span className="block">{s.status}</span>
    </button>
  );
  const cell = (w: Row, d: string, month = false) => (
    <div key={w.id}>
      {w.leave?.some((l) => l.start <= d && l.end >= d) && (
        <p className="text-xs font-semibold text-accent">{month ? w.name + " · " : ""}Time off</p>
      )}
      {w.shifts
        ?.filter((s) => s.date === d || (s.date < start && d === start))
        .map((s) => tag(s, w.id, month ? w.name : undefined))}
    </div>
  );
  return (
    <>
      <div className="flex flex-wrap gap-6 text-sm">
        <span>
          Scheduled <b>{hours(data.minutes)} h</b>
        </span>
        {data.cost != null && (
          <span>
            Estimated base cost <b>{cash(data.cost)}</b>
          </span>
        )}
      </div>
      <div className="overflow-auto rounded-lg border border-line bg-surface">
        {mode === "Monthly" ? (
          <div className="grid min-w-[800px] grid-cols-7">
            {weekdays.map((d) => (
              <div key={d} className="bg-tint p-2 text-xs font-semibold">
                {d}
              </div>
            ))}
            {dates.map((d, i) => (
              <div
                key={d}
                style={i === 0 ? { gridColumnStart: ((new Date(d).getUTCDay() + 6) % 7) + 1 } : undefined}
                className="min-h-24 border-r border-t border-line p-2"
              >
                <button className={link} onClick={() => open(undefined, "", d)}>
                  {Number(d.slice(8))}
                </button>
                {data.items.map((w) => cell(w, d, true))}
              </div>
            ))}
          </div>
        ) : (
          <table className="w-full table-fixed text-left" style={{ minWidth: mode === "Daily" ? 400 : 930 }}>
            <thead className="bg-tint text-xs">
              <tr>
                <th className="w-40 p-3">Employee</th>
                {dates.map((d) => (
                  <th key={d} className="p-2">
                    {new Date(d).toLocaleDateString("en-US", {
                      weekday: "short",
                      day: "numeric",
                      timeZone: "UTC",
                    })}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.items.map((w) => (
                <tr key={w.id} className="border-t border-line">
                  <th className="p-3 text-sm font-semibold">
                    {w.name}
                    <span className={"block font-normal " + muted}>{hours(w.minutes)} h</span>
                  </th>
                  {dates.map((d) => (
                    <td key={d} className="group border-l border-line p-1.5 align-top">
                      {cell(w, d)}
                      <button
                        className="w-full rounded py-1 text-sm text-accent hover:bg-tint"
                        onClick={() => open(undefined, w.id, d)}
                        aria-label={"Add shift for " + w.name + " on " + d}
                      >
                        +
                      </button>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {!data.items.length && <p className={"p-6 " + muted}>No employees in this selection.</p>}
      </div>
    </>
  );
}
export function Metrics({ data }: { data: Result }) {
  const t = data.totals;
  const stats = t
    ? {
        Scheduled: hours(t.scheduled) + " h",
        Actual: hours(t.minutes) + " h",
        Regular: hours(t.regular) + " h",
        Overtime: hours(t.overtime) + " h",
        "Estimated gross": data.missing ? "Unavailable" : cash(t.gross),
        "Labor / net sales": data.missing || t.percent == null ? "—" : Number(t.percent).toFixed(1) + "%",
      }
    : data.metrics;
  if (!stats) return null;
  return (
    <dl className="flex flex-wrap gap-x-7 gap-y-3 border-y border-line py-4">
      {Object.entries(stats).map(([k, v]) => (
        <div key={k}>
          <dt className={muted}>{k}</dt>
          <dd className="mt-1 text-lg font-semibold tabular-nums">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
export function Trends({ series }: { series: Row[] }) {
  function chart(title: string, keys: string[]) {
    const max = Math.max(1, ...series.flatMap((s) => keys.map((k) => Number(s[k]))));
    return (
      <figure key={title} className="min-w-0">
        <figcaption className="mb-3 text-sm font-semibold">{title}</figcaption>
        <svg
          role="img"
          aria-label={title}
          className="h-24 w-full border-b border-line"
          viewBox="0 0 300 100"
          preserveAspectRatio="none"
        >
          {keys.map((k, j) =>
            series.map((s, i) => {
              const width = 300 / series.length,
                bar = width / (keys.length + 0.35),
                v = Number(s[k]);
              return (
                <rect
                  key={k + i}
                  x={i * width + j * bar}
                  width={bar}
                  y={100 - (98 * v) / max}
                  height={(98 * v) / max}
                  fill={j ? "#6895bc" : "var(--accent)"}
                >
                  <title>
                    {s.name + " · " + k + " " + (["gross", "sales"].includes(k) ? cash(v) : hours(v) + " h")}
                  </title>
                </rect>
              );
            }),
          )}
        </svg>
        <div className={"mt-1 flex justify-between " + muted}>
          <span>{displayDate(series[0].name)}</span>
          <span>{displayDate(series.at(-1)?.name ?? "")}</span>
        </div>
      </figure>
    );
  }
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {chart("Daily labor cost", ["gross"])}
      {chart("Scheduled vs. actual hours", ["scheduled", "minutes"])}
      {chart("Labor cost vs. net sales", ["gross", "sales"])}
    </div>
  );
}
export const payCols: Col[] = [
  ["name", "Employee"],
  ["regular", "Regular h"],
  ["overtime", "OT h"],
  ["regularPay", "Regular pay"],
  ["overtimePay", "OT pay"],
  ["additional", "Additional"],
  ["gross", "Gross"],
  ["deductions", "Deductions"],
  ["net", "Net pay"],
];
export function Run({
  run,
  options,
  open,
  pdf,
}: {
  run: Row;
  options: Options;
  open: (d: Dialog) => void;
  pdf: (id: string, who?: string) => void;
}) {
  const draft = run.status === "Draft",
    final = ["Finalized", "Paid"].includes(run.status);
  const allowed = (k: string) => options.permissions.includes(k);
  function action(key: string, label: string, message: string) {
    return (
      <button
        className={btn}
        onClick={() => open({ action: key, title: label, data: { id: run.id }, message })}
      >
        {label}
      </button>
    );
  }
  const people = run.employees ?? [];
  return (
    <section className="space-y-4 border-t border-line pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">
            {displayDate(run.start)} – {displayDate(run.end)} · {run.status}
          </h2>
          <p className={muted}>
            Pay date {displayDate(short(run.payDate))} · {people.length}{" "}
            {people.length === 1 ? "employee" : "employees"}
          </p>
        </div>
        <button className={link} onClick={() => csv(people, payCols, options.zone, "payroll-" + run.id)}>
          Export CSV
        </button>
      </div>
      {!final && run.status !== "Voided" && (
        <p className={muted}>
          Preview only. Confirm withholding for each employee. Finalization locks the hours and does not
          transfer funds.
        </p>
      )}
      <DataTable
        rows={people}
        cols={payCols}
        zone={options.zone}
        actions={(r) => (
          <>
            {draft && allowed("generate_payroll") && (
              <button
                className={link}
                onClick={() =>
                  open({
                    action: "adjust",
                    title: "Review earnings",
                    row: r,
                    data: { id: run.id, assignmentId: r.id },
                  })
                }
              >
                {r.adjustments?.tax == null ? "Verify pay" : "Edit pay"}
              </button>
            )}
            {final && allowed("view_payroll_history") && (
              <button className={link} onClick={() => pdf(run.id, r.id)}>
                Pay stub
              </button>
            )}
            <button className={link} onClick={() => open({ action: "breakdown", title: r.name, row: r })}>
              Details
            </button>
          </>
        )}
      />
      <div className="flex flex-wrap justify-end gap-6 text-sm tabular-nums">
        <span>Gross {cash(run.gross)}</span>
        <span>Deductions {cash(run.deductions)}</span>
        <b>Net {cash(run.net)}</b>
      </div>
      <div className="flex flex-wrap gap-2">
        {draft &&
          allowed("generate_payroll") &&
          action(
            "review",
            "Ready for Review",
            "Send this preview for final approval? Earnings will no longer be editable.",
          )}
        {run.status === "Ready for Review" &&
          allowed("finalize_payroll") &&
          action(
            "finalize",
            "Finalize payroll",
            "Lock approved hours and save immutable statements? This will not issue payment.",
          )}
        {["Draft", "Ready for Review"].includes(run.status) &&
          allowed("generate_payroll") &&
          action("discard", "Discard preview", "Keep a voided record and release this pay period?")}
        {final && allowed("view_payroll_history") && (
          <>
            <button className={btn} onClick={() => pdf(run.id)}>
              All pay stubs
            </button>
            <button className={btn} onClick={() => pdf(run.id, "summary")}>
              Summary PDF
            </button>
          </>
        )}
        {run.status === "Finalized" &&
          allowed("finalize_payroll") &&
          action("pay", "Record payment", "Confirm payment was made externally.")}
        {final &&
          allowed("finalize_payroll") &&
          action(
            "void",
            "Void payroll",
            "This releases the locked hours for reissue. It does not reverse any external transfers.",
          )}
      </div>
    </section>
  );
}
export function Definition({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="divide-y divide-line">
      {items.map(([label, v]) => (
        <div key={label} className="grid grid-cols-[minmax(7rem,1fr)_2fr] gap-4 py-2 text-sm">
          <dt className={muted}>{label}</dt>
          <dd className="break-words">{v || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
