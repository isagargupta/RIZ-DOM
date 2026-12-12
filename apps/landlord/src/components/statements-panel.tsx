"use client";

import { useEffect, useState } from "react";
import { Button } from "@rizdom/ui";

type StatementRow = {
  id: string;
  periodStart: string;
  periodEnd: string;
  netPayableMinor: number;
  currency: string;
  status: string;
  lines: { id: string; kind: string; amountMinor: number; description: string }[];
};

function money(amountMinor: number, currency: string, locale: string) {
  return new Intl.NumberFormat(locale === "pl" ? "pl-PL" : "en-GB", {
    style: "currency",
    currency,
  }).format(amountMinor / 100);
}

export function StatementsPanel({
  locale,
  labels,
}: {
  locale: string;
  labels: {
    refresh: string;
    dbUnavailable: string;
    noStatements: string;
    net: string;
  };
}) {
  const [statements, setStatements] = useState<StatementRow[]>([]);
  const [persistence, setPersistence] = useState("unknown");

  async function refresh() {
    const response = await fetch("/api/statements");
    const body = (await response.json()) as { statements?: StatementRow[]; persistence?: string };
    setStatements(body.statements ?? []);
    setPersistence(body.persistence ?? "unknown");
  }

  useEffect(() => {
    void refresh();
  }, []);

  return (
    <div className="rz-stack">
      <div className="rz-row">
        <Button type="button" onClick={() => void refresh()}>
          {labels.refresh}
        </Button>
        <span className="rz-muted">{persistence}</span>
        {persistence === "unavailable" ? <span className="rz-muted">{labels.dbUnavailable}</span> : null}
      </div>
      {statements.length === 0 ? (
        <p className="rz-muted">{labels.noStatements}</p>
      ) : (
        <ul className="rz-stack">
          {statements.map((statement) => (
            <li key={statement.id} className="rz-stack">
              <strong>
                {new Date(statement.periodStart).toLocaleDateString(locale === "pl" ? "pl-PL" : "en-GB")} –{" "}
                {new Date(statement.periodEnd).toLocaleDateString(locale === "pl" ? "pl-PL" : "en-GB")} ·{" "}
                {labels.net}: {money(statement.netPayableMinor, statement.currency, locale)}
              </strong>
              <ul className="rz-stack">
                {statement.lines.map((line) => (
                  <li key={line.id} className="rz-muted">
                    {line.kind}: {money(line.amountMinor, statement.currency, locale)} — {line.description}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
