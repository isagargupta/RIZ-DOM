import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  jsonError,
  listAnnouncementsForActor,
  requireSurfaceActor,
} from "@rizdom/api";
import { isDatabaseConfigured } from "@rizdom/config";

export async function GET() {
  try {
    if (!isDatabaseConfigured()) {
      return Response.json({ announcements: [], persistence: "unavailable" });
    }
    const store = await cookies();
    const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "landlord");
    const announcements = await listAnnouncementsForActor(actor);
    return Response.json({ announcements, persistence: "postgres" });
  } catch (error) {
    return jsonError(error);
  }
}
