"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@rizdom/ui";

type ContractorOption = {
  id: string;
  companyName: string;
  trade: string | null;
  user: { displayName: string; email: string };
};
type PropertyOption = { id: string; name: string };
type TimelineEvent = { id: string; kind: string; message: string; createdAt: string };
type JobRow = {
  id: string;
  scheduledAt: string | null;
  quotationAmountMinor: number | null;
  quotationCurrency: string;
  quotationStatus: string;
  notes: string | null;
  contractor: ContractorOption;
};
type TicketRow = {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  priority: string;
  escalatedAt: string | null;
  tenantConfirmedAt: string | null;
  property: { id: string; name: string; city: string };
  jobs: JobRow[];
  timeline: TimelineEvent[];
  escalations: { id: string; kind: string; reason: string; queueJobId: string | null }[];
};

function money(amountMinor: number, currency: string) {
  return `${(amountMinor / 100).toFixed(2)} ${currency}`;
}

export function MaintenanceConsole({
  labels,
}: {
  labels: {
    refresh: string;
    persisted: string;
    dbUnavailable: string;
    createTitle: string;
    selectProperty: string;
    title: string;
    description: string;
    category: string;
    priority: string;
    create: string;
    triage: string;
    assign: string;
    selectContractor: string;
    requestQuote: string;
    escalate: string;
    cancel: string;
    acceptQuote: string;
    rejectQuote: string;
    noTickets: string;
    status: string;
    timeline: string;
    isolationNote: string;
  };
}) {
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [contractors, setContractors] = useState<ContractorOption[]>([]);
  const [properties, setProperties] = useState<PropertyOption[]>([]);
  const [persistence, setPersistence] = useState<"postgres" | "unavailable" | "loading">("loading");
  const [error, setError] = useState<string | null>(null);
  const [propertyId, setPropertyId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("GENERAL");
  const [priority, setPriority] = useState("NORMAL");
  const [assignTicketId, setAssignTicketId] = useState("");
  const [contractorId, setContractorId] = useState("");
  const [requestQuote, setRequestQuote] = useState(false);

  async function load() {
    setError(null);
    const [maintRes, propRes] = await Promise.all([
      fetch("/api/maintenance/tickets"),
      fetch("/api/properties"),
    ]);
    const maint = (await maintRes.json()) as {
      tickets?: TicketRow[];
      contractors?: ContractorOption[];
      persistence?: string;
      error?: { message?: string };
    };
    const props = (await propRes.json()) as {
      properties?: PropertyOption[];
      error?: { message?: string };
    };
    if (!maintRes.ok) {
      setError(maint.error?.message ?? "Failed to load tickets");
      return;
    }
    setTickets(maint.tickets ?? []);
    setContractors(maint.contractors ?? []);
    setPersistence(maint.persistence === "postgres" ? "postgres" : "unavailable");
    setProperties(props.properties ?? []);
    if (!propertyId && props.properties?.[0]) setPropertyId(props.properties[0].id);
    if (!contractorId && maint.contractors?.[0]) setContractorId(maint.contractors[0].id);
  }

  useEffect(() => {
    void load();
  }, []);

  async function onCreate(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const res = await fetch("/api/maintenance/tickets", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ propertyId, title, description, category, priority }),
    });
    const body = (await res.json()) as { error?: { message?: string } };
    if (!res.ok) {
      setError(body.error?.message ?? "Create failed");
      return;
    }
    setTitle("");
    setDescription("");
    await load();
  }

  async function postAction(url: string, payload: Record<string, unknown>) {
    setError(null);
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = (await res.json()) as { error?: { message?: string } };
    if (!res.ok) {
      setError(body.error?.message ?? "Action failed");
      return;
    }
    await load();
  }

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <p style={{ margin: 0, opacity: 0.85 }}>{labels.isolationNote}</p>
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
        <h2 style={{ margin: 0, fontSize: "1.1rem" }}>{labels.createTitle}</h2>
        <form onSubmit={(e) => void onCreate(e)} style={{ display: "grid", gap: 8, maxWidth: 520 }}>
          <label>
            {labels.selectProperty}
            <select value={propertyId} onChange={(e) => setPropertyId(e.target.value)} required>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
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
          <Button type="submit">{labels.create}</Button>
        </form>
      </section>

      <section style={{ display: "grid", gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: "1.1rem" }}>{labels.assign}</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void postAction("/api/maintenance/assign", {
              ticketId: assignTicketId,
              contractorProfileId: contractorId,
              requestQuotation: requestQuote,
            });
          }}
          style={{ display: "grid", gap: 8, maxWidth: 520 }}
        >
          <label>
            Ticket
            <select
              value={assignTicketId}
              onChange={(e) => setAssignTicketId(e.target.value)}
              required
            >
              <option value="">—</option>
              {tickets
                .filter((t) => !["COMPLETED", "CANCELLED"].includes(t.status))
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title} ({t.status})
                  </option>
                ))}
            </select>
          </label>
          <label>
            {labels.selectContractor}
            <select value={contractorId} onChange={(e) => setContractorId(e.target.value)} required>
              {contractors.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.companyName} — {c.user.displayName}
                </option>
              ))}
            </select>
          </label>
          <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input
              type="checkbox"
              checked={requestQuote}
              onChange={(e) => setRequestQuote(e.target.checked)}
            />
            {labels.requestQuote}
          </label>
          <Button type="submit">{labels.assign}</Button>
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
            <header style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "baseline" }}>
              <strong>{ticket.title}</strong>
              <span>
                {labels.status}: {ticket.status}
              </span>
              <span>
                {ticket.category} / {ticket.priority}
              </span>
              <span>
                {ticket.property.name} · {ticket.property.city}
              </span>
            </header>
            <p style={{ margin: 0 }}>{ticket.description}</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <Button
                type="button"
                onClick={() =>
                  void postAction("/api/maintenance/triage", {
                    ticketId: ticket.id,
                    note: "Staff triage",
                  })
                }
              >
                {labels.triage}
              </Button>
              <Button
                type="button"
                onClick={() =>
                  void postAction("/api/maintenance/escalate", {
                    ticketId: ticket.id,
                    reason: "Manual escalation from admin console",
                    kind: "MANUAL",
                  })
                }
              >
                {labels.escalate}
              </Button>
              <Button
                type="button"
                onClick={() =>
                  void postAction("/api/maintenance/cancel", {
                    ticketId: ticket.id,
                    reason: "Cancelled from admin console",
                  })
                }
              >
                {labels.cancel}
              </Button>
            </div>
            {ticket.jobs.map((job) => (
              <div key={job.id} style={{ paddingLeft: 8, display: "grid", gap: 4 }}>
                <span>
                  Job → {job.contractor.companyName}
                  {job.scheduledAt ? ` · ${new Date(job.scheduledAt).toLocaleString()}` : ""}
                  {job.quotationStatus !== "NONE"
                    ? ` · quote ${job.quotationStatus}${
                        job.quotationAmountMinor != null
                          ? ` ${money(job.quotationAmountMinor, job.quotationCurrency)}`
                          : ""
                      }`
                    : ""}
                </span>
                {job.quotationStatus === "SUBMITTED" ? (
                  <div style={{ display: "flex", gap: 8 }}>
                    <Button
                      type="button"
                      onClick={() =>
                        void postAction("/api/maintenance/quotation", {
                          jobId: job.id,
                          decision: "ACCEPTED",
                        })
                      }
                    >
                      {labels.acceptQuote}
                    </Button>
                    <Button
                      type="button"
                      onClick={() =>
                        void postAction("/api/maintenance/quotation", {
                          jobId: job.id,
                          decision: "REJECTED",
                        })
                      }
                    >
                      {labels.rejectQuote}
                    </Button>
                  </div>
                ) : null}
              </div>
            ))}
            <details>
              <summary>{labels.timeline}</summary>
              <ul>
                {ticket.timeline.map((event) => (
                  <li key={event.id}>
                    <code>{event.kind}</code> — {event.message}
                  </li>
                ))}
              </ul>
              {ticket.escalations.length > 0 ? (
                <ul>
                  {ticket.escalations.map((esc) => (
                    <li key={esc.id}>
                      {esc.kind}: {esc.reason}
                      {esc.queueJobId ? ` (${esc.queueJobId})` : ""}
                    </li>
                  ))}
                </ul>
              ) : null}
            </details>
          </article>
        ))}
      </section>
    </div>
  );
}
