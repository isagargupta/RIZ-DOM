import { getTranslations, setRequestLocale } from "next-intl/server";
import { cookies } from "next/headers";
import { PageHeader } from "@rizdom/ui";
import { SESSION_COOKIE, listLandlords, requireSurfaceActor } from "@rizdom/api";
import { isDatabaseConfigured } from "@rizdom/config";

export default async function PeoplePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();

  let landlords: Awaited<ReturnType<typeof listLandlords>> = [];
  let unavailable = false;
  try {
    if (!isDatabaseConfigured()) {
      unavailable = true;
    } else {
      const store = await cookies();
      const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "admin");
      landlords = await listLandlords(actor);
    }
  } catch {
    unavailable = true;
  }

  return (
    <>
      <PageHeader title={t("admin.peopleTitle")} lead={t("admin.peopleLead")} />
      <p className="rz-muted">{t("common.devSeedNote")}</p>
      {unavailable ? (
        <section className="rz-panel">
          <p>{t("common.dbUnavailable")}</p>
        </section>
      ) : (
        <section className="rz-panel">
          <h2>{t("admin.navLandlords")}</h2>
          {landlords.length === 0 ? (
            <p className="rz-muted">{t("admin.noProperties")}</p>
          ) : (
            <ul>
              {landlords.map((landlord) => (
                <li key={landlord.id}>
                  {landlord.legalName} · {landlord.user.displayName} · {landlord.user.email}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </>
  );
}
