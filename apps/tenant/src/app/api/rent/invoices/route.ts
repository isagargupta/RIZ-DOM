import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  jsonError,
  listInvoicesForTenant,
  requireSurfaceActor,
} from "@rizdom/api";
import { isDatabaseConfigured } from "@rizdom/config";

export async function GET() {
  try {
    if (!isDatabaseConfigured()) {
      return Response.json({ invoices: [], persistence: "unavailable" });
    }
    const store = await cookies();
    const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "tenant");
    const invoices = await listInvoicesForTenant(actor);
    return Response.json({ invoices, persistence: "postgres" });
  } catch (error) {
    return jsonError(error);
  }
}
