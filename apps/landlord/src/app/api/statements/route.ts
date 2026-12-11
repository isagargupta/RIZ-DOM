import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  jsonError,
  listStatementsForLandlord,
  requireSurfaceActor,
} from "@rizdom/api";
import { isDatabaseConfigured } from "@rizdom/config";

export async function GET() {
  try {
    if (!isDatabaseConfigured()) {
      return Response.json({ statements: [], persistence: "unavailable" });
    }
    const store = await cookies();
    const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "landlord");
    const statements = await listStatementsForLandlord(actor);
    return Response.json({ statements, persistence: "postgres" });
  } catch (error) {
    return jsonError(error);
  }
}