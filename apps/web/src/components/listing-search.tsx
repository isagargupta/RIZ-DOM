"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Button, EmptyState } from "@rizdom/ui";

type ListingRow = {
  id: string;
  slug: string;
  headline: string;
  summary: string;
  rentAmountMinor: number;
  currency: string;
  bedrooms: number | null;
  bathrooms: number | null;
  areaSqm: number | null;
  furnished: boolean;
  amenities?: { kind: string; label: string | null }[];
  media?: { id: string; altText: string | null; kind: string }[];
  property: {
    city: string;
    country: string;
    availability: string;
  };
};

function formatRent(amountMinor: number, currency: string, locale: string) {
  return new Intl.NumberFormat(locale === "pl" ? "pl-PL" : "en-GB", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amountMinor / 100);
}

function plnToMinor(value: FormDataEntryValue | null) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  const pln = Number(raw);
  if (!Number.isFinite(pln) || pln < 0) return "";
  return String(Math.round(pln * 100));
}

export function ListingSearch({
  locale,
  labels,
}: {
  locale: string;
  labels: {
    city: string;
    country: string;
    bedrooms: string;
    bathrooms: string;
    area: string;
    furnished: string;
    amenities: string;
    minRent: string;
    maxRent: string;
    search: string;
    empty: string;
    rent: string;
    availability: string;
    viewDetails: string;
    persisted: string;
    dbUnavailable: string;
    listingNote: string;
    loading: string;
    sqm: string;
    yes: string;
    no: string;
    amenityLabels: Record<string, string>;
  };
}) {
  const [listings, setListings] = useState<ListingRow[]>([]);
  const [persistence, setPersistence] = useState("unknown");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function load(params?: URLSearchParams) {
    setLoading(true);
    const query = params?.toString();
    const response = await fetch(`/api/listings${query ? `?${query}` : ""}`);
    const body = (await response.json()) as {
      listings?: ListingRow[];
      persistence?: string;
      error?: { message?: string };
    };
    setLoading(false);
    if (!response.ok) {
      setMessage(body.error?.message ?? labels.dbUnavailable);
      setListings([]);
      return;
    }
    setListings(body.listings ?? []);
    setPersistence(body.persistence ?? "unknown");
    if (body.persistence === "unavailable") setMessage(labels.dbUnavailable);
    else setMessage(null);
  }

  useEffect(() => {
    void load();
  }, []);

  function onSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const params = new URLSearchParams();
    for (const key of ["city", "country", "bedrooms"] as const) {
      const value = String(form.get(key) ?? "").trim();
      if (value) params.set(key, value);
    }
    const minRentMinor = plnToMinor(form.get("minRentPln"));
    const maxRentMinor = plnToMinor(form.get("maxRentPln"));
    if (minRentMinor) params.set("minRentMinor", minRentMinor);
    if (maxRentMinor) params.set("maxRentMinor", maxRentMinor);
    void load(params);
  }

  return (
    <div className="rz-stack">
      <p className="rz-muted">{labels.listingNote}</p>
      <form onSubmit={onSearch} className="rz-form-card">
        <div className="rz-filter-grid">
          <div className="rz-field">
            <label className="rz-label" htmlFor="city">
              {labels.city}
            </label>
            <input className="rz-input" id="city" name="city" />
          </div>
          <div className="rz-field">
            <label className="rz-label" htmlFor="country">
              {labels.country}
            </label>
            <input className="rz-input" id="country" name="country" placeholder="PL" maxLength={2} />
          </div>
          <div className="rz-field">
            <label className="rz-label" htmlFor="bedrooms">
              {labels.bedrooms}
            </label>
            <input className="rz-input" id="bedrooms" name="bedrooms" type="number" min={0} />
          </div>
          <div className="rz-field">
            <label className="rz-label" htmlFor="minRentPln">
              {labels.minRent}
            </label>
            <input className="rz-input" id="minRentPln" name="minRentPln" type="number" min={0} step="1" />
          </div>
          <div className="rz-field">
            <label className="rz-label" htmlFor="maxRentPln">
              {labels.maxRent}
            </label>
            <input className="rz-input" id="maxRentPln" name="maxRentPln" type="number" min={0} step="1" />
          </div>
        </div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", marginTop: 8 }}>
          <Button type="submit" variant="accent">
            {labels.search}
          </Button>
        </div>
      </form>
      {persistence === "unavailable" || message ? (
        <p className="rz-status" data-tone="danger" role="status">
          {message ?? labels.dbUnavailable}
        </p>
      ) : null}
      {loading ? (
        <p className="rz-muted" role="status">
          {labels.loading}
        </p>
      ) : listings.length === 0 ? (
        <EmptyState title={labels.empty} body={labels.listingNote} />
      ) : (
        <div className="rz-listing-grid">
          {listings.map((listing) => (
            <article className="rz-listing-card" key={listing.id}>
              {listing.media?.[0] ? (
                <div className="rz-media-tile" aria-label={listing.media[0].altText ?? labels.amenities}>
                  <strong>{listing.media[0].kind}</strong>
                  <span>{listing.media[0].altText}</span>
                </div>
              ) : null}
              <h2>{listing.headline}</h2>
              <div className="rz-listing-meta">
                <span>
                  {listing.property.city}, {listing.property.country}
                </span>
                <span>
                  {labels.rent}: {formatRent(listing.rentAmountMinor, listing.currency, locale)}
                </span>
                {listing.bedrooms != null ? (
                  <span>
                    {labels.bedrooms}: {listing.bedrooms}
                  </span>
                ) : null}
                {listing.areaSqm != null ? (
                  <span>
                    {labels.area}: {listing.areaSqm} {labels.sqm}
                  </span>
                ) : null}
                <span>
                  {labels.furnished}: {listing.furnished ? labels.yes : labels.no}
                </span>
              </div>
              {listing.amenities && listing.amenities.length > 0 ? (
                <ul className="rz-amenity-list" aria-label={labels.amenities}>
                  {listing.amenities.slice(0, 4).map((amenity) => (
                    <li key={`${listing.id}-${amenity.kind}-${amenity.label ?? ""}`}>
                      {labels.amenityLabels[amenity.kind] ?? amenity.label ?? amenity.kind}
                    </li>
                  ))}
                </ul>
              ) : null}
              <p>{listing.summary}</p>
              <Link className="rz-button rz-button-accent" href={`/${locale}/properties/${listing.slug}`}>
                {labels.viewDetails}
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
