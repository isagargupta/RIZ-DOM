import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  jsonError,
  listLandlordIncomeSummary,
  requireSurfaceActor,
} from "@rizdom/api";
import { isDatabaseConfigured } from "@rizdom/config";

export async function GET() {
  try {
    if (!isDatabaseConfigured()) {
      return Response.json({
        statements: [],
        openPayableMinor: 0,
        currency: "PLN",
        persistence: "unavailable",
      });
    }
    const store = await cookies();
    const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "landlord");
    const summary = await listLandlordIncomeSummary(actor);
    return Response.json({ ...summary, persistence: "postgres" });
  } catch (error) {
    return jsonError(error);
  }
}
