import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@rizdom/ui";
import { PortalNotificationsConsole } from "@/components/notifications-console";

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
      <PageHeader title={t("tenant.notificationsTitle")} lead={t("tenant.notificationsLead")} />
      <PortalNotificationsConsole
        labels={{
          refresh: t("common.refresh"),
          persisted: t("common.persisted"),
          dbUnavailable: t("common.dbUnavailable"),
          prefsTitle: t("tenant.notificationsPrefs"),
          historyTitle: t("tenant.notificationsHistory"),
          empty: t("tenant.notificationsEmpty"),
          emailRent: t("tenant.notificationsEmailToggle"),
          note: t("tenant.notificationsNote"),
        }}
      />
    </>
  );
}
