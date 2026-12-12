import { cookies } from "next/headers";
import { SESSION_COOKIE, decideQuotation, jsonError, requireSurfaceActor } from "@rizdom/api";
import { isDatabaseConfigured } from "@rizdom/config";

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
    const job = await decideQuotation(actor, body);
    return Response.json({ job });
  } catch (error) {
    return jsonError(error);
  }
}
