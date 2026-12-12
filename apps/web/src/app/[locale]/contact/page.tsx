import { getTranslations, setRequestLocale } from "next-intl/server";
import { PublicPage } from "@/components/public-page";
import { EnquiryForm } from "@/components/enquiry-form";

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <PublicPage locale={locale} title={t("web.contactTitle")} lead={t("web.contactLead")}>
      <div className="rz-form-layout">
        <EnquiryForm
          labels={{
            name: t("web.contactName"),
            email: t("web.contactEmail"),
            phone: t("web.contactPhone"),
            city: t("web.contactCity"),
            message: t("web.contactMessage"),
            submit: t("web.contactSubmit"),
            accepted: t("web.contactAccepted"),
            invalid: t("web.contactInvalid"),
            requestViewing: t("web.requestViewing"),
            preferredViewing: t("web.preferredViewing"),
          }}
        />
        <aside className="rz-form-aside">
          <p>{t("web.contactAside")}</p>
        </aside>
      </div>
    </PublicPage>
  );
}
