import { createEnquiryLead, jsonError } from "@rizdom/api";
import { isDatabaseConfigured } from "@rizdom/config";

export async function POST(request: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return Response.json(
        {
          accepted: false,
          stored: false,
          reason: "database-unavailable",
        },
        { status: 503 },
      );
    }
    const body: unknown = await request.json();
    const result = await createEnquiryLead(body);
    return Response.json({ accepted: true, ...result });
  } catch (error) {
    return jsonError(error);
  }
}
