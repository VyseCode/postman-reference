import { api, readJson } from "@/lib/http";
import { collectionPatchSchema } from "@/lib/schemas";
import { deleteCollection, updateCollection } from "@/services/workspace";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  return api(async () => {
    const { id } = await context.params;
    return updateCollection(id, collectionPatchSchema.parse(await readJson(request)));
  });
}

export async function DELETE(_request: Request, context: RouteContext) {
  return api(async () => deleteCollection((await context.params).id));
}
