import { jsonError, searchPublicListings } from "@rizdom/api";
import { isDatabaseConfigured } from "@rizdom/config";

export async function GET(request: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return Response.json({ listings: [], persistence: "unavailable" });
    }
    const url = new URL(request.url);
    const listings = await searchPublicListings({
      city: url.searchParams.get("city") || undefined,
      country: url.searchParams.get("country") || undefined,
      minRentMinor: url.searchParams.get("minRentMinor") || undefined,
      maxRentMinor: url.searchParams.get("maxRentMinor") || undefined,
      bedrooms: url.searchParams.get("bedrooms") || undefined,
    });
    return Response.json({ listings, persistence: "postgres" });
  } catch (error) {
    return jsonError(error);
  }
}
