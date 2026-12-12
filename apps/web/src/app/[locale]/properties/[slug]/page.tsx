import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { isDatabaseConfigured } from "@rizdom/config";
import { getPublicListingBySlug } from "@rizdom/api";
import { PageHeader } from "@rizdom/ui";
import { PublicHeader } from "@/components/public-header";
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
      <>
        <PublicHeader locale={locale} />
        <main className="rz-hero">
          <PageHeader title={t("web.propertiesTitle")} lead={t("common.dbUnavailable")} />
        </main>
      </>
    );
  }

  let listing;
  try {
    listing = await getPublicListingBySlug(slug);
  } catch {
    notFound();
  }

  return (
    <>
      <PublicHeader locale={locale} />
      <main className="rz-hero">
        <PageHeader title={listing.headline} lead={listing.summary} />
        <section className="rz-panel">
          <p>
            {listing.property.addressLine1}, {listing.property.city}, {listing.property.country} (
            {listing.property.timezone})
          </p>
          <p>
            {t("web.rent")}: {formatRent(listing.rentAmountMinor, listing.currency, locale)}
          </p>
          {listing.bedrooms != null ? (
            <p>
              {t("web.filterBedrooms")}: {listing.bedrooms}
            </p>
          ) : null}
          <p className="rz-muted">
            {t("web.availability")}: {listing.property.availability}
          </p>
          <p className="rz-muted">{t("web.listingNote")}</p>
        </section>
        <h2>{t("web.enquireTitle")}</h2>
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
      </main>
    </>
  );
}
