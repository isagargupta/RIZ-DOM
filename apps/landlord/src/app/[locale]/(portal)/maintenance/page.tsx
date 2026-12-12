import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@rizdom/ui";
import { LandlordMaintenanceConsole } from "@/components/maintenance-console";

export default async function MaintenancePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <PageHeader title={t("landlord.maintenanceTitle")} lead={t("landlord.maintenanceLead")} />
      <LandlordMaintenanceConsole
        labels={{
          refresh: t("common.refresh"),
          persisted: t("common.persisted"),
          dbUnavailable: t("common.dbUnavailable"),
          noTickets: t("landlord.maintenanceNoTickets"),
          status: t("landlord.tenancyStatus"),
          readOnlyNote: t("landlord.maintenanceReadOnlyNote"),
        }}
      />
    </>
  );
}
