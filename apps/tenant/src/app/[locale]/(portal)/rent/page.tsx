import { getTranslations, setRequestLocale } from "next-intl/server";
import { EmptyState, PageHeader } from "@rizdom/ui";

export default async function RentPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <PageHeader title={t("tenant.rentTitle")} lead={t("tenant.rentLead")} />
      <EmptyState title={t("common.emptyTitle")} body={t("common.emptyBody")} />
    </>
  );
}
