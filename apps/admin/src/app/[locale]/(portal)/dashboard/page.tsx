import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@rizdom/ui";

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <PageHeader title={t("admin.overviewTitle")} lead={t("admin.overviewLead")} />
      <p className="rz-muted">{t("common.devSeedNote")}</p>
      <div className="rz-quick-links">
        <Link className="rz-quick-link" href={`/${locale}/reports`}>
          <strong>{t("admin.navReports")}</strong>
          <span>{t("admin.reportsLead")}</span>
        </Link>
        <Link className="rz-quick-link" href={`/${locale}/properties`}>
          <strong>{t("admin.navProperties")}</strong>
          <span>{t("admin.propertiesLead")}</span>
        </Link>
        <Link className="rz-quick-link" href={`/${locale}/crm`}>
          <strong>{t("admin.navCrm")}</strong>
          <span>{t("admin.crmLead")}</span>
        </Link>
        <Link className="rz-quick-link" href={`/${locale}/maintenance`}>
          <strong>{t("admin.navMaintenance")}</strong>
          <span>{t("admin.maintenanceLead")}</span>
        </Link>
        <Link className="rz-quick-link" href={`/${locale}/finance`}>
          <strong>{t("admin.navFinance")}</strong>
          <span>{t("admin.financeLead")}</span>
        </Link>
      </div>
    </>
  );
}
