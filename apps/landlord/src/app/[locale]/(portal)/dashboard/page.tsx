import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@rizdom/ui";

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <PageHeader title={t("landlord.overviewTitle")} lead={t("landlord.overviewLead")} />
      <p className="rz-muted">{t("common.devSeedNote")}</p>
      <div className="rz-quick-links">
        <Link className="rz-quick-link" href={`/${locale}/portfolio`}>
          <strong>{t("landlord.navPortfolio")}</strong>
          <span>{t("landlord.portfolioLead")}</span>
        </Link>
        <Link className="rz-quick-link" href={`/${locale}/income`}>
          <strong>{t("landlord.navIncome")}</strong>
          <span>{t("landlord.incomeLead")}</span>
        </Link>
        <Link className="rz-quick-link" href={`/${locale}/maintenance`}>
          <strong>{t("landlord.navMaintenance")}</strong>
          <span>{t("landlord.maintenanceLead")}</span>
        </Link>
        <Link className="rz-quick-link" href={`/${locale}/messages`}>
          <strong>{t("landlord.navMessages")}</strong>
          <span>{t("landlord.messagesLead")}</span>
        </Link>
      </div>
    </>
  );
}
