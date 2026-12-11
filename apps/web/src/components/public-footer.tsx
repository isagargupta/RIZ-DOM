import Link from "next/link";
import { getTranslations } from "next-intl/server";

export async function PublicFooter({ locale }: { locale: string }) {
  const t = await getTranslations();
  return (
    <footer className="rz-public-footer">
      <div className="rz-public-footer-inner">
        <div>
          <strong>{t("common.brand")}</strong>
          <p>{t("web.footer")}</p>
        </div>
        <nav className="rz-public-footer-nav" aria-label={t("web.footer")}>
          <Link href={`/${locale}/properties`}>{t("web.navProperties")}</Link>
          <Link href={`/${locale}/owners`}>{t("web.navOwners")}</Link>
          <Link href={`/${locale}/about`}>{t("web.navAbout")}</Link>
          <Link href={`/${locale}/contact`}>{t("web.navContact")}</Link>
        </nav>
      </div>
    </footer>
  );
}
