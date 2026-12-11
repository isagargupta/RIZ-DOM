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

  return (
    <PublicPage locale={locale} title={listing.headline} lead={listing.summary}>
      <div className="rz-detail-grid">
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
          <div className="rz-fact">
            <strong>{t("web.availability")}</strong>
            <span>{listing.property.availability}</span>
          </div>
        </div>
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
