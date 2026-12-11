import { jsonError } from "@rizdom/api";
import { ForbiddenError } from "@rizdom/api";

export async function POST() {
  return jsonError(new ForbiddenError("The public site does not issue portal sessions."));
}
