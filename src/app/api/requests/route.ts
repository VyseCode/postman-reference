import { api, readJson } from "@/lib/http";
import { requestCreateSchema } from "@/lib/schemas";
import { createRequest, listWorkspace } from "@/services/workspace";

export async function GET() {
  return api(async () => (await listWorkspace()).requests);
}

export async function POST(request: Request) {
  return api(async () => createRequest(requestCreateSchema.parse(await readJson(request))), 201);
}
