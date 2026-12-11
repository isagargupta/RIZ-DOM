import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@rizdom/ui";
import { FinanceConsole } from "@/components/finance-console";

export default async function FinancePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();

  return (
    <>
      <PageHeader title={t("admin.financeTitle")} lead={t("admin.financeLead")} />
      <FinanceConsole
        labels={{
          refresh: t("common.refresh"),
          persisted: t("common.persisted"),
          dbUnavailable: t("common.dbUnavailable"),
          separationNote: t("admin.financeSeparationNote"),
          invoicesTitle: t("admin.financeInvoicesTitle"),
          issueInvoice: t("admin.financeIssueInvoice"),
          selectTenancy: t("admin.financeSelectTenancy"),
          periodStart: t("admin.financePeriodStart"),
          periodEnd: t("admin.financePeriodEnd"),
          amountMinor: t("admin.financeAmountMinor"),
          noInvoices: t("admin.financeNoInvoices"),
          feesTitle: t("admin.financeFeesTitle"),
          recordFee: t("admin.financeRecordFee"),
          selectProperty: t("admin.selectProperty"),
          selectLandlord: t("admin.financeSelectLandlord"),
          feeDescription: t("admin.financeFeeDescription"),
          expensesTitle: t("admin.financeExpensesTitle"),
          recordExpense: t("admin.financeRecordExpense"),
          category: t("admin.financeCategory"),
          expenseDescription: t("admin.financeExpenseDescription"),
          statementsTitle: t("admin.financeStatementsTitle"),
          generateStatement: t("admin.financeGenerateStatement"),
          noStatements: t("admin.financeNoStatements"),
          ledgerTitle: t("admin.financeLedgerTitle"),
          confirmPayment: t("admin.financeConfirmPayment"),
          providerRef: t("admin.financeProviderRef"),
          paid: t("admin.financePaid"),
          status: t("admin.leadStatus"),
        }}
      />
    </>
  );
}
