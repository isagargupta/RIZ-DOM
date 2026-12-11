import type { ReactNode } from "react";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";

export async function PublicPage({
  locale,
  title,
  lead,
  eyebrow,
  children,
}: {
  locale: string;
  title: string;
  lead?: string;
  eyebrow?: string;
  children: ReactNode;
}) {
  return (
    <div className="rz-public-shell">
      <PublicHeader locale={locale} />
      <main id="content" className="rz-public-main">
        <section className="rz-page-band">
          <div className="rz-page-band-inner">
            {eyebrow ? <span className="rz-badge">{eyebrow}</span> : null}
            <h1 className="rz-page-title">{title}</h1>
            {lead ? <p className="rz-lead">{lead}</p> : null}
          </div>
        </section>
        <div className="rz-public-body">{children}</div>
      </main>
      <PublicFooter locale={locale} />
    </div>
  );
}
