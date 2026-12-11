import { getTranslations, setRequestLocale } from "next-intl/server";
import { EmptyState, PageHeader } from "@rizdom/ui";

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
      <EmptyState title={t("common.emptyTitle")} body={t("tenant.maintenancePhaseNote")} />
    </>
  );
}
