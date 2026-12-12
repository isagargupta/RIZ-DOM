import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@rizdom/ui";
import { PortalCommsConsole } from "@/components/portal-comms-console";

export default async function CommsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <PageHeader title={t("admin.commsTitle")} lead={t("admin.commsLead")} />
      <PortalCommsConsole
        labels={{
          refresh: t("common.refresh"),
          persisted: t("common.persisted"),
          dbUnavailable: t("common.dbUnavailable"),
          createAnnouncement: t("admin.createAnnouncement"),
          title: t("admin.announcementTitle"),
          body: t("admin.announcementBody"),
          audience: t("admin.announcementAudience"),
          announcements: t("admin.announcementsTitle"),
          messages: t("admin.portalMessagesTitle"),
          reply: t("admin.replyMessage"),
          emptyAnnouncements: t("admin.noAnnouncements"),
          emptyMessages: t("admin.noPortalMessages"),
        }}
      />
    </>
  );
}
