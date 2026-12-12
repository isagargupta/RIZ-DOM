import { getTranslations, setRequestLocale } from "next-intl/server";
import { PublicPage } from "@/components/public-page";

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <PublicPage locale={locale} title={t("web.aboutTitle")} lead={t("web.aboutBody")}>
      <div className="rz-prose-block">
        <h2>{t("web.aboutMissionTitle")}</h2>
        <p>{t("web.aboutMissionBody")}</p>
        <h2>{t("web.aboutPolandTitle")}</h2>
        <p>{t("web.aboutPolandBody")}</p>
        <h2>{t("web.aboutOpsTitle")}</h2>
        <p>{t("web.aboutOpsBody")}</p>
      </div>
    </PublicPage>
  );
}
