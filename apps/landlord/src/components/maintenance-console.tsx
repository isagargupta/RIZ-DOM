"use client";

import { useEffect, useState } from "react";
import { Button } from "@rizdom/ui";

type TimelineEvent = { id: string; kind: string; message: string; createdAt: string };
type TicketRow = {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  priority: string;
  property: { id: string; name: string; city: string };
  jobs: {
    id: string;
    quotationStatus: string;
    quotationAmountMinor: number | null;
    quotationCurrency: string;
    contractor: { companyName: string };
  }[];
  timeline: TimelineEvent[];
};

export function LandlordMaintenanceConsole({
  labels,
}: {
  labels: {
    refresh: string;
    persisted: string;
    dbUnavailable: string;
    noTickets: string;
    status: string;
    readOnlyNote: string;
  };
}) {
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [persistence, setPersistence] = useState<"postgres" | "unavailable" | "loading">("loading");
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setError(null);
    const res = await fetch("/api/maintenance/tickets");
    const body = (await res.json()) as {
      tickets?: TicketRow[];
      persistence?: string;
      error?: { message?: string };
    };
    if (!res.ok) {
      setError(body.error?.message ?? "Failed to load");
      return;
    }
    setTickets(body.tickets ?? []);
    setPersistence(body.persistence === "postgres" ? "postgres" : "unavailable");
  }

  useEffect(() => {
    void load();
  }, []);

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <p style={{ margin: 0, opacity: 0.85 }}>{labels.readOnlyNote}</p>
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
      <section style={{ display: "grid", gap: 16 }}>
        {tickets.length === 0 ? <p>{labels.noTickets}</p> : null}
        {tickets.map((ticket) => (
          <article
            key={ticket.id}
            style={{
              borderTop: "1px solid color-mix(in srgb, currentColor 18%, transparent)",
              paddingTop: 12,
              display: "grid",
              gap: 8,
            }}
          >
            <strong>{ticket.title}</strong>
            <span>
              {ticket.property.name} · {labels.status}: {ticket.status} · {ticket.category} /{" "}
              {ticket.priority}
            </span>
            <p style={{ margin: 0 }}>{ticket.description}</p>
            {ticket.jobs.map((job) => (
              <span key={job.id}>
                {job.contractor.companyName}
                {job.quotationStatus !== "NONE" ? ` · quote ${job.quotationStatus}` : ""}
              </span>
            ))}
            <details>
              <summary>Timeline</summary>
              <ul>
                {ticket.timeline.map((event) => (
                  <li key={event.id}>
                    <code>{event.kind}</code> — {event.message}
                  </li>
                ))}
              </ul>
            </details>
          </article>
        ))}
      </section>
    </div>
  );
}
