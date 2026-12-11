import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  jsonError,
  listPropertiesForActor,
  registerProperty,
  requireSurfaceActor,
} from "@rizdom/api";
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
    const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "admin");
    const properties = await listPropertiesForActor(actor);
    return Response.json({ properties, persistence: "postgres" });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return Response.json(
        { error: { code: "PERSISTENCE_UNAVAILABLE", message: "DATABASE_URL is not configured." } },
        { status: 503 },
      );
    }
    const store = await cookies();
    const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "admin");
    const body: unknown = await request.json();
    const property = await registerProperty(actor, body);
    return Response.json({ property }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
