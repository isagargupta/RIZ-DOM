"use client";

import { useState, type ReactNode } from "react";
import {
  Building2,
  CalendarDays,
  ClipboardCheck,
  FileText,
  Home,
  Landmark,
  LayoutDashboard,
  Menu,
  Users,
  Wallet,
  Wrench,
  X,
  Briefcase,
  HardHat,
  ContactRound,
  Megaphone,
  MessagesSquare,
  Bell,
  BarChart3,
} from "lucide-react";

const ICONS = {
  overview: LayoutDashboard,
  home: Home,
  portfolio: Building2,
  income: Wallet,
  statements: Landmark,
  approvals: ClipboardCheck,
  rent: Wallet,
  maintenance: Wrench,
  documents: FileText,
  properties: Building2,
  tenancies: FileText,
  finance: Landmark,
  people: Users,
  contractors: HardHat,
  jobs: Briefcase,
  schedule: CalendarDays,
  crm: ContactRound,
  announcements: Megaphone,
  messages: MessagesSquare,
  notifications: Bell,
  reports: BarChart3,
} as const;

export type NavIcon = keyof typeof ICONS;

export type NavItem = {
  href: string;
  label: string;
  icon?: NavIcon;
  current?: boolean;
};

export function AppShell({
  brand,
  appName,
  skipLabel,
  openMenuLabel,
  closeMenuLabel,
  nav,
  topbar,
  children,
}: {
  brand: string;
  appName: string;
  skipLabel: string;
  openMenuLabel: string;
  closeMenuLabel: string;
  nav: NavItem[];
  topbar: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="rz-shell">
      <a className="rz-skip" href="#content">
        {skipLabel}
      </a>
      <aside className="rz-sidebar" data-open={open ? "true" : "false"}>
        <div>
          <p className="rz-brand">{brand}</p>
          <p className="rz-app-name">{appName}</p>
        </div>
        <nav className="rz-nav" aria-label={appName}>
          {nav.map((item) => {
            const Icon = item.icon ? ICONS[item.icon] : null;
            return (
              <a key={item.href} href={item.href} aria-current={item.current ? "page" : undefined}>
                {Icon ? <Icon size={18} aria-hidden="true" /> : null}
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>
      </aside>
      <div className="rz-main">
        <div className="rz-topbar">
          <button
            type="button"
            className="rz-button rz-button-ghost rz-menu-button"
            aria-expanded={open}
            aria-label={open ? closeMenuLabel : openMenuLabel}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
          {topbar}
        </div>
        <main id="content" className="rz-content">
          {children}
        </main>
      </div>
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  lead,
}: {
  eyebrow?: string;
  title: string;
  lead?: string;
}) {
  return (
    <header>
      {eyebrow ? <span className="rz-badge">{eyebrow}</span> : null}
      <h1 className="rz-page-title">{title}</h1>
      {lead ? <p className="rz-lead">{lead}</p> : null}
    </header>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <section className="rz-panel rz-empty-state">
      <h2>{title}</h2>
      <p className="rz-muted">{body}</p>
    </section>
  );
}
