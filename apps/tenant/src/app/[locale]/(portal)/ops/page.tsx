import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@rizdom/ui";
import { PropertyOpsConsole } from "@/components/property-ops-console";

export default async function OpsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <PageHeader title={t("web.opsTitle")} lead={t("web.opsLead")} />
      <PropertyOpsConsole
        labels={{
          refresh: t("common.refresh"),
          inspectionsTitle: t("web.inspectionsTitle"),
          metersTitle: t("web.metersTitle"),
          depositsTitle: t("web.depositsTitle"),
          noInspections: t("web.noInspections"),
          noMeters: t("web.noMeters"),
          noDepositEvents: t("web.noDepositEvents"),
          dbUnavailable: t("common.dbUnavailable"),
        }}
      />
    </>
  );
}
