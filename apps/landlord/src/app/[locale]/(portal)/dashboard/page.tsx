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
        title={t("landlord.overviewTitle")}
        lead={t("landlord.overviewLead")}
      />
      <section className="rz-panel">
        <p className="rz-muted">{t("common.devSeedNote")}</p>
        <p style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <Link className="rz-button rz-button-accent" href={`/${locale}/portfolio`}>
            {t("landlord.navPortfolio")}
          </Link>
          <Link className="rz-button rz-button-accent" href={`/${locale}/documents`}>
            {t("landlord.navDocuments")}
          </Link>
          <Link className="rz-button rz-button-accent" href={`/${locale}/messages`}>
            {t("landlord.navMessages")}
          </Link>
        </p>
      </section>
    </>
  );
}
