import { useState } from "react";
import { apiClient } from "@/src/lib/apiClient";
import { btn, field, muted, type Row } from "./workforce-ui";
type Preview = {
  id: string;
  status: string;
  ref: string;
  totals: {
    employee: string;
    gross: string;
    net: string;
    taxes: { name: string; amount: string; payer: string }[];
  }[];
};
export function Sandbox({ run, root }: { run: Row; root: string }) {
  const [result, setResult] = useState<Preview>(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function request(operation: string, form?: HTMLFormElement) {
    setBusy(true);
    setError("");
    try {
      const credentials = form ? Object.fromEntries(new FormData(form)) : {};
      form?.reset();
      setResult(
        await apiClient<Preview>(root + "sandbox", {
          method: "POST",
          body: { ...credentials, id: run.id, ref: result?.ref, operation, confirm: !!credentials.confirm },
        }),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sandbox request failed.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="rounded-md border border-line bg-surface p-4 text-sm">
      <summary className="cursor-pointer font-semibold">Check sandbox · Tax and payment review</summary>
      <div className="mt-3 grid gap-3">
        <p className={muted}>
          Requires a linked sandbox payroll. Compare employee details and tax amounts before approving.
          Submission does not confirm settlement.
        </p>
        <div className="flex flex-wrap gap-2">
          <button disabled={busy} className={btn} onClick={() => void request("status")}>
            Refresh status
          </button>
          <button disabled={busy} className={btn} onClick={() => void request("preview")}>
            Calculate sandbox taxes
          </button>
        </div>
        {error && (
          <p role="alert" className="text-danger">
            {error}
          </p>
        )}
        {result && (
          <>
            <p>
              {result.id} · {result.status || "No status returned"}
            </p>
            {result.totals.map((t) => (
              <div key={t.employee} className="border-t border-line pt-2">
                <b>{t.employee}</b> · Gross {t.gross || "—"} · Net {t.net || "—"}
                {t.taxes.map((v, i) => (
                  <p key={i}>
                    {v.name} · {v.payer} · {v.amount}
                  </p>
                ))}
              </div>
            ))}
            {run.status === "Finalized" && (
              <form
                className="grid max-w-lg gap-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  void request(
                    (e.nativeEvent as SubmitEvent).submitter?.id === "submit-sandbox" ? "submit" : "approve",
                    e.currentTarget,
                  );
                }}
              >
                <label>
                  <input type="checkbox" required name="confirm" /> I verified the linked sandbox payroll and
                  authorize this step.
                </label>
                <label>
                  Confirm owner password
                  <input
                    type="password"
                    name="password"
                    required
                    className={field}
                    autoComplete="current-password"
                  />
                </label>
                <div className="flex gap-3">
                  <button disabled={busy} className={btn}>
                    Approve preview
                  </button>
                  <button id="submit-sandbox" disabled={busy} className={btn}>
                    Submit to sandbox
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </div>
    </details>
  );
}
