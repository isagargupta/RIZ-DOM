import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@rizdom/ui";
import { DocumentList } from "@/components/document-list";

export default async function DocumentsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <PageHeader title={t("tenant.documentsTitle")} lead={t("tenant.documentsLead")} />
      <DocumentList
        labels={{
          refresh: t("common.refresh"),
          persisted: t("common.persisted"),
          dbUnavailable: t("common.dbUnavailable"),
          empty: t("tenant.noDocuments"),
          metaOnly: t("tenant.documentMetaOnly"),
        }}
      />
    </>
  );
}
