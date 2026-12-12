import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  ensureTenantProfile,
  jsonError,
  listTenanciesForTenant,
  requireSurfaceActor,
} from "@rizdom/api";
import { isDatabaseConfigured } from "@rizdom/config";

export async function GET() {
  try {
    if (!isDatabaseConfigured()) {
      return Response.json({ tenancies: [], persistence: "unavailable" });
    }
    const store = await cookies();
    const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "tenant");
    await ensureTenantProfile(actor);
    const tenancies = await listTenanciesForTenant(actor);
    return Response.json({ tenancies, persistence: "postgres" });
  } catch (error) {
    return jsonError(error);
  }
}
