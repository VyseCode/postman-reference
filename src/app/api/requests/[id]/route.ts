import { api, readJson } from "@/lib/http";
import { requestPatchSchema } from "@/lib/schemas";
import { deleteRequest, updateRequest } from "@/services/workspace";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  return api(async () => {
    const { id } = await context.params;
    return updateRequest(id, requestPatchSchema.parse(await readJson(request)));
  });
}

export async function DELETE(_request: Request, context: RouteContext) {
  return api(async () => deleteRequest((await context.params).id));
}
