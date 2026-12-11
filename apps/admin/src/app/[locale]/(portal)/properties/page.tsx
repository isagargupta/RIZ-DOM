import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@rizdom/ui";
import { PropertyConsole } from "@/components/property-console";

export default async function PropertiesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();

  return (
    <>
      <PageHeader
        eyebrow={t("common.phaseBadge")}
        title={t("admin.propertiesTitle")}
        lead={t("admin.propertiesLead")}
      />
      <PropertyConsole
        labels={{
          refresh: t("common.refresh"),
          persisted: t("common.persisted"),
          dbUnavailable: t("common.dbUnavailable"),
          create: t("common.create"),
          created: t("admin.created"),
          devSeedNote: t("common.devSeedNote"),
          registerProperty: t("admin.registerProperty"),
          propertyName: t("admin.propertyName"),
          address: t("admin.address"),
          postalCode: t("admin.postalCode"),
          city: t("admin.city"),
          country: t("admin.country"),
          timezone: t("admin.timezone"),
          availability: t("admin.availability"),
          managementStatus: t("admin.managementStatus"),
          owners: t("admin.owners"),
          managers: t("admin.managers"),
          onboardLandlord: t("admin.onboardLandlord"),
          legalName: t("admin.legalName"),
          taxId: t("admin.taxId"),
          assignOwnership: t("admin.assignOwnership"),
          shareBasisPoints: t("admin.shareBasisPoints"),
          assignManager: t("admin.assignManager"),
          registerDocument: t("admin.registerDocument"),
          documentTitle: t("admin.documentTitle"),
          storageKey: t("admin.storageKey"),
          documentMetaOnly: t("admin.documentMetaOnly"),
          email: t("admin.email"),
          displayName: t("admin.displayName"),
          noProperties: t("admin.noProperties"),
          selectProperty: t("admin.selectProperty"),
          selectLandlord: t("admin.selectLandlord"),
          selectManager: t("admin.selectManager"),
          startsOn: t("admin.startsOn"),
          propertiesTitle: t("admin.propertiesTitle"),
        }}
      />
    </>
  );
}
