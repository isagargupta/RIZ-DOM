import { cookies } from "next/headers";
import { SESSION_COOKIE, jsonError, listTicketsForLandlord, requireSurfaceActor } from "@rizdom/api";
import { isDatabaseConfigured } from "@rizdom/config";

export async function GET() {
  try {
    if (!isDatabaseConfigured()) {
      return Response.json({ tickets: [], persistence: "unavailable" });
    }
    const store = await cookies();
    const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "landlord");
    const tickets = await listTicketsForLandlord(actor);
    return Response.json({ tickets, persistence: "postgres" });
  } catch (error) {
    return jsonError(error);
  }
}
