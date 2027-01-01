import { useState } from "react";
import {
  type Row,
  type Options,
  field,
  btn,
  link,
  primary,
  muted,
  local,
  short,
  today,
  types,
  statuses,
  frequencies,
  weekdays,
  displayDate,
  cash,
} from "./workforce-ui";

export type Dialog = {
  action: string;
  title: string;
  row?: Row;
  data?: Record<string, unknown>;
  message?: string;
};
const employeeRoles = ["employee", "manager"];
const reasons = ["Paid time off", "Sick leave", "Unpaid leave", "Vacation"];
export function WorkForm({
  dialog,
  options,
  save,
  cancel,
  busy,
}: {
  dialog: Dialog;
  options: Options;
  save: (values: Record<string, unknown>) => void;
  cancel: () => void;
  busy: boolean;
}) {
  const { action, row: r, data } = dialog,
    z = options.zone,
    now = today(z);
  const [breaks, setBreaks] = useState(
    (r?.breaks ?? []).map((b, i) => ({
      key: i,
      start: local(b.start, z),
      end: local(b.end, z),
      paid: !!b.paid,
    })),
  );
  const [unavailable, setUnavailable] = useState(false);
  const [isDate, setIsDate] = useState(false);
  const [terminated, setTerminated] = useState(r?.status === "Terminated");
  const [pay, setPay] = useState("Hourly");
  function input(key: string, label: string, type = "text", value: unknown = r?.[key], required = true) {
    return (
      <label className="grid gap-1.5 text-sm font-medium">
        {label}
        <input
          type={type}
          className={field}
          name={key}
          required={required}
          defaultValue={short(value)}
          step={type === "number" ? "1" : undefined}
          maxLength={400}
        />
      </label>
    );
  }
  function select(
    key: string,
    label: string,
    values: string[],
    value: unknown = r?.[key],
    onChange?: (v: string) => void,
  ) {
    return (
      <label className="grid gap-1.5 text-sm font-medium">
        {label}
        <select
          className={field}
          name={key}
          defaultValue={short(value) || values[0]}
          onChange={(e) => onChange?.(e.target.value)}
        >
          {values.map((v) => (
            <option key={v} value={v}>
              {v === "employee" ? "Cashier" : v}
            </option>
          ))}
        </select>
      </label>
    );
  }
  const employee = (
    <label className="grid gap-1.5 text-sm font-medium">
      Employee
      <select
        required
        className={field}
        name="assignmentId"
        defaultValue={short(data?.assignmentId ?? r?.assignmentId)}
      >
        <option value="">Choose employee</option>
        {options.workers
          .filter((w) => w.enabled || w.id === r?.assignmentId)
          .map((w) => (
            <option key={w.id} value={w.id}>
              {w.name} · {w.id.slice(-6)}
            </option>
          ))}
      </select>
    </label>
  );
  function group(label: string) {
    return (
      <h3 className="col-span-full border-t border-line pt-4 text-base font-semibold first:border-0 first:pt-0">
        {label}
      </h3>
    );
  }
  const reason = input("reason", "Reason or reference", "text", "");
  const checks = (key: string, label: string) => (
    <label className="col-span-full flex items-center gap-2 text-sm">
      <input type="checkbox" name={key} />
      {label}
    </label>
  );
  const schedule = action === "shift";
  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const body: Record<string, unknown> = { ...data, ...Object.fromEntries(f) };
        if (body.departmentId === "default") delete body.departmentId;
        for (const k of ["verified", "override", "unavailable"]) if (f.has(k)) body[k] = true;
        if (action === "correct")
          body.breaks = breaks.map((_, i) => ({
            start: f.get("bs" + i),
            end: f.get("be" + i),
            paid: f.has("bp" + i),
          }));
        for (const k of Object.keys(body)) if (/^b[sep]\d+$/.test(k)) delete body[k];
        if (action === "permissions") body.permissions = f.getAll("permissions");
        if (action === "policy") body.weekStart = weekdays.indexOf(String(body.weekStart)) + 1;
        if (action === "availability" && !isDate) body.day = String(weekdays.indexOf(String(body.day)) + 1);
        save(body);
      }}
    >
      {action === "finalize" && (
        <label className="flex items-start gap-2 text-sm">
          <input name="complianceReview" type="checkbox" required />I confirm qualified review of wages,
          overtime, exemption status, tax registrations and deadlines for each applicable jurisdiction.
          PayDesk does not verify all local rules.
        </label>
      )}
      {dialog.message && <p className="text-sm leading-6">{dialog.message}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        {["employee", "shift", "correct"].includes(action) && (
          <label className="grid gap-1.5 text-sm font-medium">
            Workforce department
            <select
              className={field}
              name="departmentId"
              defaultValue={short(r?.departmentId) || (!r && action !== "employee" ? "default" : "")}
            >
              {action !== "employee" && <option value="default">Use employee assignment</option>}
              <option value="">Unassigned</option>
              {options.departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {action === "employee" && (
          <>
            {group("Personal information")}
            {input("firstName", "First name", "text", r?.firstName ?? r?.name.split(" ")[0])}
            {input("lastName", "Last name", "text", r?.lastName ?? r?.name.split(" ").slice(1).join(" "))}
            {input("phone", "Phone number", "tel")}
            {input(
              "contactEmail",
              r ? "Contact email" : "Account email",
              "email",
              r?.contactEmail ?? r?.account,
            )}
            {input("address", "Residential address", "text", r?.address, false)}
            {input("emergencyName", "Emergency contact", "text", r?.emergencyName, false)}
            {input("emergencyPhone", "Emergency phone", "tel", r?.emergencyPhone, false)}
            {group("Employment")}
            {input("title", "Job title")}
            {input("hireDate", "Hire date", "date", r?.hireDate ?? now)}
            {select("type", "Employment type", types)}
            {select("status", "Status", statuses, r?.status, (v) => setTerminated(v === "Terminated"))}
            {terminated && input("terminated", "Termination date", "date", r?.terminated ?? now)}
            {!r && select("role", "Account role", employeeRoles)}
            <p className={"col-span-full " + muted}>
              {r
                ? "Account role and login email stay with the linked account. Inactive and terminated assignments lose store access."
                : "Use the existing account email to assign a member of this employer to another store. New users verify their email and use Forgot password to set their password."}
            </p>
          </>
        )}
        {action === "wage" && (
          <>
            {select("kind", "Pay type", ["Hourly", "Salary"], pay, setPay)}
            {input("amount", pay === "Salary" ? "Annual salary ($)" : "Hourly wage ($)", "text", "")}
            {select("frequency", "Pay frequency", frequencies)}
            {select("overtime", "Overtime eligible", ["Yes", "No"])}
            {input("effective", "Effective date", "date", now)}
            <p className={muted}>
              Rates are retained by effective date. Salaries use complete pay periods and a 2,080-hour annual
              equivalent for estimates and eligible overtime.
            </p>
          </>
        )}
        {action === "permissions" && (
          <>
            {group("Store permissions")}
            {(data?.keys as string[]).map((k) => (
              <label key={k} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  name="permissions"
                  value={k}
                  defaultChecked={r?.permissions?.includes(k)}
                />
                {k.replaceAll("_", " ")}
              </label>
            ))}
          </>
        )}
        {schedule && (
          <>
            {employee}
            {input("date", "Shift date", "date", data?.date ?? r?.date ?? now)}
            {input("start", "Start", "time", local(r?.start, z).slice(11) || "09:00")}
            {input(
              "end",
              "End · earlier times finish next day",
              "time",
              local(r?.end, z).slice(11) || "17:00",
            )}
            {input("minutes", "Scheduled break (min)", "number", r?.minutes ?? 0)}
            {select(
              "status",
              "Shift status",
              data?.id && r?.status === "Published" ? ["Published"] : ["Draft", "Published"],
              data?.id ? r?.status : "Draft",
            )}
            {!data?.id && input("repeat", "Weekly occurrences", "number", 1)}
            {input("notes", "Notes (optional)", "text", r?.notes, false)}
            {checks("override", "I reviewed and accept any availability conflict.")}
          </>
        )}
        {["publish", "copy-week"].includes(action) &&
          checks("override", "Override reviewed availability conflicts")}
        {["leave", "allowance"].includes(action) && (
          <>
            {employee}
            <label className="grid gap-1.5 text-sm font-medium">
              Leave type
              <input
                className={field}
                name="kind"
                required
                list="leave-types"
                placeholder="Choose or enter a type"
              />
              <datalist id="leave-types">
                {reasons.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </datalist>
            </label>
            {action === "leave" && (
              <>
                {input("start", "First day", "date", now)}
                {input("end", "Last day", "date", now)}
                {input("reason", "Notes (optional)", "text", "", false)}
              </>
            )}
            {input(
              "minutes",
              action === "leave" ? "Requested minutes" : "Total allowance (minutes)",
              "number",
              480,
            )}
          </>
        )}
        {action === "availability" && (
          <>
            {employee}
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" onChange={(e) => setIsDate(e.target.checked)} />
              Specific date exception
            </label>
            {isDate ? input("day", "Date", "date", now) : select("day", "Weekday", weekdays)}
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="unavailable" onChange={(e) => setUnavailable(e.target.checked)} />
              Unavailable all day
            </label>
            {!unavailable && (
              <>
                {input("start", "Available from", "time", "09:00")}
                {input("end", "Until", "time", "17:00")}
              </>
            )}
          </>
        )}
        {action === "correct" && (
          <>
            {!r && employee}
            {input("start", "Clock in", "datetime-local", local(r?.start ?? r?.scheduled, z))}
            {input("end", "Clock out", "datetime-local", local(r?.end, z))}
            {group("Breaks")}
            {breaks.map((b, i) => (
              <div key={b.key} className="col-span-full flex flex-wrap items-end gap-2">
                {input("bs" + i, "Start", "datetime-local", b.start)}
                {input("be" + i, "End", "datetime-local", b.end)}
                <label className="flex h-9 items-center gap-1 text-sm">
                  <input type="checkbox" defaultChecked={b.paid} name={"bp" + i} />
                  Paid
                </label>
                <button
                  className={link}
                  type="button"
                  onClick={() => setBreaks(breaks.filter((x) => x !== b))}
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              className={btn}
              onClick={() => setBreaks([...breaks, { key: Date.now(), start: "", end: "", paid: false }])}
            >
              Add break
            </button>
            {reason}
          </>
        )}
        {action === "policy" && (
          <>
            {input("employer", "Employer name")}
            {input("address", "Employer address")}
            {select("weekStart", "First day of workweek", weekdays, weekdays[Number(r?.weekStart ?? 1) - 1])}
            {input("zone", "Employer time zone (IANA)", "text", r?.zone ?? z)}
            {input("threshold", "Weekly threshold (minutes)", "number", r?.threshold ?? 2400)}
            {input("multiplier", "Overtime rate (%)", "number", r?.multiplier ?? 150)}
            <p className={"col-span-full " + muted}>
              Confirm the employer’s rules before approving payroll. This policy covers all stores owned by
              this employer.
            </p>
          </>
        )}
        {action === "adjust" && (
          <>
            {group("Taxable earnings and corrections ($)")}
            {Object.entries({
              regularAdjustment: "Regular pay adjustment",
              overtimeAdjustment: "Overtime adjustment",
              bonus: "Bonus",
              commission: "Commission",
              extra: "Other earnings",
              reimbursement: "Non-taxable reimbursement",
              deduction: "Other deductions",
              tax: "Externally calculated withholding",
            }).map(([k, l]) => (
              <div key={k}>
                {input(
                  k,
                  l,
                  "text",
                  r?.adjustments?.[k] == null ? "" : (Number(r.adjustments[k]) / 100).toFixed(2),
                  k !== "tax",
                )}
              </div>
            ))}
            {input("note", "Adjustment or deduction explanation", "text", r?.adjustments?.note, false)}
            {checks("verified", "I verified the withholding amount with an external payroll calculation.")}
            <p className={"col-span-full " + muted}>
              {r?.name} · Current gross {cash(r?.gross)}. Enter 0 only when verified. No taxes are filed or
              remitted.
            </p>
          </>
        )}
        {(["void", "pay", "discard"].includes(action) ||
          (action === "decision" && data?.status === "Rejected") ||
          (action === "remove-shift" && r?.status === "Published") ||
          (action === "approve" && data?.status === "Rejected")) &&
          reason}
        {action === "preview" && (
          <p className="col-span-full text-sm">
            {displayDate(String(data?.start))} – {displayDate(String(data?.end))}
          </p>
        )}
      </div>
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <button type="button" className={btn} onClick={cancel}>
          Cancel
        </button>
        <button disabled={busy} className={primary}>
          {busy ? "Saving…" : dialog.title}
        </button>
      </div>
    </form>
  );
}
