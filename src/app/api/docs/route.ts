import { api } from "@/lib/http";
import { docsPayload } from "@/services/history";

export async function GET(request: Request) {
  const collectionId = new URL(request.url).searchParams.get("collectionId");
  return api(async () => docsPayload(collectionId));
}
