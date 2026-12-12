import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  createAnnouncement,
  jsonError,
  listAnnouncementsForStaff,
  requireSurfaceActor,
} from "@rizdom/api";
import { isDatabaseConfigured } from "@rizdom/config";

export async function GET() {
  try {
    if (!isDatabaseConfigured()) {
      return Response.json({ announcements: [], persistence: "unavailable" });
    }
    const store = await cookies();
    const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "admin");
    const announcements = await listAnnouncementsForStaff(actor);
    return Response.json({ announcements, persistence: "postgres" });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return Response.json(
        { error: { code: "unavailable", message: "DATABASE_URL is not configured." } },
        { status: 503 },
      );
    }
    const store = await cookies();
    const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "admin");
    const body: unknown = await request.json();
    const announcement = await createAnnouncement(actor, body);
    return Response.json({ announcement }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
