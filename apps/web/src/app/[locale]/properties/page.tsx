import { getTranslations, setRequestLocale } from "next-intl/server";
import { EmptyState, PageHeader } from "@rizdom/ui";
import { PublicHeader } from "@/components/public-header";

export default async function PropertiesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <PublicHeader locale={locale} />
      <main className="rz-hero">
        <PageHeader title={t("web.propertiesTitle")} lead={t("web.propertiesLead")} />
        <EmptyState title={t("common.emptyTitle")} body={t("common.emptyBody")} />
      </main>
    </>
  );
}
