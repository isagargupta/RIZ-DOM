"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@rizdom/ui";

type TenancyOption = {
  id: string;
  property: { id: string; name: string; city: string };
};
type TimelineEvent = { id: string; kind: string; message: string; createdAt: string };
type TicketRow = {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  priority: string;
  property: { id: string; name: string; city: string };
  timeline: TimelineEvent[];
};

export function TenantMaintenanceConsole({
  labels,
}: {
  labels: {
    refresh: string;
    persisted: string;
    dbUnavailable: string;
    reportTitle: string;
    selectTenancy: string;
    title: string;
    description: string;
    category: string;
    priority: string;
    submit: string;
    confirm: string;
    reject: string;
    noTickets: string;
    status: string;
    confirmNote: string;
  };
}) {
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [tenancies, setTenancies] = useState<TenancyOption[]>([]);
  const [persistence, setPersistence] = useState<"postgres" | "unavailable" | "loading">("loading");
  const [error, setError] = useState<string | null>(null);
  const [tenancyId, setTenancyId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("GENERAL");
  const [priority, setPriority] = useState("NORMAL");

  async function load() {
    setError(null);
    const res = await fetch("/api/maintenance/tickets");
    const body = (await res.json()) as {
      tickets?: TicketRow[];
      tenancies?: TenancyOption[];
      persistence?: string;
      error?: { message?: string };
    };
    if (!res.ok) {
      setError(body.error?.message ?? "Failed to load");
      return;
    }
    setTickets(body.tickets ?? []);
    setTenancies(body.tenancies ?? []);
    setPersistence(body.persistence === "postgres" ? "postgres" : "unavailable");
    if (!tenancyId && body.tenancies?.[0]) setTenancyId(body.tenancies[0].id);
  }

  useEffect(() => {
    void load();
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const tenancy = tenancies.find((t) => t.id === tenancyId);
    if (!tenancy) return;
    setError(null);
    const res = await fetch("/api/maintenance/tickets", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        propertyId: tenancy.property.id,
        tenancyId,
        title,
        description,
        category,
        priority,
      }),
    });
    const body = (await res.json()) as { error?: { message?: string } };
    if (!res.ok) {
      setError(body.error?.message ?? "Report failed");
      return;
    }
    setTitle("");
    setDescription("");
    await load();
  }

  async function confirm(ticketId: string, confirmed: boolean) {
    setError(null);
    const res = await fetch("/api/maintenance/confirm", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ticketId, confirmed }),
    });
    const body = (await res.json()) as { error?: { message?: string } };
    if (!res.ok) {
      setError(body.error?.message ?? "Confirm failed");
      return;
    }
    await load();
  }

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <p style={{ margin: 0, opacity: 0.85 }}>{labels.confirmNote}</p>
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

      <section style={{ display: "grid", gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: "1.1rem" }}>{labels.reportTitle}</h2>
        <form onSubmit={(e) => void onSubmit(e)} style={{ display: "grid", gap: 8, maxWidth: 520 }}>
          <label>
            {labels.selectTenancy}
            <select value={tenancyId} onChange={(e) => setTenancyId(e.target.value)} required>
              {tenancies.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.property.name} · {t.property.city}
                </option>
              ))}
            </select>
          </label>
          <label>
            {labels.title}
            <input value={title} onChange={(e) => setTitle(e.target.value)} required minLength={3} />
          </label>
          <label>
            {labels.description}
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              minLength={8}
              rows={3}
            />
          </label>
          <label>
            {labels.category}
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {[
                "PLUMBING",
                "ELECTRICAL",
                "HVAC",
                "APPLIANCES",
                "GENERAL",
                "STRUCTURAL",
                "OTHER",
              ].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label>
            {labels.priority}
            <select value={priority} onChange={(e) => setPriority(e.target.value)}>
              {["LOW", "NORMAL", "HIGH", "EMERGENCY"].map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
          <Button type="submit">{labels.submit}</Button>
        </form>
      </section>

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
              {labels.status}: {ticket.status} · {ticket.category} / {ticket.priority}
            </span>
            <p style={{ margin: 0 }}>{ticket.description}</p>
            {ticket.status === "AWAITING_TENANT_CONFIRMATION" ? (
              <div style={{ display: "flex", gap: 8 }}>
                <Button type="button" onClick={() => void confirm(ticket.id, true)}>
                  {labels.confirm}
                </Button>
                <Button type="button" onClick={() => void confirm(ticket.id, false)}>
                  {labels.reject}
                </Button>
              </div>
            ) : null}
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
