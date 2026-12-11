import { cookies } from "next/headers";
import { SESSION_COOKIE, confirmPaymentIntent, jsonError, requireSurfaceActor } from "@rizdom/api";
import { isDatabaseConfigured } from "@rizdom/config";

/** Server-side mock/provider confirmation. Never accepts a browser-only "paid" flag. */
export async function POST(request: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return Response.json(
        { error: { code: "unavailable", message: "DATABASE_URL is not configured." } },
        { status: 503 },
      );
    }
    const store = await cookies();
    const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "tenant");
    const body: unknown = await request.json();
    const payment = await confirmPaymentIntent(actor, body);
    return Response.json({ payment });
  } catch (error) {
    return jsonError(error);
  }
}
