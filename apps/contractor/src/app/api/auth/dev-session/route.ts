import { cookies } from "next/headers";
import { SESSION_COOKIE, issueDevSession, jsonError } from "@rizdom/api";

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const issued = await issueDevSession(body, "contractor");
    const store = await cookies();
    store.set(SESSION_COOKIE, issued.token, issued.cookie);
    return Response.json({
      ok: true,
      mode: "development",
      roles: issued.actor.roles,
    });
  } catch (error) {
    return jsonError(error);
  }
}
