import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@rizdom/ui";
import { PortfolioList } from "@/components/portfolio-list";

export default async function PortfolioPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();

  return (
    <>
      <PageHeader
        eyebrow={t("common.phaseBadge")}
        title={t("landlord.portfolioTitle")}
        lead={t("landlord.portfolioLead")}
      />
      <PortfolioList
        labels={{
          refresh: t("common.refresh"),
          persisted: t("common.persisted"),
          dbUnavailable: t("common.dbUnavailable"),
          noOwned: t("landlord.noOwned"),
          location: t("landlord.location"),
          availability: t("admin.availability"),
          managementStatus: t("admin.managementStatus"),
          devSeedNote: t("common.devSeedNote"),
        }}
      />
    </>
  );
}
