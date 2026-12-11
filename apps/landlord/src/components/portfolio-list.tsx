"use client";

import { useEffect, useState } from "react";
import { Button } from "@rizdom/ui";

type PropertyRow = {
  id: string;
  name: string;
  addressLine1: string;
  city: string;
  country: string;
  timezone: string;
  availability: string;
  managementStatus: string;
};

export function PortfolioList({
  labels,
}: {
  labels: {
    refresh: string;
    persisted: string;
    dbUnavailable: string;
    noOwned: string;
    location: string;
    availability: string;
    managementStatus: string;
    devSeedNote: string;
  };
}) {
  const [properties, setProperties] = useState<PropertyRow[]>([]);
  const [persistence, setPersistence] = useState("unknown");
  const [message, setMessage] = useState<string | null>(null);

  async function refresh() {
    const response = await fetch("/api/portfolio");
    const body = (await response.json()) as {
      properties?: PropertyRow[];
      persistence?: string;
      error?: { message?: string };
    };
    if (!response.ok) {
      setMessage(body.error?.message ?? labels.dbUnavailable);
      return;
    }
    setProperties(body.properties ?? []);
    setPersistence(body.persistence ?? "unknown");
    if (body.persistence === "unavailable") setMessage(labels.dbUnavailable);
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
      <p className="rz-muted">{labels.devSeedNote}</p>
      {message ? <p role="status">{message}</p> : null}
      {properties.length === 0 ? (
        <section className="rz-panel">
          <p>{labels.noOwned}</p>
        </section>
      ) : (
        properties.map((property) => (
          <section className="rz-panel" key={property.id}>
            <h2>{property.name}</h2>
            <p>
              {labels.location}: {property.addressLine1}, {property.city}, {property.country} (
              {property.timezone})
            </p>
            <p>
              {labels.availability}: {property.availability}
            </p>
            <p>
              {labels.managementStatus}: {property.managementStatus}
            </p>
          </section>
        ))
      )}
    </div>
  );
}
