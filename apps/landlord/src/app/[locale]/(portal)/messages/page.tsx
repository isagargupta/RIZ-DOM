import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@rizdom/ui";
import { MessageConsole } from "@/components/message-console";

export default async function MessagesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <>
      <PageHeader title={t("landlord.messagesTitle")} lead={t("landlord.messagesLead")} />
      <MessageConsole
        labels={{
          refresh: t("common.refresh"),
          persisted: t("common.persisted"),
          dbUnavailable: t("common.dbUnavailable"),
          empty: t("landlord.noMessages"),
          subject: t("landlord.messageSubject"),
          body: t("landlord.messageBody"),
          send: t("landlord.sendMessage"),
        }}
      />
    </>
  );
}
