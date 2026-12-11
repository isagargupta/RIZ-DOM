import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  getPropertyDetail,
  jsonError,
  requireSurfaceActor,
  updateManagementStatus,
  updatePropertyAvailability,
} from "@rizdom/api";
import { isDatabaseConfigured } from "@rizdom/config";

export async function GET(
  _request: Request,
  context: { params: Promise<{ propertyId: string }> },
) {
  try {
    if (!isDatabaseConfigured()) {
      return Response.json(
        { error: { code: "PERSISTENCE_UNAVAILABLE", message: "DATABASE_URL is not configured." } },
        { status: 503 },
      );
    }
    const { propertyId } = await context.params;
    const store = await cookies();
    const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "admin");
    const property = await getPropertyDetail(actor, propertyId);
    if (!property) {
      return Response.json(
        { error: { code: "NOT_FOUND", message: "Property not found." } },
        { status: 404 },
      );
    }
    return Response.json({ property });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ propertyId: string }> },
) {
  try {
    if (!isDatabaseConfigured()) {
      return Response.json(
        { error: { code: "PERSISTENCE_UNAVAILABLE", message: "DATABASE_URL is not configured." } },
        { status: 503 },
      );
    }
    const { propertyId } = await context.params;
    const store = await cookies();
    const actor = await requireSurfaceActor(store.get(SESSION_COOKIE)?.value, "admin");
    const body = (await request.json()) as Record<string, unknown>;
    if (body.availability) {
      const property = await updatePropertyAvailability(actor, {
        propertyId,
        availability: body.availability,
      });
      return Response.json({ property });
    }
    if (body.managementStatus) {
      const property = await updateManagementStatus(actor, {
        propertyId,
        managementStatus: body.managementStatus,
      });
      return Response.json({ property });
    }
    return Response.json(
      { error: { code: "VALIDATION_ERROR", message: "No supported fields provided." } },
      { status: 400 },
    );
  } catch (error) {
    return jsonError(error);
  }
}
