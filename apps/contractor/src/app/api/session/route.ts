import { cookies } from "next/headers";
import { SESSION_COOKIE, jsonError, requireSurfaceActor } from "@rizdom/api";

export async function GET() {
  try {
    const store = await cookies();
    const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "contractor");
    return Response.json({
      userId: actor.userId,
      displayName: actor.displayName,
      roles: actor.roles,
      mode: actor.mode,
    });
  } catch (error) {
    return jsonError(error);
  }
}
