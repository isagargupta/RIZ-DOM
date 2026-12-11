import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  jsonError,
  listLandlordsForFinance,
  listPropertiesForFinance,
  recordManagementFee,
  requireSurfaceActor,
} from "@rizdom/api";
import { isDatabaseConfigured } from "@rizdom/config";

export async function GET() {
  try {
    if (!isDatabaseConfigured()) {
      return Response.json({ properties: [], landlords: [], persistence: "unavailable" });
    }
    const store = await cookies();
    const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "admin");
    const [properties, landlords] = await Promise.all([
      listPropertiesForFinance(actor),
      listLandlordsForFinance(actor),
    ]);
    return Response.json({ properties, landlords, persistence: "postgres" });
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
    const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "admin");
    const body: unknown = await request.json();
    const fee = await recordManagementFee(actor, body);
    return Response.json({ fee }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
