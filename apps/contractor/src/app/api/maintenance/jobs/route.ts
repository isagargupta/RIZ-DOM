import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  jsonError,
  listAssignedJobsForContractor,
  requireSurfaceActor,
} from "@rizdom/api";
import { isDatabaseConfigured } from "@rizdom/config";

export async function GET() {
  try {
    if (!isDatabaseConfigured()) {
      return Response.json({ jobs: [], persistence: "unavailable" });
    }
    const store = await cookies();
    const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "contractor");
    const jobs = await listAssignedJobsForContractor(actor);
    return Response.json({ jobs, persistence: "postgres" });
  } catch (error) {
    return jsonError(error);
  }
}
