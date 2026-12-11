import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@rizdom/ui";
import Link from "next/link";

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <PageHeader
        eyebrow={t("common.phaseBadge")}
        title={t("admin.overviewTitle")}
        lead={t("admin.overviewLead")}
      />
      <section className="rz-panel">
        <p>{t("common.persisted")}</p>
        <p className="rz-muted">{t("common.devSeedNote")}</p>
        <p style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <Link className="rz-button rz-button-accent" href={`/${locale}/reports`}>
            {t("admin.navReports")}
          </Link>
          <Link className="rz-button rz-button-accent" href={`/${locale}/properties`}>
            {t("admin.navProperties")}
          </Link>
          <Link className="rz-button rz-button-accent" href={`/${locale}/crm`}>
            {t("admin.navCrm")}
          </Link>
        </p>
        <p className="rz-muted">{t("admin.reportsStubs")}</p>
      </section>
    </>
  );
}
