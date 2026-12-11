import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  jsonError,
  listLeadsForStaff,
  requireSurfaceActor,
  updateLeadStatus,
} from "@rizdom/api";
import { isDatabaseConfigured } from "@rizdom/config";

export async function GET() {
  try {
    if (!isDatabaseConfigured()) {
      return Response.json({ leads: [], persistence: "unavailable" });
    }
    const store = await cookies();
    const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "admin");
    const leads = await listLeadsForStaff(actor);
    return Response.json({ leads, persistence: "postgres" });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request) {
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
    const lead = await updateLeadStatus(actor, body);
    return Response.json({ lead });
  } catch (error) {
    return jsonError(error);
  }
}
