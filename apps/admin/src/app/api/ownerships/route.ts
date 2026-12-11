import { cookies } from "next/headers";
import { SESSION_COOKIE, createOwnership, jsonError, requireSurfaceActor } from "@rizdom/api";
import { isDatabaseConfigured } from "@rizdom/config";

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
    const ownership = await createOwnership(actor, body);
    return Response.json({ ownership }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
