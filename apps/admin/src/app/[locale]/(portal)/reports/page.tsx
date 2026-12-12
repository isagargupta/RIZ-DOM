import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@rizdom/ui";
import { ExecutiveReport } from "@/components/executive-report";

export default async function ReportsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <PageHeader title={t("admin.reportsTitle")} lead={t("admin.reportsLead")} />
      <ExecutiveReport
        labels={{
          refresh: t("common.refresh"),
          persisted: t("common.persisted"),
          dbUnavailable: t("common.dbUnavailable"),
          city: t("admin.city"),
          country: t("admin.country"),
          apply: t("admin.reportsApplyFilter"),
          note: t("admin.reportsNote"),
          managed: t("admin.reportsManaged"),
          occupancy: t("admin.reportsOccupancy"),
          rentRate: t("admin.reportsRentRate"),
          maintenanceAvg: t("admin.reportsMaintenanceAvg"),
          openTickets: t("admin.reportsOpenTickets"),
          byCity: t("admin.reportsByCity"),
          stubs: t("admin.reportsStubs"),
        }}
      />
    </>
  );
}
