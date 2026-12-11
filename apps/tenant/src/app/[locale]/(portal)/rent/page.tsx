import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@rizdom/ui";

export default async function RentPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <PageHeader title={t("tenant.rentTitle")} lead={t("tenant.rentLead")} />
      <p className="rz-muted">{t("tenant.rentPhaseNote")}</p>
    </>
  );
}
