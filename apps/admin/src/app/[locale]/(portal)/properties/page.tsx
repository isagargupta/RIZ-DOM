import { getTranslations, setRequestLocale } from "next-intl/server";
import { EmptyState, PageHeader } from "@rizdom/ui";

export default async function PropertiesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <PageHeader title={t("admin.propertiesTitle")} lead={t("admin.propertiesLead")} />
      <EmptyState title={t("common.emptyTitle")} body={t("common.emptyBody")} />
    </>
  );
}
