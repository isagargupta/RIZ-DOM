import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@rizdom/ui";
import { NotificationsConsole } from "@/components/notifications-console";

export default async function NotificationsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <PageHeader title={t("admin.notificationsTitle")} lead={t("admin.notificationsLead")} />
      <NotificationsConsole
        labels={{
          refresh: t("common.refresh"),
          persisted: t("common.persisted"),
          dbUnavailable: t("common.dbUnavailable"),
          isolationNote: t("admin.notificationsNote"),
          scanRent: t("admin.notificationsScanRent"),
          scanLease: t("admin.notificationsScanLease"),
          scanMonthEnd: t("admin.notificationsScanMonthEnd"),
          scanEscalations: t("admin.notificationsScanEscalations"),
          noRows: t("admin.notificationsEmpty"),
          status: t("admin.leadStatus"),
        }}
      />
    </>
  );
}
