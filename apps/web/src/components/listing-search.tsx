"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Button } from "@rizdom/ui";

type ListingRow = {
  id: string;
  slug: string;
  headline: string;
  summary: string;
  rentAmountMinor: number;
  currency: string;
  bedrooms: number | null;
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

export function ListingSearch({
  locale,
  labels,
}: {
  locale: string;
  labels: {
    city: string;
    country: string;
    bedrooms: string;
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
  };
}) {
  const [listings, setListings] = useState<ListingRow[]>([]);
  const [persistence, setPersistence] = useState("unknown");
  const [message, setMessage] = useState<string | null>(null);

  async function load(params?: URLSearchParams) {
    const query = params?.toString();
    const response = await fetch(`/api/listings${query ? `?${query}` : ""}`);
    const body = (await response.json()) as {
      listings?: ListingRow[];
      persistence?: string;
      error?: { message?: string };
    };
    if (!response.ok) {
      setMessage(body.error?.message ?? labels.dbUnavailable);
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
    for (const key of ["city", "country", "bedrooms", "minRentMinor", "maxRentMinor"] as const) {
      const value = String(form.get(key) ?? "").trim();
      if (value) params.set(key, value);
    }
    void load(params);
  }

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <p className="rz-muted">{labels.listingNote}</p>
      <form onSubmit={onSearch} className="rz-panel" style={{ display: "grid", gap: 12 }}>
        <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))" }}>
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
            <label className="rz-label" htmlFor="minRentMinor">
              {labels.minRent}
            </label>
            <input className="rz-input" id="minRentMinor" name="minRentMinor" type="number" min={0} />
          </div>
          <div className="rz-field">
            <label className="rz-label" htmlFor="maxRentMinor">
              {labels.maxRent}
            </label>
            <input className="rz-input" id="maxRentMinor" name="maxRentMinor" type="number" min={0} />
          </div>
        </div>
        <Button type="submit" variant="accent">
          {labels.search}
        </Button>
        <span className="rz-muted">
          {persistence === "postgres" ? labels.persisted : labels.dbUnavailable}
        </span>
      </form>
      {message ? <p role="status">{message}</p> : null}
      {listings.length === 0 ? (
        <p>{labels.empty}</p>
      ) : (
        listings.map((listing) => (
          <article className="rz-panel" key={listing.id}>
            <h2>{listing.headline}</h2>
            <p>
              {listing.property.city}, {listing.property.country}
            </p>
            <p>
              {labels.rent}: {formatRent(listing.rentAmountMinor, listing.currency, locale)}
              {listing.bedrooms != null ? ` · ${listing.bedrooms}` : ""}
            </p>
            <p className="rz-muted">
              {labels.availability}: {listing.property.availability}
            </p>
            <p>{listing.summary}</p>
            <Link className="rz-button rz-button-accent" href={`/${locale}/properties/${listing.slug}`}>
              {labels.viewDetails}
            </Link>
          </article>
        ))
      )}
    </div>
  );
}
