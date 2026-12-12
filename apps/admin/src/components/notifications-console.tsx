"use client";

import { useEffect, useState } from "react";
import { Button } from "@rizdom/ui";

type Attempt = {
  id: string;
  attemptNumber: number;
  status: string;
  provider: string;
  providerRef: string | null;
  error: string | null;
};
type NotificationRow = {
  id: string;
  channel: string;
  eventType: string;
  locale: string;
  subject: string;
  status: string;
  idempotencyKey: string;
  sentAt: string | null;
  lastError: string | null;
  user: { displayName: string; email: string };
  attempts: Attempt[];
};

export function NotificationsConsole({
  labels,
}: {
  labels: {
    refresh: string;
    persisted: string;
    dbUnavailable: string;
    isolationNote: string;
    scanRent: string;
    scanLease: string;
    scanMonthEnd: string;
    scanEscalations: string;
    noRows: string;
    status: string;
  };
}) {
  const [rows, setRows] = useState<NotificationRow[]>([]);
  const [persistence, setPersistence] = useState<"postgres" | "unavailable" | "loading">("loading");
  const [error, setError] = useState<string | null>(null);
  const [scanNote, setScanNote] = useState<string | null>(null);

  async function load() {
    setError(null);
    const res = await fetch("/api/notifications");
    const body = (await res.json()) as {
      notifications?: NotificationRow[];
      persistence?: string;
      error?: { message?: string };
    };
    if (!res.ok) {
      setError(body.error?.message ?? "Failed to load");
      return;
    }
    setRows(body.notifications ?? []);
    setPersistence(body.persistence === "postgres" ? "postgres" : "unavailable");
  }

  useEffect(() => {
    void load();
  }, []);

  async function scan(kind: string) {
    setError(null);
    setScanNote(null);
    const res = await fetch("/api/notifications/scan", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind }),
    });
    const body = (await res.json()) as { count?: number; error?: { message?: string } };
    if (!res.ok) {
      setError(body.error?.message ?? "Scan failed");
      return;
    }
    setScanNote(`${kind}: ${body.count ?? 0}`);
    await load();
  }

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <p style={{ margin: 0, opacity: 0.85 }}>{labels.isolationNote}</p>
      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <Button type="button" onClick={() => void load()}>
          {labels.refresh}
        </Button>
        <Button type="button" onClick={() => void scan("rent")}>
          {labels.scanRent}
        </Button>
        <Button type="button" onClick={() => void scan("lease")}>
          {labels.scanLease}
        </Button>
        <Button type="button" onClick={() => void scan("month-end")}>
          {labels.scanMonthEnd}
        </Button>
        <Button type="button" onClick={() => void scan("escalations")}>
          {labels.scanEscalations}
        </Button>
        <span>
          {persistence === "postgres"
            ? labels.persisted
            : persistence === "unavailable"
              ? labels.dbUnavailable
              : "…"}
        </span>
        {scanNote ? <span>{scanNote}</span> : null}
        {error ? <span role="alert">{error}</span> : null}
      </div>

      <section style={{ display: "grid", gap: 16 }}>
        {rows.length === 0 ? <p>{labels.noRows}</p> : null}
        {rows.map((row) => (
          <article
            key={row.id}
            style={{
              borderTop: "1px solid color-mix(in srgb, currentColor 18%, transparent)",
              paddingTop: 12,
              display: "grid",
              gap: 6,
            }}
          >
            <strong>{row.subject}</strong>
            <span>
              {row.user.displayName} · {row.user.email} · {row.channel} · {row.eventType} ·{" "}
              {row.locale}
            </span>
            <span>
              {labels.status}: {row.status}
              {row.sentAt ? ` · ${new Date(row.sentAt).toLocaleString()}` : ""}
            </span>
            <code style={{ fontSize: "0.85em" }}>{row.idempotencyKey}</code>
            {row.lastError ? <span>{row.lastError}</span> : null}
            {row.attempts.length > 0 ? (
              <ul>
                {row.attempts.map((attempt) => (
                  <li key={attempt.id}>
                    #{attempt.attemptNumber} {attempt.provider} → {attempt.status}
                    {attempt.providerRef ? ` (${attempt.providerRef})` : ""}
                    {attempt.error ? ` — ${attempt.error}` : ""}
                  </li>
                ))}
              </ul>
            ) : null}
          </article>
        ))}
      </section>
    </div>
  );
}
