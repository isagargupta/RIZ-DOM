"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@rizdom/ui";

type CityRow = {
  city: string;
  country: string;
  properties: number;
  occupied: number;
  occupancyRate: number;
};

type Report = {
  asOf: string;
  filters: { city: string | null; country: string | null };
  kpis: {
    propertiesUnderManagement: number;
    propertiesTotal: number;
    activeTenancies: number;
    occupancyRate: number;
    rentBilledMinor: number;
    rentCollectedMinor: number;
    rentCollectionRate: number;
    currency: string;
    openMaintenanceTickets: number;
    emergencyOpenTickets: number;
    avgMaintenanceResolutionHours: number | null;
    completedMaintenanceTickets: number;
  };
  byCity: CityRow[];
  notes: { caching: string; mobile: string; ai: string };
};

function pct(rate: number) {
  return `${(rate * 100).toFixed(1)}%`;
}

function money(amountMinor: number, currency: string) {
  return `${(amountMinor / 100).toFixed(2)} ${currency}`;
}

export function ExecutiveReport({
  labels,
}: {
  labels: {
    refresh: string;
    persisted: string;
    dbUnavailable: string;
    city: string;
    country: string;
    apply: string;
    note: string;
    managed: string;
    occupancy: string;
    rentRate: string;
    maintenanceAvg: string;
    openTickets: string;
    byCity: string;
    stubs: string;
  };
}) {
  const [report, setReport] = useState<Report | null>(null);
  const [persistence, setPersistence] = useState<"postgres" | "unavailable" | "loading">("loading");
  const [error, setError] = useState<string | null>(null);
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("PL");

  async function load(nextCity = city, nextCountry = country) {
    setError(null);
    const params = new URLSearchParams();
    if (nextCity.trim()) params.set("city", nextCity.trim());
    if (nextCountry.trim()) params.set("country", nextCountry.trim().toUpperCase());
    const res = await fetch(`/api/reports/executive?${params.toString()}`);
    const body = (await res.json()) as {
      report?: Report;
      persistence?: string;
      error?: { message?: string };
    };
    if (!res.ok) {
      setError(body.error?.message ?? "Failed to load report");
      return;
    }
    setReport(body.report ?? null);
    setPersistence(body.persistence === "postgres" ? "postgres" : "unavailable");
  }

  useEffect(() => {
    void load();
  }, []);

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <p style={{ margin: 0, opacity: 0.85 }}>{labels.note}</p>
      <form
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          void load();
        }}
        style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "end" }}
      >
        <label>
          {labels.city}
          <input value={city} onChange={(e) => setCity(e.target.value)} />
        </label>
        <label>
          {labels.country}
          <input
            value={country}
            onChange={(e) => setCountry(e.target.value.toUpperCase())}
            maxLength={2}
          />
        </label>
        <Button type="submit">{labels.apply}</Button>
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
      </form>

      {report ? (
        <>
          <section
            style={{
              display: "grid",
              gap: 12,
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            }}
          >
            <div>
              <strong>{labels.managed}</strong>
              <div>{report.kpis.propertiesUnderManagement}</div>
            </div>
            <div>
              <strong>{labels.occupancy}</strong>
              <div>{pct(report.kpis.occupancyRate)}</div>
            </div>
            <div>
              <strong>{labels.rentRate}</strong>
              <div>
                {pct(report.kpis.rentCollectionRate)} (
                {money(report.kpis.rentCollectedMinor, report.kpis.currency)} /{" "}
                {money(report.kpis.rentBilledMinor, report.kpis.currency)})
              </div>
            </div>
            <div>
              <strong>{labels.maintenanceAvg}</strong>
              <div>
                {report.kpis.avgMaintenanceResolutionHours == null
                  ? "—"
                  : `${report.kpis.avgMaintenanceResolutionHours.toFixed(1)} h`}
              </div>
            </div>
            <div>
              <strong>{labels.openTickets}</strong>
              <div>
                {report.kpis.openMaintenanceTickets} (
                {report.kpis.emergencyOpenTickets} emergency)
              </div>
            </div>
          </section>

          <section style={{ display: "grid", gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: "1.1rem" }}>{labels.byCity}</h2>
            {report.byCity.length === 0 ? <p>—</p> : null}
            {report.byCity.map((row) => (
              <div key={`${row.country}-${row.city}`}>
                {row.city}, {row.country}: {row.occupied}/{row.properties} occupied (
                {pct(row.occupancyRate)})
              </div>
            ))}
          </section>

          <p style={{ margin: 0, opacity: 0.8 }}>{labels.stubs}</p>
          <ul>
            <li>{report.notes.caching}</li>
            <li>{report.notes.mobile}</li>
            <li>{report.notes.ai}</li>
          </ul>
        </>
      ) : null}
    </div>
  );
}
