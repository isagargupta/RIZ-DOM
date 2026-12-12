import { getTranslations, setRequestLocale } from "next-intl/server";
import { isDevSessionEnabled } from "@rizdom/config";
import { LoginForm } from "@/components/login-form";
import { LocaleSwitcher } from "@/components/locale-switcher";

export default async function LoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ denied?: string }>;
}) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations();
  const devEnabled = isDevSessionEnabled();

  return (
    <div className="rz-auth">
      <section className="rz-panel rz-auth-card">
        <p className="rz-auth-brand">{t("common.brand")}</p>
        <LocaleSwitcher
          locale={locale}
          label={t("common.language")}
          polish={t("common.polish")}
          english={t("common.english")}
        />
        <h1 className="rz-page-title">{t("common.loginTitle")}</h1>
        <p className="rz-lead">{t("contractor.appName")}</p>
        <p className="rz-lead">{t("common.loginLead")}</p>
        {query.denied ? <p role="alert">{t("common.forbiddenBody")}</p> : null}
        <p className="rz-muted">{t("common.productionAuth")}</p>
        {devEnabled ? (
          <>
            <h2>{t("common.devOnly")}</h2>
            <p className="rz-muted">{t("common.devOnlyHelp")}</p>
            <LoginForm
              locale={locale}
              homePath={`/${locale}/dashboard`}
              continueLabel={t("common.continueAs")}
              failedLabel={t("common.signInFailed")}
              roles={[
                { role: "CONTRACTOR", label: t("roles.CONTRACTOR") },
                { role: "TENANT", label: t("roles.TENANT") },
              ]}
            />
          </>
        ) : null}
      </section>
    </div>
  );
}
