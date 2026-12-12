import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@rizdom/ui";
import { PublicHeader } from "@/components/public-header";
import { EnquiryForm } from "@/components/enquiry-form";

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <PublicHeader locale={locale} />
      <main className="rz-hero">
        <PageHeader title={t("web.contactTitle")} lead={t("web.contactLead")} />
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
      </main>
    </>
  );
}
