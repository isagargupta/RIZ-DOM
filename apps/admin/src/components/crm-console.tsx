"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@rizdom/ui";

type PropertyOption = { id: string; name: string; city: string; availability: string };
type ListingRow = {
  id: string;
  slug: string;
  headline: string;
  publishedAt: string | null;
  rentAmountMinor: number;
  currency: string;
  property: PropertyOption;
};
type LeadRow = {
  id: string;
  name: string;
  email: string;
  status: string;
  message: string;
  preferredCity: string | null;
  listing: { slug: string; headline: string } | null;
  viewings: { id: string; status: string; preferredAt: string | null; scheduledAt: string | null }[];
};
type ViewingRow = {
  id: string;
  status: string;
  preferredAt: string | null;
  scheduledAt: string | null;
  lead: { name: string; email: string };
  listing: { slug: string; headline: string } | null;
};

const LEAD_STATUSES = ["NEW", "CONTACTED", "VIEWING_SCHEDULED", "QUALIFIED", "LOST", "CONVERTED"];

export function CrmConsole({
  labels,
}: {
  labels: {
    refresh: string;
    persisted: string;
    dbUnavailable: string;
    createListing: string;
    publish: string;
    unpublish: string;
    selectProperty: string;
    slug: string;
    headline: string;
    summary: string;
    rentMinor: string;
    bedrooms: string;
    listingsTitle: string;
    leadsTitle: string;
    viewingsTitle: string;
    schedule: string;
    status: string;
    listingNote: string;
    noListings: string;
    noLeads: string;
    noViewings: string;
  };
}) {
  const [properties, setProperties] = useState<PropertyOption[]>([]);
  const [listings, setListings] = useState<ListingRow[]>([]);
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [viewings, setViewings] = useState<ViewingRow[]>([]);
  const [persistence, setPersistence] = useState("unknown");
  const [message, setMessage] = useState<string | null>(null);

  async function refresh() {
    const [propertyRes, listingRes, leadRes, viewingRes] = await Promise.all([
      fetch("/api/properties"),
      fetch("/api/listings"),
      fetch("/api/leads"),
      fetch("/api/viewings"),
    ]);
    const propertyBody = (await propertyRes.json()) as { properties?: PropertyOption[]; persistence?: string };
    const listingBody = (await listingRes.json()) as { listings?: ListingRow[]; persistence?: string };
    const leadBody = (await leadRes.json()) as { leads?: LeadRow[] };
    const viewingBody = (await viewingRes.json()) as { viewings?: ViewingRow[] };

    if (!propertyRes.ok || !listingRes.ok || !leadRes.ok || !viewingRes.ok) {
      setMessage(labels.dbUnavailable);
      return;
    }
    setProperties(propertyBody.properties ?? []);
    setListings(listingBody.listings ?? []);
    setLeads(leadBody.leads ?? []);
    setViewings(viewingBody.viewings ?? []);
    setPersistence(listingBody.persistence ?? propertyBody.persistence ?? "unknown");
    setMessage(null);
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function createListing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/listings", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        propertyId: form.get("propertyId"),
        slug: form.get("slug"),
        headline: form.get("headline"),
        summary: form.get("summary"),
        rentAmountMinor: Number(form.get("rentAmountMinor")),
        bedrooms: form.get("bedrooms") ? Number(form.get("bedrooms")) : undefined,
        publish: form.get("publish") === "on",
        currency: "PLN",
      }),
    });
    const body = (await response.json()) as { error?: { message?: string } };
    setMessage(response.ok ? labels.createListing : (body.error?.message ?? labels.dbUnavailable));
    if (response.ok) {
      event.currentTarget.reset();
      await refresh();
    }
  }

  async function setPublish(listingId: string, publish: boolean) {
    const response = await fetch("/api/listings/publish", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ listingId, publish }),
    });
    const body = (await response.json()) as { error?: { message?: string } };
    if (!response.ok) {
      setMessage(body.error?.message ?? labels.dbUnavailable);
      return;
    }
    await refresh();
  }

  async function setLeadStatus(leadId: string, status: string) {
    await fetch("/api/leads", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ leadId, status }),
    });
    await refresh();
  }

  async function schedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const scheduledLocal = String(form.get("scheduledAt") || "");
    const response = await fetch("/api/viewings", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        viewingId: form.get("viewingId"),
        scheduledAt: new Date(scheduledLocal).toISOString(),
        notes: form.get("notes") || undefined,
      }),
    });
    if (response.ok) {
      event.currentTarget.reset();
      await refresh();
    }
  }

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <Button type="button" variant="ghost" onClick={() => void refresh()}>
          {labels.refresh}
        </Button>
        <span className="rz-muted">
          {persistence === "postgres" ? labels.persisted : labels.dbUnavailable}
        </span>
      </div>
      <p className="rz-muted">{labels.listingNote}</p>
      {message ? <p role="status">{message}</p> : null}

      <form onSubmit={createListing} className="rz-panel" style={{ display: "grid", gap: 12 }}>
        <h2>{labels.createListing}</h2>
        <select className="rz-input" name="propertyId" required defaultValue="">
          <option value="" disabled>
            {labels.selectProperty}
          </option>
          {properties.map((property) => (
            <option key={property.id} value={property.id}>
              {property.name} ({property.city} · {property.availability})
            </option>
          ))}
        </select>
        <input className="rz-input" name="slug" placeholder={labels.slug} required />
        <input className="rz-input" name="headline" placeholder={labels.headline} required />
        <textarea className="rz-textarea" name="summary" placeholder={labels.summary} rows={3} required />
        <input className="rz-input" name="rentAmountMinor" type="number" placeholder={labels.rentMinor} required />
        <input className="rz-input" name="bedrooms" type="number" placeholder={labels.bedrooms} min={0} />
        <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input type="checkbox" name="publish" />
          {labels.publish}
        </label>
        <Button type="submit" variant="accent">
          {labels.createListing}
        </Button>
      </form>

      <section className="rz-panel">
        <h2>{labels.listingsTitle}</h2>
        {listings.length === 0 ? (
          <p>{labels.noListings}</p>
        ) : (
          listings.map((listing) => (
            <div key={listing.id} style={{ marginBottom: 12 }}>
              <strong>{listing.headline}</strong> · {listing.slug} ·{" "}
              {listing.publishedAt ? labels.publish : labels.unpublish}
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <Button type="button" variant="ghost" onClick={() => void setPublish(listing.id, true)}>
                  {labels.publish}
                </Button>
                <Button type="button" variant="ghost" onClick={() => void setPublish(listing.id, false)}>
                  {labels.unpublish}
                </Button>
              </div>
            </div>
          ))
        )}
      </section>

      <section className="rz-panel">
        <h2>{labels.leadsTitle}</h2>
        {leads.length === 0 ? (
          <p>{labels.noLeads}</p>
        ) : (
          leads.map((lead) => (
            <div key={lead.id} style={{ marginBottom: 16 }}>
              <p>
                <strong>{lead.name}</strong> · {lead.email} · {lead.status}
              </p>
              <p className="rz-muted">
                {lead.listing?.headline ?? "—"} {lead.preferredCity ? `· ${lead.preferredCity}` : ""}
              </p>
              <p>{lead.message}</p>
              <label>
                {labels.status}{" "}
                <select
                  className="rz-input"
                  value={lead.status}
                  onChange={(event) => void setLeadStatus(lead.id, event.target.value)}
                >
                  {LEAD_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          ))
        )}
      </section>

      <section className="rz-panel">
        <h2>{labels.viewingsTitle}</h2>
        {viewings.length === 0 ? (
          <p>{labels.noViewings}</p>
        ) : (
          viewings.map((viewing) => (
            <div key={viewing.id} style={{ marginBottom: 16 }}>
              <p>
                {viewing.lead.name} · {viewing.status}
                {viewing.listing ? ` · ${viewing.listing.headline}` : ""}
              </p>
              <p className="rz-muted">
                preferred: {viewing.preferredAt ?? "—"} · scheduled: {viewing.scheduledAt ?? "—"}
              </p>
            </div>
          ))
        )}
        <form onSubmit={schedule} style={{ display: "grid", gap: 8, marginTop: 12 }}>
          <select className="rz-input" name="viewingId" required defaultValue="">
            <option value="" disabled>
              {labels.viewingsTitle}
            </option>
            {viewings.map((viewing) => (
              <option key={viewing.id} value={viewing.id}>
                {viewing.lead.name} ({viewing.status})
              </option>
            ))}
          </select>
          <input className="rz-input" name="scheduledAt" type="datetime-local" required />
          <input className="rz-input" name="notes" placeholder="notes" />
          <Button type="submit" variant="accent">
            {labels.schedule}
          </Button>
        </form>
      </section>
    </div>
  );
}
