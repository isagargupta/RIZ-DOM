import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  getExecutiveKpiReport,
  jsonError,
  requireSurfaceActor,
} from "@rizdom/api";
import { isDatabaseConfigured } from "@rizdom/config";

export async function GET(request: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return Response.json({ report: null, persistence: "unavailable" });
    }
    const store = await cookies();
    const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "admin");
    const url = new URL(request.url);
    const report = await getExecutiveKpiReport(actor, {
      city: url.searchParams.get("city") ?? undefined,
      country: url.searchParams.get("country") ?? undefined,
    });
    return Response.json({ report, persistence: "postgres" });
  } catch (error) {
    return jsonError(error);
  }
}
