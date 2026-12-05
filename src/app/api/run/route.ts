import { api, readJson } from "@/lib/http";
import { runSchema } from "@/lib/schemas";
import { previewCollectionRun } from "@/services/history";

export async function POST(request: Request) {
  return api(async () =>
    previewCollectionRun(runSchema.parse(await readJson(request)).collectionId),
  );
}
