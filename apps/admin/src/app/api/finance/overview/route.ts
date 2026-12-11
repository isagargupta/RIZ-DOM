import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  jsonError,
  listFinanceOverviewForStaff,
  requireSurfaceActor,
} from "@rizdom/api";
import { isDatabaseConfigured } from "@rizdom/config";

export async function GET() {
  try {
    if (!isDatabaseConfigured()) {
      return Response.json({
        accounts: [],
        invoices: [],
        fees: [],
        expenses: [],
        statements: [],
        ledger: [],
        persistence: "unavailable",
      });
    }
    const store = await cookies();
    const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "admin");
    const overview = await listFinanceOverviewForStaff(actor);
    return Response.json({ ...overview, persistence: "postgres" });
  } catch (error) {
    return jsonError(error);
  }
}
