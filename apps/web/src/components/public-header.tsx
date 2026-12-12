import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { LocaleSwitcher } from "@/components/locale-switcher";

export async function PublicHeader({ locale }: { locale: string }) {
  const t = await getTranslations();
  return (
    <header className="rz-public-header">
      <Link href={`/${locale}`}>
        <strong>{t("common.brand")}</strong>
      </Link>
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
  );
}
