import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PublicPage } from "@/components/public-page";

export default async function OwnersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <PublicPage locale={locale} title={t("web.ownersTitle")} lead={t("web.ownersLead")}>
      <div className="rz-stack">
        <div className="rz-service-grid">
          <article className="rz-service-item">
            <h2>{t("web.ownersService1Title")}</h2>
            <p>{t("web.ownersService1Body")}</p>
          </article>
          <article className="rz-service-item">
            <h2>{t("web.ownersService2Title")}</h2>
            <p>{t("web.ownersService2Body")}</p>
          </article>
          <article className="rz-service-item">
            <h2>{t("web.ownersService3Title")}</h2>
            <p>{t("web.ownersService3Body")}</p>
          </article>
          <article className="rz-service-item">
            <h2>{t("web.ownersService4Title")}</h2>
            <p>{t("web.ownersService4Body")}</p>
          </article>
        </div>
        <Link className="rz-button rz-button-accent" href={`/${locale}/contact`}>
          {t("web.ownersCta")}
        </Link>
      </div>
    </PublicPage>
  );
}
