export const locales = ["pl", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "pl";

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

export { default as plMessages } from "../messages/pl.json";
export { default as enMessages } from "../messages/en.json";
