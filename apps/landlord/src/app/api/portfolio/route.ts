import { cookies } from "next/headers";
import { SESSION_COOKIE, jsonError, listPropertiesForActor, requireSurfaceActor } from "@rizdom/api";
import { isDatabaseConfigured } from "@rizdom/config";

export async function GET() {
  try {
    if (!isDatabaseConfigured()) {
      return Response.json({
        properties: [],
        persistence: "unavailable",
        message: "DATABASE_URL is not configured.",
      });
    }
    const store = await cookies();
    const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "landlord");
    const properties = await listPropertiesForActor(actor);
    return Response.json({ properties, persistence: "postgres" });
  } catch (error) {
    return jsonError(error);
  }
}
