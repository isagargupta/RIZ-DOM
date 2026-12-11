import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  createPortalMessage,
  jsonError,
  listPortalMessagesForActor,
  requireSurfaceActor,
} from "@rizdom/api";
import { isDatabaseConfigured } from "@rizdom/config";

export async function GET() {
  try {
    if (!isDatabaseConfigured()) {
      return Response.json({ messages: [], persistence: "unavailable" });
    }
    const store = await cookies();
    const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "landlord");
    const messages = await listPortalMessagesForActor(actor);
    return Response.json({ messages, persistence: "postgres" });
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
    const message = await createPortalMessage(actor, body);
    return Response.json({ message }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
