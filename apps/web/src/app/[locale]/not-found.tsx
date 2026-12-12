import { getTranslations } from "next-intl/server";
import Link from "next/link";

export default async function NotFoundPage() {
  const t = await getTranslations("common");
  return (
    <div className="rz-auth">
      <section className="rz-panel rz-auth-card">
        <h1 className="rz-page-title">{t("notFoundTitle")}</h1>
        <p className="rz-lead">{t("notFoundBody")}</p>
        <Link className="rz-button rz-button-accent" href="/">
          {t("home")}
        </Link>
      </section>
    </div>
  );
}
