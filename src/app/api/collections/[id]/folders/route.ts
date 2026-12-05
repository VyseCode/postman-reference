import { api, ApiError, readJson } from "@/lib/http";
import { folderCreateSchema, folderPatchSchema } from "@/lib/schemas";
import { addFolder, removeFolder, renameFolder } from "@/services/workspace";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  return api(async () => {
    const { id } = await context.params;
    const input = folderCreateSchema.parse(await readJson(request));
    return addFolder(id, input.name);
  }, 201);
}

export async function PATCH(request: Request, context: RouteContext) {
  return api(async () => {
    const { id } = await context.params;
    const input = folderPatchSchema.parse(await readJson(request));
    return renameFolder(id, input.folderId, input.name);
  });
}

export async function DELETE(request: Request, context: RouteContext) {
  return api(async () => {
    const { id } = await context.params;
    const folderId = new URL(request.url).searchParams.get("folderId");
    if (!folderId) throw new ApiError("A folderId is required.");
    return removeFolder(id, folderId);
  });
}
