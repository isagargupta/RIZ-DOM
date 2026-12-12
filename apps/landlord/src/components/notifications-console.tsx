"use client";

import { useEffect, useState } from "react";
import { Button } from "@rizdom/ui";

type Preference = {
  id: string;
  channel: string;
  eventType: string;
  enabled: boolean;
};
type NotificationRow = {
  id: string;
  subject: string;
  status: string;
  eventType: string;
  channel: string;
  createdAt: string;
  sentAt: string | null;
};

const TOGGLE_EVENTS = [
  "LANDLORD_STATEMENT_READY",
  "LANDLORD_STATEMENT_MONTH_END",
  "MAINTENANCE_EMERGENCY",
  "LEASE_EXPIRY_SOON",
] as const;

export function PortalNotificationsConsole({
  labels,
}: {
  labels: {
    refresh: string;
    persisted: string;
    dbUnavailable: string;
    prefsTitle: string;
    historyTitle: string;
    empty: string;
    emailRent: string;
    note: string;
  };
}) {
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [preferences, setPreferences] = useState<Preference[]>([]);
  const [persistence, setPersistence] = useState<"postgres" | "unavailable" | "loading">("loading");
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setError(null);
    const res = await fetch("/api/notifications");
    const body = (await res.json()) as {
      notifications?: NotificationRow[];
      preferences?: Preference[];
      persistence?: string;
      error?: { message?: string };
    };
    if (!res.ok) {
      setError(body.error?.message ?? "Failed to load");
      return;
    }
    setNotifications(body.notifications ?? []);
    setPreferences(body.preferences ?? []);
    setPersistence(body.persistence === "postgres" ? "postgres" : "unavailable");
  }

  useEffect(() => {
    void load();
  }, []);

  function enabled(eventType: string) {
    const pref = preferences.find((p) => p.channel === "EMAIL" && p.eventType === eventType);
    return pref?.enabled ?? true;
  }

  async function toggle(eventType: string) {
    const next = !enabled(eventType);
    setError(null);
    const res = await fetch("/api/notifications", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ channel: "EMAIL", eventType, enabled: next }),
    });
    const body = (await res.json()) as { error?: { message?: string } };
    if (!res.ok) {
      setError(body.error?.message ?? "Update failed");
      return;
    }
    await load();
  }

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <p style={{ margin: 0, opacity: 0.85 }}>{labels.note}</p>
      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <Button type="button" onClick={() => void load()}>
          {labels.refresh}
        </Button>
        <span>
          {persistence === "postgres"
            ? labels.persisted
            : persistence === "unavailable"
              ? labels.dbUnavailable
              : "…"}
        </span>
        {error ? <span role="alert">{error}</span> : null}
      </div>

      <section style={{ display: "grid", gap: 8 }}>
        <h2 style={{ margin: 0, fontSize: "1.1rem" }}>{labels.prefsTitle}</h2>
        {TOGGLE_EVENTS.map((eventType) => (
          <label key={eventType} style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input
              type="checkbox"
              checked={enabled(eventType)}
              onChange={() => void toggle(eventType)}
            />
            {labels.emailRent} — {eventType}
          </label>
        ))}
      </section>

      <section style={{ display: "grid", gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: "1.1rem" }}>{labels.historyTitle}</h2>
        {notifications.length === 0 ? <p>{labels.empty}</p> : null}
        {notifications.map((row) => (
          <article
            key={row.id}
            style={{
              borderTop: "1px solid color-mix(in srgb, currentColor 18%, transparent)",
              paddingTop: 8,
            }}
          >
            <strong>{row.subject}</strong>
            <div>
              {row.eventType} · {row.channel} · {row.status}
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
