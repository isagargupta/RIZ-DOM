import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LocaleSwitcher } from "@/components/locale-switcher";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();

  return (
    <>
      <header className="rz-public-header">
        <strong>{t("common.brand")}</strong>
        <nav>
          <Link href={`/${locale}/properties`}>{t("web.navProperties")}</Link>
          <Link href={`/${locale}/about`}>{t("web.navAbout")}</Link>
          <Link href={`/${locale}/contact`}>{t("web.navContact")}</Link>
          <LocaleSwitcher
            locale={locale}
            label={t("common.language")}
            polish={t("common.polish")}
            english={t("common.english")}
          />
        </nav>
      </header>
      <main id="content" className="rz-hero">
        <span className="rz-badge">{t("web.heroEyebrow")}</span>
        <h1>{t("web.heroTitle")}</h1>
        <p className="rz-lead">{t("web.heroBody")}</p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <Link className="rz-button rz-button-accent" href={`/${locale}/properties`}>
            {t("web.heroCta")}
          </Link>
          <Link className="rz-button rz-button-ghost" href={`/${locale}/contact`}>
            {t("web.heroSecondary")}
          </Link>
        </div>
        <h2 style={{ marginTop: 48 }}>{t("web.promiseTitle")}</h2>
        <div className="rz-grid">
          <section className="rz-panel">
            <h3>{t("web.promiseLandlords")}</h3>
            <p className="rz-muted">{t("web.promiseLandlordsBody")}</p>
          </section>
          <section className="rz-panel">
            <h3>{t("web.promiseTenants")}</h3>
            <p className="rz-muted">{t("web.promiseTenantsBody")}</p>
          </section>
          <section className="rz-panel">
            <h3>{t("web.promiseOps")}</h3>
            <p className="rz-muted">{t("web.promiseOpsBody")}</p>
          </section>
        </div>
        <p className="rz-muted" style={{ marginTop: 32 }}>
          {t("web.footer")}
        </p>
      </main>
    </>
  );
}
