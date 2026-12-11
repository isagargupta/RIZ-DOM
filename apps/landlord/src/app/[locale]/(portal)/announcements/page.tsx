import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@rizdom/ui";
import { AnnouncementList } from "@/components/announcement-list";

export default async function AnnouncementsPage({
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
        title={t("landlord.announcementsTitle")}
        lead={t("landlord.announcementsLead")}
      />
      <AnnouncementList
        labels={{
          refresh: t("common.refresh"),
          persisted: t("common.persisted"),
          dbUnavailable: t("common.dbUnavailable"),
          empty: t("landlord.noAnnouncements"),
        }}
      />
    </>
  );
}
