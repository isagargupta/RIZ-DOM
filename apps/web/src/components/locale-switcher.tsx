"use client";

import { usePathname } from "next/navigation";

export function LocaleSwitcher({
  locale,
  label,
  polish,
  english,
}: {
  locale: string;
  label: string;
  polish: string;
  english: string;
}) {
  const pathname = usePathname();
  const rest = pathname.replace(/^\/(pl|en)/, "") || "";

  return (
    <div className="rz-locale" aria-label={label}>
      <a href={`/pl${rest}`} aria-current={locale === "pl" ? "true" : undefined}>
        {polish}
      </a>
      <a href={`/en${rest}`} aria-current={locale === "en" ? "true" : undefined}>
        {english}
      </a>
    </div>
  );
}
