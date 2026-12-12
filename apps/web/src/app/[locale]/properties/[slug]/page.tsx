import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { isDatabaseConfigured } from "@rizdom/config";
import { getPublicListingBySlug } from "@rizdom/api";
import { PublicPage } from "@/components/public-page";
import { EnquiryForm } from "@/components/enquiry-form";

function formatRent(amountMinor: number, currency: string, locale: string) {
  return new Intl.NumberFormat(locale === "pl" ? "pl-PL" : "en-GB", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amountMinor / 100);
}

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();

  if (!isDatabaseConfigured()) {
    return (
      <PublicPage locale={locale} title={t("web.propertiesTitle")} lead={t("common.dbUnavailable")}>
        <p className="rz-muted">{t("common.dbUnavailable")}</p>
      </PublicPage>
    );
  }

  let listing;
  try {
    listing = await getPublicListingBySlug(slug);
  } catch {
    notFound();
  }

  const amenityLabels: Record<string, string> = {
    ELEVATOR: t("web.amenity.ELEVATOR"),
    BALCONY: t("web.amenity.BALCONY"),
    PARKING: t("web.amenity.PARKING"),
    FURNISHED: t("web.amenity.FURNISHED"),
    WASHER: t("web.amenity.WASHER"),
    DISHWASHER: t("web.amenity.DISHWASHER"),
    AIR_CONDITIONING: t("web.amenity.AIR_CONDITIONING"),
    INTERNET: t("web.amenity.INTERNET"),
    PETS_ALLOWED: t("web.amenity.PETS_ALLOWED"),
    STORAGE: t("web.amenity.STORAGE"),
    GARDEN: t("web.amenity.GARDEN"),
    OTHER: t("web.amenity.OTHER"),
  };

  return (
    <PublicPage locale={locale} title={listing.headline} lead={listing.summary}>
      <div className="rz-detail-grid">
        {listing.media.length > 0 ? (
          <section className="rz-stack" aria-label={t("web.media")}>
            <h2 className="rz-page-title" style={{ fontSize: "1.5rem" }}>
              {t("web.media")}
            </h2>
            <div className="rz-media-strip">
              {listing.media.map((item) => (
                <div className="rz-media-tile" key={item.id}>
                  <strong>{item.kind}</strong>
                  <span>{item.altText}</span>
                  <span className="rz-muted">{item.storageKey}</span>
                </div>
              ))}
            </div>
            <p className="rz-muted">{t("web.mediaPlaceholderNote")}</p>
          </section>
        ) : null}

        <div className="rz-detail-facts">
          <div className="rz-fact">
            <strong>{t("web.filterCity")}</strong>
            <span>
              {listing.property.city}, {listing.property.country}
            </span>
          </div>
          <div className="rz-fact">
            <strong>{t("web.rent")}</strong>
            <span>{formatRent(listing.rentAmountMinor, listing.currency, locale)}</span>
          </div>
          {listing.bedrooms != null ? (
            <div className="rz-fact">
              <strong>{t("web.filterBedrooms")}</strong>
              <span>{listing.bedrooms}</span>
            </div>
          ) : null}
          {listing.bathrooms != null ? (
            <div className="rz-fact">
              <strong>{t("web.bathrooms")}</strong>
              <span>{listing.bathrooms}</span>
            </div>
          ) : null}
          {listing.areaSqm != null ? (
            <div className="rz-fact">
              <strong>{t("web.area")}</strong>
              <span>
                {listing.areaSqm} {t("web.sqm")}
              </span>
            </div>
          ) : null}
          <div className="rz-fact">
            <strong>{t("web.furnished")}</strong>
            <span>{listing.furnished ? t("web.yes") : t("web.no")}</span>
          </div>
          {listing.property.yearBuilt != null ? (
            <div className="rz-fact">
              <strong>{t("web.yearBuilt")}</strong>
              <span>{listing.property.yearBuilt}</span>
            </div>
          ) : null}
          <div className="rz-fact">
            <strong>{t("web.availability")}</strong>
            <span>{listing.property.availability}</span>
          </div>
        </div>

        {listing.body || listing.property.description ? (
          <div className="rz-prose-block">
            {listing.body ? <p>{listing.body}</p> : null}
            {listing.property.description ? <p>{listing.property.description}</p> : null}
          </div>
        ) : null}

        {listing.amenities.length > 0 ? (
          <section className="rz-stack">
            <h2 className="rz-page-title" style={{ fontSize: "1.5rem" }}>
              {t("web.amenities")}
            </h2>
            <ul className="rz-amenity-list">
              {listing.amenities.map((amenity) => (
                <li key={`${amenity.kind}-${amenity.label ?? ""}`}>
                  {amenityLabels[amenity.kind] ?? amenity.label ?? amenity.kind}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <p>
          {listing.property.addressLine1}, {listing.property.city}
        </p>
        <p className="rz-muted">{t("web.listingNote")}</p>

        <section className="rz-stack">
          <h2 className="rz-page-title" style={{ fontSize: "1.75rem" }}>
            {t("web.enquireTitle")}
          </h2>
          <EnquiryForm
            listingSlug={listing.slug}
            labels={{
              name: t("web.contactName"),
              email: t("web.contactEmail"),
              phone: t("web.contactPhone"),
              city: t("web.contactCity"),
              message: t("web.contactMessage"),
              submit: t("web.contactSubmit"),
              accepted: t("web.contactAccepted"),
              invalid: t("web.contactInvalid"),
              requestViewing: t("web.requestViewing"),
              preferredViewing: t("web.preferredViewing"),
            }}
          />
        </section>
      </div>
    </PublicPage>
  );
}
