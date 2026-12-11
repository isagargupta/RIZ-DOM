import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@rizdom/ui";
import Link from "next/link";
import { TenancyPanel } from "@/components/tenancy-panel";

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <PageHeader
        eyebrow={t("common.phaseBadge")}
        title={t("tenant.overviewTitle")}
        lead={t("tenant.overviewLead")}
      />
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
      <p style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 16 }}>
        <Link className="rz-button rz-button-accent" href={`/${locale}/announcements`}>
          {t("tenant.navAnnouncements")}
        </Link>
        <Link className="rz-button rz-button-accent" href={`/${locale}/messages`}>
          {t("tenant.navMessages")}
        </Link>
      </p>
    </>
  );
}
