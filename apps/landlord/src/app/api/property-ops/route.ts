import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  jsonError,
  listDepositEventsForActor,
  listInspectionsForActor,
  listUtilityMetersForActor,
  requireSurfaceActor,
} from "@rizdom/api";

export async function GET() {
  try {
    const jar = await cookies();
    const actor = await requireSurfaceActor(jar.get(SESSION_COOKIE)?.value, "landlord");
    const [inspections, meters, deposits] = await Promise.all([
      listInspectionsForActor(actor),
      listUtilityMetersForActor(actor),
      listDepositEventsForActor(actor),
    ]);
    return Response.json({ inspections, meters, deposits });
  } catch (error) {
    return jsonError(error);
  }
}
