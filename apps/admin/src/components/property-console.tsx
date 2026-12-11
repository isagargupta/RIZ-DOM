"use client";

import { useEffect, useState, type FormEvent } from "react";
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
  ownerships?: { landlord: { id: string; legalName: string; user: { email: string } } }[];
  management?: { manager: { id: string; displayName: string; email: string } }[];
};

type LandlordRow = {
  id: string;
  legalName: string;
  user: { email: string; displayName: string };
};

type ManagerRow = {
  id: string;
  displayName: string;
  email: string;
};

type Labels = {
  refresh: string;
  persisted: string;
  dbUnavailable: string;
  create: string;
  created: string;
  devSeedNote: string;
  registerProperty: string;
  propertyName: string;
  address: string;
  postalCode: string;
  city: string;
  country: string;
  timezone: string;
  availability: string;
  managementStatus: string;
  owners: string;
  managers: string;
  onboardLandlord: string;
  legalName: string;
  taxId: string;
  assignOwnership: string;
  shareBasisPoints: string;
  assignManager: string;
  registerDocument: string;
  documentTitle: string;
  storageKey: string;
  documentMetaOnly: string;
  email: string;
  displayName: string;
  noProperties: string;
  selectProperty: string;
  selectLandlord: string;
  selectManager: string;
  startsOn: string;
  propertiesTitle: string;
};

export function PropertyConsole({ labels }: { labels: Labels }) {
  const [properties, setProperties] = useState<PropertyRow[]>([]);
  const [landlords, setLandlords] = useState<LandlordRow[]>([]);
  const [managers, setManagers] = useState<ManagerRow[]>([]);
  const [persistence, setPersistence] = useState<string>("unknown");
  const [message, setMessage] = useState<string | null>(null);
  const [selectedPropertyId, setSelectedPropertyId] = useState("");

  async function refresh() {
    const [propertyRes, landlordRes, managerRes] = await Promise.all([
      fetch("/api/properties"),
      fetch("/api/landlords"),
      fetch("/api/management-assignments"),
    ]);
    const propertyBody = (await propertyRes.json()) as {
      properties?: PropertyRow[];
      persistence?: string;
      message?: string;
      error?: { message?: string };
    };
    const landlordBody = (await landlordRes.json()) as { landlords?: LandlordRow[] };
    const managerBody = (await managerRes.json()) as { managers?: ManagerRow[] };
    if (!propertyRes.ok) {
      setMessage(propertyBody.error?.message ?? labels.dbUnavailable);
      return;
    }
    setProperties(propertyBody.properties ?? []);
    setLandlords(landlordBody.landlords ?? []);
    setManagers(managerBody.managers ?? []);
    setPersistence(propertyBody.persistence ?? "unknown");
    if (propertyBody.persistence === "unavailable") {
      setMessage(labels.dbUnavailable);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function onRegisterProperty(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/properties", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        addressLine1: form.get("addressLine1"),
        postalCode: form.get("postalCode") || undefined,
        city: form.get("city"),
        country: String(form.get("country") ?? "PL").toUpperCase(),
        timezone: form.get("timezone"),
        availability: form.get("availability"),
        managementStatus: form.get("managementStatus"),
      }),
    });
    const body = (await response.json()) as { error?: { message?: string } };
    setMessage(response.ok ? labels.created : (body.error?.message ?? labels.dbUnavailable));
    if (response.ok) {
      event.currentTarget.reset();
      await refresh();
    }
  }

  async function onOnboardLandlord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/landlords", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: form.get("email"),
        displayName: form.get("displayName"),
        legalName: form.get("legalName"),
        taxId: form.get("taxId") || undefined,
        locale: "pl",
      }),
    });
    const body = (await response.json()) as { error?: { message?: string } };
    setMessage(response.ok ? labels.created : (body.error?.message ?? labels.dbUnavailable));
    if (response.ok) {
      event.currentTarget.reset();
      await refresh();
    }
  }

  async function onAssignOwnership(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/ownerships", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        propertyId: form.get("propertyId"),
        landlordProfileId: form.get("landlordProfileId"),
        shareBasisPoints: Number(form.get("shareBasisPoints")),
        isPrimary: true,
        startsOn: form.get("startsOn"),
      }),
    });
    const body = (await response.json()) as { error?: { message?: string } };
    setMessage(response.ok ? labels.created : (body.error?.message ?? labels.dbUnavailable));
    if (response.ok) await refresh();
  }

  async function onAssignManager(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/management-assignments", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        propertyId: form.get("propertyId"),
        managerUserId: form.get("managerUserId"),
        startsAt: new Date(String(form.get("startsAt"))).toISOString(),
        agreementRef: form.get("agreementRef") || undefined,
      }),
    });
    const body = (await response.json()) as { error?: { message?: string } };
    setMessage(response.ok ? labels.created : (body.error?.message ?? labels.dbUnavailable));
    if (response.ok) await refresh();
  }

  async function onRegisterDocument(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/documents", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        propertyId: form.get("propertyId"),
        title: form.get("title"),
        storageKey: form.get("storageKey"),
        kind: "OTHER",
      }),
    });
    const body = (await response.json()) as { error?: { message?: string } };
    setMessage(response.ok ? labels.created : (body.error?.message ?? labels.dbUnavailable));
    if (response.ok) event.currentTarget.reset();
  }

  async function onAvailabilityChange(propertyId: string, availability: string) {
    const response = await fetch(`/api/properties/${propertyId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ availability }),
    });
    const body = (await response.json()) as { error?: { message?: string } };
    setMessage(response.ok ? labels.created : (body.error?.message ?? labels.dbUnavailable));
    if (response.ok) await refresh();
  }

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <Button type="button" variant="ghost" onClick={() => void refresh()}>
          {labels.refresh}
        </Button>
        <span className="rz-muted">
          {persistence === "postgres" ? labels.persisted : labels.dbUnavailable}
        </span>
      </div>
      <p className="rz-muted">{labels.devSeedNote}</p>
      {message ? <p role="status">{message}</p> : null}

      <section className="rz-panel">
        <h2>{labels.registerProperty}</h2>
        <form onSubmit={onRegisterProperty}>
          <div className="rz-field">
            <label className="rz-label" htmlFor="name">
              {labels.propertyName}
            </label>
            <input className="rz-input" id="name" name="name" required />
          </div>
          <div className="rz-field">
            <label className="rz-label" htmlFor="addressLine1">
              {labels.address}
            </label>
            <input className="rz-input" id="addressLine1" name="addressLine1" required />
          </div>
          <div className="rz-field">
            <label className="rz-label" htmlFor="postalCode">
              {labels.postalCode}
            </label>
            <input className="rz-input" id="postalCode" name="postalCode" />
          </div>
          <div className="rz-field">
            <label className="rz-label" htmlFor="city">
              {labels.city}
            </label>
            <input className="rz-input" id="city" name="city" defaultValue="Warszawa" required />
          </div>
          <div className="rz-field">
            <label className="rz-label" htmlFor="country">
              {labels.country}
            </label>
            <input className="rz-input" id="country" name="country" defaultValue="PL" required />
          </div>
          <div className="rz-field">
            <label className="rz-label" htmlFor="timezone">
              {labels.timezone}
            </label>
            <input
              className="rz-input"
              id="timezone"
              name="timezone"
              defaultValue="Europe/Warsaw"
              required
            />
          </div>
          <div className="rz-field">
            <label className="rz-label" htmlFor="availability">
              {labels.availability}
            </label>
            <select className="rz-input" id="availability" name="availability" defaultValue="DRAFT">
              <option value="DRAFT">DRAFT</option>
              <option value="ONBOARDING">ONBOARDING</option>
              <option value="AVAILABLE">AVAILABLE</option>
              <option value="MARKETING">MARKETING</option>
              <option value="OCCUPIED">OCCUPIED</option>
            </select>
          </div>
          <div className="rz-field">
            <label className="rz-label" htmlFor="managementStatus">
              {labels.managementStatus}
            </label>
            <select
              className="rz-input"
              id="managementStatus"
              name="managementStatus"
              defaultValue="PROSPECT"
            >
              <option value="PROSPECT">PROSPECT</option>
              <option value="ONBOARDING">ONBOARDING</option>
              <option value="ACTIVE">ACTIVE</option>
            </select>
          </div>
          <Button type="submit">{labels.create}</Button>
        </form>
      </section>

      <section className="rz-panel">
        <h2>{labels.onboardLandlord}</h2>
        <form onSubmit={onOnboardLandlord}>
          <div className="rz-field">
            <label className="rz-label" htmlFor="email">
              {labels.email}
            </label>
            <input className="rz-input" id="email" name="email" type="email" required />
          </div>
          <div className="rz-field">
            <label className="rz-label" htmlFor="displayName">
              {labels.displayName}
            </label>
            <input className="rz-input" id="displayName" name="displayName" required />
          </div>
          <div className="rz-field">
            <label className="rz-label" htmlFor="legalName">
              {labels.legalName}
            </label>
            <input className="rz-input" id="legalName" name="legalName" required />
          </div>
          <div className="rz-field">
            <label className="rz-label" htmlFor="taxId">
              {labels.taxId}
            </label>
            <input className="rz-input" id="taxId" name="taxId" />
          </div>
          <Button type="submit">{labels.create}</Button>
        </form>
      </section>

      <section className="rz-panel">
        <h2>{labels.assignOwnership}</h2>
        <form onSubmit={onAssignOwnership}>
          <div className="rz-field">
            <label className="rz-label" htmlFor="ownershipProperty">
              {labels.selectProperty}
            </label>
            <select className="rz-input" id="ownershipProperty" name="propertyId" required>
              <option value="">{labels.selectProperty}</option>
              {properties.map((property) => (
                <option key={property.id} value={property.id}>
                  {property.name}
                </option>
              ))}
            </select>
          </div>
          <div className="rz-field">
            <label className="rz-label" htmlFor="landlordProfileId">
              {labels.selectLandlord}
            </label>
            <select className="rz-input" id="landlordProfileId" name="landlordProfileId" required>
              <option value="">{labels.selectLandlord}</option>
              {landlords.map((landlord) => (
                <option key={landlord.id} value={landlord.id}>
                  {landlord.legalName} ({landlord.user.email})
                </option>
              ))}
            </select>
          </div>
          <div className="rz-field">
            <label className="rz-label" htmlFor="shareBasisPoints">
              {labels.shareBasisPoints}
            </label>
            <input
              className="rz-input"
              id="shareBasisPoints"
              name="shareBasisPoints"
              type="number"
              defaultValue={10000}
              min={1}
              max={10000}
              required
            />
          </div>
          <div className="rz-field">
            <label className="rz-label" htmlFor="startsOn">
              {labels.startsOn}
            </label>
            <input
              className="rz-input"
              id="startsOn"
              name="startsOn"
              type="date"
              defaultValue="2026-01-01"
              required
            />
          </div>
          <Button type="submit">{labels.create}</Button>
        </form>
      </section>

      <section className="rz-panel">
        <h2>{labels.assignManager}</h2>
        <form onSubmit={onAssignManager}>
          <div className="rz-field">
            <label className="rz-label" htmlFor="managerProperty">
              {labels.selectProperty}
            </label>
            <select className="rz-input" id="managerProperty" name="propertyId" required>
              <option value="">{labels.selectProperty}</option>
              {properties.map((property) => (
                <option key={property.id} value={property.id}>
                  {property.name}
                </option>
              ))}
            </select>
          </div>
          <div className="rz-field">
            <label className="rz-label" htmlFor="managerUserId">
              {labels.selectManager}
            </label>
            <select className="rz-input" id="managerUserId" name="managerUserId" required>
              <option value="">{labels.selectManager}</option>
              {managers.map((manager) => (
                <option key={manager.id} value={manager.id}>
                  {manager.displayName} ({manager.email})
                </option>
              ))}
            </select>
          </div>
          <div className="rz-field">
            <label className="rz-label" htmlFor="startsAt">
              {labels.startsOn}
            </label>
            <input
              className="rz-input"
              id="startsAt"
              name="startsAt"
              type="date"
              defaultValue="2026-01-01"
              required
            />
          </div>
          <div className="rz-field">
            <label className="rz-label" htmlFor="agreementRef">
              agreementRef
            </label>
            <input className="rz-input" id="agreementRef" name="agreementRef" />
          </div>
          <Button type="submit">{labels.create}</Button>
        </form>
      </section>

      <section className="rz-panel">
        <h2>{labels.registerDocument}</h2>
        <p className="rz-muted">{labels.documentMetaOnly}</p>
        <form onSubmit={onRegisterDocument}>
          <div className="rz-field">
            <label className="rz-label" htmlFor="documentProperty">
              {labels.selectProperty}
            </label>
            <select
              className="rz-input"
              id="documentProperty"
              name="propertyId"
              value={selectedPropertyId}
              onChange={(event) => setSelectedPropertyId(event.target.value)}
              required
            >
              <option value="">{labels.selectProperty}</option>
              {properties.map((property) => (
                <option key={property.id} value={property.id}>
                  {property.name}
                </option>
              ))}
            </select>
          </div>
          <div className="rz-field">
            <label className="rz-label" htmlFor="title">
              {labels.documentTitle}
            </label>
            <input className="rz-input" id="title" name="title" required />
          </div>
          <div className="rz-field">
            <label className="rz-label" htmlFor="storageKey">
              {labels.storageKey}
            </label>
            <input
              className="rz-input"
              id="storageKey"
              name="storageKey"
              placeholder="properties/.../file.pdf"
              required
            />
          </div>
          <Button type="submit">{labels.create}</Button>
        </form>
      </section>

      <section className="rz-panel">
        <h2>{labels.propertiesTitle}</h2>
        {properties.length === 0 ? (
          <p className="rz-muted">{labels.noProperties}</p>
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            {properties.map((property) => (
              <article
                key={property.id}
                style={{ borderTop: "1px solid var(--rz-line)", paddingTop: 12 }}
              >
                <h3>{property.name}</h3>
                <p className="rz-muted">
                  {property.addressLine1}, {property.city}, {property.country} · {property.timezone}
                </p>
                <p>
                  {labels.availability}: {property.availability} · {labels.managementStatus}:{" "}
                  {property.managementStatus}
                </p>
                <p>
                  {labels.owners}:{" "}
                  {(property.ownerships ?? [])
                    .map((row) => `${row.landlord.legalName} (${row.landlord.user.email})`)
                    .join(", ") || "—"}
                </p>
                <p>
                  {labels.managers}:{" "}
                  {(property.management ?? [])
                    .map((row) => `${row.manager.displayName} (${row.manager.email})`)
                    .join(", ") || "—"}
                </p>
                <label className="rz-label" htmlFor={`availability-${property.id}`}>
                  {labels.availability}
                </label>
                <select
                  className="rz-input"
                  id={`availability-${property.id}`}
                  value={property.availability}
                  onChange={(event) => void onAvailabilityChange(property.id, event.target.value)}
                >
                  {[
                    "DRAFT",
                    "ONBOARDING",
                    "AVAILABLE",
                    "MARKETING",
                    "RESERVED",
                    "OCCUPIED",
                    "MAINTENANCE_HOLD",
                    "OFF_MARKET",
                    "ARCHIVED",
                  ].map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
