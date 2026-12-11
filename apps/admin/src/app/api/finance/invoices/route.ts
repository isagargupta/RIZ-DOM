import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  issueRentInvoice,
  jsonError,
  listInvoicesForStaff,
  listTenanciesForFinance,
  requireSurfaceActor,
} from "@rizdom/api";
import { isDatabaseConfigured } from "@rizdom/config";

export async function GET() {
  try {
    if (!isDatabaseConfigured()) {
      return Response.json({ invoices: [], tenancies: [], persistence: "unavailable" });
    }
    const store = await cookies();
    const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "admin");
    const [invoices, tenancies] = await Promise.all([
      listInvoicesForStaff(actor),
      listTenanciesForFinance(actor),
    ]);
    return Response.json({ invoices, tenancies, persistence: "postgres" });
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
    const invoice = await issueRentInvoice(actor, body);
    return Response.json({ invoice }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
