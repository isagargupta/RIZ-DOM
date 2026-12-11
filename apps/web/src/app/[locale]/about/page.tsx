import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@rizdom/ui";
import { PublicHeader } from "@/components/public-header";

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <PublicHeader locale={locale} />
      <main className="rz-hero">
        <PageHeader title={t("web.aboutTitle")} lead={t("web.aboutBody")} />
      </main>
    </>
  );
}
