import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@rizdom/ui";
import { IncomePanel } from "@/components/income-panel";

export default async function IncomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <PageHeader title={t("landlord.incomeTitle")} lead={t("landlord.incomeLead")} />
      <IncomePanel
        locale={locale}
        labels={{
          refresh: t("common.refresh"),
          dbUnavailable: t("common.dbUnavailable"),
          separationNote: t("landlord.incomeSeparationNote"),
          openPayable: t("landlord.incomeOpenPayable"),
          noStatements: t("landlord.noStatements"),
          rentCollected: t("landlord.incomeRentCollected"),
          fees: t("landlord.incomeFees"),
          expenses: t("landlord.incomeExpenses"),
          net: t("landlord.incomeNet"),
        }}
      />
    </>
  );
}
