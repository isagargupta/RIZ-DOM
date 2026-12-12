import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  createTicket,
  jsonError,
  listContractorsForAssign,
  listTicketsForStaff,
  requireSurfaceActor,
} from "@rizdom/api";
import { isDatabaseConfigured } from "@rizdom/config";

export async function GET() {
  try {
    if (!isDatabaseConfigured()) {
      return Response.json({ tickets: [], contractors: [], persistence: "unavailable" });
    }
    const store = await cookies();
    const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "admin");
    const [tickets, contractors] = await Promise.all([
      listTicketsForStaff(actor),
      listContractorsForAssign(actor).catch(() => []),
    ]);
    return Response.json({ tickets, contractors, persistence: "postgres" });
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
    const ticket = await createTicket(actor, body);
    return Response.json({ ticket }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
