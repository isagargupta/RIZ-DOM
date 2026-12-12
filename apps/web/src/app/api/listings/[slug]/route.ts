import { getPublicListingBySlug, jsonError } from "@rizdom/api";
import { isDatabaseConfigured } from "@rizdom/config";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    if (!isDatabaseConfigured()) {
      return Response.json(
        { error: { code: "unavailable", message: "DATABASE_URL is not configured." } },
        { status: 503 },
      );
    }
    const { slug } = await context.params;
    const listing = await getPublicListingBySlug(slug);
    return Response.json({ listing, persistence: "postgres" });
  } catch (error) {
    return jsonError(error);
  }
}
