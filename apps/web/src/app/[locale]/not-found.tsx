import { getTranslations } from "next-intl/server";

export default async function NotFoundPage() {
  const t = await getTranslations("common");
  return (
    <div className="rz-auth">
      <section className="rz-panel rz-auth-card">
        <h1 className="rz-page-title">{t("notFoundTitle")}</h1>
        <p>{t("notFoundBody")}</p>
      </section>
    </div>
  );
}
