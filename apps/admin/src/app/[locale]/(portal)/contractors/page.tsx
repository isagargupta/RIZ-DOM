import { getTranslations, setRequestLocale } from "next-intl/server";
import { EmptyState, PageHeader } from "@rizdom/ui";

export default async function ContractorsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <PageHeader title={t("admin.contractorsTitle")} lead={t("admin.contractorsLead")} />
      <EmptyState title={t("common.emptyTitle")} body={t("common.emptyBody")} />
    </>
  );
}
