import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@rizdom/ui";
import { ContractorJobsConsole } from "@/components/jobs-console";

export default async function SchedulePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <PageHeader title={t("contractor.scheduleTitle")} lead={t("contractor.scheduleLead")} />
      <ContractorJobsConsole
        scheduleOnly
        labels={{
          refresh: t("common.refresh"),
          persisted: t("common.persisted"),
          dbUnavailable: t("common.dbUnavailable"),
          noJobs: t("contractor.scheduleEmpty"),
          start: t("contractor.jobStart"),
          schedule: t("contractor.jobSchedule"),
          quote: t("contractor.jobQuote"),
          amountMinor: t("contractor.jobAmountMinor"),
          done: t("contractor.jobDone"),
          isolationNote: t("contractor.jobsIsolationNote"),
          status: t("contractor.jobStatus"),
        }}
      />
    </>
  );
}
