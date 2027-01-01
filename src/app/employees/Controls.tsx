"use client";
import { useState, type FormEvent, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { BackOfficeShell } from "@/src/components/layout/BackOfficeShell";
import { apiClient } from "@/src/lib/apiClient";
import { field, btn, primary, muted, save, type Options } from "./workforce-ui";
const titles = {
  setup: "Payroll Setup",
  tax: "Tax Center",
  compliance: "Compliance Center",
  documents: "Employee Documents",
};
type Section = keyof typeof titles;
type RecordRow = {
  kind: string;
  id: string;
  name: string;
  employee: string;
  category: string;
  revision: number;
  expiry: string;
  status: string;
  date: string;
  amount: string;
  type: string;
  source: string;
  observed: string;
  digest: string;
  data: Record<string, string>;
};
type Data = {
  entities?: RecordRow[];
  entityId?: string;
  location?: Record<string, string>;
  states?: string[];
  categories?: string[];
  connected?: boolean;
  rows?: RecordRow[];
  issues?: string[];
  jurisdictions?: string[];
  records?: RecordRow[];
  observations?: RecordRow[];
  more?: boolean;
};
const tabs = {
  setup: ["Business", "Departments", "Work locations", "Provider"],
  tax: ["Filings", "Payments"],
  compliance: ["Overview", "Coverage", "Reviews", "Wage floors", "Sources"],
  documents: ["Library", "Add document"],
};
const group = "grid gap-4 sm:grid-cols-2 xl:grid-cols-3";
function input(name: string, label: string, values?: string[], required = true, type = "text", value = "") {
  return (
    <label key={name} className="grid gap-1.5 text-sm font-medium">
      {label}
      {values ? (
        <select className={field} name={name} defaultValue={value || values[0]}>
          {values.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      ) : (
        <input
          className={field}
          type={type}
          name={name}
          required={required}
          defaultValue={value}
          maxLength={120}
        />
      )}
    </label>
  );
}
function address(prefix: string, title: string, data?: Record<string, string>, required = true) {
  return (
    <fieldset className={group + " col-span-full border-t border-line pt-4"}>
      <legend className="pr-3 font-semibold">{title}</legend>
      {["Street", "City", "County", "State", "Zip"].map((k) =>
        input(
          prefix + k,
          k === "Zip" ? "ZIP code" : k === "State" ? "State code" : k,
          undefined,
          required,
          "text",
          data?.[k.toLowerCase()],
        ),
      )}
    </fieldset>
  );
}
export function Controls({ section }: { section: Section }) {
  return (
    <BackOfficeShell activeItem="employees">
      {({ selectedStore, account }) => (
        <Panel
          key={section + selectedStore.id + account?.id}
          section={section}
          store={selectedStore.id}
          account={account?.id}
        />
      )}
    </BackOfficeShell>
  );
}
function Panel({ section, store, account }: { section: Section; store: string; account?: string }) {
  const [tab, setTab] = useState<string>(tabs[section][0]),
    [selected, setSelected] = useState<string>(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [version, setVersion] = useState(0);
  const root = "/workforce/" + encodeURIComponent(store) + "/";
  const query = useQuery({
    queryKey: ["controls", store, account, section, tab, version],
    gcTime: 0,
    retry: false,
    queryFn: async ({ signal }) =>
      Promise.all([
        apiClient<Data>(root + section + "?tab=" + tab.toLowerCase(), { signal, cache: "no-store" }),
        apiClient<Options>(root + "options", { signal, cache: "no-store" }),
      ]),
  });
  const [d, o] = query.data ?? [];
  const entity = selected ?? d?.entityId ?? "";
  const employee = (
    <label className="grid gap-1.5 text-sm font-medium">
      Employee
      <select className={field} required name="employee">
        <option value="">Choose employee</option>
        {o?.workers.map((w) => (
          <option key={w.id} value={w.id}>
            {w.name} · {w.id.slice(-6)}
          </option>
        ))}
      </select>
    </label>
  );
  async function submit(action: string, event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const file = data.get("file");
      if (file instanceof File) {
        if (file.size > 65000) throw Error("Choose a PDF smaller than 65 KB.");
        data.set("file", btoa(String.fromCharCode(...new Uint8Array(await file.arrayBuffer()))));
      }
      const result = await apiClient<{ file?: string }>(root + action, {
        method: "POST",
        body: Object.fromEntries(data),
      });
      if (result.file) {
        save(
          new Blob([Uint8Array.from(atob(result.file), (x) => x.charCodeAt(0))], { type: "application/pdf" }),
          "employee-document.pdf",
        );
        return;
      }
      form.reset();
      setSelected(undefined);
      setMessage("Saved successfully.");
      setVersion((v) => v + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save changes.");
    } finally {
      setBusy(false);
    }
  }
  function form(action: string, label: string, children: ReactNode) {
    return (
      <form key={action + tab} className={group} onSubmit={(e) => void submit(action, e)}>
        {children}
        <div className="col-span-full">
          <button disabled={busy} className={primary}>
            {label}
          </button>
        </div>
      </form>
    );
  }
  const rows = d?.rows ?? [];
  return (
    <section className="mx-auto grid w-full max-w-6xl gap-5 p-5 lg:p-7">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">{titles[section]}</h1>
        <button className={btn} onClick={() => setVersion((v) => v + 1)}>
          Refresh
        </button>
      </header>
      <nav aria-label={titles[section]} className="flex flex-wrap gap-x-6 border-b border-line">
        {tabs[section].map((t) => (
          <button
            key={t}
            onClick={() => {
              setTab(t);
              setError("");
              setMessage("");
            }}
            aria-pressed={t === tab}
            className="-mb-px border-b-2 border-transparent py-2 text-sm font-semibold aria-pressed:border-accent aria-pressed:text-accent"
          >
            {t}
          </button>
        ))}
      </nav>
      {(error || query.error) && (
        <p role="alert" className="text-danger">
          {error || query.error?.message}
        </p>
      )}
      {message && (
        <p role="status" className="text-accent">
          {message}
        </p>
      )}
      {query.isPending && <p className={muted}>Loading store records…</p>}
      {d && o && (
        <>
          {tab === "Business" && (
            <>
              <p className={muted}>
                Assign this store to its legal employer. Stores in the same entity share payroll rules.
                Configure the workweek in Payroll Generator after assignment.
              </p>
              {form(
                "setup",
                "Save employer and store",
                <>
                  <label className="col-span-full grid gap-1.5 text-sm font-medium">
                    Legal employer
                    <select
                      className={field}
                      name="entityId"
                      value={entity}
                      onChange={(e) => setSelected(e.target.value)}
                    >
                      {!d.entityId && <option value="">Create legal employer</option>}
                      {d.entities
                        ?.filter((e) => !d.entityId || e.id === d.entityId)
                        .map((e) => (
                          <option key={e.id} value={e.id}>
                            {e.name}
                          </option>
                        ))}
                    </select>
                  </label>
                  {!entity && (
                    <>
                      {input("name", "Legal name")}
                      {input("dba", "DBA (optional)", undefined, false)}
                      {input("entityType", "Entity type")}
                      {input("contact", "Payroll contact email", undefined, true, "email")}
                      {input("industry", "Industry")}
                      {input("size", "Employee count", undefined, true, "number")}
                      {input("allocation", "Salary allocation", ["Hours", "Equal"])}
                      {input("frequency", "Pay frequency", ["Weekly", "Biweekly", "Semimonthly", "Monthly"])}
                      {address("legal", "Legal address")}
                    </>
                  )}
                  {address("work", "Store address", d.location)}
                </>,
              )}
            </>
          )}
          {tab === "Departments" && (
            <>
              {form("department", "Create department", input("name", "Workforce department"))}
              <p className={muted}>
                Assign departments on employee profiles, shifts and attendance corrections.
              </p>
              {o.departments.map((x) => (
                <div key={x.id} className="border-b border-line pb-3">
                  {x.name}
                </div>
              ))}
            </>
          )}
          {tab === "Work locations" &&
            form(
              "location",
              "Save employee locations",
              <>
                {employee}
                {address("home", "Residence")}
                {address("remote", "Remote workplace (optional)", undefined, false)}
              </>,
            )}
          {tab === "Provider" && (
            <>
              <h2 className="font-semibold">Check · Sandbox</h2>
              <p>
                {d.connected
                  ? "Server key configured. Verify company access in Tax Center."
                  : "Sandbox connection required."}
              </p>
              <p className={muted}>
                Complete employer enrollment, industry approval, tax registration and bank verification with
                Check. Keep bank details and identity numbers out of PayDesk.
              </p>
            </>
          )}
          {section === "tax" &&
            (!d.connected ? (
              <p className={muted}>Connect this employer to Check sandbox to retrieve {tab.toLowerCase()}.</p>
            ) : (
              <>
                <p className={muted}>Check sandbox · {d.more ? "First page only" : "Provider records"}</p>
                {!rows.length && <p>No records returned.</p>}
                {rows.map((r) => (
                  <div key={r.id} className="flex flex-wrap justify-between gap-3 border-b border-line pb-3">
                    <span>
                      {r.type} {r.id}
                    </span>
                    <span>
                      {r.date} {r.amount}
                    </span>
                    <strong>{r.status}</strong>
                  </div>
                ))}
              </>
            ))}
          {tab === "Overview" && (
            <>
              <h2 className="font-semibold">Jurisdictions to verify</h2>
              <p>{d.jurisdictions?.join(" / ") || "No structured work locations yet."}</p>
              {d.issues?.map((i) => (
                <p key={i} className="border-l-2 border-accent pl-3 text-sm">
                  {i}
                </p>
              ))}
            </>
          )}
          {tab === "Coverage" && (
            <>
              <p className={muted}>
                Unverified rules require qualified review. Coverage does not authorize payroll processing.
              </p>
              <div className="max-h-[60vh] overflow-auto">
                <table className="w-full whitespace-nowrap text-left text-sm">
                  <thead className="sticky top-0 bg-surface">
                    <tr>
                      <th>State</th>
                      {d.categories?.map((v) => (
                        <th className="p-3" key={v}>
                          {v}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {d.states?.map((state) => (
                      <tr key={state} className="border-b border-line">
                        <th>{state}</th>
                        {d.categories?.map((k) => (
                          <td className="p-3" key={k}>
                            Unverified
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          {tab === "Reviews" && (
            <>
              {form(
                "review-note",
                "Record review",
                <>
                  {input("state", "Jurisdiction", d.states)}
                  {input("category", "Category", d.categories)}
                  {input("source", "Official source URL", undefined, true, "url")}
                  {input("effective", "Effective date", undefined, true, "date")}
                  {input("note", "Review notes")}
                </>,
              )}
              {d.records
                ?.filter((r) => r.kind === "review" || r.kind === "rule")
                .map((r) => (
                  <p key={r.id}>
                    {r.data.state} · {r.data.category} · v{r.revision} · {r.data.note}
                  </p>
                ))}
            </>
          )}
          {tab === "Wage floors" && (
            <>
              <p className={muted}>
                Store-wide hourly base wage guard for this location. A second authorized reviewer must verify
                the official source, applicability and test evidence. Approved versions apply by work date and
                do not change finalized payroll.
              </p>
              {o.permissions.includes("administer_rules") &&
                form(
                  "propose-floor",
                  "Propose wage floor",
                  <>
                    {input("effective", "Effective date", undefined, true, "date")}
                    {input("cents", "Hourly floor in cents", undefined, true, "number")}
                    {input("source", "Government source", undefined, true, "url")}
                    {input("note", "Applicability and test evidence")}
                  </>,
                )}
              {d.records
                ?.filter((r) => r.kind === "proposed-floor")
                .map((r) => {
                  const approval = d.records?.find(
                    (a) => a.kind === "approved-floor" && a.data.proposal === r.id,
                  );
                  return (
                    <div className="grid gap-2 border-t border-line py-3" key={r.id}>
                      <b>
                        {r.data.state} · {r.data.cents} cents · {r.data.effective} ·{" "}
                        {approval ? "Approved v" + approval.revision : "Pending review"}
                      </b>
                      <p>{r.data.note}</p>
                      <p className={muted}>{r.data.source}</p>
                      {!approval &&
                        o.permissions.includes("administer_rules") &&
                        form(
                          "approve-floor",
                          "Approve version",
                          <>
                            <input type="hidden" name="id" value={r.id} />
                            {input("cents", "Re-enter cents", undefined, true, "number")}
                            <label>
                              <input type="checkbox" required name="confirm" /> I independently verified the
                              source, applicability and tests.
                            </label>
                          </>,
                        )}
                    </div>
                  );
                })}
            </>
          )}
          {tab === "Sources" && (
            <>
              {!d.observations?.length && <p>No source checks recorded.</p>}
              {d.observations?.map((r) => (
                <p key={r.id} className="break-all">
                  {r.source} · {r.observed} · {r.digest ? "Fetched" : "Verification failed"}
                </p>
              ))}
            </>
          )}
          {tab === "Add document" &&
            form(
              "document",
              "Save encrypted PDF",
              <>
                {employee}
                {input("name", "Document title")}
                {input("category", "Category", ["Agreement", "Acknowledgment", "Wage notice", "Termination"])}
                {input("expiry", "Expiry (optional)", undefined, false, "date")}
                <label className="text-sm">
                  PDF up to 65 KB
                  <input className={field} required name="file" type="file" accept="application/pdf" />
                </label>
                <p className={muted}>
                  Use the same title and category for later versions. Keep tax, bank and identity forms with
                  the provider.
                </p>
              </>,
            )}
          {tab === "Library" && (
            <>
              {!rows.length && <p className={muted}>No employee documents saved for this store.</p>}
              {rows.map((r) => (
                <form
                  key={r.id}
                  onSubmit={(e) => void submit("download", e)}
                  className="flex items-center justify-between gap-3 border-b border-line pb-3"
                >
                  <input type="hidden" name="id" value={r.id} />
                  <div>
                    {r.name} · v{r.revision}
                    <p className={muted}>
                      {o.workers.find((w) => w.id === r.employee)?.name} · {r.category} {r.expiry}
                    </p>
                  </div>
                  <button disabled={busy} className={btn}>
                    Download
                  </button>
                </form>
              ))}
            </>
          )}
        </>
      )}
    </section>
  );
}
