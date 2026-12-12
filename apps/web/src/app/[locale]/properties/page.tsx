import { getTranslations, setRequestLocale } from "next-intl/server";
import { PublicPage } from "@/components/public-page";
import { ListingSearch } from "@/components/listing-search";

export default async function PropertiesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const amenityLabels = {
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
    <PublicPage locale={locale} title={t("web.propertiesTitle")} lead={t("web.propertiesLead")}>
      <ListingSearch
        locale={locale}
        labels={{
          city: t("web.filterCity"),
          country: t("web.filterCountry"),
          bedrooms: t("web.filterBedrooms"),
          bathrooms: t("web.bathrooms"),
          area: t("web.area"),
          furnished: t("web.furnished"),
          amenities: t("web.amenities"),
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
          sqm: t("web.sqm"),
          yes: t("web.yes"),
          no: t("web.no"),
          amenityLabels,
        }}
      />
    </PublicPage>
  );
}
