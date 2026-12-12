import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@rizdom/ui";
import { TenancyPanel } from "@/components/tenancy-panel";

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <PageHeader title={t("tenant.overviewTitle")} lead={t("tenant.overviewLead")} />
      <TenancyPanel
        locale={locale}
        labels={{
          refresh: t("common.refresh"),
          persisted: t("common.persisted"),
          dbUnavailable: t("common.dbUnavailable"),
          empty: t("tenant.noTenancies"),
          status: t("tenant.tenancyStatus"),
          rent: t("tenant.rentAmount"),
          deposit: t("tenant.depositAmount"),
          period: t("tenant.tenancyPeriod"),
          rentNote: t("tenant.rentDisplayNote"),
        }}
      />
      <div className="rz-quick-links">
        <Link className="rz-quick-link" href={`/${locale}/rent`}>
          <strong>{t("tenant.navRent")}</strong>
          <span>{t("tenant.rentLead")}</span>
        </Link>
        <Link className="rz-quick-link" href={`/${locale}/maintenance`}>
          <strong>{t("tenant.navMaintenance")}</strong>
          <span>{t("tenant.maintenanceLead")}</span>
        </Link>
        <Link className="rz-quick-link" href={`/${locale}/announcements`}>
          <strong>{t("tenant.navAnnouncements")}</strong>
          <span>{t("tenant.announcementsLead")}</span>
        </Link>
        <Link className="rz-quick-link" href={`/${locale}/messages`}>
          <strong>{t("tenant.navMessages")}</strong>
          <span>{t("tenant.messagesLead")}</span>
        </Link>
      </div>
    </>
  );
}
