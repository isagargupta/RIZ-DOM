import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@rizdom/api";

function safeNext(value: FormDataEntryValue | null): string {
  if (typeof value === "string" && /^\/(pl|en)\/login$/.test(value)) {
    return value;
  }
  return "/pl/login";
}

export async function POST(request: Request) {
  const store = await cookies();
  store.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });

  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    return Response.json({ ok: true });
  }

  const form = await request.formData();
  return Response.redirect(new URL(safeNext(form.get("next")), request.url), 303);
}
