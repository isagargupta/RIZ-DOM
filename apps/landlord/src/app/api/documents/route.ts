import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  jsonError,
  listDocumentsForPortalActor,
  requireSurfaceActor,
} from "@rizdom/api";
import { isDatabaseConfigured } from "@rizdom/config";

export async function GET() {
  try {
    if (!isDatabaseConfigured()) {
      return Response.json({ documents: [], persistence: "unavailable" });
    }
    const store = await cookies();
    const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "landlord");
    const documents = await listDocumentsForPortalActor(actor);
    return Response.json({ documents, persistence: "postgres" });
  } catch (error) {
    return jsonError(error);
  }
}
