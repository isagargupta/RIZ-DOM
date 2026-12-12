import { getRequestConfig } from "next-intl/server";
import { defaultLocale, isLocale } from "@rizdom/i18n";
import en from "@rizdom/i18n/messages/en.json";
import pl from "@rizdom/i18n/messages/pl.json";

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = requested && isLocale(requested) ? requested : defaultLocale;
  return {
    locale,
    messages: locale === "en" ? en : pl,
  };
});
