import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@rizdom/ui";
import { MaintenanceConsole } from "@/components/maintenance-console";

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
      <PageHeader title={t("admin.maintenanceTitle")} lead={t("admin.maintenanceLead")} />
      <MaintenanceConsole
        labels={{
          refresh: t("common.refresh"),
          persisted: t("common.persisted"),
          dbUnavailable: t("common.dbUnavailable"),
          createTitle: t("admin.maintenanceCreateTitle"),
          selectProperty: t("admin.selectProperty"),
          title: t("admin.maintenanceTicketTitle"),
          description: t("admin.maintenanceDescription"),
          category: t("admin.maintenanceCategory"),
          priority: t("admin.maintenancePriority"),
          create: t("admin.maintenanceCreate"),
          triage: t("admin.maintenanceTriage"),
          assign: t("admin.maintenanceAssign"),
          selectContractor: t("admin.maintenanceSelectContractor"),
          requestQuote: t("admin.maintenanceRequestQuote"),
          escalate: t("admin.maintenanceEscalate"),
          cancel: t("admin.maintenanceCancel"),
          acceptQuote: t("admin.maintenanceAcceptQuote"),
          rejectQuote: t("admin.maintenanceRejectQuote"),
          noTickets: t("admin.maintenanceNoTickets"),
          status: t("admin.leadStatus"),
          timeline: t("admin.maintenanceTimeline"),
          isolationNote: t("admin.maintenanceIsolationNote"),
        }}
      />
    </>
  );
}
