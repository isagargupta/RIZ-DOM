import { getTranslations, setRequestLocale } from "next-intl/server";
import { EmptyState, PageHeader } from "@rizdom/ui";

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <PageHeader
        eyebrow={t("common.phaseBadge")}
        title={t("contractor.overviewTitle")}
        lead={t("contractor.overviewLead")}
      />
      <p className="rz-lead">{t("common.notPersisted")}</p>
      <EmptyState title={t("common.emptyTitle")} body={t("common.emptyBody")} />
    </>
  );
}
