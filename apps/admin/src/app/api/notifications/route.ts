import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  enqueueNotification,
  jsonError,
  listNotificationsForStaff,
  requireSurfaceActor,
} from "@rizdom/api";
import { isDatabaseConfigured } from "@rizdom/config";

export async function GET() {
  try {
    if (!isDatabaseConfigured()) {
      return Response.json({ notifications: [], persistence: "unavailable" });
    }
    const store = await cookies();
    const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "admin");
    const notifications = await listNotificationsForStaff(actor);
    return Response.json({ notifications, persistence: "postgres" });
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
    await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "admin");
    const body: unknown = await request.json();
    const result = await enqueueNotification(body);
    return Response.json(result, { status: result.created ? 201 : 200 });
  } catch (error) {
    return jsonError(error);
  }
}
