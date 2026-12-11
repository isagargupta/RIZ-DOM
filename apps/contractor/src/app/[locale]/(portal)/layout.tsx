export const dynamic = "force-dynamic";

import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { canAccessSurface } from "@rizdom/auth";
import { AppShell, type NavItem } from "@rizdom/ui";
import { getRequestSession } from "@/lib/session";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { SignOutButton } from "@/components/sign-out";

export default async function PortalLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const session = await getRequestSession();
  if (!session) redirect(`/${locale}/login`);
  if (!canAccessSurface(session, "contractor")) redirect(`/${locale}/login?denied=1`);

  const t = await getTranslations();
  const prefix = `/${locale}`;
  const nav: NavItem[] = [
    { href: `${prefix}/dashboard`, label: t("contractor.navOverview"), icon: "overview" },
    { href: `${prefix}/jobs`, label: t("contractor.navJobs"), icon: "jobs" },
    { href: `${prefix}/schedule`, label: t("contractor.navSchedule"), icon: "schedule" },
  ];

  return (
    <AppShell
      brand={t("common.brand")}
      appName={t("contractor.appName")}
      skipLabel={t("common.skipToContent")}
      openMenuLabel={t("common.openMenu")}
      closeMenuLabel={t("common.closeMenu")}
      nav={nav}
      topbar={
        <div style={{ display: "flex", gap: 12, alignItems: "center", marginLeft: "auto" }}>
          <span>
            {t("common.sessionActive")} {session.displayName}
          </span>
          <LocaleSwitcher
            locale={locale}
            label={t("common.language")}
            polish={t("common.polish")}
            english={t("common.english")}
          />
          <SignOutButton label={t("common.signOut")} loginPath={`${prefix}/login`} />
        </div>
      }
    >
      {children}
    </AppShell>
  );
}
