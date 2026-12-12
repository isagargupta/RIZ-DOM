"use client";

import { useTranslations } from "next-intl";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations("common");
  return (
    <div className="rz-auth">
      <section className="rz-panel rz-auth-card">
        <h1 className="rz-page-title">{t("errorTitle")}</h1>
        <p className="rz-lead">{t("errorBody")}</p>
        <button type="button" className="rz-button rz-button-accent" onClick={reset}>
          {t("home")}
        </button>
      </section>
    </div>
  );
}
