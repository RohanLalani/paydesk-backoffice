"use client";
import { useEffect, useState, useCallback, useRef } from "react";

type Punch = {
  eventId: string;
  stamp: string;
  operation: "in" | "break" | "resume" | "out";
};
type Props = {
  accountId: string;
  storeId: string;
  send: (path: string, event: Punch) => Promise<unknown>;
};

// Mount once inside the authenticated POS session. The server derives staff identity.
export function TimeClock(props: Props) {
  return (
    <Clock key={JSON.stringify([props.accountId, props.storeId])} {...props} />
  );
}

function Clock({ accountId, storeId, send }: Props) {
  const key = "paydesk-clock-" + JSON.stringify([accountId, storeId]);
  const active = useRef(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<number>();
  const [last, setLast] = useState("");
  const flush = useCallback(
    async (punch?: Punch) => {
      if (active.current) {
        if (punch)
          setError(
            "Sync in progress. This action was not recorded. Retry when sync finishes.",
          );
        return;
      }
      active.current = true;
      try {
        const queue = JSON.parse(localStorage.getItem(key) ?? "[]") as Punch[];
        const persist = () => {
          localStorage.setItem(key, JSON.stringify(queue));
          setPending(queue.length);
        };
        if (punch) {
          queue.push(punch);
          persist();
        }
        setPending(queue.length);
        setError("");
        while (queue.length) {
          const event = queue[0];
          await send(
            "/workforce/" + encodeURIComponent(storeId) + "/clock",
            event,
          );
          queue.shift();
          persist();
          setLast(
            event.operation + " · " + new Date(event.stamp).toLocaleString(),
          );
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "Clock event needs review.");
      } finally {
        active.current = false;
      }
    },
    [key, storeId, send],
  );
  useEffect(() => {
    const retry = () => void flush();
    retry();
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [flush]);
  return (
    <section aria-label="Time Clock">
      <h2>Time Clock</h2>
      {(["in", "break", "resume", "out"] as const).map((op, i) => (
        <button
          type="button"
          key={op}
          onClick={() =>
            void flush({
              operation: op,
              eventId: crypto.randomUUID(),
              stamp: new Date().toISOString(),
            })
          }
        >
          {["Clock in", "Start break", "End break", "Clock out"][i]}
        </button>
      ))}
      <p role="status">
        {pending ? pending + " awaiting sync" : last ? "Recorded " + last : ""}
      </p>
      {error && (
        <p role="alert">
          {error} Check pending events with a manager before entering them
          again.
        </p>
      )}
      <button type="button" onClick={() => void flush()}>
        Retry sync
      </button>
    </section>
  );
}
