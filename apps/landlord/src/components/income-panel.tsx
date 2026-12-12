"use client";

import { useEffect, useState } from "react";
import { Button } from "@rizdom/ui";

type StatementRow = {
  id: string;
  periodStart: string;
  periodEnd: string;
  netPayableMinor: number;
  totalRentMinor: number;
  totalFeesMinor: number;
  totalExpensesMinor: number;
  currency: string;
  status: string;
  lines?: { id: string; kind: string; amountMinor: number; description: string }[];
};

function money(amountMinor: number, currency: string, locale: string) {
  return new Intl.NumberFormat(locale === "pl" ? "pl-PL" : "en-GB", {
    style: "currency",
    currency,
  }).format(amountMinor / 100);
}

export function IncomePanel({
  locale,
  labels,
}: {
  locale: string;
  labels: {
    refresh: string;
    dbUnavailable: string;
    separationNote: string;
    openPayable: string;
    noStatements: string;
    rentCollected: string;
    fees: string;
    expenses: string;
    net: string;
  };
}) {
  const [statements, setStatements] = useState<StatementRow[]>([]);
  const [openPayableMinor, setOpenPayableMinor] = useState(0);
  const [currency, setCurrency] = useState("PLN");
  const [persistence, setPersistence] = useState("unknown");

  async function refresh() {
    const response = await fetch("/api/income");
    const body = (await response.json()) as {
      statements?: StatementRow[];
      openPayableMinor?: number;
      currency?: string;
      persistence?: string;
    };
    setStatements(body.statements ?? []);
    setOpenPayableMinor(body.openPayableMinor ?? 0);
    setCurrency(body.currency ?? "PLN");
    setPersistence(body.persistence ?? "unknown");
  }

  useEffect(() => {
    void refresh();
  }, []);

  return (
    <div className="rz-stack">
      <p className="rz-muted">{labels.separationNote}</p>
      <div className="rz-row">
        <Button type="button" onClick={() => void refresh()}>
          {labels.refresh}
        </Button>
        <span className="rz-muted">{persistence}</span>
        {persistence === "unavailable" ? <span className="rz-muted">{labels.dbUnavailable}</span> : null}
      </div>
      <p>
        <strong>{labels.openPayable}:</strong> {money(openPayableMinor, currency, locale)}
      </p>
      {statements.length === 0 ? (
        <p className="rz-muted">{labels.noStatements}</p>
      ) : (
        <ul className="rz-stack">
          {statements.map((statement) => (
            <li key={statement.id}>
              <strong>
                {new Date(statement.periodStart).toLocaleDateString(locale === "pl" ? "pl-PL" : "en-GB")} –{" "}
                {new Date(statement.periodEnd).toLocaleDateString(locale === "pl" ? "pl-PL" : "en-GB")}
              </strong>
              <div>
                {labels.rentCollected}: {money(statement.totalRentMinor, statement.currency, locale)} · {labels.fees}:{" "}
                {money(statement.totalFeesMinor, statement.currency, locale)} · {labels.expenses}:{" "}
                {money(statement.totalExpensesMinor, statement.currency, locale)}
              </div>
              <div>
                {labels.net}: {money(statement.netPayableMinor, statement.currency, locale)}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
