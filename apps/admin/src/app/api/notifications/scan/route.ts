import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  jsonError,
  requireSurfaceActor,
  scanLeaseExpiry,
  scanMonthEndStatements,
  scanRentReminders,
  processMaintenanceEscalations,
} from "@rizdom/api";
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
    const body = (await request.json()) as { kind?: string; dryRun?: boolean };
    const kind = body.kind ?? "rent";
    if (kind === "lease") {
      const result = await scanLeaseExpiry(actor, { dryRun: body.dryRun });
      return Response.json(result);
    }
    if (kind === "month-end") {
      const result = await scanMonthEndStatements(actor, { dryRun: body.dryRun });
      return Response.json(result);
    }
    if (kind === "escalations") {
      const result = await processMaintenanceEscalations();
      return Response.json(result);
    }
    const result = await scanRentReminders(actor, { dryRun: body.dryRun });
    return Response.json(result);
  } catch (error) {
    return jsonError(error);
  }
}
