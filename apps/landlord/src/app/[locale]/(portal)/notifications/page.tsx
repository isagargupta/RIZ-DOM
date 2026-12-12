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
      <PageHeader
        title={t("landlord.notificationsTitle")}
        lead={t("landlord.notificationsLead")}
      />
      <PortalNotificationsConsole
        labels={{
          refresh: t("common.refresh"),
          persisted: t("common.persisted"),
          dbUnavailable: t("common.dbUnavailable"),
          prefsTitle: t("landlord.notificationsPrefs"),
          historyTitle: t("landlord.notificationsHistory"),
          empty: t("landlord.notificationsEmpty"),
          emailRent: t("landlord.notificationsEmailToggle"),
          note: t("landlord.notificationsNote"),
        }}
      />
    </>
  );
}
