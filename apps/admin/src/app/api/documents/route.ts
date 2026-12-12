import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  jsonError,
  listDocumentsForProperty,
  registerDocument,
  requireSurfaceActor,
} from "@rizdom/api";
import { isDatabaseConfigured } from "@rizdom/config";

export async function GET(request: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return Response.json({ documents: [], persistence: "unavailable" });
    }
    const propertyId = new URL(request.url).searchParams.get("propertyId");
    if (!propertyId) {
      return Response.json(
        { error: { code: "VALIDATION_ERROR", message: "propertyId is required." } },
        { status: 400 },
      );
    }
    const store = await cookies();
    const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "admin");
    const documents = await listDocumentsForProperty(actor, propertyId);
    return Response.json({ documents, persistence: "postgres" });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return Response.json(
        { error: { code: "PERSISTENCE_UNAVAILABLE", message: "DATABASE_URL is not configured." } },
        { status: 503 },
      );
    }
    const store = await cookies();
    const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "admin");
    const body: unknown = await request.json();
    const document = await registerDocument(actor, body);
    return Response.json(
      {
        document,
        note: "Only document metadata and a storage key were saved. No file bytes were uploaded.",
      },
      { status: 201 },
    );
  } catch (error) {
    return jsonError(error);
  }
}
