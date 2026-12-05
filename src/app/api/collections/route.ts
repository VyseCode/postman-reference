import { api, readJson } from "@/lib/http";
import { collectionCreateSchema } from "@/lib/schemas";
import { createCollection, listWorkspace } from "@/services/workspace";

export async function GET() {
  return api(async () => (await listWorkspace()).collections);
}

export async function POST(request: Request) {
  return api(async () => createCollection(collectionCreateSchema.parse(await readJson(request))), 201);
}
