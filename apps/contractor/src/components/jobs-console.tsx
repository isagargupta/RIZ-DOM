"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@rizdom/ui";

type TimelineEvent = { id: string; kind: string; message: string };
type JobRow = {
  id: string;
  scheduledAt: string | null;
  notes: string | null;
  quotationAmountMinor: number | null;
  quotationCurrency: string;
  quotationStatus: string;
  ticket: {
    id: string;
    title: string;
    description: string;
    category: string;
    status: string;
    priority: string;
    property: { name: string; city: string };
    timeline: TimelineEvent[];
  };
};

function money(amountMinor: number, currency: string) {
  return `${(amountMinor / 100).toFixed(2)} ${currency}`;
}

export function ContractorJobsConsole({
  labels,
  scheduleOnly,
}: {
  scheduleOnly?: boolean;
  labels: {
    refresh: string;
    persisted: string;
    dbUnavailable: string;
    noJobs: string;
    start: string;
    schedule: string;
    quote: string;
    amountMinor: string;
    done: string;
    isolationNote: string;
    status: string;
  };
}) {
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [persistence, setPersistence] = useState<"postgres" | "unavailable" | "loading">("loading");
  const [error, setError] = useState<string | null>(null);
  const [quoteAmounts, setQuoteAmounts] = useState<Record<string, string>>({});
  const [scheduleValues, setScheduleValues] = useState<Record<string, string>>({});

  async function load() {
    setError(null);
    const res = await fetch("/api/maintenance/jobs");
    const body = (await res.json()) as {
      jobs?: JobRow[];
      persistence?: string;
      error?: { message?: string };
    };
    if (!res.ok) {
      setError(body.error?.message ?? "Failed to load jobs");
      return;
    }
    setJobs(body.jobs ?? []);
    setPersistence(body.persistence === "postgres" ? "postgres" : "unavailable");
  }

  useEffect(() => {
    void load();
  }, []);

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

  const visible = scheduleOnly
    ? jobs.filter((job) => job.scheduledAt || job.ticket.status !== "COMPLETED")
    : jobs;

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

      <section style={{ display: "grid", gap: 16 }}>
        {visible.length === 0 ? <p>{labels.noJobs}</p> : null}
        {visible.map((job) => (
          <article
            key={job.id}
            style={{
              borderTop: "1px solid color-mix(in srgb, currentColor 18%, transparent)",
              paddingTop: 12,
              display: "grid",
              gap: 8,
            }}
          >
            <strong>{job.ticket.title}</strong>
            <span>
              {job.ticket.property.name} · {job.ticket.property.city} · {labels.status}:{" "}
              {job.ticket.status} · {job.ticket.category} / {job.ticket.priority}
            </span>
            <p style={{ margin: 0 }}>{job.ticket.description}</p>
            {job.scheduledAt ? (
              <span>{labels.schedule}: {new Date(job.scheduledAt).toLocaleString()}</span>
            ) : null}
            {job.quotationStatus !== "NONE" ? (
              <span>
                {labels.quote}: {job.quotationStatus}
                {job.quotationAmountMinor != null
                  ? ` · ${money(job.quotationAmountMinor, job.quotationCurrency)}`
                  : ""}
              </span>
            ) : null}

            {!scheduleOnly ? (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                <Button
                  type="button"
                  onClick={() => void postAction("/api/maintenance/start", { jobId: job.id })}
                >
                  {labels.start}
                </Button>
                <Button
                  type="button"
                  onClick={() =>
                    void postAction("/api/maintenance/done", {
                      jobId: job.id,
                      notes: "Repair completed on site",
                    })
                  }
                >
                  {labels.done}
                </Button>
              </div>
            ) : null}

            <form
              onSubmit={(event: FormEvent) => {
                event.preventDefault();
                const value = scheduleValues[job.id];
                void postAction("/api/maintenance/schedule", {
                  jobId: job.id,
                  scheduledAt: value ? new Date(value).toISOString() : null,
                });
              }}
              style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "end" }}
            >
              <label>
                {labels.schedule}
                <input
                  type="datetime-local"
                  value={scheduleValues[job.id] ?? ""}
                  onChange={(e) =>
                    setScheduleValues((prev) => ({ ...prev, [job.id]: e.target.value }))
                  }
                />
              </label>
              <Button type="submit">{labels.schedule}</Button>
            </form>

            {!scheduleOnly &&
            (job.quotationStatus === "REQUESTED" || job.quotationStatus === "NONE") ? (
              <form
                onSubmit={(event: FormEvent) => {
                  event.preventDefault();
                  const amount = Number(quoteAmounts[job.id] ?? "0");
                  void postAction("/api/maintenance/quotation", {
                    jobId: job.id,
                    amountMinor: amount,
                  });
                }}
                style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "end" }}
              >
                <label>
                  {labels.amountMinor}
                  <input
                    type="number"
                    min={1}
                    step={1}
                    value={quoteAmounts[job.id] ?? ""}
                    onChange={(e) =>
                      setQuoteAmounts((prev) => ({ ...prev, [job.id]: e.target.value }))
                    }
                    required
                  />
                </label>
                <Button type="submit">{labels.quote}</Button>
              </form>
            ) : null}

            <details>
              <summary>Timeline</summary>
              <ul>
                {job.ticket.timeline.map((event) => (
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
