import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  jsonError,
  listNotificationsForUser,
  listPreferencesForUser,
  requireSurfaceActor,
  upsertNotificationPreference,
} from "@rizdom/api";
import { isDatabaseConfigured } from "@rizdom/config";

export async function GET() {
  try {
    if (!isDatabaseConfigured()) {
      return Response.json({ notifications: [], preferences: [], persistence: "unavailable" });
    }
    const store = await cookies();
    const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "landlord");
    const [notifications, preferences] = await Promise.all([
      listNotificationsForUser(actor),
      listPreferencesForUser(actor),
    ]);
    return Response.json({ notifications, preferences, persistence: "postgres" });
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
    const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "landlord");
    const body: unknown = await request.json();
    const preference = await upsertNotificationPreference(actor, body);
    return Response.json({ preference });
  } catch (error) {
    return jsonError(error);
  }
}
