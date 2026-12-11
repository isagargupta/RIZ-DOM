import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LocaleSwitcher } from "@/components/locale-switcher";
import "../home.css";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();

  return (
    <div className="rz-home">
      <header className="rz-home-header">
        <span className="rz-home-header-brand">{t("common.brand")}</span>
        <nav aria-label={t("common.brand")}>
          <Link href={`/${locale}/properties`}>{t("web.navProperties")}</Link>
          <Link href={`/${locale}/owners`}>{t("web.navOwners")}</Link>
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

      <main id="content">
        <section className="rz-home-hero" aria-labelledby="home-brand">
          <div className="rz-home-hero-inner">
            <p id="home-brand" className="rz-home-brand">
              {t("common.brand")}
            </p>
            <h1 className="rz-home-title">{t("web.heroTitle")}</h1>
            <p className="rz-home-support">{t("web.heroBody")}</p>
            <div className="rz-home-ctas">
              <Link className="rz-button rz-button-accent" href={`/${locale}/properties`}>
                {t("web.heroCta")}
              </Link>
              <Link className="rz-button rz-button-ghost" href={`/${locale}/contact`}>
                {t("web.heroSecondary")}
              </Link>
            </div>
          </div>
        </section>

        <section className="rz-home-audience" aria-label={t("web.promiseTitle")}>
          <div className="rz-home-rail rz-home-audience-grid">
            <article>
              <h2>{t("web.landlordsTitle")}</h2>
              <p>{t("web.landlordsBody")}</p>
              <p style={{ marginTop: 16 }}>
                <Link className="rz-button rz-button-primary" href={`/${locale}/owners`}>
                  {t("web.navOwners")}
                </Link>
              </p>
            </article>
            <article>
              <h2>{t("web.tenantsTitle")}</h2>
              <p>{t("web.tenantsBody")}</p>
              <p style={{ marginTop: 16 }}>
                <Link className="rz-button rz-button-ghost" href={`/${locale}/contact`}>
                  {t("web.heroSecondary")}
                </Link>
              </p>
            </article>
          </div>
        </section>

        <section className="rz-home-section" aria-labelledby="how-title">
          <div className="rz-home-rail">
            <h2 id="how-title">{t("web.howTitle")}</h2>
            <ol className="rz-home-steps">
              <li>
                <h3>{t("web.howStep1Title")}</h3>
                <p>{t("web.howStep1Body")}</p>
              </li>
              <li>
                <h3>{t("web.howStep2Title")}</h3>
                <p>{t("web.howStep2Body")}</p>
              </li>
              <li>
                <h3>{t("web.howStep3Title")}</h3>
                <p>{t("web.howStep3Body")}</p>
              </li>
            </ol>
          </div>
        </section>
      </main>

      <footer className="rz-home-footer">
        <div className="rz-home-rail rz-home-footer-inner">
          <div className="rz-home-footer-copy">
            <strong>{t("common.brand")}</strong>
            <p>{t("web.homeFooterCta")}</p>
            <Link className="rz-button rz-button-accent" href={`/${locale}/contact`}>
              {t("web.heroSecondary")}
            </Link>
            <p className="rz-home-footer-meta">{t("web.footer")}</p>
          </div>
          <nav className="rz-home-footer-nav" aria-label={t("web.footer")}>
            <Link href={`/${locale}/properties`}>{t("web.navProperties")}</Link>
            <Link href={`/${locale}/owners`}>{t("web.navOwners")}</Link>
            <Link href={`/${locale}/about`}>{t("web.navAbout")}</Link>
            <Link href={`/${locale}/contact`}>{t("web.navContact")}</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
