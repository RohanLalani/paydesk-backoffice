"use client";
import { Sandbox } from "./Sandbox";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { BackOfficeShell } from "@/src/components/layout/BackOfficeShell";
import { apiClient } from "@/src/lib/apiClient";
import { Calendar, Metrics, Run, Trends, Definition } from "./WorkViews";
import { type Dialog, WorkForm } from "./WorkForm";
import {
  type Row,
  type Result,
  type Col,
  type Options,
  type Section,
  titles,
  DataTable,
  btn,
  link,
  primary,
  muted,
  cash,
  hours,
  local,
  move,
  displayDate,
  short,
  today,
  range,
  field,
  types,
  statuses,
  frequencies,
  Modal,
  save,
  csv,
  phone,
} from "./workforce-ui";

const attendanceCols: Col[] = [
  ["name", "Employee"],
  ["date", "Date"],
  ["scheduled", "Scheduled start"],
  ["start", "Clock in"],
  ["end", "Clock out"],
  ["breakMinutes", "Break h"],
  ["minutes", "Worked h"],
  ["status", "Status"],
];
const columns: Record<string, Col[]> = {
  employees: [
    ["name", "Employee name"],
    ["id", "Employee ID"],
    ["phone", "Phone number"],
    ["role", "Role"],
    ["type", "Employment type"],
    ["hireDate", "Hire date"],
    ["status", "Status"],
  ],
  attendance: attendanceCols,
  timesheets: [
    ["name", "Employee"],
    ["regular", "Regular h"],
    ["overtime", "Overtime h"],
    ["breakMinutes", "Break h"],
    ["minutes", "Total h"],
    ["gross", "Est. gross"],
    ["status", "Approval"],
  ],
  "time-off": [
    ["name", "Employee"],
    ["kind", "Leave type"],
    ["start", "Start"],
    ["end", "End"],
    ["minutes", "Requested h"],
    ["status", "Status"],
  ],
  availability: [
    ["name", "Employee"],
    ["day", "Day or exception"],
    ["start", "Available from"],
    ["end", "Until"],
  ],
  history: [
    ["id", "Payroll ID"],
    ["start", "Period start"],
    ["end", "Period end"],
    ["payDate", "Pay date"],
    ["count", "Employees"],
    ["gross", "Gross pay"],
    ["deductions", "Deductions"],
    ["net", "Net pay"],
    ["status", "Status"],
  ],
  department: [
    ["name", "Department"],
    ["scheduled", "Scheduled h"],
    ["minutes", "Actual h"],
    ["overtime", "OT h"],
    ["gross", "Estimated labor"],
  ],
  labor: [
    ["name", "Employee"],
    ["scheduled", "Scheduled h"],
    ["minutes", "Actual h"],
    ["overtime", "OT h"],
    ["gross", "Estimated labor"],
  ],
  daily: [
    ["name", "Date"],
    ["scheduled", "Scheduled h"],
    ["minutes", "Actual h"],
    ["overtime", "OT h"],
    ["gross", "Estimated labor"],
    ["sales", "Net sales"],
    ["percent", "Labor %"],
  ],
  payroll: [
    ["start", "Period start"],
    ["end", "Period end"],
    ["status", "Status"],
  ],
};
const errorText = (e: unknown) => (e instanceof Error ? e.message : "Could not complete this action.");
const opt = (values: string[]) =>
  values.map((x) => (
    <option key={x} value={x}>
      {x === "employee" ? "Cashier" : x}
    </option>
  ));
export function Workforce({ section }: { section: Section }) {
  return (
    <BackOfficeShell activeItem="employees">
      {({ selectedStore, account }) => (
        <Workspace
          key={section + selectedStore.id}
          section={section}
          storeId={selectedStore.id}
          zone={selectedStore.timeZone ?? "UTC"}
          accountId={account?.id}
        />
      )}
    </BackOfficeShell>
  );
}
function Workspace({
  section,
  storeId,
  zone,
  accountId,
}: {
  section: Section;
  storeId: string;
  zone: string;
  accountId?: string;
}) {
  const root = "/workforce/" + encodeURIComponent(storeId) + "/";
  const directory = section === "employees",
    schedule = section === "schedule",
    payroll = section === "payroll",
    history = section === "history",
    leave = section === "time-off",
    labor = section === "labor",
    sheets = section === "timesheets",
    attendance = section === "attendance";
  const [tab, setTab] = useState(schedule ? "Weekly" : leave ? "requests" : "employee");
  const [frequency, setFrequency] = useState("Weekly");
  const [payDate, setPayDate] = useState(range(today(zone), "Weekly").end);
  const [filters, setFilters] = useState<Record<string, string>>(() => ({
    ...range(today(zone), history || directory ? "Monthly" : "Weekly"),
  }));
  const [page, setPage] = useState(1),
    [size, setSize] = useState(25);
  const [sort, setSort] = useState(""),
    [direction, setDirection] = useState("asc");
  const [checked, setChecked] = useState<string[]>([]);
  const [dialog, setDialog] = useState<Dialog>();
  const [run, setRun] = useState<Row>();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const [rev, refresh] = useState(0);
  const options = useQuery({
    queryKey: ["workforce", storeId, accountId, "options", rev],
    queryFn: ({ signal }) => apiClient<Options>(root + "options", { signal, cache: "no-store" }),
    retry: false,
    gcTime: 0,
  });
  const query = new URLSearchParams({ ...filters, tab, page: String(page), size: String(size), direction });
  if (sort) query.set("sort", sort);
  const path = root + section + "?" + query;
  const invalid = !directory && (!filters.start || !filters.end || filters.start > filters.end);
  const list = useQuery({
    queryKey: ["workforce", accountId, path, rev],
    queryFn: ({ signal }) => apiClient<Result>(path, { signal, cache: "no-store" }),
    enabled: !!options.data && !invalid,
    retry: false,
    gcTime: 0,
  });
  const o = options.data,
    rows = list.data;
  const z = o?.zone ?? zone;
  const can = (p: string) => !!o?.permissions.includes(p);
  const availability = leave && tab === "availability";
  const cols = (
    labor && tab === "department"
      ? columns.department
      : columns[availability ? "availability" : labor && tab === "daily" ? "daily" : section]
  )?.filter(([k]) => !sheets || k !== "gross" || can("view_compensation"));
  const period = { start: filters.start, end: filters.end };
  const pages = Math.max(1, Math.ceil((rows?.total ?? 0) / size));
  function change(values: Record<string, string>) {
    setFilters((f) => ({ ...f, ...values }));
    setPage(1);
    setChecked([]);
    setRun(undefined);
  }
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("employee");
    if (id) queueMicrotask(() => setFilters((f) => ({ ...f, employee: id })));
  }, []);
  function open(d: Dialog) {
    setError("");
    setMessage("");
    setDialog(d);
  }
  function edit(action: string, title: string, row?: Row, data?: Record<string, unknown>, message?: string) {
    open({ action, title, row, data, message });
  }
  async function perform(fn: () => Promise<void>) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await fn();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  function profile(id: string) {
    return perform(async () => {
      const row = await apiClient<Row>(root + "profile?id=" + encodeURIComponent(id));
      edit("profile", row.name, row);
    });
  }
  async function submit(body: Record<string, unknown>) {
    if (!dialog) return;
    const action = dialog.action;
    if (
      action === "employee" &&
      body.status !== "Active" &&
      !window.confirm("This removes access to the selected store. Continue?")
    )
      return;
    await perform(async () => {
      const result =
        action === "permissions"
          ? await apiClient<Row>("/permissions/store/" + storeId + "/staff/" + dialog.row?.staffId, {
              method: "PUT",
              body: { permissions: body.permissions },
            })
          : await apiClient<Row>(root + action, { method: "POST", body });
      setMessage(short(result.message) || "Changes saved.");
      setDialog(undefined);
      setChecked([]);
      refresh((n) => n + 1);
      if (result.employees) setRun(result);
      if (action === "employee" || action === "wage" || action === "permissions") {
        const p = await apiClient<Row>(
          root +
            "profile?id=" +
            encodeURIComponent(String(action === "employee" ? result.id : dialog.row?.id)),
        );
        setDialog({ action: "profile", title: p.name, row: p });
      }
    });
  }
  function pdf(id: string, who?: string) {
    return perform(async () =>
      save(
        await apiClient<Blob>(root + "statements/" + id + (who ? "?employee=" + who : ""), {
          cache: "no-store",
        }),
        "paydesk-" + id + "-" + (who ?? "statements") + ".pdf",
      ),
    );
  }
  async function exportAll() {
    await perform(async () => {
      const all: Row[] = [];
      let total = 1;
      const params = new URLSearchParams(query);
      params.set("size", "100");
      for (let n = 1; all.length < total; n++) {
        params.set("page", String(n));
        const data = await apiClient<Result>(root + section + "?" + params);
        total = data.total;
        if (!data.items.length) break;
        all.push(...data.items);
      }
      csv(all, cols, z, section);
    });
  }
  function navigate(n: number) {
    const anchor =
      tab === "Monthly"
        ? move(n > 0 ? period.end : period.start, n)
        : move(period.start, (tab === "Weekly" ? 7 : 1) * n);
    change(range(anchor, tab));
  }
  function tabs(labels: string[], values = labels) {
    return (
      <div className="flex gap-5 border-b border-line">
        {labels.map((label, i) => (
          <button
            key={label}
            aria-pressed={tab === values[i]}
            className="-mb-px border-b-2 border-transparent pb-2.5 text-sm font-semibold aria-pressed:border-accent aria-pressed:text-accent"
            onClick={() => {
              setTab(values[i]);
              setSort("");
              setDirection("asc");
              change(schedule ? range(period.start, values[i]) : {});
            }}
          >
            {label}
          </button>
        ))}
      </div>
    );
  }
  function filter(key: string, label: string, values?: string[], type = "text") {
    return (
      <label className="grid w-40 min-w-0 gap-1 text-xs font-semibold">
        {label}
        {values ? (
          <select
            className={field}
            value={filters[key] ?? ""}
            onChange={(e) => change({ [key]: e.target.value })}
          >
            <option value="">All</option>
            {opt(values)}
          </select>
        ) : (
          <input
            type={type}
            className={field}
            placeholder={label}
            value={filters[key] ?? ""}
            onChange={(e) => change({ [key]: e.target.value })}
          />
        )}
      </label>
    );
  }
  const employeeFilter = (
    <label className="grid w-48 gap-1 text-xs font-semibold">
      Employee
      <select
        className={field}
        value={filters.employee ?? ""}
        onChange={(e) => change({ employee: e.target.value })}
      >
        <option value="">All employees</option>
        {o?.workers.map((w) => (
          <option key={w.id} value={w.id}>
            {w.name} · {w.id.slice(-6)}
          </option>
        ))}
      </select>
    </label>
  );
  const addShift = (id = "", date = period.start) =>
    edit("shift", "Create shift", undefined, { assignmentId: id, date });
  const decide = (status: string, ids: string[]) =>
    edit(
      "approve",
      status === "Approved" ? "Approve timesheets" : "Reject timesheets",
      undefined,
      { ...period, status, ids },
      status + " · " + ids.length + " timesheet(s) for " + period.start + " to " + period.end,
    );
  const attendanceActions = (r: Row) =>
    can("edit_attendance") && !r.locked ? (
      <button
        className={link}
        onClick={() =>
          edit("correct", "Correct attendance", r, {
            assignmentId: r.assignmentId,
            ...(r.shiftId ? { shiftId: r.shiftId } : { id: r.id }),
          })
        }
      >
        Correct
      </button>
    ) : null;
  function showRun(r: Row) {
    if (r.employees) setRun(r);
    else void perform(async () => setRun(await apiClient<Row>(root + "payroll?id=" + r.id)));
  }
  function actions(r: Row) {
    if (directory)
      return (
        <button className={link} onClick={() => profile(r.id)}>
          Profile
        </button>
      );
    if (attendance) return attendanceActions(r);
    if (sheets)
      return (
        <>
          <button className={link} onClick={() => edit("sheet", r.name, r)}>
            Review
          </button>
          {r.status !== "Locked" && can("approve_timesheets") && (
            <>
              <button className={link} onClick={() => decide("Approved", [r.id])}>
                Approve
              </button>
              <button className={link} onClick={() => decide("Rejected", [r.id])}>
                Reject
              </button>
            </>
          )}
        </>
      );
    if (availability)
      return (
        <button
          className={link}
          onClick={() =>
            edit(
              "remove-availability",
              "Remove availability",
              r,
              { assignmentId: r.assignmentId, id: r.id },
              "Remove this availability rule?",
            )
          }
        >
          Remove
        </button>
      );
    if (leave)
      return (
        r.status === "Pending"
          ? ["Approved", "Rejected", "Cancelled"]
          : r.status === "Approved"
            ? ["Cancelled"]
            : []
      ).map((v, i) => (
        <button
          className={link}
          key={v}
          onClick={() =>
            edit(
              "decision",
              v === "Cancelled" ? "Cancel request" : i === 0 ? "Approve request" : "Reject request",
              r,
              { assignmentId: r.assignmentId, id: r.id, status: v },
              r.name + " · " + r.kind + " · " + r.start + " – " + r.end,
            )
          }
        >
          {v === "Cancelled" ? "Cancel" : i === 0 ? "Approve" : "Reject"}
        </button>
      ));
    if (history || payroll)
      return (
        <button className={link} onClick={() => showRun(r)}>
          Open run
        </button>
      );
  }
  const action = dialog?.action,
    r = dialog?.row;
  const toggle = (id: string) =>
    setChecked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const settings = () => edit("policy", "Save payroll policy", o?.settings);
  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-bold">{titles[section]}</h1>
        <div className="flex flex-wrap gap-2">
          {directory && can("manage_employees") && (
            <button className={primary} onClick={() => edit("employee", "Add Employee")}>
              <Plus className="size-4" />
              Add Employee
            </button>
          )}
          {schedule && can("manage_schedules") && (
            <>
              {tab === "Weekly" && (
                <button
                  className={btn}
                  onClick={() =>
                    edit(
                      "copy-week",
                      "Copy previous week",
                      undefined,
                      { start: move(period.start, -7), end: move(period.end, -7) },
                      "Copy all shifts from the previous week as drafts?",
                    )
                  }
                >
                  Copy previous week
                </button>
              )}
              <button
                className={btn}
                onClick={() =>
                  edit(
                    "publish",
                    "Publish schedule",
                    undefined,
                    period,
                    "Publish all store drafts for the displayed dates?",
                  )
                }
              >
                Publish
              </button>
              <button className={primary} onClick={() => addShift(filters.employee)}>
                <Plus className="size-4" />
                Create Shift
              </button>
            </>
          )}
          {attendance && can("edit_attendance") && (
            <button className={primary} onClick={() => edit("correct", "Add missing entry")}>
              Add missing entry
            </button>
          )}
          {leave && can("manage_time_off") && (
            <>
              {!availability && (
                <button className={btn} onClick={() => edit("allowance", "Set leave allowance")}>
                  Set allowance
                </button>
              )}
              <button
                className={primary}
                onClick={() =>
                  edit(
                    availability ? "availability" : "leave",
                    availability ? "Set availability" : "Request time off",
                  )
                }
              >
                {availability ? "Set availability" : "Request time off"}
              </button>
            </>
          )}
          {(payroll || sheets) && o?.owner && (
            <button className={btn} onClick={settings}>
              Payroll policy
            </button>
          )}
          {(history || sheets || labor) && rows?.items.length ? (
            <button className={btn} disabled={busy} onClick={exportAll}>
              Export CSV
            </button>
          ) : null}
        </div>
      </header>
      {leave && tabs(["Time Off Requests", "Employee Availability"], ["requests", "availability"])}
      {labor && tabs(["Employee", "Daily", "Department"], ["employee", "daily", "department"])}
      {schedule && tabs(["Daily", "Weekly", "Monthly"])}
      <div className="flex flex-wrap items-end gap-3">
        {directory ? (
          <>
            {filter("name", "Employee name", undefined, "search")}
            {filter("phone", "Phone number", undefined, "tel")}
            {filter("role", "Role", ["employee", "manager"])}
            {filter("type", "Employment type", types)}
            {filter("status", "Status", statuses)}
          </>
        ) : (
          <>
            {schedule && (
              <div className="flex flex-wrap items-center gap-2">
                <button aria-label="Previous period" className={btn} onClick={() => navigate(-1)}>
                  <ChevronLeft className="size-4" />
                </button>
                <button className={btn} onClick={() => change(range(today(z), tab))}>
                  Today
                </button>
                <button aria-label="Next period" className={btn} onClick={() => navigate(1)}>
                  <ChevronRight className="size-4" />
                </button>
                <strong className="text-sm">
                  {displayDate(period.start)}
                  {period.end !== period.start && " – " + displayDate(period.end)}
                </strong>
              </div>
            )}
            {!payroll && employeeFilter}
            {(sheets || payroll) && (
              <label className="grid w-40 gap-1 text-xs font-semibold">
                Pay period
                <select
                  className={field}
                  value={frequency}
                  onChange={(e) => {
                    setFrequency(e.target.value);
                    const next = range(period.start, e.target.value);
                    change(next);
                    setPayDate(next.end);
                  }}
                >
                  {opt(frequencies)}
                </select>
              </label>
            )}
            {!schedule && !availability && (
              <>
                {filter("start", "From", undefined, "date")}
                {filter("end", "To", undefined, "date")}
              </>
            )}
            {sheets &&
              filter("status", "Approval", ["Pending", "Incomplete", "Approved", "Rejected", "Locked"])}
            {history &&
              filter("status", "Payroll status", [
                "Draft",
                "Ready for Review",
                "Finalized",
                "Paid",
                "Voided",
              ])}
            {payroll && (
              <label className="grid w-40 gap-1 text-xs font-semibold">
                Pay date
                <input
                  type="date"
                  className={field}
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                />
              </label>
            )}
          </>
        )}
        {!payroll && (
          <button
            className={link + " h-9"}
            onClick={() => {
              setFilters(range(today(z), schedule ? tab : history ? "Monthly" : frequency));
              setPage(1);
              setChecked([]);
              setRun(undefined);
            }}
          >
            Clear Filters
          </button>
        )}
      </div>
      {message && !dialog && (
        <p role="status" className="text-sm text-accent">
          {message}
        </p>
      )}
      {error && !dialog && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      {invalid ? (
        <p role="alert">Choose a valid date range.</p>
      ) : options.error || list.error ? (
        <div role="alert" className="space-y-2 text-sm">
          <p>{errorText(options.error ?? list.error)}</p>
          <button className={btn} onClick={() => refresh(rev + 1)}>
            Retry
          </button>
        </div>
      ) : !o || !rows ? (
        <p role="status" className={muted}>
          Loading {titles[section]}…
        </p>
      ) : (
        <>
          {payroll && can("generate_payroll") && (
            <div className="space-y-3 border-y border-line py-4">
              <h2 className="font-semibold">Employees in this pay period</h2>
              <p className={muted}>
                Select employees with approved timesheets for these exact dates. Include former employees when
                settling their final period.
              </p>
              <div className="grid max-h-52 gap-2 overflow-auto sm:grid-cols-2 xl:grid-cols-3">
                {o.workers.map((w) => (
                  <label key={w.id} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={checked.includes(w.id)} onChange={() => toggle(w.id)} />
                    {w.name} · {w.id.slice(-6)}
                  </label>
                ))}
              </div>
              <button
                className={primary}
                disabled={!checked.length}
                onClick={() =>
                  edit("preview", "Generate Payroll Preview", undefined, {
                    ...period,
                    payDate,
                    frequency,
                    ids: checked,
                  })
                }
              >
                Generate Payroll Preview
              </button>
            </div>
          )}
          {run && o.owner && run.status !== "Voided" && (
            <Sandbox root={root} key={run.id + run.status} run={run} />
          )}
          {run && <Run run={run} options={o} open={open} pdf={pdf} />}
          {schedule ? (
            <Calendar
              data={rows}
              zone={z}
              start={period.start}
              end={period.end}
              mode={tab}
              open={(s, id, d) => (s ? edit("shift-detail", "Shift details", s) : addShift(id, d))}
            />
          ) : (
            <>
              <Metrics data={rows} />
              {labor && (
                <p className={muted}>
                  Estimated base wages · completed entries and published schedules · net sales exclude tax.
                  Salary estimates use a 2,080-hour year.{" "}
                  {rows.missing ? "Missing rates. Costs are incomplete." : ""}
                </p>
              )}
              {labor && rows.series?.length ? <Trends series={rows.series} /> : null}
              {sheets && checked.length > 0 && (
                <button className={primary} onClick={() => decide("Approved", checked)}>
                  Approve selected ({checked.length})
                </button>
              )}
              <div className="flex justify-between gap-3">
                <span className={muted}>
                  {payroll
                    ? "Drafts and pending reviews"
                    : rows.total + (rows.total === 1 ? " record" : " records")}
                </span>
                <span className={muted}>{z}</span>
              </div>
              <DataTable
                cols={cols}
                zone={z}
                rows={rows.items}
                sort={sort}
                direction={direction}
                onSort={
                  payroll
                    ? undefined
                    : (k) => {
                        setDirection(k === sort && direction === "asc" ? "desc" : "asc");
                        setSort(k);
                        setPage(1);
                      }
                }
                choose={sheets && can("approve_timesheets") ? toggle : undefined}
                checked={checked}
                actions={labor ? undefined : actions}
                onOpen={
                  directory
                    ? (r) => profile(r.id)
                    : sheets
                      ? (r) => edit("sheet", r.name, r)
                      : history || payroll
                        ? showRun
                        : undefined
                }
                empty={
                  directory
                    ? "No employees match this selection."
                    : payroll
                      ? "No pending payroll runs."
                      : "No records for this selection."
                }
              />
              {leave && !availability && !!rows.balances?.length && (
                <>
                  <h2 className="font-semibold">Configured leave balances</h2>
                  <DataTable
                    zone={z}
                    rows={rows.balances}
                    cols={[
                      ["name", "Employee"],
                      ["kind", "Leave"],
                      ["minutes", "Allowance h"],
                      ["remaining", "Remaining h"],
                    ]}
                  />
                </>
              )}
            </>
          )}
          {!payroll && (
            <footer className="flex flex-wrap items-center justify-end gap-2 text-sm">
              <label className="mr-auto flex items-center gap-2">
                Rows per page
                <select
                  className={field + " max-w-20"}
                  value={size}
                  onChange={(e) => {
                    setSize(+e.target.value);
                    setPage(1);
                  }}
                >
                  {opt(["10", "25", "50", "100"])}
                </select>
              </label>
              Page {page} of {pages}
              <button
                aria-label="Previous page"
                className={btn}
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                aria-label="Next page"
                className={btn}
                disabled={page >= pages}
                onClick={() => setPage(page + 1)}
              >
                <ChevronRight className="size-4" />
              </button>
            </footer>
          )}
        </>
      )}
      {dialog && o && (
        <Modal
          title={dialog.title}
          close={() => {
            if (!busy) {
              setDialog(undefined);
              setError("");
            }
          }}
        >
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          {message && (
            <p role="status" className="text-sm text-accent">
              {message}
            </p>
          )}
          {action === "profile" && r ? (
            <>
              <div className="flex flex-wrap gap-2">
                {can("manage_employees") && (
                  <button className={btn} onClick={() => edit("employee", "Save employee", r, { id: r.id })}>
                    Edit employee
                  </button>
                )}
                {o.owner && (
                  <button
                    className={btn}
                    onClick={() =>
                      perform(async () => {
                        const keys = await apiClient<{ key: string }[]>("/permissions/keys");
                        edit("permissions", "Save permissions", r, { keys: keys.map((k) => k.key) });
                      })
                    }
                  >
                    Manage permissions
                  </button>
                )}
                {can("view_compensation") && can("manage_compensation") && (
                  <button className={btn} onClick={() => edit("wage", "Add compensation", r, { id: r.id })}>
                    Add compensation
                  </button>
                )}
              </div>
              <h3 className="font-semibold">Personal information</h3>
              <Definition
                items={[
                  ["Phone", phone(r.phone)],
                  ["Email", short(r.contactEmail)],
                  ["Address", short(r.address)],
                  ["Emergency contact", [r.emergencyName, r.emergencyPhone].filter(Boolean).join(" · ")],
                ]}
              />
              <h3 className="font-semibold">Employment</h3>
              <Definition
                items={[
                  ["Employee ID", r.id],
                  ["Job title", short(r.title)],
                  ["Hire date", displayDate(short(r.hireDate))],
                  ["Employment", short(r.type)],
                  ["Status", r.status ?? (r.enabled ? "Active" : "Inactive")],
                  ["Termination", short(r.terminated)],
                  ["Assigned stores", r.stores?.join(", ")],
                ]}
              />
              <h3 className="font-semibold">Account and access</h3>
              <Definition
                items={[
                  ["PayDesk login", r.account + " · " + (r.verified ? "Verified" : "Pending verification")],
                  ["Role", r.role === "employee" ? "Cashier" : r.role],
                  [
                    "POS sales",
                    r.enabled && r.permissions?.includes("process_sales") ? "Enabled" : "Disabled",
                  ],
                  [
                    "Back Office",
                    r.enabled && r.role === "manager" ? "Manager · assigned permissions" : "Restricted",
                  ],
                  ["Permissions", r.permissions?.map((p) => p.replaceAll("_", " ")).join(", ")],
                ]}
              />
              {r.wages && (
                <>
                  <h3 className="font-semibold">Compensation history</h3>
                  <DataTable
                    zone={z}
                    rows={r.wages.map((w) => ({ ...w, eligible: w.overtime ? "Yes" : "No" }))}
                    cols={[
                      ["effective", "Effective"],
                      ["kind", "Pay type"],
                      ["cents", "Rate"],
                      ["frequency", "Frequency"],
                      ["eligible", "OT eligible"],
                    ]}
                  />
                </>
              )}
              <div className="flex flex-wrap gap-4">
                {(["schedule", "attendance", "timesheets", "history"] as const).map((k) => (
                  <a
                    key={k}
                    className={link}
                    href={"/employees/" + k + "?employee=" + encodeURIComponent(r.id)}
                  >
                    {titles[k]}
                  </a>
                ))}
              </div>
            </>
          ) : action === "sheet" && r ? (
            <>
              <p className={muted}>
                {r.status} · {hours(r.minutes)} hours {r.reason}
              </p>
              {r.errors?.map((m) => (
                <p className="text-sm text-danger" key={m}>
                  {m}
                </p>
              ))}
              <DataTable
                rows={r.daily ?? []}
                cols={attendanceCols.slice(1)}
                zone={z}
                actions={r.status === "Locked" ? undefined : attendanceActions}
              />
            </>
          ) : action === "breakdown" && r ? (
            <>
              <Definition
                items={Object.entries(r.adjustments ?? {}).map(([k, v]) => [
                  k.replace(/([A-Z])/g, " $1"),
                  k === "note" ? short(v) : v === null ? "Unverified" : cash(v),
                ])}
              />
              <DataTable
                zone={z}
                rows={r.lines as Row[]}
                cols={[
                  ["date", "Date"],
                  ["kind", "Basis"],
                  ["rate", "Rate (¢)"],
                  ["regular", "Regular h"],
                  ["overtime", "OT h"],
                  ["regularPay", "Regular"],
                  ["overtimePay", "OT"],
                ]}
              />
            </>
          ) : action === "shift-detail" && r ? (
            <>
              <Definition
                items={[
                  ["Start", local(r.start, z)],
                  ["End", local(r.end, z)],
                  ["Scheduled break", r.minutes + " min"],
                  ["Status", r.status],
                  ["Notes", short(r.notes)],
                ]}
              />
              <div className="flex flex-wrap gap-2">
                <button className={btn} onClick={() => edit("shift", "Save shift", r, { id: r.id })}>
                  Edit
                </button>
                <button
                  className={btn}
                  onClick={() => edit("shift", "Duplicate shift", r, { date: move(r.date, 1) })}
                >
                  Duplicate
                </button>
                <button
                  className={btn}
                  onClick={() =>
                    edit(
                      "remove-shift",
                      r.status === "Published" ? "Cancel shift" : "Delete draft",
                      r,
                      { id: r.id },
                      "Remove this shift from the schedule?",
                    )
                  }
                >
                  {r.status === "Published" ? "Cancel shift" : "Delete draft"}
                </button>
              </div>
            </>
          ) : (
            <WorkForm
              key={action}
              dialog={dialog}
              options={o}
              busy={busy}
              save={submit}
              cancel={() => setDialog(undefined)}
            />
          )}
        </Modal>
      )}
    </section>
  );
}
