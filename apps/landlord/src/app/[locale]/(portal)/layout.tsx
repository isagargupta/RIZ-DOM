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
  if (!canAccessSurface(session, "landlord")) redirect(`/${locale}/login?denied=1`);

  const t = await getTranslations();
  const prefix = `/${locale}`;
  const nav: NavItem[] = [
    { href: `${prefix}/dashboard`, label: t("landlord.navOverview"), icon: "overview" },
    { href: `${prefix}/portfolio`, label: t("landlord.navPortfolio"), icon: "portfolio" },
    { href: `${prefix}/ops`, label: t("web.opsTitle"), icon: "documents" },
    { href: `${prefix}/documents`, label: t("landlord.navDocuments"), icon: "documents" },
    {
      href: `${prefix}/announcements`,
      label: t("landlord.navAnnouncements"),
      icon: "announcements",
    },
    { href: `${prefix}/messages`, label: t("landlord.navMessages"), icon: "messages" },
    { href: `${prefix}/income`, label: t("landlord.navIncome"), icon: "income" },
    { href: `${prefix}/statements`, label: t("landlord.navStatements"), icon: "statements" },
    { href: `${prefix}/maintenance`, label: t("landlord.navMaintenance"), icon: "maintenance" },
    {
      href: `${prefix}/notifications`,
      label: t("landlord.navNotifications"),
      icon: "notifications",
    },
    { href: `${prefix}/approvals`, label: t("landlord.navApprovals"), icon: "approvals" },
  ];

  return (
    <AppShell
      brand={t("common.brand")}
      appName={t("landlord.appName")}
      skipLabel={t("common.skipToContent")}
      openMenuLabel={t("common.openMenu")}
      closeMenuLabel={t("common.closeMenu")}
      nav={nav}
      topbar={
        <div className="rz-topbar-actions">
          <span className="rz-session-chip">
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
