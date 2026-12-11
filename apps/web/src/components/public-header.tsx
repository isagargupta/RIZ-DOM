import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { LocaleSwitcher } from "@/components/locale-switcher";

export async function PublicHeader({ locale }: { locale: string }) {
  const t = await getTranslations();
  return (
    <header className="rz-public-header">
      <Link className="rz-public-header-brand" href={`/${locale}`}>
        {t("common.brand")}
      </Link>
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
  );
}
