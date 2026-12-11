import { jsonError, parseEnquiry } from "@rizdom/api";

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    parseEnquiry(body);
    return Response.json({
      accepted: true,
      stored: false,
      reason: "crm-not-enabled",
    });
  } catch (error) {
    return jsonError(error);
  }
}
