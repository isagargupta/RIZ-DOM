"use client";

import { useEffect, useState } from "react";
import { Button } from "@rizdom/ui";

type TenancyRow = {
  id: string;
  status: string;
  startsOn: string | null;
  endsOn: string | null;
  rentAmountMinor: number;
  currency: string;
  depositAmountMinor: number;
  property: { name: string; addressLine1: string; city: string; country: string };
  unit: { label: string } | null;
};

function money(amountMinor: number, currency: string, locale: string) {
  return new Intl.NumberFormat(locale === "pl" ? "pl-PL" : "en-GB", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amountMinor / 100);
}

export function TenancyPanel({
  locale,
  labels,
}: {
  locale: string;
  labels: {
    refresh: string;
    persisted: string;
    dbUnavailable: string;
    empty: string;
    status: string;
    rent: string;
    deposit: string;
    period: string;
    rentNote: string;
  };
}) {
  const [tenancies, setTenancies] = useState<TenancyRow[]>([]);
  const [persistence, setPersistence] = useState("unknown");

  async function refresh() {
    const response = await fetch("/api/tenancies");
    const body = (await response.json()) as { tenancies?: TenancyRow[]; persistence?: string };
    setTenancies(body.tenancies ?? []);
    setPersistence(body.persistence ?? "unknown");
  }

  useEffect(() => {
    void refresh();
  }, []);

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <Button type="button" variant="ghost" onClick={() => void refresh()}>
          {labels.refresh}
        </Button>
        <span className="rz-muted">
          {persistence === "postgres" ? labels.persisted : labels.dbUnavailable}
        </span>
      </div>
      <p className="rz-muted">{labels.rentNote}</p>
      {tenancies.length === 0 ? (
        <p>{labels.empty}</p>
      ) : (
        tenancies.map((tenancy) => (
          <section className="rz-panel" key={tenancy.id}>
            <h2>{tenancy.property.name}</h2>
            <p>
              {tenancy.property.addressLine1}, {tenancy.property.city}, {tenancy.property.country}
              {tenancy.unit ? ` · ${tenancy.unit.label}` : ""}
            </p>
            <p>
              {labels.status}: {tenancy.status}
            </p>
            <p>
              {labels.period}: {tenancy.startsOn ?? "—"} → {tenancy.endsOn ?? "—"}
            </p>
            <p>
              {labels.rent}: {money(tenancy.rentAmountMinor, tenancy.currency, locale)}
            </p>
            <p>
              {labels.deposit}: {money(tenancy.depositAmountMinor, tenancy.currency, locale)}
            </p>
          </section>
        ))
      )}
    </div>
  );
}
