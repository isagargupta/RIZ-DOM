import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@rizdom/ui";
import { RentConsole } from "@/components/rent-console";

export default async function RentPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <PageHeader title={t("tenant.rentTitle")} lead={t("tenant.rentLead")} />
      <RentConsole
        locale={locale}
        labels={{
          refresh: t("common.refresh"),
          persisted: t("common.persisted"),
          dbUnavailable: t("common.dbUnavailable"),
          serverConfirmNote: t("tenant.rentServerConfirmNote"),
          noInvoices: t("tenant.rentNoInvoices"),
          status: t("tenant.tenancyStatus"),
          due: t("tenant.rentDue"),
          pay: t("tenant.rentPay"),
          confirmMock: t("tenant.rentConfirmMock"),
          open: t("tenant.rentOpenProvider"),
        }}
      />
    </>
  );
}
