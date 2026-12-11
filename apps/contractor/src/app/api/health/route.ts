import { healthPayload } from "@rizdom/api";

export function GET() {
  return Response.json(healthPayload("contractor"));
}
