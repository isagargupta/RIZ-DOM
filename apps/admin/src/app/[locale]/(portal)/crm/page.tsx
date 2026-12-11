import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@rizdom/ui";
import { CrmConsole } from "@/components/crm-console";

export default async function CrmPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();

  return (
    <>
      <PageHeader title={t("admin.crmTitle")} lead={t("admin.crmLead")} />
      <CrmConsole
        labels={{
          refresh: t("common.refresh"),
          persisted: t("common.persisted"),
          dbUnavailable: t("common.dbUnavailable"),
          createListing: t("admin.createListing"),
          publish: t("admin.publishListing"),
          unpublish: t("admin.unpublishListing"),
          selectProperty: t("admin.selectProperty"),
          slug: t("admin.listingSlug"),
          headline: t("admin.listingHeadline"),
          summary: t("admin.listingSummary"),
          rentMinor: t("admin.rentMinor"),
          bedrooms: t("admin.bedrooms"),
          listingsTitle: t("admin.listingsTitle"),
          leadsTitle: t("admin.leadsTitle"),
          viewingsTitle: t("admin.viewingsTitle"),
          schedule: t("admin.scheduleViewing"),
          status: t("admin.leadStatus"),
          listingNote: t("admin.listingNote"),
          noListings: t("admin.noListings"),
          noLeads: t("admin.noLeads"),
          noViewings: t("admin.noViewings"),
        }}
      />
    </>
  );
}
