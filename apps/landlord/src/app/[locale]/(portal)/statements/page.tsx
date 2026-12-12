import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@rizdom/ui";
import { StatementsPanel } from "@/components/statements-panel";

export default async function StatementsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <PageHeader title={t("landlord.statementsTitle")} lead={t("landlord.statementsLead")} />
      <StatementsPanel
        locale={locale}
        labels={{
          refresh: t("common.refresh"),
          dbUnavailable: t("common.dbUnavailable"),
          noStatements: t("landlord.noStatements"),
          net: t("landlord.incomeNet"),
        }}
      />
    </>
  );
}
