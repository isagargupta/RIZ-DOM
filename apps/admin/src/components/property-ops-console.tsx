"use client";

import { useEffect, useState } from "react";
import { Button, EmptyState } from "@rizdom/ui";

type InspectionRow = {
  id: string;
  kind: string;
  status: string;
  scheduledAt: string | null;
  notes: string | null;
  property: { name: string; city: string };
  items: { area: string; condition: string; notes: string | null }[];
};

type MeterRow = {
  id: string;
  kind: string;
  label: string;
  unitOfMeasure: string;
  property: { name: string; city: string };
  readings: { valueMilli: number; readAt: string; notes: string | null }[];
};

type DepositRow = {
  id: string;
  kind: string;
  amountMinor: number;
  currency: string;
  occurredAt: string;
  notes: string | null;
  tenancy: { property: { name: string; city: string } };
};

function formatMoney(amountMinor: number, currency: string) {
  return new Intl.NumberFormat("pl-PL", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amountMinor / 100);
}

export function PropertyOpsConsole({
  labels,
}: {
  labels: {
    refresh: string;
    inspectionsTitle: string;
    metersTitle: string;
    depositsTitle: string;
    noInspections: string;
    noMeters: string;
    noDepositEvents: string;
    dbUnavailable: string;
  };
}) {
  const [inspections, setInspections] = useState<InspectionRow[]>([]);
  const [meters, setMeters] = useState<MeterRow[]>([]);
  const [deposits, setDeposits] = useState<DepositRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const response = await fetch("/api/property-ops");
    const body = (await response.json()) as {
      inspections?: InspectionRow[];
      meters?: MeterRow[];
      deposits?: DepositRow[];
      error?: { message?: string };
    };
    if (!response.ok) {
      setError(body.error?.message ?? labels.dbUnavailable);
      return;
    }
    setError(null);
    setInspections(body.inspections ?? []);
    setMeters(body.meters ?? []);
    setDeposits(body.deposits ?? []);
  }

  useEffect(() => {
    void load();
  }, []);

  return (
    <div className="rz-stack">
      <Button type="button" variant="ghost" onClick={() => void load()}>
        {labels.refresh}
      </Button>
      {error ? (
        <p className="rz-status" data-tone="danger" role="status">
          {error}
        </p>
      ) : null}

      <section className="rz-stack">
        <h2 className="rz-page-title" style={{ fontSize: "1.5rem" }}>
          {labels.inspectionsTitle}
        </h2>
        {inspections.length === 0 ? (
          <EmptyState title={labels.noInspections} body={labels.noInspections} />
        ) : (
          inspections.map((row) => (
            <article className="rz-panel" key={row.id}>
              <strong>
                {row.kind} · {row.status}
              </strong>
              <p>
                {row.property.name}, {row.property.city}
              </p>
              {row.notes ? <p className="rz-muted">{row.notes}</p> : null}
              <ul>
                {row.items.map((item, index) => (
                  <li key={`${row.id}-${index}`}>
                    {item.area}: {item.condition}
                    {item.notes ? ` — ${item.notes}` : ""}
                  </li>
                ))}
              </ul>
            </article>
          ))
        )}
      </section>

      <section className="rz-stack">
        <h2 className="rz-page-title" style={{ fontSize: "1.5rem" }}>
          {labels.metersTitle}
        </h2>
        {meters.length === 0 ? (
          <EmptyState title={labels.noMeters} body={labels.noMeters} />
        ) : (
          meters.map((row) => (
            <article className="rz-panel" key={row.id}>
              <strong>
                {row.label} ({row.kind})
              </strong>
              <p>
                {row.property.name}, {row.property.city}
              </p>
              {row.readings[0] ? (
                <p className="rz-muted">
                  {(row.readings[0].valueMilli / 1000).toFixed(3)} {row.unitOfMeasure} ·{" "}
                  {new Date(row.readings[0].readAt).toLocaleString("pl-PL")}
                </p>
              ) : null}
            </article>
          ))
        )}
      </section>

      <section className="rz-stack">
        <h2 className="rz-page-title" style={{ fontSize: "1.5rem" }}>
          {labels.depositsTitle}
        </h2>
        {deposits.length === 0 ? (
          <EmptyState title={labels.noDepositEvents} body={labels.noDepositEvents} />
        ) : (
          deposits.map((row) => (
            <article className="rz-panel" key={row.id}>
              <strong>
                {row.kind}: {formatMoney(row.amountMinor, row.currency)}
              </strong>
              <p>
                {row.tenancy.property.name}, {row.tenancy.property.city}
              </p>
              <p className="rz-muted">{new Date(row.occurredAt).toLocaleString("pl-PL")}</p>
              {row.notes ? <p className="rz-muted">{row.notes}</p> : null}
            </article>
          ))
        )}
      </section>
    </div>
  );
}
