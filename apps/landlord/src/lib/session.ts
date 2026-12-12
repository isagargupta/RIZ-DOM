import { cookies } from "next/headers";
import { readActorFromCookie } from "@rizdom/api";
import { SESSION_COOKIE } from "@rizdom/auth";

export async function getRequestSession() {
  const store = await cookies();
  return readActorFromCookie(store.get(SESSION_COOKIE)?.value);
}
