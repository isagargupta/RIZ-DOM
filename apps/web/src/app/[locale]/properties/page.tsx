import { getTranslations, setRequestLocale } from "next-intl/server";
import { PublicPage } from "@/components/public-page";
import { ListingSearch } from "@/components/listing-search";

export default async function PropertiesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <PublicPage locale={locale} title={t("web.propertiesTitle")} lead={t("web.propertiesLead")}>
      <ListingSearch
        locale={locale}
        labels={{
          city: t("web.filterCity"),
          country: t("web.filterCountry"),
          bedrooms: t("web.filterBedrooms"),
          minRent: t("web.filterMinRent"),
          maxRent: t("web.filterMaxRent"),
          search: t("web.search"),
          empty: t("web.noListings"),
          rent: t("web.rent"),
          availability: t("web.availability"),
          viewDetails: t("web.viewDetails"),
          persisted: t("common.persisted"),
          dbUnavailable: t("common.dbUnavailable"),
          listingNote: t("web.listingNote"),
          loading: t("common.loading"),
        }}
      />
    </PublicPage>
  );
}
