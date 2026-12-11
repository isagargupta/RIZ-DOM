import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@rizdom/ui";
import { TenantMaintenanceConsole } from "@/components/maintenance-console";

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
      <PageHeader title={t("tenant.maintenanceTitle")} lead={t("tenant.maintenanceLead")} />
      <TenantMaintenanceConsole
        labels={{
          refresh: t("common.refresh"),
          persisted: t("common.persisted"),
          dbUnavailable: t("common.dbUnavailable"),
          reportTitle: t("tenant.maintenanceReportTitle"),
          selectTenancy: t("tenant.maintenanceSelectTenancy"),
          title: t("tenant.maintenanceTicketTitle"),
          description: t("tenant.maintenanceDescription"),
          category: t("tenant.maintenanceCategory"),
          priority: t("tenant.maintenancePriority"),
          submit: t("tenant.maintenanceSubmit"),
          confirm: t("tenant.maintenanceConfirm"),
          reject: t("tenant.maintenanceReject"),
          noTickets: t("tenant.maintenanceNoTickets"),
          status: t("tenant.tenancyStatus"),
          confirmNote: t("tenant.maintenanceConfirmNote"),
        }}
      />
    </>
  );
}
